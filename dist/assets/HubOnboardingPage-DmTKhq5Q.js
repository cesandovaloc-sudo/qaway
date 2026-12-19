import{o as e,t}from"./rolldown-runtime-C0FnF6B9.js";import{t as n}from"./react-C21x__mS.js";import{d as r,l as i}from"./chunk-62JRHF6Z-CXpOL4Xh.js";import{t as a}from"./jsx-runtime-BdxMnOeJ.js";import{t as o}from"./arrow-left-CXO1faP_.js";import{t as s}from"./arrow-right-C0SzvxQN.js";import{t as c}from"./bell-C__ll3tY.js";import{t as l}from"./calendar-BZUa0CiT.js";import{t as u}from"./check-sgdEkY8d.js";import{t as ee}from"./chevron-down-pw-hTWyj.js";import{t as d}from"./chevron-left-DGgj-sbM.js";import{t as f}from"./chevron-up-Bo_JS-rC.js";import{t as p}from"./circle-check-BwPJsQZP.js";import{t as te}from"./clock-tWVTUf72.js";import{t as m}from"./credit-card-BnrA0zN5.js";import{t as h}from"./crown-Cw3jwTVh.js";import{t as g}from"./gift-DVK0VcYP.js";import{t as ne}from"./image-plus-BIYGf89n.js";import{t as _}from"./info-1ZHrUsAz.js";import{t as v}from"./lock-CMHw8cao.js";import{t as re}from"./mail-DHrQ5THB.js";import{t as ie}from"./phone-_NJzXJmX.js";import{t as y}from"./plus-CxCyYc6r.js";import{t as ae}from"./shield-check-DnO-JlI2.js";import{t as b}from"./sparkles-CrzUMrZl.js";import{t as x}from"./trash-2-BsVIqTlh.js";import{t as S}from"./upload-BImHiwzE.js";import{t as oe}from"./user-NNyH4uSQ.js";import{t as C}from"./supabase-D0UaGMtN.js";import{t as w}from"./index-CbLaE-sN.js";import{t as T}from"./paises-MB6TdR6C.js";var E=e(n(),1),D=[`image/png`,`image/jpeg`];function O(e){return D.includes(e.type)||/\.(png|jpe?g|webp)$/i.test(e.name)}function se(e,{scale:t=1,quality:n=.92,maxEdge:r=0}={}){return new Promise(i=>{try{let a=new FileReader;a.onload=e=>{let a=new Image;a.onload=()=>{let e=Math.round(a.naturalWidth*t),o=Math.round(a.naturalHeight*t);if(r>0){let t=Math.max(e,o);if(t>r){let n=r/t;e=Math.round(e*n),o=Math.round(o*n)}}let s=document.createElement(`canvas`);s.width=Math.max(1,e),s.height=Math.max(1,o);let c=s.getContext(`2d`,{alpha:!0});c&&(c.imageSmoothingEnabled=!0,c.imageSmoothingQuality=`high`,c.drawImage(a,0,0,s.width,s.height)),s.toBlob(e=>i(e),`image/webp`,n)},a.onerror=()=>i(null),a.src=e.target.result},a.onerror=()=>i(null),a.readAsDataURL(e)}catch{i(null)}})}t((e=>{Object.defineProperty(e,"__esModule",{value:!0}),e.loadMercadoPago=void 0;var t=`https://sdk.mercadopago.com/js/v2`,n=/^https:\/\/sdk\.mercadopago\.com\/js\/v2\/?(\?.*)?$/,r=`MercadoPago has already been initialized in your window, please remove the duplicate import`,i=`MercadoPago.js not available`,a=`Failed to load MercadoPago.js`,o=()=>{for(var e=document.querySelectorAll(`script[src^="${t}"`),r=0;r<e.length;r++){var i=e[r];if(n.test(i.src))return i}return null},s=()=>{let e=document.createElement(`script`);e.src=t;let n=document.head||document.body;if(!n)throw Error(`Expected document.body or document.head not to be null. MercadoPago requires a <body> or a <head> element, please add on your project.`);return n.appendChild(e),e},c=null;e.loadMercadoPago=()=>(c===null&&(c=new Promise((e,t)=>{if(typeof window>`u`){e(null);return}if(window.MercadoPago){console.warn(r),e(window.MercadoPago);return}try{let n=o();n?console.warn(r):n||=s(),n.addEventListener(`load`,()=>{window.MercadoPago?e(window.MercadoPago):t(Error(i))}),n.addEventListener(`error`,()=>{t(Error(a))})}catch(e){t(e);return}})),c)}))();var k=a();function ce(e){let t=new Date;return t.setDate(t.getDate()+e),`${t.getDate()} ${[`ene`,`feb`,`mar`,`abr`,`may`,`jun`,`jul`,`ago`,`set`,`oct`,`nov`,`dic`][t.getMonth()]} ${t.getFullYear()}`}function le(e){return typeof e==`number`?e%1==0?String(e):e.toFixed(2):e}var ue=[{id:`basico`,name:`Básico`,subtitle:`Inventario y Catálogo`,targetAudience:`Para pequeños comercios y negocios en inicio`,priceMonthly:.1,priceRegular:60,tag:`Esencial`},{id:`intermedio`,name:`Intermedio`,subtitle:`Ventas Online`,targetAudience:`Para negocios con pedidos frecuentes y catálogo web`,priceMonthly:50,priceRegular:100,tag:`Más popular`,recommended:!0},{id:`premium`,name:`Premium`,subtitle:`Operación Comercial`,targetAudience:`Para marcas en expansión y operación multisede`,priceMonthly:70,priceRegular:140,tag:`Avanzado`}],de=[{name:`Límite de productos`,info:`Cantidad máxima de artículos registrados en tu catálogo activo.`,basico:`Hasta 100`,intermedio:`Hasta 500`,premium:`Ilimitados`,visibleInitially:!0},{name:`Usuarios del equipo`,info:`Accesos simultáneos con cuentas individuales para tu personal.`,basico:`1 usuario`,intermedio:`Hasta 5 usuarios`,premium:`Ilimitados`,visibleInitially:!0},{name:`Sedes y almacenes`,info:`Locales físicos, sucursales o almacenes independientes de inventario.`,basico:`1 sede / almacén`,intermedio:`Hasta 3 sedes`,premium:`Múltiples sedes`,visibleInitially:!0},{name:`Catálogo Web Público estándar`,info:`🎁 3 Meses 100% gratis incluidos de catálogo web con tu marca.`,basico:`3 Meses gratis`,intermedio:`3 Meses gratis`,premium:`3 Meses gratis`,highlightBadge:!0,visibleInitially:!0},{name:`Pedidos directos a WhatsApp`,info:`Tus clientes envían su pedido prellenado directamente a tu WhatsApp comercial.`,basico:!0,intermedio:!0,premium:!0,visibleInitially:!0},{name:`Carrito de compras web`,info:`Permite al cliente acumular varios productos antes de solicitar el pedido.`,basico:!1,intermedio:!0,premium:!0,visibleInitially:!0},{name:`Control de stock y existencias`,info:`Control de inventario en tiempo real con alertas de reposición.`,basico:`Stock básico`,intermedio:`Preciso + alertas`,premium:`Multialmacén en vivo`,visibleInitially:!0},{name:`Soporte técnico y asesoría`,info:`Canales de soporte para puesta en marcha y dudas operativas.`,basico:`Estándar WhatsApp`,intermedio:`Asistido prioritario`,premium:`Asesor 24/7`,visibleInitially:!0},{name:`Fotos por producto`,info:`Cantidad de fotografías y vistas en la galería de cada ficha.`,basico:`1 principal`,intermedio:`Hasta 5 fotos`,premium:`Múltiples por variante`,visibleInitially:!0},{name:`Variantes (talla, color, modelo)`,info:`Atributos dinámicos por producto con SKU y stock individual.`,basico:!1,intermedio:`Variantes estándar`,premium:`Avanzadas y atributos`,visibleInitially:!0},{name:`Movimientos de Kardex (entradas/salidas)`,info:`Auditoría de quién modificó stock, transferencias y mermas.`,basico:!1,intermedio:!0,premium:`Historial completo`,visibleInitially:!0},{name:`Transferencias entre sedes y almacenes`,info:`Envío y recepción de mercadería entre sucursales con confirmación.`,basico:!1,intermedio:!1,premium:!0,visibleInitially:!1},{name:`Gestión de pedidos web y estados`,info:`Panel de control para despachos: Pendiente, En preparación, Entregado.`,basico:!1,intermedio:!0,premium:`Flujo operativo completo`,visibleInitially:!1},{name:`Directorio de clientes y ventas`,info:`Registro de clientes frecuentes y vinculación a sus pedidos.`,basico:!1,intermedio:!0,premium:`Historial 360°`,visibleInitially:!1},{name:`Listas de precios`,info:`Precios diferenciados por mostrador, mayorista o distribuidor.`,basico:`1 lista estándar`,intermedio:`Múltiples listas`,premium:`Reglas por volumen`,visibleInitially:!1},{name:`Cotizaciones formales en PDF`,info:`Emisión de proformas comerciales para clientes con un clic.`,basico:!1,intermedio:`Básicas`,premium:`Avanzadas personalizadas`,visibleInitially:!1},{name:`Paquetes, combos y kits (Bundles)`,info:`Agrupa productos en combos descontando stock de cada componente.`,basico:!1,intermedio:!1,premium:!0,visibleInitially:!1},{name:`Promociones y liquidaciones`,info:`Campañas automáticas de descuento por fecha o liquidación de lotes.`,basico:!1,intermedio:`Descuentos simples`,premium:`Campañas avanzadas`,visibleInitially:!1},{name:`Módulo de compras y proveedores`,info:`Registro de costos de adquisición y órdenes de compra oficiales.`,basico:!1,intermedio:`Registro de compras`,premium:`Órdenes y proveedores`,visibleInitially:!1},{name:`Punto de Venta (POS) y Caja Chica`,info:`Interfaz rápida para mostrador físico y arqueo de caja diario.`,basico:!1,intermedio:`Registro de ventas`,premium:`POS + Caja Chica`,visibleInitially:!1},{name:`Captura Asistida con IA Qaway`,info:`Sugerencias inteligentes de categorías, descripciones y precios con IA.`,basico:!1,intermedio:!1,premium:!0,visibleInitially:!1},{name:`Importación masiva (Excel / CSV)`,info:`Sube miles de productos o listas de inventario en segundos.`,basico:!1,intermedio:!0,premium:`Avanzado con mapeo`,visibleInitially:!1},{name:`Reportes analíticos y exportación`,info:`Métricas de rentabilidad, productos más vendidos y finanzas.`,basico:`Básicos`,intermedio:`Operativos y ventas`,premium:`Analítica avanzada`,visibleInitially:!1}];function A({selectedPlan:e=`intermedio`,onSelectPlan:t,onContinue:n,loading:r=!1,isModal:i=!1,onClose:a,subStep:o,onSubStepChange:s}){let[p,ne]=(0,E.useState)(1),y=o===void 0?p:o,x=e=>{s?s(e):ne(e)},[S,C]=(0,E.useState)(e),[T,D]=(0,E.useState)(!1),[O,se]=(0,E.useState)(`recurring`),[A,M]=(0,E.useState)(`monthly`),[N,P]=(0,E.useState)(`1_month`),[F,I]=(0,E.useState)(null),[L,R]=(0,E.useState)(`input`),[fe,pe]=(0,E.useState)(294),[z,B]=(0,E.useState)(``),[V,H]=(0,E.useState)({name:``,number:``,expiry:``,cvc:``,email:``,country:`Perú`}),[U,W]=(0,E.useState)({name:``,phone:``,email:``,country:`Perú`}),[G,me]=(0,E.useState)({phone:``,operationNumber:``});(0,E.useEffect)(()=>{let e;return y===3&&F===`yape`&&L===`approval`&&(e=setInterval(()=>{pe(t=>t<=1?(clearInterval(e),0):t-1)},1e3)),()=>{e&&clearInterval(e)}},[y,F,L]);function K(e){let t=Math.floor(e/60),n=e%60;return`${t.toString().padStart(2,`0`)}:${n.toString().padStart(2,`0`)}`}function he(e){C(e),t&&t(e)}let q=ue.find(e=>e.id===S)||ue[1];async function ge(){throw Error(`Mercado Pago no está configurado para este entorno.`)}let J=q.priceMonthly,Y=q.priceMonthly===30?240:q.priceMonthly===50?400:560,_e=q.priceMonthly*12-Y,ve=Math.round(Y/12),ye=O===`one_time`?J:A===`annual`?Y:q.priceMonthly,be=ce(24),X=ce(30),xe=(0,k.jsxs)(`div`,{className:`canva-plan-main-wrapper`,children:[y===1&&(0,k.jsxs)(`div`,{className:`canva-plan-container`,children:[(0,k.jsxs)(`div`,{className:`canva-left-panel`,children:[(0,k.jsxs)(`div`,{className:`canva-badge-top`,children:[(0,k.jsx)(b,{size:14,className:`text-purple-600`}),(0,k.jsx)(`span`,{children:`Prueba gratuita de 30 días`})]}),(0,k.jsxs)(`h2`,{className:`canva-title`,children:[`Prueba `,(0,k.jsx)(`span`,{className:`canva-brand-accent`,children:`Qaway Hub`}),` gratis`]}),(0,k.jsx)(`p`,{className:`canva-subtitle`,children:`Elige tu plan. Disfruta 30 días de acceso total sin costo. Puedes cancelar tu suscripción cuando quieras.`}),(0,k.jsx)(`div`,{className:`canva-plans-list`,role:`radiogroup`,"aria-label":`Planes de suscripción`,children:ue.map(e=>{let t=S===e.id;return(0,k.jsxs)(`div`,{role:`radio`,"aria-checked":t,tabIndex:0,onClick:()=>he(e.id),onKeyDown:t=>{(t.key===`Enter`||t.key===` `)&&(t.preventDefault(),he(e.id))},className:`canva-plan-card ${t?`selected`:``}`,children:[(0,k.jsx)(`div`,{className:`canva-radio-indicator`,children:(0,k.jsx)(`div`,{className:`canva-radio-circle ${t?`active`:``}`,children:t&&(0,k.jsx)(`div`,{className:`canva-radio-dot`})})}),(0,k.jsxs)(`div`,{className:`canva-plan-info`,children:[(0,k.jsxs)(`div`,{className:`canva-plan-header`,children:[(0,k.jsx)(`span`,{className:`canva-plan-name`,children:e.name}),e.recommended&&(0,k.jsx)(`span`,{className:`canva-badge-rec`,children:`Recomendado`}),(0,k.jsxs)(`div`,{className:`canva-plan-pricing`,children:[(0,k.jsxs)(`span`,{className:`canva-price`,children:[`S/`,le(e.priceMonthly)]}),(0,k.jsx)(`span`,{className:`canva-period`,children:`/mes`}),(0,k.jsxs)(`span`,{className:`canva-reg-price`,children:[`S/`,e.priceRegular]})]})]}),(0,k.jsxs)(`p`,{className:`canva-plan-desc`,children:[e.subtitle,` · `,e.targetAudience]})]})]},e.id)})}),(0,k.jsxs)(`div`,{className:`canva-cta-block`,children:[(0,k.jsxs)(`button`,{type:`button`,className:`canva-cta-btn`,disabled:r,onClick:()=>x(2),children:[(0,k.jsx)(h,{size:18}),(0,k.jsx)(`span`,{children:r?`Preparando tu prueba…`:`Probarlo gratis 30 días`})]}),(0,k.jsxs)(`p`,{className:`canva-cta-footnote`,children:[(0,k.jsx)(`strong`,{children:`S/ 0 cobrados hoy.`}),` Te enviaremos un recordatorio antes de que termine tu periodo de prueba. Puedes cancelar tu suscripción en cualquier momento con un clic.`]}),(0,k.jsxs)(`div`,{className:`canva-promo-pill`,children:[(0,k.jsx)(`span`,{className:`canva-gift-emoji`,children:`🎁`}),(0,k.jsxs)(`span`,{children:[(0,k.jsx)(`strong`,{children:`Incluye 3 Meses Gratis`}),` de Catálogo Web Público`]})]})]})]}),(0,k.jsxs)(`div`,{className:`canva-right-panel`,children:[(0,k.jsxs)(`div`,{className:`canva-table-wrapper`,children:[(0,k.jsxs)(`table`,{className:`canva-table`,children:[(0,k.jsx)(`thead`,{children:(0,k.jsxs)(`tr`,{children:[(0,k.jsx)(`th`,{className:`th-feature`,children:`Beneficios prémium`}),ue.map(e=>{let t=S===e.id;return(0,k.jsxs)(`th`,{onClick:()=>he(e.id),className:`th-plan ${t?`col-highlight`:``}`,children:[(0,k.jsx)(`div`,{className:`th-plan-badge`,children:e.name}),(0,k.jsxs)(`div`,{className:`th-plan-sub`,children:[`S/`,le(e.priceMonthly),`/m`]})]},e.id)})]})}),(0,k.jsx)(`tbody`,{children:de.map((e,t)=>!T&&!e.visibleInitially?null:(0,k.jsxs)(`tr`,{className:`tr-row ${e.highlightBadge?`row-highlight`:``}`,children:[(0,k.jsx)(`td`,{className:`td-feature`,children:(0,k.jsxs)(`div`,{className:`td-feature-content`,children:[(0,k.jsx)(`span`,{children:e.name}),e.info&&(0,k.jsx)(`span`,{className:`td-info-tooltip`,title:e.info,children:(0,k.jsx)(_,{size:13,className:`text-slate-400 hover:text-slate-600 inline ml-1`})})]})}),(0,k.jsx)(`td`,{className:`td-value ${S===`basico`?`col-highlight`:``}`,children:(0,k.jsx)(j,{val:e.basico})}),(0,k.jsx)(`td`,{className:`td-value ${S===`intermedio`?`col-highlight`:``}`,children:(0,k.jsx)(j,{val:e.intermedio})}),(0,k.jsx)(`td`,{className:`td-value ${S===`premium`?`col-highlight`:``}`,children:(0,k.jsx)(j,{val:e.premium})})]},t))})]}),!T&&(0,k.jsx)(`div`,{className:`canva-fade-overlay`,"aria-hidden":`true`})]}),(0,k.jsx)(`div`,{className:`canva-expand-bar`,children:(0,k.jsx)(`button`,{type:`button`,className:`canva-expand-btn`,onClick:()=>D(e=>!e),"aria-expanded":T,children:T?(0,k.jsxs)(k.Fragment,{children:[(0,k.jsx)(`span`,{children:`Ver menos beneficios`}),(0,k.jsx)(f,{size:16})]}):(0,k.jsxs)(k.Fragment,{children:[(0,k.jsx)(`span`,{children:`Ver más beneficios`}),(0,k.jsx)(ee,{size:16})]})})})]})]}),y===2&&(0,k.jsxs)(`div`,{className:`canva-sub2-wrapper`,children:[(0,k.jsxs)(`div`,{className:`canva-sub2-topbar`,children:[(0,k.jsxs)(`button`,{type:`button`,className:`canva-sub2-back-btn`,onClick:()=>x(1),children:[(0,k.jsx)(d,{size:20,strokeWidth:2.5}),(0,k.jsx)(`span`,{children:`Atrás`})]}),a&&(0,k.jsxs)(`button`,{type:`button`,className:`canva-sub2-close-btn`,onClick:a,children:[(0,k.jsx)(w,{size:18}),(0,k.jsx)(`span`,{children:`Cerrar`})]})]}),(0,k.jsxs)(`div`,{className:`canva-sub2-grid`,children:[(0,k.jsxs)(`div`,{className:`canva-sub2-left`,children:[(0,k.jsx)(`h2`,{className:`canva-sub2-title`,children:`Elige tu plan`}),(0,k.jsxs)(`div`,{className:`canva-tabs-wrapper`,children:[(0,k.jsxs)(`div`,{className:`canva-tab-pill-box`,children:[(0,k.jsx)(`span`,{className:`canva-badge-trial-top`,children:`Prueba gratis`}),(0,k.jsx)(`button`,{type:`button`,className:`canva-tab-switch ${O===`recurring`?`active`:``}`,onClick:()=>se(`recurring`),children:`Pago recurrente`})]}),(0,k.jsx)(`button`,{type:`button`,className:`canva-tab-switch ${O===`one_time`?`active`:``}`,onClick:()=>se(`one_time`),children:`Pago único`})]}),O===`recurring`?(0,k.jsxs)(`div`,{className:`canva-sub2-bullets`,children:[(0,k.jsxs)(`div`,{className:`canva-sub2-bullet`,children:[(0,k.jsx)(u,{size:18,className:`canva-check-green`,strokeWidth:2.8}),(0,k.jsx)(`span`,{children:`Gratis 30 días. Puedes cancelar cuando quieras.`})]}),(0,k.jsxs)(`div`,{className:`canva-sub2-bullet`,children:[(0,k.jsx)(u,{size:18,className:`canva-check-green`,strokeWidth:2.8}),(0,k.jsx)(`span`,{children:`Te avisaremos antes de que termine tu prueba`})]})]}):(0,k.jsxs)(`div`,{className:`canva-sub2-bullets`,children:[(0,k.jsxs)(`div`,{className:`canva-sub2-bullet`,children:[(0,k.jsx)(u,{size:18,className:`canva-check-green`,strokeWidth:2.8}),(0,k.jsxs)(`span`,{children:[(0,k.jsx)(`strong`,{children:`Sin renovación automática:`}),` Pagas únicamente por el mes que decidas utilizar el sistema.`]})]}),(0,k.jsxs)(`div`,{className:`canva-sub2-bullet`,children:[(0,k.jsx)(u,{size:18,className:`canva-check-green`,strokeWidth:2.8}),(0,k.jsxs)(`span`,{children:[(0,k.jsx)(`strong`,{children:`Tus datos nunca se pierden:`}),` Al vencer los 30 días, tu catálogo y registros se conservan seguros para cuando decidas reactivar.`]})]})]}),O===`recurring`?(0,k.jsxs)(`div`,{className:`canva-freq-cards-list`,role:`radiogroup`,"aria-label":`Frecuencia de pago`,children:[(0,k.jsxs)(`div`,{className:`canva-freq-card ${A===`monthly`?`selected`:``}`,onClick:()=>M(`monthly`),role:`radio`,"aria-checked":A===`monthly`,tabIndex:0,children:[(0,k.jsx)(`div`,{className:`canva-freq-radio`,children:(0,k.jsx)(`div`,{className:`canva-freq-circle ${A===`monthly`?`active`:``}`,children:A===`monthly`&&(0,k.jsx)(`div`,{className:`canva-freq-dot`})})}),(0,k.jsxs)(`div`,{className:`canva-freq-details`,children:[(0,k.jsx)(`span`,{className:`canva-freq-name`,children:`Mensual`}),(0,k.jsxs)(`span`,{className:`canva-freq-cost`,children:[`S/`,le(q.priceMonthly)]})]})]}),(0,k.jsxs)(`div`,{className:`canva-freq-card ${A===`annual`?`selected`:``}`,onClick:()=>M(`annual`),role:`radio`,"aria-checked":A===`annual`,tabIndex:0,children:[(0,k.jsx)(`div`,{className:`canva-freq-radio`,children:(0,k.jsx)(`div`,{className:`canva-freq-circle ${A===`annual`?`active`:``}`,children:A===`annual`&&(0,k.jsx)(`div`,{className:`canva-freq-dot`})})}),(0,k.jsxs)(`div`,{className:`canva-freq-details`,children:[(0,k.jsxs)(`div`,{className:`canva-freq-header-line`,children:[(0,k.jsx)(`span`,{className:`canva-freq-name`,children:`Anual`}),(0,k.jsxs)(`span`,{className:`canva-offer-tag`,children:[`MEJOR OFERTA - Ahorra S/`,_e]})]}),(0,k.jsxs)(`div`,{className:`canva-freq-cost`,children:[`S/`,Y,` `,(0,k.jsxs)(`span`,{className:`canva-freq-month-part`,children:[`(S/`,ve,` al mes)`]})]})]})]})]}):(0,k.jsx)(`div`,{className:`canva-freq-cards-list`,role:`radiogroup`,"aria-label":`Duración de pago único`,children:(0,k.jsxs)(`div`,{className:`canva-freq-card selected`,role:`radio`,"aria-checked":!0,tabIndex:0,children:[(0,k.jsx)(`div`,{className:`canva-freq-radio`,children:(0,k.jsx)(`div`,{className:`canva-freq-circle active`,children:(0,k.jsx)(`div`,{className:`canva-freq-dot`})})}),(0,k.jsxs)(`div`,{className:`canva-freq-details`,children:[(0,k.jsxs)(`div`,{className:`canva-freq-header-line`,children:[(0,k.jsx)(`span`,{className:`canva-freq-name`,children:`1 mes de acceso prepago`}),(0,k.jsx)(`span`,{className:`canva-offer-tag bg-blue-600`,children:`PAGO ÚNICO`})]}),(0,k.jsxs)(`span`,{className:`canva-freq-cost`,children:[`S/`,le(q.priceMonthly),` · Sin suscripción recurrente`]})]})]})})]}),(0,k.jsxs)(`div`,{className:`canva-sub2-right`,children:[O===`recurring`?(0,k.jsxs)(`div`,{className:`canva-card-timeline`,children:[(0,k.jsxs)(`div`,{className:`canva-tl-step`,children:[(0,k.jsxs)(`div`,{className:`canva-tl-indicator`,children:[(0,k.jsx)(`div`,{className:`canva-tl-node node-green`,children:(0,k.jsx)(g,{size:16,strokeWidth:2.4})}),(0,k.jsx)(`div`,{className:`canva-tl-bar bar-green`})]}),(0,k.jsxs)(`div`,{className:`canva-tl-content`,children:[(0,k.jsx)(`strong`,{className:`canva-tl-date`,children:`Hoy`}),(0,k.jsxs)(`p`,{className:`canva-tl-text`,children:[`Accede gratis a todo lo que `,q.name,` tiene para ofrecer`]})]})]}),(0,k.jsxs)(`div`,{className:`canva-tl-step`,children:[(0,k.jsxs)(`div`,{className:`canva-tl-indicator`,children:[(0,k.jsx)(`div`,{className:`canva-tl-node node-gray`,children:(0,k.jsx)(c,{size:16,strokeWidth:2.4})}),(0,k.jsx)(`div`,{className:`canva-tl-bar bar-gray`})]}),(0,k.jsxs)(`div`,{className:`canva-tl-content`,children:[(0,k.jsx)(`strong`,{className:`canva-tl-date`,children:be}),(0,k.jsx)(`p`,{className:`canva-tl-text`,children:`Te recordaremos cuando tu prueba esté por terminar.`})]})]}),(0,k.jsxs)(`div`,{className:`canva-tl-step`,children:[(0,k.jsx)(`div`,{className:`canva-tl-indicator`,children:(0,k.jsx)(`div`,{className:`canva-tl-node node-gold`,children:(0,k.jsx)(h,{size:16,strokeWidth:2.4})})}),(0,k.jsxs)(`div`,{className:`canva-tl-content`,children:[(0,k.jsx)(`strong`,{className:`canva-tl-date`,children:X}),(0,k.jsx)(`p`,{className:`canva-tl-text`,children:`A menos que canceles tu plan, lo renovaremos de forma automática.`})]})]})]}):(0,k.jsxs)(`div`,{className:`canva-card-plan-info`,children:[(0,k.jsxs)(`div`,{className:`canva-plan-info-header`,children:[(0,k.jsx)(`h3`,{className:`canva-plan-info-title`,children:`Información del plan`}),(0,k.jsx)(`span`,{className:`canva-pill-prepago`,children:`Prepago`})]}),(0,k.jsxs)(`div`,{className:`canva-plan-info-body`,children:[(0,k.jsx)(`div`,{className:`canva-plan-avatar`,children:(0,k.jsx)(h,{size:22,className:`text-purple-600`})}),(0,k.jsxs)(`div`,{className:`canva-plan-info-text`,children:[(0,k.jsxs)(`strong`,{className:`canva-plan-info-name`,children:[`Qaway Hub · `,q.name]}),(0,k.jsx)(`span`,{className:`canva-plan-info-sub`,children:`Acceso total por 30 días`}),(0,k.jsx)(`span`,{className:`canva-plan-info-users`,children:`1 usuario administrador incluido`})]})]}),(0,k.jsxs)(`div`,{className:`canva-plan-prepago-perks`,children:[(0,k.jsxs)(`div`,{className:`canva-prepago-perk-item`,children:[(0,k.jsx)(u,{size:14,className:`text-emerald-600 shrink-0`,strokeWidth:2.6}),(0,k.jsx)(`span`,{children:`Acceso completo a inventario y ventas por 30 días`})]}),(0,k.jsxs)(`div`,{className:`canva-prepago-perk-item`,children:[(0,k.jsx)(u,{size:14,className:`text-emerald-600 shrink-0`,strokeWidth:2.6}),(0,k.jsx)(`span`,{children:`Sin cobros automáticos posteriores a tu tarjeta o Yape`})]}),(0,k.jsxs)(`div`,{className:`canva-prepago-perk-item`,children:[(0,k.jsx)(u,{size:14,className:`text-emerald-600 shrink-0`,strokeWidth:2.6}),(0,k.jsx)(`span`,{children:`Catálogo y registros guardados intactos tras vencer el mes`})]})]})]}),(0,k.jsxs)(`div`,{className:`canva-card-summary`,children:[(0,k.jsxs)(`div`,{className:`canva-summary-line-top`,children:[(0,k.jsxs)(`div`,{className:`canva-sum-left`,children:[(0,k.jsx)(`span`,{className:`canva-sum-title`,children:`A pagar hoy`}),O===`recurring`?(0,k.jsx)(`span`,{className:`canva-trial-pill`,children:`Prueba gratis de 30 días`}):(0,k.jsx)(`span`,{className:`canva-trial-pill canva-pill-prepago`,children:`Acceso prepago`})]}),(0,k.jsx)(`span`,{className:`canva-sum-zero`,children:O===`recurring`?`S/ 0`:`S/ ${J}`})]}),O===`recurring`?(0,k.jsxs)(`div`,{className:`canva-summary-line-next`,children:[(0,k.jsxs)(`span`,{className:`canva-next-date`,children:[`Próxima fecha de cobro: `,X]}),(0,k.jsxs)(`span`,{className:`canva-next-price`,children:[`S/`,A===`annual`?Y:q.priceMonthly]})]}):(0,k.jsxs)(`div`,{className:`canva-summary-line-next`,children:[(0,k.jsx)(`span`,{className:`canva-next-date`,children:`Periodo: 30 días desde la activación`}),(0,k.jsx)(`span`,{className:`canva-next-price`,children:`Sin renovación`})]}),(0,k.jsx)(`button`,{type:`button`,className:`canva-sub2-btn-submit`,disabled:r,onClick:()=>x(3),children:(0,k.jsx)(`span`,{children:`Siguiente`})}),(0,k.jsxs)(`p`,{className:`canva-sub2-legal`,children:[`Al continuar, aceptas las `,(0,k.jsx)(`a`,{href:`#terminos`,onClick:e=>e.preventDefault(),children:`Condiciones de uso de Qaway Lab`}),` y confirmas que leíste nuestra `,(0,k.jsx)(`a`,{href:`#privacidad`,onClick:e=>e.preventDefault(),children:`Política de privacidad`}),`.`]})]})]})]})]}),y===3&&(0,k.jsxs)(`div`,{className:`canva-sub2-wrapper`,children:[(0,k.jsxs)(`div`,{className:`canva-sub2-topbar`,children:[(0,k.jsxs)(`button`,{type:`button`,className:`canva-sub2-back-btn`,onClick:()=>x(2),children:[(0,k.jsx)(d,{size:20,strokeWidth:2.5}),(0,k.jsx)(`span`,{children:`Atrás`})]}),a&&(0,k.jsxs)(`button`,{type:`button`,className:`canva-sub2-close-btn`,onClick:a,children:[(0,k.jsx)(w,{size:18}),(0,k.jsx)(`span`,{children:`Cerrar`})]})]}),(0,k.jsxs)(`div`,{className:`canva-sub2-grid`,children:[(0,k.jsxs)(`div`,{className:`canva-sub2-left`,children:[(0,k.jsx)(`h2`,{className:`canva-sub2-title`,children:O===`recurring`?`Prueba Qaway Hub gratis`:`Finaliza tu compra`}),(0,k.jsx)(`p`,{className:`canva-pay-subtitle`,children:`Selecciona una opción de pago`}),(0,k.jsxs)(`div`,{className:`canva-pay-accordion`,children:[(0,k.jsxs)(`div`,{className:`canva-pay-card ${F===`card`?`open`:``}`,children:[(0,k.jsxs)(`div`,{className:`canva-pay-header`,onClick:()=>I(e=>e===`card`?null:`card`),role:`button`,tabIndex:0,children:[(0,k.jsxs)(`div`,{className:`canva-pay-header-left`,children:[(0,k.jsx)(`div`,{className:`canva-freq-circle ${F===`card`?`active`:``}`,children:F===`card`&&(0,k.jsx)(`div`,{className:`canva-freq-dot`})}),(0,k.jsx)(m,{size:20,className:`text-slate-700`}),(0,k.jsx)(`span`,{className:`canva-pay-method-title`,children:`Tarjeta de crédito o débito`})]}),(0,k.jsxs)(`div`,{className:`canva-card-badges`,children:[(0,k.jsx)(`span`,{className:`badge-card badge-visa`,children:`VISA`}),(0,k.jsx)(`span`,{className:`badge-card badge-mc`,children:`MC`}),(0,k.jsx)(`span`,{className:`badge-card badge-amex`,children:`AMEX`})]})]}),F===`card`&&(0,k.jsxs)(`div`,{className:`canva-pay-body`,children:[(0,k.jsxs)(`div`,{className:`canva-input-group`,children:[(0,k.jsx)(`label`,{className:`canva-input-label`,children:`Nombre que figura en la tarjeta`}),(0,k.jsxs)(`div`,{className:`canva-input-wrap`,children:[(0,k.jsx)(oe,{size:18,className:`canva-input-icon`}),(0,k.jsx)(`input`,{type:`text`,placeholder:`p. ej., Juan Pérez`,value:V.name,onChange:e=>H({...V,name:e.target.value}),className:`canva-input-field`})]})]}),(0,k.jsxs)(`div`,{className:`canva-input-group`,children:[(0,k.jsx)(`label`,{className:`canva-input-label`,children:`Número de tarjeta`}),(0,k.jsxs)(`div`,{className:`canva-input-wrap`,children:[(0,k.jsx)(m,{size:18,className:`canva-input-icon`}),(0,k.jsx)(`input`,{type:`text`,maxLength:19,placeholder:`0000 0000 0000 0000`,value:V.number,onChange:e=>H({...V,number:e.target.value}),className:`canva-input-field`})]})]}),(0,k.jsxs)(`div`,{className:`canva-grid-2col`,children:[(0,k.jsxs)(`div`,{className:`canva-input-group`,children:[(0,k.jsx)(`label`,{className:`canva-input-label`,children:`Fecha de caducidad`}),(0,k.jsxs)(`div`,{className:`canva-input-wrap`,children:[(0,k.jsx)(l,{size:18,className:`canva-input-icon`}),(0,k.jsx)(`input`,{type:`text`,maxLength:5,placeholder:`MM/AA`,value:V.expiry,onChange:e=>H({...V,expiry:e.target.value}),className:`canva-input-field`})]})]}),(0,k.jsxs)(`div`,{className:`canva-input-group`,children:[(0,k.jsx)(`label`,{className:`canva-input-label`,children:`Código de seguridad (CVV)`}),(0,k.jsxs)(`div`,{className:`canva-input-wrap`,children:[(0,k.jsx)(v,{size:18,className:`canva-input-icon`}),(0,k.jsx)(`input`,{type:`password`,maxLength:4,placeholder:`CVV`,value:V.cvc,onChange:e=>H({...V,cvc:e.target.value}),className:`canva-input-field`})]})]})]}),(0,k.jsxs)(`div`,{className:`canva-input-group`,children:[(0,k.jsx)(`label`,{className:`canva-input-label`,children:`Correo electrónico`}),(0,k.jsxs)(`div`,{className:`canva-input-wrap`,children:[(0,k.jsx)(re,{size:18,className:`canva-input-icon`}),(0,k.jsx)(`input`,{type:`email`,placeholder:`nombre@ejemplo.com`,value:V.email,onChange:e=>H({...V,email:e.target.value}),className:`canva-input-field`})]})]}),(0,k.jsxs)(`div`,{className:`canva-input-group`,children:[(0,k.jsx)(`label`,{className:`canva-input-label`,children:`País`}),(0,k.jsxs)(`div`,{className:`canva-select-country`,children:[(0,k.jsx)(`span`,{className:`canva-flag`,children:`🇵🇪`}),(0,k.jsx)(`span`,{className:`canva-country-name`,children:`Perú`})]})]}),(0,k.jsxs)(`div`,{className:`canva-pay-card-notice`,children:[(0,k.jsx)(_,{size:16,className:`text-slate-400 shrink-0 mt-0.5`}),(0,k.jsx)(`p`,{children:`Es posible que autoricemos un cargo temporal por un importe simbólico en tu tarjeta para comprobar que funciona. No te preocupes, te lo reembolsaremos enseguida.`})]})]})]}),(0,k.jsxs)(`div`,{className:`canva-pay-card ${F===`yape`?`open`:``}`,children:[(0,k.jsxs)(`div`,{className:`canva-pay-header`,onClick:()=>I(e=>e===`yape`?null:`yape`),role:`button`,tabIndex:0,children:[(0,k.jsxs)(`div`,{className:`canva-pay-header-left`,children:[(0,k.jsx)(`div`,{className:`canva-freq-circle ${F===`yape`?`active`:``}`,children:F===`yape`&&(0,k.jsx)(`div`,{className:`canva-freq-dot`})}),(0,k.jsx)(`div`,{className:`canva-yape-icon-badge`,children:(0,k.jsx)(`span`,{children:`Y`})}),(0,k.jsx)(`span`,{className:`canva-pay-method-title`,children:`Yape`})]}),(0,k.jsx)(`div`,{className:`canva-yape-tag`,children:(0,k.jsx)(`span`,{children:`Perú`})})]}),F===`yape`&&(0,k.jsx)(`div`,{className:`canva-pay-body`,children:L===`input`?(0,k.jsxs)(k.Fragment,{children:[(0,k.jsxs)(`div`,{className:`canva-input-group`,children:[(0,k.jsx)(`label`,{className:`canva-input-label`,children:`Nombre y apellido`}),(0,k.jsxs)(`div`,{className:`canva-input-wrap`,children:[(0,k.jsx)(oe,{size:18,className:`canva-input-icon`}),(0,k.jsx)(`input`,{type:`text`,placeholder:`p. ej., Ana Morales`,value:U.name,onChange:e=>W({...U,name:e.target.value}),className:`canva-input-field`})]})]}),(0,k.jsxs)(`div`,{className:`canva-input-group`,children:[(0,k.jsx)(`label`,{className:`canva-input-label`,children:`Número de celular Yape`}),(0,k.jsxs)(`div`,{className:`canva-input-wrap`,children:[(0,k.jsx)(`span`,{className:`canva-phone-prefix`,children:`+51`}),(0,k.jsx)(`input`,{type:`tel`,maxLength:9,placeholder:`987 654 321`,value:U.phone,onChange:e=>W({...U,phone:e.target.value.replace(/\D/g,``)}),className:`canva-input-field canva-input-with-prefix`}),(0,k.jsx)(ie,{size:18,className:`canva-input-icon-right`})]})]}),(0,k.jsxs)(`div`,{className:`canva-input-group`,children:[(0,k.jsx)(`label`,{className:`canva-input-label`,children:`Correo electrónico`}),(0,k.jsxs)(`div`,{className:`canva-input-wrap`,children:[(0,k.jsx)(re,{size:18,className:`canva-input-icon`}),(0,k.jsx)(`input`,{type:`email`,placeholder:`nombre@ejemplo.com`,value:U.email,onChange:e=>W({...U,email:e.target.value}),className:`canva-input-field`})]})]}),(0,k.jsxs)(`div`,{className:`canva-input-group`,children:[(0,k.jsx)(`label`,{className:`canva-input-label`,children:`País`}),(0,k.jsxs)(`div`,{className:`canva-select-country`,children:[(0,k.jsx)(`span`,{className:`canva-flag`,children:`🇵🇪`}),(0,k.jsx)(`span`,{className:`canva-country-name`,children:`Perú`})]})]}),(0,k.jsxs)(`div`,{className:`canva-pay-card-notice yape-notice`,children:[(0,k.jsx)(_,{size:16,className:`text-purple-600 shrink-0 mt-0.5`}),(0,k.jsx)(`p`,{children:`Al hacer clic en el botón te enviaremos una notificación push directa a tu app Yape para que apruebes la suscripción sin ingresar claves aquí.`})]})]}):(0,k.jsxs)(`div`,{className:`canva-yape-approval-card`,children:[(0,k.jsxs)(`div`,{className:`canva-yape-timer-banner`,children:[(0,k.jsxs)(`div`,{className:`canva-timer-left`,children:[(0,k.jsx)(te,{size:18,className:`text-sky-600`}),(0,k.jsx)(`span`,{children:`Tiempo restante para aprobar en Yape:`})]}),(0,k.jsx)(`span`,{className:`canva-timer-digits`,children:K(fe)})]}),(0,k.jsxs)(`div`,{className:`canva-yape-steps-box`,children:[(0,k.jsx)(`h4`,{className:`canva-yape-steps-title`,children:`Sigue estos pasos en tu celular:`}),(0,k.jsxs)(`ol`,{className:`canva-yape-steps-list`,children:[(0,k.jsxs)(`li`,{children:[(0,k.jsx)(`span`,{className:`canva-step-num`,children:`1`}),(0,k.jsxs)(`span`,{children:[`Abre tu app `,(0,k.jsx)(`strong`,{children:`Yape`}),` en tu teléfono.`]})]}),(0,k.jsxs)(`li`,{children:[(0,k.jsx)(`span`,{className:`canva-step-num`,children:`2`}),(0,k.jsx)(`span`,{children:`Toca la campanita de notificaciones o la alerta emergente.`})]}),(0,k.jsxs)(`li`,{children:[(0,k.jsx)(`span`,{className:`canva-step-num`,children:`3`}),(0,k.jsxs)(`span`,{children:[`Aprueba la solicitud de `,(0,k.jsx)(`strong`,{children:`Qaway Hub`}),` (`,O===`recurring`?`S/ 0 cobrado hoy`:`S/ ${J}`,`).`]})]})]})]}),(0,k.jsxs)(`div`,{className:`canva-yape-actions-row`,children:[(0,k.jsx)(`button`,{type:`button`,className:`canva-btn-text-action`,onClick:()=>R(`input`),children:`Cambiar número de celular`}),(0,k.jsx)(`button`,{type:`button`,className:`canva-btn-text-action`,onClick:()=>pe(294),children:`Reenviar notificación`})]})]})})]}),(0,k.jsxs)(`div`,{className:`canva-pay-card ${F===`yape_directo`?`open`:``}`,children:[(0,k.jsxs)(`div`,{className:`canva-pay-header`,onClick:()=>I(e=>e===`yape_directo`?null:`yape_directo`),role:`button`,tabIndex:0,children:[(0,k.jsxs)(`div`,{className:`canva-pay-header-left`,children:[(0,k.jsx)(`div`,{className:`canva-freq-circle ${F===`yape_directo`?`active`:``}`,children:F===`yape_directo`&&(0,k.jsx)(`div`,{className:`canva-freq-dot`})}),(0,k.jsx)(`div`,{className:`canva-yape-icon-badge`,style:{background:`linear-gradient(135deg, #742284 0%, #a21caf 100%)`},children:(0,k.jsx)(`span`,{children:`Y`})}),(0,k.jsx)(`span`,{className:`canva-pay-method-title`,children:`Yape Directo (Confirmación Inmediata)`})]}),(0,k.jsx)(`div`,{className:`canva-yape-tag`,style:{background:`#f5f3ff`,color:`#7c3aed`,border:`1px solid #ddd6fe`},children:(0,k.jsx)(`span`,{children:`Operativo · BCP`})})]}),F===`yape_directo`&&(0,k.jsxs)(`div`,{className:`canva-pay-body`,children:[(0,k.jsxs)(`div`,{style:{background:`#faf5ff`,border:`1px solid #e9d5ff`,borderRadius:`12px`,padding:`14px 16px`,marginBottom:`16px`},children:[(0,k.jsxs)(`div`,{style:{display:`flex`,justifyContent:`space-between`,alignItems:`center`,marginBottom:`8px`},children:[(0,k.jsx)(`span`,{style:{fontSize:`11px`,fontWeight:`700`,color:`#6b21a8`,textTransform:`uppercase`,letterSpacing:`0.05em`},children:`Datos de Cobro Yape`}),(0,k.jsxs)(`span`,{style:{fontSize:`12px`,fontWeight:`800`,color:`#742284`,background:`#f3e8ff`,padding:`2px 8px`,borderRadius:`6px`},children:[`Monto: S/ `,q.priceMonthly===.1?`0.10`:q.priceMonthly]})]}),(0,k.jsxs)(`div`,{style:{display:`grid`,gridTemplateColumns:`1fr 1fr`,gap:`8px`,fontSize:`13px`,color:`#374151`},children:[(0,k.jsxs)(`div`,{children:[(0,k.jsx)(`span`,{style:{fontSize:`10px`,color:`#6b7280`,display:`block`},children:`Número de Yape:`}),(0,k.jsx)(`strong`,{style:{fontSize:`14px`,color:`#111827`,letterSpacing:`0.5px`},children:`930 323 632`})]}),(0,k.jsxs)(`div`,{children:[(0,k.jsx)(`span`,{style:{fontSize:`10px`,color:`#6b7280`,display:`block`},children:`Titular de la cuenta:`}),(0,k.jsx)(`strong`,{style:{fontSize:`13px`,color:`#111827`},children:`Carlos Sandoval`})]})]})]}),(0,k.jsxs)(`div`,{className:`canva-input-group`,children:[(0,k.jsx)(`label`,{className:`canva-input-label`,children:`Tu número de celular Yape`}),(0,k.jsxs)(`div`,{className:`canva-input-wrap`,children:[(0,k.jsx)(`span`,{className:`canva-phone-prefix`,children:`+51`}),(0,k.jsx)(`input`,{type:`tel`,maxLength:9,placeholder:`987 654 321`,value:G.phone,onChange:e=>me({...G,phone:e.target.value.replace(/\D/g,``)}),className:`canva-input-field canva-input-with-prefix`}),(0,k.jsx)(ie,{size:18,className:`canva-input-icon-right`})]})]}),(0,k.jsxs)(`div`,{className:`canva-input-group`,children:[(0,k.jsx)(`label`,{className:`canva-input-label`,children:`Número de Operación o Aprobación Yape`}),(0,k.jsxs)(`div`,{className:`canva-input-wrap`,children:[(0,k.jsx)(ae,{size:18,className:`canva-input-icon`}),(0,k.jsx)(`input`,{type:`text`,maxLength:12,placeholder:`Ej. 123456`,value:G.operationNumber,onChange:e=>me({...G,operationNumber:e.target.value.trim()}),className:`canva-input-field`})]}),(0,k.jsxs)(`span`,{style:{fontSize:`11px`,color:`#6b7280`,marginTop:`4px`,display:`block`},children:[`Lo encuentras en la confirmación de tu app Yape tras transferir los S/ `,q.priceMonthly===.1?`0.10`:q.priceMonthly,`.`]})]}),(0,k.jsxs)(`div`,{className:`canva-pay-card-notice yape-notice`,style:{background:`#f0fdf4`,borderColor:`#bbf7d0`},children:[(0,k.jsx)(u,{size:16,className:`text-emerald-600 shrink-0 mt-0.5`}),(0,k.jsx)(`p`,{style:{color:`#166534`},children:`Al ingresar tu código de operación y confirmar, tu cuenta y acceso a Inventi Pro se activarán de inmediato.`})]})]})]})]})]}),(0,k.jsxs)(`div`,{className:`canva-sub2-right`,children:[O===`recurring`?(0,k.jsxs)(`div`,{className:`canva-card-timeline`,children:[(0,k.jsxs)(`div`,{className:`canva-tl-step`,children:[(0,k.jsxs)(`div`,{className:`canva-tl-indicator`,children:[(0,k.jsx)(`div`,{className:`canva-tl-node node-green`,children:(0,k.jsx)(g,{size:16,strokeWidth:2.4})}),(0,k.jsx)(`div`,{className:`canva-tl-bar bar-green`})]}),(0,k.jsxs)(`div`,{className:`canva-tl-content`,children:[(0,k.jsx)(`strong`,{className:`canva-tl-date`,children:`Hoy`}),(0,k.jsxs)(`p`,{className:`canva-tl-text`,children:[`Accede gratis a todo lo que `,q.name,` tiene para ofrecer`]})]})]}),(0,k.jsxs)(`div`,{className:`canva-tl-step`,children:[(0,k.jsxs)(`div`,{className:`canva-tl-indicator`,children:[(0,k.jsx)(`div`,{className:`canva-tl-node node-gray`,children:(0,k.jsx)(c,{size:16,strokeWidth:2.4})}),(0,k.jsx)(`div`,{className:`canva-tl-bar bar-gray`})]}),(0,k.jsxs)(`div`,{className:`canva-tl-content`,children:[(0,k.jsx)(`strong`,{className:`canva-tl-date`,children:be}),(0,k.jsx)(`p`,{className:`canva-tl-text`,children:`Te recordaremos cuando tu prueba esté por terminar.`})]})]}),(0,k.jsxs)(`div`,{className:`canva-tl-step`,children:[(0,k.jsx)(`div`,{className:`canva-tl-indicator`,children:(0,k.jsx)(`div`,{className:`canva-tl-node node-gold`,children:(0,k.jsx)(h,{size:16,strokeWidth:2.4})})}),(0,k.jsxs)(`div`,{className:`canva-tl-content`,children:[(0,k.jsx)(`strong`,{className:`canva-tl-date`,children:X}),(0,k.jsx)(`p`,{className:`canva-tl-text`,children:`A menos que canceles tu plan, lo renovaremos de forma automática.`})]})]})]}):(0,k.jsxs)(`div`,{className:`canva-card-plan-info`,children:[(0,k.jsxs)(`div`,{className:`canva-plan-info-header`,children:[(0,k.jsx)(`h3`,{className:`canva-plan-info-title`,children:`Información del plan`}),(0,k.jsx)(`span`,{className:`canva-pill-prepago`,children:`Prepago`})]}),(0,k.jsxs)(`div`,{className:`canva-plan-info-body`,children:[(0,k.jsx)(`div`,{className:`canva-plan-avatar`,children:(0,k.jsx)(h,{size:22,className:`text-purple-600`})}),(0,k.jsxs)(`div`,{className:`canva-plan-info-text`,children:[(0,k.jsxs)(`strong`,{className:`canva-plan-info-name`,children:[`Qaway Hub · `,q.name]}),(0,k.jsx)(`span`,{className:`canva-plan-info-sub`,children:`Acceso total por 30 días`}),(0,k.jsx)(`span`,{className:`canva-plan-info-users`,children:`1 usuario administrador incluido`})]})]}),(0,k.jsxs)(`div`,{className:`canva-plan-prepago-perks`,children:[(0,k.jsxs)(`div`,{className:`canva-prepago-perk-item`,children:[(0,k.jsx)(u,{size:14,className:`text-emerald-600 shrink-0`,strokeWidth:2.6}),(0,k.jsx)(`span`,{children:`Acceso completo a inventario y ventas por 30 días`})]}),(0,k.jsxs)(`div`,{className:`canva-prepago-perk-item`,children:[(0,k.jsx)(u,{size:14,className:`text-emerald-600 shrink-0`,strokeWidth:2.6}),(0,k.jsx)(`span`,{children:`Sin cobros automáticos posteriores a tu tarjeta o Yape`})]}),(0,k.jsxs)(`div`,{className:`canva-prepago-perk-item`,children:[(0,k.jsx)(u,{size:14,className:`text-emerald-600 shrink-0`,strokeWidth:2.6}),(0,k.jsx)(`span`,{children:`Catálogo y registros guardados intactos tras vencer el mes`})]})]})]}),(0,k.jsxs)(`div`,{className:`canva-card-summary`,children:[(0,k.jsxs)(`div`,{className:`canva-summary-line-top`,children:[(0,k.jsxs)(`div`,{className:`canva-sum-left`,children:[(0,k.jsx)(`span`,{className:`canva-sum-title`,children:`A pagar hoy`}),O===`recurring`?(0,k.jsx)(`span`,{className:`canva-trial-pill`,children:`Prueba gratis de 30 días`}):(0,k.jsx)(`span`,{className:`canva-trial-pill canva-pill-prepago`,children:`Acceso prepago`})]}),(0,k.jsx)(`span`,{className:`canva-sum-zero`,children:O===`recurring`?`S/ 0`:`S/ ${J}`})]}),O===`recurring`?(0,k.jsxs)(`div`,{className:`canva-summary-line-next`,children:[(0,k.jsxs)(`span`,{className:`canva-next-date`,children:[`Próxima fecha de cobro: `,X]}),(0,k.jsxs)(`span`,{className:`canva-next-price`,children:[`S/`,A===`annual`?Y:q.priceMonthly]})]}):(0,k.jsxs)(`div`,{className:`canva-summary-line-next`,children:[(0,k.jsx)(`span`,{className:`canva-next-date`,children:`Periodo: 30 días desde la activación`}),(0,k.jsx)(`span`,{className:`canva-next-price`,children:`Sin renovación`})]}),(0,k.jsx)(`button`,{type:`button`,className:`canva-sub2-btn-submit`,disabled:r||!F,style:F?{}:{opacity:.6,cursor:`not-allowed`,boxShadow:`none`},onClick:async()=>{if(F){if(F===`yape`){if(L===`input`){if(!U.phone||U.phone.length<9){B(`Por favor ingresa tu número de celular Yape (9 dígitos).`);return}B(``),R(`approval`);return}if(n)try{B(``),await n({...q,billingType:O,frequency:O===`recurring`?A:void 0,oneTimeDuration:O===`one_time`?N:void 0,price:O===`recurring`?ye:J,paymentMethod:`yape`,yapeForm:U})}catch(e){B(e?.message||`No se pudo continuar con Yape.`)}return}if(F===`yape_directo`){if(!G.phone||G.phone.length<9){B(`Ingresa tu número de celular Yape (9 dígitos).`);return}if(!G.operationNumber||G.operationNumber.trim().length<4){B(`Ingresa el número de operación o código de aprobación de tu app Yape.`);return}if(n)try{B(``),await n({...q,billingType:O,frequency:O===`recurring`?A:void 0,oneTimeDuration:O===`one_time`?N:void 0,price:O===`recurring`?ye:J,paymentMethod:`yape_directo`,yapeDirectoForm:G})}catch(e){B(e?.message||`No se pudo registrar el pago de Yape Directo.`)}return}if(n)try{B(``);let e=F===`card`?await ge():null;await n({...q,billingType:O,frequency:O===`recurring`?A:void 0,oneTimeDuration:O===`one_time`?N:void 0,price:O===`recurring`?ye:J,paymentMethod:F,cardTokenId:e?.id,cardPaymentMethodId:e?.paymentMethodId,yapeForm:void 0})}catch(e){B(e?.message||`No se pudo iniciar el pago.`)}}},children:F?F===`card`?O===`recurring`?`Obtén tu prueba gratis`:`Pagar y activar ahora`:F===`yape`?L===`input`?`Continuar a aprobación Yape`:`He aprobado en mi app Yape`:`Confirmar pago Yape (S/ ${q.priceMonthly===.1?`0.10`:q.priceMonthly})`:`Selecciona una opción de pago`}),z?(0,k.jsx)(`p`,{className:`canva-sub2-legal`,role:`alert`,children:z}):null,(0,k.jsxs)(`p`,{className:`canva-sub2-legal`,children:[`Al continuar, aceptas las `,(0,k.jsx)(`a`,{href:`#terminos`,onClick:e=>e.preventDefault(),children:`Condiciones de uso de Qaway Lab`}),` y confirmas que leíste nuestra `,(0,k.jsx)(`a`,{href:`#privacidad`,onClick:e=>e.preventDefault(),children:`Política de privacidad`}),`.`]})]})]})]})]}),(0,k.jsx)(`style`,{children:`
        .canva-plan-container {
          display: grid;
          grid-template-columns: 380px 1fr;
          gap: 28px;
          background: #ffffff;
          border-radius: 20px;
          width: 100%;
          text-align: left;
          align-items: start;
        }

        /* Columna Izquierda: Fija / Sticky */
        .canva-left-panel {
          position: sticky;
          top: 0;
          align-self: start;
          padding: 24px 20px 24px 0;
          display: flex;
          flex-direction: column;
          gap: 16px;
        }

        .canva-badge-top {
          display: inline-flex;
          align-items: center;
          gap: 6px;
          background: #f3e8ff;
          color: #7e22ce;
          font-size: 12px;
          font-weight: 700;
          padding: 4px 10px;
          border-radius: 999px;
          width: fit-content;
        }

        .canva-title {
          font-size: 26px;
          font-weight: 800;
          line-height: 1.15;
          letter-spacing: -0.5px;
          color: #0f172a;
          margin: 0;
        }

        .canva-brand-accent {
          background: linear-gradient(135deg, #7c3aed 0%, #a855f7 100%);
          -webkit-background-clip: text;
          -webkit-text-fill-color: transparent;
        }

        .canva-subtitle {
          font-size: 14.5px;
          line-height: 1.5;
          color: #475569;
          margin: 0;
        }

        .canva-plans-list {
          display: flex;
          flex-direction: column;
          gap: 10px;
          margin-top: 4px;
        }

        .canva-plan-card {
          display: flex;
          align-items: flex-start;
          gap: 12px;
          padding: 14px 16px;
          border: 1.5px solid #e2e8f0;
          border-radius: 14px;
          cursor: pointer;
          background: #ffffff;
          transition: all 0.25s cubic-bezier(0.16, 1, 0.3, 1);
        }

        .canva-plan-card:hover {
          border-color: #c084fc;
          background: #faf5ff;
          transform: translateY(-1px);
        }

        .canva-plan-card.selected {
          border-color: #8b5cf6;
          background: #fbf8ff;
          box-shadow: 0 0 0 1px #8b5cf6, 0 4px 14px rgba(139, 92, 246, 0.12);
        }

        .canva-radio-indicator {
          padding-top: 2px;
        }

        .canva-radio-circle {
          width: 20px;
          height: 20px;
          border-radius: 50%;
          border: 2px solid #cbd5e1;
          display: grid;
          place-items: center;
          transition: all 0.2s ease;
        }

        .canva-radio-circle.active {
          border-color: #8b5cf6;
        }

        .canva-radio-dot {
          width: 10px;
          height: 10px;
          border-radius: 50%;
          background: #8b5cf6;
        }

        .canva-plan-info {
          flex: 1;
          min-width: 0;
        }

        .canva-plan-header {
          display: flex;
          align-items: center;
          justify-content: space-between;
          flex-wrap: wrap;
          gap: 6px;
        }

        .canva-plan-name {
          font-size: 16px;
          font-weight: 800;
          color: #0f172a;
        }

        .canva-badge-rec {
          background: #e0e7ff;
          color: #4338ca;
          font-size: 11px;
          font-weight: 700;
          padding: 2px 7px;
          border-radius: 6px;
        }

        .canva-plan-pricing {
          margin-left: auto;
          display: flex;
          align-items: baseline;
          gap: 3px;
        }

        .canva-price {
          font-size: 17px;
          font-weight: 800;
          color: #0f172a;
        }

        .canva-period {
          font-size: 12px;
          color: #64748b;
          font-weight: 600;
        }

        .canva-reg-price {
          font-size: 12px;
          color: #94a3b8;
          text-decoration: line-through;
          margin-left: 4px;
        }

        .canva-plan-desc {
          font-size: 13px;
          color: #64748b;
          margin: 4px 0 0;
          line-height: 1.4;
        }

        .canva-cta-block {
          margin-top: 8px;
          display: flex;
          flex-direction: column;
          gap: 12px;
        }

        .canva-cta-btn {
          width: 100%;
          height: 48px;
          background: linear-gradient(135deg, #7c3aed 0%, #9333ea 100%);
          color: #ffffff;
          border: none;
          border-radius: 12px;
          font-size: 15px;
          font-weight: 700;
          display: flex;
          align-items: center;
          justify-content: center;
          gap: 8px;
          cursor: pointer;
          transition: all 0.25s cubic-bezier(0.16, 1, 0.3, 1);
          box-shadow: 0 4px 14px rgba(124, 58, 237, 0.3);
        }

        .canva-cta-btn:hover:not(:disabled) {
          transform: translateY(-1.5px);
          box-shadow: 0 6px 20px rgba(124, 58, 237, 0.45);
          filter: brightness(1.05);
        }

        .canva-cta-btn:disabled {
          opacity: 0.6;
          cursor: not-allowed;
        }

        .canva-cta-footnote {
          font-size: 12.5px;
          line-height: 1.5;
          color: #64748b;
          margin: 0;
          text-align: center;
        }

        .canva-promo-pill {
          display: flex;
          align-items: center;
          gap: 8px;
          background: #f8fafc;
          border: 1px dashed #cbd5e1;
          border-radius: 10px;
          padding: 8px 12px;
          font-size: 12.5px;
          color: #334155;
        }

        /* Columna Derecha: Tabla Comparativa con Scroll Independiente */
        .canva-right-panel {
          position: relative;
          display: flex;
          flex-direction: column;
          border-left: 1px solid #f1f5f9;
          padding-left: 24px;
          max-height: min(80vh, 760px);
          overflow-y: auto;
          overflow-x: hidden;
          padding-right: 6px;
          scrollbar-width: thin;
          scrollbar-color: #cbd5e1 transparent;
        }

        .canva-right-panel::-webkit-scrollbar {
          width: 6px;
        }

        .canva-right-panel::-webkit-scrollbar-track {
          background: transparent;
        }

        .canva-right-panel::-webkit-scrollbar-thumb {
          background: #cbd5e1;
          border-radius: 999px;
        }

        .canva-table-wrapper {
          position: relative;
          width: 100%;
          overflow: visible;
        }

        .canva-table {
          width: 100%;
          border-collapse: separate;
          border-spacing: 0;
          font-size: 14.5px;
        }

        .canva-table thead tr th {
          position: sticky;
          top: 0;
          z-index: 10;
          padding: 12px 10px;
          font-size: 13px;
          font-weight: 700;
          color: #475569;
          border-bottom: 2px solid #f1f5f9;
          background: #ffffff;
        }

        .th-feature {
          text-align: left;
          width: 44%;
          font-size: 14px;
          font-weight: 800;
          color: #0f172a;
        }

        .th-plan {
          text-align: center;
          width: 18.6%;
          cursor: pointer;
          border-radius: 10px 10px 0 0;
          transition: background 0.2s ease;
        }

        .th-plan:hover {
          background: #faf5ff;
        }

        .th-plan-badge {
          font-size: 13.5px;
          font-weight: 800;
          color: #0f172a;
        }

        .th-plan-sub {
          font-size: 11px;
          color: #64748b;
          font-weight: 600;
          margin-top: 1px;
        }

        .col-highlight {
          background: #faf5ff !important;
          color: #7c3aed !important;
        }

        .tr-row {
          border-bottom: 1px solid #f1f5f9;
          transition: background 0.15s ease;
        }

        .tr-row:hover {
          background: #f8fafc;
        }

        .row-highlight {
          background: #fffdf5;
        }

        .td-feature {
          padding: 11px 10px;
          font-size: 14px;
          font-weight: 500;
          color: #334155;
          border-bottom: 1px solid #f1f5f9;
        }

        .td-feature-content {
          display: flex;
          align-items: center;
          gap: 4px;
        }

        .td-info-tooltip {
          cursor: help;
          display: inline-flex;
          align-items: center;
        }

        .td-value {
          padding: 11px 8px;
          text-align: center;
          font-size: 13.5px;
          color: #1e293b;
          border-bottom: 1px solid #f1f5f9;
        }

        /* Capa Difuminado Blanco al pie de la tabla */
        .canva-fade-overlay {
          position: absolute;
          bottom: 0;
          left: 0;
          right: 0;
          height: 100px;
          background: linear-gradient(to top, #ffffff 15%, rgba(255, 255, 255, 0.9) 60%, rgba(255, 255, 255, 0) 100%);
          pointer-events: none;
        }

        /* Barra de Despliegue */
        .canva-expand-bar {
          padding: 12px 0 0;
          display: flex;
          justify-content: center;
          position: relative;
          z-index: 2;
        }

        .canva-expand-btn {
          display: inline-flex;
          align-items: center;
          gap: 6px;
          background: #f8fafc;
          border: 1px solid #e2e8f0;
          padding: 8px 18px;
          border-radius: 999px;
          font-size: 13.5px;
          font-weight: 700;
          color: #6366f1;
          cursor: pointer;
          transition: all 0.25s cubic-bezier(0.16, 1, 0.3, 1);
        }

        .canva-expand-btn:hover {
          background: #ede9fe;
          color: #5b21b6;
          border-color: #c4b5fd;
          transform: translateY(-1px);
        }

        /* Modal wrapper if requested */
        .canva-modal-backdrop {
          position: fixed;
          inset: 0;
          background: rgba(15, 23, 42, 0.65);
          backdrop-filter: blur(4px);
          display: grid;
          place-items: center;
          z-index: 9999;
          padding: 16px;
        }

        .canva-modal-card {
          background: #ffffff;
          border-radius: 24px;
          max-width: 1080px;
          width: 100%;
          max-height: 90vh;
          overflow-y: auto;
          box-shadow: 0 25px 50px -12px rgba(0, 0, 0, 0.25);
          position: relative;
          padding: 32px;
        }

        .canva-modal-close {
          position: absolute;
          top: 20px;
          right: 20px;
          background: #f1f5f9;
          border: none;
          width: 36px;
          height: 36px;
          border-radius: 50%;
          display: grid;
          place-items: center;
          cursor: pointer;
          color: #475569;
          transition: all 0.2s ease;
        }

        .canva-modal-close:hover {
          background: #e2e8f0;
          color: #0f172a;
        }

        /* Responsive Mobile-First */
        @media (max-width: 900px) {
          .canva-plan-container {
            grid-template-columns: 1fr;
            gap: 24px;
          }

          .canva-left-panel {
            padding: 0;
          }

          .canva-right-panel {
            border-left: none;
            border-top: 1px solid #f1f5f9;
            padding-left: 0;
            padding-top: 20px;
          }

          .canva-table-wrapper {
            overflow-x: auto;
          }

          .canva-table {
            min-width: 520px;
          }
        }

        /* ═══════════════════════════════════════════════════
           ESTILOS SUB-PANTALLA 2 (Frecuencia, Timeline & CTA)
           ═══════════════════════════════════════════════════ */
        .canva-sub2-wrapper {
          width: 100%;
          animation: canvaFadeIn 0.3s cubic-bezier(0.16, 1, 0.3, 1);
        }

        @keyframes canvaFadeIn {
          from { opacity: 0; transform: translateY(6px); }
          to { opacity: 1; transform: translateY(0); }
        }

        .canva-sub2-topbar {
          display: flex;
          align-items: center;
          justify-content: space-between;
          margin-bottom: 24px;
        }

        .canva-sub2-back-btn {
          display: inline-flex;
          align-items: center;
          gap: 6px;
          background: transparent;
          border: none;
          color: #0f172a;
          font-size: 15px;
          font-weight: 700;
          cursor: pointer;
          padding: 6px 10px;
          border-radius: 8px;
          transition: all 0.2s ease;
        }

        .canva-sub2-back-btn:hover {
          background: #f1f5f9;
        }

        .canva-sub2-close-btn {
          display: inline-flex;
          align-items: center;
          gap: 6px;
          background: #f1f5f9;
          border: 1px solid #e2e8f0;
          color: #475569;
          font-size: 13.5px;
          font-weight: 600;
          cursor: pointer;
          padding: 6px 12px;
          border-radius: 8px;
          transition: all 0.2s ease;
        }

        .canva-sub2-close-btn:hover {
          background: #e2e8f0;
          color: #0f172a;
        }

        .canva-sub2-grid {
          display: grid;
          grid-template-columns: 1.05fr 1fr;
          gap: 40px;
          align-items: start;
        }

        .canva-sub2-left {
          display: flex;
          flex-direction: column;
        }

        .canva-sub2-title {
          font-size: 32px;
          font-weight: 800;
          color: #0f172a;
          letter-spacing: -0.8px;
          margin: 0 0 20px;
          line-height: 1.15;
        }

        /* Tabs de Cobro */
        .canva-tabs-wrapper {
          display: flex;
          align-items: center;
          gap: 12px;
          margin-bottom: 20px;
        }

        .canva-tab-pill-box {
          position: relative;
        }

        .canva-badge-trial-top {
          position: absolute;
          top: -9px;
          left: 50%;
          transform: translateX(-50%);
          background: #ef4444;
          color: #ffffff;
          font-size: 10px;
          font-weight: 800;
          padding: 1px 7px;
          border-radius: 999px;
          text-transform: uppercase;
          letter-spacing: 0.3px;
          white-space: nowrap;
          z-index: 2;
        }

        .canva-tab-switch {
          height: 42px;
          padding: 0 22px;
          border-radius: 999px;
          border: 1.5px solid #e2e8f0;
          background: #ffffff;
          font-size: 14px;
          font-weight: 600;
          color: #64748b;
          cursor: pointer;
          transition: all 0.2s cubic-bezier(0.16, 1, 0.3, 1);
        }

        .canva-tab-switch:hover {
          border-color: #cbd5e1;
          color: #334155;
        }

        .canva-tab-switch.active {
          border-color: #8b5cf6;
          color: #0f172a;
          box-shadow: 0 0 0 1px #8b5cf6;
          font-weight: 700;
        }

        /* Bullets */
        .canva-sub2-bullets {
          display: flex;
          flex-direction: column;
          gap: 10px;
          margin-bottom: 24px;
        }

        .canva-sub2-bullet {
          display: flex;
          align-items: center;
          gap: 10px;
          font-size: 14px;
          font-weight: 500;
          color: #334155;
        }

        .canva-check-green {
          color: #10b981;
          flex-shrink: 0;
        }

        /* Freq cards */
        .canva-freq-cards-list {
          display: flex;
          flex-direction: column;
          gap: 12px;
        }

        .canva-freq-card {
          display: flex;
          align-items: center;
          gap: 14px;
          padding: 16px 18px;
          border-radius: 14px;
          border: 1.5px solid #e2e8f0;
          background: #ffffff;
          cursor: pointer;
          transition: all 0.2s cubic-bezier(0.16, 1, 0.3, 1);
          outline: none;
        }

        .canva-freq-card:hover {
          border-color: #cbd5e1;
        }

        .canva-freq-card.selected {
          border-color: #8b5cf6;
          background: #faf5ff;
          box-shadow: 0 0 0 1.5px #8b5cf6;
        }

        .canva-freq-radio {
          display: flex;
          align-items: center;
          justify-content: center;
          flex-shrink: 0;
        }

        .canva-freq-circle {
          width: 20px;
          height: 20px;
          border-radius: 50%;
          border: 2px solid #cbd5e1;
          display: grid;
          place-items: center;
          transition: all 0.15s ease;
        }

        .canva-freq-circle.active {
          border-color: #8b5cf6;
        }

        .canva-freq-dot {
          width: 10px;
          height: 10px;
          border-radius: 50%;
          background: #8b5cf6;
        }

        .canva-freq-details {
          display: flex;
          flex-direction: column;
          flex: 1;
        }

        .canva-freq-name {
          font-size: 15px;
          font-weight: 700;
          color: #0f172a;
        }

        .canva-freq-cost {
          font-size: 14px;
          font-weight: 600;
          color: #475569;
          margin-top: 2px;
        }

        .canva-freq-header-line {
          display: flex;
          align-items: center;
          gap: 8px;
          flex-wrap: wrap;
        }

        .canva-offer-tag {
          background: #8b5cf6;
          color: #ffffff;
          font-size: 10.5px;
          font-weight: 800;
          padding: 2px 8px;
          border-radius: 999px;
          text-transform: uppercase;
          letter-spacing: 0.3px;
        }

        .canva-freq-month-part {
          color: #64748b;
          font-size: 13px;
          font-weight: 500;
        }

        /* Columna Derecha */
        .canva-sub2-right {
          display: flex;
          flex-direction: column;
          gap: 18px;
        }

        .canva-card-timeline, .canva-card-summary {
          background: #ffffff;
          border: 1px solid #e2e8f0;
          border-radius: 16px;
          padding: 22px 24px;
          box-shadow: 0 4px 16px rgba(0, 0, 0, 0.02);
        }

        .canva-card-timeline {
          min-height: 236px;
        }

        .canva-tl-step {
          display: flex;
          gap: 14px;
          position: relative;
        }

        .canva-tl-indicator {
          display: flex;
          flex-direction: column;
          align-items: center;
          width: 32px;
          flex-shrink: 0;
        }

        .canva-tl-node {
          width: 32px;
          height: 32px;
          border-radius: 50%;
          display: grid;
          place-items: center;
          flex-shrink: 0;
        }

        .node-green {
          background: #15803d;
          color: #ffffff;
        }

        .node-gray {
          background: #f1f5f9;
          color: #64748b;
          border: 1px solid #e2e8f0;
        }

        .node-gold {
          background: #fef3c7;
          color: #d97706;
          border: 1px solid #fde68a;
        }

        .canva-tl-bar {
          width: 2px;
          flex: 1;
          min-height: 32px;
          margin: 4px 0;
        }

        .bar-green {
          background: #15803d;
        }

        .bar-gray {
          background: #cbd5e1;
        }

        .canva-tl-content {
          padding-bottom: 20px;
        }

        .canva-tl-date {
          display: block;
          font-size: 14px;
          font-weight: 700;
          color: #0f172a;
          margin-bottom: 2px;
        }

        .canva-tl-text {
          margin: 0;
          font-size: 13px;
          color: #64748b;
          line-height: 1.45;
        }

        /* Resumen de cobro */
        .canva-summary-line-top {
          display: flex;
          align-items: center;
          justify-content: space-between;
          padding-bottom: 12px;
          border-bottom: 1px solid #f1f5f9;
          margin-bottom: 12px;
        }

        .canva-sum-left {
          display: flex;
          align-items: center;
          gap: 10px;
          flex-wrap: wrap;
        }

        .canva-sum-title {
          font-size: 16px;
          font-weight: 800;
          color: #0f172a;
        }

        .canva-trial-pill {
          background: #dcfce7;
          color: #15803d;
          font-size: 11.5px;
          font-weight: 700;
          padding: 2px 9px;
          border-radius: 999px;
        }

        .canva-sum-zero {
          font-size: 20px;
          font-weight: 800;
          color: #0f172a;
        }

        .canva-summary-line-next {
          display: flex;
          align-items: center;
          justify-content: space-between;
          margin-bottom: 16px;
        }

        .canva-next-date {
          font-size: 13px;
          color: #64748b;
        }

        .canva-next-price {
          font-size: 14px;
          font-weight: 700;
          color: #0f172a;
        }

        .canva-sub2-btn-submit {
          width: 100%;
          height: 48px;
          background: #8b5cf6;
          color: #ffffff;
          border: none;
          border-radius: 12px;
          font-size: 15px;
          font-weight: 700;
          cursor: pointer;
          transition: all 0.2s cubic-bezier(0.16, 1, 0.3, 1);
          box-shadow: 0 4px 14px rgba(139, 92, 246, 0.35);
        }

        .canva-sub2-btn-submit:hover {
          background: #7c3aed;
          transform: translateY(-1px);
          box-shadow: 0 6px 18px rgba(124, 58, 237, 0.45);
        }

        .canva-sub2-legal {
          font-size: 11.5px;
          color: #64748b;
          text-align: left;
          margin: 14px 0 0;
          line-height: 1.45;
        }

        .canva-sub2-legal a {
          color: #475569;
          text-decoration: underline;
        }

        /* Tarjeta de Información del Plan Prepago (Imagen 5 de Canva) */
        .canva-card-plan-info {
          background: #ffffff;
          border: 1px solid #e2e8f0;
          border-radius: 16px;
          padding: 22px 24px;
          box-shadow: 0 4px 16px rgba(0, 0, 0, 0.02);
          min-height: 236px;
          display: flex;
          flex-direction: column;
          justify-content: space-between;
        }

        .canva-plan-info-header {
          display: flex;
          align-items: center;
          justify-content: space-between;
          margin-bottom: 12px;
        }

        .canva-plan-info-title {
          font-size: 14.5px;
          font-weight: 700;
          color: #0f172a;
          margin: 0;
        }

        .canva-plan-info-body {
          display: flex;
          align-items: center;
          gap: 14px;
          margin-bottom: 12px;
        }

        .canva-plan-avatar {
          width: 44px;
          height: 44px;
          border-radius: 12px;
          background: #f5f3ff;
          border: 1px solid #ddd6fe;
          display: grid;
          place-items: center;
          flex-shrink: 0;
        }

        .canva-plan-info-text {
          display: flex;
          flex-direction: column;
          gap: 2px;
        }

        .canva-plan-info-name {
          font-size: 14.5px;
          font-weight: 700;
          color: #0f172a;
        }

        .canva-plan-info-sub {
          font-size: 12.5px;
          color: #64748b;
        }

        .canva-plan-info-users {
          font-size: 12px;
          color: #94a3b8;
        }

        .canva-plan-prepago-perks {
          display: flex;
          flex-direction: column;
          gap: 7px;
          padding-top: 12px;
          border-top: 1px solid #f1f5f9;
        }

        .canva-prepago-perk-item {
          display: flex;
          align-items: center;
          gap: 8px;
          font-size: 12.5px;
          color: #334155;
          line-height: 1.4;
        }

        .canva-pill-prepago {
          background: #eff6ff;
          color: #2563eb;
          font-size: 11px;
          font-weight: 700;
          padding: 2px 8px;
          border-radius: 999px;
          border: 1px solid #bfdbfe;
        }

        /* Pantalla 3: Métodos de Pago (Imágenes 1, 2, 3 y 4 de Canva) */
        .canva-pay-subtitle {
          font-size: 14px;
          color: #64748b;
          margin: 4px 0 20px 0;
        }

        .canva-pay-accordion {
          display: flex;
          flex-direction: column;
          gap: 14px;
        }

        .canva-pay-card {
          background: #ffffff;
          border: 1.5px solid #e2e8f0;
          border-radius: 16px;
          overflow: hidden;
          transition: border-color 0.2s cubic-bezier(0.16, 1, 0.3, 1), box-shadow 0.2s cubic-bezier(0.16, 1, 0.3, 1);
        }

        .canva-pay-card.open {
          border-color: #8b5cf6;
          box-shadow: 0 4px 20px rgba(139, 92, 246, 0.08);
        }

        .canva-pay-header {
          display: flex;
          align-items: center;
          justify-content: space-between;
          padding: 16px 20px;
          cursor: pointer;
          user-select: none;
          background: #ffffff;
        }

        .canva-pay-header-left {
          display: flex;
          align-items: center;
          gap: 12px;
        }

        .canva-pay-method-title {
          font-size: 15px;
          font-weight: 700;
          color: #0f172a;
        }

        .canva-card-badges {
          display: flex;
          align-items: center;
          gap: 6px;
        }

        .badge-card {
          font-size: 10px;
          font-weight: 800;
          letter-spacing: 0.5px;
          padding: 2px 6px;
          border-radius: 4px;
          border: 1px solid #cbd5e1;
          color: #475569;
          background: #f8fafc;
        }

        .badge-visa {
          color: #1e3a8a;
          border-color: #93c5fd;
          background: #eff6ff;
        }

        .badge-mc {
          color: #b91c1c;
          border-color: #fca5a5;
          background: #fef2f2;
        }

        .badge-amex {
          color: #0369a1;
          border-color: #7dd3fc;
          background: #f0f9ff;
        }

        /* Yape Icon Badge */
        .canva-yape-icon-badge {
          width: 24px;
          height: 24px;
          border-radius: 6px;
          background: #730076;
          color: #ffffff;
          display: grid;
          place-items: center;
          font-weight: 900;
          font-size: 13px;
        }

        .canva-yape-tag {
          font-size: 11px;
          font-weight: 700;
          color: #730076;
          background: #fdf2f8;
          border: 1px solid #fbcfe8;
          padding: 2px 8px;
          border-radius: 999px;
        }

        .canva-pay-body {
          padding: 8px 20px 22px 20px;
          border-top: 1px solid #f1f5f9;
          display: flex;
          flex-direction: column;
          gap: 14px;
        }

        .canva-input-group {
          display: flex;
          flex-direction: column;
          gap: 6px;
        }

        .canva-input-label {
          font-size: 13px;
          font-weight: 600;
          color: #334155;
        }

        .canva-input-wrap {
          position: relative;
          display: flex;
          align-items: center;
          width: 100%;
        }

        .canva-input-icon {
          position: absolute;
          left: 14px;
          color: #94a3b8;
          pointer-events: none;
        }

        .canva-input-icon-right {
          position: absolute;
          right: 14px;
          color: #94a3b8;
          pointer-events: none;
        }

        .canva-input-field {
          width: 100%;
          height: 44px;
          padding: 0 14px 0 42px;
          background: #ffffff;
          border: 1.5px solid #cbd5e1;
          border-radius: 10px;
          font-size: 14px;
          color: #0f172a;
          outline: none;
          transition: border-color 0.15s ease, box-shadow 0.15s ease;
          font-family: inherit;
        }

        .canva-input-field:focus {
          border-color: #8b5cf6;
          box-shadow: 0 0 0 3px rgba(139, 92, 246, 0.15);
        }

        .canva-input-field::placeholder {
          color: #94a3b8;
        }

        .canva-phone-prefix {
          position: absolute;
          left: 14px;
          font-size: 14px;
          font-weight: 700;
          color: #475569;
          pointer-events: none;
        }

        .canva-input-with-prefix {
          padding-left: 50px !important;
          padding-right: 42px !important;
        }

        .canva-grid-2col {
          display: grid;
          grid-template-columns: 1fr 1fr;
          gap: 12px;
        }

        .canva-select-country {
          display: flex;
          align-items: center;
          gap: 10px;
          height: 44px;
          padding: 0 14px;
          background: #f8fafc;
          border: 1.5px solid #e2e8f0;
          border-radius: 10px;
        }

        .canva-flag {
          font-size: 18px;
        }

        .canva-country-name {
          font-size: 14px;
          font-weight: 600;
          color: #1e293b;
        }

        .canva-pay-card-notice {
          display: flex;
          align-items: flex-start;
          gap: 10px;
          padding: 12px 14px;
          background: #f8fafc;
          border: 1px solid #e2e8f0;
          border-radius: 10px;
          margin-top: 4px;
        }

        .canva-pay-card-notice p {
          margin: 0;
          font-size: 12.5px;
          color: #64748b;
          line-height: 1.45;
        }

        .yape-notice {
          background: #faf5ff;
          border-color: #e9d5ff;
        }

        .yape-notice p {
          color: #6b21a8;
        }

        /* Yape Aprobación Push y Temporizador (Imagen 3 de Canva) */
        .canva-yape-approval-card {
          display: flex;
          flex-direction: column;
          gap: 16px;
        }

        .canva-yape-timer-banner {
          display: flex;
          align-items: center;
          justify-content: space-between;
          background: #f0f9ff;
          border: 1px solid #bae6fd;
          border-radius: 12px;
          padding: 12px 16px;
          color: #0369a1;
          font-size: 13.5px;
          font-weight: 600;
        }

        .canva-timer-left {
          display: flex;
          align-items: center;
          gap: 8px;
        }

        .canva-timer-digits {
          font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
          font-size: 16px;
          font-weight: 800;
          background: #ffffff;
          padding: 4px 10px;
          border-radius: 8px;
          border: 1px solid #bae6fd;
          color: #0284c7;
        }

        .canva-yape-steps-box {
          background: #ffffff;
          border: 1px solid #e2e8f0;
          border-radius: 12px;
          padding: 16px;
        }

        .canva-yape-steps-title {
          font-size: 14px;
          font-weight: 700;
          color: #0f172a;
          margin: 0 0 12px 0;
        }

        .canva-yape-steps-list {
          margin: 0;
          padding: 0;
          list-style: none;
          display: flex;
          flex-direction: column;
          gap: 10px;
        }

        .canva-yape-steps-list li {
          display: flex;
          align-items: flex-start;
          gap: 10px;
          font-size: 13.5px;
          color: #334155;
          line-height: 1.45;
        }

        .canva-step-num {
          width: 22px;
          height: 22px;
          border-radius: 50%;
          background: #730076;
          color: #ffffff;
          display: grid;
          place-items: center;
          font-size: 12px;
          font-weight: 800;
          flex-shrink: 0;
          margin-top: 1px;
        }

        .canva-yape-actions-row {
          display: flex;
          align-items: center;
          justify-content: space-between;
          padding-top: 6px;
        }

        .canva-btn-text-action {
          background: none;
          border: none;
          padding: 0;
          font-size: 12.5px;
          font-weight: 600;
          color: #730076;
          text-decoration: underline;
          cursor: pointer;
          transition: color 0.15s ease;
        }

        .canva-btn-text-action:hover {
          color: #500052;
        }

        @media (max-width: 820px) {
          .canva-sub2-grid {
            grid-template-columns: 1fr;
            gap: 24px;
          }
          .canva-sub2-title {
            font-size: 26px;
          }
          .canva-grid-2col {
            grid-template-columns: 1fr;
          }
        }
      `})]});return i?(0,k.jsx)(`div`,{className:`canva-modal-backdrop`,role:`dialog`,"aria-modal":`true`,children:(0,k.jsxs)(`div`,{className:`canva-modal-card`,children:[a&&(0,k.jsx)(`button`,{type:`button`,className:`canva-modal-close`,onClick:a,"aria-label":`Cerrar`,children:(0,k.jsx)(w,{size:20})}),xe]})}):xe}function j({val:e}){return e===!0?(0,k.jsx)(`div`,{className:`inline-flex items-center justify-center w-5 h-5 rounded-full bg-purple-100 text-purple-700 mx-auto`,children:(0,k.jsx)(u,{size:13,strokeWidth:2.8})}):e===!1?(0,k.jsx)(`span`,{className:`text-slate-300 font-bold`,children:`—`}):(0,k.jsx)(`span`,{className:`font-semibold text-[13px]`,children:e})}var M=[`tu-plan`,`frecuencia`,`pago`,`tu-empresa`,`tu-equipo`,`listo`],N=[`Veterinaria`,`Salud Clínica`,`Retail`,`Gastronomía`,`Contabilidad`,`Finanzas`,`Tecnología`,`Educación`,`Turismo`,`Hospedaje`,`Construcción`,`Inmobiliaria`,`Transporte`,`Logística`,`Manufactura`,`Servicios profesionales`,`Otro`];function P({label:e,placeholder:t,type:n=`text`,value:r,onChange:i,lock:a,disabled:o,required:s,invalid:c,maxLength:l,error:u}){return(0,k.jsxs)(`label`,{className:`field ${c?`invalid`:``}`,children:[(0,k.jsxs)(`span`,{children:[e,s?(0,k.jsx)(`b`,{className:`req`,children:` *`}):null,a?(0,k.jsx)(v,{size:12,style:{display:`inline`,verticalAlign:`middle`,marginLeft:5,color:`#64748b`}}):null]}),(0,k.jsx)(`input`,{type:n,placeholder:t,value:r,onChange:i,readOnly:a,disabled:o,maxLength:l,className:a?`locked`:``}),u?(0,k.jsx)(`em`,{className:`field-error`,children:u}):null]})}function F({label:e,value:t,onChange:n,required:r,invalid:i,placeholder:a,disabled:o,error:s,children:c}){let[l,u]=(0,E.useState)(!1),d=(0,E.useRef)(null),f=E.useMemo(()=>{let e=[];return E.Children.forEach(c,t=>{t&&t.props&&t.props.value!==void 0&&t.props.value!==``&&e.push({value:t.props.value,label:t.props.children||t.props.value})}),e},[c]);(0,E.useEffect)(()=>{function e(e){d.current&&!d.current.contains(e.target)&&u(!1)}if(l)return document.addEventListener(`mousedown`,e),()=>document.removeEventListener(`mousedown`,e)},[l]);let p=f.find(e=>e.value===t);return(0,k.jsxs)(`div`,{className:`field custom-select-field ${i?`invalid`:``}`,ref:d,children:[(0,k.jsxs)(`span`,{children:[e,r?(0,k.jsx)(`b`,{className:`req`,children:` *`}):null]}),(0,k.jsxs)(`button`,{type:`button`,disabled:o,className:`custom-select-trigger ${l?`open`:``} ${i?`invalid`:``}`,onClick:()=>!o&&u(e=>!e),"aria-haspopup":`listbox`,"aria-expanded":l,children:[(0,k.jsx)(`span`,{className:`trigger-label ${t?``:`is-placeholder`}`,children:p?p.label:t||a||`Seleccionar…`}),(0,k.jsx)(ee,{size:16,className:`trigger-chevron ${l?`rotated`:``}`})]}),l&&(0,k.jsx)(`div`,{className:`custom-select-dropdown`,role:`listbox`,children:f.map(e=>{let r=e.value===t;return(0,k.jsxs)(`div`,{role:`option`,"aria-selected":r,className:`custom-select-option ${r?`selected`:``}`,onClick:()=>{n({target:{value:e.value}}),u(!1)},children:[(0,k.jsx)(`span`,{className:`option-dot ${r?`dot-selected`:``}`,"aria-hidden":`true`}),(0,k.jsx)(`span`,{className:`option-text`,children:e.label})]},e.value)})}),s?(0,k.jsx)(`em`,{className:`field-error`,children:s}):null]})}function I({error:e,children:t}){return t?(0,k.jsx)(`div`,{className:`notice ${e?`notice-error`:`notice-ok`}`,children:t}):null}function L(e){let t=(e||``).trim();if(!t)return{prefix:``,digits:``};let n=T.find(e=>t.startsWith(e.dial));if(n)return{prefix:n.dial,digits:t.slice(n.dial.length).trim().replace(/\D/g,``)};let r=t.match(/^(?:\+|00)(\d{1,4})\s*(.*)$/);return r?{prefix:`+`+r[1],digits:r[2].replace(/\D/g,``)}:{prefix:``,digits:t.replace(/\D/g,``)}}function R(){let e=i(),{paso:t}=r(),n=t?String(t).toLowerCase():`tu-plan`,a=!t||n===`tu-plan`||n===`frecuencia`||n===`pago`,c=n===`pago`?3:n===`frecuencia`?2:1,[l,ee]=(0,E.useState)([`inventario`,`crm`,`agenda`]),[d,f]=(0,E.useState)(`intermedio`),[te,m]=(0,E.useState)(null),h=(0,E.useRef)(null),g=(0,E.useRef)(d),_=(0,E.useRef)(`recurring`),v=(0,E.useRef)(null),re=(0,E.useRef)(null),ie=(0,E.useRef)(null),[b,oe]=(0,E.useState)(null),[w,D]=(0,E.useState)(null),[ce,le]=(0,E.useState)(``),[ue,de]=(0,E.useState)([]),[j,R]=(0,E.useState)({name:``,legal:``,ruc:``,country:`Perú`,rubro:``,phone:``,email:``}),[fe,pe]=(0,E.useState)(``),[z,B]=(0,E.useState)([``]),[V,H]=(0,E.useState)(``),[U,W]=(0,E.useState)(``),[G,me]=(0,E.useState)(!1),[K,he]=(0,E.useState)(!0),[q,ge]=(0,E.useState)(!1),[J,Y]=(0,E.useState)(!1),[_e,ve]=(0,E.useState)(null),[ye,be]=(0,E.useState)(``),[X,xe]=(0,E.useState)(!1),[Z,Q]=(0,E.useState)({}),[Se,Ce]=(0,E.useState)(`+51`),we=()=>{if(H(``),n===`tu-cuenta`){e(`/onboarding/tu-empresa`);return}let t=M.indexOf(n);t>=0&&t<M.length-1?e(`/onboarding/${M[t+1]}`):e(`/hub/panel`)},Te=()=>{if(H(``),n===`tu-cuenta`){e(`/onboarding/pago`);return}let t=M.indexOf(n);t>0&&e(`/onboarding/${M[t-1]}`)},Ee=t=>{t===1?e(`/onboarding/tu-plan`):t===2?e(`/onboarding/frecuencia`):t===3&&e(`/onboarding/pago`)};(0,E.useEffect)(()=>{H(``)},[n]);let De=!V.startsWith(`✓`)&&!V.startsWith(`Logo`),Oe=e=>t=>{let n=t.target.value;R(t=>({...t,[e]:n})),Z[e]&&Q(t=>{let n={...t};return n[e]=void 0,n}),V.startsWith(`Completa los campos`)&&H(``)},$=T.find(e=>e.nombre===j.country)||null,ke=$?.maxDigitos||Math.max($?.minDigitos||9,9),Ae=b?.user?.user_metadata||{},je=(Ae.full_name||``).trim().split(/\s+/).filter(Boolean),Me={first:je[0]||``,last:Ae.last_name||je.slice(1).join(` `)||``,email:b?.user?.email||``},Ne=()=>{z.length>=5||B(e=>[...e,``])},Pe=e=>{B(t=>t.filter((t,n)=>n!==e))},Fe=(e,t)=>{B(n=>{let r=[...n];return r[e]=t,r})};(0,E.useEffect)(()=>{(async()=>{try{let{data:{session:r}}=await C.auth.getSession();if(!r){he(!1);return}let{data:i}=await C.from(`core_users`).select(`tenant_id`).eq(`id`,r.user.id).maybeSingle();if(!i){await C.auth.signOut().catch(()=>{}),oe(null),e(`/login`,{replace:!0});return}if(oe(r),r?.user?.email&&le(r.user.email),i.tenant_id){let{data:r}=await C.from(`core_tenants`).select(`*`).eq(`id`,i.tenant_id).single();if(r){D(r);let i=r.content||{},a=i.contact||{},{prefix:o,digits:s}=L(a.phone||``);Ce(o||`+51`);let c=(r.features||{}).rubro||``,l=N.includes(c);if(R({name:r.name||``,legal:r.legal_name||``,ruc:(i.tax_id||``).replace(/\D/g,``),country:a.country||``,rubro:l?c:c?`Otro`:``,phone:s,email:a.email||``}),!l&&c&&pe(c),xe(!!(r.legal_name||i.tax_id)),r.status===`active`){if(n!==`listo`){e(`/hub/panel`,{replace:!0});return}}else if(!t){let{data:t}=await C.from(`hub_tenant_app_subscriptions`).select(`app_id`).eq(`tenant_id`,r.id);t&&t.length>0?e(`/onboarding/tu-equipo`,{replace:!0}):e(`/onboarding/tu-empresa`,{replace:!0})}}}else t||e(`/onboarding/tu-plan`,{replace:!0});let{data:a}=await C.from(`hub_app_catalog_c`).select(`slug`);a&&de(a.map(e=>e.slug))}catch{H(`No se pudo cargar tu cuenta. Comprueba tu conexión e intenta de nuevo.`)}finally{he(!1)}})()},[]),(0,E.useEffect)(()=>{t||e(`/onboarding/tu-plan`,{replace:!0})},[t,e]);function Ie(e,t){return new Promise((n,r)=>{let i=setTimeout(()=>r(Error(`Tiempo de espera agotado. Revisa tu conexión e intenta de nuevo.`)),t);e.then(e=>{clearTimeout(i),n(e)},e=>{clearTimeout(i),r(e)})})}async function Le(e){if(e&&typeof e.context?.json==`function`)try{let t=await e.context.json();if(t?.error)return t.error}catch{}return e?.message||`Error desconocido`}async function Re(e,t,n={}){let r=`logos/${e}/logo.webp`,{error:i}=await C.storage.from(`resources`).upload(r,t,{upsert:!0});if(i)throw i;let{data:a}=C.storage.from(`resources`).getPublicUrl(r),o={...n||{},logo_url:a.publicUrl},{error:s}=await C.from(`core_tenants`).update({branding:o}).eq(`id`,e);if(s)throw s;D(e=>e&&{...e,branding:o}),be(a.publicUrl),W(`Logo actualizado.`)}function ze(){let e={};j.name.trim()||(e.name=`Escribe el nombre comercial de tu empresa.`),j.country||(e.country=`Selecciona tu país.`);let t=T.find(e=>e.nombre===j.country)||null;if(j.rubro?j.rubro===`Otro`&&!fe.trim()&&(e.customRubro=`Escribe tu rubro o actividad específica.`):e.rubro=`Selecciona el rubro de tu empresa.`,j.phone?j.phone.length<(t?.minDigitos||6)?e.phone=`El número necesita al menos ${t?.minDigitos||6} dígitos.`:t?.maxDigitos&&j.phone.length>t.maxDigitos&&(e.phone=`El número de ${t.nombre} tiene como máximo ${t.maxDigitos} dígitos.`):e.phone=`Escribe tu teléfono / WhatsApp.`,j.email.trim()?/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(j.email.trim())||(e.email=`Escribe un correo válido (ej. nombre@empresa.com).`):e.email=`Escribe el correo de contacto.`,X){j.legal.trim()||(e.legal=`Escribe la razón social de la empresa.`);let n=j.ruc.trim();n?t?.rucDigitos&&n.length!==t.rucDigitos&&(e.ruc=`El RUC de ${t.nombre} debe tener exactamente ${t.rucDigitos} dígitos (has ingresado ${n.length}).`):e.ruc=`Escribe el RUC / identificación fiscal.`}return e}function Be(e){let t=e.target.value,n=T.find(e=>e.nombre===t);R(e=>({...e,country:t})),n&&Ce(n.dial),Z.country&&Q(e=>{let t={...e};return t.country=void 0,t}),Z.ruc&&Q(e=>{let t={...e};return t.ruc=void 0,t}),V.startsWith(`Completa los campos`)&&H(``)}function Ve(e){let t=e.target.value.replace(/\D/g,``).slice(0,ke);R(e=>({...e,phone:t})),Z.phone&&Q(e=>{let t={...e};return t.phone=void 0,t}),V.startsWith(`Completa los campos`)&&H(``)}function He(e){let t=e.target.value.replace(/\D/g,``);R(e=>({...e,ruc:t})),Z.ruc&&Q(e=>{let t={...e};return t.ruc=void 0,t}),V.startsWith(`Completa los campos`)&&H(``)}async function Ue(e){H(``),Q({});let t=ze();if(Object.keys(t).length){Q(t);return}ge(!0);try{let t=`${Se} ${j.phone}`.trim(),n={email:j.email.trim(),phone:t,address:``,country:j.country},r=j.rubro===`Otro`?fe.trim():j.rubro,i=w?.id||null;if(w){let{error:e}=await C.from(`core_tenants`).update({name:j.name,legal_name:j.legal||null,content:{tagline:``,contact:n,tax_id:j.ruc||null},features:{...w.features||{},rubro:r,onboarding_completed:!1}}).eq(`id`,w.id);if(e)throw e;D({...w,name:j.name,features:{...w.features||{},rubro:r,onboarding_completed:!1}})}else{let e=j.name.toLowerCase().normalize(`NFD`).replace(/[\u0300-\u036f]/g,``).replace(/[^a-z0-9]+/g,`-`).replace(/^-+|-+$/g,``),{data:t,error:a}=await Ie(C.functions.invoke(`register-brand`,{body:{name:j.name,slug:e,plans:[]}}),45e3),o=a&&await Le(a)||t?.error;if(a||t?.error){if(/slug en uso/i.test(String(o||``))){let{data:e}=await C.from(`core_users`).select(`tenant_id`).eq(`id`,b?.user?.id||``).single(),{data:t}=e?.tenant_id?await C.from(`core_tenants`).select(`*`).eq(`id`,e.tenant_id).single():{data:null};if(t){let e=t.content||{},n=e.contact||{},{prefix:r,digits:a}=L(n.phone||``);r&&Ce(r);let o=(t.features||{}).rubro||``,s=N.includes(o);R(r=>({...r,name:t.name||r.name,country:n.country||r.country,rubro:s?o:o?`Otro`:``,phone:a,email:n.email||r.email,legal:t.legal_name||r.legal,ruc:(e.tax_id||``).replace(/\D/g,``)||r.ruc})),!s&&o&&pe(o),xe(!!(t.legal_name||e.tax_id)),D(t),i=t.id}}if(!i)throw Error(o||`No se pudo registrar la marca.`)}else{if(!t?.tenant)throw Error(`No se pudo registrar la marca.`);let e=t.tenant;i=e.id;let{error:a}=await C.from(`core_tenants`).update({name:j.name,legal_name:j.legal||null,content:{tagline:``,contact:n,tax_id:j.ruc||null},features:{...e.features||{},rubro:r||null,onboarding_completed:!1}}).eq(`id`,i);if(a)throw a;D({...e,name:j.name,legal_name:j.legal||null,content:{tagline:``,contact:n,tax_id:j.ruc||null},features:{...e.features||{},rubro:r||null,onboarding_completed:!1}}),_e&&(await Re(i,_e,e.branding),ve(null))}}if(e){let e=v.current===`yape`||v.current===`yape_directo`,t=h.current||te;if(!t&&!e)throw Error(`Completa primero la autorización de pago.`);let n=g.current||d;e?await Ke(!1,n,{status:`active`,billingType:`one_time`,autoRenew:!1,paymentMethod:v.current,amount:ie.current||.1},i):_.current===`one_time`&&v.current===`card`?await Ge(i,t,n,ie.current,re.current):await We(i,t,n),we()}}catch(e){H(`No se pudo guardar: `+e.message)}finally{ge(!1)}}async function We(e,t,n){let r=l.map(e=>e===`inventory`?`inventario`:e),i=[...new Set(r)],{data:a,error:o}=await C.functions.invoke(`mp-subscription-init`,{body:{tenant_id:e,card_token_id:t,items:i.map(e=>({app_slug:e,plan:n}))}});if(o||a?.error)throw Error(a?.error||await Le(o));if(!a?.preapproval_id)throw Error(`Mercado Pago no devolvió la suscripción.`);await Ke(!1,n,{status:a.status===`authorized`?`trialing`:`pending`,mpPreapprovalId:a.preapproval_id},e)}async function Ge(e,t,n,r,i){let a=l.map(e=>e===`inventory`?`inventario`:e),o=[...new Set(a)],{data:s,error:c}=await C.functions.invoke(`mp-onetime-payment`,{body:{tenant_id:e,plan_id:n,amount:r,card_token_id:t,card_payment_method_id:i,app_slugs:o}});if(c||s?.error)throw Error(s?.error||await Le(c));if(!s?.payment_id)throw Error(`Mercado Pago no devolvió el pago.`);if(s.status!==`approved`)throw Error(`El pago está pendiente de confirmación.`);await Ke(!1,n,{status:`active`,billingType:`one_time`,autoRenew:!1,mpPaymentId:s.payment_id},e)}async function Ke(e,t,n=null,r=null){H(``),ge(!0);try{let i=r||w?.id;if(!i)throw Error(`Primero registra tu empresa.`);let a=t||d||`intermedio`,o={inventory:`inventario`},s=l.map(e=>o[e]||e),c=[...new Set(s)],[u,ee]=await Promise.all([C.from(`hub_app_plan_pricing_c`).select(`app_id, plan, price, currency, is_available`).eq(`plan`,a),C.from(`hub_app_catalog_c`).select(`id, slug`)]),f=u.data||[],p=ee.data||[],te=p.filter(e=>c.includes(e.slug)).map(e=>e.id),m=new Date,h=new Date(m.getTime()+2592e6),g=n?.status||`pending`,ne=new Date(m.getTime()+7776e6),_={basico:30,intermedio:50,premium:70},v=c.map(e=>{let t=p.find(t=>t.slug===e);if(!t)return Promise.resolve();let r=f.find(e=>e.app_id===t.id),o=r?.price?Number(r.price):a===`intermedio`?100:a===`premium`?140:60;return C.from(`hub_tenant_app_subscriptions`).upsert({tenant_id:i,app_id:t.id,plan:a,status:g,billing_type:n?.billingType||`recurring`,auto_renew:n?.autoRenew??!0,mp_payment_id:n?.mpPaymentId||null,trial_started_at:null,trial_ends_at:null,current_period_start:m.toISOString(),current_period_end:h.toISOString(),list_price_at_signup:o,contracted_price:_[a]||50,price_currency:r?.currency||`PEN`,trial_days_granted:0,trial_requires_card:!1,trial_source:null,mp_preapproval_id:n?.mpPreapprovalId||null},{onConflict:`tenant_id,app_id`})});if(await Promise.all(v),n?.status===`pending`)throw Error(`Mercado Pago aún no autorizó la tarjeta.`);if(await C.from(`core_tenants`).update({status:`active`,features:{...w?.features||{},trial_plan:null,trial_started_at:null,trial_ends_at:null,catalog_promo_active:!0,catalog_promo_until:ne.toISOString()}}).eq(`id`,i),D(e=>e&&{...e,status:`active`,features:{...e.features||{},trial_plan:null,trial_started_at:null,trial_ends_at:null,catalog_promo_active:!0,catalog_promo_until:ne.toISOString()}}),b?.user?.id&&w?.id&&te.length>0)try{for(let e of te)await C.from(`core_user_app_roles`).upsert({user_id:b.user.id,tenant_id:w.id,app_id:e,role:`admin`},{onConflict:`user_id,tenant_id,app_id`})}catch{}e&&we()}catch(e){H(`No se pudo guardar: `+e.message)}finally{ge(!1)}}async function qe(){H(``);let e=z.map(e=>e.trim()).filter(Boolean),t=/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/,n=e.find(e=>!t.test(e));if(n){H(`El correo "${n}" no tiene un formato válido.`);return}if(e.length>0&&w){Y(!0);try{let t={inventory:`inventario`},n=l.map(e=>t[e]||e);await Promise.all(e.map(e=>C.functions.invoke(`invite-user`,{body:{email:e,tenant_id:w.id,role:`viewer`,app_slugs:n}})))}catch(e){console.error(`Error enviando invitaciones:`,e)}finally{Y(!1)}}we()}async function Je(e){if(H(``),W(``),!e)return;if(!O(e)){H(`Formato no permitido: usa PNG, JPG o WebP.`);return}be(URL.createObjectURL(e));let t=await se(e,{scale:1,quality:.92,maxEdge:1200});if(!t){H(`No se pudo convertir la imagen a WebP.`);return}if(!w){ve(t),W(`Logo listo: se subirá al guardar tu empresa.`);return}try{await Re(w.id,t,w.branding)}catch(e){H(`No se pudo subir el logo: `+e.message)}}return(0,k.jsxs)(`div`,{className:`onboarding`,children:[(0,k.jsxs)(`main`,{className:a?`step-3-main`:``,children:[K&&(0,k.jsxs)(`section`,{className:`card wide onboarding-skeleton`,children:[(0,k.jsx)(`div`,{className:`sk-line sk-eyebrow`}),(0,k.jsx)(`div`,{className:`sk-line sk-title`}),(0,k.jsx)(`div`,{className:`sk-line sk-desc`}),(0,k.jsx)(`div`,{className:`sk-upload`}),(0,k.jsxs)(`div`,{className:`grid`,children:[(0,k.jsxs)(`div`,{className:`sk-field`,children:[(0,k.jsx)(`div`,{className:`sk-line sk-label`}),(0,k.jsx)(`div`,{className:`sk-input`})]}),(0,k.jsxs)(`div`,{className:`sk-field`,children:[(0,k.jsx)(`div`,{className:`sk-line sk-label`}),(0,k.jsx)(`div`,{className:`sk-input`})]}),(0,k.jsxs)(`div`,{className:`sk-field`,children:[(0,k.jsx)(`div`,{className:`sk-line sk-label`}),(0,k.jsx)(`div`,{className:`sk-input`})]}),(0,k.jsxs)(`div`,{className:`sk-field`,children:[(0,k.jsx)(`div`,{className:`sk-line sk-label`}),(0,k.jsx)(`div`,{className:`sk-input`})]}),(0,k.jsxs)(`div`,{className:`sk-field`,children:[(0,k.jsx)(`div`,{className:`sk-line sk-label`}),(0,k.jsx)(`div`,{className:`sk-input`})]}),(0,k.jsxs)(`div`,{className:`sk-field`,children:[(0,k.jsx)(`div`,{className:`sk-line sk-label`}),(0,k.jsx)(`div`,{className:`sk-input`})]})]}),(0,k.jsxs)(`div`,{className:`sk-field`,style:{marginTop:14},children:[(0,k.jsx)(`div`,{className:`sk-line sk-label`}),(0,k.jsx)(`div`,{className:`sk-input`})]}),(0,k.jsxs)(`div`,{className:`actions`,style:{marginTop:24},children:[(0,k.jsx)(`div`,{className:`sk-line sk-btn`}),(0,k.jsx)(`div`,{className:`sk-line sk-btn`})]})]}),!K&&a&&(0,k.jsxs)(`section`,{className:`card wider canva-onboarding-card`,children:[(0,k.jsx)(A,{selectedPlan:d,onSelectPlan:e=>f(e),subStep:c,onSubStepChange:Ee,onContinue:async t=>{t?.id&&(g.current=t.id,f(t.id)),t?.cardTokenId&&(h.current=t.cardTokenId,m(t.cardTokenId)),t?.billingType&&(_.current=t.billingType),t?.paymentMethod&&(v.current=t.paymentMethod),t?.cardPaymentMethodId&&(re.current=t.cardPaymentMethodId),t?.price&&(ie.current=t.price),e(`/onboarding/tu-empresa`)},loading:q}),(0,k.jsx)(I,{error:De,children:V})]}),!K&&n===`tu-cuenta`&&(0,k.jsxs)(`section`,{className:`card`,children:[(0,k.jsx)(`small`,{className:`eyebrow`,children:b?`TU CUENTA`:`EMPECEMOS`}),(0,k.jsx)(`h1`,{children:b?`Tu cuenta`:`Crea tu cuenta.`}),(0,k.jsx)(`p`,{children:b?`Estos datos se leen de tu cuenta y están bloqueados. No se pueden modificar desde aquí.`:`Primero necesitamos tus datos personales. Después registrarás tu empresa y crearás tu espacio en Qaway Hub.`}),(0,k.jsxs)(`div`,{className:`grid`,children:[(0,k.jsx)(P,{label:`Nombre`,placeholder:`Carlos`,value:b?Me.first:void 0,lock:!!b}),(0,k.jsx)(P,{label:`Apellidos`,placeholder:`Tu apellido`,value:b?Me.last:void 0,lock:!!b})]}),(0,k.jsx)(P,{label:`Correo electrónico`,placeholder:`nombre@empresa.com`,type:`email`,value:b?Me.email:void 0,lock:!!b}),(0,k.jsx)(P,{label:`Contraseña`,placeholder:`Crea una contraseña segura`,type:`password`,value:b?`••••••••`:void 0,lock:!!b}),!b&&(0,k.jsxs)(`label`,{className:`check`,children:[(0,k.jsx)(`input`,{type:`checkbox`,checked:G,onChange:e=>me(e.target.checked)}),` Acepto los términos y condiciones.`]}),(0,k.jsxs)(`div`,{className:`actions`,style:{justifyContent:`space-between`},children:[(0,k.jsxs)(`button`,{className:`secondary`,onClick:Te,style:{display:`inline-flex`,alignItems:`center`,gap:6},children:[(0,k.jsx)(o,{size:16}),(0,k.jsx)(`span`,{children:`Atrás`})]}),(0,k.jsxs)(`button`,{className:`primary`,disabled:!b&&!G,onClick:()=>{b?we():e(`/login`)},style:{display:`inline-flex`,alignItems:`center`,gap:6},children:[(0,k.jsx)(`span`,{children:`Continuar`}),(0,k.jsx)(s,{size:16})]})]})]}),!K&&n===`tu-empresa`&&(0,k.jsxs)(`section`,{className:`card wide`,children:[(0,k.jsx)(`small`,{className:`eyebrow`,children:`TU EMPRESA`}),(0,k.jsx)(`h1`,{children:`Ahora cuéntanos sobre tu marca.`}),(0,k.jsx)(`p`,{children:`Esta información será la base de tu espacio de trabajo. Podrás completarla o modificarla después.`}),(0,k.jsxs)(`div`,{className:`logoUpload`,children:[ye?(0,k.jsx)(`img`,{src:ye,alt:`Logo`,className:`logo-preview-img`}):(0,k.jsx)(`div`,{className:`logo-icon-box`,children:(0,k.jsx)(ne,{size:22,strokeWidth:2})}),(0,k.jsxs)(`section`,{className:`logo-text-section`,children:[(0,k.jsx)(`b`,{children:`Logo de tu empresa`}),(0,k.jsx)(`small`,{children:`PNG, JPG o WebP · Se optimiza automáticamente a WebP`}),U?(0,k.jsxs)(`span`,{className:`logo-note`,children:[(0,k.jsx)(p,{size:13,style:{display:`inline`,verticalAlign:`middle`,marginRight:4}}),U]}):null]}),(0,k.jsxs)(`button`,{type:`button`,className:`btn-upload-logo`,onClick:()=>document.getElementById(`hb-logo-file`).click(),children:[(0,k.jsx)(S,{size:14}),(0,k.jsx)(`span`,{children:`Subir logo`})]}),(0,k.jsx)(`input`,{id:`hb-logo-file`,type:`file`,accept:`.png,.jpg,.jpeg,.webp`,style:{display:`none`},onChange:e=>Je(e.target.files&&e.target.files[0])})]}),(0,k.jsx)(P,{label:`Nombre comercial`,placeholder:`Ej. CoraVet`,value:j.name,onChange:Oe(`name`),required:!0,invalid:!!Z.name,error:Z.name}),(0,k.jsxs)(`div`,{className:`grid`,children:[(0,k.jsx)(F,{label:`País`,value:j.country,onChange:Be,required:!0,invalid:!!Z.country,error:Z.country,placeholder:`Selecciona tu país…`,children:T.map(e=>(0,k.jsx)(`option`,{value:e.nombre,children:e.nombre},e.codigo))}),(0,k.jsx)(F,{label:`Rubro / actividad`,value:j.rubro,onChange:Oe(`rubro`),required:!0,invalid:!!Z.rubro,error:Z.rubro,placeholder:`Selecciona tu rubro…`,children:N.map(e=>(0,k.jsx)(`option`,{value:e,children:e},e))})]}),j.rubro===`Otro`&&(0,k.jsx)(P,{label:`Especifica tu rubro`,placeholder:`Ej. Consultoría, Arquitectura...`,value:fe,onChange:e=>{pe(e.target.value),Z.customRubro&&Q(e=>({...e,customRubro:void 0}))},required:!0,invalid:!!Z.customRubro,error:Z.customRubro}),(0,k.jsxs)(`label`,{className:`check constituida`,children:[(0,k.jsx)(`input`,{type:`checkbox`,checked:X,onChange:e=>xe(e.target.checked)}),(0,k.jsxs)(`span`,{children:[`¿Es una empresa constituida?`,(0,k.jsx)(`small`,{children:`De serlo, la Razón social y el RUC serán obligatorios.`})]})]}),(0,k.jsxs)(`div`,{className:`grid`,children:[(0,k.jsx)(P,{label:`Razón social`,placeholder:`Nombre legal de la empresa`,value:j.legal,onChange:Oe(`legal`),disabled:!X,required:X,invalid:!!Z.legal,error:Z.legal}),(0,k.jsx)(P,{label:$?.nombre===`Perú`?`RUC / identificación fiscal`:`Identificación fiscal / RUC`,placeholder:$?.nombre===`Perú`?`Ej. 20601234567 (11 dígitos)`:`Ingresa tu identificación`,value:j.ruc,onChange:He,maxLength:$?.rucDigitos?$.rucDigitos+2:25,disabled:!X,required:X,invalid:!!Z.ruc,error:Z.ruc}),(0,k.jsxs)(`label`,{className:`field ${Z.phone?`invalid`:``}`,children:[(0,k.jsxs)(`span`,{children:[`Teléfono / WhatsApp`,(0,k.jsx)(`b`,{className:`req`,children:` *`})]}),(0,k.jsxs)(`div`,{className:`phoneRow`,children:[(0,k.jsx)(`input`,{className:`phonePrefix`,value:Se,onChange:e=>Ce(e.target.value.replace(/[^\d+ ]/g,``).slice(0,6)),maxLength:6,placeholder:`+51`,inputMode:`tel`}),(0,k.jsx)(`input`,{type:`tel`,value:j.phone,onChange:Ve,placeholder:`999 999 999`,inputMode:`tel`,maxLength:ke})]}),Z.phone?(0,k.jsx)(`em`,{className:`field-error`,children:Z.phone}):null]}),(0,k.jsx)(P,{label:`Correo de contacto`,placeholder:`contacto@empresa.com`,type:`email`,value:j.email,onChange:Oe(`email`),required:!0,invalid:!!Z.email,error:Z.email})]}),(0,k.jsx)(I,{error:De,children:V}),(0,k.jsxs)(`div`,{className:`actions`,children:[(0,k.jsxs)(`button`,{className:`secondary`,onClick:Te,style:{display:`inline-flex`,alignItems:`center`,gap:6},children:[(0,k.jsx)(o,{size:16}),(0,k.jsx)(`span`,{children:`Atrás`})]}),(0,k.jsxs)(`button`,{className:`primary`,disabled:q,onClick:()=>Ue(!0),style:{display:`inline-flex`,alignItems:`center`,gap:6},children:[(0,k.jsx)(`span`,{children:q?`Creando tu espacio…`:`Continuar`}),(0,k.jsx)(s,{size:16})]})]})]}),!K&&n===`tu-equipo`&&(0,k.jsxs)(`section`,{className:`card`,children:[(0,k.jsx)(`small`,{className:`eyebrow`,children:`TU EQUIPO`}),(0,k.jsx)(`h1`,{children:`¿Trabajarás con otras personas?`}),(0,k.jsx)(`p`,{children:`Puedes invitar a personas de tu equipo ahora o hacerlo después desde tu panel de administración.`}),(0,k.jsxs)(`div`,{className:`invite-box`,children:[z.map((e,t)=>(0,k.jsxs)(`div`,{className:`invite-row`,children:[(0,k.jsx)(`input`,{type:`email`,placeholder:`correo-${t+1}@empresa.com`,value:e,onChange:e=>Fe(t,e.target.value)}),z.length>1&&(0,k.jsx)(`button`,{type:`button`,className:`btn-remove-invite`,onClick:()=>Pe(t),title:`Eliminar fila`,children:(0,k.jsx)(x,{size:14})})]},t)),z.length<5?(0,k.jsxs)(`button`,{type:`button`,className:`btn-add-invite`,onClick:Ne,children:[(0,k.jsx)(y,{size:15}),(0,k.jsxs)(`span`,{children:[`Añadir otra persona (`,z.length,`/5)`]})]}):null,(0,k.jsx)(`p`,{className:`invite-max-hint`,children:`Puedes invitar hasta 5 personas para arrancar. Podrás administrar accesos, roles y reenviar invitaciones en cualquier momento desde tu Panel de Usuarios.`})]}),(0,k.jsx)(I,{error:De,children:V}),(0,k.jsxs)(`div`,{className:`note admin-role-box`,children:[(0,k.jsxs)(`div`,{className:`role-badge`,children:[(0,k.jsx)(ae,{size:13,style:{display:`inline`,verticalAlign:`middle`,marginRight:4}}),`ADMINISTRADOR DEL ESPACIO`]}),(0,k.jsx)(`b`,{children:`Tú eres el administrador de la empresa`}),(0,k.jsx)(`span`,{children:`Tendrás el control total sobre las aplicaciones activas, facturación y la asignación de roles o permisos para cada miembro de tu equipo.`})]}),(0,k.jsxs)(`div`,{className:`actions`,children:[(0,k.jsxs)(`button`,{className:`secondary`,onClick:Te,style:{display:`inline-flex`,alignItems:`center`,gap:6},children:[(0,k.jsx)(o,{size:16}),(0,k.jsx)(`span`,{children:`Atrás`})]}),(0,k.jsxs)(`button`,{className:`primary`,disabled:J,onClick:qe,style:{display:`inline-flex`,alignItems:`center`,gap:6},children:[(0,k.jsx)(`span`,{children:J?`Invitando equipo…`:`Crear mi espacio`}),(0,k.jsx)(s,{size:16})]})]})]}),!K&&n===`listo`&&(0,k.jsxs)(`section`,{className:`card done`,children:[(0,k.jsx)(`div`,{className:`success`,children:(0,k.jsx)(u,{size:32,strokeWidth:2.5})}),(0,k.jsx)(`small`,{className:`eyebrow`,children:`TODO LISTO`}),(0,k.jsx)(`h1`,{children:`Bienvenido a Qaway Hub.`}),(0,k.jsx)(`p`,{children:`Tu espacio de trabajo está preparado. Desde aquí podrás gestionar tus aplicaciones, equipo y operación digital.`}),(0,k.jsxs)(`div`,{className:`summary`,children:[(0,k.jsxs)(`div`,{children:[(0,k.jsx)(`span`,{children:`Empresa`}),(0,k.jsx)(`b`,{children:w?.name||j.name||`Tu empresa`})]}),(0,k.jsxs)(`div`,{children:[(0,k.jsx)(`span`,{children:`Administrador`}),(0,k.jsx)(`b`,{children:ce||`Tú`})]}),(0,k.jsxs)(`div`,{children:[(0,k.jsx)(`span`,{children:`Aplicaciones`}),(0,k.jsx)(`b`,{children:l.join(` · `)})]})]}),(0,k.jsxs)(`div`,{className:`actions`,style:{marginTop:24},children:[(0,k.jsxs)(`button`,{className:`secondary`,onClick:Te,style:{display:`inline-flex`,alignItems:`center`,gap:6},children:[(0,k.jsx)(o,{size:16}),(0,k.jsx)(`span`,{children:`Atrás`})]}),(0,k.jsxs)(`button`,{className:`primary`,style:{flex:1,marginLeft:12,display:`inline-flex`,alignItems:`center`,justifyContent:`center`,gap:6},onClick:async()=>{let t=w?.id;if(t)try{localStorage.setItem(`qaway.onboarding_completed.${t}`,`true`),await C.from(`core_tenants`).update({features:{...w.features||{},onboarding_completed:!0}}).eq(`id`,t)}catch(e){console.warn(`No se pudo actualizar onboarding_completed en BD:`,e)}e(`/hub/panel`,{replace:!0})},children:[(0,k.jsx)(`span`,{children:`Entrar a mi Hub`}),(0,k.jsx)(s,{size:16})]})]})]})]}),(0,k.jsx)(`style`,{children:`
        *{box-sizing:border-box}body{margin:0;background:#f8fafc;color:#111;font-family:Inter,system-ui,-apple-system,BlinkMacSystemFont,"Segoe UI",sans-serif}
        button,input{font:inherit}button{cursor:pointer}
        .onboarding{min-height:100vh;display:flex;flex-direction:column;justify-content:center;align-items:center;background:#f8fafc;padding:16px 0}
        main{width:min(840px,92vw);margin:auto;padding:20px 0;display:flex;flex-direction:column;justify-content:center;flex:none}
        .card{background:#fff;border:1.5px solid #f1f5f9;border-radius:22px;padding:36px 40px;box-shadow:0 20px 50px rgba(0,0,0,.05)}.card.wide{max-width:840px}.card.wider{max-width:1120px}.card.done{text-align:center}
        .eyebrow{display:inline-flex;align-items:center;background:#f3e8ff;color:#7e22ce;font-size:11px;font-weight:800;letter-spacing:.8px;padding:4px 10px;border-radius:999px;margin-bottom:14px;text-transform:uppercase;width:fit-content}
        h1{font-size:26px;line-height:1.2;letter-spacing:-0.6px;margin:0 0 8px;color:#0f172a;font-weight:800}p{color:#475569;font-size:14px;line-height:1.5;margin:0 0 24px;max-width:650px}
        .grid{display:grid;grid-template-columns:1fr 1fr;gap:0 14px}.field{display:block;margin-bottom:14px}.field span{display:block;font-size:13.5px;font-weight:600;color:#334155;letter-spacing:-0.2px;margin-bottom:6px}.field input{width:100%;height:48px;border:1.5px solid #e2e8f0;border-radius:12px;padding:0 14px;font-size:14px;outline:none;background:#fff;color:#0f172a;transition:all .15s ease}.field input:focus{border:2px solid #8b5cf6!important;background:#fdfaff!important;outline:none;box-shadow:none}.field input.locked{background:#f8fafc;color:#64748b;cursor:not-allowed;border-color:#e2e8f0}
        .field select{width:100%;height:48px;border:1.5px solid #e2e8f0;border-radius:12px;padding:0 34px 0 14px;font-size:14px;outline:none;background:#fff url("data:image/svg+xml;utf8,%3Csvg xmlns='http://www.w3.org/2000/svg' width='12' height='12' viewBox='0 0 24 24' fill='none' stroke='%23666' stroke-width='2.4' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='m6 9 6 6 6-6'/%3E%3C/svg%3E") no-repeat right 14px center;appearance:none;cursor:pointer;transition:all .15s ease}.field select:focus{border:2px solid #8b5cf6!important;background:#fdfaff!important;outline:none;box-shadow:none}
        .phoneRow{display:flex;gap:8px}.phoneRow input{flex:1;height:48px;border:1.5px solid #e2e8f0;border-radius:12px;padding:0 14px;font-size:14px;outline:none;transition:all .15s ease}.phoneRow input:focus{border:2px solid #8b5cf6!important;background:#fdfaff!important;outline:none;box-shadow:none}.phoneRow .phonePrefix{flex:none;width:88px;background:#f8fafc;color:#1e293b;text-align:center;font-variant-numeric:tabular-nums;font-weight:600}
        .check{display:flex;gap:10px;font-size:14px;color:#475569;margin:8px 0 22px}.check input{accent-color:#7c3aed;width:17px;height:17px;border-radius:4px;margin-top:2px}
        .check.constituida{align-items:flex-start}.check.constituida span{flex:1;min-width:0;line-height:1.5}.check.constituida small{display:block;color:#64748b;font-weight:400;font-size:13px;margin-top:3px;line-height:1.5}
        .req{color:#7c3aed;font-weight:700;font-size:14px;margin-left:2px}
        .field.invalid input,.field.invalid select{border:1.5px solid #ef4444!important;background:#fff!important}
        .custom-select-field{position:relative;margin-bottom:14px}
        .custom-select-trigger{width:100%;height:48px;border:1.5px solid #e2e8f0;border-radius:12px;padding:0 14px;font-size:14px;background:#fff;color:#0f172a;display:flex;align-items:center;justify-content:space-between;cursor:pointer;transition:all .15s ease;outline:none;text-align:left}
        .custom-select-trigger:focus,.custom-select-trigger.open{border:2px solid #8b5cf6!important;background:#fdfaff!important;box-shadow:none}
        .custom-select-trigger.invalid{border:1.5px solid #ef4444!important;background:#fff!important}
        .trigger-label{flex:1;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
        .trigger-label.is-placeholder{color:#94a3b8;font-weight:400}
        .trigger-chevron{color:#64748b;flex-shrink:0;transition:transform .2s cubic-bezier(0.16,1,0.3,1)}
        .trigger-chevron.rotated{transform:rotate(180deg)}
        .custom-select-dropdown{position:absolute;top:calc(100% + 6px);left:0;right:0;background:#fff;border:1px solid #e2e8f0;border-radius:16px;padding:6px;box-shadow:0 16px 36px rgba(0,0,0,.08);max-height:240px;overflow-y:auto;z-index:60;scrollbar-width:thin;scrollbar-color:#cbd5e1 transparent}
        .custom-select-dropdown::-webkit-scrollbar{width:5px}
        .custom-select-dropdown::-webkit-scrollbar-track{background:transparent}
        .custom-select-dropdown::-webkit-scrollbar-thumb{background:#cbd5e1;border-radius:999px}
        .custom-select-option{display:flex;align-items:center;gap:10px;padding:10px 14px;border-radius:10px;font-size:14px;cursor:pointer;transition:all .15s ease;color:#475569;font-weight:500}
        .custom-select-option:hover{background:#faf5ff;color:#7c3aed}
        .custom-select-option.selected{background:#f3e8ff;color:#7e22ce;font-weight:600}
        .option-dot{width:7px;height:7px;border-radius:50%;background:#cbd5e1;flex-shrink:0;transition:background .15s ease}
        .option-dot.dot-selected{background:#7c3aed}
        .field input:disabled{background:#f8fafc;color:#94a3b8;cursor:not-allowed}
        .primary,.secondary{height:48px;border-radius:12px;padding:0 24px;font-size:14.5px;font-weight:700}.primary{background:linear-gradient(135deg,#7c3aed 0%,#9333ea 100%);color:#fff;border:0;box-shadow:0 4px 14px rgba(124,58,237,.25);cursor:pointer;transition:transform .2s cubic-bezier(0.16,1,0.3,1),box-shadow .2s}.primary:hover:not(:disabled){transform:scale(1.015);box-shadow:0 6px 20px rgba(124,58,237,.35)}.primary:disabled{background:#cbd5e1;cursor:not-allowed;color:#f8fafc;box-shadow:none}.secondary{background:#fff;border:1.5px solid #e2e8f0;color:#475569;cursor:pointer;transition:background .2s,color .2s}.secondary:hover{background:#f8fafc;color:#0f172a}.actions{display:flex;justify-content:space-between;align-items:center;margin-top:24px}
        .logoUpload{display:flex;align-items:center;gap:16px;border:1.5px dashed #c084fc;border-radius:16px;padding:16px 20px;margin-bottom:22px;background:#faf5ff;transition:border-color .2s}
        .logoUpload:hover{border-color:#a855f7}
        .logo-icon-box{width:50px;height:50px;border-radius:14px;background:linear-gradient(135deg,#f3e8ff 0%,#ede9fe 100%);display:grid;place-items:center;color:#7c3aed;border:1px solid #e9d5ff;flex-shrink:0}
        .logo-preview-img{width:50px;height:50px;object-fit:contain;border-radius:12px;border:1px solid #e2e8f0;background:#fff}
        .logo-text-section{display:flex;flex-direction:column;gap:3px;flex:1;min-width:0}
        .logo-text-section b{font-size:14.5px;color:#0f172a;font-weight:700}
        .logo-text-section small{font-size:13px;color:#64748b}
        .logo-note{display:inline-flex;align-items:center;gap:4px;font-style:normal;margin-top:4px;font-size:12.5px;font-weight:700;color:#16a34a}
        .btn-upload-logo{display:inline-flex;align-items:center;gap:6px;border:1.5px solid #e2e8f0;background:#fff;border-radius:10px;padding:8px 14px;font-size:13px;font-weight:700;color:#334155;cursor:pointer;transition:all .2s}
        .btn-upload-logo:hover{background:#faf5ff;border-color:#c084fc;color:#7c3aed}
        .apps{display:grid;grid-template-columns:1fr 1fr;gap:11px}.app{display:flex;align-items:flex-start;gap:11px;text-align:left;background:#fff;border:1.5px solid #e2e8f0;border-radius:14px;padding:16px;transition:all .2s}.app.selected{border-color:#7c3aed;box-shadow:0 0 0 1.5px #7c3aed;background:#faf5ff}.appIcon{width:36px;height:36px;border-radius:9px;background:#f3e8ff;color:#7e22ce;display:grid;place-items:center;font-weight:900;flex:none}.app span{display:flex;flex-direction:column;gap:4px}.app span b{font-size:15px;color:#0f172a}.app span small{font-size:13.5px;color:#64748b;line-height:1.4}.app>i{margin-left:auto;width:20px;height:20px;border:1.5px solid #cbd5e1;border-radius:50%;font-style:normal;font-size:11px;display:grid;place-items:center}.app.selected>i{background:#7c3aed;border-color:#7c3aed;color:#fff}
        .note{background:#fff;border:1px solid #e2e8f0;border-radius:14px;padding:18px 20px;margin-top:20px;box-shadow:0 4px 16px rgba(0,0,0,.03);display:flex;flex-direction:column;gap:6px}
        .note b{font-size:15px;color:#0f172a;font-weight:700}
        .note span{font-size:14px;color:#475569;line-height:1.55}
        .trial-box{border:1px solid #e2e8f0;background:linear-gradient(180deg,#f8fafc 0%,#ffffff 100%)}
        .trial-badge{align-self:flex-start;font-size:11px;font-weight:800;letter-spacing:.4px;color:#334155;background:#e2e8f0;border-radius:999px;padding:3px 10px;margin-bottom:4px}
        .admin-role-box{border:1.5px solid #e9d5ff;background:#faf5ff;border-radius:16px;padding:18px 20px}
        .role-badge{display:inline-flex;align-items:center;align-self:flex-start;font-size:11px;font-weight:800;letter-spacing:.5px;color:#7e22ce;background:#f3e8ff;border-radius:999px;padding:4px 10px;margin-bottom:6px}
        .invite-box{display:flex;flex-direction:column;gap:10px;margin-bottom:16px}
        .invite-row{display:flex;gap:8px;align-items:center}
        .invite-row input{flex:1;height:48px;border:1.5px solid #e2e8f0;border-radius:12px;padding:0 14px;font-size:14.5px;outline:none;transition:all .2s}
        .invite-row input:focus{border:2px solid #8b5cf6!important;background:#fdfaff!important;outline:none;box-shadow:none}
        .btn-remove-invite{width:40px;height:48px;border-radius:12px;border:1.5px solid #e2e8f0;background:#fff;color:#64748b;display:grid;place-items:center;cursor:pointer;transition:all .15s}
        .btn-remove-invite:hover{background:#fee2e2;color:#dc2626;border-color:#fca5a5}
        .btn-add-invite{display:inline-flex;align-items:center;gap:6px;align-self:flex-start;border:0;background:none;color:#7c3aed;font-size:13.5px;font-weight:700;cursor:pointer;padding:8px 0;transition:color .2s}
        .btn-add-invite:hover{color:#6d28d9;text-decoration:underline}
        .invite-max-hint{font-size:12.5px;color:#64748b;margin:4px 0 0}
        .field-error{display:block;margin-top:5px;font-style:normal;font-size:12px;font-weight:600;color:#dc2626;line-height:1.4}
        .notice{display:flex;gap:8px;align-items:flex-start;margin-top:16px;padding:12px 16px;border-radius:10px;font-size:13.5px;line-height:1.55}
        .notice-error{background:#fef2f2;border:1px solid #fecaca;color:#991b1b;font-weight:600}
        .notice-ok{background:#f0fdf4;border:1px solid #bbf7d0;color:#166534;font-weight:600}
        .trialTag{align-self:flex-start;margin-top:1px;font-style:normal;font-size:11px;font-weight:700;letter-spacing:.2px;color:#7e22ce;background:#f3e8ff;border:1px solid #e9d5ff;border-radius:999px;padding:3px 10px}
        .success{width:64px;height:64px;border-radius:20px;background:linear-gradient(135deg,#f3e8ff 0%,#e0e7ff 100%);color:#7c3aed;display:grid;place-items:center;margin:0 auto 20px;box-shadow:0 10px 25px rgba(124,58,237,.15)}.summary{border:1.5px solid #e2e8f0;border-radius:16px;text-align:left;margin-top:22px;overflow:hidden;box-shadow:0 4px 20px rgba(0,0,0,.03)}.summary div{display:flex;justify-content:space-between;padding:14px 18px;border-bottom:1px solid #f8fafc}.summary div:last-child{border:0}.summary span{font-size:13.5px;color:#64748b}.summary b{font-size:14px;color:#0f172a}.full{width:100%;margin-top:20px}
        @keyframes skPulse{0%,100%{opacity:1}50%{opacity:.45}}
        .onboarding-skeleton{animation:skPulse 1.4s ease-in-out infinite}
        .sk-line{background:#eaeaee;border-radius:6px}
        .sk-eyebrow{width:90px;height:10px;margin-bottom:14px}
        .sk-title{width:min(320px,80%);height:32px;margin-bottom:14px}
        .sk-desc{width:min(480px,95%);height:16px;margin-bottom:27px}
        .sk-upload{height:74px;border-radius:12px;background:#f3f3f5;margin-bottom:22px}
        .sk-field{margin-bottom:14px}
        .sk-label{width:90px;height:11px;margin-bottom:7px}
        .sk-input{height:47px;border-radius:9px;background:#f3f3f5}
        .sk-btn{width:110px;height:48px;border-radius:9px;background:#eaeaee}
        main.step-3-main{width:min(1120px,96vw);margin:auto;padding:24px 0;display:flex;flex-direction:column;justify-content:center}
        .canva-onboarding-card{max-width:1120px!important;padding:32px 36px;box-shadow:0 20px 50px rgba(0,0,0,.06)}
        @media(max-width:700px){main{padding-top:20px}.card{padding:28px 20px}h1{font-size:24px}.grid,.apps{grid-template-columns:1fr}.canva-onboarding-card{padding:20px 14px}}
      `})]})}export{R as default};