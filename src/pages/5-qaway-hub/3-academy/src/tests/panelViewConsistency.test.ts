// @ts-nocheck
import { describe, it, expect } from 'vitest'
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'

const panelSource = readFileSync(
  resolve(__dirname, '../pages/student/Panel.tsx'),
  'utf8'
)

describe('Panel.tsx: invariantes reales de Mi aprendizaje y Vista previa', () => {
  it('filtra Vista previa por instructor_id para docentes (no admin)', () => {
    expect(panelSource).toContain('isTeacherOnly')
    expect(panelSource).toContain('c.instructor_id === user?.id')
    expect(panelSource).toContain('catalogForPreview')
  })

  it('usa catalogForPreview en Distribución por especialidad (no publishedCourses directo)', () => {
    expect(panelSource).toContain('(catalogForPreview || []).length} cursos totales')
    expect(panelSource).not.toContain('(publishedCourses || []).length} cursos totales')
  })

  it('oculta barras y novedades en Mi aprendizaje cuando staff no tiene inscripciones', () => {
    expect(panelSource).toContain("const showEmptyStaffLearning = isStaff && viewTab === 'aprendizaje' && !hasEnrollments")
    expect(panelSource).toContain('if (showEmptyStaffLearning) return []')
  })

  it('oculta los EmptyState de alumno para todo isStaff (Mi aprendizaje y Vista previa)', () => {
    expect(panelSource).toContain('!hasEnrollments && !loading && !isStaff')
    expect(panelSource).not.toContain("isStaff && viewTab === 'aprendizaje' ? null")
  })
})
