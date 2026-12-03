import React, { useState } from 'react'
import { motion } from 'framer-motion'
import { Megaphone, TrendingUp, Users, DollarSign, Activity } from 'lucide-react'
import { useCRM } from '../../context/CRMContext'
import ModuleHeader from '../../shared/shell/ModuleHeader'
import ModuleFooter from '../../shared/shell/ModuleFooter'
import ViewSwitcher from '../../shared/shell/ViewSwitcher.tsx'
import { exportRowsToCsv } from '../../shared/table-engine/exportCsv'

const DEMO_CAMPAIGNS = [
  {
    id: 'camp-meta-1',
    name: 'Qaway Lab_Ventas_Individuales',
    platform: 'Meta Ads (Instagram & Facebook)',
    status: 'Activa',
    spend: 340.00,
    revenue: 1490.00,
    leadsCount: 38,
    impressions: 24500,
    clicks: 1280
  },
  {
    id: 'camp-meta-2',
    name: 'Identidad Visual & Branding Digital',
    platform: 'Meta Ads (Click-to-WhatsApp CTWA)',
    status: 'Activa',
    spend: 210.00,
    revenue: 890.00,
    leadsCount: 24,
    impressions: 18200,
    clicks: 940
  },
  {
    id: 'camp-b2b-notion',
    name: 'Plantillas Notion B2B Enterprise',
    platform: 'TikTok Ads & Google Search',
    status: 'Pausada',
    spend: 150.00,
    revenue: 520.00,
    leadsCount: 16,
    impressions: 9800,
    clicks: 410
  }
]

export default function CampaignsView() {
  const [viewMode, setViewMode] = useState('general')
  const { campaigns } = useCRM()
  const isUsingDemo = !campaigns || campaigns.length === 0
  const displayCampaigns = isUsingDemo ? DEMO_CAMPAIGNS : campaigns

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center mb-6 gap-4 flex-wrap">
        <ModuleHeader
          icon={Megaphone}
          title="Gestor de Campañas"
          subtitle="Control y monitoreo del rendimiento publicitario y adquisición."
        />
        {isUsingDemo && (
          <span className="text-[12px] font-bold text-amber-700 bg-amber-50 border border-amber-200/70 px-3 py-1 rounded-full flex items-center gap-1.5">
            <span className="w-2 h-2 rounded-full bg-amber-500 animate-pulse" /> Datos de Demostración Meta Ads
          </span>
        )}
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
        {displayCampaigns.map((camp, i) => {
          const cpl = camp.leadsCount > 0 ? (camp.spend / camp.leadsCount).toFixed(2) : '0.00'
          const ctr = camp.impressions > 0 ? ((camp.clicks / camp.impressions) * 100).toFixed(2) : '0.00'
          const roi = camp.spend > 0 ? (((camp.revenue - camp.spend) / camp.spend) * 100).toFixed(0) : '0'
          const roas = camp.spend > 0 ? (camp.revenue / camp.spend).toFixed(2) : '0.00'

          return (
            <motion.div 
              key={camp.id}
              initial={{ opacity: 0, y: 15 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: i * 0.1 }}
              className="bg-white rounded-xl border border-zinc-200/80 shadow-[0_4px_20px_rgba(0,0,0,0.03)] hover:shadow-[0_10px_25px_rgba(0,0,0,0.06)] transition-all duration-200 ease-out overflow-hidden min-w-0"
            >
              <div className="p-5 border-b border-zinc-100 flex justify-between items-start">
                <div>
                  <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-[12px] font-bold uppercase tracking-wider mb-3 ${camp.status === 'Activa' ? 'bg-green-50 text-green-700' : 'bg-zinc-100 text-zinc-500'}`}>
                    <Activity className="w-3 h-3" /> {camp.status}
                  </span>
                  <h3 className="text-base font-bold text-zinc-900 leading-tight">{camp.name}</h3>
                  <p className="text-xs text-zinc-500 mt-1 font-medium">{camp.platform}</p>
                </div>
              </div>
              
              <div className="p-5 bg-zinc-50/50">
                <div className="grid grid-cols-2 gap-y-4 gap-x-2">
                  <div>
                    <span className="text-[12px] text-zinc-400 font-bold uppercase tracking-wider block flex items-center gap-1">
                      <DollarSign className="w-3.5 h-3.5" /> Gasto
                    </span>
                    <strong className="text-sm font-extrabold text-zinc-800">${camp.spend.toFixed(2)}</strong>
                  </div>
                  <div>
                    <span className="text-[12px] text-zinc-400 font-bold uppercase tracking-wider block flex items-center gap-1">
                      <TrendingUp className="w-3.5 h-3.5" /> ROI
                    </span>
                    <strong className={`text-sm font-extrabold ${Number(roi) > 0 ? 'text-green-600' : 'text-red-600'}`}>
                      {roi}%
                    </strong>
                  </div>
                  <div>
                    <span className="text-[12px] text-zinc-400 font-bold uppercase tracking-wider block flex items-center gap-1">
                      <Users className="w-3.5 h-3.5" /> Leads
                    </span>
                    <strong className="text-sm font-extrabold text-zinc-800">{camp.leadsCount}</strong>
                  </div>
                  <div>
                    <span className="text-[12px] text-zinc-400 font-bold uppercase tracking-wider block flex items-center gap-1">
                      CPL Promedio
                    </span>
                    <strong className="text-sm font-extrabold text-zinc-800">${cpl}</strong>
                  </div>
                </div>
              </div>
              <div className="bg-zinc-100/50 px-5 py-3 border-t border-zinc-100 flex justify-between items-center text-[12px] font-medium text-zinc-500">
                <span>Impresiones: {camp.impressions ? camp.impressions.toLocaleString() : '0'}</span>
                <span>CTR: {ctr}%</span>
                <span className="font-bold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded border border-emerald-200/50">ROAS: {roas}x</span>
              </div>
            </motion.div>
          )
        })}
      </div>

      <ModuleFooter
        label="campañas"
        from={displayCampaigns.length > 0 ? 1 : 0}
        to={displayCampaigns.length}
        total={displayCampaigns.length}
        actions={
          <button
            type="button"
            onClick={() => exportRowsToCsv(
              `crm-campanas-${new Date().toISOString().slice(0, 10)}.csv`,
              displayCampaigns,
              [
                { header: 'Campaña', value: (camp) => camp.name },
                { header: 'Plataforma', value: (camp) => camp.platform },
                { header: 'Estado', value: (camp) => camp.status },
                { header: 'Gasto', value: (camp) => camp.spend },
                { header: 'Ingresos', value: (camp) => camp.revenue },
                { header: 'Leads', value: (camp) => camp.leadsCount }
              ]
            )}
            className="h-[30px] px-3 rounded-lg border border-zinc-200/80 bg-white text-[12px] font-semibold text-zinc-700 hover:bg-zinc-50 transition-colors shadow-2xs"
          >
            Exportar
          </button>
        }
      />
    </div>
  )
}
