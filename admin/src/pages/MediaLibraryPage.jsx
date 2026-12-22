import { useEffect, useState } from 'react';
import { Copy, Trash2, Upload, X } from 'lucide-react';
import { useToast } from '../context/ToastContext';
import api from '../services/api';

export default function MediaLibraryPage() {
  const { push } = useToast();
  const [items, setItems] = useState([]);
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('all');
  const [uploading, setUploading] = useState(false);
  const [selected, setSelected] = useState(null);

  const load = () => {
    api
      .get('/api/admin/media', { params: { search, category } })
      .then((res) => setItems(res.data.items || []))
      .catch(() => push('Failed to load media.', 'error'));
  };

  useEffect(() => {
    load();
  }, [search, category]);

  const handleUpload = async (fileList) => {
    if (!fileList?.length) return;
    setUploading(true);
    try {
      const formData = new FormData();
      Array.from(fileList).forEach((f) => formData.append('files', f));
      formData.append('category', category === 'all' ? 'general' : category);
      await api.post('/api/admin/media/upload', formData);
      push(`Uploaded ${fileList.length} file(s) with WebP optimization.`);
      load();
    } catch (err) {
      push(err.response?.data?.error || 'Upload failed.', 'error');
    } finally {
      setUploading(false);
    }
  };

  const handleSaveMeta = async (e) => {
    e.preventDefault();
    try {
      await api.put(`/api/admin/media/${selected._id}`, selected);
      push('Media metadata updated.');
      setSelected(null);
      load();
    } catch {
      push('Update failed.', 'error');
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Delete this image from disk and database?')) return;
    await api.delete(`/api/admin/media/${id}`);
    push('Image deleted.');
    load();
  };

  return (
    <div>
      <div className="page-header">
        <div>
          <h1>Media Library</h1>
          <p>Centralized image management with automatic WebP &amp; thumbnail generation.</p>
        </div>
        <label className="btn btn-primary" style={{ cursor: 'pointer' }}>
          <Upload size={15} /> {uploading ? 'Uploading...' : 'Upload Images'}
          <input
            type="file"
            multiple
            accept="image/jpeg,image/png,image/webp,image/svg+xml"
            style={{ display: 'none' }}
            onChange={(e) => handleUpload(e.target.files)}
          />
        </label>
      </div>

      <div
        className="card"
        style={{ marginBottom: '1rem', borderStyle: 'dashed', textAlign: 'center', padding: '1.5rem' }}
        onDragOver={(e) => e.preventDefault()}
        onDrop={(e) => {
          e.preventDefault();
          handleUpload(e.dataTransfer.files);
        }}
      >
        Drag &amp; drop JPG, PNG, WebP, or SVG files here to upload &amp; optimize.
      </div>

      <div className="card">
        <div className="toolbar">
          <input
            placeholder="Search media by filename, title, or alt..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            style={{ minWidth: 260 }}
          />
          <select value={category} onChange={(e) => setCategory(e.target.value)}>
            <option value="all">All Categories</option>
            <option value="general">General</option>
            <option value="hero">Hero</option>
            <option value="specialty">Specialty</option>
            <option value="doctor">Doctor</option>
            <option value="location">Location</option>
            <option value="blog">Blog</option>
          </select>
        </div>

        <div className="media-grid">
          {items.map((item) => (
            <div key={item._id} className="media-card">
              <img src={item.thumbnailUrl || item.url} alt={item.altText} />
              <div className="media-card__body">
                <strong style={{ display: 'block', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                  {item.title || item.originalName}
                </strong>
                <div style={{ color: '#645f59', fontSize: '0.73rem', marginBottom: 6 }}>
                  {item.width}×{item.height} · {(item.size / 1024).toFixed(1)} KB
                </div>
                <div style={{ display: 'flex', gap: 4 }}>
                  <button
                    type="button"
                    className="btn btn-outline btn-sm"
                    onClick={() => {
                      navigator.clipboard.writeText(item.webpUrl || item.url);
                      push('WebP URL copied.');
                    }}
                  >
                    <Copy size={12} /> Copy
                  </button>
                  <button type="button" className="btn btn-outline btn-sm" onClick={() => setSelected(item)}>
                    Edit
                  </button>
                  <button type="button" className="btn btn-danger btn-sm" onClick={() => handleDelete(item._id)}>
                    <Trash2 size={12} />
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>

      {selected && (
        <div className="modal-backdrop">
          <form className="modal-card" onSubmit={handleSaveMeta}>
            <div className="modal-header-row">
              <h2>Edit Image Metadata</h2>
              <button
                type="button"
                className="modal-close-btn"
                onClick={() => setSelected(null)}
                aria-label="Close modal"
                title="Close"
              >
                <X size={18} />
              </button>
            </div>
            <div className="field-grid">
              <div className="field">
                <label>Title</label>
                <input value={selected.title || ''} onChange={(e) => setSelected({ ...selected, title: e.target.value })} />
              </div>
              <div className="field">
                <label>Alt Text</label>
                <input value={selected.altText || ''} onChange={(e) => setSelected({ ...selected, altText: e.target.value })} />
              </div>
              <div className="field full">
                <label>Description</label>
                <textarea rows={2} value={selected.description || ''} onChange={(e) => setSelected({ ...selected, description: e.target.value })} />
              </div>
            </div>
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8, marginTop: 16 }}>
              <button type="button" className="btn btn-outline" onClick={() => setSelected(null)}>Cancel</button>
              <button type="submit" className="btn btn-primary">Save</button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
