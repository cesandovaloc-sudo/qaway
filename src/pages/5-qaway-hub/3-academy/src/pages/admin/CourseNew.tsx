import { useState, useEffect, useMemo, type ChangeEvent, type FormEvent } from 'react'
import { Link, useNavigate, useLocation } from 'react-router-dom'
import {
  ArrowLeft,
  ArrowRight,
  Check,
  CheckCircle2,
  ClipboardCheck,
  Eye,
  GraduationCap,
  Lightbulb,
  ListChecks,
  Plus,
  Send,
} from 'lucide-react'
import { useAuth } from '@/contexts/AuthContext'
import { useTenant } from '@/contexts/TenantContext'
import {
  createCourse,
  getCategories,
  getActiveAcademyTenants,
  createCategory,
  logActivity,
  normalizeAssessmentSettings,
} from '@/lib/services'
import type { AcademyTenant, Category, CourseAssessmentSettings } from '@/lib/types'
import { supabase } from '@/lib/supabase'
import { getCurrencySymbol, resolveTenantCurrency } from '@/lib/currency'
import { blockInvalidDurationKey, formatDurationHours } from '@/lib/duration'
import AcademyConfirmModal from '@/components/common/AcademyConfirmModal'
import AcademySelect from '@/components/common/AcademySelect'
import CourseCoverField from '@/components/common/CourseCoverField'
import { useAcademyPermissions } from '@/hooks/useAcademyPermissions'
import { academyRoutes } from '@/lib/routes'

const STATUS_MAP: Record<string, string> = {
  Borrador: 'draft',
  Revisión: 'review',
  Publicado: 'published',
}

type StepOneField = 'tenant_id' | 'title' | 'slug' | 'category' | 'description' | 'duration'

const STEP_ONE_ORDER: StepOneField[] = [
  'tenant_id',
  'title',
  'slug',
  'category',
  'description',
  'duration',
]

const STEP_ONE_FIELD_IDS: Record<StepOneField, string> = {
  tenant_id: 'new-course-tenant',
  title: 'new-course-title',
  slug: 'new-course-slug',
  category: 'new-course-category',
  description: 'new-course-description',
  duration: 'new-course-duration',
}

const STEPS = [
  { num: 1 as const, label: 'Información general' },
  { num: 2 as const, label: 'Configuración y publicación' },
]

const ASSESSMENT_ITEMS: Array<{
  key: keyof CourseAssessmentSettings
  label: string
  description: string
}> = [
  {
    key: 'entry_exam',
    label: 'Examen de entrada opcional',
    description: 'Diagnóstico inicial para medir conocimientos previos.',
  },
  {
    key: 'practice_quizzes',
    label: 'Prácticas y evaluaciones intermedias',
    description: 'Quizzes y ejercicios entre lecciones o módulos.',
  },
  {
    key: 'final_exam',
    label: 'Examen final / de salida',
    description: 'Evaluación integradora al cierre del curso.',
  },
  {
    key: 'video_checkpoints',
    label: 'Pausas interactivas dentro del video',
    description: 'Preguntas o hitos que aparecen durante la reproducción.',
  },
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
  const [currencyCode, setCurrencyCode] = useState('PEN')
  const effectiveTenantId = tenantId || selectedTenantId
  const [form, setForm] = useState({
    title: '',
    slug: '',
    description: '',
    short_description: '',
    level: 'Principiante',
    duration: '',
    category: '',
    image_url: '',
    is_free: true,
    price: '',
    featured: false,
    free_preview_lessons: 1,
    status: 'Borrador',
    assessment_settings: normalizeAssessmentSettings(null),
  })
  const [step, setStep] = useState<1 | 2>(1)
  const [createdCourse, setCreatedCourse] = useState<{ slug: string; title: string } | null>(null)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [fieldErrors, setFieldErrors] = useState<Partial<Record<StepOneField, string>>>({})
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

  useEffect(() => {
    if (!effectiveTenantId) {
      setCurrencyCode('PEN')
      return
    }
    let active = true
    supabase
      .from('core_tenants')
      .select('payment_settings')
      .eq('id', effectiveTenantId)
      .maybeSingle()
      .then(
        ({ data }) => {
          if (!active) return
          const settings = (data as { payment_settings?: Record<string, unknown> | null } | null)
            ?.payment_settings
          setCurrencyCode(resolveTenantCurrency(settings))
        },
        () => {
          if (active) setCurrencyCode('PEN')
        },
      )
    return () => {
      active = false
    }
  }, [effectiveTenantId])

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

  function clearFieldError(...fields: StepOneField[]) {
    setFieldErrors((prev) => {
      let changed = false
      const next = { ...prev }
      for (const field of fields) {
        if (next[field]) {
          delete next[field]
          changed = true
        }
      }
      return changed ? next : prev
    })
  }

  function handleChange(e: ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) {
    const { name, value } = e.target
    setError('')
    if (name === 'title') {
      clearFieldError('title', 'slug')
    } else if (
      name === 'slug' ||
      name === 'category' ||
      name === 'description' ||
      name === 'duration'
    ) {
      clearFieldError(name)
    }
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
      clearFieldError('category')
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

  function validateStepOne(): Partial<Record<StepOneField, string>> {
    const next: Partial<Record<StepOneField, string>> = {}
    if (!effectiveTenantId) next.tenant_id = 'Selecciona una empresa para continuar.'
    if (!form.title.trim()) next.title = 'Ingresa el título del curso.'
    if (!form.slug.trim()) next.slug = 'Ingresa el slug (URL) del curso.'
    if (!form.category.trim()) next.category = 'Selecciona o crea una categoría.'
    if (!form.description.trim()) next.description = 'Ingresa la descripción completa del curso.'
    if (form.duration.trim()) {
      const parsedDuration = Number(form.duration.trim().replace(',', '.'))
      if (!Number.isFinite(parsedDuration) || parsedDuration < 0 || parsedDuration > 500) {
        next.duration = 'Ingresa un número entre 0 y 500.'
      }
    }
    return next
  }

  function focusFirstError(errors: Partial<Record<StepOneField, string>>) {
    const firstField = STEP_ONE_ORDER.find((field) => Boolean(errors[field]))
    if (!firstField) return
    const targetId = STEP_ONE_FIELD_IDS[firstField]
    requestAnimationFrame(() => {
      const el = document.getElementById(targetId)
      if (!el) return
      el.scrollIntoView({ block: 'center', behavior: 'smooth' })
      el.focus({ preventScroll: true })
    })
  }

  function handleNextStep() {
    setStep(2)
  }

  function handleStepClick(targetStep: 1 | 2) {
    if (targetStep === step) return
    setStep(targetStep)
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault()
    if (step === 1) {
      setStep(2)
      return
    }
    if (!user?.id) return
    const errors = validateStepOne()
    if (Object.keys(errors).length > 0) {
      setFieldErrors(errors)
      setError('')
      setStep(1)
      focusFirstError(errors)
      return
    }

    setSaving(true)
    setError('')

    const parsedPrice =
      !canManagePricing || form.is_free
        ? null
        : form.price.trim()
          ? parseFloat(form.price.replace(/[^0-9.]/g, ''))
          : null
    const finalPrice = parsedPrice !== null && !Number.isNaN(parsedPrice) ? parsedPrice : null
    const isFree = !canManagePricing || form.is_free || finalPrice === null

    try {
      const created = await createCourse({
        title: form.title.trim(),
        slug:
          form.slug.trim() ||
          form.title
            .toLowerCase()
            .replace(/[^a-z0-9]+/g, '-')
            .replace(/(^-|-$)/g, ''),
        short_description: form.short_description.trim() || null,
        description: form.description.trim(),
        instructor_id: user.id,
        level: form.level,
        duration: formatDurationHours(form.duration) || null,
        category: form.category,
        image_url: form.image_url?.trim() || null,
        price: isFree ? null : finalPrice,
        is_free: isFree,
        featured: Boolean(form.featured),
        free_preview_lessons: Math.max(
          0,
          Math.min(99, parseInt(String(form.free_preview_lessons), 10) || 0),
        ),
        status: STATUS_MAP[form.status] || 'draft',
        assessment_settings: form.assessment_settings,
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
      setCreatedCourse({
        slug: created.slug || form.slug.trim(),
        title: created.title || form.title.trim(),
      })
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Error al crear el curso')
    } finally {
      setSaving(false)
    }
  }

  useEffect(() => {
    if (!createdCourse) return
    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === 'Escape') {
        navigate(returnPath)
      }
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [createdCourse, navigate, returnPath])

  const categoryOptions = visibleCategories
    .map((c) => ({ value: c.name, label: c.name }))
    .sort((a, b) => a.label.localeCompare(b.label, 'es'))

  const managePath = createdCourse
    ? createdCourse.slug
      ? fromTeacher
        ? academyRoutes.teacherCourseManage(createdCourse.slug)
        : academyRoutes.adminCourseEdit(createdCourse.slug)
      : returnPath
    : returnPath

  return (
    <>
    <form onSubmit={handleSubmit} noValidate className="acad-course-form">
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

      {/* Stepper real de 2 pasos */}
      <nav aria-label="Progreso de creación" className="card p-2 sm:p-2.5">
        <div className="acad-course-stepper">
          {STEPS.map((item) => {
            const isActive = step === item.num
            const isCompleted = step > item.num
            return (
              <button
                key={item.num}
                type="button"
                onClick={() => handleStepClick(item.num)}
                aria-current={isActive ? 'step' : undefined}
                className={`acad-course-step${isActive ? ' is-active' : ''}${isCompleted ? ' is-completed' : ''}`}
              >
                <span className="acad-course-step-num">
                  {isCompleted ? <Check className="h-3.5 w-3.5" /> : item.num}
                </span>
                <span className="truncate">{item.label}</span>
              </button>
            )
          })}
        </div>
      </nav>

      {error && (
        <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-medium text-red-700">
          {error}
        </div>
      )}

      {step === 1 ? (
        <>
          {/* Paso 1: Información general */}
          <div className="acad-course-form-grid">
            <div className="acad-course-form-main">
              <div className="card acad-course-form-card">
                <div className="acad-course-form-card-head">
                  <div className="acad-course-form-icon">
                    <ListChecks className="h-5 w-5" />
                  </div>
                  <div>
                    <h2 className="card-title">Información general</h2>
                    <p className="card-subtitle">Define los datos principales del curso.</p>
                  </div>
                </div>

                <div className="acad-course-form-fields">
                  {!tenantId && (
                    <div className="acad-course-inline-field">
                      <div className="acad-course-inline-label">
                        <label className="label-field">
                          Empresa <span className="text-red-500">*</span>
                        </label>
                      </div>
                      <div className="acad-course-inline-control">
                        <AcademySelect
                          id="new-course-tenant"
                          ariaLabel="Empresa del curso"
                          ariaInvalid={Boolean(fieldErrors.tenant_id)}
                          searchable
                          searchPlaceholder="Buscar empresa..."
                          emptyMessage="No hay empresas activas"
                          placeholder="Selecciona una empresa..."
                          value={selectedTenantId}
                          onChange={(val) => {
                            setError('')
                            clearFieldError('tenant_id')
                            setSelectedTenantId(val)
                          }}
                          options={tenants.map((t) => ({ value: t.id, label: t.name }))}
                        />
                        {fieldErrors.tenant_id && (
                          <p className="acad-field-error" role="alert">
                            {fieldErrors.tenant_id}
                          </p>
                        )}
                      </div>
                    </div>
                  )}

                  <div className="acad-course-inline-field">
                    <div className="acad-course-inline-label">
                      <label className="label-field">
                        Título del curso <span className="text-red-500">*</span>
                      </label>
                    </div>
                    <div className="acad-course-inline-control">
                      <input
                        id="new-course-title"
                        type="text"
                        name="title"
                        value={form.title}
                        onChange={handleChange}
                        aria-invalid={Boolean(fieldErrors.title) || undefined}
                        placeholder="Ej. Introducción al Desarrollo Web"
                        className="input-field"
                      />
                      {fieldErrors.title && (
                        <p className="acad-field-error" role="alert">
                          {fieldErrors.title}
                        </p>
                      )}
                    </div>
                  </div>

                  <div className="acad-course-inline-field">
                    <div className="acad-course-inline-label">
                      <label className="label-field">
                        Slug (URL) <span className="text-red-500">*</span>
                      </label>
                    </div>
                    <div className="acad-course-inline-control">
                      <input
                        id="new-course-slug"
                        type="text"
                        name="slug"
                        value={form.slug}
                        onChange={handleChange}
                        aria-invalid={Boolean(fieldErrors.slug) || undefined}
                        placeholder="ej. desarrollo-web"
                        className="input-field"
                      />
                      {fieldErrors.slug && (
                        <p className="acad-field-error" role="alert">
                          {fieldErrors.slug}
                        </p>
                      )}
                    </div>
                  </div>

                  <div className="acad-course-inline-field">
                    <div className="acad-course-inline-label">
                      <label className="label-field">
                        Categoría <span className="text-red-500">*</span>
                      </label>
                    </div>
                    <div className="acad-course-inline-control">
                      <AcademySelect
                        id="new-course-category"
                        ariaLabel="Categoría del curso"
                        ariaInvalid={Boolean(fieldErrors.category)}
                        searchable
                        searchPlaceholder="Buscar categoría..."
                        emptyMessage="Aún no hay categorías"
                        value={form.category}
                        onChange={(v) => {
                          setError('')
                          clearFieldError('category')
                          setForm((prev) => ({ ...prev, category: v }))
                        }}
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
                                className="btn-primary btn-sm"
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
                      {fieldErrors.category && (
                        <p className="acad-field-error" role="alert">
                          {fieldErrors.category}
                        </p>
                      )}
                    </div>
                  </div>

                  <div className="acad-course-inline-field acad-course-inline-field--top">
                    <div className="acad-course-inline-label">
                      <label className="label-field">
                        Descripción completa <span className="text-red-500">*</span>
                      </label>
                      <span className="acad-course-form-counter">
                        {form.description.length} / 500
                      </span>
                    </div>
                    <div className="acad-course-inline-control">
                      <textarea
                        id="new-course-description"
                        name="description"
                        value={form.description}
                        onChange={handleChange}
                        aria-invalid={Boolean(fieldErrors.description) || undefined}
                        maxLength={500}
                        rows={2}
                        placeholder="Describe el propósito del curso, qué aprenderá el estudiante y a quién está dirigido."
                        className="input-field acad-course-form-textarea"
                      />
                      {fieldErrors.description && (
                        <p className="acad-field-error" role="alert">
                          {fieldErrors.description}
                        </p>
                      )}
                    </div>
                  </div>

                  <div className="acad-course-inline-field acad-course-inline-field--top">
                    <div className="acad-course-inline-label">
                      <label className="label-field">Descripción corta</label>
                      <span className="acad-course-form-counter">
                        {form.short_description.length} / 120
                      </span>
                    </div>
                    <div className="acad-course-inline-control">
                      <textarea
                        name="short_description"
                        value={form.short_description}
                        onChange={handleChange}
                        maxLength={120}
                        rows={2}
                        placeholder="Resumen breve (máx. 120 caracteres)"
                        className="input-field acad-course-form-textarea acad-course-form-textarea--short"
                      />
                    </div>
                  </div>

                  <div className="acad-course-inline-field">
                    <div className="acad-course-inline-label">
                      <label className="label-field">Nivel</label>
                    </div>
                    <div className="acad-course-inline-control acad-course-inline-control--split">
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
                      <div className="acad-course-inline-subfield">
                        <label htmlFor="new-course-duration" className="label-field">
                          Duración estimada
                        </label>
                        <div className="acad-duration-input-wrap">
                          <input
                            id="new-course-duration"
                            type="number"
                            name="duration"
                            min={0}
                            max={500}
                            step={0.5}
                            inputMode="decimal"
                            value={form.duration}
                            onChange={handleChange}
                            onKeyDown={blockInvalidDurationKey}
                            aria-invalid={Boolean(fieldErrors.duration) || undefined}
                            placeholder="Ej. 4"
                            className="input-field acad-duration-input"
                          />
                          <span className="acad-duration-suffix" aria-hidden="true">
                            h
                          </span>
                        </div>
                        {fieldErrors.duration && (
                          <p className="acad-field-error" role="alert">
                            {fieldErrors.duration}
                          </p>
                        )}
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            <div className="acad-course-form-aside">
              <div className="card acad-course-form-card--compact">
                <h2 className="card-title">Imagen de portada</h2>
                <CourseCoverField
                  value={form.image_url}
                  onChange={(url) => setForm((prev) => ({ ...prev, image_url: url }))}
                  tenantId={effectiveTenantId}
                />
              </div>

              <div className="acad-course-tips">
                <div className="acad-course-tips-head">
                  <div className="acad-course-form-icon">
                    <Lightbulb className="h-4 w-4 shrink-0" />
                  </div>
                  <h2 className="card-title">Antes de continuar</h2>
                </div>
                <ul className="acad-course-tips-list">
                  {[
                    'Usa un título claro y atractivo.',
                    'Incluye una descripción que explique el valor del curso.',
                    'Elige la categoría y el nivel adecuado.',
                    'Carga una imagen de portada en buena calidad.',
                  ].map((tip) => (
                    <li key={tip} className="acad-course-tips-item">
                      <CheckCircle2 className="h-4 w-4 shrink-0 text-primary-600 mt-0.5" />
                      <span>{tip}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          </div>

          <div key="footer-step-1" className="acad-course-form-footer">
            <Link to={returnPath} className="btn-secondary">
              Cancelar
            </Link>
            <button
              key="btn-step-1-next"
              type="button"
              onClick={(e) => {
                e.preventDefault()
                e.stopPropagation()
                handleNextStep()
              }}
              className="acad-btn-soft-primary"
            >
              Siguiente
              <ArrowRight className="h-4 w-4" />
            </button>
          </div>
        </>
      ) : (
        <>
          {/* Paso 2: Configuración y publicación */}
          <div className="acad-course-form-grid">
            <div className="acad-course-form-main">
              <div className="card acad-course-form-card">
                <div className="acad-course-form-card-head">
                  <div className="acad-course-form-icon">
                    <ClipboardCheck className="h-5 w-5" />
                  </div>
                  <div>
                    <h2 className="card-title">Evaluaciones y dinámicas del curso</h2>
                    <p className="card-subtitle">
                      Define qué dinámicas de evaluación se habilitan en este curso.
                    </p>
                  </div>
                </div>

                <div className="acad-course-check-grid">
                  {ASSESSMENT_ITEMS.map(({ key, label, description }) => {
                    const isChecked = form.assessment_settings[key]
                    return (
                      <label
                        key={key}
                        className={`acad-course-check-card${isChecked ? ' is-checked' : ''}`}
                      >
                        <input
                          type="checkbox"
                          checked={isChecked}
                          onChange={(e) =>
                            setForm((prev) => ({
                              ...prev,
                              assessment_settings: {
                                ...prev.assessment_settings,
                                [key]: e.target.checked,
                              },
                            }))
                          }
                          className="acad-course-checkbox"
                        />
                        <span>
                          <span className="acad-course-check-title">{label}</span>
                          <span className="acad-course-check-desc">{description}</span>
                        </span>
                      </label>
                    )
                  })}
                </div>
              </div>

              <div className="card acad-course-form-card">
                <div className="acad-course-form-card-head">
                  <div className="acad-course-form-icon">
                    <Eye className="h-5 w-5" />
                  </div>
                  <div>
                    <h2 className="card-title">Precio y visibilidad</h2>
                    <p className="card-subtitle">
                      Configura el acceso, precio, destacado y vista previa gratuita.
                    </p>
                  </div>
                </div>

                <div className="acad-course-form-fields acad-course-form-fields--spaced">
                  <div className="acad-course-form-row">
                    <div>
                      <label htmlFor="new-course-is-free" className="acad-course-toggle-row">
                        <input
                          type="checkbox"
                          id="new-course-is-free"
                          disabled={!canManagePricing}
                          checked={!canManagePricing || form.is_free}
                          onChange={(e) =>
                            setForm((prev) => ({
                              ...prev,
                              is_free: e.target.checked,
                              ...(e.target.checked ? { price: '' } : {}),
                            }))
                          }
                          className="acad-course-checkbox"
                        />
                        <span>Curso gratuito</span>
                      </label>
                      {!canManagePricing && (
                        <p className="acad-course-form-note">
                          El curso se creará como gratuito. Solo un Administrador o rol con permiso de precios puede definir el monto.
                        </p>
                      )}
                    </div>

                    <div>
                      <label className="label-field">Precio</label>
                      <div className="acad-price-input-wrap">
                        <span className="acad-price-currency-prefix" aria-hidden="true">
                          {getCurrencySymbol(currencyCode)}
                        </span>
                        <input
                          type="text"
                          name="price"
                          disabled={!canManagePricing || form.is_free}
                          value={form.price}
                          onChange={handleChange}
                          placeholder={form.is_free ? 'Gratis' : 'Ej. 49.99'}
                          className="input-field acad-price-input disabled:bg-surface-100 disabled:text-surface-400"
                        />
                      </div>
                    </div>
                  </div>

                  <div className="acad-course-form-row">
                    <div>
                      <label htmlFor="new-course-featured" className="acad-course-toggle-row">
                        <input
                          type="checkbox"
                          id="new-course-featured"
                          checked={form.featured}
                          onChange={(e) =>
                            setForm((prev) => ({ ...prev, featured: e.target.checked }))
                          }
                          className="acad-course-checkbox"
                        />
                        <span>Curso destacado</span>
                      </label>
                    </div>

                    <div>
                      <label className="label-field">Lecciones de vista previa gratis</label>
                      <input
                        type="number"
                        min={0}
                        max={99}
                        value={form.free_preview_lessons}
                        onChange={(e) =>
                          setForm((prev) => ({
                            ...prev,
                            free_preview_lessons: parseInt(e.target.value, 10) || 0,
                          }))
                        }
                        className="input-field acad-course-preview-input"
                      />
                    </div>
                  </div>
                </div>
              </div>
            </div>

            <div className="acad-course-form-aside">
              <div className="card acad-course-form-card--compact">
                <div className="acad-course-form-card-head">
                  <div className="acad-course-form-icon">
                    <Send className="h-4 w-4" />
                  </div>
                  <div>
                    <h2 className="card-title">Publicación</h2>
                    <p className="card-subtitle">Elige el estado inicial y confirma los datos.</p>
                  </div>
                </div>

                <div>
                  <label className="label-field">Estado</label>
                  <AcademySelect
                    ariaLabel="Estado del curso"
                    value={form.status}
                    onChange={(v) => setForm((prev) => ({ ...prev, status: v }))}
                    options={[
                      { value: 'Borrador', label: 'Borrador' },
                      { value: 'Publicado', label: 'Publicado' },
                    ]}
                  />
                </div>

                <div className="acad-course-summary">
                  {form.image_url && (
                    <img
                      src={form.image_url}
                      alt={form.title || 'Portada del curso'}
                      className="acad-course-summary-thumb"
                    />
                  )}
                  <dl className="acad-course-summary-list">
                    <div className="acad-course-summary-row">
                      <dt>Título</dt>
                      <dd>{form.title.trim() || '—'}</dd>
                    </div>
                    <div className="acad-course-summary-row">
                      <dt>Slug</dt>
                      <dd>{form.slug.trim() || '—'}</dd>
                    </div>
                    <div className="acad-course-summary-row">
                      <dt>Categoría</dt>
                      <dd>{form.category || '—'}</dd>
                    </div>
                    <div className="acad-course-summary-row">
                      <dt>Nivel</dt>
                      <dd>{form.level}</dd>
                    </div>
                    {formatDurationHours(form.duration) && (
                      <div className="acad-course-summary-row">
                        <dt>Duración</dt>
                        <dd>{formatDurationHours(form.duration)}</dd>
                      </div>
                    )}
                  </dl>
                </div>
              </div>
            </div>
          </div>

          <div key="footer-step-2" className="acad-course-form-footer">
            <button
              key="btn-step-2-prev"
              type="button"
              onClick={(e) => {
                e.preventDefault()
                e.stopPropagation()
                setError('')
                setStep(1)
              }}
              className="btn-secondary"
            >
              <ArrowLeft className="h-4 w-4" />
              Anterior
            </button>
            <button
              key="btn-step-2-submit"
              type="submit"
              disabled={saving}
              className="btn-primary"
            >
              {saving ? 'Guardando...' : 'Guardar curso'}
            </button>
          </div>
        </>
      )}
    </form>

    <AcademyConfirmModal
      open={createdCourse !== null}
      title="Curso guardado correctamente"
      message={
        createdCourse
          ? `"${createdCourse.title}" ya quedó registrado en la base de datos.`
          : ''
      }
      variant="info"
      cancelLabel="Volver a cursos"
      confirmLabel="Ir a cargar primer módulo"
      confirmIcon={<ArrowRight className="h-4 w-4" />}
      onCancel={() => navigate(returnPath)}
      onConfirm={() => navigate(managePath)}
    />
    </>
  )
}
