import { useMemo, useState } from 'react'
import type { ChangeEvent, FormEvent } from 'react'
import {
  AlertCircle,
  Eye,
  EyeOff,
  FolderOpen,
  Layers,
  Pencil,
  PlusCircle,
  RotateCcw,
  Search,
  Tag,
  Trash2,
} from 'lucide-react'
import { useData } from '@/hooks/useData'
import { useTenant } from '@/contexts/TenantContext'
import { supabase } from '@/lib/supabase'
import { getCategories, createCategory, updateCategory, deleteCategory } from '@/lib/services'
import type { Category } from '@/lib/types'
import AcademyConfirmModal from '@/components/common/AcademyConfirmModal'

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
  const { data, loading, error, refetch } = useData<CategoriesPayload>(async () => {
    let coursesQuery = supabase.from('acad_courses').select('id, category')
    coursesQuery = tenantId
      ? coursesQuery.eq('tenant_id', tenantId)
      : coursesQuery.is('tenant_id', null)

    const [categories, coursesRes] = await Promise.all([
      getCategories(),
      coursesQuery,
    ])

    if (coursesRes.error) throw coursesRes.error

    const counts: Record<string, number> = {}
    for (const row of coursesRes.data || []) {
      const key = typeof row.category === 'string' ? row.category.trim().toLowerCase() : ''
      if (key) {
        counts[key] = (counts[key] || 0) + 1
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
  const [form, setForm] = useState<{
    name: string
    slug: string
    description: string
    sort_order: number
  }>({ name: '', slug: '', description: '', sort_order: 0 })
  const [saving, setSaving] = useState(false)
  const [togglingId, setTogglingId] = useState<string | null>(null)
  const [formError, setFormError] = useState('')
  const [search, setSearch] = useState('')
  const [dialogState, setDialogState] = useState<DialogState>({
    open: false,
    title: '',
    message: '',
    variant: 'primary',
  })
  const [dialogLoading, setDialogLoading] = useState(false)

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase()
    const sorted = [...categories].sort((a, b) => (a.sort_order ?? 0) - (b.sort_order ?? 0))
    if (!q) return sorted
    return sorted.filter(
      (cat) =>
        cat.name.toLowerCase().includes(q) ||
        (cat.slug || '').toLowerCase().includes(q) ||
        (cat.description || '').toLowerCase().includes(q)
    )
  }, [categories, search])

  function getCourseCount(cat: Category): number {
    const byName = coursesCountByCategory[cat.name.trim().toLowerCase()] || 0
    if (byName > 0) return byName
    if (cat.slug) {
      return coursesCountByCategory[cat.slug.trim().toLowerCase()] || 0
    }
    return 0
  }

  function resetForm() {
    setForm({ name: '', slug: '', description: '', sort_order: 0 })
    setEditingId(null)
    setFormError('')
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
        })
      }
      resetForm()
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
    <div className="space-y-6">
      {/* Cabecera estándar */}
      <div className="flex items-start gap-3.5">
        <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-primary-50 text-primary-600">
          <Tag className="h-5 w-5" />
        </div>
        <div>
          <h1 className="section-title">Categorías</h1>
          <p className="section-subtitle mt-0.5">
            Gestiona las categorías de cursos. Se utilizan para organizar y clasificar el contenido de la academia.
          </p>
        </div>
      </div>

      {/* Layout 2 columnas */}
      <div className="grid gap-6 lg:grid-cols-12">
        {/* Formulario izquierda */}
        <div className="card p-5 h-fit lg:col-span-4">
          <div className="mb-4 flex items-center gap-2.5">
            <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-primary-50 text-primary-600">
              {editingId ? <Pencil className="h-4 w-4" /> : <PlusCircle className="h-4 w-4" />}
            </div>
            <h2 className="content-item-title text-base">
              {editingId ? 'Editar categoría' : 'Nueva categoría'}
            </h2>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="label-field">Nombre *</label>
              <input
                name="name"
                value={form.name}
                onChange={handleChange}
                className="input-field"
                required
                placeholder="Ej: Inteligencia Artificial"
              />
            </div>

            <div>
              <label className="label-field">Slug *</label>
              <input
                name="slug"
                value={form.slug}
                onChange={handleChange}
                className="input-field text-[13px]"
                required
                placeholder="inteligencia-artificial"
              />
            </div>

            <div>
              <label className="label-field">Descripción</label>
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
              <label className="label-field">Orden</label>
              <input
                name="sort_order"
                type="number"
                value={form.sort_order}
                onChange={handleChange}
                className="input-field w-28 tabular-nums"
                min={0}
              />
            </div>

            {formError && (
              <div className="flex items-center gap-2 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-[13px] text-red-700">
                <AlertCircle className="h-4 w-4 shrink-0" />
                <span>{formError}</span>
              </div>
            )}

            <div className="flex flex-wrap items-center gap-2 pt-1">
              <button type="submit" className="btn-primary" disabled={saving}>
                {!editingId && <PlusCircle className="h-4 w-4" />}
                {saving ? 'Guardando...' : editingId ? 'Actualizar' : 'Crear categoría'}
              </button>
              <button
                type="button"
                onClick={resetForm}
                disabled={saving}
                className="btn-secondary"
              >
                {!editingId && <RotateCcw className="h-4 w-4" />}
                {editingId ? 'Cancelar' : 'Limpiar'}
              </button>
            </div>
          </form>
        </div>

        {/* Tabla derecha */}
        <div className="card overflow-hidden min-w-0 lg:col-span-8">
          <div className="flex flex-col gap-3 border-b border-surface-100 px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-center gap-2.5">
              <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-primary-50 text-primary-600">
                <Layers className="h-4 w-4" />
              </div>
              <h2 className="content-item-title text-base">
                Categorías registradas ({filtered.length})
              </h2>
            </div>

            <div className="relative w-full sm:w-64">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-surface-400" />
              <input
                type="search"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Buscar categoría..."
                style={{ paddingLeft: '2.25rem' }}
                className="input-field"
              />
            </div>
          </div>

          <div className="overflow-x-auto">
            {loading ? (
              <div className="flex items-center justify-center py-16">
                <div className="mx-auto h-8 w-8 animate-spin rounded-full border-4 border-primary-200 border-t-primary-600" />
              </div>
            ) : error ? (
              <div className="p-12 text-center text-sm text-surface-500">
                Error al cargar categorías: {error}
              </div>
            ) : filtered.length > 0 ? (
              <table className="w-full border-collapse text-left">
                <thead>
                  <tr className="border-b border-surface-200">
                    <th className="px-4 py-3.5 w-16 text-center">Orden</th>
                    <th className="px-4 py-3.5">Nombre</th>
                    <th className="px-4 py-3.5">Slug</th>
                    <th className="px-4 py-3.5 text-center">Cursos</th>
                    <th className="px-4 py-3.5">Estado</th>
                    <th className="px-4 py-3.5 text-right">Acciones</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-surface-100">
                  {filtered.map((cat) => {
                    const isActive = cat.is_active !== false
                    const courseCount = getCourseCount(cat)
                    const isToggling = togglingId === cat.id

                    return (
                      <tr key={cat.id} className="hover:bg-surface-50 transition-colors">
                        <td className="px-4 py-3.5 text-center">
                          <span className="inline-flex min-w-[28px] items-center justify-center rounded-md bg-surface-100 px-2 py-0.5 text-[13px] font-semibold text-surface-600 tabular-nums">
                            {cat.sort_order ?? 0}
                          </span>
                        </td>

                        <td className="px-4 py-3.5 max-w-[260px]">
                          <div className="flex items-center gap-3 min-w-0">
                            <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-surface-100 text-surface-600">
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

                        <td className="px-4 py-3.5">
                          <span className="inline-flex items-center rounded-md bg-surface-100 px-2 py-0.5 text-[13px] text-surface-600">
                            {cat.slug || '—'}
                          </span>
                        </td>

                        <td className="px-4 py-3.5 text-center">
                          <span className="text-sm font-medium text-surface-700 tabular-nums">
                            {courseCount}
                          </span>
                        </td>

                        <td className="px-4 py-3.5">
                          <span
                            className={
                              isActive
                                ? 'badge-success'
                                : 'badge bg-surface-100 text-surface-600 border-surface-200 badge-neutral'
                            }
                          >
                            {isActive ? 'Activa' : 'Inactiva'}
                          </span>
                        </td>

                        <td className="px-4 py-3.5 text-right">
                          <div className="inline-flex items-center justify-end gap-1">
                            <button
                              type="button"
                              onClick={() => handleEdit(cat)}
                              title="Editar categoría"
                              aria-label={`Editar ${cat.name}`}
                              className="rounded-lg p-1.5 text-surface-500 hover:bg-surface-100 hover:text-surface-800 transition-colors cursor-pointer"
                            >
                              <Pencil className="h-4 w-4" />
                            </button>
                            <button
                              type="button"
                              onClick={() => handleToggleActive(cat)}
                              disabled={isToggling}
                              title={isActive ? 'Desactivar categoría' : 'Activar categoría'}
                              aria-label={`${isActive ? 'Desactivar' : 'Activar'} ${cat.name}`}
                              className="rounded-lg p-1.5 text-surface-500 hover:bg-surface-100 hover:text-primary-600 transition-colors cursor-pointer disabled:opacity-50"
                            >
                              {isActive ? (
                                <Eye className="h-4 w-4" />
                              ) : (
                                <EyeOff className="h-4 w-4" />
                              )}
                            </button>
                            <button
                              type="button"
                              onClick={() => handleDelete(cat)}
                              title="Eliminar categoría"
                              aria-label={`Eliminar ${cat.name}`}
                              className="rounded-lg p-1.5 text-surface-500 hover:bg-red-50 hover:text-red-600 transition-colors cursor-pointer"
                            >
                              <Trash2 className="h-4 w-4" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            ) : (
              <div className="p-12 text-center text-sm text-surface-500">
                {search.trim()
                  ? 'No se encontraron categorías que coincidan con tu búsqueda.'
                  : 'No hay categorías registradas. Crea la primera desde el formulario.'}
              </div>
            )}
          </div>
        </div>
      </div>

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
