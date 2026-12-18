import { useEffect, useRef, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  ArrowLeft,
  ArrowUpRight,
  Calendar,
  ExternalLink,
  Globe,
  Loader2,
  MapPin,
  Phone,
  RotateCcw,
  Send,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  Star,
} from 'lucide-react';
import ExternalInquiryModal from '../components/booking/ExternalInquiryModal';
import GoogleGIcon from '../components/common/GoogleGIcon';
import { BLOG_POSTS, LOCATIONS } from '../data/healthcareData';
import { hybridChatWithGemini } from '../services/geminiTriage';
import { useBookingModal } from '../context/BookingContext';
import { useSiteData } from '../context/SiteDataContext';
import { clearAiConversation, fetchAiConversation } from '../services/api';
import './AssistantPage.css';

const STARTER_QUESTIONS = [
  'What causes lower back stiffness after sitting at a desk?',
  'Which NYC clinics are open on Saturdays?',
  'Can chiropractic care help with tech-neck and tension headaches?',
  'Recommend a specialist for knee pain near Midtown',
];

const INITIAL_MESSAGE = {
  id: 'welcome',
  role: 'model',
  text: 'Hello! I am the Chiropractor NYC AI Care Assistant. Ask me about your symptoms, our four Manhattan and Brooklyn clinics, hours, or which board-certified specialist fits your needs.',
  doctors: [],
};

export default function AssistantPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const { openBooking } = useBookingModal();
  const siteData = useSiteData();
  const allLocations = siteData?.locations?.length ? siteData.locations : LOCATIONS;
  const allBlogs = siteData?.blogs?.length ? siteData.blogs : BLOG_POSTS;
  const settings = siteData?.settings;

  const initialQuery = searchParams.get('q') || '';
  const initialBlogSlug = searchParams.get('blog') || '';
  const initialLocation = searchParams.get('location') || 'all';

  const [preferredLocation, setPreferredLocation] = useState(initialLocation);
  const [conversationId, setConversationId] = useState(() => {
    if (typeof window === 'undefined') return '';
    return window.localStorage.getItem('chiro_ai_conv_id') || '';
  });
  const [messages, setMessages] = useState(() => [
    {
      ...INITIAL_MESSAGE,
      text: settings?.aiWelcomeMessage || INITIAL_MESSAGE.text,
    },
  ]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [streamingText, setStreamingText] = useState('');
  const [externalInquiryTarget, setExternalInquiryTarget] = useState(null);

  const threadEndRef = useRef(null);
  const didRunInitialRef = useRef(false);

  // Restore saved session conversation on load (if no deep-link query)
  useEffect(() => {
    if (initialQuery || initialBlogSlug || !conversationId) return;
    fetchAiConversation(conversationId)
      .then((res) => {
        const saved = res?.conversation?.messages;
        if (Array.isArray(saved) && saved.length > 0) {
          setMessages([
            {
              ...INITIAL_MESSAGE,
              text: settings?.aiWelcomeMessage || INITIAL_MESSAGE.text,
            },
            ...saved.map((m, idx) => ({
              id: `restored-${idx}`,
              role: m.role,
              text: m.text,
              sources: m.sources || [],
            })),
          ]);
        }
      })
      .catch(() => {});
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const sendMessage = async (textToSend, locOverride, blogPost = null) => {
    const trimmed = (textToSend ?? input).trim();
    if (!trimmed || loading) return;

    const userMsg = {
      id: `user-${Date.now()}`,
      role: 'user',
      text: trimmed,
    };

    const nextHistory = [...messages, userMsg];
    setMessages(nextHistory);
    setInput('');
    setStreamingText('');
    setLoading(true);

    try {
      const response = await hybridChatWithGemini({
        history: nextHistory.filter((m) => m.id !== 'welcome'),
        preferredLocation: locOverride ?? preferredLocation,
        blogPost,
        conversationId,
        onChunk: (partial) => setStreamingText(partial),
        catalog: {
          doctors: siteData?.doctors,
          locations: allLocations,
          specialties: siteData?.specialties,
          conditions: siteData?.conditions,
          faqs: siteData?.faqs,
          insurance: siteData?.insurance,
          settings: siteData?.settings,
          blogs: allBlogs,
          customSystemPrompt: settings?.aiSystemPrompt,
        },
      });

      if (response.conversationId && response.conversationId !== conversationId) {
        setConversationId(response.conversationId);
        if (typeof window !== 'undefined') {
          window.localStorage.setItem('chiro_ai_conv_id', response.conversationId);
        }
      }

      const resolvedClinics = (response.recommendedLocationSlugs || [])
        .map((slug) => allLocations.find((l) => l.slug === slug))
        .filter(Boolean);

      setMessages((prev) => [
        ...prev,
        {
          id: `bot-${Date.now()}`,
          role: 'model',
          text: response.reply,
          internalDoctors: response.internalDoctors || response.doctors || [],
          externalDoctors: response.externalDoctors || [],
          clinics: resolvedClinics.length ? resolvedClinics : response.clinics || [],
          links: response.links || [],
          sources: response.sources || [],
          searchParams: response.searchParams || {},
          suggestedQuestions: response.suggestedQuestions || [],
        },
      ]);
    } finally {
      setStreamingText('');
      setLoading(false);
    }
  };

  useEffect(() => {
    if (initialBlogSlug && !didRunInitialRef.current) {
      const matchedPost = allBlogs.find((p) => p.slug === initialBlogSlug);
      if (matchedPost) {
        didRunInitialRef.current = true;
        sendMessage(`Summarize this article in short: "${matchedPost.title}"`, initialLocation, matchedPost);
        setSearchParams({}, { replace: true });
        return;
      }
    }
    if (initialQuery && !didRunInitialRef.current) {
      didRunInitialRef.current = true;
      sendMessage(initialQuery, initialLocation);
      setSearchParams({}, { replace: true });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [initialQuery, initialBlogSlug]);

  useEffect(() => {
    threadEndRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  }, [messages, loading]);

  const handleReset = () => {
    if (conversationId) {
      clearAiConversation(conversationId).catch(() => {});
      if (typeof window !== 'undefined') {
        window.localStorage.removeItem('chiro_ai_conv_id');
      }
      setConversationId('');
    }
    setMessages([
      {
        ...INITIAL_MESSAGE,
        text: settings?.aiWelcomeMessage || INITIAL_MESSAGE.text,
      },
    ]);
    setInput('');
  };

  return (
    <main id="main-content" className="assistant-page surface-ivory">
      <div className="container assistant-layout">
        <div className="assistant-topbar">
          <Link to="/" className="subpage-back">
            <ArrowLeft size={16} /> Back to Home
          </Link>
          
        </div>

        <div className="assistant-shell">
          <header className="assistant-shell__head">
            <div>
              <span className="eyebrow eyebrow--dark">24/7 AI Care Assistant</span>
              <h1 className="assistant-shell__title">Ask About Symptoms &amp; NYC Specialists</h1>
            </div>

            <div className="assistant-shell__controls">
              <label className="assistant-loc-select">
                <MapPin size={15} aria-hidden="true" />
                <select
                  value={preferredLocation}
                  onChange={(e) => setPreferredLocation(e.target.value)}
                  aria-label="Preferred NYC clinic"
                >
                  <option value="all">Nearest Clinic: Any NYC Borough</option>
                  {allLocations.map((loc) => (
                    <option key={loc.slug} value={loc.slug}>
                      Near {loc.name} ({loc.borough})
                    </option>
                  ))}
                </select>
              </label>

              <button
                type="button"
                className="btn btn-outline-dark assistant-reset-btn"
                onClick={handleReset}
                title="Start new conversation"
              >
                <RotateCcw size={14} /> New Chat
              </button>
            </div>
          </header>

          {/* Chat Thread */}
          <div className="assistant-thread" aria-live="polite">
            {messages.map((msg) => (
              <div
                key={msg.id}
                className={`chat-bubble ${msg.role === 'user' ? 'is-user' : 'is-bot'}`}
              >
                {msg.role === 'model' && (
                  <div className="chat-bubble__label">
                    <Sparkles size={13} aria-hidden="true" />
                    <span>Chiropractor NYC AI</span>
                  </div>
                )}
                <p className="chat-bubble__text">{msg.text}</p>

                {msg.links?.length > 0 && (
                  <div className="chat-bubble__links">
                    {msg.links.map((lnk) => (
                      <Link key={lnk.to} to={lnk.to} className="chat-link-pill">
                        <span>{lnk.label}</span>
                        <ArrowUpRight size={13} aria-hidden="true" />
                      </Link>
                    ))}
                  </div>
                )}

                {msg.sources?.length > 0 && (
                  <div className="chat-bubble__links" aria-label="Website Sources">
                    <span style={{ fontSize: '0.72rem', fontWeight: 600, color: '#645f59', alignSelf: 'center' }}>
                      Sources:
                    </span>
                    {msg.sources.map((src) => (
                      <Link key={src.url} to={src.url} className="chat-link-pill">
                        <span>{src.title}</span>
                        <ArrowUpRight size={12} aria-hidden="true" />
                      </Link>
                    ))}
                  </div>
                )}

                {msg.clinics?.length > 0 && (
                  <div className="chat-bubble__links">
                    {Array.from(
                      new Map(
                        msg.clinics.map((loc) => [
                          (loc.borough || loc.name).toLowerCase(),
                          loc.borough || loc.name,
                        ])
                      ).values()
                    ).map((borough) => {
                      const qs = new URLSearchParams({
                        specialty: 'chiropractor',
                        location: borough,
                        ...(msg.searchParams?.condition ? { conditions: msg.searchParams.condition } : {}),
                      }).toString();
                      return (
                        <Link
                          key={borough}
                          to={`/doctors?${qs}`}
                          className="chat-link-pill"
                        >
                          <MapPin size={12} aria-hidden="true" />
                          <span>Find Doctors in {borough}</span>
                          <ArrowUpRight size={13} aria-hidden="true" />
                        </Link>
                      );
                    })}
                  </div>
                )}

                {(msg.internalDoctors?.length > 0 || msg.doctors?.length > 0) && (
                  <div className="chat-hybrid-group">
                    <div className="chat-hybrid-group__head">
                      <span className="chat-hybrid-group__title">Top-Rated Chiropractors</span>
                      <span className="chat-badge chat-badge--registered">
                        <Star size={11} fill="currentColor" aria-hidden="true" /> 4.8–5.0 ★
                      </span>
                      <Link
                        to={`/doctors?${new URLSearchParams({
                          specialty: 'chiropractor',
                          minRating: '4.8',
                          ...(msg.searchParams?.location ? { location: msg.searchParams.location } : {}),
                          ...(msg.searchParams?.condition ? { conditions: msg.searchParams.condition } : {}),
                        }).toString()}`}
                        className="chat-see-all-btn"
                      >
                        See All <ArrowUpRight size={12} />
                      </Link>
                    </div>
                    <div className="chat-bubble__doctors">
                      {(msg.internalDoctors || msg.doctors).map((doc) => {
                        const docRating = doc.googleRating || doc.rating;
                        return (
                        <div key={doc.id} className="chat-doc-card">
                          <div className="chat-doc-card__info">
                            <strong>{doc.name}</strong>
                            <span>
                              {doc.specialty} · <MapPin size={12} /> {doc.location}
                              {docRating ? (
                                <>
                                  {' '}· <GoogleGIcon size={11} /> <Star size={11} fill="#d9a05b" color="#d9a05b" /> {docRating}
                                </>
                              ) : null}
                            </span>
                          </div>
                          <div className="chat-doc-card__actions">
                            <Link
                              to={`/doctors/${doc.id}`}
                              className="btn btn-outline-dark chat-doc-btn"
                            >
                              Profile
                            </Link>
                            <button
                              type="button"
                              className="btn btn-dark chat-doc-btn"
                              onClick={() =>
                                openBooking({
                                  doctor: doc.id,
                                  location: doc.locationSlug,
                                  specialty: doc.specialtySlug,
                                })
                              }
                            >
                              Book Visit <ArrowUpRight size={13} />
                            </button>
                          </div>
                        </div>
                        );
                      })}
                    </div>
                  </div>
                )}

                {msg.externalDoctors?.length > 0 && (
                  <div className="chat-hybrid-group">
                    <div className="chat-hybrid-group__head">
                      <span className="chat-hybrid-group__title">Additional Chiropractors Near You</span>
                      <span className="chat-badge chat-badge--external">External Listing</span>
                      <span className="chat-badge chat-badge--unverified">
                        <ShieldAlert size={12} aria-hidden="true" /> License Not Verified
                      </span>
                      <Link
                        to={`/doctors/discover?${new URLSearchParams({
                          ...(msg.searchParams?.location ? { location: msg.searchParams.location } : {}),
                          ...(msg.searchParams?.zipCode ? { zipCode: msg.searchParams.zipCode } : {}),
                          ...(msg.searchParams?.condition ? { condition: msg.searchParams.condition } : {}),
                        }).toString()}`}
                        className="chat-see-all-btn"
                      >
                        See All (Up to 30) <ArrowUpRight size={12} />
                      </Link>
                    </div>
                    <div className="chat-bubble__doctors">
                      {msg.externalDoctors.map((ext) => (
                        <div key={ext.placeId} className="chat-doc-card chat-doc-card--external">
                          <div className="chat-doc-card__identity">
                            {ext.image && (
                              <img
                                src={ext.image}
                                alt={ext.name}
                                className="chat-doc-card__thumb"
                                loading="lazy"
                              />
                            )}
                            <div className="chat-doc-card__info">
                              <strong>{ext.name}</strong>
                              <span>
                                <MapPin size={12} /> {ext.address}
                                {ext.rating ? (
                                  <>
                                    {' '}· <GoogleGIcon size={12} /> <Star size={12} fill="#d9a05b" color="#d9a05b" /> {ext.rating} ({ext.reviewCount})
                                  </>
                                ) : null}
                              </span>
                            </div>
                          </div>
                          <div className="chat-doc-card__actions chat-doc-card__actions--wrap">
                            {ext.googleMapsUrl && (
                              <a
                                href={ext.googleMapsUrl}
                                target="_blank"
                                rel="noreferrer"
                                className="btn btn-outline-dark chat-doc-btn"
                              >
                                Google Maps <ExternalLink size={12} />
                              </a>
                            )}
                            {ext.website && (
                              <a
                                href={ext.website}
                                target="_blank"
                                rel="noreferrer"
                                className="btn btn-outline-dark chat-doc-btn"
                              >
                                Website <Globe size={12} />
                              </a>
                            )}
                            {ext.phone && (
                              <a href={`tel:${ext.phone}`} className="btn btn-outline-dark chat-doc-btn">
                                Call <Phone size={12} />
                              </a>
                            )}
                            <button
                              type="button"
                              className="btn btn-dark chat-doc-btn"
                              onClick={() => setExternalInquiryTarget(ext)}
                            >
                              Send Appointment Inquiry <ArrowUpRight size={13} />
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {msg.suggestedQuestions?.length > 0 && (
                  <div className="chat-bubble__links">
                    {msg.suggestedQuestions.map((sq) => (
                      <button
                        key={sq}
                        type="button"
                        className="chat-link-pill"
                        onClick={() => sendMessage(sq)}
                      >
                        <span>{sq}</span>
                      </button>
                    ))}
                  </div>
                )}
              </div>
            ))}

            {loading && (
              <div className={`chat-bubble is-bot ${streamingText ? '' : 'is-loading'}`}>
                {streamingText ? (
                  <>
                    <div className="chat-bubble__author">
                      <Sparkles size={13} aria-hidden="true" />
                      <span>Chiropractor NYC AI</span>
                    </div>
                    <p>{streamingText}</p>
                  </>
                ) : (
                  <>
                    <Loader2 size={16} className="spin" />
                    <span>Searching Chiropractor NYC website knowledge...</span>
                  </>
                )}
              </div>
            )}
            <div ref={threadEndRef} />
          </div>

          {/* Starter Prompts when chat has only welcome message */}
          {messages.length === 1 && !loading && (
            <div className="assistant-starters">
              {STARTER_QUESTIONS.map((q) => (
                <button
                  key={q}
                  type="button"
                  className="assistant-starter-btn"
                  onClick={() => sendMessage(q)}
                >
                  {q}
                </button>
              ))}
            </div>
          )}

          {/* Input Composer */}
          <form
            className="assistant-composer"
            onSubmit={(e) => {
              e.preventDefault();
              sendMessage();
            }}
          >
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Ask a follow-up question about symptoms, clinics, or doctors..."
              aria-label="Message AI Care Assistant"
            />
            <button
              type="submit"
              className="btn btn-dark assistant-send-btn"
              disabled={loading || !input.trim()}
            >
              {loading ? <Loader2 size={16} className="spin" /> : <Send size={16} />}
              <span>Send</span>
            </button>
          </form>
        </div>
      </div>

      {externalInquiryTarget && (
        <ExternalInquiryModal
          externalDoctor={externalInquiryTarget}
          onClose={() => setExternalInquiryTarget(null)}
        />
      )}
    </main>
  );
}
