import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import path from 'path'

export default defineConfig({
  plugins: [react(), tailwindcss()],
  resolve: {
    alias: {
      '@': path.resolve(__dirname, './src'),
      // La librería compartida del carrito vive fuera de este root y debe usar
      // la MISMA copia de React que la app (evita hooks nulos por doble React).
      react: path.resolve(__dirname, './node_modules/react'),
      'react-dom': path.resolve(__dirname, './node_modules/react-dom'),
    },
    dedupe: ['react', 'react-dom'],
    // Dep local @qawaylab/pago (file:) crea symlink: resolver desde node_modules
    preserveSymlinks: true,
  },
  server: {
    port: 9600,
  },
  preview: {
    port: 9600,
  },
})
