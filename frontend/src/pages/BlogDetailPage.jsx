import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  Activity,
  ArrowLeft,
  ArrowRight,
  Calendar,
  CheckCircle2,
  Clock,
  Mail,
  MapPin,
  Send,
  Share2,
  ShieldCheck,
  Sparkles,
  Stethoscope,
  User,
} from 'lucide-react';
import { BLOG_POSTS } from '../data/healthcareData';
import { useBookingModal } from '../context/BookingContext';
import { useSiteData } from '../context/SiteDataContext';
import { usePageSEO } from '../hooks/usePageSEO';
import NotFoundPage from './NotFoundPage';
import './BlogsPage.css';

const INJURY_ICONS = [
  { label: 'Whiplash (Neck Injury)', icon: Activity },
  { label: 'Back & Spinal Injuries', icon: Stethoscope },
  { label: 'Shoulder Injuries', icon: ShieldCheck },
  { label: 'Joint & Knee Pain', icon: Sparkles },
  { label: 'Head & Nerve Injuries', icon: User },
];

export default function BlogDetailPage() {
  const { slug } = useParams();
  const { openBooking } = useBookingModal();
  const siteData = useSiteData();
  const allPosts = siteData?.blogs?.length ? siteData.blogs : BLOG_POSTS;
  const [email, setEmail] = useState('');
  const [subscribed, setSubscribed] = useState(false);
  const [copied, setCopied] = useState(false);

  const post = allPosts.find((p) => p.slug === slug) || null;
  const related = post ? allPosts.filter((p) => p.slug !== post.slug).slice(0, 3) : [];

  usePageSEO({
    title: post ? post.seo?.metaTitle || `${post.title} | Chiropractor NYC` : '404 Page Not Found | Chiropractor NYC',
    description: post ? post.seo?.metaDescription || post.excerpt : '',
    canonicalUrl: post?.seo?.canonicalUrl,
    canonicalPath: post ? `/blogs/${post.slug}` : '',
    robotsIndex: post ? post.seo?.robotsIndex : false,
    robotsFollow: post ? post.seo?.robotsFollow : false,
    ogTitle: post?.seo?.ogTitle,
    ogDescription: post?.seo?.ogDescription,
    ogImage: post?.seo?.ogImage || post?.featuredImage || post?.image,
  });

  if (!post) {
    return (
      <NotFoundPage
        title="Article Not Found"
        message="We couldn't find a blog article matching that URL."
      />
    );
  }

  const handleShare = () => {
    navigator.clipboard?.writeText(window.location.href);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <main id="main-content" className="blog-page surface-ivory">
      <div className="container">
        <Link to="/blogs" className="subpage-back">
          <ArrowLeft size={16} /> Back to All Blogs
        </Link>

        <div className="blog-layout">
          {/* LEFT ARTICLE COLUMN */}
          <article className="blog-article">
            <span className="blog-card__cat">{post.category}</span>
            <h1 className="blog-article__title">{post.title}</h1>

            <div className="blog-article__meta-bar">
              <div className="blog-article__meta">
                <span>
                  <Calendar size={14} aria-hidden="true" />{' '}
                  {post.date || (post.publishedAt ? new Date(post.publishedAt).toLocaleDateString() : '')}
                </span>
                <span>
                  <User size={14} aria-hidden="true" /> By {post.author || post.authorName || 'Chiropractor NYC'}
                </span>
                <span>
                  <Clock size={14} aria-hidden="true" /> {post.readTime}
                </span>
              </div>

              <div className="blog-article__actions">
                <Link
                  to={`/assistant?blog=${post.slug}`}
                  className="blog-share-btn blog-share-btn--ai"
                >
                  <Sparkles size={14} aria-hidden="true" />
                  <span>Ask AI Summary</span>
                </Link>
                <button
                  type="button"
                  className="blog-share-btn"
                  onClick={handleShare}
                >
                  <Share2 size={14} aria-hidden="true" />
                  <span>{copied ? 'Link Copied' : 'Share'}</span>
                </button>
              </div>
            </div>

            {(post.featuredImage || post.image) && (
              <div className="blog-article__hero-img-wrap">
                <img
                  src={post.featuredImage || post.image}
                  alt={post.imageAlt || post.title}
                  className="blog-article__hero-img"
                />
              </div>
            )}

            <p className="blog-article__lead">{post.intro || post.excerpt}</p>
            {post.content && (
              <div
                className="blog-article__section"
                dangerouslySetInnerHTML={{ __html: post.content }}
              />
            )}

            {Array.isArray(post.conditions) && post.conditions.length > 0 && (
              <section className="blog-article__section">
                <h2 className="blog-widget__title blog-widget__title--lg">
                  {post.conditionsHeading || 'Common Conditions Evaluated'}
                </h2>
                {post.conditionsIntro && (
                  <p className="blog-article__p">{post.conditionsIntro}</p>
                )}

                <div className="blog-injury-grid">
                  {post.conditions.map((cond, idx) => {
                    const Icon = INJURY_ICONS[idx % INJURY_ICONS.length].icon;
                    return (
                      <div key={cond} className="blog-injury-box">
                        <div className="blog-injury-box__icon">
                          <Icon size={20} aria-hidden="true" />
                        </div>
                        <span>{cond}</span>
                      </div>
                    );
                  })}
                </div>
              </section>
            )}

            {Array.isArray(post.highlights) && post.highlights.length > 0 && (
              <section className="blog-article__section">
                <h2 className="blog-widget__title blog-widget__title--lg">
                  {post.benefitsHeading || 'Benefits of Early Specialist Evaluation'}
                </h2>
                <ul className="blog-benefits-list">
                  {post.highlights.map((h) => (
                    <li key={h}>
                      <CheckCircle2 size={17} aria-hidden="true" />
                      <span>{h}</span>
                    </li>
                  ))}
                </ul>
              </section>
            )}

            <div className="blog-cta-banner">
              <div className="blog-cta-banner__icon">
                <ShieldCheck size={24} aria-hidden="true" />
              </div>
              <div className="blog-cta-banner__copy">
                <h3>{post.ctaHeading || 'Find the Right Chiropractor for Your Needs'}</h3>
                <p>
                  {post.ctaDescription ||
                    'Compare licensed NYC chiropractors, check accepted insurance, and request an appointment through our directory.'}
                </p>
              </div>
              <Link
                to={post.ctaButtonUrl || '/doctors'}
                className="btn btn-dark"
              >
                {post.ctaButtonText || 'Find a Specialist'}
              </Link>
            </div>
          </article>

          {/* RIGHT SIDEBAR */}
          <aside className="blog-sidebar" aria-label="Article Sidebar">
            <div className="blog-find-card">
              <div className="blog-find-card__head">
                <div className="blog-find-card__pin">
                  <MapPin size={20} aria-hidden="true" />
                </div>
                <div>
                  <h3>Find a Specialist Near You</h3>
                  <p>
                    Connect with NYC chiropractors, orthopedists &amp; pain doctors who
                    accept Workers’ Comp, No-Fault, and PPO plans.
                  </p>
                </div>
              </div>
              <Link to="/doctors" className="btn btn-dark blog-find-card__btn">
                Find a Doctor Now <ArrowRight size={15} />
              </Link>
            </div>

            <div className="blog-widget">
              <h3 className="blog-widget__title">Related Posts</h3>
              <div className="blog-popular-list">
                {related.map((item) => (
                  <Link
                    key={item.slug}
                    to={`/blogs/${item.slug}`}
                    className="blog-popular-item"
                  >
                    <img src={item.featuredImage || item.image} alt="" className="blog-popular-item__img" />
                    <div>
                      <strong>{item.title}</strong>
                      <span>
                        <Calendar size={11} aria-hidden="true" />{' '}
                        {item.date ||
                          (item.publishedAt
                            ? new Date(item.publishedAt).toLocaleDateString('en-US', {
                                month: 'short',
                                day: '2-digit',
                                year: 'numeric',
                              })
                            : '')}
                      </span>
                    </div>
                  </Link>
                ))}
              </div>
            </div>

            <div className="blog-subscribe-card">
              <div className="blog-subscribe-card__icon">
                <Mail size={20} aria-hidden="true" />
              </div>
              <h3>Get Recovery Tips in Your Inbox</h3>
              <p>
                Subscribe for clinical injury guides, recovery advice, and NYC clinic
                updates.
              </p>

              {subscribed ? (
                <div className="blog-subscribe-done">
                  <CheckCircle2 size={16} /> Subscribed!
                </div>
              ) : (
                <form
                  className="blog-subscribe-form blog-subscribe-form--col"
                  onSubmit={(e) => {
                    e.preventDefault();
                    if (email.trim()) setSubscribed(true);
                  }}
                >
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="Enter your email address"
                    aria-label="Email address"
                  />
                  <button type="submit" className="btn btn-primary blog-subscribe-btn">
                    <Send size={13} /> Subscribe
                  </button>
                </form>
              )}
            </div>
          </aside>
        </div>
      </div>
    </main>
  );
}
