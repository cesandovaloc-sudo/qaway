# 7 · El aviso de guardado dice el motivo real

**Fecha:** 2026-12-13
**Alcance:** App específica (Gestor de Proyectos · Cronograma). No toca la BD.
**Estado:** implementado y `typecheck` OK. **No probado en pantalla por el agente.**

## Motivo

El panel mostraba siempre el mismo aviso: «No se pudieron guardar algunos cambios.
Siguen pendientes localmente.». El motivo real solo quedaba en la consola del
navegador, que el usuario no ve. Así no se puede corregir la causa.

## Cambio

- `services/gestorCronogramaService.ts`:
  - Nueva variable de módulo `ultimoErrorSincronizacion` y lector
    `getUltimoErrorSincronizacionCronograma()`.
  - `syncAllCronogramaItemsToSupabase` guarda un motivo en texto simple en cada salida
    con fallo:
    - proyecto no encontrado (sin acceso o id inexistente);
    - la base de datos rechazó el guardado, con el mensaje de la BD;
    - elementos con datos inválidos, con el código y el motivo de hasta 3 de ellos;
    - error inesperado.
  - Al guardar bien se borra el motivo.
- `modules/cronograma/CronogramaView.tsx`: el aviso de guardado agrega ese motivo.
  Si algunos elementos eran inválidos pero el resto se guardó, avisa
  «Cambios guardados con avisos» con el detalle.

## Efecto para el usuario

Al intentar guardar, el aviso ahora dice, por ejemplo:

- `La base de datos rechazó el guardado: <mensaje de Supabase>`
- `No se encontró el proyecto en la base de datos. Revisa que tu usuario tenga acceso a este proyecto.`
- `Hay elementos con datos inválidos. 1.1.1 Nombre: La fecha de inicio no puede ser posterior a la fecha de fin.`

## Validación

- `npx tsc --noEmit -p src/pages/5-qaway-hub/4-gestor_proyectos/tsconfig.json` → EXIT 0.
- No se pudo reproducir el fallo: requiere la sesión del usuario y la base de datos reales.

## Pendiente

- El usuario debe volver a intentar guardar y enviar el texto nuevo del aviso.
  Con ese texto se corrige la causa, no el síntoma.
