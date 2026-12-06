import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Check, ChevronDown, ChevronRight, Info, Search, X } from 'lucide-react';

export interface SelectOption {
  value: string;
  label: string;
  parentValue?: string | null | undefined;
  nivel?: number | undefined;
  badge?: string | undefined;
  description?: string | undefined;
  infoTooltip?: string | undefined;
  scope?: 'principal' | 'externas' | undefined;
}

interface SelectEstilizadoProps {
  value: string;
  placeholder?: string;
  options: SelectOption[];
  onChange: (value: string) => void;
  disabled?: boolean;
  saved?: boolean;
  searchable?: boolean;
  searchPlaceholder?: string;
}

function normalizarBusqueda(texto: string): string {
  return texto
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim();
}

export const SelectEstilizado: React.FC<SelectEstilizadoProps> = ({
  value,
  placeholder = 'Seleccionar...',
  options,
  onChange,
  disabled = false,
  saved = false,
  searchable = false,
  searchPlaceholder = 'Buscar...',
}) => {
  const [open, setOpen] = useState(false);
  const [alignRight, setAlignRight] = useState(false);
  const [highlightedIdx, setHighlightedIdx] = useState<number>(-1);
  const [expandidos, setExpandidos] = useState<Record<string, boolean>>({});
  const [query, setQuery] = useState('');
  const [activeScope, setActiveScope] = useState<'principal' | 'externas'>('principal');
  const [popoverWidth, setPopoverWidth] = useState<number | null>(null);
  const wrapRef = useRef<HTMLDivElement | null>(null);
  const listRef = useRef<HTMLDivElement | null>(null);
  const searchInputRef = useRef<HTMLInputElement | null>(null);
  const optionRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const bufferRef = useRef('');
  const bufferTimerRef = useRef<number | null>(null);

  const esJerarquico = useMemo(
    () => options.some((o) => o.nivel !== undefined || o.parentValue !== undefined),
    [options],
  );

  const { hasBothScopes, countPrincipal, countExternas } = useMemo(() => {
    let p = 0;
    let ex = 0;
    for (const o of options) {
      if (o.scope === 'principal') p += 1;
      else if (o.scope === 'externas') ex += 1;
    }
    return { hasBothScopes: p > 0 && ex > 0, countPrincipal: p, countExternas: ex };
  }, [options]);

  const padresConHijos = useMemo(() => {
    const set = new Set<string>();
    for (const o of options) {
      if (o.parentValue) set.add(o.parentValue);
    }
    return set;
  }, [options]);

  const opcionesVisibles = useMemo(() => {
    const q = searchable ? normalizarBusqueda(query) : '';
    const padreDe = new Map<string, string | null | undefined>();
    for (const o of options) padreDe.set(o.value, o.parentValue);

    if (q) {
      const incluidos = new Set<string>();
      for (const o of options) {
        if (o.value === '') continue;
        const matchLabel = normalizarBusqueda(o.label).includes(q);
        const matchBadge = o.badge ? normalizarBusqueda(o.badge).includes(q) : false;
        if (matchLabel || matchBadge) {
          incluidos.add(o.value);
          let cur = o.parentValue;
          const visitados = new Set<string>();
          while (cur && !visitados.has(cur)) {
            visitados.add(cur);
            incluidos.add(cur);
            cur = padreDe.get(cur) ?? null;
          }
        }
      }
      return options.filter((o) => o.value !== '' && incluidos.has(o.value));
    }

    const base = hasBothScopes
      ? options.filter((o) => o.value === '' || !o.scope || o.scope === activeScope)
      : options;

    if (!esJerarquico) return base;
    return base.filter((o) => {
      let cur = o.parentValue;
      const visitados = new Set<string>();
      while (cur) {
        if (visitados.has(cur)) break;
        visitados.add(cur);
        if (!expandidos[cur]) return false;
        cur = padreDe.get(cur) ?? null;
      }
      return true;
    });
  }, [esJerarquico, options, expandidos, searchable, query, hasBothScopes, activeScope]);

  const iniciarRedimension = (e: React.MouseEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    const startX = e.clientX;
    const popoverEl = e.currentTarget.parentElement;
    const startWidth = popoverEl ? popoverEl.getBoundingClientRect().width : 280;
    const onMove = (ev: MouseEvent) => {
      const next = Math.min(680, Math.max(240, startWidth + (ev.clientX - startX)));
      setPopoverWidth(next);
    };
    const onUp = () => {
      document.removeEventListener('mousemove', onMove);
      document.removeEventListener('mouseup', onUp);
    };
    document.addEventListener('mousemove', onMove);
    document.addEventListener('mouseup', onUp);
  };

  const centrarOpcion = (idx: number) => {
    const lista = listRef.current;
    const item = optionRefs.current[idx];
    if (!lista || !item) return;
    const targetTop = item.offsetTop - lista.clientHeight / 2 + item.offsetHeight / 2;
    lista.scrollTop = Math.max(0, targetTop);
  };

  useEffect(() => {
    if (!open) return;
    const onDoc = (e: MouseEvent) => {
      if (wrapRef.current && !wrapRef.current.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener('mousedown', onDoc);
    return () => document.removeEventListener('mousedown', onDoc);
  }, [open]);

  useEffect(() => () => {
    if (bufferTimerRef.current) window.clearTimeout(bufferTimerRef.current);
  }, []);

  // Al abrir, sincronizar ámbito, enfocar buscador y resaltar la opción seleccionada
  useEffect(() => {
    if (!open) {
      setQuery('');
      return;
    }
    const sel = options.find((o) => o.value === value);
    if (sel?.scope) setActiveScope(sel.scope);
    if (searchable) {
      requestAnimationFrame(() => searchInputRef.current?.focus());
    }
  }, [open, value, options, searchable]);

  useEffect(() => {
    if (!open) return;
    const activeIdx = opcionesVisibles.findIndex((o) => o.value === value);
    const idx = activeIdx >= 0 ? activeIdx : 0;
    setHighlightedIdx(idx);
    requestAnimationFrame(() => centrarOpcion(idx));
  }, [open, value, opcionesVisibles]);

  const handleKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    const enInputBusqueda = e.target instanceof HTMLInputElement;
    if (disabled) return;

    if (e.key === 'Escape') {
      if (open) {
        e.preventDefault();
        setOpen(false);
      }
      return;
    }

    if (opcionesVisibles.length === 0) return;

    if (e.key === 'ArrowDown') {
      e.preventDefault();
      if (!open) {
        setOpen(true);
        return;
      }
      const next = highlightedIdx < opcionesVisibles.length - 1 ? highlightedIdx + 1 : 0;
      setHighlightedIdx(next);
      centrarOpcion(next);
      return;
    }

    if (e.key === 'ArrowUp') {
      e.preventDefault();
      if (!open) {
        setOpen(true);
        return;
      }
      const prev = highlightedIdx > 0 ? highlightedIdx - 1 : opcionesVisibles.length - 1;
      setHighlightedIdx(prev);
      centrarOpcion(prev);
      return;
    }

    if (e.key === 'Enter' && open && highlightedIdx >= 0 && opcionesVisibles[highlightedIdx]) {
      e.preventDefault();
      onChange(opcionesVisibles[highlightedIdx].value);
      setOpen(false);
      return;
    }

    if (enInputBusqueda) return;

    // Búsqueda por teclado (ej. escribir "call" salta a "Callao")
    if (e.key.length === 1 && !e.ctrlKey && !e.metaKey && !e.altKey) {
      const char = normalizarBusqueda(e.key);
      if (!char) return;
      e.preventDefault();
      if (bufferTimerRef.current) window.clearTimeout(bufferTimerRef.current);
      bufferRef.current += char;
      bufferTimerRef.current = window.setTimeout(() => {
        bufferRef.current = '';
      }, 700);

      const q = bufferRef.current;
      let idx = opcionesVisibles.findIndex((o) => normalizarBusqueda(o.label).startsWith(q));
      if (idx < 0) {
        idx = opcionesVisibles.findIndex((o) => normalizarBusqueda(o.label).includes(q));
      }
      if (idx >= 0) {
        if (open) {
          setHighlightedIdx(idx);
          centrarOpcion(idx);
        } else {
          const opt = opcionesVisibles[idx];
          if (opt) onChange(opt.value);
        }
      }
    }
  };

  const selected = options.find((o) => o.value === value);

  return (
    <div ref={wrapRef} onKeyDown={handleKeyDown} style={{ position: 'relative' }}>
      <button
        type="button"
        disabled={disabled}
        onClick={() => {
          if (disabled) return;
          setOpen((v) => {
            const next = !v;
            if (next && typeof window !== 'undefined' && wrapRef.current) {
              const rect = wrapRef.current.getBoundingClientRect();
              const expectedWidth = popoverWidth ?? (esJerarquico ? 340 : rect.width);
              setAlignRight(rect.left + expectedWidth > window.innerWidth - 16);
            }
            return next;
          });
        }}
        style={{
          width: '100%',
          height: '38px',
          padding: '0 12px',
          fontSize: '13.5px',
          fontWeight: 400,
          lineHeight: '1',
          boxSizing: 'border-box',
          borderRadius: '8px',
          border: '1px solid #cbd5e1',
          outline: 'none',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: '8px',
          textAlign: 'left',
          cursor: disabled ? 'not-allowed' : 'pointer',
          backgroundColor: disabled ? '#f8fafc' : (saved ? '#f1f5f9' : '#ffffff'),
          color: selected ? (saved ? '#475569' : '#0f172a') : '#94a3b8',
        }}
      >
        <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
          {selected ? (selected.badge ? `${selected.badge} · ${selected.label}` : selected.label) : placeholder}
        </span>
        <ChevronDown
          size={15}
          style={{
            color: '#64748b',
            flexShrink: 0,
            transform: open ? 'rotate(180deg)' : 'none',
            transition: 'transform 0.15s ease',
          }}
        />
      </button>

      {open && (
        <div
          style={{
            position: 'absolute',
            top: 'calc(100% + 6px)',
            left: alignRight ? 'auto' : 0,
            right: alignRight || !esJerarquico ? 0 : 'auto',
            minWidth: esJerarquico ? 'min(340px, calc(100vw - 32px))' : '100%',
            width: popoverWidth ? `${popoverWidth}px` : undefined,
            maxWidth: 'min(680px, calc(100vw - 32px))',
            zIndex: 1200,
            backgroundColor: '#ffffff',
            border: '1px solid #e2e8f0',
            borderRadius: '12px',
            boxShadow: '0 12px 28px -6px rgba(15, 23, 42, 0.14), 0 4px 12px -2px rgba(15, 23, 42, 0.06)',
            overflow: 'hidden',
          }}
        >
          {(hasBothScopes || searchable) && (
            <div
              style={{
                padding: '8px 10px 6px',
                borderBottom: '1px solid #f1f5f9',
                display: 'flex',
                flexDirection: 'column',
                gap: '6px',
                backgroundColor: '#ffffff',
              }}
            >
              {hasBothScopes && (
                <div
                  style={{
                    display: 'grid',
                    gridTemplateColumns: '1fr 1fr',
                    gap: '6px',
                    padding: '4px',
                    borderRadius: '9px',
                    backgroundColor: '#e2e8f0',
                    border: '1px solid #cbd5e1',
                  }}
                >
                  {([
                    { id: 'principal', label: `Sede principal (${countPrincipal})` },
                    { id: 'externas', label: `Sedes externas (${countExternas})` },
                  ] as const).map((tab) => {
                    const isTabActive = activeScope === tab.id;
                    return (
                      <button
                        key={tab.id}
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          setActiveScope(tab.id);
                        }}
                        style={{
                          padding: '6px 10px',
                          borderRadius: '6px',
                          border: isTabActive ? '1px solid #0284c7' : '1px solid #cbd5e1',
                          backgroundColor: isTabActive ? '#0284c7' : '#ffffff',
                          color: isTabActive ? '#ffffff' : '#1e293b',
                          boxShadow: isTabActive ? '0 1px 3px rgba(2, 132, 199, 0.28)' : '0 1px 1px rgba(15, 23, 42, 0.04)',
                          fontSize: '12px',
                          fontWeight: isTabActive ? 600 : 500,
                          cursor: 'pointer',
                          whiteSpace: 'nowrap',
                          transition: 'all 0.15s cubic-bezier(0.16, 1, 0.3, 1)',
                        }}
                      >
                        {tab.label}
                      </button>
                    );
                  })}
                </div>
              )}
              {searchable && (
                <div className="te-search">
                  <Search size={13} />
                  <input
                    ref={searchInputRef}
                    type="text"
                    placeholder={searchPlaceholder}
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                    aria-label={searchPlaceholder}
                    style={{
                      flex: 1,
                      minWidth: 0,
                      border: 'none',
                      outline: 'none',
                      background: 'transparent',
                      fontSize: '12.5px',
                      color: '#0f172a',
                    }}
                  />
                  {query && (
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        setQuery('');
                        searchInputRef.current?.focus();
                      }}
                      title="Limpiar búsqueda"
                      style={{
                        border: 'none',
                        background: 'transparent',
                        color: '#94a3b8',
                        cursor: 'pointer',
                        padding: 0,
                        display: 'inline-flex',
                        alignItems: 'center',
                      }}
                    >
                      <X size={13} />
                    </button>
                  )}
                </div>
              )}
            </div>
          )}
          <div
            ref={listRef}
            style={{
              maxHeight: '290px',
              overflowY: 'auto',
              overflowX: 'hidden',
              padding: esJerarquico ? '8px 14px 8px 8px' : '6px',
              display: 'flex',
              flexDirection: 'column',
              gap: '2px',
            }}
          >
            {opcionesVisibles.length === 0 ? (
              <div style={{ padding: '14px 10px', textAlign: 'center', fontSize: '12.5px', color: '#94a3b8' }}>
                Sin coincidencias
              </div>
            ) : (
              opcionesVisibles.map((opt, idx) => {
                const active = opt.value === value;
                const highlighted = idx === highlightedIdx;
                const tieneHijos = padresConHijos.has(opt.value);
                const estaExpandido = Boolean(query.trim()) || Boolean(expandidos[opt.value]);
                const nivel = opt.nivel ?? 1;
                const indentPx = esJerarquico && opt.value !== '' ? Math.max(0, nivel - 1) * 18 : 0;
                const esOpcionNeutra = esJerarquico && opt.value === '';
              return (
                <React.Fragment key={opt.value}>
                  <div
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      paddingLeft: `${indentPx}px`,
                      minWidth: 0,
                    }}
                  >
                    {esJerarquico && !esOpcionNeutra && (
                      tieneHijos ? (
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            setExpandidos((prev) => ({ ...prev, [opt.value]: !prev[opt.value] }));
                          }}
                          title={estaExpandido ? 'Contraer subáreas' : 'Desplegar subáreas'}
                          style={{
                            width: '24px',
                            height: '24px',
                            flexShrink: 0,
                            border: 'none',
                            background: 'transparent',
                            color: '#64748b',
                            cursor: 'pointer',
                            display: 'inline-flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            borderRadius: '6px',
                            marginRight: '2px',
                          }}
                        >
                          <ChevronRight
                            size={14}
                            style={{
                              transform: estaExpandido ? 'rotate(90deg)' : 'rotate(0deg)',
                              transition: 'transform 0.15s ease',
                            }}
                          />
                        </button>
                      ) : (
                        <span style={{ width: '26px', flexShrink: 0 }} />
                      )
                    )}
                    <button
                      ref={(el) => {
                        optionRefs.current[idx] = el;
                      }}
                      type="button"
                      onClick={() => {
                        onChange(opt.value);
                        setOpen(false);
                      }}
                      title={opt.badge ? `${opt.badge} · ${opt.label}` : opt.label}
                      style={{
                        flex: 1,
                        minWidth: 0,
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        gap: '10px',
                        padding: '8px 10px',
                        border: 'none',
                        borderRadius: '8px',
                        backgroundColor: active ? '#eff6ff' : (highlighted ? '#f8fafc' : 'transparent'),
                        color: active ? '#1d4ed8' : '#334155',
                        fontSize: '13.5px',
                        lineHeight: 1.35,
                        fontWeight: active ? 600 : (nivel === 1 && esJerarquico && !esOpcionNeutra ? 600 : 400),
                        cursor: 'pointer',
                        textAlign: 'left',
                        whiteSpace: 'nowrap',
                      }}
                      onMouseEnter={() => setHighlightedIdx(idx)}
                    >
                      <span style={{ display: 'flex', flexDirection: 'column', gap: '2px', minWidth: 0, flex: 1, overflow: 'hidden' }}>
                        <span style={{ display: 'inline-flex', alignItems: 'center', gap: '8px', minWidth: 0, overflow: 'hidden' }}>
                          <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{opt.label}</span>
                          {opt.badge && (
                            <span
                              style={{
                                fontSize: '11px',
                                fontWeight: 600,
                                color: active ? '#1d4ed8' : '#0369a1',
                                background: active ? '#dbeafe' : '#e0f2fe',
                                borderRadius: '5px',
                                padding: '2px 7px',
                                flexShrink: 0,
                                fontVariantNumeric: 'tabular-nums',
                              }}
                            >
                              {opt.badge}
                            </span>
                          )}
                        </span>
                        {opt.description && (
                          <span style={{ fontSize: '11.5px', fontWeight: 400, color: '#64748b', whiteSpace: 'normal', lineHeight: 1.35 }}>
                            {opt.description}
                          </span>
                        )}
                      </span>
                      <span style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', flexShrink: 0 }}>
                        {opt.infoTooltip && (
                          <span
                            title={opt.infoTooltip}
                            onClick={(e) => e.stopPropagation()}
                            style={{ display: 'inline-flex', alignItems: 'center', color: '#64748b', cursor: 'help' }}
                          >
                            <Info size={13} />
                          </span>
                        )}
                        {active && <Check size={14} style={{ flexShrink: 0 }} />}
                      </span>
                    </button>
                  </div>
                  {esOpcionNeutra && (
                    <div
                      style={{
                        margin: '4px 6px 2px',
                        paddingTop: '6px',
                        borderTop: '1px solid #f1f5f9',
                        fontSize: '10.5px',
                        fontWeight: 700,
                        letterSpacing: '0.06em',
                        textTransform: 'uppercase',
                        color: '#94a3b8',
                      }}
                    >
                      Estructura organizacional
                    </div>
                  )}
                </React.Fragment>
              );
            })
            )}
          </div>
          {esJerarquico && (
            <div
              onMouseDown={iniciarRedimension}
              title="Arrastrar para ajustar ancho del desplegable"
              style={{
                position: 'absolute',
                top: 0,
                right: 0,
                bottom: 0,
                width: '8px',
                cursor: 'ew-resize',
              }}
            />
          )}
        </div>
      )}
    </div>
  );
};

export default SelectEstilizado;
