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
            {isPrivacy ? 'Privacy Policy' : 'Terms & Conditions'}
          </h1>
        </div>
      </section>

      <section className="subpage-body surface-ivory">
        <div className="container subpage-legal">
          {isPrivacy ? (
            <div className="legal-policy-content" style={{ display: 'flex', flexDirection: 'column', gap: '0.9rem', width: '100%', lineHeight: 1.75 }}>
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
            <div className="legal-policy-content" style={{ display: 'flex', flexDirection: 'column', gap: '0.9rem', width: '100%', lineHeight: 1.75 }}>
              <p><strong>Last updated:</strong> December 15, 2026</p>
              <p>
                These terms apply when you use <strong>chiropractornyc.co</strong> (&ldquo;Chiropractor NYC&rdquo; or &ldquo;the website&rdquo;). By using the website or sending a form, you agree to them. If you do not agree, please do not use the website.
              </p>

              <h2>What this website does</h2>
              <p>
                Chiropractor NYC is a free directory. It helps people find independent chiropractors, compare them and ask to be connected. It does not provide medical care, employ the chiropractors listed or take part in your treatment.
              </p>

              <h2>Not medical advice</h2>
              <p>
                Everything on the website is general information, not medical, legal or insurance advice. Using the website or sending a form does not create a doctor and patient relationship. Always speak with a licensed professional about your health. In an emergency, call 911.
              </p>

              <h2>Appointment and call requests</h2>
              <p>
                Sending a request does not book an appointment. The clinic confirms the date and time with you. A reply, an open appointment or a certain result can&rsquo;t be guaranteed.
              </p>
              <p>
                By sending a form, you agree that your details are shared with the chiropractor you chose, and that you may be contacted by phone, text message or email about your request. You can ask for this to stop at any time.
              </p>

              <h2>Chiropractors and listings</h2>
              <p>
                Every chiropractor listed is independent and responsible for their own license, care, advice, staff and prices. A listing or its position in a list is not a recommendation. Details can change, so check the license, address and opening hours yourself before you visit. Listings marked &ldquo;Sample&rdquo; are examples and not real clinics.
              </p>

              <h2>Costs and insurance</h2>
              <p>
                Using the directory is free for patients. The clinic charges for its care. Insurance shown on a profile is a guide only. Confirm your coverage and the price with the clinic and your insurer before your visit.
              </p>

              <h2>Google ratings and reviews</h2>
              <p>
                Google ratings and reviews belong to Google and the people who wrote them. They are opinions, can change, and are not checked by Chiropractor NYC. Ratings marked &ldquo;Demo&rdquo; are samples. Google&rsquo;s{' '}
                <a href="https://policies.google.com/terms" target="_blank" rel="noreferrer">
                  Terms of Service
                </a>{' '}
                apply to Google content.
              </p>

              <h2>If you are a chiropractor</h2>
              <p>
                When you apply to be listed, you confirm that your details are true, that you hold a current license in the state where you practice, and that you may share the photos, texts and links you send. You allow the website to show them in your listing. Please report changes quickly. An application or listing can be declined, edited or removed at any time.
              </p>

              <h2>Using the website fairly</h2>
              <p>Please do not:</p>
              <ul>
                <li>Send false details, or details of another person without their permission</li>
                <li>Send spam, harmful code or automated requests</li>
                <li>Copy the directory in bulk, or collect details from it to contact clinics or patients</li>
                <li>Try to break into the website or disturb how it works</li>
              </ul>
              <p>
                You must be at least 18 years old to send a form, or have a parent or guardian send it for you.
              </p>

              <h2>Content of this website</h2>
              <p>
                The texts, design, logo and images of the website may not be copied or republished without permission. Sharing links to its pages is welcome.
              </p>

              <h2>Links to other websites</h2>
              <p>
                Links to Google, clinics and other websites are there to help you. Their content, safety and policies are the responsibility of their owners.
              </p>

              <h2>No guarantees</h2>
              <p>
                The website is offered &ldquo;as is&rdquo; and &ldquo;as available&rdquo;. Care is taken to keep it correct and online, but there is no guarantee that it is always complete, up to date or free of errors.
              </p>

              <h2>Limits of responsibility</h2>
              <p>
                As far as the law allows, Chiropractor NYC and the people who run it are not responsible for the care, advice, actions or prices of any chiropractor, or for losses that come from using the website or relying on its information. Nothing in these terms removes rights that the law does not allow to be removed.
              </p>

              <h2>Law</h2>
              <p>
                The laws of the State of New York apply to these terms, and disputes are handled by the courts located in New York.
              </p>

              <h2>Changes to these terms</h2>
              <p>
                These terms may be updated. The date at the top shows the latest version. If you keep using the website after a change, the new terms apply.
              </p>

              <h2>Contact</h2>
              <p>
                Chiropractor NYC, New York, NY<br />
                Email: <a href="mailto:info@chiropractorsnearme.co">info@chiropractorsnearme.co</a><br />
                See also the <Link to="/privacy">Privacy Policy</Link>.
              </p>
            </div>
          )}
        </div>
      </section>
    </main>
  );
}
