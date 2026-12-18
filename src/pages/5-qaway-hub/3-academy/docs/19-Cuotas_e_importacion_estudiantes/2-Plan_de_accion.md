# 2. Plan de acción

1. **Servidor (`supabase/functions/admin-provision-user/index.ts`)**
   - Resolver cupo desde `core_tenants.features.limits.academy_students`.
   - Contar asientos: membresías activas `viewer` + invitaciones pendientes `viewer`.
   - Bloquear `create` de estudiantes al alcanzar el cupo.
   - Nueva acción `import_students` en lotes de hasta 100 filas, con contraseña provisional automática, vinculación de usuarios existentes de Qaway y detalle de omitidos.
2. **Academy**
   - `lib/services/studentQuota.ts`: lectura de cupo y envío por lotes (40 por invocación).
   - `lib/services/studentsExcel.ts`: plantilla de marca `.xlsx`, parser estricto y exportación de credenciales.
   - `components/admin/StudentsImportModal.tsx`: flujo descargar plantilla → subir → vista previa → importar → descargar credenciales.
   - `pages/admin/Students.tsx`: indicador de cupo, botones deshabilitados al llenar el cupo y botón "Importar Excel".
3. **Hub (`0-panel/src/modules/Empresas/EmpresasModule.jsx`)**
   - Campo "Cupo de estudiantes (Academy)" en el modal Gestionar Empresa y lectura en la ficha.
4. **Base de datos**
   - Migración `20261218120000_core_tenants_protect_features_limits.sql` (borrador en `sql/`): impide que un admin de empresa modifique `features.limits`.
5. **Validación**
   - `npx tsc --noEmit -p src/pages/5-qaway-hub/3-academy/tsconfig.json`.
