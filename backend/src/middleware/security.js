import { sanitizeCmsHtml, sanitizePlainText } from '../utils/sanitize.js';

const FORBIDDEN_KEYS = new Set(['__proto__', 'constructor', 'prototype']);
const RICH_HTML_FIELDS = new Set([
  'content',
  'aboutContent',
  'evaluationContent',
  'insuranceContent',
  'customHtml',
]);
const SKIP_SANITIZE_FIELDS = new Set([
  'password',
  'currentPassword',
  'newPassword',
  'confirmPassword',
  'token',
  'refreshToken',
  'accessToken',
  'customSchema',
  'scriptCode',
]);

function sanitizeValue(value, key = '') {
  if (value === null || value === undefined) return value;

  if (typeof value === 'string') {
    if (SKIP_SANITIZE_FIELDS.has(key)) return value;
    if (RICH_HTML_FIELDS.has(key)) return sanitizeCmsHtml(value);
    return sanitizePlainText(value);
  }

  if (Array.isArray(value)) {
    return value.map((item) => sanitizeValue(item, key));
  }

  if (typeof value === 'object') {
    const cleanObj = {};
    for (const [k, v] of Object.entries(value)) {
      if (FORBIDDEN_KEYS.has(k) || k.startsWith('$') || k.includes('.')) {
        continue;
      }
      cleanObj[k] = sanitizeValue(v, k);
    }
    return cleanObj;
  }

  return value;
}

export function securitySanitizeMiddleware(req, _res, next) {
  if (req.body && typeof req.body === 'object') {
    req.body = sanitizeValue(req.body);
  }
  if (req.query && typeof req.query === 'object') {
    const cleanQuery = sanitizeValue(req.query);
    Object.keys(req.query).forEach((k) => delete req.query[k]);
    Object.assign(req.query, cleanQuery);
  }
  if (req.params && typeof req.params === 'object') {
    const cleanParams = sanitizeValue(req.params);
    Object.keys(req.params).forEach((k) => delete req.params[k]);
    Object.assign(req.params, cleanParams);
  }
  return next();
}
