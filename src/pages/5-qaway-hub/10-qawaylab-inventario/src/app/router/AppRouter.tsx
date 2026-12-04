import { lazy } from 'react'
import { Routes, Route, Navigate } from 'react-router-dom'
import AppLayout from '@/app/layouts/AppLayout'
import RequireAuth from '@/app/router/RequireAuth'
import RequirePermission from '@/app/router/RequirePermission'
import RequirePlanFeature from '@/app/router/RequirePlanFeature'
import RequireModuleReleased from '@/app/router/RequireModuleReleased'

// Flujos públicos y sub-vistas de detalle (lazy)
const LoginPage = lazy(() => import('@/pages/LoginPage'))
const PublicCatalogPage = lazy(() => import('@/pages/PublicCatalogPage'))
const GuestAccessPage = lazy(() => import('@/pages/GuestAccessPage'))
const CartPage = lazy(() => import('@/pages/CartPage'))
const CheckoutPage = lazy(() => import('@/pages/CheckoutPage'))
const PurchasesPage = lazy(() => import('@/pages/PurchasesPage'))
const NotFoundPage = lazy(() => import('@/pages/NotFoundPage'))

const ProductDetailPage = lazy(() => import('@/pages/inventory/ProductDetailPage'))
const NewProductPage = lazy(() => import('@/pages/inventory/NewProductPage'))
const SaleDetailPage = lazy(() => import('@/pages/sales/SaleDetailPage'))
const NewPurchaseOrderPage = lazy(() => import('@/pages/purchases/NewPurchaseOrderPage'))

// 30 módulos oficiales bajo src/modules/<modulo>/<Modulo>View.tsx (lazy)
const DashboardView = lazy(() => import('@/modules/dashboard/DashboardView'))
const ProductsView = lazy(() => import('@/modules/products/ProductsView'))
const CategoriesView = lazy(() => import('@/modules/categories/CategoriesView'))
const MovementsView = lazy(() => import('@/modules/movements/MovementsView'))
const SedesView = lazy(() => import('@/modules/sedes/SedesView'))
const ClientesView = lazy(() => import('@/modules/clientes/ClientesView'))
const CatalogosView = lazy(() => import('@/modules/catalogos/CatalogosView'))
const PreciosView = lazy(() => import('@/modules/precios/PreciosView'))
const PreciosPanelView = lazy(() => import('@/modules/precios-panel/PreciosPanelView'))
const PaquetesView = lazy(() => import('@/modules/paquetes/PaquetesView'))
const KitsView = lazy(() => import('@/modules/kits/KitsView'))
const CotizacionesView = lazy(() => import('@/modules/cotizaciones/CotizacionesView'))
const VentasView = lazy(() => import('@/modules/ventas/VentasView'))
const PuntoDeVentaView = lazy(() => import('@/modules/punto-de-venta/PuntoDeVentaView'))
const RegistroVentasView = lazy(() => import('@/modules/registro-ventas/RegistroVentasView'))
const PedidosWebView = lazy(() => import('@/modules/pedidos-web/PedidosWebView'))
const PedidosView = lazy(() => import('@/modules/pedidos/PedidosView'))
const ComprasView = lazy(() => import('@/modules/compras/ComprasView'))
const ProveedoresView = lazy(() => import('@/modules/proveedores/ProveedoresView'))
const OrdenesCompraView = lazy(() => import('@/modules/ordenes-compra/OrdenesCompraView'))
const ComprasPanelView = lazy(() => import('@/modules/compras-panel/ComprasPanelView'))
const PromocionesView = lazy(() => import('@/modules/promociones/PromocionesView'))
const LiquidacionesView = lazy(() => import('@/modules/liquidaciones/LiquidacionesView'))
const CajaView = lazy(() => import('@/modules/caja/CajaView'))
const GastosView = lazy(() => import('@/modules/gastos/GastosView'))
const ContabilidadView = lazy(() => import('@/modules/contabilidad/ContabilidadView'))
const ReportesView = lazy(() => import('@/modules/reportes/ReportesView'))
const ConfigView = lazy(() => import('@/modules/config/ConfigView'))
const ConfigEnlacesView = lazy(() => import('@/modules/config-enlaces/ConfigEnlacesView'))
const CapturaView = lazy(() => import('@/modules/captura/CapturaView'))

export default function AppRouter() {
  return (
    <Routes>
      {/* Rutas públicas (sin layout admin) */}
      <Route path="login" element={<LoginPage />} />
      <Route path="remates/:slug" element={<PublicCatalogPage />} />
      <Route path="carrito" element={<CartPage />} />
      <Route path="carrito/checkout" element={<CheckoutPage />} />
      <Route path="carrito/compras" element={<PurchasesPage />} />
      <Route path="checkout" element={<Navigate to="/carrito/checkout" replace />} />
      <Route path="compras" element={<Navigate to="/carrito/compras" replace />} />
      <Route path="acceso/:token" element={<GuestAccessPage />} />

      {/* Rutas protegidas (requieren sesión) */}
      <Route element={<RequireAuth />}>
        <Route element={<AppLayout />}>
          <Route index element={<RequireModuleReleased moduleKey="dashboard"><DashboardView /></RequireModuleReleased>} />

          {/* Productos / Inventario */}
          <Route path="productos" element={<RequirePlanFeature feature="products"><RequireModuleReleased moduleKey="products"><ProductsView /></RequireModuleReleased></RequirePlanFeature>} />
          <Route path="productos/:id" element={<RequirePlanFeature feature="products"><RequireModuleReleased moduleKey="products"><ProductDetailPage /></RequireModuleReleased></RequirePlanFeature>} />
          <Route path="sedes" element={<RequirePlanFeature feature="inventory"><RequireModuleReleased moduleKey="sedes"><SedesView /></RequireModuleReleased></RequirePlanFeature>} />
          <Route path="logistica" element={<RequirePlanFeature feature="products"><RequireModuleReleased moduleKey="products"><ProductsView /></RequireModuleReleased></RequirePlanFeature>} />
          <Route path="logistica/:id" element={<RequirePlanFeature feature="products"><RequireModuleReleased moduleKey="products"><ProductDetailPage /></RequireModuleReleased></RequirePlanFeature>} />
          <Route path="logistica/categorias" element={<RequirePlanFeature feature="products"><RequireModuleReleased moduleKey="categories"><CategoriesView /></RequireModuleReleased></RequirePlanFeature>} />
          <Route path="logistica/movimientos" element={<RequirePlanFeature feature="movements"><RequireModuleReleased moduleKey="movements"><MovementsView /></RequireModuleReleased></RequirePlanFeature>} />
          <Route path="inventario" element={<RequirePlanFeature feature="inventory"><RequireModuleReleased moduleKey="products"><ProductsView /></RequireModuleReleased></RequirePlanFeature>} />
          <Route path="inventario/:id" element={<RequirePlanFeature feature="inventory"><RequireModuleReleased moduleKey="products"><ProductDetailPage /></RequireModuleReleased></RequirePlanFeature>} />
          <Route path=":id" element={<RequirePlanFeature feature="products"><RequireModuleReleased moduleKey="products"><ProductDetailPage /></RequireModuleReleased></RequirePlanFeature>} />

          <Route element={<RequirePermission permission="can_create_products" />}>
            <Route path="productos/nuevo" element={<RequireModuleReleased moduleKey="products"><NewProductPage /></RequireModuleReleased>} />
            <Route path="logistica/nuevo" element={<RequireModuleReleased moduleKey="products"><NewProductPage /></RequireModuleReleased>} />
            <Route path="inventario/nuevo" element={<RequireModuleReleased moduleKey="products"><NewProductPage /></RequireModuleReleased>} />
            <Route path="nuevo" element={<RequireModuleReleased moduleKey="products"><NewProductPage /></RequireModuleReleased>} />
          </Route>

          {/* Comercial */}
          <Route path="clientes" element={<RequirePlanFeature feature="customers"><RequireModuleReleased moduleKey="clientes"><ClientesView /></RequireModuleReleased></RequirePlanFeature>} />
          <Route path="precios" element={<RequirePlanFeature feature="price_lists"><RequireModuleReleased moduleKey="precios"><PreciosView /></RequireModuleReleased></RequirePlanFeature>} />
          <Route path="precios/listas" element={<RequirePlanFeature feature="price_lists"><RequireModuleReleased moduleKey="precios"><PreciosView /></RequireModuleReleased></RequirePlanFeature>} />
          <Route path="precios-panel" element={<RequireModuleReleased moduleKey="precios_panel"><PreciosPanelView /></RequireModuleReleased>} />
          <Route path="paquetes" element={<RequirePlanFeature feature="packages"><RequireModuleReleased moduleKey="paquetes"><PaquetesView /></RequireModuleReleased></RequirePlanFeature>} />
          <Route path="kits" element={<RequireModuleReleased moduleKey="kits"><KitsView /></RequireModuleReleased>} />
          <Route path="cotizaciones" element={<RequirePlanFeature feature="quotations"><RequireModuleReleased moduleKey="cotizaciones"><CotizacionesView /></RequireModuleReleased></RequirePlanFeature>} />

          {/* Ventas */}
          <Route element={<RequirePermission permission="can_view_sales" />}>
            <Route path="ventas" element={<RequireModuleReleased moduleKey="ventas"><VentasView /></RequireModuleReleased>} />
            <Route path="ventas/registro" element={<RequireModuleReleased moduleKey="registro_ventas"><RegistroVentasView /></RequireModuleReleased>} />
            <Route path="ventas/pedidos-web" element={<RequireModuleReleased moduleKey="pedidos_web"><PedidosWebView /></RequireModuleReleased>} />
            <Route path="pedidos" element={<RequireModuleReleased moduleKey="pedidos"><PedidosView /></RequireModuleReleased>} />
            <Route path="ventas/:id" element={<RequireModuleReleased moduleKey="ventas"><SaleDetailPage /></RequireModuleReleased>} />
          </Route>

          <Route element={<RequirePermission permission="can_create_sales" />}>
            <Route path="ventas/nueva" element={<RequireModuleReleased moduleKey="punto_de_venta"><PuntoDeVentaView /></RequireModuleReleased>} />
            <Route path="punto-de-venta" element={<RequireModuleReleased moduleKey="punto_de_venta"><PuntoDeVentaView /></RequireModuleReleased>} />
          </Route>

          {/* Compras */}
          <Route path="compras" element={<RequireModuleReleased moduleKey="compras"><ComprasView /></RequireModuleReleased>} />
          <Route path="compras/nueva" element={<RequireModuleReleased moduleKey="compras"><NewPurchaseOrderPage /></RequireModuleReleased>} />
          <Route path="compras/proveedores" element={<RequireModuleReleased moduleKey="proveedores"><ProveedoresView /></RequireModuleReleased>} />
          <Route path="compras/ordenes" element={<RequireModuleReleased moduleKey="ordenes_compra"><OrdenesCompraView /></RequireModuleReleased>} />
          <Route path="compras-panel" element={<RequireModuleReleased moduleKey="compras_panel"><ComprasPanelView /></RequireModuleReleased>} />

          {/* Promociones */}
          <Route path="promociones" element={<RequirePlanFeature feature="promotions"><RequireModuleReleased moduleKey="promociones"><PromocionesView /></RequireModuleReleased></RequirePlanFeature>} />
          <Route path="promociones/catalogos" element={<RequireModuleReleased moduleKey="catalogos"><CatalogosView /></RequireModuleReleased>} />
          <Route path="liquidaciones" element={<RequireModuleReleased moduleKey="liquidaciones"><LiquidacionesView /></RequireModuleReleased>} />

          {/* Finanzas / Contabilidad */}
          <Route element={<RequirePermission permission="can_access_fiscal_settings" />}>
            <Route path="caja" element={<RequireModuleReleased moduleKey="caja"><CajaView /></RequireModuleReleased>} />
            <Route path="gastos" element={<RequireModuleReleased moduleKey="gastos"><GastosView /></RequireModuleReleased>} />
            <Route path="contabilidad" element={<RequireModuleReleased moduleKey="contabilidad"><ContabilidadView /></RequireModuleReleased>} />
          </Route>

          {/* Reportes */}
          <Route path="reportes" element={<RequireModuleReleased moduleKey="reportes"><ReportesView /></RequireModuleReleased>} />

          {/* Configuración */}
          <Route element={<RequirePermission permission="can_access_settings" />}>
            <Route path="config" element={<RequireModuleReleased moduleKey="config"><ConfigView /></RequireModuleReleased>} />
            <Route path="config/enlaces" element={<RequireModuleReleased moduleKey="config_enlaces"><ConfigEnlacesView /></RequireModuleReleased>} />
          </Route>
        </Route>

        {/* Captura IA */}
        <Route path="captura" element={<RequirePlanFeature feature="assisted_capture"><RequireModuleReleased moduleKey="captura"><CapturaView /></RequireModuleReleased></RequirePlanFeature>} />
      </Route>

      {/* 404 */}
      <Route path="*" element={<NotFoundPage />} />
    </Routes>
  )
}
