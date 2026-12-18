import { useEffect, useState } from 'react';
import { CheckCircle2, MapPin, Phone, Stethoscope, X } from 'lucide-react';
import { DOCTORS, LOCATIONS, SPECIALTIES } from '../../data/healthcareData';
import { useSiteData } from '../../context/SiteDataContext';
import { createAppointment } from '../../services/api';
import './BookingModal.css';

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

export default function BookingModal({
  initialDoctor = '',
  initialDoctorName = '',
  initialLocation = '',
  initialSpecialty = '',
  callMode = false,
  initialContactPhone = '',
  callClickId = '',
  onClose,
}) {
  const siteData = useSiteData();
  const allDocs = siteData?.doctors?.length ? siteData.doctors : DOCTORS;
  const allLocs = siteData?.locations?.length ? siteData.locations : LOCATIONS;
  const allSpecs = siteData?.specialties?.length ? siteData.specialties : SPECIALTIES;

  const matchedDoc = allDocs.find((d) => d.id === initialDoctor);
  const matchedLoc = allLocs.find(
    (l) => l.slug === (initialLocation || matchedDoc?.locationSlug)
  );
  const matchedSpec = allSpecs.find(
    (s) => s.slug === (initialSpecialty || matchedDoc?.specialtySlug)
  );
  const displayDoctorName = matchedDoc?.name || initialDoctorName || '';
  const dialPhone = (initialContactPhone || matchedDoc?.contactPhone || '').trim();
  const dialDigits = dialPhone.replace(/[^\d+]/g, '');

  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [zipCode, setZipCode] = useState('');
  const [accidentDate, setAccidentDate] = useState('');
  const [hasAttorney, setHasAttorney] = useState('');
  const [conditions, setConditions] = useState([]);
  const [message, setMessage] = useState('');
  const [errors, setErrors] = useState({});
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState('');
  const [submitted, setSubmitted] = useState(false);

  useEffect(() => {
    const onKeyDown = (e) => {
      if (e.key === 'Escape') onClose();
    };
    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.style.overflow = '';
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [onClose]);

  const validate = () => {
    const nextErrors = {};
    if (!name.trim() || name.trim().length < 2) {
      nextErrors.name = 'Please enter your full name.';
    }

    const phoneDigits = phone.replace(/\D/g, '');
    if (phoneDigits.length !== 10) {
      nextErrors.phone = 'Please enter a valid 10-digit phone number.';
    }

    if (!EMAIL_REGEX.test(email.trim())) {
      nextErrors.email = 'Please enter a valid email address.';
    }

    const zipDigits = zipCode.replace(/\D/g, '');
    if (zipDigits.length < 5 || zipDigits.length > 6) {
      nextErrors.zipCode = 'ZIP code must be 5 to 6 digits.';
    }

    if (!accidentDate) {
      nextErrors.accidentDate = 'Please select the date of accident.';
    }

    if (!hasAttorney) {
      nextErrors.hasAttorney = 'Please select Yes or No.';
    }

    setErrors(nextErrors);
    return Object.keys(nextErrors).length === 0;
  };

  const handlePhoneChange = (e) => {
    const digits = e.target.value.replace(/\D/g, '').slice(0, 10);
    setPhone(digits);
    if (errors.phone) setErrors((prev) => ({ ...prev, phone: '' }));
  };

  const handleZipChange = (e) => {
    const digits = e.target.value.replace(/\D/g, '').slice(0, 6);
    setZipCode(digits);
    if (errors.zipCode) setErrors((prev) => ({ ...prev, zipCode: '' }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!validate()) return;
    setSubmitError('');
    setSubmitting(true);
    try {
      await createAppointment({
        name: name.trim(),
        phone: phone.replace(/\D/g, ''),
        email: email.trim(),
        zipCode: zipCode.replace(/\D/g, ''),
        accidentDate,
        hasAttorney: hasAttorney.toLowerCase(),
        doctorId: matchedDoc?.id || initialDoctor || '',
        doctorName: displayDoctorName,
        locationSlug: matchedLoc?.slug || '',
        locationName: matchedLoc?.name || '',
        specialtySlug: matchedSpec?.slug || '',
        specialtyName: matchedSpec?.name || '',
        conditions,
        message: message.trim(),
        source: 'modal',
        ...(callClickId ? { callClickId } : {}),
      });
      setSubmitted(true);
      if (callMode && dialDigits && typeof window !== 'undefined') {
        setTimeout(() => {
          window.location.href = `tel:${dialDigits}`;
        }, 350);
      }
    } catch (err) {
      setSubmitError(err.message || 'Unable to save appointment. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="booking-modal-backdrop"
      role="presentation"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        className="booking-modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="booking-modal-title"
      >
        <div className="booking-modal__header">
          <div>
            <span className="eyebrow eyebrow--dark">
              {callMode ? 'Direct Doctor Call' : 'Appointment Request'}
            </span>
            <h2 id="booking-modal-title" className="booking-modal__title">
              {submitted
                ? callMode
                  ? 'Ready to Call'
                  : 'Request Confirmed'
                : callMode
                  ? `Call ${displayDoctorName || 'Doctor'}`
                  : 'Book Your Evaluation'}
            </h2>
          </div>
          <button
            type="button"
            className="booking-modal__close"
            onClick={onClose}
            aria-label="Close booking dialog"
          >
            <X size={18} />
          </button>
        </div>

        {(displayDoctorName || matchedLoc || matchedSpec) && !submitted && (
          <div className="booking-modal__context">
            {displayDoctorName && (
              <span>
                <Stethoscope size={13} /> {displayDoctorName}
              </span>
            )}
            {matchedSpec && !displayDoctorName && (
              <span>
                <Stethoscope size={13} /> {matchedSpec.name}
              </span>
            )}
            {matchedLoc && (
              <span>
                <MapPin size={13} /> {matchedLoc.name}
              </span>
            )}
          </div>
        )}

        {submitted ? (
          <div className="booking-modal__confirm">
            <CheckCircle2 size={38} className="booking-modal__confirm-icon" />
            <p className="booking-modal__confirm-text">
              Thank you, <strong>{name}</strong>. Your request
              {displayDoctorName ? ` with ${displayDoctorName}` : ''}
              {matchedLoc ? ` (${matchedLoc.name})` : ''} has been received for ZIP{' '}
              <strong>{zipCode}</strong>.
            </p>
            {callMode && dialPhone ? (
              <div style={{ margin: '0.75rem 0', padding: '0.85rem 1rem', borderRadius: 12, background: '#eef5f1', border: '1px solid #c7ddd1' }}>
                <p style={{ margin: '0 0 0.5rem', fontSize: '0.85rem', color: '#1e4d3b', fontWeight: 600 }}>
                  Direct Office Number: {dialPhone}
                </p>
                <a
                  href={`tel:${dialDigits}`}
                  className="btn btn-dark"
                  style={{ display: 'inline-flex', alignItems: 'center', gap: '0.45rem' }}
                >
                  <Phone size={15} /> Call Now ({dialPhone})
                </a>
              </div>
            ) : (
              <p className="booking-modal__confirm-sub">
                Our care coordinator will contact you at <strong>{phone}</strong> and{' '}
                <strong>{email}</strong> shortly.
              </p>
            )}
            <div className="booking-modal__actions">
              <button type="button" className="btn btn-dark" onClick={onClose}>
                Done
              </button>
            </div>
          </div>
        ) : (
          <form className="booking-modal__form" onSubmit={handleSubmit} noValidate>
            <div className="booking-modal__grid">
              <div className="booking-field">
                <label htmlFor="bm-name">FULL NAME *</label>
                <input
                  id="bm-name"
                  type="text"
                  placeholder="Your full name"
                  value={name}
                  onChange={(e) => {
                    setName(e.target.value);
                    if (errors.name) setErrors((p) => ({ ...p, name: '' }));
                  }}
                />
                {errors.name && <span className="booking-error">{errors.name}</span>}
              </div>

              <div className="booking-field">
                <label htmlFor="bm-phone">PHONE NUMBER *</label>
                <input
                  id="bm-phone"
                  type="tel"
                  inputMode="numeric"
                  placeholder="(555) 123-4567"
                  value={phone}
                  onChange={handlePhoneChange}
                  maxLength={10}
                />
                {errors.phone && <span className="booking-error">{errors.phone}</span>}
              </div>

              <div className="booking-field">
                <label htmlFor="bm-email">EMAIL ADDRESS *</label>
                <input
                  id="bm-email"
                  type="email"
                  placeholder="you@example.com"
                  value={email}
                  onChange={(e) => {
                    setEmail(e.target.value);
                    if (errors.email) setErrors((p) => ({ ...p, email: '' }));
                  }}
                />
                {errors.email && <span className="booking-error">{errors.email}</span>}
              </div>

              <div className="booking-field">
                <label htmlFor="bm-zip">ZIP CODE *</label>
                <input
                  id="bm-zip"
                  type="text"
                  inputMode="numeric"
                  placeholder="e.g. 10001"
                  value={zipCode}
                  onChange={handleZipChange}
                  maxLength={6}
                />
                {errors.zipCode && (
                  <span className="booking-error">{errors.zipCode}</span>
                )}
              </div>

              <div className="booking-field">
                <label htmlFor="bm-accident-date">DATE OF ACCIDENT *</label>
                <input
                  id="bm-accident-date"
                  type="date"
                  value={accidentDate}
                  onChange={(e) => {
                    setAccidentDate(e.target.value);
                    if (errors.accidentDate) {
                      setErrors((p) => ({ ...p, accidentDate: '' }));
                    }
                  }}
                />
                {errors.accidentDate && (
                  <span className="booking-error">{errors.accidentDate}</span>
                )}
              </div>

              <div className="booking-field">
                <span className="booking-field__label">DO YOU HAVE AN ATTORNEY? *</span>
                <div className="booking-radio-row">
                  <label className="booking-radio">
                    <input
                      type="radio"
                      name="hasAttorney"
                      value="Yes"
                      checked={hasAttorney === 'Yes'}
                      onChange={(e) => {
                        setHasAttorney(e.target.value);
                        if (errors.hasAttorney) {
                          setErrors((p) => ({ ...p, hasAttorney: '' }));
                        }
                      }}
                    />
                    <span>Yes</span>
                  </label>
                  <label className="booking-radio">
                    <input
                      type="radio"
                      name="hasAttorney"
                      value="No"
                      checked={hasAttorney === 'No'}
                      onChange={(e) => {
                        setHasAttorney(e.target.value);
                        if (errors.hasAttorney) {
                          setErrors((p) => ({ ...p, hasAttorney: '' }));
                        }
                      }}
                    />
                    <span>No</span>
                  </label>
                </div>
                {errors.hasAttorney && (
                  <span className="booking-error">{errors.hasAttorney}</span>
                )}
              </div>

              <div className="booking-field booking-modal__full">
                <label htmlFor="bm-message">INJURY / MESSAGE (OPTIONAL)</label>
                <textarea
                  id="bm-message"
                  rows={2}
                  placeholder="Briefly describe your injury or what you need help with."
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                />
              </div>
            </div>

            {submitError && (
              <p className="booking-error" role="alert" style={{ marginTop: '0.75rem' }}>
                {submitError}
              </p>
            )}

            <div className="booking-modal__actions">
              <button type="button" className="btn btn-outline-dark" onClick={onClose}>
                Cancel
              </button>
              <button type="submit" className="btn btn-dark" disabled={submitting}>
                {submitting ? 'Submitting...' : 'Confirm Appointment'}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
