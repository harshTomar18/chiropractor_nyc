import { useEffect } from 'react';
import { useLocation } from 'react-router-dom';

function getInjectedSet() {
  if (typeof window === 'undefined') return new Set();
  if (!(window.__INJECTED_TRACKING_IDS__ instanceof Set)) {
    const initial = Array.isArray(window.__SSR_TRACKING_IDS__)
      ? window.__SSR_TRACKING_IDS__.map(String)
      : [];
    window.__INJECTED_TRACKING_IDS__ = new Set(initial);
  }
  return window.__INJECTED_TRACKING_IDS__;
}

function injectSnippet(snippet = '', placement = 'HEAD', scriptId = '') {
  if (typeof document === 'undefined' || !snippet.trim()) return;

  const container = document.createElement('div');
  container.innerHTML = snippet;

  const target =
    placement === 'HEAD'
      ? document.head
      : document.body;

  if (!target) return;

  const nodes = Array.from(container.childNodes);
  const insertAtStart = placement === 'BODY_START';
  const anchor = insertAtStart ? target.firstChild : null;

  for (const node of nodes) {
    // Comments and noscript blocks do not execute via DOM injection (handled by SSR HTML)
    if (node.nodeType === Node.COMMENT_NODE) continue;
    if (node.nodeType === Node.ELEMENT_NODE && node.tagName.toLowerCase() === 'noscript') {
      continue;
    }

    let nodeToInsert = node;
    if (node.nodeType === Node.ELEMENT_NODE && node.tagName.toLowerCase() === 'script') {
      const freshScript = document.createElement('script');
      for (const attr of Array.from(node.attributes)) {
        freshScript.setAttribute(attr.name, attr.value);
      }
      if (scriptId) {
        freshScript.setAttribute('data-tracking-script-id', scriptId);
      }
      if (!node.src && node.textContent) {
        freshScript.textContent = node.textContent;
      }
      nodeToInsert = freshScript;
    } else if (node.nodeType === Node.ELEMENT_NODE && scriptId) {
      node.setAttribute('data-tracking-script-id', scriptId);
    }

    if (insertAtStart) {
      target.insertBefore(nodeToInsert, anchor);
    } else {
      target.appendChild(nodeToInsert);
    }
  }
}

export default function TrackingScriptsInjector() {
  const { pathname } = useLocation();

  useEffect(() => {
    let active = true;
    const apiBase = (import.meta.env.VITE_API_URL || '').replace(/\/$/, '');
    const injected = getInjectedSet();

    fetch(`${apiBase}/api/public/tracking-scripts?path=${encodeURIComponent(pathname || '/')}`, {
      cache: 'no-store',
    })
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (!active || !data?.ok || !Array.isArray(data.scripts)) return;
        for (const script of data.scripts) {
          const id = String(script._id || '');
          if (!id || injected.has(id)) continue;
          injected.add(id);
          injectSnippet(script.scriptCode || '', script.placement || 'HEAD', id);
        }
      })
      .catch(() => {});

    return () => {
      active = false;
    };
  }, [pathname]);

  return null;
}
