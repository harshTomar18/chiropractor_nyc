import Appointment from '../models/Appointment.js';
import Doctor from '../models/Doctor.js';
import Location from '../models/Location.js';
import MasterData from '../models/MasterData.js';
import Specialty from '../models/Specialty.js';
import { searchExternalChiropractors } from './externalDoctorService.js';

function tokenize(text = '') {
  return String(text)
    .toLowerCase()
    .split(/[^a-z0-9]+/)
    .filter((w) => w.length >= 3 && !['the', 'and', 'for', 'near', 'with', 'who', 'treats', 'pain', 'doctor', 'chiropractor'].includes(w));
}

/**
 * Search registered internal MongoDB doctors by borough/location, condition, specialty, and insurance.
 */
export async function searchInternalDoctors({
  location = '',
  zipCode = '',
  condition = '',
  specialty = '',
  insurance = '',
  minRating = 0,
  topRatedFirst = true,
  limit = 5,
} = {}) {
  const [doctors, locations] = await Promise.all([
    Doctor.find({ isActive: true }).sort({ featured: -1, order: 1 }).lean(),
    Location.find({ isActive: true }).lean(),
  ]);

  const locQuery = String(location || '').trim().toLowerCase();
  const condTokens = tokenize(condition);
  const specQuery = String(specialty || '').trim().toLowerCase();
  const insQuery = String(insurance || '').trim().toLowerCase();
  const zipQuery = String(zipCode || '').trim();

  const scored = doctors.map((doc) => {
    const linkedLoc = locations.find((l) => l.slug === doc.locationSlug);
    const docBorough = (doc.borough || linkedLoc?.borough || doc.location || '').toLowerCase();
    const docLocName = (doc.location || linkedLoc?.name || '').toLowerCase();
    const docAddr = (doc.clinicInfo || linkedLoc?.address || '').toLowerCase();

    let score = doc.featured ? 1 : 0;
    let locationMatched = false;
    let conditionMatched = false;
    let insuranceMatched = false;

    if (locQuery && locQuery !== 'all') {
      if (
        doc.locationSlug === locQuery ||
        docBorough.includes(locQuery) ||
        docLocName.includes(locQuery) ||
        docAddr.includes(locQuery)
      ) {
        score += 10;
        locationMatched = true;
      }
    }

    if (zipQuery && docAddr.includes(zipQuery)) {
      score += 10;
      locationMatched = true;
    }

    if (specQuery && specQuery !== 'all') {
      if (
        (doc.specialtySlug || '').toLowerCase().includes(specQuery) ||
        (doc.specialty || '').toLowerCase().includes(specQuery)
      ) {
        score += 5;
      }
    }

    if (condTokens.length > 0) {
      const condHaystack = [
        ...(doc.conditionsTreated || []),
        ...(doc.procedures || []),
        doc.specialty || '',
        doc.bio || '',
      ]
        .join(' ')
        .toLowerCase();

      const hits = condTokens.filter((t) => condHaystack.includes(t)).length;
      if (hits > 0) {
        score += hits * 4;
        conditionMatched = true;
      }
    }

    if (insQuery) {
      const insHaystack = (doc.acceptedInsurance || []).join(' ').toLowerCase();
      if (insHaystack.includes(insQuery)) {
        score += 5;
        insuranceMatched = true;
      }
    }

    const effectiveRating = Number(doc.googleRating || doc.rating || 0);
    const isTopRated = effectiveRating >= 4.8 && effectiveRating <= 5.0;
    if (topRatedFirst && isTopRated) {
      score += 12;
    }

    return {
      doc: {
        ...doc,
        rating: effectiveRating || doc.rating || null,
        borough: doc.borough || linkedLoc?.borough || doc.location || '',
        isRegistered: true,
        source: 'internal_mongodb',
      },
      score,
      effectiveRating,
      reviewCount: Number(doc.googleReviewCount || 0),
      locationMatched,
      conditionMatched,
      insuranceMatched,
    };
  });

  // Strict filtering when a specific location/ZIP, insurance, or minRating is requested
  const filtered = scored.filter((item) => {
    if ((locQuery && locQuery !== 'all') || zipQuery) {
      if (!item.locationMatched) return false;
    }
    if (insQuery && !item.insuranceMatched) {
      return false;
    }
    if (condTokens.length > 0 && !item.conditionMatched && item.score < 4) {
      return false;
    }
    if (minRating > 0 && item.effectiveRating < minRating) {
      return false;
    }
    return true;
  });

  const sorted = filtered
    .sort((a, b) => {
      if (b.score !== a.score) return b.score - a.score;
      if (b.effectiveRating !== a.effectiveRating) return b.effectiveRating - a.effectiveRating;
      return b.reviewCount - a.reviewCount;
    })
    .slice(0, limit);
  return sorted.map((x) => x.doc);
}

export async function getDoctorDetails({ doctorId, slug } = {}) {
  const id = (doctorId || slug || '').trim().toLowerCase();
  if (!id) return null;
  const doc = await Doctor.findOne({ id, isActive: true }).lean();
  if (!doc) return null;
  return { ...doc, isRegistered: true, source: 'internal_mongodb' };
}

export async function searchLocations({ query = '' } = {}) {
  const q = String(query || '').trim().toLowerCase();
  const locations = await Location.find({ isActive: true }).sort({ order: 1 }).lean();
  if (!q) return locations;
  return locations.filter(
    (l) =>
      (l.name || '').toLowerCase().includes(q) ||
      (l.borough || '').toLowerCase().includes(q) ||
      (l.address || '').toLowerCase().includes(q)
  );
}

export async function searchConditions({ query = '' } = {}) {
  const q = String(query || '').trim().toLowerCase();
  const [conditions, specialties] = await Promise.all([
    MasterData.find({ type: 'condition', isActive: true }).sort({ order: 1, name: 1 }).lean(),
    Specialty.find({ isActive: true }).select('name slug conditions').lean(),
  ]);
  const list = conditions.map((c) => ({ name: c.name, slug: c.slug, description: c.description || '' }));
  if (!q) return { conditions: list, specialties };
  return {
    conditions: list.filter((c) => c.name.toLowerCase().includes(q)),
    specialties: specialties.filter(
      (s) =>
        s.name.toLowerCase().includes(q) ||
        (s.conditions || []).some((sc) => sc.toLowerCase().includes(q))
    ),
  };
}

export async function checkAppointmentAvailability({ doctorId, preferredDate, preferredTime } = {}) {
  if (!doctorId) return { available: true, note: 'No doctor specified; general intake available.' };
  const doc = await Doctor.findOne({ id: doctorId.toLowerCase(), isActive: true })
    .select('id name nextAvailable workingHours')
    .lean();
  if (!doc) return { available: false, note: 'Doctor not found in registered directory.' };

  if (preferredDate && preferredTime) {
    const conflict = await Appointment.findOne({
      doctorId: doc.id,
      preferredDate,
      preferredTime,
      status: { $in: ['pending', 'confirmed', 'pending_admin_review'] },
    }).lean();
    if (conflict) {
      return {
        available: false,
        doctorName: doc.name,
        nextAvailable: doc.nextAvailable,
        note: 'That exact time slot already has an active request. Please choose another time.',
      };
    }
  }

  return {
    available: true,
    doctorName: doc.name,
    nextAvailable: doc.nextAvailable,
    workingHours: doc.workingHours,
    note: 'Slot is open for an evaluation request (subject to admin confirmation).',
  };
}

export async function runHybridDoctorDiscovery(params = {}) {
  const internalDoctors = await searchInternalDoctors(params);
  let externalResult = { ok: true, results: [], nextPageToken: null };

  // Search external Google Places when internal results are insufficient (< 2) or explicitly requested
  if (internalDoctors.length < 2 || params.includeExternal) {
    externalResult = await searchExternalChiropractors({
      location: params.location,
      zipCode: params.zipCode,
      condition: params.condition,
      specialty: params.specialty || 'chiropractor',
      limit: params.externalLimit || 4,
      excludeNames: internalDoctors.map((d) => d.name),
    });
  }

  return {
    internalDoctors,
    externalDoctors: externalResult.results || [],
    externalApiOk: externalResult.ok,
    externalError: externalResult.ok ? '' : externalResult.error,
  };
}
