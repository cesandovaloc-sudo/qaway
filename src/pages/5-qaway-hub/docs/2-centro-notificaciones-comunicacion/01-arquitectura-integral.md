# Centro de Notificaciones — Arquitectura integral

> **Estado:** Documento de visión/arquitectura (chambeador). **No implementado.**  
> **Antes de ejecutar:** auditoría técnica del repositorio y Supabase, sin modificar absolutamente nada, para elaborar el diseño definitivo de implementación y evitar construir un segundo sistema encima del primero.

Mi recomendación es que no construyamos simplemente un módulo que envíe avisos. Hay que convertirlo en el **sistema central de comunicación interna de Qaway Lab Hub**, conectado con todos los módulos y preparado para que cualquier módulo pueda comunicarse con cualquier usuario del tenant.

La idea es que el Centro de Notificaciones sea una infraestructura transversal, no una funcionalidad aislada.

Y hay algo importante: **notificaciones, conversaciones y chat son tres capacidades diferentes**. Debemos diseñarlas juntas, pero no necesariamente implementarlas con la misma tecnología.

## 1. Qué debería tener el sistema completo

Propongo dividirlo en cinco componentes.

### 1. Centro de notificaciones
**Esencial**

Recibir avisos de todos los módulos, con sonido, contador de pendientes, prioridad, lectura y acceso directo al elemento que originó el aviso.

### 2. Comunicación y respuestas
**Esencial**

Responder a una notificación, aceptar o rechazar una asignación, dejar comentarios y comunicar avances.

### 3. Comunicación entre usuarios
**Ampliable**

Conversaciones individuales y grupales, mensajes, historial y notificaciones de mensajes nuevos.

### 4. Motor de eventos automáticos
**Esencial**

Cada acción relevante de la aplicación puede generar una comunicación automáticamente, sin que el usuario tenga que entrar al Centro de Notificaciones para enviarla.

### 5. Preferencias y configuración
**Esencial**

Sonidos, notificaciones por tipo, preferencias personales, avisos por correo y controles administrativos.

## 2. Ejemplos de cómo debería funcionar

La comunicación debe ser bidireccional.

| Acción | Comunicación automática |
| --- | --- |
| Asignas una tarea | El responsable recibe una notificación |
| Asignas a todos | Cada usuario recibe su propia notificación |
| Asignas a un equipo | Todos los integrantes reciben el aviso |
| Modificas una tarea | Se notifica a los involucrados |
| Usuario acepta la tarea | El creador recibe una respuesta |
| Usuario rechaza la tarea | El creador recibe el rechazo y motivo |
| Usuario comenta | Los participantes reciben el aviso |
| Se acerca la fecha límite | Se genera un recordatorio |
| Se vence una tarea | Se notifica al responsable y, según reglas, al supervisor |
| Usuario completa una tarea | El creador recibe la actualización |
| Creador observa el trabajo | El responsable recibe la observación |
| Se aprueba el trabajo | Se comunica el cierre |

Y esto no debe limitarse a Tareas.

También debe contemplar:

- **Reuniones:** invitaciones, confirmaciones, cancelaciones y cambios.
- **Equipos:** incorporación, retiro y cambios de responsabilidades.
- **Proyectos:** creación, asignaciones, cambios de estado y novedades.
- **Sedes:** avisos operativos y comunicaciones dirigidas.
- **CRM:** actividades internas, responsables y seguimientos.
- **Documentos:** solicitudes de revisión, aprobación y observaciones.
- **Agenda:** invitaciones, confirmaciones y modificaciones.

La clave es que cada módulo pueda generar eventos mediante un mecanismo común.

## 3. Arquitectura técnica que recomiendo

Considerando que Qaway Lab Hub ya utiliza React, Supabase y una arquitectura multi-tenant, no recomiendo introducir un servidor de chat independiente ni migrar el backend.

La arquitectura debería ser:

**QAWAY LAB HUB**

Tareas · Reuniones · Equipos · Proyectos · CRM · Agenda · Sedes

**Motor central de comunicación**

Identifica el evento, destinatarios, tenant, permisos y tipo de comunicación

**Notificaciones**

Avisos, alertas, sonido, lectura

**Mensajería**

Comentarios, respuestas y chat

**SUPABASE**

- **PostgreSQL:** persistencia e historial.
- **Realtime:** entrega inmediata.
- **Edge Functions:** procesamiento seguro.
- **RLS:** aislamiento y permisos.

### ¿Cómo se comunican los usuarios?

Cada usuario tendrá un canal privado de comunicación.

Ejemplo:

- Tenant A tiene 10 usuarios.
- Carlos asigna una tarea a Juan.
- Supabase registra la notificación para Juan.
- Realtime entrega el aviso a su sesión.
- Juan recibe el sonido y ve el contador actualizado.
- Juan acepta la tarea.
- Se registra su respuesta.
- Carlos recibe otra notificación.

Si Juan no está conectado, la notificación permanece almacenada y aparecerá cuando vuelva a entrar.

**Importante:** no se debe enviar una notificación solamente mediante Realtime. Primero se guarda en la base de datos y después se comunica el evento. Así no se pierden avisos cuando alguien está desconectado.

Supabase recomienda Broadcast con autorización para escenarios de comunicación en tiempo real escalables; Postgres Changes es una alternativa más sencilla para empezar.

## 4. ¿Qué repositorio recomiendo?

He revisado opciones y separaría las referencias en dos.

### Novu — Referencia principal
Infraestructura de notificaciones open source.

- [Repositorio oficial de Novu](https://github.com/novuhq/novu?utm_source=chatgpt.com)
- [Documentación oficial](https://novu.co/docs?utm_source=chatgpt.com)

**Qué aporta:**

- Bandeja de notificaciones in-app.
- Flujos de notificación.
- Entrega por diferentes canales.
- Preferencias de usuario.
- Notificaciones en tiempo real.
- Procesamiento de eventos y condiciones.

Novu permite trabajar con múltiples canales y tiene un componente Inbox. Su versión cloud tiene planes gratuitos y de pago; también ofrece modalidad self-hosted.

**Mi consideración:** es una excelente referencia y alternativa si más adelante necesitas una infraestructura de comunicaciones multicanal. No copiaría su sistema completo ni lo introduciría obligatoriamente en esta primera implementación.

### Supabase Slack Clone — Referencia para chat
Ejemplo oficial de chat basado en React y Supabase.

- [Repositorio oficial Slack Clone](https://github.com/supabase/supabase/tree/master/examples/nextjs-slack-clone?utm_source=chatgpt.com)

**Qué aporta:**

- Conversaciones y mensajes.
- Sincronización en tiempo real.
- Historial de mensajes.
- Autenticación Supabase.
- Base para comunicación grupal.

**Mi consideración:** lo utilizaría como referencia para el futuro chat, no como aplicación que debamos copiar y adaptar íntegramente.

Mi decisión técnica sería desarrollar el núcleo directamente en Supabase y React. De esta manera, el sistema aprovecha la autenticación, los usuarios y los tenants que ya existen.

## 5. ¿Cuánto cuesta tener un chat interno?

No necesariamente es caro. Hay que diferenciar el costo de infraestructura del trabajo de desarrollo.

| Capacidad | Costo adicional de servicio |
| --- | --- |
| Notificaciones almacenadas | Sin servicio externo |
| Sonidos en navegador | Sin servicio externo |
| Actualizaciones en tiempo real | Supabase Realtime |
| Comentarios en tareas | Sin servicio externo |
| Chat individual | Supabase + almacenamiento |
| Chat grupal | Supabase + almacenamiento |
| Archivos e imágenes | Supabase Storage |
| Notificaciones push | Servicio Web Push |
| Correos de notificación | Proveedor de correo |

No puedo darte un monto mensual fiable sin conocer el volumen de usuarios, mensajes y almacenamiento. Pero para comenzar, no contrataría un servicio de chat externo.

**Una precisión importante sobre el sonido:** cuando el Hub está abierto, podemos reproducir sonidos desde el navegador, después de obtener la interacción y permisos necesarios. Si el usuario cierra el navegador o no tiene abierta la aplicación, necesitaremos implementar Web Push y notificaciones del sistema operativo para mantener la comunicación.

## 6. Estructura de datos que debería instalarse

No basta con crear una tabla `notifications`. Para que el sistema sea completo, recomiendo separar estas entidades:

| Tabla | Responsabilidad |
| --- | --- |
| `communication_events` | Registra los eventos originados por los módulos |
| `notifications` | Contiene los avisos generados |
| `notification_recipients` | Define quién recibe cada aviso y su estado de lectura |
| `conversations` | Conversaciones individuales o grupales |
| `conversation_members` | Participantes y permisos |
| `messages` | Mensajes del chat |
| `message_reads` | Seguimiento de lectura de mensajes |
| `notification_preferences` | Preferencias individuales |
| `notification_templates` | Plantillas y formatos de comunicación |

Todas las entidades deben respetar el `tenant_id`, y las relaciones con usuarios deben validarse mediante RLS.

También hay que contemplar:

- Un usuario puede pertenecer a diferentes equipos.
- Una notificación puede tener varios destinatarios.
- Un destinatario puede aceptar una asignación mientras otro todavía no responde.
- Los usuarios no pueden leer comunicaciones de otros tenants.
- Los cambios de estado deben conservar su historial.
- Las notificaciones deben tener una referencia al módulo y registro de origen.

## 7. Funcionalidades adicionales que recomiendo

Hay algunas capacidades que vale la pena dejar previstas desde el inicio:

### A. Menciones
Poder escribir `@usuario` en comentarios de tareas, reuniones y conversaciones. El mencionado recibe una notificación.

### B. Notificaciones por prioridad
- Informativa.
- Normal.
- Importante.
- Urgente.

### C. Centro de actividad
Un historial cronológico de las acciones relevantes: quién asignó, quién aceptó, quién modificó, quién completó y quién aprobó.

### D. Recordatorios automáticos
Avisos previos al vencimiento, tareas vencidas y reuniones próximas. Deben ejecutarse mediante procesos programados, no depender de que alguien tenga abierto el Hub.

### E. Chat interno
- Mensajes individuales.
- Grupos de trabajo.
- Archivos adjuntos.
- Indicador de usuario conectado.
- Última conexión.
- Mensajes leídos y no leídos.
- Respuestas a mensajes.
- Búsqueda de conversaciones.

No pondría videollamadas ni llamadas de voz en esta primera etapa. Incrementan considerablemente la complejidad.

## 8. Plan de implementación recomendado

No implementaría todo de golpe. Pero sí dejaría la arquitectura preparada para todo.

1. **Fase 1. Infraestructura central**  
   Base de datos, eventos, destinatarios, multi-tenant, RLS, Realtime y motor de comunicación.
2. **Fase 2. Centro de notificaciones real**  
   Bandeja, contador, sonidos, preferencias, lectura, prioridades y navegación al origen.
3. **Fase 3. Comunicación bidireccional**  
   Aceptar, rechazar, responder, comentar, mencionar y actualizar estados.
4. **Fase 4. Integración con todos los módulos**  
   Tareas, reuniones, equipos, proyectos, sedes, CRM, documentos y agenda.
5. **Fase 5. Chat interno**  
   Mensajes privados, grupos, archivos, presencia y confirmaciones de lectura.
6. **Fase 6. Automatización y canales externos**  
   Recordatorios, Web Push, correo y reglas configurables.

## 9. Mi decisión como arquitectura del proyecto

Recomendación

Implementaría un **Sistema Central de Comunicación Interna**, con estas decisiones:

1. Supabase como infraestructura principal.
2. React como interfaz de comunicación.
3. Supabase Realtime para la entrega inmediata.
4. Edge Functions para operaciones que requieren validación y procesamiento seguro.
5. Novu como referencia arquitectónica, sin dependencia obligatoria.
6. Chat construido sobre Supabase, como componente independiente del centro de notificaciones.
7. Arquitectura multi-tenant desde el primer día.

No necesitamos pagar por cada mensaje ni contratar una plataforma externa para que diez o veinte usuarios de una empresa puedan comunicarse.

## 10. Antes de ejecutar: una condición importante

No quiero que el agente entre directamente a crear tablas y componentes. Primero debe estudiar el sistema actual.

En particular:

- Cómo están registrados los usuarios y sus relaciones con los tenants.
- Cómo se asignan tareas actualmente.
- Cómo funcionan los equipos y participantes.
- Cómo se identifican los responsables de reuniones y proyectos.
- Qué componentes visuales del Centro de Notificaciones ya existen.
- Qué servicios, triggers y Edge Functions están instalados.
- Cómo están implementadas las políticas RLS.

La arquitectura debe adaptarse a lo que ya funciona, no duplicar mecanismos ni romper módulos existentes.

**El objetivo final:** cualquier acción importante de Qaway Lab Hub debe poder generar una comunicación dirigida, recibir una respuesta y conservar su trazabilidad.

Ese es el estándar que dejaría instalado.

La siguiente acción debería ser una auditoría técnica del repositorio y Supabase, sin modificar absolutamente nada, para elaborar el diseño definitivo de implementación y evitar construir un segundo sistema encima del primero.
