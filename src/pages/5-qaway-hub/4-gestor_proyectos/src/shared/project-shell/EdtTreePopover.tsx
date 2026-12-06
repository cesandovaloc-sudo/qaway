import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Check, ChevronDown, ChevronRight } from 'lucide-react';

export interface EdtTreeNode {
  id: string;
  code?: string;
  name: string;
  parentId?: string;
  kind?: string;
  edtType?: string;
}

export interface EdtTreePopoverProps {
  items: EdtTreeNode[];
  activeItemId?: string;
  onSelectItem: (item: EdtTreeNode) => void;
  onClose?: () => void;
  title?: string;
  groupLabel?: string;
}

const formatEdtLabel = (code?: string, name?: string): string => {
  const c = (code || '').trim();
  const n = (name || '').trim();
  if (!c) return n;
  const prefix = c.endsWith('.') ? `${c} ` : `${c}. `;
  return `${prefix}${n}`;
};

const getTruncatedLabel = (label: string, currentWidth: number = 340, isChild: boolean = false): string => {
  if (!label) return '';
  const extraWidth = Math.max(0, currentWidth - 330);
  const baseChars = isChild ? 27 : 29;
  const maxChars = baseChars + Math.floor(extraWidth / 7.2);
  if (label.length > maxChars) {
    return `${label.slice(0, maxChars).trim()}...`;
  }
  return label;
};

/**
 * Desplegable jerárquico oficial de Componentes Rectores EDT y sus descendientes.
 * Reutiliza exactamente el diseño, sangrías, chevrones y badges del filtro maestro
 * de Cronograma para navegar entre Componentes, Productos y Paquetes de trabajo.
 */
export default function EdtTreePopover({
  items,
  activeItemId,
  onSelectItem,
  onClose,
  title = 'Componentes y Productos',
  groupLabel = 'Componentes Rectores EDT',
}: EdtTreePopoverProps) {
  const popoverRef = useRef<HTMLDivElement>(null);
  const [popoverWidth, setPopoverWidth] = useState(350);

  const treeData = useMemo(() => {
    const childrenByParent = new Map<string, EdtTreeNode[]>();
    const itemById = new Map<string, EdtTreeNode>();
    items.forEach((it) => {
      itemById.set(it.id, it);
      if (it.parentId) {
        if (!childrenByParent.has(it.parentId)) childrenByParent.set(it.parentId, []);
        childrenByParent.get(it.parentId)!.push(it);
      }
    });

    const roots = items.filter((x) => !x.parentId && (x.kind === 'hito' || x.edtType === 'COMPONENTE' || Boolean(x.code)));
    const fallbackRoots = roots.length > 0 ? roots : items.filter((x) => !x.parentId);

    const subtreeCountMap = new Map<string, number>();
    const countSubtree = (id: string, visiting = new Set<string>()): number => {
      if (subtreeCountMap.has(id)) return subtreeCountMap.get(id)!;
      if (visiting.has(id)) return 1;
      visiting.add(id);
      const children = childrenByParent.get(id) || [];
      let total = 1;
      for (const ch of children) total += countSubtree(ch.id, visiting);
      visiting.delete(id);
      subtreeCountMap.set(id, total);
      return total;
    };
    fallbackRoots.forEach((r) => countSubtree(r.id));

    return { childrenByParent, itemById, roots: fallbackRoots, subtreeCountMap };
  }, [items]);

  // Expandir automáticamente la rama del elemento activo al abrir
  const [expandedIds, setExpandedIds] = useState<Record<string, boolean>>(() => {
    const initial: Record<string, boolean> = {};
    if (!activeItemId) return initial;
    let curr = treeData.itemById.get(activeItemId);
    const seen = new Set<string>();
    while (curr?.parentId && !seen.has(curr.parentId)) {
      seen.add(curr.parentId);
      initial[curr.parentId] = true;
      curr = treeData.itemById.get(curr.parentId);
    }
    return initial;
  });

  useEffect(() => {
    const handleOutside = (e: MouseEvent) => {
      if (popoverRef.current && !popoverRef.current.contains(e.target as Node)) {
        onClose?.();
      }
    };
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose?.();
    };
    document.addEventListener('mousedown', handleOutside);
    document.addEventListener('keydown', handleKey);
    return () => {
      document.removeEventListener('mousedown', handleOutside);
      document.removeEventListener('keydown', handleKey);
    };
  }, [onClose]);

  const handleResizeMouseDown = useCallback(
    (e: React.MouseEvent) => {
      e.preventDefault();
      e.stopPropagation();
      const startX = e.clientX;
      const startW = popoverWidth;
      const onMove = (ev: MouseEvent) => {
        const nextW = Math.max(300, Math.min(540, startW + (ev.clientX - startX)));
        setPopoverWidth(nextW);
      };
      const onUp = () => {
        window.removeEventListener('mousemove', onMove);
        window.removeEventListener('mouseup', onUp);
      };
      window.addEventListener('mousemove', onMove);
      window.addEventListener('mouseup', onUp);
    },
    [popoverWidth]
  );

  const renderChildNode = (node: EdtTreeNode, depth: number): React.ReactNode => {
    const children = treeData.childrenByParent.get(node.id) || [];
    const hasChildren = children.length > 0;
    const isExpanded = Boolean(expandedIds[node.id]);
    const isSelected = activeItemId === node.id;
    const label = formatEdtLabel(node.code, node.name);

    return (
      <React.Fragment key={node.id}>
        <div
          className={`filter-item-btn filter-item-check ${isSelected ? 'selected' : ''}`}
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            padding: '8px 8px',
            borderRadius: '6px',
            cursor: 'pointer',
            background: isSelected ? '#eff6ff' : 'transparent',
          }}
          onClick={() => {
            onSelectItem(node);
            onClose?.();
          }}
          title={label}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 6, flex: 1, minWidth: 0 }}>
            <div style={{ width: 24 * depth, flexShrink: 0 }} aria-hidden="true" />
            {hasChildren && (
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  setExpandedIds((prev) => ({ ...prev, [node.id]: !prev[node.id] }));
                }}
                style={{
                  background: 'none',
                  border: 'none',
                  padding: '2px',
                  margin: 0,
                  cursor: 'pointer',
                  display: 'inline-flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  color: '#64748b',
                  borderRadius: '4px',
                  flexShrink: 0,
                  lineHeight: 1,
                }}
                title={isExpanded ? 'Colapsar subniveles' : 'Desplegar subniveles'}
                aria-expanded={isExpanded}
              >
                {isExpanded ? <ChevronDown size={14} /> : <ChevronRight size={14} />}
              </button>
            )}
            <span className={`filter-checkbox ${isSelected ? 'checked' : ''}`} style={{ flexShrink: 0 }}>
              {isSelected && <Check size={10} strokeWidth={3} />}
            </span>
            <span
              className="filter-item-text"
              style={{ whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis', flex: 1, minWidth: 0 }}
            >
              <span
                style={{
                  fontSize: '13px',
                  lineHeight: 1.35,
                  color: isSelected ? '#0066ff' : '#1e293b',
                  fontWeight: isSelected ? 650 : 500,
                  whiteSpace: 'nowrap',
                  overflow: 'hidden',
                  textOverflow: 'ellipsis',
                  display: 'block',
                }}
              >
                {getTruncatedLabel(label, popoverWidth, true)}
              </span>
            </span>
          </div>
          {hasChildren && (
            <span className="wbs-level-badge" style={{ marginLeft: 6, flexShrink: 0 }}>
              {children.length}
            </span>
          )}
        </div>
        {hasChildren && isExpanded && children.map((ch) => renderChildNode(ch, depth + 1))}
      </React.Fragment>
    );
  };

  return (
    <div
      ref={popoverRef}
      className="filter-card-popover"
      style={{
        position: 'absolute',
        top: 'calc(100% + 6px)',
        left: 0,
        width: `${popoverWidth}px`,
        zIndex: 9999,
        background: '#ffffff',
        border: '1px solid #e2e8f0',
        borderRadius: '12px',
        padding: '10px',
        boxShadow: '0 14px 32px rgba(15, 23, 42, 0.14)',
      }}
      onClick={(e) => e.stopPropagation()}
    >
      <div
        onMouseDown={handleResizeMouseDown}
        title="Arrastra para ajustar el ancho"
        style={{
          position: 'absolute',
          top: 8,
          right: 0,
          bottom: 8,
          width: 6,
          cursor: 'ew-resize',
          zIndex: 20,
          background: 'transparent',
        }}
      />

      <div className="filter-popover-title filter-popover-title-row">
        <span>{title}</span>
      </div>

      <div className="filter-popover-list" style={{ maxHeight: 380, overflowX: 'hidden', overflowY: 'auto' }}>
        <div className="filter-popover-group-label" style={{ marginTop: 4 }}>
          <span>{groupLabel}</span>
        </div>

        {treeData.roots.map((comp) => {
          const children = treeData.childrenByParent.get(comp.id) || [];
          const isExpanded = Boolean(expandedIds[comp.id]);
          const isSelected = activeItemId === comp.id;
          const totalItems = treeData.subtreeCountMap.get(comp.id) ?? 1;
          const compLabel = formatEdtLabel(comp.code, comp.name);

          return (
            <React.Fragment key={comp.id}>
              <div
                className={`filter-item-btn filter-item-check ${isSelected ? 'selected' : ''}`}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  padding: '7px 8px',
                  borderRadius: '6px',
                  cursor: 'pointer',
                  background: isSelected ? '#eff6ff' : 'transparent',
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: 6, flex: 1, minWidth: 0 }}>
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      setExpandedIds((prev) => ({ ...prev, [comp.id]: !prev[comp.id] }));
                    }}
                    style={{
                      background: 'none',
                      border: 'none',
                      padding: '2px',
                      margin: 0,
                      cursor: 'pointer',
                      display: 'inline-flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      color: '#64748b',
                      borderRadius: '4px',
                      flexShrink: 0,
                      lineHeight: 1,
                    }}
                    title={isExpanded ? 'Colapsar productos' : 'Desplegar productos'}
                    aria-expanded={isExpanded}
                  >
                    {isExpanded ? <ChevronDown size={14} /> : <ChevronRight size={14} />}
                  </button>
                  <div
                    style={{ display: 'flex', alignItems: 'center', gap: 8, flex: 1, minWidth: 0, cursor: 'pointer' }}
                    onClick={() => {
                      onSelectItem(comp);
                      onClose?.();
                    }}
                    title={compLabel}
                  >
                    <span className={`filter-checkbox ${isSelected ? 'checked' : ''}`} style={{ flexShrink: 0 }}>
                      {isSelected && <Check size={10} strokeWidth={3} />}
                    </span>
                    <span
                      className="filter-item-text"
                      style={{ whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis', flex: 1, minWidth: 0 }}
                    >
                      <strong
                        style={{
                          fontWeight: 600,
                          fontSize: '13px',
                          color: isSelected ? '#0066ff' : '#0f172a',
                          whiteSpace: 'nowrap',
                          overflow: 'hidden',
                          textOverflow: 'ellipsis',
                          display: 'block',
                        }}
                      >
                        {getTruncatedLabel(compLabel, popoverWidth, false)}
                      </strong>
                    </span>
                  </div>
                </div>
                <span className="wbs-level-badge" style={{ marginLeft: 6, flexShrink: 0 }}>
                  {totalItems}
                </span>
              </div>

              {isExpanded && children.map((child) => renderChildNode(child, 1))}
            </React.Fragment>
          );
        })}
      </div>
    </div>
  );
}
