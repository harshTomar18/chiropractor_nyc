import { Router } from 'express';
import mongoose from 'mongoose';
import Appointment from '../models/Appointment.js';
import Doctor from '../models/Doctor.js';
import DoctorCallClick from '../models/DoctorCallClick.js';
import { getDBStatus } from '../config/db.js';
import { requireAuth, requirePermission } from '../middleware/auth.js';
import { publicFormLimiter } from '../middleware/rateLimit.js';
import { isValidGooglePlaceId } from '../services/externalDoctorService.js';
import { recordAudit } from '../utils/audit.js';
import { sendEmail } from '../utils/mailer.js';
import { escapeRegex } from '../utils/sanitize.js';
import { buildAppointmentCrmPayload, enqueueAndSyncLead } from '../services/crmSyncService.js';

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

    await enqueueAndSyncLead({
      leadModel: 'Appointment',
      leadDoc: appointment,
      payload: buildAppointmentCrmPayload(appointment, req),
    });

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
      ['Patient Name', appointment.name],
      ['Phone', appointment.phone],
      ['Email', appointment.email],
      ...(appointment.zipCode ? [['ZIP Code', appointment.zipCode]] : []),
      ['Doctor / Clinic', providerLabel],
      ['Location', locationLabel],
      ['Preferred Date', appointment.preferredDate || 'Flexible'],
      ['Conditions', conditionsText],
      ...(appointment.message ? [['Notes', appointment.message]] : []),
    ];

    const htmlRows = detailsRows
      .map(
        ([k, v]) =>
          `<tr><td style="padding:8px 12px;border-bottom:1px solid #e6e2da;font-weight:600;color:#1a1816;width:160px;">${escapeHtml(k)}</td><td style="padding:8px 12px;border-bottom:1px solid #e6e2da;color:#3d3a35;">${escapeHtml(v)}</td></tr>`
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
        <h2 style="margin:0 0 8px;color:#0d477a;">Find Injury Care — ${isExternal ? 'Provider Inquiry Received' : 'Appointment Request Received'}</h2>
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
      ? `Find Injury Care — External Provider Inquiry (${providerLabel})`
      : `Find Injury Care — New Booking Request (${appointment.name})`;

    let matchedDoctor = null;
    if (!isExternal && appointment.doctorId) {
      matchedDoctor = await Doctor.findOne({ id: String(appointment.doctorId).toLowerCase().trim() })
        .select('name contactEmail')
        .lean();
    }
    const doctorEmail = matchedDoctor?.contactEmail?.trim() || '';
    const hasValidDoctorEmail = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(doctorEmail);

    const receivedNyTime = `${new Intl.DateTimeFormat('en-US', {
      timeZone: 'America/New_York',
      month: 'short',
      day: 'numeric',
      year: 'numeric',
      hour: 'numeric',
      minute: '2-digit',
      hour12: true,
    }).format(new Date())} (New York time)`;

    const doctorDisplayName = matchedDoctor?.name || providerLabel;
    const reasonForVisit =
      conditionsText !== 'None specified'
        ? conditionsText
        : appointment.message || 'Chiropractic Consultation';
    const isCallRequest =
      appointment.source === 'call_button' ||
      appointment.source === 'call_modal' ||
      Boolean(payload.callClickId);
    const requestTypeLabel = isCallRequest ? 'Call Button' : 'Appointment';
    const safeTelHref = String(appointment.phone || '').replace(/[^\d+]/g, '');

    const doctorEmailRows = [
      ['Doctor', escapeHtml(doctorDisplayName)],
      ['Patient name', escapeHtml(appointment.name)],
      [
        'Phone',
        `<a href="tel:${escapeHtml(safeTelHref)}" style="color:#0b66c3;text-decoration:none;">${escapeHtml(appointment.phone)}</a>`,
      ],
      [
        'Email',
        `<a href="mailto:${escapeHtml(appointment.email)}" style="color:#0b66c3;text-decoration:none;">${escapeHtml(appointment.email)}</a>`,
      ],
      ...(appointment.zipCode ? [['ZIP code', escapeHtml(appointment.zipCode)]] : []),
      ...(appointment.preferredDate
        ? [['Preferred date', escapeHtml(appointment.preferredDate)]]
        : []),
      ['Reason for visit', escapeHtml(reasonForVisit)],
      ['Request', escapeHtml(requestTypeLabel)],
      ['Received', escapeHtml(receivedNyTime)],
    ];

    const doctorHtmlTemplate = `
      <div style="font-family:Arial,Helvetica,sans-serif;background:#f3f6fa;padding:28px 16px;">
        <div style="max-width:560px;margin:0 auto;background:#ffffff;border-radius:12px;overflow:hidden;border:1px solid #e2e8f0;box-shadow:0 4px 16px rgba(13,34,48,0.06);">
          <div style="padding:18px 24px;background:#ffffff;">
            <img src="${siteBaseUrl}/New-Logo-findinjury-3.png" alt="FindInjuryCare.com" style="height:40px;width:auto;display:block;" />
          </div>
          <div style="background:#0d477a;padding:20px 24px;color:#ffffff;">
            <h1 style="margin:0;font-size:21px;font-weight:700;line-height:1.25;">${isCallRequest ? 'New call request' : 'New appointment request'}</h1>
            <p style="margin:5px 0 0;font-size:14px;color:#dce9f7;">For ${escapeHtml(doctorDisplayName)}</p>
          </div>
          <div style="padding:12px 24px 22px;">
            <table style="width:100%;border-collapse:collapse;font-size:14px;">
              ${doctorEmailRows
                .map(
                  ([label, valHtml]) => `
                <tr>
                  <td style="padding:12px 8px 12px 0;border-bottom:1px solid #e5e7eb;color:#6b7280;width:150px;vertical-align:top;">${label}</td>
                  <td style="padding:12px 0;border-bottom:1px solid #e5e7eb;color:#111827;font-weight:500;">${valHtml}</td>
                </tr>`
                )
                .join('')}
            </table>
            <div style="margin-top:22px;">
              <a href="tel:${escapeHtml(safeTelHref)}" style="display:inline-block;background:#0b66c3;color:#ffffff;text-decoration:none;font-weight:700;font-size:14px;padding:11px 20px;border-radius:8px;margin-right:10px;">Call patient</a>
              <a href="mailto:${escapeHtml(appointment.email)}" style="display:inline-block;background:#ffffff;color:#0b66c3;text-decoration:none;font-weight:700;font-size:14px;padding:10px 18px;border-radius:8px;border:1px solid #0b66c3;">Reply by email</a>
            </div>
          </div>
          <div style="padding:16px 24px;background:#f9fafb;border-top:1px solid #e5e7eb;font-size:12px;line-height:1.5;color:#6b7280;">
            Sent by <a href="https://findinjurycare.com/" target="_blank" rel="noreferrer" style="color:#0b66c3;font-weight:700;text-decoration:none;">Find Injury Care</a>. This email contains personal details. Please use them only to answer this request.
          </div>
        </div>
      </div>
    `;

    const doctorPlainText = [
      `${isCallRequest ? 'New call request' : 'New appointment request'} — For ${doctorDisplayName}`,
      '',
      `Doctor: ${doctorDisplayName}`,
      `Patient name: ${appointment.name}`,
      `Phone: ${appointment.phone}`,
      `Email: ${appointment.email}`,
      ...(appointment.zipCode ? [`ZIP code: ${appointment.zipCode}`] : []),
      ...(appointment.preferredDate ? [`Preferred date: ${appointment.preferredDate}`] : []),
      `Reason for visit: ${reasonForVisit}`,
      `Request: ${requestTypeLabel}`,
      `Received: ${receivedNyTime}`,
      '',
      'Sent by Find Injury Care (https://findinjurycare.com/). This email contains personal details. Please use them only to answer this request.',
    ].join('\n');

    const findInjuryFrom = `Find Injury Care <${process.env.SMTP_USER || 'info@chiropractorsnearme.co'}>`;

    await Promise.all([
      sendEmail({
        to: appointment.email,
        subject: isExternal
          ? 'Find Injury Care — External Provider Inquiry Received (Pending Admin Review)'
          : 'Find Injury Care — Appointment Request Received',
        html: htmlTemplate,
        text: plainText,
      }),
      adminCopyEmail
        ? sendEmail({
            from: findInjuryFrom,
            to: adminCopyEmail,
            replyTo: appointment.email,
            subject: `[Copy] ${subjectBase} — Source: ${sourceLabel}`,
            html: doctorHtmlTemplate,
            text: `${doctorPlainText}\n\nSubmitted From: ${sourceDisplay}`,
          })
        : Promise.resolve(),
      hasValidDoctorEmail
        ? sendEmail({
            from: findInjuryFrom,
            to: doctorEmail,
            replyTo: appointment.email,
            subject: `${isCallRequest ? 'New call request' : 'New appointment request'} for ${doctorDisplayName} — ${appointment.name}`,
            html: doctorHtmlTemplate,
            text: doctorPlainText,
          })
        : Promise.resolve(),
    ]);

    return res.status(201).json({
      ok: true,
      message: isExternal
        ? 'Inquiry submitted for directory review. You will be contacted with next steps.'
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
        subject: `Find Injury Care — Appointment ${status.toUpperCase()}`,
        text: `Hello ${updated.name}, your appointment status is now ${status}.`,
      });
    }

    return res.json({ ok: true, appointment: updated });
  } catch (err) {
    return next(err);
  }
});

adminAppointmentsRouter.post('/bulk-delete', requirePermission('appointments', 'delete'), async (req, res, next) => {
  try {
    const { ids } = req.body || {};
    if (!Array.isArray(ids) || !ids.length) {
      return res.status(400).json({ ok: false, error: 'Please select at least one record to delete.' });
    }
    const validIds = ids.filter((id) => mongoose.Types.ObjectId.isValid(String(id)));
    if (!validIds.length) {
      return res.status(400).json({ ok: false, error: 'No valid IDs provided.' });
    }
    const result = await Appointment.deleteMany({ _id: { $in: validIds } });
    await recordAudit(req, {
      action: 'BULK_DELETE',
      module: 'appointments',
      summary: `Bulk deleted ${result.deletedCount || 0} appointments/inquiries`,
    });
    return res.json({ ok: true, deletedCount: result.deletedCount || 0 });
  } catch (err) {
    return next(err);
  }
});

adminAppointmentsRouter.delete('/all', requirePermission('appointments', 'delete'), async (req, res, next) => {
  try {
    const result = await Appointment.deleteMany({});
    await recordAudit(req, {
      action: 'DELETE_ALL',
      module: 'appointments',
      summary: `Deleted all ${result.deletedCount || 0} appointments/inquiries`,
    });
    return res.json({ ok: true, deletedCount: result.deletedCount || 0 });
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
