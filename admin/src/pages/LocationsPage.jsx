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
import GoogleAddressAutocomplete from '../components/GoogleAddressAutocomplete';
import SeoFieldsEditor from '../components/SeoFieldsEditor';
import { useToast } from '../context/ToastContext';
import api from '../services/api';

const TABS = [
  { id: 'general', label: 'General & URL' },
  { id: 'hero', label: 'Hero & Trust' },
  { id: 'network', label: 'Network & About' },
  { id: 'conditions', label: 'Conditions & Steps' },
  { id: 'faqs', label: 'FAQs & CTA' },
  { id: 'seo', label: 'SEO & Interlinking' },
  { id: 'schema', label: 'Schema (JSON-LD)' },
];

const EMPTY_LOC = {
  slug: '',
  name: '',
  borough: 'Manhattan',
  address: '',
  phone: '',
  hours: '',
  transit: '',
  heroEyebrow: '',
  heroHeading: '',
  heroDescription: '',
  trustNote: "Workers' Compensation, No-Fault (PIP), and major PPO plans accepted at this location.",
  highlights: [],
  providersHeading: '',
  providersDescription: '',
  aboutEyebrow: 'About This Location',
  aboutTitle: '',
  aboutImage: '',
  aboutContent: '',
  image: '',
  overviewImage: '',
  conditionsTreated: [],
  availableServices: [],
  nearbyAreas: [],
  faqs: [],
  ctaHeading: '',
  ctaDescription: '',
  ctaText: 'Book Evaluation',
  isActive: true,
  seo: { localBusinessSchema: true, faqSchema: true },
};

export default function LocationsPage() {
  const { push } = useToast();
  const [locations, setLocations] = useState([]);
  const [editing, setEditing] = useState(null);
  const [activeTab, setActiveTab] = useState('general');
  const [editorMode, setEditorMode] = useState('visual');
  const visualRef = useRef(null);

  const load = () =>
    api.get('/api/admin/locations').then((res) => setLocations(res.data.locations || []));

  useEffect(() => {
    load();
  }, []);

  useEffect(() => {
    if (editorMode === 'visual' && activeTab === 'network' && visualRef.current) {
      visualRef.current.innerHTML = editing?.aboutContent || '';
    }
  }, [editing?._id, activeTab, editorMode]);

  const openEditor = (loc) => {
    setEditing({ ...EMPTY_LOC, ...loc });
    setActiveTab('general');
    setEditorMode('visual');
  };

  const handleSave = async (e) => {
    e.preventDefault();
    try {
      const payload = { ...editing };
      if (editorMode === 'visual' && visualRef.current && activeTab === 'network') {
        payload.aboutContent = visualRef.current.innerHTML;
      }
      if (editing._id) await api.put(`/api/admin/locations/${editing._id}`, payload);
      else await api.post('/api/admin/locations', payload);
      push('Location page saved to MongoDB.');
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
      fd.append('category', 'location');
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
    const url = window.prompt('Enter internal or external URL (e.g. /services/chiropractor):');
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
          <h1>NYC Locations</h1>
          <p>Manage location pages, hero &amp; about sections, FAQs, conditions, SEO, and JSON-LD.</p>
        </div>
        <button type="button" className="btn btn-primary" onClick={() => openEditor(EMPTY_LOC)}>
          <Plus size={15} /> Add Location Page
        </button>
      </div>

      <div className="card table-wrap">
        <table>
          <thead>
            <tr>
              <th>Clinic</th>
              <th>Borough</th>
              <th>Address</th>
              <th>FAQs</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {locations.map((l) => (
              <tr key={l._id}>
                <td>
                  <strong>{l.name}</strong>
                  <div style={{ fontSize: '0.75rem', color: '#645f59' }}>/locations/chiropractor-in-{String(l.slug || '').replace(/^chiropractor-in-/i, '')}</div>
                </td>
                <td>{l.borough}</td>
                <td>{l.address}</td>
                <td>{l.faqs?.length || 0} FAQs</td>
                <td style={{ display: 'flex', gap: 6 }}>
                  <button type="button" className="btn btn-outline btn-sm" onClick={() => openEditor(l)}>
                    Edit Page
                  </button>
                  <button
                    type="button"
                    className="btn btn-danger btn-sm"
                    onClick={async () => {
                      if (!window.confirm('Delete location?')) return;
                      await api.delete(`/api/admin/locations/${l._id}`);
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
              {editing._id ? `Edit Location: ${editing.name}` : 'Create Location Page'}
            </h2>

            {/* 7 Tab Pills */}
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

            {/* 1. General & URL */}
            {activeTab === 'general' && (
              <div className="field-grid">
                <div className="field"><label>Location Name</label><input value={editing.name} onChange={(e) => setEditing({ ...editing, name: e.target.value })} required /></div>
                <div className="field"><label>URL Slug</label><input value={editing.slug} onChange={(e) => setEditing({ ...editing, slug: e.target.value })} required /></div>
                <div className="field"><label>Borough</label><input value={editing.borough} onChange={(e) => setEditing({ ...editing, borough: e.target.value })} required /></div>
                <div className="field"><label>Phone</label><input value={editing.phone || ''} onChange={(e) => setEditing({ ...editing, phone: e.target.value })} /></div>
                <div className="field full">
                  <label>Street Address (Google Maps Suggestions → Auto-Fill)</label>
                  <GoogleAddressAutocomplete
                    value={editing.address}
                    onChange={(address) => setEditing({ ...editing, address })}
                    onSelectPlace={({ address, lat, lng, borough, placeName, phone }) => {
                      const nextName = editing.name || placeName;
                      const nextSlug =
                        editing.slug ||
                        nextName.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
                      setEditing((prev) => ({
                        ...prev,
                        address,
                        name: nextName,
                        slug: nextSlug,
                        borough: borough || prev.borough,
                        phone: prev.phone || phone,
                        coordinates: {
                          ...(prev.coordinates || {}),
                          ...(lat !== null && lng !== null ? { lat, lng } : {}),
                        },
                      }));
                      push('Address, borough & GPS coordinates auto-filled from Google Maps.');
                    }}
                  />
                </div>
                <div className="field">
                  <label>Latitude (Auto-filled)</label>
                  <input
                    type="number"
                    step="any"
                    value={editing.coordinates?.lat ?? ''}
                    onChange={(e) =>
                      setEditing({
                        ...editing,
                        coordinates: { ...(editing.coordinates || {}), lat: Number(e.target.value) },
                      })
                    }
                  />
                </div>
                <div className="field">
                  <label>Longitude (Auto-filled)</label>
                  <input
                    type="number"
                    step="any"
                    value={editing.coordinates?.lng ?? ''}
                    onChange={(e) =>
                      setEditing({
                        ...editing,
                        coordinates: { ...(editing.coordinates || {}), lng: Number(e.target.value) },
                      })
                    }
                  />
                </div>
                <div className="field"><label>Hours</label><input value={editing.hours || ''} onChange={(e) => setEditing({ ...editing, hours: e.target.value })} /></div>
                <div className="field"><label>Subway / Transit</label><input value={editing.transit || ''} onChange={(e) => setEditing({ ...editing, transit: e.target.value })} /></div>
              </div>
            )}

            {/* 2. Hero & Trust */}
            {activeTab === 'hero' && (
              <div className="field-grid">
                <div className="field"><label>Hero Eyebrow</label><input value={editing.heroEyebrow || ''} onChange={(e) => setEditing({ ...editing, heroEyebrow: e.target.value })} /></div>
                <div className="field"><label>Hero Heading</label><input value={editing.heroHeading || ''} onChange={(e) => setEditing({ ...editing, heroHeading: e.target.value })} /></div>
                <div className="field full"><label>Hero Description</label><textarea rows={2} value={editing.heroDescription || ''} onChange={(e) => setEditing({ ...editing, heroDescription: e.target.value })} /></div>
                <div className="field full"><label>Trust / Insurance Note</label><input value={editing.trustNote || ''} onChange={(e) => setEditing({ ...editing, trustNote: e.target.value })} /></div>
                <div className="field full">
                  <label>Hero Visual Image URL</label>
                  <div style={{ display: 'flex', gap: 8 }}>
                    <input value={editing.image || ''} onChange={(e) => setEditing({ ...editing, image: e.target.value })} />
                    <label className="btn btn-outline btn-sm" style={{ cursor: 'pointer', whiteSpace: 'nowrap' }}>
                      <Upload size={14} /> Upload
                      <input type="file" accept="image/*" style={{ display: 'none' }} onChange={(e) => uploadImageToField(e.target.files?.[0], 'image')} />
                    </label>
                  </div>
                </div>
                <div className="field full">
                  <label>Clinic Highlights (comma separated)</label>
                  <input
                    value={(editing.highlights || []).join(', ')}
                    onChange={(e) =>
                      setEditing({
                        ...editing,
                        highlights: e.target.value.split(',').map((s) => s.trim()).filter(Boolean),
                      })
                    }
                  />
                </div>
              </div>
            )}

            {/* 3. Network & About */}
            {activeTab === 'network' && (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                <h3 style={{ fontSize: '1rem' }}>3. Local Network &amp; About Section</h3>
                <div className="field-grid">
                  <div className="field">
                    <label>Providers Network Heading</label>
                    <input value={editing.providersHeading || ''} onChange={(e) => setEditing({ ...editing, providersHeading: e.target.value })} />
                  </div>
                  <div className="field">
                    <label>About Eyebrow</label>
                    <input value={editing.aboutEyebrow || ''} onChange={(e) => setEditing({ ...editing, aboutEyebrow: e.target.value })} />
                  </div>
                  <div className="field full">
                    <label>Providers Network Description</label>
                    <textarea rows={2} value={editing.providersDescription || ''} onChange={(e) => setEditing({ ...editing, providersDescription: e.target.value })} />
                  </div>
                  <div className="field full">
                    <label>About Section H2 Title</label>
                    <input value={editing.aboutTitle || ''} onChange={(e) => setEditing({ ...editing, aboutTitle: e.target.value })} />
                  </div>
                  <div className="field full">
                    <label>About Section Image</label>
                    <div style={{ display: 'flex', gap: 8 }}>
                      <input
                        value={editing.aboutImage || editing.overviewImage || ''}
                        onChange={(e) => setEditing({ ...editing, aboutImage: e.target.value, overviewImage: e.target.value })}
                        placeholder="/images/... or uploaded URL"
                      />
                      <label className="btn btn-outline btn-sm" style={{ cursor: 'pointer', whiteSpace: 'nowrap' }}>
                        <Upload size={14} /> Upload
                        <input type="file" accept="image/*" style={{ display: 'none' }} onChange={(e) => uploadImageToField(e.target.files?.[0], 'aboutImage')} />
                      </label>
                    </div>
                  </div>
                </div>

                <div className="field">
                  <label>About Content (supports internal links for SEO)</label>
                  <div className="rte-wrap">
                    <div className="rte-top-bar">
                      <div style={{ display: 'flex', gap: 6 }}>
                        <button
                          type="button"
                          className={`btn btn-sm ${editorMode === 'visual' ? 'btn-primary' : 'btn-outline'}`}
                          onClick={() => setEditorMode('visual')}
                        >
                          <Eye size={13} /> Visual Editor
                        </button>
                        <button
                          type="button"
                          className={`btn btn-sm ${editorMode === 'html' ? 'btn-dark' : 'btn-outline'}`}
                          onClick={() => setEditorMode('html')}
                        >
                          <Code2 size={13} /> HTML Code
                        </button>
                      </div>
                      <div style={{ display: 'flex', gap: 6 }}>
                        <button type="button" className="btn btn-sm btn-primary" onClick={insertLink}>
                          <LinkIcon size={13} /> + Insert Link
                        </button>
                        <button type="button" className="btn btn-sm btn-primary" onClick={insertImage}>
                          <ImageIcon size={13} /> + Insert Image
                        </button>
                      </div>
                    </div>

                    {editorMode === 'visual' ? (
                      <>
                        <div className="rte-toolbar">
                          <button type="button" onClick={() => execFormat('bold')} title="Bold"><Bold size={14} /></button>
                          <button type="button" onClick={() => execFormat('italic')} title="Italic"><Italic size={14} /></button>
                          <button type="button" onClick={() => execFormat('underline')} title="Underline"><Underline size={14} /></button>
                          <button type="button" onClick={() => execFormat('formatBlock', '<h2>')} title="H2"><Heading2 size={14} /></button>
                          <button type="button" onClick={() => execFormat('formatBlock', '<h3>')} title="H3"><Heading3 size={14} /></button>
                          <button type="button" onClick={() => execFormat('insertUnorderedList')} title="Bullet List"><List size={14} /></button>
                          <button type="button" onClick={() => execFormat('insertOrderedList')} title="Numbered List"><ListOrdered size={14} /></button>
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
                      <textarea
                        rows={8}
                        value={editing.aboutContent || ''}
                        onChange={(e) => setEditing({ ...editing, aboutContent: e.target.value })}
                        style={{ border: 'none', borderRadius: 0 }}
                      />
                    )}
                  </div>
                </div>
              </div>
            )}

            {/* 4. Conditions & Steps */}
            {activeTab === 'conditions' && (
              <div className="field-grid">
                <div className="field full">
                  <label>Conditions Treated (comma separated)</label>
                  <textarea
                    rows={2}
                    value={(editing.conditionsTreated || []).join(', ')}
                    onChange={(e) => setEditing({ ...editing, conditionsTreated: e.target.value.split(',').map((s) => s.trim()).filter(Boolean) })}
                  />
                </div>
                <div className="field full">
                  <label>Available Services (comma separated)</label>
                  <textarea
                    rows={2}
                    value={(editing.availableServices || []).join(', ')}
                    onChange={(e) => setEditing({ ...editing, availableServices: e.target.value.split(',').map((s) => s.trim()).filter(Boolean) })}
                  />
                </div>
                <div className="field full">
                  <label>Nearby Neighborhoods / Areas (comma separated)</label>
                  <input
                    value={(editing.nearbyAreas || []).join(', ')}
                    onChange={(e) => setEditing({ ...editing, nearbyAreas: e.target.value.split(',').map((s) => s.trim()).filter(Boolean) })}
                  />
                </div>
              </div>
            )}

            {/* 5. FAQs & CTA */}
            {activeTab === 'faqs' && (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                <div className="field-grid">
                  <div className="field"><label>CTA Heading</label><input value={editing.ctaHeading || ''} onChange={(e) => setEditing({ ...editing, ctaHeading: e.target.value })} /></div>
                  <div className="field"><label>CTA Button Text</label><input value={editing.ctaText || ''} onChange={(e) => setEditing({ ...editing, ctaText: e.target.value })} /></div>
                </div>
                {(editing.faqs || []).map((f, idx) => (
                  <div key={idx} className="card" style={{ background: '#faf8f4', padding: '0.85rem' }}>
                    <div className="field-grid">
                      <div className="field full">
                        <label>FAQ #{idx + 1} Question</label>
                        <input
                          value={f.q}
                          onChange={(e) => {
                            const next = [...editing.faqs];
                            next[idx] = { ...next[idx], q: e.target.value };
                            setEditing({ ...editing, faqs: next });
                          }}
                        />
                      </div>
                      <div className="field full">
                        <label>Answer</label>
                        <textarea
                          rows={2}
                          value={f.a}
                          onChange={(e) => {
                            const next = [...editing.faqs];
                            next[idx] = { ...next[idx], a: e.target.value };
                            setEditing({ ...editing, faqs: next });
                          }}
                        />
                      </div>
                    </div>
                  </div>
                ))}
                <button
                  type="button"
                  className="btn btn-outline btn-sm"
                  onClick={() => setEditing({ ...editing, faqs: [...(editing.faqs || []), { q: '', a: '' }] })}
                >
                  <Plus size={14} /> Add FAQ Item
                </button>
              </div>
            )}

            {/* 6. SEO & Interlinking */}
            {activeTab === 'seo' && (
              <SeoFieldsEditor
                seo={editing.seo || {}}
                slugPreview={`/locations/chiropractor-in-${String(editing.slug || 'slug').replace(/^chiropractor-in-/i, '')}`}
                onChange={(seo) => setEditing({ ...editing, seo })}
              />
            )}

            {/* 7. Schema (JSON-LD) */}
            {activeTab === 'schema' && (
              <div className="field">
                <label>Custom JSON-LD Schema</label>
                <textarea
                  rows={8}
                  value={editing.seo?.customSchema || ''}
                  onChange={(e) => setEditing({ ...editing, seo: { ...(editing.seo || {}), customSchema: e.target.value } })}
                  placeholder='{"@context":"https://schema.org","@type":"LocalBusiness"}'
                />
              </div>
            )}

            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8, marginTop: '1.25rem', paddingTop: '1rem', borderTop: '1px solid rgba(26,24,22,0.1)' }}>
              <button type="button" className="btn btn-outline" onClick={() => setEditing(null)}>Cancel</button>
              <button type="submit" className="btn btn-primary">
                <Save size={15} /> {editing._id ? 'Save Location Page' : 'Create Location Page'}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
