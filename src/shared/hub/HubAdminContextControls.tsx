import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Building2,
  Check,
  ChevronDown,
  FolderKanban,
  LayoutGrid,
  MessageSquare,
  Package,
  Search,
  ShieldCheck,
  Stethoscope,
  GraduationCap,
  Home,
  X,
} from 'lucide-react';

export interface HubTenantItem {
  id: string;
  name: string;
  client_code?: string | null;
  status?: string | null;
  active_apps?: string[] | null;
}

export interface HubAppItem {
  slug: string;
  label: string;
  href: string;
  icon: 'panel' | 'proyectos' | 'crm' | 'inventario' | 'clinicas' | 'academy';
}

export const HUB_APPS_CATALOG: HubAppItem[] = [
  { slug: 'panel', label: 'Panel Hub', href: '/hub/panel', icon: 'panel' },
  { slug: 'proyectos', label: 'Gestor de Proyectos', href: '/hub/gestor_proyectos', icon: 'proyectos' },
  { slug: 'crm', label: 'CRM Comercial', href: '/hub/crm', icon: 'crm' },
  { slug: 'inventario', label: 'Inventario & ERP', href: '/hub/inventario', icon: 'inventario' },
  { slug: 'clinicas', label: 'Clínicas', href: '/hub/clinica', icon: 'clinicas' },
  { slug: 'academy', label: 'Academy', href: '/academy/app/panel', icon: 'academy' },
];

function renderAppIcon(icon: HubAppItem['icon']) {
  switch (icon) {
    case 'panel':
      return <ShieldCheck className="w-4 h-4 text-[#ff4b0b]" />;
    case 'proyectos':
      return <FolderKanban className="w-4 h-4 text-blue-600" />;
    case 'crm':
      return <MessageSquare className="w-4 h-4 text-emerald-600" />;
    case 'inventario':
      return <Package className="w-4 h-4 text-amber-600" />;
    case 'clinicas':
      return <Stethoscope className="w-4 h-4 text-cyan-600" />;
    case 'academy':
      return <GraduationCap className="w-4 h-4 text-violet-600" />;
  }
}

export interface HubAdminContextControlsProps {
  currentAppSlug: string;
  activeTenantId?: string | null;
  activeTenantName?: string | null;
  tenants: HubTenantItem[];
  onSelectTenant: (tenantId: string) => void | Promise<void>;
  onNavigateApp?: (href: string) => void;
  quickLinks?: Array<{ label: string; hint?: string; onSelect: () => void }>;
}

export function HubAdminContextControls({
  currentAppSlug,
  activeTenantId,
  activeTenantName,
  tenants,
  onSelectTenant,
  onNavigateApp,
  quickLinks = [],
}: HubAdminContextControlsProps) {
  const [appsOpen, setAppsOpen] = useState(false);
  const [tenantOpen, setTenantOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [tenantQuery, setTenantQuery] = useState('');
  const [onlyCurrentApp, setOnlyCurrentApp] = useState(false);
  const [globalQuery, setGlobalQuery] = useState('');

  const appsRef = useRef<HTMLDivElement>(null);
  const tenantRef = useRef<HTMLDivElement>(null);
  const searchInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const onDocClick = (e: MouseEvent) => {
      const target = e.target as Node;
      if (appsRef.current && !appsRef.current.contains(target)) setAppsOpen(false);
      if (tenantRef.current && !tenantRef.current.contains(target)) setTenantOpen(false);
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setSearchOpen((prev) => !prev);
        setAppsOpen(false);
        setTenantOpen(false);
      } else if (e.key === 'Escape') {
        setAppsOpen(false);
        setTenantOpen(false);
        setSearchOpen(false);
      }
    };
    document.addEventListener('mousedown', onDocClick);
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('mousedown', onDocClick);
      document.removeEventListener('keydown', onKeyDown);
    };
  }, []);

  useEffect(() => {
    if (searchOpen) {
      setTimeout(() => searchInputRef.current?.focus(), 20);
    } else {
      setGlobalQuery('');
    }
  }, [searchOpen]);

  const filteredTenants = useMemo(() => {
    const q = tenantQuery.trim().toLowerCase();
    return tenants.filter((t) => {
      if (onlyCurrentApp) {
        const apps = Array.isArray(t.active_apps) ? t.active_apps : [];
        if (!apps.includes(currentAppSlug)) return false;
      }
      if (!q) return true;
      return `${t.name || ''} ${t.client_code || ''}`.toLowerCase().includes(q);
    });
  }, [tenants, tenantQuery, onlyCurrentApp, currentAppSlug]);

  const filteredGlobalTenants = useMemo(() => {
    const q = globalQuery.trim().toLowerCase();
    if (!q) return tenants.slice(0, 6);
    return tenants
      .filter((t) => `${t.name || ''} ${t.client_code || ''}`.toLowerCase().includes(q))
      .slice(0, 8);
  }, [tenants, globalQuery]);

  const filteredQuickLinks = useMemo(() => {
    const q = globalQuery.trim().toLowerCase();
    if (!q) return quickLinks.slice(0, 5);
    return quickLinks.filter((l) => `${l.label} ${l.hint || ''}`.toLowerCase().includes(q));
  }, [quickLinks, globalQuery]);

  const navigateTo = (href: string) => {
    setAppsOpen(false);
    if (onNavigateApp) {
      onNavigateApp(href);
    } else {
      window.location.assign(href);
    }
  };

  return (
    <div className="hidden lg:flex items-center gap-1.5 mr-1">
      {/* 1. Waffle / Selector de Apps + Casita Hub */}
      <button
        type="button"
        onClick={() => navigateTo('/hub/panel')}
        title="Ir al Panel Hub"
        className="h-8 w-8 rounded-lg border border-slate-200 bg-slate-50 hover:bg-slate-100 text-slate-600 inline-flex items-center justify-center transition-colors"
      >
        <Home className="w-3.5 h-3.5" />
      </button>

      <div className="relative" ref={appsRef}>
        <button
          type="button"
          onClick={() => {
            setAppsOpen((v) => !v);
            setTenantOpen(false);
          }}
          title="Cambiar de aplicación"
          className="h-8 px-2.5 rounded-lg border border-slate-200 bg-slate-50 hover:bg-slate-100 text-slate-700 text-xs font-semibold inline-flex items-center gap-1.5 transition-colors"
        >
          <LayoutGrid className="w-3.5 h-3.5 text-slate-600" />
          <span>Apps</span>
          <ChevronDown className="w-3 h-3 text-slate-400" />
        </button>

        {appsOpen && (
          <div className="absolute right-0 top-[calc(100%+6px)] w-64 bg-white border border-slate-200 rounded-xl shadow-xl z-50 p-2">
            <div className="px-2 py-1 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
              Aplicaciones del Hub
            </div>
            <div className="mt-1 space-y-0.5">
              {HUB_APPS_CATALOG.map((app) => {
                const isCurrent = app.slug === currentAppSlug;
                return (
                  <button
                    key={app.slug}
                    type="button"
                    onClick={() => navigateTo(app.href)}
                    className={`w-full flex items-center justify-between px-2.5 py-2 rounded-lg text-xs transition-colors ${
                      isCurrent
                        ? 'bg-slate-100 text-slate-900 font-semibold'
                        : 'text-slate-700 hover:bg-slate-50 font-medium'
                    }`}
                  >
                    <span className="flex items-center gap-2 truncate">
                      {renderAppIcon(app.icon)}
                      <span className="truncate">{app.label}</span>
                    </span>
                    {isCurrent && <Check className="w-3.5 h-3.5 text-slate-700 shrink-0" />}
                  </button>
                );
              })}
            </div>
          </div>
        )}
      </div>

      {/* 2. Selector de Tenant con búsqueda + filtro por app */}
      <div className="relative" ref={tenantRef}>
        <button
          type="button"
          onClick={() => {
            setTenantOpen((v) => !v);
            setAppsOpen(false);
          }}
          title="Cambiar de empresa (Admin de Plataforma)"
          className="h-8 px-2.5 rounded-lg border border-slate-200 bg-slate-50 hover:bg-slate-100 text-slate-700 text-xs font-semibold inline-flex items-center gap-1.5 max-w-[200px] transition-colors"
        >
          <span className="w-2 h-2 rounded-full bg-emerald-500 shrink-0" />
          <span className="truncate">{activeTenantName || 'Seleccionar empresa'}</span>
          <ChevronDown className="w-3 h-3 text-slate-400 shrink-0" />
        </button>

        {tenantOpen && (
          <div className="absolute right-0 top-[calc(100%+6px)] w-80 bg-white border border-slate-200 rounded-xl shadow-xl z-50 p-2.5 text-xs">
            <div className="relative mb-2">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-2.5" />
              <input
                type="text"
                value={tenantQuery}
                onChange={(e) => setTenantQuery(e.target.value)}
                placeholder="Buscar empresa por nombre o código..."
                className="w-full bg-slate-50 border border-slate-200 rounded-lg pl-8 pr-2.5 py-1.5 text-xs text-slate-800 outline-none focus:border-slate-400"
                autoFocus
              />
            </div>

            <label className="flex items-center gap-2 px-1.5 py-1 mb-1.5 text-[11px] text-slate-600 cursor-pointer select-none">
              <input
                type="checkbox"
                checked={onlyCurrentApp}
                onChange={(e) => setOnlyCurrentApp(e.target.checked)}
                className="rounded border-slate-300"
              />
              <span>Solo empresas con esta app activa</span>
            </label>

            <div
              className="max-h-56 overflow-y-auto space-y-0.5 pr-1"
              style={{ scrollbarWidth: 'thin', scrollbarColor: '#cbd5e1 transparent' }}
            >
              {filteredTenants.length === 0 ? (
                <div className="px-2.5 py-3 text-center text-slate-400">
                  Sin empresas coincidentes
                </div>
              ) : (
                filteredTenants.map((t) => {
                  const selected = t.id === activeTenantId;
                  return (
                    <button
                      key={t.id}
                      type="button"
                      onClick={() => {
                        setTenantOpen(false);
                        void onSelectTenant(t.id);
                      }}
                      className={`w-full text-left px-2.5 py-2 rounded-lg flex items-center justify-between transition-colors ${
                        selected
                          ? 'bg-slate-900 text-white font-semibold'
                          : 'text-slate-700 hover:bg-slate-50 font-medium'
                      }`}
                    >
                      <span className="flex items-center gap-2 min-w-0 pr-2">
                        <Building2 className={`w-3.5 h-3.5 shrink-0 ${selected ? 'text-white' : 'text-slate-400'}`} />
                        <span className="truncate">{t.name}</span>
                        {t.client_code && (
                          <span className={`text-[10px] px-1.5 py-0.5 rounded ${selected ? 'bg-white/15 text-white' : 'bg-slate-100 text-slate-500'}`}>
                            {t.client_code}
                          </span>
                        )}
                      </span>
                      {selected && <Check className="w-3.5 h-3.5 shrink-0" />}
                    </button>
                  );
                })
              )}
            </div>
          </div>
        )}
      </div>

      {/* 3. Buscador rápido Ctrl+K */}
      <button
        type="button"
        onClick={() => setSearchOpen(true)}
        title="Búsqueda rápida (Ctrl+K)"
        className="h-8 px-2.5 rounded-lg border border-slate-200 bg-slate-50 hover:bg-slate-100 text-slate-500 text-xs inline-flex items-center gap-2 transition-colors"
      >
        <Search className="w-3.5 h-3.5 text-slate-400" />
        <span className="hidden xl:inline">Buscar...</span>
        <kbd className="px-1.5 py-0.5 text-[10px] font-semibold bg-white border border-slate-200 rounded text-slate-500">
          Ctrl K
        </kbd>
      </button>

      {searchOpen && (
        <div
          className="fixed inset-0 z-[100] bg-slate-900/35 backdrop-blur-[1px] flex items-start justify-center pt-20 px-4"
          onClick={() => setSearchOpen(false)}
        >
          <div
            className="w-full max-w-lg bg-white border border-slate-200 rounded-2xl shadow-2xl overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center gap-2.5 px-3.5 py-2.5 border-b border-slate-100">
              <Search className="w-4 h-4 text-slate-400 shrink-0" />
              <input
                ref={searchInputRef}
                type="text"
                value={globalQuery}
                onChange={(e) => setGlobalQuery(e.target.value)}
                placeholder="Buscar empresa, módulo o aplicación..."
                className="flex-1 text-sm text-slate-800 outline-none bg-transparent"
              />
              <button
                type="button"
                onClick={() => setSearchOpen(false)}
                className="p-1 rounded-md text-slate-400 hover:text-slate-600 hover:bg-slate-100"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="max-h-80 overflow-y-auto p-2 space-y-3 text-xs">
              {filteredQuickLinks.length > 0 && (
                <div>
                  <div className="px-2 py-1 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                    Módulos
                  </div>
                  {filteredQuickLinks.map((item) => (
                    <button
                      key={item.label}
                      type="button"
                      onClick={() => {
                        setSearchOpen(false);
                        item.onSelect();
                      }}
                      className="w-full text-left px-2.5 py-2 rounded-lg hover:bg-slate-50 text-slate-700 flex items-center justify-between"
                    >
                      <span className="font-medium">{item.label}</span>
                      {item.hint && <span className="text-[11px] text-slate-400">{item.hint}</span>}
                    </button>
                  ))}
                </div>
              )}

              <div>
                <div className="px-2 py-1 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                  Empresas ({filteredGlobalTenants.length})
                </div>
                {filteredGlobalTenants.map((t) => (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => {
                      setSearchOpen(false);
                      void onSelectTenant(t.id);
                    }}
                    className="w-full text-left px-2.5 py-2 rounded-lg hover:bg-slate-50 text-slate-700 flex items-center justify-between"
                  >
                    <span className="flex items-center gap-2 truncate">
                      <Building2 className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                      <span className="truncate font-medium">{t.name}</span>
                    </span>
                    {t.id === activeTenantId && (
                      <span className="text-[10px] font-semibold text-emerald-600">Activa</span>
                    )}
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
