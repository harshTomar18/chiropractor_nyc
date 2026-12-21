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
          <span className="eyebrow eyebrow--dark">Legal</span>
          <h1 className="subpage-title">
            {isPrivacy ? 'Privacy Policy' : 'Terms of Use'}
          </h1>
        </div>
      </section>

      <section className="subpage-body surface-ivory">
        <div className="container subpage-legal">
          {isPrivacy ? (
            <div className="legal-policy-content" style={{ display: 'flex', flexDirection: 'column', gap: '1rem', maxWidth: '72ch', lineHeight: 1.7 }}>
              <p><strong>Last updated:</strong> December 15, 2026</p>
              <p>
                This policy explains what information <strong>chiropractornyc.co</strong> (&ldquo;Chiropractor NYC&rdquo; or &ldquo;the website&rdquo;) collects, why, and what you can do about it. Chiropractor NYC is a free directory that connects people with independent chiropractors. It is not a medical practice.
              </p>

              <h2>Information you give</h2>
              <p>When you send an appointment, call or contact form, the website collects:</p>
              <ul>
                <li>Your full name, phone number, email address and ZIP code</li>
                <li>The reason for your visit or your message, if you choose to add one</li>
                <li>The chiropractor you chose, the page and button you used, and the date and time</li>
              </ul>
              <p>
                Chiropractors who apply to be listed also give their credentials, New York license number, years in practice, clinic name and address, website, Google listing link, areas served, conditions treated, accepted insurance and any notes they add.
              </p>

              <h2>Information collected automatically</h2>
              <ul>
                <li><strong>Call button clicks.</strong> The website counts clicks on phone numbers: which doctor, which page and when. Your name and phone number are not linked to the click.</li>
                <li><strong>Spam protection.</strong> To limit repeated form messages, your internet (IP) address is turned into a scrambled code that is kept for a short time.</li>
                <li><strong>Server records.</strong> Like most websites, the hosting company may keep technical records such as IP address, browser type and pages visited, for security and to keep the website running.</li>
              </ul>

              <h2>How your information is used</h2>
              <ul>
                <li>To connect you with the chiropractor or clinic you asked for</li>
                <li>To contact you by phone, text message or email about your request</li>
                <li>To answer questions and review applications from chiropractors</li>
                <li>To prevent spam and misuse, and to improve the website</li>
              </ul>

              <h2>Who receives it</h2>
              <ul>
                <li>The chiropractor or clinic you asked to be connected with, and their staff</li>
                <li>The people who handle requests for Chiropractor NYC</li>
                <li>Service providers that run the website, such as website hosting and email</li>
                <li>Authorities, if the law requires it</li>
              </ul>
              <p>
                Your personal information is not sold to advertisers or data brokers. After a clinic receives your request, the clinic&rsquo;s own privacy practices apply.
              </p>

              <h2>Health information</h2>
              <p>
                The forms are only for contact requests. Please do not send medical records, test results or a detailed medical history. Chiropractor NYC is not a healthcare provider, so health privacy laws such as HIPAA do not apply to what you send through this website. Share medical details directly with your chiropractor.
              </p>

              <h2>Google and other websites</h2>
              <p>
                Some pages show ratings and reviews from Google. To load them, your browser may contact Google, which then receives your IP address. Google&rsquo;s{' '}
                <a href="https://policies.google.com/privacy" target="_blank" rel="noreferrer">
                  Privacy Policy
                </a>{' '}
                applies. Links to maps, clinics and social media open other websites that have their own policies.
              </p>

              <h2>Cookies and measurement tools</h2>
              <p>
                You can use the website and its forms without an account. The website may use cookies or similar tools from other companies, for example to count visits, measure advertising or offer chat. These companies may receive your IP address, the pages you view and details about your device. You can block or delete cookies in your browser settings, and the forms will still work.
              </p>

              <h2>How long it is kept</h2>
              <p>
                Requests are kept as long as they are needed to connect you, answer questions and keep business records. You can ask for yours to be deleted sooner. A copy may stay in backups for a limited time.
              </p>

              <h2>Security</h2>
              <p>
                Reasonable steps are taken to protect your information, such as limiting who can open requests. No website can promise complete security.
              </p>

              <h2>Your choices</h2>
              <p>
                You can ask to see, correct or delete your information, or ask not to be contacted again. Write to{' '}
                <a href="mailto:info@chiropractorsnearme.co">info@chiropractorsnearme.co</a> from the email address you used in the form, so your request can be matched. If a clinic already has your details, please contact the clinic as well.
              </p>

              <h2>Children</h2>
              <p>
                The website is meant for adults. A parent or guardian should send the request for anyone under 18. If you believe a child sent information, write to the address below and it will be deleted.
              </p>

              <h2>Changes to this policy</h2>
              <p>
                This policy may be updated when the website or the law changes. The date at the top shows the latest version.
              </p>

              <h2>Contact</h2>
              <p>
                Chiropractor NYC, New York, NY<br />
                Email: <a href="mailto:info@chiropractorsnearme.co">info@chiropractorsnearme.co</a>
              </p>
            </div>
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
