import { Link } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import './SubPages.css';

export default function LegalPage({ type = 'privacy' }) {
  const isPrivacy = type === 'privacy';

  return (
    <main id="main-content" className="subpage">
      <section className="subpage-hero surface-ivory">
        <div className="container">
          <Link to="/" className="subpage-back">
            <ArrowLeft size={16} /> Back to Home
          </Link>
          <span className="eyebrow eyebrow--dark">Legal &amp; Compliance</span>
          <h1 className="subpage-title">
            {isPrivacy ? 'Privacy Policy & HIPAA Notice' : 'Terms of Care'}
          </h1>
        </div>
      </section>

      <section className="subpage-body surface-ivory">
        <div className="container subpage-legal">
          {isPrivacy ? (
            <>
              <p>
                Chiropractor NYC maintains strict administrative, technical, and physical
                safeguards in compliance with HIPAA regulations to protect your Protected
                Health Information (PHI).
              </p>
              <p>
                Information submitted via our appointment scheduling or clinical intake
                tools is used exclusively for coordinating musculoskeletal evaluation and
                treatment across our Manhattan and Brooklyn clinics.
              </p>
            </>
          ) : (
            <>
              <p>
                Interactive 3D anatomical visualizations on Chiropractor NYC are provided
                for patient education and clinical orientation and do not replace an
                in-person orthopedic or neurological examination.
              </p>
              <p>
                All diagnostic and treatment protocols are determined individually by a
                licensed New York State Doctor of Chiropractic or Physical Therapist.
              </p>
            </>
          )}
        </div>
      </section>
    </main>
  );
}
