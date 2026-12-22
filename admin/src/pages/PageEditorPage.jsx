import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  ArrowDown,
  ArrowLeft,
  ArrowUp,
  Copy,
  Eye,
  EyeOff,
  GripVertical,
  Plus,
  Save,
  Trash2,
  X,
} from 'lucide-react';
import SeoFieldsEditor from '../components/SeoFieldsEditor';
import { useToast } from '../context/ToastContext';
import api from '../services/api';

const SECTION_TYPE_OPTIONS = [
  'hero',
  'text_and_image',
  'services_grid',
  'cards_grid',
  'image_gallery',
  'testimonials',
  'statistics',
  'faq',
  'cta',
  'contact_form',
  'video',
  'rich_text',
  'custom_html',
  'ai_triage',
  'doctors_slider',
  'specialties_grid',
  'journey_steps',
  'network_stats',
  'locations_map',
  'final_cta',
];

export default function PageEditorPage() {
  const { id } = useParams();
  const { push } = useToast();
  const [page, setPage] = useState(null);
  const [tab, setTab] = useState('sections');
  const [saving, setSaving] = useState(false);
  const [dragIndex, setDragIndex] = useState(null);
  const [previewOpen, setPreviewOpen] = useState(false);

  useEffect(() => {
    api.get(`/api/admin/pages/${id}`).then((res) => setPage(res.data.page));
  }, [id]);

  if (!page) return <div className="card">Loading page builder...</div>;

  const updateSection = (idx, patch) => {
    const next = [...(page.sections || [])];
    next[idx] = { ...next[idx], ...patch };
    setPage({ ...page, sections: next });
  };

  const addSection = (type = 'text_and_image') => {
    const next = [
      ...(page.sections || []),
      {
        sectionKey: `${type}_${Date.now()}`,
        type,
        eyebrow: 'Section Eyebrow',
        heading: 'New Section Heading',
        subheading: '',
        description: 'Describe this section content...',
        images: [],
        buttons: [],
        items: [],
        surface: 'surface-ivory',
        visible: true,
        order: page.sections?.length || 0,
      },
    ];
    setPage({ ...page, sections: next });
  };

  const moveSection = (from, to) => {
    if (to < 0 || to >= page.sections.length) return;
    const next = [...page.sections];
    const [moved] = next.splice(from, 1);
    next.splice(to, 0, moved);
    setPage({ ...page, sections: next.map((s, i) => ({ ...s, order: i })) });
  };

  const duplicateSection = (idx) => {
    const src = page.sections[idx];
    const copy = { ...src, _id: undefined, sectionKey: `${src.sectionKey}_copy_${Date.now()}` };
    const next = [...page.sections];
    next.splice(idx + 1, 0, copy);
    setPage({ ...page, sections: next.map((s, i) => ({ ...s, order: i })) });
  };

  const deleteSection = (idx) => {
    const next = page.sections.filter((_, i) => i !== idx).map((s, i) => ({ ...s, order: i }));
    setPage({ ...page, sections: next });
  };

  const handleSave = async (nextStatus) => {
    setSaving(true);
    try {
      const payload = { ...page, ...(nextStatus ? { status: nextStatus } : {}) };
      const { data } = await api.put(`/api/admin/pages/${id}`, payload);
      setPage(data.page);
      push('Page saved to MongoDB.');
    } catch (err) {
      push(err.response?.data?.error || 'Save failed.', 'error');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div>
      <div className="page-header">
        <div>
          <Link to="/pages" style={{ fontSize: '0.82rem', color: '#645f59', textDecoration: 'none' }}>
            <ArrowLeft size={13} style={{ verticalAlign: 'middle' }} /> Back to Pages
          </Link>
          <h1>{page.title}</h1>
          <p>/{page.slug === 'home' ? '' : page.slug} · {page.status}</p>
        </div>

        <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
          <button type="button" className="btn btn-outline" onClick={() => setPreviewOpen(true)}>
            <Eye size={15} /> Preview
          </button>
          <button type="button" className="btn btn-outline" onClick={() => handleSave('draft')} disabled={saving}>
            Save Draft
          </button>
          <button type="button" className="btn btn-primary" onClick={() => handleSave('published')} disabled={saving}>
            <Save size={15} /> {saving ? 'Saving...' : 'Save & Publish'}
          </button>
        </div>
      </div>

      <div className="toolbar">
        <button
          type="button"
          className={`btn ${tab === 'sections' ? 'btn-dark' : 'btn-outline'}`}
          onClick={() => setTab('sections')}
        >
          Sections ({page.sections?.length || 0})
        </button>
        <button
          type="button"
          className={`btn ${tab === 'settings' ? 'btn-dark' : 'btn-outline'}`}
          onClick={() => setTab('settings')}
        >
          Page Settings
        </button>
        <button
          type="button"
          className={`btn ${tab === 'seo' ? 'btn-dark' : 'btn-outline'}`}
          onClick={() => setTab('seo')}
        >
          SEO &amp; Schema
        </button>
      </div>

      {tab === 'sections' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
          {(page.sections || []).map((sec, idx) => (
            <div
              key={sec._id || sec.sectionKey || idx}
              className="card"
              draggable
              onDragStart={() => setDragIndex(idx)}
              onDragOver={(e) => e.preventDefault()}
              onDrop={() => {
                if (dragIndex !== null && dragIndex !== idx) moveSection(dragIndex, idx);
                setDragIndex(null);
              }}
              style={{ opacity: sec.visible === false ? 0.65 : 1 }}
            >
              <div
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  gap: '0.75rem',
                  marginBottom: '1rem',
                  paddingBottom: '0.65rem',
                  borderBottom: '1px solid rgba(26,24,22,0.08)',
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                  <GripVertical size={16} color="#645f59" />
                  <strong>#{idx + 1}</strong>
                  <span className="badge badge-green">{sec.type}</span>
                  <span style={{ fontSize: '0.84rem', color: '#645f59' }}>{sec.heading}</span>
                </div>

                <div style={{ display: 'flex', gap: '0.35rem' }}>
                  <button
                    type="button"
                    className="btn btn-outline btn-sm"
                    onClick={() => updateSection(idx, { visible: sec.visible === false })}
                    title="Toggle visibility"
                  >
                    {sec.visible === false ? <EyeOff size={13} /> : <Eye size={13} />}
                  </button>
                  <button type="button" className="btn btn-outline btn-sm" onClick={() => moveSection(idx, idx - 1)}>
                    <ArrowUp size={13} />
                  </button>
                  <button type="button" className="btn btn-outline btn-sm" onClick={() => moveSection(idx, idx + 1)}>
                    <ArrowDown size={13} />
                  </button>
                  <button type="button" className="btn btn-outline btn-sm" onClick={() => duplicateSection(idx)}>
                    <Copy size={13} />
                  </button>
                  <button type="button" className="btn btn-danger btn-sm" onClick={() => deleteSection(idx)}>
                    <Trash2 size={13} />
                  </button>
                </div>
              </div>

              <div className="field-grid">
                <div className="field">
                  <label>Section Type</label>
                  <select
                    value={sec.type}
                    onChange={(e) => updateSection(idx, { type: e.target.value })}
                  >
                    {SECTION_TYPE_OPTIONS.map((t) => (
                      <option key={t} value={t}>{t}</option>
                    ))}
                  </select>
                </div>
                <div className="field">
                  <label>Surface / Background Theme</label>
                  <select
                    value={sec.surface || 'surface-ivory'}
                    onChange={(e) => updateSection(idx, { surface: e.target.value })}
                  >
                    <option value="surface-ivory">Silk Ivory</option>
                    <option value="surface-sage">Cashmere Sand</option>
                    <option value="surface-dark">Espresso Dark</option>
                    <option value="surface-dark-alt">Charcoal Alt</option>
                    <option value="custom">Custom Color</option>
                  </select>
                </div>
                <div className="field">
                  <label>Eyebrow Label</label>
                  <input
                    value={sec.eyebrow || ''}
                    onChange={(e) => updateSection(idx, { eyebrow: e.target.value })}
                  />
                </div>
                <div className="field">
                  <label>Heading</label>
                  <input
                    value={sec.heading || ''}
                    onChange={(e) => updateSection(idx, { heading: e.target.value })}
                  />
                </div>
                <div className="field">
                  <label>Heading Accent (Serif)</label>
                  <input
                    value={sec.headingAccent || ''}
                    onChange={(e) => updateSection(idx, { headingAccent: e.target.value })}
                  />
                </div>
                <div className="field">
                  <label>Primary Image URL (Desktop)</label>
                  <input
                    value={sec.images?.[0]?.url || ''}
                    onChange={(e) => {
                      const imgs = [...(sec.images || [])];
                      imgs[0] = { ...(imgs[0] || {}), url: e.target.value };
                      updateSection(idx, { images: imgs });
                    }}
                    placeholder="/uploads/... or /images/..."
                  />
                </div>
                <div className="field">
                  <label>Image Alt Text</label>
                  <input
                    value={sec.images?.[0]?.alt || ''}
                    onChange={(e) => {
                      const imgs = [...(sec.images || [])];
                      imgs[0] = { ...(imgs[0] || {}), alt: e.target.value };
                      updateSection(idx, { images: imgs });
                    }}
                  />
                </div>
                <div className="field">
                  <label>Primary Button Text</label>
                  <input
                    value={sec.buttons?.[0]?.text || ''}
                    onChange={(e) => {
                      const btns = [...(sec.buttons || [])];
                      btns[0] = { ...(btns[0] || { variant: 'dark', action: 'link' }), text: e.target.value };
                      updateSection(idx, { buttons: btns });
                    }}
                  />
                </div>
                <div className="field">
                  <label>Primary Button URL</label>
                  <input
                    value={sec.buttons?.[0]?.url || ''}
                    onChange={(e) => {
                      const btns = [...(sec.buttons || [])];
                      btns[0] = { ...(btns[0] || { variant: 'dark', action: 'link' }), url: e.target.value };
                      updateSection(idx, { buttons: btns });
                    }}
                  />
                </div>
                <div className="field full">
                  <label>Description / Body Copy</label>
                  <textarea
                    rows={3}
                    value={sec.description || ''}
                    onChange={(e) => updateSection(idx, { description: e.target.value })}
                  />
                </div>
              </div>
            </div>
          ))}

          <div className="card" style={{ display: 'flex', gap: '0.6rem', flexWrap: 'wrap', alignItems: 'center' }}>
            <strong style={{ marginRight: 8 }}>Add Section:</strong>
            {['text_and_image', 'services_grid', 'cards_grid', 'faq', 'cta', 'rich_text', 'contact_form'].map((t) => (
              <button key={t} type="button" className="btn btn-outline btn-sm" onClick={() => addSection(t)}>
                <Plus size={13} /> {t}
              </button>
            ))}
          </div>
        </div>
      )}

      {tab === 'settings' && (
        <div className="card field-grid">
          <div className="field">
            <label>Page Title</label>
            <input value={page.title} onChange={(e) => setPage({ ...page, title: e.target.value })} />
          </div>
          <div className="field">
            <label>Slug</label>
            <input
              value={page.slug}
              disabled={page.isSystemPage}
              onChange={(e) => setPage({ ...page, slug: e.target.value })}
            />
          </div>
          <div className="field">
            <label>Status</label>
            <select value={page.status} onChange={(e) => setPage({ ...page, status: e.target.value })}>
              <option value="published">Published</option>
              <option value="draft">Draft</option>
              <option value="scheduled">Scheduled</option>
            </select>
          </div>
          <div className="field">
            <label>Scheduled Publish Date (if scheduled)</label>
            <input
              type="datetime-local"
              value={page.scheduledAt ? page.scheduledAt.slice(0, 16) : ''}
              onChange={(e) => setPage({ ...page, scheduledAt: e.target.value })}
            />
          </div>
        </div>
      )}

      {tab === 'seo' && (
        <div className="card">
          <SeoFieldsEditor
            seo={page.seo || {}}
            slugPreview={`/${page.slug === 'home' ? '' : page.slug}`}
            onChange={(seo) => setPage({ ...page, seo })}
          />
        </div>
      )}

      {previewOpen && (
        <div className="modal-backdrop">
          <div className="modal-card">
            <div className="modal-header-row">
              <h2>Section Outline Preview: {page.title}</h2>
              <button
                type="button"
                className="modal-close-btn"
                onClick={() => setPreviewOpen(false)}
                aria-label="Close modal"
                title="Close"
              >
                <X size={18} />
              </button>
            </div>
            {(page.sections || [])
              .filter((s) => s.visible !== false)
              .map((s, i) => (
                <div key={i} style={{ padding: '0.85rem', borderBottom: '1px solid #eee' }}>
                  <small style={{ color: '#1e4d3b', fontWeight: 600 }}>{s.eyebrow || s.type}</small>
                  <h3>{s.heading} {s.headingAccent}</h3>
                  <p style={{ fontSize: '0.86rem', color: '#645f59' }}>{s.description}</p>
                </div>
              ))}
            <div style={{ marginTop: '1rem', textAlign: 'right' }}>
              <button type="button" className="btn btn-dark" onClick={() => setPreviewOpen(false)}>
                Close Preview
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
