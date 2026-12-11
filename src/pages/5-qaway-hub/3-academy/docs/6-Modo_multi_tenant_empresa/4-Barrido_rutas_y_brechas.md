# 4. Barrido de rutas, pantallas y brechas de cierre

**Fecha:** 2026-12-11  
**Aplicación:** Academy (`3-academy`)  
**Objetivo:** verificar que el ingreso por tenant permita administrar docentes, cursos y estudiantes sin contaminación entre empresas.

## Resultado ejecutivo

El barrido confirma que la aplicación tiene una base visual y de navegación avanzada, pero **todavía no debe declararse cerrada** para operación multi-tenant empresarial.

La brecha más importante es funcional: la pantalla de docentes ofrece `Nuevo Docente`, pero invoca el RPC `admin_create_teacher`, que no existe en el proyecto Supabase inspeccionado. Por tanto, el alta de docentes no está operativa.

También se detectó que varias pantallas administrativas consultan tablas globales sin filtrar tenant y que el cambio de rol actualiza `acad_profiles.role`, cuando la pertenencia y el rol empresarial deben vivir en `tenant_memberships`.

## Inventario de rutas recorrido

### Acceso público

| Ruta | Componente | Estado del barrido |
|---|---|---|
| `/cursos` | catálogo público | requiere confirmar catálogo global/tenant |
| `/cursos/:slug` | ficha pública | requiere confirmar slug dentro del tenant |
| `/verificar` | verificación de certificado | pública |
| `/verificar/:code` | verificación de certificado | pública |
| `/acceder` | redirección a login central | correcta como entrada Hub |
| `/registro` | redirección a registro central | correcta como entrada Hub |
| `/recuperar` | redirección a login central | correcta como entrada Hub |
| `/checkout` | checkout | requiere trazabilidad tenant del curso |
| `/cursos/:slug/leccion/:lessonId` | lección pública | preservada V1 |

### Estudiante

| Ruta | Componente | Estado del barrido |
|---|---|---|
| `/panel` | dashboard del estudiante | requiere tenant efectivo |
| `/panel/cursos` | cursos inscritos | servicio parcialmente tenant-aware |
| `/panel/cursos/:slug` | hub del curso | requiere tenant efectivo |
| `/panel/cursos/:slug/leccion-v2/:lessonId` | reproductor V2 | preservado; requiere prueba tenant |
| `/panel/explorar` | exploración | requiere catálogo tenant/global explícito |
| `/panel/explorar/:slug` | detalle | requiere tenant efectivo |
| `/panel/rutas` | rutas de aprendizaje | servicio pendiente de tenant |
| `/panel/recursos` | recursos | servicio pendiente de tenant |
| `/panel/certificados` | certificados | parcialmente tenant-aware |
| `/panel/configuracion` | configuración | perfil central; no debe cambiar rol empresarial |
| `/panel/compras` | compras | pendiente de tenant en pagos/órdenes |

### Docente

| Ruta | Componente | Estado del barrido |
|---|---|---|
| `/docente` | dashboard docente | consulta directa pendiente de tenant |
| `/docente/cursos` | cursos del docente | debe limitarse a cursos del tenant |
| `/docente/cursos/nuevo` | alta de curso | debe derivar tenant y no aceptar tenant arbitrario |
| `/docente/cursos/:slug` | gestión de curso | debe validar tenant y autoría |
| `/docente/contenido` | contenidos | consultas directas pendientes de tenant |
| `/docente/alumnos` | estudiantes del docente | consultas directas pendientes de tenant |
| `/docente/tareas` | revisión de tareas | consultas directas pendientes de tenant |

### Administración empresarial

| Ruta | Componente | Estado del barrido |
|---|---|---|
| `/admin` | dashboard administrativo | actualmente agrega datos globales |
| `/admin/alumnos` | estudiantes | actualmente carga perfiles globales |
| `/admin/docentes` | docentes | actualmente carga perfiles globales |
| `/admin/cursos` | cursos | actualmente carga cursos globales |
| `/admin/cursos/nuevo` | creación de curso | requiere tenant derivado |
| `/admin/cursos/:slug/editar` | edición de curso | requiere tenant derivado |
| `/admin/pagos` | pagos | pendiente de tenant uniforme |
| `/admin/permisos` | permisos | debe distinguir plataforma de empresa |
| `/admin/categorias` | categorías | servicio parcialmente tenant-aware |

## Hallazgos críticos

### A. Alta de docentes no operativa

`src/pages/5-qaway-hub/3-academy/src/pages/admin/Teachers.tsx` llama:

```ts
supabase.rpc('admin_create_teacher', ...)
```

La función no aparece en `information_schema.routines` del proyecto Supabase inspeccionado. El botón existe visualmente, pero el flujo falla al crear docentes.

### B. El rol empresarial se modifica en la tabla equivocada

La misma pantalla actualiza:

```ts
supabase.from('acad_profiles').update({ role: newRole })
```

Para multi-tenant estricto, el rol de una persona dentro de una empresa debe actualizar `tenant_memberships.role`, conservando separado el perfil global de Academy.

### C. Pantallas administrativas globales

`admin/Dashboard.tsx`, `admin/Students.tsx`, `admin/Teachers.tsx` y `admin/Courses.tsx` no consumen el tenant activo ni filtran mediante una relación tenant segura. Aunque RLS reduce parte del resultado, la UI no expresa correctamente el contexto y no está lista para plataforma/empresa con el mismo shell.

### D. Shell de administración basado en perfil global

`AdminLayout.tsx` permite `profile.role === 'admin'` o `support`. Todavía no resuelve el rol efectivo desde `tenant_memberships` para permitir que un administrador empresarial entre en `/admin` sin convertirse en administrador global.

### E. Servicios restantes sin propagación uniforme

Quedan por revisar y adaptar `payments`, `activity`, `progress`, `resources`, `tasks`, `quizzes`, `notifications`, `savedPaths`, `lessons` y `transcript`, además de las consultas directas dentro de las páginas docente y administrativa.

## Lista de implementación pendiente

1. Crear un flujo seguro de invitación/alta de docente para el tenant activo.
2. Crear o adaptar RPC seguro para asignar `tenant_memberships.role` sin confiar en el tenant enviado por el navegador.
3. Resolver el rol efectivo de plataforma frente a empresa en `AuthContext`, layouts y permisos.
4. Aplicar el tenant efectivo a dashboard, docentes, estudiantes, cursos, pagos, categorías y permisos.
5. Derivar el tenant desde el curso en altas de cursos, módulos, lecciones, recursos, quizzes y tareas.
6. Revisar pagos, progreso, actividad, notificaciones y almacenamiento.
7. Ejecutar pruebas negativas reales Tenant A → Tenant B con sesiones autenticadas.
8. Medir las consultas de listados tenant con `EXPLAIN (ANALYZE, BUFFERS)` y documentar filas, buffers y plan.
9. Repetir typechecks y realizar commit total únicamente cuando los flujos estén operativos.

## Alcance visual

No se propone rediseñar la interfaz. El barrido trata el diseño actual como aprobado y se limita a corregir contexto, permisos, datos, rutas iniciales y estados de operación.
