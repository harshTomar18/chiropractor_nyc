import { Link, useParams } from 'react-router-dom';
import { ArrowUpRight } from 'lucide-react';
import { useSiteData } from '../../context/SiteDataContext';
import { useBookingModal } from '../../context/BookingContext';
import { usePageSEO } from '../../hooks/usePageSEO';
import { InlineLoader } from '../common/SiteLoader';

export default function DynamicCmsPage() {
  const { slug } = useParams();
  const { page, notFound, loading } = useSiteData();
  const { openBooking } = useBookingModal();

  usePageSEO({
    title: page?.seo?.metaTitle || (page ? `${page.title} | Chiropractor NYC` : 'Page Not Found | Chiropractor NYC'),
    description: page?.seo?.metaDescription || '',
    canonicalPath: `/${slug || ''}`,
  });

  if (loading && (!page || page.slug !== slug)) {
    return (
      <main id="main-content" className="subpage">
        <section className="subpage-hero surface-ivory">
          <div className="container">
            <InlineLoader label="Loading page..." />
          </div>
        </section>
      </main>
    );
  }

  if (notFound || !page || page.slug !== slug) {
    return (
      <main id="main-content" className="subpage">
        <section className="subpage-hero surface-ivory">
          <div className="container">
            <span className="eyebrow eyebrow--dark">404</span>
            <h1 className="subpage-title">Page Not Found</h1>
            <p className="subpage-lead">
              The page you requested does not exist or is currently unpublished.
            </p>
            <div className="subpage-actions">
              <Link to="/" className="btn btn-dark">
                Return Home
              </Link>
            </div>
          </div>
        </section>
      </main>
    );
  }

  return (
    <main id="main-content" className="subpage">
      {(page.sections || [])
        .filter((s) => s.visible !== false)
        .map((sec, idx) => (
          <section
            key={sec._id || sec.sectionKey || idx}
            className={`subpage-body ${sec.surface && sec.surface !== 'custom' ? sec.surface : 'surface-ivory'}`}
            style={sec.backgroundColor ? { backgroundColor: sec.backgroundColor } : undefined}
          >
            <div className="container">
              {sec.eyebrow && <span className="eyebrow eyebrow--dark">{sec.eyebrow}</span>}
              {sec.heading && (
                <h2 className="section-title section-title--dark">
                  {sec.heading}{' '}
                  {sec.headingAccent && <span className="editorial-serif">{sec.headingAccent}</span>}
                </h2>
              )}
              {sec.subheading && <p className="subpage-lead">{sec.subheading}</p>}
              {sec.description && (
                <p style={{ marginTop: '1rem', maxWidth: '68ch', lineHeight: 1.7 }}>
                  {sec.description}
                </p>
              )}
              {sec.richText && (
                <div style={{ marginTop: '1.25rem', lineHeight: 1.75 }}>{sec.richText}</div>
              )}
              {sec.customHtml && (
                <div
                  style={{ marginTop: '1.25rem' }}
                  dangerouslySetInnerHTML={{ __html: sec.customHtml }}
                />
              )}
              {sec.images?.[0]?.url && (
                <div style={{ marginTop: '1.5rem' }}>
                  <img
                    src={sec.images[0].url}
                    alt={sec.images[0].alt || sec.heading || page.title}
                    style={{ maxWidth: '100%', borderRadius: 16 }}
                  />
                </div>
              )}
              {!!sec.buttons?.length && (
                <div className="subpage-actions" style={{ marginTop: '1.5rem' }}>
                  {sec.buttons.map((b, bIdx) =>
                    b.action === 'booking_modal' ? (
                      <button
                        key={bIdx}
                        type="button"
                        className="btn btn-dark"
                        onClick={() => openBooking()}
                      >
                        {b.text} <ArrowUpRight size={15} />
                      </button>
                    ) : (
                      <Link key={bIdx} to={b.url || '/'} className="btn btn-dark">
                        {b.text} <ArrowUpRight size={15} />
                      </Link>
                    )
                  )}
                </div>
              )}
            </div>
          </section>
        ))}
    </main>
  );
}
