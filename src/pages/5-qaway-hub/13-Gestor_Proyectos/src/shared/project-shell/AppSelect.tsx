import React, { useEffect, useRef, useState } from 'react';
import { Check, ChevronDown } from 'lucide-react';

export interface AppSelectOption {
  value: string;
  label: string;
  sublabel?: string;
}

export interface AppSelectProps {
  value: string;
  options: AppSelectOption[];
  onChange: (value: string) => void;
  placeholder?: string;
  title?: string;
  disabled?: boolean;
  ariaLabel?: string;
}

/**
 * Selector desplegable institucional de la app (reemplaza <select> nativo)
 * usando `.filter-card-btn` y `.filter-card-popover`.
 */
export default function AppSelect({
  value,
  options,
  onChange,
  placeholder = 'Seleccionar...',
  title,
  disabled = false,
  ariaLabel,
}: AppSelectProps) {
  const [open, setOpen] = useState(false);
  const wrapRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const handleOutside = (e: MouseEvent) => {
      if (wrapRef.current && !wrapRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    document.addEventListener('mousedown', handleOutside);
    document.addEventListener('keydown', handleKey);
    return () => {
      document.removeEventListener('mousedown', handleOutside);
      document.removeEventListener('keydown', handleKey);
    };
  }, [open]);

  const selectedOption = options.find((o) => o.value === value);

  return (
    <div ref={wrapRef} className="filter-dropdown-wrap" style={{ position: 'relative', width: '100%' }}>
      <button
        type="button"
        disabled={disabled}
        aria-label={ariaLabel}
        className={`filter-card-btn ${open ? 'active' : ''}`}
        style={{
          width: '100%',
          height: '38px',
          background: disabled ? '#f8fafc' : '#ffffff',
          border: open ? '1px solid #0066ff' : '1px solid #cbd5e1',
          borderRadius: '8px',
          padding: '0 11px',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: '8px',
          cursor: disabled ? 'not-allowed' : 'pointer',
          boxShadow: open ? '0 0 0 3px rgba(0, 102, 255, 0.12)' : 'none',
        }}
        onClick={(e) => {
          e.stopPropagation();
          if (!disabled) setOpen((v) => !v);
        }}
      >
        <span
          style={{
            fontSize: '13.5px',
            fontWeight: 500,
            color: selectedOption ? '#0f172a' : '#94a3b8',
            overflow: 'hidden',
            textOverflow: 'ellipsis',
            whiteSpace: 'nowrap',
            textAlign: 'left',
          }}
        >
          {selectedOption ? selectedOption.label : placeholder}
        </span>
        <ChevronDown
          size={14}
          style={{
            transform: open ? 'rotate(180deg)' : 'none',
            transition: 'transform 0.15s ease',
            color: '#64748b',
            flexShrink: 0,
          }}
        />
      </button>

      {open && (
        <div
          className="filter-card-popover"
          style={{
            position: 'absolute',
            top: 'calc(100% + 4px)',
            left: 0,
            right: 0,
            width: '100%',
            minWidth: '100%',
            boxSizing: 'border-box',
            zIndex: 9999,
            maxHeight: '240px',
            overflowY: 'auto',
            background: '#ffffff',
            border: '1px solid #e2e8f0',
            borderRadius: '10px',
            padding: '6px',
            boxShadow: '0 12px 28px rgba(15, 23, 42, 0.12)',
          }}
          onClick={(e) => e.stopPropagation()}
        >
          {title && <div className="filter-popover-title">{title}</div>}
          {options.map((opt) => {
            const isSelected = opt.value === value;
            return (
              <button
                key={opt.value}
                type="button"
                className={`filter-item-btn ${isSelected ? 'selected' : ''}`}
                style={{
                  width: '100%',
                  textAlign: 'left',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: '8px',
                  padding: '7px 9px',
                  borderRadius: '7px',
                }}
                onClick={() => {
                  onChange(opt.value);
                  setOpen(false);
                }}
              >
                <span style={{ minWidth: 0, flex: 1 }}>
                  <span
                    style={{
                      display: 'block',
                      fontSize: '13px',
                      fontWeight: isSelected ? 650 : 500,
                      color: isSelected ? '#0066ff' : '#0f172a',
                      overflow: 'hidden',
                      textOverflow: 'ellipsis',
                      whiteSpace: 'nowrap',
                    }}
                  >
                    {opt.label}
                  </span>
                  {opt.sublabel && (
                    <span style={{ display: 'block', fontSize: '11px', color: '#64748b' }}>
                      {opt.sublabel}
                    </span>
                  )}
                </span>
                {isSelected && <Check size={14} style={{ color: '#0066ff', flexShrink: 0 }} />}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
