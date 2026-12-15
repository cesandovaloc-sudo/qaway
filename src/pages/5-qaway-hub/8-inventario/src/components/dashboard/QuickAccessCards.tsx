import { Link } from 'react-router-dom'
import {
  Globe,
  CreditCard,
  AlertTriangle,
  ShoppingCart,
  Sparkles,
  ArrowRight,
} from 'lucide-react'
import { QuickActions } from './QuickActions'

interface QuickAccessItem {
  id: string
  title: string
  subtitle: string
  badge: string
  badgeColor: string
  icon: typeof Globe
  iconColor: string
  iconBg: string
  href: string
  isExternal?: boolean
}

const quickAccessItems: QuickAccessItem[] = [
  {
    id: 'pedidos-web',
    title: 'Pedidos Web',
    subtitle: 'Revisar órdenes del carrito online, comprobantes y entregas',
    badge: 'Ventas Web',
    badgeColor: 'bg-blue-500/10 text-blue-600 border border-blue-500/20',
    icon: Globe,
    iconColor: 'text-blue-600',
    iconBg: 'bg-blue-500/10 group-hover:bg-blue-500/20',
    href: '/ventas/pedidos-web',
  },
  {
    id: 'validar-pagos',
    title: 'Validar Pagos & Vouchers',
    subtitle: 'Confirmar depósitos Yape/Plin, transferencias y créditos',
    badge: 'Finanzas',
    badgeColor: 'bg-amber-500/10 text-amber-600 border border-amber-500/20',
    icon: CreditCard,
    iconColor: 'text-amber-600',
    iconBg: 'bg-amber-500/10 group-hover:bg-amber-500/20',
    href: '/ventas',
  },
  {
    id: 'stock-critico',
    title: 'Stock Crítico & Reposición',
    subtitle: 'Supervisar productos con inventario bajo o por agotarse',
    badge: 'Logística',
    badgeColor: 'bg-rose-500/10 text-rose-600 border border-rose-500/20',
    icon: AlertTriangle,
    iconColor: 'text-rose-600',
    iconBg: 'bg-rose-500/10 group-hover:bg-rose-500/20',
    href: '/logistica',
  },
  {
    id: 'pos-mostrador',
    title: 'Punto de Venta (POS)',
    subtitle: 'Emitir venta rápida en mostrador al contado o con tarjeta',
    badge: 'Caja Rápida',
    badgeColor: 'bg-emerald-500/10 text-emerald-600 border border-emerald-500/20',
    icon: ShoppingCart,
    iconColor: 'text-emerald-600',
    iconBg: 'bg-emerald-500/10 group-hover:bg-emerald-500/20',
    href: '/punto-de-venta',
  },
]

export function QuickAccessCards() {
  const getHref = (href: string) => {
    const pathname = typeof window !== 'undefined' ? window.location.pathname : ''
    const basePrefix = pathname.startsWith('/hub/inventario')
      ? '/hub/inventario'
      : pathname.startsWith('/inventario')
      ? '/inventario'
      : ''
    if (!basePrefix) return href
    return `${basePrefix}${href.startsWith('/') ? href : `/${href}`}`
  }

  return (
    <section className="inv-quick-access">
      {/* Header con título y acceso a Tienda Pública */}
      <div className="inv-quick-access__header">
        <div className="inv-quick-access__title-wrap">
          <div className="inv-quick-access__icon">
            <Sparkles size={16} className="text-brand" />
          </div>
          <div>
            <h2 className="inv-quick-access__title">
              Accesos Rápidos Prioritarios
            </h2>
            <p className="inv-quick-access__subtitle">
              Páginas clave a revisar para la operación de tu negocio
            </p>
          </div>
        </div>


      </div>

      {/* Grid de 4 tarjetas ergonómicas */}
      <div className="inv-quick-access__grid">
        {quickAccessItems.map((item) => {
          const Icon = item.icon
          return (
            <Link
              key={item.id}
              to={getHref(item.href)}
              className="inv-quick-access__card"
            >
              <div>
                {/* Cabecera de la tarjeta: Icono y Badge */}
                <div className="flex items-center justify-between gap-2 mb-2">
                  <div
                    className="inv-quick-access__card-icon"
                  >
                    <Icon size={15} strokeWidth={2} />
                  </div>
                  <span
                    className="inv-quick-access__badge"
                  >
                    {item.badge}
                  </span>
                </div>

                {/* Título y descripción ergonómica */}
                <h3 className="inv-quick-access__card-title">
                  {item.title}
                </h3>
                <p className="inv-quick-access__card-copy">
                  {item.subtitle}
                </p>
              </div>

              {/* Pie con llamada a la acción */}
              <div className="inv-quick-access__card-action">
                <span>Ingresar ahora</span>
                <ArrowRight
                  size={13}
                  className="transition-transform duration-200 group-hover:translate-x-1"
                />
              </div>
            </Link>
          )
        })}
      </div>

      {/* Fila 2: Acciones rápidas operativas (6 tarjetas) */}
      <div className="pt-1">
        <QuickActions hideHeader />
      </div>
    </section>
  )
}
