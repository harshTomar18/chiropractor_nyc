export function normalizeLocationSlug(slug = '') {
  return String(slug || '').trim().toLowerCase().replace(/^chiropractor-in-/i, '');
}

export function locationPath(slug = '') {
  const clean = normalizeLocationSlug(slug);
  return clean ? `/chiropractor-in-${clean}` : '/locations';
}
