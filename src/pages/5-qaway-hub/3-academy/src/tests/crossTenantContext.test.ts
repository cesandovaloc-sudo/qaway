// @ts-nocheck
import { describe, it, expect, vi } from 'vitest'
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { renderHook, waitFor, act } from '@testing-library/react'
import { useData } from '../hooks/useData'

const ACADEMY_ROOT = resolve(__dirname, '..')

const useDataSource = readFileSync(resolve(ACADEMY_ROOT, 'hooks/useData.ts'), 'utf8')
const adminLayoutSource = readFileSync(resolve(ACADEMY_ROOT, 'layouts/AdminLayout.tsx'), 'utf8')
const teacherCoursesSource = readFileSync(resolve(ACADEMY_ROOT, 'pages/teacher/Courses.tsx'), 'utf8')

describe('useData: invariantes cross-tenant', () => {
  it('implementa cancelación por requestId', () => {
    expect(useDataSource).toContain('requestIdRef')
    expect(useDataSource).toContain('requestId !== requestIdRef.current')
  })

  it('soporta opción enabled', () => {
    expect(useDataSource).toContain('enabled')
    expect(useDataSource).toContain('UseDataOptions')
  })
})

describe('AdminLayout: invariantes cross-tenant', () => {
  it('espera la carga del tenant', () => {
    expect(adminLayoutSource).toContain("loading: tenantLoading")
    expect(adminLayoutSource).toContain('loading || tenantLoading')
  })
})

describe('teacher/Courses: invariantes fail-closed', () => {
  it('no consulta globales sin tenant para no-platform', () => {
    expect(teacherCoursesSource).toContain('if (!tenantId && !isAdminScope) return []')
  })

  it('usa gate enabled en useData', () => {
    expect(teacherCoursesSource).toContain('enabled: !!user && tenantResolved')
  })
})

describe('useData: carrera determinista', () => {
  it('descarta la respuesta obsoleta cuando cambian las dependencias', async () => {
    let resolveStale: (v: string) => void
    const stalePromise = new Promise<string>((r) => { resolveStale = r })

    const fetcher = (dep: number) => () =>
      dep === 1 ? stalePromise : Promise.resolve('tenant-courses')

    const { result, rerender } = renderHook(
      ({ dep }: { dep: number }) => useData(fetcher(dep), [dep]),
      { initialProps: { dep: 1 } }
    )

    rerender({ dep: 2 })

    await waitFor(() => expect(result.current.data).toBe('tenant-courses'))

    act(() => resolveStale!('global-courses-stale'))
    await new Promise((r) => setTimeout(r, 50))

    expect(result.current.data).toBe('tenant-courses')
  })
})