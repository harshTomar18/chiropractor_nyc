import { Router } from 'express';
import Doctor from '../models/Doctor.js';
import DoctorCallClick from '../models/DoctorCallClick.js';
import { requireAuth, requirePermission } from '../middleware/auth.js';
import { recordAudit } from '../utils/audit.js';
import { escapeRegex } from '../utils/sanitize.js';

const router = Router();
router.use(requireAuth);

router.get('/', requirePermission('doctors', 'read'), async (req, res, next) => {
  try {
    const { search, specialty, location } = req.query;
    const filter = {};
    if (specialty && specialty !== 'all') filter.specialtySlug = specialty;
    if (location && location !== 'all') filter.locationSlug = location;
    if (search) {
      const safeSearch = escapeRegex(search);
      filter.$or = [
        { name: { $regex: safeSearch, $options: 'i' } },
        { specialty: { $regex: safeSearch, $options: 'i' } },
        { credentials: { $regex: safeSearch, $options: 'i' } },
      ];
    }
    const doctors = await Doctor.find(filter).sort({ order: 1, name: 1 }).lean();
    return res.json({ ok: true, doctors });
  } catch (err) {
    return next(err);
  }
});

router.get('/call-clicks', requirePermission('doctors', 'read'), async (req, res, next) => {
  try {
    const { doctorId } = req.query;
    const logFilter = doctorId && doctorId !== 'all' ? { doctorId } : {};
    const [doctors, logs] = await Promise.all([
      Doctor.find()
        .sort({ callClicks: -1, name: 1 })
        .select('id name specialty location contactPhone callClicks')
        .lean(),
      DoctorCallClick.find(logFilter).sort({ createdAt: -1 }).limit(200).lean(),
    ]);
    return res.json({ ok: true, doctors, logs });
  } catch (err) {
    return next(err);
  }
});

router.get('/export/csv', requirePermission('doctors', 'read'), async (_req, res, next) => {
  try {
    const doctors = await Doctor.find().sort({ order: 1 }).lean();
    const headers = [
      'id',
      'name',
      'role',
      'specialty',
      'specialtySlug',
      'location',
      'locationSlug',
      'credentials',
      'experienceYears',
      'isActive',
      'featured',
    ];
    const escape = (v) => `"${String(v ?? '').replace(/"/g, '""')}"`;
    const rows = [
      headers.join(','),
      ...doctors.map((d) => headers.map((h) => escape(d[h])).join(',')),
    ];
    res.setHeader('Content-Type', 'text/csv');
    res.setHeader('Content-Disposition', 'attachment; filename="doctors-export.csv"');
    return res.send(rows.join('\n'));
  } catch (err) {
    return next(err);
  }
});

async function fetchPlaceDetailsById(placeId, apiKey) {
  const detailsUrl = `https://maps.googleapis.com/maps/api/place/details/json?place_id=${encodeURIComponent(
    placeId
  )}&fields=place_id,name,rating,user_ratings_total,reviews,url&key=${encodeURIComponent(apiKey)}`;
  const detailsRes = await fetch(detailsUrl);
  const detailsData = await detailsRes.json();

  if (detailsData.status !== 'OK' || !detailsData.result) {
    throw new Error(detailsData.error_message || `Google Places Details error (${detailsData.status}).`);
  }

  const place = detailsData.result;
  const reviews = (place.reviews || []).map((r) => ({
    author: r.author_name || 'Google Reviewer',
    rating: Number(r.rating) || 5,
    comment: r.text || '',
    date: r.relative_time_description || '',
    source: 'google',
    profilePhotoUrl: r.profile_photo_url || '',
  }));

  return {
    placeId: place.place_id || placeId,
    placeName: place.name || '',
    googleMapsUrl: place.url || '',
    rating: place.rating || null,
    reviewCount: place.user_ratings_total || reviews.length,
    reviews,
  };
}

function scorePlaceMatch(doc, place) {
  const pName = (place.name || '').toLowerCase();
  const pAddr = (place.formatted_address || '').toLowerCase();
  let score = 0;

  const cleanDocName = (doc.name || '')
    .replace(/\b(dr\.?|md|dc|dpt|dacrb|ccsp|faaos|phd|ms)\b/gi, '')
    .trim()
    .toLowerCase();
  const nameTokens = cleanDocName.split(/[^a-z]+/).filter((w) => w.length >= 3);
  const lastName = nameTokens[nameTokens.length - 1] || '';

  if (lastName && pName.includes(lastName)) score += 4;
  if (nameTokens.length >= 2 && nameTokens.every((t) => pName.includes(t))) score += 2;

  const locTokens = [doc.location, doc.borough, doc.clinicInfo]
    .filter(Boolean)
    .join(' ')
    .toLowerCase()
    .split(/[^a-z0-9]+/)
    .filter((w) => w.length >= 3);
  const locHits = locTokens.filter((t) => pAddr.includes(t) || pName.includes(t)).length;
  if (locHits >= 2) score += 2;
  else if (locHits === 1) score += 1;

  if (/chiro|spine|ortho|rehab|pain|neuro|medical|wellness|clinic|physical/i.test(pName)) {
    score += 1;
  }
  if (/\bny\b|new york|brooklyn|queens|bronx|staten island|manhattan|white plains/i.test(pAddr)) {
    score += 1;
  }

  return score;
}

router.post('/google-bulk-sync', requirePermission('doctors', 'update'), async (req, res, next) => {
  try {
    const apiKey = process.env.GOOGLE_MAPS_API_KEY || process.env.VITE_GOOGLE_MAPS_API_KEY;
    if (!apiKey) {
      return res.status(400).json({ ok: false, error: 'Google Maps API key is not configured on the server.' });
    }

    const { doctorIds } = req.body || {};
    const filter = Array.isArray(doctorIds) && doctorIds.length
      ? { _id: { $in: doctorIds } }
      : { $or: [{ googlePlaceId: '' }, { googlePlaceId: { $exists: false } }, { googlePlaceId: null }] };

    const targets = await Doctor.find(filter).sort({ order: 1, name: 1 });
    const results = [];

    for (const doc of targets) {
      const cleanName = (doc.name || '').split(',')[0].trim();
      const queryStr = [cleanName, doc.clinicInfo || doc.location || doc.borough || 'New York']
        .filter(Boolean)
        .join(' ');

      const searchUrl = `https://maps.googleapis.com/maps/api/place/textsearch/json?query=${encodeURIComponent(
        queryStr
      )}&key=${encodeURIComponent(apiKey)}`;
      const searchRes = await fetch(searchUrl);
      const searchData = await searchRes.json();

      if (searchData.status !== 'OK' || !searchData.results?.length) {
        results.push({
          doctorId: doc._id,
          name: doc.name,
          status: 'not_found',
          message: 'No matching Google Business Profile found.',
          candidates: [],
        });
        continue;
      }

      const scored = searchData.results
        .slice(0, 5)
        .map((p) => ({
          placeId: p.place_id,
          name: p.name,
          address: p.formatted_address || '',
          rating: p.rating || null,
          reviewCount: p.user_ratings_total || 0,
          score: scorePlaceMatch(doc, p),
        }))
        .sort((a, b) => b.score - a.score);

      const top = scored[0];
      const second = scored[1];
      const isConfident =
        top &&
        top.score >= 5 &&
        (!second || top.score - second.score >= 1 || top.score >= 7);

      if (!isConfident) {
        results.push({
          doctorId: doc._id,
          name: doc.name,
          status: 'review_needed',
          message: 'Doubtful match — please verify and connect manually.',
          candidates: scored.slice(0, 3),
        });
        continue;
      }

      try {
        const details = await fetchPlaceDetailsById(top.placeId, apiKey);
        const manualReviews = (doc.patientReviews || []).filter((r) => r.source !== 'google');
        doc.googlePlaceId = details.placeId;
        doc.googlePlaceName = details.placeName;
        doc.googleMapsUrl = details.googleMapsUrl;
        doc.googleReviewCount = details.reviewCount;
        if (details.rating) doc.rating = details.rating;
        doc.googleReviewsSyncedAt = new Date();
        doc.patientReviews = [...details.reviews, ...manualReviews];
        await doc.save();

        results.push({
          doctorId: doc._id,
          name: doc.name,
          status: 'linked',
          placeName: details.placeName,
          rating: details.rating,
          reviewCount: details.reviewCount,
          syncedReviewsCount: details.reviews.length,
        });
      } catch (err) {
        results.push({
          doctorId: doc._id,
          name: doc.name,
          status: 'review_needed',
          message: err.message,
          candidates: scored.slice(0, 3),
        });
      }
    }

    await recordAudit(req, 'update', 'doctors', `Bulk Google sync processed ${results.length} doctors`);
    return res.json({ ok: true, results });
  } catch (err) {
    return next(err);
  }
});

router.post('/:id/google-connect', requirePermission('doctors', 'update'), async (req, res, next) => {
  try {
    const apiKey = process.env.GOOGLE_MAPS_API_KEY || process.env.VITE_GOOGLE_MAPS_API_KEY;
    if (!apiKey) {
      return res.status(400).json({ ok: false, error: 'Google Maps API key is not configured on the server.' });
    }
    const { placeId } = req.body || {};
    if (!placeId) {
      return res.status(400).json({ ok: false, error: 'placeId is required.' });
    }

    const doc = await Doctor.findById(req.params.id);
    if (!doc) return res.status(404).json({ ok: false, error: 'Doctor not found.' });

    const details = await fetchPlaceDetailsById(placeId, apiKey);
    const manualReviews = (doc.patientReviews || []).filter((r) => r.source !== 'google');
    doc.googlePlaceId = details.placeId;
    doc.googlePlaceName = details.placeName;
    doc.googleMapsUrl = details.googleMapsUrl;
    doc.googleReviewCount = details.reviewCount;
    if (details.rating) doc.rating = details.rating;
    doc.googleReviewsSyncedAt = new Date();
    doc.patientReviews = [...details.reviews, ...manualReviews];
    await doc.save();

    await recordAudit(req, 'update', 'doctors', `Connected Google Place for ${doc.name}`);
    return res.json({ ok: true, doctor: doc, syncedReviewsCount: details.reviews.length });
  } catch (err) {
    return next(err);
  }
});

router.post('/google-sync-linked', requirePermission('doctors', 'update'), async (req, res, next) => {
  try {
    const apiKey = process.env.GOOGLE_MAPS_API_KEY || process.env.VITE_GOOGLE_MAPS_API_KEY;
    if (!apiKey) {
      return res.status(400).json({ ok: false, error: 'Google Maps API key is not configured on the server.' });
    }
    const linked = await Doctor.find({ googlePlaceId: { $nin: ['', null] } });
    let updated = 0;
    for (const doc of linked) {
      try {
        const details = await fetchPlaceDetailsById(doc.googlePlaceId, apiKey);
        const manualReviews = (doc.patientReviews || []).filter((r) => r.source !== 'google');
        doc.googlePlaceName = details.placeName || doc.googlePlaceName;
        doc.googleMapsUrl = details.googleMapsUrl || doc.googleMapsUrl;
        doc.googleReviewCount = details.reviewCount;
        if (details.rating) doc.rating = details.rating;
        doc.googleReviewsSyncedAt = new Date();
        doc.patientReviews = [...details.reviews, ...manualReviews];
        await doc.save();
        updated++;
      } catch {
        // skip single failure
      }
    }
    return res.json({ ok: true, updated, total: linked.length });
  } catch (err) {
    return next(err);
  }
});

router.post('/google-places-search', requirePermission('doctors', 'read'), async (req, res, next) => {
  try {
    const { query } = req.body || {};
    const apiKey = process.env.GOOGLE_MAPS_API_KEY || process.env.VITE_GOOGLE_MAPS_API_KEY;
    if (!apiKey) {
      return res.status(400).json({ ok: false, error: 'Google Maps API key is not configured on the server.' });
    }
    if (!query || !String(query).trim()) {
      return res.status(400).json({ ok: false, error: 'Search query is required.' });
    }

    const url = `https://maps.googleapis.com/maps/api/place/textsearch/json?query=${encodeURIComponent(
      String(query).trim()
    )}&key=${encodeURIComponent(apiKey)}`;
    const upstream = await fetch(url);
    const data = await upstream.json();

    if (data.status !== 'OK' && data.status !== 'ZERO_RESULTS') {
      return res.status(400).json({
        ok: false,
        error: data.error_message || `Google Places Search error (${data.status}).`,
      });
    }

    const places = (data.results || []).slice(0, 6).map((p) => ({
      placeId: p.place_id,
      name: p.name,
      address: p.formatted_address || '',
      rating: p.rating || null,
      reviewCount: p.user_ratings_total || 0,
    }));

    return res.json({ ok: true, places });
  } catch (err) {
    return next(err);
  }
});

router.post('/google-reviews', requirePermission('doctors', 'update'), async (req, res, next) => {
  try {
    const { placeId, query } = req.body || {};
    const apiKey = process.env.GOOGLE_MAPS_API_KEY || process.env.VITE_GOOGLE_MAPS_API_KEY;
    if (!apiKey) {
      return res.status(400).json({ ok: false, error: 'Google Maps API key is not configured on the server.' });
    }

    let resolvedPlaceId = (placeId || '').trim();
    if (!resolvedPlaceId && query) {
      const findUrl = `https://maps.googleapis.com/maps/api/place/findplacefromtext/json?input=${encodeURIComponent(
        query
      )}&inputtype=textquery&fields=place_id,name&key=${encodeURIComponent(apiKey)}`;
      const findRes = await fetch(findUrl);
      const findData = await findRes.json();
      if (findData.status === 'OK' && findData.candidates?.[0]?.place_id) {
        resolvedPlaceId = findData.candidates[0].place_id;
      } else {
        return res.status(404).json({
          ok: false,
          error: findData.error_message || `Google Place lookup failed (${findData.status || 'NOT_FOUND'}).`,
        });
      }
    }

    if (!resolvedPlaceId) {
      return res.status(400).json({ ok: false, error: 'Provide a Google Place ID or search query.' });
    }

    const detailsUrl = `https://maps.googleapis.com/maps/api/place/details/json?place_id=${encodeURIComponent(
      resolvedPlaceId
    )}&fields=place_id,name,rating,user_ratings_total,reviews,url&key=${encodeURIComponent(apiKey)}`;
    const detailsRes = await fetch(detailsUrl);
    const detailsData = await detailsRes.json();

    if (detailsData.status !== 'OK' || !detailsData.result) {
      return res.status(400).json({
        ok: false,
        error: detailsData.error_message || `Google Places Details error (${detailsData.status}).`,
      });
    }

    const place = detailsData.result;
    const reviews = (place.reviews || []).map((r) => ({
      author: r.author_name || 'Google Reviewer',
      rating: Number(r.rating) || 5,
      comment: r.text || '',
      date: r.relative_time_description || '',
      source: 'google',
      profilePhotoUrl: r.profile_photo_url || '',
    }));

    return res.json({
      ok: true,
      placeId: place.place_id || resolvedPlaceId,
      placeName: place.name || '',
      googleMapsUrl: place.url || '',
      rating: place.rating || null,
      reviewCount: place.user_ratings_total || reviews.length,
      reviews,
    });
  } catch (err) {
    return next(err);
  }
});

router.post('/import/csv', requirePermission('doctors', 'create'), async (req, res, next) => {
  try {
    const { rows } = req.body || {};
    if (!Array.isArray(rows) || !rows.length) {
      return res.status(400).json({ ok: false, error: 'CSV rows array is required.' });
    }
    let imported = 0;
    for (const row of rows) {
      if (!row.id || !row.name) continue;
      await Doctor.findOneAndUpdate(
        { id: row.id.toLowerCase().trim() },
        {
          $set: {
            id: row.id.toLowerCase().trim(),
            name: row.name,
            role: row.role || 'Specialist',
            specialty: row.specialty || 'Chiropractor',
            specialtySlug: row.specialtySlug || 'chiropractor',
            location: row.location || 'Midtown Manhattan',
            locationSlug: row.locationSlug || 'midtown-manhattan',
            credentials: row.credentials || '',
            experienceYears: Number(row.experienceYears) || 10,
            isActive: row.isActive !== 'false',
            featured: row.featured === 'true',
          },
        },
        { upsert: true, runValidators: true }
      );
      imported += 1;
    }
    await recordAudit(req, {
      action: 'CSV_IMPORT',
      module: 'doctors',
      summary: `Imported/updated ${imported} doctors via CSV`,
    });
    return res.json({ ok: true, imported });
  } catch (err) {
    return next(err);
  }
});

router.post('/', requirePermission('doctors', 'create'), async (req, res, next) => {
  try {
    const doctor = await Doctor.create(req.body);
    await recordAudit(req, {
      action: 'CREATE',
      module: 'doctors',
      targetId: doctor._id,
      summary: `Added doctor "${doctor.name}"`,
    });
    return res.status(201).json({ ok: true, doctor });
  } catch (err) {
    return next(err);
  }
});

router.put('/:id', requirePermission('doctors', 'update'), async (req, res, next) => {
  try {
    const doctor = await Doctor.findByIdAndUpdate(req.params.id, req.body, {
      new: true,
      runValidators: true,
    });
    if (!doctor) return res.status(404).json({ ok: false, error: 'Doctor not found.' });
    await recordAudit(req, {
      action: 'UPDATE',
      module: 'doctors',
      targetId: doctor._id,
      summary: `Updated doctor "${doctor.name}"`,
    });
    return res.json({ ok: true, doctor });
  } catch (err) {
    return next(err);
  }
});

router.delete('/:id', requirePermission('doctors', 'delete'), async (req, res, next) => {
  try {
    const doctor = await Doctor.findByIdAndDelete(req.params.id);
    if (!doctor) return res.status(404).json({ ok: false, error: 'Doctor not found.' });
    await recordAudit(req, {
      action: 'DELETE',
      module: 'doctors',
      targetId: req.params.id,
      summary: `Deleted doctor "${doctor.name}"`,
    });
    return res.json({ ok: true });
  } catch (err) {
    return next(err);
  }
});

export default router;
