import React, { useCallback, useEffect, useRef, useState } from 'react';
import { AlertTriangle, Bell, BellOff, Building2, CheckCheck, Clock, Info } from 'lucide-react';
import { supabase } from '../services/supabaseClient';
import { getScheduleAlertState } from '../shared/cronograma-core/scheduleMetrics';
import { getParametrosCronograma, workingDaysBetween } from '../services/gpCronogramaConfigService';
import {
  NOTIFICATIONS_STORAGE_KEY,
  type AppNotification,
  type NotificationPriority,
} from '../types';

const PRIORITY_ORDER: NotificationPriority[] = ['CRITICAL', 'PREVENTIVE', 'INFO'];
const PRIORITY_META: Record<NotificationPriority, { label: string; color: string; tone: 'critical' | 'preventive' | 'info' }> = {
  CRITICAL: { label: 'Críticas', color: '#dc2626', tone: 'critical' },
  PREVENTIVE: { label: 'Preventivas', color: '#d97706', tone: 'preventive' },
  INFO: { label: 'Informativas', color: '#2563eb', tone: 'info' },
};

type FilterTab = 'all' | 'unread' | 'critical';

const formatRelativeTime = (iso?: string): string => {
  if (!iso) return '';
  const ts = Date.parse(iso);
  if (Number.isNaN(ts)) return '';
  const diffMin = Math.max(0, Math.floor((Date.now() - ts) / 60000));
  if (diffMin < 1) return 'Ahora';
  if (diffMin < 60) return `Hace ${diffMin} min`;
  const diffHrs = Math.floor(diffMin / 60);
  if (diffHrs < 24) return `Hace ${diffHrs} h`;
  const diffDays = Math.floor(diffHrs / 24);
  if (diffDays < 7) return `Hace ${diffDays} d`;
  return new Date(ts).toLocaleDateString('es-PE', { day: '2-digit', month: 'short' });
};

/** Semilla inicial (equivale a las 3 alertas preventivas que mostraba el Topbar estático). */
const seedNotifications = (): AppNotification[] => {
  const now = new Date().toISOString();
  return [
     { id: 'seed-1', title: 'Paquete 1.6 vence en 48h', description: 'Sedes pendientes de reporte.', priority: 'PREVENTIVE', category: 'hito_vencido', targetModule: 'cronograma', read: false, createdAt: now },
     { id: 'seed-2', title: 'Seguimiento territorial', description: 'Hay sedes sin actualización de avance esta semana.', priority: 'INFO', category: 'mencion', targetModule: 'sedes', read: false, createdAt: now },
     { id: 'seed-3', title: 'Revisión de línea base', description: 'Revisa desviaciones del cronograma maestro.', priority: 'CRITICAL', category: 'nudo_critico', targetModule: 'cronograma', read: false, createdAt: now },
  ];
};

const load = (): AppNotification[] => {
  try {
    const raw = localStorage.getItem(NOTIFICATIONS_STORAGE_KEY);
    if (raw !== null) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) return parsed;
      return [];
    }
    const seeded = seedNotifications();
    localStorage.setItem(NOTIFICATIONS_STORAGE_KEY, JSON.stringify(seeded));
    return seeded;
  } catch {
    /* almacenamiento no disponible */
  }
  return seedNotifications();
};

export const pushAppNotification = (notification: AppNotification): void => {
  try {
    const raw = localStorage.getItem(NOTIFICATIONS_STORAGE_KEY);
    const current = raw === null ? [] : JSON.parse(raw);
    const notifications = Array.isArray(current) ? current : [];
    localStorage.setItem(NOTIFICATIONS_STORAGE_KEY, JSON.stringify([...notifications, notification]));
    window.dispatchEvent(new CustomEvent('qaway-gp-notifications-updated'));
  } catch {
    /* almacenamiento no disponible */
  }
};

/** Sincroniza alertas reales (por vencer y desvío crítico) hacia la campanita sin duplicados. */
export const syncScheduleAlertNotifications = (
  scheduleItems: Array<{
    id: string;
    code?: string | undefined;
    name: string;
    start?: string | undefined;
    end?: string | undefined;
    baselineStart?: string | undefined;
    baselineEnd?: string | undefined;
    progress: number;
    status: string;
    kind?: string | undefined;
    wbsNodeType?: string | undefined;
    gestor?: string | undefined;
  }>,
  todayIso: string,
): void => {
  if (!scheduleItems || scheduleItems.length === 0 || !todayIso) return;
  try {
    const params = getParametrosCronograma();
    const raw = localStorage.getItem(NOTIFICATIONS_STORAGE_KEY);
    const current: AppNotification[] = raw === null ? load() : JSON.parse(raw);
    const list = Array.isArray(current) ? [...current] : [];
    const existingIds = new Set(list.map((n) => n.id));
    const nowIso = new Date().toISOString();
    let added = 0;

    for (const it of scheduleItems) {
      if (added >= 12) break;
      const level = getScheduleAlertState(
        { ...it, start: it.start ?? '', end: it.end ?? '' },
        todayIso,
        params,
      );
      if (level !== 'por_vencer' && level !== 'desvio_critico') continue;
      const notifId = `sched-${level}-${it.id}-${todayIso}`;
      if (existingIds.has(notifId)) continue;
      existingIds.add(notifId);
      const label = it.code ? `${it.code} ${it.name}` : it.name;
      if (level === 'desvio_critico') {
        list.unshift({
          id: notifId,
          title: `Desvío crítico: ${label}`,
          description: `Supera el umbral de ${params.umbralDesvioCritico} días hábiles respecto a la Línea Base.${it.gestor ? ` Responsable: ${it.gestor}.` : ''}`,
          priority: 'CRITICAL',
          category: 'nudo_critico',
          targetModule: 'cronograma',
          targetEntityId: it.id,
          read: false,
          createdAt: nowIso,
        });
      } else {
        const restantes = it.end ? workingDaysBetween(todayIso, it.end, params.semanaLaboral) : 0;
        list.unshift({
          id: notifId,
          title: `Próximo vencimiento: ${label}`,
          description: restantes <= 0
            ? `Vence hoy (${it.end || todayIso}).${it.gestor ? ` Responsable: ${it.gestor}.` : ''}`
            : `Faltan ${restantes} día${restantes === 1 ? '' : 's'} hábiles (vence ${it.end}).${it.gestor ? ` Responsable: ${it.gestor}.` : ''}`,
          priority: 'PREVENTIVE',
          category: 'hito_vencido',
          targetModule: 'cronograma',
          targetEntityId: it.id,
          read: false,
          createdAt: nowIso,
        });
      }
      added += 1;
    }

    if (added > 0) {
      localStorage.setItem(NOTIFICATIONS_STORAGE_KEY, JSON.stringify(list.slice(0, 60)));
      window.dispatchEvent(new CustomEvent('qaway-gp-notifications-updated'));
    }
  } catch {
    /* almacenamiento no disponible */
  }
};

interface NotificationPopoverProps {
  onSelectNotification?: ((notification: AppNotification) => void) | undefined;
  /** Empresa de la sesión: excluye avisos de otra empresa. Los legados sin tenant se conservan. */
  tenantId?: string | undefined;
}

type PendingInvite = {
  tenant_id: string;
  tenant_name: string;
  role: string;
  created_at: string;
};

export const NotificationPopover: React.FC<NotificationPopoverProps> = ({ onSelectNotification, tenantId }) => {
  const [items, setItems] = useState<AppNotification[]>(load);
  const [open, setOpen] = useState(false);
  const [filterTab, setFilterTab] = useState<FilterTab>('all');
  const [pendingInvites, setPendingInvites] = useState<PendingInvite[]>([]);
  const [respondingId, setRespondingId] = useState<string | null>(null);
  const ref = useRef<HTMLDivElement>(null);

  const loadPendingInvites = useCallback(async () => {
    if (!supabase) return;
    try {
      const { data, error } = await supabase.rpc('get_my_pending_invitations');
      if (!error && Array.isArray(data)) {
        setPendingInvites(data as PendingInvite[]);
      }
    } catch {
      /* sin sesión o RPC aún no desplegado */
    }
  }, []);

  useEffect(() => {
    void loadPendingInvites();
  }, [loadPendingInvites]);

  useEffect(() => {
    if (open) void loadPendingInvites();
  }, [open, loadPendingInvites]);

  const handleRespondInvite = async (inviteTenantId: string, accept: boolean) => {
    if (!supabase || respondingId) return;
    setRespondingId(inviteTenantId);
    try {
      const { data, error } = await supabase.rpc('respond_tenant_invitation', {
        p_tenant_id: inviteTenantId,
        p_accept: accept,
      });
      if (!error && data?.ok) {
        setPendingInvites((prev) => prev.filter((i) => i.tenant_id !== inviteTenantId));
        if (accept) {
          window.location.reload();
        }
      }
    } finally {
      setRespondingId(null);
    }
  };

  useEffect(() => {
    const onNotificationsUpdated = () => setItems(load());
    window.addEventListener('qaway-gp-notifications-updated', onNotificationsUpdated);
    return () => window.removeEventListener('qaway-gp-notifications-updated', onNotificationsUpdated);
  }, []);

  useEffect(() => {
    try {
      localStorage.setItem(NOTIFICATIONS_STORAGE_KEY, JSON.stringify(items));
    } catch {
      /* almacenamiento no disponible */
    }
  }, [items]);

  useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false);
    document.addEventListener('mousedown', onDown);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onDown);
      document.removeEventListener('keydown', onKey);
    };
  }, [open]);

  // El estado conserva TODOS los avisos: filtrar al leer y volver a guardar
  // borraría los de otras empresas. El filtro es solo de presentación.
  const esDelTenant = useCallback(
    (n: AppNotification) => !tenantId || !n.tenantId || n.tenantId === tenantId,
    [tenantId]
  );
  const visibles = items.filter(esDelTenant);
  const unread = visibles.filter((n) => !n.read).length;
  const totalBadge = unread + pendingInvites.length;
  const criticalCount = visibles.filter((n) => n.priority === 'CRITICAL').length;
  const filtradas = visibles.filter((n) => {
    if (filterTab === 'unread') return !n.read;
    if (filterTab === 'critical') return n.priority === 'CRITICAL';
    return true;
  });
  const markAll = useCallback(
    () => setItems((p) => p.map((n) => (esDelTenant(n) ? { ...n, read: true } : n))),
    [esDelTenant]
  );
  const markOne = (notification: AppNotification) => {
    setItems((p) => p.map((n) => (n.id === notification.id ? { ...n, read: true } : n)));
    onSelectNotification?.(notification);
  };

  return (
    <div ref={ref} style={{ position: 'relative', display: 'inline-flex' }}>
      <button
        type="button"
        className="qm-topbar-btn"
        style={{ position: 'relative' }}
        aria-label={`Notificaciones${totalBadge ? `, ${totalBadge} sin leer` : ''}`}
        aria-expanded={open}
        title="Notificaciones y alertas preventivas"
        onClick={() => setOpen((v) => !v)}
      >
        <Bell size={18} />
        {totalBadge > 0 && (
          <span className="qm-notif-badge">
            {totalBadge > 99 ? '99+' : totalBadge}
          </span>
        )}
      </button>

      {open && (
        <div
          role="dialog"
          aria-label="Centro de notificaciones"
          className="qm-notif-panel"
        >
          <div className="qm-notif-header">
            <div className="qm-notif-title-wrap">
              <h3 className="qm-notif-title">Notificaciones</h3>
              {totalBadge > 0 && <span className="qm-notif-count-pill">{totalBadge}</span>}
            </div>
            <button
              type="button"
              onClick={markAll}
              disabled={unread === 0}
              className="qm-notif-mark-all"
            >
              <CheckCheck size={14} aria-hidden="true" />
              <span>Marcar todo como leído</span>
            </button>
          </div>

          <div className="qm-notif-tabs" role="tablist" aria-label="Filtrar notificaciones">
            <button
              type="button"
              role="tab"
              aria-selected={filterTab === 'all'}
              className={`qm-notif-tab ${filterTab === 'all' ? 'active' : ''}`}
              onClick={() => setFilterTab('all')}
            >
              <span>Todas</span>
              <span className="qm-notif-tab-badge">{visibles.length}</span>
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={filterTab === 'unread'}
              className={`qm-notif-tab ${filterTab === 'unread' ? 'active' : ''}`}
              onClick={() => setFilterTab('unread')}
            >
              <span>Sin leer</span>
              <span className="qm-notif-tab-badge">{unread}</span>
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={filterTab === 'critical'}
              className={`qm-notif-tab ${filterTab === 'critical' ? 'active' : ''}`}
              onClick={() => setFilterTab('critical')}
            >
              <span>Críticas</span>
              <span className="qm-notif-tab-badge">{criticalCount}</span>
            </button>
          </div>

          <div className="qm-notif-body">
            {pendingInvites.length > 0 && (
              <div style={{ padding: '8px 10px', borderBottom: '1px solid #e2e8f0', background: '#f8fafc' }}>
                <div className="qm-notif-group-head" style={{ color: '#0284c7', padding: '2px 2px 6px' }}>
                  <span>Invitaciones a empresas</span>
                  <span className="qm-notif-group-count">{pendingInvites.length}</span>
                </div>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                  {pendingInvites.map((inv) => {
                    const busy = respondingId === inv.tenant_id;
                    return (
                      <div
                        key={inv.tenant_id}
                        style={{
                          padding: '10px',
                          borderRadius: '8px',
                          background: '#ffffff',
                          border: '1px solid #bfdbfe',
                          display: 'flex',
                          flexDirection: 'column',
                          gap: '8px',
                        }}
                      >
                        <div style={{ display: 'flex', alignItems: 'flex-start', gap: '8px' }}>
                          <span className="qm-notif-icon info" aria-hidden="true" style={{ flexShrink: 0 }}>
                            <Building2 size={15} />
                          </span>
                          <div style={{ fontSize: '12.5px', color: '#0f172a', lineHeight: 1.4 }}>
                            <b>{inv.tenant_name}</b> te invita a participar como <b>{inv.role}</b>.
                          </div>
                        </div>
                        <div style={{ display: 'flex', gap: '8px', justifyContent: 'flex-end' }}>
                          <button
                            type="button"
                            disabled={busy}
                            onClick={() => void handleRespondInvite(inv.tenant_id, false)}
                            style={{
                              padding: '5px 10px',
                              borderRadius: '6px',
                              border: '1px solid #fecaca',
                              background: '#fef2f2',
                              color: '#b91c1c',
                              fontSize: '12px',
                              fontWeight: 600,
                              cursor: busy ? 'not-allowed' : 'pointer',
                              opacity: busy ? 0.6 : 1,
                            }}
                          >
                            Rechazar
                          </button>
                          <button
                            type="button"
                            disabled={busy}
                            onClick={() => void handleRespondInvite(inv.tenant_id, true)}
                            style={{
                              padding: '5px 12px',
                              borderRadius: '6px',
                              border: '1px solid #0284c7',
                              background: '#0284c7',
                              color: '#ffffff',
                              fontSize: '12px',
                              fontWeight: 600,
                              cursor: busy ? 'not-allowed' : 'pointer',
                              opacity: busy ? 0.6 : 1,
                            }}
                          >
                            {busy ? 'Procesando…' : 'Aceptar'}
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}
            {filtradas.length === 0 && pendingInvites.length === 0 ? (
              <div className="qm-notif-empty">
                <BellOff size={22} style={{ color: '#94a3b8' }} aria-hidden="true" />
                <span>
                  {filterTab === 'unread'
                    ? 'Estás al día. No hay notificaciones sin leer.'
                    : filterTab === 'critical'
                      ? 'Sin alertas críticas pendientes.'
                      : 'Sin notificaciones.'}
                </span>
              </div>
            ) : (
              PRIORITY_ORDER.map((p) => {
                const group = filtradas.filter((n) => n.priority === p);
                if (!group.length) return null;
                const meta = PRIORITY_META[p];
                const IconComp = p === 'CRITICAL' ? AlertTriangle : p === 'PREVENTIVE' ? Clock : Info;
                return (
                  <div key={p}>
                    <div className="qm-notif-group-head" style={{ color: meta.color }}>
                      <span>{meta.label}</span>
                      <span className="qm-notif-group-count">{group.length}</span>
                    </div>
                    {group.map((n) => {
                      const relTime = formatRelativeTime(n.createdAt);
                      return (
                        <button
                          key={n.id}
                          type="button"
                          onClick={() => markOne(n)}
                          className={`qm-notif-item ${n.read ? '' : 'unread'}`}
                        >
                          <span className={`qm-notif-icon ${meta.tone}`} aria-hidden="true">
                            <IconComp size={15} />
                          </span>
                          <span className="qm-notif-content">
                            <span className="qm-notif-row-top">
                              <span className="qm-notif-item-title">{n.title}</span>
                              {!n.read && <span className="qm-notif-dot" aria-label="Sin leer" />}
                            </span>
                            {n.description && (
                              <span className="qm-notif-item-desc">{n.description}</span>
                            )}
                            {relTime && <span className="qm-notif-item-time">{relTime}</span>}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                );
              })
            )}
          </div>
        </div>
      )}
    </div>
  );
};

export default NotificationPopover;
