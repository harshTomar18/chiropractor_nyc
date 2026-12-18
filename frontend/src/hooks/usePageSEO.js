import { useEffect } from 'react';

function upsertMeta(attrName, attrValue, content) {
  if (!content) return;
  let meta = document.querySelector(`meta[${attrName}="${attrValue}"]`);
  if (!meta) {
    meta = document.createElement('meta');
    meta.setAttribute(attrName, attrValue);
    document.head.appendChild(meta);
  }
  meta.content = content;
}

/**
 * Updates document title, meta description, robots, OpenGraph, and canonical URL per route from Admin SEO.
 */
export function usePageSEO({
  title,
  description,
  canonicalUrl,
  canonicalPath,
  robotsIndex = true,
  robotsFollow = true,
  ogTitle,
  ogDescription,
  ogImage,
  siteUrl = 'https://chiropractornyc.co',
}) {
  useEffect(() => {
    const base = (typeof window !== 'undefined' && window.location.origin ? window.location.origin : siteUrl).replace(/\/$/, '');
    const rawCanonical =
      canonicalUrl?.trim() ||
      (canonicalPath ? `${base}${canonicalPath === '/' ? '/' : canonicalPath}` : '');
    const resolvedCanonical = rawCanonical
      .replace(/https?:\/\/(www\.)?chiropractor-nyc\.co/gi, 'https://chiropractornyc.co')
      .replace(/\/locations\/(?:chiropractor-in-)?([^/?#]+)/i, '/chiropractor-in-$1');
    const resolvedOgImage = ogImage
      ? /^https?:\/\//i.test(ogImage)
        ? ogImage
        : `${base}${ogImage.startsWith('/') ? '' : '/'}${ogImage}`
      : `${base}/chiropractornyc.co-logo.png`;

    const cleanTitle = (str = '') =>
      String(str).replace(/\s*[—–-]\s*Precision Spine(?:\s*Care)?(?:,\s*Pain Management)?\s*&\s*Injury Care/gi, '').trim();
    const resolvedTitle = cleanTitle(title);
    const resolvedOgTitle = cleanTitle(ogTitle || title) || resolvedTitle;

    if (resolvedTitle) {
      document.title = resolvedTitle;
      upsertMeta('property', 'og:title', resolvedOgTitle);
      upsertMeta('name', 'twitter:title', resolvedOgTitle);
    }

    if (description) {
      upsertMeta('name', 'description', description);
      upsertMeta('property', 'og:description', ogDescription || description);
      upsertMeta('name', 'twitter:description', ogDescription || description);
    }

    upsertMeta('property', 'og:image', resolvedOgImage);
    upsertMeta('name', 'twitter:image', resolvedOgImage);
    if (resolvedCanonical) {
      upsertMeta('property', 'og:url', resolvedCanonical);
    }

    upsertMeta(
      'name',
      'robots',
      `${robotsIndex === false ? 'noindex' : 'index'}, ${robotsFollow === false ? 'nofollow' : 'follow'}`
    );

    if (resolvedCanonical) {
      let link = document.querySelector('link[rel="canonical"]');
      if (!link) {
        link = document.createElement('link');
        link.rel = 'canonical';
        document.head.appendChild(link);
      }
      link.href = resolvedCanonical;
      upsertMeta('property', 'og:url', resolvedCanonical);
    }
  }, [title, description, canonicalUrl, canonicalPath, robotsIndex, robotsFollow, ogTitle, ogDescription, ogImage, siteUrl]);
}
