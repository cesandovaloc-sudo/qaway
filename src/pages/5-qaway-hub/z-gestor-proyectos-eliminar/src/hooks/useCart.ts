import { useCallback, useState } from 'react'

export interface CartItem {
  product_id: string
  title: string
  unit_price: number
  quantity: number
  product_type: 'course' | 'digital' | 'service' | 'physical'
  image_url?: string | null
  metadata?: Record<string, unknown>
}

/**
 * Stub visual/local-only. Esta app (z-gestor-proyectos-eliminar) queda
 * desconectada del carrito real del Hub a propósito: no lee ni escribe
 * storage compartido, no importa librerías compartidas y no sincroniza con nada.
 */
export function useCart() {
  const [items, setItems] = useState<CartItem[]>([])

  const add = useCallback((item: CartItem) => {
    setItems((prev) => {
      const existing = prev.find((i) => i.product_id === item.product_id)
      if (existing) {
        return prev.map((i) =>
          i.product_id === item.product_id
            ? { ...i, quantity: i.quantity + Math.max(1, item.quantity || 1) }
            : i,
        )
      }
      return [...prev, { ...item, quantity: Math.max(1, item.quantity || 1) }]
    })
  }, [])

  const updateQuantity = useCallback((productId: string, quantity: number) => {
    setItems((prev) =>
      quantity <= 0
        ? prev.filter((i) => i.product_id !== productId)
        : prev.map((i) => (i.product_id === productId ? { ...i, quantity } : i)),
    )
  }, [])

  const remove = useCallback((productId: string) => {
    setItems((prev) => prev.filter((i) => i.product_id !== productId))
  }, [])

  const clear = useCallback(() => setItems([]), [])

  const count = items.reduce((sum, i) => sum + i.quantity, 0)
  const subtotal = items.reduce((sum, i) => sum + i.unit_price * i.quantity, 0)

  return { items, add, updateQuantity, remove, clear, count, subtotal }
}
