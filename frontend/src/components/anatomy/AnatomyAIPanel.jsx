import { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Sparkles,
  Send,
  MapPin,
  Calendar,
  ArrowUpRight,
  Loader2,
  Activity,
} from 'lucide-react';
import { LOCATIONS } from '../../data/healthcareData';
import { analyzeSymptomsWithGemini } from '../../services/geminiTriage';
import AnatomyInfoPanel from './AnatomyInfoPanel';

const QUICK_PROMPTS = [
  'Lower back pain radiating to my leg',
  'Stiff neck & tension headaches',
  'Knee pain when running',
  'Shoulder pain lifting overhead',
];

export default function AnatomyAIPanel({
  selectedRegion,
  activePainPreset,
  onSelectRegion,
  onClear,
}) {
  const [mode, setMode] = useState('ai'); // 'ai' | 'details'
  const [question, setQuestion] = useState('');
  const [preferredLocation, setPreferredLocation] = useState('all');
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState(null);

  const runTriage = async (promptText) => {
    const trimmed = (promptText ?? question).trim();
    if (!trimmed || loading) return;

    setLoading(true);
    try {
      const response = await analyzeSymptomsWithGemini({
        question: trimmed,
        preferredLocation,
      });
      setResult(response);
      if (response.regionId) {
        onSelectRegion?.(response.regionId);
      }
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    runTriage();
  };

  return (
    <div className="anatomy-ai-wrapper">
      <div className="anatomy-ai-tabs" role="tablist" aria-label="Explorer Panel Mode">
        <button
          type="button"
          role="tab"
          aria-selected={mode === 'ai'}
          className={`anatomy-ai-tab ${mode === 'ai' ? 'is-active' : ''}`}
          onClick={() => setMode('ai')}
        >
          <Sparkles size={14} /> AI Symptom &amp; Doctor Match
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={mode === 'details'}
          className={`anatomy-ai-tab ${mode === 'details' ? 'is-active' : ''}`}
          onClick={() => setMode('details')}
        >
          <Activity size={14} /> Region Details
        </button>
      </div>

      {mode === 'details' ? (
        <AnatomyInfoPanel
          selectedRegion={selectedRegion}
          activePainPreset={activePainPreset}
          onClear={onClear}
        />
      ) : (
        <div className="anatomy-panel is-active anatomy-ai-panel">
          <div className="anatomy-panel__header">
            <span className="eyebrow">Gemini 2.5 Flash · Clinical Triage</span>
          </div>

          <h3 className="anatomy-panel__title">
            Ask About Your Symptoms
          </h3>

          <form className="anatomy-ai-form" onSubmit={handleSubmit}>
            <div className="anatomy-ai-location">
              <MapPin size={14} aria-hidden="true" />
              <select
                value={preferredLocation}
                onChange={(e) => setPreferredLocation(e.target.value)}
                aria-label="Nearest NYC clinic preference"
              >
                <option value="all">Nearest NYC Clinic: Any</option>
                {LOCATIONS.map((loc) => (
                  <option key={loc.slug} value={loc.slug}>
                    Near {loc.name}
                  </option>
                ))}
              </select>
            </div>

            <div className="anatomy-ai-input-row">
              <input
                type="text"
                value={question}
                onChange={(e) => setQuestion(e.target.value)}
                placeholder="Describe pain, stiffness, or injury..."
                aria-label="Describe your symptoms"
              />
              <button
                type="submit"
                className="anatomy-ai-send"
                disabled={loading || !question.trim()}
                aria-label="Ask AI Assistant"
              >
                {loading ? <Loader2 size={16} className="spin" /> : <Send size={16} />}
              </button>
            </div>
          </form>

          {!result && !loading && (
            <div className="anatomy-ai-prompts">
              <span className="anatomy-panel__label">Try asking</span>
              <div className="anatomy-ai-prompts__list">
                {QUICK_PROMPTS.map((q) => (
                  <button
                    key={q}
                    type="button"
                    className="anatomy-ai-prompt-chip"
                    onClick={() => {
                      setQuestion(q);
                      runTriage(q);
                    }}
                  >
                    {q}
                  </button>
                ))}
              </div>
            </div>
          )}

          {loading && (
            <div className="anatomy-ai-loading" role="status">
              <Loader2 size={18} className="spin" />
              <span>Analyzing anatomy &amp; matching nearest NYC specialists...</span>
            </div>
          )}

          {result && !loading && (
            <div className="anatomy-ai-result" aria-live="polite">
              <p className="anatomy-ai-result__summary">{result.summary}</p>

              {result.nextSteps?.length > 0 && (
                <ul className="anatomy-ai-steps">
                  {result.nextSteps.map((step) => (
                    <li key={step}>{step}</li>
                  ))}
                </ul>
              )}

              <div className="anatomy-ai-doctors">
                <span className="anatomy-panel__label">
                  Nearest Recommended Specialists
                </span>
                {result.doctors.map((doc) => (
                  <div key={doc.id} className="anatomy-ai-doc-card">
                    <div>
                      <strong>{doc.name}</strong>
                      <span className="anatomy-ai-doc-meta">
                        <MapPin size={12} /> {doc.location} · <Calendar size={12} />{' '}
                        {doc.nextAvailable}
                      </span>
                    </div>
                    <Link
                      to={`/book?doctor=${doc.id}&location=${doc.locationSlug}`}
                      className="btn btn-primary anatomy-ai-book"
                    >
                      Book <ArrowUpRight size={13} />
                    </Link>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
