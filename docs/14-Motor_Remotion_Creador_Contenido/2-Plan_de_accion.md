# Plan de Acción — Motor Remotion + Prueba de Vista y Flujo en Maqueta

Fecha: 2026-12-04  
Alcance: `8-Creador de Contenido/` + `AppRouter.jsx` + enlace visible en Hub.

## Etapa 0 — Commit base y documentación (Actual)
- [x] Commit global del estado previo (`cbfaa5f3`).
- [x] Documentar diagnóstico y plan en `docs/14-Motor_Remotion_Creador_Contenido/`.

## Etapa 1 — Prueba visual + Ruta real + Secuencia lógica (Validación de UI antes del motor)
Objetivo: demostrar en vivo dentro de `1-qawaylab-web` que se conserva 100% el estilo de la maqueta `qaway-creative-studio-react`, con ruta accesible y navegación secuencial completa.

1. **Montar `1-creative-studio/` dentro de `1-qawaylab-web`:**
   - Copiar `qaway-creative-studio-react/src/` hacia `8-Creador de Contenido/1-creative-studio/` (sin tocar la carpeta en ejecución `:4101`).
   - Encapsular todo el CSS bajo `.qcs-v1` (`creative-studio-scoped.css`, cero fugas globales).
   - Montar la ruta `/hub/creative-studio` con `lazy()` en `src/router/AppRouter.jsx` (manteniendo `/hub/creador-contenido` en `2-creador-modular` intacto) y asegurar acceso directo desde el menú/tarjetas del Hub y un botón de enlace cruzado.
2. **Crear vista nueva de prueba con el MISMO estilo de la maqueta (`Motor MP4` / `Remotion`):**
   - Agregar la vista **Motor MP4 (Remotion)** en el sidebar y topbar/flujo de `1-creative-studio/` usando exactamente los mismos tokens y clases (`.panel`, `.setup-panel`, `.step-tabs`, `.objective-option`, `.generate-btn`, `.secondary-btn`, `.scene-card`, `.deliverable`).
   - Implementar una secuencia guiada de **4 pasos reales con botones de avance/retroceso ("Siguiente paso →", "← Paso anterior")**:
     - **Paso 1 · Guion y JSON:** pegado/edición de guion o carga de plantilla (*Métricas vs KPI*) + botón *Convertir a escenas JSON →*.
     - **Paso 2 · Biblioteca y Escenas:** selección de componentes reutilizables (*Dashboard*, *Tarjetas KPI*, *Comparación*, *Embudo*, *Proceso*) por escena + botón *Continuar a Locución →*.
     - **Paso 3 · Audio ElevenLabs y Sync:** carga/selección de `.mp3` externo, duración por escena y subtítulos + botón *Ir a Preview y Render →*.
     - **Paso 4 · Preview 1080×1920 y Exportación:** vista previa vertical `9:16` con identidad Qaway Lab (azul marino + cuadrícula sutil) + comandos/botón de render MP4 y descarga.

## Etapa 2 — Motor Remotion (`5-remotion-engine/`) y 3 Videos Base (tras aprobar prueba UI)
1. Inicializar `8-Creador de Contenido/5-remotion-engine/` con Remotion + React (`1080×1920`, 30 FPS, H.264).
2. Construir identidad visual permanente (azul marino oscuro, cuadrícula técnica sutil, azul acero, blanco/grises, avatar oficial) y biblioteca inicial de componentes parametrizables.
3. Producir y validar los 3 videos base:
   - Video 1: **Métricas vs KPI**
   - Video 2: **Cómo funciona un CRM**
   - Video 3: **Cómo automatizar un proceso administrativo**
4. Conectar `@remotion/player` en `1-creative-studio/` para previsualización real en navegador.
