import { motion } from "framer-motion";
import { Check, Flame } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { DigitalCountdown } from "./DigitalCountdown";

export function QawayPricingSection() {
  const navigate = useNavigate();

  // Única vía de entrada al carrito: el propio carrito resuelve el slug contra
  // su catálogo vigente (Supabase). Escribir aquí un objeto con identidad
  // estática creaba una segunda identidad para el mismo producto y duplicaba
  // la fila en "Mi pedido".
  const handleSelectPlan = (plan) => {
    navigate(`/carrito?add=${plan.id}`);
  };
  const plans = [
    {
      id: "one-web",
      name: "One Web",
      price: "149",
      oldPrice: "S/ 249",
      discount: "-40% OFF",
      prefix: "S/ ",
      desc: "Para emprendedores que necesitan presencia rápida en Google y WhatsApp. Entrega en 3 a 5 días.",
      popular: false,
      btnText: "Quiero mi One Web",
      btnClass: "h-btn-plan-dark",
      waLink: "https://wa.me/51930756781?text=Hola%20Qaway%20Lab%2C%20quiero%20aprovechar%20la%20oferta%20de%20lanzamiento%20de%20la%20One%20Web%20por%20S%2F%20149.",
      features: [
        "1 página de alto impacto",
        "Diseño adaptado a tu identidad de marca",
        "Optimizado para móviles y PC",
        "WhatsApp con mensaje personalizado",
        "Optimización de imágenes y recursos",
        "Pruebas de velocidad y carga rápida",
        "Auditoría técnica de calidad previa",
        "Publicación y puesta en línea",
      ],
    },
    {
      id: "web-comercial",
      name: "Web Comercial",
      price: "290",
      oldPrice: "S/ 490",
      discount: "-40% OFF",
      prefix: "S/ ",
      desc: "Una web completa para negocios que necesitan presentar sus servicios y generar consultas. Entrega en 7 a 12 días.",
      popular: true,
      badge: "Más elegido",
      btnText: "Quiero mi Web Comercial",
      btnClass: "h-btn-plan-orange",
      waLink: "https://wa.me/51930756781?text=Hola%20Qaway%20Lab%2C%20quiero%20cotizar%20el%20plan%20Web%20Comercial%20por%20S%2F%20290.",
      features: [
        "Hasta 5 secciones / páginas principales",
        "Diseño corporativo a tu identidad visual",
        "Optimizado para móviles y PC",
        "WhatsApp con mensaje personalizado",
        "Formulario de contacto a correo",
        "Ubicación en Google Maps integrada",
        "Optimización de imágenes y recursos",
        "Pruebas de velocidad y carga rápida",
        "Auditoría técnica de calidad previa",
        "Publicación y puesta en línea",
      ],
    },
    {
      id: "tienda-online",
      name: "Tienda Online",
      price: "490",
      oldPrice: "S/ 890",
      discount: "-45% OFF",
      prefix: "S/ ",
      desc: "Una tienda online para mostrar productos y gestionar ventas desde la web. Entrega en 12 a 20 días.",
      popular: false,
      btnText: "Quiero mi Tienda Online",
      btnClass: "h-btn-plan-dark",
      waLink: "https://wa.me/51930756781?text=Hola%20Qaway%20Lab%2C%20quiero%20solicitar%20el%20plan%20Tienda%20Online%20por%20S%2F%20490.",
      features: [
        "Catálogo digital interactivo con carrito",
        "Panel autoadministrable de productos y stock",
        "Recepción de pedidos por WhatsApp y correo",
        "Diseño corporativo a tu identidad visual",
        "Optimizado para móviles y PC",
        "Carga y optimización de productos iniciales",
        "Pruebas de velocidad y carga rápida",
        "Auditoría técnica de calidad previa",
        "Publicación y puesta en línea",
      ],
    },
  ];

  return (
    <section id="precios" style={{ padding: "95px 0 100px", background: "#fbfbfc" }}>
      <div className="h-container" style={{ maxWidth: "1200px" }}>
        
        {/* Encabezado Principal */}
        <div style={{ textAlign: "center", maxWidth: "720px", margin: "0 auto 44px" }}>
          <span className="qw-kicker-capsule">
            TARIFARIO & PRECIOS
          </span>

          <h2 style={{ color: "#111111", margin: "0 0 20px", lineHeight: "1.15", letterSpacing: "-0.03em" }}>
            Planes transparentes con{" "}
            <span style={{ color: "var(--qw2-primary)" }}>descuento de lanzamiento</span>
          </h2>

          {/* Temporizador de Oferta de Lanzamiento Estilo Bloques */}
          <div style={{ margin: "0 auto 10px" }}>
            <div style={{ display: "inline-flex", alignItems: "center", gap: "6px", color: "#e0281b", fontSize: "13px", fontWeight: "800", marginBottom: "12px", textTransform: "uppercase", letterSpacing: "0.04em" }}>
              <Flame size={16} fill="#e0281b" />
              <span>La oferta de lanzamiento expira en:</span>
            </div>
            <DigitalCountdown targetDays={6} />
          </div>
        </div>

        {/* Grid de 3 Tarjetas */}
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(310px, 1fr))", gap: "28px", alignItems: "stretch" }}>
          {plans.map((p, idx) => {
            const isEmpresarial = p.popular;
            return (
              <motion.div
                key={p.id}
                className={isEmpresarial ? "qw-pricing-plan-popular" : ""}
                initial={{ opacity: 0, y: 22 }}
                whileInView={{ opacity: 1, y: 0 }}
                whileHover={{ y: -6, boxShadow: isEmpresarial ? "0 22px 50px rgba(0, 87, 255, 0.2)" : "0 18px 45px rgba(0,0,0,0.08)", transition: { duration: 0.2, ease: "easeOut" } }}
                viewport={{ once: true, amount: 0.15 }}
                transition={{ duration: 0.5, delay: idx * 0.1, ease: [0.21, 0.47, 0.32, 0.98] }}
                style={{
                  background: "#ffffff",
                  borderRadius: "18px",
                  border: isEmpresarial ? "2px solid var(--qw2-primary)" : "1px solid #e4e4e7",
                  boxShadow: isEmpresarial ? "0 18px 40px rgba(0, 87, 255, 0.12)" : "0 4px 20px rgba(0,0,0,0.03)",
                  padding: "36px 30px 32px",
                  display: "flex",
                  flexDirection: "column",
                  justifyContent: "space-between",
                  position: "relative",
                  cursor: "default" }}
              >
                <div>
                  {/* Top Row: Nombre del Plan y Badges */}
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: "8px", minHeight: "28px", marginBottom: "14px" }}>
                    <h3 style={{ fontSize: "19px", fontWeight: "700", color: "#111111", margin: 0, letterSpacing: "-0.02em", whiteSpace: "nowrap" }}>
                      {p.name}
                    </h3>
                    <div style={{ display: "flex", gap: "6px", alignItems: "center", flexShrink: 0 }}>
                      {p.discount && (
                        <span style={{ background: "#fef2f2", color: "#dc2626", border: "1px solid #fee2e2", fontSize: "11px", fontWeight: "800", padding: "3px 8px", borderRadius: "9999px", whiteSpace: "nowrap" }}>
                          {p.discount}
                        </span>
                      )}
                      {p.badge && (
                        <span style={{ background: "var(--qw2-primary)", color: "#ffffff", fontSize: "11px", fontWeight: "700", padding: "3px 10px", borderRadius: "9999px", letterSpacing: "0.02em", whiteSpace: "nowrap" }}>
                          {p.badge}
                        </span>
                      )}
                    </div>
                  </div>

                  {/* Precio */}
                  <div style={{ marginBottom: "12px", display: "flex", alignItems: "baseline", flexWrap: "wrap" }}>
                    {p.prefix && (
                      <span style={{ fontSize: "21px", fontWeight: "700", color: "#111111", marginRight: "4px" }}>
                        {p.prefix}
                      </span>
                    )}
                    <span style={{ fontSize: "38px", fontWeight: "800", color: "#111111", letterSpacing: "-0.04em" }}>
                      {p.price}
                    </span>
                    {p.oldPrice && (
                      <span style={{ fontSize: "15px", fontWeight: "600", textDecoration: "line-through", color: "#a1a1aa", marginLeft: "10px" }}>
                        {p.oldPrice}
                      </span>
                    )}
                  </div>

                  {/* Descripción */}
                  <p style={{ fontSize: "13.5px", color: "#71717a", lineHeight: "1.5", margin: "0 0 26px", minHeight: "40px" }}>
                    {p.desc}
                  </p>

                  <div style={{ width: "100%", height: "1px", background: "#f4f4f5", marginBottom: "26px" }} />

                  {/* Lista de Características */}
                  <ul style={{ listStyle: "none", padding: 0, margin: "0 0 34px", display: "flex", flexDirection: "column", gap: "14px" }}>
                    {p.features.map((f, fIdx) => (
                      <li key={fIdx} style={{ display: "flex", alignItems: "flex-start", gap: "10px", fontSize: "13.5px", color: "#3f3f46", lineHeight: "1.4" }}>
                        <Check size={16} strokeWidth={2.6} style={{ color: "var(--qw2-primary)", flexShrink: 0, marginTop: "2px" }} />
                        <span>{f}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                {/* Botón CTA hacia Carrito */}
                <button
                  type="button"
                  onClick={() => handleSelectPlan(p)}
                  aria-label={`Elegir plan ${p.name}`}
                  style={{
                    display: "block",
                    width: "100%",
                    padding: "13px 20px",
                    borderRadius: "10px",
                    textAlign: "center",
                    fontWeight: "700",
                    fontSize: "14px",
                    border: "none",
                    cursor: "pointer",
                    textDecoration: "none",
                    transition: "all 0.2s ease",
                    background: isEmpresarial ? "var(--qw2-primary)" : "#18181b",
                    color: "#ffffff",
                    boxShadow: isEmpresarial ? "0 6px 18px rgba(0, 87, 255, 0.35)" : "none" }}
                  onMouseEnter={(e) => {
                    if (isEmpresarial) {
                      e.currentTarget.style.background = "var(--qw2-primary-hover)";
                    } else {
                      e.currentTarget.style.background = "#27272a";
                    }
                    e.currentTarget.style.transform = "translateY(-1px)";
                  }}
                  onMouseLeave={(e) => {
                    if (isEmpresarial) {
                      e.currentTarget.style.background = "var(--qw2-primary)";
                    } else {
                      e.currentTarget.style.background = "#18181b";
                    }
                    e.currentTarget.style.transform = "none";
                  }}
                >
                  {p.btnText}
                </button>
              </motion.div>
            );
          })}
        </div>

        {/* Nota sutil sobre Dominio y Hosting */}
        <p
          style={{
            marginTop: "28px",
            textAlign: "center",
            fontSize: "13px",
            lineHeight: "1.6",
            color: "#71717a",
            maxWidth: "780px",
            marginLeft: "auto",
            marginRight: "auto",
          }}
        >
          <strong style={{ color: "#18181b" }}>Incluye:</strong> Diseño profesional + publicación en línea (gratis en Vercel o sobre tu dominio).{" "}
          <strong style={{ color: "#18181b" }}>No incluye:</strong> Dominio propio (.com / .pe) ni hosting de pago — puedes empezar gratis con un subdominio y te asesoramos para contratar el tuyo cuando lo necesites.
        </p>

      </div>
    </section>
  );
}
