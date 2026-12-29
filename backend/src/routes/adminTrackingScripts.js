import { Router } from 'express';
import TrackingScript, { SCRIPT_PLACEMENTS, SCRIPT_STATUSES } from '../models/TrackingScript.js';
import { requireAuth, requirePermission } from '../middleware/auth.js';
import { recordAudit } from '../utils/audit.js';
import {
  buildGtmBodySnippet,
  buildGtmHeadSnippet,
  detectTagIds,
  normalizeTargetingPaths,
} from '../utils/trackingTags.js';

const router = Router();
router.use(requireAuth);

function validateAndBuildPayload(body = {}, existing = null) {
  const name = body.name !== undefined ? String(body.name).trim() : existing?.name || '';
  const scriptCode =
    body.scriptCode !== undefined ? String(body.scriptCode) : existing?.scriptCode || '';
  const placement = String(body.placement ?? existing?.placement ?? 'HEAD').toUpperCase();
  const status = String(body.status ?? existing?.status ?? 'published').toLowerCase();
  const note = body.note !== undefined ? String(body.note).trim() : existing?.note || '';
  const isActive =
    body.isActive !== undefined ? Boolean(body.isActive) : existing?.isActive ?? true;
  const order =
    body.order !== undefined ? Number(body.order) || 0 : existing?.order ?? 0;

  if (!name) return { error: 'Script name is required.' };
  if (!scriptCode.trim()) return { error: 'Script code snippet is required.' };
  if (!SCRIPT_PLACEMENTS.includes(placement)) {
    return { error: `Placement must be one of: ${SCRIPT_PLACEMENTS.join(', ')}.` };
  }
  if (!SCRIPT_STATUSES.includes(status)) {
    return { error: `Status must be one of: ${SCRIPT_STATUSES.join(', ')}.` };
  }

  const rawTargeting = body.targeting ?? existing?.targeting ?? { mode: 'all', paths: [] };
  const mode = rawTargeting.mode === 'specific' ? 'specific' : 'all';
  const paths = mode === 'specific' ? normalizeTargetingPaths(rawTargeting.paths) : [];
  if (mode === 'specific' && paths.length === 0) {
    return { error: 'Add at least one target path when using Specific Pages targeting.' };
  }

  return {
    data: {
      name,
      scriptCode,
      placement,
      status,
      targeting: { mode, paths },
      detectedIds: detectTagIds(scriptCode),
      note,
      isActive,
      order,
    },
  };
}

router.get('/', requirePermission('seo', 'read'), async (_req, res, next) => {
  try {
    const scripts = await TrackingScript.find()
      .sort({ order: 1, createdAt: -1 })
      .lean();
    return res.json({ ok: true, scripts });
  } catch (err) {
    return next(err);
  }
});

router.post('/', requirePermission('seo', 'update'), async (req, res, next) => {
  try {
    const { data, error } = validateAndBuildPayload(req.body);
    if (error) return res.status(400).json({ ok: false, error });

    const script = await TrackingScript.create({
      ...data,
      createdBy: req.user?.email || '',
      updatedBy: req.user?.email || '',
    });

    await recordAudit(req, {
      action: 'CREATE',
      module: 'tracking_scripts',
      targetId: script._id,
      summary: `Created tracking script "${script.name}" (${script.placement}, ${script.status})`,
    });

    return res.status(201).json({ ok: true, script });
  } catch (err) {
    return next(err);
  }
});

// Quick setup: creates both Google Tag Manager (Head) and (Body) scripts from a single GTM ID
router.post('/quick-gtm', requirePermission('seo', 'update'), async (req, res, next) => {
  try {
    const gtmId = String(req.body?.gtmId || '').trim().toUpperCase();
    if (!/^GTM-[A-Z0-9]{4,}$/.test(gtmId)) {
      return res.status(400).json({
        ok: false,
        error: 'Please enter a valid GTM Container ID (for example: GTM-5RBWJ3Z9).',
      });
    }

    const status = req.body?.status === 'draft' ? 'draft' : 'published';
    const isActive = req.body?.isActive !== false;
    const note = String(req.body?.note || '').trim();
    const rawTargeting = req.body?.targeting || { mode: 'all', paths: [] };
    const mode = rawTargeting.mode === 'specific' ? 'specific' : 'all';
    const paths = mode === 'specific' ? normalizeTargetingPaths(rawTargeting.paths) : [];
    if (mode === 'specific' && paths.length === 0) {
      return res.status(400).json({
        ok: false,
        error: 'Add at least one target path when using Specific Pages targeting.',
      });
    }

    const headCode = buildGtmHeadSnippet(gtmId);
    const bodyCode = buildGtmBodySnippet(gtmId);

    const created = await TrackingScript.insertMany([
      {
        name: 'Google Tag Manager (Head)',
        scriptCode: headCode,
        placement: 'HEAD',
        status,
        targeting: { mode, paths },
        detectedIds: detectTagIds(headCode),
        note,
        isActive,
        order: 0,
        createdBy: req.user?.email || '',
        updatedBy: req.user?.email || '',
      },
      {
        name: 'Google Tag Manager (Body)',
        scriptCode: bodyCode,
        placement: 'BODY_START',
        status,
        targeting: { mode, paths },
        detectedIds: detectTagIds(bodyCode),
        note,
        isActive,
        order: 1,
        createdBy: req.user?.email || '',
        updatedBy: req.user?.email || '',
      },
    ]);

    await recordAudit(req, {
      action: 'CREATE',
      module: 'tracking_scripts',
      summary: `Quick-added Google Tag Manager Head & Body scripts for ${gtmId}`,
    });

    return res.status(201).json({ ok: true, scripts: created });
  } catch (err) {
    return next(err);
  }
});

router.put('/:id', requirePermission('seo', 'update'), async (req, res, next) => {
  try {
    const existing = await TrackingScript.findById(req.params.id);
    if (!existing) {
      return res.status(404).json({ ok: false, error: 'Tracking script not found.' });
    }

    const { data, error } = validateAndBuildPayload(req.body, existing);
    if (error) return res.status(400).json({ ok: false, error });

    Object.assign(existing, data, { updatedBy: req.user?.email || '' });
    await existing.save();

    await recordAudit(req, {
      action: 'UPDATE',
      module: 'tracking_scripts',
      targetId: existing._id,
      summary: `Updated tracking script "${existing.name}" (${existing.placement}, ${existing.status})`,
    });

    return res.json({ ok: true, script: existing });
  } catch (err) {
    return next(err);
  }
});

router.patch('/:id/toggle', requirePermission('seo', 'update'), async (req, res, next) => {
  try {
    const existing = await TrackingScript.findById(req.params.id);
    if (!existing) {
      return res.status(404).json({ ok: false, error: 'Tracking script not found.' });
    }

    const nextActive =
      typeof req.body?.isActive === 'boolean' ? req.body.isActive : !existing.isActive;
    existing.isActive = nextActive;
    existing.updatedBy = req.user?.email || '';
    await existing.save();

    await recordAudit(req, {
      action: 'TOGGLE',
      module: 'tracking_scripts',
      targetId: existing._id,
      summary: `${nextActive ? 'Activated' : 'Paused'} tracking script "${existing.name}"`,
    });

    return res.json({ ok: true, script: existing });
  } catch (err) {
    return next(err);
  }
});

router.delete('/:id', requirePermission('seo', 'update'), async (req, res, next) => {
  try {
    const deleted = await TrackingScript.findByIdAndDelete(req.params.id);
    if (!deleted) {
      return res.status(404).json({ ok: false, error: 'Tracking script not found.' });
    }

    await recordAudit(req, {
      action: 'DELETE',
      module: 'tracking_scripts',
      targetId: req.params.id,
      summary: `Deleted tracking script "${deleted.name}"`,
    });

    return res.json({ ok: true });
  } catch (err) {
    return next(err);
  }
});

export default router;
