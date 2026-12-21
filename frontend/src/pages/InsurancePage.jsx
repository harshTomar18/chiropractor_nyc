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
    title: 'Check Accepted Plans',
    body: 'Browse chiropractors in our directory and review the insurance plans listed on each provider profile.',
  },
  {
    step: '02',
    title: 'Confirm With Clinic & Insurer',
    body: 'Contact the clinic or submit an appointment request to confirm your specific plan coverage, copay, and referral rules before your visit.',
  },
  {
    step: '03',
    title: 'In-Person Evaluation',
    body: 'Visit your selected chiropractor for an evaluation and follow the care plan they recommend.',
  },
];

const INSURANCE_CARRIERS = [
  {
    name: 'Aetna',
    desc: 'Explore Aetna health insurance plans and learn about chiropractic care benefits, provider availability, and coverage options.',
  },
  {
    name: 'Anthem Blue Cross Blue Shield',
    desc: 'Discover chiropractic care options associated with Anthem Blue Cross Blue Shield plans and explore provider participation and benefit details.',
  },
  {
    name: 'Empire BlueCross BlueShield',
    desc: 'Learn about chiropractic care options under Empire BlueCross BlueShield plans, including provider networks and available benefit information.',
  },
  {
    name: 'UnitedHealthcare',
    desc: 'Explore UnitedHealthcare plan options and find information about chiropractic services, participating providers, and coverage benefits.',
  },
  {
    name: 'Oxford Health Plans',
    desc: 'Discover Oxford Health Plans and explore chiropractic provider options, network participation, and plan-specific benefit information.',
  },
  {
    name: 'Cigna Healthcare',
    desc: 'Learn about Cigna Healthcare plans and explore available information on chiropractic services, provider networks, and coverage options.',
  },
  {
    name: 'EmblemHealth',
    desc: 'Explore EmblemHealth plans and discover chiropractic care options, participating providers, and plan-specific coverage details.',
  },
  {
    name: 'GHI',
    desc: 'Find information about GHI health coverage and explore chiropractic provider options, network details, and available benefits.',
  },
  {
    name: 'HIP',
    desc: 'Explore HIP health plan options and learn about chiropractic care benefits, provider participation, and coverage information.',
  },
  {
    name: 'Healthfirst',
    desc: 'Discover Healthfirst health plans and explore chiropractic care options, participating providers, and plan-specific benefit information.',
  },
  {
    name: 'Fidelis Care',
    desc: 'Explore Fidelis Care plans and learn more about chiropractic services, provider availability, and coverage options.',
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
            <Link to="/doctors" className="btn btn-dark">
              Find a Specialist <ArrowUpRight size={16} />
            </Link>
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
          <span className="eyebrow eyebrow--dark">Health Insurance Directory</span>
          <h2 className="subpage-h2">Popular Insurance Plans for Chiropractic Care in NY</h2>
          <div className="subpage-grid-3" style={{ marginTop: '1.25rem' }}>
            {INSURANCE_CARRIERS.map((carrier) => (
              <article key={carrier.name} className="subpage-dark-card">
                <div className="subpage-card-head">
                  <div className="subpage-icon-box">
                    <ShieldCheck size={18} />
                  </div>
                  <span className="subpage-tag">Insurance Plan</span>
                </div>
                <h3 className="subpage-card-title">{carrier.name}</h3>
                <p className="subpage-dark-card__bio">{carrier.desc}</p>
                <div style={{ marginTop: '1rem' }}>
                  <Link
                    to={`/doctors?q=${encodeURIComponent(carrier.name)}`}
                    className="btn btn-outline-dark"
                    style={{ padding: '0.45rem 0.9rem', fontSize: '0.8rem' }}
                  >
                    Find Providers <ArrowUpRight size={14} />
                  </Link>
                </div>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section className="subpage-body surface-sage">
        <div className="container">
          <span className="eyebrow eyebrow--dark">Streamlined Process</span>
          <h2 className="subpage-h2">How Insurance &amp; Directory Verification Works</h2>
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
