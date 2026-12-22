import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Copy, Edit, Plus, Trash2, X } from 'lucide-react';
import { useToast } from '../context/ToastContext';
import api from '../services/api';

export default function PagesListPage() {
  const { push } = useToast();
  const navigate = useNavigate();
  const [pages, setPages] = useState([]);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [newOpen, setNewOpen] = useState(false);
  const [newTitle, setNewTitle] = useState('');
  const [newSlug, setNewSlug] = useState('');

  const load = () => {
    api
      .get('/api/admin/pages', { params: { search, status: statusFilter } })
      .then((res) => setPages(res.data.pages || []))
      .catch(() => push('Failed to load pages.', 'error'));
  };

  useEffect(() => {
    load();
  }, [search, statusFilter]);

  const handleCreate = async (e) => {
    e.preventDefault();
    try {
      const { data } = await api.post('/api/admin/pages', {
        title: newTitle,
        slug: newSlug.toLowerCase().replace(/^\/+/, ''),
        template: 'cms',
        status: 'draft',
        sections: [],
      });
      push('Page created.');
      setNewOpen(false);
      setNewTitle('');
      setNewSlug('');
      navigate(`/pages/${data.page._id}`);
    } catch (err) {
      push(err.response?.data?.error || 'Could not create page.', 'error');
    }
  };

  const handleDuplicate = async (id) => {
    try {
      await api.post(`/api/admin/pages/${id}/duplicate`);
      push('Page duplicated.');
      load();
    } catch (err) {
      push(err.response?.data?.error || 'Duplicate failed.', 'error');
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Delete this page permanently?')) return;
    try {
      await api.delete(`/api/admin/pages/${id}`);
      push('Page deleted.');
      load();
    } catch (err) {
      push(err.response?.data?.error || 'Delete failed.', 'error');
    }
  };

  return (
    <div>
      <div className="page-header">
        <div>
          <h1>Pages &amp; Dynamic Section Builder</h1>
          <p>Edit homepage sections, manage system pages, or create new CMS pages.</p>
        </div>
        <button type="button" className="btn btn-primary" onClick={() => setNewOpen(true)}>
          <Plus size={16} /> New CMS Page
        </button>
      </div>

      <div className="card">
        <div className="toolbar">
          <input
            placeholder="Search pages by title or slug..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            style={{ minWidth: 260 }}
          />
          <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
            <option value="all">All Statuses</option>
            <option value="published">Published</option>
            <option value="draft">Draft</option>
            <option value="scheduled">Scheduled</option>
          </select>
        </div>

        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Title</th>
                <th>Slug</th>
                <th>Sections</th>
                <th>Status</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {pages.map((p) => (
                <tr key={p._id}>
                  <td>
                    <strong>{p.title}</strong>
                    {p.isSystemPage && (
                      <span className="badge badge-gray" style={{ marginLeft: 8 }}>
                        System
                      </span>
                    )}
                  </td>
                  <td>/{p.slug === 'home' ? '' : p.slug}</td>
                  <td>{p.sections?.length || 0} sections</td>
                  <td>
                    <span
                      className={`badge ${
                        p.status === 'published'
                          ? 'badge-green'
                          : p.status === 'scheduled'
                          ? 'badge-amber'
                          : 'badge-gray'
                      }`}
                    >
                      {p.status}
                    </span>
                  </td>
                  <td style={{ display: 'flex', gap: '0.4rem' }}>
                    <Link to={`/pages/${p._id}`} className="btn btn-outline btn-sm">
                      <Edit size={13} /> Edit Builder
                    </Link>
                    <button
                      type="button"
                      className="btn btn-outline btn-sm"
                      onClick={() => handleDuplicate(p._id)}
                    >
                      <Copy size={13} />
                    </button>
                    {!p.isSystemPage && (
                      <button
                        type="button"
                        className="btn btn-danger btn-sm"
                        onClick={() => handleDelete(p._id)}
                      >
                        <Trash2 size={13} />
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {newOpen && (
        <div className="modal-backdrop">
          <form className="modal-card" style={{ maxWidth: 460 }} onSubmit={handleCreate}>
            <div className="modal-header-row">
              <h2>Create New CMS Page</h2>
              <button
                type="button"
                className="modal-close-btn"
                onClick={() => setNewOpen(false)}
                aria-label="Close modal"
                title="Close"
              >
                <X size={18} />
              </button>
            </div>
            <div className="field-grid">
              <div className="field full">
                <label>Page Title</label>
                <input
                  value={newTitle}
                  onChange={(e) => {
                    setNewTitle(e.target.value);
                    if (!newSlug) {
                      setNewSlug(e.target.value.toLowerCase().replace(/[^a-z0-9]+/g, '-'));
                    }
                  }}
                  required
                />
              </div>
              <div className="field full">
                <label>URL Slug (e.g. sciatica-treatment-nyc)</label>
                <input
                  value={newSlug}
                  onChange={(e) => setNewSlug(e.target.value)}
                  required
                />
              </div>
            </div>
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.6rem', marginTop: '1.25rem' }}>
              <button type="button" className="btn btn-outline" onClick={() => setNewOpen(false)}>
                Cancel
              </button>
              <button type="submit" className="btn btn-primary">
                Create &amp; Open Builder
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
