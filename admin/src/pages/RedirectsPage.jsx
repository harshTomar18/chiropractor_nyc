import { useEffect, useState } from 'react';
import { Plus, Trash2 } from 'lucide-react';
import { useToast } from '../context/ToastContext';
import api from '../services/api';

export default function RedirectsPage() {
  const { push } = useToast();
  const [redirects, setRedirects] = useState([]);
  const [form, setForm] = useState({ sourceUrl: '', destinationUrl: '', type: 301 });

  const load = () => api.get('/api/admin/redirects').then((r) => setRedirects(r.data.redirects || []));
  useEffect(() => { load(); }, []);

  const handleCreate = async (e) => {
    e.preventDefault();
    try {
      await api.post('/api/admin/redirects', form);
      setForm({ sourceUrl: '', destinationUrl: '', type: 301 });
      push('Redirect rule added.');
      load();
    } catch (err) {
      push(err.response?.data?.error || 'Failed to add redirect.', 'error');
    }
  };

  return (
    <div>
      <div className="page-header">
        <div>
          <h1>URL Redirect Manager</h1>
          <p>Server-side 301 &amp; 302 redirects with loop and conflict protection.</p>
        </div>
      </div>

      <form className="card field-grid" style={{ marginBottom: '1rem' }} onSubmit={handleCreate}>
        <div className="field"><label>Source URL (e.g. /old-page)</label><input value={form.sourceUrl} onChange={(e) => setForm({ ...form, sourceUrl: e.target.value })} required /></div>
        <div className="field"><label>Destination URL (e.g. /new-page)</label><input value={form.destinationUrl} onChange={(e) => setForm({ ...form, destinationUrl: e.target.value })} required /></div>
        <div className="field"><label>Type</label>
          <select value={form.type} onChange={(e) => setForm({ ...form, type: Number(e.target.value) })}>
            <option value={301}>301 Permanent</option>
            <option value={302}>302 Temporary</option>
          </select>
        </div>
        <div style={{ display: 'flex', alignItems: 'flex-end' }}>
          <button type="submit" className="btn btn-primary"><Plus size={14} /> Add Redirect</button>
        </div>
      </form>

      <div className="card table-wrap">
        <table>
          <thead><tr><th>Source</th><th>Destination</th><th>Type</th><th>Hits</th><th>Action</th></tr></thead>
          <tbody>
            {redirects.map((r) => (
              <tr key={r._id}>
                <td>{r.sourceUrl}</td>
                <td>{r.destinationUrl}</td>
                <td><span className="badge badge-green">{r.type}</span></td>
                <td>{r.hits || 0}</td>
                <td><button type="button" className="btn btn-danger btn-sm" onClick={async () => { await api.delete(`/api/admin/redirects/${r._id}`); load(); }}><Trash2 size={13} /></button></td>
              </tr>
            ))}
            {!redirects.length && <tr><td colSpan={5}>No redirect rules configured.</td></tr>}
          </tbody>
        </table>
      </div>
    </div>
  );
}
