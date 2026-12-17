import { Link } from 'react-router-dom';
import {
  ArrowLeft,
  ArrowUpRight,
  Briefcase,
  Car,
  CreditCard,
  FileText,
  ShieldCheck,
} from 'lucide-react';
import { useBookingModal } from '../context/BookingContext';
import { useSiteData } from '../context/SiteDataContext';
import './SubPages.css';

const COVERAGE_CARDS = [
  {
    icon: Briefcase,
    title: 'Workers’ Compensation',
    tag: 'NY State Compliant',
    desc: 'Authorized musculoskeletal care for workplace slip-and-falls, heavy-lifting strains, and repetitive-motion injuries with zero out-of-pocket surprises.',
  },
  {
    icon: Car,
    title: 'No-Fault / Auto Injury (PIP)',
    tag: 'Direct Carrier Billing',
    desc: 'Comprehensive whiplash, cervical spine, and orthopedic recovery following motor vehicle accidents, billed directly to your no-fault carrier.',
  },
  {
    icon: ShieldCheck,
    title: 'Major PPO Insurance',
    tag: 'Pre-Visit Verification',
    desc: 'Out-of-network and PPO chiropractic & physical therapy benefit verification handled by our intake coordinators prior to your appointment.',
  },
  {
    icon: CreditCard,
    title: 'HSA, FSA & Transparent Self-Pay',
    tag: 'Clear Pricing',
    desc: 'Use pre-tax HSA/FSA cards or clear flat-rate clinical packages for spinal decompression, shockwave therapy, and sports recovery.',
  },
];

const COMP_STEPS = [
  {
    step: '01',
    title: 'Pre-Visit Benefit Check',
    body: 'Share your claim number, carrier, or PPO card when booking. We verify eligibility before you arrive.',
  },
  {
    step: '02',
    title: 'Orthopedic & Spine Evaluation',
    body: 'Receive a 45-minute diagnostic exam with clear, state-compliant clinical documentation and work-status notes.',
  },
  {
    step: '03',
    title: 'Direct Billing & Coordination',
    body: 'Our administrative desk coordinates directly with adjusters, attorneys, and case managers so you focus on recovery.',
  },
];

export default function InsurancePage() {
  const { openBooking } = useBookingModal();
  const siteData = useSiteData();
  const hero = siteData?.page?.slug === 'insurance' ? siteData.page.sections?.[0] || {} : {};

  return (
    <main id="main-content" className="subpage">
      <section className="subpage-hero surface-ivory">
        <div className="container">
          <Link to="/" className="subpage-back">
            <ArrowLeft size={16} /> Back to Home
          </Link>
          <span className="eyebrow eyebrow--dark">{hero.eyebrow || 'Insurance & Workers’ Comp'}</span>
          <h1 className="subpage-title">{hero.heading || 'Coverage, Workers’ Comp & No-Fault Care'}</h1>
          <p className="subpage-lead">
            {hero.description ||
              'Seamless benefit verification, state-compliant work-injury documentation, and direct carrier billing across all New York clinics.'}
          </p>
          <div className="subpage-actions">
            <button type="button" className="btn btn-dark" onClick={() => openBooking()}>
              Verify &amp; Book Visit <ArrowUpRight size={16} />
            </button>
            <Link to="/contact" className="btn btn-outline-dark">
              Contact Billing Desk
            </Link>
          </div>
        </div>
      </section>

      <section className="subpage-body surface-sage">
        <div className="container">
          <span className="eyebrow eyebrow--dark">Accepted Plans</span>
          <h2 className="subpage-h2">Coverage &amp; Billing Options</h2>
          <div className="subpage-grid-2">
            {COVERAGE_CARDS.map((card) => {
              const Icon = card.icon;
              return (
                <article key={card.title} className="subpage-dark-card">
                  <div className="subpage-card-head">
                    <div className="subpage-icon-box">
                      <Icon size={18} />
                    </div>
                    <span className="subpage-tag">{card.tag}</span>
                  </div>
                  <h3 className="subpage-card-title">{card.title}</h3>
                  <p className="subpage-dark-card__bio">{card.desc}</p>
                </article>
              );
            })}
          </div>
        </div>
      </section>

      <section className="subpage-body surface-ivory">
        <div className="container">
          <span className="eyebrow eyebrow--dark">Streamlined Process</span>
          <h2 className="subpage-h2">How Workers’ Comp &amp; Insurance Billing Works</h2>
          <div className="subpage-grid-3">
            {COMP_STEPS.map((item) => (
              <div key={item.step} className="subpage-step-card">
                <div className="subpage-step-head">
                  <span className="subpage-step-num">{item.step}</span>
                  <FileText size={16} />
                </div>
                <h3>{item.title}</h3>
                <p>{item.body}</p>
              </div>
            ))}
          </div>
        </div>
      </section>
    </main>
  );
}
