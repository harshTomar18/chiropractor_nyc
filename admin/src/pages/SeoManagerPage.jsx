import { useEffect, useMemo, useState } from 'react';
import { Code2, ExternalLink, RefreshCw, Save, Sparkles, X } from 'lucide-react';
import { useToast } from '../context/ToastContext';
import api from '../services/api';

const KIND_TABS = [
  { id: 'all', label: 'All' },
  { id: 'page', label: 'Pages' },
  { id: 'location', label: 'Locations' },
  { id: 'specialty', label: 'Specialties' },
  { id: 'blog', label: 'Blogs' },
  { id: 'doctor', label: 'Doctors' },
];

export default function SeoManagerPage() {
  const { push } = useToast();
  const [items, setItems] = useState([]);
  const [kindFilter, setKindFilter] = useState('all');
  const [search, setSearch] = useState('');
  const [editing, setEditing] = useState(null);
  const [saving, setSaving] = useState(false);
  const [generating, setGenerating] = useState(false);

  const load = () => {
    api.get('/api/admin/seo/audit').then((res) => setItems(res.data.items || []));
  };

  useEffect(() => {
    load();
  }, []);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return items.filter((item) => {
      if (kindFilter !== 'all' && item.kind !== kindFilter) return false;
      if (!q) return true;
      return (
        String(item.label || '').toLowerCase().includes(q) ||
        String(item.slug || '').toLowerCase().includes(q) ||
        String(item.seo?.metaTitle || '').toLowerCase().includes(q)
      );
    });
  }, [items, kindFilter, search]);

  const publicBase = (import.meta.env.VITE_API_URL || 'http://localhost:5200').replace(/\/$/, '');

  const openSchemaEditor = (item) => {
    const existingCustom = (item.seo?.customSchema || '').trim();
    setEditing({
      ...item,
      metaTitle: item.seo?.metaTitle || '',
      metaDescription: item.seo?.metaDescription || '',
      canonicalUrl: item.seo?.canonicalUrl || '',
      robotsIndex: item.seo?.robotsIndex !== false,
      robotsFollow: item.seo?.robotsFollow !== false,
      customSchema: existingCustom || item.autoSchema || '',
    });
  };

  const jsonValidationError = useMemo(() => {
    if (!editing) return '';
    const raw = String(editing.customSchema || '').trim();
    if (!raw) return '';
    try {
      JSON.parse(raw);
      return '';
    } catch (err) {
      return err.message || 'Invalid JSON';
    }
  }, [editing]);

  const handleSave = async (e) => {
    e.preventDefault();
    if (!editing || saving) return;
    if (jsonValidationError) {
      push(`Invalid JSON-LD: ${jsonValidationError}`, 'error');
      return;
    }
    setSaving(true);
    try {
      await api.put(`/api/admin/seo/item/${editing.kind}/${editing.id}`, {
        seo: {
          metaTitle: editing.metaTitle,
          metaDescription: editing.metaDescription,
          canonicalUrl: editing.canonicalUrl,
          robotsIndex: editing.robotsIndex,
          robotsFollow: editing.robotsFollow,
          customSchema: editing.customSchema,
        },
      });
      push(`Saved SEO & Schema for ${editing.slug}`);
      setEditing(null);
      load();
    } catch (err) {
      push(err.response?.data?.error || 'Failed to save SEO & Schema.', 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleAutoGenerateAll = async (overwrite = false) => {
    if (generating) return;
    if (
      overwrite &&
      !window.confirm('Overwrite all existing custom schemas with freshly auto-generated schemas?')
    ) {
      return;
    }
    setGenerating(true);
    try {
      const { data } = await api.post('/api/admin/seo/auto-generate-all', { overwrite });
      push(`Auto-generated schemas for ${data.updated || 0} item(s).`);
      load();
    } catch (err) {
      push(err.response?.data?.error || 'Failed to auto-generate schemas.', 'error');
    } finally {
      setGenerating(false);
    }
  };

  return (
    <div>
      <div className="page-header">
        <div>
          <h1>Centralized SEO &amp; Schema Manager</h1>
          <p>Auto-generate accurate per-page JSON-LD schemas, edit any page&rsquo;s schema, and audit sitemaps.</p>
        </div>
        <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
          <button
            type="button"
            className="btn btn-primary"
            disabled={generating}
            onClick={() => handleAutoGenerateAll(false)}
          >
            <Sparkles size={14} /> {generating ? 'Generating...' : 'Auto-Generate Missing Schemas'}
          </button>
          <button
            type="button"
            className="btn btn-outline"
            disabled={generating}
            onClick={() => handleAutoGenerateAll(true)}
            title="Regenerate schemas for all pages from current database records"
          >
            <RefreshCw size={14} /> Regenerate All
          </button>
          <a href={`${publicBase}/sitemap.xml`} target="_blank" rel="noreferrer" className="btn btn-outline">
            <ExternalLink size={14} /> sitemap.xml
          </a>
          <a href={`${publicBase}/robots.txt`} target="_blank" rel="noreferrer" className="btn btn-outline">
            <ExternalLink size={14} /> robots.txt
          </a>
        </div>
      </div>

      <div className="card">
        <div
          className="toolbar"
          style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.75rem' }}
        >
          <div style={{ display: 'flex', gap: '0.4rem', flexWrap: 'wrap' }}>
            {KIND_TABS.map((t) => (
              <button
                key={t.id}
                type="button"
                className={`btn btn-sm ${kindFilter === t.id ? 'btn-primary' : 'btn-outline'}`}
                onClick={() => setKindFilter(t.id)}
              >
                {t.label}
              </button>
            ))}
          </div>
          <input
            placeholder="Search by URL, title, or label..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            style={{ minWidth: 260 }}
          />
        </div>

        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Type</th>
                <th>URL</th>
                <th>Meta Title</th>
                <th>Schema</th>
                <th>Warnings</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((item) => (
                <tr key={`${item.kind}-${item.id}`}>
                  <td><span className="badge badge-gray">{item.kind}</span></td>
                  <td style={{ fontSize: '0.82rem' }}>{item.slug}</td>
                  <td>{item.seo?.metaTitle || <em>(Missing)</em>}</td>
                  <td>
                    <span className={`badge ${item.schemaStatus === 'custom' ? 'badge-green' : 'badge-amber'}`}>
                      {item.schemaStatus === 'custom' ? 'Saved / Edited' : 'Auto Ready'}
                    </span>
                  </td>
                  <td>
                    {item.warnings.length ? (
                      item.warnings.map((w) => (
                        <span key={w} className="badge badge-red" style={{ marginRight: 4 }}>{w}</span>
                      ))
                    ) : (
                      <span className="badge badge-green">Healthy</span>
                    )}
                  </td>
                  <td>
                    <button
                      type="button"
                      className="btn btn-outline btn-sm"
                      onClick={() => openSchemaEditor(item)}
                    >
                      <Code2 size={13} /> Edit Schema
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {editing && (
        <div className="modal-backdrop">
          <form className="modal" style={{ maxWidth: 820 }} onSubmit={handleSave}>
            <div className="modal-head">
              <div>
                <h2 style={{ margin: 0 }}>Edit SEO &amp; JSON-LD Schema</h2>
                <div style={{ fontSize: '0.8rem', color: '#645f59', marginTop: 2 }}>
                  {editing.kind.toUpperCase()} · https://chiropractornyc.co{editing.slug}
                </div>
              </div>
              <button
                type="button"
                className="modal-close-btn"
                onClick={() => setEditing(null)}
                aria-label="Close modal"
                title="Close"
              >
                <X size={18} />
              </button>
            </div>

            <div className="modal-body">
              <div className="field-grid">
                <div className="field full">
                  <label>Meta Title ({editing.metaTitle.length}/65)</label>
                  <input
                    value={editing.metaTitle}
                    onChange={(e) => setEditing({ ...editing, metaTitle: e.target.value })}
                  />
                </div>
                <div className="field full">
                  <label>Meta Description ({editing.metaDescription.length}/160)</label>
                  <textarea
                    rows={2}
                    value={editing.metaDescription}
                    onChange={(e) => setEditing({ ...editing, metaDescription: e.target.value })}
                  />
                </div>
                <div className="field full">
                  <label>Canonical URL</label>
                  <input
                    value={editing.canonicalUrl}
                    onChange={(e) => setEditing({ ...editing, canonicalUrl: e.target.value })}
                    placeholder={`https://chiropractornyc.co${editing.slug}`}
                  />
                </div>
                <div className="field">
                  <label>Robots Index</label>
                  <select
                    value={editing.robotsIndex ? 'index' : 'noindex'}
                    onChange={(e) => setEditing({ ...editing, robotsIndex: e.target.value === 'index' })}
                  >
                    <option value="index">index</option>
                    <option value="noindex">noindex</option>
                  </select>
                </div>
                <div className="field">
                  <label>Robots Follow</label>
                  <select
                    value={editing.robotsFollow ? 'follow' : 'nofollow'}
                    onChange={(e) => setEditing({ ...editing, robotsFollow: e.target.value === 'follow' })}
                  >
                    <option value="follow">follow</option>
                    <option value="nofollow">nofollow</option>
                  </select>
                </div>
                <div className="field full">
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6, flexWrap: 'wrap', gap: 6 }}>
                    <label style={{ margin: 0 }}>
                      JSON-LD Schema{' '}
                      {jsonValidationError ? (
                        <span style={{ color: '#b42318', fontWeight: 600 }}>· {jsonValidationError}</span>
                      ) : (
                        <span style={{ color: '#15803d', fontWeight: 600 }}>· Valid JSON</span>
                      )}
                    </label>
                    <div style={{ display: 'flex', gap: 6 }}>
                      <button
                        type="button"
                        className="btn btn-outline btn-sm"
                        onClick={() => setEditing({ ...editing, customSchema: editing.autoSchema || '' })}
                      >
                        <Sparkles size={12} /> Reset to Auto-Generated
                      </button>
                      <button
                        type="button"
                        className="btn btn-outline btn-sm"
                        onClick={() => setEditing({ ...editing, customSchema: '' })}
                      >
                        Clear Custom (Use Dynamic Auto)
                      </button>
                    </div>
                  </div>
                  <textarea
                    rows={14}
                    style={{ fontFamily: 'monospace', fontSize: '0.8rem', lineHeight: 1.45 }}
                    value={editing.customSchema}
                    onChange={(e) => setEditing({ ...editing, customSchema: e.target.value })}
                    placeholder="Leave empty to auto-generate dynamically from DB, or paste/edit valid JSON-LD..."
                  />
                </div>
              </div>
            </div>

            <div className="modal-foot">
              <button type="button" className="btn btn-outline" onClick={() => setEditing(null)}>
                Cancel
              </button>
              <button type="submit" className="btn btn-primary" disabled={saving || Boolean(jsonValidationError)}>
                <Save size={14} /> {saving ? 'Saving...' : 'Save SEO & Schema'}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
