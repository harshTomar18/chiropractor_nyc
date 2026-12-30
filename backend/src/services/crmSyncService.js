import { getDBStatus } from '../config/db.js';
import CrmOutboxEvent from '../models/CrmOutboxEvent.js';

const WORKER_INTERVAL_MS = 60 * 1000;
const INITIAL_DELAY_MS = 10 * 1000;
const STALE_LOCK_MS = 2 * 60 * 1000;
const REQUEST_TIMEOUT_MS = 15 * 1000;
const BASE_BACKOFF_MS = 30 * 1000;
const MAX_BACKOFF_MS = 6 * 60 * 60 * 1000;
const MISSING_CONFIG_RETRY_MS = 5 * 60 * 1000;

let workerInterval = null;
let workerInitTimer = null;
let isSweeping = false;
let warnedMissingConfig = false;

function getCrmConfig() {
  const baseUrl = String(process.env.CRM_BASE_URL || '').trim().replace(/\/+$/, '');
  const apiKey = String(process.env.CRM_API_KEY || '').trim();
  return {
    baseUrl,
    apiKey,
    endpoint: baseUrl ? `${baseUrl}/api/v1/integrations/leads` : '',
    configured: Boolean(baseUrl && apiKey),
  };
}

function getSiteBaseUrl() {
  const envUrl = String(process.env.SITE_URL || '').trim().replace(/\/+$/, '');
  if (envUrl && !envUrl.includes('localhost')) return envUrl;
  return 'https://chiropractornyc.co';
}

function resolvePageUrl(sourceUrl = '', sourcePage = '') {
  const rawUrl = String(sourceUrl || '').trim();
  if (/^https?:\/\//i.test(rawUrl)) return rawUrl;
  const siteBase = getSiteBaseUrl();
  const rawPage = String(sourcePage || '/').trim() || '/';
  return `${siteBase}${rawPage.startsWith('/') ? '' : '/'}${rawPage}`;
}

export function extractUtm(req, pageUrl = '') {
  const bodyUtm = req?.body?.utm && typeof req.body.utm === 'object' ? req.body.utm : {};
  let urlParams = null;

  if (pageUrl) {
    try {
      urlParams = new URL(pageUrl).searchParams;
    } catch {
      urlParams = null;
    }
  }

  const pick = (key, queryKey) =>
    String(bodyUtm[key] ?? urlParams?.get(queryKey) ?? '').trim();

  return {
    source: pick('source', 'utm_source'),
    medium: pick('medium', 'utm_medium'),
    campaign: pick('campaign', 'utm_campaign'),
    term: pick('term', 'utm_term'),
    content: pick('content', 'utm_content'),
  };
}

export function buildInquiryCrmPayload(inquiry, req) {
  const pageUrl = resolvePageUrl(inquiry.sourceUrl, inquiry.sourcePage);
  const formNameMap = {
    contact: 'Contact Form',
    appointment: 'Appointment Inquiry Form',
    service: 'Service Inquiry Form',
    insurance: 'Insurance Inquiry Form',
  };

  return {
    name: String(inquiry.name || '').trim(),
    email: String(inquiry.email || '').trim(),
    phone: String(inquiry.phone || '').trim(),
    message: String(inquiry.message || '').trim(),
    source: 'website_form',
    formName: formNameMap[inquiry.inquiryType] || 'Contact Form',
    pageUrl,
    externalLeadId: String(inquiry._id),
    utm: extractUtm(req, pageUrl),
    metadata: {
      leadType: 'contact_inquiry',
      inquiryType: inquiry.inquiryType || 'contact',
      clinicSlug: inquiry.clinicSlug || '',
      conditions: Array.isArray(inquiry.conditions) ? inquiry.conditions : [],
      sourcePage: inquiry.sourcePage || '/',
    },
  };
}

export function buildAppointmentCrmPayload(appointment, req) {
  const pageUrl = resolvePageUrl(appointment.sourceUrl, appointment.sourcePage);
  const doctorName = appointment.doctorName || appointment.externalDoctorName || '';
  const locationName =
    appointment.locationName ||
    appointment.externalDoctorAddress ||
    appointment.locationSlug ||
    '';

  const summaryParts = [
    doctorName ? `Doctor: ${doctorName}` : '',
    locationName ? `Location: ${locationName}` : '',
    appointment.preferredDate ? `Preferred Date: ${appointment.preferredDate}` : '',
    appointment.preferredTime ? `Preferred Time: ${appointment.preferredTime}` : '',
    Array.isArray(appointment.conditions) && appointment.conditions.length
      ? `Conditions: ${appointment.conditions.join(', ')}`
      : '',
  ].filter(Boolean);

  const formName =
    appointment.doctorType === 'external'
      ? 'External Provider Inquiry Form'
      : appointment.source === 'call_modal' || appointment.source === 'call_button'
        ? 'Call Request Form'
        : appointment.source === 'ai-assistant'
          ? 'AI Assistant Booking Form'
          : 'Appointment Form';

  return {
    name: String(appointment.name || '').trim(),
    email: String(appointment.email || '').trim(),
    phone: String(appointment.phone || '').trim(),
    message:
      String(appointment.message || '').trim() ||
      summaryParts.join(' | ') ||
      'Appointment Request',
    source: 'website_form',
    formName,
    pageUrl,
    externalLeadId: String(appointment._id),
    utm: extractUtm(req, pageUrl),
    metadata: {
      leadType: 'appointment',
      formSource: appointment.source || 'modal',
      doctorType: appointment.doctorType || 'internal',
      doctorId: appointment.doctorId || '',
      doctorName,
      externalPlaceId: appointment.externalPlaceId || '',
      locationSlug: appointment.locationSlug || '',
      locationName,
      specialtySlug: appointment.specialtySlug || '',
      specialtyName: appointment.specialtyName || '',
      zipCode: appointment.zipCode || '',
      preferredDate: appointment.preferredDate || '',
      preferredTime: appointment.preferredTime || '',
      conditions: Array.isArray(appointment.conditions) ? appointment.conditions : [],
      sourcePage: appointment.sourcePage || '/',
    },
  };
}

export function computeBackoffMs(attempts, retryAfterHeader = '') {
  const expDelay = Math.min(
    MAX_BACKOFF_MS,
    BASE_BACKOFF_MS * Math.pow(2, Math.max(0, Number(attempts || 1) - 1))
  );
  const jitter = Math.floor(Math.random() * 5000);
  let delay = expDelay + jitter;

  if (retryAfterHeader) {
    const seconds = Number(retryAfterHeader);
    if (Number.isFinite(seconds) && seconds > 0) {
      delay = Math.max(delay, Math.min(MAX_BACKOFF_MS, seconds * 1000));
    }
  }

  return delay;
}

function extractCrmLeadId(data) {
  if (!data || typeof data !== 'object') return '';
  const candidate =
    data.crmLeadId ??
    data.leadId ??
    data.data?.crmLeadId ??
    data.data?.leadId ??
    data.data?.lead?._id ??
    data.data?.lead?.id ??
    data.data?._id ??
    data.data?.id ??
    data.lead?._id ??
    data.lead?.id ??
    data._id ??
    data.id ??
    '';
  return candidate ? String(candidate) : '';
}

function extractDuplicateFlag(data) {
  if (!data || typeof data !== 'object') return false;
  return Boolean(
    data.duplicate ||
      data.isDuplicate ||
      data.idempotent ||
      data.data?.duplicate ||
      data.data?.isDuplicate ||
      data.data?.idempotent
  );
}

function isRetryableStatus(statusCode) {
  return statusCode === 408 || statusCode === 429 || (statusCode >= 500 && statusCode <= 599);
}

async function claimOutboxEvent(eventId) {
  const now = new Date();
  const staleCutoff = new Date(now.getTime() - STALE_LOCK_MS);
  return CrmOutboxEvent.findOneAndUpdate(
    {
      _id: eventId,
      $or: [
        { status: 'pending', nextRetryAt: { $lte: now } },
        { status: 'processing', lockedAt: { $lte: staleCutoff } },
      ],
    },
    {
      $set: { status: 'processing', lockedAt: now },
      $inc: { attempts: 1 },
    },
    { new: true }
  );
}

export async function dispatchCrmOutboxEvent(eventId) {
  if (!eventId || !getDBStatus().connected) return null;

  const config = getCrmConfig();
  if (!config.configured) {
    if (!warnedMissingConfig) {
      warnedMissingConfig = true;
      console.warn('[CRM Sync] CRM_BASE_URL or CRM_API_KEY is not configured; events remain pending in outbox.');
    }
    await CrmOutboxEvent.findOneAndUpdate(
      { _id: eventId, status: 'pending' },
      { $set: { nextRetryAt: new Date(Date.now() + MISSING_CONFIG_RETRY_MS), lastError: 'CRM credentials not configured' } }
    ).catch(() => {});
    return null;
  }
  warnedMissingConfig = false;

  const event = await claimOutboxEvent(eventId);
  if (!event) return null;

  try {
    // Strip websiteId defensively if ever present
    const body = { ...(event.payload || {}) };
    delete body.websiteId;

    const response = await fetch(config.endpoint, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-API-Key': config.apiKey,
        'Idempotency-Key': String(event.idempotencyKey),
      },
      body: JSON.stringify(body),
      signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
    });

    const rawText = await response.text().catch(() => '');
    let data = null;
    if (rawText) {
      try {
        data = JSON.parse(rawText);
      } catch {
        data = { raw: rawText.slice(0, 500) };
      }
    }

    if (response.ok) {
      const crmLeadId = extractCrmLeadId(data);
      const isDuplicate = extractDuplicateFlag(data);
      await CrmOutboxEvent.findByIdAndUpdate(event._id, {
        $set: {
          status: 'synced',
          crmLeadId,
          isDuplicate,
          lastStatusCode: response.status,
          lastError: '',
          lastResponse: data,
          syncedAt: new Date(),
          lockedAt: null,
        },
      });
      return { ok: true, status: 'synced', statusCode: response.status, crmLeadId, isDuplicate };
    }

    const errSummary =
      (data && (data.error || data.message)) ||
      `HTTP ${response.status}: ${rawText.slice(0, 200)}`;
    const retryable = isRetryableStatus(response.status);
    const exhausted = event.attempts >= event.maxAttempts;

    if (retryable && !exhausted) {
      const backoffMs = computeBackoffMs(event.attempts, response.headers.get('retry-after') || '');
      await CrmOutboxEvent.findByIdAndUpdate(event._id, {
        $set: {
          status: 'pending',
          nextRetryAt: new Date(Date.now() + backoffMs),
          lastStatusCode: response.status,
          lastError: String(errSummary).slice(0, 500),
          lastResponse: data,
          lockedAt: null,
        },
      });
      console.warn(
        `[CRM Sync] Lead ${event.externalLeadId} got HTTP ${response.status}; retry #${event.attempts} scheduled in ${Math.round(backoffMs / 1000)}s.`
      );
      return { ok: false, status: 'pending', statusCode: response.status, error: errSummary };
    }

    await CrmOutboxEvent.findByIdAndUpdate(event._id, {
      $set: {
        status: 'failed',
        lastStatusCode: response.status,
        lastError: String(errSummary).slice(0, 500),
        lastResponse: data,
        lockedAt: null,
      },
    });
    console.error(
      `[CRM Sync] Lead ${event.externalLeadId} marked failed (HTTP ${response.status}, attempts=${event.attempts}): ${errSummary}`
    );
    return { ok: false, status: 'failed', statusCode: response.status, error: errSummary };
  } catch (err) {
    const errMsg = err?.message || String(err);
    const exhausted = event.attempts >= event.maxAttempts;

    if (!exhausted) {
      const backoffMs = computeBackoffMs(event.attempts);
      await CrmOutboxEvent.findByIdAndUpdate(event._id, {
        $set: {
          status: 'pending',
          nextRetryAt: new Date(Date.now() + backoffMs),
          lastStatusCode: null,
          lastError: errMsg.slice(0, 500),
          lockedAt: null,
        },
      });
      console.warn(
        `[CRM Sync] Network error for lead ${event.externalLeadId}: ${errMsg}. Retry scheduled in ${Math.round(backoffMs / 1000)}s.`
      );
      return { ok: false, status: 'pending', error: errMsg };
    }

    await CrmOutboxEvent.findByIdAndUpdate(event._id, {
      $set: {
        status: 'failed',
        lastStatusCode: null,
        lastError: errMsg.slice(0, 500),
        lockedAt: null,
      },
    });
    console.error(
      `[CRM Sync] Lead ${event.externalLeadId} exhausted retries (${event.attempts}): ${errMsg}`
    );
    return { ok: false, status: 'failed', error: errMsg };
  }
}

/**
 * Persists a CrmOutboxEvent atomically and triggers a non-blocking async dispatch.
 * Never throws so visitor submissions always succeed immediately.
 */
export async function enqueueAndSyncLead({ leadModel, leadDoc, payload }) {
  try {
    const externalLeadId = String(leadDoc._id);
    const event = await CrmOutboxEvent.findOneAndUpdate(
      { externalLeadId },
      {
        $setOnInsert: {
          externalLeadId,
          idempotencyKey: externalLeadId,
          leadModel,
          leadId: leadDoc._id,
          payload,
          status: 'pending',
          nextRetryAt: new Date(),
        },
      },
      { upsert: true, new: true }
    );

    if (event?.status === 'pending') {
      setImmediate(() => {
        dispatchCrmOutboxEvent(event._id).catch((err) => {
          console.error('[CRM Sync] Async dispatch error:', err?.message || err);
        });
      });
    }

    return event;
  } catch (err) {
    console.error('[CRM Sync] Failed to enqueue outbox event:', err?.message || err);
    return null;
  }
}

export async function processPendingCrmOutbox(limit = 20) {
  if (isSweeping || !getDBStatus().connected) return 0;
  const config = getCrmConfig();
  if (!config.configured) return 0;

  isSweeping = true;
  let processed = 0;
  try {
    const now = new Date();
    const staleCutoff = new Date(now.getTime() - STALE_LOCK_MS);
    const dueEvents = await CrmOutboxEvent.find({
      $or: [
        { status: 'pending', nextRetryAt: { $lte: now } },
        { status: 'processing', lockedAt: { $lte: staleCutoff } },
      ],
    })
      .sort({ nextRetryAt: 1, createdAt: 1 })
      .limit(limit)
      .select('_id')
      .lean();

    for (const evt of dueEvents) {
      await dispatchCrmOutboxEvent(evt._id);
      processed += 1;
    }
  } catch (err) {
    console.error('[CRM Sync] Outbox sweep error:', err?.message || err);
  } finally {
    isSweeping = false;
  }

  return processed;
}

export function startCrmOutboxWorker() {
  if (workerInterval) return;

  workerInitTimer = setTimeout(() => {
    processPendingCrmOutbox().catch(() => {});
  }, INITIAL_DELAY_MS);
  if (typeof workerInitTimer.unref === 'function') workerInitTimer.unref();

  workerInterval = setInterval(() => {
    processPendingCrmOutbox().catch(() => {});
  }, WORKER_INTERVAL_MS);
  if (typeof workerInterval.unref === 'function') workerInterval.unref();
}

export function stopCrmOutboxWorker() {
  if (workerInitTimer) {
    clearTimeout(workerInitTimer);
    workerInitTimer = null;
  }
  if (workerInterval) {
    clearInterval(workerInterval);
    workerInterval = null;
  }
}
