const SITE_ORIGIN = (process.env.SITE_URL || 'https://chiropractornyc.co')
  .replace(/https?:\/\/(www\.)?chiropractor-nyc\.co/gi, 'https://chiropractornyc.co')
  .replace(/\/$/, '');

function cleanText(val = '') {
  return String(val || '')
    .replace(/<[^>]+>/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function absoluteUrl(pathOrUrl = '') {
  const raw = String(pathOrUrl || '').trim();
  if (!raw) return '';
  if (/^https?:\/\//i.test(raw)) {
    return raw.replace(/https?:\/\/(www\.)?chiropractor-nyc\.co/gi, SITE_ORIGIN);
  }
  return `${SITE_ORIGIN}${raw.startsWith('/') ? '' : '/'}${raw}`;
}

function sanitizeJsonLd(obj) {
  if (!obj || typeof obj !== 'object') return obj;
  if (Array.isArray(obj)) return obj.map(sanitizeJsonLd);
  const out = {};
  for (const [k, v] of Object.entries(obj)) {
    if (k === 'telephone') continue; // Never emit phone numbers in schema
    out[k] = sanitizeJsonLd(v);
  }
  return out;
}

function buildBreadcrumb(items = []) {
  return {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: items.map((it, idx) => ({
      '@type': 'ListItem',
      position: idx + 1,
      name: it.name,
      item: absoluteUrl(it.url),
    })),
  };
}

export function generateSchemaForEntity(kind, doc = {}, settings = {}) {
  const siteName = settings?.siteName || 'Chiropractor NYC';
  const logoUrl = `${SITE_ORIGIN}/chiropractornyc.co-logo.png`;

  if (kind === 'page') {
    const slug = String(doc.slug || '').toLowerCase();
    const isHome = slug === 'home' || slug === '';
    const pageUrl = isHome ? `${SITE_ORIGIN}/` : `${SITE_ORIGIN}/${slug}`;
    const title = cleanText(doc.seo?.metaTitle || doc.title || siteName);
    const desc = cleanText(
      doc.seo?.metaDescription ||
        settings?.defaultSeo?.metaDescription ||
        'Chiropractor NYC is an independent directory connecting patients with licensed chiropractors across New York.'
    );

    if (isHome) {
      return [
        {
          '@context': 'https://schema.org',
          '@type': 'WebSite',
          name: siteName,
          url: `${SITE_ORIGIN}/`,
          description: desc,
          potentialAction: {
            '@type': 'SearchAction',
            target: `${SITE_ORIGIN}/doctors?q={search_term_string}`,
            'query-input': 'required name=search_term_string',
          },
        },
        {
          '@context': 'https://schema.org',
          '@type': 'Organization',
          name: siteName,
          url: `${SITE_ORIGIN}/`,
          logo: logoUrl,
          description: desc,
        },
      ];
    }

    const typeBySlug = {
      'about-us': 'AboutPage',
      contact: 'ContactPage',
      doctors: 'CollectionPage',
      locations: 'CollectionPage',
      specialties: 'CollectionPage',
      blogs: 'CollectionPage',
    };

    return [
      {
        '@context': 'https://schema.org',
        '@type': typeBySlug[slug] || 'WebPage',
        name: title,
        url: pageUrl,
        description: desc,
        isPartOf: {
          '@type': 'WebSite',
          name: siteName,
          url: `${SITE_ORIGIN}/`,
        },
      },
      buildBreadcrumb([
        { name: 'Home', url: '/' },
        { name: cleanText(doc.title || slug), url: `/${slug}` },
      ]),
    ];
  }

  if (kind === 'location') {
    const cleanSlug = String(doc.slug || '').replace(/^chiropractor-in-/i, '');
    const pageUrl = `${SITE_ORIGIN}/chiropractor-in-${cleanSlug}`;
    const title = cleanText(doc.seo?.metaTitle || `Chiropractor in ${doc.name}, NY | ${siteName}`);
    const desc = cleanText(
      doc.seo?.metaDescription ||
        doc.heroDescription ||
        `Find top-rated chiropractors in ${doc.name} (${doc.address || doc.borough || 'NY'}).`
    );

    const schemas = [
      {
        '@context': 'https://schema.org',
        '@type': 'CollectionPage',
        name: title,
        url: pageUrl,
        description: desc,
        about: {
          '@type': 'Place',
          name: doc.name,
          address: {
            '@type': 'PostalAddress',
            addressLocality: doc.borough || doc.name,
            addressRegion: 'NY',
            addressCountry: 'US',
          },
        },
      },
      buildBreadcrumb([
        { name: 'Home', url: '/' },
        { name: 'Locations', url: '/locations' },
        { name: `Chiropractor in ${doc.name}`, url: `/chiropractor-in-${cleanSlug}` },
      ]),
    ];

    const validFaqs = (doc.faqs || []).filter((f) => f && f.q && f.a);
    if (validFaqs.length) {
      schemas.push({
        '@context': 'https://schema.org',
        '@type': 'FAQPage',
        mainEntity: validFaqs.map((f) => ({
          '@type': 'Question',
          name: cleanText(f.q),
          acceptedAnswer: {
            '@type': 'Answer',
            text: cleanText(f.a),
          },
        })),
      });
    }
    return schemas;
  }

  if (kind === 'specialty') {
    const pageUrl = `${SITE_ORIGIN}/services/${doc.slug}`;
    const title = cleanText(doc.seo?.metaTitle || `${doc.name} in NYC | ${siteName}`);
    const desc = cleanText(doc.seo?.metaDescription || doc.description || doc.tagline || '');

    const schemas = [
      {
        '@context': 'https://schema.org',
        '@type': 'MedicalWebPage',
        name: title,
        url: pageUrl,
        description: desc,
        about: {
          '@type': 'MedicalSpecialty',
          name: doc.name,
        },
      },
      buildBreadcrumb([
        { name: 'Home', url: '/' },
        { name: 'Specialties', url: '/specialties' },
        { name: doc.name, url: `/services/${doc.slug}` },
      ]),
    ];

    const validFaqs = (doc.faqs || []).filter((f) => f && f.q && f.a);
    if (validFaqs.length) {
      schemas.push({
        '@context': 'https://schema.org',
        '@type': 'FAQPage',
        mainEntity: validFaqs.map((f) => ({
          '@type': 'Question',
          name: cleanText(f.q),
          acceptedAnswer: {
            '@type': 'Answer',
            text: cleanText(f.a),
          },
        })),
      });
    }
    return schemas;
  }

  if (kind === 'doctor') {
    const pageUrl = `${SITE_ORIGIN}/doctors/${doc.id}`;
    const desc = cleanText(doc.seo?.metaDescription || doc.bio || `${doc.name} — ${doc.specialty || 'Chiropractor'}`);
    const schema = {
      '@context': 'https://schema.org',
      '@type': 'Physician',
      name: doc.name,
      url: pageUrl,
      description: desc,
      medicalSpecialty: doc.specialty || 'Chiropractic',
      ...(doc.image ? { image: absoluteUrl(doc.image) } : {}),
      ...(doc.clinicInfo || doc.location
        ? {
            address: {
              '@type': 'PostalAddress',
              streetAddress: doc.clinicInfo || doc.location,
              addressLocality: doc.borough || doc.location || 'New York',
              addressRegion: 'NY',
              addressCountry: 'US',
            },
          }
        : {}),
    };

    const ratingNum = Number(doc.rating || 0);
    const reviewCount = Number(doc.googleReviewCount || 0);
    if (ratingNum > 0 && reviewCount > 0) {
      schema.aggregateRating = {
        '@type': 'AggregateRating',
        ratingValue: ratingNum,
        reviewCount,
        bestRating: 5,
        worstRating: 1,
      };
    }

    const schemas = [
      schema,
      buildBreadcrumb([
        { name: 'Home', url: '/' },
        { name: 'Doctors', url: '/doctors' },
        { name: doc.name, url: `/doctors/${doc.id}` },
      ]),
    ];

    const customFaqs = Array.isArray(doc.faqs)
      ? doc.faqs.filter((f) => f && f.question && f.answer)
      : [];
    const doctorFaqs = customFaqs.length
      ? customFaqs
      : [
          ...(doc.clinicInfo || doc.location || doc.workingHours
            ? [
                {
                  question: `Where does ${doc.name} practice and what are the clinic hours?`,
                  answer: [
                    doc.clinicInfo || doc.location ? `${doc.name} is located at ${doc.clinicInfo || doc.location}.` : '',
                    doc.workingHours ? `Listed clinic hours are ${doc.workingHours}.` : '',
                  ]
                    .filter(Boolean)
                    .join(' '),
                },
              ]
            : []),
          ...(Array.isArray(doc.conditionsTreated) && doc.conditionsTreated.length
            ? [
                {
                  question: `What conditions and services does ${doc.name} focus on?`,
                  answer: `${doc.name} evaluates and treats conditions such as ${doc.conditionsTreated.slice(0, 6).join(', ')}.`,
                },
              ]
            : []),
          ...(Array.isArray(doc.acceptedInsurance) && doc.acceptedInsurance.length
            ? [
                {
                  question: `Which insurance plans are accepted by ${doc.name}?`,
                  answer: `Listed accepted plans for ${doc.name} include ${doc.acceptedInsurance.slice(0, 8).join(', ')}. Please confirm your exact plan coverage with the clinic before your visit.`,
                },
              ]
            : []),
        ];

    if (doctorFaqs.length) {
      schemas.push({
        '@context': 'https://schema.org',
        '@type': 'FAQPage',
        mainEntity: doctorFaqs.map((f) => ({
          '@type': 'Question',
          name: cleanText(f.question),
          acceptedAnswer: {
            '@type': 'Answer',
            text: cleanText(f.answer),
          },
        })),
      });
    }

    return schemas;
  }

  if (kind === 'blog') {
    const pageUrl = `${SITE_ORIGIN}/blogs/${doc.slug}`;
    const article = {
      '@context': 'https://schema.org',
      '@type': 'Article',
      headline: cleanText(doc.title),
      description: cleanText(doc.seo?.metaDescription || doc.excerpt || ''),
      url: pageUrl,
      ...(doc.publishedAt ? { datePublished: new Date(doc.publishedAt).toISOString() } : {}),
      ...(doc.updatedAt ? { dateModified: new Date(doc.updatedAt).toISOString() } : {}),
      ...(doc.image || doc.featuredImage ? { image: absoluteUrl(doc.featuredImage || doc.image) } : {}),
      author: {
        '@type': 'Person',
        name: doc.authorName || doc.author || siteName,
      },
      publisher: {
        '@type': 'Organization',
        name: siteName,
        logo: {
          '@type': 'ImageObject',
          url: logoUrl,
        },
      },
    };
    return [
      article,
      buildBreadcrumb([
        { name: 'Home', url: '/' },
        { name: 'Blogs', url: '/blogs' },
        { name: cleanText(doc.title), url: `/blogs/${doc.slug}` },
      ]),
    ];
  }

  return [];
}

export function parseAndSanitizeCustomSchema(raw = '') {
  if (!raw || !String(raw).trim()) return null;
  const normalized = String(raw).replace(/https?:\/\/(www\.)?chiropractor-nyc\.co/gi, SITE_ORIGIN);
  const parsed = JSON.parse(normalized);
  return sanitizeJsonLd(parsed);
}
