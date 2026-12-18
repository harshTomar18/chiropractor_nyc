import { Router } from 'express';
import Appointment from '../models/Appointment.js';
import DoctorCallClick from '../models/DoctorCallClick.js';
import { getDBStatus } from '../config/db.js';
import { requireAuth, requirePermission } from '../middleware/auth.js';
import { publicFormLimiter } from '../middleware/rateLimit.js';
import { isValidGooglePlaceId } from '../services/externalDoctorService.js';
import { recordAudit } from '../utils/audit.js';
import { sendEmail } from '../utils/mailer.js';
import { escapeRegex } from '../utils/sanitize.js';

const escapeHtml = (str) =>
  String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');

function resolveSourceInfo(req, payload) {
  const referer = req.get('referer') || '';
  let sourcePage = String(payload.sourcePage || '').trim();
  let sourceUrl = String(payload.sourceUrl || '').trim();
  if (!sourceUrl && referer) sourceUrl = referer;
  if (!sourcePage && referer) {
    try {
      const parsed = new URL(referer);
      sourcePage = `${parsed.pathname}${parsed.search}`;
    } catch {
      sourcePage = referer;
    }
  }
  return { sourcePage: sourcePage || '/', sourceUrl };
}

export const publicAppointmentsRouter = Router();

publicAppointmentsRouter.post('/', publicFormLimiter, async (req, res, next) => {
  try {
    if (!getDBStatus().connected) {
      return res.status(503).json({
        ok: false,
        error: 'Database is currently unavailable. Please try again shortly.',
      });
    }

    const payload = { ...req.body };
    const { sourcePage, sourceUrl } = resolveSourceInfo(req, payload);
    payload.sourcePage = sourcePage;
    payload.sourceUrl = sourceUrl;
    if (typeof payload.phone === 'string') payload.phone = payload.phone.replace(/\D/g, '');
    if (typeof payload.zipCode === 'string') payload.zipCode = payload.zipCode.replace(/\D/g, '');

    const isExternal =
      payload.source === 'external_google_places' ||
      payload.doctorType === 'external' ||
      Boolean(payload.externalPlaceId);

    if (isExternal) {
      if (!isValidGooglePlaceId(payload.externalPlaceId || '')) {
        return res.status(400).json({
          ok: false,
          error: 'A valid Google Place ID is required for external provider inquiries.',
        });
      }
      if (!payload.externalDoctorName || !String(payload.externalDoctorName).trim()) {
        return res.status(400).json({
          ok: false,
          error: 'External doctor/listing name is required.',
        });
      }

      payload.doctorType = 'external';
      payload.source = 'external_google_places';
      // External inquiries ALWAYS start in pending_admin_review and can never be auto-confirmed
      payload.status = 'pending_admin_review';
      payload.doctorName = payload.externalDoctorName;

      if (payload.email && payload.preferredDate && payload.preferredTime) {
        const dupExternal = await Appointment.findOne({
          email: String(payload.email).trim().toLowerCase(),
          externalPlaceId: payload.externalPlaceId.trim(),
          preferredDate: payload.preferredDate,
          preferredTime: payload.preferredTime,
          status: { $nin: ['rejected', 'closed', 'cancelled'] },
        });
        if (dupExternal) {
          return res.status(409).json({
            ok: false,
            error: 'You already submitted an inquiry for this provider at the same date and time.',
          });
        }
      }
    } else {
      payload.doctorType = 'internal';
      if (payload.status && payload.status !== 'pending') {
        payload.status = 'pending';
      }

      if (payload.doctorId && payload.preferredDate && payload.preferredTime) {
        const duplicate = await Appointment.findOne({
          doctorId: payload.doctorId,
          preferredDate: payload.preferredDate,
          preferredTime: payload.preferredTime,
          status: { $in: ['pending', 'confirmed'] },
        });
        if (duplicate) {
          return res.status(409).json({
            ok: false,
            error: 'This doctor already has an active appointment at that date and time. Please select another slot.',
          });
        }
      }
    }

    const appointment = await Appointment.create(payload);

    if (payload.callClickId) {
      DoctorCallClick.findByIdAndUpdate(payload.callClickId, {
        formSubmitted: true,
        patientName: appointment.name || '',
        patientPhone: appointment.phone || '',
        patientEmail: appointment.email || '',
      }).catch(() => {});
    }

    const providerLabel = isExternal
      ? appointment.externalDoctorName
      : appointment.doctorName || 'Any Available Specialist';
    const locationLabel = isExternal
      ? appointment.externalDoctorAddress || appointment.locationName || 'NYC'
      : appointment.locationName || appointment.locationSlug || 'NYC';
    const sourceLabel = appointment.sourcePage || appointment.source || 'Website';
    const sourceDisplay = appointment.sourceUrl
      ? `${sourceLabel} (${appointment.sourceUrl})`
      : sourceLabel;
    const conditionsText = (appointment.conditions || []).join(', ') || 'None specified';

    const detailsRows = [
      ['Booking Type', isExternal ? 'External Provider Inquiry (Pending Review)' : 'Registered Chiropractor Appointment'],
      ['Patient Name', appointment.name],
      ['Phone', appointment.phone],
      ['Email', appointment.email],
      ['Doctor / Clinic', providerLabel],
      ['Location', locationLabel],
      ['Preferred Date', appointment.preferredDate || 'Flexible'],
      ['Preferred Time', appointment.preferredTime || 'Flexible'],
      ['Conditions', conditionsText],
      ['Source Page', appointment.sourcePage || '/'],
      ['Source URL', appointment.sourceUrl || 'N/A'],
      ['Booking Channel', appointment.source || 'modal'],
      ...(appointment.message ? [['Notes', appointment.message]] : []),
    ];

    const htmlRows = detailsRows
      .map(
        ([k, v]) =>
          `<tr><td style="padding:8px 12px;border-bottom:1px solid #e6e2da;font-weight:600;color:#1a1816;width:160px;">${escapeHtml(k)}</td><td style="padding:8px 12px;border-bottom:1px solid #e6e2da;color:#3d3a35;">${escapeHtml(v)}</td></tr>`
      )
      .join('');

    const htmlTemplate = `
      <div style="font-family:Arial,sans-serif;max-width:620px;margin:0 auto;background:#faf8f4;padding:24px;border-radius:12px;border:1px solid #e6e2da;">
        <h2 style="margin:0 0 8px;color:#1e4d3b;">chiropractorsnyc.co — ${isExternal ? 'Provider Inquiry Received' : 'Appointment Request Received'}</h2>
        <p style="margin:0 0 16px;color:#4b4640;font-size:14px;">
          ${isExternal
            ? `Thank you ${escapeHtml(appointment.name)}. Your inquiry regarding <strong>${escapeHtml(providerLabel)}</strong> has been received and is pending manual review by our care coordination team.`
            : `Thank you ${escapeHtml(appointment.name)}. Your appointment request${appointment.doctorName ? ` with <strong>${escapeHtml(appointment.doctorName)}</strong>` : ''} has been received.`}
        </p>
        <table style="width:100%;border-collapse:collapse;background:#ffffff;border-radius:8px;overflow:hidden;border:1px solid #e6e2da;font-size:13px;">
          ${htmlRows}
        </table>
      </div>
    `;

    const plainText = [
      isExternal
        ? `Thank you ${appointment.name}. Your inquiry regarding ${providerLabel} has been received and is pending manual review.`
        : `Thank you ${appointment.name}. Your evaluation request${appointment.doctorName ? ` with ${appointment.doctorName}` : ''} has been received.`,
      '',
      ...detailsRows.map(([k, v]) => `${k}: ${v}`),
    ].join('\n');

    const adminCopyEmail = (process.env.SMTP_ADMIN_EMAIL || 'jordanmedk@gmail.com').trim();
    const subjectBase = isExternal
      ? `chiropractorsnyc.co — External Provider Inquiry (${providerLabel})`
      : `chiropractorsnyc.co — New Booking Request (${appointment.name})`;

    await Promise.all([
      sendEmail({
        to: appointment.email,
        subject: isExternal
          ? 'chiropractorsnyc.co — External Provider Inquiry Received (Pending Admin Review)'
          : 'chiropractorsnyc.co — Appointment Request Received',
        html: htmlTemplate,
        text: plainText,
      }),
      adminCopyEmail
        ? sendEmail({
            to: adminCopyEmail,
            replyTo: appointment.email,
            subject: `[Copy] ${subjectBase} — Source: ${sourceLabel}`,
            html: htmlTemplate,
            text: `${plainText}\n\nSubmitted From: ${sourceDisplay}`,
          })
        : Promise.resolve(),
    ]);

    return res.status(201).json({
      ok: true,
      message: isExternal
        ? 'Inquiry submitted for admin review. Our team will coordinate and follow up with you.'
        : 'Appointment request saved successfully.',
      appointment,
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

export const adminAppointmentsRouter = Router();
adminAppointmentsRouter.use(requireAuth);

adminAppointmentsRouter.get('/', requirePermission('appointments', 'read'), async (req, res, next) => {
  try {
    const { status, doctorId, doctorType, date, search } = req.query;
    const filter = {};
    if (status && status !== 'all') filter.status = status;
    if (doctorId && doctorId !== 'all') filter.doctorId = doctorId;
    if (doctorType && doctorType !== 'all') filter.doctorType = doctorType;
    if (date) filter.preferredDate = date;
    if (search) {
      const safeSearch = escapeRegex(search);
      filter.$or = [
        { name: { $regex: safeSearch, $options: 'i' } },
        { email: { $regex: safeSearch, $options: 'i' } },
        { phone: { $regex: safeSearch, $options: 'i' } },
        { externalDoctorName: { $regex: safeSearch, $options: 'i' } },
        { doctorName: { $regex: safeSearch, $options: 'i' } },
      ];
    }
    const appointments = await Appointment.find(filter).sort({ createdAt: -1 }).limit(200).lean();
    return res.json({ ok: true, count: appointments.length, appointments });
  } catch (err) {
    return next(err);
  }
});

adminAppointmentsRouter.get('/export/csv', requirePermission('appointments', 'read'), async (_req, res, next) => {
  try {
    const rows = await Appointment.find().sort({ createdAt: -1 }).lean();
    const headers = ['name', 'phone', 'email', 'doctorName', 'locationName', 'preferredDate', 'preferredTime', 'status', 'createdAt'];
    const esc = (v) => `"${String(v ?? '').replace(/"/g, '""')}"`;
    const csv = [headers.join(','), ...rows.map((r) => headers.map((h) => esc(r[h])).join(','))].join('\n');
    res.setHeader('Content-Type', 'text/csv');
    res.setHeader('Content-Disposition', 'attachment; filename="appointments-export.csv"');
    return res.send(csv);
  } catch (err) {
    return next(err);
  }
});

adminAppointmentsRouter.patch('/:id', requirePermission('appointments', 'update'), async (req, res, next) => {
  try {
    const { status, adminNotes, preferredDate, preferredTime, doctorId, doctorName, followUpNote } = req.body || {};
    const updates = {};
    if (status) updates.status = status;
    if (typeof adminNotes === 'string') updates.adminNotes = adminNotes;
    if (preferredDate) updates.preferredDate = preferredDate;
    if (preferredTime) updates.preferredTime = preferredTime;
    if (doctorId !== undefined) updates.doctorId = doctorId;
    if (doctorName !== undefined) updates.doctorName = doctorName;

    const updateOps = { $set: updates };
    if (followUpNote && String(followUpNote).trim()) {
      updateOps.$push = {
        followUpLog: {
          note: String(followUpNote).trim(),
          by: req.user?.email || req.user?.name || 'Admin',
          at: new Date(),
        },
      };
    }

    const updated = await Appointment.findByIdAndUpdate(req.params.id, updateOps, {
      new: true,
      runValidators: true,
    });
    if (!updated) return res.status(404).json({ ok: false, error: 'Appointment not found.' });

    await recordAudit(req, {
      action: 'UPDATE',
      module: 'appointments',
      targetId: updated._id,
      summary: `Updated appointment for ${updated.name} -> ${updated.status}`,
    });

    if (status === 'confirmed' || status === 'cancelled') {
      await sendEmail({
        to: updated.email,
        subject: `Chiropractor NYC — Appointment ${status.toUpperCase()}`,
        text: `Hello ${updated.name}, your appointment status is now ${status}.`,
      });
    }

    return res.json({ ok: true, appointment: updated });
  } catch (err) {
    return next(err);
  }
});

adminAppointmentsRouter.delete('/:id', requirePermission('appointments', 'delete'), async (req, res, next) => {
  try {
    const doc = await Appointment.findByIdAndDelete(req.params.id);
    if (!doc) return res.status(404).json({ ok: false, error: 'Appointment not found.' });
    return res.json({ ok: true });
  } catch (err) {
    return next(err);
  }
});

export default publicAppointmentsRouter;
