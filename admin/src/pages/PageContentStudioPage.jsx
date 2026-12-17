import { useEffect, useState } from 'react';
import {
  Code2,
  ExternalLink,
  Globe,
  HelpCircle,
  Layout,
  Plus,
  Save,
  Shield,
  Trash2,
  X,
} from 'lucide-react';
import { useToast } from '../context/ToastContext';
import api from '../services/api';

const SYSTEM_PILL_ORDER = ['home', 'about-us', 'contact', 'insurance', 'specialties', 'locations', 'doctors', 'blogs'];

export default function PageContentStudioPage() {
  const { push } = useToast();
  const [pages, setPages] = useState([]);
  const [selectedId, setSelectedId] = useState('');
  const [page, setPage] = useState(null);
  const [activeTab, setActiveTab] = useState(1);
  const [keywordInput, setKeywordInput] = useState('');
  const [insurances, setInsurances] = useState([]);
  const [newInsName, setNewInsName] = useState('');
  const [faqs, setFaqs] = useState([]);
  const [newFaq, setNewFaq] = useState({ question: '', answer: '' });
  const [saving, setSaving] = useState(false);

  const loadAll = async () => {
    const [pagesRes, masterRes, faqsRes] = await Promise.all([
      api.get('/api/admin/pages'),
      api.get('/api/admin/master-data'),
      api.get('/api/admin/faqs'),
    ]);

    const sortedPages = [...(pagesRes.data.pages || [])].sort((a, b) => {
      const ia = SYSTEM_PILL_ORDER.indexOf(a.slug);
      const ib = SYSTEM_PILL_ORDER.indexOf(b.slug);
      return (ia === -1 ? 99 : ia) - (ib === -1 ? 99 : ib);
    });

    setPages(sortedPages);
    setInsurances((masterRes.data.items || []).filter((m) => m.type === 'insurance'));
    setFaqs(faqsRes.data.faqs || []);

    if (!selectedId && sortedPages.length) {
      const home = sortedPages.find((p) => p.slug === 'home') || sortedPages[0];
      setSelectedId(home._id);
      setPage(home);
    } else if (selectedId) {
      const found = sortedPages.find((p) => p._id === selectedId);
      if (found) setPage(found);
    }
  };

  useEffect(() => {
    loadAll().catch(() => push('Failed to load page content.', 'error'));
  }, []);

  const selectPage = (p) => {
    setSelectedId(p._id);
    setPage(p);
    setActiveTab(1);
  };

  const updateSeo = (key, val) => {
    setPage((prev) => ({
      ...prev,
      seo: { ...(prev.seo || {}), [key]: val },
    }));
  };

  const keywords = page?.seo?.additionalKeywords?.length
    ? page.seo.additionalKeywords
    : page?.seo?.focusKeyword
    ? [page.seo.focusKeyword]
    : [];

  const addKeyword = (raw) => {
    const k = raw.trim().replace(/,$/, '');
    if (!k || keywords.includes(k)) return;
    const next = [...keywords, k];
    setPage((prev) => ({
      ...prev,
      seo: {
        ...(prev.seo || {}),
        focusKeyword: next[0] || '',
        additionalKeywords: next,
      },
    }));
    setKeywordInput('');
  };

  const removeKeyword = (k) => {
    const next = keywords.filter((item) => item !== k);
    setPage((prev) => ({
      ...prev,
      seo: {
        ...(prev.seo || {}),
        focusKeyword: next[0] || '',
        additionalKeywords: next,
      },
    }));
  };

  const updateSection = (idx, patch) => {
    const next = [...(page.sections || [])];
    next[idx] = { ...next[idx], ...patch };
    setPage({ ...page, sections: next });
  };

  const handleSavePage = async () => {
    if (!page) return;
    setSaving(true);
    try {
      const { data } = await api.put(`/api/admin/pages/${page._id}`, page);
      setPage(data.page);
      setPages((prev) => prev.map((p) => (p._id === data.page._id ? data.page : p)));
      push('All changes saved to MongoDB.');
    } catch (err) {
      push(err.response?.data?.error || 'Failed to save.', 'error');
    } finally {
      setSaving(false);
    }
  };

  if (!page) return <div className="card">Loading Page Content Studio...</div>;

  const titleLen = (page.seo?.metaTitle || '').length;
  const descLen = (page.seo?.metaDescription || '').length;
  const liveUrl = `http://localhost:5173/${page.slug === 'home' ? '' : page.slug}`;

  return (
    <div>
      <div className="page-header">
        <div>
          <h1>Page Content &amp; Landing Studio</h1>
          <p>Manage SEO, Hero &amp; Section Headlines, Insurances, FAQs, and Google Schema per page.</p>
        </div>
      </div>

      {/* Top Page Selector Pills */}
      <div className="page-pills-bar">
        {pages.slice(0, 8).map((p) => (
          <button
            key={p._id}
            type="button"
            className={`page-pill ${p._id === page._id ? 'is-active' : ''}`}
            onClick={() => selectPage(p)}
          >
            <Globe size={15} />
            <div>
              <strong>{p.title}</strong>
              <span>/{p.slug === 'home' ? '' : p.slug}</span>
            </div>
          </button>
        ))}
      </div>

      {/* 5 Numbered Tabs */}
      <div className="studio-tabs">
        <button
          type="button"
          className={`studio-tab ${activeTab === 1 ? 'is-active' : ''}`}
          onClick={() => setActiveTab(1)}
        >
          <Globe size={15} /> 1. Google SEO &amp; Meta
        </button>
        <button
          type="button"
          className={`studio-tab ${activeTab === 2 ? 'is-active' : ''}`}
          onClick={() => setActiveTab(2)}
        >
          <Layout size={15} /> 2. Hero &amp; Section Headlines
        </button>
        <button
          type="button"
          className={`studio-tab ${activeTab === 3 ? 'is-active' : ''}`}
          onClick={() => setActiveTab(3)}
        >
          <Shield size={15} /> 3. Homepage Insurances <span className="badge badge-green">LIVE</span>
        </button>
        <button
          type="button"
          className={`studio-tab ${activeTab === 4 ? 'is-active' : ''}`}
          onClick={() => setActiveTab(4)}
        >
          <HelpCircle size={15} /> 4. FAQs Manager ({faqs.length})
        </button>
        <button
          type="button"
          className={`studio-tab ${activeTab === 5 ? 'is-active' : ''}`}
          onClick={() => setActiveTab(5)}
        >
          <Code2 size={15} /> 5. Google Schema (JSON-LD)
        </button>
      </div>

      {/* Main Editor Card */}
      <div className="card">
        <div className="studio-card-head">
          <div>
            <strong>Editing: {page.title} (/{page.slug === 'home' ? '' : page.slug})</strong>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem', flexWrap: 'wrap' }}>
            <select
              value={page.status}
              onChange={(e) => setPage({ ...page, status: e.target.value })}
              className="studio-status-select"
            >
              <option value="published">Active (Published)</option>
              <option value="draft">Draft</option>
              <option value="scheduled">Scheduled</option>
            </select>
            <a href={liveUrl} target="_blank" rel="noreferrer" className="btn btn-outline btn-sm">
              View Live Page <ExternalLink size={13} />
            </a>
            <button type="button" className="btn btn-primary btn-sm" onClick={handleSavePage} disabled={saving}>
              <Save size={14} /> {saving ? 'Saving...' : 'Save All Changes'}
            </button>
          </div>
        </div>

        {/* TAB 1: GOOGLE SEO & META */}
        {activeTab === 1 && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '1.1rem' }}>
            <div className="field">
              <div className="field-label-row">
                <label>Meta Page Title</label>
                <span>{titleLen} / 60–70 characters recommended</span>
              </div>
              <input
                value={page.seo?.metaTitle || ''}
                onChange={(e) => updateSeo('metaTitle', e.target.value)}
              />
            </div>

            <div className="field">
              <div className="field-label-row">
                <label>Meta Description</label>
                <span>{descLen} / 150–160 characters recommended</span>
              </div>
              <textarea
                rows={3}
                value={page.seo?.metaDescription || ''}
                onChange={(e) => updateSeo('metaDescription', e.target.value)}
              />
            </div>

            <div className="field">
              <div className="field-label-row">
                <label>Focus Target Keywords</label>
                <span>{keywords.length} keywords · Press Enter or comma to add</span>
              </div>
              <div className="keyword-box">
                <div className="keyword-chips">
                  {keywords.map((k) => (
                    <span key={k} className="keyword-chip">
                      {k}
                      <button type="button" onClick={() => removeKeyword(k)} aria-label={`Remove ${k}`}>
                        <X size={12} />
                      </button>
                    </span>
                  ))}
                </div>
                <input
                  value={keywordInput}
                  onChange={(e) => setKeywordInput(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ',') {
                      e.preventDefault();
                      addKeyword(keywordInput);
                    }
                  }}
                  placeholder="Type keyword and press Enter (e.g. nyc chiropractor)..."
                />
              </div>
            </div>

            <div className="field-grid">
              <div className="field">
                <label>Canonical URL</label>
                <input
                  value={page.seo?.canonicalUrl || ''}
                  onChange={(e) => updateSeo('canonicalUrl', e.target.value)}
                />
              </div>
              <div className="field">
                <label>Open Graph Image URL</label>
                <input
                  value={page.seo?.ogImage || ''}
                  onChange={(e) => updateSeo('ogImage', e.target.value)}
                />
              </div>
            </div>
          </div>
        )}

        {/* TAB 2: HERO & SECTION HEADLINES */}
        {activeTab === 2 && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
            {!(page.sections || []).length && (
              <p style={{ color: '#645f59' }}>No sections on this page yet. Use Pages &amp; Builder to add sections.</p>
            )}
            {(page.sections || []).map((sec, idx) => (
              <div key={sec._id || sec.sectionKey || idx} className="card" style={{ background: '#faf8f4' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.75rem' }}>
                  <div>
                    <span className="badge badge-green">{sec.type}</span>
                    <strong style={{ marginLeft: 8 }}>{sec.heading || sec.sectionKey}</strong>
                  </div>
                  <label style={{ fontSize: '0.8rem', display: 'flex', alignItems: 'center', gap: 6 }}>
                    <input
                      type="checkbox"
                      checked={sec.visible !== false}
                      onChange={(e) => updateSection(idx, { visible: e.target.checked })}
                    />
                    Visible
                  </label>
                </div>
                <div className="field-grid">
                  <div className="field"><label>Eyebrow</label><input value={sec.eyebrow || ''} onChange={(e) => updateSection(idx, { eyebrow: e.target.value })} /></div>
                  <div className="field"><label>Heading</label><input value={sec.heading || ''} onChange={(e) => updateSection(idx, { heading: e.target.value })} /></div>
                  <div className="field"><label>Heading Accent</label><input value={sec.headingAccent || ''} onChange={(e) => updateSection(idx, { headingAccent: e.target.value })} /></div>
                  <div className="field">
                    <label>Image URL</label>
                    <input
                      value={sec.images?.[0]?.url || ''}
                      onChange={(e) => {
                        const imgs = [...(sec.images || [])];
                        imgs[0] = { ...(imgs[0] || {}), url: e.target.value };
                        updateSection(idx, { images: imgs });
                      }}
                    />
                  </div>
                  <div className="field full"><label>Description</label><textarea rows={2} value={sec.description || ''} onChange={(e) => updateSection(idx, { description: e.target.value })} /></div>
                  {sec.type === 'pain_discovery' && (
                    <div className="field full">
                      <label>Educational Disclaimer</label>
                      <input
                        value={sec.seoContent || ''}
                        onChange={(e) => updateSection(idx, { seoContent: e.target.value })}
                        placeholder="Educational information only — not a medical diagnosis."
                      />
                    </div>
                  )}
                </div>

                {sec.type === 'pain_discovery' && Array.isArray(sec.items) && sec.items.length > 0 && (
                  <div style={{ marginTop: '1rem', borderTop: '1px solid rgba(26,24,22,0.1)', paddingTop: '0.85rem' }}>
                    <strong style={{ fontSize: '0.85rem', display: 'block', marginBottom: '0.65rem' }}>
                      3D Pain Discovery — Body Areas ({sec.items.length} Regions)
                    </strong>
                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(290px, 1fr))', gap: '0.75rem' }}>
                      {sec.items.map((region, rIdx) => {
                        const updateRegion = (patch) => {
                          const nextItems = [...sec.items];
                          nextItems[rIdx] = { ...region, ...patch };
                          updateSection(idx, { items: nextItems });
                        };
                        return (
                          <div
                            key={region.id || rIdx}
                            style={{
                              background: '#fff',
                              border: '1px solid rgba(26,24,22,0.1)',
                              borderRadius: 10,
                              padding: '0.75rem',
                              display: 'flex',
                              flexDirection: 'column',
                              gap: '0.45rem',
                            }}
                          >
                            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                              <strong style={{ fontSize: '0.85rem' }}>{region.label || region.id}</strong>
                              <span className="badge badge-green" style={{ fontSize: '0.7rem' }}>{region.id}</span>
                            </div>
                            <div className="field">
                              <label>Label</label>
                              <input value={region.label || ''} onChange={(e) => updateRegion({ label: e.target.value })} />
                            </div>
                            <div className="field">
                              <label>Subtitle</label>
                              <input value={region.subtitle || ''} onChange={(e) => updateRegion({ subtitle: e.target.value })} />
                            </div>
                            <div className="field">
                              <label>Educational Summary</label>
                              <textarea rows={2} value={region.summary || ''} onChange={(e) => updateRegion({ summary: e.target.value })} />
                            </div>
                            <div className="field">
                              <label>Common Conditions (comma separated)</label>
                              <input
                                value={(region.conditions || []).join(', ')}
                                onChange={(e) =>
                                  updateRegion({
                                    conditions: e.target.value.split(',').map((s) => s.trim()).filter(Boolean),
                                  })
                                }
                              />
                            </div>
                            <div className="field">
                              <label>Common Symptoms (comma separated)</label>
                              <input
                                value={(region.symptoms || []).join(', ')}
                                onChange={(e) =>
                                  updateRegion({
                                    symptoms: e.target.value.split(',').map((s) => s.trim()).filter(Boolean),
                                  })
                                }
                              />
                            </div>
                            <div className="field-grid">
                              <div className="field">
                                <label>Specialty Slug</label>
                                <input value={region.specialtySlug || ''} onChange={(e) => updateRegion({ specialtySlug: e.target.value })} />
                              </div>
                              <div className="field">
                                <label>CTA Text</label>
                                <input value={region.ctaText || 'Find Chiropractors'} onChange={(e) => updateRegion({ ctaText: e.target.value })} />
                              </div>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}
              </div>
            ))}
          </div>
        )}

        {/* TAB 3: HOMEPAGE INSURANCES */}
        {activeTab === 3 && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
            <div style={{ display: 'flex', gap: '0.6rem' }}>
              <input
                value={newInsName}
                onChange={(e) => setNewInsName(e.target.value)}
                placeholder="Add insurance provider (e.g. Empire BlueCross)..."
                style={{ flex: 1, padding: '0.55rem 0.75rem', borderRadius: 8, border: '1px solid rgba(26,24,22,0.12)' }}
              />
              <button
                type="button"
                className="btn btn-primary"
                onClick={async () => {
                  if (!newInsName.trim()) return;
                  await api.post('/api/admin/master-data', {
                    type: 'insurance',
                    name: newInsName.trim(),
                    slug: newInsName.trim().toLowerCase().replace(/[^a-z0-9]+/g, '-'),
                  });
                  setNewInsName('');
                  push('Insurance provider added.');
                  loadAll();
                }}
              >
                <Plus size={15} /> Add Insurance
              </button>
            </div>
            <div className="table-wrap">
              <table>
                <thead><tr><th>Insurance Provider</th><th>Slug</th><th>Action</th></tr></thead>
                <tbody>
                  {insurances.map((ins) => (
                    <tr key={ins._id}>
                      <td><strong>{ins.name}</strong></td>
                      <td>{ins.slug}</td>
                      <td>
                        <button
                          type="button"
                          className="btn btn-danger btn-sm"
                          onClick={async () => {
                            await api.delete(`/api/admin/master-data/${ins._id}`);
                            push('Removed.');
                            loadAll();
                          }}
                        >
                          <Trash2 size={13} />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* TAB 4: FAQS MANAGER */}
        {activeTab === 4 && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
            <div className="field-grid" style={{ background: '#faf8f4', padding: '1rem', borderRadius: 10 }}>
              <div className="field full">
                <label>New FAQ Question</label>
                <input value={newFaq.question} onChange={(e) => setNewFaq({ ...newFaq, question: e.target.value })} />
              </div>
              <div className="field full">
                <label>Answer</label>
                <textarea rows={2} value={newFaq.answer} onChange={(e) => setNewFaq({ ...newFaq, answer: e.target.value })} />
              </div>
              <div>
                <button
                  type="button"
                  className="btn btn-primary btn-sm"
                  onClick={async () => {
                    if (!newFaq.question.trim() || !newFaq.answer.trim()) return;
                    await api.post('/api/admin/faqs', {
                      ...newFaq,
                      assignedPages: [page.slug],
                    });
                    setNewFaq({ question: '', answer: '' });
                    push('FAQ added.');
                    loadAll();
                  }}
                >
                  <Plus size={14} /> Add FAQ
                </button>
              </div>
            </div>
            <div className="table-wrap">
              <table>
                <thead><tr><th>Question</th><th>Answer</th><th>Action</th></tr></thead>
                <tbody>
                  {faqs.map((f) => (
                    <tr key={f._id}>
                      <td><strong>{f.question}</strong></td>
                      <td style={{ fontSize: '0.82rem', color: '#645f59' }}>{f.answer}</td>
                      <td>
                        <button
                          type="button"
                          className="btn btn-danger btn-sm"
                          onClick={async () => {
                            await api.delete(`/api/admin/faqs/${f._id}`);
                            push('FAQ deleted.');
                            loadAll();
                          }}
                        >
                          <Trash2 size={13} />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* TAB 5: GOOGLE SCHEMA (JSON-LD) */}
        {activeTab === 5 && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
            <div style={{ display: 'flex', gap: '1.25rem', flexWrap: 'wrap' }}>
              {[
                ['medicalClinicSchema', 'MedicalClinic Schema'],
                ['localBusinessSchema', 'LocalBusiness Schema'],
                ['faqSchema', 'FAQPage Schema'],
                ['breadcrumbSchema', 'BreadcrumbList Schema'],
              ].map(([key, label]) => (
                <label key={key} style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: '0.88rem' }}>
                  <input
                    type="checkbox"
                    checked={Boolean(page.seo?.[key])}
                    onChange={(e) => updateSeo(key, e.target.checked)}
                  />
                  {label}
                </label>
              ))}
            </div>
            <div className="field">
              <label>Custom JSON-LD Schema</label>
              <textarea
                rows={7}
                value={page.seo?.customSchema || ''}
                onChange={(e) => updateSeo('customSchema', e.target.value)}
                placeholder='{"@context":"https://schema.org","@type":"MedicalClinic"}'
              />
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
