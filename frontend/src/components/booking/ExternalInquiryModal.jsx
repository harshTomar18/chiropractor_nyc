import { useEffect, useState } from 'react';
import { CheckCircle2, MapPin, ShieldAlert, X } from 'lucide-react';
import { createAppointment } from '../../services/api';
import './BookingModal.css';

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

export default function ExternalInquiryModal({ externalDoctor, onClose }) {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [preferredDate, setPreferredDate] = useState('');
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

  if (!externalDoctor) return null;

  const validate = () => {
    const next = {};
    if (!name.trim() || name.trim().length < 2) next.name = 'Please enter your full name.';
    if (!EMAIL_REGEX.test(email.trim())) next.email = 'Please enter a valid email address.';
    if (phone.replace(/\D/g, '').length !== 10) next.phone = 'Enter a valid 10-digit phone number.';
    if (!preferredDate) next.preferredDate = 'Please select a preferred date.';
    setErrors(next);
    return Object.keys(next).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!validate()) return;
    setSubmitError('');
    setSubmitting(true);
    try {
      await createAppointment({
        doctorType: 'external',
        source: 'external_google_places',
        status: 'pending_admin_review',
        name: name.trim(),
        email: email.trim(),
        phone: phone.replace(/\D/g, ''),
        preferredDate,
        externalDoctorName: externalDoctor.name,
        externalPlaceId: externalDoctor.placeId,
        externalDoctorAddress: externalDoctor.address || '',
        externalDoctorPhone: externalDoctor.phone || '',
        externalDoctorWebsite: externalDoctor.website || '',
        externalGoogleMapsUrl: externalDoctor.googleMapsUrl || '',
        message: message.trim(),
      });
      setSubmitted(true);
    } catch (err) {
      setSubmitError(err.message || 'Unable to submit inquiry. Please try again.');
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
      <div className="booking-modal" role="dialog" aria-modal="true" aria-labelledby="ext-inq-title">
        <div className="booking-modal__header">
          <div>
            <span className="eyebrow eyebrow--dark">Appointment Request</span>
            <h2 id="ext-inq-title" className="booking-modal__title">
              {submitted ? 'Request Received' : 'Request an Appointment'}
            </h2>
          </div>
          <button type="button" className="booking-modal__close" onClick={onClose} aria-label="Close">
            <X size={18} />
          </button>
        </div>

        <div className="booking-modal__context">
          <span>
            <MapPin size={14} /> {externalDoctor.name} — {externalDoctor.address}
          </span>
          <span>
            <ShieldAlert size={14} /> Our care coordinator will verify availability and follow up with you.
          </span>
        </div>

        {submitted ? (
          <div className="booking-modal__confirm">
            <CheckCircle2 size={32} className="booking-modal__confirm-icon" />
            <p className="booking-modal__confirm-text">
              Your inquiry for <strong>{externalDoctor.name}</strong> has been submitted to our care
              coordination team (<strong>pending admin review</strong>).
            </p>
            <p className="booking-modal__confirm-sub">
              This is not a confirmed appointment. Our team will contact you at{' '}
              <strong>{phone}</strong> or <strong>{email}</strong> to coordinate next steps.
            </p>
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
                <label htmlFor="ext-name">FULL NAME *</label>
                <input
                  id="ext-name"
                  type="text"
                  placeholder="Your full name"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                />
                {errors.name && <span className="booking-error">{errors.name}</span>}
              </div>

              <div className="booking-field">
                <label htmlFor="ext-phone">PHONE NUMBER *</label>
                <input
                  id="ext-phone"
                  type="tel"
                  inputMode="numeric"
                  placeholder="10-digit phone"
                  value={phone}
                  maxLength={10}
                  onChange={(e) => setPhone(e.target.value.replace(/\D/g, '').slice(0, 10))}
                />
                {errors.phone && <span className="booking-error">{errors.phone}</span>}
              </div>

              <div className="booking-field">
                <label htmlFor="ext-email">EMAIL ADDRESS *</label>
                <input
                  id="ext-email"
                  type="email"
                  placeholder="you@example.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                />
                {errors.email && <span className="booking-error">{errors.email}</span>}
              </div>

              <div className="booking-field booking-modal__full">
                <label htmlFor="ext-date">PREFERRED DATE *</label>
                <input
                  id="ext-date"
                  type="date"
                  value={preferredDate}
                  onChange={(e) => setPreferredDate(e.target.value)}
                />
                {errors.preferredDate && <span className="booking-error">{errors.preferredDate}</span>}
              </div>

              <div className="booking-field booking-modal__full">
                <label htmlFor="ext-msg">ADDITIONAL MESSAGE (OPTIONAL)</label>
                <textarea
                  id="ext-msg"
                  rows={2}
                  placeholder="Describe your symptoms, insurance, or scheduling notes..."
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
                {submitting ? 'Submitting...' : 'Submit Request'}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
