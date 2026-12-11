# Cambios y validación · Selector Sucursal / Anexo (Paso 1)

**Fecha:** 2026-12-11
**Módulo:** `4-gestor_proyectos` → `OrganizacionTab.tsx` (Paso 1 · Alcance de Sedes)
**Estado:** código aplicado; **catálogo `anexo` pendiente de ejecutar en Supabase**.

## 1. Qué se cambió

Antes, toda sede nueva se creaba como raíz con `tipo_codigo = 'sucursal'` y
`sede_padre_id = NULL`. No existía forma de crear un anexo desde la interfaz.

Ahora, al crear una sede externa:

1. Aparece un selector **Tipo de sede: Sucursal | Anexo** (por defecto Sucursal).
2. Si se elige **Anexo**, aparece **"Cuelga de"** con:
   - la Sede Principal (para el caso almacén), y
   - las sucursales guardadas.
3. Al guardar se persiste `tipo_codigo = 'anexo'` y `sede_padre_id = <sede elegida>`.
   Para Sucursal sigue `tipo_codigo = 'sucursal'` y `sede_padre_id = NULL`.

El árbol pinta la etiqueta por `tipo_codigo`: `anexo` → "Anexo". Los hijos de la
Sede Principal se muestran como Anexo, con su indentación.

## 2. Archivos tocados

- `OrganizacionTab.tsx`:
  - Estados `tipoNuevaSedeMap` y `padreNuevaSedeMap`.
  - `handleGuardarSedesExternas`: valida que todo anexo tenga padre; asigna tipo y padre.
  - `handleGuardarTodoPaso1`: inserta también los anexos temporales (`tmp-`).
  - Filtros de carga y borrado incluyen `'anexo'` en `tipo_codigo`.
  - Etiquetas de lectura y edición leen `tipo_codigo` (ya no solo la profundidad).

## 3. SQL pendiente (ejecutar en Supabase SQL Editor)

`gp_sedes.tipo_codigo` tiene FK a `gp_tipos_sede_c`. Sin este paso, guardar un
anexo falla por clave foránea.

```sql
insert into public.gp_tipos_sede_c (codigo, nombre)
values ('anexo', 'Anexo')
on conflict (codigo) do nothing;
```

- **No ejecutado.** Requiere la palabra **"aplica"** del responsable.
- Tras ejecutarlo, registrar el archivo final en `supabase/migrations/` y marcar
  este documento como **[EJECUTADO Y VALIDADO]**.

## 4. Validación

- `npx tsc --noEmit -p src/pages/5-qaway-hub/4-gestor_proyectos/tsconfig.json` → **EXIT 0**.
- `npm run typecheck` → **EXIT 0**.
- No se probó en la app: requiere el catálogo `anexo` en Supabase.

## 5. Pendiente / nota

- El formulario de edición conserva el tipo (`...s`), pero todavía no permite
  cambiar Sucursal ↔ Anexo. Se puede agregar si se necesita.
- Al cambiar a "Sede única", el borrado de sedes externas ya incluye `'anexo'`.
