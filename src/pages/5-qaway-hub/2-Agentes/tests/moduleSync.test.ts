import { describe, it, expect, beforeEach, vi } from 'vitest'
import { getSyncMode, setSyncMode } from '../shared/shell/useModoSync'
import { pushHistory, undoHistory, redoHistory, type HistoryState } from '../shared/shell/useWorkspaceHistory'

function createMemoryStorage() {
  const store = new Map<string, string>()
  return {
    getItem: (key: string) => store.get(key) ?? null,
    setItem: (key: string, value: string) => { store.set(key, value) },
    removeItem: (key: string) => { store.delete(key) },
    clear: () => { store.clear() },
  }
}

describe('2-Agentes Fase G — useModoSync y Undo/Redo', () => {
  beforeEach(() => {
    vi.stubGlobal('localStorage', createMemoryStorage())
  })

  it('usa "manual" por defecto y persiste preferencia de modo en localStorage', () => {
    expect(getSyncMode()).toBe('manual')
    setSyncMode('auto')
    expect(getSyncMode()).toBe('auto')
    setSyncMode('manual')
    expect(getSyncMode()).toBe('manual')
  })

  it('pushHistory, undoHistory y redoHistory mantienen el historial consistente', () => {
    let state: HistoryState<string> = { past: [], present: 'v0', future: [] }
    state = pushHistory(state, 'v1')
    state = pushHistory(state, 'v2')

    expect(state.present).toBe('v2')
    expect(state.past).toEqual(['v0', 'v1'])
    expect(state.future).toEqual([])

    state = undoHistory(state)
    expect(state.present).toBe('v1')
    expect(state.future).toEqual(['v2'])

    state = redoHistory(state)
    expect(state.present).toBe('v2')
    expect(state.future).toEqual([])
  })

  it('pushHistory ignora valores idénticos y limpia future tras nueva edición', () => {
    let state: HistoryState<number> = { past: [], present: 1, future: [] }
    state = pushHistory(state, 1)
    expect(state.past).toEqual([])

    state = pushHistory(state, 2)
    state = undoHistory(state)
    expect(state.future).toEqual([2])

    state = pushHistory(state, 3)
    expect(state.present).toBe(3)
    expect(state.future).toEqual([])
  })
})
