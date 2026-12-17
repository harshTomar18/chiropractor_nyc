import { useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { ArrowLeft, CheckCircle2 } from 'lucide-react';
import { DOCTORS, LOCATIONS, SPECIALTIES } from '../data/healthcareData';
import { useSiteData } from '../context/SiteDataContext';
import { createAppointment } from '../services/api';
import ConditionMultiSelect from '../components/common/ConditionMultiSelect';
import './SubPages.css';

export default function BookPage() {
  const siteData = useSiteData();
  const allSpecialties = siteData?.specialties?.length ? siteData.specialties : SPECIALTIES;
  const allLocations = siteData?.locations?.length ? siteData.locations : LOCATIONS;
  const allDoctors = siteData?.doctors?.length ? siteData.doctors : DOCTORS;

  const [searchParams] = useSearchParams();
  const [specialty, setSpecialty] = useState(
    searchParams.get('specialty') || allSpecialties[0]?.slug || ''
  );
  const [location, setLocation] = useState(
    searchParams.get('location') || allLocations[0]?.slug || ''
  );
  const [doctor, setDoctor] = useState(searchParams.get('doctor') || allDoctors[0]?.id || '');
  const [date, setDate] = useState('2026-12-18');
  const [time, setTime] = useState('10:30 AM');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [conditions, setConditions] = useState([]);
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState('');
  const [submitted, setSubmitted] = useState(false);

  const selectedDocObj = allDoctors.find((d) => d.id === doctor);
  const selectedLocObj = allLocations.find((l) => l.slug === location);
  const selectedSpecObj = allSpecialties.find((s) => s.slug === specialty);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitError('');
    setSubmitting(true);
    try {
      await createAppointment({
        name: name.trim(),
        email: email.trim(),
        phone: phone.replace(/\D/g, ''),
        preferredDate: date,
        preferredTime: time,
        doctorId: selectedDocObj?.id || doctor,
        doctorName: selectedDocObj?.name || '',
        locationSlug: selectedLocObj?.slug || location,
        locationName: selectedLocObj?.name || '',
        specialtySlug: selectedSpecObj?.slug || specialty,
        specialtyName: selectedSpecObj?.name || '',
        conditions,
        source: 'book-page',
      });
      setSubmitted(true);
    } catch (err) {
      setSubmitError(err.message || 'Unable to submit evaluation request.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <main id="main-content" className="subpage">
      <section className="subpage-hero surface-ivory">
        <div className="container">
          <Link to="/" className="subpage-back">
            <ArrowLeft size={16} /> Back to Home
          </Link>
          <span className="eyebrow eyebrow--dark">Appointment Scheduling</span>
          <h1 className="subpage-title">Book Your NYC Evaluation</h1>
          <p className="subpage-lead">
            45-minute comprehensive orthopedic, neurological, and biomechanical assessment.
          </p>
        </div>
      </section>

      <section className="subpage-body surface-ivory">
        <div className="container">
          {submitted ? (
            <div className="booking-confirm">
              <CheckCircle2 size={36} className="booking-confirm__icon" />
              <h2>Appointment Request Confirmed</h2>
              <p>
                Thank you, <strong>{name || 'Patient'}</strong>. Your evaluation with{' '}
                <strong>{selectedDocObj?.name}</strong> at{' '}
                <strong>{selectedLocObj?.name}</strong> is reserved for{' '}
                <strong>{date} at {time}</strong>.
              </p>
              <p className="booking-confirm__sub">
                A confirmation and intake link has been prepared for {email || 'your email'}.
              </p>
              <div className="subpage-actions">
                <Link to="/" className="btn btn-dark">Return Home</Link>
              </div>
            </div>
          ) : (
            <form className="booking-form" onSubmit={handleSubmit}>
              <div className="booking-form__grid">
                <label>
                  <span>Clinical Specialty</span>
                  <select value={specialty} onChange={(e) => setSpecialty(e.target.value)}>
                    {allSpecialties.map((s) => (
                      <option key={s.slug} value={s.slug}>{s.name}</option>
                    ))}
                  </select>
                </label>

                <label>
                  <span>NYC Clinic Location</span>
                  <select value={location} onChange={(e) => setLocation(e.target.value)}>
                    {allLocations.map((l) => (
                      <option key={l.slug} value={l.slug}>{l.name} ({l.borough})</option>
                    ))}
                  </select>
                </label>

                <label>
                  <span>Specialist</span>
                  <select value={doctor} onChange={(e) => setDoctor(e.target.value)}>
                    {allDoctors.map((d) => (
                      <option key={d.id} value={d.id}>{d.name} — {d.location}</option>
                    ))}
                  </select>
                </label>

                <label>
                  <span>Preferred Date</span>
                  <input
                    type="date"
                    value={date}
                    onChange={(e) => setDate(e.target.value)}
                    required
                  />
                </label>

                <label>
                  <span>Preferred Time</span>
                  <select value={time} onChange={(e) => setTime(e.target.value)}>
                    <option>09:00 AM</option>
                    <option>10:30 AM</option>
                    <option>01:00 PM</option>
                    <option>03:30 PM</option>
                    <option>05:15 PM</option>
                  </select>
                </label>

                <label>
                  <span>Full Name</span>
                  <input
                    type="text"
                    placeholder="Alex Morgan"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    required
                  />
                </label>

                <label>
                  <span>Email Address</span>
                  <input
                    type="email"
                    placeholder="alex@example.com"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    required
                  />
                </label>

                <label>
                  <span>Phone Number</span>
                  <input
                    type="tel"
                    placeholder="(212) 555-0199"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    required
                  />
                </label>

                <div style={{ gridColumn: '1 / -1' }}>
                  <ConditionMultiSelect
                    label="Conditions / Symptoms (Select Multiple)"
                    value={conditions}
                    onChange={setConditions}
                    placeholder="Select conditions (multiple)..."
                  />
                </div>
              </div>

              {submitError && (
                <p className="booking-error" role="alert" style={{ marginTop: '0.85rem' }}>
                  {submitError}
                </p>
              )}

              <button
                type="submit"
                className="btn btn-dark"
                style={{ marginTop: '1.75rem' }}
                disabled={submitting}
              >
                {submitting ? 'Submitting...' : 'Confirm Evaluation Request'}
              </button>
            </form>
          )}
        </div>
      </section>
    </main>
  );
}
