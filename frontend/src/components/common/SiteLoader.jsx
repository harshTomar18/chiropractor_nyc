import { useEffect, useState } from 'react';
import { useLocation } from 'react-router-dom';
import { useSiteData } from '../../context/SiteDataContext';
import './SiteLoader.css';

export function SpineEmblem({ size = 54 }) {
  return (
    <div className="nyc-loader__emblem" style={{ width: size, height: size }} aria-hidden="true">
      <span className="nyc-loader__ring nyc-loader__ring--outer" />
      <span className="nyc-loader__ring nyc-loader__ring--inner" />
      <span className="nyc-loader__spine">
        <i />
        <i />
        <i />
        <i />
        <i />
      </span>
    </div>
  );
}

export function InlineLoader({ label = 'Loading clinical content...' }) {
  return (
    <div className="nyc-inline-loader" role="status" aria-live="polite">
      <SpineEmblem size={44} />
      <span className="nyc-inline-loader__text">{label}</span>
    </div>
  );
}

export default function RouteProgressLoader() {
  const { pathname } = useLocation();
  const siteData = useSiteData();
  const [booting, setBooting] = useState(false);
  const [fadingOut, setFadingOut] = useState(false);
  const [routePulse, setRoutePulse] = useState(false);

  // Brief branded preloader on initial client boot (SSR-safe)
  useEffect(() => {
    setBooting(true);
    const fadeTimer = setTimeout(() => setFadingOut(true), 420);
    const doneTimer = setTimeout(() => {
      setBooting(false);
      setFadingOut(false);
    }, 720);

    return () => {
      clearTimeout(fadeTimer);
      clearTimeout(doneTimer);
    };
  }, []);

  // Top progress bar on route navigation
  useEffect(() => {
    setRoutePulse(true);
    const t = setTimeout(() => setRoutePulse(false), 450);
    return () => clearTimeout(t);
  }, [pathname]);

  const showTopBar = routePulse || Boolean(siteData?.loading);

  return (
    <>
      {showTopBar && (
        <div className="nyc-topbar-loader" aria-hidden="true">
          <div className="nyc-topbar-loader__bar" />
        </div>
      )}

      {booting && (
        <div
          className={`nyc-splash-loader ${fadingOut ? 'is-fading' : ''}`}
          role="status"
          aria-label="Loading Chiropractor NYC"
        >
          <div className="nyc-splash-loader__inner">
            <img
              src="/Fab-Icon-chiropractornyc.co.png"
              alt="Chiropractor NYC"
              width="68"
              height="68"
              style={{ borderRadius: '50%', objectFit: 'contain' }}
            />
            <div className="nyc-splash-loader__brand">
              <span className="nyc-splash-loader__eyebrow">New York City</span>
              <strong className="nyc-splash-loader__title">Chiropractor NYC</strong>
            </div>
            <div className="nyc-splash-loader__track" aria-hidden="true">
              <div className="nyc-splash-loader__fill" />
            </div>
          </div>
        </div>
      )}
    </>
  );
}
