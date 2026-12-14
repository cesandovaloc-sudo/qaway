import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useDismissOnEscapeOrOutside } from '@/hooks/useDismissOnEscapeOrOutside'
import WorkspaceShell from '@/shared/shell/WorkspaceShell'
import ModuleHeader from '@/shared/shell/ModuleHeader'
import MetricCard from '@/shared/ui/MetricCard'
import { resolveAppHref } from '@/config/routes'
import {
  Package,
  TrendingUp,
  AlertTriangle,
  Users,
  FileText,
  Zap,
  Loader2,
  RefreshCw,
  LayoutDashboard,
  ShoppingCart,
  TrendingDown,
  Plus,
  ChevronDown,
  Boxes,
  CircleDollarSign,
  Truck,
  SlidersHorizontal,
  ClipboardCheck,
  ArrowLeftRight,
  BarChart3,
  Receipt,
  X,
} from 'lucide-react'
import { useDashboard } from '@/hooks/useDashboard'
import { StatCard } from '@/components/dashboard/StatCard'
import { QuickAccessCards } from '@/components/dashboard/QuickAccessCards'
import { RecentActivity } from '@/components/dashboard/RecentActivity'
import { TopProducts } from '@/components/dashboard/TopProducts'
import { SalesChartsSection } from '@/components/dashboard/SalesCharts'
import { CollapsibleSection } from '@/components/dashboard/CollapsibleSection'

export default function DashboardPage() {
  const navigate = useNavigate()
  const [isOperationOpen, setIsOperationOpen] = useState(false)
  const modalRef = useDismissOnEscapeOrOutside(isOperationOpen, () => setIsOperationOpen(false))
  const [revenueTimeRange, setRevenueTimeRange] = useState('12m')

  const {
    stats,
    recentActivity,
    topProducts,
    lowStockProducts,
    salesData,
    categoryData,
    trendData,
    loading,
    error,
    refresh,
  } = useDashboard()

  const formatCurrency = (value: number) => {
    return new Intl.NumberFormat('es-PE', {
      style: 'currency',
      currency: 'PEN',
      minimumFractionDigits: 0,
    }).format(value)
  }

  const revenueMonths = revenueTimeRange === '30d' ? 4 : revenueTimeRange === '90d' ? 3 : 12
  const slicedSales = salesData.slice(-revenueMonths)
  const maxRevenueValue = Math.max(...slicedSales.map((sale) => Number(sale.ingresos ?? 0)), 1)
  const revenueBars = slicedSales.map((item) => {
    const value = Number(item.ingresos ?? 0)
    return {
      month: item.month,
      value,
      height: `${Math.max(Math.round((value / maxRevenueValue) * 100), 6)}%`,
      label: formatCurrency(value),
    }
  })

  const formatActivityTime = (timestamp: string) => {
    const diffMinutes = Math.floor((Date.now() - new Date(timestamp).getTime()) / 60000)
    if (diffMinutes < 1) return 'Ahora'
    if (diffMinutes < 60) return `${diffMinutes}m`
    const diffHours = Math.floor(diffMinutes / 60)
    if (diffHours < 24) return `${diffHours}h`
    return `${Math.floor(diffHours / 24)}d`
  }

  // Loading state
  if (loading && !stats) {
    return (
      <div className="flex flex-col items-center justify-center py-24">
        <div className="relative">
          <div className="w-16 h-16 rounded-2xl bg-brand/10 flex items-center justify-center">
            <Loader2 className="w-8 h-8 text-brand animate-spin" />
          </div>
          <div className="absolute inset-0 rounded-2xl bg-brand/20 animate-ping" />
        </div>
        <p className="mt-6 text-sm font-medium text-muted">Cargando dashboard...</p>
      </div>
    )
  }

  // Error state
  if (error) {
    return (
      <WorkspaceShell capsule={false} footer={<footer className="footer"><span>Resumen de inventario y operación comercial</span><span /></footer>}>
        <ModuleHeader
          title="Resumen"
          description="Estado actual de tu inventario y operación comercial en tiempo real."
          icon={<LayoutDashboard size={20} />}
        />
        <div className="bg-red-500/10 border border-red-500/20 rounded-2xl p-6">
          <div className="flex items-start gap-4">
            <div className="p-3 bg-red-500/20 rounded-xl">
              <AlertTriangle size={20} className="text-red-400" />
            </div>
            <div className="flex-1">
              <h3 className="text-sm font-semibold text-red-400">Error al cargar</h3>
              <p className="text-sm text-muted mt-1">{error}</p>
              <button
                type="button"
                onClick={refresh}
                className="btn mt-4"
              >
                <RefreshCw size={14} />
                Reintentar
              </button>
            </div>
          </div>
        </div>
      </WorkspaceShell>
    )
  }

  const operationsList = [
    { Icon: ShoppingCart, title: 'Registrar venta', description: 'Emite una venta de productos o servicios.', tone: 'bg-emerald-50 text-emerald-600', path: '/punto-de-venta' },
    { Icon: Truck, title: 'Registrar compra', description: 'Registra una compra de productos.', tone: 'bg-purple-50 text-purple-600', path: '/compras/nueva' },
    { Icon: SlidersHorizontal, title: 'Ajuste de stock', description: 'Aumenta o disminuye el stock de productos.', tone: 'bg-orange-50 text-orange-600', path: '/logistica/movimientos' },
    { Icon: FileText, title: 'Nueva cotización', description: 'Crea una cotización para un cliente.', tone: 'bg-blue-50 text-blue-600', path: '/cotizaciones' },
    { Icon: Receipt, title: 'Registrar gasto', description: 'Registra un gasto operativo.', tone: 'bg-pink-50 text-pink-600', path: '/gastos' },
    { Icon: ClipboardCheck, title: 'Inventario físico', description: 'Realiza un conteo de inventario.', tone: 'bg-teal-50 text-teal-600', path: '/logistica/movimientos' },
    { Icon: ArrowLeftRight, title: 'Transferencia', description: 'Transfiere stock entre almacenes.', tone: 'bg-purple-50 text-purple-600', path: '/logistica/movimientos' },
    { Icon: BarChart3, title: 'Ver reportes', description: 'Accede a reportes de operaciones.', tone: 'bg-slate-100 text-slate-700', path: '/reportes' },
  ]

  return (
    <WorkspaceShell capsule={false} footer={<footer className="footer"><span>Resumen de inventario y operación comercial</span><span /></footer>}>
      <ModuleHeader
        title="Resumen"
        description="Estado actual de tu inventario y operación comercial en tiempo real."
        icon={<LayoutDashboard size={20} />}
        actions={
          <>
            <button
              type="button"
              className="btn"
              onClick={refresh}
              disabled={loading}
              title="Actualizar datos en tiempo real"
            >
              <RefreshCw size={15} className={loading ? 'animate-spin' : ''} />
              Actualizar
            </button>
            <button
              type="button"
              className="btn primary"
              onClick={() => setIsOperationOpen(true)}
              title="Registrar una nueva operación en el sistema"
            >
              <Plus size={15} /> Nueva operación <ChevronDown size={13} />
            </button>
          </>
        }
      />

      {stats && (
        <section className="pxp-metrics">
          <MetricCard
            icon={<Package size={16} strokeWidth={1.75} />}
            label="Productos activos"
            value={stats.totalProducts.toLocaleString('es-PE')}
            note={<><span className="w-1.5 h-1.5 rounded-full bg-[#0066ff] inline-block" /> {stats.activeProducts} activos</>}
          />
          <MetricCard
            icon={<ShoppingCart size={16} strokeWidth={1.75} />}
            label="Ventas del mes"
            value={formatCurrency(stats.revenueMonth)}
            note={`${stats.salesMonth.toLocaleString('es-PE')} operaciones en el mes`}
          />
          <MetricCard
            icon={<TrendingUp size={16} strokeWidth={1.75} />}
            label="Compras del mes"
            value={formatCurrency(stats.purchasesMonth)}
            note={`${stats.pendingPayments.toLocaleString('es-PE')} pagos pendientes`}
          />
          <MetricCard
            icon={<Boxes size={16} strokeWidth={1.75} />}
            label="Stock disponible"
            value={`${(stats.totalStock ?? 0).toLocaleString('es-PE')} un.`}
            note={`${stats.lowStockCount} bajo stock · ${stats.outOfStockCount} sin stock`}
          />
          <MetricCard
            icon={<CircleDollarSign size={16} strokeWidth={1.75} />}
            label="Valor inventario"
            value={formatCurrency(stats.inventoryValue)}
            note={`${stats.productsInOffer} en oferta`}
          />
        </section>
      )}

      {/* Crecimiento de ingresos + actividad reciente (100% data real) */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mb-6">
              <div className="lg:col-span-2 bg-white rounded-2xl p-4 border border-zinc-200 shadow-xs flex flex-col justify-between">
                <div>
                  <div className="flex flex-wrap items-center justify-between gap-3 mb-6">
                    <div>
                      <h3 className="text-sm font-bold text-zinc-950">Crecimiento de ingresos y ventas</h3>
                      <p className="text-xs text-zinc-500 mt-0.5">Pagos de pasarelas y pedidos comerciales consolidado por mes</p>
                    </div>
                    <div className="flex items-center gap-1.5 bg-zinc-100 p-1 rounded-xl border border-zinc-200">
                      {[{ id: '30d', label: '30 d' }, { id: '90d', label: '90 d' }, { id: '12m', label: '12 m' }, { id: 'all', label: 'Todo' }].map((range) => (
                        <button key={range.id} type="button" onClick={() => setRevenueTimeRange(range.id)} className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition-all cursor-pointer ${revenueTimeRange === range.id ? 'bg-white text-zinc-950 shadow-2xs font-bold' : 'text-zinc-500 hover:text-zinc-900'}`}>
                          {range.label}
                        </button>
                      ))}
                    </div>
                  </div>

                  {salesData.length > 0 ? (
                    <div className="h-56 flex items-end justify-between gap-2 pt-6 px-2">
                      {revenueBars.map((bar, index) => (
                        <div key={`${bar.month}-${index}`} className="flex-1 flex flex-col items-center h-full justify-end group relative">
                          <div className="absolute -top-7 opacity-0 group-hover:opacity-100 transition-opacity bg-zinc-900 text-white text-[10px] font-mono px-2 py-0.5 rounded-md whitespace-nowrap z-10 shadow-sm pointer-events-none">{bar.label}</div>
                          <div className="w-full bg-gradient-to-t from-[#0066ff] to-[#3b82f6] rounded-t-lg transition-all duration-300 ease-out group-hover:brightness-110" style={{ height: bar.height }} />
                          <span className="text-[11px] font-medium text-zinc-400 mt-2">{bar.month}</span>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <div className="h-56 flex items-center justify-center rounded-xl bg-zinc-50/70 border border-dashed border-zinc-200">
                      <p className="text-xs text-zinc-400 font-medium">Sin cobros ni ventas registradas en este período.</p>
                    </div>
                  )}
                </div>
                <div className="mt-4 pt-3 border-t border-zinc-100 flex items-center justify-between text-[11px] text-zinc-400 font-medium">
                  <span>Volumen consolidado: {formatCurrency(stats?.revenueMonth ?? 0)}</span>
                  <span className="text-zinc-500 font-semibold">MRR estimado: {formatCurrency(stats?.revenueMonth ?? 0)}</span>
                </div>
              </div>

              <div className="lg:col-span-1 bg-white rounded-2xl p-4 border border-zinc-200 shadow-xs flex flex-col justify-between">
                <div>
                  <div className="flex items-center justify-between mb-4">
                    <div className="flex items-center gap-2">
                      <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
                      <h3 className="text-sm font-bold text-zinc-950">Actividad reciente</h3>
                    </div>
                    <button type="button" className="text-[11px] font-bold text-zinc-500 hover:text-zinc-950 transition-colors flex items-center gap-0.5 cursor-pointer">Ver todo <span aria-hidden="true">→</span></button>
                  </div>
                  <div className="space-y-3">
                    {recentActivity.slice(0, 6).map((activity) => {
                      const ActivityIcon = activity.type === 'product' ? Package : activity.type === 'quotation' ? FileText : activity.type === 'campaign' ? Zap : RefreshCw
                      return (
                        <div key={activity.id} className="flex items-start gap-3 text-xs p-2 rounded-xl hover:bg-zinc-50 transition-colors">
                          <span className="w-8 h-8 rounded-full flex items-center justify-center shrink-0 bg-orange-50 text-orange-500"><ActivityIcon size={13} className="w-3.5 h-3.5" /></span>
                          <div className="flex-1 min-w-0"><p className="font-bold text-zinc-900 truncate">{activity.title}</p><p className="text-zinc-500 text-[11px] truncate mt-0.5">{activity.description}</p></div>
                          <span className="text-[10px] font-medium text-zinc-400 whitespace-nowrap bg-zinc-100 px-2 py-0.5 rounded-full">{formatActivityTime(activity.timestamp)}</span>
                        </div>
                      )
                    })}
                    {recentActivity.length === 0 && <p className="text-xs text-zinc-400 py-6 text-center">Sin actividad registrada todavía.</p>}
                  </div>
                </div>
                <div className="mt-4 pt-3 border-t border-zinc-100 flex items-center justify-between text-[11px] text-zinc-400 font-medium"><span>En vivo</span><span className="text-emerald-600 font-semibold flex items-center gap-1"><span className="w-1.5 h-1.5 rounded-full bg-emerald-500" /> Sincronizado</span></div>
              </div>
            </div>

            {/* ═══════════════════════════════════════════════════════════════ */}
            {/* ACCESOS RÁPIDOS PRIORITARIOS (PEDIDOS WEB, PAGOS, STOCK, POS)   */}
            {/* ═══════════════════════════════════════════════════════════════ */}
            <div style={{ marginBottom: "20px" }}>
              <QuickAccessCards />
            </div>

            {/* ═══════════════════════════════════════════════════════════════ */}
            {/* SECCIONES DESPLEGABLES DE AUDITORÍA DETALLADA                   */}
            {/* ═══════════════════════════════════════════════════════════════ */}
            <div style={{ display: "grid", gap: "14px", marginBottom: "22px" }}>
              {stats && (
                <CollapsibleSection id="ventas-caja" title="Ventas y Flujo de Caja" defaultOpen={false}>
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                    <StatCard label="Ventas Hoy" value={stats.salesToday} icon={TrendingUp} color="text-brand" />
                    <StatCard label="Esta Semana" value={stats.salesWeek} icon={TrendingUp} color="text-green-400" />
                    <StatCard label="Este Mes" value={stats.salesMonth} icon={TrendingUp} color="text-brand" />
                    <StatCard label="Por Cobrar" value={stats.pendingPayments} icon={FileText} color="text-yellow-400" />
                  </div>
                </CollapsibleSection>
              )}

              {stats && (
                <CollapsibleSection id="inventario" title="Inventario" defaultOpen={false}>
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                    <StatCard label="Productos" value={stats.totalProducts} icon={Package} color="text-brand" />
                    <StatCard label="Valor inventario" value={formatCurrency(stats.inventoryValue)} icon={TrendingUp} color="text-green-400" />
                    <StatCard label="Stock bajo" value={stats.lowStockCount} icon={AlertTriangle} color="text-yellow-400" />
                    <StatCard label="Sin stock" value={stats.outOfStockCount} icon={TrendingDown} color="text-red-400" />
                  </div>
                </CollapsibleSection>
              )}

              {stats && (
                <CollapsibleSection id="comercial" title="Comercial" defaultOpen={false}>
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                    <StatCard label="Clientes" value={stats.totalCustomers} icon={Users} color="text-purple-400" />
                    <StatCard label="Cotizaciones pendientes" value={stats.pendingQuotations} icon={FileText} color="text-blue-400" />
                    <StatCard label="Campañas activas" value={stats.activeCampaigns} icon={Zap} color="text-orange-400" />
                    <StatCard label="Compras mes" value={formatCurrency(stats.purchasesMonth)} icon={ShoppingCart} color="text-cyan-400" />
                  </div>
                </CollapsibleSection>
              )}

              {salesData.length > 0 && (
                <CollapsibleSection id="graficos" title="Análisis de ventas" defaultOpen={false}>
                  <SalesChartsSection
                    salesData={salesData}
                    categoryData={categoryData}
                    trendData={trendData}
                  />
                </CollapsibleSection>
              )}
            </div>

            {/* ═══════════════════════════════════════════════════════════════ */}
            {/* CONTENIDO: ACTIVIDAD + TOP PRODUCTOS (componentes reales)       */}
            {/* ═══════════════════════════════════════════════════════════════ */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6" style={{ marginBottom: "22px" }}>
              <RecentActivity activities={recentActivity} />
              <TopProducts products={topProducts} title="Productos más valiosos" />
            </div>

            {/* Alerta stock bajo (data real) */}
            {lowStockProducts.length > 0 && (
              <section style={{ marginBottom: "22px" }}>
                <TopProducts
                  products={lowStockProducts}
                  title="Productos con stock bajo"
                  showLowStock
                />
              </section>
            )}

            {/* Empty state si no hay productos */}
            {stats && stats.totalProducts === 0 && (
              <div className="bg-white border border-[#e4e4e7] rounded-[16px] p-12 text-center shadow-xs">
                <div className="inline-flex p-4 bg-[#0066ff]/10 rounded-2xl mb-6">
                  <Package size={40} className="text-[#0066ff]" />
                </div>
                <h3 className="text-xl font-bold text-[#111b2d] mb-2">Tu inventario está vacío</h3>
                <p className="text-sm text-[#71809e] mb-8 max-w-md mx-auto leading-relaxed">
                  Comienza agregando productos o capturando uno con la cámara para que la IA lo identifique automáticamente.
                </p>
                <div className="flex flex-wrap items-center justify-center gap-4">
                  <button
                    type="button"
                    onClick={() => navigate(resolveAppHref('/captura'))}
                    className="btn primary"
                  >
                    <Package size={16} />
                    Capturar con IA
                  </button>
                  <button
                    type="button"
                    onClick={() => navigate(resolveAppHref('/productos'))}
                    className="btn"
                  >
                    Ver inventario
                  </button>
                </div>
              </div>
            )}

      {/* MODAL NUEVA OPERACIÓN */}
      {isOperationOpen && (
        <div
          className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => setIsOperationOpen(false)}
        >
          <div
            ref={modalRef}
            className="bg-white border border-[#e4e4e7] rounded-[16px] max-w-2xl w-full p-6 shadow-2xl space-y-5"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-[#f1f5f9] pb-4">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-[10px] bg-[#eff6ff] text-[#0066ff] flex items-center justify-center">
                  <Plus size={20} />
                </div>
                <div>
                  <h2 className="text-lg font-bold text-[#111b2d]">Nueva operación</h2>
                  <p className="text-xs text-[#71809e]">Selecciona el tipo de operación que deseas registrar.</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setIsOperationOpen(false)}
                className="text-[#64748b] hover:text-[#0f172a] p-1.5 rounded-lg cursor-pointer"
                aria-label="Cerrar modal"
              >
                <X size={18} />
              </button>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              {operationsList.map(({ Icon, title, description, tone, path }) => (
                <button
                  key={title}
                  type="button"
                  onClick={() => {
                    setIsOperationOpen(false)
                    navigate(resolveAppHref(path))
                  }}
                  className="p-3.5 rounded-[12px] border border-[#e2e8f0] hover:border-[#0066ff] hover:shadow-sm transition-all text-left flex flex-col justify-between group bg-white cursor-pointer"
                >
                  <div className={`w-9 h-9 rounded-[8px] ${tone} flex items-center justify-center mb-2`}>
                    <Icon size={17} />
                  </div>
                  <div>
                    <span className="text-xs font-bold text-[#0f172a] group-hover:text-[#0066ff] transition-colors block">
                      {title}
                    </span>
                    <span className="text-xs text-[#64748b] line-clamp-2 mt-0.5 block">
                      {description}
                    </span>
                  </div>
                </button>
              ))}
            </div>
          </div>
        </div>
      )}
    </WorkspaceShell>
  )
}