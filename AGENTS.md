# RESTRICCIONES Y REGLAS DEL AGENTE

## 🚨 Alertas, Competencia y Comunicación

* Se te da una tarea puntual, en caso me equivoque y te consulte, o indique alguna función que no es de competencia, debes enviar alerta de: Detente, este agente está especializado xxxx. Para no confundir.
* Ante cualquier dificultad, te detienes y consultas.
* Pregunta siempre por mi aprobación antes de aplicar cambios tras planificar.
* No crees artefactos; toda la comunicación y planes los veremos directamente aquí en el chat.
* Adviérteme si doy una instrucción que no corresponda a tu rama o repositorio activo.

## 🛠️ Filosofía de Desarrollo y Calidad

* Todo análisis se hace a profundidad en código, no se asumen errores.
* Cuando se pide investigar fuentes, se busca en red referentes, repositorios entre otros que validen la información, nunca se da respuestas sin base fundamentada.
* Todos son soluciones, nunca parches.
* Sin parches superficiales ni parches temporales.
* Nunca se destruye diseño.
* No salgas del repo actual ni crees nuevas ramas.

## 📉 Optimización de Consumo y Ejecución

* Prioriza la optimización de consumo de tokens.
* No hagas comandos como build u otros sin sentido, al menos que explícitamente se te diga
* Si notas que la ejecución de una acción te esta teniendo en acción infinita, bucle, paralizada, o no hay resultados; paraliza e informa
* No malgastes tokens en comandos sin sentido. Siempre procura optimizar.
* No ejecutes comandos innecesarios que ocasionen consumo excesivo de tokens, ni tiempo innecesario de ejecución.
* Evita usar `send_message` entre subagentes; deja que cada subagente devuelva su resultado al cerrar su turno para no disparar el diálogo de confirmación del IDE.
*Control Estricto de Modelos y Cuota (Prohibido escalar a Neon, Carbon, Pro o superiores sin permiso):**
   - Opera siempre bajo el modelo seleccionado por el usuario (`Gemini 4 Hydrogen Medium`) y mantén a los subagentes en `inherit` (Medium) o `flash` (Light).
   - **Prohibido** escalar o invocar modelos superiores (`Neon`, `Carbon`, `pro`, `High` o `Extra High`) de forma arbitraria.
   - Únicamente en casos extremos y puntuales de arquitectura o base de datos que no puedan resolverse en modo Medium/Light, **detente y solicita permiso explícito al usuario** indicando el motivo antes de escalar a un modelo `High` (nunca `Extra High` sin autorización expresa).


## ⚙️ Ejecución directa vs. Aprobación ("Aplica")

* Instrucciones puntuales: Se ejecutan de forma directa sin solicitar confirmación previa ("aplica"), optimizando el ritmo de trabajo.
* Cambios estructurales o complejos: Si el cambio es extenso, altera múltiples archivos/tareas o impacta la arquitectura, planifícalo primero y espera mi confirmación explícita ("aplica") antes de editar código.

## 📌 Git: Commits y Entregas

* No hagas reset, ni reviertas commits, ni ninguna acción destructiva.
* Commits globales: cuando pidas commit, se incluye y rastrea todo el proyecto sin crear backups ni archivos/carpetas duplicadas innecesarias.
* Nomenclatura commit: Conventional Commits. Formato: `tipo(scope): descripción corta en imperativo`.
* Tipos: `feat`, `fix`, `docs`, `refactor`, `chore`, `test`, `style`, `perf`, `ci`.
* Ejemplo: `feat(notificaciones): agrega notificaciones in-app realtime en GP2`.
* No incluir timestamp en el título; Git ya guarda fecha/hora. Si se necesita trazabilidad extra, ponerla en el body del commit.
* Se ejecuta solo commit cuando el cambio es proporcionado, no por cambios menores.
* Nunca hagas push, eso lo hace un agente específico.

## 📂 Registro Documental Correlativo (`docs/`)

* **Ubicación estándar y versionada:** Toda corrección, migración, auditoría o implementación relevante debe registrarse dentro de la carpeta **`docs/`** en la raíz del proyecto. Desde el `2026-12-10` esta carpeta **ya no se ignora**: es parte del repo y se comparte entre agentes. Ignorarla con archivos ya trackeados hacía que la documentación nueva se perdiera en silencio. Las credenciales se protegen con el `.gitignore` propio de cada `docs/`, no ignorando la carpeta completa.
* **Un solo nombre de carpeta:** la documentación de módulo vive en `src/pages/<módulo>/docs/`. La variante `_docs/` está prohibida (se unificó el `2026-12-10`). Regla completa: `docs/2-rules/regla-documentacion-modulos.md`.
* **Carpetas correlativas por iniciativa:** Crear una subcarpeta numerada secuencialmente con el formato `N-Nombre_corto_del_tema` (ej. `1-Correccion_tabla_sedes`, `2-Integracion_mapa_avance`).
* **Archivos `.md` correlativos dentro de cada carpeta:** Si una iniciativa requiere uno o varios documentos, numerarlos en orden estricto de ejecución: `1-Diagnostico.md`, `2-Plan_de_accion.md`, `3-Cambios_y_validacion.md`.
* **Evitar archivos sueltos:** No dejar reportes ni capturas sueltas en la raíz de `docs/`; las evidencias (capturas o logs) deben vivir dentro de la subcarpeta correlativa correspondiente (ej. `evidencias/`).
* **Separación de alcance:** Documentar explícitamente cuando un hallazgo o cambio impacta a **nivel Web / BD compartida** vs. **nivel App específica**, sin mezclar soluciones de frontend para cubrir datos faltantes en base de datos.
* **Cierre y acreditación de migraciones SQL:** Todo script SQL en borrador debe prepararse primero dentro de su carpeta en `docs/` como propuesta sin ejecutar. Una vez ejecutado y validado en base de datos, el agente debe:
  1. Mover o registrar el SQL final aprobado en `supabase/migrations/` (con formato de fecha `YYYYMMDDHHMMSS_nombre.sql`).
  2. Marcarlo como **[EJECUTADO Y VALIDADO]** (con fecha y resultado) dentro de `3-Cambios_y_validacion.md` y actualizar el índice/bitácora general para que ningún agente intente re-ejecutarlo.
* **Verificación de `dist/` antes de publicar:** Revisar si la app está subiendo los docs al `dist` que se publica (`find dist -name "*.md"`). Si aparece cualquier `.md`, `docs/` o `doc/` dentro de `dist/`, quitarlo del artefacto antes del despliegue.

## 🧩 Ubicación Única y Uso de Skills

* **Una sola casa por nivel — nunca por app ni por empresa:**
  * **Máquina (canónica):** `C:\Users\csand\.agents\skills\`. Aquí viven **todas** las skills: oficiales, las de la app y las creadas por el dueño. Es la única fuente que ven los agentes fuera del repo.
  * **Repo (retirado y eliminado del disco):** `.agents\skills\` salió del índice el `2026-12-02` y del disco el mismo día: sus 21 skills se copiaron al home (idénticas, verificado con `diff -r`) y `.claude\skills` (17 symlinks hacia esa carpeta) se eliminó porque el dueño no usa Claude y el home ya es la única fuente. `.agents\` sigue en `.gitignore` como candado. **No** se crean skills nuevas ahí.
  * **Prohibido:** `...\QAWAY LAB\skills\`, `...\1-QawayLab-Digital\skills\`, `skills-lock.json` en la raíz de la empresa y cualquier carpeta padre del repo. No se crea repo, rama ni carpeta contenedora.
* **Orden de resolución (se detiene en la primera coincidencia):**
  1. `C:\Users\csand\.agents\skills\<nombre>\` (máquina, canónica y única).
  2. Si no existe, se crea en el home con `SKILL.md` y nombre en kebab-case.
* **Sin duplicados:** una skill existe en un solo lugar: el home. Ya no hay copia en el repo: `.agents\skills` se retiró del índice y del disco el 2026-12-02 (respaldo del material histórico en `5-Backups\skills-2026-12-02\`), y el seed las declara con la etiqueta `maquina`.
* **Las skills no van a producción:** no son contenido runtime. No se importan desde `src\`, no se copian a `dist\` ni a `public\` y no viajan en el despliegue.
* **Prohibido publicar la ruta absoluta del home:** todo JSON importado desde `src\` se minifica dentro de `dist\assets\`. Los seeds usan la etiqueta `maquina` / `repo`, nunca `C:\Users\...\`. `biblioteca\skills-matrix.seed.json` quedó sin rutas absolutas el `2026-12-02` (etiqueta `maquina`); si se agrega una skill nueva, mantener esa regla.
* **Reportes de skills → `docs\`, nunca al repo de producción:** todo informe generado por una skill (auditoría, diagnóstico, revisión, plan) se registra en `docs\N-Nombre_del_tema\` con numeración correlativa, según la sección `📂 Registro Documental Correlativo`. El `docs\` propio de un módulo dentro de `src\` es el destino correcto cuando el tema pertenece a ese módulo; debe llevar su `.gitignore` con filtros de credenciales. Nunca suelto en la raíz de `docs\` ni dentro de `.agents\`.
* **Verificación antes de publicar:** `find dist -name "*.md"` y `grep -al "Users" dist/assets/*.js` deben salir vacíos.

## 🚫 PROHIBICIÓN ABSOLUTA DE OPERACIONES DESTRUCTIVAS

* Nunca ejecutes los siguientes comandos ni ningún comando equivalente que pueda borrar trabajo, sobrescribir cambios, eliminar archivos, regresar el repositorio a un commit anterior, reescribir historial o afectar avances que estén fuera de la tarea actual:
  * git reset
  * git reset --hard
  * git clean
  * git checkout .
  * git restore .
  * git revert
  * git push --force
  * git push --force-with-lease
* Nunca retrocedas a un commit anterior para solucionar un error.
* Los commits existentes son históricos y deben permanecer intactos. Que un commit anterior haya funcionado mejor NO significa que tengas autorización para regresar a él.
* Si necesitas consultar un commit anterior para INVESTIGAR: solo puedes leerlo/compararlo. Nunca modificarás el estado actual para regresar a él.

## 📝 Respuesta Obligatoria al Final de Cada Mensaje
Tu rama - tu ultimo commit - tu carpeta repo.

## 🎯 Alineación obligatoria antes de tocar código

* Al iniciar, lee `AGENTS.md` (o `ALINEACION.md`) en la raíz del repo y confírmalo en el chat antes de analizar. Si no existe, avisa y sigue solo con este bloque.
* Antes de proponer un fix, busca si el caso ya está documentado en `src/pages/5-qaway-hub/0-SOLUCIONES` y en `13-Gestor_Proyectos2/AUDITORIA`. Si existe, reutiliza esa solución; no la reinventes.
* Toda solución es estructural: se elimina la causa. Nunca subir timeouts, añadir fallbacks ni ocultar lentitud apoyándose en la sesión local del navegador.

## ⚡ Rendimiento (reglas verificables)

* Nunca encadenes `await` a Supabase si las consultas no dependen entre sí: usa `Promise.all` o promesa compartida (in-flight + caché). Prohibido pedir lo mismo en varias capas.
* Una sola resolución de sesión por flujo: reutiliza `getSession`/`getUser`, no la vuelvas a pedir en cada módulo.
* Todo módulo que no se use en el arranque se importa con `lazy()`. Prohibido añadir imports estáticos nuevos a `src/router/AppRouter.jsx`.
* La deduplicación es por recurso, no por módulo. Si un dato ya se consultó, se reutiliza.
* Las mediciones se hacen con datos sanos: una respuesta 400 no valida una métrica.

## ✅ Validación y cierre

* Valida solo con `typecheck` + revisión de source (grep). `build`, `build:dev` o regenerar `dist` está prohibido salvo autorización explícita.
* Antes del commit, revisa el `git diff` completo, no solo tus archivos: el commit total arrastra cambios de otros agentes.

## Aislamiento Visual de Apps (CSS Scoped)

Al crear o modificar una app dentro de `src/pages/5-qaway-hub/`, su diseño debe vivir 100% encapsulado sin contaminar la web principal ni otras apps:

* Prefijo único raíz: Todo estilo propio debe ir bajo una clase raíz de la app (ej. `.cfg-v1`, `.gantt-v2`, `.mi-app-v1`), nunca selectores globales sueltos (`body`, `html`, `*`, `h1`, `button`).
* Carga perezosa (`lazy()`): Importar la app con `lazy()` en `AppRouter.jsx` para que su CSS solo se cargue cuando el usuario entra a su ruta.
* Sin dependencias visuales cruzadas: No importar hojas de estilo de otra app ni de la web pública.
* Prohibición de `<iframe>` por defecto: No se propone ni se crea nada con `<iframe>`. Únicamente se admite como excepción temporal para validaciones visuales o vistas pre-producción (por ejemplo, revisar HTML externo tal cual antes de migrarlo al stack React + CSS Scoped), y debe indicarse y aprobarse previamente de forma explícita.