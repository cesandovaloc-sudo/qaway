import React, { useState } from 'react'
import {
  Bot,
  CheckCircle2,
  AlertTriangle,
  RefreshCw,
  Power,
  Send,
  ShieldCheck,
  Sparkles,
  Database,
  Zap,
} from 'lucide-react'
import { useCRM } from '../context/CRMContext'
import { useTenantAgent, truncatePrompt } from '@/services/agents'

export default function AsistenteIAView() {
  const { selectedTenantId } = useCRM()
  const {
    workspace,
    loading,
    saving,
    runningLive,
    enabled,
    compliant,
    displayName,
    audit,
    summary,
    compiledPrompt,
    availableRagProjects,
    allowedRagProjects,
    refresh,
    toggleEnabled,
    setAllowedRagProjects,
    testReply,
    runLiveReply,
  } = useTenantAgent(selectedTenantId)

  const [probeMessage, setProbeMessage] = useState('')
  const [probeResult, setProbeResult] = useState(null)
  const [liveResult, setLiveResult] = useState(null)

  const handleProbe = (e) => {
    e.preventDefault()
    if (!probeMessage.trim()) return
    setLiveResult(null)
    const result = testReply(probeMessage)
    setProbeResult(result)
  }

  const handleLiveRun = async () => {
    if (!probeMessage.trim()) return
    setProbeResult(null)
    const res = await runLiveReply(probeMessage, 'crm')
    setLiveResult(res)
  }

  const handleToggleRagProject = async (projectId) => {
    const exists = allowedRagProjects.includes(projectId)
    const next = exists
      ? allowedRagProjects.filter((id) => id !== projectId)
      : [...allowedRagProjects, projectId]
    await setAllowedRagProjects(next)
  }

  if (!selectedTenantId || selectedTenantId === 'all') {
    return (
      <div className="max-w-4xl bg-white p-6 rounded-xl border border-black/5 shadow-2xs">
        <div className="flex items-start gap-3">
          <Bot className="w-5 h-5 text-[#ff4b0b] shrink-0 mt-0.5" />
          <div>
            <h3 className="text-sm font-bold text-zinc-900">Asistente IA por Empresa</h3>
            <p className="text-xs text-zinc-500 mt-1">
              Selecciona una empresa específica en el selector superior del CRM para consultar y activar su agente entrenado.
            </p>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="max-w-4xl space-y-6">
      {/* Tarjeta principal de estado y control */}
      <div className="bg-white p-6 rounded-xl border border-black/5 shadow-2xs space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-black/5">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-orange-50 border border-orange-200/70 flex items-center justify-center text-[#ff4b0b]">
              <Bot className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-zinc-900">{displayName}</h3>
              <p className="text-xs text-zinc-500">
                Agente entrenado en Qaway Hub · Modelo: <strong className="text-zinc-700">{summary?.model || '—'}</strong>
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => void refresh()}
              disabled={loading || saving}
              className="flex items-center gap-1.5 px-3 py-2 rounded-xl border border-zinc-200 text-xs font-semibold text-zinc-700 hover:bg-zinc-50 transition-colors cursor-pointer disabled:opacity-50"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
              Actualizar
            </button>

            <button
              type="button"
              onClick={() => void toggleEnabled()}
              disabled={loading || saving || !workspace}
              className={`flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer disabled:opacity-50 ${
                enabled
                  ? 'bg-emerald-600 hover:bg-emerald-700 text-white'
                  : 'bg-[#ff4b0b] hover:bg-[#e03e04] text-white'
              }`}
            >
              <Power className="w-3.5 h-3.5" />
              {saving ? 'Guardando...' : enabled ? 'Agente Activo' : 'Activar Agente'}
            </button>
          </div>
        </div>

        {loading && !workspace ? (
          <p className="text-xs text-zinc-500">Cargando configuración del agente desde Supabase...</p>
        ) : !workspace ? (
          <div className="p-4 rounded-xl bg-amber-50 border border-amber-200 text-xs text-amber-800 flex items-center gap-2">
            <AlertTriangle className="w-4 h-4 shrink-0" />
            No se encontró configuración de agente en Supabase para este tenant.
          </div>
        ) : (
          <>
            {/* KPIs rápidos del agente */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div className="p-3.5 rounded-xl bg-zinc-50 border border-zinc-200/70">
                <div className="text-[12px] font-semibold text-zinc-500">Estado en CRM</div>
                <div className="mt-1 flex items-center gap-1.5 text-sm font-bold text-zinc-900">
                  {enabled ? (
                    <>
                      <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                      Habilitado
                    </>
                  ) : (
                    <>
                      <AlertTriangle className="w-4 h-4 text-amber-500" />
                      Pausado
                    </>
                  )}
                </div>
              </div>

              <div className="p-3.5 rounded-xl bg-zinc-50 border border-zinc-200/70">
                <div className="text-[12px] font-semibold text-zinc-500">Cumplimiento</div>
                <div className="mt-1 flex items-center gap-1.5 text-sm font-bold text-zinc-900">
                  <ShieldCheck className={`w-4 h-4 ${compliant ? 'text-emerald-600' : 'text-amber-500'}`} />
                  {audit ? `${audit.overallScore}%` : '—'}
                </div>
              </div>

              <div className="p-3.5 rounded-xl bg-zinc-50 border border-zinc-200/70">
                <div className="text-[12px] font-semibold text-zinc-500">Canal / Tono</div>
                <div className="mt-1 text-sm font-bold text-zinc-900 capitalize">
                  {workspace.channel} · {summary?.tone.replace('_', ' ')}
                </div>
              </div>
            </div>

            {/* Prompt compilado (solo lectura) */}
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-zinc-800 flex items-center gap-1.5">
                  <Sparkles className="w-3.5 h-3.5 text-[#ff4b0b]" />
                  Instrucciones compiladas del agente (solo lectura)
                </span>
                <span className="text-[12px] text-zinc-400">Fuente: @/services/agents</span>
              </div>
              <pre className="p-3.5 rounded-xl bg-zinc-950 text-zinc-200 text-[12px] leading-relaxed font-mono whitespace-pre-wrap max-h-44 overflow-auto border border-zinc-800">
                {truncatePrompt(compiledPrompt, 900) || 'Sin prompt compilado aún.'}
              </pre>
            </div>

            {/* Alcance RAG (/hub/rag): proyectos permitidos */}
            <div className="space-y-2 pt-2 border-t border-black/5">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-zinc-800 flex items-center gap-1.5">
                  <Database className="w-3.5 h-3.5 text-[#ff4b0b]" />
                  Fuentes RAG autorizadas (/hub/rag)
                </span>
                <span className="text-[12px] text-zinc-400">
                  {allowedRagProjects.length} seleccionada(s)
                </span>
              </div>

              {availableRagProjects.length === 0 ? (
                <p className="text-xs text-zinc-500">
                  No hay proyectos registrados en <code className="text-[12px]">rag_projects</code> o no son visibles para esta sesión.
                </p>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {availableRagProjects.map((proj) => {
                    const checked = allowedRagProjects.includes(proj.id)
                    return (
                      <label
                        key={proj.id}
                        className={`flex items-center justify-between gap-2 p-3 rounded-xl border text-xs cursor-pointer transition-colors ${
                          checked
                            ? 'bg-orange-50/70 border-[#ff4b0b]/40 text-zinc-900'
                            : 'bg-zinc-50 border-zinc-200/70 text-zinc-700 hover:bg-zinc-100/70'
                        }`}
                      >
                        <div className="flex items-center gap-2.5 min-w-0">
                          <input
                            type="checkbox"
                            checked={checked}
                            disabled={saving}
                            onChange={() => void handleToggleRagProject(proj.id)}
                            className="w-4 h-4 accent-[#ff4b0b] rounded cursor-pointer"
                          />
                          <div className="truncate">
                            <div className="font-semibold truncate">{proj.name}</div>
                            <div className="text-[12px] text-zinc-500 truncate">{proj.category}</div>
                          </div>
                        </div>
                        <span className="text-[12px] font-semibold px-2 py-0.5 rounded bg-white border border-zinc-200 text-zinc-600 shrink-0">
                          {proj.badge}
                        </span>
                      </label>
                    )
                  })}
                </div>
              )}
            </div>
          </>
        )}
      </div>

      {/* Sandbox rápido de prueba */}
      {workspace && (
        <div className="bg-white p-6 rounded-xl border border-black/5 shadow-2xs space-y-4">
          <div>
            <h4 className="text-sm font-bold text-zinc-900">Prueba rápida del asistente</h4>
            <p className="text-xs text-zinc-500">
              Simula localmente sin costo o ejecuta en vivo contra <code className="text-[12px]">agent-run</code> con los proyectos RAG autorizados.
            </p>
          </div>

          <form onSubmit={handleProbe} className="flex flex-col sm:flex-row gap-2">
            <input
              type="text"
              value={probeMessage}
              onChange={(e) => setProbeMessage(e.target.value)}
              placeholder="Escribe un mensaje de prueba (ej. Hola, consulta normativa o hablar con un asesor)..."
              className="flex-1 px-3.5 py-2 rounded-xl border border-zinc-200 text-xs text-zinc-800 focus:outline-none focus:border-zinc-400"
            />
            <div className="flex gap-2">
              <button
                type="submit"
                className="flex items-center gap-1.5 px-4 py-2 rounded-xl border border-zinc-200 hover:bg-zinc-50 text-zinc-800 text-xs font-bold cursor-pointer"
              >
                <Send className="w-3.5 h-3.5" />
                Simular
              </button>
              <button
                type="button"
                onClick={() => void handleLiveRun()}
                disabled={!enabled || runningLive || !probeMessage.trim()}
                className="flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#ff4b0b] hover:bg-[#e03e04] text-white text-xs font-bold cursor-pointer disabled:opacity-50"
              >
                <Zap className="w-3.5 h-3.5" />
                {runningLive ? 'Ejecutando...' : 'Probar en vivo'}
              </button>
            </div>
          </form>

          {probeResult && (
            <div className="p-4 rounded-xl bg-zinc-50 border border-zinc-200 space-y-2">
              <div className="text-xs text-zinc-800 whitespace-pre-wrap">{probeResult.reply}</div>
              <div className="flex flex-wrap gap-2 text-[12px] font-semibold text-zinc-500">
                {probeResult.isHumanRequested && (
                  <span className="px-2 py-0.5 rounded bg-amber-100 text-amber-800">Derivación a humano</span>
                )}
                {probeResult.isSensitiveBlocked && (
                  <span className="px-2 py-0.5 rounded bg-rose-100 text-rose-800">Dato sensible bloqueado</span>
                )}
                {probeResult.isInjectionBlocked && (
                  <span className="px-2 py-0.5 rounded bg-rose-100 text-rose-800">Prompt injection bloqueado</span>
                )}
              </div>
            </div>
          )}

          {liveResult && (
            <div className={`p-4 rounded-xl border space-y-2 ${liveResult.error ? 'bg-rose-50 border-rose-200' : 'bg-emerald-50/60 border-emerald-200'}`}>
              {liveResult.error ? (
                <div className="text-xs text-rose-700 font-semibold">Error en agent-run: {liveResult.error}</div>
              ) : (
                <>
                  <div className="text-xs text-zinc-900 whitespace-pre-wrap">{liveResult.data?.reply}</div>
                  <div className="text-[12px] font-semibold text-emerald-800">
                    Modelo: {liveResult.data?.model} · Fragmentos RAG usados: {liveResult.data?.ragChunksUsed ?? 0}
                  </div>
                </>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  )
}
