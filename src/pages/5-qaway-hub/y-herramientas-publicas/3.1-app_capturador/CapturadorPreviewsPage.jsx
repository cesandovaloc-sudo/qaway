import React, { useEffect, useMemo, useState } from "react";
import {
  Camera, Sparkles, Image as ImageIcon, Settings2, Link2, Search, X,
  UserRound, Trash2, Database, Check, ChevronDown, ChevronUp, Monitor,
  File, Smartphone, SlidersHorizontal,
  Eye, Crop, Hand, ZoomIn, ZoomOut, Maximize2, Download,
  History, Info, ShieldCheck, CheckCircle2, AlertCircle, RotateCcw, Loader2
} from "lucide-react";
import "./CapturadorPreviewsPage.css";

/** Endpoints locales: solo existen con `npm run dev` (plugin Vite dev-only). */
const API_BASE = "/__local/capturador";
const ORIGIN = typeof window !== "undefined" ? window.location.origin : "http://localhost:4100";

const ROUTES = ["/hub/agentes", "/academy/app/panel", "/hub/crm", "/hub/inventario", "/academy"];

const PRESETS = [
  { id: "hub", label: "Portada App Hub", dimensions: "1440 × 900", width: 1440, height: 900, icon: Monitor, tag: "Estándar Hub" },
  { id: "full", label: "Full Page Vertical", dimensions: "1440 × Auto", width: 1440, height: "auto", icon: File },
  { id: "og", label: "OG / Redes", dimensions: "1200 × 630", width: 1200, height: 630, icon: ImageIcon },
  { id: "mobile", label: "Móvil", dimensions: "390 × 844", width: 390, height: 844, icon: Smartphone },
  { id: "custom", label: "Personalizado", dimensions: "A medida", width: 1440, height: 900, icon: SlidersHorizontal },
];

async function apiRequest(path, options = {}) {
  let response;
  try {
    response = await fetch(`${API_BASE}${path}`, {
      ...options,
      headers: { "Content-Type": "application/json", ...(options.headers || {}) },
    });
  } catch {
    throw new Error("No se pudo contactar el motor local. Abre la app con `npm run dev`.");
  }
  const text = await response.text();
  let data = null;
  try {
    data = text ? JSON.parse(text) : null;
  } catch {
    throw new Error("El motor local no respondió con JSON. Abre la app con `npm run dev`.");
  }
  if (!response.ok || data?.ok === false) {
    throw new Error(data?.error || `Error ${response.status} en el motor local.`);
  }
  return data;
}

function formatAge(iso) {
  if (!iso) return "";
  const diffMin = Math.round((Date.now() - new Date(iso).getTime()) / 60000);
  if (diffMin < 1) return "ahora";
  if (diffMin < 60) return `hace ${diffMin} min`;
  const diffHr = Math.round(diffMin / 60);
  if (diffHr < 24) return `hace ${diffHr} h`;
  return `hace ${Math.round(diffHr / 24)} d`;
}

function Toggle({ checked, onChange, label, hint }) {
  return (
    <label className="cap-toggle-row">
      <button type="button" className={`cap-switch ${checked ? "is-on" : ""}`} role="switch" aria-checked={checked} onClick={() => onChange(!checked)}>
        <span />
      </button>
      <span className="cap-toggle-copy"><span>{label}</span>{hint && <small>{hint}</small>}</span>
    </label>
  );
}

function SectionTitle({ icon: Icon, children, open, onClick }) {
  return (
    <button className="cap-section-title" type="button" onClick={onClick}>
      <span><Icon size={17} />{children}</span>{open ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
    </button>
  );
}

function PreviewSite({ fullPage = false, clean = true }) {
  return (
    <div className={`cap-site-mock ${fullPage ? "is-full-page" : ""}`}>
      <div className="cap-site-top">
        <strong>Qaway Hub</strong>
        <div className="cap-site-nav"><span>Funcionalidades</span><span>Soluciones</span><span>Recursos</span><b>Conversemos</b></div>
      </div>
      <section className="cap-site-hero">
        <div><span className="cap-eyebrow">QAWAY HUB · ECOSISTEMA DIGITAL</span><h2>Gestiona, automatiza<br />y haz crecer tu negocio</h2><p>Herramientas, agentes IA y apps integradas en un solo lugar.</p><div className="cap-site-actions"><b>Explorar el Hub</b><span>Ver soluciones</span></div></div>
        <div className="cap-laptop"><div className="cap-laptop-bar" /><div className="cap-laptop-grid"><i /><i /><i /><i /><i /><i /></div></div>
      </section>
      <section className="cap-site-services"><h3>Todo lo que tu equipo necesita</h3><div className="cap-service-grid">{["Proyectos", "Academy", "CRM", "Inventario"].map((x, i) => <article key={x}><span>{["◈", "◇", "◎", "⬡"][i]}</span><b>{x}</b><small>Organiza y gestiona tu operación en un solo lugar.</small></article>)}</div></section>
      <section className="cap-site-feature"><div className="cap-feature-art"><div /><div /><div /></div><div><h3>Agentes IA que potencian tu trabajo</h3><p>Automatiza tareas, genera contenidos y obtén resultados más rápido.</p><b>Conocer agentes</b></div></section>
      <section className="cap-site-band"><h3>Una plataforma, múltiples soluciones</h3><div><span>Más productividad</span><span>Menos tareas manuales</span><span>Mejores decisiones</span></div></section>
      {fullPage && <>
        <section className="cap-site-testimonials"><h3>Diseñado para trabajar mejor</h3><div className="cap-testimonial-grid"><article>“Ahora tenemos nuestros procesos en un solo lugar.”<b>Equipo de operaciones</b></article><article>“Más claridad para tomar decisiones.”<b>Dirección comercial</b></article></div></section>
        <section className="cap-site-cta"><h3>Tu siguiente paso empieza aquí</h3><p>Conecta tus herramientas y transforma tu forma de trabajar.</p><b>Conversemos</b></section>
        <footer className="cap-site-footer"><strong>Qaway Hub</strong><span>Soluciones digitales para equipos que avanzan.</span><small>© Qaway Lab</small></footer>
      </>}
      {!clean && <div className="cap-cookie-demo">Preferencias de cookies <b>Aceptar</b></div>}
    </div>
  );
}

export default function CapturadorPreviewsPage() {
  const [module, setModule] = useState("capture");
  const [url, setUrl] = useState(`${ORIGIN}/academy/app/panel`);
  const [sessionActive, setSessionActive] = useState(false);
  const [sessionUpdatedAt, setSessionUpdatedAt] = useState("");
  const [loginOpen, setLoginOpen] = useState(false);
  const [sessionBusy, setSessionBusy] = useState("");
  const [engineReady, setEngineReady] = useState(false);
  const [preset, setPreset] = useState("hub");
  const [customWidth, setCustomWidth] = useState(1440);
  const [customHeight, setCustomHeight] = useState(900);
  const [tab, setTab] = useState("select");
  const [zoom, setZoom] = useState(75);
  const [tool, setTool] = useState("crop");
  const [showCookies, setShowCookies] = useState(true);
  const [hideChats, setHideChats] = useState(true);
  const [hideScroll, setHideScroll] = useState(true);
  const [autoScroll, setAutoScroll] = useState(true);
  const [renderDynamic, setRenderDynamic] = useState(true);
  const [scrollSpeed, setScrollSpeed] = useState("Media (recomendada)");
  const [pause, setPause] = useState("1.0 s");
  const [format, setFormat] = useState("webp");
  const [quality, setQuality] = useState(86);
  const [filename, setFilename] = useState("preview-academy.webp");
  const [destination, setDestination] = useState("public/assets/hub-previews/");
  const [advancedOpen, setAdvancedOpen] = useState(false);
  const [history, setHistory] = useState([]);
  const [notice, setNotice] = useState("");
  const [realPreview, setRealPreview] = useState("");
  const [realPreviewMeta, setRealPreviewMeta] = useState(null);
  const [realCapture, setRealCapture] = useState(null);
  const [previewBusy, setPreviewBusy] = useState(false);
  const [captureBusy, setCaptureBusy] = useState(false);
  const [saveBusy, setSaveBusy] = useState(false);

  const currentPreset = PRESETS.find((p) => p.id === preset) || PRESETS[0];
  const isFullPage = preset === "full";
  const dimensions = preset === "custom" ? `${customWidth} × ${customHeight}` : currentPreset.dimensions;
  const activeMeta = tab === "review" ? realCapture : realPreviewMeta;
  const realDimensionsLabel =
    activeMeta?.width && activeMeta?.height ? `${activeMeta.width} × ${activeMeta.height} px` : null;
  const estimatedSize = useMemo(() => Math.max(82, Math.round((format === "webp" ? 410 : 1120) * quality / 100)), [format, quality]);
  const savingsPct = useMemo(() => {
    if (!realCapture?.sourceSizeBytes || realCapture.format !== "webp" || !realCapture.sizeBytes) return null;
    return Math.max(0, Math.round((1 - realCapture.sizeBytes / realCapture.sourceSizeBytes) * 100));
  }, [realCapture]);

  const applySession = (session) => {
    setSessionActive(Boolean(session?.active));
    setSessionUpdatedAt(session?.updatedAt || "");
    setLoginOpen(Boolean(session?.loginOpen));
  };

  const loadSession = async () => {
    const session = await apiRequest("/session");
    applySession(session);
    setEngineReady(true);
    return session;
  };

  const loadHistory = async () => {
    const data = await apiRequest("/history");
    setHistory(Array.isArray(data.items) ? data.items : []);
    setEngineReady(true);
  };

  useEffect(() => {
    let alive = true;
    (async () => {
      try {
        const [session, historyData] = await Promise.all([apiRequest("/session"), apiRequest("/history")]);
        if (!alive) return;
        applySession(session);
        setHistory(Array.isArray(historyData.items) ? historyData.items : []);
        setEngineReady(true);
      } catch (error) {
        if (!alive) return;
        setEngineReady(false);
        setNotice(error.message);
      }
    })();
    return () => { alive = false; };
  }, []);

  const navigate = (next) => { setModule(next); setNotice(""); };

  const captureDimensions = (presetOverride = preset) => {
    if (presetOverride === "custom") return { width: customWidth, height: customHeight, fullPage: false };
    if (presetOverride === "full") return { width: 1440, height: 900, fullPage: true };
    const targetPreset = PRESETS.find((p) => p.id === presetOverride) || PRESETS[0];
    return { width: targetPreset.width, height: targetPreset.height, fullPage: false };
  };

  const normalizedFilename = () => {
    const ext = format === "webp" ? "webp" : "png";
    const base = filename.trim().replace(/\.(webp|png)$/i, "");
    return `${base || `capture-${Date.now()}`}.${ext}`;
  };

  const captureOptions = (presetOverride = preset) => ({
    url: url.trim(),
    ...captureDimensions(presetOverride),
    hideCookies: showCookies,
    hideChats,
    hideScroll,
    autoScroll,
    format,
    quality,
    filename: normalizedFilename(),
    destination,
  });

  const runPreview = async (presetOverride) => {
    if (!url.trim()) { setNotice("Introduce una URL o ruta para continuar."); return; }
    const targetPreset = typeof presetOverride === "string" ? presetOverride : preset;
    setPreviewBusy(true);
    try {
      const result = await apiRequest("/capture", { method: "POST", body: JSON.stringify(captureOptions(targetPreset)) });
      setRealPreview(result.dataUrl);
      setRealPreviewMeta({ width: result.width, height: result.height, sizeBytes: result.sizeBytes, format: result.format });
      setRealCapture(null);
      setTab("select");
      if (result.redirectedToLogin) {
        setNotice("La vista cayó en /login. Inicia o renueva la sesión y vuelve a previsualizar.");
      } else {
        setNotice(`Vista previa real · ${result.width} × ${result.height} · ${(result.durationMs / 1000).toFixed(1)} s`);
      }
    } catch (error) {
      setNotice(error.message);
    } finally {
      setPreviewBusy(false);
    }
  };

  const handlePresetChange = (nextPreset) => {
    setPreset(nextPreset);
    if (realPreview && !previewBusy && !captureBusy) {
      runPreview(nextPreset);
    }
  };

  const capture = async () => {
    if (!url.trim()) { setNotice("Introduce una URL o ruta para continuar."); return; }
    setCaptureBusy(true);
    try {
      const result = await apiRequest("/capture", { method: "POST", body: JSON.stringify(captureOptions()) });
      const ext = result.format === "webp" ? "webp" : "png";
      setFilename(normalizedFilename().replace(/\.(webp|png)$/i, `.${ext}`));
      setRealCapture(result);
      setRealPreview(result.dataUrl);
      setRealPreviewMeta({ width: result.width, height: result.height, sizeBytes: result.sizeBytes, format: result.format });
      setTab("review");
      if (result.redirectedToLogin) {
        setNotice("La captura cayó en /login. Inicia o renueva la sesión y vuelve a capturar.");
      } else {
        setNotice(`Captura real lista · ${Math.round(result.sizeBytes / 1024)} KB · ${result.width} × ${result.height}`);
      }
    } catch (error) {
      setNotice(error.message);
    } finally {
      setCaptureBusy(false);
    }
  };

  const saveToDisk = async () => {
    if (!realCapture?.dataUrl?.startsWith("data:")) {
      setNotice("Primero captura una vista para poder guardarla.");
      return;
    }
    setSaveBusy(true);
    try {
      const saved = await apiRequest("/save", {
        method: "POST",
        body: JSON.stringify({
          dataUrl: realCapture.dataUrl,
          filename: normalizedFilename(),
          destination,
        }),
      });
      setFilename(saved.filename);
      setNotice(`Guardado en ${saved.filePath} · ${Math.round(saved.sizeBytes / 1024)} KB`);
      await loadHistory();
    } catch (error) {
      setNotice(error.message);
    } finally {
      setSaveBusy(false);
    }
  };

  const triggerDownload = (href, downloadName) => {
    const link = document.createElement("a");
    link.href = href;
    link.download = downloadName;
    document.body.appendChild(link);
    link.click();
    link.remove();
    setNotice(`Descarga iniciada: ${downloadName}`);
  };

  const downloadCapture = () => {
    if (!realCapture?.dataUrl) {
      setNotice("Primero captura una vista para poder descargarla.");
      return;
    }
    triggerDownload(realCapture.dataUrl, normalizedFilename());
  };

  const downloadHistoryItem = (item) => {
    const href = item?.url || item?.dataUrl;
    if (!href) {
      setNotice("No hay archivo disponible para descargar.");
      return;
    }
    triggerDownload(href, item.filename || item.name || "captura.webp");
  };

  const startLogin = async () => {
    setSessionBusy("login");
    try {
      const result = await apiRequest("/session/login", { method: "POST", body: JSON.stringify({ url: "/hub" }) });
      setLoginOpen(Boolean(result.loginOpen));
      setNotice(
        result.alreadyOpen
          ? "La ventana de login ya está abierta."
          : 'Ventana de login abierta. Inicia sesión con "Recordarme" y ciérrala al terminar.',
      );
    } catch (error) {
      setNotice(error.message);
    } finally {
      setSessionBusy("");
    }
  };

  const removeSession = async () => {
    setSessionBusy("clear");
    try {
      const result = await apiRequest("/session", { method: "DELETE" });
      setSessionActive(false);
      setLoginOpen(false);
      setSessionUpdatedAt("");
      setNotice(result.removed ? "Perfil de sesión eliminado." : "No había perfil de sesión para eliminar.");
    } catch (error) {
      setNotice(error.message);
    } finally {
      setSessionBusy("");
    }
  };

  const refreshSession = async () => {
    try {
      const session = await loadSession();
      setNotice(session.active ? "Sesión activa confirmada." : "Perfil sin cookies de sesión: inicia login.");
    } catch (error) {
      setNotice(error.message);
    }
  };

  const openHistory = (item) => {
    setFilename(item.name);
    setRealCapture({
      dataUrl: item.url,
      sizeBytes: item.sizeBytes,
      sourceSizeBytes: null,
      width: item.width,
      height: item.height,
      format: /\.png$/i.test(item.name) ? "png" : "webp",
      redirectedToLogin: false,
      fromHistory: true,
    });
    setRealPreview(item.url);
    setRealPreviewMeta(
      item.width && item.height ? { width: item.width, height: item.height, sizeBytes: item.sizeBytes } : null,
    );
    setTab("review");
    setNotice(`Revisando ${item.name}`);
  };

  return (
    <div className="cap-v1">
      <header className="cap-topbar">
        <a className="cap-brand" href="#" onClick={(e) => e.preventDefault()}><b>Qaway</b><span>Hub</span></a>
        <div className="cap-top-actions">
          <span className="cap-token-pill"><Database size={15} /> 0 Tokens LLM · Local</span>
          <span
            className={`cap-session ${sessionActive ? "active" : ""}`}
            onClick={() => { void refreshSession(); }}
            title="Actualizar estado de la sesión"
            style={{ cursor: "pointer" }}
          >
            <i /> <span><b>{sessionActive ? "Sesión activa" : "Sin sesión"}</b><small>{sessionUpdatedAt ? `Actualizada ${formatAge(sessionUpdatedAt)}` : "~/.qaway-preview-profile"}</small></span>
          </span>
          <button className="cap-btn cap-btn-outline" onClick={startLogin} disabled={sessionBusy === "login"}><UserRound size={16} /> {sessionBusy === "login" ? "Abriendo…" : "Iniciar / Renovar Login"}</button>
          <button className="cap-btn cap-btn-quiet" onClick={removeSession} disabled={sessionBusy === "clear"}><Trash2 size={16} /> {sessionBusy === "clear" ? "Eliminando…" : "Eliminar sesión"}</button>
        </div>
      </header>

      <div className="cap-heading">
        <div className="cap-heading-icon"><Camera size={24} /></div>
        <div><h1>Capturador de Previews &amp; WebP Studio</h1><p>Captura vistas de tus apps del Hub, optimiza en WebP y genera assets listos para tu web.</p></div>
      </div>

      <div className="cap-urlbar">
        <div className="cap-url-main"><div className="cap-url-input"><Link2 size={17} /><input value={url} onChange={(e) => setUrl(e.target.value)} onKeyDown={(e) => e.key === "Enter" && !previewBusy && runPreview()} aria-label="URL o ruta" /><button onClick={() => setUrl("")} aria-label="Limpiar URL"><X size={16} /></button></div><button className="cap-btn cap-btn-primary" onClick={runPreview} disabled={previewBusy}><Search size={17} /> {previewBusy ? "Capturando…" : "Buscar y Previsualizar"}</button></div>
        <div className="cap-routes"><span>Rutas frecuentes:</span>{ROUTES.map((route) => <button key={route} onClick={() => setUrl(`${ORIGIN}${route}`)}>{route}</button>)}</div>
      </div>

      <div className="cap-workspace">
        <aside className="cap-sidebar">
          {[
            ["capture", Camera, "Captura"], ["clean", Sparkles, "Limpieza"], ["output", ImageIcon, "Salida"], ["settings", Settings2, "Avanzado"]
          ].map(([id, Icon, label]) => <button key={id} className={module === id ? "active" : ""} onClick={() => navigate(id)}><Icon size={23} /><span>{label}</span></button>)}
        </aside>

        <section className="cap-controls">
          {module === "capture" && <>
            <div className="cap-module-heading"><Camera size={22} /><div><h2>Captura</h2><p>Define el tamaño y encuadre de la captura.</p></div></div>
            <SectionTitle icon={Monitor} open={true} onClick={() => {}}>Tamaño de captura</SectionTitle>
            <div className="cap-preset-list">{PRESETS.map(({ id, label, dimensions: size, icon: Icon, tag }) => <button key={id} className={`cap-preset ${preset === id ? "selected" : ""}`} onClick={() => handlePresetChange(id)} disabled={previewBusy || captureBusy}><span className="cap-radio">{preset === id && <i />}</span><Icon size={22} /><span className="cap-preset-text"><b>{label}</b><small>{size}</small></span>{tag && <em>{tag}</em>}</button>)}</div>
            {preset === "custom" && <div className="cap-custom-dim"><label>Ancho<input type="number" min="100" value={customWidth} onChange={(e) => setCustomWidth(Number(e.target.value))} /></label><span>×</span><label>Alto<input type="number" min="100" value={customHeight} onChange={(e) => setCustomHeight(Number(e.target.value))} /></label></div>}
            <button className="cap-btn cap-btn-primary cap-action" onClick={capture} disabled={captureBusy}><Camera size={19} /> {captureBusy ? "Capturando…" : "Capturar y Optimizar"}</button>
          </>}

          {module === "clean" && <>
            <div className="cap-module-heading"><Sparkles size={22} /><div><h2>Limpieza de interfaz</h2><p>Oculta elementos que no deben aparecer en la captura.</p></div></div>
            <div className="cap-clean-list">
              <Toggle checked={showCookies} onChange={setShowCookies} label="Ocultar banners de cookies y consentimiento" />
              <Toggle checked={hideChats} onChange={setHideChats} label="Ocultar chats flotantes, WhatsApp y Copilot" hint="Protege elementos de navegación <aside> y <nav>." />
              <Toggle checked={hideScroll} onChange={setHideScroll} label="Ocultar barras de scroll" />
              <Toggle checked={autoScroll} onChange={setAutoScroll} label="Auto-scroll previo" hint="Recomendado para capturas Full Page." />
            </div>
            <div className="cap-clean-preview"><div className="cap-info-title"><Eye size={18} /><b>Vista previa de limpieza</b></div><p>Los elementos seleccionados se ocultarán temporalmente antes de capturar. El sitio original no se modifica.</p><div className="cap-before-after"><div><div className="cap-mini-page"><i /><i /><i /><span /></div><b>Original</b><small>Con widgets</small></div><span className="cap-arrow">→</span><div><div className="cap-mini-page clean"><i /><i /><i /></div><b>Limpio</b><small>Listo para captura</small></div></div></div>
            <button className="cap-btn cap-btn-primary cap-action" onClick={() => setNotice("Reglas de limpieza activas: se aplican en la próxima captura real.")}><Check size={18} /> Aplicar limpieza</button>
          </>}

          {module === "output" && <>
            <div className="cap-module-heading"><ImageIcon size={22} /><div><h2>Salida</h2><p>Define el formato, calidad y destino del archivo.</p></div></div>
            <label className={`cap-format-option ${format === "webp" ? "selected" : ""}`}><ImageIcon size={22} /><span><b>WebP</b><small>Calidad {quality}% · Recomendado</small></span><input type="radio" checked={format === "webp"} onChange={() => { setFormat("webp"); setFilename((n) => n.replace(/\.png$/i, ".webp")); }} /></label>
            <label className={`cap-format-option ${format === "png" ? "selected" : ""}`}><ImageIcon size={22} /><span><b>PNG</b><small>Alta calidad, mayor peso</small></span><input type="radio" checked={format === "png"} onChange={() => { setFormat("png"); setFilename((n) => n.replace(/\.webp$/i, ".png")); }} /></label>
            {format === "webp" && <div className="cap-quality"><div><b>Calidad (WebP)</b><strong>{quality}%</strong></div><input type="range" min="40" max="100" value={quality} onChange={(e) => setQuality(Number(e.target.value))} /></div>}
            <label className="cap-field"><b>Nombre de archivo</b><input value={filename} onChange={(e) => setFilename(e.target.value)} /></label>
            <label className="cap-field"><b>Destino de guardado</b><select value={destination} onChange={(e) => setDestination(e.target.value)}><option>public/assets/hub-previews/</option><option>public/assets/previews/</option><option>Descargas</option></select></label>
            <div className="cap-estimate"><Info size={17} /><div><b>Resultado estimado</b><small>≈ {estimatedSize} KB · {dimensions} · Ahorro estimado ≈ {format === "webp" ? "68%" : "0%"}</small></div></div>
            <button className="cap-btn cap-btn-primary cap-action" onClick={saveToDisk} disabled={saveBusy}><Download size={18} /> {saveBusy ? "Guardando…" : "Guardar y Exportar"}</button>
          </>}

          {module === "settings" && <>
            <div className="cap-module-heading"><Settings2 size={22} /><div><h2>Configuración</h2><p>Ajustes de captura, scroll y renderizado.</p></div></div>
            <label className="cap-field"><b>Tipo de captura</b><select value={preset} onChange={(e) => handlePresetChange(e.target.value)} disabled={previewBusy || captureBusy}>{PRESETS.map((p) => <option key={p.id} value={p.id}>{p.label} · {p.dimensions}</option>)}</select></label>
            <div className="cap-settings-group"><b>Comportamiento</b><Toggle checked={autoScroll} onChange={setAutoScroll} label="Auto-scroll para captura completa" /><label className="cap-field compact"><span>Velocidad de scroll</span><select value={scrollSpeed} onChange={(e) => setScrollSpeed(e.target.value)}><option>Media (recomendada)</option><option>Lenta</option><option>Rápida</option></select></label><label className="cap-field compact"><span>Pausa entre secciones</span><select value={pause} onChange={(e) => setPause(e.target.value)}><option>0.5 s</option><option>1.0 s</option><option>1.5 s</option><option>2.0 s</option></select></label><Toggle checked={renderDynamic} onChange={setRenderDynamic} label="Renderizar contenido dinámico" /></div>
            <div className="cap-advanced-accordion"><button onClick={() => setAdvancedOpen(!advancedOpen)}><SlidersHorizontal size={18} /> Avanzado {advancedOpen ? <ChevronUp size={16} /> : <ChevronDown size={16} />}</button>{advancedOpen && <div className="cap-advanced-content"><Toggle checked={true} onChange={() => {}} label="Esperar fuentes y recursos" /><Toggle checked={true} onChange={() => {}} label="Respetar navegación y aside" /><label className="cap-field compact"><span>Tiempo máximo de espera</span><select><option>30 segundos</option><option>60 segundos</option><option>90 segundos</option></select></label></div>}</div>
            <button className="cap-btn cap-btn-primary cap-action" onClick={() => setNotice("Configuración local aplicada.")}><Check size={18} /> Aplicar configuración</button>
          </>}
        </section>

        <main className="cap-main">
          <div className="cap-preview-card">
            <div className="cap-preview-tabs">
              <button className={tab === "select" ? "active" : ""} onClick={() => setTab("select")}><Crop size={18} /> 1. Selector / Encuadre</button>
              <button className={tab === "review" ? "active" : ""} onClick={() => setTab("review")}><ImageIcon size={18} /> 2. Revisión Final</button>
              {previewBusy ? (
                <span className="cap-tabs-dim" title="Actualizando vista previa">Actualizando…</span>
              ) : realDimensionsLabel ? (
                <span className="cap-tabs-dim" title="Dimensiones reales capturadas">{realDimensionsLabel}</span>
              ) : null}
            </div>
            {tab === "select" ? (
              <div className={`cap-canvas ${isFullPage ? "full" : ""} ${realPreview ? "has-real" : ""}`}>
                {(previewBusy || captureBusy) && (
                  <div className="cap-canvas-loading" role="status" aria-live="polite">
                    <div className="cap-canvas-loading-pill">
                      <Loader2 className="cap-spin" size={18} />
                      <span>
                        {`Capturando vista previa (${captureDimensions().width} × ${isFullPage ? "Full Page" : captureDimensions().height} px)…`}
                      </span>
                    </div>
                  </div>
                )}
                {realPreview ? (
                  <div className={`cap-real-preview ${isFullPage || (realPreviewMeta?.height > realPreviewMeta?.width) ? "is-tall" : ""} ${previewBusy || captureBusy ? "is-loading" : ""}`}>
                    <img src={realPreview} alt="Captura real de la vista seleccionada" />
                  </div>
                ) : (
                  <div className={`cap-artboard ${isFullPage ? "tall" : ""} ${preset === "mobile" ? "mobile" : ""}`} style={{ transform: `scale(${Math.min(zoom, 100) / 100})` }}>
                    <PreviewSite fullPage={isFullPage} clean={showCookies && hideChats} />
                    <div className="cap-selection"><i /><i /><i /><i /><i /><i /><i /><i /></div>
                  </div>
                )}
                {isFullPage && (
                  <div className="cap-navigator">
                    <b>Navigator</b>
                    <div className="cap-navigator-thumb">
                      {realPreview ? (
                        <img src={realPreview} alt="Vista miniatura" className={`cap-navigator-img ${previewBusy || captureBusy ? "is-loading" : ""}`} />
                      ) : (
                        <PreviewSite fullPage />
                      )}
                    </div>
                    <small>
                      {previewBusy
                        ? "Calculando altura…"
                        : realPreview && realPreviewMeta?.height
                          ? `Altura: ${realPreviewMeta.height.toLocaleString("es-PE")} px`
                          : "Altura: 6,420 px (aprox.)"}
                    </small>
                  </div>
                )}
              </div>
            ) : (
              <div className="cap-review-view">
                <div className={`cap-review-image ${isFullPage || (realCapture?.height > realCapture?.width) ? "is-tall" : ""}`}>
                  {realCapture?.dataUrl ? <img className="cap-real-shot" src={realCapture.dataUrl} alt="Revisión final de la captura" /> : <PreviewSite fullPage={isFullPage} />}
                </div>
                <div className="cap-review-meta">
                  <div><small>ARCHIVO</small><b>{filename}</b></div>
                  <div><small>PESO</small><b>{realCapture ? `${Math.round(realCapture.sizeBytes / 1024)} KB` : "Pendiente"}</b></div>
                  <div><small>DIMENSIONES</small><b>{realCapture ? `${realCapture.width} × ${realCapture.height}` : (isFullPage ? "1440 × 6420" : dimensions)}</b></div>
                  <div><small>AHORRO</small><b>{savingsPct != null ? `≈ ${savingsPct}%` : "—"}</b></div>
                </div>
                {realCapture?.redirectedToLogin && (
                  <div className="cap-review-alert"><AlertCircle size={16} /><span>La captura cayó en <b>/login</b>. Inicia o renueva la sesión y vuelve a capturar.</span></div>
                )}
                <div className="cap-checklist">
                  <b>Checklist de calidad</b>
                  <span><CheckCircle2 size={16} /> Sidebar / navegación protegidos</span>
                  <span className={realCapture?.redirectedToLogin ? "is-warn" : ""}>
                    {realCapture?.redirectedToLogin ? <AlertCircle size={16} /> : <CheckCircle2 size={16} />} Datos cargados (no /login)
                  </span>
                  <span><CheckCircle2 size={16} /> Sin cookies ni widgets flotantes</span>
                </div>
                <div className="cap-review-actions">
                  <button className="cap-btn cap-btn-outline" onClick={() => setTab("select")}><RotateCcw size={16} /> Re-capturar</button>
                  <button className="cap-btn cap-btn-primary" onClick={downloadCapture}><Download size={16} /> Descargar {format.toUpperCase()}</button>
                </div>
              </div>
            )}
            <div className="cap-canvas-toolbar"><div className="cap-tool-group"><button className={tool === "pan" ? "selected" : ""} onClick={() => setTool("pan")} title="Mover"><Hand size={17} /></button><button className={tool === "crop" ? "selected" : ""} onClick={() => setTool("crop")} title="Encuadrar"><Crop size={17} /></button></div><div className="cap-zoom"><button onClick={() => setZoom((z) => Math.max(25, z - 10))}><ZoomOut size={17} /></button><span>{zoom}%</span><button onClick={() => setZoom((z) => Math.min(100, z + 10))}><ZoomIn size={17} /></button></div><button className="cap-expand" onClick={() => setZoom(100)} title="Ajustar"><Maximize2 size={17} /></button><span className="cap-dim-pill">{realDimensionsLabel ? `${realDimensionsLabel}${isFullPage ? " · Full Page" : ""}` : `${dimensions}${preset === "hub" ? " (Estándar Hub)" : ""}`}</span></div>
          </div>
          <section className="cap-history"><div className="cap-history-head"><h3><History size={18} /> Historial reciente <small>({history.length})</small></h3><button onClick={() => { void loadHistory().catch((error) => setNotice(error.message)); }}>Ver todo</button></div><div className="cap-history-list">{history.slice(0, 3).map((item, i) => <article className="cap-history-item" key={`${item.name}-${i}`}><div className="cap-history-thumb"><img src={item.url} alt={item.name} loading="lazy" /></div><div className="cap-history-info"><b>{item.name}</b><span>{item.sizeKB} KB · {item.width && item.height ? `${item.width} × ${item.height}` : "—"}</span><small>{formatAge(item.modifiedAt)}</small></div><button onClick={() => openHistory(item)} aria-label={`Abrir ${item.name}`} title={`Abrir ${item.name}`}><Eye size={17} /></button><button onClick={() => downloadHistoryItem(item)} aria-label={`Descargar ${item.filename || item.name}`} title={`Descargar ${item.filename || item.name}`}><Download size={16} /></button></article>)}</div></section>
        </main>
      </div>
      {notice && <div className="cap-toast" role="status"><Info size={16} />{notice}<button onClick={() => setNotice("")}><X size={15} /></button></div>}
      <footer className="cap-footer"><span><ShieldCheck size={14} /> Procesamiento local · 0 Tokens LLM{engineReady ? "" : " · motor no detectado"}</span><span>Qaway Hub · Preview Studio</span></footer>
    </div>
  );
}
