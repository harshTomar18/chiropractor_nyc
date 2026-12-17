import { useEffect, useMemo, useRef, useState } from 'react';
import { Check, ChevronDown, Search, X } from 'lucide-react';
import api from '../services/api';

export default function ConditionMultiSelect({
  value = [],
  onChange,
  placeholder = 'Select conditions from Master Data (multiple)...',
}) {
  const [options, setOptions] = useState([]);
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState('');
  const wrapRef = useRef(null);

  useEffect(() => {
    let active = true;
    api
      .get('/api/admin/master-data', { params: { type: 'condition' } })
      .then((res) => {
        if (!active) return;
        setOptions((res.data.items || []).map((c) => c.name).filter(Boolean));
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    const onOutside = (e) => {
      if (wrapRef.current && !wrapRef.current.contains(e.target)) setOpen(false);
    };
    const onKey = (e) => {
      if (e.key === 'Escape') setOpen(false);
    };
    document.addEventListener('mousedown', onOutside);
    window.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onOutside);
      window.removeEventListener('keydown', onKey);
    };
  }, []);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return options;
    return options.filter((o) => o.toLowerCase().includes(q));
  }, [options, search]);

  const toggleItem = (item) => {
    const next = value.includes(item) ? value.filter((v) => v !== item) : [...value, item];
    onChange?.(next);
  };

  const removeItem = (e, item) => {
    e.stopPropagation();
    onChange?.(value.filter((v) => v !== item));
  };

  return (
    <div ref={wrapRef} style={{ position: 'relative', width: '100%' }}>
      <div
        role="button"
        tabIndex={0}
        onClick={() => setOpen((o) => !o)}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            setOpen((o) => !o);
          }
        }}
        style={{
          minHeight: 40,
          padding: '0.35rem 0.65rem',
          borderRadius: 8,
          border: open ? '1px solid #1e4d3b' : '1px solid rgba(26,24,22,0.16)',
          background: '#fff',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 8,
          cursor: 'pointer',
        }}
      >
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 5, flex: 1 }}>
          {value.length === 0 ? (
            <span style={{ fontSize: '0.84rem', color: '#7a736b' }}>{placeholder}</span>
          ) : (
            value.map((item) => (
              <span
                key={item}
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 4,
                  padding: '0.18rem 0.5rem',
                  borderRadius: 999,
                  background: 'rgba(30,77,59,0.1)',
                  border: '1px solid rgba(30,77,59,0.22)',
                  color: '#1e4d3b',
                  fontSize: '0.75rem',
                  fontWeight: 600,
                }}
              >
                {item}
                <button
                  type="button"
                  onClick={(e) => removeItem(e, item)}
                  style={{ border: 'none', background: 'transparent', padding: 0, cursor: 'pointer', color: '#1e4d3b', display: 'inline-flex' }}
                >
                  <X size={12} />
                </button>
              </span>
            ))
          )}
        </div>
        <ChevronDown size={15} style={{ color: '#645f59', flexShrink: 0 }} />
      </div>

      {open && (
        <div
          style={{
            position: 'absolute',
            top: 'calc(100% + 4px)',
            left: 0,
            right: 0,
            zIndex: 50,
            background: '#faf8f4',
            border: '1px solid rgba(26,24,22,0.14)',
            borderRadius: 10,
            boxShadow: '0 14px 32px rgba(26,24,22,0.14)',
            overflow: 'hidden',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 6, padding: '0.45rem 0.65rem', borderBottom: '1px solid rgba(26,24,22,0.1)', background: '#fff' }}>
            <Search size={13} style={{ color: '#645f59' }} />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search master conditions..."
              onClick={(e) => e.stopPropagation()}
              style={{ border: 'none', outline: 'none', width: '100%', fontSize: '0.82rem', background: 'transparent' }}
            />
          </div>
          <div style={{ maxHeight: 210, overflowY: 'auto', padding: '0.3rem' }}>
            {filtered.length === 0 ? (
              <div style={{ padding: '0.65rem', textAlign: 'center', fontSize: '0.8rem', color: '#645f59' }}>
                No conditions found. Add them in Master Data.
              </div>
            ) : (
              filtered.map((opt) => {
                const checked = value.includes(opt);
                return (
                  <button
                    key={opt}
                    type="button"
                    onClick={() => toggleItem(opt)}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: 8,
                      width: '100%',
                      padding: '0.42rem 0.55rem',
                      border: 'none',
                      borderRadius: 7,
                      background: checked ? 'rgba(30,77,59,0.1)' : 'transparent',
                      color: checked ? '#1e4d3b' : '#1a1816',
                      fontWeight: checked ? 600 : 400,
                      fontSize: '0.82rem',
                      textAlign: 'left',
                      cursor: 'pointer',
                    }}
                  >
                    <span
                      style={{
                        width: 15,
                        height: 15,
                        borderRadius: 4,
                        border: checked ? '1px solid #1e4d3b' : '1px solid rgba(26,24,22,0.28)',
                        background: checked ? '#1e4d3b' : 'transparent',
                        color: '#fff',
                        display: 'grid',
                        placeItems: 'center',
                        flexShrink: 0,
                      }}
                    >
                      {checked && <Check size={11} />}
                    </span>
                    <span>{opt}</span>
                  </button>
                );
              })
            )}
          </div>
        </div>
      )}
    </div>
  );
}
