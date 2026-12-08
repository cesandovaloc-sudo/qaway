import { useState, useEffect, useRef } from "react";
import { Link } from "react-router-dom";
import { ArrowRight } from "lucide-react";
import { V2_ROUTES } from "../../../config/routes";

const navLinks = [
  { label: "Proyectos", path: "#proyectos" },
  { label: "Servicios", path: "#servicios" },
  { label: "Precios", path: "#precios" },
];

export function QawayHeader() {
  const [scrolled, setScrolled] = useState(false);
  const [headerVisible, setHeaderVisible] = useState(true);
  const lastScrollY = useRef(0);

  useEffect(() => {
    const handleScroll = () => {
      const currentY = window.scrollY;
      setScrolled(currentY > 20);

      // Ocultar al hacer scroll hacia abajo, mostrar al hacer scroll hacia arriba
      if (currentY > lastScrollY.current && currentY > 50) {
        setHeaderVisible(false); // Ocultar al bajar
      } else {
        setHeaderVisible(true);  // Reaparecer al subir
      }

      lastScrollY.current = currentY;
    };

    window.addEventListener("scroll", handleScroll, { passive: true });
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  return (
    <header
      className={`fixed inset-x-0 top-0 z-50 h-20 w-full border-b transition-[transform,background-color,border-color] duration-300 ${
        headerVisible ? "translate-y-0" : "-translate-y-full"
      } ${
        scrolled
          ? "bg-white/95 border-[#20201f]/10 backdrop-blur-md shadow-sm"
          : "bg-white border-[#20201f]/5"
      }`}
    >
      <div className="mx-auto flex h-full max-w-[96rem] items-center justify-between px-6 sm:px-10 lg:px-14">
        
        {/* Brand Logo Oficial que lleva al inicio V2 */}
        <Link
          to={V2_ROUTES.home}
          aria-label="Ir al inicio de Qaway Lab"
          className="text-xl font-semibold tracking-[-0.055em] text-[#20201f] transition-opacity hover:opacity-90 cursor-pointer"
        >
          Qaway <span className="text-[var(--qw2-primary)]">Lab</span>
        </Link>

        {/* Enlaces de Navegación de Landing con Efecto Oficial */}
        <nav aria-label="Navegación principal" className="hidden items-center gap-7 md:flex lg:gap-10">
          {navLinks.map((link) => (
            <div key={link.label} className="group relative flex h-full items-center">
              <a
                href={link.path}
                className="relative py-2 text-[11px] font-bold uppercase tracking-widest text-[#292927]/80 transition-colors hover:text-[var(--qw2-primary)] after:absolute after:left-1/2 after:-translate-x-1/2 after:w-[calc(100%-0.25rem)] after:-bottom-[26px] after:h-[1.5px] after:origin-center after:scale-x-0 after:transition-transform after:duration-200 hover:after:scale-x-100 hover:after:bg-[var(--qw2-primary)]"
              >
                {link.label}
              </a>
            </div>
          ))}
        </nav>

        {/* Botón CTA Oficial */}
        <div className="flex items-center gap-4">
          <a
            href="https://wa.me/51930756781?text=Hola%20Qaway%20Lab%2C%20deseo%20cotizar%20un%20proyecto%20web%20para%20mi%20negocio."
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex min-h-11 items-center justify-center gap-2 rounded-full bg-[var(--qw2-primary)] px-6 py-2.5 text-[0.84rem] font-semibold text-white shadow-[0_6px_18px_rgba(0, 87, 255,0.25)] transition-all hover:bg-[var(--qw2-primary-hover)] hover:shadow-[0_10px_25px_rgba(0, 87, 255,0.35)] active:translate-y-px"
          >
            <span>Cotizar proyecto</span>
            <ArrowRight size={14} />
          </a>
        </div>
      </div>
    </header>
  );
}
