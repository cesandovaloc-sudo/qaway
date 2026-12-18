import { useState, useEffect, useMemo, type ChangeEvent, type FormEvent } from 'react'
import { Link, useNavigate, useLocation } from 'react-router-dom'
import {
  ArrowRight,
  CheckCircle2,
  GraduationCap,
  Lightbulb,
  ListChecks,
  Plus,
} from 'lucide-react'
import { useAuth } from '@/contexts/AuthContext'
import { useTenant } from '@/contexts/TenantContext'
import { createCourse, getCategories, getActiveAcademyTenants, createCategory, logActivity } from '@/lib/services'
import type { AcademyTenant, Category } from '@/lib/types'
import AcademySelect from '@/components/common/AcademySelect'
import CourseCoverField from '@/components/common/CourseCoverField'
import { useAcademyPermissions } from '@/hooks/useAcademyPermissions'

const STATUS_MAP: Record<string, string> = {
  Borrador: 'draft',
  Revisión: 'review',
  Publicado: 'published',
}

const STEPS = [
  { num: 1, label: 'Información general' },
  { num: 2, label: 'Contenido y estructura' },
  { num: 3, label: 'Configuración' },
  { num: 4, label: 'Publicación' },
]

export default function CourseNew() {
  const navigate = useNavigate()
  const location = useLocation()
  const { user } = useAuth()
  const { tenantId } = useTenant()
  const { can } = useAcademyPermissions()
  const canManagePricing = can('manage_pricing')
  const fromTeacher = location.pathname.startsWith('/academy/app/docente')
  const returnPath = fromTeacher ? '/academy/app/docente/cursos' : '/academy/app/admin/cursos'

  const [categories, setCategories] = useState<Category[]>([])
  const [selectedTenantId, setSelectedTenantId] = useState('')
  const [tenants, setTenants] = useState<AcademyTenant[]>([])
  const effectiveTenantId = tenantId || selectedTenantId
  const [form, setForm] = useState({
    title: '',
    slug: '',
    description: '',
    short_description: '',
    level: 'Principiante',
    category: '',
    image_url: '',
    price: '',
    status: 'Borrador',
  })
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [showNewCategory, setShowNewCategory] = useState(false)
  const [newCategoryName, setNewCategoryName] = useState('')
  const [creatingCategory, setCreatingCategory] = useState(false)

  useEffect(() => {
    getCategories({ activeOnly: true, includeAllTenants: !tenantId }, true)
      .then((data) => {
        setCategories(data || [])
      })
      .catch(() => {})
  }, [tenantId])

  useEffect(() => {
    if (tenantId) {
      setSelectedTenantId('')
      return
    }
    let active = true
    getActiveAcademyTenants()
      .then((list) => {
        if (active) setTenants(list)
      })
      .catch(() => {})
    return () => {
      active = false
    }
  }, [tenantId])

  const visibleCategories = useMemo(() => {
    if (tenantId) return categories
    return categories.filter(
      (c) => !c.tenant_id || (effectiveTenantId ? c.tenant_id === effectiveTenantId : false),
    )
  }, [categories, tenantId, effectiveTenantId])

  useEffect(() => {
    setForm((prev) => {
      if (visibleCategories.some((c) => c.name === prev.category)) return prev
      return { ...prev, category: visibleCategories[0]?.name || '' }
    })
  }, [visibleCategories])

  function handleChange(e: ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) {
    const { name, value } = e.target
    setError('')
    setForm((prev) => ({ ...prev, [name]: value }))
    if (name === 'title') {
      setForm((prev) => ({
        ...prev,
        slug: value
          .toLowerCase()
          .replace(/[^a-z0-9]+/g, '-')
          .replace(/(^-|-$)/g, ''),
      }))
    }
  }

  async function handleCreateCategory() {
    const trimmed = newCategoryName.trim()
    if (!trimmed) return
    setCreatingCategory(true)
    setError('')
    try {
      const slug = trimmed
        .toLowerCase()
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/(^-|-$)/g, '')
      const created = await createCategory({ name: trimmed, slug, tenant_id: effectiveTenantId || null })
      setCategories((prev) => (prev.some((c) => c.id === created.id) ? prev : [...prev, created]))
      setForm((prev) => ({ ...prev, category: created.name }))
      setNewCategoryName('')
      setShowNewCategory(false)
    } catch (err: unknown) {
      const msg =
        err instanceof Error
          ? err.message
          : typeof err === 'object' && err !== null && 'message' in err
            ? String((err as { message: unknown }).message)
            : 'No se pudo crear la categoría'
      setError(msg)
    } finally {
      setCreatingCategory(false)
    }
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault()
    if (!user?.id) return
    if (!effectiveTenantId) {
      setError('Selecciona una empresa para crear el curso.')
      return
    }

    setSaving(true)
    setError('')

    const isFree = !canManagePricing || !form.price || form.price.trim().toLowerCase() === 'gratis'
    const price = isFree ? null : parseFloat(form.price.replace(/[^0-9.]/g, ''))

    try {
      const created = await createCourse({
        title: form.title.trim(),
        slug:
          form.slug ||
          form.title
            .toLowerCase()
            .replace(/[^a-z0-9]+/g, '-')
            .replace(/(^-|-$)/g, ''),
        description: form.description.trim(),
        instructor_id: user.id,
        level: form.level,
        category: form.category,
        image_url: form.image_url?.trim() || null,
        price: price !== null && !isNaN(price) ? price : null,
        is_free: isFree,
        status: STATUS_MAP[form.status] || 'draft',
        tenant_id: effectiveTenantId,
      })
      void logActivity(
        user.id,
        `Curso creado: ${created.title}`,
        'course',
        created.id,
        { status: created.status },
        created.tenant_id ?? effectiveTenantId,
      ).catch(() => {})
      navigate(returnPath)
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Error al crear el curso')
    } finally {
      setSaving(false)
    }
  }

  const categoryOptions = visibleCategories
    .map((c) => ({ value: c.name, label: c.name }))
    .sort((a, b) => a.label.localeCompare(b.label, 'es'))

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      {/* Encabezado */}
      <div className="flex items-center gap-3.5">
        <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-primary-50 text-primary-600">
          <GraduationCap className="h-6 w-6" />
        </div>
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-surface-900">Nuevo curso</h1>
          <p className="text-sm text-surface-500">
            Crea un curso completo y publícalo en tu academia.
          </p>
        </div>
      </div>

      {/* Stepper limpio de Academy */}
      <nav aria-label="Progreso de creación" className="card p-2 sm:p-2.5">
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
          {STEPS.map((step) => {
            const isActive = step.num === 1
            return (
              <div
                key={step.num}
                className={`flex items-center gap-2.5 rounded-lg px-3 py-2 text-xs font-semibold transition-colors ${
                  isActive
                    ? 'bg-primary-50 text-primary-700 border border-primary-200/70'
                    : 'bg-surface-50/70 text-surface-500'
                }`}
              >
                <span
                  className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-xs font-bold ${
                    isActive
                      ? 'bg-primary-600 text-white'
                      : 'bg-white border border-surface-200 text-surface-500'
                  }`}
                >
                  {step.num}
                </span>
                <span className="truncate">{step.label}</span>
              </div>
            )
          })}
        </div>
      </nav>

      {error && (
        <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-medium text-red-700">
          {error}
        </div>
      )}

      {/* Grid 2 columnas con misma altura */}
      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_340px] lg:items-stretch">
        {/* Columna izquierda: Información general */}
        <div className="card p-6 space-y-5">
          <div className="flex items-center gap-3 border-b border-surface-100 pb-4">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-primary-50 text-primary-600">
              <ListChecks className="h-5 w-5" />
            </div>
            <div>
              <h2 className="card-title">Información general</h2>
              <p className="card-subtitle">Define los datos principales del curso.</p>
            </div>
          </div>

          <div className="space-y-4">
            {!tenantId && (
              <div>
                <label className="mb-1.5 block text-[13px] font-semibold text-[#19283b]">
                  Empresa <span className="text-red-500">*</span>
                </label>
                <AcademySelect
                  ariaLabel="Empresa del curso"
                  searchable
                  searchPlaceholder="Buscar empresa..."
                  emptyMessage="No hay empresas activas"
                  placeholder="Selecciona una empresa..."
                  value={selectedTenantId}
                  onChange={(val) => {
                    setError('')
                    setSelectedTenantId(val)
                  }}
                  options={tenants.map((t) => ({ value: t.id, label: t.name }))}
                />
              </div>
            )}

            <div>
              <label className="mb-1.5 block text-[13px] font-semibold text-[#19283b]">
                Título del curso <span className="text-red-500">*</span>
              </label>
              <input
                type="text"
                name="title"
                value={form.title}
                onChange={handleChange}
                required
                placeholder="Ej. Introducción al Desarrollo Web"
                className="input-field w-full !text-[13px]"
              />
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="mb-1.5 block text-[13px] font-semibold text-[#19283b]">
                  Slug (URL amigable) <span className="text-red-500">*</span>
                </label>
                <input
                  type="text"
                  name="slug"
                  value={form.slug}
                  onChange={handleChange}
                  placeholder="ej. desarrollo-web"
                  className="input-field w-full !text-[13px]"
                />
              </div>

              <div>
                <label className="mb-1.5 block text-[13px] font-semibold text-[#19283b]">
                  Categoría <span className="text-red-500">*</span>
                </label>
                <AcademySelect
                  ariaLabel="Categoría del curso"
                  searchable
                  searchPlaceholder="Buscar categoría..."
                  emptyMessage="Aún no hay categorías"
                  value={form.category}
                  onChange={(v) => setForm((prev) => ({ ...prev, category: v }))}
                  options={categoryOptions}
                  footerAction={
                    showNewCategory ? (
                      <div className="flex items-center gap-1.5 p-1">
                        <input
                          type="text"
                          value={newCategoryName}
                          onChange={(e) => setNewCategoryName(e.target.value)}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter') {
                              e.preventDefault()
                              handleCreateCategory()
                            }
                          }}
                          placeholder="Nueva categoría..."
                          className="h-9 min-w-0 flex-1 rounded-md border border-surface-200 bg-white px-2.5 text-[13px] text-surface-900 focus:border-primary-500 focus:outline-none"
                        />
                        <button
                          type="button"
                          disabled={creatingCategory || !newCategoryName.trim()}
                          onClick={handleCreateCategory}
                          className="btn-primary text-[13px] px-3 py-1.5 disabled:opacity-50"
                        >
                          {creatingCategory ? '...' : 'Crear'}
                        </button>
                      </div>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setShowNewCategory(true)}
                        className="flex w-full items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-semibold text-primary-600 hover:bg-primary-50 cursor-pointer"
                      >
                        <Plus className="h-3.5 w-3.5" />
                        Nueva categoría
                      </button>
                    )
                  }
                />
              </div>
            </div>

            <div>
              <label className="mb-1.5 block text-[13px] font-semibold text-[#19283b]">
                Descripción <span className="text-red-500">*</span>
              </label>
              <textarea
                name="description"
                value={form.description}
                onChange={handleChange}
                required
                maxLength={500}
                rows={4}
                placeholder="Describe el propósito del curso, qué aprenderá el estudiante y a quién está dirigido."
                className="input-field w-full resize-none !text-[13px]"
              />
              <p className="mt-1 text-right text-xs text-surface-400 tabular-nums">
                {form.description.length} / 500
              </p>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="mb-1.5 block text-[13px] font-semibold text-[#19283b]">
                  Descripción corta
                </label>
                <input
                  type="text"
                  name="short_description"
                  value={form.short_description}
                  onChange={handleChange}
                  maxLength={120}
                  placeholder="Resumen breve (máx. 120 caracteres)"
                  className="input-field w-full !text-[13px]"
                />
                <p className="mt-1 text-right text-xs text-surface-400 tabular-nums">
                  {form.short_description.length} / 120
                </p>
              </div>

              <div>
                <label className="mb-1.5 block text-[13px] font-semibold text-[#19283b]">
                  Nivel
                </label>
                <AcademySelect
                  ariaLabel="Nivel del curso"
                  value={form.level}
                  onChange={(v) => setForm((prev) => ({ ...prev, level: v }))}
                  options={[
                    { value: 'Principiante', label: 'Principiante' },
                    { value: 'Intermedio', label: 'Intermedio' },
                    { value: 'Avanzado', label: 'Avanzado' },
                  ]}
                />
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="mb-1.5 block text-[13px] font-semibold text-[#19283b]">
                  Precio
                </label>
                <input
                  type="text"
                  name="price"
                  disabled={!canManagePricing}
                  value={form.price}
                  onChange={handleChange}
                  placeholder={canManagePricing ? 'Gratis o monto (ej. 49.99)' : 'Requiere permiso de precios'}
                  className="input-field w-full text-[13px] disabled:bg-surface-100 disabled:text-surface-400"
                />
                {!canManagePricing && (
                  <p className="mt-1 text-xs text-surface-500">
                    El curso se creará como gratuito. Solo un Administrador o rol con permiso de precios puede definir el monto.
                  </p>
                )}
              </div>

              <div>
                <label className="mb-1.5 block text-[13px] font-semibold text-[#19283b]">
                  Estado
                </label>
                <AcademySelect
                  ariaLabel="Estado del curso"
                  value={form.status}
                  onChange={(v) => setForm((prev) => ({ ...prev, status: v }))}
                  options={[
                    { value: 'Borrador', label: 'Borrador' },
                    { value: 'Revisión', label: 'Revisión' },
                    { value: 'Publicado', label: 'Publicado' },
                  ]}
                />
              </div>
            </div>
          </div>
        </div>

        {/* Columna derecha: Portada + Consejos (estirada a la misma altura) */}
        <div className="flex flex-col gap-5 h-full">
          <div className="card p-5 space-y-3.5">
            <h2 className="card-title">Imagen de portada</h2>
            <CourseCoverField
              value={form.image_url}
              onChange={(url) => setForm((prev) => ({ ...prev, image_url: url }))}
              tenantId={effectiveTenantId}
            />
          </div>

          <div className="rounded-xl border border-primary-100 bg-[#eff6ff] p-5 space-y-3.5 flex-1 flex flex-col justify-center shadow-xs">
            <div className="flex items-center gap-2">
              <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-primary-100/80 text-primary-600">
                <Lightbulb className="h-4 w-4 shrink-0" />
              </div>
              <h2 className="text-sm font-bold text-[#19283b]">Antes de continuar</h2>
            </div>
            <ul className="space-y-2.5 text-[13px] text-surface-700">
              {[
                'Usa un título claro y atractivo.',
                'Incluye una descripción que explique el valor del curso.',
                'Elige la categoría y el nivel adecuado.',
                'Carga una imagen de portada en buena calidad.',
              ].map((tip) => (
                <li key={tip} className="flex items-start gap-2.5">
                  <CheckCircle2 className="h-4 w-4 shrink-0 text-primary-600 mt-0.5" />
                  <span>{tip}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </div>

      {/* Barra inferior de acciones */}
      <div className="flex items-center justify-between pt-2">
        <Link to={returnPath} className="btn-secondary text-sm">
          Cancelar
        </Link>
        <button
          type="submit"
          disabled={saving || !effectiveTenantId || !form.title.trim() || !form.description.trim()}
          className="btn-primary text-sm inline-flex items-center gap-2 disabled:opacity-50"
        >
          {saving ? 'Guardando...' : 'Crear y continuar'}
          <ArrowRight className="h-4 w-4" />
        </button>
      </div>
    </form>
  )
}
