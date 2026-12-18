import { useEffect, useImperativeHandle, useRef } from 'react';
import { Link } from 'react-router-dom';
import {
  Award,
  Calendar,
  ChevronLeft,
  ChevronRight,
  MapPin,
  Phone,
  ShieldCheck,
  ArrowUpRight,
} from 'lucide-react';
import { useBookingModal } from '../../context/BookingContext';
import './Doctor3DSlider.css';

// Continuous glide speed in cards per second (slow, calm, readable pace)
const GLIDE_SPEED = 0.22;

export default function Doctor3DSlider({ doctors, sliderRef, showControls = true }) {
  const { openBooking, openCallBooking } = useBookingModal();
  const total = doctors.length;

  const posRef = useRef(0);
  const targetPosRef = useRef(null);
  const isHoveredRef = useRef(false);
  const cardRefs = useRef([]);
  const touchStartX = useRef(null);
  const wheelLockRef = useRef(0);

  const stepBy = (delta) => {
    if (total <= 1) return;
    const base = targetPosRef.current !== null ? targetPosRef.current : posRef.current;
    targetPosRef.current = Math.round(base) + delta;
  };

  const prev = () => stepBy(-1);
  const next = () => stepBy(1);

  useImperativeHandle(sliderRef, () => ({ prev, next }), [total]);

  useEffect(() => {
    posRef.current = 0;
    targetPosRef.current = null;
  }, [total]);

  useEffect(() => {
    if (!total) return undefined;

    const prefersReducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

    const maxVisible = total >= 6 ? 2.45 : 1.45;
    let rafId = 0;
    let lastTime = performance.now();

    const applyLayout = () => {
      const current = posRef.current;
      for (let i = 0; i < total; i += 1) {
        const el = cardRefs.current[i];
        if (!el) continue;

        let offset = i - current;
        if (total > 2) {
          while (offset > total / 2) offset -= total;
          while (offset < -total / 2) offset += total;
        }

        const absOffset = Math.abs(offset);
        const isVisible = absOffset <= maxVisible;

        const translateX = offset * 56;
        const translateZ = -absOffset * 135;
        const tiltFactor = Math.max(-1, Math.min(1, offset));
        const rotateY = -tiltFactor * (20 + Math.min(absOffset, 2) * 5);
        const scale = Math.max(0.7, 1 - absOffset * 0.13);

        let opacity = 0;
        if (isVisible) {
          if (absOffset <= 1) {
            opacity = 1 - absOffset * 0.2;
          } else {
            const fadeSpan = Math.max(0.1, maxVisible - 1);
            opacity = Math.max(0, 0.8 * (1 - (absOffset - 1) / fadeSpan));
          }
        }

        el.style.transform = `translate3d(${translateX}%, 0, ${translateZ}px) rotateY(${rotateY}deg) scale(${scale})`;
        el.style.opacity = opacity.toFixed(3);
        el.style.zIndex = String(Math.round(100 - absOffset * 10));
        el.style.pointerEvents = absOffset < maxVisible - 0.15 ? 'auto' : 'none';

        if (absOffset < 0.35) {
          el.classList.add('is-center');
        } else {
          el.classList.remove('is-center');
        }
      }
    };

    const tick = (now) => {
      const dt = Math.min(0.05, (now - lastTime) / 1000);
      lastTime = now;

      if (total > 1) {
        if (targetPosRef.current !== null) {
          const diff = targetPosRef.current - posRef.current;
          if (Math.abs(diff) < 0.002) {
            posRef.current = ((targetPosRef.current % total) + total) % total;
            targetPosRef.current = null;
          } else {
            posRef.current += diff * Math.min(1, dt * 8.5);
          }
        } else if (!isHoveredRef.current && !prefersReducedMotion) {
          posRef.current = (posRef.current + dt * GLIDE_SPEED) % total;
        }
      }

      applyLayout();
      rafId = window.requestAnimationFrame(tick);
    };

    applyLayout();
    rafId = window.requestAnimationFrame(tick);

    return () => window.cancelAnimationFrame(rafId);
  }, [total]);

  if (!total) {
    return (
      <p className="doctors-empty">
        No specialists match that filter. Try clearing your search or selecting all
        locations.
      </p>
    );
  }

  const handleTouchStart = (e) => {
    isHoveredRef.current = true;
    touchStartX.current = e.touches[0].clientX;
  };

  const handleTouchEnd = (e) => {
    isHoveredRef.current = false;
    if (touchStartX.current === null) return;
    const diff = touchStartX.current - e.changedTouches[0].clientX;
    if (Math.abs(diff) > 40) {
      if (diff > 0) next();
      else prev();
    }
    touchStartX.current = null;
  };

  const handleWheel = (e) => {
    if (total <= 1) return;
    if (Math.abs(e.deltaX) <= Math.abs(e.deltaY) || Math.abs(e.deltaX) < 18) return;
    const now = Date.now();
    if (now - wheelLockRef.current < 320) return;
    wheelLockRef.current = now;
    if (e.deltaX > 0) next();
    else prev();
  };

  const handleKeyDown = (e) => {
    if (total <= 1) return;
    if (e.key === 'ArrowLeft') {
      e.preventDefault();
      prev();
    } else if (e.key === 'ArrowRight') {
      e.preventDefault();
      next();
    }
  };

  const focusCard = (index) => {
    if (total <= 1) return;
    const current = ((posRef.current % total) + total) % total;
    let diff = index - current;
    if (total > 2) {
      while (diff > total / 2) diff -= total;
      while (diff < -total / 2) diff += total;
    }
    if (Math.abs(diff) > 0.35) {
      targetPosRef.current = posRef.current + diff;
    }
  };

  return (
    <div
      className="doc-slider-3d"
      role="region"
      aria-label="NYC Specialists Infinite 3D Carousel"
      tabIndex={0}
      onMouseEnter={() => {
        isHoveredRef.current = true;
      }}
      onMouseLeave={() => {
        isHoveredRef.current = false;
      }}
      onFocusCapture={() => {
        isHoveredRef.current = true;
      }}
      onBlurCapture={() => {
        isHoveredRef.current = false;
      }}
      onTouchStart={handleTouchStart}
      onTouchEnd={handleTouchEnd}
      onWheel={handleWheel}
      onKeyDown={handleKeyDown}
    >
      <div className="doc-slider-3d__stage">
        {doctors.map((doc, index) => (
          <article
            key={doc.id}
            ref={(el) => {
              cardRefs.current[index] = el;
            }}
            className="doc-3d-card"
            onClick={() => focusCard(index)}
          >
            <div className="doc-3d-card__top-bar">
              <span className="doc-3d-card__spec">{doc.specialty}</span>
              <span className="doc-3d-card__status">
                <ShieldCheck size={13} aria-hidden="true" /> Accepting Patients
              </span>
            </div>

            <div className="doc-3d-card__head">
              <div className="doc-3d-card__avatar">
                {doc.image ? (
                  <img
                    src={doc.image}
                    alt={doc.name}
                    className="doc-3d-card__photo"
                    loading="lazy"
                  />
                ) : (
                  <span>{doc.initials}</span>
                )}
              </div>
              <div>
                <h3>{doc.name}</h3>
                <p className="doc-3d-card__role">{doc.role}</p>
              </div>
            </div>

            <p className="doc-3d-card__bio">{doc.bio}</p>

            <div className="doc-3d-card__creds">
              <Award size={14} aria-hidden="true" />
              <span>{doc.credentials}</span>
            </div>

            <div className="doc-3d-card__meta">
              <span>
                <MapPin size={14} aria-hidden="true" /> {doc.location}
              </span>
            </div>

            <div className="doc-3d-card__actions">
              <Link
                to={`/doctors/${doc.id}`}
                className="btn btn-outline-dark doc-3d-card__btn"
                onClick={(e) => e.stopPropagation()}
              >
                View Profile
              </Link>
              <button
                type="button"
                className="btn btn-outline-dark"
                style={{ paddingInline: '0.7rem', flexShrink: 0 }}
                title={`Call ${doc.name}`}
                aria-label={`Call ${doc.name}`}
                onClick={(e) => {
                  e.stopPropagation();
                  openCallBooking(doc);
                }}
              >
                <Phone size={15} />
              </button>
              <button
                type="button"
                className="btn btn-dark doc-3d-card__btn"
                onClick={(e) => {
                  e.stopPropagation();
                  openBooking({
                    doctor: doc.id,
                    location: doc.locationSlug,
                    specialty: doc.specialtySlug,
                  });
                }}
              >
                Book Visit <ArrowUpRight size={14} />
              </button>
            </div>
          </article>
        ))}
      </div>

      {showControls && total > 1 && (
        <div className="doc-slider-3d__controls">
          <button
            type="button"
            className="doc-slider-3d__nav"
            onClick={prev}
            aria-label="Previous specialist"
          >
            <ChevronLeft size={18} />
          </button>

          <button
            type="button"
            className="doc-slider-3d__nav"
            onClick={next}
            aria-label="Next specialist"
          >
            <ChevronRight size={18} />
          </button>
        </div>
      )}
    </div>
  );
}
