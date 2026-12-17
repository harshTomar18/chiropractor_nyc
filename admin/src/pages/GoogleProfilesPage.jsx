import { useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  ExternalLink,
  MapPin,
  RefreshCw,
  Search,
  Star,
  Unlink,
} from 'lucide-react';
import { useToast } from '../context/ToastContext';
import api from '../services/api';

export default function GoogleProfilesPage() {
  const { push } = useToast();
  const [doctors, setDoctors] = useState([]);
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState('unlinked');
  const [bulkBusy, setBulkBusy] = useState(false);
  const [syncingLinked, setSyncingLinked] = useState(false);
  const [rowBusyId, setRowBusyId] = useState('');
  const [rowState, setRowState] = useState({});

  const load = () => {
    setLoading(true);
    api
      .get('/api/admin/doctors')
      .then((res) => setDoctors(res.data.doctors || []))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    load();
  }, []);

  const linkedDocs = useMemo(() => doctors.filter((d) => Boolean(d.googlePlaceId)), [doctors]);
  const unlinkedDocs = useMemo(() => doctors.filter((d) => !d.googlePlaceId), [doctors]);

  const visibleDocs = useMemo(() => {
    if (tab === 'linked') return linkedDocs;
    if (tab === 'all') return doctors;
    return unlinkedDocs;
  }, [tab, doctors, linkedDocs, unlinkedDocs]);

  const handleBulkSearch = async () => {
    if (!unlinkedDocs.length) return;
    setBulkBusy(true);
    try {
      const { data } = await api.post('/api/admin/doctors/google-bulk-sync', {});
      const nextState = { ...rowState };
      let linkedCount = 0;
      let reviewNeededCount = 0;

      (data.results || []).forEach((r) => {
        nextState[r.doctorId] = r;
        if (r.status === 'linked') linkedCount++;
        if (r.status === 'review_needed') reviewNeededCount++;
      });

      setRowState(nextState);
      push(
        `Auto-connected ${linkedCount} confident matches${
          reviewNeededCount ? ` · ${reviewNeededCount} need manual review` : ''
        }.`
      );
      load();
    } catch (err) {
      push(err.response?.data?.error || 'Bulk Google search failed.', 'error');
    } finally {
      setBulkBusy(false);
    }
  };

  const handleSingleSearch = async (doc) => {
    setRowBusyId(doc._id);
    try {
      const { data } = await api.post('/api/admin/doctors/google-bulk-sync', {
        doctorIds: [doc._id],
      });
      const r = data.results?.[0];
      if (r) {
        setRowState((prev) => ({ ...prev, [doc._id]: r }));
        if (r.status === 'linked') {
          push(`Auto-connected ${doc.name} (${r.syncedReviewsCount} reviews synced).`);
          load();
        } else if (r.status === 'review_needed') {
          push(`Doubtful match for ${doc.name} — please select manually below.`, 'error');
        } else {
          push(`No Google Business Profile found for ${doc.name}.`, 'error');
        }
      }
    } catch (err) {
      push(err.response?.data?.error || 'Search failed.', 'error');
    } finally {
      setRowBusyId('');
    }
  };

  const handleConnectCandidate = async (docId, placeId) => {
    setRowBusyId(docId);
    try {
      const { data } = await api.post(`/api/admin/doctors/${docId}/google-connect`, { placeId });
      push(`Connected & synced ${data.syncedReviewsCount || 0} Google reviews.`);
      setRowState((prev) => {
        const copy = { ...prev };
        delete copy[docId];
        return copy;
      });
      load();
    } catch (err) {
      push(err.response?.data?.error || 'Could not connect place.', 'error');
    } finally {
      setRowBusyId('');
    }
  };

  const handleUnlink = async (doc) => {
    setRowBusyId(doc._id);
    try {
      await api.put(`/api/admin/doctors/${doc._id}`, {
        googlePlaceId: '',
        googlePlaceName: '',
        googleMapsUrl: '',
        googleReviewCount: 0,
        googleReviewsSyncedAt: null,
      });
      push(`Disconnected Google profile for ${doc.name}.`);
      load();
    } finally {
      setRowBusyId('');
    }
  };

  const handleSyncAllLinked = async () => {
    if (!linkedDocs.length) return;
    setSyncingLinked(true);
    try {
      const { data } = await api.post('/api/admin/doctors/google-sync-linked');
      push(`Refreshed Google reviews for ${data.updated} of ${data.total} linked doctors.`);
      load();
    } catch (err) {
      push(err.response?.data?.error || 'Sync failed.', 'error');
    } finally {
      setSyncingLinked(false);
    }
  };

  return (
    <div>
      <div className="page-header">
        <div>
          <h1>Google Profiles</h1>
          <p>
            Links doctors to their clinic on Google Maps, so its rating and reviews show on the website.{' '}
            <strong>{linkedDocs.length} linked</strong>,{' '}
            <strong>{unlinkedDocs.length} without a profile</strong>.
          </p>
        </div>

        <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
          {unlinkedDocs.length > 0 && (
            <button
              type="button"
              className="btn btn-primary"
              disabled={bulkBusy}
              onClick={handleBulkSearch}
            >
              <Search size={15} />
              {bulkBusy
                ? 'Searching & Matching...'
                : `Search Google for ${unlinkedDocs.length} doctor${unlinkedDocs.length > 1 ? 's' : ''}`}
            </button>
          )}
          {linkedDocs.length > 0 && (
            <button
              type="button"
              className="btn btn-outline"
              disabled={syncingLinked}
              onClick={handleSyncAllLinked}
            >
              <RefreshCw size={14} className={syncingLinked ? 'spin' : ''} />
              {syncingLinked ? 'Syncing...' : `Sync All Linked (${linkedDocs.length})`}
            </button>
          )}
        </div>
      </div>

      <div className="loc-tabs-bar">
        <button
          type="button"
          className={`loc-tab-pill ${tab === 'unlinked' ? 'is-active' : ''}`}
          onClick={() => setTab('unlinked')}
        >
          Without Profile ({unlinkedDocs.length})
        </button>
        <button
          type="button"
          className={`loc-tab-pill ${tab === 'linked' ? 'is-active' : ''}`}
          onClick={() => setTab('linked')}
        >
          Linked ({linkedDocs.length})
        </button>
        <button
          type="button"
          className={`loc-tab-pill ${tab === 'all' ? 'is-active' : ''}`}
          onClick={() => setTab('all')}
        >
          All Doctors ({doctors.length})
        </button>
      </div>

      <div className="card" style={{ padding: 0, overflow: 'hidden' }}>
        {loading ? (
          <div style={{ padding: '1.5rem' }}>Loading doctors...</div>
        ) : visibleDocs.length === 0 ? (
          <div style={{ padding: '1.5rem', color: '#645f59', fontSize: '0.9rem' }}>
            {tab === 'unlinked'
              ? 'All active doctors already have a linked Google Business Profile!'
              : 'No doctors found in this view.'}
          </div>
        ) : (
          <div>
            {visibleDocs.map((doc) => {
              const st = rowState[doc._id];
              const isBusy = rowBusyId === doc._id;
              const googleCount = (doc.patientReviews || []).filter((r) => r.source === 'google').length;

              return (
                <div
                  key={doc._id}
                  style={{
                    padding: '1rem 1.25rem',
                    borderBottom: '1px solid rgba(26,24,22,0.08)',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: '0.75rem',
                  }}
                >
                  <div
                    style={{
                      display: 'grid',
                      gridTemplateColumns: '1.2fr 1fr auto',
                      gap: '1rem',
                      alignItems: 'center',
                    }}
                  >
                    <div>
                      <strong style={{ color: '#1e4d3b', fontSize: '0.94rem', display: 'block' }}>
                        {doc.name}
                      </strong>
                      <span style={{ fontSize: '0.8rem', color: '#44403c', display: 'block' }}>
                        {doc.specialty} · {doc.location}
                      </span>
                      {doc.clinicInfo && (
                        <span style={{ fontSize: '0.75rem', color: '#645f59', display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                          <MapPin size={11} /> {doc.clinicInfo}
                        </span>
                      )}
                    </div>

                    <div style={{ fontSize: '0.82rem', color: '#645f59' }}>
                      {doc.googlePlaceId ? (
                        <div>
                          <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5, color: '#1e4d3b', fontWeight: 600 }}>
                            <CheckCircle2 size={14} /> {doc.googlePlaceName || 'Connected'}
                          </span>
                          <div style={{ fontSize: '0.76rem', marginTop: 2 }}>
                            ★ {doc.rating || '—'} · {doc.googleReviewCount || googleCount} reviews ({googleCount} synced)
                            {doc.googleMapsUrl && (
                              <a
                                href={doc.googleMapsUrl}
                                target="_blank"
                                rel="noreferrer"
                                style={{ marginLeft: 8, color: '#1e4d3b', fontWeight: 600 }}
                              >
                                Maps <ExternalLink size={11} style={{ verticalAlign: 'middle' }} />
                              </a>
                            )}
                          </div>
                        </div>
                      ) : st?.status === 'review_needed' ? (
                        <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5, color: '#b54708', fontWeight: 600 }}>
                          <AlertCircle size={14} /> Doubtful match — choose below
                        </span>
                      ) : st?.status === 'not_found' ? (
                        <span style={{ color: '#b42318' }}>No confident match found</span>
                      ) : (
                        <span>Not searched yet</span>
                      )}
                    </div>

                    <div style={{ display: 'flex', gap: 6 }}>
                      {doc.googlePlaceId ? (
                        <>
                          <button
                            type="button"
                            className="btn btn-outline btn-sm"
                            disabled={isBusy}
                            onClick={() => handleConnectCandidate(doc._id, doc.googlePlaceId)}
                          >
                            <RefreshCw size={13} className={isBusy ? 'spin' : ''} /> Sync
                          </button>
                          <button
                            type="button"
                            className="btn btn-danger btn-sm"
                            disabled={isBusy}
                            onClick={() => handleUnlink(doc)}
                          >
                            <Unlink size={13} />
                          </button>
                        </>
                      ) : (
                        <button
                          type="button"
                          className="btn btn-outline btn-sm"
                          disabled={isBusy || bulkBusy}
                          onClick={() => handleSingleSearch(doc)}
                        >
                          {isBusy ? 'Searching...' : 'Search'}
                        </button>
                      )}
                    </div>
                  </div>

                  {/* Doubtful Candidates List */}
                  {!doc.googlePlaceId && st?.candidates?.length > 0 && (
                    <div
                      style={{
                        padding: '0.7rem',
                        borderRadius: 10,
                        background: '#faf8f4',
                        border: '1px solid rgba(181,71,8,0.2)',
                        display: 'flex',
                        flexDirection: 'column',
                        gap: '0.45rem',
                      }}
                    >
                      {st.candidates.map((c) => (
                        <div
                          key={c.placeId}
                          style={{
                            display: 'flex',
                            justifyContent: 'space-between',
                            alignItems: 'center',
                            gap: 10,
                            padding: '0.5rem 0.7rem',
                            borderRadius: 8,
                            background: '#fff',
                            border: '1px solid rgba(26,24,22,0.08)',
                          }}
                        >
                          <div>
                            <strong style={{ fontSize: '0.82rem', display: 'block' }}>{c.name}</strong>
                            <span style={{ fontSize: '0.74rem', color: '#645f59', display: 'block' }}>
                              {c.address}
                            </span>
                            <span style={{ fontSize: '0.74rem', color: '#b45309', fontWeight: 600, display: 'inline-flex', alignItems: 'center', gap: 3 }}>
                              <Star size={11} fill="#d9a05b" color="#d9a05b" />
                              {c.rating || '—'} ({c.reviewCount} reviews)
                            </span>
                          </div>

                          <button
                            type="button"
                            className="btn btn-primary btn-sm"
                            disabled={isBusy}
                            onClick={() => handleConnectCandidate(doc._id, c.placeId)}
                          >
                            Connect
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
