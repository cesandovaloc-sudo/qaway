import React, { useMemo, useState, useRef, useEffect } from "react";
import { createPortal } from "react-dom";
import { useNavigate } from "react-router-dom";
import {
  FileSpreadsheet,
  Download,
  Camera,
  Plus,
  Filter,
  List,
  Grid3X3,
  SlidersHorizontal,
  Check,
  Search,
  X,
  ChevronDown,
  ChevronUp,
  Briefcase,
  ArrowLeft,
  Trash2,
  Edit,
  Coffee,
  Dog,
  Sparkles,
  Package,
  Shield,
  Gamepad2,
  Layers,
  Cat,
  FlaskConical,
  Cookie,
  Boxes,
  CheckCircle2,
  AlertTriangle,
  XCircle,
  CircleDollarSign,
  Box,
  Upload,
  Copy,
} from "lucide-react";

import { productService } from "@/services/productService";
import { getInventoryLocations } from "@/services/inventoryLocationService";
import { uploadImageToStorage } from "@/services/aiSuggestionService";
import { useTenant } from "@/context/TenantContext";
import { useDismissOnEscapeOrOutside } from "@/hooks/useDismissOnEscapeOrOutside";
import ProductImport from "@/components/products/ProductImport";
import PxpPopup from "@/shared/prototype/PxpPopup";
import WorkspaceShell from "@/shared/shell/WorkspaceShell";
import ModuleHeader from "@/shared/shell/ModuleHeader";
import MetricCard from "@/shared/ui/MetricCard";

/**
 * ProductosPanel.jsx
 * Panel de productos de Inventi Pro conectado al ecosistema Supabase.
 * Soporta stock por almacén/tiendas, unidades de medida, listas de precios (base, mayorista, mínimo, venta)
 * y sincronización en tiempo real con Supabase.
 */

const STOCK_IMAGES = {
  cafe: "https://images.unsplash.com/photo-1559056199-641a0ac8b55e?auto=format&fit=crop&w=600&q=80",
  canino: "https://images.unsplash.com/photo-1589924691995-400dc9ecc119?auto=format&fit=crop&w=600&q=80",
  perro: "https://images.unsplash.com/photo-1589924691995-400dc9ecc119?auto=format&fit=crop&w=600&q=80",
  gato: "https://images.unsplash.com/photo-1514888286974-6c03e2ca1dba?auto=format&fit=crop&w=600&q=80",
  shampoo: "https://images.unsplash.com/photo-1583337130417-3346a1be7dee?auto=format&fit=crop&w=600&q=80",
  snack: "https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?auto=format&fit=crop&w=600&q=80",
  collar: "https://images.unsplash.com/photo-1601758228041-f3b2795255f1?auto=format&fit=crop&w=600&q=80",
  panaderia: "https://images.unsplash.com/photo-1509440159596-0249088772ff?auto=format&fit=crop&w=600&q=80",
  lacteos: "https://images.unsplash.com/photo-1550583724-b2692b85b150?auto=format&fit=crop&w=600&q=80",
  software: "https://images.unsplash.com/photo-1551288049-bebda4e38f71?auto=format&fit=crop&w=600&q=80",
  consultoria: "https://images.unsplash.com/photo-1454165804606-c3d57bc86b40?auto=format&fit=crop&w=600&q=80",
  default: "https://images.unsplash.com/photo-1586528116311-ad8dd3c8310d?auto=format&fit=crop&w=600&q=80"
};

function getProductStockImage(product) {
  if (!product) return STOCK_IMAGES.default;
  if (product.coverImage || product.imageUrl) return product.coverImage || product.imageUrl;
  const txt = `${product.name || ""} ${product.category || ""} ${product.id || ""}`.toLowerCase();
  if (txt.includes("café") || txt.includes("cafe")) return STOCK_IMAGES.cafe;
  if (txt.includes("canino") || txt.includes("perro") || txt.includes("dog")) return STOCK_IMAGES.canino;
  if (txt.includes("gato") || txt.includes("cat") || txt.includes("michi")) return STOCK_IMAGES.gato;
  if (txt.includes("shampoo") || txt.includes("vet") || txt.includes("derm")) return STOCK_IMAGES.shampoo;
  if (txt.includes("snack") || txt.includes("galleta")) return STOCK_IMAGES.snack;
  if (txt.includes("collar") || txt.includes("correa")) return STOCK_IMAGES.collar;
  if (txt.includes("pan") || txt.includes("harina")) return STOCK_IMAGES.panaderia;
  if (txt.includes("leche") || txt.includes("queso") || txt.includes("lacteo")) return STOCK_IMAGES.lacteos;
  if (txt.includes("software") || txt.includes("sistema") || txt.includes("saas") || txt.includes("app")) return STOCK_IMAGES.software;
  if (txt.includes("asesor") || txt.includes("consult") || txt.includes("servicio")) return STOCK_IMAGES.consultoria;
  return STOCK_IMAGES.default;
}

function Icon({ children }) { return <span aria-hidden="true" style={{ display: "inline-grid", placeItems: "center", minWidth: 18 }}>{children}</span>; }
function money(value) { return new Intl.NumberFormat("es-PE", { style: "currency", currency: "PEN", minimumFractionDigits: 2 }).format(value).replace("PEN", "S/"); }
function statusClass(status) { return status === "Disponible" ? "ok" : status === "Stock bajo" ? "low" : "zero"; }

function ProductThumb({ id, category = "", name = "", size = 40 }) {
  const iconSize = Math.round(size * 0.48);
  const neutralStyle = { bg: "#f1f5f9", border: "#cbd5e1", color: "#64748b" };
  
  const text = `${name} ${category} ${id}`.toLowerCase();
  let iconComponent = <Box size={iconSize} strokeWidth={1.75} />;

  if (text.includes("café") || text.includes("cafe")) {
    iconComponent = <Coffee size={iconSize} strokeWidth={1.75} />;
  } else if (text.includes("canino") || text.includes("perro") || text.includes("dog")) {
    iconComponent = <Dog size={iconSize} strokeWidth={1.75} />;
  } else if (text.includes("gato") || text.includes("cat") || text.includes("michi")) {
    iconComponent = <Cat size={iconSize} strokeWidth={1.75} />;
  } else if (text.includes("shampoo") || text.includes("derm") || text.includes("vet") || text.includes("veterinaria")) {
    iconComponent = <FlaskConical size={iconSize} strokeWidth={1.75} />;
  } else if (text.includes("snack") || text.includes("galleta") || text.includes("cookie")) {
    iconComponent = <Cookie size={iconSize} strokeWidth={1.75} />;
  } else if (text.includes("collar") || text.includes("proteccion") || text.includes("shield")) {
    iconComponent = <Shield size={iconSize} strokeWidth={1.75} />;
  } else if (text.includes("juguete") || text.includes("game")) {
    iconComponent = <Gamepad2 size={iconSize} strokeWidth={1.75} />;
  } else if (text.includes("arena") || text.includes("sanitaria")) {
    iconComponent = <Sparkles size={iconSize} strokeWidth={1.75} />;
  } else if (text.includes("paquete") || text.includes("pack")) {
    iconComponent = <Package size={iconSize} strokeWidth={1.75} />;
  } else {
    iconComponent = <Boxes size={iconSize} strokeWidth={1.75} />;
  }
  
  return (
    <div
      style={{
        width: size,
        height: size,
        flexShrink: 0,
        borderRadius: size > 50 ? 12 : 8,
        backgroundColor: neutralStyle.bg,
        border: `1px solid ${neutralStyle.border}`,
        color: neutralStyle.color,
        display: "grid",
        placeItems: "center",
      }}
    >
      {iconComponent}
    </div>
  );
}

const AVAILABLE_COLUMNS = [
  { key: "product", label: "Producto" },
  { key: "sku", label: "SKU" },
  { key: "barcode", label: "Cód. Barras" },
  { key: "category", label: "Categoría" },
  { key: "stock", label: "Stock" },
  { key: "price", label: "Precio base" },
  { key: "wholesale", label: "Precio mayorista" },
  { key: "status", label: "Estado" },
  { key: "location", label: "Ubicación" },
];

const DEFAULT_PRODUCT_FORM = {
  name: "",
  sku: "",
  category: "Alimentos",
  stock: 0,
  minStock: 5,
  price: "",
  cost: "",
  wholesale: "",
  minPrice: "",
  location: "",
  unit: "un.",
  brand: "",
  barcode: "",
  weight: "",
  dimensions: "",
  condition: 10,
  hasStock: true,
  igvType: "IGV (18.00%)",
  marginProfit: "",
  discount: 0,
  sunatCode: "",
  inPos: true,
  description: "",
  currency: "PEN",
  includesIgv: true
};

const ProductModal = React.memo(function ProductModal({ editing, form: initialForm, categories, onClose, onSave }) {
  const [form, setForm] = useState(() => initialForm || DEFAULT_PRODUCT_FORM);
  const [showAdvanced, setShowAdvanced] = useState(false);

  useEffect(() => {
    if (initialForm) {
      setForm(initialForm);
    }
  }, [editing]);

  const handleSubmit = (e) => {
    e.preventDefault();
    onSave(form, e);
  };

  return (
    <div className="pxp-overlay" onClick={onClose}>
      <section className="pxp-modal" style={{ maxWidth: 660 }} onClick={e => e.stopPropagation()}>
        <form onSubmit={handleSubmit}>
          <div className="pxp-modal-head">
            <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
              <div className="pxp-heading-icon">
                <Boxes size={20} strokeWidth={1.8} />
              </div>
              <div>
                <h2 style={{ fontSize: 18, fontWeight: 800, color: "#0f172a", margin: 0, letterSpacing: "-0.3px", lineHeight: 1.25 }}>
                  {editing ? "Editar producto" : "Nuevo producto"}
                </h2>
                <p style={{ fontSize: 13, color: "#64748b", margin: "4px 0 0", lineHeight: 1.5 }}>
                  {editing ? `Modificando: ${editing.name}` : "Completa los datos para registrarlo en tu inventario."}
                </p>
              </div>
            </div>
            <button type="button" className="pxp-icon-btn close" onClick={onClose} title="Cerrar"><X size={18} /></button>
          </div>

          <div className="pxp-modal-body" style={{ maxHeight: "75vh", overflowY: "auto", padding: "20px 24px" }}>
            {/* Pill selectors: Con inventario vs Servicio */}
            <div style={{ display: "flex", gap: 10, marginBottom: 18 }}>
              <button
                type="button"
                className={`pxp-pill-btn ${form.hasStock ? "active" : ""}`}
                onClick={() => setForm(prev => ({ ...prev, hasStock: true }))}
                style={{
                  flex: 1,
                  padding: "10px 14px",
                  borderRadius: 10,
                  border: form.hasStock ? "1.5px solid #52525b" : "1px solid #e2e8f0",
                  background: form.hasStock ? "#f4f4f5" : "#fff",
                  color: form.hasStock ? "#0f172a" : "#475569",
                  fontWeight: 700,
                  fontSize: 13,
                  cursor: "pointer",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  gap: 8,
                  transition: "all .15s ease"
                }}
              >
                <Package size={15} /> Con inventario / stock
              </button>
              <button
                type="button"
                className={`pxp-pill-btn ${!form.hasStock ? "active" : ""}`}
                onClick={() => setForm(prev => ({ ...prev, hasStock: false }))}
                style={{
                  flex: 1,
                  padding: "10px 14px",
                  borderRadius: 10,
                  border: !form.hasStock ? "1.5px solid #52525b" : "1px solid #e2e8f0",
                  background: !form.hasStock ? "#f4f4f5" : "#fff",
                  color: !form.hasStock ? "#0f172a" : "#475569",
                  fontWeight: 700,
                  fontSize: 13,
                  cursor: "pointer",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  gap: 8,
                  transition: "all .15s ease"
                }}
              >
                <Briefcase size={15} /> Servicio / Intangible
              </button>
            </div>

            <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
              {/* Nombre */}
              <div className="pxp-form-row">
                <div className="pxp-form-label">Nombre del producto <span style={{ color: "#ef4444" }}>*</span></div>
                <input
                  required
                  className="pxp-form-input"
                  value={form.name}
                  onChange={e => setForm(prev => ({ ...prev, name: e.target.value }))}
                  placeholder="Ej. Café Geisha Villa Rica 250g"
                />
              </div>

              {/* SKU / Código */}
              <div className="pxp-form-row">
                <div className="pxp-form-label">Código / SKU <span style={{ color: "#ef4444" }}>*</span></div>
                <input
                  required
                  className="pxp-form-input"
                  value={form.sku}
                  onChange={e => setForm(prev => ({ ...prev, sku: e.target.value }))}
                  placeholder="Ej. CAF-GEI-250"
                />
              </div>

              {/* Precio de venta con selector de moneda y switch de IGV */}
              <div className="pxp-form-row">
                <div className="pxp-form-label">Precio de venta <span style={{ color: "#ef4444" }}>*</span></div>
                <div>
                  <div className="pxp-compound">
                    <select
                      className="pxp-compound-sel"
                      value={form.currency || "PEN"}
                      onChange={e => setForm(prev => ({ ...prev, currency: e.target.value }))}
                    >
                      <option value="PEN">S/ (PEN)</option>
                      <option value="USD">$ (USD)</option>
                    </select>
                    <input
                      required
                      type="text"
                      inputMode="decimal"
                      className="pxp-compound-input"
                      value={form.price}
                      onChange={e => {
                        const newPrice = e.target.value;
                        if (newPrice === "" || /^\d*\.?\d*$/.test(newPrice)) {
                          const costVal = Number(form.cost) || 0;
                          let margin = form.marginProfit;
                          if (costVal && Number(newPrice) > 0) {
                            margin = Math.round(((Number(newPrice) - costVal) / Number(newPrice)) * 100);
                          }
                          setForm(prev => ({ ...prev, price: newPrice, marginProfit: margin }));
                        }
                      }}
                      placeholder="0.00"
                    />
                  </div>

                  {/* Selector diseñado de Afectación IGV */}
                  <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginTop: 8, padding: "0 2px" }}>
                    <span style={{ fontSize: 12, color: "#64748b", fontWeight: 600 }}>Precio incluye IGV</span>
                    <div style={{ display: "inline-flex", background: "#f1f5f9", padding: 2, borderRadius: 8, gap: 2, border: "1px solid #e2e8f0" }}>
                      <button
                        type="button"
                        onClick={() => setForm(prev => ({ ...prev, includesIgv: false }))}
                        style={{
                          border: 0,
                          padding: "3px 12px",
                          borderRadius: 6,
                          fontSize: 11.5,
                          fontWeight: 700,
                          cursor: "pointer",
                          background: form.includesIgv === false ? "#fff" : "transparent",
                          color: form.includesIgv === false ? "#0f172a" : "#64748b",
                          boxShadow: form.includesIgv === false ? "0 1px 3px rgba(0,0,0,0.08)" : "none",
                          transition: "all .15s ease"
                        }}
                      >
                        No
                      </button>
                      <button
                        type="button"
                        onClick={() => setForm(prev => ({ ...prev, includesIgv: true }))}
                        style={{
                          border: 0,
                          padding: "3px 12px",
                          borderRadius: 6,
                          fontSize: 11.5,
                          fontWeight: 700,
                          cursor: "pointer",
                          background: form.includesIgv !== false ? "#0066ff" : "transparent",
                          color: form.includesIgv !== false ? "#fff" : "#64748b",
                          boxShadow: form.includesIgv !== false ? "0 1px 3px rgba(0,102,255,0.25)" : "none",
                          transition: "all .15s ease"
                        }}
                      >
                        Sí
                      </button>
                    </div>
                  </div>
                </div>
              </div>

              {/* Impuesto */}
              <div className="pxp-form-row">
                <div className="pxp-form-label">Tipo de Impuesto</div>
                <PxpPopup
                  value={form.igvType || "IGV (18.00%)"}
                  onChange={v => setForm(prev => ({ ...prev, igvType: v }))}
                  options={["IGV (18.00%)", "Exonerado (0.00%)", "Inafecto (0.00%)"].map(v => ({ v, l: v }))}
                  wrapStyle={{ width: "100%" }}
                />
              </div>

              {/* Unidad de medida */}
              <div className="pxp-form-row">
                <div className="pxp-form-label">Unidad de medida</div>
                <PxpPopup
                  value={form.unit || "un."}
                  onChange={v => setForm(prev => ({ ...prev, unit: v }))}
                  options={[
                    { v: "un.", l: "NIU - Unidades (Bienes)" },
                    { v: "kg", l: "KGM - Kilogramos" },
                    { v: "l", l: "LTR - Litros" },
                    { v: "serv.", l: "ZZ - Servicio (Unidad)" },
                    { v: "caja", l: "BX - Caja" },
                    { v: "bolsa", l: "BG - Bolsa" },
                    { v: "frasco", l: "FR - Frasco" },
                    { v: "saco", l: "SA - Saco" },
                  ]}
                  wrapStyle={{ width: "100%" }}
                />
              </div>

              {/* Categoría y Sede */}
              <div className="pxp-form-row">
                <div className="pxp-form-label">Categoría y Sede</div>
                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
                  <PxpPopup
                    value={form.category}
                    onChange={v => setForm(prev => ({ ...prev, category: v }))}
                    options={[...new Set([...categories.filter(c => c !== "Todas"), "Alimentos", "Veterinaria", "Mascotas", "Servicios", "General"])].map(c => ({ v: c, l: c }))}
                    wrapStyle={{ width: "100%" }}
                  />
                  <PxpPopup
                    value={form.location}
                    onChange={v => setForm(prev => ({ ...prev, location: v }))}
                    options={["Almacén Principal", "Tienda Sur", "Tienda Online"].map(v => ({ v, l: v }))}
                    wrapStyle={{ width: "100%" }}
                  />
                </div>
              </div>

              {/* Stock inicial (si aplica) */}
              {form.hasStock && (
                <div className="pxp-form-row">
                  <div className="pxp-form-label">Stock y Alerta Mínima</div>
                  <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
                    <div>
                      <input
                        type="text"
                        inputMode="numeric"
                        className="pxp-form-input"
                        value={form.stock}
                        onChange={e => {
                          const val = e.target.value;
                          if (val === "" || /^\d*$/.test(val)) {
                            setForm(prev => ({ ...prev, stock: val }));
                          }
                        }}
                        placeholder="Stock inicial"
                      />
                      <span style={{ fontSize: 11, color: "#64748b", marginTop: 3, display: "block" }}>Stock inicial actual</span>
                    </div>
                    <div>
                      <input
                        type="text"
                        inputMode="numeric"
                        className="pxp-form-input"
                        value={form.minStock}
                        onChange={e => {
                          const val = e.target.value;
                          if (val === "" || /^\d*$/.test(val)) {
                            setForm(prev => ({ ...prev, minStock: val }));
                          }
                        }}
                        placeholder="Alerta mínima"
                      />
                      <span style={{ fontSize: 11, color: "#64748b", marginTop: 3, display: "block" }}>Avisar cuando quede &le;</span>
                    </div>
                  </div>
                </div>
              )}

              {/* Opciones avanzadas toggle */}
              <div style={{ borderTop: "1px dashed #e2e8f0", paddingTop: 12, marginTop: 4 }}>
                <button
                  type="button"
                  onClick={() => setShowAdvanced(!showAdvanced)}
                  style={{
                    background: "none",
                    border: 0,
                    color: "#0066ff",
                    fontWeight: 700,
                    fontSize: 13.5,
                    cursor: "pointer",
                    display: "flex",
                    alignItems: "center",
                    gap: 6,
                    padding: 0
                  }}
                >
                  <span style={{ display: "inline-flex", alignItems: "center", gap: 6 }}>{showAdvanced ? <>Ocultar opciones avanzadas <ChevronUp size={15} /></> : <>Opciones avanzadas <ChevronDown size={15} /></>}</span>
                </button>
              </div>

              {/* Acordeón Opciones avanzadas */}
              {showAdvanced && (
                <div style={{
                  background: "#f8fafc",
                  border: "1px solid #e2e8f0",
                  borderRadius: 12,
                  padding: 20,
                  display: "flex",
                  flexDirection: "column",
                  gap: 16
                }}>
                  {/* Costo de compra y Margen */}
                  <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
                    <div>
                      <label style={{ fontSize: 12, fontWeight: 650, color: "#475569", display: "block", marginBottom: 6 }}>
                        Costo de compra ({form.currency === "USD" ? "$" : "S/"})
                      </label>
                      <input
                        type="text"
                        inputMode="decimal"
                        className="pxp-form-input"
                        value={form.cost}
                        onChange={e => {
                          const newCost = e.target.value;
                          if (newCost === "" || /^\d*\.?\d*$/.test(newCost)) {
                            const priceVal = Number(form.price) || 0;
                            let margin = form.marginProfit;
                            if (priceVal > 0 && Number(newCost) > 0) {
                              margin = Math.round(((priceVal - Number(newCost)) / priceVal) * 100);
                            }
                            setForm(prev => ({ ...prev, cost: newCost, marginProfit: margin }));
                          }
                        }}
                        placeholder="Ej. 15.00"
                      />
                    </div>
                    <div>
                      <label style={{ fontSize: 12, fontWeight: 650, color: "#475569", display: "block", marginBottom: 6 }}>
                        Margen de ganancia (%)
                      </label>
                      <input
                        type="text"
                        inputMode="numeric"
                        className="pxp-form-input"
                        value={form.marginProfit}
                        onChange={e => {
                          const val = e.target.value;
                          if (val === "" || /^-?\d*$/.test(val)) {
                            setForm(prev => ({ ...prev, marginProfit: val }));
                          }
                        }}
                        placeholder="Ej. 40"
                      />
                    </div>
                  </div>

                  {/* Precios escalonados: Mayorista y Mínimo */}
                  <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
                    <div>
                      <label style={{ fontSize: 12, fontWeight: 650, color: "#475569", display: "block", marginBottom: 6 }}>
                        Precio Mayorista (S/)
                      </label>
                      <input
                        type="text"
                        inputMode="decimal"
                        className="pxp-form-input"
                        value={form.wholesale}
                        onChange={e => {
                          const val = e.target.value;
                          if (val === "" || /^\d*\.?\d*$/.test(val)) {
                            setForm(prev => ({ ...prev, wholesale: val }));
                          }
                        }}
                        placeholder="Precio por volumen"
                      />
                    </div>
                    <div>
                      <label style={{ fontSize: 12, fontWeight: 650, color: "#475569", display: "block", marginBottom: 6 }}>
                        Precio Mínimo de venta (S/)
                      </label>
                      <input
                        type="text"
                        inputMode="decimal"
                        className="pxp-form-input"
                        value={form.minPrice}
                        onChange={e => {
                          const val = e.target.value;
                          if (val === "" || /^\d*\.?\d*$/.test(val)) {
                            setForm(prev => ({ ...prev, minPrice: val }));
                          }
                        }}
                        placeholder="Límite piso descuento"
                      />
                    </div>
                  </div>

                  {/* Escala de condición Qaway (1-10) y Marca */}
                  <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
                    <div>
                      <label style={{ fontSize: 12, fontWeight: 650, color: "#475569", display: "block", marginBottom: 6 }}>
                        Condición / Calidad (Escala 1-10)
                      </label>
                      <PxpPopup
                        value={form.condition}
                        onChange={v => setForm(prev => ({ ...prev, condition: Number(v) }))}
                        options={[10, 9, 8, 7, 6, 5].map(n => ({ v: n, l: `${n}/10 - ${n === 10 ? "Nuevo / Óptimo" : n >= 8 ? "Excelente estado" : "Aceptable"}` }))}
                        wrapStyle={{ width: "100%" }}
                      />
                    </div>
                    <div>
                      <label style={{ fontSize: 12, fontWeight: 650, color: "#475569", display: "block", marginBottom: 6 }}>
                        Marca o Laboratorio
                      </label>
                      <input
                        className="pxp-form-input"
                        value={form.brand}
                        onChange={e => setForm(prev => ({ ...prev, brand: e.target.value }))}
                        placeholder="Ej. Origen Perú / Bayer"
                      />
                    </div>
                  </div>

                  {/* Código de barras y Código SUNAT */}
                  <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
                    <div>
                      <label style={{ fontSize: 12, fontWeight: 650, color: "#475569", display: "block", marginBottom: 6 }}>
                        Código de barras (EAN-13)
                      </label>
                      <input
                        className="pxp-form-input"
                        value={form.barcode}
                        onChange={e => setForm(prev => ({ ...prev, barcode: e.target.value }))}
                        placeholder="7750123456789"
                      />
                    </div>
                    <div>
                      <label style={{ fontSize: 12, fontWeight: 650, color: "#475569", display: "block", marginBottom: 6 }}>
                        Código SUNAT (Catálogo 25)
                      </label>
                      <input
                        className="pxp-form-input"
                        value={form.sunatCode}
                        onChange={e => setForm(prev => ({ ...prev, sunatCode: e.target.value }))}
                        placeholder="Ej. 50201706"
                      />
                    </div>
                  </div>

                  {/* Peso y Dimensiones */}
                  <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
                    <div>
                      <label style={{ fontSize: 12, fontWeight: 650, color: "#475569", display: "block", marginBottom: 6 }}>
                        Peso (kg / gr)
                      </label>
                      <input
                        className="pxp-form-input"
                        value={form.weight}
                        onChange={e => setForm(prev => ({ ...prev, weight: e.target.value }))}
                        placeholder="Ej. 0.25 kg"
                      />
                    </div>
                    <div>
                      <label style={{ fontSize: 12, fontWeight: 650, color: "#475569", display: "block", marginBottom: 6 }}>
                        Dimensiones (L × A × Alto cm)
                      </label>
                      <input
                        className="pxp-form-input"
                        value={form.dimensions}
                        onChange={e => setForm(prev => ({ ...prev, dimensions: e.target.value }))}
                        placeholder="Ej. 12 × 7 × 20 cm"
                      />
                    </div>
                  </div>

                  {/* Toggle Visible en POS */}
                  <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", padding: "6px 0" }}>
                    <div>
                      <b style={{ fontSize: 13, color: "#1e293b", display: "block" }}>Visible en Punto de Venta (POS)</b>
                      <span style={{ fontSize: 11.5, color: "#64748b" }}>Permitir cobrar este ítem en caja rápida</span>
                    </div>
                    <input
                      type="checkbox"
                      className="pxp-check"
                      style={{ accentColor: "#52525b", width: 18, height: 18, margin: 0, padding: 0, flexShrink: 0, alignSelf: "center", cursor: "pointer" }}
                      checked={form.inPos}
                      onChange={e => setForm(prev => ({ ...prev, inPos: e.target.checked }))}
                    />
                  </div>

                  {/* Descripción */}
                  <div>
                    <label style={{ fontSize: 12, fontWeight: 650, color: "#475569", display: "block", marginBottom: 6 }}>
                      Descripción detallada
                    </label>
                    <textarea
                      className="pxp-form-input"
                      style={{ minHeight: 70, resize: "vertical" }}
                      value={form.description}
                      onChange={e => setForm(prev => ({ ...prev, description: e.target.value }))}
                      placeholder="Notas, especificaciones o ingredientes..."
                    />
                  </div>
                </div>
              )}
            </div>
          </div>

          <div className="pxp-modal-foot">
            <button type="button" className="pxp-btn" onClick={onClose}>
              Cancelar
            </button>
            <button type="submit" className="pxp-btn primary" style={{ background: "#0066ff", borderColor: "#0066ff", color: "#fff" }}>
              {editing ? "Guardar cambios" : "Crear producto"}
            </button>
          </div>
        </form>
      </section>
    </div>
  );
});

export default function ProductosPanel() {
  let navigate = null;
  try {
    navigate = useNavigate();
  } catch (e) {
    navigate = null;
  }

  let tenantCtx = null;
  try {
    tenantCtx = useTenant();
  } catch (e) {
    tenantCtx = null;
  }

  const activeTenant = tenantCtx?.activeTenant || null;
  const activeTenantId = tenantCtx?.activeTenantId || null;
  const isPlatformAdmin = Boolean(tenantCtx?.isPlatformAdmin);
  const canCreateProduct = tenantCtx ? tenantCtx.canCreateProduct : true;

  const handleNavigateCapture = () => {
    const isHub = typeof window !== "undefined" && window.location.pathname.startsWith("/hub/inventario");
    const targetUrl = isHub ? "/hub/inventario/captura" : "/captura";
    if (navigate) {
      navigate(targetUrl);
    } else if (typeof window !== "undefined") {
      window.location.href = targetUrl;
    }
  };

  // Do not render demo inventory while the authoritative source is loading.
  const [products, setProducts] = useState([]);
  const [isLoadingProducts, setIsLoadingProducts] = useState(true);
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState("Todas");
  const [status, setStatus] = useState("Todos");
  const [stockFilter, setStockFilter] = useState("Todos");
  const [commercialStatus, setCommercialStatus] = useState("Todos");
  const [brandFilter, setBrandFilter] = useState("");
  const [minPrice, setMinPrice] = useState("");
  const [maxPrice, setMaxPrice] = useState("");
  const [locationFilter, setLocationFilter] = useState("Todos");
  const [locations, setLocations] = useState([]);
  const [showExtraFilters, setShowExtraFilters] = useState(false);
  const [showColumnPicker, setShowColumnPicker] = useState(false);
  const [visibleColumns, setVisibleColumns] = useState([
    "product",
    "sku",
    "category",
    "stock",
    "price",
    "status",
    "location",
  ]);

  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [view, setView] = useState("list");
  const [gridCols, setGridCols] = useState(5);
  const [menuId, setMenuId] = useState(null);
  const [menuPos, setMenuPos] = useState({ top: 0, left: 0 });
  const [selected, setSelected] = useState([]);
  const [detailProduct, setDetailProduct] = useState(null);
  const [fullProduct, setFullProduct] = useState(null);
  const [uploadingImage, setUploadingImage] = useState(false);
  const [fichaImages, setFichaImages] = useState([]);
  const [fichaPreviewIndex, setFichaPreviewIndex] = useState(0);

  const normalizeProductImages = (p) => {
    const raw = Array.isArray(p?.images) ? p.images : [];
    const fromArray = raw
      .map((img, idx) => {
        const url = typeof img === 'string' ? img : (img?.original_url || img?.processed_url || img?.url || '');
        if (!url) return null;
        return {
          id: img?.id || `img-${idx}-${url.slice(-12)}`,
          original_url: url,
          processed_url: typeof img === 'string' ? url : (img?.processed_url || url),
          is_primary: Boolean(img?.is_primary) || idx === 0,
          sort_order: typeof img?.sort_order === 'number' ? img.sort_order : idx,
        };
      })
      .filter(Boolean);
    if (fromArray.length > 0) {
      return fromArray
        .sort((a, b) => (a.sort_order ?? 0) - (b.sort_order ?? 0))
        .map((img, idx) => ({ ...img, sort_order: idx, is_primary: idx === 0 }));
    }
    const fallback = p?.imageUrl || p?.image_url;
    return fallback ? [{ id: `img-fallback-${fallback.slice(-12)}`, original_url: fallback, processed_url: fallback, is_primary: true, sort_order: 0 }] : [];
  };

  const openFicha = (p) => {
    const imgs = normalizeProductImages(p);
    setFichaImages(imgs);
    setFichaPreviewIndex(0);
    setFullProduct({ ...p, images: imgs, imageUrl: imgs[0]?.original_url || p?.imageUrl || null });
    setMenuId(null);
  };
  const [detailTab, setDetailTab] = useState("Resumen");
  const [modal, setModal] = useState("");
  const [refreshKey, setRefreshKey] = useState(0);
  const [toast, setToast] = useState("");
  const [editing, setEditing] = useState(null);
  const [showAdvanced, setShowAdvanced] = useState(false);

  const defaultForm = DEFAULT_PRODUCT_FORM;

  const [form, setForm] = useState(defaultForm);

  const [showBulkMenu, setShowBulkMenu] = useState(false);
  const [openFilter, setOpenFilter] = useState(null);
  const columnPickerRef = useRef(null);
  const actionsMenuRef = useRef(null);
  const actionMenuPortalRef = useRef(null);
  const bulkMenuRef = useRef(null);
  const filterMenuRef = useRef(null);

  useEffect(() => {
    function handleClickOutside(event) {
      if (columnPickerRef.current && !columnPickerRef.current.contains(event.target)) {
        setShowColumnPicker(false);
      }
      const insideActions = actionsMenuRef.current && actionsMenuRef.current.contains(event.target);
      const insidePortalMenu = actionMenuPortalRef.current && actionMenuPortalRef.current.contains(event.target);
      if (menuId && !insideActions && !insidePortalMenu) {
        setMenuId(null);
      }
      if (bulkMenuRef.current && !bulkMenuRef.current.contains(event.target)) {
        setShowBulkMenu(false);
      }
      if (filterMenuRef.current && !filterMenuRef.current.contains(event.target)) {
        setOpenFilter(null);
      }
    }
    function handleEscape(event) {
      if (event.key === "Escape") {
        setMenuId(null);
        setShowBulkMenu(false);
        setModal("");
        setDetailProduct(null);
        setOpenFilter(null);
      }
    }
    function handleViewportChange() { setMenuId(null); }
    document.addEventListener("mousedown", handleClickOutside);
    document.addEventListener("keydown", handleEscape);
    window.addEventListener("scroll", handleViewportChange, true);
    window.addEventListener("resize", handleViewportChange);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      document.removeEventListener("keydown", handleEscape);
      window.removeEventListener("scroll", handleViewportChange, true);
      window.removeEventListener("resize", handleViewportChange);
    };
  }, [menuId]);

  const handleBulkStatusChange = (newStatus) => {
    setProducts(prev => prev.map(p => selected.includes(p.id) ? { ...p, status: newStatus } : p));
    showToast(`${selected.length} productos marcados como "${newStatus}"`);
    setShowBulkMenu(false);
  };

  const handleBulkDuplicate = () => {
    const toDuplicate = products.filter(p => selected.includes(p.id));
    const copies = toDuplicate.map((p, i) => ({
      ...p,
      id: `copy-${Date.now()}-${i}`,
      name: `${p.name} (copia)`,
      sku: `${p.sku}-COPY`
    }));
    setProducts(prev => [...copies, ...prev]);
    showToast(`${toDuplicate.length} productos duplicados`);
    setShowBulkMenu(false);
  };

  const handleBulkDelete = () => {
    if (window.confirm(`¿Estás seguro de eliminar los ${selected.length} productos seleccionados?`)) {
      const count = selected.length;
      setProducts(prev => prev.filter(p => !selected.includes(p.id)));
      setSelected([]);
      showToast(`${count} productos eliminados correctamente`);
      setShowBulkMenu(false);
    }
  };

  const handleBulkExportCSV = () => {
    const selectedItems = products.filter(p => selected.includes(p.id));
    if (selectedItems.length === 0) return;
    const headers = ["ID", "Producto", "SKU", "Código de Barras", "Categoría", "Marca", "Stock", "Precio Base", "Precio Mayorista", "Estado", "Ubicación"];
    const rows = selectedItems.map(p => [
      p.id,
      `"${(p.name || '').replace(/"/g, '""')}"`,
      `"${p.sku || ''}"`,
      `"${p.barcode || ''}"`,
      `"${p.category || ''}"`,
      `"${p.brand || ''}"`,
      p.stock || 0,
      p.price || 0,
      p.wholesale || p.price || 0,
      `"${p.status || ''}"`,
      `"${p.location || ''}"`
    ]);
    const csvContent = "data:text/csv;charset=utf-8,\uFEFF" + [headers.join(","), ...rows.map(e => e.join(","))].join("\n");
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute("download", `productos_seleccionados_${new Date().toISOString().slice(0, 10)}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    showToast(`${selectedItems.length} productos exportados en CSV`);
    setShowBulkMenu(false);
  };

  // Sincronización en vivo con Supabase por empresa activa
  useEffect(() => {
    let isMounted = true;
    async function loadSupabaseProducts() {
      setIsLoadingProducts(true);
      try {
        if (isPlatformAdmin && !activeTenantId) {
          if (isMounted) {
            setProducts([]);
            setIsLoadingProducts(false);
          }
          return;
        }

        const res = await productService.getProducts({ tenant_id: activeTenantId || undefined });
        const sourceProducts = Array.isArray(res?.data) ? res.data : [];
        const mapped = sourceProducts.map((p, idx) => ({
            id: p.id || `prod-sb-${idx}`,
            name: p.name || "Producto sin nombre",
            detail: p.description ? p.description.slice(0, 35) : "",
            sku: p.sku || `SKU-${idx + 1}`,
            category: p.category || "General",
            stock: Number(p.stock) || 0,
            price: Number(p.base_price) || 0,
            cost: Number(p.cost) || 0,
            salePrice: Number(p.base_price) || 0,
            wholesale: Number(p.base_price ? p.base_price * 0.85 : 0),
            minPrice: Number(p.base_price ? p.base_price * 0.75 : 0),
            status: Number(p.stock) === 0 ? "Sin stock" : Number(p.stock) <= (p.min_stock || 10) ? "Stock bajo" : "Disponible",
            locationId: p.location_id || "",
            location: locations.find(location => location.id === p.location_id)?.name || "Sin ubicación",
            image: "📦",
            imageUrl: p.image_url || p.images?.[0]?.original_url || (typeof p.images?.[0] === 'string' ? p.images[0] : null),
            images: Array.isArray(p.images) ? p.images : [],
            barcode: p.sku || "",
            brand: p.brand || "—",
            presentation: p.unit || "un.",
            unit: p.unit || "un.",
            weight: "—",
            dimensions: "—",
            condition: p.condition || 10,
            description: p.description || "",
            warehouse: p.location_id ? [{ name: locations.find(location => location.id === p.location_id)?.name || "Sin ubicación", stock: Number(p.stock) || 0, min: Number(p.min_stock) || 0 }] : []
        }));

        if (isMounted) setProducts(mapped);
      } catch (err) {
        console.warn("[Inventi] Supabase live fetch fallback:", err);
        if (isMounted) setProducts([]);
      } finally {
        if (isMounted) setIsLoadingProducts(false);
      }
    }
    loadSupabaseProducts();
    return () => { isMounted = false; };
  }, [activeTenantId, isPlatformAdmin, refreshKey, locations]);

  useEffect(() => {
    let isMounted = true;
    getInventoryLocations()
      .then(data => { if (isMounted) setLocations(data); })
      .catch(error => { console.warn('[Inventario] Error cargando ubicaciones:', error); if (isMounted) setLocations([]); });
    return () => { isMounted = false; };
  }, [activeTenantId, isPlatformAdmin, refreshKey]);

  const toggleColumn = key => {
    setVisibleColumns(prev => prev.includes(key) ? prev.filter(k => k !== key) : [...prev, key]);
  };

  const handleExportCSV = () => {
    if (!filtered || filtered.length === 0) {
      showToast("No hay productos para exportar");
      return;
    }
    const headers = ["ID", "Producto", "SKU", "Código de Barras", "Categoría", "Marca", "Stock", "Precio Base", "Precio Mayorista", "Estado", "Ubicación"];
    const rows = filtered.map(p => [
      p.id,
      `"${(p.name || '').replace(/"/g, '""')}"`,
      `"${p.sku || ''}"`,
      `"${p.barcode || ''}"`,
      `"${p.category || ''}"`,
      `"${p.brand || ''}"`,
      p.stock || 0,
      p.price || 0,
      p.wholesale || p.price || 0,
      `"${p.status || ''}"`,
      `"${p.location || ''}"`
    ]);
    const csvContent = "data:text/csv;charset=utf-8,\uFEFF" + [headers.join(","), ...rows.map(e => e.join(","))].join("\n");
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute("download", `inventi_productos_${new Date().toISOString().split("T")[0]}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    showToast("Catálogo exportado en CSV");
  };

  const categories = useMemo(() => ["Todas", ...new Set(products.map(p => p.category))], [products]);

  const filtered = useMemo(() => products.filter(p => {
    const q = query.toLowerCase().trim();
    const matchesQ = !q || [p.name, p.sku, p.category, p.barcode, p.brand].some(v => String(v || "").toLowerCase().includes(q));
    const matchesCat = category === "Todas" || p.category === category;
    const matchesStock = stockFilter === "Todos" || (stockFilter === "Con stock" && p.stock > 0) || (stockFilter === "Stock bajo" && p.stock > 0 && p.stock <= 10) || (stockFilter === "Sin stock" && p.stock === 0);
    const matchesComm = commercialStatus === "Todos" || p.status === commercialStatus;
    const matchesBrand = !brandFilter || (p.brand && p.brand.toLowerCase().includes(brandFilter.toLowerCase()));
    const matchesMinPrice = !minPrice || p.price >= Number(minPrice);
    const matchesMaxPrice = !maxPrice || p.price <= Number(maxPrice);
    const matchesLoc = locationFilter === "Todos" || p.locationId === locationFilter;
    return matchesQ && matchesCat && matchesStock && matchesComm && matchesBrand && matchesMinPrice && matchesMaxPrice && matchesLoc;
  }), [products, query, category, stockFilter, commercialStatus, brandFilter, minPrice, maxPrice, locationFilter]);

  const pages = Math.max(1, Math.ceil(filtered.length / pageSize));
  const pageRows = filtered.slice((page - 1) * pageSize, page * pageSize);
  const totalStock = products.reduce((s, p) => s + p.stock, 0);
  const inventoryValue = products.reduce((s, p) => s + p.stock * p.price, 0);
  const showToast = msg => { setToast(msg); window.setTimeout(() => setToast(""), 2800); };
  
  const openNew = () => {
    if (isPlatformAdmin && !activeTenantId) {
      showToast("Debes seleccionar una empresa en la barra superior antes de registrar un producto.");
      return;
    }
    setEditing(null);
    setForm(defaultForm);
    setShowAdvanced(false);
    setModal("product");
  };

  const openEdit = p => {
    setEditing(p);
    const pCost = p.cost ?? (p.price ? Math.round(p.price * 0.5) : "");
    const pMargin = pCost && p.price ? Math.round(((p.price - pCost) / p.price) * 100) : "";
    setForm({
      ...defaultForm,
      name: p.name || "",
      sku: p.sku || "",
      category: p.category || "Alimentos",
      stock: p.stock ?? 0,
      minStock: p.warehouse?.[0]?.min ?? 5,
      price: p.price ?? "",
      cost: pCost,
      wholesale: p.wholesale ?? "",
      minPrice: p.minPrice ?? "",
      location: p.location || "Almacén Principal",
      unit: p.unit || "un.",
      brand: p.brand || "",
      barcode: p.barcode || "",
      weight: p.weight || "",
      dimensions: p.dimensions || "",
      condition: p.condition || 10,
      hasStock: (p.stock ?? 0) > 0 || true,
      igvType: "IGV (18.00%)",
      marginProfit: pMargin,
      discount: 0,
      sunatCode: "",
      inPos: true,
      description: p.description || "",
      currency: "PEN"
    });
    setShowAdvanced(false);
    setDetailProduct(null);
    setModal("product");
    setMenuId(null);
  };

  const saveProduct = async (formData, e) => {
    if (e?.preventDefault) e.preventDefault();
    else if (formData?.preventDefault) {
      formData.preventDefault();
      formData = null;
    }
    const currentForm = (formData && typeof formData === 'object' && 'name' in formData) ? formData : form;
    const stock = Number(currentForm.stock) || 0;
    const price = Number(currentForm.price) || 0;
    const cost = Number(currentForm.cost) || Math.round(price * 0.5);
    const wholesale = Number(currentForm.wholesale) || Number((price * 0.85).toFixed(2));
    const minPrice = Number(currentForm.minPrice) || Number((price * 0.75).toFixed(2));
    const minStock = Number(currentForm.minStock) || 5;
    const statusText = stock === 0 ? "Sin stock" : stock <= minStock ? "Stock bajo" : "Disponible";

    if (editing) {
      try {
        if (typeof editing.id === 'string' && !editing.id.startsWith('prod-')) {
          await productService.updateProduct(editing.id, {
            name: currentForm.name,
            sku: currentForm.sku,
            base_price: price,
            price: price,
            stock,
            unit: currentForm.unit || "un.",
            brand: currentForm.brand || "Marca Propia",
            description: currentForm.description || ""
          });
        }
        setProducts(prev => prev.map(p => p.id === editing.id ? {
          ...p,
          ...currentForm,
          stock,
          price,
          cost,
          wholesale,
          minPrice,
          status: statusText,
          warehouse: [
            { name: currentForm.location, stock, min: minStock },
            ...(p.warehouse?.filter(w => w.name !== currentForm.location) || [])
          ]
        } : p));
        if (detailProduct?.id === editing.id) {
          setDetailProduct(prev => ({
            ...prev,
            ...currentForm,
            stock,
            price,
            cost,
            wholesale,
            minPrice,
            status: statusText,
            warehouse: [
              { name: currentForm.location, stock, min: minStock },
              ...(prev.warehouse?.filter(w => w.name !== currentForm.location) || [])
            ]
          }));
        }
        showToast("Producto actualizado correctamente");
        setModal("");
      } catch (err) {
        console.error("[Inventi] Error al actualizar producto:", err);
        showToast(`Error al actualizar: ${err.message || 'Error en base de datos'}`);
      }
    } else {
      if (isPlatformAdmin && !activeTenantId) {
        showToast("Debes seleccionar una empresa en la barra superior antes de registrar un producto.");
        return;
      }
      try {
        const created = await productService.createProduct({
          name: currentForm.name,
          sku: currentForm.sku || undefined,
          base_price: price,
          price: price,
          stock,
          unit: currentForm.unit || "un.",
          brand: currentForm.brand || "Marca Propia",
          description: currentForm.description || "",
          category: currentForm.category || "Alimentos",
          status: "active",
          type: "simple",
          commercial_status: "available",
          condition: 10,
          tenant_id: activeTenantId || undefined
        });

        const newP = {
          ...currentForm,
          id: created?.id || `prod-${Date.now()}`,
          stock,
          price,
          cost,
          wholesale,
          minPrice,
          status: statusText,
          detail: currentForm.description ? currentForm.description.slice(0, 35) : "",
          image: "📦",
          barcode: currentForm.barcode || currentForm.sku,
          brand: currentForm.brand || "Marca Propia",
          presentation: currentForm.unit || "un.",
          unit: currentForm.unit || "un.",
          weight: currentForm.weight || "—",
          dimensions: currentForm.dimensions || "—",
          condition: currentForm.condition || 10,
          warehouse: [{ name: currentForm.location, stock, min: minStock }]
        };

        setProducts(prev => [newP, ...prev]);
        setPage(1);
        showToast("Producto creado correctamente en base de datos");
        setModal("");
      } catch (err) {
        console.error("[Inventi] Error al crear producto en Supabase:", err);
        showToast(`Error al guardar producto: ${err.message || 'Error en base de datos'}`);
      }
    } 
  };
  const handleImported = () => {
    setRefreshKey(k => k + 1);
  };

  const toggleSelected = id => setSelected(prev => prev.includes(id) ? prev.filter(x => x !== id) : [...prev, id]);
  const selectAll = checked => setSelected(checked ? pageRows.map(p => p.id) : []);
  const resetImport = () => { setModal("import"); };

  const persistFichaImages = async (productId, nextImages) => {
    const normalized = nextImages.map((img, idx) => ({
      ...(typeof img === 'object' && img ? img : {}),
      original_url: typeof img === 'string' ? img : (img?.original_url || img?.processed_url || img?.url),
      processed_url: typeof img === 'string' ? img : (img?.processed_url || img?.original_url || img?.url),
      is_primary: idx === 0,
      sort_order: idx,
    })).filter(img => img.original_url);
    const primaryUrl = normalized[0]?.original_url || null;
    await productService.updateProduct(productId, {
      image_url: primaryUrl,
      images: normalized,
    });
    setFichaImages(normalized);
    setFichaPreviewIndex(prev => (normalized.length === 0 ? 0 : Math.min(prev, normalized.length - 1)));
    setFullProduct(prev => prev ? { ...prev, images: normalized, imageUrl: primaryUrl } : prev);
    setProducts(prev => prev.map(x => x.id === productId ? { ...x, imageUrl: primaryUrl, images: normalized } : x));
    return normalized;
  };

  const handleFichaPhotoUpload = async (filesLike) => {
    if (!fullProduct) return;
    const files = Array.from(filesLike || []).filter(Boolean);
    if (files.length === 0) return;
    const imageFiles = files.filter(f => f.type?.startsWith("image/"));
    if (imageFiles.length === 0) { showToast("Selecciona archivos de imagen"); return; }
    setUploadingImage(true);
    try {
      const uploaded = [];
      for (const file of imageFiles) {
        const url = await uploadImageToStorage(file, "products", activeTenantId);
        if (url) uploaded.push({ original_url: url, processed_url: url });
      }
      if (uploaded.length === 0) throw new Error("No se pudieron subir las imágenes");
      const nextImages = [...fichaImages, ...uploaded].map((img, idx) => ({ ...img, is_primary: idx === 0, sort_order: idx }));
      await persistFichaImages(fullProduct.id, nextImages);
      showToast(uploaded.length > 1 ? `${uploaded.length} fotos agregadas` : "Foto agregada");
    } catch (err) {
      console.error("[Inventi] Error al subir foto:", err);
      showToast(`Error al subir la foto: ${err.message || "intenta de nuevo"}`);
    } finally {
      setUploadingImage(false);
    }
  };

  const handleFichaImageRemove = async (index) => {
    if (!fullProduct) return;
    const nextImages = fichaImages.filter((_, i) => i !== index);
    try {
      await persistFichaImages(fullProduct.id, nextImages);
      setFichaPreviewIndex((prev) => {
        if (nextImages.length === 0) return 0;
        if (prev === index) return Math.min(index, nextImages.length - 1);
        if (index < prev) return prev - 1;
        return prev;
      });
      showToast("Foto eliminada");
    } catch (err) {
      console.error("[Inventi] Error al eliminar foto:", err);
      showToast(`Error al eliminar la foto: ${err.message || "intenta de nuevo"}`);
    }
  };

  const handleFichaImageMove = async (index, direction) => {
    if (!fullProduct) return;
    const target = index + direction;
    if (target < 0 || target >= fichaImages.length) return;
    const nextImages = [...fichaImages];
    const [moved] = nextImages.splice(index, 1);
    nextImages.splice(target, 0, moved);
    try {
      await persistFichaImages(fullProduct.id, nextImages);
      setFichaPreviewIndex((prev) => (prev === index ? target : prev === target ? index : prev));
    } catch (err) {
      console.error("[Inventi] Error al reordenar fotos:", err);
      showToast(`Error al reordenar: ${err.message || "intenta de nuevo"}`);
    }
  };

  const handleFichaSetPrimary = async (index) => {
    if (!fullProduct || index <= 0) return;
    const nextImages = [...fichaImages];
    const [selectedImg] = nextImages.splice(index, 1);
    nextImages.unshift(selectedImg);
    try {
      await persistFichaImages(fullProduct.id, nextImages);
      showToast("Foto principal actualizada");
    } catch (err) {
      console.error("[Inventi] Error al cambiar foto principal:", err);
      showToast(`Error al actualizar foto principal: ${err.message || "intenta de nuevo"}`);
    }
  };

  if (fullProduct) {
    return (
      <WorkspaceShell capsule={false}>
        <button
          onClick={() => { setFullProduct(null); setFichaImages([]); setFichaPreviewIndex(0); }}
          style={{
            display: "inline-flex",
            alignItems: "center",
            gap: 8,
            background: "none",
            border: 0,
            color: "#64748b",
            fontWeight: 600,
            fontSize: 14,
            cursor: "pointer",
            marginBottom: 24,
            padding: 0,
          }}
        >
          <ArrowLeft size={16} /> Volver al inventario
        </button>

        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 40, maxWidth: 1240, margin: "0 auto" }}>
          {/* Galería de fotos */}
          <div>
            <div
              style={{
                background: "#f8fafc",
                borderRadius: 16,
                border: "1px solid #e2e8f0",
                aspectRatio: "1/1",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                overflow: "hidden",
              }}
            >
              {(fichaImages[fichaPreviewIndex]?.original_url || fichaImages[0]?.original_url || fullProduct.imageUrl) ? (
                <img
                  src={fichaImages[fichaPreviewIndex]?.original_url || fichaImages[0]?.original_url || fullProduct.imageUrl}
                  alt={fullProduct.name}
                  style={{ width: "100%", height: "100%", objectFit: "contain" }}
                />
              ) : (
                <div style={{ textAlign: "center", color: "#94a3b8" }}>
                  <div style={{ fontSize: 52, marginBottom: 8 }}>📷</div>
                  <div style={{ fontSize: 13, fontWeight: 500 }}>Foto del producto</div>
                </div>
              )}
            </div>

            <div style={{ display: "flex", gap: 8, marginTop: 12, flexWrap: "wrap", alignItems: "center" }}>
              <label className="pxp-btn" style={{ display: "inline-flex", alignItems: "center", gap: 6, cursor: "pointer", margin: 0 }}>
                <Upload size={15} /> {uploadingImage ? "Subiendo..." : "Agregar fotos"}
                <input
                  type="file"
                  accept="image/*"
                  multiple
                  style={{ display: "none" }}
                  disabled={uploadingImage}
                  onChange={e => { handleFichaPhotoUpload(e.target.files); e.target.value = ""; }}
                />
              </label>
              {fichaImages.length > 0 && (
                <span style={{ fontSize: 12, color: "#64748b" }}>{fichaImages.length} foto{fichaImages.length === 1 ? "" : "s"}</span>
              )}
            </div>

            {fichaImages.length > 0 && (
              <div style={{ display: "grid", gridTemplateColumns: "repeat(4, minmax(0, 1fr))", gap: 10, marginTop: 12 }}>
                {fichaImages.map((img, idx) => (
                  <div key={img.id || `${img.original_url}-${idx}`} style={{ border: fichaPreviewIndex === idx ? "2px solid #2563eb" : "1px solid #e2e8f0", borderRadius: 10, background: "#fff", overflow: "hidden" }}>
                    <button
                      type="button"
                      onClick={() => setFichaPreviewIndex(idx)}
                      title={idx === 0 ? "Foto principal" : `Ver foto ${idx + 1}`}
                      style={{ width: "100%", aspectRatio: "1/1", padding: 0, border: 0, background: "#f8fafc", cursor: "pointer", display: "block" }}
                    >
                      <img src={img.original_url} alt={`Foto ${idx + 1}`} style={{ width: "100%", height: "100%", objectFit: "cover" }} />
                    </button>
                    <div style={{ padding: "6px", display: "grid", gap: 4 }}>
                      <div style={{ fontSize: 10, fontWeight: 700, color: idx === 0 ? "#2563eb" : "#64748b", textAlign: "center" }}>{idx === 0 ? "Principal" : `Foto ${idx + 1}`}</div>
                      <div style={{ display: "flex", gap: 4, justifyContent: "center" }}>
                        <button type="button" className="pxp-btn small" disabled={idx === 0 || uploadingImage} onClick={() => handleFichaImageMove(idx, -1)} style={{ padding: "2px 6px", minWidth: 0 }}>←</button>
                        <button type="button" className="pxp-btn small" disabled={idx === fichaImages.length - 1 || uploadingImage} onClick={() => handleFichaImageMove(idx, 1)} style={{ padding: "2px 6px", minWidth: 0 }}>→</button>
                        <button type="button" className="pxp-btn small" disabled={uploadingImage} onClick={() => handleFichaImageRemove(idx)} style={{ padding: "2px 6px", minWidth: 0, color: "#dc2626", borderColor: "#fecaca" }}>✕</button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Información y métricas rápidas */}
          <div>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 6 }}>
              <span style={{ fontSize: 13, color: "#94a3b8", fontWeight: 600, textTransform: "uppercase", letterSpacing: "0.5px" }}>
                {fullProduct.sku}
              </span>
              <span className={`pxp-badge ${statusClass(fullProduct.status)}`}>
                {fullProduct.status}
              </span>
            </div>

            <h1 style={{ fontSize: 28, fontWeight: 800, color: "#0f172a", margin: "0 0 12px", letterSpacing: "-0.5px" }}>
              {fullProduct.name}
            </h1>
            <p style={{ color: "#64748b", lineHeight: 1.6, fontSize: 14, margin: "0 0 24px" }}>
              {fullProduct.description ||
                "Lleva tus habilidades al siguiente nivel con este producto."}
            </p>

            <div style={{ display: "grid", gridTemplateColumns: "repeat(4, 1fr)", gap: 12, marginBottom: 24 }}>
              <div style={{ background: "#f8fafc", padding: "14px 12px", borderRadius: 10, border: "1px solid #f1f5f9" }}>
                <div style={{ fontSize: 10, fontWeight: 700, color: "#94a3b8", textTransform: "uppercase" }}>Precio base</div>
                <div style={{ fontSize: 18, fontWeight: 800, color: "#0f172a", marginTop: 4 }}>{money(fullProduct.price)}</div>
              </div>
              <div style={{ background: "#f8fafc", padding: "14px 12px", borderRadius: 10, border: "1px solid #f1f5f9" }}>
                <div style={{ fontSize: 10, fontWeight: 700, color: "#94a3b8", textTransform: "uppercase" }}>Stock</div>
                <div style={{ fontSize: 18, fontWeight: 800, color: "#0f172a", marginTop: 4 }}>{fullProduct.stock}</div>
              </div>
              <div style={{ background: "#f8fafc", padding: "14px 12px", borderRadius: 10, border: "1px solid #f1f5f9" }}>
                <div style={{ fontSize: 10, fontWeight: 700, color: "#94a3b8", textTransform: "uppercase" }}>Condición</div>
                <div style={{ fontSize: 18, fontWeight: 800, color: "#059669", marginTop: 4 }}>Nuevo</div>
              </div>
              <div style={{ background: "#f8fafc", padding: "14px 12px", borderRadius: 10, border: "1px solid #f1f5f9" }}>
                <div style={{ fontSize: 10, fontWeight: 700, color: "#94a3b8", textTransform: "uppercase" }}>Costo</div>
                <div style={{ fontSize: 18, fontWeight: 800, color: "#0f172a", marginTop: 4 }}>—</div>
              </div>
            </div>

            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "12px 20px", fontSize: 13, color: "#64748b", marginBottom: 24 }}>
              <div>Tipo: <b style={{ color: "#1e293b" }}>{fullProduct.category}</b></div>
              <div>Marca: <b style={{ color: "#1e293b" }}>{fullProduct.brand || "—"}</b></div>
              <div>Ubicación: <b style={{ color: "#1e293b" }}>{fullProduct.location || "—"}</b></div>
              <div>Creado: <b style={{ color: "#1e293b" }}>18 set. 2026</b></div>
            </div>

            <div style={{ display: "flex", gap: 10 }}>
              <button className="pxp-btn primary" onClick={() => openEdit(fullProduct)} style={{ display: "inline-flex", alignItems: "center", gap: 6 }}>
                <Edit size={15} /> Editar
              </button>
              <button
                className="pxp-btn"
                style={{ color: "#e11d48", borderColor: "#fecdd3", display: "inline-flex", alignItems: "center", gap: 6 }}
                onClick={() => {
                  if (window.confirm(`¿Eliminar "${fullProduct.name}"?`)) {
                    setProducts(prev => prev.filter(x => x.id !== fullProduct.id));
                    setFullProduct(null);
                    showToast("Producto eliminado");
                  }
                }}
              >
                <Trash2 size={15} /> Eliminar
              </button>
            </div>
          </div>
        </div>

        {/* Tabs y contenido inferior */}
        <div style={{ maxWidth: 1240, margin: "40px auto 0", borderTop: "1px solid #e2e8f0", paddingTop: 20 }}>
          <div style={{ display: "flex", gap: 24, borderBottom: "1px solid #f1f5f9", paddingBottom: 12, marginBottom: 24 }}>
            <button style={{ background: "none", border: 0, fontWeight: 700, color: "#ea580c", borderBottom: "2px solid #ea580c", paddingBottom: 10, cursor: "pointer", fontSize: 14 }}>
              Información
            </button>
            <button style={{ background: "none", border: 0, fontWeight: 600, color: "#64748b", cursor: "pointer", fontSize: 14 }}>
              Precios
            </button>
            <button style={{ background: "none", border: 0, fontWeight: 600, color: "#64748b", cursor: "pointer", fontSize: 14 }}>
              Historial
            </button>
          </div>

          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 32 }}>
            <div>
              <h3 style={{ fontSize: 15, fontWeight: 700, color: "#1e293b", marginBottom: 6 }}>Variantes</h3>
              <p style={{ fontSize: 13, color: "#94a3b8", margin: 0 }}>Sin variantes</p>
              <h3 style={{ fontSize: 15, fontWeight: 700, color: "#1e293b", marginTop: 24, marginBottom: 6 }}>Liquidaciones</h3>
              <p style={{ fontSize: 13, color: "#94a3b8", margin: 0 }}>No está en ninguna liquidación</p>
            </div>
            <div>
              <h3 style={{ fontSize: 15, fontWeight: 700, color: "#1e293b", marginBottom: 6 }}>Paquetes</h3>
              <p style={{ fontSize: 13, color: "#94a3b8", margin: 0 }}>No está en ningún paquete</p>
            </div>
          </div>
        </div>

        {modal === "product" && (
          <ProductModal
            editing={editing}
            form={form}
            setForm={setForm}
            showAdvanced={showAdvanced}
            setShowAdvanced={setShowAdvanced}
            categories={categories}
            onClose={() => setModal("")}
            onSave={saveProduct}
          />
        )}

        {toast && <div className="pxp-toast">{toast}</div>}
      </WorkspaceShell>
    );
  }

  return (
    <WorkspaceShell capsule={false}>
      <ModuleHeader
        title="Productos"
        description={isLoadingProducts ? "Cargando inventario..." : `${products.length} productos en tu inventario.`}
        icon={<Boxes size={20} />}
        actions={
          <>
            <button type="button" className="btn" onClick={resetImport}>
              <FileSpreadsheet size={15} /> Importar
            </button>
            <button type="button" className="btn" onClick={handleExportCSV}>
              <Download size={15} /> Exportar
            </button>
            <button
              type="button"
              className="btn"
              onClick={handleNavigateCapture}
              title="Capturar y digitalizar producto con IA / Cámara"
            >
              <Camera size={15} /> Capturar
            </button>
            <button
              type="button"
              className="btn primary"
              onClick={openNew}
              title="Crear nuevo producto"
            >
              <Plus size={15} /> Nuevo producto
            </button>
          </>
        }
      />

      <section className="pxp-metrics">
        <MetricCard icon={<Boxes size={16} strokeWidth={1.75} />} label="Total de productos" value={isLoadingProducts ? "—" : products.length.toLocaleString("es-PE")} note={<><span className="w-1.5 h-1.5 rounded-full bg-[#0066ff] inline-block" /> {isLoadingProducts ? "Cargando..." : "Data en vivo"}</>} />
        <MetricCard icon={<CheckCircle2 size={16} strokeWidth={1.75} />} label="Con stock" value={isLoadingProducts ? "—" : products.filter(p => p.stock > 10).length.toLocaleString("es-PE")} note={isLoadingProducts ? "Cargando..." : `${Math.round(products.filter(p => p.stock > 0).length / Math.max(products.length, 1) * 100)}% del total`} />
        <MetricCard icon={<AlertTriangle size={16} strokeWidth={1.75} />} label="Stock bajo" value={isLoadingProducts ? "—" : products.filter(p => p.stock > 0 && p.stock <= 10).length.toLocaleString("es-PE")} note={isLoadingProducts ? "Cargando..." : `${Math.round(products.filter(p => p.stock > 0 && p.stock <= 10).length / Math.max(products.length, 1) * 100)}% del total`} />
        <MetricCard icon={<XCircle size={16} strokeWidth={1.75} />} label="Sin stock" value={isLoadingProducts ? "—" : products.filter(p => p.stock === 0).length.toLocaleString("es-PE")} note={isLoadingProducts ? "Cargando..." : `${Math.round(products.filter(p => p.stock === 0).length / Math.max(products.length, 1) * 100)}% del total`} />
        <MetricCard icon={<CircleDollarSign size={16} strokeWidth={1.75} />} label="Valor de inventario" value={isLoadingProducts ? "—" : money(inventoryValue)} note={isLoadingProducts ? "Cargando..." : `${filtered.length.toLocaleString("es-PE")} en vista`} />
      </section>

            <div className="pxp-toolbar">
              <div className="pxp-search"><Search size={15} style={{ color: "var(--muted)" }} /><input value={query} placeholder="Buscar por nombre, SKU o código..." onChange={e => { setQuery(e.target.value); setPage(1); }} /></div>
              
              {/* 2 Filtros Principales en la barra superior */}
              <div className="pxp-select-wrap" ref={openFilter === "category" ? filterMenuRef : null}>
                <button type="button" className="pxp-select" style={{ textAlign: "left", width: "100%" }} onClick={() => setOpenFilter(openFilter === "category" ? null : "category")}>
                  {category === "Todas" ? "Categoría: Todas" : category}
                </button>
                <ChevronDown size={14} className="pxp-select-chevron" />
                {openFilter === "category" && (
                  <div className="pxp-dmenu">
                    {["Todas", ...categories.filter(c => c !== "Todas")].map(opt => (
                      <button type="button" key={opt} className={`pxp-dmenu-item ${category === opt ? "sel" : ""}`} onClick={() => { setCategory(opt); setPage(1); setOpenFilter(null); }}>
                        <span className="pxp-dmenu-dot" /> <span>{opt === "Todas" ? "Categoría: Todas" : opt}</span>
                      </button>
                    ))}
                  </div>
                )}
              </div>

              <div className="pxp-select-wrap" ref={openFilter === "stock" ? filterMenuRef : null}>
                <button type="button" className="pxp-select" style={{ textAlign: "left", width: "100%" }} onClick={() => setOpenFilter(openFilter === "stock" ? null : "stock")}>
                  {stockFilter === "Todos" ? "Stock: Todos" : stockFilter}
                </button>
                <ChevronDown size={14} className="pxp-select-chevron" />
                {openFilter === "stock" && (
                  <div className="pxp-dmenu">
                    {[{ v: "Todos", l: "Stock: Todos" }, { v: "Con stock", l: "Con stock" }, { v: "Stock bajo", l: "Stock bajo" }, { v: "Sin stock", l: "Sin stock" }].map(o => (
                      <button type="button" key={o.v} className={`pxp-dmenu-item ${stockFilter === o.v ? "sel" : ""}`} onClick={() => { setStockFilter(o.v); setPage(1); setOpenFilter(null); }}>
                        <span className="pxp-dmenu-dot" /> <span>{o.l}</span>
                      </button>
                    ))}
                  </div>
                )}
              </div>
              
              {/* Botón Más filtros con Icono Lucide */}
              <button
                className={`pxp-btn ${showExtraFilters ? "dark" : ""}`}
                onClick={() => setShowExtraFilters(!showExtraFilters)}
                style={{ display: "inline-flex", alignItems: "center", gap: 6 }}
              >
                <Filter size={14} /> Más filtros
              </button>

              {/* Selector de Columnas / Mostrar otros datos (SOLO EN MODO TABLA) */}
              {view === "list" && (
                <div style={{ position: "relative" }} ref={columnPickerRef}>
                  <button
                    className={`pxp-btn ${showColumnPicker ? "dark" : ""}`}
                    onClick={() => setShowColumnPicker(!showColumnPicker)}
                    title="Mostrar u ocultar columnas de datos"
                    style={{ display: "inline-flex", alignItems: "center", gap: 6 }}
                  >
                    <SlidersHorizontal size={14} /> Columnas
                  </button>
                  {showColumnPicker && (
                    <div style={{ position: "absolute", right: 0, top: "calc(100% + 8px)", width: 220, background: "#fff", border: "1px solid var(--line)", borderRadius: 10, padding: 10, zIndex: 40, boxShadow: "0 12px 35px #182c4a20" }}>
                      <div style={{ fontSize: 11, fontWeight: 700, color: "#111b2d", paddingBottom: 6, marginBottom: 6, borderBottom: "1px solid var(--line)", textTransform: "uppercase" }}>
                        Datos / Columnas visibles
                      </div>
                      {AVAILABLE_COLUMNS.map(col => {
                        const isChecked = visibleColumns.includes(col.key);
                        return (
                          <button
                            key={col.key}
                            onClick={() => toggleColumn(col.key)}
                            style={{ display: "flex", width: "100%", justifyContent: "space-between", alignItems: "center", padding: "6px 8px", border: 0, background: "transparent", borderRadius: 6, cursor: "pointer", fontSize: 12, color: isChecked ? "#111b2d" : "#71809e", fontWeight: isChecked ? 600 : 400, textAlign: "left" }}
                            onMouseEnter={e => e.currentTarget.style.background = "#f0f4f8"}
                            onMouseLeave={e => e.currentTarget.style.background = "transparent"}
                          >
                            <span>{col.label}</span>
                            <span style={{ width: 16, height: 16, borderRadius: 4, border: isChecked ? "1px solid #2165ed" : "1px solid #c7d2e2", background: isChecked ? "#2165ed" : "#fff", color: "#fff", display: "grid", placeItems: "center", fontSize: 10, fontWeight: 700 }}>
                              {isChecked ? "✓" : ""}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  )}
                </div>
              )}

              {/* Selector de densidad de columnas (SOLO EN MODO TARJETAS / GRID) */}
              {view === "grid" && (
                <div
                  style={{
                    display: "inline-flex",
                    alignItems: "center",
                    height: 38,
                    background: "#fff",
                    border: "1px solid #e2e8f0",
                    borderRadius: 8,
                    padding: "3px 4px",
                    gap: 2
                  }}
                >
                  {[3, 4, 5, 6].map(cols => (
                    <button
                      key={cols}
                      type="button"
                      onClick={() => setGridCols(cols)}
                      style={{
                        height: 30,
                        minWidth: 30,
                        padding: "0 8px",
                        borderRadius: 6,
                        border: 0,
                        fontSize: 12,
                        fontWeight: 700,
                        cursor: "pointer",
                        background: gridCols === cols ? "#0f172a" : "transparent",
                        color: gridCols === cols ? "#ffffff" : "#64748b",
                        transition: "all .15s ease"
                      }}
                      title={`Ver en cuadrícula de ${cols} columnas`}
                    >
                      {cols}
                    </button>
                  ))}
                </div>
              )}

              <div className="pxp-view-toggle">
                <button className={`pxp-icon-btn ${view === "list" ? "selected" : ""}`} onClick={() => setView("list")} title="Vista de lista"><List size={16} /></button>
                <button className={`pxp-icon-btn ${view === "grid" ? "selected" : ""}`} onClick={() => setView("grid")} title="Vista de tarjetas"><Grid3X3 size={16} /></button>
              </div>
            </div>

            {/* Panel Desplegable de Filtros Adicionales */}
            {showExtraFilters && (
              <div style={{ background: "#fff", border: "1px solid var(--line)", borderRadius: "11px", padding: "16px 20px", marginBottom: "12px", boxShadow: "0 4px 14px rgba(0,0,0,0.03)" }}>
                <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(180px, 1fr))", gap: "16px" }}>
                  <div>
                    <label style={{ display: "block", fontSize: "11px", fontWeight: 700, color: "#53627d", marginBottom: "6px", textTransform: "uppercase", letterSpacing: "0.5px" }}>Estado Comercial</label>
                    <div className="pxp-select-wrap" style={{ width: "100%" }} ref={openFilter === "status" ? filterMenuRef : null}>
                      <button type="button" className="pxp-select" style={{ width: "100%", maxWidth: "100%", textAlign: "left" }} onClick={() => setOpenFilter(openFilter === "status" ? null : "status")}>
                        {commercialStatus}
                      </button>
                      <ChevronDown size={14} className="pxp-select-chevron" />
                      {openFilter === "status" && (
                        <div className="pxp-dmenu">
                          {["Todos", "Disponible", "Stock bajo", "Sin stock", "Reservado", "Agotado"].map(opt => (
                            <button type="button" key={opt} className={`pxp-dmenu-item ${commercialStatus === opt ? "sel" : ""}`} onClick={() => { setCommercialStatus(opt); setPage(1); setOpenFilter(null); }}>
                              <span className="pxp-dmenu-dot" /> <span>{opt}</span>
                            </button>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>
                  <div>
                    <label style={{ display: "block", fontSize: "11px", fontWeight: 700, color: "#53627d", marginBottom: "6px", textTransform: "uppercase", letterSpacing: "0.5px" }}>Marca</label>
                    <input style={{ width: "100%", height: 38, border: "1px solid var(--line)", borderRadius: 8, padding: "0 12px", fontSize: 13, color: "var(--ink)", background: "#fff" }} placeholder="Buscar marca..." value={brandFilter} onChange={e => { setBrandFilter(e.target.value); setPage(1); }} />
                  </div>
                  <div>
                    <label style={{ display: "block", fontSize: "11px", fontWeight: 700, color: "#53627d", marginBottom: "6px", textTransform: "uppercase", letterSpacing: "0.5px" }}>Precio</label>
                    <div style={{ display: "flex", gap: "8px", alignItems: "center" }}>
                      <input type="number" placeholder="Min" style={{ width: "100%", height: 38, border: "1px solid var(--line)", borderRadius: 8, padding: "0 8px", fontSize: 13, background: "#fff" }} value={minPrice} onChange={e => { setMinPrice(e.target.value); setPage(1); }} />
                      <span style={{ color: "var(--muted)" }}>—</span>
                      <input type="number" placeholder="Max" style={{ width: "100%", height: 38, border: "1px solid var(--line)", borderRadius: 8, padding: "0 8px", fontSize: 13, background: "#fff" }} value={maxPrice} onChange={e => { setMaxPrice(e.target.value); setPage(1); }} />
                    </div>
                  </div>
                  <div>
                    <label style={{ display: "block", fontSize: "11px", fontWeight: 700, color: "#53627d", marginBottom: "6px", textTransform: "uppercase", letterSpacing: "0.5px" }}>Almacén / Ubicación</label>
                    <div className="pxp-select-wrap" style={{ width: "100%" }} ref={openFilter === "location" ? filterMenuRef : null}>
                      <button type="button" className="pxp-select" style={{ width: "100%", maxWidth: "100%", textAlign: "left" }} onClick={() => setOpenFilter(openFilter === "location" ? null : "location")}>
                         {locationFilter === "Todos" ? "Todos los almacenes" : locations.find(location => location.id === locationFilter)?.name || "Ubicación"}
                      </button>
                      <ChevronDown size={14} className="pxp-select-chevron" />
                      {openFilter === "location" && (
                        <div className="pxp-dmenu">
                           {[{ v: "Todos", l: "Todos los almacenes" }, ...locations.map(location => ({ v: location.id, l: location.name }))].map(o => (
                            <button type="button" key={o.v} className={`pxp-dmenu-item ${locationFilter === o.v ? "sel" : ""}`} onClick={() => { setLocationFilter(o.v); setPage(1); setOpenFilter(null); }}>
                              <span className="pxp-dmenu-dot" /> <span>{o.l}</span>
                            </button>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>
                </div>
                <div style={{ display: "flex", justifyContent: "flex-end", gap: "10px", marginTop: "14px", paddingTop: "12px", borderTop: "1px solid var(--line)" }}>
                  <button className="pxp-btn small" onClick={() => { setCommercialStatus("Todos"); setBrandFilter(""); setMinPrice(""); setMaxPrice(""); setLocationFilter("Todos"); setShowExtraFilters(false); }}>
                    Cancelar / Limpiar
                  </button>
                  <button className="pxp-btn small" style={{ background: "#0066ff", borderColor: "#0066ff", color: "#fff", fontWeight: 700 }} onClick={() => setShowExtraFilters(false)}>
                    Aplicar filtros
                  </button>
                </div>
              </div>
            )}

            <section className="pxp-table-wrap">
              {selected.length > 0 && (
                <div
                  style={{
                    padding: "9px 16px",
                    background: "#f8fafc",
                    borderBottom: "1px solid #e2e8f0",
                    display: "flex",
                    alignItems: "center",
                    gap: 12,
                    color: "#0f172a",
                    fontSize: 13
                  }}
                >
                  <span style={{ fontWeight: 700, color: "#0f172a" }}>
                    {selected.length} {selected.length === 1 ? "seleccionado" : "seleccionados"}
                  </span>
                  <div style={{ position: "relative" }} ref={bulkMenuRef}>
                    <button
                      type="button"
                      className="pxp-btn small"
                      onClick={() => setShowBulkMenu(!showBulkMenu)}
                      style={{
                        display: "inline-flex",
                        alignItems: "center",
                        gap: 6,
                        background: "#fff",
                        borderColor: "#cbd5e1",
                        fontWeight: 650,
                        color: "#0f172a"
                      }}
                    >
                      Acciones masivas <ChevronDown size={13} />
                    </button>

                    {showBulkMenu && (
                      <div
                        style={{
                          position: "absolute",
                          left: 0,
                          top: "calc(100% + 6px)",
                          width: 230,
                          background: "#fff",
                          border: "1px solid var(--line)",
                          borderRadius: 10,
                          padding: 6,
                          zIndex: 50,
                          boxShadow: "0 12px 35px rgba(15,23,42,0.15)"
                        }}
                      >
                        <div style={{ fontSize: 10.5, fontWeight: 700, color: "#64748b", padding: "6px 8px 4px", textTransform: "uppercase", letterSpacing: "0.5px" }}>
                          Estado Comercial
                        </div>
                        <button
                          className="pxp-bulk-menu-item"
                          onClick={() => handleBulkStatusChange("Disponible")}
                        >
                          <span style={{ width: 8, height: 8, borderRadius: "50%", background: "#16a34a" }} />
                          Marcar como Disponible
                        </button>
                        <button
                          className="pxp-bulk-menu-item"
                          onClick={() => handleBulkStatusChange("Stock bajo")}
                        >
                          <span style={{ width: 8, height: 8, borderRadius: "50%", background: "#d97706" }} />
                          Marcar como Stock bajo
                        </button>
                        <button
                          className="pxp-bulk-menu-item"
                          onClick={() => handleBulkStatusChange("Sin stock")}
                        >
                          <span style={{ width: 8, height: 8, borderRadius: "50%", background: "#94a3b8" }} />
                          Marcar como Sin stock
                        </button>
                        
                        <div style={{ height: 1, background: "#f1f5f9", margin: "4px 0" }} />
                        
                        <button
                          className="pxp-bulk-menu-item"
                          onClick={handleBulkDuplicate}
                        >
                          <Copy size={13} /> Duplicar seleccionados
                        </button>
                        <button
                          className="pxp-bulk-menu-item"
                          onClick={handleBulkExportCSV}
                        >
                          <Download size={13} /> Exportar selección (CSV)
                        </button>
                        
                        <div style={{ height: 1, background: "#f1f5f9", margin: "4px 0" }} />
                        
                        <button
                          className="pxp-bulk-menu-item danger"
                          onClick={handleBulkDelete}
                        >
                          <Trash2 size={13} /> Eliminar seleccionados
                        </button>
                      </div>
                    )}
                  </div>
                  <button
                    type="button"
                    className="pxp-link"
                    onClick={() => setSelected([])}
                    style={{
                      background: "transparent",
                      border: 0,
                      color: "#64748b",
                      fontSize: 12.5,
                      fontWeight: 600,
                      cursor: "pointer",
                      textDecoration: "underline"
                    }}
                  >
                    Limpiar selección
                  </button>
                </div>
              )}
              {view === "list" ? <div className="pxp-table-scroll"><table className="pxp-table">
                <thead><tr>
                  <th><input className="pxp-check" type="checkbox" checked={pageRows.length > 0 && pageRows.every(p => selected.includes(p.id))} onChange={e => selectAll(e.target.checked)} /></th>
                  {visibleColumns.includes("product") && <th>Producto ↕</th>}
                  {visibleColumns.includes("sku") && <th>SKU ↕</th>}
                  {visibleColumns.includes("barcode") && <th>Cód. Barras</th>}
                  {visibleColumns.includes("category") && <th>Categoría</th>}
                  {visibleColumns.includes("stock") && <th>Stock ↕</th>}
                  {visibleColumns.includes("price") && <th>Precio base</th>}
                  {visibleColumns.includes("wholesale") && <th>Precio mayorista</th>}
                  {visibleColumns.includes("status") && <th>Estado</th>}
                  {visibleColumns.includes("location") && <th>Ubicación principal</th>}
                  <th style={{ textAlign: "right" }}>Acciones</th>
                </tr></thead>
                <tbody>
                  {isLoadingProducts ? Array.from({ length: 6 }, (_, index) => (
                    <tr key={`loading-${index}`} aria-busy="true">
                      <td colSpan={visibleColumns.length + 2}>
                        <div style={{ height: 22, borderRadius: 6, background: "#f1f5f9", animation: "pulse 1.5s ease-in-out infinite" }} />
                      </td>
                    </tr>
                  )) : pageRows.map(p => <tr key={p.id}>
                    <td><input className="pxp-check" type="checkbox" checked={selected.includes(p.id)} onChange={() => toggleSelected(p.id)} /></td>
                    {visibleColumns.includes("product") && <td onClick={() => openFicha(p)} style={{ cursor: "pointer" }}><div className="pxp-product-cell"><ProductThumb id={p.id} category={p.category} name={p.name} /><div><div className="pxp-product-name">{p.name}</div>{p.detail && <div className="pxp-product-sub">{p.detail}</div>}</div></div></td>}
                    {visibleColumns.includes("sku") && <td>{p.sku}</td>}
                    {visibleColumns.includes("barcode") && <td>{p.barcode || "—"}</td>}
                    {visibleColumns.includes("category") && <td>{p.category}</td>}
                    {visibleColumns.includes("stock") && <td><span className={`pxp-stock ${statusClass(p.status)}`}>{p.stock} un.</span></td>}
                    {visibleColumns.includes("price") && <td>{money(p.price)}</td>}
                    {visibleColumns.includes("wholesale") && <td>{money(p.wholesale || p.price)}</td>}
                    {visibleColumns.includes("status") && <td><span className={`pxp-badge ${statusClass(p.status)}`}>{p.status}</span></td>}
                    {visibleColumns.includes("location") && <td>{p.location}</td>}
                    <td><div className="pxp-actions" ref={menuId === p.id ? actionsMenuRef : null}><button className="pxp-icon-btn" title="Editar" onClick={() => openEdit(p)}>✎</button><button className={`pxp-icon-btn ${menuId === p.id ? "selected" : ""}`} title="Más acciones" onClick={(e) => {
                      if (menuId === p.id) { setMenuId(null); return; }
                      const rect = e.currentTarget.getBoundingClientRect();
                      const menuWidth = 190;
                      const menuHeight = 260;
                      const openUp = window.innerHeight - rect.bottom < menuHeight + 12;
                      const top = openUp ? Math.max(8, rect.top - menuHeight - 6) : rect.bottom + 6;
                      const left = Math.max(8, Math.min(rect.right - menuWidth, window.innerWidth - menuWidth - 8));
                      setMenuPos({ top, left });
                      setMenuId(p.id);
                    }}>···</button>
                    </div></td>
                  </tr>)}
                  {!isLoadingProducts && pageRows.length === 0 && <tr><td colSpan={visibleColumns.length + 2}><div className="pxp-empty">No se encontraron productos con esos filtros.</div></td></tr>}
                </tbody>
              </table></div> : (
                <div
                  className="pxp-grid"
                  style={{
                    gridTemplateColumns: `repeat(${gridCols}, minmax(0, 1fr))`
                  }}
                >
                  {pageRows.map(p => {
                    const isSelected = selected.includes(p.id);
                    return (
                      <article className="pxp-product-card" key={p.id} onClick={() => openFicha(p)} style={{ cursor: "pointer" }}>
                        <div className="pxp-card-media">
                          <img
                            src={getProductStockImage(p)}
                            alt={p.name}
                            className="pxp-card-img"
                            loading="lazy"
                            onError={e => {
                              e.currentTarget.onerror = null;
                              e.currentTarget.src = STOCK_IMAGES.default;
                            }}
                          />
                          <div className="pxp-card-floating-bar" onClick={e => e.stopPropagation()}>
                            <button
                              type="button"
                              className={`pxp-card-select-btn ${isSelected ? "selected" : ""}`}
                              onClick={() => toggleSelected(p.id)}
                              title={isSelected ? "Deseleccionar" : "Seleccionar"}
                            >
                              {isSelected && <Check size={14} strokeWidth={2.5} />}
                            </button>
                          </div>
                        </div>

                        <div className="pxp-card-body">
                          <div className="pxp-card-meta">{p.sku} · {p.category}</div>
                          <div className="pxp-card-name" title={p.name}>{p.name}</div>
                          
                          {/* Estado comercial minimalista entre título y precio */}
                          <div className="pxp-card-status-line">
                            <span className={`pxp-status-dot ${statusClass(p.status)}`} />
                            <span className="pxp-status-text">{p.status}</span>
                          </div>

                          <div className="pxp-card-bottom">
                            <div>
                              <span className="pxp-card-price">{money(p.price)}</span>
                            </div>
                            <div className="pxp-card-stock-pill">
                              <span>{p.stock} {p.unit || "un."}</span>
                            </div>
                          </div>
                          <div className="pxp-card-actions" onClick={e => e.stopPropagation()}>
                            <button className="pxp-btn small" onClick={() => { setDetailProduct(p); setDetailTab("Resumen"); }}>Ver detalle</button>
                            <button className="pxp-btn small" onClick={() => openEdit(p)}>Editar</button>
                          </div>
                        </div>
                      </article>
                    );
                  })}
                  {pageRows.length === 0 && <div className="pxp-empty">No se encontraron productos.</div>}
                </div>
              )}
              <div className="pxp-table-footer"><span>Mostrando {filtered.length ? (page - 1) * pageSize + 1 : 0} a {Math.min(page * pageSize, filtered.length)} de {filtered.length.toLocaleString("es-PE")} productos</span><div className="pxp-footer-spacer" /><span>Filas por página</span><select className="pxp-select" style={{ height: 34, minWidth: 68 }} value={pageSize} onChange={e => { setPageSize(Number(e.target.value)); setPage(1); }}><option value={10}>10</option><option value={20}>20</option><option value={50}>50</option></select><div className="pxp-pagination"><button disabled={page <= 1} onClick={() => setPage(p => Math.max(1, p - 1))}>‹</button>{Array.from({ length: Math.min(pages, 5) }, (_, i) => { const n = i + 1; return <button key={n} className={page === n ? "active" : ""} onClick={() => setPage(n)}>{n}</button>; })}<button disabled={page >= pages} onClick={() => setPage(p => Math.min(pages, p + 1))}>›</button></div></div>
            </section>

      {detailProduct && (
        <>
          <div className="pxp-overlay" onClick={() => setDetailProduct(null)} />
          <aside className="pxp-detail">
            <button className="pxp-icon-btn pxp-detail-close" onClick={() => setDetailProduct(null)} title="Cerrar panel">×</button>
            <div className="pxp-detail-head">
              <div className="pxp-detail-product">
                <div className="pxp-detail-art">
                  <ProductThumb id={detailProduct.id} category={detailProduct.category} name={detailProduct.name} size={60} />
                </div>
                <div style={{ flex: 1, minWidth: 0 }}>
                  <h2 className="pxp-detail-title" style={{ margin: 0, fontSize: 20, fontWeight: 800, color: "#0f172a" }}>{detailProduct.name}</h2>
                  <div style={{ display: "flex", alignItems: "center", gap: 8, marginTop: 5, flexWrap: "wrap" }}>
                    <span className={`pxp-badge ${statusClass(detailProduct.status)}`} style={{ fontSize: 12 }}>
                      {detailProduct.status}
                    </span>
                    <span style={{ color: "#64748b", fontSize: 13, fontWeight: 500 }}>
                      · {detailProduct.category}
                    </span>
                    {detailProduct.brand && detailProduct.brand !== "—" && (
                      <span style={{ color: "#64748b", fontSize: 13, fontWeight: 500 }}>
                        · {detailProduct.brand}
                      </span>
                    )}
                  </div>
                </div>
              </div>
              <div style={{ display: "flex", gap: 10, marginTop: 16, flexWrap: "wrap" }}>
                <button
                  className="pxp-btn small"
                  style={{ background: "#0066ff", borderColor: "#0066ff", color: "#fff" }}
                  onClick={() => openEdit(detailProduct)}
                >
                  ✎ Editar producto
                </button>
                <button
                  className="pxp-btn small"
                  onClick={() => {
                    setEditing(detailProduct);
                    setForm({
                      name: detailProduct.name,
                      sku: detailProduct.sku,
                      category: detailProduct.category,
                      stock: detailProduct.stock,
                      price: detailProduct.price,
                      location: detailProduct.location,
                      description: detailProduct.description || ""
                    });
                    setModal("stock");
                  }}
                >
                  ▤ Ajustar stock
                </button>
              </div>
              <div className="pxp-detail-grid" style={{ marginTop: 16 }}>
                <div className="pxp-detail-box" style={{ padding: "12px 14px" }}>
                  <div className="pxp-kv"><span>SKU</span><b>{detailProduct.sku}</b></div>
                  <div className="pxp-kv"><span>Código de barras</span><b>{detailProduct.barcode || "—"}</b></div>
                </div>
                <div className="pxp-detail-box" style={{ padding: "12px 14px" }}>
                  <div className="pxp-kv"><span>Precio de venta</span><b>{money(detailProduct.salePrice ?? detailProduct.price)}</b></div>
                  <div className="pxp-kv"><span>Stock total</span><b className={`pxp-stock ${statusClass(detailProduct.status)}`}>{detailProduct.stock} un.</b></div>
                </div>
              </div>
            </div>

            <div className="pxp-detail-tabs">
              {["Resumen", "Inventario", "Precios", "Movimientos", "Proveedores", "Ventas"].map(t => (
                <button key={t} className={detailTab === t ? "active" : ""} onClick={() => setDetailTab(t)}>
                  {t}
                </button>
              ))}
            </div>

            <div className="pxp-detail-content">
              {detailTab === "Resumen" && (
                <div className="pxp-detail-grid">
                  {/* Ficha Técnica */}
                  <div className="pxp-detail-box">
                    <h3>▤ Ficha técnica</h3>
                    {[
                      ["Categoría", detailProduct.category],
                      ["Marca", detailProduct.brand || "—"],
                      ["Presentación", detailProduct.presentation ? (detailProduct.presentation.length > 2 && detailProduct.presentation === detailProduct.presentation.toUpperCase() ? detailProduct.presentation.charAt(0).toUpperCase() + detailProduct.presentation.slice(1).toLowerCase() : detailProduct.presentation) : "—"],
                      ["Unidad de medida", detailProduct.unit ? (detailProduct.unit.length > 2 && detailProduct.unit === detailProduct.unit.toUpperCase() ? detailProduct.unit.charAt(0).toUpperCase() + detailProduct.unit.slice(1).toLowerCase() : detailProduct.unit) : "un."],
                      ["Condición Qaway", `${detailProduct.condition || 10}/10`],
                      ["Estado actual", detailProduct.status]
                    ].map(([k, v]) => (
                      <div className="pxp-kv" key={k}>
                        <span>{k}</span>
                        <b>{v}</b>
                      </div>
                    ))}
                  </div>

                  {/* Disponibilidad y Valor */}
                  <div className="pxp-detail-box">
                    <h3>▣ Disponibilidad y valor</h3>
                    {[
                      ["Stock global disponible", `${detailProduct.stock} un.`],
                      ["Valorización en inventario", money(detailProduct.stock * detailProduct.price)],
                      ["Ubicación principal", detailProduct.location || "Almacén Principal"],
                      ["Precio de venta regular", money(detailProduct.salePrice ?? detailProduct.price)],
                      ["Régimen tributario", "IGV (18% Gravado)"]
                    ].map(([k, v]) => (
                      <div className="pxp-kv" key={k}>
                        <span>{k}</span>
                        <b style={{ color: k.includes("Stock") ? "#059669" : "#0f172a" }}>{v}</b>
                      </div>
                    ))}
                  </div>

                  {/* Descripción oficial (único lugar) */}
                  <div className="pxp-detail-box full">
                    <h3>▣ Descripción oficial del producto</h3>
                    <p style={{ color: "#334155", fontSize: 13.5, lineHeight: 1.7, margin: 0 }}>
                      {detailProduct.description || "Sin descripción registrada para este producto."}
                    </p>
                  </div>
                </div>
              )}

              {detailTab === "Inventario" && (
                <div className="pxp-detail-box">
                  <h3>▣ Stock detallado por sede / almacén</h3>
                  <table className="pxp-detail-table">
                    <thead>
                      <tr>
                        <th>Almacén / Tienda</th>
                        <th style={{ textAlign: "right" }}>Stock disponible</th>
                        <th style={{ textAlign: "right" }}>Alerta mínima</th>
                      </tr>
                    </thead>
                    <tbody>
                      {(detailProduct.warehouse || [{ name: detailProduct.location || "Almacén Principal", stock: detailProduct.stock, min: 0 }]).map(w => (
                        <tr key={w.name}>
                          <td style={{ fontWeight: 600 }}>{w.name}</td>
                          <td style={{ textAlign: "right", color: w.stock > 0 ? "#059669" : "#71717a", fontWeight: 700 }}>{w.stock} un.</td>
                          <td style={{ textAlign: "right", color: "#64748b" }}>{w.min ?? "—"}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginTop: 16 }}>
                    <div style={{ fontSize: 13, color: "#64748b" }}>
                      Total consolidado: <b style={{ color: "#059669" }}>{detailProduct.stock} unidades</b>
                    </div>
                    <button
                      className="pxp-btn small"
                      style={{ background: "#0066ff", borderColor: "#0066ff", color: "#fff" }}
                      onClick={() => {
                        setEditing(detailProduct);
                        setForm({
                          name: detailProduct.name,
                          sku: detailProduct.sku,
                          category: detailProduct.category,
                          stock: detailProduct.stock,
                          price: detailProduct.price,
                          location: detailProduct.location,
                          description: detailProduct.description || ""
                        });
                        setModal("stock");
                      }}
                    >
                      ▤ Ajustar stock
                    </button>
                  </div>
                </div>
              )}

              {detailTab === "Precios" && (
                <div className="pxp-detail-box">
                  <h3>▣ Matriz comercial y listas de precios</h3>
                  {[
                    ["Precio de venta final (PVP)", money(detailProduct.salePrice ?? detailProduct.price)],
                    ["Precio base / lista neto", money(detailProduct.price)],
                    ["Precio mayorista (volumen)", money(detailProduct.wholesale ?? detailProduct.price)],
                    ["Precio mínimo permitido (piso)", money(detailProduct.minPrice ?? detailProduct.price)],
                    ["Costo referencial de compra", money(detailProduct.cost ?? (detailProduct.price * 0.5))],
                    ["Moneda de operación", "PEN (S/)"],
                    ["Régimen tributario", "IGV 18% Gravado"]
                  ].map(([k, v]) => (
                    <div className="pxp-kv" key={k}>
                      <span>{k}</span>
                      <b>{v}</b>
                    </div>
                  ))}
                </div>
              )}

              {detailTab === "Movimientos" && (
                <div className="pxp-detail-box">
                  <h3>⇄ Historial y Kardex de movimientos</h3>
                  <div style={{ padding: "20px 0", textAlign: "center", color: "#64748b" }}>
                    <p style={{ margin: "0 0 6px", fontWeight: 600, color: "#1e293b" }}>Registro de entradas y salidas</p>
                    <p style={{ margin: 0, fontSize: 13 }}>Se generarán automáticamente al emitir ventas, registrar compras o realizar ajustes de inventario.</p>
                  </div>
                </div>
              )}

              {detailTab === "Proveedores" && (
                <div className="pxp-detail-box">
                  <h3>🏢 Proveedores y Abastecimiento</h3>
                  <div style={{ padding: "20px 0", textAlign: "center", color: "#64748b" }}>
                    <p style={{ margin: "0 0 6px", fontWeight: 600, color: "#1e293b" }}>Sin proveedor principal vinculado</p>
                    <p style={{ margin: 0, fontSize: 13 }}>Puedes asignar proveedores de origen desde el módulo de Compras y Proveedores.</p>
                  </div>
                </div>
              )}

              {detailTab === "Ventas" && (
                <div className="pxp-detail-box">
                  <h3>🛒 Historial de Ventas y Salidas</h3>
                  <div style={{ padding: "20px 0", textAlign: "center", color: "#64748b" }}>
                    <p style={{ margin: "0 0 6px", fontWeight: 600, color: "#1e293b" }}>Sin ventas registradas</p>
                    <p style={{ margin: 0, fontSize: 13 }}>Las órdenes y boletas/facturas generadas en el POS se listarán aquí en tiempo real.</p>
                  </div>
                </div>
              )}
            </div>
          </aside>
        </>
      )}



      {menuId && (() => {
        const menuProduct = pageRows.find(x => x.id === menuId) || products.find(x => x.id === menuId);
        if (!menuProduct) return null;
        const p = menuProduct;
        return createPortal(
          <div
            ref={actionMenuPortalRef}
            className="pxp-action-menu"
            style={{ position: "fixed", top: menuPos.top, left: menuPos.left, right: "auto", bottom: "auto", zIndex: 10000 }}
          >
            <button onClick={() => { setDetailProduct(p); setDetailTab("Resumen"); setMenuId(null); }}>◉　Ver detalle</button>
            <button onClick={() => openFicha(p)}>▧　Abrir ficha</button>
            <button onClick={() => openEdit(p)}>✎　Editar producto</button>
            <button onClick={() => { setProducts(prev => [{ ...p, id: Date.now(), name: `${p.name} (copia)`, sku: `${p.sku}-COPY` }, ...prev]); setMenuId(null); showToast("Producto duplicado"); }}>▣　Duplicar</button>
            <button onClick={() => { setEditing(p); setForm({ name: p.name, sku: p.sku, category: p.category, stock: p.stock, price: p.price, location: p.location, description: p.description || "" }); setModal("stock"); setMenuId(null); }}>▤　Ajustar stock</button>
            <button className="danger" onClick={() => { if (window.confirm(`¿Eliminar "${p.name}"?`)) { setProducts(prev => prev.filter(x => x.id !== p.id)); setMenuId(null); showToast("Producto eliminado"); } }}>▤　Eliminar</button>
          </div>,
          document.body
        );
      })()}

      {modal === "import" && (
        <ProductImport
          onClose={() => setModal("")}
          onImported={handleImported}
        />
      )}

      {modal === "product" && (
        <ProductModal
          editing={editing}
          form={form}
          categories={categories}
          onClose={() => setModal("")}
          onSave={saveProduct}
        />
      )}

      {modal === "stock" && <div className="pxp-overlay" onClick={() => setModal("")}><section className="pxp-modal" style={{ maxWidth: 480 }} onClick={e => e.stopPropagation()}><div className="pxp-modal-head"><div className="pxp-heading-icon"><Boxes size={20} strokeWidth={1.8} /></div><div><h2>Ajustar stock</h2><p>{editing?.name}</p></div><button className="pxp-icon-btn close" onClick={() => setModal("")}>×</button></div><div className="pxp-modal-body"><div className="pxp-field"><label>Stock actual</label><input value={`${editing?.stock ?? 0} unidades`} readOnly /></div><div className="pxp-field"><label>Nuevo stock</label><input type="number" min="0" value={form.stock} onChange={e => setForm({ ...form, stock: e.target.value })} /></div><div className="pxp-field"><label>Motivo del ajuste</label><select defaultValue="Conteo físico"><option>Conteo físico</option><option>Corrección de inventario</option><option>Merma o pérdida</option><option>Otro</option></select></div></div><div className="pxp-modal-foot"><button className="pxp-btn" onClick={() => setModal("")}>Cancelar</button><button className="pxp-btn primary" onClick={() => { const stock = Math.max(0, Number(form.stock) || 0); setProducts(prev => prev.map(p => p.id === editing.id ? { ...p, stock, status: stock === 0 ? "Sin stock" : stock <= 10 ? "Stock bajo" : "Disponible" } : p)); if (detailProduct?.id === editing.id) setDetailProduct(prev => ({ ...prev, stock, status: stock === 0 ? "Sin stock" : stock <= 10 ? "Stock bajo" : "Disponible" })); setModal(""); showToast("Stock actualizado"); }}>Guardar ajuste</button></div></section></div>}

      {toast && <div className="pxp-toast">{toast}</div>}
    </WorkspaceShell>
  );
}
