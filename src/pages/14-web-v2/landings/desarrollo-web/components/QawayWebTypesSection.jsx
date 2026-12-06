import { motion } from "framer-motion";
import showcaseVallet from "@/pages/11-Proyectos/2-Sistemas-digitales/3-Webs-y-landings/11-Vallet Immobiliaria/1-vallet-showcase.webp";
import { Layers, Sparkles, TrendingUp, Gauge, Search, Smartphone } from "lucide-react";

export function QawayWebTypesSection() {
  return (
    <>
      {/* BLOQUE 1: Elige el tipo de web (Fondo Blanco) */}
      <section id="proyectos" className="h-ai-three-cards-section" style={{ background: "#ffffff" }}>
        <div className="h-container" style={{ maxWidth: "1330px" }}>
          
          <motion.div
            initial={{ opacity: 0, y: 18 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.2 }}
            transition={{ duration: 0.6, ease: [0.21, 0.47, 0.32, 0.98] }}
          >
            <span className="qw-kicker-capsule">
              PROYECTOS REALIZADOS
            </span>
            <h2 style={{ marginBottom: "14px" }}>
              Elige el tipo de web que <span style={{ color: "var(--qw2-primary)" }}>necesita tu marca</span>
            </h2>
            <p style={{ color: "#71717a", fontSize: "16px", maxWidth: "620px", margin: "0 auto 40px", lineHeight: "1.5" }}>
              Estructuras web diseñadas para captar clientes, transmitir autoridad y vender en automático.
            </p>
          </motion.div>

          <div className="h-three-cards-grid">
            {/* Tarjeta 1: Landing Pages de Captación (Vallet) */}
            <motion.a
              href="/proyectos/vallet-inmobiliaria"
              className="h-ai-feature-card"
              style={{ background: "#ffffff", cursor: "pointer", textDecoration: "none", color: "inherit" }}
              initial={{ opacity: 0, y: 22 }}
              whileInView={{ opacity: 1, y: 0 }}
              whileHover={{ y: -6, boxShadow: "0 18px 45px rgba(0,0,0,0.1)", transition: { duration: 0.2, ease: "easeOut" } }}
              viewport={{ once: true, amount: 0.15 }}
              transition={{ duration: 0.5, delay: 0.08, ease: [0.21, 0.47, 0.32, 0.98] }}
            >
              <div className="h-ai-feature-card-media" style={{ padding: "20px 20px 0 20px", background: "linear-gradient(180deg, #edf0f5 0%, #f8f9fc 100%)", height: "346px", display: "flex", alignItems: "flex-end", justifyContent: "center" }}>
                <div style={{ width: "100%", height: "100%", background: "#ffffff", borderRadius: "8px 8px 0 0", overflow: "hidden", boxShadow: "0 4px 16px rgba(0,0,0,0.08)", border: "1px solid rgba(0,0,0,0.06)", borderBottom: "none" }}>
                  <img
                    src={showcaseVallet}
                    alt="Landing Pages de Captación"
                    style={{ width: "100%", height: "100%", objectFit: "cover", objectPosition: "top center", display: "block", transition: "transform 0.35s ease" }}
                  />
                </div>
              </div>
              
              <div className="h-ai-feature-card-body">
                <h3>Landing Pages de Captación</h3>
                <p>
                  Páginas de una sola sección optimizadas para tráfico publicitario, carga instantánea y conversión directa a correo o tu WhatsApp.
                </p>
              </div>
            </motion.a>

            {/* Tarjeta 2: Tiendas Online (Aurea Skincare) */}
            <motion.a
              href="/proyectos/aurea-skincare"
              className="h-ai-feature-card"
              style={{ background: "#ffffff", cursor: "pointer", textDecoration: "none", color: "inherit" }}
              initial={{ opacity: 0, y: 22 }}
              whileInView={{ opacity: 1, y: 0 }}
              whileHover={{ y: -6, boxShadow: "0 18px 45px rgba(0,0,0,0.1)", transition: { duration: 0.2, ease: "easeOut" } }}
              viewport={{ once: true, amount: 0.15 }}
              transition={{ duration: 0.5, delay: 0.24, ease: [0.21, 0.47, 0.32, 0.98] }}
            >
              <div className="h-ai-feature-card-media" style={{ padding: "20px 20px 0 20px", background: "linear-gradient(180deg, #edf0f5 0%, #f8f9fc 100%)", height: "346px", display: "flex", alignItems: "flex-end", justifyContent: "center" }}>
                <div style={{ width: "100%", height: "100%", background: "#ffffff", borderRadius: "8px 8px 0 0", overflow: "hidden", boxShadow: "0 4px 16px rgba(0,0,0,0.08)", border: "1px solid rgba(0,0,0,0.06)", borderBottom: "none" }}>
                  <img
                    src="/aurea-images/showcase/1-aurea-skincare-showcase.webp"
                    alt="Tiendas Online E-commerce"
                    style={{ width: "100%", height: "100%", objectFit: "cover", objectPosition: "top center", display: "block", transition: "transform 0.35s ease" }}
                  />
                </div>
              </div>

              <div className="h-ai-feature-card-body">
                <h3>Tiendas Online (E-commerce)</h3>
                <p>
                  E-commerce con catálogo interactivo de productos, carrito de compras integrado y diseño editorial de alta conversión.
                </p>
              </div>
            </motion.a>

            {/* Tarjeta 3: Sitios Web One Page (Panadería Josué) */}
            <motion.a
              href="/proyectos/panaderia-josue"
              className="h-ai-feature-card"
              style={{ background: "#ffffff", cursor: "pointer", textDecoration: "none", color: "inherit" }}
              initial={{ opacity: 0, y: 22 }}
              whileInView={{ opacity: 1, y: 0 }}
              whileHover={{ y: -6, boxShadow: "0 18px 45px rgba(0,0,0,0.1)", transition: { duration: 0.2, ease: "easeOut" } }}
              viewport={{ once: true, amount: 0.15 }}
              transition={{ duration: 0.5, delay: 0.40, ease: [0.21, 0.47, 0.32, 0.98] }}
            >
              <div className="h-ai-feature-card-media" style={{ padding: "20px 20px 0 20px", background: "linear-gradient(180deg, #edf0f5 0%, #f8f9fc 100%)", height: "346px", display: "flex", alignItems: "flex-end", justifyContent: "center" }}>
                <div style={{ width: "100%", height: "100%", background: "#ffffff", borderRadius: "8px 8px 0 0", overflow: "hidden", boxShadow: "0 4px 16px rgba(0,0,0,0.08)", border: "1px solid rgba(0,0,0,0.06)", borderBottom: "none" }}>
                  <img
                    src="/josue-images/showcase/1-josue-panaderia-hero-productos.webp"
                    alt="Sitios Web One Page"
                    style={{ width: "100%", height: "100%", objectFit: "cover", objectPosition: "top center", display: "block", transition: "transform 0.35s ease" }}
                  />
                </div>
              </div>

              <div className="h-ai-feature-card-body">
                <h3>Sitios Web One Page</h3>
                <p>
                  Sitios web de una sola página, pedidos directos por WhatsApp y presencia local.
                </p>
              </div>
            </motion.a>
          </div>

          {/* Botón CTA */}
          <div style={{ marginTop: "46px", textAlign: "center" }}>
            <a
              href="/proyectos"
              className="h-btn-cta-purple h-btn-cta-orange"
              style={{ padding: "14px 38px", fontSize: "15px", display: "inline-flex", alignItems: "center", gap: "8px" }}
            >
              <span>Ver proyectos en vivo</span>
              <span style={{ fontSize: "16px", lineHeight: 1 }}>→</span>
            </a>
          </div>
        </div>
      </section>

      {/* BLOQUE 2: SERVICIOS & CAPACIDADES (Fondo Naranja Suave / Bajito var(--qw2-surface-ice)) */}
      <section id="servicios" className="qw-services-section" style={{ background: "var(--qw2-surface-ice)", borderTop: "1px solid rgba(0, 87, 255, 0.12)", borderBottom: "1px solid rgba(0, 87, 255, 0.12)" }}>
        <div className="h-container">
          <div style={{ textAlign: "left" }}>
            <span className="qw-kicker-capsule">
              SERVICIOS
            </span>

            <h2
              style={{
                fontSize: "clamp(1.9rem, 3.2vw, 2.5rem)",
                fontWeight: "700",
                color: "#111111",
                lineHeight: "1.2",
                maxWidth: "680px",
                margin: "0 0 44px 0",
                textAlign: "left",
              }}
            >
              Todo lo que tu presencia digital necesita, en un solo equipo.
            </h2>

            {/* Contenedor Grid 3x2 con Bordes Interiores y Fondo Blanco */}
            <motion.div
              initial={{ opacity: 0, y: 22 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.15 }}
              transition={{ duration: 0.65, ease: [0.21, 0.47, 0.32, 0.98] }}
              style={{
                background: "#ffffff",
                border: "1px solid rgba(0, 87, 255, 0.16)",
                borderRadius: "20px",
                overflow: "hidden",
                boxShadow: "0 6px 24px rgba(0, 87, 255, 0.05)",
              }}
            >
              {/* Fila 1 */}
              <div
                style={{
                  display: "grid",
                  gridTemplateColumns: "repeat(auto-fit, minmax(280px, 1fr))",
                  borderBottom: "1px solid rgba(0, 87, 255, 0.14)",
                }}
              >
                {/* Celda 1: Webs corporativas */}
                <div
                  style={{
                    padding: "38px 34px",
                    borderRight: "1px solid rgba(0, 87, 255, 0.14)",
                    backgroundColor: "#ffffff",
                    transition: "background-color 0.25s ease, transform 0.25s ease",
                    cursor: "default",
                  }}
                  onMouseEnter={(e) => {
                    e.currentTarget.style.backgroundColor = "var(--qw2-primary-soft)";
                  }}
                  onMouseLeave={(e) => {
                    e.currentTarget.style.backgroundColor = "#ffffff";
                  }}
                >
                  <div style={{ marginBottom: "20px" }}>
                    <Layers size={28} color="var(--qw2-primary)" strokeWidth={1.8} />
                  </div>
                  <h3 style={{ fontSize: "19px", fontWeight: "700", color: "#111111", margin: "0 0 10px", letterSpacing: "-0.02em" }}>
                    Webs corporativas
                  </h3>
                  <p style={{ color: "#52525b", fontSize: "14.5px", lineHeight: "1.6", margin: 0 }}>
                    Sitios institucionales que transmiten autoridad y ordenan tu propuesta comercial.
                  </p>
                </div>

                {/* Celda 2: Marca personal */}
                <div
                  style={{
                    padding: "38px 34px",
                    borderRight: "1px solid rgba(0, 87, 255, 0.14)",
                    backgroundColor: "#ffffff",
                    transition: "background-color 0.25s ease, transform 0.25s ease",
                    cursor: "default",
                  }}
                  onMouseEnter={(e) => {
                    e.currentTarget.style.backgroundColor = "var(--qw2-primary-soft)";
                  }}
                  onMouseLeave={(e) => {
                    e.currentTarget.style.backgroundColor = "#ffffff";
                  }}
                >
                  <div style={{ marginBottom: "20px" }}>
                    <Sparkles size={28} color="var(--qw2-primary)" strokeWidth={1.8} />
                  </div>
                  <h3 style={{ fontSize: "19px", fontWeight: "700", color: "#111111", margin: "0 0 10px", letterSpacing: "-0.02em" }}>
                    Marca personal
                  </h3>
                  <p style={{ color: "#52525b", fontSize: "14.5px", lineHeight: "1.6", margin: 0 }}>
                    Portafolios y landings que convierten tu reputación en clientes reales.
                  </p>
                </div>

                {/* Celda 3: E-commerce */}
                <div
                  style={{
                    padding: "38px 34px",
                    backgroundColor: "#ffffff",
                    transition: "background-color 0.25s ease, transform 0.25s ease",
                    cursor: "default",
                  }}
                  onMouseEnter={(e) => {
                    e.currentTarget.style.backgroundColor = "var(--qw2-primary-soft)";
                  }}
                  onMouseLeave={(e) => {
                    e.currentTarget.style.backgroundColor = "#ffffff";
                  }}
                >
                  <div style={{ marginBottom: "20px" }}>
                    <TrendingUp size={28} color="var(--qw2-primary)" strokeWidth={1.8} />
                  </div>
                  <h3 style={{ fontSize: "19px", fontWeight: "700", color: "#111111", margin: "0 0 10px", letterSpacing: "-0.02em" }}>
                    E-commerce
                  </h3>
                  <p style={{ color: "#52525b", fontSize: "14.5px", lineHeight: "1.6", margin: 0 }}>
                    Tiendas rápidas con checkout impecable, pagos y métricas desde el día uno.
                  </p>
                </div>
              </div>

              {/* Fila 2 */}
              <div
                style={{
                  display: "grid",
                  gridTemplateColumns: "repeat(auto-fit, minmax(280px, 1fr))",
                }}
              >
                {/* Celda 4: Performance */}
                <div
                  style={{
                    padding: "38px 34px",
                    borderRight: "1px solid rgba(0, 87, 255, 0.14)",
                    backgroundColor: "#ffffff",
                    transition: "background-color 0.25s ease, transform 0.25s ease",
                    cursor: "default",
                  }}
                  onMouseEnter={(e) => {
                    e.currentTarget.style.backgroundColor = "var(--qw2-primary-soft)";
                  }}
                  onMouseLeave={(e) => {
                    e.currentTarget.style.backgroundColor = "#ffffff";
                  }}
                >
                  <div style={{ marginBottom: "20px" }}>
                    <Gauge size={28} color="var(--qw2-primary)" strokeWidth={1.8} />
                  </div>
                  <h3 style={{ fontSize: "19px", fontWeight: "700", color: "#111111", margin: "0 0 10px", letterSpacing: "-0.02em" }}>
                    Performance
                  </h3>
                  <p style={{ color: "#52525b", fontSize: "14.5px", lineHeight: "1.6", margin: 0 }}>
                    Carga en menos de 1.5s, Core Web Vitals en verde y hosting optimizado.
                  </p>
                </div>

                {/* Celda 5: SEO técnico */}
                <div
                  style={{
                    padding: "38px 34px",
                    borderRight: "1px solid rgba(0, 87, 255, 0.14)",
                    backgroundColor: "#ffffff",
                    transition: "background-color 0.25s ease, transform 0.25s ease",
                    cursor: "default",
                  }}
                  onMouseEnter={(e) => {
                    e.currentTarget.style.backgroundColor = "var(--qw2-primary-soft)";
                  }}
                  onMouseLeave={(e) => {
                    e.currentTarget.style.backgroundColor = "#ffffff";
                  }}
                >
                  <div style={{ marginBottom: "20px" }}>
                    <Search size={28} color="var(--qw2-primary)" strokeWidth={1.8} />
                  </div>
                  <h3 style={{ fontSize: "19px", fontWeight: "700", color: "#111111", margin: "0 0 10px", letterSpacing: "-0.02em" }}>
                    SEO técnico
                  </h3>
                  <p style={{ color: "#52525b", fontSize: "14.5px", lineHeight: "1.6", margin: 0 }}>
                    Estructura semántica, datos enriquecidos e indexación limpia en Google.
                  </p>
                </div>

                {/* Celda 6: Diseño responsive */}
                <div
                  style={{
                    padding: "38px 34px",
                    backgroundColor: "#ffffff",
                    transition: "background-color 0.25s ease, transform 0.25s ease",
                    cursor: "default",
                  }}
                  onMouseEnter={(e) => {
                    e.currentTarget.style.backgroundColor = "var(--qw2-primary-soft)";
                  }}
                  onMouseLeave={(e) => {
                    e.currentTarget.style.backgroundColor = "#ffffff";
                  }}
                >
                  <div style={{ marginBottom: "20px" }}>
                    <Smartphone size={28} color="var(--qw2-primary)" strokeWidth={1.8} />
                  </div>
                  <h3 style={{ fontSize: "19px", fontWeight: "700", color: "#111111", margin: "0 0 10px", letterSpacing: "-0.02em" }}>
                    Diseño responsive
                  </h3>
                  <p style={{ color: "#52525b", fontSize: "14.5px", lineHeight: "1.6", margin: 0 }}>
                    Una sola experiencia impecable en móvil, tablet y escritorio.
                  </p>
                </div>
              </div>
            </motion.div>
          </div>
        </div>
      </section>
    </>
  );
}
