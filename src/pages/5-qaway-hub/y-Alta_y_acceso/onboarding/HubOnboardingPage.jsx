import React, { useState, useEffect, useRef } from "react";
import { useNavigate, useParams } from "react-router-dom";
import {
  ChevronDown,
  Upload,
  ImagePlus,
  Lock,
  CheckCircle2,
  Plus,
  Trash2,
  Check,
  Building2,
  ShieldCheck,
  ArrowRight,
  ArrowLeft,
  Sparkles,
} from "lucide-react";
import { supabase } from "@/config/supabase";
import { convertirAWebp, esImagenWebpValida } from "@/lib/imagenToWebp";
import { PAISES } from "@/config/paises";
import CanvaPlanSelector from "./CanvaPlanSelector";
import { AUTO_APP_PROVISIONING_ENABLED, TRIAL_DAYS } from "@/config/appAccessPolicy";

const steps = ["Elige tu plan", "Tu empresa", "Tu equipo", "Listo"];
const FLOW_SLUGS = ["tu-plan", "frecuencia", "pago", "tu-empresa", "tu-equipo", "listo"];
const ALL_SLUGS = ["tu-plan", "frecuencia", "pago", "tu-cuenta", "tu-empresa", "tu-equipo", "listo"];

const apps = [
  ["crm", "CRM Comercial", "Clientes, oportunidades y seguimiento comercial."],
  ["agenda", "Qaway Agenda", "Reservas, disponibilidad y citas."],
  ["inventory", "Inventario & ERP", "Productos, stock y operaciones."],
  ["marketing", "Marketing Studio", "Campañas y herramientas de marketing."],
];
const RUBROS = [
  "Veterinaria",
  "Salud Clínica",
  "Retail",
  "Gastronomía",
  "Contabilidad",
  "Finanzas",
  "Tecnología",
  "Educación",
  "Turismo",
  "Hospedaje",
  "Construcción",
  "Inmobiliaria",
  "Transporte",
  "Logística",
  "Manufactura",
  "Servicios profesionales",
  "Otro",
];
function Field({ label, placeholder, type = "text", value, onChange, lock, disabled, required, invalid, maxLength, error }) {
  return (
    <label className={`field ${invalid ? "invalid" : ""}`}>
      <span>
        {label}
        {required ? <b className="req"> *</b> : null}
        {lock ? <Lock size={12} style={{ display: "inline", verticalAlign: "middle", marginLeft: 5, color: "#64748b" }} /> : null}
      </span>
      <input type={type} placeholder={placeholder} value={value} onChange={onChange} readOnly={lock} disabled={disabled} maxLength={maxLength} className={lock ? "locked" : ""} />
      {error ? <em className="field-error">{error}</em> : null}
    </label>
  );
}

function SelectField({ label, value, onChange, required, invalid, placeholder, disabled, error, children }) {
  const [open, setOpen] = useState(false);
  const containerRef = useRef(null);

  const items = React.useMemo(() => {
    const list = [];
    React.Children.forEach(children, (child) => {
      if (child && child.props && child.props.value !== undefined) {
        if (child.props.value !== "") {
          list.push({
            value: child.props.value,
            label: child.props.children || child.props.value,
          });
        }
      }
    });
    return list;
  }, [children]);

  useEffect(() => {
    function handleClickOutside(event) {
      if (containerRef.current && !containerRef.current.contains(event.target)) {
        setOpen(false);
      }
    }
    if (open) {
      document.addEventListener("mousedown", handleClickOutside);
      return () => document.removeEventListener("mousedown", handleClickOutside);
    }
  }, [open]);

  const selectedItem = items.find((it) => it.value === value);

  return (
    <div className={`field custom-select-field ${invalid ? "invalid" : ""}`} ref={containerRef}>
      <span>{label}{required ? <b className="req"> *</b> : null}</span>
      <button
        type="button"
        disabled={disabled}
        className={`custom-select-trigger ${open ? "open" : ""} ${invalid ? "invalid" : ""}`}
        onClick={() => !disabled && setOpen((prev) => !prev)}
        aria-haspopup="listbox"
        aria-expanded={open}
      >
        <span className={`trigger-label ${!value ? "is-placeholder" : ""}`}>
          {selectedItem ? selectedItem.label : (value || placeholder || "Seleccionar…")}
        </span>
        <ChevronDown size={16} className={`trigger-chevron ${open ? "rotated" : ""}`} />
      </button>

      {open && (
        <div className="custom-select-dropdown" role="listbox">
          {items.map((opt) => {
            const isSelected = opt.value === value;
            return (
              <div
                key={opt.value}
                role="option"
                aria-selected={isSelected}
                className={`custom-select-option ${isSelected ? "selected" : ""}`}
                onClick={() => {
                  onChange({ target: { value: opt.value } });
                  setOpen(false);
                }}
              >
                <span className={`option-dot ${isSelected ? "dot-selected" : ""}`} aria-hidden="true" />
                <span className="option-text">{opt.label}</span>
              </div>
            );
          })}
        </div>
      )}

      {error ? <em className="field-error">{error}</em> : null}
    </div>
  );
}

function Notice({ error, children }) {
  if (!children) return null;
  return <div className={`notice ${error ? "notice-error" : "notice-ok"}`}>{children}</div>;
}

function splitPhone(phone) {
  const v = (phone || "").trim();
  if (!v) return { prefix: "", digits: "" };
  const p = PAISES.find((x) => v.startsWith(x.dial));
  if (p) return { prefix: p.dial, digits: v.slice(p.dial.length).trim().replace(/\D/g, "") };
  const m = v.match(/^(?:\+|00)(\d{1,4})\s*(.*)$/);
  if (m) return { prefix: "+" + m[1], digits: m[2].replace(/\D/g, "") };
  return { prefix: "", digits: v.replace(/\D/g, "") };
}

export default function HubOnboardingPage() {
  const navigate = useNavigate();
  const { paso } = useParams();
  const currentSlug = paso ? String(paso).toLowerCase() : "tu-plan";
  const isPlanStep = !paso || currentSlug === "tu-plan" || currentSlug === "frecuencia" || currentSlug === "pago";
  const planSubStep = currentSlug === "pago" ? 3 : (currentSlug === "frecuencia" ? 2 : 1);
  const step = isPlanStep ? 1 : (currentSlug === "tu-cuenta" ? 2 : (currentSlug === "tu-empresa" ? 3 : (currentSlug === "tu-equipo" ? 4 : 5)));

  const [selected, setSelected] = useState(["inventario", "crm", "agenda"]);
  const [chosenPlan, setChosenPlan] = useState("intermedio");
  const [pendingCardTokenId, setPendingCardTokenId] = useState(null);
  const pendingCardTokenRef = useRef(null);
  const pendingPlanRef = useRef(chosenPlan);
  const pendingBillingTypeRef = useRef("recurring");
  const pendingPaymentMethodRef = useRef(null);
  const pendingCardPaymentMethodRef = useRef(null);
  const planObjAmountRef = useRef(null);
  // Cableado SaaS (solo comportamiento; diseño intacto).
  const [session, setSession] = useState(null);
  const [tenant, setTenant] = useState(null);
  const [adminEmail, setAdminEmail] = useState("");
  const [appsDb, setAppsDb] = useState([]);
  const [form, setForm] = useState({ name: "", legal: "", ruc: "", country: "Perú", rubro: "", phone: "", email: "" });
  const [customRubro, setCustomRubro] = useState("");
  const [inviteEmails, setInviteEmails] = useState([""]);
  const [note, setNote] = useState("");
  const [logoNote, setLogoNote] = useState("");
  const [terms, setTerms] = useState(false);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [sending, setSending] = useState(false);
  const [pendingLogo, setPendingLogo] = useState(null);
  const [logoPreview, setLogoPreview] = useState("");
  const [constituida, setConstituida] = useState(false);
  const [fieldErrors, setFieldErrors] = useState({});
  const [prefix, setPrefix] = useState("+51");

  const next = () => {
    setNote("");
    if (currentSlug === "tu-cuenta") {
      navigate("/onboarding/tu-empresa");
      return;
    }
    const idx = FLOW_SLUGS.indexOf(currentSlug);
    if (idx >= 0 && idx < FLOW_SLUGS.length - 1) {
      navigate(`/onboarding/${FLOW_SLUGS[idx + 1]}`);
    } else {
      navigate("/hub/panel");
    }
  };

  const back = () => {
    setNote("");
    if (currentSlug === "tu-cuenta") {
      navigate("/onboarding/pago");
      return;
    }
    const idx = FLOW_SLUGS.indexOf(currentSlug);
    if (idx > 0) {
      navigate(`/onboarding/${FLOW_SLUGS[idx - 1]}`);
    }
  };

  const handleSubStepChange = (sub) => {
    if (sub === 1) navigate("/onboarding/tu-plan");
    else if (sub === 2) navigate("/onboarding/frecuencia");
    else if (sub === 3) navigate("/onboarding/pago");
  };

  useEffect(() => {
    setNote("");
  }, [currentSlug]);

  const noteIsError = !note.startsWith("✓") && !note.startsWith("Logo");
  const setF = (k) => (e) => {
    const v = e.target.value;
    setForm((f) => ({ ...f, [k]: v }));
    if (fieldErrors[k]) setFieldErrors((fe) => { const n = { ...fe }; n[k] = undefined; return n; });
    if (note.startsWith("Completa los campos")) setNote("");
  };
  const paisSel = PAISES.find((p) => p.nombre === form.country) || null;
  const maxPhoneDigitos = paisSel?.maxDigitos || Math.max(paisSel?.minDigitos || 9, 9);
  // Identidad del usuario autenticado (para la carátula "Tu cuenta" bloqueada).
  const meta = (session?.user?.user_metadata) || {};
  const fullName = meta.full_name || "";
  const nameParts = fullName.trim().split(/\s+/).filter(Boolean);
  const identity = {
    first: nameParts[0] || "",
    last: meta.last_name || nameParts.slice(1).join(" ") || "",
    email: session?.user?.email || "",
  };

  const addInviteField = () => {
    if (inviteEmails.length >= 5) return;
    setInviteEmails((prev) => [...prev, ""]);
  };
  const removeInviteField = (index) => {
    setInviteEmails((prev) => prev.filter((_, i) => i !== index));
  };
  const updateInviteEmail = (index, value) => {
    setInviteEmails((prev) => {
      const next = [...prev];
      next[index] = value;
      return next;
    });
  };

  useEffect(() => {
    (async () => {
      try {
        const { data: { session: s } } = await supabase.auth.getSession();
        if (!s) {
          setLoading(false);
          return;
        }

        const { data: me } = await supabase.from("core_users").select("tenant_id").eq("id", s.user.id).maybeSingle();
        if (!me) {
          await supabase.auth.signOut().catch(() => {});
          setSession(null);
          navigate("/login", { replace: true });
          return;
        }

        setSession(s);
        if (s?.user?.email) setAdminEmail(s.user.email);

        if (me.tenant_id) {
          const { data: t } = await supabase.from("core_tenants").select("*").eq("id", me.tenant_id).single();
          if (t) {
            setTenant(t);
            const c = t.content || {};
            const contact = c.contact || {};
            const { prefix: pfx, digits } = splitPhone(contact.phone || "");
            setPrefix(pfx || "+51");
            const savedRubro = (t.features || {}).rubro || "";
            const isStandard = RUBROS.includes(savedRubro);
            setForm({
              name: t.name || "", legal: t.legal_name || "", ruc: (c.tax_id || "").replace(/\D/g, ""),
              country: contact.country || "", rubro: isStandard ? savedRubro : (savedRubro ? "Otro" : ""),
              phone: digits, email: contact.email || "",
            });
            if (!isStandard && savedRubro) setCustomRubro(savedRubro);
            setConstituida(!!(t.legal_name || c.tax_id));

            // Si la empresa ya está activa y no está en el paso final de confirmación,
            // derivar directamente al panel de administración (la empresa ya no está en borrador):
            if (t.status === "active") {
              if (currentSlug === "listo") {
                // permanecer en pantalla listo
              } else {
                navigate("/hub/panel", { replace: true });
                return;
              }
            } else if (!paso) {
              const { data: currentSubs } = await supabase.from("hub_tenant_app_subscriptions").select("app_id").eq("tenant_id", t.id);
              if (currentSubs && currentSubs.length > 0) {
                navigate("/onboarding/tu-equipo", { replace: true });
              } else {
                navigate("/onboarding/tu-empresa", { replace: true });
              }
            }
          }
        } else {
          // No tiene empresa aún: ir directo al Paso 1 (tu-plan)
          if (!paso) {
            navigate("/onboarding/tu-plan", { replace: true });
          }
        }
        const { data: catalog } = await supabase.from("hub_app_catalog_c").select("slug");
        if (catalog) setAppsDb(catalog.map((a) => a.slug));
      } catch (e) {
        setNote("No se pudo cargar tu cuenta. Comprueba tu conexión e intenta de nuevo.");
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  // Si se ingresa a /onboarding plano sin slug, redirigir a /onboarding/tu-plan
  useEffect(() => {
    if (!paso) {
      navigate("/onboarding/tu-plan", { replace: true });
    }
  }, [paso, navigate]);

  function conTimeout(promise, ms) {
    return new Promise((resolve, reject) => {
      const t = setTimeout(() => reject(new Error("Tiempo de espera agotado. Revisa tu conexión e intenta de nuevo.")), ms);
      promise.then(
        (v) => { clearTimeout(t); resolve(v); },
        (e) => { clearTimeout(t); reject(e); },
      );
    });
  }

  async function leerErrorEdge(error) {
    if (error && typeof error.context?.json === "function") {
      try {
        const j = await error.context.json();
        if (j?.error) return j.error;
      } catch { /* ignorar */ }
    }
    return error?.message || "Error desconocido";
  }

  async function subirLogo(tenantId, blob, baseBranding = {}) {
    const path = `logos/${tenantId}/logo.webp`;
    const { error: upErr } = await supabase.storage.from("resources").upload(path, blob, { upsert: true });
    if (upErr) throw upErr;
    const { data } = supabase.storage.from("resources").getPublicUrl(path);
    const branding = { ...(baseBranding || {}), logo_url: data.publicUrl };
    const { error } = await supabase.from("core_tenants").update({ branding }).eq("id", tenantId);
    if (error) throw error;
    setTenant((prev) => (prev ? { ...prev, branding } : prev));
    setLogoPreview(data.publicUrl);
    setLogoNote("Logo actualizado.");
  }

  function validar() {
    const errs = {};
    if (!form.name.trim()) errs.name = "Escribe el nombre comercial de tu empresa.";
    if (!form.country) errs.country = "Selecciona tu país.";
    const pais = PAISES.find((p) => p.nombre === form.country) || null;
    if (!form.rubro) errs.rubro = "Selecciona el rubro de tu empresa.";
    else if (form.rubro === "Otro" && !customRubro.trim()) errs.customRubro = "Escribe tu rubro o actividad específica.";
    if (!form.phone) errs.phone = "Escribe tu teléfono / WhatsApp.";
    else if (form.phone.length < (pais?.minDigitos || 6)) errs.phone = `El número necesita al menos ${pais?.minDigitos || 6} dígitos.`;
    else if (pais?.maxDigitos && form.phone.length > pais.maxDigitos) errs.phone = `El número de ${pais.nombre} tiene como máximo ${pais.maxDigitos} dígitos.`;
    if (!form.email.trim()) errs.email = "Escribe el correo de contacto.";
    else if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(form.email.trim())) errs.email = "Escribe un correo válido (ej. nombre@empresa.com).";
    if (constituida) {
      if (!form.legal.trim()) errs.legal = "Escribe la razón social de la empresa.";
      const ruc = form.ruc.trim();
      if (!ruc) errs.ruc = "Escribe el RUC / identificación fiscal.";
      else if (pais?.rucDigitos && ruc.length !== pais.rucDigitos) errs.ruc = `El RUC de ${pais.nombre} debe tener exactamente ${pais.rucDigitos} dígitos (has ingresado ${ruc.length}).`;
    }
    return errs;
  }

  function handleCountryChange(e) {
    const v = e.target.value;
    const pais = PAISES.find((p) => p.nombre === v);
    setForm((f) => ({ ...f, country: v }));
    if (pais) setPrefix(pais.dial);
    if (fieldErrors.country) setFieldErrors((fe) => { const n = { ...fe }; n.country = undefined; return n; });
    if (fieldErrors.ruc) setFieldErrors((fe) => { const n = { ...fe }; n.ruc = undefined; return n; });
    if (note.startsWith("Completa los campos")) setNote("");
  }

  function handlePhoneChange(e) {
    const v = e.target.value.replace(/\D/g, "").slice(0, maxPhoneDigitos);
    setForm((f) => ({ ...f, phone: v }));
    if (fieldErrors.phone) setFieldErrors((fe) => { const n = { ...fe }; n.phone = undefined; return n; });
    if (note.startsWith("Completa los campos")) setNote("");
  }

  function handleRucChange(e) {
    const v = e.target.value.replace(/\D/g, "");
    setForm((f) => ({ ...f, ruc: v }));
    if (fieldErrors.ruc) setFieldErrors((fe) => { const n = { ...fe }; n.ruc = undefined; return n; });
    if (note.startsWith("Completa los campos")) setNote("");
  }

  async function saveEmpresa(goNext) {
    setNote("");
    setFieldErrors({});
    const errs = validar();
    if (Object.keys(errs).length) {
      setFieldErrors(errs);
      return;
    }
    setSaving(true);
    try {
      const phoneFull = `${prefix} ${form.phone}`.trim();
      const contact = { email: form.email.trim(), phone: phoneFull, address: "", country: form.country };
      const finalRubro = form.rubro === "Otro" ? customRubro.trim() : form.rubro;
      let newTenantId = tenant?.id || null;
      if (!tenant) {
        // Sin marca: crearla (quedo admin). Slug derivado del nombre.
        const slug = form.name.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "");
        const { data, error } = await conTimeout(
          supabase.functions.invoke("register-brand", {
            body: { name: form.name, slug, plans: [] },
          }),
          45000,
        );
        const errMsg = (error && (await leerErrorEdge(error))) || data?.error;
        if (error || data?.error) {
          // Recuperación: si una vuelta anterior agotó el tiempo (25s hoy) pero
          // el edge igual creó la marca, este reintento da "Slug en uso". En vez
          // de bloquear, reutilizamos esa marca ya creada.
          if (/slug en uso/i.test(String(errMsg || ""))) {
            const { data: me2 } = await supabase
              .from("core_users").select("tenant_id").eq("id", session?.user?.id || "").single();
            const { data: t2 } = me2?.tenant_id
              ? await supabase.from("core_tenants").select("*").eq("id", me2.tenant_id).single()
              : { data: null };
            if (t2) {
              const c2 = t2.content || {};
              const c2t = c2.contact || {};
              const { prefix: pfx2, digits: dg2 } = splitPhone(c2t.phone || "");
              if (pfx2) setPrefix(pfx2);
              const savedR = (t2.features || {}).rubro || "";
              const isStd = RUBROS.includes(savedR);
              setForm((f) => ({
                ...f,
                name: t2.name || f.name,
                country: c2t.country || f.country,
                rubro: isStd ? savedR : (savedR ? "Otro" : ""),
                phone: dg2,
                email: c2t.email || f.email,
                legal: t2.legal_name || f.legal,
                ruc: (c2.tax_id || "").replace(/\D/g, "") || f.ruc,
              }));
              if (!isStd && savedR) setCustomRubro(savedR);
              setConstituida(!!(t2.legal_name || c2.tax_id));
              setTenant(t2);
              newTenantId = t2.id;
            }
          }
          if (!newTenantId) throw new Error(errMsg || "No se pudo registrar la marca.");
        } else {
          if (!data?.tenant) throw new Error("No se pudo registrar la marca.");
          const nuevoTenant = data.tenant;
          newTenantId = nuevoTenant.id;
          const { error: updErr } = await supabase.from("core_tenants").update({
            name: form.name,
            legal_name: form.legal || null,
            content: { tagline: "", contact, tax_id: form.ruc || null },
            features: { ...(nuevoTenant.features || {}), rubro: finalRubro || null, onboarding_completed: false },
          }).eq("id", newTenantId);
          if (updErr) throw updErr;
          setTenant({ ...nuevoTenant, name: form.name, legal_name: form.legal || null, content: { tagline: "", contact, tax_id: form.ruc || null }, features: { ...(nuevoTenant.features || {}), rubro: finalRubro || null, onboarding_completed: false } });
          if (pendingLogo) {
            await subirLogo(newTenantId, pendingLogo, nuevoTenant.branding);
            setPendingLogo(null);
          }
        }
      } else {
        const { error } = await supabase.from("core_tenants").update({
          name: form.name,
          legal_name: form.legal || null,
          content: { tagline: "", contact, tax_id: form.ruc || null },
          features: { ...(tenant.features || {}), rubro: finalRubro, onboarding_completed: false },
        }).eq("id", tenant.id);
        if (error) throw error;
        setTenant({ ...tenant, name: form.name, features: { ...(tenant.features || {}), rubro: finalRubro, onboarding_completed: false } });
      }
      if (goNext) {
        const isYapeMethod = pendingPaymentMethodRef.current === "yape" || pendingPaymentMethodRef.current === "yape_directo";
        const cardTokenId = pendingCardTokenRef.current || pendingCardTokenId;
        if (!cardTokenId && !isYapeMethod) throw new Error("Completa primero la autorización de pago.");
        const activePlan = pendingPlanRef.current || chosenPlan;
        if (isYapeMethod) {
          // Activación directa por Yape (Operativo / Prueba 0.10 para regularización de accesos)
          await saveApps(false, activePlan, {
            status: "active",
            billingType: "one_time",
            autoRenew: false,
            paymentMethod: pendingPaymentMethodRef.current,
            amount: planObjAmountRef.current || 0.10,
          }, newTenantId);
        } else if (pendingBillingTypeRef.current === "one_time" && pendingPaymentMethodRef.current === "card") {
          await startOneTimePayment(newTenantId, cardTokenId, activePlan, planObjAmountRef.current, pendingCardPaymentMethodRef.current);
        } else {
          await startSubscription(newTenantId, cardTokenId, activePlan);
        }
        next();
      }
    } catch (e) {
      setNote("No se pudo guardar: " + e.message);
    } finally {
      setSaving(false);
    }
  }

  async function startSubscription(tenantId, cardTokenId, plan) {
    const baseSlugs = selected.map((raw) => raw === "inventory" ? "inventario" : raw);
    const selectedSlugs = [...new Set(AUTO_APP_PROVISIONING_ENABLED ? [...baseSlugs, "inventario"] : baseSlugs)];
    const { data, error } = await supabase.functions.invoke("mp-subscription-init", {
      body: {
        tenant_id: tenantId,
        card_token_id: cardTokenId,
        items: selectedSlugs.map((app_slug) => ({ app_slug, plan })),
      },
    });
    if (error || data?.error) throw new Error(data?.error || await leerErrorEdge(error));
    if (!data?.preapproval_id) throw new Error("Mercado Pago no devolvió la suscripción.");
    await saveApps(false, plan, { status: data.status === "authorized" ? "trialing" : "pending", mpPreapprovalId: data.preapproval_id }, tenantId);
  }

  async function startOneTimePayment(tenantId, cardTokenId, plan, amount, paymentMethodId) {
    const baseSlugs = selected.map((raw) => raw === "inventory" ? "inventario" : raw);
    const selectedSlugs = [...new Set(AUTO_APP_PROVISIONING_ENABLED ? [...baseSlugs, "inventario"] : baseSlugs)];
    const { data, error } = await supabase.functions.invoke("mp-onetime-payment", {
      body: { tenant_id: tenantId, plan_id: plan, amount, card_token_id: cardTokenId, card_payment_method_id: paymentMethodId, app_slugs: selectedSlugs },
    });
    if (error || data?.error) throw new Error(data?.error || await leerErrorEdge(error));
    if (!data?.payment_id) throw new Error("Mercado Pago no devolvió el pago.");
    if (data.status !== "approved") throw new Error("El pago está pendiente de confirmación.");
    await saveApps(false, plan, { status: "active", billingType: "one_time", autoRenew: false, mpPaymentId: data.payment_id }, tenantId);
  }

  async function saveApps(goNext, planToApply, payment = null, tenantIdOverride = null) {
    setNote("");
    setSaving(true);
    try {
      const activeTenantId = tenantIdOverride || tenant?.id;
      if (!activeTenantId) throw new Error("Primero registra tu empresa.");
      const activePlan = planToApply || chosenPlan || "intermedio";
      const alias = { inventory: "inventario" };
      const elegidas = selected.map((raw) => alias[raw] || raw);
      // Con el alta automática desactivada solo se registran las apps que el
      // cliente marcó explícitamente (nada de inyectar "inventario").
      const selectedSlugs = [...new Set(AUTO_APP_PROVISIONING_ENABLED ? [...elegidas, "inventario"] : elegidas)];

      const [preciosRes, appsRes] = await Promise.all([
        supabase.from("hub_app_plan_pricing_c").select("app_id, plan, price, currency, is_available").eq("plan", activePlan),
        supabase.from("hub_app_catalog_c").select("id, slug"),
      ]);

      const precios = preciosRes.data || [];
      const catalogApps = appsRes.data || [];
      const selectedAppIds = catalogApps.filter((a) => selectedSlugs.includes(a.slug)).map((a) => a.id);

      // Si el usuario desmarcó apps al retroceder, eliminamos las suscripciones desmarcadas.
      // Con el alta automática desactivada no se borran accesos ya otorgados
      // de forma explícita.
      if (AUTO_APP_PROVISIONING_ENABLED && selectedAppIds.length > 0) {
        await supabase
          .from("hub_tenant_app_subscriptions")
          .delete()
           .eq("tenant_id", activeTenantId)
          .not("app_id", "in", `(${selectedAppIds.join(",")})`);
      }

      const now = new Date();
      const in30Days = new Date(now.getTime() + TRIAL_DAYS * 24 * 60 * 60 * 1000);
      // Sin alta automática no hay prueba de 30 días: la suscripción nace con el
      // estado real del pago (o "pending", que no da acceso).
      const subStatus = AUTO_APP_PROVISIONING_ENABLED ? (payment?.status || "trialing") : (payment?.status || "pending");
      const in90Days = new Date(now.getTime() + 90 * 24 * 60 * 60 * 1000);

      const priceByPlan = {
        basico: 30,
        intermedio: 50,
        premium: 70,
      };

      const upsertPromises = selectedSlugs.map((slug) => {
        const app = catalogApps.find((a) => a.slug === slug);
        if (!app) return Promise.resolve();
        const precio = precios.find((p) => p.app_id === app.id);
        const listPrice = precio?.price ? Number(precio.price) : (activePlan === "intermedio" ? 100 : (activePlan === "premium" ? 140 : 60));

        return supabase.from("hub_tenant_app_subscriptions").upsert(
          {
             tenant_id: activeTenantId,
            app_id: app.id,
            plan: activePlan,
             status: subStatus,
             billing_type: payment?.billingType || "recurring",
             auto_renew: payment?.autoRenew ?? true,
             mp_payment_id: payment?.mpPaymentId || null,
            trial_started_at: AUTO_APP_PROVISIONING_ENABLED ? now.toISOString() : null,
            trial_ends_at: AUTO_APP_PROVISIONING_ENABLED ? in30Days.toISOString() : null,
            current_period_start: now.toISOString(),
            current_period_end: in30Days.toISOString(),
            list_price_at_signup: listPrice,
            contracted_price: priceByPlan[activePlan] || 50,
            price_currency: precio?.currency || "PEN",
            trial_days_granted: AUTO_APP_PROVISIONING_ENABLED ? TRIAL_DAYS : 0,
            trial_requires_card: AUTO_APP_PROVISIONING_ENABLED,
             trial_source: AUTO_APP_PROVISIONING_ENABLED ? "onboarding_canva_30d" : null,
             mp_preapproval_id: payment?.mpPreapprovalId || null,
          },
          { onConflict: "tenant_id,app_id" },
        );
      });

      await Promise.all(upsertPromises);

        if (payment?.status === "pending") throw new Error("Mercado Pago aún no autorizó la tarjeta.");

       // Activar tenant solo después de que Mercado Pago confirme la suscripción.
      await supabase.from("core_tenants").update({
        status: "active",
        features: {
           ...(tenant?.features || {}),
          trial_plan: AUTO_APP_PROVISIONING_ENABLED ? activePlan : null,
          trial_started_at: AUTO_APP_PROVISIONING_ENABLED ? now.toISOString() : null,
          trial_ends_at: AUTO_APP_PROVISIONING_ENABLED ? in30Days.toISOString() : null,
          catalog_promo_active: true,
          catalog_promo_until: in90Days.toISOString(),
        },
       }).eq("id", activeTenantId);

      setTenant((prev) => (prev ? {
        ...prev,
        status: "active",
        features: {
          ...(prev.features || {}),
          trial_plan: AUTO_APP_PROVISIONING_ENABLED ? activePlan : null,
          trial_started_at: AUTO_APP_PROVISIONING_ENABLED ? now.toISOString() : null,
          trial_ends_at: AUTO_APP_PROVISIONING_ENABLED ? in30Days.toISOString() : null,
          catalog_promo_active: true,
          catalog_promo_until: in90Days.toISOString(),
        },
      } : prev));

      // Sincronizar roles del usuario creador para las apps seleccionadas
      if (session?.user?.id && tenant?.id && selectedAppIds.length > 0) {
        try {
          for (const appId of selectedAppIds) {
            await supabase.from("core_user_app_roles").upsert(
              {
                user_id: session.user.id,
                tenant_id: tenant.id,
                app_id: appId,
                role: "admin",
              },
              { onConflict: "user_id,tenant_id,app_id" }
            );
          }
        } catch (_) {}
      }

      if (goNext) next();
    } catch (e) {
      setNote("No se pudo guardar: " + e.message);
    } finally {
      setSaving(false);
    }
  }

  async function finishEquipoAndNext() {
    setNote("");
    const validEmails = inviteEmails.map((e) => e.trim()).filter(Boolean);
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
    const invalid = validEmails.find((e) => !emailRegex.test(e));
    if (invalid) {
      setNote(`El correo "${invalid}" no tiene un formato válido.`);
      return;
    }
    if (validEmails.length > 0 && tenant) {
      setSending(true);
      try {
        const alias = { inventory: "inventario" };
        const appSlugs = selected.map((raw) => alias[raw] || raw);
        await Promise.all(
          validEmails.map((email) =>
            supabase.functions.invoke("invite-user", {
              body: {
                email,
                tenant_id: tenant.id,
                role: "viewer",
                app_slugs: appSlugs,
              },
            })
          )
        );
      } catch (err) {
        console.error("Error enviando invitaciones:", err);
      } finally {
        setSending(false);
      }
    }
    next();
  }

  async function uploadLogo(file) {
    setNote("");
    setLogoNote("");
    if (!file) return;
    if (!esImagenWebpValida(file)) {
      setNote("Formato no permitido: usa PNG, JPG o WebP.");
      return;
    }
    setLogoPreview(URL.createObjectURL(file));
    const webp = await convertirAWebp(file, { scale: 1, quality: 0.92, maxEdge: 1200 });
    if (!webp) {
      setNote("No se pudo convertir la imagen a WebP.");
      return;
    }
    if (!tenant) {
      // La marca aún no existe: se sube automáticamente al crear la empresa.
      setPendingLogo(webp);
      setLogoNote("Logo listo: se subirá al guardar tu empresa.");
      return;
    }
    try {
      await subirLogo(tenant.id, webp, tenant.branding);
    } catch (e) {
      setNote("No se pudo subir el logo: " + e.message);
    }
  }

  return (
    <div className="onboarding">
      <main className={isPlanStep ? "step-3-main" : ""}>

        {loading && (
          <section className="card wide onboarding-skeleton">
            <div className="sk-line sk-eyebrow" />
            <div className="sk-line sk-title" />
            <div className="sk-line sk-desc" />
            <div className="sk-upload" />
            <div className="grid">
              <div className="sk-field"><div className="sk-line sk-label" /><div className="sk-input" /></div>
              <div className="sk-field"><div className="sk-line sk-label" /><div className="sk-input" /></div>
              <div className="sk-field"><div className="sk-line sk-label" /><div className="sk-input" /></div>
              <div className="sk-field"><div className="sk-line sk-label" /><div className="sk-input" /></div>
              <div className="sk-field"><div className="sk-line sk-label" /><div className="sk-input" /></div>
              <div className="sk-field"><div className="sk-line sk-label" /><div className="sk-input" /></div>
            </div>
            <div className="sk-field" style={{ marginTop: 14 }}><div className="sk-line sk-label" /><div className="sk-input" /></div>
            <div className="actions" style={{ marginTop: 24 }}><div className="sk-line sk-btn" /><div className="sk-line sk-btn" /></div>
          </section>
        )}

        {!loading && isPlanStep && (
          <section className="card wider canva-onboarding-card">
            <CanvaPlanSelector
              selectedPlan={chosenPlan}
              onSelectPlan={(pId) => setChosenPlan(pId)}
              subStep={planSubStep}
              onSubStepChange={handleSubStepChange}
              onContinue={async (planObj) => {
                if (planObj?.id) {
                  pendingPlanRef.current = planObj.id;
                  setChosenPlan(planObj.id);
                }
                if (planObj?.cardTokenId) {
                  pendingCardTokenRef.current = planObj.cardTokenId;
                  setPendingCardTokenId(planObj.cardTokenId);
                }
                if (planObj?.billingType) {
                  pendingBillingTypeRef.current = planObj.billingType;
                }
                if (planObj?.paymentMethod) {
                  pendingPaymentMethodRef.current = planObj.paymentMethod;
                }
                if (planObj?.cardPaymentMethodId) {
                  pendingCardPaymentMethodRef.current = planObj.cardPaymentMethodId;
                }
                if (planObj?.price) {
                  planObjAmountRef.current = planObj.price;
                }
                navigate("/onboarding/tu-empresa");
              }}
              loading={saving}
            />
            <Notice error={noteIsError}>{note}</Notice>
          </section>
        )}

        {!loading && currentSlug === "tu-cuenta" && (
          <section className="card">
            <small className="eyebrow">{session ? "TU CUENTA" : "EMPECEMOS"}</small>
            <h1>{session ? "Tu cuenta" : "Crea tu cuenta."}</h1>
            <p>{session
              ? "Estos datos se leen de tu cuenta y están bloqueados. No se pueden modificar desde aquí."
              : "Primero necesitamos tus datos personales. Después registrarás tu empresa y crearás tu espacio en Qaway Hub."}</p>
            <div className="grid">
              <Field label="Nombre" placeholder="Carlos" value={session ? identity.first : undefined} lock={!!session} />
              <Field label="Apellidos" placeholder="Tu apellido" value={session ? identity.last : undefined} lock={!!session} />
            </div>
            <Field label="Correo electrónico" placeholder="nombre@empresa.com" type="email" value={session ? identity.email : undefined} lock={!!session} />
            <Field label="Contraseña" placeholder="Crea una contraseña segura" type="password" value={session ? "••••••••" : undefined} lock={!!session} />
            {!session && (
              <label className="check"><input type="checkbox" checked={terms} onChange={(e) => setTerms(e.target.checked)} /> Acepto los términos y condiciones.</label>
            )}
            <div className="actions" style={{ justifyContent: "space-between" }}>
              <button className="secondary" onClick={back} style={{ display: "inline-flex", alignItems: "center", gap: 6 }}>
                <ArrowLeft size={16} />
                <span>Atrás</span>
              </button>
              <button className="primary" disabled={!session && !terms} onClick={() => { if (session) { next(); } else { navigate("/login"); } }} style={{ display: "inline-flex", alignItems: "center", gap: 6 }}>
                <span>Continuar</span>
                <ArrowRight size={16} />
              </button>
            </div>
          </section>
        )}

        {!loading && currentSlug === "tu-empresa" && (
          <section className="card wide">
            <small className="eyebrow">TU EMPRESA</small>
            <h1>Ahora cuéntanos sobre tu marca.</h1>
            <p>Esta información será la base de tu espacio de trabajo. Podrás completarla o modificarla después.</p>

            <div className="logoUpload">
              {logoPreview ? (
                <img src={logoPreview} alt="Logo" className="logo-preview-img" />
              ) : (
                <div className="logo-icon-box">
                  <ImagePlus size={22} strokeWidth={2} />
                </div>
              )}
              <section className="logo-text-section">
                <b>Logo de tu empresa</b>
                <small>PNG, JPG o WebP · Se optimiza automáticamente a WebP</small>
                {logoNote ? (
                  <span className="logo-note">
                    <CheckCircle2 size={13} style={{ display: "inline", verticalAlign: "middle", marginRight: 4 }} />
                    {logoNote}
                  </span>
                ) : null}
              </section>
              <button
                type="button"
                className="btn-upload-logo"
                onClick={() => document.getElementById("hb-logo-file").click()}
              >
                <Upload size={14} />
                <span>Subir logo</span>
              </button>
              <input
                id="hb-logo-file"
                type="file"
                accept=".png,.jpg,.jpeg,.webp"
                style={{ display: "none" }}
                onChange={(e) => uploadLogo(e.target.files && e.target.files[0])}
              />
            </div>

            <Field label="Nombre comercial" placeholder="Ej. CoraVet" value={form.name} onChange={setF("name")} required invalid={!!fieldErrors.name} error={fieldErrors.name} />

            <div className="grid">
              <SelectField label="País" value={form.country} onChange={handleCountryChange} required invalid={!!fieldErrors.country} error={fieldErrors.country} placeholder="Selecciona tu país…">
                {PAISES.map((p) => <option key={p.codigo} value={p.nombre}>{p.nombre}</option>)}
              </SelectField>
              <SelectField label="Rubro / actividad" value={form.rubro} onChange={setF("rubro")} required invalid={!!fieldErrors.rubro} error={fieldErrors.rubro} placeholder="Selecciona tu rubro…">
                {RUBROS.map((r) => <option key={r} value={r}>{r}</option>)}
              </SelectField>
            </div>
            {form.rubro === "Otro" && (
              <Field label="Especifica tu rubro" placeholder="Ej. Consultoría, Arquitectura..." value={customRubro} onChange={(e) => { setCustomRubro(e.target.value); if (fieldErrors.customRubro) setFieldErrors(fe => ({ ...fe, customRubro: undefined })); }} required invalid={!!fieldErrors.customRubro} error={fieldErrors.customRubro} />
            )}

            <label className="check constituida">
              <input type="checkbox" checked={constituida} onChange={(e) => setConstituida(e.target.checked)} />
              <span>¿Es una empresa constituida?<small>De serlo, la Razón social y el RUC serán obligatorios.</small></span>
            </label>

            <div className="grid">
              <Field label="Razón social" placeholder="Nombre legal de la empresa" value={form.legal} onChange={setF("legal")} disabled={!constituida} required={constituida} invalid={!!fieldErrors.legal} error={fieldErrors.legal} />
              <Field label={paisSel?.nombre === "Perú" ? "RUC / identificación fiscal" : "Identificación fiscal / RUC"} placeholder={paisSel?.nombre === "Perú" ? "Ej. 20601234567 (11 dígitos)" : "Ingresa tu identificación"} value={form.ruc} onChange={handleRucChange} maxLength={paisSel?.rucDigitos ? paisSel.rucDigitos + 2 : 25} disabled={!constituida} required={constituida} invalid={!!fieldErrors.ruc} error={fieldErrors.ruc} />
              <label className={`field ${fieldErrors.phone ? "invalid" : ""}`}>
                <span>Teléfono / WhatsApp<b className="req"> *</b></span>
                <div className="phoneRow">
                  <input className="phonePrefix" value={prefix} onChange={(e) => setPrefix(e.target.value.replace(/[^\d+ ]/g, "").slice(0, 6))} maxLength={6} placeholder="+51" inputMode="tel" />
                  <input type="tel" value={form.phone} onChange={handlePhoneChange} placeholder="999 999 999" inputMode="tel" maxLength={maxPhoneDigitos} />
                </div>
                {fieldErrors.phone ? <em className="field-error">{fieldErrors.phone}</em> : null}
              </label>
              <Field label="Correo de contacto" placeholder="contacto@empresa.com" type="email" value={form.email} onChange={setF("email")} required invalid={!!fieldErrors.email} error={fieldErrors.email} />
            </div>

            <Notice error={noteIsError}>{note}</Notice>
            <div className="actions">
              <button className="secondary" onClick={back} style={{ display: "inline-flex", alignItems: "center", gap: 6 }}>
                <ArrowLeft size={16} />
                <span>Atrás</span>
              </button>
              <button className="primary" disabled={saving} onClick={() => saveEmpresa(true)} style={{ display: "inline-flex", alignItems: "center", gap: 6 }}>
                <span>{saving ? "Creando tu espacio…" : "Continuar"}</span>
                <ArrowRight size={16} />
              </button>
            </div>
          </section>
        )}

        {!loading && currentSlug === "tu-equipo" && (
          <section className="card">
            <small className="eyebrow">TU EQUIPO</small>
            <h1>¿Trabajarás con otras personas?</h1>
            <p>Puedes invitar a personas de tu equipo ahora o hacerlo después desde tu panel de administración.</p>

            <div className="invite-box">
              {inviteEmails.map((email, idx) => (
                <div key={idx} className="invite-row">
                  <input
                    type="email"
                    placeholder={`correo-${idx + 1}@empresa.com`}
                    value={email}
                    onChange={(e) => updateInviteEmail(idx, e.target.value)}
                  />
                  {inviteEmails.length > 1 && (
                    <button type="button" className="btn-remove-invite" onClick={() => removeInviteField(idx)} title="Eliminar fila">
                      <Trash2 size={14} />
                    </button>
                  )}
                </div>
              ))}

              {inviteEmails.length < 5 ? (
                <button type="button" className="btn-add-invite" onClick={addInviteField}>
                  <Plus size={15} />
                  <span>Añadir otra persona ({inviteEmails.length}/5)</span>
                </button>
              ) : null}
              <p className="invite-max-hint">Puedes invitar hasta 5 personas para arrancar. Podrás administrar accesos, roles y reenviar invitaciones en cualquier momento desde tu Panel de Usuarios.</p>
            </div>

            <Notice error={noteIsError}>{note}</Notice>

            <div className="note admin-role-box">
              <div className="role-badge">
                <ShieldCheck size={13} style={{ display: "inline", verticalAlign: "middle", marginRight: 4 }} />
                ADMINISTRADOR DEL ESPACIO
              </div>
              <b>Tú eres el administrador de la empresa</b>
              <span>Tendrás el control total sobre las aplicaciones activas, facturación y la asignación de roles o permisos para cada miembro de tu equipo.</span>
            </div>

            <div className="actions">
              <button className="secondary" onClick={back} style={{ display: "inline-flex", alignItems: "center", gap: 6 }}>
                <ArrowLeft size={16} />
                <span>Atrás</span>
              </button>
              <button className="primary" disabled={sending} onClick={finishEquipoAndNext} style={{ display: "inline-flex", alignItems: "center", gap: 6 }}>
                <span>{sending ? "Invitando equipo…" : "Crear mi espacio"}</span>
                <ArrowRight size={16} />
              </button>
            </div>
          </section>
        )}

        {!loading && currentSlug === "listo" && (
          <section className="card done">
            <div className="success">
              <Check size={32} strokeWidth={2.5} />
            </div>
            <small className="eyebrow">TODO LISTO</small>
            <h1>Bienvenido a Qaway Hub.</h1>
            <p>Tu espacio de trabajo está preparado. Desde aquí podrás gestionar tus aplicaciones, equipo y operación digital.</p>
            <div className="summary">
              <div><span>Empresa</span><b>{tenant?.name || form.name || "Tu empresa"}</b></div>
              <div><span>Administrador</span><b>{adminEmail || "Tú"}</b></div>
              <div><span>Aplicaciones</span><b>{selected.join(" · ")}</b></div>
            </div>
            <div className="actions" style={{ marginTop: 24 }}>
              <button className="secondary" onClick={back} style={{ display: "inline-flex", alignItems: "center", gap: 6 }}>
                <ArrowLeft size={16} />
                <span>Atrás</span>
              </button>
              <button
                className="primary"
                style={{ flex: 1, marginLeft: 12, display: "inline-flex", alignItems: "center", justifyContent: "center", gap: 6 }}
                onClick={async () => {
                  const tId = tenant?.id;
                  if (tId) {
                    try {
                      localStorage.setItem(`qaway.onboarding_completed.${tId}`, 'true');
                      await supabase.from("core_tenants").update({
                        features: {
                          ...(tenant.features || {}),
                          onboarding_completed: true,
                        },
                      }).eq("id", tId);
                    } catch (e) {
                      console.warn("No se pudo actualizar onboarding_completed en BD:", e);
                    }
                  }
                  navigate("/hub/panel", { replace: true });
                }}
              >
                <span>Entrar a mi Hub</span>
                <ArrowRight size={16} />
              </button>
            </div>
          </section>
        )}
      </main>

      <style>{`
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
      `}</style>
    </div>
  );
}
