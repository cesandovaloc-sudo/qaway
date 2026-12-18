import { supabase } from '@/lib/supabase'
import type { Course, CourseAssessmentSettings, Lesson, Module } from '@/lib/types'

export const DEFAULT_ASSESSMENT_SETTINGS: CourseAssessmentSettings = {
  entry_exam: false,
  practice_quizzes: true,
  final_exam: false,
  video_checkpoints: false,
}

export function normalizeAssessmentSettings(
  value?: Partial<CourseAssessmentSettings> | null,
): CourseAssessmentSettings {
  return {
    entry_exam: typeof value?.entry_exam === 'boolean' ? value.entry_exam : DEFAULT_ASSESSMENT_SETTINGS.entry_exam,
    practice_quizzes:
      typeof value?.practice_quizzes === 'boolean'
        ? value.practice_quizzes
        : DEFAULT_ASSESSMENT_SETTINGS.practice_quizzes,
    final_exam: typeof value?.final_exam === 'boolean' ? value.final_exam : DEFAULT_ASSESSMENT_SETTINGS.final_exam,
    video_checkpoints:
      typeof value?.video_checkpoints === 'boolean'
        ? value.video_checkpoints
        : DEFAULT_ASSESSMENT_SETTINGS.video_checkpoints,
  }
}
import { getQuery, invalidateQuery, tenantCacheKey } from './queryCache'
import { getScopedTenantId } from './tenantScope'

const COURSE_BY_SLUG_TTL = 60_000

export interface CourseFilters {
  category?: string
  level?: string
  search?: string
  status?: string
}

let _cachedCourses: Course[] | null = null
let _coursesCacheTime = 0
let _cachedCoursesKey: string | null = null
const COURSES_CACHE_TTL = 5 * 60 * 1000 // 5 minutos de vigencia en memoria

export function getCachedCoursesSync(): Course[] | null {
  const expectedKey = `${getScopedTenantId() ?? 'global'}:published`
  if (_cachedCoursesKey !== expectedKey) return null
  return _cachedCourses
}

export async function getCourses({ category, level, search, status = 'published' }: CourseFilters = {}, forceRefresh = false) {
  const tenantId = getScopedTenantId()
  const isDefaultQuery = !category && !level && !search
  const cacheKey = `${tenantId ?? 'global'}:${status}`

  // Retornar de inmediato si la consulta por defecto ya esta en cache de memoria fresco
  if (isDefaultQuery && !forceRefresh && _cachedCoursesKey === cacheKey && _cachedCourses && (Date.now() - _coursesCacheTime < COURSES_CACHE_TTL)) {
  return _cachedCourses
  }

  let query = supabase
    .from('acad_courses')
    .select(`
       id, tenant_id, title, slug, description, short_description, category, level,
      duration, price, is_free, image_url, status, featured, free_preview_lessons, created_at
    `)
    .eq('status', status)

  if (status === 'published' && !tenantId) query = query.is('tenant_id', null)
  else if (tenantId) query = query.eq('tenant_id', tenantId)

  if (category) query = query.eq('category', category)
  if (level) query = query.eq('level', level)
  if (search) query = query.ilike('title', `%${search}%`)

  query = query.order('created_at', { ascending: false })

  const { data, error } = await query
  if (error) {
    // error propagates below
    throw error
  }

  const courses = data as unknown as Course[]
  if (isDefaultQuery) {
    _cachedCourses = courses
    _coursesCacheTime = Date.now()
    _cachedCoursesKey = cacheKey
  }
  return courses
}

export async function getFeaturedCourses() {
  const tenantId = getScopedTenantId()
  const { data, error } = await supabase
    .from('acad_courses')
    .select(`
      id, title, slug, short_description, category, level, duration, price,
      is_free, image_url, free_preview_lessons, featured,
      instructor:instructor_id (id, full_name)
    `)
    .eq('status', 'published')
    .eq('featured', true)
    .filter(tenantId ? 'tenant_id' : 'tenant_id', tenantId ? 'eq' : 'is', tenantId ?? 'null')
    .order('created_at', { ascending: false })
    .limit(6)

  if (error) throw error
  return data as unknown as Course[]
}

export async function getPopularCourses(limit = 4) {
  const tenantId = getScopedTenantId()
  const { data: enrollments, error: enrollError } = await supabase
    .from('acad_enrollments')
    .select('course_id')
    .eq('status', 'active')
    .filter(tenantId ? 'tenant_id' : 'tenant_id', tenantId ? 'eq' : 'is', tenantId ?? 'null')
    .limit(50)

  if (enrollError) throw enrollError

  const counts: Record<string, number> = {}
  for (const enrollment of (enrollments || [])) {
    counts[enrollment.course_id] = (counts[enrollment.course_id] || 0) + 1
  }

  const courseIds = Object.entries(counts)
    .sort((a, b) => b[1] - a[1])
    .slice(0, limit)
    .map(([id]) => id)

  if (courseIds.length === 0) return []

  const { data, error } = await supabase
    .from('acad_courses')
    .select(`
      id, title, slug, short_description, category, level, duration, price,
      is_free, image_url, free_preview_lessons, featured,
      instructor:instructor_id (id, full_name)
    `)
    .in('id', courseIds)
    .eq('status', 'published')
    .filter(tenantId ? 'tenant_id' : 'tenant_id', tenantId ? 'eq' : 'is', tenantId ?? 'null')

  if (error) throw error
  return data as unknown as Course[]
}

export async function getNewCourses(limit = 4) {
  const tenantId = getScopedTenantId()
  const { data, error } = await supabase
    .from('acad_courses')
    .select(`
      id, title, slug, short_description, category, level, duration, price,
      is_free, image_url, free_preview_lessons, featured,
      instructor:instructor_id (id, full_name)
    `)
    .eq('status', 'published')
    .filter(tenantId ? 'tenant_id' : 'tenant_id', tenantId ? 'eq' : 'is', tenantId ?? 'null')
    .order('created_at', { ascending: false })
    .limit(limit)

  if (error) throw error
  return data as unknown as Course[]
}

export async function getTopRatedCourses(limit = 3) {
  const tenantId = getScopedTenantId()
  const { data: progressData, error: progressError } = await supabase
    .from('acad_progress')
    .select('lesson_id')
    .eq('completed', true)
    .filter(tenantId ? 'tenant_id' : 'tenant_id', tenantId ? 'eq' : 'is', tenantId ?? 'null')
    .limit(limit * 5)

  if (progressError) throw progressError
  if (!progressData || progressData.length === 0) return []

  const lessonIds = [...new Set(progressData.map((progress) => progress.lesson_id))]

  const { data: lessons, error: lessonError } = await supabase
    .from('acad_lessons')
    .select('module_id')
    .in('id', lessonIds)

  if (lessonError) throw lessonError
  if (!lessons || lessons.length === 0) return []

  const moduleIds = [...new Set(lessons.map((lesson) => lesson.module_id))]

  const { data: modules, error: moduleError } = await supabase
    .from('acad_modules')
    .select('course_id')
    .in('id', moduleIds)

  if (moduleError) throw moduleError
  if (!modules || modules.length === 0) return []

  const courseIds = [...new Set(modules.map((module) => module.course_id))].slice(0, limit)

  const { data, error } = await supabase
    .from('acad_courses')
    .select(`
      id, title, slug, short_description, category, level, duration, price,
      is_free, image_url, free_preview_lessons, featured,
      instructor:instructor_id (id, full_name)
    `)
    .in('id', courseIds)
    .eq('status', 'published')
    .filter(tenantId ? 'tenant_id' : 'tenant_id', tenantId ? 'eq' : 'is', tenantId ?? 'null')

  if (error) throw error
  return data as unknown as Course[]
}

export function getCourseBySlug(slug: string): Promise<Course> {
  return getQuery(
    tenantCacheKey(`course:${slug}`, getScopedTenantId()),
    async () => {
      let query = supabase
        .from('acad_courses')
        .select(`
          id, title, slug, description, short_description, category, level,
          duration, price, is_free, image_url, status, featured, free_preview_lessons,
          what_you_learn, requirements, target_audience, assessment_settings,
          modules:acad_modules (
            id, parent_id, title, description, sort_order,
            lessons:acad_lessons (
              id, title, content, duration, video_url, item_type, sort_order, status,
              transcript, transcript_status,
              resources:acad_resources (id, title, type, file_url, file_size)
            )
          )
        `)
        .eq('slug', slug)
      const tenantId = getScopedTenantId()
      query = tenantId ? query.eq('tenant_id', tenantId) : query.is('tenant_id', null)
      const { data, error } = await query
        .single()

      if (error) throw error
      return data as unknown as Course
    },
    COURSE_BY_SLUG_TTL,
  )
}

export async function createCourse(data: Partial<Course>) {
  const tenantId = data.tenant_id || getScopedTenantId()
  if (!tenantId) throw new Error('No hay una empresa activa para crear el curso')
  const { data: course, error } = await supabase
    .from('acad_courses')
    .insert({ ...data, tenant_id: tenantId })
    .select()
    .single()

  if (error) throw error
  invalidateQuery('course:')
  return course as Course
}

export async function updateCourse(id: string, data: Partial<Course>) {
  const tenantId = getScopedTenantId()
  if (!tenantId) throw new Error('No hay una empresa activa para editar el curso')
  const { data: course, error } = await supabase
    .from('acad_courses')
    .update(data)
    .eq('id', id)
    .eq('tenant_id', tenantId)
    .select()
    .single()

  if (error) throw error
  invalidateQuery('course:')
  return course as Course
}

export async function deleteCourse(id: string) {
  const { error } = await supabase
    .from('acad_courses')
    .update({ status: 'archived' })
    .eq('id', id)

  if (error) throw error
  invalidateQuery('course:')
}

export interface FlattenedLesson {
  lesson: Lesson
  number: number
  moduleId: string
  parentModuleId: string
  parentModuleTitle: string
  parentModuleIndex: number
  submoduleId: string | null
  submoduleTitle: string | null
  submoduleIndex: number | null
  lessonIndexInNode: number
  label: string
}

function sortByOrder<T extends { sort_order?: number | null }>(items: T[]): T[] {
  return [...items].sort((a, b) => (a.sort_order ?? 0) - (b.sort_order ?? 0))
}

export function buildModuleTree<
  T extends {
    id: string
    parent_id?: string | null
    sort_order?: number | null
    lessons?: Array<{ sort_order?: number | null }> | null
    submodules?: T[] | null
  } = Module,
>(modules: T[] | null | undefined): T[] {
  if (!modules || modules.length === 0) return []
  const roots: T[] = []
  const childrenByParent = new Map<string, T[]>()

  for (const raw of modules) {
    const node: T = {
      ...raw,
      lessons: sortByOrder(raw.lessons || []),
      submodules: [],
    }
    if (node.parent_id) {
      const list = childrenByParent.get(node.parent_id) || []
      list.push(node)
      childrenByParent.set(node.parent_id, list)
    } else {
      roots.push(node)
    }
  }

  const rootIds = new Set(roots.map((r) => r.id))
  for (const [parentId, subs] of childrenByParent.entries()) {
    if (!rootIds.has(parentId)) {
      roots.push(...subs)
    }
  }

  return sortByOrder(roots).map((root) => ({
    ...root,
    submodules: sortByOrder(childrenByParent.get(root.id) || []),
  }))
}

export function flattenLessonsFromTree(modules: Module[] | null | undefined): FlattenedLesson[] {
  const tree = buildModuleTree(modules)
  const flat: FlattenedLesson[] = []
  let number = 0

  tree.forEach((root, mIdx) => {
    const rootNumber = mIdx + 1
    ;(root.lessons || []).forEach((lesson, lIdx) => {
      number += 1
      flat.push({
        lesson,
        number,
        moduleId: root.id,
        parentModuleId: root.id,
        parentModuleTitle: root.title,
        parentModuleIndex: mIdx,
        submoduleId: null,
        submoduleTitle: null,
        submoduleIndex: null,
        lessonIndexInNode: lIdx,
        label: `${rootNumber}.${lIdx + 1}`,
      })
    })

    ;(root.submodules || []).forEach((sub, sIdx) => {
      const subNumber = `${rootNumber}.${sIdx + 1}`
      ;(sub.lessons || []).forEach((lesson, lIdx) => {
        number += 1
        flat.push({
          lesson,
          number,
          moduleId: sub.id,
          parentModuleId: root.id,
          parentModuleTitle: root.title,
          parentModuleIndex: mIdx,
          submoduleId: sub.id,
          submoduleTitle: sub.title,
          submoduleIndex: sIdx,
          lessonIndexInNode: lIdx,
          label: `${subNumber}.${lIdx + 1}`,
        })
      })
    })
  })

  return flat
}

/* ─── Modules ─── */

export async function createModule(
  courseId: string,
  title: string,
  description = '',
  parentId: string | null = null,
) {
  // Get the next sort_order
  let existingQuery = supabase
    .from('acad_modules')
    .select('sort_order')
    .eq('course_id', courseId)
  existingQuery = parentId
    ? existingQuery.eq('parent_id', parentId)
    : existingQuery.is('parent_id', null)
  const { data: existing } = await existingQuery
    .order('sort_order', { ascending: false })
    .limit(1)

  const nextOrder = (existing?.[0]?.sort_order || 0) + 1

  const { data, error } = await supabase
    .from('acad_modules')
    .insert({
      course_id: courseId,
      parent_id: parentId,
      title,
      description,
      sort_order: nextOrder,
    })
    .select()
    .single()

  if (error) throw error
  invalidateQuery('course:')
  return data
}

export async function updateModule(moduleId: string, data: Record<string, unknown>) {
  const { data: module, error } = await supabase
    .from('acad_modules')
    .update(data)
    .eq('id', moduleId)
    .select()
    .single()

  if (error) throw error
  invalidateQuery('course:')
  return module
}

export async function deleteModule(moduleId: string) {
  const { error } = await supabase
    .from('acad_modules')
    .delete()
    .eq('id', moduleId)

  if (error) throw error
  invalidateQuery('course:')
}

/* ─── Lessons ─── */

export async function createLesson(moduleId: string, title: string) {
  // Get the next sort_order
  const { data: existing } = await supabase
    .from('acad_lessons')
    .select('sort_order')
    .eq('module_id', moduleId)
    .order('sort_order', { ascending: false })
    .limit(1)

  const nextOrder = (existing?.[0]?.sort_order || 0) + 1

  const { data, error } = await supabase
    .from('acad_lessons')
    .insert({
      module_id: moduleId,
      title,
      sort_order: nextOrder,
      status: 'draft',
    })
    .select()
    .single()

  if (error) throw error
  invalidateQuery('course:')
  return data
}

export async function updateLesson(lessonId: string, data: Partial<Lesson> | Record<string, unknown>) {
  const { data: lesson, error } = await supabase
    .from('acad_lessons')
    .update(data)
    .eq('id', lessonId)
    .select()
    .single()

  if (error) throw error
  invalidateQuery('course:')
  return lesson
}

export async function deleteLesson(lessonId: string) {
  const { error } = await supabase
    .from('acad_lessons')
    .delete()
    .eq('id', lessonId)

  if (error) throw error
  invalidateQuery('course:')
}
