import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Activity,
  ArrowLeft,
  ArrowRight,
  Calendar,
  CheckCircle2,
  Clock,
  FileText,
  HeartPulse,
  Mail,
  Search,
  Send,
  ShieldCheck,
  Sparkles,
  Stethoscope,
} from 'lucide-react';
import { BLOG_POSTS } from '../data/healthcareData';
import { useSiteData } from '../context/SiteDataContext';
import './BlogsPage.css';

const CATEGORY_ICONS = {
  'Injury Care': Activity,
  'Treatment & Recovery': HeartPulse,
  'Insurance & Claims': ShieldCheck,
  'Doctor Insights': Stethoscope,
};

export default function BlogsPage() {
  const siteData = useSiteData();
  const allPosts = siteData?.blogs?.length ? siteData.blogs : BLOG_POSTS;
  const hero = siteData?.page?.slug === 'blogs' ? siteData.page.sections?.[0] || {} : {};
  const [selectedCategory, setSelectedCategory] = useState('All');
  const [searchQuery, setSearchQuery] = useState('');
  const [email, setEmail] = useState('');
  const [subscribed, setSubscribed] = useState(false);

  const categoryCounts = useMemo(() => {
    const map = {};
    allPosts.forEach((p) => {
      map[p.category] = (map[p.category] || 0) + 1;
    });
    return map;
  }, [allPosts]);

  const categories = ['All', ...Object.keys(categoryCounts)];

  const filteredPosts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return allPosts.filter((post) => {
      const matchCat =
        selectedCategory === 'All' || post.category === selectedCategory;
      const matchQ =
        !q ||
        post.title.toLowerCase().includes(q) ||
        post.excerpt.toLowerCase().includes(q) ||
        post.category.toLowerCase().includes(q);
      return matchCat && matchQ;
    });
  }, [selectedCategory, searchQuery, allPosts]);

  const popularPosts = useMemo(() => {
    return [...allPosts]
      .sort(
        (a, b) =>
          new Date(b.publishedAt || b.createdAt || b.date || 0).getTime() -
          new Date(a.publishedAt || a.createdAt || a.date || 0).getTime()
      )
      .slice(0, 3);
  }, [allPosts]);

  return (
    <main id="main-content" className="blog-page surface-ivory">
      <div className="container">
        <Link to="/" className="subpage-back">
          <ArrowLeft size={16} /> Back to Home
        </Link>

        <div className="blog-layout">
          {/* LEFT MAIN COLUMN */}
          <div className="blog-main">
            <header className="blog-heading-row">
              <h1 className="blog-page-title">{hero.heading || 'Explore Our Blogs'}</h1>
            </header>

            <div className="blog-filter-pills" role="tablist" aria-label="Blog Categories">
              {categories.map((cat) => {
                const count =
                  cat === 'All' ? allPosts.length : categoryCounts[cat] || 0;
                const active = selectedCategory === cat;
                return (
                  <button
                    key={cat}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    className={`blog-pill ${active ? 'is-active' : ''}`}
                    onClick={() => setSelectedCategory(cat)}
                  >
                    {cat === 'All' ? `All Blogs (${count})` : `${cat} (${count})`}
                  </button>
                );
              })}
            </div>

            <div className="blog-grid">
              {filteredPosts.map((post) => (
                <article key={post.slug} className="blog-card">
                  <Link to={`/blogs/${post.slug}`} className="blog-card__thumb-wrap">
                    <img
                      src={post.featuredImage || post.image}
                      alt={post.imageAlt || post.title}
                      className="blog-card__thumb"
                      loading="lazy"
                    />
                  </Link>

                  <div className="blog-card__body">
                    <span className="blog-card__cat">{post.category}</span>
                    <div className="blog-card__meta">
                      <span>
                        <Calendar size={12} aria-hidden="true" /> {post.date}
                      </span>
                      <span>
                        <Clock size={12} aria-hidden="true" /> {post.readTime}
                      </span>
                    </div>

                    <h2 className="blog-card__title">
                      <Link to={`/blogs/${post.slug}`}>{post.title}</Link>
                    </h2>

                    <p className="blog-card__excerpt">{post.excerpt}</p>

                    <div className="blog-card__footer">
                      <Link to={`/blogs/${post.slug}`} className="blog-card__read">
                        Read More <ArrowRight size={14} />
                      </Link>
                      <Link
                        to={`/assistant?blog=${post.slug}`}
                        className="blog-card__ai-btn"
                        aria-label={`Ask AI to summarize ${post.title}`}
                      >
                        <Sparkles size={13} aria-hidden="true" />
                        <span>Ask AI</span>
                      </Link>
                    </div>
                  </div>
                </article>
              ))}

              {filteredPosts.length === 0 && (
                <div className="blog-empty">
                  <p>No articles match your search.</p>
                  <button
                    type="button"
                    className="btn btn-outline-dark"
                    onClick={() => {
                      setSearchQuery('');
                      setSelectedCategory('All');
                    }}
                  >
                    Show All Blogs
                  </button>
                </div>
              )}
            </div>

            <div className="blog-pagination" aria-label="Pagination">
              <button type="button" className="blog-page-btn" disabled>
                &larr; Previous
              </button>
              <button type="button" className="blog-page-btn is-active">
                1
              </button>
              <button type="button" className="blog-page-btn" disabled>
                Next &rarr;
              </button>
            </div>
          </div>

          {/* RIGHT SIDEBAR */}
          <aside className="blog-sidebar" aria-label="Blog Sidebar">
            {/* Search Widget */}
            <form
              className="blog-search-box"
              onSubmit={(e) => e.preventDefault()}
              role="search"
            >
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search blog posts..."
                aria-label="Search blog posts"
              />
              <button type="submit" aria-label="Search">
                <Search size={16} />
              </button>
            </form>

            {/* Popular Posts */}
            <div className="blog-widget">
              <h3 className="blog-widget__title">Popular Posts</h3>
              <div className="blog-popular-list">
                {popularPosts.map((post) => (
                  <Link
                    key={post.slug}
                    to={`/blogs/${post.slug}`}
                    className="blog-popular-item"
                  >
                    <img src={post.featuredImage || post.image} alt="" className="blog-popular-item__img" />
                    <div>
                      <strong>{post.title}</strong>
                      <span>
                        <Calendar size={11} aria-hidden="true" />{' '}
                        {post.date ||
                          (post.publishedAt
                            ? new Date(post.publishedAt).toLocaleDateString('en-US', {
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

            {/* Subscribe Dark Card */}
            <div className="blog-subscribe-card">
              <div className="blog-subscribe-card__icon">
                <Mail size={20} aria-hidden="true" />
              </div>
              <h3>Subscribe to Our Blog</h3>
              <p>
                Get the latest spine care tips, recovery advice, and NYC clinic updates in
                your inbox.
              </p>

              {subscribed ? (
                <div className="blog-subscribe-done">
                  <CheckCircle2 size={16} /> Subscribed! Check your inbox soon.
                </div>
              ) : (
                <form
                  className="blog-subscribe-form"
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
                    aria-label="Email address for blog subscription"
                  />
                  <button type="submit" className="btn btn-primary blog-subscribe-btn">
                    <Send size={13} /> Subscribe
                  </button>
                </form>
              )}
            </div>

            {/* Categories List */}
            <div className="blog-widget">
              <h3 className="blog-widget__title">Blog Categories</h3>
              <div className="blog-cat-list">
                {Object.entries(categoryCounts).map(([cat, count]) => {
                  const Icon = CATEGORY_ICONS[cat] || FileText;
                  const active = selectedCategory === cat;
                  return (
                    <button
                      key={cat}
                      type="button"
                      className={`blog-cat-item ${active ? 'is-active' : ''}`}
                      onClick={() => setSelectedCategory(cat)}
                    >
                      <span className="blog-cat-item__left">
                        <Icon size={15} aria-hidden="true" />
                        <span>{cat}</span>
                      </span>
                      <span className="blog-cat-item__count">({count})</span>
                    </button>
                  );
                })}
              </div>
            </div>
          </aside>
        </div>
      </div>
    </main>
  );
}
