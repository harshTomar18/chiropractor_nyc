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
  siteUrl = 'https://chiropractor-nyc.co',
}) {
  useEffect(() => {
    const base = siteUrl.replace(/\/$/, '');
    const resolvedCanonical =
      canonicalUrl?.trim() ||
      (canonicalPath ? `${base}${canonicalPath === '/' ? '/' : canonicalPath}` : '');

    if (title) {
      document.title = title;
      upsertMeta('property', 'og:title', ogTitle || title);
      upsertMeta('name', 'twitter:title', ogTitle || title);
    }

    if (description) {
      upsertMeta('name', 'description', description);
      upsertMeta('property', 'og:description', ogDescription || description);
      upsertMeta('name', 'twitter:description', ogDescription || description);
    }

    if (ogImage) {
      upsertMeta('property', 'og:image', ogImage);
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
