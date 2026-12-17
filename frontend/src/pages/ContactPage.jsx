import { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowLeft,
  CheckCircle2,
  Clock,
  Mail,
  MapPin,
  Phone,
} from 'lucide-react';
import { LOCATIONS } from '../data/healthcareData';
import { useSiteData } from '../context/SiteDataContext';
import { createInquiry } from '../services/api';
import ConditionMultiSelect from '../components/common/ConditionMultiSelect';
import './SubPages.css';

export default function ContactPage() {
  const siteData = useSiteData();
  const settings = siteData?.settings;
  const contactPhone = settings?.phone || '(212) 555-0142';
  const contactEmail = settings?.email || 'care@chiropractor-nyc.co';
  const contactAddress = settings?.address || '244 Fifth Avenue, Suite M115, New York, NY 10001';
  const contactHours = settings?.businessHours || 'Mon–Fri: 8:30 AM – 6:00 PM';
  const allLocations = siteData?.locations?.length ? siteData.locations : LOCATIONS;
  const hero = siteData?.page?.slug === 'contact' ? siteData.page.sections?.[0] || {} : {};
  const [sent, setSent] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState('');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [clinic, setClinic] = useState(allLocations[0]?.slug || '');
  const [conditions, setConditions] = useState([]);
  const [message, setMessage] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitError('');
    setSubmitting(true);
    try {
      await createInquiry({
        name: name.trim(),
        email: email.trim(),
        clinicSlug: clinic,
        conditions,
        message: message.trim(),
      });
      setSent(true);
    } catch (err) {
      setSubmitError(err.message || 'Unable to send inquiry. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <main id="main-content" className="subpage">
      <section className="subpage-hero subpage-hero--compact surface-ivory">
        <div className="container">
          <Link to="/" className="subpage-back">
            <ArrowLeft size={16} /> Back to Home
          </Link>
          <span className="eyebrow eyebrow--dark">{hero.eyebrow || 'Patient Support'}</span>
          <h1 className="subpage-title">{hero.heading || 'Contact Our NYC Care Team'}</h1>
          <p className="subpage-lead">
            {hero.description ||
              'Questions about insurance verification, medical records, or same-day evaluations? Reach our central care coordinators directly.'}
          </p>
        </div>
      </section>

      <section className="subpage-body subpage-body--compact surface-sage">
        <div className="container subpage-two-col">
          <div className="contact-info-card">
            <h2 className="contact-info-card__title">Contact Information</h2>

            <div className="contact-info-list">
              <div className="contact-info-row">
                <div className="contact-info-icon">
                  <Phone size={18} aria-hidden="true" />
                </div>
                <div>
                  <strong>Phone</strong>
                  <a href={`tel:${contactPhone.replace(/[^\d+]/g, '')}`}>{contactPhone}</a>
                </div>
              </div>

              <div className="contact-info-row">
                <div className="contact-info-icon">
                  <Mail size={18} aria-hidden="true" />
                </div>
                <div>
                  <strong>Email</strong>
                  <a href={`mailto:${contactEmail}`}>{contactEmail}</a>
                </div>
              </div>

              <div className="contact-info-row">
                <div className="contact-info-icon">
                  <MapPin size={18} aria-hidden="true" />
                </div>
                <div>
                  <strong>Address</strong>
                  <span>{contactAddress}</span>
                </div>
              </div>

              <div className="contact-info-row">
                <div className="contact-info-icon">
                  <Clock size={18} aria-hidden="true" />
                </div>
                <div>
                  <strong>Hours</strong>
                  <span>{contactHours}</span>
                </div>
              </div>
            </div>

            <div className="contact-info-footer">
              <strong>Follow Us</strong>
              <div className="contact-social-pills">
                <a
                  href="https://www.instagram.com/"
                  target="_blank"
                  rel="noreferrer"
                  className="contact-social-pill"
                >
                  Instagram
                </a>
                <a
                  href="https://www.facebook.com/"
                  target="_blank"
                  rel="noreferrer"
                  className="contact-social-pill"
                >
                  Facebook
                </a>
              </div>
            </div>
          </div>

          <div>
            {sent ? (
              <div className="booking-confirm">
                <CheckCircle2 size={34} className="booking-confirm__icon" />
                <h2>Message Received</h2>
                <p>
                  Thank you, <strong>{name || 'Patient'}</strong>. Our care coordinator
                  will respond to <strong>{email}</strong> shortly.
                </p>
              </div>
            ) : (
              <form className="booking-form booking-form--compact" onSubmit={handleSubmit}>
                <h2 className="subpage-h2" style={{ marginTop: 0, marginBottom: '1rem' }}>
                  Send a Message
                </h2>
                <div className="booking-form__grid">
                  <label>
                    <span>Full Name</span>
                    <input
                      type="text"
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      placeholder="Alex Morgan"
                      required
                    />
                  </label>
                  <label>
                    <span>Email Address</span>
                    <input
                      type="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="alex@example.com"
                      required
                    />
                  </label>
                  <label style={{ gridColumn: '1 / -1' }}>
                    <span>Preferred Location</span>
                    <select value={clinic} onChange={(e) => setClinic(e.target.value)}>
                      {allLocations.map((l) => (
                        <option key={l.slug} value={l.slug}>
                          {l.name} ({l.borough})
                        </option>
                      ))}
                    </select>
                  </label>
                  <div style={{ gridColumn: '1 / -1' }}>
                    <ConditionMultiSelect
                      label="Conditions / Symptoms (Select Multiple)"
                      value={conditions}
                      onChange={setConditions}
                      placeholder="Select conditions (multiple)..."
                    />
                  </div>
                  <label style={{ gridColumn: '1 / -1' }}>
                    <span>How Can We Help?</span>
                    <textarea
                      rows={3}
                      value={message}
                      onChange={(e) => setMessage(e.target.value)}
                      placeholder="Ask about insurance, workers' comp, or scheduling..."
                      required
                      className="subpage-textarea"
                    />
                  </label>
                </div>
                {submitError && (
                  <p className="booking-error" role="alert" style={{ marginTop: '0.75rem' }}>
                    {submitError}
                  </p>
                )}
                <button
                  type="submit"
                  className="btn btn-dark"
                  style={{ marginTop: '1.25rem' }}
                  disabled={submitting}
                >
                  {submitting ? 'Sending...' : 'Send Inquiry'}
                </button>
              </form>
            )}
          </div>
        </div>
      </section>
    </main>
  );
}
