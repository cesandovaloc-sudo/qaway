# 3. Cambios y validación

## Archivos nuevos

- `src/pages/5-qaway-hub/3-academy/src/lib/services/studentsExcel.ts`
- `src/pages/5-qaway-hub/3-academy/src/lib/services/studentQuota.ts`
- `src/pages/5-qaway-hub/3-academy/src/components/admin/StudentsImportModal.tsx`
- `supabase/migrations/20261218120000_core_tenants_protect_features_limits.sql` (borrador en `sql/`)
- `src/pages/5-qaway-hub/3-academy/docs/19-Cuotas_e_importacion_estudiantes/`

## Archivos modificados

- `supabase/functions/admin-provision-user/index.ts`: cupo en `create` (rol `viewer`) + acción `import_students`.
- `src/pages/5-qaway-hub/3-academy/src/pages/admin/Students.tsx`: chip de cupo, botón "Importar Excel", modal.
- `src/pages/5-qaway-hub/0-panel/src/modules/Empresas/EmpresasModule.jsx`: campo y ficha de cupo.

## Reglas de la plantilla Excel

- Hoja `Estudiantes`, encabezados en fila 4, datos desde fila 5.
- Columnas: `Nombre completo` (obligatorio), `Correo electrónico` (obligatorio), `Teléfono (opcional)`, `Contraseña inicial (opcional)`.
- Si la contraseña está vacía, la Edge Function genera una provisional y exige cambio al primer ingreso.
- Solo `.xlsx`/`.xlsm`; CSV rechazado con mensaje explícito.

## Validaciones

- [ ] `npx tsc --noEmit -p src/pages/5-qaway-hub/3-academy/tsconfig.json`
- [ ] Revisión de source de los archivos tocados.
- [ ] Despliegue manual pendiente: `supabase functions deploy admin-provision-user` y aplicar la migración SQL.
- [ ] Prueba funcional pendiente en navegador con un tenant real y la plantilla descargada.
