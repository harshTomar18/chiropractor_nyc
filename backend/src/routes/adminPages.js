import { Router } from 'express';
import Page from '../models/Page.js';
import { requireAuth, requirePermission } from '../middleware/auth.js';
import { recordAudit } from '../utils/audit.js';
import { sanitizeCmsHtml } from '../utils/sanitize.js';

const router = Router();
router.use(requireAuth);

function sanitizeSections(sections = []) {
  return sections.map((sec, idx) => ({
    ...sec,
    order: typeof sec.order === 'number' ? sec.order : idx,
    customHtml: sec.customHtml ? sanitizeCmsHtml(sec.customHtml) : '',
  }));
}

router.get('/', requirePermission('pages', 'read'), async (req, res, next) => {
  try {
    const { status, search } = req.query;
    const filter = {};
    if (status && status !== 'all') filter.status = status;
    if (search) {
      filter.$or = [
        { title: { $regex: search, $options: 'i' } },
        { slug: { $regex: search, $options: 'i' } },
      ];
    }
    const pages = await Page.find(filter).sort({ updatedAt: -1 }).lean();
    return res.json({ ok: true, pages });
  } catch (err) {
    return next(err);
  }
});

router.get('/:id', requirePermission('pages', 'read'), async (req, res, next) => {
  try {
    const page = await Page.findById(req.params.id).lean();
    if (!page) return res.status(404).json({ ok: false, error: 'Page not found.' });
    return res.json({ ok: true, page });
  } catch (err) {
    return next(err);
  }
});

router.post('/', requirePermission('pages', 'create'), async (req, res, next) => {
  try {
    const body = { ...req.body };
    if (Array.isArray(body.sections)) body.sections = sanitizeSections(body.sections);
    body.updatedBy = req.user._id;
    const page = await Page.create(body);
    await recordAudit(req, {
      action: 'CREATE',
      module: 'pages',
      targetId: page._id,
      summary: `Created page "${page.title}" (/${page.slug})`,
    });
    return res.status(201).json({ ok: true, page });
  } catch (err) {
    return next(err);
  }
});

router.put('/:id', requirePermission('pages', 'update'), async (req, res, next) => {
  try {
    const body = { ...req.body };
    if (Array.isArray(body.sections)) body.sections = sanitizeSections(body.sections);
    body.updatedBy = req.user._id;
    if (body.status === 'published' && !body.publishedAt) {
      body.publishedAt = new Date();
    }
    const page = await Page.findByIdAndUpdate(req.params.id, body, {
      new: true,
      runValidators: true,
    });
    if (!page) return res.status(404).json({ ok: false, error: 'Page not found.' });
    await recordAudit(req, {
      action: 'UPDATE',
      module: 'pages',
      targetId: page._id,
      summary: `Updated page "${page.title}"`,
    });
    return res.json({ ok: true, page });
  } catch (err) {
    return next(err);
  }
});

router.post('/:id/duplicate', requirePermission('pages', 'create'), async (req, res, next) => {
  try {
    const source = await Page.findById(req.params.id).lean();
    if (!source) return res.status(404).json({ ok: false, error: 'Page not found.' });
    delete source._id;
    delete source.createdAt;
    delete source.updatedAt;
    const copy = await Page.create({
      ...source,
      title: `${source.title} (Copy)`,
      slug: `${source.slug}-copy-${Date.now().toString().slice(-4)}`,
      status: 'draft',
      isSystemPage: false,
      updatedBy: req.user._id,
    });
    await recordAudit(req, {
      action: 'DUPLICATE',
      module: 'pages',
      targetId: copy._id,
      summary: `Duplicated page "${source.title}"`,
    });
    return res.status(201).json({ ok: true, page: copy });
  } catch (err) {
    return next(err);
  }
});

router.delete('/:id', requirePermission('pages', 'delete'), async (req, res, next) => {
  try {
    const page = await Page.findById(req.params.id);
    if (!page) return res.status(404).json({ ok: false, error: 'Page not found.' });
    if (page.isSystemPage) {
      return res.status(400).json({ ok: false, error: 'System pages cannot be deleted (unpublish instead).' });
    }
    await page.deleteOne();
    await recordAudit(req, {
      action: 'DELETE',
      module: 'pages',
      targetId: req.params.id,
      summary: `Deleted page "${page.title}"`,
    });
    return res.json({ ok: true });
  } catch (err) {
    return next(err);
  }
});

export default router;
