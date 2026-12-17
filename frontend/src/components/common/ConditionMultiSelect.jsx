import { useEffect, useMemo, useRef, useState } from 'react';
import { Check, ChevronDown, Search, X } from 'lucide-react';
import { useSiteData } from '../../context/SiteDataContext';
import './ConditionMultiSelect.css';

export default function ConditionMultiSelect({
  value = [],
  onChange,
  placeholder = 'Select conditions (multiple)...',
  label = '',
  className = '',
}) {
  const siteData = useSiteData();
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState('');
  const wrapRef = useRef(null);

  const options = useMemo(() => {
    const raw = siteData?.conditions || [];
    return raw.map((c) => (typeof c === 'string' ? c : c.name)).filter(Boolean);
  }, [siteData?.conditions]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return options;
    return options.filter((opt) => opt.toLowerCase().includes(q));
  }, [options, search]);

  useEffect(() => {
    const onOutside = (e) => {
      if (wrapRef.current && !wrapRef.current.contains(e.target)) {
        setOpen(false);
      }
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

  const toggleItem = (item) => {
    const exists = value.includes(item);
    const next = exists ? value.filter((v) => v !== item) : [...value, item];
    onChange?.(next);
  };

  const removeItem = (e, item) => {
    e.stopPropagation();
    onChange?.(value.filter((v) => v !== item));
  };

  return (
    <div ref={wrapRef} className={`cms-cond-select ${className}`}>
      {label && <span className="cms-cond-select__label">{label}</span>}

      <div
        role="button"
        tabIndex={0}
        aria-haspopup="listbox"
        aria-expanded={open}
        className={`cms-cond-select__trigger ${open ? 'is-open' : ''}`}
        onClick={() => setOpen((o) => !o)}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            setOpen((o) => !o);
          }
        }}
      >
        <div className="cms-cond-select__chips">
          {value.length === 0 ? (
            <span className="cms-cond-select__placeholder">{placeholder}</span>
          ) : (
            value.map((item) => (
              <span key={item} className="cms-cond-select__chip">
                {item}
                <button
                  type="button"
                  onClick={(e) => removeItem(e, item)}
                  aria-label={`Remove ${item}`}
                >
                  <X size={12} />
                </button>
              </span>
            ))
          )}
        </div>
        <ChevronDown size={16} className="cms-cond-select__arrow" aria-hidden="true" />
      </div>

      {open && (
        <div className="cms-cond-select__menu" role="listbox" aria-multiselectable="true">
          <div className="cms-cond-select__search">
            <Search size={14} aria-hidden="true" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search conditions..."
              onClick={(e) => e.stopPropagation()}
            />
          </div>

          <div className="cms-cond-select__list">
            {filtered.length === 0 ? (
              <div className="cms-cond-select__empty">No matching conditions found.</div>
            ) : (
              filtered.map((opt) => {
                const checked = value.includes(opt);
                return (
                  <button
                    key={opt}
                    type="button"
                    role="option"
                    aria-selected={checked}
                    className={`cms-cond-select__option ${checked ? 'is-selected' : ''}`}
                    onClick={() => toggleItem(opt)}
                  >
                    <span className="cms-cond-select__box" aria-hidden="true">
                      {checked && <Check size={12} />}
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
