import type { Course } from '@/lib/types'
import { supabase } from '@/lib/supabase'
import { addToCart as addCartItem } from '../../../../y-librerías/4-Carrito/addToCart'
import type { CartItem } from '../../../../y-librerías/4-Carrito/cart.types'

// El tipo canónico vive en la librería compartida del carrito.
export type { CartItem } from '../../../../y-librerías/4-Carrito/cart.types'

/**
 * Resuelve el ID del producto comercial correspondiente al curso en el
 * Supabase Central usando el cliente unificado (JWT del usuario + RLS).
 */
export async function resolveCommercialProduct(course: Course): Promise<{ productId: string; price: number }> {
  try {
    const { data, error } = await supabase
      .from('products')
      .select('id, price')
      .eq('course_id', course.id)
      .maybeSingle()

    if (error) throw error

    if (data?.id) {
      return {
        productId: data.id,
        price: Number(data.price ?? course.price ?? 0),
      }
    }
  } catch (err) {
    console.warn('[commerceBridge] Error resolviendo producto comercial:', err)
  }

  // Fallback seguro: si el curso aún no tiene producto comercial, se usa el
  // propio curso como referencia y su precio publicado.
  return {
    productId: course.id,
    price: Number(course.price || 0),
  }
}

/**
 * Agrega el curso al carrito central unificado con shape canónico commerce v1
 * y regla de instancia única (quantity: 1).
 *
 * La persistencia y la normalización las decide `y-librerías/4-Carrito`;
 * Academy solo aporta la metadata comercial del curso.
 */
export async function addCourseToCart(course: Course, studentId?: string | null): Promise<CartItem> {
  const { productId, price } = await resolveCommercialProduct(course)

  const cartItem: CartItem = {
    product_id: productId,
    title: course.title,
    unit_price: price,
    quantity: 1,
    product_type: 'course',
    image_url: course.image_url || null,
    metadata: {
      course_id: course.id,
      course_slug: course.slug,
      student_id: studentId || null,
    },
  }

  addCartItem(cartItem, {
    // El mismo curso puede resolverse con otro `product_id` si el producto
    // comercial se crea después; `course_id` evita duplicarlo.
    match: (existing, incoming) =>
      existing.product_id === incoming.product_id ||
      (Boolean(existing.metadata?.course_id) &&
        existing.metadata?.course_id === incoming.metadata?.course_id),
  })

  return cartItem
}

/**
 * Verifica si el usuario tiene acceso al curso mediante una suscripción activa
 * en el Supabase Central (Commerce) mediante la función RPC
 * check_user_course_access.
 *
 * Un fallo de red/HTTP se propaga como error: el llamador decide si muestra un
 * estado desconocido o reintenta, en lugar de asumir "sin acceso".
 */
export async function checkUserSubscriptionAccess(userId: string, courseId: string): Promise<boolean> {
  if (!userId || !courseId) return false

  const { data, error } = await supabase.rpc('check_user_course_access', {
    p_user_id: userId,
    p_course_id: courseId,
  })

  if (error) {
    throw new Error(`No se pudo verificar la suscripción: ${error.message}`)
  }

  return Boolean(data)
}
