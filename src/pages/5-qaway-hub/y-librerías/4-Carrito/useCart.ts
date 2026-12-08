import { useCallback, useEffect, useState } from 'react'
import type { CartItem } from './cart.types'
import {
  isSingleInstance,
  persistCart,
  readCart,
  subscribeToCart,
} from './cart.storage'

function sameCart(a: CartItem[], b: CartItem[]): boolean {
  if (a.length !== b.length) return false
  try {
    return JSON.stringify(a) === JSON.stringify(b)
  } catch {
    return false
  }
}

/**
 * Hook único del carrito central. Mantiene el estado en memoria, persiste
 * cambios y escucha escrituras externas (otra app o pestaña) sin bucles.
 */
export function useCart() {
  const [items, setItems] = useState<CartItem[]>(readCart)

  // Persistencia silenciosa: no notifica para no re-alimentar la suscripción.
  useEffect(() => {
    persistCart(items)
  }, [items])

  // Cambios externos: `addToCart()` de otra app o el evento `storage`.
  useEffect(
    () =>
      subscribeToCart(() => {
        setItems((prev) => {
          const next = readCart()
          return sameCart(prev, next) ? prev : next
        })
      }),
    [],
  )

  const add = useCallback((item: CartItem) => {
    setItems((prev) => {
      const incomingIsSingle = isSingleInstance(item)
      const quantity = incomingIsSingle ? 1 : item.quantity
      const existing = prev.find((i) => i.product_id === item.product_id)

      if (existing) {
        return prev.map((i) =>
          i.product_id === item.product_id
            ? {
                ...i,
                quantity:
                  isSingleInstance(i) || incomingIsSingle
                    ? 1
                    : i.quantity + quantity,
              }
            : i,
        )
      }
      return [...prev, { ...item, quantity }]
    })
  }, [])

  const updateQuantity = useCallback((productId: string, quantity: number) => {
    setItems((prev) =>
      quantity <= 0
        ? prev.filter((i) => i.product_id !== productId)
        : prev.map((i) =>
            i.product_id === productId
              ? { ...i, quantity: isSingleInstance(i) ? 1 : quantity }
              : i,
          ),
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
