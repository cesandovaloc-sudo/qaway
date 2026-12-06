# Qaway Remotion Engine (`5-remotion-engine`)

Motor programático reutilizable de Motion Graphics (`1080×1920`, `30 FPS`, MP4 H.264) para Qaway Lab.

## Estructura
- `src/theme/qawayTheme.ts`: Identidad visual permanente (azul marino oscuro, cuadrícula sutil, azul acero, blanco y grises).
- `src/components/`: Biblioteca reutilizable (`ComparisonSplit`, `DashboardPanel`, `KpiCards`, `ConversionFunnel`, `ProcessDiagram`, `Charts`, `DataTable`, `VennDiagram`, `ProgressList`, `ProgressIndicator`, `SubtitleOverlay`, `OfficialAvatar`, `CanvasFrame`).
- `src/compositions/QawayVideoComposition.tsx`: Compositor maestro por escenas + pista de audio ElevenLabs/voz + SFX opcional.
- `src/data/videos/`: Configuraciones JSON (`metricas-vs-kpi.json`, `como-funciona-crm.json`, `automatizar-proceso-administrativo.json`).

## Uso local
1. Instalar dependencias (una sola vez):
   ```bash
   npm install
   ```
2. Abrir interfaz visual / timeline de Remotion Studio:
   ```bash
   npm run studio
   ```
3. Renderizar a MP4 H.264:
   ```bash
   npm run render:metricas
   npm run render:crm
   npm run render:proceso
   ```
4. Agregar locución (ElevenLabs o voz propia) y avatar oficial:
   - Coloca el `.mp3` en `public/audio/mi-locucion.mp3` y agrega `"audio": "mi-locucion.mp3"` en el JSON del video.
   - Coloca el avatar oficial en `public/avatar/qaway-avatar.png` y agrega `"avatarFile": "qaway-avatar.png"` en el JSON del video.
