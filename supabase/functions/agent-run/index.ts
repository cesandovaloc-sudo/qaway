// Edge Function: agent-run
// Runtime único multi-tenant para ejecutar agentes entrenados desde cualquier app del Hub.
// Valida JWT, lee tenants.ai_settings, consulta SOLO los rag_projects permitidos
// vía match_rag_chunks (/hub/rag) y ejecuta el LLM del tenant.

import { createClient } from 'npm:@supabase/supabase-js@^2'

const CORS_HEADERS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
}

const EMBEDDING_DIM = 768

interface AgentRunBody {
  tenant_id?: string
  message?: string
  app_source?: string
  history?: Array<{ role: 'user' | 'assistant'; content: string }>
}

interface RagChunkMatch {
  id?: string
  content?: string
  similarity?: number
  metadata?: Record<string, unknown>
}

async function embedQuery(text: string, geminiKey: string): Promise<number[] | null> {
  if (!geminiKey) return null
  const model = Deno.env.get('EMBEDDING_MODEL') ?? 'text-embedding-004'
  const res = await fetch(
    `https://generativelanguage.googleapis.com/v1beta/models/${model}:embedContent?key=${geminiKey}`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        content: { parts: [{ text: text.slice(0, 4000) }] },
        outputDimensionality: EMBEDDING_DIM,
      }),
    },
  )
  if (!res.ok) return null
  const json = await res.json()
  return Array.isArray(json?.embedding?.values) ? json.embedding.values : null
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: CORS_HEADERS })
  }

  if (req.method !== 'POST') {
    return Response.json({ error: 'method_not_allowed' }, { status: 405, headers: CORS_HEADERS })
  }

  const authHeader = req.headers.get('authorization') ?? ''
  const token = authHeader.replace(/^Bearer\s+/i, '').trim()
  if (!token) {
    return Response.json({ error: 'unauthorized' }, { status: 401, headers: CORS_HEADERS })
  }

  const supabaseUrl = Deno.env.get('SUPABASE_URL') ?? ''
  const anonKey = Deno.env.get('SUPABASE_ANON_KEY') ?? ''
  const serviceRoleKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? ''

  // Validar sesión del usuario autenticado (fail-closed)
  const userClient = createClient(supabaseUrl, anonKey, {
    global: { headers: { Authorization: `Bearer ${token}` } },
  })
  const { data: authData, error: authError } = await userClient.auth.getUser()
  if (authError || !authData?.user) {
    return Response.json({ error: 'unauthorized' }, { status: 401, headers: CORS_HEADERS })
  }

  const body = (await req.json().catch(() => ({}))) as AgentRunBody
  const tenantId = (body.tenant_id ?? '').trim()
  const message = (body.message ?? '').trim()
  const appSource = (body.app_source ?? 'crm').trim()

  if (!tenantId || !message) {
    return Response.json(
      { error: 'tenant_id y message son obligatorios' },
      { status: 400, headers: CORS_HEADERS },
    )
  }

  const adminClient = createClient(supabaseUrl, serviceRoleKey)

  const { data: tenant, error: tenantError } = await adminClient
    .from('core_tenants')
    .select('id, name, ai_settings')
    .eq('id', tenantId)
    .maybeSingle()

  if (tenantError || !tenant) {
    return Response.json({ error: 'tenant_not_found' }, { status: 404, headers: CORS_HEADERS })
  }

  const aiSettings = (tenant.ai_settings ?? {}) as Record<string, unknown>
  if (!aiSettings.enabled) {
    return Response.json(
      { error: 'agent_disabled_for_tenant' },
      { status: 403, headers: CORS_HEADERS },
    )
  }

  const allowedProjects = Array.isArray(aiSettings.allowed_rag_projects)
    ? aiSettings.allowed_rag_projects.filter((id): id is string => typeof id === 'string' && id.length > 0)
    : []

  const geminiKey =
    (typeof aiSettings.api_key === 'string' && aiSettings.api_key.trim()) ||
    Deno.env.get('GEMINI_API_KEY') ||
    ''

  // Recuperación RAG controlada: solo proyectos autorizados en /hub/rag
  let ragSnippets: string[] = []
  if (allowedProjects.length > 0 && geminiKey) {
    const queryVector = await embedQuery(message, geminiKey)
    if (queryVector) {
      const rpcResults = await Promise.all(
        allowedProjects.map((projectId) =>
          adminClient.rpc('match_rag_chunks', {
            query_embedding: queryVector,
            match_threshold: 0.45,
            match_count: 3,
            filter_project_id: projectId,
          }),
        ),
      )

      const allMatches: RagChunkMatch[] = []
      for (const res of rpcResults) {
        if (!res.error && Array.isArray(res.data)) {
          allMatches.push(...(res.data as RagChunkMatch[]))
        }
      }

      ragSnippets = allMatches
        .sort((a, b) => (b.similarity ?? 0) - (a.similarity ?? 0))
        .slice(0, 5)
        .map((m) => (m.content ?? '').trim())
        .filter(Boolean)
    }
  }

  const basePrompt =
    typeof aiSettings.system_prompt === 'string' && aiSettings.system_prompt.trim()
      ? aiSettings.system_prompt.trim()
      : `Eres el asistente virtual oficial de ${tenant.name ?? 'la empresa'} atendiendo desde ${appSource}.`

  const fullSystemPrompt =
    ragSnippets.length > 0
      ? `${basePrompt}\n\n[CONTEXTO AUTORIZADO DE BASE DE CONOCIMIENTO (/hub/rag)]\n${ragSnippets.map((s, i) => `(${i + 1}) ${s}`).join('\n')}`
      : basePrompt

  if (!geminiKey) {
    return Response.json(
      { error: 'missing_llm_api_key' },
      { status: 500, headers: CORS_HEADERS },
    )
  }

  const model =
    typeof aiSettings.model === 'string' && aiSettings.model.trim()
      ? aiSettings.model.trim()
      : 'gemini-2.5-flash'
  const temperature =
    typeof aiSettings.temperature === 'number' ? aiSettings.temperature : 0.3

  const historyTurns = Array.isArray(body.history)
    ? body.history.slice(-8).map((turn) => ({
        role: turn.role === 'assistant' ? 'model' : 'user',
        parts: [{ text: turn.content }],
      }))
    : []

  const llmRes = await fetch(
    `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${geminiKey}`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        systemInstruction: { parts: [{ text: fullSystemPrompt }] },
        contents: [...historyTurns, { role: 'user', parts: [{ text: message }] }],
        generationConfig: { temperature },
      }),
    },
  )

  if (!llmRes.ok) {
    const errText = await llmRes.text().catch(() => '')
    return Response.json(
      { error: 'llm_upstream_error', detail: errText.slice(0, 300) },
      { status: 502, headers: CORS_HEADERS },
    )
  }

  const llmJson = await llmRes.json()
  const reply =
    llmJson?.candidates?.[0]?.content?.parts?.[0]?.text ??
    'No se pudo generar una respuesta en este momento.'

  return Response.json(
    {
      reply,
      model,
      ragChunksUsed: ragSnippets.length,
      allowedProjects,
    },
    { headers: CORS_HEADERS },
  )
})
