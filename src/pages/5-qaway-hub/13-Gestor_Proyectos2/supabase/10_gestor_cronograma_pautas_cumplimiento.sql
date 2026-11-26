-- ==============================================================================
-- QAWAY LAB · GESTOR DE PROYECTOS
-- Columna pautas_cumplimiento en gestor_cronograma_items + semillas p1 (1.7.1, 5.1.2)
-- ==============================================================================

ALTER TABLE public.gestor_cronograma_items
  ADD COLUMN IF NOT EXISTS pautas_cumplimiento text DEFAULT '';

-- Semilla inicial para los hitos de corte en p1 (DIGERE)
UPDATE public.gestor_cronograma_items
SET pautas_cumplimiento = E'Oficio múltiple emitido: cargar el documento firmado, dirigido a la totalidad de las II. EE. de su jurisdicción.\nEvidencias de difusión: cargar capturas o constancias de comunicación mediante WhatsApp institucional, correo electrónico, página web u otros canales utilizados.\nFecha de capacitación: completar el Excel disponible en la carpeta Drive, registrando la fecha programada para la capacitación de los integrantes de la COGECO.',
    updated_at = NOW()
WHERE project_id = 'p1'
  AND tenant_id = '8bbc04cb-f030-48cc-904e-954c5b5af813'
  AND id = 'pt-1.7.1';

UPDATE public.gestor_cronograma_items
SET pautas_cumplimiento = E'Excel de consolidación: completar y remitir el formato disponible, consignando el total de II. EE. identificadas, respuestas recibidas, pendientes e instituciones con información por subsanar.\nConsolidado de respuestas: adjuntar el archivo Excel que la UGEL haya elaborado para registrar las respuestas recibidas de las II. EE., incluyendo la información recopilada mediante formularios u otros mecanismos utilizados.\nCarpeta de evidencias: registrar en el formato proporcionado el enlace de la carpeta Drive de la UGEL donde se encuentren almacenados los oficios de respuesta de las II. EE. y sus respectivos sustentos.',
    updated_at = NOW()
WHERE project_id = 'p1'
  AND tenant_id = '8bbc04cb-f030-48cc-904e-954c5b5af813'
  AND id = 'pt-5.1b';
