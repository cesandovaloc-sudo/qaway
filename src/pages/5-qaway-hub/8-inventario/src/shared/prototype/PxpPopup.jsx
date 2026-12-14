import React, { useEffect, useRef, useState, memo } from "react";
import { ChevronDown } from "lucide-react";


// Inyectar 1 sola vez a nivel documento (antes se inyectaba dentro de cada popup
// y React recreaba el <style> al abrir/cerrar = flash negro por FOUC).
function ensureMenuCssOnce() {
  try {
    if (typeof document === "undefined") return;
    // v3 = menú al 100% del campo (antes min 200px fijo). Se eliminan versiones previas de la sesión con HMR.
    const old = document.getElementById("pxp-dmenu-css");
    if (old) old.remove();
    const old2 = document.getElementById("pxp-dmenu-css-v2");
    if (old2) old2.remove();
    if (document.getElementById("pxp-dmenu-css-v3")) return;
    const el = document.createElement("style");
    el.id = "pxp-dmenu-css-v3";
    el.textContent = PXP_DMENU_CSS;
    document.head.appendChild(el);
  } catch {}
}

function PxpPopupInner({ value, options, onChange, renderLabel, wrapStyle }) {
  const [open, setOpen] = useState(false);
  const ref = useRef(null);

  useEffect(() => {
    ensureMenuCssOnce();
    function handleClickOutside(event) {
      if (ref.current && !ref.current.contains(event.target)) {
        setOpen(false);
      }
    }
    function handleEscape(event) {
      if (event.key === "Escape") {
        setOpen(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    document.addEventListener("keydown", handleEscape);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      document.removeEventListener("keydown", handleEscape);
    };
  }, []);

  const label = renderLabel ? renderLabel(value) : value;

  return (
      <div className="pxp-select-wrap" style={{ ...wrapStyle, backgroundColor: "#fff", colorScheme: "light" }} ref={ref}>
        <button type="button" className="pxp-select" style={{ textAlign: "left", width: "100%", backgroundColor: "#fff", colorScheme: "light" }} onClick={() => setOpen(o => !o)}>
          {label}
        </button>
        <ChevronDown size={14} className="pxp-select-chevron" />
        {open && (
          <div className="pxp-dmenu" style={{ backgroundColor: "#fff", colorScheme: "light" }}>
            {options.map(opt => (
              <button
                type="button"
                key={opt.v}
                className={`pxp-dmenu-item ${opt.v === value ? "sel" : ""}`}
                style={{ backgroundColor: opt.v === value ? "#f4f4f5" : "transparent", color: opt.v === value ? "#0f172a" : undefined, colorScheme: "light" }}
                onClick={() => {
                  onChange(opt.v);
                  setOpen(false);
                }}
              >
                <span className="pxp-dmenu-dot" />
                <span>{opt.l}</span>
              </button>
            ))}
          </div>
        )}
      </div>
  );
}

const PxpPopup = memo(PxpPopupInner);
export default PxpPopup;