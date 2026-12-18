import { Router } from 'express';
import { getDBStatus } from '../config/db.js';
import BlogPost from '../models/BlogPost.js';
import Doctor from '../models/Doctor.js';
import Location from '../models/Location.js';
import Page from '../models/Page.js';
import Specialty from '../models/Specialty.js';
import WebsiteSettings from '../models/WebsiteSettings.js';

const router = Router();

function normalizeSitemapUrl(url = '') {
  return String(url || '')
    .trim()
    .replace(/https?:\/\/(www\.)?chiropractor-nyc\.co/gi, 'https://chiropractornyc.co')
    .replace(/\/locations\/(?:chiropractor-in-)?([^/?#]+)/i, '/chiropractor-in-$1');
}

function getBaseUrl(req) {
  return normalizeSitemapUrl(process.env.SITE_URL || `${req.protocol}://${req.get('host')}`).replace(/\/$/, '');
}

function wrapUrlset(entries) {
  const unique = new Map();
  for (const e of entries) {
    const loc = normalizeSitemapUrl(e.loc);
    if (!unique.has(loc)) unique.set(loc, { ...e, loc });
  }
  const xmlItems = Array.from(unique.values())
    .map(
      (e) => `  <url>
    <loc>${e.loc}</loc>
    ${e.lastmod ? `<lastmod>${new Date(e.lastmod).toISOString()}</lastmod>` : ''}
    <changefreq>${e.changefreq || 'weekly'}</changefreq>
    <priority>${e.priority || '0.7'}</priority>
  </url>`
    )
    .join('\n');
  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${xmlItems}\n</urlset>`;
}

router.get('/sitemap.xml', (req, res) => {
  const base = getBaseUrl(req);
  const sitemaps = [
    `${base}/sitemap-pages.xml`,
    `${base}/sitemap-locations.xml`,
    `${base}/sitemap-doctors.xml`,
    `${base}/sitemap-services.xml`,
    `${base}/sitemap-blog.xml`,
  ];
  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<sitemapindex xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${sitemaps.map((loc) => `  <sitemap>\n    <loc>${loc}</loc>\n  </sitemap>`).join('\n')}
</sitemapindex>`;
  res.type('application/xml').send(xml);
});

router.get('/sitemap-pages.xml', async (req, res, next) => {
  try {
    const base = getBaseUrl(req);
    const pages = await Page.find({ status: 'published', 'seo.robotsIndex': { $ne: false } })
      .select('slug seo.canonicalUrl updatedAt')
      .lean();
    const entries = pages.map((p) => ({
      loc: p.seo?.canonicalUrl || `${base}/${p.slug === 'home' ? '' : p.slug}`,
      lastmod: p.updatedAt,
      priority: p.slug === 'home' ? '1.0' : '0.8',
    }));
    res.type('application/xml').send(wrapUrlset(entries));
  } catch (err) {
    next(err);
  }
});

router.get('/sitemap-locations.xml', async (req, res, next) => {
  try {
    const base = getBaseUrl(req);
    const locations = await Location.find({ isActive: true, 'seo.robotsIndex': { $ne: false } })
      .select('slug seo.canonicalUrl updatedAt')
      .lean();
    const entries = locations.map((l) => {
      const cleanSlug = String(l.slug || '').replace(/^chiropractor-in-/i, '');
      const defaultLoc = `${base}/chiropractor-in-${cleanSlug}`;
      const rawLoc = l.seo?.canonicalUrl || defaultLoc;
      return {
        loc: rawLoc.replace(/\/locations\/(?:chiropractor-in-)?([^/?#]+)/i, '/chiropractor-in-$1'),
        lastmod: l.updatedAt,
        priority: '0.8',
      };
    });
    res.type('application/xml').send(wrapUrlset(entries));
  } catch (err) {
    next(err);
  }
});

router.get('/sitemap-doctors.xml', async (req, res, next) => {
  try {
    const base = getBaseUrl(req);
    const doctors = await Doctor.find({ isActive: true, 'seo.robotsIndex': { $ne: false } })
      .select('id seo.canonicalUrl updatedAt')
      .lean();
    const entries = doctors.map((d) => ({
      loc: d.seo?.canonicalUrl || `${base}/doctors/${d.id}`,
      lastmod: d.updatedAt,
      priority: '0.8',
    }));
    res.type('application/xml').send(wrapUrlset(entries));
  } catch (err) {
    next(err);
  }
});

router.get('/sitemap-services.xml', async (req, res, next) => {
  try {
    const base = getBaseUrl(req);
    const specs = await Specialty.find({ isActive: true, 'seo.robotsIndex': { $ne: false } })
      .select('slug seo.canonicalUrl updatedAt')
      .lean();
    const entries = specs.map((s) => ({
      loc: s.seo?.canonicalUrl || `${base}/services/${s.slug}`,
      lastmod: s.updatedAt,
      priority: '0.8',
    }));
    res.type('application/xml').send(wrapUrlset(entries));
  } catch (err) {
    next(err);
  }
});

router.get('/sitemap-blog.xml', async (req, res, next) => {
  try {
    const base = getBaseUrl(req);
    const posts = await BlogPost.find({ status: 'published', 'seo.robotsIndex': { $ne: false } })
      .select('slug seo.canonicalUrl updatedAt')
      .lean();
    const entries = posts.map((b) => ({
      loc: b.seo?.canonicalUrl || `${base}/blogs/${b.slug}`,
      lastmod: b.updatedAt,
      priority: '0.7',
    }));
    res.type('application/xml').send(wrapUrlset(entries));
  } catch (err) {
    next(err);
  }
});

router.get('/robots.txt', async (req, res, next) => {
  try {
    const base = getBaseUrl(req);
    const settings = getDBStatus().connected
      ? await WebsiteSettings.findOne({ key: 'global' }).lean()
      : null;
    if (settings?.robotsTxtCustom) {
      return res.type('text/plain').send(settings.robotsTxtCustom);
    }
    const content = [
      'User-agent: *',
      'Allow: /',
      'Disallow: /admin',
      'Disallow: /api/admin',
      `Sitemap: ${base}/sitemap.xml`,
    ].join('\n');
    return res.type('text/plain').send(content);
  } catch (err) {
    return next(err);
  }
});

router.get('/llms.txt', async (req, res, next) => {
  try {
    const base = getBaseUrl(req);
    const [settings, specialties, locations] = getDBStatus().connected
      ? await Promise.all([
          WebsiteSettings.findOne({ key: 'global' }).lean(),
          Specialty.find({ isActive: true }).select('name slug tagline').lean(),
          Location.find({ isActive: true }).select('name borough address slug').lean(),
        ])
      : [null, [], []];

    const lines = [
      `# ${settings?.siteName || 'Chiropractor NYC'}`,
      `> Musculoskeletal medicine, spine care, pain management, and orthopedic rehabilitation across New York City.`,
      '',
      `Website: ${base}`,
      `Phone: ${settings?.phone || '(212) 555-0142'}`,
      `Email: ${settings?.email || 'care@chiropractor-nyc.co'}`,
      '',
      '## Clinical Specialties',
      ...specialties.map((s) => `- [${s.name}](${base}/services/${s.slug}): ${s.tagline}`),
      '',
      '## NYC Locations',
      ...locations.map((l) => `- [${l.name} (${l.borough})](${base}/chiropractor-in-${String(l.slug || '').replace(/^chiropractor-in-/i, '')}): ${l.address}`),
    ];
    if (settings?.llmsTxtCustom) {
      lines.push('', settings.llmsTxtCustom);
    }
    return res.type('text/plain').send(lines.join('\n'));
  } catch (err) {
    return next(err);
  }
});

export default router;
