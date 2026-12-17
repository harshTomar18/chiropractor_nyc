import { useEffect, useRef, useState } from 'react';
import { MapPin } from 'lucide-react';

const MAPS_KEY = import.meta.env.VITE_GOOGLE_MAPS_API_KEY;
let mapsLoaderPromise = null;

function loadGooglePlaces() {
  if (typeof window === 'undefined' || !MAPS_KEY) return Promise.resolve(false);
  if (window.google?.maps?.places) return Promise.resolve(true);
  if (mapsLoaderPromise) return mapsLoaderPromise;

  mapsLoaderPromise = new Promise((resolve) => {
    const existing = document.querySelector('script[data-google-places="true"]');
    if (existing) {
      existing.addEventListener('load', () => resolve(Boolean(window.google?.maps?.places)));
      return;
    }
    const script = document.createElement('script');
    script.src = `https://maps.googleapis.com/maps/api/js?key=${encodeURIComponent(MAPS_KEY)}&libraries=places`;
    script.async = true;
    script.defer = true;
    script.dataset.googlePlaces = 'true';
    script.onload = () => resolve(Boolean(window.google?.maps?.places));
    script.onerror = () => resolve(false);
    document.head.appendChild(script);
  });

  return mapsLoaderPromise;
}

function extractBorough(components = []) {
  const findType = (t) => components.find((c) => c.types?.includes(t))?.long_name || '';
  const sub = findType('sublocality_level_1') || findType('sublocality');
  const locality = findType('locality');
  const county = findType('administrative_area_level_2');
  const raw = sub || locality || county || '';
  if (/manhattan|new york county/i.test(raw) || raw === 'New York') return 'Manhattan';
  if (/brooklyn|kings/i.test(raw)) return 'Brooklyn';
  if (/queens/i.test(raw)) return 'Queens';
  if (/bronx/i.test(raw)) return 'Bronx';
  if (/staten|richmond/i.test(raw)) return 'Staten Island';
  if (/westchester/i.test(raw)) return 'Westchester';
  return raw;
}

export default function GoogleAddressAutocomplete({ value, onChange, onSelectPlace }) {
  const [ready, setReady] = useState(false);
  const [predictions, setPredictions] = useState([]);
  const [open, setOpen] = useState(false);
  const serviceRef = useRef(null);
  const detailsRef = useRef(null);

  useEffect(() => {
    loadGooglePlaces().then((ok) => {
      if (!ok || !window.google?.maps?.places) return;
      serviceRef.current = new window.google.maps.places.AutocompleteService();
      detailsRef.current = new window.google.maps.places.PlacesService(document.createElement('div'));
      setReady(true);
    });
  }, []);

  const handleInput = (val) => {
    onChange(val);
    if (!ready || !serviceRef.current || val.trim().length < 3) {
      setPredictions([]);
      setOpen(false);
      return;
    }
    serviceRef.current.getPlacePredictions(
      { input: val, componentRestrictions: { country: 'us' } },
      (results, status) => {
        if (status === window.google.maps.places.PlacesServiceStatus.OK && results?.length) {
          setPredictions(results.slice(0, 5));
          setOpen(true);
        } else {
          setPredictions([]);
          setOpen(false);
        }
      }
    );
  };

  const handleSelect = (pred) => {
    setOpen(false);
    setPredictions([]);
    if (!detailsRef.current) {
      onChange(pred.description);
      return;
    }
    detailsRef.current.getDetails(
      {
        placeId: pred.place_id,
        fields: ['formatted_address', 'geometry', 'address_components', 'name', 'formatted_phone_number'],
      },
      (place, status) => {
        if (status !== window.google.maps.places.PlacesServiceStatus.OK || !place) {
          onChange(pred.description);
          return;
        }
        const lat = place.geometry?.location?.lat?.() ?? null;
        const lng = place.geometry?.location?.lng?.() ?? null;
        const borough = extractBorough(place.address_components || []);
        onSelectPlace({
          address: place.formatted_address || pred.description,
          lat,
          lng,
          borough,
          placeName: place.name || pred.structured_formatting?.main_text || '',
          phone: place.formatted_phone_number || '',
        });
      }
    );
  };

  return (
    <div style={{ position: 'relative' }}>
      <input
        value={value || ''}
        onChange={(e) => handleInput(e.target.value)}
        onFocus={() => predictions.length && setOpen(true)}
        placeholder="Search NYC street address (Google Maps Autocomplete)..."
        required
      />
      {open && predictions.length > 0 && (
        <div className="places-dropdown" role="listbox">
          {predictions.map((p) => (
            <button
              key={p.place_id}
              type="button"
              className="places-option"
              onClick={() => handleSelect(p)}
            >
              <MapPin size={14} style={{ flexShrink: 0, color: '#1e4d3b' }} />
              <span>{p.description}</span>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
