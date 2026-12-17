const GOOGLE_MAPS_KEY = import.meta.env.VITE_GOOGLE_MAPS_API_KEY;

export default function ClinicGoogleMap({ location, height = '100%', minHeight = '360px' }) {
  if (!location) return null;

  const query = encodeURIComponent(`${location.name}, ${location.address}`);
  const embedSrc = GOOGLE_MAPS_KEY
    ? `https://www.google.com/maps/embed/v1/place?key=${encodeURIComponent(
        GOOGLE_MAPS_KEY
      )}&q=${query}&zoom=14`
    : `https://maps.google.com/maps?q=${query}&t=&z=14&ie=UTF8&iwloc=&output=embed`;

  return (
    <iframe
      title={`Google Map for ${location.name} Clinic`}
      src={embedSrc}
      style={{
        width: '100%',
        height,
        minHeight,
        border: 0,
        display: 'block',
      }}
      loading="lazy"
      allowFullScreen
      referrerPolicy="no-referrer-when-downgrade"
    />
  );
}
