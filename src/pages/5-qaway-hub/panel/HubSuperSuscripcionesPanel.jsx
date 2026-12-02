import React, { useMemo, useState, useEffect, useRef } from "react";
import {
  Building2,
  CalendarClock,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  CircleDollarSign,
  Clock3,
  Ellipsis,
  Filter,
  HelpCircle,
  Lightbulb,
  Search,
  XCircle,
  X,
  AlertCircle,
  CreditCard,
  ArrowUpRight,
  ArrowDownRight,
  ChevronDown,
  Loader2,
  KeyRound,
  Copy,
  Check,
  Plus,
} from "lucide-react";
import { supabase } from "@/config/supabase";
import { invalidarCacheAcceso } from "@/router/sessionCache";
import { useDismissOnEscapeOrOutside } from "../hooks/useDismissOnEscapeOrOutside";
import NewTenantModal, { resolvePrimaryAppRoute } from "../components/NewTenantModal";

/**
 * Qaway Lab — Super Admin
 * Módulo: Suscripciones
 *
 * Componente independiente para acoplar al panel existente.
 * Requiere:
 *   npm i lucide-react
 *
 * No depende de una librería de gráficos:
 * el donut se construye con CSS/conic-gradient.
 *
 * Para producción:
 * reemplaza `demoSubscriptions` por datos de Supabase/API.
 */

const planMeta = {
  Premium: { color: "#ff4b0b", text: "text-orange-600", bg: "bg-orange-50" },
  Intermedio: { color: "#3b82f6", text: "text-blue-600", bg: "bg-blue-50" },
  Básico: { color: "#eab308", text: "text-yellow-600", bg: "bg-yellow-50" },
  "Sin plan": { color: "#a8a29e", text: "text-stone-500", bg: "bg-stone-100" },
  Otro: { color: "#a8a29e", text: "text-stone-500", bg: "bg-stone-100" },
};

const statusMeta = {
  Activa: {
    dot: "bg-emerald-500",
    text: "text-emerald-600",
  },
  Pendiente: {
    dot: "bg-amber-500",
    text: "text-amber-600",
  },
  "En prueba": {
    dot: "bg-blue-400",
    text: "text-blue-600",
  },
  Vencida: {
    dot: "bg-red-500",
    text: "text-red-600",
  },
};

const APP_STATUS_LABEL = {
  active: "Activa",
  trialing: "En prueba",
  pending: "Pendiente",
  suspended: "Suspendida",
  cancelled: "Cancelada",
  expired: "Vencida",
};

// La BD solo acepta "basico", "intermedio" y "premium" (sin tildes).
// La UI usa etiquetas como "Básico", por eso se normaliza antes de escribir.
const PLAN_DB_VALUES = {
  basico: "basico",
  básico: "basico",
  intermedio: "intermedio",
  premium: "premium",
};

function normalizePlanValue(value, fallback = "basico") {
  const key = String(value || "").trim().toLowerCase();
  return PLAN_DB_VALUES[key] || fallback;
}

function Logo({ subscription }) {
  return (
    <div
      className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-[11px] font-extrabold ${subscription.logoClass}`}
    >
      {subscription.initials}
    </div>
  );
}

function PlanBadge({ plan }) {
  const meta = planMeta[plan] || planMeta.Otro;

  return (
    <span
      className={`inline-flex rounded-full px-2.5 py-1 text-[11px] font-bold ${meta.bg} ${meta.text}`}
    >
      {plan}
    </span>
  );
}

function StatusBadge({ status }) {
  const meta = statusMeta[status] || statusMeta.Activa;

  return (
    <span className={`inline-flex items-center gap-1.5 text-xs font-semibold ${meta.text}`}>
      <span className={`h-2 w-2 rounded-full ${meta.dot}`} />
      {status}
    </span>
  );
}

function AppChips({ apps }) {
  const visible = apps.slice(0, 3);
  const remaining = Math.max(apps.length - visible.length, 0);

  return (
    <div className="flex items-center gap-1">
      {visible.map((app, index) => {
        const colors = [
          "bg-orange-50 text-orange-600 border-orange-100",
          "bg-violet-50 text-violet-600 border-violet-100",
          "bg-cyan-50 text-cyan-600 border-cyan-100",
        ];

        return (
          <span
            key={`${app}-${index}`}
            title={app}
            className={`flex h-6 w-6 items-center justify-center rounded-md border text-[9px] font-extrabold ${colors[index]}`}
          >
            {app.slice(0, 1)}
          </span>
        );
      })}

      {remaining > 0 && (
        <span className="flex h-6 min-w-6 items-center justify-center rounded-full bg-zinc-100 px-1.5 text-[10px] font-bold text-zinc-500">
          +{remaining}
        </span>
      )}
    </div>
  );
}

function KpiCard({ icon, iconBg, label, value, delta, deltaDirection = "up", note, trend }) {
  return (
    <div className="rounded-2xl border border-zinc-200 bg-white p-5 shadow-xs">
      <div className="flex items-start justify-between gap-3">
        <div className={`flex h-8 w-8 items-center justify-center rounded-full ${iconBg}`}>
          {icon}
        </div>

        <div className="h-10 w-20 overflow-hidden">
          <svg viewBox="0 0 100 40" className="h-full w-full">
            <path
              d={trend}
              fill="none"
              stroke="currentColor"
              strokeWidth="2.5"
              strokeLinecap="round"
              className="text-[#ff4b0b]"
            />
          </svg>
        </div>
      </div>

      <div className="mt-3">
        <p className="text-xs font-bold text-zinc-500">{label}</p>
        <div className="mt-1 flex items-end gap-3">
          <span className="text-2xl font-extrabold tracking-tight text-zinc-950">{value}</span>

          <span
            className={`mb-1 inline-flex items-center gap-0.5 text-xs font-bold ${
              deltaDirection === "down" ? "text-red-600" : "text-emerald-600"
            }`}
          >
            {deltaDirection === "down" ? (
              <ArrowDownRight size={13} />
            ) : (
              <ArrowUpRight size={13} />
            )}
            {delta}
          </span>
        </div>

        <p className="mt-0.5 text-[11px] text-zinc-400">{note}</p>
      </div>
    </div>
  );
}

function SubscriptionDistribution({ subscriptions }) {
  const counts = subscriptions.reduce(
    (acc, item) => {
      acc[item.plan] = (acc[item.plan] || 0) + 1;
      return acc;
    },
    {}
  );

  const total = subscriptions.length || 1;
  const entries = [
    ["Premium", counts.Premium || 0],
    ["Intermedio", counts.Intermedio || 0],
    ["Básico", counts.Básico || 0],
    ["Otro", counts.Otro || 0],
  ];

  let cursor = 0;
  const segments = entries.map(([plan, count]) => {
    const start = cursor;
    cursor += (count / total) * 360;
    return `${planMeta[plan].color} ${start}deg ${cursor}deg`;
  });

  return (
    <div className="rounded-2xl border border-zinc-200 bg-white p-5 shadow-xs">
      <div className="mb-4 flex items-center justify-between">
        <h3 className="text-sm font-bold text-zinc-950">Suscripciones por plan</h3>
      </div>

      <div className="flex items-center gap-5">
        <div
          className="relative h-32 w-32 shrink-0 rounded-full"
          style={{
            background: `conic-gradient(${segments.join(", ")})`,
          }}
        >
          <div className="absolute inset-[16px] flex flex-col items-center justify-center rounded-full bg-white">
            <span className="text-[10px] text-zinc-400">Total</span>
            <span className="text-xl font-extrabold text-zinc-950">{subscriptions.length}</span>
            <span className="text-[10px] text-zinc-400">suscripciones</span>
          </div>
        </div>

        <div className="min-w-0 flex-1 space-y-3">
          {entries.map(([plan, count]) => {
            const percentage = Math.round((count / total) * 100);

            return (
              <div key={plan} className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <span
                    className="h-2.5 w-2.5 rounded-full"
                    style={{ backgroundColor: planMeta[plan].color }}
                  />
                  <span className="text-xs font-semibold text-zinc-700">{plan}</span>
                </div>

                <span className="text-[11px] font-medium text-zinc-400">
                  {count} ({percentage}%)
                </span>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}

function UpcomingRenewals({ subscriptions }) {
  const upcoming = subscriptions
    .filter((item) => item.status !== "Vencida")
    .slice(0, 4);

  return (
    <div className="rounded-2xl border border-zinc-200 bg-white p-5 shadow-xs">
      <div className="mb-4 flex items-center justify-between">
        <h3 className="text-sm font-bold text-zinc-950">Próximas renovaciones</h3>
      </div>

      <div className="space-y-4">
        {upcoming.length === 0 ? (
          <p className="py-4 text-center text-xs text-zinc-400">No hay renovaciones pendientes</p>
        ) : (
          upcoming.map((item) => {
            let daysText = "-";
            if (item.rawSub?.trial_ends_at) {
              const diff = Math.ceil((new Date(item.rawSub.trial_ends_at) - new Date()) / (1000 * 60 * 60 * 24));
              daysText = diff > 0 ? `en ${diff} días` : diff === 0 ? "vence hoy" : "vencida";
            }
            return (
              <div key={item.id} className="flex items-center gap-3">
                <Logo subscription={item} />

                <div className="min-w-0 flex-1">
                  <p className="truncate text-xs font-bold text-zinc-900">{item.company}</p>
                  <p className="mt-0.5 text-[11px] text-zinc-400">Plan {item.plan}</p>
                </div>

                <div className="text-right">
                  <p className="text-[11px] font-semibold text-zinc-500">{item.renewal}</p>
                  <p className="mt-0.5 text-[10px] text-zinc-400">{daysText}</p>
                </div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}

function TipCard() {
  return (
    <div className="relative rounded-2xl border border-blue-100 bg-blue-50/40 p-4">
      <button
        aria-label="Cerrar tip"
        className="absolute right-3 top-3 text-zinc-400 hover:text-zinc-700"
      >
        <X size={14} />
      </button>

      <div className="flex gap-3">
        <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-amber-100 text-amber-500">
          <Lightbulb size={16} />
        </div>

        <div className="pr-5">
          <p className="text-xs font-bold text-zinc-800">Tip</p>
          <p className="mt-1 text-[11px] leading-4 text-zinc-500">
            Puedes configurar recordatorios automáticos de renovación desde la
            configuración del sistema.
          </p>
        </div>
      </div>
    </div>
  );
}

function getInitials(name) {
  if (!name) return "QL";
  const parts = name.trim().split(/\s+/);
  if (parts.length >= 2) return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
  return name.slice(0, 2).toUpperCase();
}

export default function SuscripcionesPanel({
  subscriptions = [],
  rawTenants = null,
  rawSubs = null,
  rawApps = null,
  onNewSubscription,
  onOpenSubscription,
  autoOpenNewTenant = false,
  onAutoOpenConsumed,
}) {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedSub, setSelectedSub] = useState(null);
  const [catalog, setCatalog] = useState([]);
  const [tenantApps, setTenantApps] = useState([]);
  const [tenantAppsLoading, setTenantAppsLoading] = useState(false);
  const [appActionBusy, setAppActionBusy] = useState(null);
  const [refreshTick, setRefreshTick] = useState(0);
  const [modalPlan, setModalPlan] = useState("Básico");
  const [modalRateMode, setModalRateMode] = useState("oferta"); // "oferta" | "regular" | "custom"
  const [modalCatalogOption, setModalCatalogOption] = useState("none"); // "none" | "promo_free" | "paid"
  const [modalCustomPrice, setModalCustomPrice] = useState("");
  const [actionFeedback, setActionFeedback] = useState(null);

  const calculatedApprovalAmount = useMemo(() => {
    if (modalRateMode === "custom") {
      return Number(modalCustomPrice) || 0;
    }
    const regularPrices = { Básico: 60, Intermedio: 100, Premium: 140 };
    const offerPrices = { Básico: 30, Intermedio: 50, Premium: 70 };
    const catalogRegular = { Básico: 60, Intermedio: 80, Premium: 100 };
    const catalogOffer = { Básico: 30, Intermedio: 40, Premium: 50 };

    const basePrice = modalRateMode === "oferta" ? (offerPrices[modalPlan] || 30) : (regularPrices[modalPlan] || 60);
    const catalogPrice = modalCatalogOption === "paid"
      ? (modalRateMode === "oferta" ? (catalogOffer[modalPlan] || 30) : (catalogRegular[modalPlan] || 60))
      : 0;
    return basePrice + catalogPrice;
  }, [modalPlan, modalRateMode, modalCatalogOption, modalCustomPrice]);

  const ensureCatalog = async () => {
    if (catalog.length > 0) return catalog;
    const { data, error } = await supabase
      .from("app_catalog")
      .select("id, slug, name")
      .order("name");
    if (!error) {
      const rows = data || [];
      setCatalog(rows);
      return rows;
    }
    return [];
  };

  const loadTenantApps = async (tenantId) => {
    if (!tenantId) {
      setTenantApps([]);
      return;
    }
    setTenantAppsLoading(true);
    try {
      const { data, error } = await supabase
        .from("tenant_app_subscriptions")
        .select("id, tenant_id, app_id, plan, status, trial_ends_at, contracted_price")
        .eq("tenant_id", tenantId);
      if (!error) setTenantApps(data || []);
    } finally {
      setTenantAppsLoading(false);
    }
  };

  const openDetailModal = (item) => {
    setSelectedSub(item);
    setTenantApps([]);
    void loadTenantApps(item.tenant_id);
    void ensureCatalog();
    setModalPlan(item.plan !== "Sin plan" ? item.plan : "Básico");
    const isOffer = item.amount === 30 || item.amount === 50 || item.amount === 70 || item.amount === 90 || item.amount === 120;
    setModalRateMode(isOffer ? "oferta" : "regular");
    const hasCat = Array.isArray(item.apps) && item.apps.some((a) => /cat[áa]logo/i.test(a));
    setModalCatalogOption(hasCat ? "paid" : "none");
    setModalCustomPrice(item.amount || "");
    setActionFeedback(null);
    onOpenSubscription?.(item);
  };

  const handleEnableTenantApp = async (app) => {
    const tenantId = selectedSub?.tenant_id;
    if (!tenantId || !app?.id) return;

    const plan = normalizePlanValue(modalPlan);
    const appName = app.name || app.slug || "Aplicación";
    const previous = tenantApps.find((s) => s.app_id === app.id);
    setAppActionBusy(app.id);
    setActionFeedback(null);

    try {
      const payload = {
        tenant_id: tenantId,
        app_id: app.id,
        plan,
        status: "active",
        billing_type: "recurring",
        auto_renew: true,
        contracted_price: previous?.contracted_price ?? null,
        trial_started_at: null,
        trial_ends_at: null,
      };

      if (payload.contracted_price == null) {
        const { data: pricing } = await supabase
          .from("app_plan_pricing")
          .select("price")
          .eq("app_id", app.id)
          .eq("plan", plan)
          .maybeSingle();
        payload.contracted_price = pricing?.price ?? null;
      }

      const { error } = await supabase
        .from("tenant_app_subscriptions")
        .upsert(payload, { onConflict: "tenant_id,app_id" });

      if (error) throw error;

      await loadTenantApps(tenantId);
      setRefreshTick((value) => value + 1);
      invalidarCacheAcceso();

      setSelectedSub((prev) =>
        prev
          ? {
              ...prev,
              apps: Array.from(new Set([...(prev.apps || []), appName])),
            }
          : prev
      );
      setActionFeedback({
        type: "success",
        message: `App "${appName}" habilitada para ${selectedSub.company}.`,
      });
      window.dispatchEvent(new Event("qaway:tenant-context-changed"));
    } catch (err) {
      setActionFeedback({
        type: "error",
        message: `No se pudo habilitar "${appName}": ${err?.message || "error desconocido"}`,
      });
    } finally {
      setAppActionBusy(null);
    }
  };

  const [query, setQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState("Todos");
  const [planFilter, setPlanFilter] = useState("Todos");
  const [page, setPage] = useState(1);
  const [showFilters, setShowFilters] = useState(false);

  const [newTenantModalOpen, setNewTenantModalOpen] = useState(false);

  const openNewTenantModal = () => setNewTenantModalOpen(true);

  useEffect(() => {
    if (autoOpenNewTenant) {
      setNewTenantModalOpen(true);
      onAutoOpenConsumed?.();
    }
  }, [autoOpenNewTenant]);

  useDismissOnEscapeOrOutside(showFilters, () => setShowFilters(false));

  const pageSize = 8;

  // Carga reactiva de empresas y suscripciones reales desde Supabase
  useEffect(() => {
    let alive = true;

    async function fetchRealSubscriptions() {
      try {
        setLoading(true);
        let realTenants = rawTenants && rawTenants.length > 0 ? rawTenants.filter((t) => !t.deleted_at) : null;
        let realSubs = rawSubs && rawSubs.length > 0 ? rawSubs : null;
        let realApps = rawApps && rawApps.length > 0 ? rawApps : null;

        if (!realTenants) {
          const [tenantsRes, subsRes, appsRes] = await Promise.all([
            supabase
              .from("tenants")
              .select("*")
              .order("created_at", { ascending: false }),
            supabase
              .from("tenant_app_subscriptions")
              .select("id, tenant_id, app_id, plan, status, created_at, trial_ends_at"),
            supabase
              .from("app_catalog")
              .select("id, name, slug"),
          ]);

          if (!alive) return;
          realTenants = (tenantsRes.data || []).filter((t) => !t.deleted_at);
          realSubs = subsRes.data || [];
          realApps = appsRes.data || [];
          setCatalog(realApps);
        }

        if (realTenants && realTenants.length > 0) {
          const appsMap = new Map((realApps || []).map((a) => [a.id, a.name]));

          // Precios oficiales vigentes Qaway Lab
          const planPriceMap = {
            basico: 60,
            intermedio: 100,
            premium: 140,
          };

          const logoPalettes = [
            "bg-blue-50 text-blue-600",
            "bg-emerald-50 text-emerald-600",
            "bg-orange-50 text-orange-600",
            "bg-purple-50 text-purple-600",
            "bg-stone-100 text-stone-700",
          ];

          const mapped = realTenants.map((t, idx) => {
            const tenantSubs = (realSubs || []).filter((s) => s.tenant_id === t.id);
            const activeSub =
              tenantSubs.find((s) => s.status === "active") || tenantSubs[0];

            const rawPlan = (activeSub?.plan || "").toLowerCase();
            const planLabel =
              rawPlan === "premium"
                ? "Premium"
                : rawPlan === "intermedio"
                ? "Intermedio"
                : rawPlan === "basico"
                ? "Básico"
                : "Sin plan";

            let subAppNames = tenantSubs
              .map((s) => appsMap.get(s.app_id))
              .filter(Boolean);

            if (subAppNames.length === 0) {
              // Sin suscripciones reales no se inventa una app.
              subAppNames = [];
            }

            let statusLabel = "Pendiente";
            if (activeSub) {
              if (activeSub.status === "active") statusLabel = "Activa";
              else if (activeSub.status === "trialing") statusLabel = "En prueba";
              else if (activeSub.status === "pending") statusLabel = "Pendiente";
              else if (
                activeSub.status === "canceled" ||
                activeSub.status === "past_due"
              )
                statusLabel = "Vencida";
            } else if (t.status === "active") {
              statusLabel = "Activa";
            } else {
              statusLabel = "Pendiente";
            }

            const monthlyAmount = planPriceMap[rawPlan] || 0;

            const createdDate = t.created_at
              ? new Date(t.created_at).toLocaleDateString("es-PE", {
                  day: "2-digit",
                  month: "short",
                  year: "numeric",
                })
              : "Reciente";

            const renewalDate = activeSub?.trial_ends_at
              ? new Date(activeSub.trial_ends_at).toLocaleDateString("es-PE", {
                  day: "2-digit",
                  month: "short",
                  year: "numeric",
                })
              : "-";

            const subtitle = t.industry || t.category || t.sector || t.slug || "General";

            return {
              id: activeSub?.id || t.id,
              tenant_id: t.id,
              company: t.name || t.client_code || "Empresa sin nombre",
              industry: subtitle,
              initials: getInitials(t.name),
              logoClass: logoPalettes[idx % logoPalettes.length],
              plan: planLabel,
              apps: subAppNames,
              status: statusLabel,
              start: createdDate,
              renewal: renewalDate,
              amount: monthlyAmount,
              rawSub: activeSub,
            };
          });

          setItems(mapped);
        } else {
          setItems([]);
        }
      } catch (err) {
        console.error("Error al cargar suscripciones reales:", err);
        setItems([]);
      } finally {
        if (alive) setLoading(false);
      }
    }

    fetchRealSubscriptions();

    return () => {
      alive = false;
    };
  }, [rawTenants, rawSubs, rawApps, refreshTick]);

  const handleApproveSubscription = async (id, options = null) => {
    const target = items.find((x) => x.id === id);
    if (!target) return;

    const planToUse = options?.plan || modalPlan || (target.plan !== "Sin plan" ? target.plan : "Básico");
    const rawPlan = normalizePlanValue(planToUse);
    const finalAmount = options?.amount !== undefined ? options.amount : calculatedApprovalAmount;
    const catalogOpt = options?.catalogOption || modalCatalogOption;
    const includeCatalog = catalogOpt !== "none";
    const isPromoFree = catalogOpt === "promo_free";
    const rateMode = options?.rateMode || modalRateMode;

    // Refleja solo las apps realmente contratadas por el tenant (sin forzar Inventario).
    const newApps = [...(target.apps || [])];
    if (includeCatalog) {
      const catalogLabel = isPromoFree ? "Catálogo Web (🎁 3M Gratis)" : "Catálogo Web";
      if (!newApps.includes(catalogLabel)) newApps.push(catalogLabel);
    }

    // Actualización local inmediata
    setItems((prev) =>
      prev.map((sub) =>
        sub.id === id
          ? {
              ...sub,
              status: "Activa",
              plan: planToUse,
              amount: finalAmount,
              apps: newApps,
            }
          : sub
      )
    );
    setSelectedSub((prev) =>
      prev && prev.id === id
        ? {
            ...prev,
            status: "Activa",
            plan: planToUse,
            amount: finalAmount,
            apps: newApps,
          }
        : prev
    );
    setActionFeedback({
      type: "success",
      message: `¡Suscripción aprobada y activada (${planToUse}${includeCatalog ? (isPromoFree ? " + 🎁 3M Catálogo Gratis" : " + Catálogo Web") : ""} • S/ ${finalAmount}/mes) para ${target.company}!`,
    });
    setTimeout(() => setActionFeedback(null), 5000);

    // Persistencia real en Supabase
    if (target.tenant_id) {
      try {
        await supabase
          .from("tenants")
          .update({
            status: "active",
            features: {
              ...(target.rawSub?.tenant?.features || {}),
              catalog: includeCatalog,
              ecommerce: includeCatalog,
            },
          })
          .eq("id", target.tenant_id);

        let subId = target.rawSub?.id;
        // La app la define la suscripción seleccionada; nunca se fuerza "inventario".
        const targetAppId = target.rawSub?.app_id || null;

        if (subId) {
          await supabase
            .from("tenant_app_subscriptions")
            .update({
              status: "active",
              plan: rawPlan,
              contracted_price: finalAmount,
              promotion_code: isPromoFree ? "promo-3m-catalogo" : (rateMode === "oferta" ? "lanzamiento-combo" : null),
              promotion_name: isPromoFree ? "Promo 3 Meses Gratis Catálogo" : (rateMode === "oferta" ? "Lanzamiento Qaway Lab" : null),
            })
            .eq("id", subId);
        } else if (targetAppId) {
          const { data: newSub } = await supabase
            .from("tenant_app_subscriptions")
            .upsert({
              tenant_id: target.tenant_id,
              app_id: targetAppId,
              plan: rawPlan,
              status: "active",
              contracted_price: finalAmount,
              promotion_code: isPromoFree ? "promo-3m-catalogo" : (rateMode === "oferta" ? "lanzamiento-combo" : null),
              promotion_name: isPromoFree ? "Promo 3 Meses Gratis Catálogo" : (rateMode === "oferta" ? "Lanzamiento Qaway Lab" : null),
            })
            .select("id")
            .maybeSingle();

          subId = newSub?.id;
        }

        // ── Sincronizar roles de usuario para que el admin y miembros de la marca operen de inmediato ──
        if (targetAppId && target.tenant_id) {
          try {
            const { data: tenantUsers } = await supabase
              .from("users")
              .select("id, role")
              .eq("tenant_id", target.tenant_id);

            if (tenantUsers && tenantUsers.length > 0) {
              for (const u of tenantUsers) {
                if (u.role !== "admin") {
                  await supabase.from("users").update({ role: "admin" }).eq("id", u.id);
                }
                await supabase.from("user_app_roles").upsert({
                  user_id: u.id,
                  tenant_id: target.tenant_id,
                  app_id: targetAppId,
                  role: "admin",
                }, { onConflict: "user_id,tenant_id,app_id" });
              }
            }
          } catch (roleErr) {
            console.warn("No se pudo sincronizar user_app_roles:", roleErr);
          }
        }

        if (includeCatalog && subId) {
          const catPrice = isPromoFree
            ? 0
            : (rateMode === "oferta"
                ? (modalPlan === "Premium" ? 50 : modalPlan === "Intermedio" ? 40 : 30)
                : (modalPlan === "Premium" ? 100 : modalPlan === "Intermedio" ? 80 : 60));
          const includedUntil = isPromoFree
            ? new Date(Date.now() + 90 * 24 * 60 * 60 * 1000).toISOString()
            : null;

          try {
            await supabase.from("tenant_app_subscription_addons").upsert({
              subscription_id: subId,
              addon_slug: "catalogo_publico",
              contracted_price: catPrice,
              included_until: includedUntil,
              promotion_code: isPromoFree ? "promo-3m-catalogo-free" : null,
              promotion_name: isPromoFree ? "3 Meses Catálogo Virtual Gratis" : null,
              status: "active",
            });
          } catch (addonErr) {
            console.warn("No se pudo registrar addon catalogo_publico:", addonErr);
          }
        }
      } catch (err) {
        console.error("Error al persistir aprobación en Supabase:", err);
      }
    }
  };

  const handleStatusChange = async (id, newStatus) => {
    const target = items.find((x) => x.id === id);
    if (!target) return;

    setItems((prev) =>
      prev.map((sub) => (sub.id === id ? { ...sub, status: newStatus } : sub))
    );
    setSelectedSub((prev) =>
      prev && prev.id === id ? { ...prev, status: newStatus } : prev
    );
    setActionFeedback({
      type: "info",
      message: `Estado actualizado a "${newStatus}".`,
    });
    setTimeout(() => setActionFeedback(null), 4000);

    if (target.tenant_id) {
      const dbStatus =
        newStatus === "Activa"
          ? "active"
          : newStatus === "En prueba"
          ? "trialing"
          : newStatus === "Pendiente"
          ? "pending"
          : "expired";
      const subscriptionId = target.rawSub?.id;
      if (!subscriptionId) return;
      try {
        const { error } = await supabase
          .from("tenant_app_subscriptions")
          .update({ status: dbStatus })
          .eq("id", subscriptionId);
        if (error) throw error;
        await loadTenantApps(target.tenant_id);
        invalidarCacheAcceso();
        window.dispatchEvent(new Event("qaway:tenant-context-changed"));
      } catch (err) {
        console.error("Error al actualizar estado en Supabase:", err);
        setActionFeedback({
          type: "error",
          message: `No se pudo actualizar el estado: ${err?.message || "error desconocido"}`,
        });
      }
    }
  };

  const filtered = useMemo(() => {
    const normalized = query.trim().toLowerCase();

    return items.filter((item) => {
      const matchesQuery =
        !normalized ||
        item.company.toLowerCase().includes(normalized) ||
        item.plan.toLowerCase().includes(normalized) ||
        item.id.toLowerCase().includes(normalized);

      const matchesStatus =
        statusFilter === "Todos" || item.status === statusFilter;

      const matchesPlan =
        planFilter === "Todos" || item.plan === planFilter;

      return matchesQuery && matchesStatus && matchesPlan;
    });
  }, [items, query, statusFilter, planFilter]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize));
  const safePage = Math.min(page, totalPages);
  const visibleRows = filtered.slice(
    (safePage - 1) * pageSize,
    safePage * pageSize
  );

  const activeCount = items.filter((x) => x.status === "Activa").length;
  const pendingCount = items.filter((x) => x.status === "Pendiente" || x.status === "En prueba").length;
  const expiredCount = items.filter((x) => x.status === "Vencida").length;

  const resetFilters = () => {
    setQuery("");
    setStatusFilter("Todos");
    setPlanFilter("Todos");
    setPage(1);
  };

  return (
    <div className="min-h-full bg-transparent font-sans text-zinc-950">
      <main>
        {/* Header */}
        <div className="mb-5 flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
          <div>
            <div className="mb-2 flex items-center gap-2 text-xs font-medium text-zinc-400">
              <span>Inicio</span>
              <span>›</span>
              <span className="text-zinc-600">Suscripciones</span>
            </div>

            <h1 className="text-2xl font-extrabold tracking-tight text-zinc-950 md:text-3xl">
              Suscripciones
            </h1>

            <p className="mt-1 text-sm text-zinc-500">
              Gestiona las suscripciones activas del ecosistema Qaway Lab.
              Visualiza su estado, planes, renovaciones y habilita nuevas apps por empresa.
            </p>
          </div>

          <button
            type="button"
            onClick={openNewTenantModal}
            className="inline-flex h-10 items-center justify-center gap-2 rounded-xl bg-[#ff4b0b] px-5 text-sm font-bold text-white shadow-sm transition hover:bg-[#e03f06] cursor-pointer"
          >
            <span className="text-lg leading-none">+</span>
            Nueva suscripción
          </button>
        </div>

        {/* KPI row */}
        <section className="mb-5 grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-4">
          <KpiCard
            icon={<Building2 size={16} className="text-blue-600" />}
            iconBg="bg-blue-50"
            label="Total de suscripciones"
            value={items.length}
            delta="20%"
            note="vs. mes anterior"
            trend="M3 32 C20 32, 28 31, 39 25 S57 22, 67 17 S82 11, 97 9"
          />

          <KpiCard
            icon={<CheckCircle2 size={16} className="text-emerald-600" />}
            iconBg="bg-emerald-50"
            label="Activas"
            value={activeCount}
            delta="29%"
            note="vs. mes anterior"
            trend="M3 33 C18 32, 28 29, 39 27 S57 16, 67 14 S83 9, 97 7"
          />

          <KpiCard
            icon={<Clock3 size={16} className="text-amber-500" />}
            iconBg="bg-amber-50"
            label="Pendientes"
            value={pendingCount}
            delta="0%"
            deltaDirection="neutral"
            note="por aprobar / pago"
            trend="M3 29 C18 27, 28 25, 39 21 S57 19, 67 16 S83 17, 97 13"
          />

          <KpiCard
            icon={<XCircle size={16} className="text-red-500" />}
            iconBg="bg-red-50"
            label="Vencidas"
            value={expiredCount}
            delta="50%"
            deltaDirection="down"
            note="vs. mes anterior"
            trend="M3 12 C18 13, 28 14, 39 19 S57 22, 67 28 S83 27, 97 27"
          />
        </section>

        {/* Main content */}
        <section className="grid grid-cols-1 gap-4 xl:grid-cols-[minmax(0,2fr)_390px]">
          <div className="min-w-0 rounded-2xl border border-zinc-200 bg-white p-5 shadow-xs">
            <div className="mb-5 flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
              <div>
                <h2 className="text-base font-bold text-zinc-950">
                  Lista de suscripciones
                </h2>
                <p className="mt-1 text-xs text-zinc-500">
                  Todas las suscripciones activas, en prueba o finalizadas.
                </p>
              </div>

              <div className="flex flex-col gap-2 sm:flex-row">
                <div className="relative">
                  <Search
                    size={15}
                    className="absolute left-3 top-1/2 -translate-y-1/2 text-zinc-400"
                  />
                  <input
                    value={query}
                    onChange={(e) => {
                      setQuery(e.target.value);
                      setPage(1);
                    }}
                    placeholder="Buscar empresa, plan o ID..."
                    className="h-9 w-full rounded-xl border border-zinc-200 bg-white pl-9 pr-3 text-xs outline-none placeholder:text-zinc-400 focus:border-zinc-400 sm:w-64"
                  />
                </div>

                <button
                  type="button"
                  data-dismissable
                  onClick={() => setShowFilters((value) => !value)}
                  className={`inline-flex h-9 items-center justify-center gap-2 rounded-xl border px-3 text-xs font-bold transition ${
                    showFilters
                      ? "border-zinc-300 bg-zinc-50 text-zinc-900"
                      : "border-zinc-200 bg-white text-zinc-600 hover:bg-zinc-50"
                  }`}
                >
                  <Filter size={14} />
                  Filtros
                </button>
              </div>
            </div>

            {showFilters && (
              <div data-dismissable className="mb-4 flex flex-wrap items-center gap-2 rounded-xl border border-zinc-200 bg-zinc-50 p-3">
                <select
                  value={statusFilter}
                  onChange={(e) => {
                    setStatusFilter(e.target.value);
                    setPage(1);
                  }}
                  className="h-9 rounded-lg border border-zinc-200 bg-white px-3 text-xs font-medium outline-none"
                >
                  <option>Todos</option>
                  <option>Activa</option>
                  <option>Pendiente</option>
                  <option>En prueba</option>
                  <option>Vencida</option>
                </select>

                <select
                  value={planFilter}
                  onChange={(e) => {
                    setPlanFilter(e.target.value);
                    setPage(1);
                  }}
                  className="h-9 rounded-lg border border-zinc-200 bg-white px-3 text-xs font-medium outline-none"
                >
                  <option>Todos</option>
                  <option>Premium</option>
                  <option>Intermedio</option>
                  <option>Básico</option>
                  <option>Otro</option>
                </select>

                <button
                  type="button"
                  onClick={resetFilters}
                  className="h-9 rounded-lg px-3 text-xs font-bold text-zinc-500 hover:bg-white hover:text-zinc-900"
                >
                  Limpiar
                </button>
              </div>
            )}

            <div className="overflow-x-auto">
              <table className="w-full min-w-[920px] border-collapse">
                <thead>
                  <tr className="border-y border-zinc-100 bg-zinc-50/60 text-left">
                    <th className="px-3 py-3 text-xs font-bold uppercase tracking-wide text-zinc-500">
                      Empresa
                    </th>
                    <th className="px-3 py-3 text-xs font-bold uppercase tracking-wide text-zinc-500">
                      Plan ↕
                    </th>
                    <th className="px-3 py-3 text-xs font-bold uppercase tracking-wide text-zinc-500">
                      Aplicaciones ↕
                    </th>
                    <th className="px-3 py-3 text-xs font-bold uppercase tracking-wide text-zinc-500">
                      Estado ↕
                    </th>
                    <th className="px-3 py-3 text-xs font-bold uppercase tracking-wide text-zinc-500">
                      Inicio ↕
                    </th>
                    <th className="px-3 py-3 text-xs font-bold uppercase tracking-wide text-zinc-500">
                      Renovación ↕
                    </th>
                    <th className="px-3 py-3 text-xs font-bold uppercase tracking-wide text-zinc-500">
                      Monto
                    </th>
                    <th className="px-3 py-3 text-xs font-bold uppercase tracking-wide text-zinc-500">
                      Acciones
                    </th>
                  </tr>
                </thead>

                <tbody>
                  {loading && (
                    <tr>
                      <td colSpan={8} className="px-4 py-12 text-center">
                        <div className="mx-auto flex h-10 w-10 items-center justify-center rounded-full bg-zinc-100 text-[#ff4b0b]">
                          <Loader2 size={20} className="animate-spin text-[#ff4b0b]" />
                        </div>
                        <p className="mt-3 text-xs font-bold text-zinc-600">
                          Sincronizando empresas y suscripciones desde Supabase...
                        </p>
                      </td>
                    </tr>
                  )}

                  {!loading && visibleRows.map((item) => (
                    <tr
                      key={item.id}
                      onClick={() => openDetailModal(item)}
                      className="cursor-pointer border-b border-zinc-100 transition hover:bg-zinc-50/70"
                    >
                      <td className="px-3 py-3">
                        <div className="flex items-center gap-3">
                          <Logo subscription={item} />
                          <div className="min-w-0">
                            <p className="truncate text-xs font-bold text-zinc-900">
                              {item.company}
                            </p>
                            <p className="mt-0.5 text-[10px] text-zinc-400">
                              {item.industry}
                            </p>
                          </div>
                        </div>
                      </td>

                      <td className="px-3 py-3">
                        <PlanBadge plan={item.plan} />
                      </td>

                      <td className="px-3 py-3">
                        <AppChips apps={item.apps} />
                      </td>

                      <td className="px-3 py-3">
                        <StatusBadge status={item.status} />
                      </td>

                      <td className="px-3 py-3 text-xs font-medium text-zinc-600">
                        {item.start}
                      </td>

                      <td className="px-3 py-3 text-xs font-medium text-zinc-600">
                        {item.renewal}
                      </td>

                      <td className="px-3 py-3 text-xs font-extrabold text-zinc-800">
                        S/ {item.amount}
                      </td>

                      <td className="px-3 py-3">
                        <div className="flex items-center gap-1.5">
                          {(item.status === "Pendiente" || item.status === "En prueba") && (
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                openDetailModal(item);
                              }}
                              title="Aprobar suscripción y configurar paquete"
                              className="inline-flex items-center gap-1 rounded-lg bg-emerald-50 border border-emerald-200 px-2 py-1 text-[11px] font-bold text-emerald-700 hover:bg-emerald-100 transition cursor-pointer shadow-2xs"
                            >
                              <CheckCircle2 size={12} className="text-emerald-600" />
                              <span>Aprobar</span>
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              openDetailModal(item);
                            }}
                            title="Agregar o habilitar una aplicación para esta empresa"
                            className="inline-flex items-center gap-1 rounded-lg border border-[#ff4b0b]/30 bg-orange-50 px-2 py-1 text-[11px] font-bold text-[#ff4b0b] transition hover:bg-orange-100 cursor-pointer"
                          >
                            <Plus size={12} />
                            Agregar app
                          </button>
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              openDetailModal(item);
                            }}
                            className="flex h-7 w-7 items-center justify-center rounded-lg border border-zinc-200 bg-white text-zinc-500 transition hover:border-zinc-300 hover:text-zinc-900 cursor-pointer"
                            aria-label={`Acciones de ${item.company}`}
                          >
                            <Ellipsis size={15} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}

                  {!loading && visibleRows.length === 0 && (
                    <tr>
                      <td colSpan={8} className="px-4 py-12 text-center">
                        <div className="mx-auto flex h-10 w-10 items-center justify-center rounded-full bg-zinc-100 text-zinc-400">
                          <Search size={17} />
                        </div>
                        <p className="mt-3 text-sm font-bold text-zinc-700">
                          No se encontraron suscripciones
                        </p>
                        <p className="mt-1 text-xs text-zinc-400">
                          Prueba con otro término o limpia los filtros.
                        </p>
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>

            <div className="mt-4 flex flex-col gap-3 border-t border-zinc-100 pt-4 sm:flex-row sm:items-center sm:justify-between">
              <p className="text-xs text-zinc-500">
                Mostrando{" "}
                <span className="font-bold text-zinc-700">
                  {filtered.length === 0 ? 0 : (safePage - 1) * pageSize + 1}
                </span>{" "}
                a{" "}
                <span className="font-bold text-zinc-700">
                  {Math.min(safePage * pageSize, filtered.length)}
                </span>{" "}
                de{" "}
                <span className="font-bold text-zinc-700">{filtered.length}</span>{" "}
                suscripciones
              </p>

              <div className="flex items-center gap-1">
                <button
                  type="button"
                  disabled={safePage === 1}
                  onClick={() => setPage((value) => Math.max(1, value - 1))}
                  className="flex h-8 w-8 items-center justify-center rounded-lg border border-zinc-200 text-zinc-500 disabled:cursor-not-allowed disabled:opacity-40"
                >
                  <ChevronLeft size={15} />
                </button>

                {Array.from({ length: totalPages }, (_, index) => index + 1)
                  .slice(0, 4)
                  .map((number) => (
                    <button
                      type="button"
                      key={number}
                      onClick={() => setPage(number)}
                      className={`flex h-8 min-w-8 items-center justify-center rounded-lg px-2 text-xs font-bold ${
                        number === safePage
                          ? "bg-[#ff4b0b] text-white"
                          : "border border-transparent text-zinc-500 hover:bg-zinc-50"
                      }`}
                    >
                      {number}
                    </button>
                  ))}

                <button
                  type="button"
                  disabled={safePage === totalPages}
                  onClick={() => setPage((value) => Math.min(totalPages, value + 1))}
                  className="flex h-8 w-8 items-center justify-center rounded-lg border border-zinc-200 text-zinc-500 disabled:cursor-not-allowed disabled:opacity-40"
                >
                  <ChevronRight size={15} />
                </button>

                <div className="ml-3 hidden items-center gap-2 text-xs text-zinc-400 sm:flex">
                  Filas por página:
                  <button
                    type="button"
                    className="inline-flex h-8 items-center gap-2 rounded-lg border border-zinc-200 bg-white px-3 font-medium text-zinc-600"
                  >
                    {pageSize}
                    <ChevronDown size={13} />
                  </button>
                </div>
              </div>
            </div>
          </div>

          {/* Right column */}
          <aside className="space-y-4">
            <SubscriptionDistribution subscriptions={items} />
            <UpcomingRenewals subscriptions={items} />
            <TipCard />
          </aside>
        </section>

        {/* Modal de Detalle y Aprobación de Suscripción */}
        {selectedSub && (
          <div
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 p-4 backdrop-blur-xs transition-opacity"
            onClick={() => setSelectedSub(null)}
          >
            <div
              className="relative w-full max-w-lg rounded-2xl border border-zinc-200 bg-white p-6 shadow-2xl transition-all"
              onClick={(e) => e.stopPropagation()}
            >
              {/* Header Modal */}
              <div className="flex items-start justify-between border-b border-zinc-100 pb-4">
                <div className="flex items-center gap-3">
                  <Logo subscription={selectedSub} />
                  <div>
                    <h3 className="text-base font-bold text-zinc-950">
                      {selectedSub.company}
                    </h3>
                    <p className="text-xs text-zinc-400">
                      {selectedSub.industry} • ID: {selectedSub.id}
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setSelectedSub(null)}
                  className="rounded-lg p-1.5 text-zinc-400 hover:bg-zinc-100 hover:text-zinc-700 transition cursor-pointer"
                  aria-label="Cerrar modal"
                >
                  <X size={18} />
                </button>
              </div>

              {/* Feedback banner */}
              {actionFeedback && (
                <div
                  className={`mt-4 flex items-center gap-2 rounded-xl p-3 text-xs font-bold ${
                    actionFeedback.type === "success"
                      ? "bg-emerald-50 text-emerald-800 border border-emerald-200"
                      : actionFeedback.type === "error"
                      ? "bg-red-50 text-red-800 border border-red-200"
                      : "bg-blue-50 text-blue-800 border border-blue-200"
                  }`}
                >
                  {actionFeedback.type === "error" ? (
                    <AlertCircle size={16} className="shrink-0" />
                  ) : (
                    <CheckCircle2 size={16} className="shrink-0" />
                  )}
                  <span>{actionFeedback.message}</span>
                </div>
              )}

              {/* Configuración Comercial para Aprobación / Modificación */}
              <div className="mt-4 rounded-2xl border border-zinc-200 bg-zinc-50/70 p-4 space-y-3.5">
                <div className="flex items-center justify-between border-b border-zinc-200/80 pb-2">
                  <span className="text-[11px] font-extrabold uppercase tracking-wider text-zinc-800">
                    Condiciones Comerciales y Paquete
                  </span>
                  <StatusBadge status={selectedSub.status} />
                </div>

                {/* 1. Selector de Plan Base */}
                <div>
                  <span className="text-[10px] font-bold uppercase tracking-wider text-zinc-400 block mb-1.5">
                    1. Plan Base (Inventi Pro)
                  </span>
                  <div className="grid grid-cols-3 gap-2">
                    {["Básico", "Intermedio", "Premium"].map((p) => {
                      const isSel = modalPlan === p;
                      return (
                        <button
                          key={p}
                          type="button"
                          onClick={() => setModalPlan(p)}
                          className={`rounded-xl border py-2 px-3 text-xs font-bold transition text-center cursor-pointer ${
                            isSel
                              ? "border-[#ff4b0b] bg-orange-50/70 text-[#ff4b0b] shadow-2xs"
                              : "border-zinc-200 bg-white text-zinc-600 hover:border-zinc-300"
                          }`}
                        >
                          {p}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* 2. Modalidad de Tarifa / Oferta */}
                <div>
                  <span className="text-[10px] font-bold uppercase tracking-wider text-zinc-400 block mb-1.5">
                    2. Modalidad de Precio
                  </span>
                  <div className="grid grid-cols-3 gap-2">
                    {[
                      {
                        key: "oferta",
                        label: "⚡ Oferta Lanzamiento",
                        sub: modalPlan === "Básico" ? "S/ 30" : modalPlan === "Intermedio" ? "S/ 50" : "S/ 70",
                      },
                      {
                        key: "regular",
                        label: "🏷️ Precio Regular",
                        sub: modalPlan === "Básico" ? "S/ 60" : modalPlan === "Intermedio" ? "S/ 100" : "S/ 140",
                      },
                      {
                        key: "custom",
                        label: "✏️ Pactado Libre",
                        sub: "Monto manual",
                      },
                    ].map((mode) => {
                      const isSel = modalRateMode === mode.key;
                      return (
                        <button
                          key={mode.key}
                          type="button"
                          onClick={() => setModalRateMode(mode.key)}
                          className={`rounded-xl border p-2 text-left transition cursor-pointer ${
                            isSel
                              ? "border-emerald-600 bg-emerald-50 text-emerald-950 shadow-2xs"
                              : "border-zinc-200 bg-white text-zinc-600 hover:border-zinc-300"
                          }`}
                        >
                          <div className="text-[11px] font-bold leading-tight">{mode.label}</div>
                          <div className="text-[10px] text-zinc-400 font-semibold mt-0.5">{mode.sub}</div>
                        </button>
                      );
                    })}
                  </div>

                  {modalRateMode === "custom" && (
                    <div className="mt-2.5 flex items-center gap-2">
                      <span className="text-xs font-bold text-zinc-600">Monto pactado:</span>
                      <div className="relative">
                        <span className="absolute left-2.5 top-1/2 -translate-y-1/2 text-xs font-bold text-zinc-400">S/</span>
                        <input
                          type="number"
                          value={modalCustomPrice}
                          onChange={(e) => setModalCustomPrice(e.target.value)}
                          placeholder="Monto mensual"
                          className="h-8 w-36 rounded-lg border border-zinc-300 bg-white pl-8 pr-2 text-xs font-extrabold text-zinc-900 outline-none focus:border-[#ff4b0b]"
                        />
                      </div>
                    </div>
                  )}
                </div>

                {/* 3. Add-on Catálogo Público Web */}
                <div className="rounded-xl border border-zinc-200 bg-white p-3">
                  <div className="mb-2 flex items-center justify-between">
                    <span className="text-[11px] font-bold uppercase tracking-wider text-zinc-500">
                      3. Catálogo Público Web
                    </span>
                    <span className="text-[10px] text-zinc-400 font-medium">
                      Elige la modalidad para esta marca
                    </span>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                    {/* Opción 1: Sin Catálogo */}
                    <button
                      type="button"
                      onClick={() => setModalCatalogOption("none")}
                      className={`rounded-xl border p-2.5 text-left transition cursor-pointer ${
                        modalCatalogOption === "none"
                          ? "border-emerald-600 bg-emerald-50 text-emerald-950 shadow-2xs"
                          : "border-zinc-200 bg-white text-zinc-600 hover:border-zinc-300"
                      }`}
                    >
                      <div className="flex items-center justify-between">
                        <span className="text-[11px] font-bold">Sin Catálogo</span>
                        <span className="text-[10px] font-bold text-zinc-500">S/ 0</span>
                      </div>
                      <div className="text-[10px] text-zinc-400 font-semibold mt-1">Solo Inventi Pro interno</div>
                    </button>

                    {/* Opción 2: Promo 3 Meses Gratis */}
                    <button
                      type="button"
                      onClick={() => setModalCatalogOption("promo_free")}
                      className={`relative rounded-xl border p-2.5 text-left transition cursor-pointer ${
                        modalCatalogOption === "promo_free"
                          ? "border-emerald-600 bg-emerald-50 text-emerald-950 shadow-2xs"
                          : "border-zinc-200 bg-white text-zinc-600 hover:border-zinc-300"
                      }`}
                    >
                      <span className="absolute -top-2 right-2 rounded-full bg-gradient-to-r from-orange-500 to-amber-500 px-1.5 py-0.5 text-[9px] font-extrabold text-white shadow-2xs">
                        🎁 3M GRATIS
                      </span>
                      <div className="flex items-center justify-between">
                        <span className="text-[11px] font-bold">🎁 Promo Catálogo</span>
                        <span className="text-[10px] font-extrabold text-emerald-700">S/ 0 (90 días)</span>
                      </div>
                      <div className="text-[10px] text-zinc-500 font-medium mt-1">
                        S/ 0 por 90 días, luego regular
                      </div>
                    </button>

                    {/* Opción 3: Facturación Inmediata */}
                    <button
                      type="button"
                      onClick={() => setModalCatalogOption("paid")}
                      className={`rounded-xl border p-2.5 text-left transition cursor-pointer ${
                        modalCatalogOption === "paid"
                          ? "border-emerald-600 bg-emerald-50 text-emerald-950 shadow-2xs"
                          : "border-zinc-200 bg-white text-zinc-600 hover:border-zinc-300"
                      }`}
                    >
                      <div className="flex items-center justify-between">
                        <span className="text-[11px] font-bold">Catálogo Facturable</span>
                        <span className="text-[10px] font-extrabold text-emerald-700">
                          +{modalRateMode === "oferta" ? (modalPlan === "Premium" ? 50 : modalPlan === "Intermedio" ? 40 : 30) : (modalPlan === "Premium" ? 100 : modalPlan === "Intermedio" ? 80 : 60)} S/
                        </span>
                      </div>
                      <div className="text-[10px] text-zinc-400 font-semibold mt-1">Facturación desde mes 1</div>
                    </button>
                  </div>
                </div>

                {/* 4. Resumen Total y Desglose */}
                <div className="flex items-center justify-between rounded-xl bg-zinc-950 p-3 text-white">
                  <div>
                    <span className="text-[10px] uppercase font-bold tracking-wider text-zinc-400 block">
                      Total Mensual a Facturar
                    </span>
                    <span className="text-xs font-medium text-zinc-300">
                      Inventi Pro {modalPlan}{" "}
                      {modalCatalogOption === "promo_free"
                        ? "+ Catálogo (🎁 3M Gratis)"
                        : modalCatalogOption === "paid"
                        ? "+ Catálogo Público"
                        : ""}{" "}
                      ({modalRateMode === "oferta" ? "Oferta Lanzamiento" : modalRateMode === "regular" ? "Tarifa Regular" : "Precio Pactado"})
                    </span>
                  </div>
                  <div className="text-right">
                    <span className="text-xl font-extrabold text-emerald-400">
                      S/ {calculatedApprovalAmount}
                    </span>
                    <span className="text-[10px] text-zinc-400 block">/ mes</span>
                  </div>
                </div>
              </div>

              {/* Aplicaciones del tenant: alta directa en tenant_app_subscriptions */}
              <div className="mt-4 rounded-2xl border border-zinc-200 bg-white p-4">
                <div className="flex items-start justify-between gap-3 border-b border-zinc-100 pb-3">
                  <div>
                    <p className="text-[11px] font-extrabold uppercase tracking-wider text-zinc-800">
                      Aplicaciones de la empresa
                    </p>
                    <p className="mt-1 text-[11px] text-zinc-500">
                      Habilita otra app sin crear una empresa nueva. Se guarda al instante.
                    </p>
                  </div>
                  <span className="shrink-0 rounded-full bg-zinc-100 px-2.5 py-1 text-[10px] font-bold text-zinc-600">
                    {tenantApps.filter((s) => s.status === "active" || s.status === "trialing").length} activas
                  </span>
                </div>

                {tenantAppsLoading ? (
                  <div className="flex items-center justify-center gap-2 py-6 text-xs font-semibold text-zinc-500">
                    <Loader2 size={15} className="animate-spin text-[#ff4b0b]" />
                    Cargando apps de la empresa...
                  </div>
                ) : catalog.length === 0 ? (
                  <p className="py-5 text-center text-xs text-zinc-400">
                    No se pudo cargar el catálogo de aplicaciones.
                  </p>
                ) : (
                  <div className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-2">
                    {catalog.map((app) => {
                      const sub = tenantApps.find((s) => s.app_id === app.id);
                      const enabled = sub && (sub.status === "active" || sub.status === "trialing");
                      const busy = appActionBusy === app.id;

                      return (
                        <div
                          key={app.id}
                          className={`flex items-center justify-between gap-2 rounded-xl border px-3 py-2.5 ${
                            enabled ? "border-emerald-200 bg-emerald-50/60" : "border-zinc-200 bg-zinc-50/60"
                          }`}
                        >
                          <div className="min-w-0">
                            <p className="truncate text-xs font-bold text-zinc-900">{app.name}</p>
                            <p className="mt-0.5 truncate text-[10px] text-zinc-400">{app.slug}</p>
                          </div>

                          {enabled ? (
                            <span className="inline-flex shrink-0 items-center gap-1 rounded-lg border border-emerald-200 bg-white px-2 py-1 text-[10px] font-bold text-emerald-700">
                              <CheckCircle2 size={11} />
                              {APP_STATUS_LABEL[sub.status] || "Activa"}
                            </span>
                          ) : (
                            <button
                              type="button"
                              onClick={() => handleEnableTenantApp(app)}
                              disabled={busy}
                              className="inline-flex shrink-0 items-center gap-1 rounded-lg bg-[#ff4b0b] px-2.5 py-1.5 text-[10px] font-bold text-white transition hover:bg-[#e03f06] disabled:opacity-60 cursor-pointer"
                            >
                              {busy ? (
                                <Loader2 size={11} className="animate-spin" />
                              ) : (
                                <Plus size={11} />
                              )}
                              Habilitar
                            </button>
                          )}
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>

              {/* Acciones de Super Administrador */}
              <div className="mt-6 flex flex-wrap items-center justify-between gap-2 border-t border-zinc-100 pt-4">
                <div className="flex items-center gap-2">
                  {selectedSub.status === "Pendiente" || selectedSub.status === "En prueba" ? (
                    <button
                      type="button"
                      onClick={() => handleApproveSubscription(selectedSub.id)}
                      className="inline-flex items-center gap-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 px-4 py-2.5 text-xs font-bold text-white shadow-sm transition cursor-pointer"
                    >
                      <CheckCircle2 size={16} />
                      Aprobar y Activar Plan {modalPlan} {modalCatalogOption === "promo_free" ? "+ 🎁 3M Catálogo Gratis" : modalCatalogOption === "paid" ? "+ Catálogo" : ""} (S/ {calculatedApprovalAmount}/mes)
                    </button>
                  ) : selectedSub.status === "Activa" ? (
                    <div className="flex items-center gap-2">
                      <span className="inline-flex items-center gap-1.5 text-xs font-bold text-emerald-700 bg-emerald-50 px-3 py-1.5 rounded-lg border border-emerald-200">
                        <CheckCircle2 size={14} /> Activa y Operativa
                      </span>
                      <button
                        type="button"
                        onClick={() => handleApproveSubscription(selectedSub.id)}
                        className="text-xs font-bold text-zinc-700 bg-zinc-100 hover:bg-zinc-200 px-3 py-1.5 rounded-lg border border-zinc-200 transition cursor-pointer"
                      >
                        Actualizar Condiciones
                      </button>
                      <button
                        type="button"
                        onClick={() => handleStatusChange(selectedSub.id, "Vencida")}
                        className="text-xs font-semibold text-zinc-500 hover:text-red-600 px-3 py-1.5 rounded-lg border border-zinc-200 hover:border-red-200 transition cursor-pointer"
                      >
                        Pausar / Vencer
                      </button>
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() => handleApproveSubscription(selectedSub.id)}
                      className="inline-flex items-center gap-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 px-4 py-2.5 text-xs font-bold text-white shadow-sm transition cursor-pointer"
                    >
                      <CheckCircle2 size={16} />
                      Reactivar Suscripción
                    </button>
                  )}
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      const appRoute = resolvePrimaryAppRoute(selectedSub?.apps);
                      const url = `${window.location.origin}/login?redirect=${appRoute}`;
                      navigator.clipboard?.writeText(url);
                      setActionFeedback({ type: "success", text: `Link App copiado: ${url}` });
                    }}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-[#ff4b0b] px-3.5 py-2 text-xs font-bold text-white hover:bg-[#e03f06] transition cursor-pointer"
                  >
                    <Copy size={13} />
                    Copiar link App
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      const url = `${window.location.origin}/login?redirect=/hub/panel`;
                      navigator.clipboard?.writeText(url);
                      setActionFeedback({ type: "success", text: `Link Hub Panel copiado: ${url}` });
                    }}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-zinc-200 bg-white px-3.5 py-2 text-xs font-bold text-zinc-700 hover:bg-zinc-50 transition cursor-pointer"
                  >
                    <Copy size={13} />
                    Copiar link Hub Panel
                  </button>
                  <button
                    type="button"
                    onClick={() => setSelectedSub(null)}
                    className="rounded-xl border border-zinc-200 bg-white px-4 py-2 text-xs font-bold text-zinc-600 hover:bg-zinc-50 transition cursor-pointer"
                  >
                    Cerrar
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}
        {/* Pop-up: Nuevo Tenant (Alta directa sin pago / con o sin contraseña) */}
        <NewTenantModal
          isOpen={newTenantModalOpen}
          onClose={() => setNewTenantModalOpen(false)}
          onCreated={({ tenant, plan, appLabels }) => {
            const newRow = {
              id: tenant.id,
              tenant_id: tenant.id,
              company: tenant.name,
              subtitle: tenant.slug,
              plan: plan === "premium" ? "Premium" : plan === "intermedio" ? "Intermedio" : "Básico",
              apps: appLabels,
              status: "Activa",
              startedAt: new Date().toLocaleDateString("es-PE", { day: "2-digit", month: "short", year: "numeric" }),
              renewsAt: "-",
              amount: plan === "premium" ? 140 : plan === "intermedio" ? 100 : 60,
              renewal: "-",
            };
            setDbSubscriptions((prev) => [newRow, ...(prev || [])]);
          }}
        />
      </main>
    </div>
  );
}
