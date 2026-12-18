import { Link } from 'react-router-dom';
import { ArrowLeft, ArrowUpRight, Search } from 'lucide-react';
import { usePageSEO } from '../hooks/usePageSEO';
import './SubPages.css';

export default function NotFoundPage({
  title = 'Page Not Found',
  message = 'The page you requested does not exist or may have been moved.',
}) {
  usePageSEO({
    title: '404 Page Not Found | Chiropractor NYC',
    description: 'The requested page could not be found on Chiropractor NYC.',
    robotsIndex: false,
    robotsFollow: false,
  });

  return (
    <main id="main-content" className="subpage">
      <section className="subpage-hero surface-ivory" style={{ paddingBlock: '6.5rem 5rem' }}>
        <div className="container" style={{ maxWidth: 680 }}>
          <span className="eyebrow eyebrow--dark">Error 404</span>
          <h1 className="subpage-title" style={{ marginTop: '0.65rem' }}>
            {title}
          </h1>
          <p className="subpage-lead" style={{ marginTop: '0.9rem' }}>
            {message}
          </p>
          <div className="subpage-actions" style={{ display: 'flex', flexWrap: 'wrap', gap: '0.75rem', marginTop: '1.75rem' }}>
            <Link to="/" className="btn btn-dark">
              <ArrowLeft size={15} /> Return Home
            </Link>
            <Link to="/doctors" className="btn btn-outline-dark">
              <Search size={15} /> Find Doctors
            </Link>
            <Link to="/locations" className="btn btn-outline-dark">
              NYC Locations <ArrowUpRight size={15} />
            </Link>
          </div>
        </div>
      </section>
    </main>
  );
}
