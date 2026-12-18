import './GlassShatterTransition.css';

// Set to false to turn off the glass shatter effect globally
export const GLASS_SHATTER_ENABLED = true;

let activeCleanup = null;

function buildIrregularShards(vw, vh, cx, cy) {
  // Generate 36 irregular triangular/polygonal shards radiating from (cx, cy)
  const spokes = 12;
  const baseAngles = Array.from({ length: spokes }, (_, i) => {
    const jitter = (Math.random() - 0.5) * ((Math.PI * 2) / spokes) * 0.45;
    return (i * Math.PI * 2) / spokes + jitter;
  }).sort((a, b) => a - b);

  const maxDist = Math.hypot(Math.max(cx, vw - cx), Math.max(cy, vh - cy)) * 1.25;
  const ring1 = baseAngles.map((ang) => {
    const r = maxDist * (0.2 + Math.random() * 0.14);
    return [cx + Math.cos(ang) * r, cy + Math.sin(ang) * r];
  });
  const ring2 = baseAngles.map((ang) => {
    const shifted = ang + (Math.random() - 0.5) * 0.18;
    const r = maxDist * (0.48 + Math.random() * 0.18);
    return [cx + Math.cos(shifted) * r, cy + Math.sin(shifted) * r];
  });
  const ring3 = baseAngles.map((ang) => {
    const r = maxDist * 1.15;
    return [cx + Math.cos(ang) * r, cy + Math.sin(ang) * r];
  });

  const shards = [];
  for (let i = 0; i < spokes; i += 1) {
    const next = (i + 1) % spokes;
    // Inner sharp triangle from exact click origin
    shards.push([
      [cx, cy],
      ring1[i],
      ring1[next],
    ]);
    // Middle irregular quad split into 2 sharp triangles
    shards.push([ring1[i], ring2[i], ring2[next]]);
    shards.push([ring1[i], ring2[next], ring1[next]]);
    // Outer edge shard (only 1 per spoke -> total 12*3 = 36 shards)
    shards.push([ring2[i], ring3[i], ring3[next], ring2[next]]);
  }

  return { shards, ring1, ring2, ring3, baseAngles };
}

function createCrackSvg(vw, vh, cx, cy, ring1, ring2, ring3) {
  const ns = 'http://www.w3.org/2000/svg';
  const svg = document.createElementNS(ns, 'svg');
  svg.setAttribute('class', 'glass-shatter-cracks');
  svg.setAttribute('viewBox', `0 0 ${vw} ${vh}`);

  ring1.forEach((p1, idx) => {
    const p2 = ring2[idx];
    const p3 = ring3[idx];
    const path = document.createElementNS(ns, 'path');
    const mid1x = (cx + p1[0]) / 2 + (Math.random() - 0.5) * 14;
    const mid1y = (cy + p1[1]) / 2 + (Math.random() - 0.5) * 14;
    const d = `M ${cx} ${cy} L ${mid1x.toFixed(1)} ${mid1y.toFixed(1)} L ${p1[0].toFixed(1)} ${p1[1].toFixed(1)} L ${p2[0].toFixed(1)} ${p2[1].toFixed(1)} L ${p3[0].toFixed(1)} ${p3[1].toFixed(1)}`;
    path.setAttribute('d', d);
    path.setAttribute('class', 'glass-shatter-crack-line');
    path.setAttribute('stroke-width', idx % 2 === 0 ? '1.8' : '1.1');

    const len = 1400;
    path.style.strokeDasharray = `${len}`;
    path.style.strokeDashoffset = `${len}`;
    svg.appendChild(path);

    path.animate(
      [{ strokeDashoffset: len }, { strokeDashoffset: 0 }],
      { duration: 280, easing: 'cubic-bezier(0.22, 1, 0.36, 1)', fill: 'forwards' }
    );
  });

  // Ring fracture lines connecting inner ring
  const ringPath = document.createElementNS(ns, 'path');
  const ringD = ring1.map((pt, i) => `${i === 0 ? 'M' : 'L'} ${pt[0].toFixed(1)} ${pt[1].toFixed(1)}`).join(' ') + ' Z';
  ringPath.setAttribute('d', ringD);
  ringPath.setAttribute('class', 'glass-shatter-crack-line');
  ringPath.setAttribute('stroke-width', '1.1');
  ringPath.style.opacity = '0';
  svg.appendChild(ringPath);
  ringPath.animate(
    [{ opacity: 0 }, { opacity: 0.85 }],
    { duration: 180, delay: 110, fill: 'forwards' }
  );

  return svg;
}

export function triggerGlassShatter({ event, onNavigate }) {
  if (typeof window === 'undefined' || typeof document === 'undefined') {
    onNavigate?.();
    return;
  }

  const reducedMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches;
  if (!GLASS_SHATTER_ENABLED || reducedMotion) {
    onNavigate?.();
    return;
  }

  if (activeCleanup) {
    activeCleanup();
    activeCleanup = null;
  }

  const vw = window.innerWidth;
  const vh = window.innerHeight;
  let cx = vw / 2;
  let cy = vh / 2;

  if (event?.clientX || event?.clientY) {
    cx = event.clientX;
    cy = event.clientY;
  } else if (event?.currentTarget?.getBoundingClientRect) {
    const rect = event.currentTarget.getBoundingClientRect();
    cx = rect.left + rect.width / 2;
    cy = rect.top + rect.height / 2;
  }

  const overlay = document.createElement('div');
  overlay.className = 'glass-shatter-overlay';
  overlay.setAttribute('aria-hidden', 'true');

  const { shards, ring1, ring2, ring3 } = buildIrregularShards(vw, vh, cx, cy);
  const crackSvg = createCrackSvg(vw, vh, cx, cy, ring1, ring2, ring3);
  overlay.appendChild(crackSvg);

  // Snapshot visible content once before navigating
  const sourceNode = document.getElementById('main-content') || document.getElementById('root');
  const scrollTop = window.scrollY || 0;
  const baseClone = sourceNode ? sourceNode.cloneNode(true) : null;
  if (baseClone) {
    baseClone.removeAttribute('id');
  }

  const shardLayer = document.createElement('div');
  shardLayer.style.position = 'absolute';
  shardLayer.style.inset = '0';
  shardLayer.style.opacity = '0';
  overlay.appendChild(shardLayer);

  const shardEntries = shards.map((poly) => {
    const shard = document.createElement('div');
    shard.className = 'glass-shatter-shard';

    const clipStr = `polygon(${poly.map(([x, y]) => `${((x / vw) * 100).toFixed(2)}% ${((y / vh) * 100).toFixed(2)}%`).join(', ')})`;
    shard.style.clipPath = clipStr;

    const avgX = poly.reduce((s, p) => s + p[0], 0) / poly.length;
    const avgY = poly.reduce((s, p) => s + p[1], 0) / poly.length;
    shard.style.transformOrigin = `${avgX.toFixed(1)}px ${avgY.toFixed(1)}px`;

    if (baseClone) {
      const cloneWrap = document.createElement('div');
      cloneWrap.className = 'glass-shatter-shard__clone';
      cloneWrap.style.top = `${-scrollTop}px`;
      cloneWrap.appendChild(baseClone.cloneNode(true));
      shard.appendChild(cloneWrap);
    }

    const glassEdge = document.createElement('div');
    glassEdge.className = 'glass-shatter-shard__glass';
    shard.appendChild(glassEdge);

    shardLayer.appendChild(shard);
    return { shard, avgX, avgY };
  });

  document.body.appendChild(overlay);

  let shatterTimer = null;
  let cleanupTimer = null;

  activeCleanup = () => {
    if (shatterTimer) clearTimeout(shatterTimer);
    if (cleanupTimer) clearTimeout(cleanupTimer);
    overlay.remove();
  };

  // Phase 2 (after 0.28s crack spread): reveal next page underneath & fall shards with gravity + 3D spin
  shatterTimer = setTimeout(() => {
    shardLayer.style.opacity = '1';
    crackSvg.style.opacity = '0';
    onNavigate?.();

    shardEntries.forEach(({ shard, avgX, avgY }) => {
      const dx = (avgX - cx) * (0.22 + Math.random() * 0.28) + (Math.random() - 0.5) * 90;
      const dy = vh * (0.75 + Math.random() * 0.55) + (avgY - cy) * 0.15;
      const dz = (Math.random() - 0.3) * 260;
      const rx = (Math.random() - 0.5) * 1.4;
      const ry = (Math.random() - 0.5) * 1.4;
      const rz = (Math.random() - 0.5) * 1.2;
      const deg = (Math.random() > 0.5 ? 1 : -1) * (28 + Math.random() * 55);
      const delay = Math.random() * 90;

      shard.animate(
        [
          {
            transform: 'translate3d(0, 0, 0) rotate3d(0, 0, 1, 0deg)',
            opacity: 1,
            filter: 'brightness(1.08)',
          },
          {
            transform: `translate3d(${(dx * 0.35).toFixed(1)}px, ${(dy * 0.18).toFixed(1)}px, ${(dz * 0.4).toFixed(1)}px) rotate3d(${rx.toFixed(2)}, ${ry.toFixed(2)}, ${rz.toFixed(2)}, ${(deg * 0.45).toFixed(1)}deg)`,
            opacity: 0.92,
            filter: 'brightness(1.16)',
            offset: 0.25,
          },
          {
            transform: `translate3d(${dx.toFixed(1)}px, ${dy.toFixed(1)}px, ${dz.toFixed(1)}px) rotate3d(${rx.toFixed(2)}, ${ry.toFixed(2)}, ${rz.toFixed(2)}, ${deg.toFixed(1)}deg)`,
            opacity: 0,
            filter: 'brightness(1)',
          },
        ],
        {
          duration: 1180,
          delay,
          easing: 'cubic-bezier(0.32, 0, 0.78, 0.55)',
          fill: 'forwards',
        }
      );
    });

    cleanupTimer = setTimeout(() => {
      if (activeCleanup) {
        activeCleanup();
        activeCleanup = null;
      }
    }, 1350);
  }, 280);
}
