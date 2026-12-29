import crypto from 'crypto';
import fs from 'fs/promises';
import path from 'path';
import { Router } from 'express';
import BlogPost from '../models/BlogPost.js';
import Doctor from '../models/Doctor.js';
import DoctorCallClick from '../models/DoctorCallClick.js';
import FAQ from '../models/FAQ.js';
import Location from '../models/Location.js';
import MasterData from '../models/MasterData.js';
import Page from '../models/Page.js';
import Specialty from '../models/Specialty.js';
import TrackingScript from '../models/TrackingScript.js';
import WebsiteSettings from '../models/WebsiteSettings.js';
import { runHybridDoctorDiscovery } from '../services/hybridDoctorSearchService.js';
import { matchesTrackingTarget } from '../utils/trackingTags.js';
import { shuffleArray } from '../utils/shuffle.js';

const router = Router();

function publishedFilter() {
  const now = new Date();
  return {
    $or: [
      { status: 'published' },
      { status: 'scheduled', scheduledAt: { $lte: now } },
    ],
  };
}

router.get('/bootstrap', async (_req, res, next) => {
  try {
    const [settings, specialties, doctors, locations, blogs, faqs, insurance, conditions] =
      await Promise.all([
        WebsiteSettings.findOne({ key: 'global' }).lean(),
        Specialty.find({ isActive: true }).sort({ order: 1 }).lean(),
        Doctor.find({ isActive: true }).sort({ featured: -1, order: 1 }).lean(),
        Location.find({ isActive: true }).sort({ order: 1 }).lean(),
        BlogPost.find(publishedFilter()).sort({ publishedAt: -1 }).lean(),
        FAQ.find({ isActive: true }).sort({ order: 1 }).lean(),
        MasterData.find({ type: 'insurance', isActive: true }).sort({ order: 1 }).lean(),
        MasterData.find({ type: 'condition', isActive: true }).sort({ order: 1, name: 1 }).lean(),
      ]);

    return res.json({
      ok: true,
      settings: settings || null,
      specialties,
      doctors: shuffleArray(doctors),
      locations,
      blogs,
      faqs,
      insurance,
      conditions,
    });
  } catch (err) {
    return next(err);
  }
});

router.get('/pages/:slug', async (req, res, next) => {
  try {
    const slug = req.params.slug === 'index' ? 'home' : req.params.slug.toLowerCase();
    const page = await Page.findOne({ slug, ...publishedFilter() }).lean();
    if (!page) {
      return res.status(404).json({ ok: false, error: 'Page not found.' });
    }
    page.sections = (page.sections || [])
      .filter((s) => s.visible !== false)
      .sort((a, b) => (a.order ?? 0) - (b.order ?? 0));
    return res.json({ ok: true, page });
  } catch (err) {
    return next(err);
  }
});

router.get('/doctors', async (req, res, next) => {
  try {
    const { specialty, location, search } = req.query;
    const filter = { isActive: true };
    if (specialty && specialty !== 'all') filter.specialtySlug = specialty;
    if (location && location !== 'all') filter.locationSlug = location;
    if (search) {
      filter.$or = [
        { name: { $regex: search, $options: 'i' } },
        { specialty: { $regex: search, $options: 'i' } },
        { bio: { $regex: search, $options: 'i' } },
      ];
    }
    const doctors = await Doctor.find(filter).sort({ featured: -1, order: 1 }).lean();
    return res.json({ ok: true, doctors: shuffleArray(doctors) });
  } catch (err) {
    return next(err);
  }
});

router.get('/doctors/:slug', async (req, res, next) => {
  try {
    const doctor = await Doctor.findOne({ id: req.params.slug.toLowerCase(), isActive: true }).lean();
    if (!doctor) return res.status(404).json({ ok: false, error: 'Doctor not found.' });
    return res.json({ ok: true, doctor });
  } catch (err) {
    return next(err);
  }
});

router.get('/blogs', async (_req, res, next) => {
  try {
    const blogs = await BlogPost.find(publishedFilter()).sort({ publishedAt: -1 }).lean();
    return res.json({ ok: true, blogs });
  } catch (err) {
    return next(err);
  }
});

router.get('/blogs/:slug', async (req, res, next) => {
  try {
    const blog = await BlogPost.findOne({
      slug: req.params.slug.toLowerCase(),
      ...publishedFilter(),
    }).lean();
    if (!blog) return res.status(404).json({ ok: false, error: 'Blog post not found.' });
    return res.json({ ok: true, blog });
  } catch (err) {
    return next(err);
  }
});

router.get('/locations/:slug', async (req, res, next) => {
  try {
    const rawSlug = req.params.slug.toLowerCase();
    const cleanSlug = rawSlug.replace(/^chiropractor-in-/, '');
    const location = await Location.findOne({
      slug: { $in: [rawSlug, cleanSlug] },
      isActive: true,
    }).lean();
    if (!location) return res.status(404).json({ ok: false, error: 'Location not found.' });
    return res.json({ ok: true, location });
  } catch (err) {
    return next(err);
  }
});

router.get('/services', async (_req, res, next) => {
  try {
    const specialties = await Specialty.find({ isActive: true }).sort({ order: 1 }).lean();
    return res.json({ ok: true, specialties });
  } catch (err) {
    return next(err);
  }
});

router.get('/faqs', async (_req, res, next) => {
  try {
    const faqs = await FAQ.find({ isActive: true }).sort({ order: 1 }).lean();
    return res.json({ ok: true, faqs });
  } catch (err) {
    return next(err);
  }
});

router.get('/locations', async (_req, res, next) => {
  try {
    const locations = await Location.find({ isActive: true }).sort({ order: 1 }).lean();
    return res.json({ ok: true, locations });
  } catch (err) {
    return next(err);
  }
});

router.get('/settings', async (_req, res, next) => {
  try {
    const settings = await WebsiteSettings.findOne({ key: 'global' }).lean();
    return res.json({ ok: true, settings: settings || null });
  } catch (err) {
    return next(err);
  }
});

router.get('/tracking-scripts', async (req, res, next) => {
  try {
    const reqPath = String(req.query.path || '/');
    const allActive = await TrackingScript.find({ status: 'published', isActive: true })
      .sort({ order: 1, createdAt: 1 })
      .select('name scriptCode placement targeting detectedIds order')
      .lean();
    const scripts = allActive.filter((s) => matchesTrackingTarget(s.targeting, reqPath));
    return res.json({ ok: true, scripts });
  } catch (err) {
    return next(err);
  }
});

router.get('/ai-config', async (_req, res, next) => {
  try {
    const settings = await WebsiteSettings.findOne({ key: 'global' })
      .select('aiWelcomeMessage aiSuggestedPrompts aiSystemPrompt')
      .lean();
    return res.json({
      ok: true,
      aiWelcomeMessage: settings?.aiWelcomeMessage || '',
      aiSuggestedPrompts: settings?.aiSuggestedPrompts || [],
    });
  } catch (err) {
    return next(err);
  }
});

router.get('/hybrid-doctors', async (req, res, next) => {
  try {
    const {
      location = '',
      zipCode = '',
      condition = '',
      specialty = '',
      insurance = '',
      limit = '30',
    } = req.query;
    const totalCap = Math.min(30, Math.max(6, Number(limit) || 30));

    const result = await runHybridDoctorDiscovery({
      location,
      zipCode,
      condition,
      specialty,
      insurance,
      limit: totalCap,
      includeExternal: true,
      externalLimit: totalCap,
    });

    const internalDoctors = result.internalDoctors || [];
    const remaining = Math.max(0, totalCap - internalDoctors.length);
    const externalDoctors = (result.externalDoctors || []).slice(0, remaining || totalCap);

    return res.json({
      ok: true,
      internalDoctors,
      externalDoctors,
      total: internalDoctors.length + externalDoctors.length,
      externalApiOk: result.externalApiOk,
      externalError: result.externalError || '',
    });
  } catch (err) {
    return next(err);
  }
});

const PLACE_PHOTO_CACHE_DIR = path.resolve(process.cwd(), 'uploads', 'place-cache');
const PLACE_PHOTO_TTL_MS = 2 * 24 * 60 * 60 * 1000; // 2 days

router.get('/place-photo', async (req, res) => {
  try {
    const ref = String(req.query.ref || '').trim();
    const apiKey = (
      process.env.GOOGLE_PLACES_API_KEY ||
      process.env.GOOGLE_MAPS_API_KEY ||
      process.env.VITE_GOOGLE_MAPS_API_KEY ||
      ''
    ).trim();
    if (!ref || !apiKey) {
      return res.status(404).end();
    }

    const hash = crypto.createHash('sha256').update(ref).digest('hex');
    const imgPath = path.join(PLACE_PHOTO_CACHE_DIR, `${hash}.bin`);
    const typePath = path.join(PLACE_PHOTO_CACHE_DIR, `${hash}.type`);

    try {
      const stat = await fs.stat(imgPath);
      if (Date.now() - stat.mtimeMs < PLACE_PHOTO_TTL_MS) {
        const [buf, contentType] = await Promise.all([
          fs.readFile(imgPath),
          fs.readFile(typePath, 'utf8').catch(() => 'image/jpeg'),
        ]);
        res.setHeader('Content-Type', contentType.trim() || 'image/jpeg');
        res.setHeader('Cache-Control', 'public, max-age=172800');
        return res.send(buf);
      }
    } catch {
      // Cache miss; fetch from Google
    }

    const photoUrl = `https://maps.googleapis.com/maps/api/place/photo?maxwidth=400&photo_reference=${encodeURIComponent(
      ref
    )}&key=${encodeURIComponent(apiKey)}`;
    const upstream = await fetch(photoUrl);
    if (!upstream.ok) {
      return res.status(404).end();
    }

    const contentType = upstream.headers.get('content-type') || 'image/jpeg';
    const buf = Buffer.from(await upstream.arrayBuffer());

    await fs.mkdir(PLACE_PHOTO_CACHE_DIR, { recursive: true }).catch(() => {});
    await Promise.all([
      fs.writeFile(imgPath, buf),
      fs.writeFile(typePath, contentType, 'utf8'),
    ]).catch(() => {});

    res.setHeader('Content-Type', contentType);
    res.setHeader('Cache-Control', 'public, max-age=172800');
    return res.send(buf);
  } catch {
    return res.status(404).end();
  }
});

router.post('/doctor-call-click', async (req, res, next) => {
  try {
    const { doctorId = '', doctorName = '', contactPhone = '', sourcePage = '/' } = req.body || {};
    if (!doctorId) {
      return res.status(400).json({ ok: false, error: 'doctorId is required.' });
    }
    const [updatedDoc, clickLog] = await Promise.all([
      Doctor.findOneAndUpdate(
        { id: String(doctorId).trim() },
        { $inc: { callClicks: 1 } },
        { new: true }
      ).lean(),
      DoctorCallClick.create({
        doctorId: String(doctorId).trim(),
        doctorName: String(doctorName || '').trim(),
        contactPhone: String(contactPhone || '').trim(),
        sourcePage: String(sourcePage || '/').trim(),
        userAgent: String(req.get('user-agent') || '').slice(0, 300),
      }),
    ]);
    return res.json({
      ok: true,
      clickId: String(clickLog._id),
      callClicks: updatedDoc?.callClicks || 1,
    });
  } catch (err) {
    return next(err);
  }
});

export default router;
