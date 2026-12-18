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
    const r = maxDist * (0.18 + Math.random() * 0.14);
    return [cx + Math.cos(ang) * r, cy + Math.sin(ang) * r];
  });
  const ring2 = baseAngles.map((ang) => {
    const shifted = ang + (Math.random() - 0.5) * 0.18;
    const r = maxDist * (0.46 + Math.random() * 0.18);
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

  return { shards, ring1, ring2, ring3 };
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
    const mid1x = (cx + p1[0]) / 2 + (Math.random() - 0.5) * 16;
    const mid1y = (cy + p1[1]) / 2 + (Math.random() - 0.5) * 16;
    const d = `M ${cx} ${cy} L ${mid1x.toFixed(1)} ${mid1y.toFixed(1)} L ${p1[0].toFixed(1)} ${p1[1].toFixed(1)} L ${p2[0].toFixed(1)} ${p2[1].toFixed(1)} L ${p3[0].toFixed(1)} ${p3[1].toFixed(1)}`;
    path.setAttribute('d', d);
    path.setAttribute('class', 'glass-shatter-crack-line');
    path.setAttribute('stroke-width', idx % 2 === 0 ? '2.2' : '1.4');

    const len = 1600;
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
  ringPath.setAttribute('stroke-width', '1.4');
  ringPath.style.opacity = '0';
  svg.appendChild(ringPath);
  ringPath.animate(
    [{ opacity: 0 }, { opacity: 0.95 }],
    { duration: 180, delay: 90, fill: 'forwards' }
  );

  return svg;
}

function buildLightweightViewportClone(vh) {
  const sourceNode = document.getElementById('root') || document.getElementById('main-content');
  if (!sourceNode) return null;

  // Identify offscreen direct children of #main-content before cloning so 36 clones stay fast (60fps)
  const mainEl = document.getElementById('main-content');
  const skipIndices = new Set();
  if (mainEl) {
    Array.from(mainEl.children).forEach((child, idx) => {
      const rect = child.getBoundingClientRect();
      if (rect.bottom < -80 || rect.top > vh + 80) {
        skipIndices.add(idx);
      }
    });
  }

  const clone = sourceNode.cloneNode(true);
  clone.removeAttribute('id');

  const clonedMain = clone.querySelector('#main-content');
  if (clonedMain) {
    clonedMain.removeAttribute('id');
    Array.from(clonedMain.children).forEach((child, idx) => {
      if (skipIndices.has(idx)) {
        // Preserve vertical spacing with an empty placeholder of matching height
        const origRect = mainEl.children[idx].getBoundingClientRect();
        const spacer = document.createElement('div');
        spacer.style.height = `${Math.max(0, origRect.height)}px`;
        child.replaceWith(spacer);
      }
    });
  }

  // Remove any floating overlays / loaders from the snapshot
  clone.querySelectorAll('.route-progress-loader, .floating-chat-wrap').forEach((el) => el.remove());

  return clone;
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

  const scrollTop = window.scrollY || 0;
  const baseClone = buildLightweightViewportClone(vh);
  const pageBg = window.getComputedStyle(document.body).backgroundColor || '#f8f7f4';

  const shardLayer = document.createElement('div');
  shardLayer.style.position = 'absolute';
  shardLayer.style.inset = '0';
  shardLayer.style.visibility = 'hidden';
  overlay.appendChild(shardLayer);

  const ns = 'http://www.w3.org/2000/svg';

  const shardEntries = shards.map((poly) => {
    const shard = document.createElement('div');
    shard.className = 'glass-shatter-shard';

    const avgX = poly.reduce((s, p) => s + p[0], 0) / poly.length;
    const avgY = poly.reduce((s, p) => s + p[1], 0) / poly.length;
    shard.style.transformOrigin = `${avgX.toFixed(1)}px ${avgY.toFixed(1)}px`;

    const clipBox = document.createElement('div');
    clipBox.className = 'glass-shatter-shard__clip';
    const clipStr = `polygon(${poly.map(([x, y]) => `${x.toFixed(1)}px ${y.toFixed(1)}px`).join(', ')})`;
    clipBox.style.clipPath = clipStr;

    if (baseClone) {
      const cloneWrap = document.createElement('div');
      cloneWrap.className = 'glass-shatter-shard__clone';
      cloneWrap.style.top = `${-scrollTop}px`;
      cloneWrap.style.backgroundColor = pageBg;
      cloneWrap.appendChild(baseClone.cloneNode(true));
      clipBox.appendChild(cloneWrap);
    }

    const glassEdge = document.createElement('div');
    glassEdge.className = 'glass-shatter-shard__glass';
    clipBox.appendChild(glassEdge);

    // Crisp white highlight along the actual diagonal polygon edges of this shard
    const edgeSvg = document.createElementNS(ns, 'svg');
    edgeSvg.setAttribute('class', 'glass-shatter-shard__edge');
    edgeSvg.setAttribute('viewBox', `0 0 ${vw} ${vh}`);
    const polyEl = document.createElementNS(ns, 'polygon');
    polyEl.setAttribute('points', poly.map(([x, y]) => `${x.toFixed(1)},${y.toFixed(1)}`).join(' '));
    polyEl.setAttribute('fill', 'none');
    polyEl.setAttribute('stroke', 'rgba(255, 255, 255, 0.92)');
    polyEl.setAttribute('stroke-width', '2');
    edgeSvg.appendChild(polyEl);
    clipBox.appendChild(edgeSvg);

    shard.appendChild(clipBox);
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
    shardLayer.style.visibility = 'visible';
    crackSvg.style.opacity = '0';
    onNavigate?.();

    shardEntries.forEach(({ shard, avgX, avgY }) => {
      const dx = (avgX - cx) * (0.24 + Math.random() * 0.3) + (Math.random() - 0.5) * 90;
      const dy = vh * (0.78 + Math.random() * 0.55) + (avgY - cy) * 0.15;
      const dz = (Math.random() - 0.3) * 260;
      const rx = (Math.random() - 0.5) * 1.4;
      const ry = (Math.random() - 0.5) * 1.4;
      const rz = (Math.random() - 0.5) * 1.2;
      const deg = (Math.random() > 0.5 ? 1 : -1) * (28 + Math.random() * 55);
      const delay = Math.random() * 80;

      shard.animate(
        [
          {
            transform: 'translate3d(0, 0, 0) rotate3d(0, 0, 1, 0deg)',
            opacity: 1,
          },
          {
            transform: `translate3d(${(dx * 0.35).toFixed(1)}px, ${(dy * 0.18).toFixed(1)}px, ${(dz * 0.4).toFixed(1)}px) rotate3d(${rx.toFixed(2)}, ${ry.toFixed(2)}, ${rz.toFixed(2)}, ${(deg * 0.45).toFixed(1)}deg)`,
            opacity: 0.94,
            offset: 0.25,
          },
          {
            transform: `translate3d(${dx.toFixed(1)}px, ${dy.toFixed(1)}px, ${dz.toFixed(1)}px) rotate3d(${rx.toFixed(2)}, ${ry.toFixed(2)}, ${rz.toFixed(2)}, ${deg.toFixed(1)}deg)`,
            opacity: 0,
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
