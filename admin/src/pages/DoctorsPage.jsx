import { useEffect, useState } from 'react';
import { Download, Plus, Save, Trash2, Upload } from 'lucide-react';
import * as XLSX from 'xlsx';
import ConditionMultiSelect from '../components/ConditionMultiSelect';
import GoogleAddressAutocomplete from '../components/GoogleAddressAutocomplete';
import GoogleReviewsConnector from '../components/GoogleReviewsConnector';
import SeoFieldsEditor from '../components/SeoFieldsEditor';
import { useToast } from '../context/ToastContext';
import api from '../services/api';

const DOC_TABS = [
  { id: 'profile', label: 'Profile & URL' },
  { id: 'bio', label: 'Credentials & Bio' },
  { id: 'practice', label: 'Practice & Insurance' },
  { id: 'google_reviews', label: 'Google Reviews' },
  { id: 'seo', label: 'SEO & Schema' },
];

const EMPTY_DOC = {
  id: '',
  name: '',
  initials: '',
  role: '',
  specialty: 'Chiropractor',
  specialtySlug: 'chiropractor',
  location: 'Midtown Manhattan',
  locationSlug: 'midtown-manhattan',
  borough: 'Manhattan',
  coordinates: { lat: null, lng: null },
  credentials: '',
  education: '',
  experienceYears: 10,
  languages: ['English'],
  bio: '',
  clinicInfo: '',
  workingHours: '',
  contactPhone: '',
  contactEmail: '',
  acceptedInsurance: [],
  conditionsTreated: [],
  procedures: [],
  certifications: [],
  affiliations: [],
  firstVisitApproach: '',
  patientReviews: [],
  faqs: [],
  googlePlaceId: '',
  googlePlaceName: '',
  googleMapsUrl: '',
  googleReviewCount: 0,
  nextAvailable: 'Same-Day Available',
  image: '',
  isActive: true,
  featured: false,
  seo: {},
};

export default function DoctorsPage() {
  const { push } = useToast();
  const [doctors, setDoctors] = useState([]);
  const [specialtyOptions, setSpecialtyOptions] = useState([]);
  const [locationOptions, setLocationOptions] = useState([]);
  const [search, setSearch] = useState('');
  const [editing, setEditing] = useState(null);
  const [activeTab, setActiveTab] = useState('profile');
  const [selectedIds, setSelectedIds] = useState([]);
  const [bulkDeleting, setBulkDeleting] = useState(false);

  const load = () => {
    api.get('/api/admin/doctors', { params: { search } }).then((res) => {
      const nextDoctors = res.data.doctors || [];
      setDoctors(nextDoctors);
      setSelectedIds((prev) => prev.filter((id) => nextDoctors.some((d) => d._id === id)));
    });
  };

  useEffect(() => {
    Promise.all([
      api.get('/api/admin/specialties'),
      api.get('/api/admin/locations'),
    ]).then(([sRes, lRes]) => {
      setSpecialtyOptions(
        (sRes.data.specialties || []).map((s) => ({ slug: s.slug, name: s.name }))
      );
      setLocationOptions(
        (lRes.data.locations || []).map((l) => ({ slug: l.slug, name: l.name, borough: l.borough }))
      );
    });
  }, []);

  useEffect(() => {
    load();
  }, [search]);

  const openEditor = (doc) => {
    const merged = { ...EMPTY_DOC, ...doc };
    setEditing({
      ...merged,
      _languagesText: (merged.languages || []).join(', '),
      _certificationsText: (merged.certifications || []).join(', '),
      _affiliationsText: (merged.affiliations || []).join(', '),
      _acceptedInsuranceText: (merged.acceptedInsurance || []).join(', '),
      _proceduresText: (merged.procedures || []).join(', '),
    });
    setActiveTab('profile');
  };

  const splitList = (raw = '') =>
    String(raw)
      .split(/[,\n]+/)
      .map((s) => s.trim())
      .filter(Boolean);

  const handleSave = async (e) => {
    e.preventDefault();
    try {
      const payload = {
        ...editing,
        languages: splitList(editing._languagesText),
        certifications: splitList(editing._certificationsText),
        affiliations: splitList(editing._affiliationsText),
        acceptedInsurance: splitList(editing._acceptedInsuranceText),
        procedures: splitList(editing._proceduresText),
      };
      delete payload._languagesText;
      delete payload._certificationsText;
      delete payload._affiliationsText;
      delete payload._acceptedInsuranceText;
      delete payload._proceduresText;

      if (editing._id) {
        await api.put(`/api/admin/doctors/${editing._id}`, payload);
        push('Doctor updated.');
      } else {
        await api.post('/api/admin/doctors', payload);
        push('Doctor created.');
      }
      setEditing(null);
      load();
    } catch (err) {
      push(err.response?.data?.error || 'Failed to save doctor.', 'error');
    }
  };

  const uploadDoctorImage = async (file) => {
    if (!file) return;
    try {
      const fd = new FormData();
      fd.append('files', file);
      fd.append('category', 'doctor');
      const { data } = await api.post('/api/admin/media/upload', fd);
      const url = data.items?.[0]?.webpUrl || data.items?.[0]?.url;
      if (url) {
        setEditing((prev) => ({ ...prev, image: url }));
        push('Doctor portrait uploaded.');
      }
    } catch {
      push('Upload failed.', 'error');
    }
  };

  const handleCsvImport = async (event) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;
    try {
      const buffer = await file.arrayBuffer();
      const workbook = XLSX.read(buffer, { type: 'array' });
      const firstSheet = workbook.SheetNames[0];
      if (!firstSheet) {
        push('No sheet found in uploaded file.', 'error');
        return;
      }
      const rows = XLSX.utils.sheet_to_json(workbook.Sheets[firstSheet], { defval: '' });
      if (!rows.length) {
        push('Uploaded file has no data rows.', 'error');
        return;
      }
      const { data } = await api.post('/api/admin/doctors/import/csv', { rows });
      push(`Imported ${data.imported} doctors${data.skipped ? ` (${data.skipped} skipped)` : ''}.`);
      load();
    } catch (err) {
      push(err.response?.data?.error || 'Failed to import file.', 'error');
    }
  };

  const allSelected = doctors.length > 0 && doctors.every((d) => selectedIds.includes(d._id));

  const toggleSelectAll = () => {
    if (allSelected) {
      setSelectedIds([]);
    } else {
      setSelectedIds(doctors.map((d) => d._id));
    }
  };

  const toggleSelectOne = (id) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const handleBulkDelete = async () => {
    if (!selectedIds.length || bulkDeleting) return;
    if (!window.confirm(`Delete ${selectedIds.length} selected doctor(s)? This cannot be undone.`)) return;
    setBulkDeleting(true);
    try {
      const { data } = await api.post('/api/admin/doctors/bulk-delete', { ids: selectedIds });
      push(`Deleted ${data.deletedCount || selectedIds.length} doctor(s).`);
      setSelectedIds([]);
      load();
    } catch (err) {
      push(err.response?.data?.error || 'Bulk delete failed.', 'error');
    } finally {
      setBulkDeleting(false);
    }
  };

  return (
    <div>
      <div className="page-header">
        <div>
          <h1>Doctors &amp; Providers</h1>
          <p>Manage specialists, credentials, locations, SEO slugs, and CSV import/export.</p>
        </div>
        <div style={{ display: 'flex', gap: '0.5rem' }}>
          <a href="/api/admin/doctors/export/csv" className="btn btn-outline">
            <Download size={14} /> Export CSV
          </a>
          <label className="btn btn-outline" style={{ cursor: 'pointer' }}>
            <Upload size={14} /> Import Excel / CSV
            <input
              type="file"
              accept=".xlsx,.xls,.csv,.tsv"
              style={{ display: 'none' }}
              onChange={handleCsvImport}
            />
          </label>
          <button type="button" className="btn btn-primary" onClick={() => openEditor(EMPTY_DOC)}>
            <Plus size={15} /> Add Doctor
          </button>
        </div>
      </div>

      <div className="card">
        <div className="toolbar" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.6rem' }}>
          <input placeholder="Search doctors..." value={search} onChange={(e) => setSearch(e.target.value)} style={{ minWidth: 260 }} />
          {selectedIds.length > 0 && (
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap' }}>
              <span className="badge badge-amber">{selectedIds.length} selected</span>
              <button
                type="button"
                className="btn btn-outline btn-sm"
                onClick={() => setSelectedIds([])}
              >
                Clear
              </button>
              <button
                type="button"
                className="btn btn-danger btn-sm"
                disabled={bulkDeleting}
                onClick={handleBulkDelete}
              >
                <Trash2 size={13} /> {bulkDeleting ? 'Deleting...' : `Delete Selected (${selectedIds.length})`}
              </button>
            </div>
          )}
        </div>
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th style={{ width: 38 }}>
                  <input
                    type="checkbox"
                    checked={allSelected}
                    onChange={toggleSelectAll}
                    aria-label="Select all doctors"
                  />
                </th>
                <th>Name</th>
                <th>Specialty</th>
                <th>Location</th>
                <th>Call Clicks</th>
                <th>Status</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {doctors.map((d) => (
                <tr key={d._id}>
                  <td>
                    <input
                      type="checkbox"
                      checked={selectedIds.includes(d._id)}
                      onChange={() => toggleSelectOne(d._id)}
                      aria-label={`Select ${d.name}`}
                    />
                  </td>
                  <td>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                      {d.image ? (
                        <img
                          src={d.image}
                          alt={d.name}
                          style={{ width: 38, height: 38, borderRadius: 8, objectFit: 'cover', objectPosition: 'top center', flexShrink: 0 }}
                        />
                      ) : (
                        <div style={{ width: 38, height: 38, borderRadius: 8, background: '#161412', color: '#d9a05b', display: 'grid', placeItems: 'center', fontSize: '0.75rem', fontWeight: 700, flexShrink: 0 }}>
                          {d.initials || d.name?.slice(0, 2)}
                        </div>
                      )}
                      <div>
                        <strong>{d.name}</strong>
                        <div style={{ fontSize: '0.75rem', color: '#645f59' }}>{d.role}</div>
                      </div>
                    </div>
                  </td>
                  <td>{d.specialty}</td>
                  <td>{d.location}</td>
                  <td>
                    <span className="badge badge-green" title="Total Call Icon clicks for this doctor">
                      {d.callClicks || 0} calls
                    </span>
                  </td>
                  <td>
                    <span className={`badge ${d.isActive ? 'badge-green' : 'badge-gray'}`}>
                      {d.isActive ? 'Active' : 'Inactive'}
                    </span>
                    {d.featured && <span className="badge badge-amber" style={{ marginLeft: 4 }}>Featured</span>}
                  </td>
                  <td style={{ display: 'flex', gap: 6 }}>
                    <button type="button" className="btn btn-outline btn-sm" onClick={() => openEditor(d)}>Edit</button>
                    <button
                      type="button"
                      className="btn btn-danger btn-sm"
                      onClick={async () => {
                        if (!window.confirm('Delete doctor?')) return;
                        await api.delete(`/api/admin/doctors/${d._id}`);
                        push('Doctor deleted.');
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
      </div>

      {editing && (
        <div className="modal-backdrop" onClick={() => setEditing(null)}>
          <form
            className="modal-card"
            style={{ width: 'min(860px, 100%)' }}
            onSubmit={handleSave}
            onClick={(e) => e.stopPropagation()}
          >
            <h2 style={{ marginBottom: '0.85rem' }}>
              {editing._id ? `Edit Doctor: ${editing.name}` : 'Add Doctor'}
            </h2>

            <div className="loc-tabs-bar">
              {DOC_TABS.map((t) => (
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

            {activeTab === 'profile' && (
              <div className="field-grid">
                <div className="field"><label>Slug ID</label><input value={editing.id} onChange={(e) => setEditing({ ...editing, id: e.target.value })} required /></div>
                <div className="field"><label>Full Name</label><input value={editing.name} onChange={(e) => setEditing({ ...editing, name: e.target.value })} required /></div>
                <div className="field"><label>Role / Title</label><input value={editing.role} onChange={(e) => setEditing({ ...editing, role: e.target.value })} required /></div>
                <div className="field"><label>Initials</label><input value={editing.initials || ''} onChange={(e) => setEditing({ ...editing, initials: e.target.value })} placeholder="ER" /></div>
                <div className="field">
                  <label>Specialty (from Created Specialties)</label>
                  <select
                    value={editing.specialtySlug}
                    onChange={(e) => {
                      const picked = specialtyOptions.find((s) => s.slug === e.target.value);
                      setEditing({
                        ...editing,
                        specialtySlug: e.target.value,
                        specialty: picked?.name || editing.specialty,
                      });
                    }}
                    required
                  >
                    <option value="">Select Specialty...</option>
                    {specialtyOptions.map((s) => (
                      <option key={s.slug} value={s.slug}>
                        {s.name}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="field">
                  <label>Google Maps Clinic Address (Auto-fills Borough)</label>
                  <GoogleAddressAutocomplete
                    value={editing.clinicInfo || ''}
                    onChange={(val) => setEditing({ ...editing, clinicInfo: val })}
                    onSelectPlace={({ address, borough, coordinates }) => {
                      const matchedLoc = locationOptions.find(
                        (l) => l.name.toLowerCase().includes((borough || '').toLowerCase())
                      );
                      setEditing((prev) => ({
                        ...prev,
                        clinicInfo: address || prev.clinicInfo,
                        borough: borough || prev.borough,
                        coordinates: coordinates || prev.coordinates,
                        location: matchedLoc?.name || borough || prev.location,
                        locationSlug:
                          matchedLoc?.slug ||
                          (borough
                            ? borough.toLowerCase().replace(/[^a-z0-9]+/g, '-')
                            : prev.locationSlug),
                      }));
                    }}
                  />
                </div>
                <div className="field">
                  <label>Borough (Public Filter)</label>
                  <input
                    value={editing.borough || ''}
                    onChange={(e) => setEditing({ ...editing, borough: e.target.value })}
                    placeholder="e.g. Manhattan, Brooklyn, Queens, Bronx"
                  />
                </div>
                <div className="field">
                  <label>Linked Clinic Location</label>
                  <select
                    value={editing.locationSlug}
                    onChange={(e) => {
                      const picked = locationOptions.find((l) => l.slug === e.target.value);
                      setEditing({
                        ...editing,
                        locationSlug: e.target.value,
                        location: picked?.name || editing.location,
                        borough: picked?.borough || editing.borough,
                      });
                    }}
                  >
                    <option value="">Select Location...</option>
                    {locationOptions.map((l) => (
                      <option key={l.slug} value={l.slug}>
                        {l.name}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="field full">
                  <label>Portrait Image URL</label>
                  <div style={{ display: 'flex', gap: 10, alignItems: 'center' }}>
                    {editing.image && (
                      <img
                        src={editing.image}
                        alt={editing.name || 'Doctor preview'}
                        style={{ width: 46, height: 46, borderRadius: 10, objectFit: 'cover', objectPosition: 'top center', border: '1px solid rgba(26,24,22,0.12)' }}
                      />
                    )}
                    <input value={editing.image || ''} onChange={(e) => setEditing({ ...editing, image: e.target.value })} style={{ flex: 1 }} />
                    <label className="btn btn-outline btn-sm" style={{ cursor: 'pointer', whiteSpace: 'nowrap' }}>
                      <Upload size={14} /> Upload
                      <input type="file" accept="image/*" style={{ display: 'none' }} onChange={(e) => uploadDoctorImage(e.target.files?.[0])} />
                    </label>
                  </div>
                </div>
                <div className="field">
                  <label>Active Status</label>
                  <select value={String(editing.isActive)} onChange={(e) => setEditing({ ...editing, isActive: e.target.value === 'true' })}>
                    <option value="true">Active</option>
                    <option value="false">Inactive</option>
                  </select>
                </div>
                <div className="field">
                  <label>Featured on Homepage</label>
                  <select value={String(editing.featured)} onChange={(e) => setEditing({ ...editing, featured: e.target.value === 'true' })}>
                    <option value="false">No</option>
                    <option value="true">Yes</option>
                  </select>
                </div>
              </div>
            )}

            {activeTab === 'bio' && (
              <div className="field-grid">
                <div className="field full">
                  <label>Degrees &amp; License Summary (Card Highlight)</label>
                  <input
                    value={editing.credentials || ''}
                    onChange={(e) => setEditing({ ...editing, credentials: e.target.value })}
                    placeholder="e.g. DC, CCSP · NYS Licensed Chiropractor"
                  />
                </div>
                <div className="field"><label>Education</label><input value={editing.education || ''} onChange={(e) => setEditing({ ...editing, education: e.target.value })} /></div>
                <div className="field"><label>Years of Experience</label><input type="number" value={editing.experienceYears || 0} onChange={(e) => setEditing({ ...editing, experienceYears: Number(e.target.value) })} /></div>
                <div className="field"><label>Languages (comma separated)</label><input value={editing._languagesText ?? ''} onChange={(e) => setEditing({ ...editing, _languagesText: e.target.value })} /></div>
                <div className="field"><label>Next Available</label><input value={editing.nextAvailable || ''} onChange={(e) => setEditing({ ...editing, nextAvailable: e.target.value })} /></div>
                <div className="field full"><label>Board Certifications &amp; Awards (comma or new-line separated)</label><textarea rows={2} value={editing._certificationsText ?? ''} onChange={(e) => setEditing({ ...editing, _certificationsText: e.target.value })} /></div>
                <div className="field full"><label>Hospital &amp; Clinical Affiliations (comma or new-line separated)</label><textarea rows={2} value={editing._affiliationsText ?? ''} onChange={(e) => setEditing({ ...editing, _affiliationsText: e.target.value })} /></div>
                <div className="field full"><label>Biography</label><textarea rows={3} value={editing.bio || ''} onChange={(e) => setEditing({ ...editing, bio: e.target.value })} /></div>
                <div className="field full"><label>First-Visit Walkthrough / Care Approach</label><textarea rows={3} value={editing.firstVisitApproach || ''} onChange={(e) => setEditing({ ...editing, firstVisitApproach: e.target.value })} placeholder="What happens during a 45-minute initial evaluation..." /></div>
              </div>
            )}

            {activeTab === 'practice' && (
              <div className="field-grid">
                <div className="field"><label>Clinic Info</label><input value={editing.clinicInfo || ''} onChange={(e) => setEditing({ ...editing, clinicInfo: e.target.value })} /></div>
                <div className="field"><label>Working Hours</label><input value={editing.workingHours || ''} onChange={(e) => setEditing({ ...editing, workingHours: e.target.value })} /></div>
                <div className="field"><label>Contact Phone</label><input value={editing.contactPhone || ''} onChange={(e) => setEditing({ ...editing, contactPhone: e.target.value })} /></div>
                <div className="field"><label>Contact Email</label><input value={editing.contactEmail || ''} onChange={(e) => setEditing({ ...editing, contactEmail: e.target.value })} /></div>
                <div className="field full"><label>Accepted Insurance (comma separated)</label><input value={editing._acceptedInsuranceText ?? ''} onChange={(e) => setEditing({ ...editing, _acceptedInsuranceText: e.target.value })} /></div>
                <div className="field full">
                  <label>Conditions Treated (Select Multiple from Master Data)</label>
                  <ConditionMultiSelect
                    value={editing.conditionsTreated || []}
                    onChange={(conditionsTreated) => setEditing({ ...editing, conditionsTreated })}
                    placeholder="Select treated conditions (multiple)..."
                  />
                </div>
                <div className="field full">
                  <label>Procedures &amp; Protocols (comma or new-line separated)</label>
                  <textarea
                    rows={3}
                    value={editing._proceduresText ?? ''}
                    onChange={(e) => setEditing({ ...editing, _proceduresText: e.target.value })}
                    placeholder="e.g. Chiropractic Adjustments, Physical Therapy, Spinal Decompression"
                  />
                </div>

                <div className="field full" style={{ marginTop: '0.5rem', borderTop: '1px solid rgba(26,24,22,0.1)', paddingTop: '0.75rem' }}>
                  <GoogleReviewsConnector
                    editing={editing}
                    onUpdate={(patch) => setEditing((prev) => ({ ...prev, ...patch }))}
                  />
                </div>

                <div className="field full" style={{ marginTop: '0.5rem', borderTop: '1px solid rgba(26,24,22,0.1)', paddingTop: '0.75rem' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.5rem' }}>
                    <label style={{ margin: 0 }}>Verified Patient Reviews ({(editing.patientReviews || []).length})</label>
                    <button
                      type="button"
                      className="btn btn-outline btn-sm"
                      onClick={() =>
                        setEditing({
                          ...editing,
                          patientReviews: [
                            ...(editing.patientReviews || []),
                            { author: '', rating: 5, comment: '', date: '' },
                          ],
                        })
                      }
                    >
                      <Plus size={13} /> Add Review
                    </button>
                  </div>
                  {(editing.patientReviews || []).map((rev, rIdx) => (
                    <div key={rIdx} style={{ display: 'grid', gridTemplateColumns: '1fr 80px 110px auto', gap: 6, marginBottom: 6, alignItems: 'center' }}>
                      <input
                        placeholder="Patient Name"
                        value={rev.author || ''}
                        onChange={(e) => {
                          const next = [...editing.patientReviews];
                          next[rIdx] = { ...rev, author: e.target.value };
                          setEditing({ ...editing, patientReviews: next });
                        }}
                      />
                      <input
                        type="number"
                        min="1"
                        max="5"
                        step="0.1"
                        value={rev.rating ?? 5}
                        onChange={(e) => {
                          const next = [...editing.patientReviews];
                          next[rIdx] = { ...rev, rating: Number(e.target.value) };
                          setEditing({ ...editing, patientReviews: next });
                        }}
                      />
                      <input
                        placeholder="Date (e.g. Dec 2026)"
                        value={rev.date || ''}
                        onChange={(e) => {
                          const next = [...editing.patientReviews];
                          next[rIdx] = { ...rev, date: e.target.value };
                          setEditing({ ...editing, patientReviews: next });
                        }}
                      />
                      <button
                        type="button"
                        className="btn btn-danger btn-sm"
                        onClick={() => {
                          const next = editing.patientReviews.filter((_, i) => i !== rIdx);
                          setEditing({ ...editing, patientReviews: next });
                        }}
                      >
                        <Trash2 size={13} />
                      </button>
                      <textarea
                        rows={2}
                        placeholder="Patient review comment..."
                        value={rev.comment || ''}
                        style={{ gridColumn: '1 / -1' }}
                        onChange={(e) => {
                          const next = [...editing.patientReviews];
                          next[rIdx] = { ...rev, comment: e.target.value };
                          setEditing({ ...editing, patientReviews: next });
                        }}
                      />
                    </div>
                  ))}
                </div>

                <div className="field full" style={{ marginTop: '0.5rem', borderTop: '1px solid rgba(26,24,22,0.1)', paddingTop: '0.75rem' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.5rem' }}>
                    <label style={{ margin: 0 }}>Doctor FAQs ({(editing.faqs || []).length})</label>
                    <button
                      type="button"
                      className="btn btn-outline btn-sm"
                      onClick={() =>
                        setEditing({
                          ...editing,
                          faqs: [...(editing.faqs || []), { question: '', answer: '' }],
                        })
                      }
                    >
                      <Plus size={13} /> Add FAQ
                    </button>
                  </div>
                  {(editing.faqs || []).map((faq, fIdx) => (
                    <div key={fIdx} style={{ display: 'grid', gridTemplateColumns: '1fr auto', gap: 6, marginBottom: 8, padding: '0.6rem', borderRadius: 8, background: '#faf8f4', border: '1px solid rgba(26,24,22,0.08)' }}>
                      <input
                        placeholder="Question (e.g. What happens in my first visit?)"
                        value={faq.question || ''}
                        onChange={(e) => {
                          const next = [...editing.faqs];
                          next[fIdx] = { ...faq, question: e.target.value };
                          setEditing({ ...editing, faqs: next });
                        }}
                      />
                      <button
                        type="button"
                        className="btn btn-danger btn-sm"
                        onClick={() => {
                          const next = editing.faqs.filter((_, i) => i !== fIdx);
                          setEditing({ ...editing, faqs: next });
                        }}
                      >
                        <Trash2 size={13} />
                      </button>
                      <textarea
                        rows={2}
                        placeholder="Answer..."
                        value={faq.answer || ''}
                        style={{ gridColumn: '1 / -1' }}
                        onChange={(e) => {
                          const next = [...editing.faqs];
                          next[fIdx] = { ...faq, answer: e.target.value };
                          setEditing({ ...editing, faqs: next });
                        }}
                      />
                    </div>
                  ))}
                </div>
              </div>
            )}

            {activeTab === 'google_reviews' && (
              <GoogleReviewsConnector
                editing={editing}
                onUpdate={(patch) => setEditing((prev) => ({ ...prev, ...patch }))}
              />
            )}

            {activeTab === 'seo' && (
              <SeoFieldsEditor
                seo={editing.seo || {}}
                slugPreview={`/doctors/${editing.id || 'slug'}`}
                onChange={(seo) => setEditing({ ...editing, seo })}
              />
            )}

            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8, marginTop: '1.25rem', paddingTop: '1rem', borderTop: '1px solid rgba(26,24,22,0.1)' }}>
              <button type="button" className="btn btn-outline" onClick={() => setEditing(null)}>Cancel</button>
              <button type="submit" className="btn btn-primary">
                <Save size={15} /> Save Doctor
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
