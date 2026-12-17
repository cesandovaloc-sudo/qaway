import { useEffect, useMemo, useState } from 'react'
import type { ChangeEvent, FormEvent } from 'react'
import { useSearchParams } from 'react-router-dom'
import {
  BookOpen,
  CheckCircle2,
  Eye,
  EyeOff,
  FolderOpen,
  Pencil,
  Plus,
  Search,
  Tag,
  Trash2,
  X,
} from 'lucide-react'
import { useData } from '@/hooks/useData'
import { useTenant } from '@/contexts/TenantContext'
import { supabase } from '@/lib/supabase'
import { getCategories, getActiveAcademyTenants, createCategory, updateCategory, deleteCategory } from '@/lib/services'
import type { AcademyTenant, Category } from '@/lib/types'
import AcademyConfirmModal from '@/components/common/AcademyConfirmModal'
import AcademySelect from '@/components/common/AcademySelect'
import AcademyViewModeToggle, { type AcademyViewMode } from '@/components/common/AcademyViewModeToggle'
import AcademyKpiCard from '@/shared/components/AcademyKpiCard'

interface DialogState {
  open: boolean
  title: string
  message: string
  variant: 'primary' | 'danger' | 'info'
  confirmLabel?: string
  hideCancel?: boolean
  onConfirm?: () => Promise<void> | void
}

interface CategoriesPayload {
  categories: Category[]
  coursesCountByCategory: Record<string, number>
}

function generateSlug(value: string): string {
  return value
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9 ]/g, '')
    .trim()
    .replace(/\s+/g, '-')
}

export default function AdminCategories() {
  const { tenantId } = useTenant()
  const [searchParams, setSearchParams] = useSearchParams()
  const { data, loading, error, refetch } = useData<CategoriesPayload>(async () => {
    let coursesQuery = supabase.from('acad_courses').select('id, category, tenant_id')
    if (tenantId) {
      coursesQuery = coursesQuery.eq('tenant_id', tenantId)
    }

    const [categories, coursesRes] = await Promise.all([
      getCategories({ includeAllTenants: !tenantId }),
      coursesQuery,
    ])

    if (coursesRes.error) throw coursesRes.error

    const counts: Record<string, number> = {}
    for (const row of coursesRes.data || []) {
      const key = typeof row.category === 'string' ? row.category.trim().toLowerCase() : ''
      if (key) {
        const scope = row.tenant_id ?? 'global'
        const scopedKey = `${scope}::${key}`
        counts[scopedKey] = (counts[scopedKey] || 0) + 1
      }
    }

    return {
      categories,
      coursesCountByCategory: counts,
    }
  }, [tenantId])

  const categories = data?.categories ?? []
  const coursesCountByCategory = data?.coursesCountByCategory ?? {}

  const [editingId, setEditingId] = useState<string | null>(null)
  const [showFormModal, setShowFormModal] = useState(false)
  const [form, setForm] = useState<{
    name: string
    slug: string
    description: string
    sort_order: number
  }>({ name: '', slug: '', description: '', sort_order: 0 })
  const [modalTenantId, setModalTenantId] = useState<string>('')
  const [tenants, setTenants] = useState<AcademyTenant[]>([])
  const [saving, setSaving] = useState(false)
  const [togglingId, setTogglingId] = useState<string | null>(null)
  const [formError, setFormError] = useState('')
  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState<'all' | 'active' | 'inactive'>('all')
  const [viewMode, setViewMode] = useState<AcademyViewMode>('table')
  const [dialogState, setDialogState] = useState<DialogState>({
    open: false,
    title: '',
    message: '',
    variant: 'primary',
  })
  const [dialogLoading, setDialogLoading] = useState(false)

  function getCourseCount(cat: Category): number {
    const scope = cat.tenant_id ?? 'global'
    const byName = coursesCountByCategory[`${scope}::${cat.name.trim().toLowerCase()}`] || 0
    if (byName > 0) return byName
    if (cat.slug) {
      return coursesCountByCategory[`${scope}::${cat.slug.trim().toLowerCase()}`] || 0
    }
    return 0
  }

  const counts = useMemo(() => {
    let active = 0
    let inactive = 0
    let withCourses = 0
    for (const cat of categories) {
      if (cat.is_active !== false) active += 1
      else inactive += 1
      const scope = cat.tenant_id ?? 'global'
      const byName = coursesCountByCategory[`${scope}::${cat.name.trim().toLowerCase()}`] || 0
      const bySlug = cat.slug ? coursesCountByCategory[`${scope}::${cat.slug.trim().toLowerCase()}`] || 0 : 0
      if (byName > 0 || bySlug > 0) withCourses += 1
    }
    return {
      total: categories.length,
      active,
      inactive,
      withCourses,
    }
  }, [categories, coursesCountByCategory])

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase()
    const sorted = [...categories].sort((a, b) => (a.sort_order ?? 0) - (b.sort_order ?? 0))
    return sorted.filter((cat) => {
      const isActive = cat.is_active !== false
      if (statusFilter === 'active' && !isActive) return false
      if (statusFilter === 'inactive' && isActive) return false
      if (!q) return true
      return (
        cat.name.toLowerCase().includes(q) ||
        (cat.slug || '').toLowerCase().includes(q) ||
        (cat.description || '').toLowerCase().includes(q)
      )
    })
  }, [categories, search, statusFilter])

  function resetForm() {
    setForm({ name: '', slug: '', description: '', sort_order: 0 })
    setModalTenantId('')
    setEditingId(null)
    setFormError('')
  }

  useEffect(() => {
    if (tenantId || !showFormModal || editingId || tenants.length > 0) return
    let active = true
    getActiveAcademyTenants()
      .then((list) => {
        if (active) setTenants(list)
      })
      .catch(() => {})
    return () => {
      active = false
    }
  }, [tenantId, showFormModal, editingId, tenants.length])

  function handleOpenCreate() {
    resetForm()
    setShowFormModal(true)
  }

  useEffect(() => {
    if (searchParams.get('nuevo') === '1') {
      resetForm()
      setShowFormModal(true)
      const next = new URLSearchParams(searchParams)
      next.delete('nuevo')
      setSearchParams(next, { replace: true })
    }
  }, [searchParams, setSearchParams])

  function handleCloseModal() {
    if (saving) return
    setShowFormModal(false)
    resetForm()
  }

  function handleEdit(cat: Category) {
    setForm({
      name: cat.name,
      slug: cat.slug || '',
      description: cat.description || '',
      sort_order: cat.sort_order ?? 0,
    })
    setEditingId(cat.id)
    setFormError('')
    setShowFormModal(true)
  }

  function handleChange(e: ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) {
    const { name, value } = e.target
    if (name === 'name' && !editingId) {
      setForm((prev) => ({
        ...prev,
        name: value,
        slug: generateSlug(value),
      }))
      return
    }
    if (name === 'sort_order') {
      setForm((prev) => ({ ...prev, sort_order: Number(value) || 0 }))
      return
    }
    setForm((prev) => ({ ...prev, [name]: value }))
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault()
    if (!form.name.trim() || !form.slug.trim()) return

    setSaving(true)
    setFormError('')
    try {
      if (editingId) {
        await updateCategory(editingId, {
          name: form.name.trim(),
          slug: form.slug.trim(),
          description: form.description.trim(),
          sort_order: Number(form.sort_order) || 0,
        })
      } else {
        await createCategory({
          name: form.name.trim(),
          slug: form.slug.trim(),
          description: form.description.trim(),
          sort_order: Number(form.sort_order) || 0,
          tenant_id: tenantId ?? (modalTenantId || null),
        })
      }
      resetForm()
      setShowFormModal(false)
      await refetch()
    } catch (err) {
      setFormError(
        err instanceof Error ? err.message : String(err) || 'Error al guardar la categoría'
      )
    } finally {
      setSaving(false)
    }
  }

  async function handleToggleActive(cat: Category) {
    setTogglingId(cat.id)
    setFormError('')
    try {
      await updateCategory(cat.id, { is_active: cat.is_active === false })
      await refetch()
    } catch (err) {
      setFormError(
        err instanceof Error ? err.message : String(err) || 'Error al cambiar estado de la categoría'
      )
    } finally {
      setTogglingId(null)
    }
  }

  function handleDelete(cat: Category) {
    setDialogState({
      open: true,
      title: 'Eliminar categoría',
      message: `¿Estás seguro de eliminar la categoría "${cat.name}"? Los cursos existentes conservarán su categoría actual.`,
      variant: 'danger',
      confirmLabel: 'Eliminar',
      onConfirm: async () => {
        try {
          await deleteCategory(cat.id)
          if (editingId === cat.id) resetForm()
          setDialogState((prev) => ({ ...prev, open: false }))
          await refetch()
        } catch (err) {
          setDialogState({
            open: true,
            title: 'Error al eliminar',
            message: err instanceof Error ? err.message : String(err),
            variant: 'danger',
            hideCancel: true,
            confirmLabel: 'Entendido',
          })
        }
      },
    })
  }

  return (
    <div className="space-y-6 min-w-0">
      {/* Cabecera estándar */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-3.5">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-primary-50 text-primary-600">
            <Tag className="h-6 w-6" />
          </div>
          <div>
            <h1 className="section-title">Categorías</h1>
            <p className="section-subtitle">
              Gestiona las categorías de cursos para organizar y clasificar el contenido de la academia.
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={handleOpenCreate}
          className="btn-primary text-sm self-start sm:self-auto cursor-pointer"
        >
          <Plus className="h-4 w-4" />
          Nueva categoría
        </button>
      </div>

      {/* Tarjetas KPI oficiales */}
      <section className="grid grid-cols-2 gap-3.5 sm:grid-cols-4">
        {[
          {
            label: 'Total categorías',
            value: counts.total,
            Icon: Tag,
            cls: 'bg-primary-50 text-primary-600',
          },
          {
            label: 'Activas',
            value: counts.active,
            Icon: CheckCircle2,
            cls: 'bg-emerald-50 text-emerald-600',
          },
          {
            label: 'Inactivas',
            value: counts.inactive,
            Icon: EyeOff,
            cls: 'bg-amber-50 text-amber-600',
          },
          {
            label: 'Con cursos',
            value: counts.withCourses,
            Icon: BookOpen,
            cls: 'bg-sky-50 text-sky-600',
          },
        ].map(({ label, value, Icon, cls }) => (
          <AcademyKpiCard
            key={label}
            icon={<Icon className="h-5 w-5" />}
            iconClassName={cls}
            value={value}
            label={label}
          />
        ))}
      </section>

      {/* Filtros, buscador y selector de vista */}
      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex flex-wrap items-center gap-2" role="tablist">
          {(
            [
              { id: 'all', label: 'Todas', count: counts.total },
              { id: 'active', label: 'Activas', count: counts.active },
              { id: 'inactive', label: 'Inactivas', count: counts.inactive },
            ] as const
          ).map((tab) => {
            const active = statusFilter === tab.id
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setStatusFilter(tab.id)}
                className={`inline-flex min-h-[40px] items-center gap-1.5 rounded-full px-4 py-2 text-[13px] font-semibold transition-colors cursor-pointer ${
                  active
                    ? 'bg-primary-600 text-white shadow-xs'
                    : 'border border-surface-200 bg-white text-surface-600 hover:bg-surface-100 hover:text-surface-900'
                }`}
              >
                <span>{tab.label}</span>
                <span className="tabular-nums">({tab.count})</span>
              </button>
            )
          })}
        </div>

        <div className="flex flex-wrap sm:flex-nowrap items-center gap-2.5">
          <div className="relative w-full sm:w-60">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-surface-400" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Buscar categoría..."
              className="h-10 w-full rounded-lg border border-surface-300 bg-white pl-10 pr-3 text-[13px] text-surface-900 placeholder:text-surface-400 focus:border-primary-600 focus:outline-none focus:ring-2 focus:ring-primary-600/15"
            />
          </div>
          <AcademyViewModeToggle value={viewMode} onChange={setViewMode} />
        </div>
      </div>

      {/* Listado de categorías */}
      {loading ? (
        <div className="flex items-center justify-center py-20">
          <div className="mx-auto h-8 w-8 animate-spin rounded-full border-4 border-primary-200 border-t-primary-600" />
        </div>
      ) : error ? (
        <div className="card p-12 text-center text-sm text-surface-500">
          Error al cargar categorías: {error}
        </div>
      ) : viewMode === 'table' ? (
        <div className="card overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[720px] border-collapse text-left">
              <thead>
                <tr className="border-b border-surface-200 bg-surface-50 text-xs font-bold uppercase tracking-wider text-surface-500">
                  <th className="py-3.5 pl-5 pr-3 w-20 text-center">Orden</th>
                  <th className="py-3.5 px-4">Categoría</th>
                  {!tenantId && <th className="py-3.5 px-4">Empresa</th>}
                  <th className="py-3.5 px-4">Slug</th>
                  <th className="py-3.5 px-4 text-center">Cursos</th>
                  <th className="py-3.5 px-4 text-center">Estado</th>
                  <th className="py-3.5 pl-4 pr-5 text-right">Acciones</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-surface-100">
                {filtered.length === 0 ? (
                  <tr>
                    <td colSpan={tenantId ? 6 : 7} className="px-5 py-12 text-center text-sm text-surface-500">
                      {search.trim() || statusFilter !== 'all'
                        ? 'No se encontraron categorías que coincidan con el filtro seleccionado.'
                        : 'No hay categorías registradas todavía.'}
                    </td>
                  </tr>
                ) : (
                  filtered.map((cat) => {
                  const isActive = cat.is_active !== false
                  const courseCount = getCourseCount(cat)
                  const isToggling = togglingId === cat.id

                  return (
                    <tr key={cat.id} className="bg-white hover:bg-surface-50/70 transition-colors">
                      <td className="py-3.5 pl-5 pr-3 text-center">
                        <span className="inline-flex min-w-[28px] items-center justify-center rounded-md bg-surface-100 px-2 py-0.5 text-[13px] font-semibold text-surface-600 tabular-nums">
                          {cat.sort_order ?? 0}
                        </span>
                      </td>

                      <td className="py-3.5 px-4 max-w-[280px]">
                        <div className="flex items-center gap-3 min-w-0">
                          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-primary-50 text-primary-600">
                            <FolderOpen className="h-4 w-4" />
                          </div>
                          <div className="min-w-0">
                            <p className="content-item-title truncate">{cat.name}</p>
                            {cat.description && (
                              <p className="content-meta truncate">{cat.description}</p>
                            )}
                          </div>
                        </div>
                      </td>

                      {!tenantId && (
                        <td className="py-3.5 px-4">
                          <span
                            className={
                              cat.tenant_id
                                ? 'inline-flex items-center rounded-md bg-primary-50 px-2.5 py-0.5 text-xs font-medium text-primary-700'
                                : 'inline-flex items-center rounded-md bg-surface-100 px-2.5 py-0.5 text-xs font-medium text-surface-700'
                            }
                          >
                            {cat.tenant_name || (cat.tenant_id ? 'Empresa' : 'Global')}
                          </span>
                        </td>
                      )}

                      <td className="py-3.5 px-4">
                        <span className="inline-flex items-center rounded-md bg-surface-100 px-2.5 py-0.5 text-[13px] text-surface-600">
                          {cat.slug || '—'}
                        </span>
                      </td>

                      <td className="py-3.5 px-4 text-center font-semibold text-surface-900 tabular-nums">
                        {courseCount}
                      </td>

                      <td className="py-3.5 px-4 text-center">
                        <span
                          className={
                            isActive
                              ? 'badge-success'
                              : 'badge bg-surface-100 text-surface-600 border-surface-200'
                          }
                        >
                          {isActive ? 'Activa' : 'Inactiva'}
                        </span>
                      </td>

                      <td className="py-3.5 pl-4 pr-5 text-right whitespace-nowrap">
                        <div className="inline-flex items-center justify-end gap-2">
                          <button
                            type="button"
                            onClick={() => handleEdit(cat)}
                            data-tooltip="Editar categoría"
                            aria-label={`Editar ${cat.name}`}
                            className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-surface-200 bg-white text-surface-600 transition-colors hover:border-primary-200 hover:bg-primary-50 hover:text-primary-700 cursor-pointer"
                          >
                            <Pencil className="h-4 w-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleToggleActive(cat)}
                            disabled={isToggling}
                            data-tooltip={isActive ? 'Desactivar categoría' : 'Activar categoría'}
                            aria-label={`${isActive ? 'Desactivar' : 'Activar'} ${cat.name}`}
                            className={`inline-flex h-8 w-8 items-center justify-center rounded-lg border transition-colors cursor-pointer disabled:opacity-50 ${
                              !isActive
                                ? 'border-emerald-200 bg-emerald-50 text-emerald-700 hover:bg-emerald-100'
                                : 'border-surface-200 bg-white text-surface-600 hover:border-primary-200 hover:bg-primary-50 hover:text-primary-700'
                            }`}
                          >
                            {isActive ? <Eye className="h-4 w-4" /> : <EyeOff className="h-4 w-4" />}
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDelete(cat)}
                            data-tooltip="Eliminar categoría"
                            aria-label={`Eliminar ${cat.name}`}
                            className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-surface-200 bg-white text-surface-600 transition-colors hover:border-red-200 hover:bg-red-50 hover:text-red-600 cursor-pointer"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  )
                }))}
              </tbody>
            </table>
          </div>
        </div>
      ) : filtered.length === 0 ? (
        <div className="card p-12 text-center text-sm text-surface-500">
          {search.trim() || statusFilter !== 'all'
            ? 'No se encontraron categorías que coincidan con el filtro seleccionado.'
            : 'No hay categorías registradas todavía.'}
        </div>
      ) : viewMode === 'grid' ? (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {filtered.map((cat) => {
            const isActive = cat.is_active !== false
            const courseCount = getCourseCount(cat)
            const isToggling = togglingId === cat.id

            return (
              <div key={cat.id} className="card p-5 flex flex-col justify-between gap-4">
                <div className="space-y-3">
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-primary-50 text-primary-600">
                        <FolderOpen className="h-5 w-5" />
                      </div>
                      <div className="min-w-0">
                        <p className="content-item-title truncate">{cat.name}</p>
                        <p className="content-meta truncate">{cat.slug || '—'}</p>
                      </div>
                    </div>
                    <span
                      className={
                        isActive
                          ? 'badge-success'
                          : 'badge bg-surface-100 text-surface-600 border-surface-200'
                      }
                    >
                      {isActive ? 'Activa' : 'Inactiva'}
                    </span>
                  </div>

                  {cat.description && (
                    <p className="text-[13px] text-surface-600 line-clamp-2">{cat.description}</p>
                  )}
                  {!tenantId && (
                    <div>
                      <span
                        className={
                          cat.tenant_id
                            ? 'inline-flex items-center rounded-md bg-primary-50 px-2 py-0.5 text-xs font-medium text-primary-700'
                            : 'inline-flex items-center rounded-md bg-surface-100 px-2 py-0.5 text-xs font-medium text-surface-700'
                        }
                      >
                        {cat.tenant_name || (cat.tenant_id ? 'Empresa' : 'Global')}
                      </span>
                    </div>
                  )}
                </div>

                <div className="flex items-center justify-between border-t border-surface-100 pt-3">
                  <div className="flex items-center gap-3 content-meta tabular-nums">
                    <span>Orden: {cat.sort_order ?? 0}</span>
                    <span>·</span>
                    <span>
                      {courseCount} {courseCount === 1 ? 'curso' : 'cursos'}
                    </span>
                  </div>
                  <div className="inline-flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => handleEdit(cat)}
                      data-tooltip="Editar categoría"
                      aria-label={`Editar ${cat.name}`}
                      className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-surface-200 bg-white text-surface-600 transition-colors hover:border-primary-200 hover:bg-primary-50 hover:text-primary-700 cursor-pointer"
                    >
                      <Pencil className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleToggleActive(cat)}
                      disabled={isToggling}
                      data-tooltip={isActive ? 'Desactivar categoría' : 'Activar categoría'}
                      aria-label={`${isActive ? 'Desactivar' : 'Activar'} ${cat.name}`}
                      className={`inline-flex h-8 w-8 items-center justify-center rounded-lg border transition-colors cursor-pointer disabled:opacity-50 ${
                        !isActive
                          ? 'border-emerald-200 bg-emerald-50 text-emerald-700 hover:bg-emerald-100'
                          : 'border-surface-200 bg-white text-surface-600 hover:border-primary-200 hover:bg-primary-50 hover:text-primary-700'
                      }`}
                    >
                      {isActive ? <Eye className="h-4 w-4" /> : <EyeOff className="h-4 w-4" />}
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDelete(cat)}
                      data-tooltip="Eliminar categoría"
                      aria-label={`Eliminar ${cat.name}`}
                      className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-surface-200 bg-white text-surface-600 transition-colors hover:border-red-200 hover:bg-red-50 hover:text-red-600 cursor-pointer"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              </div>
            )
          })}
        </div>
      ) : (
        <div className="card divide-y divide-surface-100 overflow-hidden">
          {filtered.map((cat) => {
            const isActive = cat.is_active !== false
            const courseCount = getCourseCount(cat)
            const isToggling = togglingId === cat.id

            return (
              <div
                key={cat.id}
                className="flex flex-wrap items-center justify-between gap-3 px-5 py-3.5 hover:bg-surface-50/70"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <span className="inline-flex min-w-[28px] items-center justify-center rounded-md bg-surface-100 px-2 py-0.5 text-[13px] font-semibold text-surface-600 tabular-nums">
                    {cat.sort_order ?? 0}
                  </span>
                  <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-primary-50 text-primary-600">
                    <FolderOpen className="h-4 w-4" />
                  </div>
                  <div className="min-w-0">
                    <p className="content-item-title truncate">{cat.name}</p>
                    <p className="content-meta truncate">
                      {cat.slug || '—'} · {courseCount} {courseCount === 1 ? 'curso' : 'cursos'}
                      {!tenantId && ` · ${cat.tenant_name || (cat.tenant_id ? 'Empresa' : 'Global')}`}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <span
                    className={
                      isActive
                        ? 'badge-success'
                        : 'badge bg-surface-100 text-surface-600 border-surface-200'
                    }
                  >
                    {isActive ? 'Activa' : 'Inactiva'}
                  </span>
                  <button
                    type="button"
                    onClick={() => handleEdit(cat)}
                    data-tooltip="Editar categoría"
                    aria-label={`Editar ${cat.name}`}
                    className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-surface-200 bg-white text-surface-600 transition-colors hover:border-primary-200 hover:bg-primary-50 hover:text-primary-700 cursor-pointer"
                  >
                    <Pencil className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => handleToggleActive(cat)}
                    disabled={isToggling}
                    data-tooltip={isActive ? 'Desactivar categoría' : 'Activar categoría'}
                    aria-label={`${isActive ? 'Desactivar' : 'Activar'} ${cat.name}`}
                    className={`inline-flex h-8 w-8 items-center justify-center rounded-lg border transition-colors cursor-pointer disabled:opacity-50 ${
                      !isActive
                        ? 'border-emerald-200 bg-emerald-50 text-emerald-700 hover:bg-emerald-100'
                        : 'border-surface-200 bg-white text-surface-600 hover:border-primary-200 hover:bg-primary-50 hover:text-primary-700'
                    }`}
                  >
                    {isActive ? <Eye className="h-4 w-4" /> : <EyeOff className="h-4 w-4" />}
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDelete(cat)}
                    data-tooltip="Eliminar categoría"
                    aria-label={`Eliminar ${cat.name}`}
                    className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-surface-200 bg-white text-surface-600 transition-colors hover:border-red-200 hover:bg-red-50 hover:text-red-600 cursor-pointer"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>
            )
          })}
        </div>
      )}

      {/* Modal Crear / Editar Categoría */}
      {showFormModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-surface-900/50 backdrop-blur-sm p-4"
          onClick={handleCloseModal}
        >
          <div
            className="card w-full max-w-md bg-white p-6 shadow-xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-bold text-surface-900">
                {editingId ? 'Editar categoría' : 'Nueva categoría'}
              </h3>
              <button
                type="button"
                onClick={handleCloseModal}
                className="rounded-lg p-1.5 text-surface-400 hover:bg-surface-100 hover:text-surface-700 cursor-pointer"
                aria-label="Cerrar"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {formError && (
              <div className="mb-4 rounded-xl bg-red-50 px-4 py-3 text-sm text-red-700">
                {formError}
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-4">
              {!tenantId && !editingId && (
                <div>
                  <label className="block text-sm font-medium text-surface-700 mb-1">Empresa</label>
                  <AcademySelect
                    ariaLabel="Empresa de la categoría"
                    searchable
                    searchPlaceholder="Buscar empresa..."
                    value={modalTenantId}
                    onChange={(val) => setModalTenantId(val)}
                    placeholder="Global (toda la plataforma)"
                    options={[
                      { value: '', label: 'Global (toda la plataforma)' },
                      ...tenants.map((t) => ({ value: t.id, label: t.name })),
                    ]}
                  />
                </div>
              )}

              <div>
                <label className="block text-sm font-medium text-surface-700 mb-1">Nombre *</label>
                <input
                  name="name"
                  value={form.name}
                  onChange={handleChange}
                  className="input-field"
                  required
                  autoFocus
                  placeholder="Ej: Inteligencia Artificial"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-surface-700 mb-1">Slug *</label>
                <input
                  name="slug"
                  value={form.slug}
                  onChange={handleChange}
                  className="input-field"
                  required
                  placeholder="inteligencia-artificial"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-surface-700 mb-1">Descripción</label>
                <textarea
                  name="description"
                  value={form.description}
                  onChange={handleChange}
                  className="input-field min-h-[76px]"
                  rows={3}
                  placeholder="Breve descripción de la categoría"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-surface-700 mb-1">Orden</label>
                <input
                  name="sort_order"
                  type="number"
                  value={form.sort_order}
                  onChange={handleChange}
                  className="input-field w-28 tabular-nums"
                  min={0}
                />
              </div>

              <div className="flex justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={handleCloseModal}
                  disabled={saving}
                  className="btn-secondary cursor-pointer"
                >
                  Cancelar
                </button>
                <button type="submit" className="btn-primary cursor-pointer" disabled={saving}>
                  {saving ? 'Guardando...' : editingId ? 'Actualizar' : 'Crear categoría'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <AcademyConfirmModal
        open={dialogState.open}
        title={dialogState.title}
        message={dialogState.message}
        variant={dialogState.variant}
        confirmLabel={dialogState.confirmLabel}
        hideCancel={dialogState.hideCancel}
        loading={dialogLoading}
        onCancel={() => {
          if (!dialogLoading) setDialogState((prev) => ({ ...prev, open: false }))
        }}
        onConfirm={async () => {
          const action = dialogState.onConfirm
          if (!action) {
            setDialogState((prev) => ({ ...prev, open: false }))
            return
          }
          setDialogLoading(true)
          try {
            await action()
          } finally {
            setDialogLoading(false)
          }
        }}
      />
    </div>
  )
}
