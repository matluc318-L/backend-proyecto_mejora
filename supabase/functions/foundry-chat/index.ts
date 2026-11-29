import { createClient } from 'npm:@supabase/supabase-js@2'

const maxMessageLength = 8000
const allowedOrigins = (Deno.env.get('ALLOWED_ORIGINS') ?? '')
  .split(',')
  .map((origin) => origin.trim().replace(/\/+$/, ''))
  .filter(Boolean)

let cachedToken: { value: string; expiresAt: number } | null = null

type AuthResult = { ok: true } | { ok: false; reason: string }

function normalizeOrigin(origin: string | null) {
  return origin?.trim().replace(/\/+$/, '') || null
}

function isAllowedOrigin(origin: string | null) {
  const normalized = normalizeOrigin(origin)
  if (!normalized) return false
  if (allowedOrigins.includes(normalized)) return true
  return /^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(normalized)
}

function corsHeaders(origin: string | null) {
  const headers: Record<string, string> = {
    'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
    'Access-Control-Allow-Methods': 'POST, OPTIONS',
    Vary: 'Origin',
  }
  const normalized = normalizeOrigin(origin)
  if (isAllowedOrigin(normalized)) headers['Access-Control-Allow-Origin'] = normalized
  return headers
}

function json(body: unknown, status = 200, origin: string | null = null) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders(origin), 'Content-Type': 'application/json' },
  })
}

async function isAuthorizedAdmin(req: Request): Promise<AuthResult> {
  const supabaseUrl = Deno.env.get('SUPABASE_URL')
  const anonKey = Deno.env.get('SUPABASE_ANON_KEY')
  const authorization = req.headers.get('authorization')
  if (!supabaseUrl || !anonKey) return { ok: false, reason: 'supabase sin configurar' }
  if (!authorization?.startsWith('Bearer ')) return { ok: false, reason: 'sin token' }
  const token = authorization.slice('Bearer '.length).trim()
  if (!token) return { ok: false, reason: 'token vacío' }

  const client = createClient(supabaseUrl, anonKey, {
    auth: { persistSession: false, autoRefreshToken: false },
    global: { headers: { Authorization: `Bearer ${token}` } },
  })
  const { data: userData, error: userError } = await client.auth.getUser(token)
  if (userError || !userData.user) {
    return { ok: false, reason: `usuario inválido: ${userError?.message ?? 'sin usuario'}` }
  }
  const { data, error } = await client.rpc('is_app_admin')
  if (error || data !== true) return { ok: false, reason: 'usuario no autorizado' }
  return { ok: true }
}

async function foundryHeaders(): Promise<Record<string, string>> {
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    Accept: 'application/json',
  }
  const apiKey = Deno.env.get('FOUNDRY_API_KEY')?.trim()
  if (apiKey) {
    headers['api-key'] = apiKey
    return headers
  }

  const configuredToken = Deno.env.get('FOUNDRY_ACCESS_TOKEN')?.trim()
  if (configuredToken) {
    headers.Authorization = `Bearer ${configuredToken}`
    return headers
  }

  if (cachedToken && cachedToken.expiresAt > Date.now() + 60_000) {
    headers.Authorization = `Bearer ${cachedToken.value}`
    return headers
  }

  const tenant = Deno.env.get('FOUNDRY_TENANT_ID')?.trim()
  const clientId = Deno.env.get('FOUNDRY_CLIENT_ID')?.trim()
  const clientSecret = Deno.env.get('FOUNDRY_CLIENT_SECRET')?.trim()
  if (!tenant || !clientId || !clientSecret) {
    throw new Error('credenciales de Foundry no configuradas')
  }

  const tokenResponse = await fetch(
    `https://login.microsoftonline.com/${encodeURIComponent(tenant)}/oauth2/v2.0/token`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({
        grant_type: 'client_credentials',
        client_id: clientId,
        client_secret: clientSecret,
        scope: 'https://ai.azure.com/.default',
      }).toString(),
    },
  )
  if (!tokenResponse.ok) {
    throw new Error(`No se pudo obtener el token de Foundry (${tokenResponse.status})`)
  }
  const tokenData = await tokenResponse.json()
  const token = typeof tokenData.access_token === 'string' ? tokenData.access_token : ''
  if (!token) throw new Error('Token de Foundry vacío')
  const expiresIn = Number(tokenData.expires_in ?? 3600)
  cachedToken = { value: token, expiresAt: Date.now() + expiresIn * 1000 }
  headers.Authorization = `Bearer ${token}`
  return headers
}

function extractConversationId(data: unknown, allowTopLevelId = false): string | null {
  if (!data || typeof data !== 'object') return null
  const record = data as Record<string, unknown>
  const value = record.conversation ?? record.conversation_id
  if (typeof value === 'string' && value.trim()) return value
  if (value && typeof value === 'object') {
    const id = (value as Record<string, unknown>).id
    if (typeof id === 'string' && id.trim()) return id
  }
  if (
    allowTopLevelId &&
    typeof record.id === 'string' &&
    /^conv_[A-Za-z0-9_-]+$/.test(record.id)
  ) {
    return record.id
  }
  return null
}

function extractText(data: unknown): string | null {
  if (typeof data === 'string') return data.trim() || null
  if (!data || typeof data !== 'object') return null
  const record = data as Record<string, unknown>
  if (typeof record.output_text === 'string' && record.output_text.trim()) {
    return record.output_text.trim()
  }
  const output = Array.isArray(record.output) ? record.output : []
  for (const item of output) {
    if (!item || typeof item !== 'object') continue
    const content = (item as Record<string, unknown>).content
    if (!Array.isArray(content)) continue
    for (const part of content) {
      if (!part || typeof part !== 'object') continue
      const piece = part as Record<string, unknown>
      if (
        (piece.type === 'output_text' || piece.type === 'text' || piece.type === 'input_text') &&
        typeof piece.text === 'string' &&
        piece.text.trim()
      ) {
        return piece.text.trim()
      }
    }
  }
  return null
}

type ChoiceOption = { id: string; label: string }
type ChatAction =
  | { type: 'navigate'; page: string }
  | { type: 'filter'; brandName?: string }

const validPages = ['products', 'brands', 'categories', 'import', 'audit']

function parseChatAction(value: unknown): ChatAction | null {
  if (!value || typeof value !== 'object') return null
  const record = value as Record<string, unknown>
  if (record.type === 'navigate') {
    const page = record.page
    if (typeof page === 'string' && validPages.includes(page)) {
      return { type: 'navigate', page }
    }
    return null
  }
  if (record.type === 'filter') {
    const brandName = record.brandName
    if (brandName === undefined || brandName === null) return { type: 'filter' }
    if (typeof brandName === 'string' && brandName.trim() && brandName.trim().length <= 120) {
      return { type: 'filter', brandName: brandName.trim() }
    }
  }
  return null
}

function parseOptions(value: unknown): ChoiceOption[] {
  if (!Array.isArray(value)) return []
  return value
    .filter((item): item is ChoiceOption => {
      if (!item || typeof item !== 'object') return false
      const option = item as Record<string, unknown>
      return (
        typeof option.id === 'string' &&
        option.id.trim() !== '' &&
        typeof option.label === 'string' &&
        option.label.trim() !== ''
      )
    })
    .slice(0, 8)
    .map((option) => ({ id: option.id.trim(), label: option.label.trim() }))
}

function parseStructuredResponse(text: string): {
  reply: string
  options?: ChoiceOption[]
  multiple?: boolean
  action?: ChatAction
} | null {
  const cleaned = text
    .trim()
    .replace(/^```(?:json)?\s*/i, '')
    .replace(/\s*```$/, '')
  let data: unknown
  try {
    data = JSON.parse(cleaned)
  } catch {
    return null
  }
  if (!data || typeof data !== 'object') return null
  const record = data as Record<string, unknown>
  if (typeof record.reply !== 'string' || !record.reply.trim()) return null

  const options = parseOptions(record.options)
  const action = parseChatAction(record.action)
  if (!options.length && !action) return null

  return {
    reply: record.reply.trim(),
    ...(options.length ? { options, multiple: record.multiple === true } : {}),
    ...(action ? { action } : {}),
  }
}

Deno.serve(async (req) => {
  const origin = req.headers.get('origin')
  if (req.method === 'OPTIONS') {
    return new Response(null, { status: 204, headers: corsHeaders(origin) })
  }
  if (!allowedOrigins.length) return json({ error: 'ALLOWED_ORIGINS no configurado' }, 500, origin)
  if (!isAllowedOrigin(origin)) return json({ error: 'Origen no permitido' }, 403, origin)
  if (req.method !== 'POST') return json({ error: 'Método no permitido' }, 405, origin)

  const auth = await isAuthorizedAdmin(req)
  if (!auth.ok) {
    console.warn('foundry-chat rechazado:', auth.reason)
    return json({ error: 'No autorizado' }, 401, origin)
  }

  const endpoint = Deno.env.get('FOUNDRY_PROJECT_ENDPOINT')?.trim().replace(/\/+$/, '')
  const agentName = Deno.env.get('FOUNDRY_AGENT_NAME')?.trim()
  if (!endpoint || !agentName) {
    return json({ error: 'Foundry no configurado' }, 500, origin)
  }

  let payload: { message?: unknown; conversationId?: unknown }
  try {
    payload = await req.json()
  } catch {
    return json({ error: 'Cuerpo inválido' }, 400, origin)
  }

  const message = typeof payload.message === 'string' ? payload.message.trim() : ''
  if (!message || message.length > maxMessageLength) {
    return json({ error: 'Mensaje inválido' }, 400, origin)
  }
  const sentConversation =
    typeof payload.conversationId === 'string' &&
    /^conv_[A-Za-z0-9_-]{1,120}$/.test(payload.conversationId)
      ? payload.conversationId
      : null

  try {
    const headers = await foundryHeaders()
    const useAgentEndpointFromStart = Deno.env.get('FOUNDRY_USE_AGENT_ENDPOINT') === 'true'
    const projectResponsesUrl = `${endpoint}/openai/v1/responses`
    const agentEndpointUrl = `${endpoint}/agents/${encodeURIComponent(agentName)}/endpoint/protocols/openai/responses`

    let conversationId = sentConversation
    if (!conversationId) {
      const conversationResponse = await fetch(`${endpoint}/openai/v1/conversations`, {
        method: 'POST',
        headers,
        body: '{}',
      })
      if (!conversationResponse.ok) {
        throw new Error(`No se pudo crear la conversación (${conversationResponse.status})`)
      }
      conversationId = extractConversationId(await conversationResponse.json(), true)
      if (!conversationId) throw new Error('Foundry no devolvió conversationId')
    }

    const version = Deno.env.get('FOUNDRY_AGENT_VERSION')?.trim()
    const agentBody: Record<string, unknown> = { input: message, conversation: conversationId }
    const projectBody: Record<string, unknown> = {
      ...agentBody,
      agent_reference: {
        type: 'agent_reference',
        name: agentName,
        ...(version ? { version } : {}),
      },
    }

    let response = await fetch(useAgentEndpointFromStart ? agentEndpointUrl : projectResponsesUrl, {
      method: 'POST',
      headers,
      body: JSON.stringify(useAgentEndpointFromStart ? agentBody : projectBody),
    })
    if (!useAgentEndpointFromStart && response.status === 400) {
      const detail = await response.text()
      if (/agent endpoint|endpoint route|managed harness/i.test(detail)) {
        response = await fetch(agentEndpointUrl, {
          method: 'POST',
          headers,
          body: JSON.stringify(agentBody),
        })
      } else {
        console.error('foundry-chat: Foundry respondió', response.status, detail.slice(0, 500))
        throw new Error(`Foundry respondió ${response.status}`)
      }
    }
    if (!response.ok) {
      const detail = await response.text()
      console.error('foundry-chat: Foundry respondió', response.status, detail.slice(0, 500))
      throw new Error(`Foundry respondió ${response.status}`)
    }

    const data = await response.json()
    const reply = extractText(data)
    if (!reply) throw new Error('Foundry no devolvió texto')
    const structured = parseStructuredResponse(reply)
    return json(
      {
        ...(structured ?? { reply, multiple: false }),
        conversationId: extractConversationId(data) ?? conversationId,
      },
      200,
      origin,
    )
  } catch (error) {
    console.error('foundry-chat:', error)
    return json({ error: 'No se pudo obtener la respuesta del agente' }, 502, origin)
  }
})
