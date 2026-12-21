import { Router } from 'express';
import AdminUser from '../models/AdminUser.js';
import BlogPost from '../models/BlogPost.js';
import Doctor from '../models/Doctor.js';
import FAQ from '../models/FAQ.js';
import Location from '../models/Location.js';
import MasterData from '../models/MasterData.js';
import Page from '../models/Page.js';
import Redirect from '../models/Redirect.js';
import Specialty from '../models/Specialty.js';
import WebsiteSettings from '../models/WebsiteSettings.js';
import { requireAuth, requirePermission, requireRole } from '../middleware/auth.js';
import { recordAudit } from '../utils/audit.js';
import { sendEmail } from '../utils/mailer.js';
import {
  generateSchemaForEntity,
  parseAndSanitizeCustomSchema,
} from '../utils/schemaGenerator.js';

function createCrudRouter(Model, moduleName, listKey, itemKey, sortObj = { updatedAt: -1 }) {
  const r = Router();
  r.use(requireAuth);

  r.get('/', requirePermission(moduleName, 'read'), async (_req, res, next) => {
    try {
      const docs = await Model.find().sort(sortObj).lean();
      return res.json({ ok: true, [listKey]: docs });
    } catch (err) {
      return next(err);
    }
  });

  r.post('/', requirePermission(moduleName, 'create'), async (req, res, next) => {
    try {
      const doc = await Model.create(req.body);
      await recordAudit(req, {
        action: 'CREATE',
        module: moduleName,
        targetId: doc._id,
        summary: `Created ${itemKey}`,
      });
      return res.status(201).json({ ok: true, [itemKey]: doc });
    } catch (err) {
      return next(err);
    }
  });

  r.put('/:id', requirePermission(moduleName, 'update'), async (req, res, next) => {
    try {
      const doc = await Model.findByIdAndUpdate(req.params.id, req.body, {
        new: true,
        runValidators: true,
      });
      if (!doc) return res.status(404).json({ ok: false, error: `${itemKey} not found.` });
      await recordAudit(req, {
        action: 'UPDATE',
        module: moduleName,
        targetId: doc._id,
        summary: `Updated ${itemKey}`,
      });
      return res.json({ ok: true, [itemKey]: doc });
    } catch (err) {
      return next(err);
    }
  });

  r.delete('/:id', requirePermission(moduleName, 'delete'), async (req, res, next) => {
    try {
      const doc = await Model.findByIdAndDelete(req.params.id);
      if (!doc) return res.status(404).json({ ok: false, error: `${itemKey} not found.` });
      await recordAudit(req, {
        action: 'DELETE',
        module: moduleName,
        targetId: req.params.id,
        summary: `Deleted ${itemKey}`,
      });
      return res.json({ ok: true });
    } catch (err) {
      return next(err);
    }
  });

  return r;
}

export const adminBlogsRouter = createCrudRouter(BlogPost, 'blogs', 'blogs', 'blog', { publishedAt: -1 });
export const adminLocationsRouter = createCrudRouter(Location, 'locations', 'locations', 'location', { order: 1 });
export const adminFaqsRouter = createCrudRouter(FAQ, 'faqs', 'faqs', 'faq', { order: 1 });
export const adminSpecialtiesRouter = createCrudRouter(Specialty, 'masterData', 'specialties', 'specialty', { order: 1 });
export const adminMasterDataRouter = createCrudRouter(MasterData, 'masterData', 'items', 'item', { type: 1, order: 1 });

// Redirects with loop & conflict prevention
export const adminRedirectsRouter = Router();
adminRedirectsRouter.use(requireAuth);

adminRedirectsRouter.get('/', requirePermission('redirects', 'read'), async (_req, res, next) => {
  try {
    const redirects = await Redirect.find().sort({ createdAt: -1 }).lean();
    return res.json({ ok: true, redirects });
  } catch (err) {
    return next(err);
  }
});

adminRedirectsRouter.post('/', requirePermission('redirects', 'create'), async (req, res, next) => {
  try {
    const sourceUrl = String(req.body.sourceUrl || '').trim();
    const destinationUrl = String(req.body.destinationUrl || '').trim();
    if (!sourceUrl || !destinationUrl) {
      return res.status(400).json({ ok: false, error: 'Source and destination URLs are required.' });
    }
    if (sourceUrl === destinationUrl) {
      return res.status(400).json({ ok: false, error: 'Redirect loop detected (source equals destination).' });
    }
    const reverse = await Redirect.findOne({ sourceUrl: destinationUrl, destinationUrl: sourceUrl });
    if (reverse) {
      return res.status(400).json({ ok: false, error: 'Conflicting reverse redirect rule exists.' });
    }
    const redirect = await Redirect.create({ ...req.body, sourceUrl, destinationUrl });
    await recordAudit(req, {
      action: 'CREATE',
      module: 'redirects',
      targetId: redirect._id,
      summary: `Redirect ${sourceUrl} -> ${destinationUrl}`,
    });
    return res.status(201).json({ ok: true, redirect });
  } catch (err) {
    return next(err);
  }
});

adminRedirectsRouter.put('/:id', requirePermission('redirects', 'update'), async (req, res, next) => {
  try {
    if (req.body.sourceUrl && req.body.sourceUrl === req.body.destinationUrl) {
      return res.status(400).json({ ok: false, error: 'Redirect loop detected.' });
    }
    const redirect = await Redirect.findByIdAndUpdate(req.params.id, req.body, {
      new: true,
      runValidators: true,
    });
    if (!redirect) return res.status(404).json({ ok: false, error: 'Redirect not found.' });
    return res.json({ ok: true, redirect });
  } catch (err) {
    return next(err);
  }
});

adminRedirectsRouter.delete('/:id', requirePermission('redirects', 'delete'), async (req, res, next) => {
  try {
    const redirect = await Redirect.findByIdAndDelete(req.params.id);
    if (!redirect) return res.status(404).json({ ok: false, error: 'Redirect not found.' });
    return res.json({ ok: true });
  } catch (err) {
    return next(err);
  }
});

// Website Settings
export const adminSettingsRouter = Router();
adminSettingsRouter.use(requireAuth);

adminSettingsRouter.get('/', requirePermission('settings', 'read'), async (_req, res, next) => {
  try {
    let settings = await WebsiteSettings.findOne({ key: 'global' }).lean();
    if (!settings) {
      settings = await WebsiteSettings.create({ key: 'global' });
    }
    return res.json({ ok: true, settings });
  } catch (err) {
    return next(err);
  }
});

adminSettingsRouter.put('/', requirePermission('settings', 'update'), async (req, res, next) => {
  try {
    const settings = await WebsiteSettings.findOneAndUpdate(
      { key: 'global' },
      { ...req.body, key: 'global' },
      { new: true, upsert: true, runValidators: true }
    );
    await recordAudit(req, {
      action: 'UPDATE',
      module: 'settings',
      summary: 'Updated global website settings',
    });
    return res.json({ ok: true, settings });
  } catch (err) {
    return next(err);
  }
});

adminSettingsRouter.post('/test-email', requirePermission('settings', 'update'), async (req, res, next) => {
  try {
    const to = req.body?.to || req.user.email;
    const result = await sendEmail({
      to,
      subject: 'Chiropractor NYC — SMTP Test Email',
      text: 'Your Nodemailer configuration on Chiropractor NYC is working.',
    });
    if (!result.ok) {
      return res.status(500).json({ ok: false, error: result.error || 'Failed to send test email.' });
    }
    return res.json({ ok: true, message: `Test email queued/sent to ${to}`, messageId: result.messageId });
  } catch (err) {
    return next(err);
  }
});

// Centralized SEO Audit
export const adminSeoRouter = Router();
adminSeoRouter.use(requireAuth);

const SEO_MODEL_MAP = {
  page: Page,
  location: Location,
  specialty: Specialty,
  blog: BlogPost,
  doctor: Doctor,
};

adminSeoRouter.get('/audit', requirePermission('seo', 'read'), async (_req, res, next) => {
  try {
    const [settings, pages, blogs, locations, specialties, doctors] = await Promise.all([
      WebsiteSettings.findOne({ key: 'global' }).lean(),
      Page.find().select('title slug status seo').lean(),
      BlogPost.find().select('title slug excerpt image featuredImage authorName author publishedAt updatedAt status seo').lean(),
      Location.find().select('name slug borough address heroDescription faqs seo').lean(),
      Specialty.find().select('name slug description tagline faqs seo').lean(),
      Doctor.find().select('id name specialty bio clinicInfo location borough image rating googleReviewCount seo').lean(),
    ]);

    const formatAuto = (kind, doc) => JSON.stringify(generateSchemaForEntity(kind, doc, settings), null, 2);

    const items = [
      ...pages.map((p) => ({
        kind: 'page',
        id: p._id,
        label: p.title,
        slug: `/${p.slug === 'home' ? '' : p.slug}`,
        seo: p.seo || {},
        autoSchema: formatAuto('page', p),
      })),
      ...locations.map((l) => ({
        kind: 'location',
        id: l._id,
        label: l.name,
        slug: `/chiropractor-in-${String(l.slug || '').replace(/^chiropractor-in-/i, '')}`,
        seo: l.seo || {},
        autoSchema: formatAuto('location', l),
      })),
      ...specialties.map((s) => ({
        kind: 'specialty',
        id: s._id,
        label: s.name,
        slug: `/services/${s.slug}`,
        seo: s.seo || {},
        autoSchema: formatAuto('specialty', s),
      })),
      ...blogs.map((b) => ({
        kind: 'blog',
        id: b._id,
        label: b.title,
        slug: `/blogs/${b.slug}`,
        seo: b.seo || {},
        autoSchema: formatAuto('blog', b),
      })),
      ...doctors.map((d) => ({
        kind: 'doctor',
        id: d._id,
        label: d.name,
        slug: `/doctors/${d.id}`,
        seo: d.seo || {},
        autoSchema: formatAuto('doctor', d),
      })),
    ];

    const titleMap = new Map();
    const descMap = new Map();
    for (const item of items) {
      const t = (item.seo.metaTitle || '').trim().toLowerCase();
      const d = (item.seo.metaDescription || '').trim().toLowerCase();
      if (t) titleMap.set(t, (titleMap.get(t) || 0) + 1);
      if (d) descMap.set(d, (descMap.get(d) || 0) + 1);
    }

    const audited = items.map((item) => {
      const warnings = [];
      const t = (item.seo.metaTitle || '').trim();
      const d = (item.seo.metaDescription || '').trim();
      if (!t) warnings.push('Missing meta title');
      if (t.length > 65) warnings.push('Meta title exceeds 65 chars');
      if (!d) warnings.push('Missing meta description');
      if (d.length > 160) warnings.push('Meta description exceeds 160 chars');
      if (t && titleMap.get(t.toLowerCase()) > 1) warnings.push('Duplicate meta title');
      if (d && descMap.get(d.toLowerCase()) > 1) warnings.push('Duplicate meta description');
      const hasCustomSchema = Boolean(item.seo?.customSchema && item.seo.customSchema.trim());
      return {
        ...item,
        schemaStatus: hasCustomSchema ? 'custom' : 'auto',
        warnings,
      };
    });

    return res.json({ ok: true, items: audited });
  } catch (err) {
    return next(err);
  }
});

adminSeoRouter.put('/item/:kind/:id', requirePermission('seo', 'update'), async (req, res, next) => {
  try {
    const { kind, id } = req.params;
    const Model = SEO_MODEL_MAP[kind];
    if (!Model) {
      return res.status(400).json({ ok: false, error: 'Unsupported SEO entity kind.' });
    }
    const existing = await Model.findById(id);
    if (!existing) {
      return res.status(404).json({ ok: false, error: 'Record not found.' });
    }

    const incomingSeo = req.body?.seo || {};
    let sanitizedSchema = '';
    if (incomingSeo.customSchema !== undefined) {
      const raw = String(incomingSeo.customSchema || '').trim();
      if (raw) {
        try {
          const parsed = parseAndSanitizeCustomSchema(raw);
          sanitizedSchema = JSON.stringify(parsed, null, 2);
        } catch {
          return res.status(400).json({ ok: false, error: 'Custom JSON-LD Schema must be valid JSON.' });
        }
      }
    } else {
      sanitizedSchema = existing.seo?.customSchema || '';
    }

    const nextSeo = {
      ...(existing.seo?.toObject ? existing.seo.toObject() : existing.seo || {}),
      ...(incomingSeo.metaTitle !== undefined ? { metaTitle: String(incomingSeo.metaTitle).trim() } : {}),
      ...(incomingSeo.metaDescription !== undefined ? { metaDescription: String(incomingSeo.metaDescription).trim() } : {}),
      ...(incomingSeo.canonicalUrl !== undefined ? { canonicalUrl: String(incomingSeo.canonicalUrl).trim() } : {}),
      ...(incomingSeo.robotsIndex !== undefined ? { robotsIndex: Boolean(incomingSeo.robotsIndex) } : {}),
      ...(incomingSeo.robotsFollow !== undefined ? { robotsFollow: Boolean(incomingSeo.robotsFollow) } : {}),
      customSchema: sanitizedSchema,
    };

    existing.seo = nextSeo;
    await existing.save();

    await recordAudit(req, {
      action: 'UPDATE_SEO_SCHEMA',
      module: 'seo',
      targetId: String(id),
      summary: `Updated SEO & schema for ${kind} "${existing.title || existing.name || id}"`,
    });

    return res.json({ ok: true, seo: existing.seo });
  } catch (err) {
    return next(err);
  }
});

adminSeoRouter.post('/auto-generate-all', requirePermission('seo', 'update'), async (req, res, next) => {
  try {
    const overwrite = Boolean(req.body?.overwrite);
    const settings = await WebsiteSettings.findOne({ key: 'global' }).lean();

    let updated = 0;
    for (const [kind, Model] of Object.entries(SEO_MODEL_MAP)) {
      const docs = await Model.find({});
      for (const doc of docs) {
        const hasCustom = Boolean(doc.seo?.customSchema && doc.seo.customSchema.trim());
        if (hasCustom && !overwrite) continue;
        const generated = generateSchemaForEntity(kind, doc.toObject(), settings);
        const currentSeo = doc.seo?.toObject ? doc.seo.toObject() : doc.seo || {};
        doc.seo = {
          ...currentSeo,
          customSchema: JSON.stringify(generated, null, 2),
        };
        await doc.save();
        updated += 1;
      }
    }

    await recordAudit(req, {
      action: 'AUTO_GENERATE_SCHEMAS',
      module: 'seo',
      summary: `Auto-generated per-page JSON-LD schemas for ${updated} item(s) (overwrite=${overwrite})`,
    });

    return res.json({ ok: true, updated });
  } catch (err) {
    return next(err);
  }
});

// Admin Users & RBAC (Super Admin)
export const adminUsersRouter = Router();
adminUsersRouter.use(requireAuth);

adminUsersRouter.get('/', requirePermission('users', 'read'), async (_req, res, next) => {
  try {
    const users = await AdminUser.find().sort({ createdAt: -1 }).lean();
    return res.json({ ok: true, users });
  } catch (err) {
    return next(err);
  }
});

adminUsersRouter.post('/', requireRole('super_admin'), async (req, res, next) => {
  try {
    const user = await AdminUser.create(req.body);
    await recordAudit(req, {
      action: 'CREATE',
      module: 'users',
      targetId: user._id,
      summary: `Created admin user ${user.email} (${user.role})`,
    });
    return res.status(201).json({
      ok: true,
      user: { id: user._id, name: user.name, email: user.email, role: user.role, isActive: user.isActive },
    });
  } catch (err) {
    return next(err);
  }
});

adminUsersRouter.put('/:id', requireRole('super_admin'), async (req, res, next) => {
  try {
    const updates = { ...req.body };
    delete updates.password;
    const user = await AdminUser.findByIdAndUpdate(req.params.id, updates, {
      new: true,
      runValidators: true,
    });
    if (!user) return res.status(404).json({ ok: false, error: 'User not found.' });
    return res.json({ ok: true, user });
  } catch (err) {
    return next(err);
  }
});

adminUsersRouter.delete('/:id', requireRole('super_admin'), async (req, res, next) => {
  try {
    if (req.params.id === req.user._id.toString()) {
      return res.status(400).json({ ok: false, error: 'Cannot delete your own Super Admin account.' });
    }
    const user = await AdminUser.findByIdAndDelete(req.params.id);
    if (!user) return res.status(404).json({ ok: false, error: 'User not found.' });
    return res.json({ ok: true });
  } catch (err) {
    return next(err);
  }
});
