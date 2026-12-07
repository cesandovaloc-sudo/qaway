import { useState, useRef, useEffect } from "react";
import { motion } from "framer-motion";
import { Check, ArrowRight, ShieldCheck, Zap, Lock, Loader2, ChevronDown } from "lucide-react";
import { supabase } from "@/config/supabase";
import { enviarFormularioContacto } from "@/services/contactoService";
import { trackLead } from '@/lib/analytics/metaPixel';

function BrandSelect({ id, label, value, options, onChange }) {
  const [open, setOpen] = useState(false);
  const containerRef = useRef(null);

  useEffect(() => {
    if (!open) return undefined;
    const handleOutside = (e) => {
      if (containerRef.current && !containerRef.current.contains(e.target)) {
        setOpen(false);
      }
    };
    const handleEsc = (e) => {
      if (e.key === "Escape") setOpen(false);
    };
    document.addEventListener("mousedown", handleOutside);
    document.addEventListener("keydown", handleEsc);
    return () => {
      document.removeEventListener("mousedown", handleOutside);
      document.removeEventListener("keydown", handleEsc);
    };
  }, [open]);

  return (
    <div ref={containerRef} className="relative flex flex-col gap-1.5">
      <label
        htmlFor={id}
        style={{ fontSize: "11px", fontWeight: "800", color: "#71717a", letterSpacing: "0.08em" }}
      >
        {label}
      </label>
      <button
        id={id}
        type="button"
        aria-haspopup="listbox"
        aria-expanded={open}
        onClick={() => setOpen((prev) => !prev)}
        className={`flex h-12 w-full items-center justify-between gap-2 rounded-[10px] border bg-[#fcfcfd] px-3.5 text-left text-[14px] text-[#18181b] transition-all outline-none cursor-pointer ${
          open
            ? "border-[var(--qw2-primary)] ring-2 ring-[var(--qw2-primary)]/15 bg-white"
            : "border-[#e4e4e7] hover:border-[#cbd5e1]"
        }`}
      >
        <span className="truncate">{value}</span>
        <ChevronDown
          size={16}
          className={`shrink-0 text-[#71717a] transition-transform duration-200 ${
            open ? "rotate-180 text-[var(--qw2-primary)]" : ""
          }`}
        />
      </button>

      {open && (
        <ul
          role="listbox"
          aria-labelledby={id}
          className="absolute left-0 right-0 top-[calc(100%+6px)] z-40 overflow-hidden rounded-xl border border-[#e4e4e7] bg-white p-1.5 shadow-[0_14px_34px_rgba(17,17,17,0.12)]"
        >
          {options.map((opt) => {
            const isSelected = opt === value;
            return (
              <li key={opt} role="option" aria-selected={isSelected}>
                <button
                  type="button"
                  onClick={() => {
                    onChange(opt);
                    setOpen(false);
                  }}
                  className={`flex w-full items-center justify-between gap-2 rounded-lg px-3 py-2 text-left text-[13.5px] transition-colors cursor-pointer ${
                    isSelected
                      ? "bg-[#eff4ff] font-semibold text-[var(--qw2-primary)]"
                      : "text-[#18181b] hover:bg-[#f4f6fa] hover:text-[var(--qw2-primary)]"
                  }`}
                >
                  <span className="truncate">{opt}</span>
                  {isSelected && <Check size={15} className="shrink-0 text-[var(--qw2-primary)]" />}
                </button>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}

export function QawayLeadContactForm() {
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [submitError, setSubmitError] = useState("");
  const [selectedBudget, setSelectedBudget] = useState("S/ 250 – S/ 400 (Web Comercial)");
  const [selectedTimeline, setSelectedTimeline] = useState("1 a 2 semanas");

  const budgetOptions = [
    "S/ 80 – S/ 150 (One Web)",
    "S/ 250 – S/ 400 (Web Comercial)",
    "S/ 450 – S/ 700 (Tienda Online)",
    "+ S/ 800 (A Medida / Corporativo)",
  ];
  const timelineOptions = [
    "⚡ Urgente / Inmediato (< 48 h)",
    "1 a 2 semanas",
    "1 mes",
    "Flexible / En planificación",
  ];

  const submit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    setSubmitError("");

    const fd = new FormData(e.currentTarget);
    const lead = {
      name: String(fd.get("name") || "").trim(),
      email: String(fd.get("email") || "").trim().toLowerCase(),
      company: String(fd.get("company") || "").trim(),
      phone: String(fd.get("phone") || "").trim(),
      budget: selectedBudget,
      timeline: selectedTimeline,
      message: String(fd.get("message") || "").trim(),
      source: "Desarrollo Web",
    };

    try {
      // 1. Enviar a Supabase (de fondo sin bloquear si hay restricción de RLS)
      try {
        await supabase.from("leads").insert([
          {
            client_name: lead.name,
            contact_info: lead.phone,
            source: lead.source,
            stage: "new",
            metadata: {
              email: lead.email,
              company: lead.company,
              budget: lead.budget,
              timeline: lead.timeline,
              message: lead.message || "Sin mensaje adicional",
            },
          },
        ]);
      } catch (spErr) {
        console.warn("Supabase insert warning:", spErr);
      }

      // 2. Enviar por correo de forma segura mediante Edge Function en Supabase
      await enviarFormularioContacto({
        origen: "proyectos",
        subject: `Nuevo Lead Desarrollo Web: ${lead.name} (${lead.company || "Sin empresa"})`,
        nombre: lead.name,
        correo: lead.email,
        empresa: lead.company || "No especificada",
        telefono: lead.phone,
        presupuesto: lead.budget,
        plazo_estimado: lead.timeline,
        mensaje: lead.message || "Sin mensaje adicional",
      });

      setSubmitted(true);
      trackLead('Landing Desarrollo Web');
      e.currentTarget.reset();

      // 3. Mapear el plan seleccionado e ingresarlo al carrito
      let selectedProduct = {
        id: 'web-comercial',
        title: 'Web Comercial Corporativa',
        slug: 'web-comercial',
        price: 290.0,
        type: 'service',
        category: 'Desarrollo Web',
        quantity: 1,
        image_url: 'https://images.unsplash.com/photo-1460925895917-afdab827c52f?auto=format&fit=crop&w=600&q=80',
      };

      if (selectedBudget.includes("One Web")) {
        selectedProduct = {
          id: 'one-web',
          title: 'One Web (Landing Page de Alto Impacto)',
          slug: 'one-web',
          price: 79.90,
          type: 'service',
          category: 'Desarrollo Web',
          quantity: 1,
          image_url: 'https://images.unsplash.com/photo-1467232004584-a241de8bcf5d?auto=format&fit=crop&w=600&q=80',
        };
      } else if (selectedBudget.includes("Tienda Online")) {
        selectedProduct = {
          id: 'tienda-online',
          title: 'Tienda Online Autoadministrable',
          slug: 'tienda-online',
          price: 490.0,
          type: 'service',
          category: 'Desarrollo Web',
          quantity: 1,
          image_url: 'https://images.unsplash.com/photo-1556742049-0a67e55722c0?auto=format&fit=crop&w=600&q=80',
        };
      }

      // Guardar en el carrito persistente
      try {
        const currentCart = JSON.parse(localStorage.getItem('qaway_cart') || '[]');
        const exists = currentCart.find((p) => p.id === selectedProduct.id);
        const nextCart = exists ? currentCart : [...currentCart, selectedProduct];
        localStorage.setItem('qaway_cart', JSON.stringify(nextCart));
        localStorage.setItem('qaway_checkout_user', JSON.stringify({
          name: lead.name,
          email: lead.email,
          phone: lead.phone,
        }));
      } catch (err) {
        console.warn('Error al persistir carrito:', err);
      }

      // Redirigir al Carrito oficial de pagos
      window.location.href = `/carrito?add=${selectedProduct.slug}`;
    } catch (err) {
      console.error("Error al enviar formulario:", err);
      setSubmitError("Hubo un problema de conexión. Puedes escribirnos directamente por WhatsApp.");
    } finally {
      setSubmitting(false);
    }
  };

  const resetForm = () => setSubmitted(false);

  return (
    <section id="contacto" style={{ padding: "105px 0 115px", background: "#f8f9fc", borderTop: "1px solid #e4e4e7" }}>
      <div className="h-container" style={{ maxWidth: "1260px" }}>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(380px, 1fr))", gap: "56px", alignItems: "center" }}>
          
          {/* Columna Izquierda: Información y Garantías */}
          <motion.div
            initial={{ opacity: 0, y: 22 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.15 }}
            transition={{ duration: 0.65, ease: [0.21, 0.47, 0.32, 0.98] }}
            style={{ paddingRight: "10px" }}
          >
            <span className="qw-kicker-capsule">
              CONTACTO
            </span>

            <h2
              style={{
                color: "#111111",
                margin: "0 0 18px",
                lineHeight: "1.18",
                letterSpacing: "-0.02em" }}
            >
              Cuéntanos tu proyecto y te enviamos{" "}
              <span style={{ color: "var(--qw2-primary)" }}>una propuesta.</span>
            </h2>

            <p style={{ color: "#52525b", fontSize: "16px", lineHeight: "1.6", margin: "0 0 36px" }}>
              Completa el formulario y recibirás alcance, plazos y una propuesta personalizada para tu proyecto.
            </p>

            <div style={{ width: "100%", height: "1px", background: "#e4e4e7", marginBottom: "36px" }} />

            {/* Viñetas de Garantía */}
            <div style={{ display: "flex", flexDirection: "column", gap: "24px" }}>
              <div style={{ display: "flex", gap: "14px", alignItems: "flex-start" }}>
                <span style={{ width: "8px", height: "8px", borderRadius: "50%", background: "var(--qw2-primary)", marginTop: "6px", flexShrink: 0 }} />
                <div>
                  <strong style={{ fontSize: "15.5px", color: "#111111", display: "block" }}>Propuesta en 24 h</strong>
                  <span style={{ color: "#71717a", fontSize: "13.5px" }}>Con alcance y precio detallado sin compromiso.</span>
                </div>
              </div>

              <div style={{ display: "flex", gap: "14px", alignItems: "flex-start" }}>
                <span style={{ width: "8px", height: "8px", borderRadius: "50%", background: "var(--qw2-primary)", marginTop: "6px", flexShrink: 0 }} />
                <div>
                  <strong style={{ fontSize: "15.5px", color: "#111111", display: "block" }}>Prototipo antes de pagar el total</strong>
                  <span style={{ color: "#71717a", fontSize: "13.5px" }}>Apruebas el diseño primero antes de la publicación final.</span>
                </div>
              </div>
            </div>
          </motion.div>

          {/* Columna Derecha: Tarjeta de Formulario Optimizada */}
          <motion.div
            initial={{ opacity: 0, y: 22 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.15 }}
            transition={{ duration: 0.65, delay: 0.15, ease: [0.21, 0.47, 0.32, 0.98] }}
            style={{
              background: "#ffffff",
              border: "1px solid #e4e4e7",
              borderRadius: "24px",
              padding: "48px 42px",
              boxShadow: "0 14px 40px rgba(0,0,0,0.05)" }}
          >
            {submitted ? (
              <div style={{ textAlign: "center", padding: "40px 10px" }}>
                <div style={{ width: "56px", height: "56px", borderRadius: "50%", background: "var(--qw2-primary)", color: "#fff", display: "flex", alignItems: "center", justifyContent: "center", margin: "0 auto 18px" }}>
                  <Check size={30} strokeWidth={2.5} />
                </div>
                <h3 style={{ fontSize: "22px", fontWeight: "700", color: "#111111", margin: "0 0 8px" }}>¡Solicitud enviada!</h3>
                <p style={{ color: "#71717a", fontSize: "14.5px", margin: "0 0 20px" }}>Nos pondremos en contacto contigo en menos de 24 horas.</p>
                <button type="button" onClick={resetForm} style={{ background: "transparent", border: "none", borderBottom: "2px solid var(--qw2-primary)", color: "#111111", fontWeight: "700", cursor: "pointer", fontSize: "13px" }}>
                  Enviar otra consulta
                </button>
              </div>
            ) : (
              <form onSubmit={submit} style={{ display: "flex", flexDirection: "column", gap: "22px" }}>
                
                {/* Nombre y Email */}
                <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(210px, 1fr))", gap: "16px" }}>
                  <div style={{ display: "flex", flexDirection: "column", gap: "6px" }}>
                    <label style={{ fontSize: "11px", fontWeight: "800", color: "#71717a", letterSpacing: "0.08em" }}>NOMBRE</label>
                    <input type="text" name="name" required autoComplete="name" placeholder="Carlos Sandoval" style={{ width: "100%", height: "48px", padding: "0 14px", borderRadius: "10px", border: "1px solid #e4e4e7", background: "#fcfcfd", fontSize: "14px", color: "#18181b", outline: "none" }} />
                  </div>
                  <div style={{ display: "flex", flexDirection: "column", gap: "6px" }}>
                    <label style={{ fontSize: "11px", fontWeight: "800", color: "#71717a", letterSpacing: "0.08em" }}>EMAIL</label>
                    <input type="email" name="email" required autoComplete="email" placeholder="hola@empresa.com" style={{ width: "100%", height: "48px", padding: "0 14px", borderRadius: "10px", border: "1px solid #e4e4e7", background: "#fcfcfd", fontSize: "14px", color: "#18181b", outline: "none" }} />
                  </div>
                </div>

                {/* Empresa y WhatsApp */}
                <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(210px, 1fr))", gap: "16px" }}>
                  <div style={{ display: "flex", flexDirection: "column", gap: "6px" }}>
                    <label style={{ fontSize: "11px", fontWeight: "800", color: "#71717a", letterSpacing: "0.08em" }}>EMPRESA O MARCA</label>
                    <input type="text" name="company" autoComplete="organization" placeholder="Mi Marca SAC" style={{ width: "100%", height: "48px", padding: "0 14px", borderRadius: "10px", border: "1px solid #e4e4e7", background: "#fcfcfd", fontSize: "14px", color: "#18181b", outline: "none" }} />
                  </div>
                  <div style={{ display: "flex", flexDirection: "column", gap: "6px" }}>
                    <label style={{ fontSize: "11px", fontWeight: "800", color: "#71717a", letterSpacing: "0.08em" }}>WHATSAPP</label>
                    <input type="tel" name="phone" required autoComplete="tel" inputMode="tel" placeholder="+51 999 999 999" style={{ width: "100%", height: "48px", padding: "0 14px", borderRadius: "10px", border: "1px solid #e4e4e7", background: "#fcfcfd", fontSize: "14px", color: "#18181b", outline: "none" }} />
                  </div>
                </div>

                {/* Fila Única: Presupuesto y Plazo en Opciones Desplegables de Marca */}
                <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(210px, 1fr))", gap: "16px" }}>
                  <BrandSelect
                    id="lead-budget-select"
                    label="PRESUPUESTO ESTIMADO"
                    value={selectedBudget}
                    options={budgetOptions}
                    onChange={setSelectedBudget}
                  />

                  <BrandSelect
                    id="lead-timeline-select"
                    label="¿PARA CUÁNDO LO NECESITAS?"
                    value={selectedTimeline}
                    options={timelineOptions}
                    onChange={setSelectedTimeline}
                  />
                </div>

                {/* Mensaje */}
                <div style={{ display: "flex", flexDirection: "column", gap: "6px" }}>
                  <label style={{ fontSize: "11px", fontWeight: "800", color: "#71717a", letterSpacing: "0.08em" }}>CUÉNTANOS DEL PROYECTO</label>
                  <textarea name="message" rows={3} placeholder="Objetivo, referencias, funcionalidades clave..." style={{ width: "100%", padding: "12px 14px", borderRadius: "10px", border: "1px solid #e4e4e7", background: "#fcfcfd", fontSize: "14px", color: "#18181b", outline: "none", resize: "vertical" }} />
                </div>

                {/* Botón */}
                <motion.button
                  type="submit"
                  disabled={submitting}
                  whileHover={submitting ? {} : { y: -2, backgroundColor: "var(--qw2-primary-hover)", boxShadow: "0 12px 28px rgba(0, 87, 255, 0.38)" }}
                  whileTap={submitting ? {} : { scale: 0.98 }}
                  transition={{ duration: 0.18, ease: "easeOut" }}
                  style={{
                    display: "flex",
                    width: "100%",
                    height: "52px",
                    alignItems: "center",
                    justifyContent: "center",
                    gap: "8px",
                    borderRadius: "12px",
                    border: "none",
                    background: "var(--qw2-primary)",
                    color: "#ffffff",
                    fontSize: "15px",
                    fontWeight: "700",
                    cursor: submitting ? "wait" : "pointer",
                    boxShadow: "0 8px 22px rgba(0, 87, 255, 0.28)" }}
                >
                  {submitting ? (
                    <>
                      <Loader2 size={18} className="animate-spin" />
                      <span>Enviando solicitud...</span>
                    </>
                  ) : (
                    <>
                      <span>Continuar con mi Pedido</span>
                      <ArrowRight size={18} />
                    </>
                  )}
                </motion.button>

                <p style={{ color: "#71717a", fontSize: "12px", textAlign: "center", margin: 0 }}>
                  Respuesta en menos de 24 h. Sin compromiso.
                </p>

                {submitError && <p style={{ color: "#dc2626", fontSize: "12.5px", textAlign: "center", margin: 0 }}>{submitError}</p>}
              </form>
            )}
          </motion.div>

        </div>
      </div>
    </section>
  );
}
