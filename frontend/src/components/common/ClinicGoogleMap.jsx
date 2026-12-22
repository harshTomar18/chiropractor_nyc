export default function ClinicGoogleMap({ location, height = '100%', minHeight = '360px' }) {
  if (!location) return null;

  const query = encodeURIComponent(`${location.name}, ${location.address}`);
  const embedSrc = `https://maps.google.com/maps?q=${query}&t=&z=14&ie=UTF8&iwloc=&output=embed`;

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
