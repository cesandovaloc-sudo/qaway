# Diagnóstico — Motor Remotion y Estudio de Contenido (`8-Creador de Contenido`)

Fecha: 2026-12-04  
Commit base: `cbfaa5f3` (`main-web`)  
Alcance: App específica (`src/pages/5-qaway-hub/8-Creador de Contenido/` y ruta `/hub/creador-contenido` en `src/router/AppRouter.jsx`). No altera BD compartida ni otras apps del Hub.

## 1. Inventario actual en `8-Creador de Contenido/`

1. **`qaway-creative-studio-react/` (maqueta visual en puerto `4101`)**
   - UI completa de estudio audiovisual en React 19 + `lucide-react`:
     - Topbar + Sidebar con 10 secciones (`Producción`, `Inicio`, `Proyectos`, `Planificación`, `Calendario`, `Biblioteca`, `Marca`, `Agentes y Skills`, `Integraciones`, `Analítica`).
     - Workspace de 3 columnas en `Producción` (Configuración + Preview + Storyboard + Agentes/Entregables).
     - Paleta y tokens propios: fondo `#101113`, paneles `#17191c` / `#1d2024`, bordes `#2a2d32`, acento `#e32636` / `#ff3948`, verde `#42c887`, radios `13px`.
   - **Brechas actuales:**
     - No está montada en `1-qawaylab-web` (`AppRouter.jsx`).
     - Sus estilos (`src/styles.css`) tienen selectores globales (`:root`, `body`, `button`, `*`) que deben encapsularse bajo prefijo raíz (`.qcs-v1`) antes de integrarse al Hub.
     - Varias secciones (`Proyectos`, `Planificación`, `Marca`, `Agentes y Skills`, `Analítica`) son placeholders estáticos sin secuencia operativa ni botones de avance entre pasos.

2. **`2-creador-modular/` (`/hub/creador-contenido`)**
   - Lógica multi-tenant (`RadarIdeas`, `ScriptStudio`, `MatrixDistribution`, `ContentCalendar`, `AssetStudio`, `ExecutiveDashboard`).
   - `ScriptStudio.tsx` ya estructura guiones en *Hook 0–3s*, *Puente retención 3–15s*, *Cuerpo*, *CTA* y calcula duración estimada por palabras.
   - Persiste únicamente en `localStorage`; no genera JSON de escenas ni renderiza video/audio.

3. **`3-marketing-studio/` (`/hub/marketing`)**
   - Sincroniza `company_profiles` en Supabase (ADN de marca, Buyer Personas, canales POEM).

4. **`4-referencias/`**
   - Documentación de flujo y material visual de referencia.

5. **Remotion**
   - No está instalado todavía en ningún `package.json` del repositorio.

## 2. Problema a resolver

- Evitar generar videos desde cero con IA generativa (alto costo de tokens e inconsistencia visual).
- Centralizar la producción de videos educativos tipo *«Métricas vs KPI»* con un motor programático **Remotion + React** (`1080×1920`, MP4 H.264, 30 FPS) alimentado por JSON de escenas + locución `.mp3` externa (ElevenLabs).
- Garantizar antes de construir todo el motor:
  1. Rutas de acceso reales y visibles dentro del Hub (sin URLs ocultas).
  2. Respeto estricto al diseño visual de la maqueta (`qaway-creative-studio-react`) sin estilos arbitrarios.
  3. Flujo lógico secuencial con botones reales que indiquen qué sigue en cada etapa.
