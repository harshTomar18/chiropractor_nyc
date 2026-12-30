import { Router } from 'express';
import mongoose from 'mongoose';
import ContactInquiry from '../models/ContactInquiry.js';
import { getDBStatus } from '../config/db.js';
import { requireAuth, requirePermission } from '../middleware/auth.js';
import { publicFormLimiter } from '../middleware/rateLimit.js';
import { recordAudit } from '../utils/audit.js';
import { sendEmail } from '../utils/mailer.js';
import { escapeRegex } from '../utils/sanitize.js';
import { buildInquiryCrmPayload, enqueueAndSyncLead } from '../services/crmSyncService.js';

const escapeHtml = (str) =>
  String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');

export const publicInquiriesRouter = Router();

publicInquiriesRouter.post('/', publicFormLimiter, async (req, res, next) => {
  try {
    if (!getDBStatus().connected) {
      return res.status(503).json({
        ok: false,
        error: 'Database is currently unavailable. Please try again shortly.',
      });
    }
    const payload = { ...req.body };
    const referer = req.get('referer') || '';
    if (!payload.sourceUrl && referer) payload.sourceUrl = referer;
    if (!payload.sourcePage && referer) {
      try {
        const parsed = new URL(referer);
        payload.sourcePage = `${parsed.pathname}${parsed.search}`;
      } catch {
        payload.sourcePage = referer;
      }
    }
    if (!payload.sourcePage) payload.sourcePage = '/';

    const inquiry = await ContactInquiry.create(payload);
    await enqueueAndSyncLead({
      leadModel: 'ContactInquiry',
      leadDoc: inquiry,
      payload: buildInquiryCrmPayload(inquiry, req),
    });
    const sourceLabel = inquiry.sourcePage || '/';
    const rows = [
      ['Name', inquiry.name],
      ['Email', inquiry.email],
      ['Phone', inquiry.phone || 'Not provided'],
      ['Inquiry Type', inquiry.inquiryType || 'contact'],
      ['Clinic', inquiry.clinicSlug || 'midtown-manhattan'],
      ['Source Page', sourceLabel],
      ['Source URL', inquiry.sourceUrl || 'N/A'],
      ['Message', inquiry.message],
    ];
    const htmlRows = rows
      .map(
        ([k, v]) =>
          `<tr><td style="padding:8px 12px;border-bottom:1px solid #e6e2da;font-weight:600;color:#1a1816;width:150px;">${escapeHtml(k)}</td><td style="padding:8px 12px;border-bottom:1px solid #e6e2da;color:#3d3a35;">${escapeHtml(v)}</td></tr>`
      )
      .join('');
    const siteBaseUrl = (
      process.env.SITE_URL && !process.env.SITE_URL.includes('localhost')
        ? process.env.SITE_URL
        : 'https://chiropractornyc.co'
    ).replace(/\/$/, '');
    const htmlTemplate = `
      <div style="font-family:Arial,sans-serif;max-width:620px;margin:0 auto;background:#faf8f4;padding:24px;border-radius:12px;border:1px solid #e6e2da;">
        <div style="margin-bottom:14px;">
          <img src="${siteBaseUrl}/New-Logo-findinjury-3.png" alt="FindInjuryCare.com" style="height:38px;width:auto;display:block;" />
        </div>
        <h2 style="margin:0 0 8px;color:#0d477a;">Find Injury Care — Inquiry Received</h2>
        <p style="margin:0 0 16px;color:#4b4640;font-size:14px;">Thank you ${escapeHtml(inquiry.name)}, Find Injury Care received your message and will reply shortly.</p>
        <table style="width:100%;border-collapse:collapse;background:#ffffff;border-radius:8px;overflow:hidden;border:1px solid #e6e2da;font-size:13px;">
          ${htmlRows}
        </table>
      </div>
    `;
    const plainText = rows.map(([k, v]) => `${k}: ${v}`).join('\n');
    const adminCopyEmail = (process.env.SMTP_ADMIN_EMAIL || 'jordanmedk@gmail.com').trim();

    await Promise.all([
      sendEmail({
        to: inquiry.email,
        subject: 'Find Injury Care — Inquiry Received',
        html: htmlTemplate,
        text: `Thank you ${inquiry.name}, Find Injury Care received your message and will reply shortly.\n\n${plainText}`,
      }),
      adminCopyEmail
        ? sendEmail({
            to: adminCopyEmail,
            replyTo: inquiry.email,
            subject: `[Copy] Find Injury Care — New Inquiry (${inquiry.name}) — Source: ${sourceLabel}`,
            html: htmlTemplate,
            text: plainText,
          })
        : Promise.resolve(),
    ]);
    return res.status(201).json({
      ok: true,
      message: 'Inquiry submitted successfully.',
      inquiry,
    });
  } catch (err) {
    if (err.name === 'ValidationError') {
      return res.status(400).json({
        ok: false,
        error: Object.values(err.errors).map((e) => e.message).join(' '),
      });
    }
    return next(err);
  }
});

export const adminInquiriesRouter = Router();
adminInquiriesRouter.use(requireAuth);

adminInquiriesRouter.get('/', requirePermission('inquiries', 'read'), async (req, res, next) => {
  try {
    const { status, search } = req.query;
    const filter = {};
    if (status && status !== 'all') filter.status = status;
    if (search) {
      const safeSearch = escapeRegex(search);
      filter.$or = [
        { name: { $regex: safeSearch, $options: 'i' } },
        { email: { $regex: safeSearch, $options: 'i' } },
        { message: { $regex: safeSearch, $options: 'i' } },
      ];
    }
    const inquiries = await ContactInquiry.find(filter).sort({ createdAt: -1 }).limit(200).lean();
    return res.json({ ok: true, count: inquiries.length, inquiries });
  } catch (err) {
    return next(err);
  }
});

adminInquiriesRouter.get('/export/csv', requirePermission('inquiries', 'read'), async (_req, res, next) => {
  try {
    const rows = await ContactInquiry.find().sort({ createdAt: -1 }).lean();
    const headers = ['name', 'email', 'phone', 'clinicSlug', 'message', 'status', 'createdAt'];
    const esc = (v) => `"${String(v ?? '').replace(/"/g, '""')}"`;
    const csv = [headers.join(','), ...rows.map((r) => headers.map((h) => esc(r[h])).join(','))].join('\n');
    res.setHeader('Content-Type', 'text/csv');
    res.setHeader('Content-Disposition', 'attachment; filename="inquiries-export.csv"');
    return res.send(csv);
  } catch (err) {
    return next(err);
  }
});

adminInquiriesRouter.patch('/:id', requirePermission('inquiries', 'update'), async (req, res, next) => {
  try {
    const { status, adminNotes } = req.body || {};
    const updates = {};
    if (status) updates.status = status;
    if (typeof adminNotes === 'string') updates.adminNotes = adminNotes;
    const inquiry = await ContactInquiry.findByIdAndUpdate(req.params.id, updates, {
      new: true,
      runValidators: true,
    });
    if (!inquiry) return res.status(404).json({ ok: false, error: 'Inquiry not found.' });
    await recordAudit(req, {
      action: 'UPDATE',
      module: 'inquiries',
      targetId: inquiry._id,
      summary: `Updated inquiry from ${inquiry.name}`,
    });
    return res.json({ ok: true, inquiry });
  } catch (err) {
    return next(err);
  }
});

adminInquiriesRouter.post('/bulk-delete', requirePermission('inquiries', 'delete'), async (req, res, next) => {
  try {
    const { ids } = req.body || {};
    if (!Array.isArray(ids) || !ids.length) {
      return res.status(400).json({ ok: false, error: 'Please select at least one inquiry to delete.' });
    }
    const validIds = ids.filter((id) => mongoose.Types.ObjectId.isValid(String(id)));
    if (!validIds.length) {
      return res.status(400).json({ ok: false, error: 'No valid inquiry IDs provided.' });
    }
    const result = await ContactInquiry.deleteMany({ _id: { $in: validIds } });
    await recordAudit(req, {
      action: 'BULK_DELETE',
      module: 'inquiries',
      summary: `Bulk deleted ${result.deletedCount || 0} inquiries`,
    });
    return res.json({ ok: true, deletedCount: result.deletedCount || 0 });
  } catch (err) {
    return next(err);
  }
});

adminInquiriesRouter.delete('/all', requirePermission('inquiries', 'delete'), async (req, res, next) => {
  try {
    const result = await ContactInquiry.deleteMany({});
    await recordAudit(req, {
      action: 'DELETE_ALL',
      module: 'inquiries',
      summary: `Deleted all ${result.deletedCount || 0} inquiries`,
    });
    return res.json({ ok: true, deletedCount: result.deletedCount || 0 });
  } catch (err) {
    return next(err);
  }
});

adminInquiriesRouter.delete('/:id', requirePermission('inquiries', 'delete'), async (req, res, next) => {
  try {
    const inquiry = await ContactInquiry.findByIdAndDelete(req.params.id);
    if (!inquiry) return res.status(404).json({ ok: false, error: 'Inquiry not found.' });
    return res.json({ ok: true });
  } catch (err) {
    return next(err);
  }
});

export default publicInquiriesRouter;
