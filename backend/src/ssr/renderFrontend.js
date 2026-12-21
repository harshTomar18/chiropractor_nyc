import fs from 'fs/promises';
import path from 'path';
import { pathToFileURL } from 'url';
import { getDBStatus } from '../config/db.js';
import BlogPost from '../models/BlogPost.js';
import Doctor from '../models/Doctor.js';
import FAQ from '../models/FAQ.js';
import Location from '../models/Location.js';
import Page from '../models/Page.js';
import Specialty from '../models/Specialty.js';
import WebsiteSettings from '../models/WebsiteSettings.js';

const FRONTEND_DIST = path.resolve(process.cwd(), '..', 'frontend', 'dist');
const SERVER_ENTRY = path.join(FRONTEND_DIST, 'server', 'entry-server.js');
const HTML_TEMPLATE = path.join(FRONTEND_DIST, 'index.html');

function escapeHtml(str = '') {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function publishedFilter() {
  const now = new Date();
  return {
    $or: [
      { status: 'published' },
      { status: 'scheduled', scheduledAt: { $lte: now } },
    ],
  };
}

function buildHeadTags({ seo = {}, fallbackTitle, fallbackDesc, fallbackCanonical, settings, schemaExtra = [] }) {
  const siteOrigin = (process.env.SITE_URL || settings?.siteUrl || 'https://chiropractornyc.co').replace(/\/$/, '');
  const stripTagline = (str = '') =>
    String(str).replace(/\s*[—–-]\s*Precision Spine(?:\s*Care)?(?:,\s*Pain Management)?\s*&\s*Injury Care/gi, '').trim();
  const title = stripTagline(seo.metaTitle || fallbackTitle || settings?.defaultSeo?.metaTitle || 'Chiropractor NYC') || 'Chiropractor NYC';
  const desc = seo.metaDescription || fallbackDesc || settings?.defaultSeo?.metaDescription || '';
  const rawCanonical = seo.canonicalUrl?.trim() || fallbackCanonical;
  const canonicalUrl = rawCanonical
    .replace(/https?:\/\/(www\.)?chiropractor-nyc\.co/gi, 'https://chiropractornyc.co')
    .replace(/\/locations\/(?:chiropractor-in-)?([^/?#]+)/i, '/chiropractor-in-$1');
  const robots = `${seo.robotsIndex === false ? 'noindex' : 'index'}, ${seo.robotsFollow === false ? 'nofollow' : 'follow'}`;
  const ogTitle = stripTagline(seo.ogTitle || title) || 'Chiropractor NYC';
  const ogDesc = seo.ogDescription || desc;
  const rawOgImage = seo.ogImage || settings?.defaultSeo?.ogImage || '/chiropractornyc.co-logo.png';
  const ogImage = /^https?:\/\//i.test(rawOgImage)
    ? rawOgImage
    : `${siteOrigin}${rawOgImage.startsWith('/') ? '' : '/'}${rawOgImage}`;
  const logoUrl = `${siteOrigin}/chiropractornyc.co-logo.png`;
  const ogUrl = (seo.ogUrl || canonicalUrl).replace(/https?:\/\/(www\.)?chiropractor-nyc\.co/gi, 'https://chiropractornyc.co');
  const twitterCard = seo.twitterCard || 'summary_large_image';

  const schemas = [...schemaExtra];
  if (seo.customSchema) {
    try {
      const parsedCustom = JSON.parse(
        seo.customSchema.replace(/https?:\/\/(www\.)?chiropractor-nyc\.co/gi, 'https://chiropractornyc.co')
      );
      if (parsedCustom && typeof parsedCustom === 'object' && 'telephone' in parsedCustom) {
        delete parsedCustom.telephone;
      }
      schemas.push(parsedCustom);
    } catch {
      // ignore invalid custom JSON-LD
    }
  }
  if (!schemas.length || seo.medicalClinicSchema) {
    schemas.push({
      '@context': 'https://schema.org',
      '@type': 'MedicalClinic',
      name: settings?.siteName || 'Chiropractor NYC',
      url: canonicalUrl,
      logo: logoUrl,
      image: ogImage,
      description: desc,
    });
  }

  const tags = [
    `<title>${escapeHtml(title)}</title>`,
    `<meta name="description" content="${escapeHtml(desc)}" />`,
    `<meta name="robots" content="${escapeHtml(robots)}" />`,
    `<link rel="canonical" href="${escapeHtml(canonicalUrl)}" />`,
    `<meta property="og:title" content="${escapeHtml(ogTitle)}" />`,
    `<meta property="og:description" content="${escapeHtml(ogDesc)}" />`,
    `<meta property="og:image" content="${escapeHtml(ogImage)}" />`,
    `<meta property="og:url" content="${escapeHtml(ogUrl)}" />`,
    `<meta property="og:type" content="website" />`,
    `<meta name="twitter:card" content="${escapeHtml(twitterCard)}" />`,
    `<meta name="twitter:title" content="${escapeHtml(stripTagline(seo.twitterTitle || ogTitle) || ogTitle)}" />`,
    `<meta name="twitter:description" content="${escapeHtml(seo.twitterDescription || ogDesc)}" />`,
    `<meta name="twitter:image" content="${escapeHtml(ogImage)}" />`,
    ...schemas.map(
      (s) => `<script type="application/ld+json">${JSON.stringify(s)}</script>`
    ),
  ];

  return tags.join('\n    ');
}

export async function renderFrontendSsr(req, res, next) {
  try {
    const templateExists = await fs
      .access(HTML_TEMPLATE)
      .then(() => true)
      .catch(() => false);
    const serverEntryExists = await fs
      .access(SERVER_ENTRY)
      .then(() => true)
      .catch(() => false);

    if (!templateExists || !serverEntryExists) {
      return next();
    }

    const reqPath = req.path === '/' ? '/' : req.path.replace(/\/+$/, '');
    const siteUrl = (process.env.SITE_URL || `${req.protocol}://${req.get('host')}`).replace(/\/$/, '');
    const canonicalUrl = `${siteUrl}${reqPath === '/' ? '/' : reqPath}`;

    let settings = null;
    let specialties = [];
    let doctors = [];
    let locations = [];
    let blogs = [];
    let faqs = [];
    let page = null;
    let routeSeo = {};
    let fallbackTitle = 'Chiropractor NYC';
    let fallbackDesc = '';
    let statusCode = 200;
    const schemaExtra = [];

    if (getDBStatus().connected) {
      [settings, specialties, doctors, locations, blogs, faqs] = await Promise.all([
        WebsiteSettings.findOne({ key: 'global' }).lean(),
        Specialty.find({ isActive: true }).sort({ order: 1 }).lean(),
        Doctor.find({ isActive: true }).sort({ featured: -1, order: 1 }).lean(),
        Location.find({ isActive: true }).sort({ order: 1 }).lean(),
        BlogPost.find(publishedFilter()).sort({ publishedAt: -1 }).lean(),
        FAQ.find({ isActive: true }).sort({ order: 1 }).lean(),
      ]);

      const cleanSlug = reqPath === '/' ? 'home' : reqPath.slice(1).toLowerCase();

      if (reqPath.startsWith('/services/')) {
        const sSlug = reqPath.replace('/services/', '').toLowerCase();
        const spec = specialties.find((s) => s.slug === sSlug);
        if (!spec) statusCode = 404;
        else {
          routeSeo = spec.seo || {};
          fallbackTitle = `${spec.name} | Chiropractor NYC`;
          fallbackDesc = spec.description;
        }
      } else if (reqPath.startsWith('/doctors/')) {
        let dSlug = reqPath.replace('/doctors/', '').toLowerCase();
        try {
          dSlug = decodeURIComponent(dSlug);
        } catch {
          // keep raw
        }
        const normDocKey = (v = '') =>
          String(v || '')
            .toLowerCase()
            .trim()
            .replace(/^dr\.?\s+/i, '')
            .replace(/^dr-/, '')
            .replace(/[^a-z0-9]+/g, '-')
            .replace(/^-+|-+$/g, '');
        const dKey = normDocKey(dSlug);
        const doc =
          doctors.find((d) => d.id === dSlug) ||
          doctors.find((d) => normDocKey(d.id) === dKey || normDocKey(d.name) === dKey);
        if (!doc) statusCode = 404;
        else {
          routeSeo = doc.seo || {};
          fallbackTitle = `${doc.name} — ${doc.specialty} | Chiropractor NYC`;
          fallbackDesc = doc.bio;
        }
      } else if (reqPath.startsWith('/chiropractor-in-') || reqPath.startsWith('/locations/')) {
        const rawLSlug = reqPath.startsWith('/chiropractor-in-')
          ? reqPath.slice(1).toLowerCase()
          : reqPath.replace('/locations/', '').toLowerCase();
        const lSlug = rawLSlug.replace(/^chiropractor-in-/, '');
        const loc = locations.find((l) => l.slug === rawLSlug || l.slug === lSlug);
        if (!loc) statusCode = 404;
        else {
          routeSeo = loc.seo || {};
          fallbackTitle = `Chiropractor in ${loc.name}, NY | Chiropractor NYC`;
          fallbackDesc = `Find top-rated chiropractors in ${loc.name} (${loc.address}). Compare credentials, Google reviews, accepted insurance, and request an appointment.`;
          schemaExtra.push({
            '@context': 'https://schema.org',
            '@type': 'LocalBusiness',
            name: `Chiropractor NYC — ${loc.name}`,
            address: loc.address,
          });
        }
      } else if (reqPath.startsWith('/blogs/')) {
        const bSlug = reqPath.replace('/blogs/', '').toLowerCase();
        const post = blogs.find((b) => b.slug === bSlug);
        if (!post) statusCode = 404;
        else {
          routeSeo = post.seo || {};
          fallbackTitle = `${post.title} | Chiropractor NYC`;
          fallbackDesc = post.excerpt;
          schemaExtra.push({
            '@context': 'https://schema.org',
            '@type': 'Article',
            headline: post.title,
            description: post.excerpt,
            datePublished: post.publishedAt,
            author: { '@type': 'Person', name: post.authorName },
          });
        }
      } else {
        const aliasMap = {
          specialty: 'specialties',
          'provider-network': 'doctors',
          'contact-us': 'contact',
          'request-an-appointment': 'book',
        };
        const targetSlug = aliasMap[cleanSlug] || cleanSlug;
        page = await Page.findOne({ slug: targetSlug, ...publishedFilter() }).lean();
        if (!page) {
          statusCode = 404;
          fallbackTitle = '404 Page Not Found | Chiropractor NYC';
        } else {
          page.sections = (page.sections || [])
            .filter((s) => s.visible !== false)
            .sort((a, b) => (a.order ?? 0) - (b.order ?? 0));
          routeSeo = page.seo || {};
          fallbackTitle = `${page.title} | Chiropractor NYC`;
        }
      }
    }

    const initialData = {
      settings,
      specialties,
      doctors,
      locations,
      blogs,
      faqs,
      page,
      notFound: statusCode === 404,
    };

    const template = await fs.readFile(HTML_TEMPLATE, 'utf8');
    const { render } = await import(pathToFileURL(SERVER_ENTRY).href);
    const { html: appHtml } = render(req.originalUrl, initialData);

    const headTags = buildHeadTags({
      seo: routeSeo,
      fallbackTitle,
      fallbackDesc,
      fallbackCanonical: canonicalUrl,
      settings,
      schemaExtra,
    });

    const serializedData = JSON.stringify(initialData).replace(/</g, '\\u003c');
    const finalHtml = template
      .replace('<!--app-head-->', headTags)
      .replace('<!--app-html-->', appHtml)
      .replace('<!--app-data-->', `<script>window.__INITIAL_DATA__=${serializedData};</script>`);

    return res.status(statusCode).type('text/html').send(finalHtml);
  } catch (err) {
    return next(err);
  }
}
