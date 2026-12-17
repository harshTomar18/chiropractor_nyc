import fs from 'fs/promises';
import path from 'path';
import { Router } from 'express';
import Media from '../models/Media.js';
import { requireAuth, requirePermission } from '../middleware/auth.js';
import { UPLOAD_DIR, processAndSaveMedia, uploadMiddleware } from '../middleware/upload.js';
import { recordAudit } from '../utils/audit.js';

const router = Router();
router.use(requireAuth);

router.get('/', requirePermission('media', 'read'), async (req, res, next) => {
  try {
    const { category, search } = req.query;
    const filter = {};
    if (category && category !== 'all') filter.category = category;
    if (search) {
      filter.$or = [
        { originalName: { $regex: search, $options: 'i' } },
        { title: { $regex: search, $options: 'i' } },
        { altText: { $regex: search, $options: 'i' } },
      ];
    }
    const items = await Media.find(filter).sort({ createdAt: -1 }).lean();
    return res.json({ ok: true, items });
  } catch (err) {
    return next(err);
  }
});

router.post(
  '/upload',
  requirePermission('media', 'create'),
  uploadMiddleware.array('files', 10),
  async (req, res, next) => {
    try {
      if (!req.files?.length) {
        return res.status(400).json({ ok: false, error: 'No image files uploaded.' });
      }
      const { category = 'general', altText = '', title = '' } = req.body || {};
      const created = [];
      for (const file of req.files) {
        const saved = await processAndSaveMedia(file);
        const doc = await Media.create({
          filename: saved.filename,
          originalName: file.originalname,
          url: saved.url,
          webpUrl: saved.webpUrl,
          thumbnailUrl: saved.thumbnailUrl,
          mimeType: file.mimetype,
          size: saved.size,
          width: saved.width,
          height: saved.height,
          altText: altText || file.originalname.replace(/\.[^.]+$/, ''),
          title: title || file.originalname.replace(/\.[^.]+$/, ''),
          category,
          uploadedBy: req.user._id,
        });
        created.push(doc);
      }
      await recordAudit(req, {
        action: 'UPLOAD',
        module: 'media',
        summary: `Uploaded ${created.length} media file(s)`,
      });
      return res.status(201).json({ ok: true, items: created });
    } catch (err) {
      return next(err);
    }
  }
);

router.put('/:id', requirePermission('media', 'update'), async (req, res, next) => {
  try {
    const { altText, title, description, category } = req.body || {};
    const item = await Media.findByIdAndUpdate(
      req.params.id,
      { altText, title, description, category },
      { new: true, runValidators: true }
    );
    if (!item) return res.status(404).json({ ok: false, error: 'Media item not found.' });
    return res.json({ ok: true, item });
  } catch (err) {
    return next(err);
  }
});

router.delete('/:id', requirePermission('media', 'delete'), async (req, res, next) => {
  try {
    const item = await Media.findById(req.params.id);
    if (!item) return res.status(404).json({ ok: false, error: 'Media item not found.' });
    const urls = [item.url, item.webpUrl, item.thumbnailUrl].filter(Boolean);
    for (const u of urls) {
      if (u.startsWith('/uploads/')) {
        const filePath = path.join(UPLOAD_DIR, path.basename(u));
        await fs.unlink(filePath).catch(() => {});
      }
    }
    await item.deleteOne();
    await recordAudit(req, {
      action: 'DELETE',
      module: 'media',
      targetId: req.params.id,
      summary: `Deleted media "${item.originalName}"`,
    });
    return res.json({ ok: true });
  } catch (err) {
    return next(err);
  }
});

export default router;
