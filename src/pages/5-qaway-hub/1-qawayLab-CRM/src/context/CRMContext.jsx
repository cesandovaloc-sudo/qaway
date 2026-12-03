import React, { createContext, useContext, useState, useEffect, useMemo, useCallback } from 'react'
import { crmAdapter, checkIs24hWindowActive, getMessagingWindow } from '../services/crmAdapter'
import { validateLeadPayload, validateMensajePayload } from '../validations'

const CRMContext = createContext()

export function CRMProvider({ children }) {
  const [tenants, setTenants] = useState([])
  const [selectedTenantId, setSelectedTenantId] = useState(() => {
    return localStorage.getItem('qaway_crm_selected_tenant') || '00000000-0000-0000-0000-000000000001'
  })
  const [leads, setLeads] = useState([])
  const [campaigns, setCampaigns] = useState([])
  const [selectedLeadId, setSelectedLeadId] = useState(null)
  
  const [currentRole, setCurrentRole] = useState('management')
  const [customMetrics, setCustomMetrics] = useState([])
  const [globalSearchQuery, setGlobalSearchQuery] = useState('')

  // Persistir el tenant seleccionado
  useEffect(() => {
    if (selectedTenantId) {
      localStorage.setItem('qaway_crm_selected_tenant', selectedTenantId)
    }
  }, [selectedTenantId])

  // Carga inicial de tenants
  useEffect(() => {
    async function loadTenants() {
      const data = await crmAdapter.getTenants()
      setTenants(data)
    }
    loadTenants()
  }, [])

  const addCustomMetric = useCallback((metric) => {
    if (currentRole === 'management') setCustomMetrics(prev => [...prev, metric])
  }, [currentRole])

  const removeCustomMetric = useCallback((id) => {
    if (currentRole === 'management') setCustomMetrics(prev => prev.filter(m => m.id !== id))
  }, [currentRole])

  // Carga reactiva de Leads y Campañas según el Tenant seleccionado
  useEffect(() => {
    async function loadData() {
      // 1. Cargar Campañas del tenant
      const campsData = await crmAdapter.getCampaigns(selectedTenantId)
      setCampaigns(campsData)

      // 2. Cargar Leads del tenant
      const leadsData = await crmAdapter.getLeads(selectedTenantId)
      setLeads(leadsData)
      if (leadsData.length > 0) {
        setSelectedLeadId(leadsData[0].id)
      } else {
        setSelectedLeadId(null)
      }
    }
    
    loadData()
  }, [selectedTenantId])

  // Suscripción Realtime desacoplada vía Adaptador
  useEffect(() => {
    const unsubscribe = crmAdapter.subscribeToLeads({
      onInsert: (newMappedLead) => {
        if (!selectedTenantId || selectedTenantId === 'all' || newMappedLead.empresa_id === selectedTenantId) {
          setLeads(prev => [newMappedLead, ...prev])
        }
      },
      onUpdate: (updatedMappedLead) => {
        setLeads(prev => prev.map(l => l.id === updatedMappedLead.id ? updatedMappedLead : l))
      },
      onDelete: (deletedId) => {
        setLeads(prev => prev.filter(l => l.id !== deletedId))
      }
    })

    return () => {
      unsubscribe()
    }
  }, [selectedTenantId])

  const visibleLeads = currentRole === 'sales'
    ? leads.filter(l => l.agent === 'Agente Qaway A')
    : leads

  useEffect(() => {
    if (!visibleLeads.some(l => l.id === selectedLeadId) && visibleLeads.length > 0) {
      setSelectedLeadId(visibleLeads[0].id)
    }
  }, [currentRole, visibleLeads, selectedLeadId])

  // Mover un Lead en las etapas del Kanban
  const updateLeadStatus = useCallback(async (leadId, newStatus) => {
    // 1. Optimistic UI Update (instantáneo para el usuario)
    setLeads(prev => prev.map(l => l.id === leadId ? { ...l, status: newStatus } : l))
    
    // 2. DB Update desacoplado
    await crmAdapter.updateLeadStatus(leadId, newStatus)
  }, [])

  // Enviar mensaje de chat: valida la ventana ANTES de escribir y solo registra si Meta aceptó.
  const sendChatMessage = useCallback(async (leadId, text, messageType = 'text', payload = null) => {
    const lead = leads.find(l => l.id === leadId)
    if (!lead) return { success: false, code: 'LEAD_NOT_FOUND' }

    const effectiveType = payload?.type || messageType
    const messagingWindow = lead.window || getMessagingWindow(lead)

    // F-BILLING: fuera de CSW/FEP Meta rechaza el texto libre (error 131047).
    if (effectiveType !== 'template' && !messagingWindow.canSendFreeText) {
      return {
        success: false,
        code: 'WINDOW_CLOSED',
        detail: 'Fuera de la ventana de servicio (24 h) y sin Free Entry Point abierto: Meta solo acepta plantillas aprobadas.'
      }
    }

    // Validación de payload antes de persistir/enviar (estándar Hub §6.1)
    const msgValidation = validateMensajePayload({
      to: lead.whatsapp || '',
      type: effectiveType,
      text,
      templateName: payload?.templateName || undefined,
    })
    if (!msgValidation.valid) {
      console.warn('[CRMContext] mensaje inválido, no se envía:', msgValidation.errors)
      return { success: false, code: 'VALIDATION_FAILED', errors: msgValidation.errors }
    }

    const timestamp = Date.now()
    const newMessage = {
      sender: 'agent',
      text,
      time: new Date(timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      timestamp,
      type: messageType,
      ...(payload ? { payload } : {})
    }

    // 1. Envío real a Meta. Sin wamid no existe mensaje: no se registra nada en el historial.
    let sendResult = { success: true, mode: 'local' }
    if (lead.whatsapp) {
      sendResult = await crmAdapter.sendWhatsAppMessage({
        to: lead.whatsapp,
        text,
        leadId,
        type: effectiveType,
        templateName: payload?.templateName || null
      })
      if (!sendResult.success) {
        console.warn('[CRMContext] Envío rechazado, no se registra en el historial:', sendResult)
        return sendResult
      }
    }

    const persistedMessage = sendResult.wamid
      ? {
          ...newMessage,
          id: sendResult.wamid,
          wamid: sendResult.wamid,
          status: sendResult.mode === 'simulation' ? 'simulated' : 'sent'
        }
      : newMessage
    const updatedHistory = [...(lead.history || []), persistedMessage]

    // 2. Persistencia + UI solo tras confirmación de Meta
    setLeads(prev => prev.map(l => {
      if (l.id === leadId) {
        return {
          ...l,
          lastMessage: text,
          history: updatedHistory,
          unreadCount: 0
        }
      }
      return l
    }))

    await crmAdapter.updateLeadChat(leadId, text, updatedHistory, 0)
    return sendResult
  }, [leads])

  // Simular la llegada de un lead por webhook (Insert vía Adaptador)
  const simulateIncomingWebhook = useCallback(async (newLead) => {
    const timestamp = Date.now()
    const simId = 'sim-' + timestamp
    const leadToInsert = {
      id: simId,
      client_name: newLead.name,
      contact_info: newLead.whatsapp,
      name: newLead.name,
      whatsapp: newLead.whatsapp,
      email: newLead.email,
      campaign_id: newLead.campaignId,
      campaign_name: newLead.campaignName,
      status: newLead.isHumanRequested ? 'negociacion' : (newLead.status || 'new'),
      stage: newLead.isHumanRequested ? 'negociacion' : (newLead.status || 'new'),
      channel: newLead.channel || 'whatsapp',
      budget: newLead.budget || 0,
      agent: newLead.isHumanRequested ? 'Asesor Humano Requerido' : 'Agente Qaway A',
      last_message: newLead.lastMessage,
      is_human_requested: Boolean(newLead.isHumanRequested),
      created_at: new Date(timestamp).toISOString(),
      history: [{
        sender: 'lead',
        text: newLead.lastMessage,
        time: new Date(timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        timestamp,
        type: 'text'
      }],
      metadata: {
        ...(newLead.metadata || {}),
        channel: newLead.channel || 'whatsapp',
        referral: newLead.referral || null,
        is_human_requested: Boolean(newLead.isHumanRequested)
      },
      empresa_id: (selectedTenantId && selectedTenantId !== 'all') ? selectedTenantId : '00000000-0000-0000-0000-000000000001',
      unread_count: 1
    }

    // Validación de payload antes de persistir (estándar Hub §6.1)
    const leadValidation = validateLeadPayload({
      name: leadToInsert.name,
      whatsapp: leadToInsert.whatsapp,
      email: leadToInsert.email,
      status: leadToInsert.status,
      budget: leadToInsert.budget,
    })
    if (!leadValidation.valid) {
      console.warn('[CRMContext] lead inválido, no se inserta:', leadValidation.errors)
      setLeads(prev => [leadToInsert, ...prev])
      return
    }

    // Inserción en DB
    const { error } = await crmAdapter.insertLead(leadToInsert)
    if (error) {
      console.warn("[CRM Provider] Aviso de Supabase al insertar lead simulado:", error.message || error)
      // Fallback local instantáneo para garantizar reactividad en pruebas
      setLeads(prev => [leadToInsert, ...prev])
    } else {
      console.log("[CRM Provider] Lead simulado insertado exitosamente en Supabase.")
      // Si la suscripción Realtime tarda unos milisegundos, garantizamos la presencia en UI
      setLeads(prev => {
        if (prev.some(l => l.id === simId)) return prev
        return [leadToInsert, ...prev]
      })
    }
  }, [selectedTenantId])

  // Obtener estadísticas globales
  const getGlobalStats = useCallback(() => {
    const totalSpend = campaigns.reduce((acc, c) => acc + (Number(c.spend) || 0), 0)
    const totalRevenue = campaigns.reduce((acc, c) => acc + (Number(c.revenue) || 0), 0)
    const totalLeads = visibleLeads.length
    const wonLeads = visibleLeads.filter(l => l.status === 'ganado').length
    const conversionRate = totalLeads > 0 ? ((wonLeads / totalLeads) * 100).toFixed(1) : 0
    const cac = wonLeads > 0 ? (totalSpend / wonLeads).toFixed(2) : 0
    const roi = totalSpend > 0 ? (((totalRevenue - totalSpend) / totalSpend) * 100).toFixed(0) : 0

    return { totalSpend, totalRevenue, totalLeads, wonLeads, conversionRate, cac, roi }
  }, [campaigns, visibleLeads])

  const selectedLead = visibleLeads.find(l => l.id === selectedLeadId) || visibleLeads[0] || {}

  const is24hWindowActive = useCallback((lead) => {
    if (!lead) return false
    if (typeof lead.is24hWindowActive === 'boolean') return lead.is24hWindowActive
    return checkIs24hWindowActive(lead.lastCustomerMessageTimestamp)
  }, [])

  // Ventana completa (servicio 24 h + Free Entry Point reportado por Meta)
  const getWindow = useCallback((lead) => {
    if (!lead) return getMessagingWindow(null)
    return lead.window || getMessagingWindow(lead)
  }, [])

  const activeTenant = useMemo(() => {
    return tenants.find(t => t.id === selectedTenantId) || null
  }, [tenants, selectedTenantId])

  const contextValue = useMemo(() => ({
    tenants,
    selectedTenantId,
    setSelectedTenantId,
    activeTenant,
    leads: visibleLeads,
    campaigns,
    selectedLeadId,
    setSelectedLeadId,
    selectedLead,
    globalSearchQuery,
    setGlobalSearchQuery,
    updateLeadStatus,
    sendChatMessage,
    simulateIncomingWebhook,
    getGlobalStats,
    is24hWindowActive,
    getWindow,
    currentRole,
    setCurrentRole,
    customMetrics,
    addCustomMetric,
    removeCustomMetric
  }), [
    tenants,
    selectedTenantId,
    activeTenant,
    visibleLeads,
    campaigns,
    selectedLeadId,
    selectedLead,
    globalSearchQuery,
    currentRole,
    customMetrics,
    updateLeadStatus,
    sendChatMessage,
    simulateIncomingWebhook,
    getGlobalStats,
    is24hWindowActive,
    getWindow,
    addCustomMetric,
    removeCustomMetric
  ])

  return (
    <CRMContext.Provider value={contextValue}>
      {children}
    </CRMContext.Provider>
  )
}

export function useCRM() {
  const context = useContext(CRMContext)
  if (!context) {
    throw new Error('useCRM debe usarse dentro de un CRMProvider')
  }
  return context
}
