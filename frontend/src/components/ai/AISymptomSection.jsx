import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowUpRight, MapPin, Send, ShieldCheck, Sparkles } from 'lucide-react';
import { LOCATIONS } from '../../data/healthcareData';
import { useSiteData } from '../../context/SiteDataContext';
import './AISymptomSection.css';

/**
 * Compact Landing Page AI Prompt Bar.
 * Redirects directly to /assistant?q=...&location=... so the homepage stays concise.
 */
export default function AISymptomSection() {
  const navigate = useNavigate();
  const siteData = useSiteData();
  const locations = siteData?.locations?.length ? siteData.locations : LOCATIONS;
  const [question, setQuestion] = useState('');
  const [preferredLocation, setPreferredLocation] = useState('all');

  const handleSubmit = (e) => {
    e.preventDefault();
    const trimmed = question.trim();
    const params = new URLSearchParams();
    if (trimmed) params.set('q', trimmed);
    if (preferredLocation !== 'all') params.set('location', preferredLocation);
    navigate(`/assistant${params.toString() ? `?${params.toString()}` : ''}`);
  };

  return (
    <section id="anatomy-explorer" className="ai-section surface-dark">
      <div className="container ai-section__container">
        <header className="ai-header">
          <span className="eyebrow">AI Clinical Triage · Gemini 2.5 Flash</span>
          <h2 className="ai-header__title">
            Describe Your Symptoms.{' '}
            <span className="editorial-serif ai-header__accent">
              Match With Your Nearest Specialist.
            </span>
          </h2>
          <p className="ai-header__lead">
            Ask a question below to launch our dedicated AI Care Assistant for instant
            clinical guidance and nearest NYC specialist matching.
          </p>
        </header>

        <div className="ai-console">
          <div className="ai-console__bar">
            <div className="ai-console__badge">
              <Sparkles size={15} aria-hidden="true" />
              <span>AI Symptom &amp; Specialist Finder</span>
            </div>
            <span className="ai-console__secure">
              <ShieldCheck size={14} aria-hidden="true" /> Opens Dedicated AI Care Chat
            </span>
          </div>

          <form className="ai-console__form" onSubmit={handleSubmit}>
            <label className="ai-console__select-wrap">
              <MapPin size={15} aria-hidden="true" />
              <select
                value={preferredLocation}
                onChange={(e) => setPreferredLocation(e.target.value)}
                aria-label="Nearest NYC clinic preference"
              >
                <option value="all">Nearest Clinic: Any NYC Borough</option>
                {locations.map((loc) => (
                  <option key={loc.slug} value={loc.slug}>
                    Near {loc.name} ({loc.borough})
                  </option>
                ))}
              </select>
            </label>

            <div className="ai-console__input-wrap">
              <input
                type="text"
                value={question}
                onChange={(e) => setQuestion(e.target.value)}
                placeholder="Describe your symptoms (e.g. lower back pain radiating down my leg)..."
                aria-label="Describe your symptoms"
              />
              <button type="submit" className="btn btn-primary ai-console__submit">
                <Send size={16} />
                <span>Ask AI</span>
                <ArrowUpRight size={15} />
              </button>
            </div>
          </form>
        </div>
      </div>
    </section>
  );
}
