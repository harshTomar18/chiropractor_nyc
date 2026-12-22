import { useEffect, useState } from 'react';
import { Plus, Save, Trash2, Upload, X } from 'lucide-react';
import ConditionMultiSelect from '../components/ConditionMultiSelect';
import RichTextEditor from '../components/RichTextEditor';
import SeoFieldsEditor from '../components/SeoFieldsEditor';
import { useToast } from '../context/ToastContext';
import api from '../services/api';

const BLOG_TABS = [
  { id: 'general', label: 'General & Media' },
  { id: 'content', label: 'Article Content & Interlinking' },
  { id: 'seo', label: 'SEO & Schema' },
];

const EMPTY_BLOG = {
  slug: '',
  title: '',
  excerpt: '',
  intro: '',
  category: 'Spine Care',
  conditions: [],
  authorName: 'Chiropractor NYC Editorial Team',
  readTime: '5 min read',
  featuredImage: '',
  imageAlt: '',
  highlights: [],
  conditionsHeading: 'Common Conditions Evaluated',
  conditionsIntro: '',
  benefitsHeading: 'Benefits of Early Specialist Evaluation',
  ctaHeading: 'Find the Right Chiropractor for Your Needs',
  ctaDescription: 'Compare licensed NYC chiropractors, check accepted insurance, and request an appointment through our directory.',
  ctaButtonText: 'Find a Specialist',
  ctaButtonUrl: '/doctors',
  content: '',
  status: 'published',
  seo: { articleSchema: true },
};

export default function BlogsPage() {
  const { push } = useToast();
  const [blogs, setBlogs] = useState([]);
  const [interlinkOptions, setInterlinkOptions] = useState([]);
  const [editing, setEditing] = useState(null);
  const [activeTab, setActiveTab] = useState('general');

  const load = () => {
    api.get('/api/admin/blogs').then((res) => setBlogs(res.data.blogs || []));
  };

  useEffect(() => {
    load();
    Promise.all([
      api.get('/api/admin/specialties'),
      api.get('/api/admin/locations'),
      api.get('/api/admin/doctors'),
      api.get('/api/admin/pages'),
      api.get('/api/admin/blogs'),
    ]).then(([sRes, lRes, dRes, pRes, bRes]) => {
      const opts = [
        ...(sRes.data.specialties || []).map((s) => ({ group: 'Service', label: s.name, url: `/services/${s.slug}` })),
        ...(lRes.data.locations || []).map((l) => ({ group: 'Location', label: `${l.name} Clinic`, url: `/chiropractor-in-${String(l.slug || '').replace(/^chiropractor-in-/i, '')}` })),
        ...(dRes.data.doctors || []).map((d) => ({ group: 'Doctor', label: d.name, url: `/doctors/${d.id}` })),
        ...(pRes.data.pages || []).map((p) => ({ group: 'Page', label: p.title, url: `/${p.slug === 'home' ? '' : p.slug}` })),
        ...(bRes.data.blogs || []).map((b) => ({ group: 'Blog', label: b.title, url: `/blogs/${b.slug}` })),
      ];
      setInterlinkOptions(opts);
    });
  }, []);

  const openEditor = (blog) => {
    setEditing({ ...EMPTY_BLOG, ...blog });
    setActiveTab('general');
  };

  const handleSave = async (e) => {
    e.preventDefault();
    try {
      if (editing._id) await api.put(`/api/admin/blogs/${editing._id}`, editing);
      else await api.post('/api/admin/blogs', editing);
      push('Blog post saved.');
      setEditing(null);
      load();
    } catch (err) {
      push(err.response?.data?.error || 'Save failed.', 'error');
    }
  };

  const uploadFeatured = async (file) => {
    if (!file) return;
    try {
      const fd = new FormData();
      fd.append('files', file);
      fd.append('category', 'blog');
      const { data } = await api.post('/api/admin/media/upload', fd);
      const url = data.items?.[0]?.webpUrl || data.items?.[0]?.url;
      if (url) {
        setEditing((prev) => ({ ...prev, featuredImage: url }));
        push('Featured image uploaded.');
      }
    } catch {
      push('Upload failed.', 'error');
    }
  };

  const execFormat = (cmd, val = null) => {
    if (!visualRef.current) return;
    visualRef.current.focus();
    document.execCommand(cmd, false, val);
    setEditing((prev) => ({ ...prev, content: visualRef.current.innerHTML }));
  };

  const insertInterlink = () => {
    const picked = interlinkOptions.find((o) => o.url === selectedLinkUrl);
    const label = linkText.trim() || picked?.label || selectedLinkUrl;
    if (!selectedLinkUrl) return;
    const anchorHtml = `<a href="${selectedLinkUrl}">${label}</a> `;
    if (editorMode === 'visual' && visualRef.current) {
      visualRef.current.focus();
      document.execCommand('insertHTML', false, anchorHtml);
      setEditing((prev) => ({ ...prev, content: visualRef.current.innerHTML }));
    } else {
      setEditing((prev) => ({ ...prev, content: `${prev.content || ''}\n${anchorHtml}` }));
    }
    setLinkText('');
    push(`Interlinked "${label}" → ${selectedLinkUrl}`);
  };

  const insertImage = () => {
    const url = window.prompt('Enter image URL (e.g. /uploads/... or /images/...):');
    if (url) execFormat('insertImage', url);
  };

  return (
    <div>
      <div className="page-header">
        <div>
          <h1>Blog CMS</h1>
          <p>Publish clinical articles with Rich Text editing, internal SEO interlinking, and Article schema.</p>
        </div>
        <button type="button" className="btn btn-primary" onClick={() => openEditor(EMPTY_BLOG)}>
          <Plus size={15} /> New Article
        </button>
      </div>

      <div className="card table-wrap">
        <table>
          <thead>
            <tr><th>Title</th><th>Category</th><th>Status</th><th>Actions</th></tr>
          </thead>
          <tbody>
            {blogs.map((b) => (
              <tr key={b._id}>
                <td><strong>{b.title}</strong><div style={{ fontSize: '0.75rem', color: '#645f59' }}>/blogs/{b.slug}</div></td>
                <td>{b.category}</td>
                <td><span className={`badge ${b.status === 'published' ? 'badge-green' : 'badge-gray'}`}>{b.status}</span></td>
                <td style={{ display: 'flex', gap: 6 }}>
                  <button type="button" className="btn btn-outline btn-sm" onClick={() => openEditor(b)}>Edit</button>
                  <button type="button" className="btn btn-danger btn-sm" onClick={async () => {
                    if (!window.confirm('Delete article?')) return;
                    await api.delete(`/api/admin/blogs/${b._id}`);
                    push('Deleted.');
                    load();
                  }}><Trash2 size={13} /></button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {editing && (
        <div className="modal-backdrop">
          <form
            className="modal-card"
            style={{ width: 'min(960px, 100%)' }}
            onSubmit={handleSave}
          >
            <div className="modal-header-row">
              <h2>
                {editing._id ? `Edit Article: ${editing.title}` : 'New Article'}
              </h2>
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

            <div className="loc-tabs-bar">
              {BLOG_TABS.map((t) => (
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
                <div className="field"><label>Title</label><input value={editing.title} onChange={(e) => setEditing({ ...editing, title: e.target.value })} required /></div>
                <div className="field"><label>Slug</label><input value={editing.slug} onChange={(e) => setEditing({ ...editing, slug: e.target.value })} required /></div>
                <div className="field"><label>Category</label><input value={editing.category} onChange={(e) => setEditing({ ...editing, category: e.target.value })} /></div>
                <div className="field"><label>Status</label>
                  <select value={editing.status} onChange={(e) => setEditing({ ...editing, status: e.target.value })}>
                    <option value="published">Published</option>
                    <option value="draft">Draft</option>
                    <option value="scheduled">Scheduled</option>
                  </select>
                </div>
                <div className="field"><label>Author Name</label><input value={editing.authorName || editing.author || ''} onChange={(e) => setEditing({ ...editing, authorName: e.target.value, author: e.target.value })} /></div>
                <div className="field"><label>Read Time</label><input value={editing.readTime || ''} onChange={(e) => setEditing({ ...editing, readTime: e.target.value })} /></div>
                <div className="field full">
                  <label>Featured Image URL</label>
                  <div style={{ display: 'flex', gap: 8 }}>
                    <input value={editing.featuredImage || editing.image || ''} onChange={(e) => setEditing({ ...editing, featuredImage: e.target.value, image: e.target.value })} />
                    <label className="btn btn-outline btn-sm" style={{ cursor: 'pointer', whiteSpace: 'nowrap' }}>
                      <Upload size={14} /> Upload
                      <input type="file" accept="image/*" style={{ display: 'none' }} onChange={(e) => uploadFeatured(e.target.files?.[0])} />
                    </label>
                  </div>
                </div>
                <div className="field full"><label>Image Alt Text</label><input value={editing.imageAlt || ''} onChange={(e) => setEditing({ ...editing, imageAlt: e.target.value })} /></div>
                <div className="field full">
                  <label>Related Conditions (Select Multiple from Master Data)</label>
                  <ConditionMultiSelect
                    value={editing.conditions || []}
                    onChange={(conditions) => setEditing({ ...editing, conditions })}
                    placeholder="Select related conditions (multiple)..."
                  />
                </div>
              </div>
            )}

            {activeTab === 'content' && (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                <div className="field">
                  <label>Lead Intro / Excerpt</label>
                  <textarea rows={2} value={editing.intro || editing.excerpt || ''} onChange={(e) => setEditing({ ...editing, intro: e.target.value, excerpt: e.target.value })} />
                </div>

                <div className="field">
                  <label>Article Content (Highlight any word and click + Insert Link)</label>
                  <RichTextEditor
                    value={editing.content || ''}
                    onChange={(content) => setEditing({ ...editing, content })}
                    quickLinks={interlinkOptions}
                  />
                </div>

                <div className="field-grid" style={{ paddingTop: '0.75rem', borderTop: '1px solid rgba(26,24,22,0.08)' }}>
                  <div className="field full">
                    <label>Key Takeaways / Benefits List (one bullet per line — hidden if empty)</label>
                    <textarea
                      rows={4}
                      value={(editing.highlights || []).join('\n')}
                      onChange={(e) =>
                        setEditing({
                          ...editing,
                          highlights: e.target.value.split(/\r?\n/).map((s) => s.trim()).filter(Boolean),
                        })
                      }
                      placeholder="Enter key takeaways, one per line..."
                    />
                  </div>
                  <div className="field">
                    <label>Benefits Section Heading</label>
                    <input
                      value={editing.benefitsHeading || ''}
                      onChange={(e) => setEditing({ ...editing, benefitsHeading: e.target.value })}
                      placeholder="Benefits of Early Specialist Evaluation"
                    />
                  </div>
                  <div className="field">
                    <label>Conditions Section Heading (uses Related Conditions)</label>
                    <input
                      value={editing.conditionsHeading || ''}
                      onChange={(e) => setEditing({ ...editing, conditionsHeading: e.target.value })}
                      placeholder="Common Conditions Evaluated"
                    />
                  </div>
                  <div className="field full">
                    <label>Conditions Section Intro</label>
                    <input
                      value={editing.conditionsIntro || ''}
                      onChange={(e) => setEditing({ ...editing, conditionsIntro: e.target.value })}
                      placeholder="Optional short intro above the Related Conditions grid..."
                    />
                  </div>
                  <div className="field">
                    <label>Bottom CTA Heading</label>
                    <input
                      value={editing.ctaHeading || ''}
                      onChange={(e) => setEditing({ ...editing, ctaHeading: e.target.value })}
                      placeholder="Find the Right Chiropractor for Your Needs"
                    />
                  </div>
                  <div className="field">
                    <label>Bottom CTA Button Text</label>
                    <input
                      value={editing.ctaButtonText || ''}
                      onChange={(e) => setEditing({ ...editing, ctaButtonText: e.target.value })}
                      placeholder="Find a Specialist"
                    />
                  </div>
                  <div className="field">
                    <label>Bottom CTA Button URL</label>
                    <input
                      value={editing.ctaButtonUrl || ''}
                      onChange={(e) => setEditing({ ...editing, ctaButtonUrl: e.target.value })}
                      placeholder="/doctors"
                    />
                  </div>
                  <div className="field">
                    <label>Bottom CTA Description</label>
                    <input
                      value={editing.ctaDescription || ''}
                      onChange={(e) => setEditing({ ...editing, ctaDescription: e.target.value })}
                      placeholder="Compare licensed NYC chiropractors and request an appointment..."
                    />
                  </div>
                </div>
              </div>
            )}

            {activeTab === 'seo' && (
              <SeoFieldsEditor
                seo={editing.seo || {}}
                slugPreview={`/blogs/${editing.slug || 'slug'}`}
                onChange={(seo) => setEditing({ ...editing, seo })}
              />
            )}

            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8, marginTop: '1.25rem', paddingTop: '1rem', borderTop: '1px solid rgba(26,24,22,0.1)' }}>
              <button type="button" className="btn btn-outline" onClick={() => setEditing(null)}>Cancel</button>
              <button type="submit" className="btn btn-primary">
                <Save size={15} /> Save Article
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
