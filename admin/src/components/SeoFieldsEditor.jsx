export default function SeoFieldsEditor({ seo = {}, onChange, slugPreview = '/' }) {
  const update = (key, val) => onChange({ ...seo, [key]: val });
  const titleLen = (seo.metaTitle || '').length;
  const descLen = (seo.metaDescription || '').length;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
      <div className="snippet-preview">
        <div className="snippet-preview__url">https://chiropractornyc.co{slugPreview}</div>
        <div className="snippet-preview__title">
          {seo.metaTitle || 'Page Meta Title Preview — Chiropractor NYC'}
        </div>
        <div className="snippet-preview__desc">
          {seo.metaDescription || 'Meta description snippet preview will appear here.'}
        </div>
      </div>

      <div className="field-grid">
        <div className="field full">
          <label>
            Meta Title ({titleLen}/65){' '}
            {titleLen > 65 && <span style={{ color: '#b42318' }}>· Too long</span>}
          </label>
          <input
            value={seo.metaTitle || ''}
            onChange={(e) => update('metaTitle', e.target.value)}
          />
        </div>

        <div className="field full">
          <label>
            Meta Description ({descLen}/160){' '}
            {descLen > 160 && <span style={{ color: '#b42318' }}>· Too long</span>}
          </label>
          <textarea
            rows={2}
            value={seo.metaDescription || ''}
            onChange={(e) => update('metaDescription', e.target.value)}
          />
        </div>

        <div className="field">
          <label>Canonical URL</label>
          <input
            value={seo.canonicalUrl || ''}
            onChange={(e) => update('canonicalUrl', e.target.value)}
            placeholder="https://chiropractornyc.co/..."
          />
        </div>

        <div className="field">
          <label>Focus Keyword</label>
          <input
            value={seo.focusKeyword || ''}
            onChange={(e) => update('focusKeyword', e.target.value)}
          />
        </div>

        <div className="field">
          <label>Robots Index</label>
          <select
            value={seo.robotsIndex !== false ? 'index' : 'noindex'}
            onChange={(e) => update('robotsIndex', e.target.value === 'index')}
          >
            <option value="index">index</option>
            <option value="noindex">noindex</option>
          </select>
        </div>

        <div className="field">
          <label>Robots Follow</label>
          <select
            value={seo.robotsFollow !== false ? 'follow' : 'nofollow'}
            onChange={(e) => update('robotsFollow', e.target.value === 'follow')}
          >
            <option value="follow">follow</option>
            <option value="nofollow">nofollow</option>
          </select>
        </div>

        <div className="field">
          <label>Open Graph Title</label>
          <input
            value={seo.ogTitle || ''}
            onChange={(e) => update('ogTitle', e.target.value)}
          />
        </div>

        <div className="field">
          <label>Open Graph Image URL</label>
          <input
            value={seo.ogImage || ''}
            onChange={(e) => update('ogImage', e.target.value)}
          />
        </div>

        <div className="field full">
          <label>Open Graph Description</label>
          <textarea
            rows={2}
            value={seo.ogDescription || ''}
            onChange={(e) => update('ogDescription', e.target.value)}
          />
        </div>

        <div className="field">
          <label>Twitter Card Type</label>
          <select
            value={seo.twitterCard || 'summary_large_image'}
            onChange={(e) => update('twitterCard', e.target.value)}
          >
            <option value="summary_large_image">summary_large_image</option>
            <option value="summary">summary</option>
          </select>
        </div>

        <div className="field">
          <label>Twitter Title</label>
          <input
            value={seo.twitterTitle || ''}
            onChange={(e) => update('twitterTitle', e.target.value)}
          />
        </div>

        <div className="field full">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 4, gap: 8, flexWrap: 'wrap' }}>
            <label style={{ margin: 0 }}>Custom JSON-LD Schema (optional valid JSON)</label>
            <button
              type="button"
              className="btn btn-outline btn-sm"
              onClick={() => {
                const canonical = (seo.canonicalUrl || `https://chiropractornyc.co${slugPreview}`).replace(
                  /https?:\/\/(www\.)?chiropractor-nyc\.co/gi,
                  'https://chiropractornyc.co'
                );
                const generated = {
                  '@context': 'https://schema.org',
                  '@type': slugPreview.startsWith('/doctors/')
                    ? 'Physician'
                    : slugPreview.startsWith('/blogs/')
                    ? 'Article'
                    : slugPreview.startsWith('/services/')
                    ? 'MedicalWebPage'
                    : slugPreview.startsWith('/chiropractor-in-')
                    ? 'CollectionPage'
                    : 'WebPage',
                  name: seo.metaTitle || 'Chiropractor NYC',
                  url: canonical,
                  description: seo.metaDescription || '',
                };
                update('customSchema', JSON.stringify(generated, null, 2));
              }}
            >
              Auto-Generate Schema
            </button>
          </div>
          <textarea
            rows={5}
            style={{ fontFamily: 'monospace', fontSize: '0.8rem' }}
            value={seo.customSchema || ''}
            onChange={(e) => update('customSchema', e.target.value)}
            placeholder='Leave empty for automatic per-page JSON-LD, or click "Auto-Generate Schema" to customize.'
          />
        </div>
      </div>
    </div>
  );
}
