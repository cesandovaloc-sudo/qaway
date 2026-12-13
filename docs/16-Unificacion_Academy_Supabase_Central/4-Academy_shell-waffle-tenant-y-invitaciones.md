# Academy — shell unificado, waffle, selector de tenant e invitaciones

**Fecha:** 2026-12-13  
**Aplicación:** `src/pages/5-qaway-hub/3-academy`  
**Estado:** implementación inicial validada por compilación; validación visual y de datos en entorno autenticado pendiente.

## 1. Corrección del diagnóstico

Se corrigió una afirmación anterior: que Academy ya tenía un selector de tenant visible y operativo. El repositorio contenía piezas de esa funcionalidad, pero su existencia no demostraba que estuviera montada, visible en la cuenta real ni que filtrara todos los módulos.

La implementación actual debe entenderse así:

- Academy usa un shell compartido para estudiante, docente y administración.
- El administrador de plataforma se identifica mediante `isSuperAdmin`, no solo por `profile.role`.
- El waffle y el selector se montan en `PlatformAdminTopControls` dentro del header del shell.
- El selector no carga el catálogo al abrir la aplicación: busca bajo demanda.
- El cambio de tenant persiste en `sessionStorage` bajo `qaway.scopedTenant` y emite `qaway:tenant-changed`.
- La selección del tenant no prueba por sí sola que cada consulta de Academy aplique `tenant_id`; los servicios deben auditarse por módulo.

## 2. Cambios ejecutados

### Pagos fuera de Academy

Por decisión de producto, Academy no administra pagos ni checkout. Los pagos de cursos se delegan al carrito central/web comercial conforme a la adenda vigente de carrito compartido. Se retiraron del árbol visible y de las rutas de Academy el módulo administrativo de pagos y el checkout interno.

El flujo de curso de pago usa únicamente `addCourseToCart()` y navega a `/carrito`. No se escribe `localStorage` manualmente ni se usa una clave propia. El servicio histórico `lib/services/payments.ts` y sus pantallas quedan dormidos, sin conexión al shell ni al flujo de compra de Academy.

### Perfil

Se eliminó `Panel Admin` de `UserMenu.tsx`. La administración ya no se inicia desde el perfil. El acceso se realiza desde los módulos visibles del sidebar, dentro del mismo shell.

### Navegación unificada

El administrador de plataforma ve, sin cambiar de interfaz:

- **APRENDIZAJE:** Inicio, Mis Cursos, Explorar Cursos, Rutas de Aprendizaje, Certificaciones y Recursos.
- **GESTIÓN:** Panel Docente, Cursos Docentes, Contenido, Alumnos, Tareas y Alumnos, Resumen, Gestión de Cursos, Estudiantes, Docentes, Categorías, Permisos y Pagos.

Los nombres visibles son funcionales y no necesariamente coinciden con los nombres internos de componentes. Cada entrada agregada fue contrastada con una ruta existente en `AcademyRoutes.tsx`.

### Waffle

Academy mantiene el componente de aplicaciones reutilizable del Hub/CRM, pero lo presenta desde controles propios de Academy, con el estilo visual del header académico. Debe verificarse en navegador que los destinos del catálogo no lleven a rutas obsoletas.

### Selector de tenant

El selector ahora es bajo demanda:

1. No consulta tenants durante el montaje inicial.
2. Solo consulta al abrir el selector y escribir al menos dos caracteres.
3. Aplica debounce de 300 ms.
4. Limita el resultado a 20 opciones.
5. Resuelve primero el id de `app_catalog` para el slug real `academia`.
6. Busca únicamente tenants con suscripción `active` o `trialing` para esa aplicación.
7. Busca por nombre o código de cliente.
8. Expone estados de carga, vacío, limpieza y error silencioso seguro.

Esto evita descargar miles de filas. La eficacia final depende de las políticas RLS y de que la relación `tenant_app_subscriptions → tenants` esté disponible en el esquema central.

## 3. Invitación de tenants: estado real

La ruta de administración de Academy contiene invitación de usuarios docentes desde `pages/admin/Teachers.tsx`, usando la función `invite-user`. Eso no equivale a tener listo el alta de un **nuevo tenant**.

El alta de tenant y asignación inicial de aplicaciones existe en módulos centrales del Hub (`NewTenantModal`, onboarding y suscripciones), pero todavía debe probarse con una sesión real de administrador de plataforma y con el slug `academia`. Por tanto, no se declara completado el requisito “invitar tenant para arrancar” hasta verificar:

- creación del tenant;
- suscripción de `tenant_app_subscriptions` para Academy;
- membresía inicial en `tenant_memberships`;
- rol inicial en `user_app_roles`, si corresponde;
- envío y aceptación de la invitación;
- acceso posterior a `/academy/app/acceder`;
- aislamiento de datos al cambiar de tenant.

## 4. Riesgos e inconsistencias encontradas

- La clave compartida `qaway.scopedTenant` no garantiza que todas las consultas consuman el contexto.
- Existen variantes históricas de eventos de cambio de tenant; Academy usa `qaway:tenant-changed`.
- El waffle reutilizado contiene rutas heredadas que deben verificarse en navegador.
- El selector requiere que RLS permita leer exclusivamente las suscripciones/tenants autorizados; no debe reemplazarse por una lectura global de `tenants`.
- La búsqueda relacional debe comprobarse contra el esquema remoto porque el typecheck no valida relaciones PostgREST ni políticas RLS.

## 5. Evidencia de esta iteración

- `npm run typecheck` ejecutado correctamente.
- No quedan referencias a `Panel Admin` dentro de Academy.
- Las rutas del sidebar se contrastaron con `AcademyRoutes.tsx`.
- La validación visual, navegación real, cambio de tenant, búsqueda autorizada y flujo completo de invitación requieren ejecución en navegador con una cuenta autorizada; no se deben inferir desde el código.

## 6. Siguiente orden operativo

1. Levantar el web y abrir Academy con una cuenta de plataforma.
2. Verificar header, waffle, cierre por Escape/click externo y destinos.
3. Abrir selector, comprobar que no consulta antes de usarlo.
4. Buscar un tenant autorizado y uno no autorizado.
5. Cambiar tenant y comprobar invalidación/refresco de datos.
6. Recorrer cada módulo del sidebar.
7. Ejecutar alta/invitación de tenant desde Hub y repetir el acceso en Academy.
8. Auditar consultas por módulo y RLS antes de declarar aislamiento completo.

## 7. Saneamiento y revisión ejecutados

- Inventario de Academy ejecutado con `qaway-app-bootstrap`; la aplicación es dual y tiene entrada web propia.
- `npm run typecheck` ✅
- `git diff --check` ✅
- Revisión de consultas y migraciones Academy ejecutada con las reglas de `supabase-postgres-best-practices`.
- Se corrigió el filtro del selector para usar únicamente `status = 'active'`, que es el estado permitido por el esquema actual de `tenant_app_subscriptions`.
- Se eliminó la entrada duplicada de Gestor de Proyectos del waffle; se conserva el destino canónico `/gestor_proyectos`.
- Se corrigió el adaptador de carrito para mantener el cliente Supabase disponible para la verificación de acceso por suscripción, sin reintroducir pagos ni checkout en Academy.
- La revisión global de `npm run lint` sigue bloqueada por dos errores preexistentes fuera de Academy:
  - `src/pages/11-Proyectos/.../main.tsx`: elementos JSX adyacentes.
  - `src/shared/profiles/service.ts`: declaración duplicada de `UserPreferences`.

### Hallazgo SQL pendiente de revisión operativa

La migración `20261211150000_academy_multitenant_schema_helpers.sql` registra `academia` y funciones multi-tenant, pero su encabezado aún dice “BORRADOR — no ejecutar directamente”. Aunque el pie indica ejecución validada, debe regularizarse el estado documental/migratorio antes de aplicar nuevos cambios remotos. No se ejecutó SQL remoto desde esta iteración.
