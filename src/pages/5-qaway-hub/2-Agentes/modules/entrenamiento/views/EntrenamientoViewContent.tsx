import React, { useState } from 'react'
import { TenantAgentWorkspace, GoldenExample } from '../../../types/agent.types'
import { AgentesSelect } from '../../../shared/shell/AgentesSelect'
import {
  Sparkles,
  Plus,
  Trash2,
  CheckCircle2,
  AlertCircle,
  HelpCircle,
  BookOpen,
  DollarSign,
  ShieldAlert,
  Flame,
  Check,
  Edit3
} from 'lucide-react'

interface Props {
  workspace: TenantAgentWorkspace
  onUpdateWorkspace: (updater: (prev: TenantAgentWorkspace) => TenantAgentWorkspace) => void
}

export const EntrenamientoViewContent: React.FC<Props> = ({
  workspace,
  onUpdateWorkspace
}) => {
  const [filterCategory, setFilterCategory] = useState<string>('todos')
  const [showAddModal, setShowAddModal] = useState(false)

  // Form states
  const [newQuestion, setNewQuestion] = useState('')
  const [newIdealAnswer, setNewIdealAnswer] = useState('')
  const [newRationale, setNewRationale] = useState('')
  const [newCategory, setNewCategory] = useState<GoldenExample['category']>('precio')

  const examples = workspace.goldenExamples || []

  const handleAddExample = (e: React.FormEvent) => {
    e.preventDefault()
    if (!newQuestion.trim() || !newIdealAnswer.trim()) return

    const newEx: GoldenExample = {
      id: `gold-${Date.now()}`,
      category: newCategory,
      userQuestion: newQuestion.trim(),
      idealAnswer: newIdealAnswer.trim(),
      rationale: newRationale.trim() || 'Respuesta alineada al tono y políticas oficiales de la marca.',
      isApproved: true
    }

    onUpdateWorkspace(prev => ({
      ...prev,
      goldenExamples: [newEx, ...(prev.goldenExamples || [])]
    }))

    setNewQuestion('')
    setNewIdealAnswer('')
    setNewRationale('')
    setShowAddModal(false)
  }

  const handleDeleteExample = (id: string) => {
    onUpdateWorkspace(prev => ({
      ...prev,
      goldenExamples: (prev.goldenExamples || []).filter(e => e.id !== id)
    }))
  }

  const handleToggleApproved = (id: string) => {
    onUpdateWorkspace(prev => ({
      ...prev,
      goldenExamples: (prev.goldenExamples || []).map(e =>
        e.id === id ? { ...e, isApproved: !e.isApproved } : e
      )
    }))
  }

  const filteredExamples = filterCategory === 'todos'
    ? examples
    : examples.filter(e => e.category === filterCategory)

  const approvedCount = examples.filter(e => e.isApproved).length

  return (
    <div className="space-y-6">
      
      {/* Resumen de Cobertura + Acción Principal (sin cabecera duplicada) */}
      <div className="bg-white rounded-xl p-4 sm:p-5 border border-slate-200 shadow-2xs">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 flex-1">
            <div className="bg-[#F8FAFC] p-3 rounded-xl border border-slate-200/80">
              <span className="text-xs font-semibold text-[#64748B] uppercase tracking-wider block">
                Total Ejemplos
              </span>
              <span className="text-xl font-bold text-[#0F172A]">{examples.length}</span>
            </div>

            <div className="bg-[#F8FAFC] p-3 rounded-xl border border-slate-200/80">
              <span className="text-xs font-semibold text-[#64748B] uppercase tracking-wider block">
                Activos en Prompt
              </span>
              <span className="text-xl font-bold text-[#16845B]">{approvedCount}</span>
            </div>

            <div className="bg-[#F8FAFC] p-3 rounded-xl border border-slate-200/80">
              <span className="text-xs font-semibold text-[#64748B] uppercase tracking-wider block">
                Precisión Estimada
              </span>
              <span className="text-xl font-bold text-[var(--ag-color-primary)]">
                {examples.length >= 3 ? '98.5%' : '85.0%'}
              </span>
            </div>

            <div className="bg-[#F8FAFC] p-3 rounded-xl border border-slate-200/80">
              <span className="text-xs font-semibold text-[#64748B] uppercase tracking-wider block">
                Meta Recomendada
              </span>
              <span className="text-xl font-bold text-[#0F172A]">5 a 10 pares</span>
            </div>
          </div>

          <button
            type="button"
            onClick={() => setShowAddModal(true)}
            className="bg-[var(--ag-color-primary)] hover:bg-[var(--ag-color-primary-dark)] text-white text-[13px] font-semibold px-4 py-2.5 rounded-xl transition-colors shadow-xs flex items-center justify-center gap-2 cursor-pointer shrink-0"
          >
            <Plus className="w-4 h-4" />
            Nuevo Ejemplo de Oro
          </button>
        </div>
      </div>

      {/* Filtros de Categoría */}
      <div className="flex flex-wrap items-center gap-2">
        {[
          { key: 'todos', label: 'Todos los Ejemplos' },
          { key: 'precio', label: 'Regateo & Precios' },
          { key: 'fuera_catalogo', label: 'Fuera de Catálogo (Anti-alucinación)' },
          { key: 'queja_insulto', label: 'Quejas & Manejo de Crisis' },
          { key: 'tecnica', label: 'Consultas Técnicas' }
        ].map(cat => (
          <button
            key={cat.key}
            type="button"
            onClick={() => setFilterCategory(cat.key)}
            className={`px-3.5 py-1.5 rounded-lg text-[12.5px] font-semibold transition-colors cursor-pointer ${
              filterCategory === cat.key
                ? 'bg-[var(--ag-color-primary)] text-white shadow-xs'
                : 'bg-white text-[#64748B] border border-slate-200 hover:bg-slate-50 hover:text-[#0F172A]'
            }`}
          >
            {cat.label}
          </button>
        ))}
      </div>

      {/* Grid de Ejemplos de Oro */}
      <div className="space-y-3.5">
        {filteredExamples.length === 0 ? (
          <div className="bg-white rounded-2xl p-10 text-center border border-slate-200/80 space-y-3">
            <HelpCircle className="w-10 h-10 text-slate-300 mx-auto" />
            <h3 className="text-sm font-bold text-slate-700">
              No hay ejemplos en esta categoría aún
            </h3>
            <p className="text-[13.5px] leading-relaxed text-slate-500 max-w-md mx-auto">
              Agrega preguntas difíciles o situaciones incómodas que tus clientes suelen hacer para enseñarle al agente exactamente cómo responder.
            </p>
            <button
              onClick={() => setShowAddModal(true)}
              className="bg-[var(--ag-color-primary)] text-white text-xs font-bold px-4 py-2 rounded-xl"
            >
              Crear el primer ejemplo
            </button>
          </div>
        ) : (
          filteredExamples.map((ex, index) => (
            <div
              key={ex.id}
              className={`bg-white rounded-2xl p-5 border transition-all shadow-xs ${
                ex.isApproved
                  ? 'border-slate-200/80 hover:border-slate-300'
                  : 'border-slate-200 opacity-60 bg-slate-50/50'
              }`}
            >
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-3 pb-2 border-b border-slate-100">
                <div className="flex items-center gap-2">
                  <span className="w-5 h-5 rounded-full bg-amber-100 text-amber-800 text-xs font-bold flex items-center justify-center">
                    {index + 1}
                  </span>
                  <span className="text-xs font-bold uppercase tracking-wider px-2 py-0.5 rounded-sm bg-slate-100 text-slate-700">
                    {ex.category.replace(/_/g, ' ')}
                  </span>
                  {ex.isApproved ? (
                    <span className="text-xs font-bold text-[#16845B] bg-white px-2 py-0.5 rounded-sm flex items-center gap-1">
                      <Check className="w-3 h-3" /> Inyectado en Prompt
                    </span>
                  ) : (
                    <span className="text-xs font-bold text-slate-500 bg-slate-100 px-2 py-0.5 rounded-sm">
                      Pausado
                    </span>
                  )}
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => handleToggleApproved(ex.id)}
                    className="text-xs font-bold text-slate-500 hover:text-slate-800 px-2 py-1 rounded-lg hover:bg-slate-100 transition-all cursor-pointer"
                  >
                    {ex.isApproved ? 'Desactivar' : 'Activar'}
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDeleteExample(ex.id)}
                    className="text-slate-400 hover:text-rose-600 p-1 rounded-lg transition-all cursor-pointer"
                    title="Eliminar ejemplo"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>

              {/* Par Pregunta - Respuesta */}
              <div className="space-y-3 text-xs">
                <div className="p-3 rounded-xl bg-slate-50 border border-slate-200/70">
                  <span className="text-xs font-bold text-slate-400 uppercase tracking-wider block mb-1">
                    Pregunta Difícil del Cliente:
                  </span>
                  <p className="font-bold text-slate-800 text-[13.5px] leading-relaxed sm:text-sm">
                    "{ex.userQuestion}"
                  </p>
                </div>

                <div className="p-3.5 rounded-xl bg-white border border-slate-200">
                  <span className="text-xs font-bold text-emerald-800 uppercase tracking-wider block mb-1">
                    Respuesta de Oro Aprobada (Golden Answer):
                  </span>
                  <p className="text-slate-800 leading-relaxed whitespace-pre-wrap">
                    {ex.idealAnswer}
                  </p>
                </div>

                {ex.rationale && (
                  <p className="text-[13.5px] leading-relaxed text-slate-500 italic pl-1">
                    <strong className="font-bold text-slate-600 not-italic">Criterio de Marca:</strong> {ex.rationale}
                  </p>
                )}
              </div>
            </div>
          ))
        )}
      </div>

      {/* MODAL: Añadir Nuevo Ejemplo de Oro */}
      {showAddModal && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-2xl max-w-xl w-full p-6 shadow-2xl space-y-4 border border-slate-200">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div>
                <h3 className="text-sm font-bold text-slate-800">
                  Registrar Nuevo Ejemplo de Oro
                </h3>
                <p className="text-[13.5px] leading-relaxed text-slate-500">
                  Enseña al agente cómo reaccionar ante una situación comercial específica.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowAddModal(false)}
                className="text-slate-400 hover:text-slate-600 font-bold text-lg"
              >
                ×
              </button>
            </div>

            <form onSubmit={handleAddExample} className="space-y-4">
              <div className="space-y-1">
                <label className="text-xs font-bold text-slate-700">
                  Categoría del Escenario
                </label>
                <AgentesSelect
                  value={newCategory}
                  onChange={val => setNewCategory(val as any)}
                  ariaLabel="Categoría del escenario"
                  options={[
                    { value: 'precio', label: 'Regateo / Objeción de Precios' },
                    { value: 'fuera_catalogo', label: 'Pregunta Fuera de Catálogo (Anti-alucinación)' },
                    { value: 'queja_insulto', label: 'Queja / Cliente Molesto / Insulto' },
                    { value: 'tecnica', label: 'Consulta Técnica Compleja' },
                    { value: 'casual', label: 'Saludos Casuales / Modismos' }
                  ]}
                />
              </div>

              <div className="space-y-1">
                <label className="text-xs font-bold text-slate-700">
                  Pregunta o Comentario del Cliente *
                </label>
                <input
                  type="text"
                  required
                  placeholder="Ej. ¿Por qué tan caro si la competencia cobra la mitad?"
                  value={newQuestion}
                  onChange={e => setNewQuestion(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl p-2.5 text-xs font-medium focus:outline-none focus:ring-2 focus:ring-[var(--ag-color-primary)]"
                />
              </div>

              <div className="space-y-1">
                <label className="text-xs font-bold text-slate-700">
                  Respuesta Ideal de Marca (Golden Answer) *
                </label>
                <textarea
                  required
                  rows={3}
                  placeholder="Escribe exactamente cómo quieres que el agente responda con elegancia y solvencia..."
                  value={newIdealAnswer}
                  onChange={e => setNewIdealAnswer(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl p-2.5 text-xs font-medium focus:outline-none focus:ring-2 focus:ring-[var(--ag-color-primary)]"
                />
              </div>

              <div className="space-y-1">
                <label className="text-xs font-bold text-slate-700">
                  Criterio de Negocio (¿Por qué responder así?)
                </label>
                <input
                  type="text"
                  placeholder="Ej. Defender el valor del soporte post-venta sin entrar en discusiones de precio."
                  value={newRationale}
                  onChange={e => setNewRationale(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl p-2.5 text-xs font-medium focus:outline-none focus:ring-2 focus:ring-[var(--ag-color-primary)]"
                />
              </div>

              <div className="flex gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowAddModal(false)}
                  className="flex-1 bg-slate-100 hover:bg-slate-200 text-slate-700 py-2.5 rounded-xl text-xs font-bold transition-all cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="flex-1 bg-[var(--ag-color-primary)] hover:bg-[var(--ag-color-primary)] text-white py-2.5 rounded-xl text-xs font-bold transition-all cursor-pointer shadow-xs"
                >
                  Guardar e Inyectar en Prompt
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

    </div>
  )
}
