import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import path from 'path'
// Capturador de Previews: endpoints locales SOLO en desarrollo. El plugin usa
// `apply: 'serve'` y carga Puppeteer + Sharp en runtime; nunca entra en `build`
// ni en `dist/`.
import { qawayCapturadorDevPlugin } from './src/pages/5-qaway-hub/y-herramientas-publicas/3.1-app_capturador/server/viteCapturadorPlugin.mjs'

export default defineConfig({
  plugins: [react(), tailwindcss(), qawayCapturadorDevPlugin()],
  test: {
    environment: 'jsdom',
    include: ['src/**/*.test.{ts,tsx}'],
    // El submódulo 8-inventario es un proyecto standalone con su propio
    // vitest.config, node_modules y paquete file: @qawaylab/pago: se valida con su
    // propio `npm test`. El runner raíz NO debe absorber sus tests.
    // El glob de Vitest puede atravesar dependencias instaladas dentro de
    // módulos standalone. Ningún test ubicado bajo node_modules forma parte
    // del runner raíz.
    exclude: [
      '**/node_modules/**',
      '**/dist/**',
      'src/pages/5-qaway-hub/8-inventario/**',
      // Gestor de Proyectos mantiene package/configuración y dependencias
      // propias; su suite se ejecuta desde su directorio standalone.
      'src/pages/5-qaway-hub/4-gestor_proyectos/**',
      'src/pages/5-qaway-hub/z-gestor-proyectos-eliminar/**',
    ],
    setupFiles: ['./src/test/setup.ts'],
    globals: true,
  },
  resolve: {
    alias: [
      {
        find: /^@\/(.*)/,
        replacement: '$1',
        async customResolver(source, importer, options) {
          if (importer && importer.replace(/\\/g, '/').includes('3-academy')) {
            const target = path.resolve(__dirname, 'src/pages/5-qaway-hub/3-academy/src', source)
            return this.resolve(target, importer, { skipSelf: true, ...options })
          }
          if (importer && importer.replace(/\\/g, '/').includes('8-inventario')) {
            const target = path.resolve(__dirname, 'src/pages/5-qaway-hub/8-inventario/src', source)
            return this.resolve(target, importer, { skipSelf: true, ...options })
          }
          if (importer && importer.replace(/\\/g, '/').includes('z-gestor-proyectos-eliminar')) {
            const target = path.resolve(__dirname, 'src/pages/5-qaway-hub/z-gestor-proyectos-eliminar/src', source)
            return this.resolve(target, importer, { skipSelf: true, ...options })
          }
          const mainTarget = path.resolve(__dirname, 'src', source)
          return this.resolve(mainTarget, importer, { skipSelf: true, ...options })
        },
      },
      { find: 'react', replacement: path.resolve(__dirname, './node_modules/react') },
      { find: 'react-dom', replacement: path.resolve(__dirname, './node_modules/react-dom') },
    ],
    dedupe: ['react', 'react-dom', 'react-router-dom', 'react-router'],
  },
  build: {
    // Limpia dist/ en cada build: con `false` se acumulaban bundles antiguos
    // con hash y quedaba un index.html apuntando a artefactos obsoletos.
    // Seguro: todo lo no generado por Vite vive en public/ y se recopia.
    emptyOutDir: true,
    rollupOptions: {
      output: {
        // manualChunks removido — estándar v3 #25: "No usar manualChunks por costumbre"
      },
    },
  },
  server: {
    port: process.env.PORT ? Number(process.env.PORT) : 4100,
    host: true,
    strictPort: true,
    // Qaway Visual Docs: puente SOLO de desarrollo hacia el motor local
    // (scripts/visual-docs/server.py, 127.0.0.1:4321). No existe en `build`:
    // sin motor encendido la interfaz reporta "motor no conectado".
    proxy: {
      '/__local/visual-docs': {
        target: 'http://127.0.0.1:4321',
        changeOrigin: false,
        rewrite: (path) => path.replace(/^\/__local\/visual-docs/, ''),
      },
    },
    watch: {
      usePolling: true,
      interval: 1000,
      ignored: ['**/tsconfig.node.json', '**/.git/**'],
    },
  },
})
