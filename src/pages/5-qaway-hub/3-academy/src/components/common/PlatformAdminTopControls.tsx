import { useEffect, useRef, useState } from 'react'
import { ChevronDown, LayoutGrid, Search, X } from 'lucide-react'
import { supabase } from '@/lib/supabase'
import { consultaCacheada } from '../../../../../../router/sessionCache'
import { AppSwitcherDropdown } from '../../../../1-crm/src/shared/components/AppSwitcherDropdown'

interface TenantOption {
  id: string
  name: string
  client_code: string | null
}

interface ScopedTenant {
  id: string
  name: string
}

const SCOPED_TENANT_KEY = 'qaway.scopedTenant'

function readScopedTenant(): ScopedTenant | null {
  try {
    const raw = sessionStorage.getItem(SCOPED_TENANT_KEY)
    return raw ? (JSON.parse(raw) as ScopedTenant) : null
  } catch {
    return null
  }
}

export default function PlatformAdminTopControls() {
  const [isWaffleOpen, setIsWaffleOpen] = useState(false)
  const [isTenantOpen, setIsTenantOpen] = useState(false)
  const [tenantOptions, setTenantOptions] = useState<TenantOption[] | null>(null)
  const [tenantSearch, setTenantSearch] = useState('')
  const [tenantLoading, setTenantLoading] = useState(false)
  const [scopedTenant, setScopedTenant] = useState<ScopedTenant | null>(() => readScopedTenant())
  const tenantWrapRef = useRef<HTMLDivElement | null>(null)

  useEffect(() => {
    if (!isTenantOpen) return
    const term = tenantSearch.trim()
    if (term.length < 2) {
      setTenantOptions([])
      return
    }
    let alive = true
    const timer = window.setTimeout(async () => {
      setTenantLoading(true)
      try {
        const { data: app, error: appError } = await supabase
          .from('app_catalog')
          .select('id')
          // El slug registrado en el catálogo central es "academia".
          .eq('slug', 'academia')
          .maybeSingle()
        if (appError || !app?.id) throw appError || new Error('Academy no está registrada en app_catalog')

        // La autorización se resuelve primero en tenant_app_subscriptions; nunca
        // se descarga el catálogo completo de tenants al abrir el header.
        const { data, error } = await supabase
          .from('tenant_app_subscriptions')
          .select('tenant:tenants!inner(id, name, client_code)')
          .eq('app_id', app.id)
          .in('status', ['active', 'trialing'])
          .or(`name.ilike.%${term.replace(/[%_,]/g, '')}%,client_code.ilike.%${term.replace(/[%_,]/g, '')}%`, { foreignTable: 'tenants' })
          .limit(20)
        if (error) throw error
        const tenants = (data || [])
          .map((row) => Array.isArray(row.tenant) ? row.tenant[0] : row.tenant)
          .filter(Boolean) as TenantOption[]
        if (alive) setTenantOptions(tenants)
      } catch {
        if (alive) setTenantOptions([])
      } finally {
        if (alive) setTenantLoading(false)
      }
    }, 300)
    return () => {
      alive = false
      window.clearTimeout(timer)
    }
  }, [isTenantOpen, tenantSearch])

  useEffect(() => {
    if (!isTenantOpen) return
    const handleOutside = (e: MouseEvent) => {
      if (tenantWrapRef.current && !tenantWrapRef.current.contains(e.target as Node)) {
        setIsTenantOpen(false)
      }
    }
    const handleEscape = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setIsTenantOpen(false)
    }
    document.addEventListener('mousedown', handleOutside)
    document.addEventListener('keydown', handleEscape)
    return () => {
      document.removeEventListener('mousedown', handleOutside)
      document.removeEventListener('keydown', handleEscape)
    }
  }, [isTenantOpen])

  function selectTenant(next: ScopedTenant | null) {
    setScopedTenant(next)
    try {
      if (next) {
        sessionStorage.setItem(SCOPED_TENANT_KEY, JSON.stringify(next))
      } else {
        sessionStorage.removeItem(SCOPED_TENANT_KEY)
      }
    } catch {
      // Ignorar si sessionStorage no está disponible
    }
    window.dispatchEvent(new CustomEvent('qaway:tenant-changed', { detail: next }))
    setIsTenantOpen(false)
  }

  return (
    <div className="flex items-center gap-2 shrink-0">
      {/* Botón 2: Waffle App Switcher (mismo comportamiento que Panel / CRM, estilo Academy) */}
      <div className="relative">
        <button
          type="button"
          onClick={() => {
            setIsWaffleOpen((prev) => !prev)
            setIsTenantOpen(false)
          }}
          className="group flex h-9 items-center gap-2 rounded-full border border-surface-200 bg-white px-3 text-surface-700 transition-all duration-200 hover:border-surface-300 hover:bg-surface-100 cursor-pointer"
          title="Ecosistema de Aplicaciones"
          aria-expanded={isWaffleOpen}
        >
          <span className="grid h-4 w-4 grid-cols-3 place-items-center gap-[3px]">
            {Array.from({ length: 9 }).map((_, idx) => (
              <span
                key={idx}
                className="h-[3px] w-[3px] rounded-full bg-surface-500 transition-colors group-hover:bg-primary-600"
              />
            ))}
          </span>
          <span className="max-w-0 overflow-hidden whitespace-nowrap text-sm font-bold text-surface-900 transition-all duration-300 group-hover:max-w-16">
            Apps
          </span>
          <ChevronDown
            className={`h-3.5 w-3.5 text-surface-400 transition-transform duration-200 group-hover:text-surface-700 ${
              isWaffleOpen ? 'rotate-180' : ''
            }`}
          />
        </button>

        <AppSwitcherDropdown
          isOpen={isWaffleOpen}
          onClose={() => setIsWaffleOpen(false)}
          allowedAppSlugs={null}
        />
      </div>

      {/* Botón 3: Selector Global / Marca (Qaway Lab Global) */}
      <div ref={tenantWrapRef} className="relative">
        <button
          type="button"
           onClick={() => {
             setIsTenantOpen((prev) => !prev)
             setIsWaffleOpen(false)
             if (!isTenantOpen) setTenantSearch('')
           }}
          className="flex h-9 items-center gap-2 rounded-full border border-surface-200 bg-white px-3 text-sm font-bold text-surface-800 transition-colors hover:border-surface-300 hover:bg-surface-100 focus:outline-none focus:ring-2 focus:ring-primary-600/20 cursor-pointer"
          title="Seleccionar marca (ver como)"
          aria-expanded={isTenantOpen}
        >
          <span className="h-2 w-2 shrink-0 rounded-full bg-emerald-500" />
          <span className="max-w-40 truncate">
            {scopedTenant ? scopedTenant.name : 'Qaway Lab (Global)'}
          </span>
          <ChevronDown
            className={`h-3.5 w-3.5 text-surface-400 transition-transform duration-200 ${
              isTenantOpen ? 'rotate-180 text-surface-700' : ''
            }`}
          />
        </button>

        {isTenantOpen && (
          <div className="absolute left-0 top-[calc(100%+8px)] z-50 w-72 overflow-hidden rounded-2xl border border-surface-200 bg-white shadow-xl">
            <div className="border-b border-surface-100 bg-surface-50 px-4 py-3">
              <p className="text-sm font-bold text-surface-900">Cambiar de marca</p>
              <p className="mt-0.5 text-xs text-surface-500">
                Entra como administrador de esa empresa.
              </p>
            </div>

            <div className="border-b border-surface-100 p-3">
              <div className="flex items-center gap-2 rounded-lg border border-surface-200 bg-white px-3 py-2 focus-within:border-primary-500 focus-within:ring-2 focus-within:ring-primary-600/10">
                <Search className="h-4 w-4 shrink-0 text-surface-400" />
                <input
                  value={tenantSearch}
                  onChange={(event) => setTenantSearch(event.target.value)}
                  placeholder="Buscar empresa…"
                  aria-label="Buscar tenant autorizado para Academy"
                  autoFocus
                  className="min-w-0 flex-1 bg-transparent text-sm text-surface-900 outline-none placeholder:text-surface-400"
                />
                {tenantSearch && <button type="button" aria-label="Limpiar búsqueda" onClick={() => setTenantSearch('')}><X className="h-4 w-4 text-surface-400" /></button>}
              </div>
            </div>

            <div className="max-h-64 overflow-y-auto p-2">
              {tenantLoading ? (
                <div className="space-y-2 p-2">
                  {[0, 1, 2].map((i) => (
                    <div key={i} className="h-8 animate-pulse rounded-lg bg-surface-100" />
                  ))}
                </div>
              ) : tenantSearch.trim().length < 2 ? (
                <p className="px-3 py-4 text-center text-sm text-surface-400">
                  Escribe al menos 2 caracteres para buscar.
                </p>
              ) : tenantOptions?.length === 0 ? (
                <p className="px-3 py-4 text-center text-sm text-surface-400">
                  No hay tenants autorizados para Academy.
                </p>
              ) : (
                tenantOptions?.map((t) => {
                  const selected = scopedTenant?.id === t.id
                  return (
                    <button
                      key={t.id}
                      type="button"
                      onClick={() => selectTenant({ id: t.id, name: t.name })}
                      className={`flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-left text-sm font-semibold transition-colors ${
                        selected
                          ? 'bg-primary-50 text-primary-700'
                          : 'text-surface-700 hover:bg-surface-50 hover:text-surface-900'
                      }`}
                    >
                      <span
                        className={`h-2 w-2 shrink-0 rounded-full ${
                          selected ? 'bg-primary-600' : 'bg-surface-300'
                        }`}
                      />
                      <span className="truncate">{t.name}</span>
                      {t.client_code && (
                        <span className="ml-auto shrink-0 text-xs font-medium text-surface-400">
                          {t.client_code}
                        </span>
                      )}
                    </button>
                  )
                })
              )}
            </div>

            <div className="border-t border-surface-100 bg-surface-50 p-2">
              <button
                type="button"
                onClick={() => selectTenant(null)}
                disabled={!scopedTenant}
                className={`flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-sm font-semibold transition-colors ${
                  scopedTenant
                    ? 'text-primary-700 hover:bg-primary-50'
                    : 'cursor-default text-surface-400'
                }`}
              >
                <LayoutGrid className="h-4 w-4 shrink-0" />
                <span>Vista global (Qaway Lab)</span>
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
