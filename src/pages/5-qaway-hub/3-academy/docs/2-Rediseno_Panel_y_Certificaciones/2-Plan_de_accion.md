# 2. Plan de Acción — Panel Inicio, Perfil y Certificaciones

1. **Panel `Inicio` (`src/pages/student/Panel.tsx`):**
   - Convertir `Tu próxima meta` a diseño de 2 columnas (gráfico circular SVG de `80×80px` a la izquierda + título, conteo y párrafo a la derecha).
   - Agregar gráfico horizontal `Distribución por especialidad` en `Rutas recomendadas` con textos `#19283b` / `#0066ff`, top 3 especialidades con barras `h-3.5` y 4.ª fila difuminada con enlace a `/academy/app/panel/rutas`.

2. **Perfil institucional (`AuthContext.tsx` y `UserMenu.tsx`):**
   - Priorizar `centralUser.full_name` y `centralUser.avatar_url` en `AuthContext.tsx`.
   - Actualizar `UserMenu.tsx` con el diseño y comportamiento exacto de `4-gestor_proyectos/src/components/Topbar.tsx` (foto circular con fallback a iniciales, nombre completo, rol `Admin plataforma` y menú desplegable consistente).

3. **Módulo `Certificaciones` (`src/pages/student/Certificates.tsx`):**
   - Corregir el enlace `Explorar Cursos` para que apunte a `/academy/app/panel/explorar` (dentro del panel).
   - Rediseñar la vista con layout de 2 columnas (`Banner + Tabs + Lista` a la izquierda; `KPIs + Verificador de código` a la derecha) usando tokens GP (`#0066ff`, `#19283b`, Slate).

4. **Datos temporales de revisión + registro de deuda técnica:**
   - Insertar en Supabase (`acad_progress` y `acad_certificates`) registros de prueba para `e478979a-2c16-49a7-892c-4208b95b4031` y documentar explícitamente su limpieza posterior y cualquier dato/recurso estático en `Inicio`.
