import React, { useState, useRef, useEffect } from 'react';
import type { ModuleKey, UserRole } from '../types';
import { NotificationPopover } from './NotificationPopover';
import { supabase } from '../services/supabaseClient';
import { invalidarContexto } from '../services/contextoSesion';
import { invalidarPerfilGp } from '../services/gpPermisosService';
import { invalidarCacheAcceso } from '../../../../../router/sessionCache';
import type { PerfilVisible } from '../services/perfilVisibleService';
import { MODULE_LABELS } from '../config/navigation';
import {
  HubAdminContextControls,
  type HubTenantItem,
} from '../../../../../shared/hub/HubAdminContextControls';
import {
  Bell,
  Building2,
  Check,
  ChevronDown,
  ChevronRight,
  CircleHelp,
  LogOut,
  Mail,
  ShieldCheck,
  SlidersHorizontal,
  UserRound,
  PanelLeftClose,
  PanelLeftOpen,
  Menu,
} from 'lucide-react';

interface TopbarProps {
  activeModule: ModuleKey;
  userRole: UserRole;
  onChangeRole: (role: UserRole) => void;
  notify: (msg: string) => void;
  sidebarCollapsed?: boolean;
  onToggleSidebar?: () => void;
  /** Drawer móvil del sidebar (<768px): estado y apertura. */
  mobileNavOpen?: boolean;
  onOpenMobileNav?: () => void;
  activeProject?: {
    id: string;
    code: string;
    name: string;
    region: string;
    subtext?: string | undefined;
  } | undefined;
  /** Abrir Configuración en un tab concreto sin salir del shell del Gestor. */
  onOpenConfig?: (tab: 'perfil' | 'preferencias') => void;
  /** Perfil ya resuelto por App: el Topbar NO consulta ni muestra "Cargando...". */
  perfilVisible?: PerfilVisible | null | undefined;
  /** Empresas activas del usuario (para cambiar de tenant si pertenece a 2+). */
  tenantMemberships?: Array<{
    tenant_id: string;
    tenant_name: string;
    membership_role: string;
    is_active_context: boolean;
  }> | undefined;
  /** Etiqueta adicional en el breadcrumb (ej. "Ficha" al abrir un elemento). */
  breadcrumbDetail?: string | undefined;
  /** Acción al hacer clic en el módulo padre del breadcrumb (para volver desde Ficha). */
  onBreadcrumbModuleClick?: (() => void) | undefined;
}

export default function Topbar({
  activeModule,
  userRole,
  onChangeRole,
  notify,
  sidebarCollapsed = false,
  onToggleSidebar,
  mobileNavOpen = false,
  onOpenMobileNav,
  activeProject,
  onOpenConfig,
  perfilVisible,
  tenantMemberships = [],
  breadcrumbDetail,
  onBreadcrumbModuleClick,
}: TopbarProps) {
  const [isProfileMenuOpen, setIsProfileMenuOpen] = useState(false);
  const [avatarLoadError, setAvatarLoadError] = useState(false);
  const [isPlatformAdmin, setIsPlatformAdmin] = useState(false);
  const [adminTenants, setAdminTenants] = useState<HubTenantItem[]>([]);
  const dropdownRef = useRef<HTMLDivElement>(null);
  const profileTriggerRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    let alive = true;
    if (!supabase) return;
    supabase.rpc('gp_is_platform_admin').then(({ data }) => {
      if (!alive || !data) return;
      setIsPlatformAdmin(true);
      Promise.all([
        supabase!.from('tenants').select('id, name, client_code, status').order('name', { ascending: true }),
        supabase!.from('tenant_app_subscriptions').select('tenant_id, app_slug, status').in('status', ['active', 'trialing']),
      ]).then(([tRes, sRes]) => {
        if (!alive || !tRes.data) return;
        const appsByTenant = new Map<string, string[]>();
        for (const sub of (sRes.data ?? []) as Array<{ tenant_id: string; app_slug: string }>) {
          const list = appsByTenant.get(sub.tenant_id) ?? [];
          list.push(sub.app_slug);
          appsByTenant.set(sub.tenant_id, list);
        }
        setAdminTenants(
          (tRes.data as HubTenantItem[]).map((t) => ({
            ...t,
            active_apps: appsByTenant.get(t.id) ?? [],
          })),
        );
      });
    });
    return () => {
      alive = false;
    };
  }, []);

  const handleAdminSelectTenant = async (tenantId: string) => {
    if (!supabase || !tenantId || tenantId === perfilVisible?.tenantId) return;
    const { data: userData } = await supabase.auth.getUser();
    const uid = userData?.user?.id;
    if (uid) {
      await supabase
        .from('user_app_context')
        .upsert({ user_id: uid, active_tenant_id: tenantId }, { onConflict: 'user_id' });
    }
    invalidarContexto();
    invalidarPerfilGp();
    invalidarCacheAcceso();
    window.location.reload();
  };
  // Antes aquí había un estado "Cargando..." y una consulta propia (getUser +
  // users + tenants). Eso pintaba el nombre en blanco durante milisegundos.
  // Ahora App.tsx ya resolvió el perfil antes de montar el Topbar.
  const authProfile = {
    name: perfilVisible?.nombre || 'Usuario',
    email: perfilVisible?.email || '',
    roleLabel: perfilVisible?.roleLabel || 'Sesión activa',
    empresaLabel: perfilVisible?.empresaLabel || perfilVisible?.roleLabel || 'Sesión activa',
    initials: perfilVisible?.initials || '..',
    avatarUrl: avatarLoadError ? null : (perfilVisible?.avatarUrl || null),
  };

  useEffect(() => {
    setAvatarLoadError(false);
  }, [perfilVisible?.avatarUrl]);

  useEffect(() => {
    if (!supabase) return; // modo local explícito: sin redirección
    if (perfilVisible === null) {
      window.location.assign('/login');
      return;
    }
    const { data: { subscription } } = supabase.auth.onAuthStateChange((event) => {
      if (event === 'SIGNED_OUT') window.location.assign('/login');
    });
    return () => subscription?.unsubscribe();
  }, [perfilVisible]);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) {
        setIsProfileMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleSelectRole = (newRole: UserRole) => {
    if (newRole === userRole) return;
    onChangeRole(newRole);
    setIsProfileMenuOpen(false);
    notify(
      newRole === 'coordinador'
        ? 'Rol cambiado: Carlos Sandoval (Coordinador General · Creación de Proyectos y Gantt)'
        : 'Rol cambiado: María Salazar (Gestora de campo · Monitoreo Operativo)'
    );
  };

  const projectContext = activeProject?.subtext || activeProject?.region || 'Qaway Lab';
  const projectName = activeProject?.name || 'Proyecto';

  return (
    <header className="qm-topbar">
      {/* Botón de colapso/expansión del Sidebar + Breadcrumb dinámico sincronizado con el proyecto activo */}
      <div className="qm-topbar-left">
        {onOpenMobileNav && (
          <button
            type="button"
            className="qm-topbar-btn qm-mobile-menu-btn"
            onClick={onOpenMobileNav}
            title="Abrir menú"
            aria-label="Abrir menú"
            aria-expanded={mobileNavOpen}
            aria-controls="qm-sidebar-nav"
          >
            <Menu size={18} />
          </button>
        )}
        {onToggleSidebar && (
          <button
            type="button"
            className="qm-topbar-btn qm-btn-toggle-sidebar"
            onClick={onToggleSidebar}
            title={sidebarCollapsed ? 'Expandir panel lateral' : 'Colapsar panel lateral'}
            aria-label={sidebarCollapsed ? 'Expandir panel lateral' : 'Colapsar panel lateral'}
          >
            {sidebarCollapsed ? <PanelLeftOpen size={18} /> : <PanelLeftClose size={18} />}
          </button>
        )}
        <span>{projectContext}</span>
        <ChevronRight size={13} color="#94a3b8" />
        <span style={{ fontWeight: 650, color: '#0f172a' }}>{projectName}</span>
        <ChevronRight size={13} color="#94a3b8" />
        {breadcrumbDetail ? (
          <>
            {onBreadcrumbModuleClick ? (
              <button
                type="button"
                onClick={onBreadcrumbModuleClick}
                style={{
                  border: 'none',
                  background: 'none',
                  padding: 0,
                  font: 'inherit',
                  color: '#475569',
                  cursor: 'pointer',
                  fontWeight: 500,
                }}
                title={`Volver a ${MODULE_LABELS[activeModule] || 'módulo'}`}
              >
                {MODULE_LABELS[activeModule] || 'Panel'}
              </button>
            ) : (
              <span>{MODULE_LABELS[activeModule] || 'Panel'}</span>
            )}
            <ChevronRight size={13} color="#94a3b8" />
            <b>{breadcrumbDetail}</b>
          </>
        ) : (
          <b>{MODULE_LABELS[activeModule] || 'Panel'}</b>
        )}
      </div>

      {/* Acciones institucionales y conmutador de perfil en el extremo derecho */}
      <div className="qm-topbar-right" style={{ position: 'relative' }} ref={dropdownRef}>
        {isPlatformAdmin && (
          <HubAdminContextControls
            currentAppSlug="proyectos"
            activeTenantId={perfilVisible?.tenantId ?? null}
            activeTenantName={perfilVisible?.empresaLabel ?? null}
            tenants={adminTenants}
            onSelectTenant={handleAdminSelectTenant}
          />
        )}
        <button
          className="qm-topbar-btn"
          aria-label="Ayuda del sistema"
          title="Ayuda y documentación normativa"
          onClick={() =>
            notify('Guía oficial de uso del gestor de proyectos')
          }
        >
          <CircleHelp size={18} />
        </button>

        <NotificationPopover tenantId={perfilVisible?.tenantId || undefined} />

        {/* Botón de Perfil en Topbar */}
        <div
          ref={profileTriggerRef}
          className="qm-topbar-profile"
          onClick={() => setIsProfileMenuOpen((prev) => !prev)}
          title="Opciones de perfil institucional"
          style={{
            borderColor: isProfileMenuOpen ? '#0066ff' : '#e2e8f0',
            boxShadow: isProfileMenuOpen ? '0 0 0 3px rgba(0, 102, 255, 0.15)' : 'none',
            background: isProfileMenuOpen ? '#f8faff' : '#ffffff',
          }}
        >
          <div
            className="qm-topbar-avatar"
            style={{
              background: 'linear-gradient(135deg, #0066ff 0%, #0052cc 100%)',
              color: '#ffffff',
              boxShadow: '0 2px 6px rgba(0, 102, 255, 0.28)',
              overflow: 'hidden',
            }}
          >
            {authProfile.avatarUrl ? (
              <img
                src={authProfile.avatarUrl}
                alt={authProfile.name}
                style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }}
                onError={() => setAvatarLoadError(true)}
              />
            ) : (
              authProfile.initials
            )}
          </div>
          <div className="qm-topbar-profile-info">
            <b>{authProfile.name}</b>
            <small>{authProfile.roleLabel}</small>
          </div>
          <ChevronDown
            size={14}
            color="#64748b"
            style={{
              transform: isProfileMenuOpen ? 'rotate(180deg)' : 'none',
              transition: 'transform 0.2s cubic-bezier(0.16, 1, 0.3, 1)',
            }}
          />
        </div>

        {/* Menú Desplegable de Perfil */}
        {isProfileMenuOpen && (
          <div
            style={{
              position: 'absolute',
              top: '52px',
              right: '0',
              width: '310px',
              background: '#ffffff',
              borderRadius: '14px',
              border: '1px solid #e2e8f0',
              boxShadow: '0 16px 36px -4px rgba(15, 23, 42, 0.14), 0 4px 12px -2px rgba(15, 23, 42, 0.06)',
              zIndex: 9999,
              padding: '16px',
              display: 'flex',
              flexDirection: 'column',
              gap: '12px',
              animation: 'qmFadeInScale 0.18s cubic-bezier(0.16, 1, 0.3, 1)',
            }}
          >
            {/* Header de Usuario Activo */}
            <div style={{ display: 'flex', alignItems: 'center', gap: '12px', paddingBottom: '14px', borderBottom: '1px solid #f1f5f9' }}>
              <div
                style={{
                  width: '42px',
                  height: '42px',
                  borderRadius: '50%',
                  display: 'grid',
                  placeItems: 'center',
                  fontSize: '14px',
                  fontWeight: 800,
                  background: 'linear-gradient(135deg, #0066ff 0%, #0052cc 100%)',
                  color: '#ffffff',
                  boxShadow: '0 3px 8px rgba(0, 102, 255, 0.3)',
                  flexShrink: 0,
                  overflow: 'hidden',
                }}
              >
                {authProfile.avatarUrl ? (
                  <img
                    src={authProfile.avatarUrl}
                    alt={authProfile.name}
                    style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }}
                    onError={() => setAvatarLoadError(true)}
                  />
                ) : (
                  authProfile.initials
                )}
              </div>
              <div style={{ flex: 1, minWidth: 0 }}>
                <b style={{ fontSize: '14px', color: '#0f172a', display: 'block', fontWeight: 700, lineHeight: 1.3 }}>
                  {authProfile.name}
                </b>
                <span style={{ fontSize: '12px', color: '#64748b', display: 'block', textOverflow: 'ellipsis', overflow: 'hidden', whiteSpace: 'nowrap' }}>
                  {authProfile.email}
                </span>
                <span
                  style={{
                    display: 'inline-block',
                    fontSize: '11px',
                    fontWeight: 700,
                    padding: '2px 8px',
                    borderRadius: '6px',
                    background: '#eff6ff',
                    color: '#0066ff',
                    border: '1px solid #bfdbfe',
                    marginTop: '5px',
                    letterSpacing: '0.2px',
                  }}
                >
                  {authProfile.empresaLabel}
                </span>
              </div>
            </div>

            {/* Opciones de Perfil del Usuario */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: '4px', paddingBottom: '10px', borderBottom: '1px solid #f1f5f9' }}>
              <div style={{ fontSize: '10.5px', fontWeight: 800, letterSpacing: '0.6px', color: '#94a3b8', textTransform: 'uppercase', marginBottom: '4px', paddingLeft: '4px' }}>
                OPCIONES DE PERFIL
              </div>
              <button
                className="qm-profile-dropdown-item"
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '10px',
                  padding: '8px 10px',
                  border: 'none',
                  background: 'transparent',
                  color: '#334155',
                  fontSize: '13px',
                  fontWeight: 500,
                  borderRadius: '8px',
                  cursor: 'pointer',
                  textAlign: 'left',
                  transition: 'background 0.15s, color 0.15s',
                }}
                onMouseEnter={(e) => {
                  e.currentTarget.style.background = '#f8fafc';
                  e.currentTarget.style.color = '#0066ff';
                }}
                onMouseLeave={(e) => {
                  e.currentTarget.style.background = 'transparent';
                  e.currentTarget.style.color = '#334155';
                }}
                onClick={() => {
                  setIsProfileMenuOpen(false);
                  if (onOpenConfig) onOpenConfig('perfil');
                  else notify('Ficha institucional del usuario y permisos de sistema');
                }}
              >
                <div style={{ width: '28px', height: '28px', borderRadius: '7px', background: '#eff6ff', display: 'grid', placeItems: 'center', color: '#0066ff', flexShrink: 0 }}>
                  <UserRound size={15} />
                </div>
                <span>Mi perfil institucional</span>
              </button>
              <button
                className="qm-profile-dropdown-item"
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '10px',
                  padding: '8px 10px',
                  border: 'none',
                  background: 'transparent',
                  color: '#334155',
                  fontSize: '13px',
                  fontWeight: 500,
                  borderRadius: '8px',
                  cursor: 'pointer',
                  textAlign: 'left',
                  transition: 'background 0.15s, color 0.15s',
                }}
                onMouseEnter={(e) => {
                  e.currentTarget.style.background = '#f8fafc';
                  e.currentTarget.style.color = '#0066ff';
                }}
                onMouseLeave={(e) => {
                  e.currentTarget.style.background = 'transparent';
                  e.currentTarget.style.color = '#334155';
                }}
                onClick={() => {
                  setIsProfileMenuOpen(false);
                  if (onOpenConfig) onOpenConfig('preferencias');
                  else notify('Configuración de cuenta y notificaciones de sedes');
                }}
              >
                <div style={{ width: '28px', height: '28px', borderRadius: '7px', background: '#f1f5f9', display: 'grid', placeItems: 'center', color: '#475569', flexShrink: 0 }}>
                  <SlidersHorizontal size={15} />
                </div>
                <span>Preferencias de la cuenta</span>
              </button>
            </div>

            {tenantMemberships.length > 1 && (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '3px', padding: '6px 0', borderBottom: '1px solid #f1f5f9', marginBottom: '4px' }}>
                <div style={{ fontSize: '10.5px', fontWeight: 700, letterSpacing: '0.05em', color: '#94a3b8', padding: '4px 10px' }}>
                  CAMBIAR DE EMPRESA
                </div>
                {tenantMemberships.map((m) => {
                  const esActual = m.is_active_context || m.tenant_id === perfilVisible?.tenantId;
                  return (
                    <button
                      key={m.tenant_id}
                      type="button"
                      onClick={async () => {
                        if (esActual || !supabase) {
                          setIsProfileMenuOpen(false);
                          return;
                        }
                        const { error } = await supabase.rpc('set_active_tenant', { p_tenant_id: m.tenant_id });
                        if (!error) {
                          invalidarCacheAcceso();
                          invalidarContexto();
                          invalidarPerfilGp();
                          if (perfilVisible?.userId) {
                            window.sessionStorage.setItem('qaway_gp_tenant_confirmed', perfilVisible.userId);
                          }
                          window.location.reload();
                        }
                      }}
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        gap: '8px',
                        padding: '7px 10px',
                        border: 'none',
                        background: esActual ? '#eff6ff' : 'transparent',
                        color: esActual ? '#1d4ed8' : '#334155',
                        fontSize: '12.5px',
                        fontWeight: esActual ? 600 : 500,
                        borderRadius: '8px',
                        cursor: esActual ? 'default' : 'pointer',
                        textAlign: 'left',
                      }}
                    >
                      <span style={{ display: 'inline-flex', alignItems: 'center', gap: '8px', minWidth: 0 }}>
                        <Building2 size={14} style={{ flexShrink: 0, color: esActual ? '#2563eb' : '#64748b' }} />
                        <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{m.tenant_name}</span>
                      </span>
                      {esActual && <Check size={14} style={{ flexShrink: 0, color: '#2563eb' }} />}
                    </button>
                  );
                })}
              </div>
            )}

            {/* Cerrar sesión */}
            <div style={{ paddingTop: '2px' }}>
              <button
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '10px',
                  padding: '8px 10px',
                  border: 'none',
                  background: 'transparent',
                  color: '#dc2626',
                  fontSize: '13px',
                  fontWeight: 600,
                  borderRadius: '8px',
                  cursor: 'pointer',
                  textAlign: 'left',
                  width: '100%',
                  transition: 'background 0.15s',
                }}
                onMouseEnter={(e) => {
                  e.currentTarget.style.background = '#fef2f2';
                }}
                onMouseLeave={(e) => {
                  e.currentTarget.style.background = 'transparent';
                }}
                onClick={async () => {
                  setIsProfileMenuOpen(false);
                  window.sessionStorage.removeItem('qaway_gp_tenant_confirmed');
                  if (supabase) {
                    await supabase.auth.signOut();
                  }
                  window.location.assign('/login');
                }}
              >
                <div style={{ width: '28px', height: '28px', borderRadius: '7px', background: '#fee2e2', display: 'grid', placeItems: 'center', color: '#dc2626', flexShrink: 0 }}>
                  <LogOut size={15} />
                </div>
                <span>Cerrar sesión</span>
              </button>
            </div>
          </div>
        )}
      </div>
    </header>
  );
}
