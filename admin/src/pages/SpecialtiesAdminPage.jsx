import { useEffect, useRef, useState } from 'react';
import {
  Bold,
  Code2,
  Eye,
  Heading2,
  Heading3,
  Image as ImageIcon,
  Italic,
  Link as LinkIcon,
  List,
  ListOrdered,
  Plus,
  Save,
  Trash2,
  Underline,
  Upload,
} from 'lucide-react';
import SeoFieldsEditor from '../components/SeoFieldsEditor';
import { useToast } from '../context/ToastContext';
import api from '../services/api';

const TABS = [
  { id: 'general', label: 'General & URL' },
  { id: 'hero', label: 'Hero & Trust' },
  { id: 'overview', label: 'Overview & Providers' },
  { id: 'conditions', label: 'Conditions & Protocol' },
  { id: 'visit', label: 'Visit & Insurance' },
  { id: 'faqs', label: 'FAQs & CTA' },
  { id: 'seo', label: 'SEO & Schema' },
];

const EMPTY_SPEC = {
  slug: '',
  code: '01',
  name: '',
  category: 'Specialty Care',
  tagline: '',
  description: '',
  duration: '45 min consultation',
  heroEyebrow: '',
  heroHeading: '',
  heroAccent: 'in New York City',
  trustText: "Workers' Comp · No-Fault · PPO",
  image: '',
  providersHeading: '',
  aboutTitle: '',
  aboutContent: '',
  symptomsHeading: 'Common Symptoms & Causes We Evaluate',
  symptomsIntro: '',
  evaluationHeading: '',
  evaluationContent: '',
  insuranceHeading: 'Workers’ Compensation, No-Fault (PIP) & Insurance Coverage',
  insuranceContent: '',
  conditions: [],
  conditionDescriptions: [],
  protocols: [],
  faqs: [],
  ctaHeading: '',
  ctaDescription: '',
  ctaText: 'Book Evaluation',
  isActive: true,
  seo: { medicalClinicSchema: true, faqSchema: true },
};

export default function SpecialtiesAdminPage() {
  const { push } = useToast();
  const [specialties, setSpecialties] = useState([]);
  const [editing, setEditing] = useState(null);
  const [activeTab, setActiveTab] = useState('general');
  const [editorMode, setEditorMode] = useState('visual');
  const visualRef = useRef(null);

  const load = () =>
    api.get('/api/admin/specialties').then((res) => setSpecialties(res.data.specialties || []));

  useEffect(() => {
    load();
  }, []);

  useEffect(() => {
    if (editorMode === 'visual' && activeTab === 'overview' && visualRef.current) {
      visualRef.current.innerHTML = editing?.aboutContent || '';
    }
  }, [editing?._id, activeTab, editorMode]);
  const openEditor = (spec) => {
    setEditing({ ...EMPTY_SPEC, ...spec });
    setActiveTab('general');
    setEditorMode('visual');
  };

  const handleSave = async (e) => {
    e.preventDefault();
    try {
      const payload = { ...editing };
      if (editorMode === 'visual' && visualRef.current && activeTab === 'overview') {
        payload.aboutContent = visualRef.current.innerHTML;
      }
      if (editing._id) await api.put(`/api/admin/specialties/${editing._id}`, payload);
      else await api.post('/api/admin/specialties', payload);
      push('Specialty page saved to MongoDB.');
      setEditing(null);
      load();
    } catch (err) {
      push(err.response?.data?.error || 'Save failed.', 'error');
    }
  };

  const uploadImageToField = async (file, fieldKey) => {
    if (!file) return;
    try {
      const fd = new FormData();
      fd.append('files', file);
      fd.append('category', 'specialty');
      const { data } = await api.post('/api/admin/media/upload', fd);
      const url = data.items?.[0]?.webpUrl || data.items?.[0]?.url;
      if (url) {
        setEditing((prev) => ({ ...prev, [fieldKey]: url }));
        push('Image uploaded and attached.');
      }
    } catch {
      push('Image upload failed.', 'error');
    }
  };

  const execFormat = (cmd, val = null) => {
    if (!visualRef.current) return;
    visualRef.current.focus();
    document.execCommand(cmd, false, val);
    setEditing((prev) => ({ ...prev, aboutContent: visualRef.current.innerHTML }));
  };

  const insertLink = () => {
    const url = window.prompt('Enter internal or external URL (e.g. /locations/midtown-manhattan):');
    if (url) execFormat('createLink', url);
  };

  const insertImage = () => {
    const url = window.prompt('Enter image URL (e.g. /uploads/... or /images/...):');
    if (url) execFormat('insertImage', url);
  };

  return (
    <div>
      <div className="page-header">
        <div>
          <h1>Specialties &amp; Services</h1>
          <p>Edit every section of /services/:slug pages directly from MongoDB.</p>
        </div>
        <button type="button" className="btn btn-primary" onClick={() => openEditor(EMPTY_SPEC)}>
          <Plus size={15} /> Add Specialty Page
        </button>
      </div>

      <div className="card table-wrap">
        <table>
          <thead>
            <tr>
              <th>Code</th>
              <th>Specialty</th>
              <th>Category</th>
              <th>FAQs</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {specialties.map((s) => (
              <tr key={s._id}>
                <td>{s.code}</td>
                <td>
                  <strong>{s.name}</strong>
                  <div style={{ fontSize: '0.75rem', color: '#645f59' }}>/services/{s.slug}</div>
                </td>
                <td>{s.category}</td>
                <td>{s.faqs?.length || 0} FAQs</td>
                <td style={{ display: 'flex', gap: 6 }}>
                  <button type="button" className="btn btn-outline btn-sm" onClick={() => openEditor(s)}>
                    Edit Page
                  </button>
                  <button
                    type="button"
                    className="btn btn-danger btn-sm"
                    onClick={async () => {
                      if (!window.confirm('Delete specialty?')) return;
                      await api.delete(`/api/admin/specialties/${s._id}`);
                      push('Deleted.');
                      load();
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

      {editing && (
        <div className="modal-backdrop" onClick={() => setEditing(null)}>
          <form
            className="modal-card"
            style={{ width: 'min(980px, 100%)' }}
            onSubmit={handleSave}
            onClick={(e) => e.stopPropagation()}
          >
            <h2 style={{ marginBottom: '0.85rem' }}>
              {editing._id ? `Edit Specialty: ${editing.name}` : 'Create Specialty Page'}
            </h2>

            <div className="loc-tabs-bar">
              {TABS.map((t) => (
                <button
                  key={t.id}
                  type="button"
                  className={`loc-tab-pill ${activeTab === t.id ? 'is-active' : ''}`}
                  onClick={() => setActiveTab(t.id)}
                >
                  {t.label}
                </button>
              ))}
            </div>

            {activeTab === 'general' && (
              <div className="field-grid">
                <div className="field"><label>Specialty Name</label><input value={editing.name} onChange={(e) => setEditing({ ...editing, name: e.target.value })} required /></div>
                <div className="field"><label>URL Slug</label><input value={editing.slug} onChange={(e) => setEditing({ ...editing, slug: e.target.value })} required /></div>
                <div className="field"><label>Code</label><input value={editing.code || ''} onChange={(e) => setEditing({ ...editing, code: e.target.value })} /></div>
                <div className="field"><label>Category</label><input value={editing.category || ''} onChange={(e) => setEditing({ ...editing, category: e.target.value })} /></div>
                <div className="field full"><label>Tagline</label><input value={editing.tagline || ''} onChange={(e) => setEditing({ ...editing, tagline: e.target.value })} /></div>
              </div>
            )}

            {activeTab === 'hero' && (
              <div className="field-grid">
                <div className="field"><label>Hero Eyebrow</label><input value={editing.heroEyebrow || ''} onChange={(e) => setEditing({ ...editing, heroEyebrow: e.target.value })} /></div>
                <div className="field"><label>Hero Heading</label><input value={editing.heroHeading || ''} onChange={(e) => setEditing({ ...editing, heroHeading: e.target.value })} /></div>
                <div className="field"><label>Hero Serif Accent</label><input value={editing.heroAccent || ''} onChange={(e) => setEditing({ ...editing, heroAccent: e.target.value })} /></div>
                <div className="field"><label>Consultation Duration</label><input value={editing.duration || ''} onChange={(e) => setEditing({ ...editing, duration: e.target.value })} /></div>
                <div className="field full"><label>Hero Description</label><textarea rows={2} value={editing.description || ''} onChange={(e) => setEditing({ ...editing, description: e.target.value })} /></div>
                <div className="field full"><label>Trust / Insurance Line</label><input value={editing.trustText || ''} onChange={(e) => setEditing({ ...editing, trustText: e.target.value })} /></div>
                <div className="field full">
                  <label>Hero 3D Image URL</label>
                  <div style={{ display: 'flex', gap: 8 }}>
                    <input value={editing.image || ''} onChange={(e) => setEditing({ ...editing, image: e.target.value })} />
                    <label className="btn btn-outline btn-sm" style={{ cursor: 'pointer', whiteSpace: 'nowrap' }}>
                      <Upload size={14} /> Upload
                      <input type="file" accept="image/*" style={{ display: 'none' }} onChange={(e) => uploadImageToField(e.target.files?.[0], 'image')} />
                    </label>
                  </div>
                </div>
              </div>
            )}

            {activeTab === 'overview' && (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                <div className="field-grid">
                  <div className="field"><label>Overview H2 Title</label><input value={editing.aboutTitle || ''} onChange={(e) => setEditing({ ...editing, aboutTitle: e.target.value })} /></div>
                  <div className="field"><label>Specialists Section Heading</label><input value={editing.providersHeading || ''} onChange={(e) => setEditing({ ...editing, providersHeading: e.target.value })} /></div>
                </div>

                <div className="field">
                  <label>Overview Content (supports internal links for SEO)</label>
                  <div className="rte-wrap">
                    <div className="rte-top-bar">
                      <div style={{ display: 'flex', gap: 6 }}>
                        <button type="button" className={`btn btn-sm ${editorMode === 'visual' ? 'btn-primary' : 'btn-outline'}`} onClick={() => setEditorMode('visual')}>
                          <Eye size={13} /> Visual Editor
                        </button>
                        <button type="button" className={`btn btn-sm ${editorMode === 'html' ? 'btn-dark' : 'btn-outline'}`} onClick={() => setEditorMode('html')}>
                          <Code2 size={13} /> HTML Code
                        </button>
                      </div>
                      <div style={{ display: 'flex', gap: 6 }}>
                        <button type="button" className="btn btn-sm btn-primary" onClick={insertLink}><LinkIcon size={13} /> + Insert Link</button>
                        <button type="button" className="btn btn-sm btn-primary" onClick={insertImage}><ImageIcon size={13} /> + Insert Image</button>
                      </div>
                    </div>
                    {editorMode === 'visual' ? (
                      <>
                        <div className="rte-toolbar">
                          <button type="button" onClick={() => execFormat('bold')}><Bold size={14} /></button>
                          <button type="button" onClick={() => execFormat('italic')}><Italic size={14} /></button>
                          <button type="button" onClick={() => execFormat('underline')}><Underline size={14} /></button>
                          <button type="button" onClick={() => execFormat('formatBlock', '<h2>')}><Heading2 size={14} /></button>
                          <button type="button" onClick={() => execFormat('formatBlock', '<h3>')}><Heading3 size={14} /></button>
                          <button type="button" onClick={() => execFormat('insertUnorderedList')}><List size={14} /></button>
                          <button type="button" onClick={() => execFormat('insertOrderedList')}><ListOrdered size={14} /></button>
                        </div>
                        <div
                          ref={visualRef}
                          className="rte-editable"
                          contentEditable
                          suppressContentEditableWarning
                          onInput={(e) => setEditing({ ...editing, aboutContent: e.currentTarget.innerHTML })}
                        />
                      </>
                    ) : (
                      <textarea rows={8} value={editing.aboutContent || ''} onChange={(e) => setEditing({ ...editing, aboutContent: e.target.value })} style={{ border: 'none', borderRadius: 0 }} />
                    )}
                  </div>
                </div>
              </div>
            )}

            {activeTab === 'conditions' && (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
                <div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
                    <label style={{ fontSize: '0.76rem', fontWeight: 600, color: '#645f59', textTransform: 'uppercase' }}>
                      Targeted Clinical Indications / Conditions &amp; Card Descriptions
                    </label>
                    <button
                      type="button"
                      className="btn btn-outline btn-sm"
                      onClick={() =>
                        setEditing({
                          ...editing,
                          conditions: [...(editing.conditions || []), ''],
                          conditionDescriptions: [...(editing.conditionDescriptions || []), ''],
                        })
                      }
                    >
                      <Plus size={13} /> Add Condition
                    </button>
                  </div>
                  <div style={{ display: 'grid', gap: 10 }}>
                    {(editing.conditions || []).map((cond, idx) => (
                      <div key={idx} className="card" style={{ background: '#faf8f4', padding: '0.75rem', display: 'grid', gap: 6 }}>
                        <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
                          <span className="badge badge-gray" style={{ minWidth: 32, justifyContent: 'center' }}>
                            {idx + 1}
                          </span>
                          <input
                            value={cond}
                            onChange={(e) => {
                              const next = [...(editing.conditions || [])];
                              next[idx] = e.target.value;
                              setEditing({ ...editing, conditions: next });
                            }}
                            style={{ flex: 1, padding: '0.45rem 0.7rem', borderRadius: 8, border: '1px solid rgba(26,24,22,0.12)' }}
                            placeholder={`Condition #${idx + 1} Title`}
                          />
                          <button
                            type="button"
                            className="btn btn-danger btn-sm"
                            onClick={() =>
                              setEditing({
                                ...editing,
                                conditions: (editing.conditions || []).filter((_, i) => i !== idx),
                                conditionDescriptions: (editing.conditionDescriptions || []).filter((_, i) => i !== idx),
                              })
                            }
                          >
                            <Trash2 size={13} />
                          </button>
                        </div>
                        <input
                          value={editing.conditionDescriptions?.[idx] || ''}
                          onChange={(e) => {
                            const nextDesc = [...(editing.conditionDescriptions || [])];
                            while (nextDesc.length <= idx) nextDesc.push('');
                            nextDesc[idx] = e.target.value;
                            setEditing({ ...editing, conditionDescriptions: nextDesc });
                          }}
                          style={{ width: '100%', padding: '0.45rem 0.7rem', borderRadius: 8, border: '1px solid rgba(26,24,22,0.12)', fontSize: '0.84rem' }}
                          placeholder="Card description (e.g. Targeted orthopedic testing, kinetic-chain screening...)"
                        />
                      </div>
                    ))}
                  </div>
                </div>

                <div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
                    <label style={{ fontSize: '0.76rem', fontWeight: 600, color: '#645f59', textTransform: 'uppercase' }}>
                      Clinical Protocol Steps (01, 02, 03, 04)
                    </label>
                    <button
                      type="button"
                      className="btn btn-outline btn-sm"
                      onClick={() => setEditing({ ...editing, protocols: [...(editing.protocols || []), ''] })}
                    >
                      <Plus size={13} /> Add Step
                    </button>
                  </div>
                  <div style={{ display: 'grid', gap: 8 }}>
                    {(editing.protocols || []).map((proto, idx) => (
                      <div key={idx} style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
                        <span className="badge badge-green" style={{ minWidth: 32, justifyContent: 'center' }}>
                          {String(idx + 1).padStart(2, '0')}
                        </span>
                        <input
                          value={proto}
                          onChange={(e) => {
                            const next = [...(editing.protocols || [])];
                            next[idx] = e.target.value;
                            setEditing({ ...editing, protocols: next });
                          }}
                          style={{ flex: 1, padding: '0.5rem 0.7rem', borderRadius: 8, border: '1px solid rgba(26,24,22,0.12)' }}
                          placeholder={`Protocol Step ${String(idx + 1).padStart(2, '0')}`}
                        />
                        <button
                          type="button"
                          className="btn btn-danger btn-sm"
                          onClick={() =>
                            setEditing({
                              ...editing,
                              protocols: (editing.protocols || []).filter((_, i) => i !== idx),
                            })
                          }
                        >
                          <Trash2 size={13} />
                        </button>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="field-grid">
                  <div className="field full">
                    <label>Symptoms Section H2 Heading</label>
                    <input value={editing.symptomsHeading || ''} onChange={(e) => setEditing({ ...editing, symptomsHeading: e.target.value })} />
                  </div>
                  <div className="field full">
                    <label>Symptoms Section Intro Paragraph</label>
                    <textarea rows={2} value={editing.symptomsIntro || ''} onChange={(e) => setEditing({ ...editing, symptomsIntro: e.target.value })} />
                  </div>
                </div>
              </div>
            )}

            {activeTab === 'visit' && (
              <div className="field-grid">
                <div className="field full">
                  <label>First Visit H2 Heading</label>
                  <input value={editing.evaluationHeading || ''} onChange={(e) => setEditing({ ...editing, evaluationHeading: e.target.value })} />
                </div>
                <div className="field full">
                  <label>First Visit Content (HTML)</label>
                  <textarea rows={4} value={editing.evaluationContent || ''} onChange={(e) => setEditing({ ...editing, evaluationContent: e.target.value })} />
                </div>
                <div className="field full">
                  <label>Insurance &amp; Workers&apos; Comp H2 Heading</label>
                  <input value={editing.insuranceHeading || ''} onChange={(e) => setEditing({ ...editing, insuranceHeading: e.target.value })} />
                </div>
                <div className="field full">
                  <label>Insurance &amp; Workers&apos; Comp Content (HTML)</label>
                  <textarea rows={4} value={editing.insuranceContent || ''} onChange={(e) => setEditing({ ...editing, insuranceContent: e.target.value })} />
                </div>
              </div>
            )}

            {activeTab === 'faqs' && (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                <div className="field-grid">
                  <div className="field"><label>Sidebar CTA Heading</label><input value={editing.ctaHeading || ''} onChange={(e) => setEditing({ ...editing, ctaHeading: e.target.value })} /></div>
                  <div className="field"><label>Sidebar CTA Button Text</label><input value={editing.ctaText || ''} onChange={(e) => setEditing({ ...editing, ctaText: e.target.value })} /></div>
                  <div className="field full"><label>Sidebar CTA Description</label><input value={editing.ctaDescription || ''} onChange={(e) => setEditing({ ...editing, ctaDescription: e.target.value })} /></div>
                </div>
                {(editing.faqs || []).map((f, idx) => (
                  <div key={idx} className="card" style={{ background: '#faf8f4', padding: '0.85rem' }}>
                    <div className="field-grid">
                      <div className="field full"><label>FAQ #{idx + 1} Question</label><input value={f.q} onChange={(e) => { const n = [...editing.faqs]; n[idx] = { ...n[idx], q: e.target.value }; setEditing({ ...editing, faqs: n }); }} /></div>
                      <div className="field full"><label>Answer</label><textarea rows={2} value={f.a} onChange={(e) => { const n = [...editing.faqs]; n[idx] = { ...n[idx], a: e.target.value }; setEditing({ ...editing, faqs: n }); }} /></div>
                    </div>
                  </div>
                ))}
                <button type="button" className="btn btn-outline btn-sm" onClick={() => setEditing({ ...editing, faqs: [...(editing.faqs || []), { q: '', a: '' }] })}>
                  <Plus size={14} /> Add FAQ Item
                </button>
              </div>
            )}

            {activeTab === 'seo' && (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                <SeoFieldsEditor
                  seo={editing.seo || {}}
                  slugPreview={`/services/${editing.slug || 'slug'}`}
                  onChange={(seo) => setEditing({ ...editing, seo })}
                />
              </div>
            )}

            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8, marginTop: '1.25rem', paddingTop: '1rem', borderTop: '1px solid rgba(26,24,22,0.1)' }}>
              <button type="button" className="btn btn-outline" onClick={() => setEditing(null)}>Cancel</button>
              <button type="submit" className="btn btn-primary">
                <Save size={15} /> {editing._id ? 'Save Specialty Page' : 'Create Specialty Page'}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
