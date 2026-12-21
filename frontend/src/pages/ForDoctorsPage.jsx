import { useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, CheckCircle2, Sparkles, Stethoscope, Users } from 'lucide-react';
import './SubPages.css';

const BENEFITS = [
  {
    icon: Users,
    title: 'High-Intent Patient Referrals',
    desc: 'Connect with NYC patients actively seeking spine care, pain management, sports rehabilitation, and workers’ compensation specialists.',
  },
  {
    icon: Sparkles,
    title: 'AI Triage & Smart Scheduling',
    desc: 'Our Gemini-powered intake routes patients to your exact specialty and clinic borough before they arrive.',
  },
  {
    icon: Stethoscope,
    title: 'Streamlined Comp & PPO Admin',
    desc: 'Focus on clinical outcomes while our central network team supports insurance verification and documentation workflows.',
  },
];

export default function ForDoctorsPage() {
  const [submitted, setSubmitted] = useState(false);
  const [name, setName] = useState('');
  const [specialty, setSpecialty] = useState('Spine Care');
  const [borough, setBorough] = useState('Manhattan');
  const [email, setEmail] = useState('');

  return (
    <main id="main-content" className="subpage">
      <section className="subpage-hero surface-ivory">
        <div className="container">
          <Link to="/" className="subpage-back">
            <ArrowLeft size={16} /> Back to Home
          </Link>
          <span className="eyebrow eyebrow--dark">Provider Network</span>
          <h1 className="subpage-title">For Doctors &amp; Chiropractor NYC Specialists</h1>
          <p className="subpage-lead">
            Join New York’s modern network of board-certified chiropractors, orthopedic
            specialists, pain physicians, and physical therapists.
          </p>
        </div>
      </section>

      <section className="subpage-body surface-sage">
        <div className="container">
          <div className="subpage-grid-3">
            {BENEFITS.map((b) => {
              const Icon = b.icon;
              return (
                <article key={b.title} className="subpage-dark-card">
                  <div className="subpage-icon-box">
                    <Icon size={18} />
                  </div>
                  <h2 className="subpage-card-title">{b.title}</h2>
                  <p className="subpage-dark-card__bio">{b.desc}</p>
                </article>
              );
            })}
          </div>
        </div>
      </section>

      <section className="subpage-body surface-ivory">
        <div className="container" style={{ maxWidth: 760 }}>
          <span className="eyebrow eyebrow--dark">Network Application</span>
          <h2 className="subpage-h2">Request Provider Onboarding</h2>

          {submitted ? (
            <div className="booking-confirm">
              <CheckCircle2 size={34} className="booking-confirm__icon" />
              <h2>Application Received</h2>
              <p>
                Thank you, <strong>{name || 'Doctor'}</strong>. Your directory listing
                request for {specialty} in {borough} has been received, and we will follow
                up at <strong>{email}</strong>.
              </p>
            </div>
          ) : (
            <form
              className="booking-form"
              onSubmit={(e) => {
                e.preventDefault();
                setSubmitted(true);
              }}
            >
              <div className="booking-form__grid">
                <label>
                  <span>Doctor / Practice Name</span>
                  <input
                    type="text"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Dr. Jordan Patel, DC"
                    required
                  />
                </label>
                <label>
                  <span>Primary Specialty</span>
                  <select value={specialty} onChange={(e) => setSpecialty(e.target.value)}>
                    <option>Spine Care</option>
                    <option>Pain Management</option>
                    <option>Orthopedic / Sports Medicine</option>
                    <option>Physical Therapy</option>
                  </select>
                </label>
                <label>
                  <span>NYC Metro Borough</span>
                  <select value={borough} onChange={(e) => setBorough(e.target.value)}>
                    <option>Manhattan</option>
                    <option>Brooklyn</option>
                    <option>Queens</option>
                    <option>Bronx</option>
                    <option>Staten Island</option>
                    <option>Westchester</option>
                  </select>
                </label>
                <label>
                  <span>Work Email</span>
                  <input
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="doctor@practice.com"
                    required
                  />
                </label>
              </div>
              <button type="submit" className="btn btn-dark" style={{ marginTop: '1.5rem' }}>
                Submit Network Inquiry
              </button>
            </form>
          )}
        </div>
      </section>
    </main>
  );
}
