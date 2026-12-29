const TAG_PATTERNS = [
  /\bGTM-[A-Z0-9]{4,}\b/gi,
  /\bGT-[A-Z0-9]{4,}\b/gi,
  /\bG-[A-Z0-9]{6,}\b/gi,
  /\bAW-\d{6,}\b/gi,
  /\bDC-\d{6,}\b/gi,
  /\bUA-\d{4,}-\d+\b/gi,
];

/**
 * Extracts unique GTM / GA4 / Google Ads / Universal Analytics tag IDs from a snippet.
 */
export function detectTagIds(code = '') {
  const input = String(code || '');
  const found = [];
  const seen = new Set();

  for (const pattern of TAG_PATTERNS) {
    pattern.lastIndex = 0;
    let match;
    while ((match = pattern.exec(input)) !== null) {
      const id = match[0].toUpperCase();
      if (!seen.has(id)) {
        seen.add(id);
        found.push(id);
      }
    }
  }

  return found;
}

/**
 * Normalizes a URL path for matching (leading slash, no trailing slash except root, lowercase).
 */
export function normalizeTargetPath(raw = '') {
  const trimmed = String(raw || '').trim().toLowerCase();
  if (!trimmed) return '';
  const withoutOrigin = trimmed.replace(/^https?:\/\/[^/]+/i, '');
  const withoutQuery = withoutOrigin.split(/[?#]/)[0] || '/';
  const withSlash = withoutQuery.startsWith('/') ? withoutQuery : `/${withoutQuery}`;
  return withSlash === '/' ? '/' : withSlash.replace(/\/+$/, '');
}

export function normalizeTargetingPaths(paths = []) {
  const arr = Array.isArray(paths)
    ? paths
    : String(paths || '')
        .split(/[\n,]+/)
        .map((s) => s.trim());
  const seen = new Set();
  const out = [];
  for (const item of arr) {
    const clean = normalizeTargetPath(item);
    if (clean && !seen.has(clean)) {
      seen.add(clean);
      out.push(clean);
    }
  }
  return out;
}

/**
 * Returns true if the tracking script targeting applies to the given request path.
 * Supports exact paths (e.g. "/book") and wildcard suffix (e.g. "/doctors/*").
 */
export function matchesTrackingTarget(targeting, reqPath = '/') {
  if (!targeting || targeting.mode !== 'specific') return true;
  const paths = Array.isArray(targeting.paths) ? targeting.paths : [];
  if (!paths.length) return false;

  const current = normalizeTargetPath(reqPath);
  return paths.some((rawPattern) => {
    const pattern = normalizeTargetPath(rawPattern);
    if (!pattern) return false;
    if (pattern.endsWith('/*')) {
      const prefix = pattern.slice(0, -1); // keeps trailing "/"
      const base = prefix.slice(0, -1);
      return current === base || current.startsWith(prefix);
    }
    if (pattern.endsWith('*')) {
      const prefix = pattern.slice(0, -1);
      return current.startsWith(prefix);
    }
    return current === pattern;
  });
}

export function buildGtmHeadSnippet(rawId = '') {
  const id = String(rawId || '').trim().toUpperCase();
  return `<!-- Google Tag Manager -->
<script>(function(w,d,s,l,i){w[l]=w[l]||[];w[l].push({'gtm.start':
new Date().getTime(),event:'gtm.js'});var f=d.getElementsByTagName(s)[0],
j=d.createElement(s),dl=l!='dataLayer'?'&l='+l:'';j.async=true;j.src=
'https://www.googletagmanager.com/gtm.js?id='+i+dl;f.parentNode.insertBefore(j,f);
})(window,document,'script','dataLayer','${id}');</script>
<!-- End Google Tag Manager -->`;
}

export function buildGtmBodySnippet(rawId = '') {
  const id = String(rawId || '').trim().toUpperCase();
  return `<!-- Google Tag Manager (noscript) -->
<noscript><iframe src="https://www.googletagmanager.com/ns.html?id=${id}"
height="0" width="0" style="display:none;visibility:hidden"></iframe></noscript>
<!-- End Google Tag Manager (noscript) -->`;
}
