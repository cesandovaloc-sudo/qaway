# 1. Plan de Validación E2E Completa por Inventario (`playwright-cli`)

**Fecha:** 2026-12-13  
**Skill utilizada:** `playwright-cli` (`open`, `snapshot`, `click`, `fill`, `select`, `console`, `network`, `screenshot`)  
**Entorno:** `http://localhost:4100` (navegador real Chromium, 3 roles reales dentro del tenant: **Admin/Tenant**, **Docente**, **Estudiante**)  
**Evidencias:** `src/pages/5-qaway-hub/3-academy/docs/9-Validacion_E2E_Playwright_y_Tenant/evidencias/`

---

## Principio de Cobertura Total (100% por Inventario)
- **No se valida solo una pantalla ni solo creación de docente:** el tenant de prueba se opera de punta a punta en **toda la app**, probando **cada página, sub-panel, pestaña, modal, formulario, botón, filtro, buscador, paginación y estado vacío** en los 3 roles.
- Cada paso se valida con `snapshot`, `console error` (`0` errores), red sin `4xx/5xx` inesperados y captura en `evidencias/`.

---

## Bloque A — Modo Admin / Empresa (Tenant activo en toda la app)

1. **Hub Global (`/hub/panel`):**
   - Crear/activar tenant de prueba con suscripción `active` a `academia`.
2. **Header global (`PlatformAdminTopControls`):**
   - Probar Waffle (`Apps`), selector `Qaway Lab (Global)` → buscar y activar **Tenant de prueba**, verificar recarga de datos e invalidación de caché.
3. **`ADMINISTRACIÓN`:**
   - `Resumen` (`/academy/app/admin`): 5 KPIs, filtro de periodo (`AcademySelect`), gráficas `recharts`, tabla `Organizaciones`, `Actividad reciente` y los 6 botones de `Accesos rápidos`.
   - `Gestión de Cursos` (`/academy/app/admin/cursos`): 5 KPIs, pills de estado, buscador, filtro categoría (`AcademySelect`), `Exportar` CSV, `+ Nuevo curso`, paginación y acciones (`Vista previa`, `Editar`).
4. **`Configuración` (`/academy/app/panel/configuracion`) — todas las pestañas y botones:**
   - `Mi perfil`: campos bloqueados por defecto → botón `Editar` → modificar campo + `Cancelar` / `Guardar cambios` + dropzone avatar WebP.
   - `Notificaciones`: botón `Editar` + toggles.
   - `Preferencias`: botón `Editar` + `AcademySelect` idioma/zona horaria.
   - `Seguridad`: `UpdatePasswordCard`.
   - `Integraciones`: render y controles.
   - `Administración → Estudiantes`: listado filtrado al tenant, buscador, cambio de rol (`core_tenant_memberships`, antes vista `tenant_memberships`), modal `Asignar curso` (`acad_admin_enroll_student`).
   - `Administración → Docentes`: listado del tenant, `+ Nuevo Docente` (`invite-user`), cambio de rol, prueba negativa `belongs_to_other_tenant`.
   - `Administración → Categorías`: crear, editar y validar categoría en el tenant.
   - `Administración → Permisos`: matriz `acad_role_permissions` (toggle de permiso y persistencia).

---

## Bloque B — Modo Docente (Sesión real de Docente del Tenant)

1. **Aislamiento de rol y tenant:**
   - Iniciar sesión como el **Docente** creado en el tenant; confirmar que ve `DOCENCIA` + `APRENDIZAJE` (sin `ADMINISTRACIÓN`) y solo datos de su tenant.
2. **Todos los paneles y botones de `DOCENCIA`:**
   - `Panel Docente` (`/academy/app/docente`): 4 KPIs, filtro `AcademySelect`, toggle `Grid / Lista`, `Gestionar curso`, `Actividad reciente`, los 3 `Accesos rápidos` y `Actividades y tareas`.
   - `Cursos Docentes` (`/academy/app/docente/cursos`): banner, pills de estado, buscador, orden (`AcademySelect`), `Grid / Lista`, `+ Nuevo curso`, `Panel de contenido`, `Gestionar`, `Editar ficha`, `Vista previa`.
   - `Creación y Edición de Curso` (`CourseNew` → `CourseEdit` → `CourseManage`):
     - Pestaña `General y Precios` + pestaña `Currículo y Contenido`: crear módulo, crear lección con video YouTube, adjuntar recurso, crear tarea, crear quiz con preguntas, publicar curso y lección.
   - `Contenido` (`/academy/app/docente/contenido`): 6 KPIs, pills (`Todos`, `Con faltantes`, `Completos`), buscador, `AcademySelect`, expandir/colapsar árbol `Curso → Módulo → Lección`, CTA `Revisar contenido`.
   - `Alumnos` (`/academy/app/docente/alumnos`): 5 KPIs, pills, filtro curso (`AcademySelect`), buscador, `Exportar` CSV, paginación y modal `Ver detalle`.
   - `Tareas y entregas` (`/academy/app/docente/tareas`): 4 KPIs, pills, buscador, filtro curso, abrir modal `Revisar`, revisar adjunto/nota y calificar (`Aprobado` / `Corregir` / `Devuelta` + feedback).

---

## Bloque C — Modo Usuario / Estudiante (Sesión real de Estudiante del Tenant)

1. **Aislamiento de rol y tenant:**
   - Iniciar sesión como el **Estudiante** asignado al tenant; confirmar sidebar `MÓDULOS` + `Configuración` + `Mi progreso` (sin `DOCENCIA` ni `ADMINISTRACIÓN`).
2. **Todos los paneles de `APRENDIZAJE`:**
   - `Inicio` (`/academy/app/panel`): banner, 4 KPIs, `Continúa aprendiendo`, `Tu próxima meta`, rutas, novedades.
   - `Mis Cursos` (`/academy/app/panel/cursos`): pills, buscador, orden, `Grid / Lista`, ingreso al curso asignado.
   - `Explorar Cursos` (`/academy/app/panel/explorar`) y ficha `/explorar/:slug`: solo catálogo global + cursos de su tenant.
   - `Rutas de Aprendizaje` (`/academy/app/panel/rutas`): ver rutas y probar creación/edición de ruta personal.
   - `Recursos` (`/academy/app/panel/recursos`): filtros por tipo, buscador, vista tarjeta/lista, vista previa (sin `<iframe>`) y descarga.
   - `Configuración` (`/academy/app/panel/configuracion`): todas las pestañas personales (`Mi perfil`, `Notificaciones`, `Preferencias`, `Seguridad`, `Integraciones`), verificando que NO aparece `Administración`.
3. **Flujo completo de aprendizaje (`CourseHub` + `LessonV2`):**
   - Abrir curso → `LessonV2`: verificar reproductor YouTube sin spinner infinito, reproducir/pausar, cambiar pestaña/lección y recargar para confirmar persistencia real en `acad_progress`.
   - Abrir recurso de lección (sin `<iframe>`), enviar tarea (`acad_submissions`) y completar quiz (`acad_quiz_attempts`).
   - Tras aprobación docente (Bloque B) y 100% de avance, validar emisión en `Certificaciones` (`/academy/app/panel/certificados`) y verificación pública en `/academy/verificar/:code`.

---

## Bloque D — Responsive y Aislamiento Negativo

- Validar viewports `375x812` (móvil) y `768x1024` (tablet) en paneles clave: `0` desbordamiento horizontal (`scrollWidth <= innerWidth`).
- Confirmar que una sesión anónima o de otro tenant **no** puede leer ni acceder al curso privado del tenant de prueba.
- Registrar todo en `2-Resultados_y_evidencias.md` con capturas reales y lista de bugs encontrados (si aplica).
