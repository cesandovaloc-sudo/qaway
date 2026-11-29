import React, { useEffect, useRef, useState } from 'react';
import { Calendar as CalendarIcon, ChevronLeft, ChevronRight } from 'lucide-react';

const MONTH_NAMES = [
  'enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio',
  'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre',
];

const WEEK_DAYS = ['LU', 'MA', 'MI', 'JU', 'VI', 'SA', 'DO'];

const pad2 = (n: number) => String(n).padStart(2, '0');

const formatDisplayDate = (iso?: string) => {
  if (!iso || !/^\d{4}-\d{2}-\d{2}/.test(iso)) return 'dd/mm/aaaa';
  const [y, m, d] = iso.slice(0, 10).split('-');
  return `${d}/${m}/${y}`;
};

export interface AppDatePickerProps {
  value?: string;
  onChange: (isoDate: string) => void;
  placeholder?: string;
  disabled?: boolean;
  alignRight?: boolean;
  ariaLabel?: string;
}

/**
 * Selector de fecha oficial de la app (reemplaza <input type="date"> nativo)
 * usando los estilos `.custom-date-btn` y `.drawer-cal-popover` de workspace.css.
 */
export default function AppDatePicker({
  value = '',
  onChange,
  placeholder = 'dd/mm/aaaa',
  disabled = false,
  alignRight = false,
  ariaLabel,
}: AppDatePickerProps) {
  const [open, setOpen] = useState(false);
  const wrapRef = useRef<HTMLDivElement>(null);

  const cleanIso = value && /^\d{4}-\d{2}-\d{2}/.test(value) ? value.slice(0, 10) : '';
  const initialDate = cleanIso ? new Date(`${cleanIso}T12:00:00`) : new Date();
  const [viewYear, setViewYear] = useState(initialDate.getFullYear());
  const [viewMonth, setViewMonth] = useState(initialDate.getMonth());

  useEffect(() => {
    if (!open) return;
    if (cleanIso) {
      const d = new Date(`${cleanIso}T12:00:00`);
      if (!Number.isNaN(d.getTime())) {
        setViewYear(d.getFullYear());
        setViewMonth(d.getMonth());
      }
    }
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
  }, [open, cleanIso]);

  const firstDay = new Date(viewYear, viewMonth, 1);
  const startOffset = (firstDay.getDay() + 6) % 7; // Lunes = 0
  const daysInMonth = new Date(viewYear, viewMonth + 1, 0).getDate();
  const prevMonthDays = new Date(viewYear, viewMonth, 0).getDate();

  const cells: Array<{ day: number; monthOffset: -1 | 0 | 1; iso: string }> = [];
  for (let i = startOffset - 1; i >= 0; i--) {
    const d = prevMonthDays - i;
    const prevDate = new Date(viewYear, viewMonth - 1, d);
    cells.push({
      day: d,
      monthOffset: -1,
      iso: `${prevDate.getFullYear()}-${pad2(prevDate.getMonth() + 1)}-${pad2(d)}`,
    });
  }
  for (let d = 1; d <= daysInMonth; d++) {
    cells.push({
      day: d,
      monthOffset: 0,
      iso: `${viewYear}-${pad2(viewMonth + 1)}-${pad2(d)}`,
    });
  }
  const remaining = (7 - (cells.length % 7)) % 7;
  for (let d = 1; d <= remaining; d++) {
    const nextDate = new Date(viewYear, viewMonth + 1, d);
    cells.push({
      day: d,
      monthOffset: 1,
      iso: `${nextDate.getFullYear()}-${pad2(nextDate.getMonth() + 1)}-${pad2(d)}`,
    });
  }

  const today = new Date();
  const todayIso = `${today.getFullYear()}-${pad2(today.getMonth() + 1)}-${pad2(today.getDate())}`;

  const shiftMonth = (delta: number) => {
    const d = new Date(viewYear, viewMonth + delta, 1);
    setViewYear(d.getFullYear());
    setViewMonth(d.getMonth());
  };

  return (
    <div ref={wrapRef} className="app-datepicker-wrap" style={{ position: 'relative', width: '100%' }}>
      <button
        type="button"
        disabled={disabled}
        aria-label={ariaLabel}
        className={`custom-date-btn ${open ? 'active' : ''}`}
        style={{
          width: '100%',
          height: '38px',
          padding: '0 11px',
          borderRadius: '8px',
          border: open ? '1px solid #0066ff' : '1px solid #cbd5e1',
          background: disabled ? '#f8fafc' : '#ffffff',
          color: cleanIso ? '#0f172a' : '#94a3b8',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: '8px',
          fontSize: '13.5px',
          fontWeight: 500,
          cursor: disabled ? 'not-allowed' : 'pointer',
          boxShadow: open ? '0 0 0 3px rgba(0, 102, 255, 0.12)' : 'none',
        }}
        onClick={(e) => {
          e.stopPropagation();
          if (!disabled) setOpen((v) => !v);
        }}
      >
        <span>{cleanIso ? formatDisplayDate(cleanIso) : placeholder}</span>
        <CalendarIcon size={15} style={{ color: '#64748b', flexShrink: 0 }} />
      </button>

      {open && (
        <div
          className="drawer-cal-popover"
          style={{
            position: 'absolute',
            top: 'calc(100% + 6px)',
            ...(alignRight ? { right: 0 } : { left: 0 }),
            width: '268px',
            background: '#ffffff',
            border: '1px solid #e2e8f0',
            borderRadius: '12px',
            padding: '12px',
            boxShadow: '0 14px 32px rgba(15, 23, 42, 0.14)',
            zIndex: 9999,
          }}
          onClick={(e) => e.stopPropagation()}
        >
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '10px' }}>
            <strong style={{ fontSize: '13px', fontWeight: 700, color: '#0f172a', textTransform: 'capitalize' }}>
              {MONTH_NAMES[viewMonth]} {viewYear}
            </strong>
            <div style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
              <button
                type="button"
                aria-label="Mes anterior"
                onClick={() => shiftMonth(-1)}
                style={{
                  width: '26px',
                  height: '26px',
                  borderRadius: '6px',
                  border: '1px solid #e2e8f0',
                  background: '#ffffff',
                  color: '#475569',
                  display: 'inline-flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  cursor: 'pointer',
                }}
              >
                <ChevronLeft size={14} />
              </button>
              <button
                type="button"
                aria-label="Mes siguiente"
                onClick={() => shiftMonth(1)}
                style={{
                  width: '26px',
                  height: '26px',
                  borderRadius: '6px',
                  border: '1px solid #e2e8f0',
                  background: '#ffffff',
                  color: '#475569',
                  display: 'inline-flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  cursor: 'pointer',
                }}
              >
                <ChevronRight size={14} />
              </button>
            </div>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(7, 1fr)', gap: '2px', marginBottom: '6px' }}>
            {WEEK_DAYS.map((wd) => (
              <span
                key={wd}
                style={{
                  textAlign: 'center',
                  fontSize: '10.5px',
                  fontWeight: 700,
                  color: '#94a3b8',
                  padding: '3px 0',
                }}
              >
                {wd}
              </span>
            ))}
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(7, 1fr)', gap: '2px' }}>
            {cells.map((c) => {
              const isSelected = c.iso === cleanIso;
              const isToday = c.iso === todayIso;
              const isOther = c.monthOffset !== 0;
              return (
                <button
                  key={c.iso}
                  type="button"
                  onClick={() => {
                    onChange(c.iso);
                    setOpen(false);
                  }}
                  style={{
                    height: '30px',
                    borderRadius: '7px',
                    border: isToday && !isSelected ? '1px solid #bfdbfe' : '1px solid transparent',
                    background: isSelected ? '#0066ff' : 'transparent',
                    color: isSelected ? '#ffffff' : isOther ? '#cbd5e1' : '#0f172a',
                    fontSize: '12px',
                    fontWeight: isSelected ? 700 : 500,
                    cursor: 'pointer',
                  }}
                >
                  {c.day}
                </button>
              );
            })}
          </div>

          <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: '10px', paddingTop: '8px', borderTop: '1px solid #f1f5f9' }}>
            <button
              type="button"
              onClick={() => {
                onChange('');
                setOpen(false);
              }}
              style={{ border: 'none', background: 'none', color: '#64748b', fontSize: '12px', fontWeight: 600, cursor: 'pointer' }}
            >
              Limpiar
            </button>
            <button
              type="button"
              onClick={() => {
                onChange(todayIso);
                setOpen(false);
              }}
              style={{ border: 'none', background: 'none', color: '#0066ff', fontSize: '12px', fontWeight: 650, cursor: 'pointer' }}
            >
              Hoy
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
