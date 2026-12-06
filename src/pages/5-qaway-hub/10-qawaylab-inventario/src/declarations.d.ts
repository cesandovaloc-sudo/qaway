declare module '*.jsx' {
  import type { ComponentType } from 'react'
  const Component: ComponentType<Record<string, unknown>>
  export default Component
}

declare module '../../../imagen-diseño/*' {
  import type { ComponentType } from 'react'
  const Component: ComponentType<Record<string, unknown>>
  export default Component
}

declare module '*14-Librerías/services/imageOptimization' {
  export function optimizarProducto(...args: unknown[]): Promise<{ blob?: Blob; [key: string]: unknown }>
  export function optimizeImageFile(file: File, options?: Record<string, unknown>): Promise<File>
  export const optimizeImage: (...args: unknown[]) => Promise<unknown>
}
