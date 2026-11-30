# Política de ventanas y facturación de WhatsApp (CRM Qaway Lab)

**Fecha de registro:** 2026-11-30
**Ámbito:** `1-qawayLab-CRM` — bandeja de WhatsApp, auto-respuesta IA y envío saliente.
**Estado:** implementada en código; pendiente de verificación empírica con una conversación real (ver §7).

---

## 1. Por qué existe esta política

Desde el **1 de octubre de 2026** Meta cobra los mensajes de servicio y los de utilidad enviados dentro de una ventana abierta. Antes de esa fecha el servicio era gratuito. El CRM enviaba mensajes sin saber si eran gratis o cobrables y mostraba un cartel fijo de "72h Gratis" que ya no corresponde a ninguna regla vigente.

Esta política fija una sola fuente de verdad: **lo que Meta reporta en el webhook de `statuses`**. El CRM no calcula ventanas por su cuenta.

---

## 2. Reglas oficiales aplicadas

| # | Regla | Consecuencia en el CRM |
|---|-------|------------------------|
| R1 | **CSW (ventana de servicio): 24 h** desde el último mensaje del cliente. Texto libre gratis dentro de ella. | `WABA_SERVICE_WINDOW_MS` = 24 h. |
| R2 | **Free Entry Point (FEP)**: solo para conversaciones que entran por un anuncio **Click-to-WhatsApp**. | Se exige `metadata.referral` / `metadata.is_ctwa`. |
| R3 | El FEP **lo abre la primera respuesta del negocio** dentro de la CSW, no el clic del cliente. | Se marca `fep_reply_sent_at` solo cuando el envío fue aceptado por Meta. |
| R4 | El FEP dura **hasta el `conversation.expiration_timestamp`** que Meta envía en `statuses` (tope 7 días). **No se calcula localmente.** | `fep_expires_at` se copia del webhook. `WABA_FEP_MAX_WINDOW_MS` solo actúa como guarda de cordura. |
| R5 | Nuevos mensajes del cliente o un segundo clic **no reinician** el FEP. | `if (!fep_reply_sent_at)` — solo la primera respuesta lo marca. |
| R6 | Fuera de CSW y sin FEP **solo se aceptan plantillas aprobadas**. Texto libre → error Meta **131047**. | Edge Function devuelve **409 `WINDOW_CLOSED`** antes de llamar a Graph. Un rechazo no se factura ni consume cupo. |
| R7 | `pricing.type` es la etiqueta de facturación real: `regular`, `free_customer_service`, `free_entry_point`, `free_group_customer_service`. `pricing.billable` será deprecado. | Se guarda `pricing` completo en el mensaje y se lee `type` + `category`. |
| R8 | **Meta Business Agent se cobra siempre**, incluso con FEP abierto. Marketing y utilidad siempre se cobran y no usan el cupo de servicio. | El CRM no asume gratuidad por categoría: solo por `pricing.type`. |

**Cupo:** 1.000 mensajes de servicio gratis por número de teléfono al mes, no acumulable. Se cobra solo lo entregado; los mensajes del cliente nunca se cobran.

---

## 3. Estados que muestra la bandeja

| Estado | Significado | ¿Texto libre? |
|--------|-------------|----------------|
| `fep` | FEP abierto, con fecha de vencimiento reportada por Meta | Sí, gratis |
| `service` | CSW de 24 h abierta | Sí, gratis |
| `pending` | Se respondió al anuncio, Meta aún no reportó el vencimiento | Solo si la CSW sigue abierta |
| `closed` | Ni CSW ni FEP | No — solo plantilla |

El contador de la cabecera se recalcula cada minuto. El badge de la ficha del lead ya no dice "72h Gratis": muestra el tiempo real restante, "FEP vencido" o "CTWA sin FEP".

---

## 4. Dónde vive en el código

| Archivo | Responsabilidad |
|---------|-----------------|
| `types.js` | `WABA_SERVICE_WINDOW_MS` (24 h) y `WABA_FEP_MAX_WINDOW_MS` (tope documental). Se elimina `CTWA_FREE_WINDOW_MS` (72 h, código muerto y falso). |
| `adapters/crmAdapter.js` | `getMessagingWindow(lead)` deriva el estado desde `history` + `metadata`. `mapLeadToFrontend` expone `window`, `isFepActive`, `canSendFreeText`. `sendWhatsAppMessage` propaga `code` (`WINDOW_CLOSED`). |
| `context/CRMContext.jsx` | `getWindow` en el contexto. `sendChatMessage` valida la ventana y **solo escribe el historial si Meta aceptó** (antes pintaba "enviado" siempre). |
| `components/WhatsAppInboxView.jsx` | Badge dinámico + contador, bloqueo del input y aviso explícito. |
| `supabase/functions/whatsapp-mensaje-enviar/index.ts` | Puerta previa: 400 si falta `templateName`, 409 `WINDOW_CLOSED` / `WINDOW_UNKNOWN` antes de Graph. |
| `supabase/functions/whatsapp-webhook/index.ts` | Procesa `statuses`: `status`, `pricing`, `conversation.origin.type`, `conversation.expiration_timestamp`. Marca el FEP en la primera respuesta entregada. Ya no inventa `ctwa_expires_at` (+72 h). |

### Campos en `leads.metadata` (JSONB, sin migración)

- `ctwa_clicked_at` — hora del clic en el anuncio (informativo).
- `fep_reply_sent_at` — primera respuesta entregada por Meta.
- `fep_started_at` — inicio del FEP (la respuesta); se sobreescribe con el `timestamp` del status de Meta.
- `fep_expires_at` — vencimiento **copiado** de `conversation.expiration_timestamp`.
- `fep_origin` — `meta` cuando el vencimiento vino del webhook.
- `fep_reply_wamid` — wamid de la respuesta que abrió el FEP.
- `last_pricing` / `last_delivery_status` / `last_billing_at` / `last_delivery_error` — recibo del último envío.

### Campos en `leads.history[]` (por mensaje)

- `status` — `sent` | `delivered` | `read` | `failed` | `simulated`.
- `pricing` — objeto completo de Meta (`billable`, `pricing_model`, `type`, `category`).
- `conversationOrigin` — `free_entry_point` | `service` | …
- `windowExpiresAt` — epoch del vencimiento reportado.

---

## 5. Lo que esta política prohíbe

- Calcular el vencimiento del FEP sumando 7 días (o 72 h) en el CRM.
- Mostrar "enviado" cuando Meta rechazó el mensaje.
- Registrar en el historial una respuesta que Meta no entregó.
- Reiniciar la ventana con nuevos mensajes del cliente o con un segundo clic.
- Asumir que todo mensaje dentro del FEP es gratis: **Meta Business Agent se cobra siempre**.
- Usar `pricing.billable` como verdad única (está en desuso): leer `pricing.type` + `pricing.category`.

---

## 6. Verificación empírica pendiente (la ejecuta el negocio)

1. Conversación de prueba desde el anuncio `Qaway_Ventas_WAB_Post` en un móvil (el FEP **no aplica en WhatsApp Web**).
2. Responder dentro de la CSW y confirmar en el webhook que el status trae `conversation.origin.type = "free_entry_point"` y `expiration_timestamp`.
3. Confirmar que el CRM muestra "FEP activo" con el tiempo restante.
4. Lead sin respuesta en 24 h → el status del envío debe traer `pricing.type = "regular"`.
5. Forzar un texto libre fuera de ventana → la Edge Function debe responder 409 `WINDOW_CLOSED` y no debe aparecer en el historial.

---

## 7. Fuentes oficiales

- Precios de WhatsApp Business Platform: <https://developers.facebook.com/docs/whatsapp/pricing>
- Changelog (28 sep 2026, sección Pricing — FEP "up to 7 days, rather than 72 hours"): <https://developers.facebook.com/docs/whatsapp/business-messaging/whatsapp/changelog>
- Webhooks — campo `statuses` (`pricing`, `conversation`): <https://developers.facebook.com/docs/whatsapp/cloud-api/webhooks/components>
- Código de error 131047 (re-engagement / fuera de ventana): <https://developers.facebook.com/docs/whatsapp/cloud-api/support/error-codes>
- Facturación del negocio: <https://business.facebook.com/latest/billing_hub/>
