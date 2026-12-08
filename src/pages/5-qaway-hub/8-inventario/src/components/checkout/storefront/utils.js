// Helpers compartidos de los componentes storefront.
// Normalizan productos/ítems al "shape canónico" del módulo, de modo que
// funcionen igual productos del demo (title/price/image_url) que del
// inventario (name/base_price/images) o ítems de carrito (product_id/unit_price).

export function itemId(item) {
  return item?.id || item?.product_id || item?.uid || null
}

export function itemTitle(item) {
  return item?.title || item?.product_title || item?.name || 'Producto'
}

export function itemPrice(item) {
  const p = item?.price ?? item?.unit_price ?? item?.base_price
  return typeof p === 'number' ? p : 0
}

export function itemQty(item) {
  const q = item?.quantity
  return typeof q === 'number' && q > 0 ? q : 1
}

export function itemImage(item) {
  return (
    item?.image_url ||
    item?.image ||
    item?.images?.[0]?.processed_url ||
    item?.images?.[0]?.original_url ||
    null
  )
}

export function itemCategory(item) {
  return item?.category || ''
}

export function itemDescription(item) {
  return item?.description || item?.short_description || item?.metadata?.description || ''
}

// La regla del carrito (clave canónica, instancia única y normalización)
// vive en la librería compartida `y-librerías/4-Carrito`. Se re-exporta aquí
// para que la UI del storefront y los consumidores históricos la importen
// desde el mismo lugar sin duplicar la implementación.
export {
  itemKey,
  isSingleInstance,
  normalizeCart,
} from '../../../../../y-librerías/4-Carrito/cart.storage'

export function money(value, currency = 'S/') {
  const n = typeof value === 'number' && Number.isFinite(value) ? value : 0
  return `${currency} ${n.toFixed(2)}`
}

/** Tamaño de archivo legible, para mostrar el comprobante de pago cargado. */
export function formatBytes(bytes) {
  const n = Number(bytes)
  if (!Number.isFinite(n) || n <= 0) return '0 KB'
  if (n < 1024) return `${n} B`
  if (n < 1024 * 1024) return `${(n / 1024).toFixed(0)} KB`
  return `${(n / (1024 * 1024)).toFixed(1)} MB`
}
