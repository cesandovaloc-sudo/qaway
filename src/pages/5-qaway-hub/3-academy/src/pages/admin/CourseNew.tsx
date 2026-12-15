import { useState, useEffect, type ChangeEvent, type FormEvent } from 'react'
import { Link, useNavigate, useLocation } from 'react-router-dom'
import {
  ArrowRight,
  CheckCircle2,
  GraduationCap,
  ImagePlus,
  Lightbulb,
  ListChecks,
} from 'lucide-react'
import { useAuth } from '@/contexts/AuthContext'
import { useTenant } from '@/contexts/TenantContext'
import { createCourse, getCategories } from '@/lib/services'
import type { Category } from '@/lib/types'
import AcademySelect from '@/components/common/AcademySelect'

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
  const fromTeacher = location.pathname.startsWith('/academy/app/docente')
  const returnPath = fromTeacher ? '/academy/app/docente/cursos' : '/academy/app/admin/cursos'

  const [categories, setCategories] = useState<Category[]>([])
  const [form, setForm] = useState({
    title: '',
    slug: '',
    description: '',
    short_description: '',
    level: 'Principiante',
    category: 'Desarrollo',
    image_url: '',
    price: '',
    status: 'Borrador',
  })
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    getCategories({ activeOnly: true })
      .then((data) => {
        setCategories(data || [])
        if (data?.length > 0) {
          setForm((prev) => ({ ...prev, category: data[0].name }))
        }
      })
      .catch(() => {})
  }, [])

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

  async function handleSubmit(e: FormEvent) {
    e.preventDefault()
    if (!user?.id) return

    setSaving(true)
    setError('')

    const isFree = !form.price || form.price.trim().toLowerCase() === 'gratis'
    const price = isFree ? null : parseFloat(form.price.replace(/[^0-9.]/g, ''))

    try {
      await createCourse({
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
        tenant_id: tenantId,
      })
      navigate(returnPath)
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Error al crear el curso')
    } finally {
      setSaving(false)
    }
  }

  const categoryOptions =
    categories.length > 0
      ? categories.map((c) => ({ value: c.name, label: c.name }))
      : [
          { value: 'Desarrollo', label: 'Desarrollo' },
          { value: 'Marketing', label: 'Marketing' },
          { value: 'Diseño', label: 'Diseño' },
          { value: 'Negocios', label: 'Negocios' },
        ]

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

      {/* Stepper de 4 pasos */}
      <nav aria-label="Progreso de creación" className="flex flex-wrap items-center gap-3 sm:gap-6 border-b border-surface-200 pb-4">
        {STEPS.map((step, idx) => {
          const isActive = step.num === 1
          return (
            <div key={step.num} className="flex items-center gap-2.5">
              <span
                className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-xs font-bold ${
                  isActive
                    ? 'bg-primary-600 text-white'
                    : 'border border-surface-200 bg-white text-surface-500'
                }`}
              >
                {step.num}
              </span>
              <span
                className={`text-sm font-semibold ${
                  isActive ? 'text-primary-600' : 'text-surface-500'
                }`}
              >
                {step.label}
              </span>
              {idx < STEPS.length - 1 && (
                <span className="hidden sm:inline-block ml-2 h-px w-8 bg-surface-200" aria-hidden="true" />
              )}
            </div>
          )
        })}
      </nav>

      {error && (
        <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-medium text-red-700">
          {error}
        </div>
      )}

      {/* Grid 2 columnas */}
      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_340px] lg:items-start">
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
            <div>
              <label className="mb-1.5 block text-sm font-semibold text-surface-700">
                Título del curso <span className="text-red-500">*</span>
              </label>
              <input
                type="text"
                name="title"
                value={form.title}
                onChange={handleChange}
                required
                placeholder="Ej. Introducción al Desarrollo Web"
                className="input-field w-full"
              />
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="mb-1.5 block text-sm font-semibold text-surface-700">
                  Slug (URL amigable) <span className="text-red-500">*</span>
                </label>
                <input
                  type="text"
                  name="slug"
                  value={form.slug}
                  onChange={handleChange}
                  placeholder="ej. desarrollo-web"
                  className="input-field w-full"
                />
              </div>

              <div>
                <label className="mb-1.5 block text-sm font-semibold text-surface-700">
                  Categoría <span className="text-red-500">*</span>
                </label>
                <AcademySelect
                  ariaLabel="Categoría del curso"
                  value={form.category}
                  onChange={(v) => setForm((prev) => ({ ...prev, category: v }))}
                  options={categoryOptions}
                />
              </div>
            </div>

            <div>
              <label className="mb-1.5 block text-sm font-semibold text-surface-700">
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
                className="input-field w-full resize-none"
              />
              <p className="mt-1 text-right text-xs text-surface-400 tabular-nums">
                {form.description.length} / 500
              </p>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="mb-1.5 block text-sm font-semibold text-surface-700">
                  Descripción corta
                </label>
                <input
                  type="text"
                  name="short_description"
                  value={form.short_description}
                  onChange={handleChange}
                  maxLength={120}
                  placeholder="Resumen breve (máx. 120 caracteres)"
                  className="input-field w-full"
                />
                <p className="mt-1 text-right text-xs text-surface-400 tabular-nums">
                  {form.short_description.length} / 120
                </p>
              </div>

              <div>
                <label className="mb-1.5 block text-sm font-semibold text-surface-700">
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
                <label className="mb-1.5 block text-sm font-semibold text-surface-700">
                  Precio
                </label>
                <input
                  type="text"
                  name="price"
                  value={form.price}
                  onChange={handleChange}
                  placeholder="Gratis o monto (ej. 49.90)"
                  className="input-field w-full"
                />
              </div>

              <div>
                <label className="mb-1.5 block text-sm font-semibold text-surface-700">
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

        {/* Columna derecha: Portada + Consejos */}
        <div className="space-y-5">
          <div className="card p-5 space-y-3.5">
            <h2 className="card-title">Imagen de portada</h2>

            <div className="relative overflow-hidden rounded-xl border border-dashed border-primary-300 bg-gradient-to-br from-primary-600 to-primary-800 aspect-video flex flex-col items-center justify-center p-4 text-center text-white">
              {form.image_url ? (
                <img
                  src={form.image_url}
                  alt="Vista previa de portada"
                  className="absolute inset-0 h-full w-full object-cover"
                />
              ) : (
                <>
                  <ImagePlus className="h-8 w-8 mb-2 opacity-90" />
                  <p className="text-sm font-bold">Sube una imagen</p>
                  <p className="text-xs text-primary-100 mt-0.5">JPG, PNG o WebP · 1280 × 720 px</p>
                </>
              )}
            </div>

            <input
              type="url"
              name="image_url"
              value={form.image_url}
              onChange={handleChange}
              placeholder="https://... (URL de portada opcional)"
              className="input-field w-full text-xs"
            />
          </div>

          <div className="card p-5 space-y-3 bg-primary-50/40 border-primary-100">
            <div className="flex items-center gap-2 text-primary-700">
              <Lightbulb className="h-4 w-4 shrink-0" />
              <h2 className="text-sm font-bold text-surface-900">Antes de continuar</h2>
            </div>
            <ul className="space-y-2.5 text-xs text-surface-600">
              {[
                'Usa un título claro y atractivo.',
                'Incluye una descripción que explique el valor del curso.',
                'Elige la categoría y el nivel adecuado.',
                'Carga una imagen de portada en buena calidad.',
              ].map((tip) => (
                <li key={tip} className="flex items-start gap-2">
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
          disabled={saving || !form.title.trim() || !form.description.trim()}
          className="btn-primary text-sm inline-flex items-center gap-2 disabled:opacity-50"
        >
          {saving ? 'Guardando...' : 'Crear y continuar'}
          <ArrowRight className="h-4 w-4" />
        </button>
      </div>
    </form>
  )
}
