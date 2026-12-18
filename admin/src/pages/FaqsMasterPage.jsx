import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Activity, MapPin, Pencil, Plus, Save, Stethoscope, Trash2, X } from 'lucide-react';
import GoogleAddressAutocomplete from '../components/GoogleAddressAutocomplete';
import { useToast } from '../context/ToastContext';
import api from '../services/api';

export default function FaqsMasterPage() {
  const { push } = useToast();
  const [searchParams] = useSearchParams();
  const mode = searchParams.get('tab') === 'faqs' ? 'faqs' : 'master';

  // FAQs state
  const [faqs, setFaqs] = useState([]);
  const [newFaq, setNewFaq] = useState({ question: '', answer: '', category: 'General' });

  // Master Data state (Locations, Specialties, Conditions)
  const [masterTab, setMasterTab] = useState('locations');
  const [locations, setLocations] = useState([]);
  const [specialties, setSpecialties] = useState([]);
  const [conditions, setConditions] = useState([]);
  const [newCond, setNewCond] = useState({ name: '', slug: '', description: '' });
  const [editingCond, setEditingCond] = useState(null);

  const [newLoc, setNewLoc] = useState({
    name: '',
    slug: '',
    borough: 'Manhattan',
    address: '',
    phone: '',
    coordinates: { lat: 40.758, lng: -73.9855 },
  });

  const [newSpec, setNewSpec] = useState({
    name: '',
    slug: '',
    code: '11',
    category: 'Specialty Care',
    tagline: '',
  });

  const loadAll = () => {
    api.get('/api/admin/faqs').then((r) => setFaqs(r.data.faqs || []));
    api.get('/api/admin/locations').then((r) => setLocations(r.data.locations || []));
    api.get('/api/admin/specialties').then((r) => setSpecialties(r.data.specialties || []));
    api
      .get('/api/admin/master-data', { params: { type: 'condition' } })
      .then((r) => setConditions(r.data.items || []));
  };

  useEffect(() => {
    loadAll();
  }, []);

  if (mode === 'faqs') {
    return (
      <div>
        <div className="page-header">
          <div>
            <h1>FAQs Manager</h1>
            <p>Create and manage patient FAQs across pages and clinics.</p>
          </div>
        </div>

        <div style={{ display: 'grid', gap: '1rem' }}>
          <form
            className="card field-grid"
            onSubmit={async (e) => {
              e.preventDefault();
              await api.post('/api/admin/faqs', newFaq);
              setNewFaq({ question: '', answer: '', category: 'General' });
              push('FAQ added.');
              loadAll();
            }}
          >
            <div className="field">
              <label>Question</label>
              <input value={newFaq.question} onChange={(e) => setNewFaq({ ...newFaq, question: e.target.value })} required />
            </div>
            <div className="field">
              <label>Category</label>
              <input value={newFaq.category} onChange={(e) => setNewFaq({ ...newFaq, category: e.target.value })} />
            </div>
            <div className="field full">
              <label>Answer</label>
              <textarea rows={2} value={newFaq.answer} onChange={(e) => setNewFaq({ ...newFaq, answer: e.target.value })} required />
            </div>
            <div>
              <button type="submit" className="btn btn-primary">
                <Plus size={14} /> Add FAQ
              </button>
            </div>
          </form>

          <div className="card table-wrap">
            <table>
              <thead><tr><th>Question</th><th>Category</th><th>Action</th></tr></thead>
              <tbody>
                {faqs.map((f) => (
                  <tr key={f._id}>
                    <td>
                      <strong>{f.question}</strong>
                      <div style={{ fontSize: '0.78rem', color: '#645f59' }}>{f.answer}</div>
                    </td>
                    <td>{f.category}</td>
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
      </div>
    );
  }

  return (
    <div>
      <div className="page-header">
        <div>
          <h1>Master Data</h1>
          <p>Manage master Locations (Google Maps) and Specialties (Services) used across dropdowns.</p>
        </div>
      </div>

      {/* ONLY 2 TABS: Locations & Specialties */}
      <div className="loc-tabs-bar">
        <button
          type="button"
          className={`loc-tab-pill ${masterTab === 'locations' ? 'is-active' : ''}`}
          onClick={() => setMasterTab('locations')}
        >
          <MapPin size={14} style={{ verticalAlign: 'text-bottom', marginRight: 5 }} />
          Locations ({locations.length})
        </button>
        <button
          type="button"
          className={`loc-tab-pill ${masterTab === 'specialties' ? 'is-active' : ''}`}
          onClick={() => setMasterTab('specialties')}
        >
          <Stethoscope size={14} style={{ verticalAlign: 'text-bottom', marginRight: 5 }} />
          Specialties / Services ({specialties.length})
        </button>
        <button
          type="button"
          className={`loc-tab-pill ${masterTab === 'conditions' ? 'is-active' : ''}`}
          onClick={() => setMasterTab('conditions')}
        >
          <Activity size={14} style={{ verticalAlign: 'text-bottom', marginRight: 5 }} />
          Conditions ({conditions.length})
        </button>
      </div>

      {masterTab === 'locations' && (
        <div style={{ display: 'grid', gap: '1rem' }}>
          <form
            className="card field-grid"
            onSubmit={async (e) => {
              e.preventDefault();
              try {
                await api.post('/api/admin/locations', {
                  ...newLoc,
                  slug:
                    newLoc.slug ||
                    newLoc.name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, ''),
                  isActive: true,
                });
                setNewLoc({
                  name: '',
                  slug: '',
                  borough: 'Manhattan',
                  address: '',
                  phone: '',
                  coordinates: { lat: 40.758, lng: -73.9855 },
                });
                push('Master location added and synced to all dropdowns.');
                loadAll();
              } catch (err) {
                push(err.response?.data?.error || 'Could not add location.', 'error');
              }
            }}
          >
            <div className="field full">
              <label>Search Address with Google Maps (Auto-fills Name, Borough &amp; GPS)</label>
              <GoogleAddressAutocomplete
                value={newLoc.address}
                onChange={(address) => setNewLoc({ ...newLoc, address })}
                onSelectPlace={({ address, lat, lng, borough, placeName, phone }) => {
                  const nextName = newLoc.name || placeName;
                  const nextSlug =
                    newLoc.slug ||
                    nextName.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
                  setNewLoc((prev) => ({
                    ...prev,
                    address,
                    name: nextName,
                    slug: nextSlug,
                    borough: borough || prev.borough,
                    phone: prev.phone || phone,
                    coordinates: {
                      lat: lat ?? prev.coordinates.lat,
                      lng: lng ?? prev.coordinates.lng,
                    },
                  }));
                  push('Google Maps location details auto-filled.');
                }}
              />
            </div>
            <div className="field">
              <label>Location Name</label>
              <input value={newLoc.name} onChange={(e) => setNewLoc({ ...newLoc, name: e.target.value })} required />
            </div>
            <div className="field">
              <label>Borough</label>
              <input value={newLoc.borough} onChange={(e) => setNewLoc({ ...newLoc, borough: e.target.value })} required />
            </div>
            <div className="field">
              <label>Phone</label>
              <input value={newLoc.phone} onChange={(e) => setNewLoc({ ...newLoc, phone: e.target.value })} />
            </div>
            <div className="field">
              <label>Slug</label>
              <input value={newLoc.slug} onChange={(e) => setNewLoc({ ...newLoc, slug: e.target.value })} placeholder="auto-generated" />
            </div>
            <div>
              <button type="submit" className="btn btn-primary">
                <Plus size={14} /> Add Location
              </button>
            </div>
          </form>

          <div className="card table-wrap">
            <table>
              <thead><tr><th>Location</th><th>Borough</th><th>Address</th><th>GPS</th><th>Action</th></tr></thead>
              <tbody>
                {locations.map((l) => (
                  <tr key={l._id}>
                    <td><strong>{l.name}</strong><div style={{ fontSize: '0.75rem', color: '#645f59' }}>/locations/chiropractor-in-{String(l.slug || '').replace(/^chiropractor-in-/i, '')}</div></td>
                    <td>{l.borough}</td>
                    <td>{l.address}</td>
                    <td style={{ fontSize: '0.75rem', color: '#645f59' }}>
                      {l.coordinates?.lat ? `${Number(l.coordinates.lat).toFixed(4)}, ${Number(l.coordinates.lng).toFixed(4)}` : '—'}
                    </td>
                    <td>
                      <button
                        type="button"
                        className="btn btn-danger btn-sm"
                        onClick={async () => {
                          if (!window.confirm('Delete this location?')) return;
                          await api.delete(`/api/admin/locations/${l._id}`);
                          push('Location removed.');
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

      {masterTab === 'specialties' && (
        <div style={{ display: 'grid', gap: '1rem' }}>
          <form
            className="card field-grid"
            onSubmit={async (e) => {
              e.preventDefault();
              try {
                await api.post('/api/admin/specialties', {
                  ...newSpec,
                  slug:
                    newSpec.slug ||
                    newSpec.name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, ''),
                  isActive: true,
                });
                setNewSpec({
                  name: '',
                  slug: '',
                  code: String(specialties.length + 2).padStart(2, '0'),
                  category: 'Specialty Care',
                  tagline: '',
                });
                push('Specialty added and synced to all dropdowns.');
                loadAll();
              } catch (err) {
                push(err.response?.data?.error || 'Could not add specialty.', 'error');
              }
            }}
          >
            <div className="field">
              <label>Specialty / Service Name</label>
              <input value={newSpec.name} onChange={(e) => setNewSpec({ ...newSpec, name: e.target.value })} required />
            </div>
            <div className="field">
              <label>Slug</label>
              <input value={newSpec.slug} onChange={(e) => setNewSpec({ ...newSpec, slug: e.target.value })} placeholder="auto-generated" />
            </div>
            <div className="field">
              <label>Code</label>
              <input value={newSpec.code} onChange={(e) => setNewSpec({ ...newSpec, code: e.target.value })} />
            </div>
            <div className="field">
              <label>Category</label>
              <input value={newSpec.category} onChange={(e) => setNewSpec({ ...newSpec, category: e.target.value })} />
            </div>
            <div className="field full">
              <label>Tagline</label>
              <input value={newSpec.tagline} onChange={(e) => setNewSpec({ ...newSpec, tagline: e.target.value })} />
            </div>
            <div>
              <button type="submit" className="btn btn-primary">
                <Plus size={14} /> Add Specialty
              </button>
            </div>
          </form>

          <div className="card table-wrap">
            <table>
              <thead><tr><th>Code</th><th>Specialty / Service</th><th>Category</th><th>Action</th></tr></thead>
              <tbody>
                {specialties.map((s) => (
                  <tr key={s._id}>
                    <td>{s.code}</td>
                    <td><strong>{s.name}</strong><div style={{ fontSize: '0.75rem', color: '#645f59' }}>/services/{s.slug}</div></td>
                    <td>{s.category}</td>
                    <td>
                      <button
                        type="button"
                        className="btn btn-danger btn-sm"
                        onClick={async () => {
                          if (!window.confirm('Delete this specialty?')) return;
                          await api.delete(`/api/admin/specialties/${s._id}`);
                          push('Specialty removed.');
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

      {masterTab === 'conditions' && (
        <div style={{ display: 'grid', gap: '1rem' }}>
          <form
            className="card field-grid"
            onSubmit={async (e) => {
              e.preventDefault();
              try {
                await api.post('/api/admin/master-data', {
                  type: 'condition',
                  name: newCond.name.trim(),
                  slug:
                    newCond.slug.trim() ||
                    newCond.name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, ''),
                  description: newCond.description.trim(),
                  isActive: true,
                });
                setNewCond({ name: '', slug: '', description: '' });
                push('Condition added and synced to all website dropdowns.');
                loadAll();
              } catch (err) {
                push(err.response?.data?.error || 'Could not add condition.', 'error');
              }
            }}
          >
            <div className="field">
              <label>Condition Name</label>
              <input
                value={newCond.name}
                onChange={(e) => setNewCond({ ...newCond, name: e.target.value })}
                placeholder="e.g. Sciatica, Herniated Disc, Whiplash"
                required
              />
            </div>
            <div className="field">
              <label>Slug</label>
              <input
                value={newCond.slug}
                onChange={(e) => setNewCond({ ...newCond, slug: e.target.value })}
                placeholder="auto-generated"
              />
            </div>
            <div className="field full">
              <label>Short Description (optional)</label>
              <input
                value={newCond.description}
                onChange={(e) => setNewCond({ ...newCond, description: e.target.value })}
                placeholder="Brief clinical note..."
              />
            </div>
            <div>
              <button type="submit" className="btn btn-primary">
                <Plus size={14} /> Add Condition
              </button>
            </div>
          </form>

          <div className="card table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Condition Name</th>
                  <th>Slug</th>
                  <th>Description</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {conditions.map((c) => {
                  const isEditing = editingCond?._id === c._id;
                  return (
                    <tr key={c._id}>
                      <td>
                        {isEditing ? (
                          <input
                            value={editingCond.name}
                            onChange={(e) => setEditingCond({ ...editingCond, name: e.target.value })}
                          />
                        ) : (
                          <strong>{c.name}</strong>
                        )}
                      </td>
                      <td>
                        {isEditing ? (
                          <input
                            value={editingCond.slug}
                            onChange={(e) => setEditingCond({ ...editingCond, slug: e.target.value })}
                          />
                        ) : (
                          <span style={{ fontSize: '0.8rem', color: '#645f59' }}>{c.slug}</span>
                        )}
                      </td>
                      <td>
                        {isEditing ? (
                          <input
                            value={editingCond.description || ''}
                            onChange={(e) =>
                              setEditingCond({ ...editingCond, description: e.target.value })
                            }
                          />
                        ) : (
                          <span style={{ fontSize: '0.8rem', color: '#645f59' }}>
                            {c.description || '—'}
                          </span>
                        )}
                      </td>
                      <td style={{ display: 'flex', gap: 6 }}>
                        {isEditing ? (
                          <>
                            <button
                              type="button"
                              className="btn btn-primary btn-sm"
                              onClick={async () => {
                                await api.put(`/api/admin/master-data/${c._id}`, editingCond);
                                push('Condition updated.');
                                setEditingCond(null);
                                loadAll();
                              }}
                            >
                              <Save size={13} /> Save
                            </button>
                            <button
                              type="button"
                              className="btn btn-outline btn-sm"
                              onClick={() => setEditingCond(null)}
                            >
                              <X size={13} />
                            </button>
                          </>
                        ) : (
                          <>
                            <button
                              type="button"
                              className="btn btn-outline btn-sm"
                              onClick={() => setEditingCond({ ...c })}
                            >
                              <Pencil size={13} /> Edit
                            </button>
                            <button
                              type="button"
                              className="btn btn-danger btn-sm"
                              onClick={async () => {
                                if (!window.confirm('Delete this condition?')) return;
                                await api.delete(`/api/admin/master-data/${c._id}`);
                                push('Condition deleted.');
                                loadAll();
                              }}
                            >
                              <Trash2 size={13} />
                            </button>
                          </>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
