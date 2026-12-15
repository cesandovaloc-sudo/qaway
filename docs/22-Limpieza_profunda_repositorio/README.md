# Limpieza profunda del repositorio web

## Objetivo

Separar el runtime de la aplicación de artefactos locales, documentos históricos,
builds, caches y candidatos a eliminación, sin perder información durante la
validación. La eliminación física se realizará únicamente después de completar
las pruebas y con una copia externa disponible.

## Alcance

- Repositorio: `1-qawaylab-web`.
- Rama de trabajo: `main-web`.
- No se crearán ramas adicionales.
- `1-qawaylab-web.code-workspace` permanece en la raíz.
- Cada aplicación conserva sus archivos dentro de su propia carpeta.
- Los candidatos a eliminación se mueven a `backup/para-eliminar/`.
- Los artefactos locales e históricos se conservan temporalmente en `backup/`.
- `backup/` queda fuera del árbol de producción y excluido de Git.
- `docs/` raíz permanece versionado y no se considera un artefacto descartable.

## Plan operativo

### Fase 1 — Inventario y protección

1. Registrar el estado inicial de Git, referencias, configuración y tamaño del
   historial.
2. Identificar archivos runtime, configuración, documentación, artefactos y
   candidatos a eliminación.
3. No borrar archivos: mover los elementos fuera de alcance a sus carpetas de
   respaldo correspondientes.
4. Revisar variables de entorno sin exponer valores sensibles.
5. Confirmar que `backup/` no está dentro de `public/` ni es copiado por Vite.

### Fase 2 — Reorganización del árbol de trabajo

1. Mantener en la raíz únicamente los archivos propios del workspace y de la
   aplicación principal.
2. Mantener las configuraciones TypeScript junto a la aplicación que las usa.
3. Retirar del árbol activo `dist/`, caches, logs, dependencias instaladas,
   documentos históricos y archivos de trabajo, conservándolos en `backup/`.
4. Mover candidatos explícitos a `backup/para-eliminar/` sin eliminarlos.
5. Mantener la documentación compartida en `docs/` y corregir reglas de ignore
   contradictorias.

### Fase 3 — Validación técnica obligatoria

Ejecutar desde la raíz del repositorio:

```text
npm test
npm run typecheck
npm run build
```

La fase se considera aprobada únicamente si las tres verificaciones terminan
correctamente. Si aparece un fallo, se corrige o se documenta antes de avanzar.

### Fase 4 — Revisión final

1. Revisar `git diff --stat` y los cambios críticos.
2. Confirmar que no se eliminaron recursos runtime requeridos.
3. Confirmar que no quedan secretos privados en archivos activos.
4. Confirmar que `backup/` no entra en el build ni en el conjunto versionado.
5. Confirmar que el repositorio opera con una sola rama de trabajo.
6. Dejar constancia de resultados, riesgos y archivos pendientes.

### Fase 5 — Commit de consolidación

Cuando las fases anteriores estén aprobadas, crear un único commit total de la
limpieza y documentación en `main-web`. No se hará push ni se reescribirá el
historial sin autorización expresa.

### Fase 6 — Limpieza externa posterior

Después del commit y de la confirmación del responsable, la carpeta `backup/`
podrá moverse fuera del repositorio o eliminarse desde fuera del árbol de
trabajo. Esta operación no forma parte de la validación de código y no se
realiza automáticamente.

## Criterios de cierre

- Tests correctos.
- TypeScript correcto para la aplicación raíz y CRM.
- Build de producción correcto.
- Sin cambios accidentales en runtime.
- Sin ramas nuevas creadas.
- `backup/` preservado hasta la autorización final.
- Documentación de esta limpieza versionada en `docs/`.
