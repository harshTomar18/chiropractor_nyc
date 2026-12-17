import { useEffect, useState } from 'react';
import { ExternalLink, RefreshCw, Search, Star, Trash2, Unlink } from 'lucide-react';
import { useToast } from '../context/ToastContext';
import api from '../services/api';

export default function GoogleReviewsConnector({ editing, onUpdate }) {
  const { push } = useToast();
  const defaultQuery =
    editing.googlePlaceName ||
    [editing.name?.split(',')[0], editing.location].filter(Boolean).join(' ') ||
    editing.clinicInfo ||
    '';
  const [query, setQuery] = useState(defaultQuery);
  const [places, setPlaces] = useState([]);
  const [searching, setSearching] = useState(false);
  const [changingPlace, setChangingPlace] = useState(!editing.googlePlaceId);
  const [syncing, setSyncing] = useState(false);

  useEffect(() => {
    const nextDefault =
      editing.googlePlaceName ||
      [editing.name?.split(',')[0], editing.location].filter(Boolean).join(' ') ||
      editing.clinicInfo ||
      '';
    setQuery(nextDefault);
    setChangingPlace(!editing.googlePlaceId);
    setPlaces([]);
  }, [editing._id, editing.googlePlaceId, editing.googlePlaceName, editing.name, editing.location, editing.clinicInfo]);

  const handleSearchPlaces = async () => {
    if (!query.trim()) {
      push('Enter a doctor or clinic name to search Google Places.', 'error');
      return;
    }
    setSearching(true);
    try {
      const { data } = await api.post('/api/admin/doctors/google-places-search', {
        query: query.trim(),
      });
      setPlaces(data.places || []);
      if (!data.places?.length) {
        push('No Google Business Profiles found for that search.', 'error');
      }
    } catch (err) {
      push(err.response?.data?.error || 'Google Places search failed.', 'error');
    } finally {
      setSearching(false);
    }
  };

  const applyFetchedReviews = ({ placeId, placeName, googleMapsUrl, rating, reviewCount, reviews }) => {
    const manualReviews = (editing.patientReviews || []).filter((r) => r.source !== 'google');
    const mergedReviews = [...(reviews || []), ...manualReviews];

    onUpdate({
      googlePlaceId: placeId,
      googlePlaceName: placeName,
      googleMapsUrl,
      googleReviewCount: reviewCount ?? (reviews?.length || 0),
      rating: rating || editing.rating,
      googleReviewsSyncedAt: new Date().toISOString(),
      patientReviews: mergedReviews,
    });
    setChangingPlace(false);
    setPlaces([]);
    push(`Synced ${reviews?.length || 0} Google Reviews for ${placeName || 'this doctor'}.`);
  };

  const syncByPlaceId = async (targetPlaceId) => {
    const pid = (targetPlaceId || editing.googlePlaceId || '').trim();
    if (!pid && !query.trim()) {
      push('Search for a Google Place or enter a Place ID first.', 'error');
      return;
    }

    setSyncing(true);
    try {
      const { data } = await api.post('/api/admin/doctors/google-reviews', {
        placeId: pid,
        query: query.trim(),
      });
      applyFetchedReviews(data);
    } catch (err) {
      push(err.response?.data?.error || err.message || 'Could not sync Google Reviews.', 'error');
    } finally {
      setSyncing(false);
    }
  };

  const googleReviews = (editing.patientReviews || []).filter((r) => r.source === 'google');
  const syncedDate = editing.googleReviewsSyncedAt
    ? new Date(editing.googleReviewsSyncedAt).toLocaleDateString()
    : '';

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
      {/* Google Business Profile Integration Card */}
      <div
        style={{
          padding: '1rem',
          borderRadius: 12,
          background: '#faf8f4',
          border: '1px solid rgba(30, 77, 59, 0.22)',
          display: 'flex',
          flexDirection: 'column',
          gap: '0.85rem',
        }}
      >
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 10 }}>
          <div>
            <strong style={{ fontSize: '0.94rem', color: '#1a1816', display: 'flex', alignItems: 'center', gap: 7 }}>
              <span
                style={{
                  width: 22,
                  height: 22,
                  borderRadius: '50%',
                  background: '#fff',
                  border: '1px solid rgba(26,24,22,0.12)',
                  display: 'grid',
                  placeItems: 'center',
                  fontWeight: 800,
                  fontSize: '0.78rem',
                  color: '#1e4d3b',
                }}
              >
                G
              </span>
              Google Business Profile Integration
            </strong>
            <span style={{ fontSize: '0.76rem', color: '#645f59' }}>
              Connect verified Google listing to import patient feedback and real star ratings.
            </span>
          </div>

          <span className={`badge ${editing.googlePlaceId ? 'badge-green' : 'badge-gray'}`} style={{ whiteSpace: 'nowrap' }}>
            {editing.googlePlaceId ? '• Connected' : 'Not Connected'}
          </span>
        </div>

        {editing.googlePlaceId && !changingPlace && (
          <div
            style={{
              padding: '0.85rem',
              borderRadius: 10,
              background: '#ffffff',
              border: '1px solid rgba(26,24,22,0.1)',
              display: 'flex',
              flexDirection: 'column',
              gap: '0.65rem',
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 12, flexWrap: 'wrap' }}>
              <div>
                <strong style={{ fontSize: '0.9rem', textTransform: 'uppercase', letterSpacing: '0.02em', color: '#1a1816' }}>
                  {editing.googlePlaceName || 'Connected Clinic'}
                </strong>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap', marginTop: 4, fontSize: '0.78rem', color: '#645f59' }}>
                  <span style={{ display: 'inline-flex', alignItems: 'center', gap: 3, color: '#b45309', fontWeight: 700 }}>
                    <Star size={13} fill="#d9a05b" color="#d9a05b" />
                    {editing.rating || '—'}
                  </span>
                  <span>({editing.googleReviewCount || googleReviews.length} reviews)</span>
                  {syncedDate && <span>Last synced: {syncedDate}</span>}
                  {editing.googleMapsUrl && (
                    <a
                      href={editing.googleMapsUrl}
                      target="_blank"
                      rel="noreferrer"
                      style={{ color: '#1e4d3b', fontWeight: 600, display: 'inline-flex', alignItems: 'center', gap: 3 }}
                    >
                      View on Maps <ExternalLink size={12} />
                    </a>
                  )}
                </div>
              </div>

              <div
                style={{
                  padding: '0.38rem 0.65rem',
                  borderRadius: 8,
                  background: '#f6f4ef',
                  border: '1px solid rgba(26,24,22,0.08)',
                  fontSize: '0.72rem',
                  color: '#645f59',
                  maxWidth: 230,
                  overflow: 'hidden',
                  textOverflow: 'ellipsis',
                  whiteSpace: 'nowrap',
                }}
                title={editing.googlePlaceId}
              >
                ID: {editing.googlePlaceId}
              </div>
            </div>

            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
              <button
                type="button"
                className="btn btn-outline btn-sm"
                disabled={syncing}
                onClick={() => syncByPlaceId(editing.googlePlaceId)}
              >
                <RefreshCw size={13} className={syncing ? 'spin' : ''} />
                {syncing ? 'Syncing...' : 'Sync'}
              </button>
              <button
                type="button"
                className="btn btn-outline btn-sm"
                onClick={() => setChangingPlace(true)}
              >
                Change Place
              </button>
              <button
                type="button"
                className="btn btn-danger btn-sm"
                onClick={() => {
                  onUpdate({
                    googlePlaceId: '',
                    googlePlaceName: '',
                    googleMapsUrl: '',
                    googleReviewCount: 0,
                    googleReviewsSyncedAt: null,
                  });
                  setChangingPlace(true);
                }}
              >
                <Unlink size={13} /> Disconnect
              </button>
            </div>
          </div>
        )}

        {changingPlace && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.65rem' }}>
            <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
              <div style={{ flex: 1, display: 'flex', alignItems: 'center', gap: 6, padding: '0.45rem 0.7rem', borderRadius: 8, border: '1px solid rgba(26,24,22,0.16)', background: '#fff' }}>
                <Search size={14} style={{ color: '#645f59', flexShrink: 0 }} />
                <input
                  type="text"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      handleSearchPlaces();
                    }
                  }}
                  placeholder="Search doctor or clinic (e.g. Chiropractor NYC Midtown)..."
                  style={{ border: 'none', outline: 'none', width: '100%', fontSize: '0.84rem', background: 'transparent' }}
                />
              </div>

              <button
                type="button"
                className="btn btn-primary btn-sm"
                disabled={searching}
                onClick={handleSearchPlaces}
                style={{ whiteSpace: 'nowrap' }}
              >
                <Search size={13} />
                {searching ? 'Searching...' : 'Search Places'}
              </button>
            </div>

            {places.length > 0 && (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.45rem' }}>
                {places.map((p) => (
                  <div
                    key={p.placeId}
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      gap: 10,
                      padding: '0.65rem 0.85rem',
                      borderRadius: 10,
                      background: '#fff',
                      border: '1px solid rgba(26,24,22,0.12)',
                    }}
                  >
                    <div>
                      <strong style={{ fontSize: '0.86rem', color: '#1a1816', display: 'block' }}>
                        {p.name}
                      </strong>
                      <span style={{ fontSize: '0.75rem', color: '#645f59', display: 'block' }}>
                        {p.address}
                      </span>
                      <span style={{ fontSize: '0.75rem', color: '#b45309', fontWeight: 600, display: 'inline-flex', alignItems: 'center', gap: 4, marginTop: 2 }}>
                        <Star size={12} fill="#d9a05b" color="#d9a05b" />
                        {p.rating || '—'} ({p.reviewCount} reviews)
                      </span>
                    </div>

                    <button
                      type="button"
                      className="btn btn-primary btn-sm"
                      disabled={syncing}
                      onClick={() => syncByPlaceId(p.placeId)}
                    >
                      {syncing ? 'Connecting...' : 'Connect'}
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </div>

      {/* Rating Override & Review Count */}
      <div className="field-grid">
        <div className="field">
          <label>Manual Rating Override (1.0 - 5.0)</label>
          <input
            type="number"
            min="1"
            max="5"
            step="0.1"
            value={editing.rating ?? 4.9}
            onChange={(e) => onUpdate({ rating: Number(e.target.value) })}
          />
        </div>
        <div className="field">
          <label>Patient Reviews Count</label>
          <input
            type="number"
            min="0"
            value={editing.googleReviewCount ?? googleReviews.length}
            onChange={(e) => onUpdate({ googleReviewCount: Number(e.target.value) })}
          />
        </div>
      </div>

      {/* Synced Google Patient Reviews List */}
      <div
        style={{
          padding: '0.85rem',
          borderRadius: 12,
          background: '#fff',
          border: '1px solid rgba(26,24,22,0.1)',
          display: 'flex',
          flexDirection: 'column',
          gap: '0.65rem',
        }}
      >
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <strong style={{ fontSize: '0.86rem' }}>
            Synced Google Patient Reviews ({googleReviews.length})
          </strong>
          {editing.googlePlaceId && (
            <button
              type="button"
              className="btn btn-outline btn-sm"
              disabled={syncing}
              onClick={() => syncByPlaceId(editing.googlePlaceId)}
            >
              <RefreshCw size={13} className={syncing ? 'spin' : ''} /> Sync Reviews
            </button>
          )}
        </div>

        {googleReviews.length === 0 ? (
          <p style={{ fontSize: '0.8rem', color: '#645f59', margin: 0 }}>
            No Google reviews synced yet. Search Places above and click Connect.
          </p>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.6rem', maxHeight: 260, overflowY: 'auto' }}>
            {googleReviews.map((rev, idx) => (
              <div
                key={idx}
                style={{
                  padding: '0.65rem 0.75rem',
                  borderRadius: 10,
                  background: '#faf8f4',
                  border: '1px solid rgba(26,24,22,0.08)',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: 4,
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                    {rev.profilePhotoUrl && (
                      <img
                        src={rev.profilePhotoUrl}
                        alt={rev.author}
                        referrerPolicy="no-referrer"
                        onError={(e) => {
                          e.currentTarget.style.display = 'none';
                        }}
                        style={{ width: 28, height: 28, borderRadius: '50%', objectFit: 'cover' }}
                      />
                    )}
                    <div>
                      <strong style={{ fontSize: '0.82rem', display: 'block', lineHeight: 1.2 }}>{rev.author}</strong>
                      <span style={{ fontSize: '0.7rem', color: '#645f59' }}>{rev.date}</span>
                    </div>
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                    <span style={{ display: 'inline-flex', gap: 1 }}>
                      {Array.from({ length: Math.round(rev.rating || 5) }).map((_, sIdx) => (
                        <Star key={sIdx} size={12} fill="#d9a05b" color="#d9a05b" />
                      ))}
                    </span>
                    <button
                      type="button"
                      className="btn btn-danger btn-sm"
                      style={{ padding: '0.2rem 0.35rem' }}
                      onClick={() => {
                        const next = (editing.patientReviews || []).filter((item) => item !== rev);
                        onUpdate({ patientReviews: next });
                      }}
                    >
                      <Trash2 size={12} />
                    </button>
                  </div>
                </div>
                {rev.comment && (
                  <p style={{ margin: 0, fontSize: '0.78rem', color: '#44403c', lineHeight: 1.45 }}>
                    {rev.comment}
                  </p>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
