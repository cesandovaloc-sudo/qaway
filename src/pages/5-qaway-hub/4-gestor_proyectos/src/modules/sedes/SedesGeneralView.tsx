import React, { useMemo, useState, useEffect, useRef } from 'react';
import {
  Building2,
  Building,
  MapPin,
  Globe2,
  Layers,
  BarChart3,
  TrendingUp,
  Maximize2,
  Minimize2,
  Compass,
  ChevronRight,
  ChevronDown,
  ArrowUpDown,
  PanelRightOpen,
} from 'lucide-react';
import PERU_GEOJSON from '../../../Bases de Datos/geocoding/New/peru_departamental_simple.json';
import 'leaflet/dist/leaflet.css';
import PeruChoroplethView from './PeruChoroplethView';
import PeruPowerBIMapView from './PeruPowerBIMapView';
import PeruEChartsPowerBI from './PeruEChartsPowerBI';
import { listarAreasParaJerarquia } from '../../services/organizacionJerarquiaLectura';

type CaratulaMapMode = 'macro' | 'geo-real' | 'tematico-regional' | 'powerbi-analitico' | 'echarts-powerbi';

const REGION_CENTERS: Record<string, [number, number]> = {
  AMAZONAS: [-5.5, -78.2],
  ANCASH: [-9.5, -77.5],
  APURIMAC: [-14.1, -73.0],
  AREQUIPA: [-16.2, -71.8],
  AYACUCHO: [-13.6, -74.2],
  CAJAMARCA: [-6.8, -78.6],
  CALLAO: [-12.05, -77.12],
  CUSCO: [-13.3, -71.8],
  HUANCAVELICA: [-12.9, -75.0],
  HUANUCO: [-9.6, -75.8],
  ICA: [-14.3, -75.5],
  JUNIN: [-11.5, -75.1],
  'LA LIBERTAD': [-8.0, -78.5],
  LAMBAYEQUE: [-6.4, -79.8],
  'LIMA METROPOLITANA': [-12.05, -77.03],
  'LIMA PROVINCIAS': [-11.8, -76.8],
  LIMA: [-11.8, -76.8],
  LORETO: [-4.2, -74.5],
  'MADRE DE DIOS': [-12.3, -70.5],
  MOQUEGUA: [-17.0, -70.9],
  PASCO: [-10.5, -75.5],
  PIURA: [-5.0, -80.2],
  PUNO: [-15.0, -70.0],
  'SAN MARTIN': [-6.8, -76.7],
  TACNA: [-17.8, -70.3],
  TUMBES: [-3.8, -80.5],
  UCAYALI: [-9.0, -73.8],
};

const normRegKey = (val: any = '') =>
  String(val || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').trim().toUpperCase();

const toGeoDepKey = (val: any = '') => {
  const k = normRegKey(val);
  if (k.includes('CALLAO')) return 'CALLAO';
  if (k.includes('LIMA')) return 'LIMA';
  return k;
};

const getProgressFillColor = (progress: number | undefined): string => {
  if (progress === undefined) return '#e2e8f0'; // Sin asignación
  if (progress >= 80) return '#16a36a'; // Cumple
  if (progress > 0) return '#f59e0b'; // En proceso
  return '#94a3b8'; // Pendiente (0%)
};

interface SedesGeneralViewProps {
  items?: any[];
  unidades?: any[];
  onSelectSede?: (sede: any) => void;
}

const PERU_BOUNDS: [[number, number], [number, number]] = [
  [-18.35, -81.35],
  [-0.03, -68.65],
];

const MACRO_BOUNDS: Record<string, [[number, number], [number, number]]> = {
  norte: [[-8.6, -81.4], [-0.03, -75.0]],
  centro: [[-14.5, -78.5], [-8.0, -73.0]],
  sur: [[-18.35, -75.5], [-12.5, -68.6]],
  todas: PERU_BOUNDS,
};

export default function SedesGeneralView({
  items = [],
  unidades = [],
  onSelectSede,
  onUpdateProgress,
  renderEmbeddedListaTable,
  selectedItem,
  tenantId,
}: SedesGeneralViewProps & {
  onUpdateProgress?: (sedeId: string, nextProgress: number) => void;
  renderEmbeddedListaTable: () => React.ReactNode;
  selectedItem?: { id: string; name: string; region?: string | undefined } | null | undefined;
  tenantId?: string | null;
}) {
  const mapContainerRef = useRef<HTMLDivElement>(null);
  const leafletMapRef = useRef<any>(null);
  const geoJsonLayerRef = useRef<any>(null);
  const pinsLayerGroupRef = useRef<any>(null);
  const leafletModRef = useRef<any>(null);
  const geoContainerRef = useRef<HTMLDivElement>(null);
  const geoMapRef = useRef<any>(null);
  const [activeMacro, setActiveMacro] = useState<string>('todas');
  const [forceMapView, setForceMapView] = useState(false);
  const [selectedEntityId, setSelectedEntityId] = useState<string | null>(null);
  const [expandedDreKey, setExpandedDreKey] = useState<string | null>(null);
  const [editingProgressId, setEditingProgressId] = useState<string | null>(null);
  const [editingProgressVal, setEditingProgressVal] = useState<string>('');
  const [listSortField, setListSortField] = useState<'name' | 'estado' | 'progress' | null>(null);
  const [listSortDir, setListSortDir] = useState<'asc' | 'desc'>('asc');
  const [mapMode, setMapMode] = useState<CaratulaMapMode>('macro');
  const [mapReady, setMapReady] = useState(0);
  const [isMapFullscreen, setIsMapFullscreen] = useState(false);
  const [areasOrganigrama, setAreasOrganigrama] = useState<any[]>([]);

  useEffect(() => {
    if (!tenantId) {
      setAreasOrganigrama([]);
      return;
    }
    let alive = true;
    listarAreasParaJerarquia(tenantId)
      .then((res) => {
        if (!alive) return;
        setAreasOrganigrama(Array.isArray(res?.unidades) ? res.unidades : []);
      })
      .catch(() => {
        if (!alive) return;
        setAreasOrganigrama([]);
      });
    return () => {
      alive = false;
    };
  }, [tenantId]);

  // Anchos móviles de columnas (Columna 2 por defecto a 280px, igual al panel analítico de Vista Mapa)
  const wrapperRef = useRef<HTMLDivElement>(null);
  const col3SectionRef = useRef<HTMLElement>(null);
  const [col2Width, setCol2Width] = useState<number>(() => {
    try {
      const saved = Number(localStorage.getItem('qaway-caratula-col2-w'));
      return Number.isFinite(saved) && saved >= 220 && saved <= 440 ? saved : 280;
    } catch {
      return 280;
    }
  });
  const [col3Width, setCol3Width] = useState<number | null>(() => {
    try {
      const saved = Number(localStorage.getItem('qaway-caratula-col3-w'));
      return Number.isFinite(saved) && saved >= 260 && saved <= 640 ? saved : null;
    } catch {
      return null;
    }
  });
  const [hoveredDivider, setHoveredDivider] = useState<1 | 2 | null>(null);
  const [activeDivider, setActiveDivider] = useState<1 | 2 | null>(null);

  const startColResize = (divider: 1 | 2, e: React.MouseEvent) => {
    e.preventDefault();
    const startX = e.clientX;
    const startCol2 = col2Width;
    const startCol3 = col3Width ?? (col3SectionRef.current?.getBoundingClientRect().width || 360);
    setActiveDivider(divider);
    document.body.style.cursor = 'col-resize';
    document.body.style.userSelect = 'none';

    const onMove = (ev: MouseEvent) => {
      const dx = ev.clientX - startX;
      if (divider === 1) {
        const nextW = Math.min(440, Math.max(220, Math.round(startCol2 - dx)));
        setCol2Width(nextW);
        try {
          localStorage.setItem('qaway-caratula-col2-w', String(nextW));
        } catch {}
      } else {
        const nextW = Math.min(640, Math.max(260, Math.round(startCol3 - dx)));
        setCol3Width(nextW);
        try {
          localStorage.setItem('qaway-caratula-col3-w', String(nextW));
        } catch {}
      }
    };

    const onUp = () => {
      setActiveDivider(null);
      document.body.style.cursor = '';
      document.body.style.userSelect = '';
      window.removeEventListener('mousemove', onMove);
      window.removeEventListener('mouseup', onUp);
    };

    window.addEventListener('mousemove', onMove);
    window.addEventListener('mouseup', onUp);
  };

  // Mapa rápido de avance desde items reales del cronograma (por nombre de sede/región)
  const itemsProgressByName = useMemo(() => {
    const map = new Map<string, number>();
    if (Array.isArray(items)) {
      items.forEach((it: any) => {
        if (it?.name && typeof it.progress === 'number') {
          map.set(normRegKey(it.name), Math.round(it.progress));
        }
      });
    }
    return map;
  }, [items]);

  // 1. Datos completos de entidades vinculadas a Supabase (gp_sedes) con fallback
  const entidadesAsignadas = useMemo(() => {
    if (unidades && unidades.length > 0) {
      return unidades.map((u: any, idx: number) => {
        const uType = (u.unitType || '').toLowerCase();
        const esMatriz = uType === 'sede_principal' || uType === 'central' || uType === 'regional' || uType === 'matriz';
        const reg = u.region || '';
        const rNorm = normRegKey(reg);
        let macro = 'centro';
        if (['TUMBES', 'PIURA', 'LAMBAYEQUE', 'LA LIBERTAD', 'CAJAMARCA', 'AMAZONAS', 'SAN MARTIN', 'LORETO'].includes(rNorm)) {
          macro = 'norte';
        } else if (['AREQUIPA', 'MOQUEGUA', 'TACNA', 'PUNO', 'CUSCO', 'APURIMAC', 'MADRE DE DIOS'].includes(rNorm)) {
          macro = 'sur';
        }

        const matchedPct = itemsProgressByName.get(normRegKey(u.name));
        const fallbackPct = typeof u.progress === 'number'
          ? u.progress
          : 0;
        const progress = matchedPct !== undefined ? matchedPct : fallbackPct;
        const estadoAvance = progress >= 80 ? 'Cumple' : progress > 0 ? 'En proceso' : 'Pendiente';

        return {
          id: u.id || `u-${idx + 1}`,
          name: u.name,
          code: u.code || (esMatriz ? 'MATRIZ' : 'SEDE'),
          type: esMatriz ? 'Matriz' : 'Sede',
          unitType: u.unitType || (esMatriz ? 'sede_principal' : 'sucursal'),
          region: reg,
          macro: macro,
          progress,
          estadoAvance,
          estado: progress >= 80 ? 'Activa' : progress > 0 ? 'En proceso' : 'Inactiva',
          lat: typeof u.lat === 'number' ? u.lat : typeof u.latitude === 'number' ? u.latitude : undefined,
          lng: typeof u.lng === 'number' ? u.lng : typeof u.longitude === 'number' ? u.longitude : undefined,
        };
      });
    }

    // Sin unidades del tenant: carátula vacía, nunca sedes de otro tenant.
    return [];
  }, [unidades, itemsProgressByName]);

  // Avance consolidado por departamento calculado directamente desde entidadesAsignadas (tablas reales)
  const regionStats = useMemo(() => {
    const acc = new Map<string, { sum: number; count: number }>();
    entidadesAsignadas.forEach((ent) => {
      const depKey = toGeoDepKey(ent.region || ent.name);
      if (!depKey) return;
      const cur = acc.get(depKey) || { sum: 0, count: 0 };
      cur.sum += typeof ent.progress === 'number' ? ent.progress : 0;
      cur.count += 1;
      acc.set(depKey, cur);
    });
    const result = new Map<string, { progress: number; count: number; estado: string }>();
    acc.forEach((v, k) => {
      const progress = Math.round(v.sum / v.count);
      const estado = progress >= 80 ? 'Cumple' : progress > 0 ? 'En proceso' : 'Pendiente';
      result.set(k, { progress, count: v.count, estado });
    });
    return result;
  }, [entidadesAsignadas]);

  // 2. Conteos por macrorregión y resumen compacto SOLO sobre DREs / Sedes Matrices
  const macroStats = useMemo(() => {
    const matrizOnly = entidadesAsignadas.filter((e) => e.type === 'Matriz');
    const source = matrizOnly.length > 0 ? matrizOnly : entidadesAsignadas;
    const calc = (m: string) => {
      const list = source.filter((e) => e.macro === m);
      const regs = new Set(list.map((e) => normRegKey(e.region)));
      return { regions: regs.size, entities: list.length };
    };
    const totalCumple = source.filter((e) => e.progress >= 80).length;
    const totalProceso = source.filter((e) => e.progress > 0 && e.progress < 80).length;
    const avg = source.length
      ? Math.round(source.reduce((s, e) => s + e.progress, 0) / source.length)
      : 0;
    return {
      norte: calc('norte'),
      centro: calc('centro'),
      sur: calc('sur'),
      totalCumple,
      totalProceso,
      totalDres: source.length,
      avg,
    };
  }, [entidadesAsignadas]);

  // Detección automática de Sede Única (ej. solo Sede Central, sin despliegue operativo nacional)
  const singleSedeInfo = useMemo(() => {
    if (!unidades || unidades.length === 0) {
      return { isSingle: false, central: null as any, areas: [] as any[] };
    }
    const rootUnits = unidades.filter((u: any) => !u.parentUnitId);
    const distinctRegions = new Set(
      unidades.map((u: any) => toGeoDepKey(u.region || '')).filter(Boolean)
    );
    const isSingle =
      rootUnits.length === 1 || (unidades.length === 1 && distinctRegions.size <= 1);
    if (!isSingle) {
      return { isSingle: false, central: null as any, areas: [] as any[] };
    }

    const centralRaw = rootUnits[0] || unidades[0];
    const centralEnt =
      entidadesAsignadas.find((e) => e.id === centralRaw?.id) || entidadesAsignadas[0];

    // 1. Sub-unidades / áreas registradas dentro de la Sede Central
    const childUnits = unidades.filter(
      (u: any) => u.parentUnitId && u.parentUnitId === centralRaw?.id
    );
    const areasFromUnits = childUnits.map((u: any, idx: number) => {
      const ent = entidadesAsignadas.find((e) => e.id === u.id);
      const pct = ent?.progress ?? (typeof u.progress === 'number' ? Math.round(u.progress) : 0);
      return {
        id: u.id || `area-${idx}`,
        code: u.code || `A-${idx + 1}`,
        name: u.name || 'Área',
        responsable: u.gestor || 'Sin responsable',
        countLabel: 'Área operativa',
        progress: pct,
        estado: pct >= 80 ? 'Cumple' : pct > 0 ? 'En proceso' : 'Pendiente',
        raw: u,
      };
    });

    if (areasFromUnits.length > 0) {
      return { isSingle: true, central: centralEnt, areas: areasFromUnits };
    }

    // 1b. Áreas del organigrama desde gp_areas (cuando la empresa opera en sede única)
    if (areasOrganigrama.length > 0) {
      const areasFromGp = areasOrganigrama.map((a: any, idx: number) => {
        const matchedPct = itemsProgressByName.get(normRegKey(a.nombre || a.name || ''));
        const pct = matchedPct !== undefined ? matchedPct : 0;
        return {
          id: a.id || `gp-area-${idx}`,
          code: a.codigo || a.code || `A-${idx + 1}`,
          name: a.nombre || a.name || 'Área',
          responsable: 'Sin responsable',
          countLabel: a.parentUnitId ? 'Sub-área' : 'Área principal',
          progress: pct,
          estado: pct >= 80 ? 'Cumple' : pct > 0 ? 'En proceso' : 'Pendiente',
          raw: a,
        };
      });
      return { isSingle: true, central: centralEnt, areas: areasFromGp };
    }

    // 2. Si la Sede Central aún no tiene sub-áreas en gp_sedes, agrupar por componentes/ítems raíz reales
    const rootItems = Array.isArray(items)
      ? items.filter((it: any) => !it.parentId && it.id !== centralRaw?.id)
      : [];
    const areasFromItems = rootItems.slice(0, 12).map((it: any, idx: number) => {
      const childCount = Array.isArray(items)
        ? items.filter((c: any) => c.parentId === it.id).length
        : 0;
      const pct = typeof it.progress === 'number' ? Math.round(it.progress) : 0;
      const resp =
        (Array.isArray(it.gestores) && it.gestores.length > 0 ? it.gestores[0] : it.gestor) ||
        centralRaw?.gestor ||
        'Equipo Central';
      return {
        id: it.id || `comp-${idx}`,
        code: it.code || `${idx + 1}`,
        name: it.name || 'Componente',
        responsable: resp,
        countLabel: childCount > 0 ? `${childCount} entregable(s)` : 'Bloque principal',
        progress: pct,
        estado:
          it.status === 'Con retraso'
            ? 'Con retraso'
            : pct >= 80
              ? 'Cumple'
              : pct > 0
                ? 'En proceso'
                : 'Pendiente',
        raw: it,
      };
    });

    return { isSingle: true, central: centralEnt, areas: areasFromItems };
  }, [unidades, entidadesAsignadas, items, areasOrganigrama, itemsProgressByName]);

  const showSingleAreasLayout = singleSedeInfo.isSingle && !forceMapView;

  // 3. Inicialización del Mapa de Leaflet con fitBounds centrado en Perú
  useEffect(() => {
    if (!mapContainerRef.current) return;
    let isCancelled = false;
    let ro: ResizeObserver | null = null;

    import('leaflet').then((LModule) => {
      if (isCancelled || !mapContainerRef.current) return;
      const L = (LModule as any).default || LModule;

      if ((mapContainerRef.current as any)._leaflet_id && leafletMapRef.current) {
        leafletMapRef.current.remove();
        leafletMapRef.current = null;
      }
      (mapContainerRef.current as any)._leaflet_id = null;

      const map = L.map(mapContainerRef.current, {
        center: [-9.19, -75.0152],
        zoom: 5,
        minZoom: 4,
        maxZoom: 12,
        zoomControl: true,
      });

      L.tileLayer('https://server.arcgisonline.com/ArcGIS/rest/services/Canvas/World_Light_Gray_Base/MapServer/tile/{z}/{y}/{x}', {
        attribution: 'Esri Light Gray Base',
        maxZoom: 16,
      }).addTo(map);

      leafletModRef.current = L;
      const pinsGroup = L.layerGroup().addTo(map);
      pinsLayerGroupRef.current = pinsGroup;

      let geoJsonLayer: any = null;
      try {
        geoJsonLayer = L.geoJSON(PERU_GEOJSON as any, {
          style: () => ({
            fillColor: '#e2e8f0',
            weight: 1.2,
            opacity: 1,
            color: '#ffffff',
            fillOpacity: 0.85,
          }),
        }).addTo(map);
      } catch (err) {
        console.warn('Error cargando GeoJSON territorial:', err);
      }

      // Calibrar encuadre exacto sobre Perú usando los límites del polígono GeoJSON
      const peruBounds = geoJsonLayer && geoJsonLayer.getBounds && geoJsonLayer.getBounds().isValid()
        ? geoJsonLayer.getBounds()
        : L.latLngBounds(PERU_BOUNDS);

      const fitPeru = () => {
        if (!map || isCancelled) return;
        map.invalidateSize();
        map.fitBounds(peruBounds, { padding: [16, 16], maxZoom: 6 });
      };

      fitPeru();
      requestAnimationFrame(fitPeru);
      setTimeout(fitPeru, 120);
      setTimeout(fitPeru, 350);

      // ResizeObserver para mantener el mapa siempre adaptado sin desbordamientos ni saltos
      if (typeof ResizeObserver !== 'undefined' && mapContainerRef.current) {
        ro = new ResizeObserver(() => {
          if (!map || isCancelled) return;
          map.invalidateSize();
        });
        ro.observe(mapContainerRef.current);
      }

      leafletMapRef.current = map;
      geoJsonLayerRef.current = geoJsonLayer;
      setMapReady((v) => v + 1);
    });

    return () => {
      isCancelled = true;
      if (ro) {
        ro.disconnect();
        ro = null;
      }
      if (leafletMapRef.current) {
        leafletMapRef.current.remove();
        leafletMapRef.current = null;
      }
      geoJsonLayerRef.current = null;
      pinsLayerGroupRef.current = null;
    };
  }, []);

  // Sincroniza colores por avance real (desde tablas), tooltips, pines reales y selección en mapa Leaflet
  useEffect(() => {
    const map = leafletMapRef.current;
    const L = leafletModRef.current;
    if (!map || !geoJsonLayerRef.current) return;

    const selectedRegKey = selectedItem ? toGeoDepKey(selectedItem.region || selectedItem.name || '') : '';
    let matchedLayer: any = null;

    geoJsonLayerRef.current.eachLayer((layer: any) => {
      const depRaw = layer?.feature?.properties?.NOMBDEP || layer?.feature?.properties?.name || '';
      const depNorm = toGeoDepKey(depRaw);
      const stat = regionStats.get(depNorm);
      const fillColor = getProgressFillColor(stat?.progress);

      const isMatch = Boolean(
        selectedRegKey &&
          (depNorm === selectedRegKey || selectedRegKey.includes(depNorm) || depNorm.includes(selectedRegKey))
      );
      if (isMatch) matchedLayer = layer;

      layer.setStyle?.(
        isMatch
          ? { fillColor, weight: 2.5, color: '#0f172a', fillOpacity: 0.95 }
          : { fillColor, weight: 1.2, color: '#ffffff', fillOpacity: 0.85 }
      );

      const tooltipHtml = stat
        ? `<div style="font-family:inherit;font-size:12px;line-height:1.4;">
             <strong style="color:#0f172a;">${depRaw}</strong><br/>
             <span style="color:#64748b;">Avance:</span> <b>${stat.progress}%</b><br/>
             <span style="color:#64748b;">Estado:</span> <b style="color:${fillColor};">${stat.estado}</b><br/>
             <span style="color:#64748b;">Sedes:</span> <b>${stat.count}</b>
           </div>`
        : `<div style="font-family:inherit;font-size:12px;line-height:1.4;">
             <strong style="color:#0f172a;">${depRaw}</strong><br/>
             <span style="color:#64748b;">Sin asignación</span>
           </div>`;

      layer.unbindTooltip?.();
      layer.bindTooltip?.(tooltipHtml, { sticky: true });
    });

    if (pinsLayerGroupRef.current && L) {
      pinsLayerGroupRef.current.clearLayers();
      const matrizPins = entidadesAsignadas.filter((e) => e.type === 'Matriz');
      matrizPins.forEach((ent) => {
        const regKey = normRegKey(ent.region);
        const geoKey = toGeoDepKey(ent.region);
        const coords: [number, number] | undefined =
          typeof ent.lat === 'number' && typeof ent.lng === 'number'
            ? [ent.lat, ent.lng]
            : REGION_CENTERS[regKey] || REGION_CENTERS[geoKey];
        if (!coords) return;

        const pinBg = getProgressFillColor(ent.progress);
        const iconHtml = `<div style="background:${pinBg};color:#ffffff;width:20px;height:20px;border-radius:50%;display:grid;place-items:center;border:2px solid #ffffff;box-shadow:0 2px 6px rgba(0,0,0,0.3);"><svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0Z"/><circle cx="12" cy="10" r="3"/></svg></div>`;
        const customIcon = L.divIcon({
          html: iconHtml,
          className: 'sd-map-pin',
          iconSize: [20, 20],
          iconAnchor: [10, 10],
        });
        L.marker(coords, { icon: customIcon })
          .bindTooltip(`${ent.name} · ${ent.progress}% (${ent.estadoAvance})`, { direction: 'top', offset: [0, -10] })
          .addTo(pinsLayerGroupRef.current);
      });
    }

    if (selectedItem) {
      if (matchedLayer?.getBounds?.().isValid?.()) {
        map.flyToBounds(matchedLayer.getBounds(), {
          duration: 0.65,
          easeLinearity: 0.2,
          padding: [28, 28],
          maxZoom: 7,
        });
      } else if (REGION_CENTERS[selectedRegKey]) {
        map.flyTo(REGION_CENTERS[selectedRegKey], 7, { duration: 0.65 });
      }
    }
  }, [mapReady, regionStats, entidadesAsignadas, selectedItem?.id]);

  // Animación suave de cámara en Leaflet al seleccionar macrorregión (sin saltos de pantalla)
  const handleMacroClick = (macroKey: string, e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    const next = activeMacro === macroKey ? 'todas' : macroKey;
    setActiveMacro(next);

    if (leafletMapRef.current) {
      const bounds = MACRO_BOUNDS[next] || MACRO_BOUNDS.todas;
      leafletMapRef.current.flyToBounds(bounds, {
        duration: 0.65,
        easeLinearity: 0.2,
        padding: [20, 20],
      });
    }
  };

  const filteredEntidades = useMemo(() => {
    if (activeMacro === 'todas') return entidadesAsignadas;
    return entidadesAsignadas.filter((e) => e.macro.toLowerCase() === activeMacro.toLowerCase());
  }, [entidadesAsignadas, activeMacro]);

  // Filas georreferenciadas para las 4 vistas analíticas/geográficas dentro de la cápsula
  const mapRows = useMemo(() => {
    const source = filteredEntidades.length > 0 ? filteredEntidades : entidadesAsignadas;
    return source.map((ent, idx) => {
      const rKey = normRegKey(ent.region);
      const center = REGION_CENTERS[rKey] || [-9.2, -75.0];
      const seed = (ent.id?.charCodeAt(ent.id.length - 1) || idx) % 15 - 7;
      const seed2 = (ent.id?.charCodeAt(0) || idx) % 15 - 7;
      const progress = typeof ent.progress === 'number' ? ent.progress : 0;
      const state = ent.estadoAvance || (progress >= 80 ? 'Cumple' : progress > 0 ? 'En proceso' : 'Pendiente');
      const coords: [number, number] =
        typeof ent.lat === 'number' && typeof ent.lng === 'number'
          ? [ent.lat, ent.lng]
          : [center[0] + seed * 0.06, center[1] + seed2 * 0.06];
      return {
        ...ent,
        progress,
        state,
        coords,
      };
    });
  }, [filteredEntidades, entidadesAsignadas]);

  // Recalcular tamaño del mapa Macrorregional al volver a él o cambiar fullscreen
  useEffect(() => {
    if (mapMode === 'macro' && leafletMapRef.current) {
      setTimeout(() => leafletMapRef.current?.invalidateSize(), 120);
    }
  }, [mapMode, isMapFullscreen]);

  // Inicializar Mapa Geográfico Satelital (Vista 2) dentro de la cápsula
  useEffect(() => {
    if (mapMode !== 'geo-real' || !geoContainerRef.current) return;
    let cancelled = false;

    import('leaflet').then((LModule) => {
      if (cancelled || !geoContainerRef.current) return;
      const L = (LModule as any).default || LModule;

      if ((geoContainerRef.current as any)._leaflet_id && geoMapRef.current) {
        geoMapRef.current.remove();
        geoMapRef.current = null;
      }
      (geoContainerRef.current as any)._leaflet_id = null;

      const map = L.map(geoContainerRef.current, {
        center: [-9.19, -75.0152],
        zoom: 5,
        minZoom: 4,
        maxZoom: 14,
        zoomControl: true,
        attributionControl: false,
      });

      L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
        maxZoom: 18,
      }).addTo(map);

      mapRows.forEach((row) => {
        const pinColor = row.state === 'Cumple' ? '#00b96b' : row.state === 'En proceso' ? '#fa8c16' : '#ef4444';
        const icon = L.divIcon({
          html: `<div class="qaway-map-pin" style="--pin-color: ${pinColor}"></div>`,
          className: 'qaway-div-icon',
          iconSize: [18, 18],
          iconAnchor: [9, 9],
          popupAnchor: [0, -10],
        });
        const popupHtml = `
          <div style="font-family: inherit; font-size: 12px; min-width: 150px;">
            <strong style="color: #0f172a;">${row.name}</strong><br/>
            <span style="color: #64748b;">Región:</span> <b>${row.region}</b><br/>
            <span style="color: #64748b;">Estado:</span> <b style="color: ${pinColor};">${row.estado}</b>
          </div>
        `;
        L.marker(row.coords, { icon }).addTo(map).bindPopup(popupHtml);
      });

      geoMapRef.current = map;
      setTimeout(() => map.invalidateSize(), 150);
    });

    return () => {
      cancelled = true;
      if (geoMapRef.current) {
        geoMapRef.current.remove();
        geoMapRef.current = null;
      }
    };
  }, [mapMode, mapRows, isMapFullscreen]);

  // Agrupación jerárquica por Sede Matriz (colapsada por defecto, acordeón)
  const groupedDres = useMemo(() => {
    const groups = new Map<string, { key: string; matriz: any | null; sedes: any[] }>();
    filteredEntidades.forEach((ent) => {
      const regKey = normRegKey(ent.region) || 'GENERAL';
      if (!groups.has(regKey)) {
        groups.set(regKey, { key: regKey, matriz: null, sedes: [] });
      }
      const g = groups.get(regKey)!;
      if (ent.type === 'Matriz' && !g.matriz) {
        g.matriz = ent;
      } else {
        g.sedes.push(ent);
      }
    });

    return Array.from(groups.values()).map((g, idx) => {
      const allInGroup = g.matriz ? [g.matriz, ...g.sedes] : g.sedes;
      const avgProgress = allInGroup.length
        ? Math.round(allInGroup.reduce((s, x) => s + (x.progress || 0), 0) / allInGroup.length)
        : 0;
      const matrizEntity = g.matriz || {
        id: `matriz-group-${g.key}`,
        name: `Sede Matriz ${g.key}`,
        code: `MATRIZ-${g.key}`,
        type: 'Matriz',
        unitType: 'matriz',
        region: g.sedes[0]?.region || g.key,
        progress: avgProgress,
      };
      const estadoAvance = avgProgress >= 80 ? 'Cumple' : avgProgress > 0 ? 'En proceso' : 'Pendiente';
      return {
        index: idx + 1,
        key: g.key,
        matriz: { ...matrizEntity, progress: avgProgress, estadoAvance },
        sedes: g.sedes,
      };
    });
  }, [filteredEntidades]);

  return (
    <div
      ref={wrapperRef}
      className="sd-caratula-wrapper"
      style={{
        display: 'grid',
        gridTemplateColumns: showSingleAreasLayout
          ? `minmax(360px, 1.15fr) 10px ${col3Width ? `${col3Width}px` : 'minmax(320px, 1fr)'}`
          : `minmax(280px, 1fr) 10px ${col2Width}px 10px ${col3Width ? `${col3Width}px` : 'minmax(260px, 0.62fr)'}`,
        gap: 0,
        padding: '10px 14px',
        flex: '1 1 0%',
        height: '100%',
        minHeight: 0,
        maxHeight: '100%',
        boxSizing: 'border-box',
        width: '100%',
        overflow: 'hidden',
      }}
    >
      {/* =========================================================================
          COLUMNA 1: Cápsula del Mapa Oficial (100% de altura, sin título superior)
          Aloja las 5 vistas interactivas + dock flotante
          ========================================================================= */}
      <section style={{
        background: '#ffffff',
        border: '1px solid #e2e8f0',
        borderRadius: '14px',
        padding: showSingleAreasLayout ? '16px' : '8px',
        boxShadow: '0 1px 3px rgba(15,23,42,0.04)',
        display: 'flex',
        flexDirection: 'column',
        height: '100%',
        minHeight: 0,
        boxSizing: 'border-box',
        overflow: 'hidden',
      }}>
        {showSingleAreasLayout && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '14px', height: '100%', minHeight: 0 }}>
            {/* Cabecera de Sede Central */}
            <div style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: '12px',
              padding: '12px 14px',
              borderRadius: '12px',
              background: '#f8fafc',
              border: '1px solid #e2e8f0',
              flexWrap: 'wrap',
            }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '12px', minWidth: 0 }}>
                <div style={{
                  width: 40,
                  height: 40,
                  borderRadius: '10px',
                  background: '#dbeafe',
                  color: '#1d4ed8',
                  display: 'grid',
                  placeItems: 'center',
                  flexShrink: 0,
                }}>
                  <Building2 size={20} />
                </div>
                <div style={{ minWidth: 0 }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                    <h3 style={{ margin: 0, fontSize: '14.5px', fontWeight: 700, color: '#0f172a' }}>
                      {singleSedeInfo.central?.name || 'Sede Central'}
                    </h3>
                    <span style={{
                      fontSize: '11.5px',
                      fontWeight: 600,
                      padding: '2px 8px',
                      borderRadius: '999px',
                      background: '#eff6ff',
                      color: '#1d4ed8',
                      border: '1px solid #bfdbfe',
                    }}>
                      {singleSedeInfo.central?.region || 'Sede Única'}
                    </span>
                  </div>
                  <p style={{ margin: '2px 0 0', fontSize: '12px', color: '#64748b' }}>
                    Vista operativa por áreas · {singleSedeInfo.areas.length} bloque(s) · Avance global {singleSedeInfo.central?.progress ?? macroStats.avg}%
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={() => {
                  setForceMapView(true);
                  setTimeout(() => leafletMapRef.current?.invalidateSize(), 80);
                }}
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '6px',
                  height: '32px',
                  padding: '0 12px',
                  borderRadius: '8px',
                  border: '1px solid #cbd5e1',
                  background: '#ffffff',
                  color: '#334155',
                  fontSize: '12.5px',
                  fontWeight: 600,
                  cursor: 'pointer',
                }}
              >
                <MapPin size={14} />
                <span>Ver en mapa</span>
              </button>
            </div>

            {/* Cuadrícula de Áreas / Bloques */}
            <div style={{ flex: '1 1 0%', minHeight: 0, overflowY: 'auto', paddingRight: '2px' }}>
              {singleSedeInfo.areas.length === 0 ? (
                <div style={{
                  height: '100%',
                  minHeight: '180px',
                  borderRadius: '12px',
                  border: '1px dashed #cbd5e1',
                  background: '#f8fafc',
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: '6px',
                  padding: '24px',
                  textAlign: 'center',
                }}>
                  <Layers size={24} color="#64748b" />
                  <strong style={{ fontSize: '13.5px', color: '#0f172a' }}>
                    Sede Central sin áreas o componentes aún
                  </strong>
                  <span style={{ fontSize: '12px', color: '#64748b', maxWidth: '340px' }}>
                    Registra áreas en Organización o componentes en el Cronograma para visualizarlos aquí en tarjetas.
                  </span>
                </div>
              ) : (
                <div style={{
                  display: 'grid',
                  gridTemplateColumns: 'repeat(auto-fill, minmax(190px, 1fr))',
                  gap: '10px',
                }}>
                  {singleSedeInfo.areas.map((area) => {
                    const isSelected = selectedEntityId === area.id || selectedItem?.id === area.id;
                    const barColor = getProgressFillColor(area.progress);
                    const badgeBg =
                      area.progress >= 80
                        ? '#dcfce7'
                        : area.estado === 'Con retraso'
                          ? '#fee2e2'
                          : area.progress > 0
                            ? '#fef3c7'
                            : '#f1f5f9';
                    const badgeFg =
                      area.progress >= 80
                        ? '#15803d'
                        : area.estado === 'Con retraso'
                          ? '#b91c1c'
                          : area.progress > 0
                            ? '#b45309'
                            : '#475569';

                    return (
                      <button
                        key={area.id}
                        type="button"
                        onClick={() => {
                          setSelectedEntityId((prev) => (prev === area.id ? null : area.id));
                          onSelectSede?.(area.raw);
                        }}
                        style={{
                          textAlign: 'left',
                          padding: '12px 13px',
                          borderRadius: '12px',
                          border: isSelected ? '1.5px solid #2563eb' : '1px solid #e2e8f0',
                          background: isSelected ? '#eff6ff' : '#ffffff',
                          boxShadow: isSelected
                            ? '0 4px 12px rgba(37, 99, 235, 0.14)'
                            : '0 1px 2px rgba(15, 23, 42, 0.04)',
                          display: 'flex',
                          flexDirection: 'column',
                          justifyContent: 'space-between',
                          gap: '10px',
                          cursor: 'pointer',
                          transition: 'border-color 0.15s ease, box-shadow 0.15s ease',
                        }}
                      >
                        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '6px', width: '100%' }}>
                          <span style={{ fontSize: '11.5px', fontWeight: 700, color: '#64748b' }}>
                            {area.code}
                          </span>
                          <span style={{
                            fontSize: '11.5px',
                            fontWeight: 600,
                            padding: '2px 8px',
                            borderRadius: '999px',
                            background: badgeBg,
                            color: badgeFg,
                          }}>
                            {area.estado}
                          </span>
                        </div>

                        <div>
                          <div style={{
                            fontSize: '13.5px',
                            fontWeight: 700,
                            color: '#0f172a',
                            lineHeight: 1.35,
                            display: '-webkit-box',
                            WebkitLineClamp: 2,
                            WebkitBoxOrient: 'vertical',
                            overflow: 'hidden',
                          }}>
                            {area.name}
                          </div>
                          <div style={{ fontSize: '12px', color: '#64748b', marginTop: '4px' }}>
                            {area.responsable} · {area.countLabel}
                          </div>
                        </div>

                        <div style={{ width: '100%' }}>
                          <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '12px', fontWeight: 600, color: '#334155', marginBottom: '4px' }}>
                            <span>Avance</span>
                            <span>{area.progress}%</span>
                          </div>
                          <div style={{ height: 6, borderRadius: 99, background: '#e2e8f0', overflow: 'hidden' }}>
                            <div style={{ width: `${area.progress}%`, height: '100%', background: barColor, borderRadius: 99 }} />
                          </div>
                        </div>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        )}

        {/* Cápsula del Mapa Oficial a 100% de alto */}
        <div style={{
          display: showSingleAreasLayout ? 'none' : 'flex',
          flex: '1 1 0%',
          height: '100%',
          minHeight: 0,
        }}>
          {/* Cápsula del Mapa Oficial (Aloja las 5 vistas interactivas sin alterar el diseño) */}
          <div style={isMapFullscreen ? {
            position: 'fixed',
            inset: '16px',
            zIndex: 2200,
            borderRadius: '14px',
            overflow: 'hidden',
            border: '1px solid #cbd5e1',
            background: '#ffffff',
            boxShadow: '0 25px 50px -12px rgba(15, 23, 42, 0.35)',
          } : {
            position: 'relative',
            borderRadius: '10px',
            overflow: 'hidden',
            border: '1px solid #e2e8f0',
            background: '#f8fafc',
            height: '100%',
            minHeight: 0,
            width: '100%',
          }}>
            {/* Vista 1: Cobertura por región (Carátula original) */}
            <div
              ref={mapContainerRef}
              style={{
                position: 'absolute',
                inset: 0,
                width: '100%',
                height: '100%',
                display: mapMode === 'macro' ? 'block' : 'none',
              }}
            />

            {/* Vista 2: Geográfico Satelital con Pines */}
            {mapMode === 'geo-real' && (
              <div
                ref={geoContainerRef}
                style={{ position: 'absolute', inset: 0, width: '100%', height: '100%' }}
              />
            )}

            {/* Vista 3: Temático Poligonal */}
            {mapMode === 'tematico-regional' && (
              <div style={{ position: 'absolute', inset: 0, width: '100%', height: '100%' }}>
                <PeruChoroplethView rows={mapRows} compact />
              </div>
            )}

            {/* Vista 4: Analítica Power BI (Burbujas Leaflet) */}
            {mapMode === 'powerbi-analitico' && (
              <div style={{ position: 'absolute', inset: 0, width: '100%', height: '100%' }}>
                <PeruPowerBIMapView rows={mapRows} compact />
              </div>
            )}

            {/* Vista 5: Power BI Analítica (Apache ECharts) */}
            {mapMode === 'echarts-powerbi' && (
              <div style={{ position: 'absolute', inset: 0, width: '100%', height: '100%' }}>
                <PeruEChartsPowerBI rows={mapRows} compact />
              </div>
            )}

            {/* Botón de retorno a Vista por Áreas cuando el proyecto es de Sede Única */}
            {singleSedeInfo.isSingle && forceMapView && (
              <button
                type="button"
                onClick={() => setForceMapView(false)}
                style={{
                  position: 'absolute',
                  top: 12,
                  right: 12,
                  zIndex: 600,
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '6px',
                  height: '32px',
                  padding: '0 12px',
                  borderRadius: '8px',
                  border: '1px solid #cbd5e1',
                  background: '#ffffff',
                  color: '#0f172a',
                  fontSize: '12.5px',
                  fontWeight: 600,
                  boxShadow: '0 2px 8px rgba(15,23,42,0.12)',
                  cursor: 'pointer',
                }}
              >
                <Layers size={14} />
                <span>Ver por áreas</span>
              </button>
            )}

            {/* DOCK FLOTANTE CON LAS 5 VISTAS DENTRO DE LA CÁPSULA */}
            <div className="sedes-floating-dock" role="tablist" aria-label="Vistas del Mapa en Carátula">
              <button
                type="button"
                className={`floating-dock-btn ${mapMode === 'macro' ? 'is-active' : ''}`}
                onClick={() => setMapMode('macro')}
                title="Vista 1: Cobertura por región"
                aria-label="Cobertura por región"
              >
                <Compass size={16} />
              </button>

              <button
                type="button"
                className={`floating-dock-btn ${mapMode === 'geo-real' ? 'is-active' : ''}`}
                onClick={() => setMapMode('geo-real')}
                title="Vista 2: Mapa Geográfico Satelital (Pines)"
                aria-label="Mapa Geográfico"
              >
                <Globe2 size={16} />
              </button>

              <button
                type="button"
                className={`floating-dock-btn ${mapMode === 'tematico-regional' ? 'is-active' : ''}`}
                onClick={() => setMapMode('tematico-regional')}
                title="Vista 3: Mapa Temático Poligonal (Regiones)"
                aria-label="Mapa Temático Poligonal"
              >
                <Layers size={16} />
              </button>

              <button
                type="button"
                className={`floating-dock-btn ${mapMode === 'powerbi-analitico' ? 'is-active' : ''}`}
                onClick={() => setMapMode('powerbi-analitico')}
                title="Vista 4: Tablero analítico (Power BI)"
                aria-label="Analítica Power BI"
              >
                <BarChart3 size={16} />
              </button>

              <button
                type="button"
                className={`floating-dock-btn ${mapMode === 'echarts-powerbi' ? 'is-active' : ''}`}
                onClick={() => setMapMode('echarts-powerbi')}
                title="Vista 5: Analítica Power BI (Apache ECharts)"
                aria-label="Power BI ECharts"
              >
                <TrendingUp size={16} />
              </button>

              <span className="floating-dock-divider" />

              <button
                type="button"
                className="floating-dock-btn"
                onClick={() => setIsMapFullscreen((v) => !v)}
                title={isMapFullscreen ? 'Salir de pantalla completa' : 'Ver mapa en pantalla completa'}
                aria-label="Pantalla Completa"
              >
                {isMapFullscreen ? <Minimize2 size={16} /> : <Maximize2 size={16} />}
              </button>
            </div>
          </div>
        </div>
      </section>

      {!showSingleAreasLayout && (
      <>
      {/* Divisor móvil invisible en reposo entre Mapa y Panel regional */}
      <div
        role="separator"
        aria-orientation="vertical"
        title="Arrastra para ajustar el ancho de columna"
        onMouseDown={(e) => startColResize(1, e)}
        onMouseEnter={() => setHoveredDivider(1)}
        onMouseLeave={() => setHoveredDivider((prev) => (prev === 1 ? null : prev))}
        style={{
          width: '10px',
          height: '100%',
          cursor: 'col-resize',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          background: 'transparent',
          userSelect: 'none',
        }}
      >
        <div
          style={{
            width: '2px',
            height: hoveredDivider === 1 || activeDivider === 1 ? '100%' : '36px',
            borderRadius: '99px',
            background:
              hoveredDivider === 1 || activeDivider === 1 ? '#3b82f6' : 'transparent',
            transition: 'background 0.15s ease, height 0.15s ease',
          }}
        />
      </div>

      {/* =========================================================================
          COLUMNA 2: Controles de Macrorregión, Leyenda y Resumen Compacto (280px inicial)
          ========================================================================= */}
      <aside style={{
        background: '#ffffff',
        border: '1px solid #e2e8f0',
        borderRadius: '14px',
        padding: '12px 11px',
        boxShadow: '0 1px 3px rgba(15,23,42,0.04)',
        display: 'flex',
        flexDirection: 'column',
        gap: '12px',
        height: '100%',
        minHeight: 0,
        boxSizing: 'border-box',
        overflowY: 'auto',
      }}>
        {/* 1. Cobertura por región */}
        <div>
          <h3 style={{ fontSize: '13px', fontWeight: 600, color: '#0f172a', margin: '0 0 8px', letterSpacing: '-0.01em' }}>
            Cobertura por región
          </h3>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
            <button
              type="button"
              onClick={(e) => handleMacroClick('norte', e)}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '10px',
                padding: '10px 12px',
                borderRadius: '10px',
                background: activeMacro === 'norte' ? '#eff6ff' : '#f8fafc',
                border: '1.5px solid',
                borderColor: activeMacro === 'norte' ? '#2563eb' : '#cbd5e1',
                boxShadow: activeMacro === 'norte' ? '0 3px 8px rgba(37,99,235,0.16)' : '0 1px 2px rgba(15,23,42,0.05)',
                cursor: 'pointer',
                textAlign: 'left',
                transition: 'all 0.15s ease',
                width: '100%',
              }}
            >
              <span style={{ width: '14px', height: '14px', borderRadius: '4px', background: '#1e40af', flexShrink: 0 }} />
              <div>
                <strong style={{ display: 'block', fontSize: '13px', fontWeight: 600, color: '#0f172a', lineHeight: 1.3 }}>Norte</strong>
                <small style={{ fontSize: '12px', color: '#475569', fontWeight: 500 }}>
                  {macroStats.norte.regions} regiones · {macroStats.norte.entities} sedes
                </small>
              </div>
            </button>

            <button
              type="button"
              onClick={(e) => handleMacroClick('centro', e)}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '10px',
                padding: '10px 12px',
                borderRadius: '10px',
                background: activeMacro === 'centro' ? '#eff6ff' : '#f8fafc',
                border: '1.5px solid',
                borderColor: activeMacro === 'centro' ? '#2563eb' : '#cbd5e1',
                boxShadow: activeMacro === 'centro' ? '0 3px 8px rgba(37,99,235,0.16)' : '0 1px 2px rgba(15,23,42,0.05)',
                cursor: 'pointer',
                textAlign: 'left',
                transition: 'all 0.15s ease',
                width: '100%',
              }}
            >
              <span style={{ width: '14px', height: '14px', borderRadius: '4px', background: '#3b82f6', flexShrink: 0 }} />
              <div>
                <strong style={{ display: 'block', fontSize: '13px', fontWeight: 600, color: '#0f172a', lineHeight: 1.3 }}>Centro</strong>
                <small style={{ fontSize: '12px', color: '#475569', fontWeight: 500 }}>
                  {macroStats.centro.regions} regiones · {macroStats.centro.entities} sedes
                </small>
              </div>
            </button>

            <button
              type="button"
              onClick={(e) => handleMacroClick('sur', e)}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '10px',
                padding: '10px 12px',
                borderRadius: '10px',
                background: activeMacro === 'sur' ? '#eff6ff' : '#f8fafc',
                border: '1.5px solid',
                borderColor: activeMacro === 'sur' ? '#2563eb' : '#cbd5e1',
                boxShadow: activeMacro === 'sur' ? '0 3px 8px rgba(37,99,235,0.16)' : '0 1px 2px rgba(15,23,42,0.05)',
                cursor: 'pointer',
                textAlign: 'left',
                transition: 'all 0.15s ease',
                width: '100%',
              }}
            >
              <span style={{ width: '14px', height: '14px', borderRadius: '4px', background: '#93c5fd', flexShrink: 0 }} />
              <div>
                <strong style={{ display: 'block', fontSize: '13px', fontWeight: 600, color: '#0f172a', lineHeight: 1.3 }}>Sur</strong>
                <small style={{ fontSize: '12px', color: '#475569', fontWeight: 500 }}>
                  {macroStats.sur.regions} regiones · {macroStats.sur.entities} sedes
                </small>
              </div>
            </button>
          </div>
        </div>

        {/* 2. Leyenda del mapa */}
        <div style={{
          background: '#f8fafc',
          border: '1px solid #e2e8f0',
          borderRadius: '10px',
          padding: '11px 12px',
        }}>
          <h3 style={{ fontSize: '13px', fontWeight: 600, color: '#0f172a', margin: '0 0 8px', letterSpacing: '-0.01em' }}>
            Leyenda del mapa
          </h3>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, minmax(0, 1fr))', gap: '6px 10px', fontSize: '12px', color: '#334155', fontWeight: 400 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '7px' }}>
              <span style={{ width: 15, height: 9, borderRadius: '2px', background: '#16a36a', flexShrink: 0 }} />
              <span>Cumple (≥80%)</span>
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '7px' }}>
              <span style={{ width: 15, height: 9, borderRadius: '2px', background: '#f59e0b', flexShrink: 0 }} />
              <span>En proceso</span>
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '7px' }}>
              <span style={{ width: 15, height: 9, borderRadius: '2px', background: '#94a3b8', flexShrink: 0 }} />
              <span>Pendiente (0%)</span>
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '7px' }}>
              <span style={{ width: 15, height: 9, borderRadius: '2px', background: '#e2e8f0', flexShrink: 0 }} />
              <span>Sin asignación</span>
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '7px' }}>
              <span style={{ width: 15, height: 15, borderRadius: '50%', background: '#0f172a', display: 'grid', placeItems: 'center', color: '#fff', flexShrink: 0 }}>
                <MapPin size={8} />
              </span>
              <span>Sede principal</span>
            </div>
          </div>
        </div>

        {/* 3. Indicador compacto de avance operativo (Solo DREs) */}
        <div style={{
          marginTop: 'auto',
          background: '#f8fafc',
          border: '1px solid #cbd5e1',
          borderRadius: '10px',
          padding: '11px 12px',
          display: 'flex',
          flexDirection: 'column',
          gap: '6px',
        }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline' }}>
            <span style={{ fontSize: '12px', fontWeight: 600, color: '#475569', textTransform: 'uppercase' }}>Avance operativo</span>
            <strong style={{ fontSize: '16px', fontWeight: 700, color: '#0f172a' }}>{macroStats.avg}%</strong>
          </div>
          <div style={{ height: 7, borderRadius: 99, background: '#e2e8f0', overflow: 'hidden' }}>
            <div style={{ width: `${macroStats.avg}%`, height: '100%', background: '#1e40af', borderRadius: 99 }} />
          </div>
          <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '12px', fontWeight: 500, color: '#475569' }}>
            <span>● {macroStats.totalCumple} cumplen</span>
            <span>● {macroStats.totalProceso} proc.</span>
          </div>
        </div>
      </aside>
      </>
      )}

      {/* Divisor móvil invisible en reposo entre Panel regional y Tabla de Sedes */}
      <div
        role="separator"
        aria-orientation="vertical"
        title="Arrastra para ajustar el ancho de columna"
        onMouseDown={(e) => startColResize(2, e)}
        onMouseEnter={() => setHoveredDivider(2)}
        onMouseLeave={() => setHoveredDivider((prev) => (prev === 2 ? null : prev))}
        style={{
          width: '10px',
          height: '100%',
          cursor: 'col-resize',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          background: 'transparent',
          userSelect: 'none',
        }}
      >
        <div
          style={{
            width: '2px',
            height: hoveredDivider === 2 || activeDivider === 2 ? '100%' : '36px',
            borderRadius: '99px',
            background:
              hoveredDivider === 2 || activeDivider === 2 ? '#3b82f6' : 'transparent',
            transition: 'background 0.15s ease, height 0.15s ease',
          }}
        />
      </div>

      {/* =========================================================================
          COLUMNA 3: Misma tabla aprobada de Modo Lista (Cronograma)
          ========================================================================= */}
      <section ref={col3SectionRef} className="gantt-table-card" style={{
        background: '#ffffff',
        border: '1px solid #e2e8f0',
        borderRadius: '14px',
        boxShadow: '0 1px 3px rgba(15,23,42,0.04)',
        height: '100%',
        minHeight: 0,
        display: 'flex',
        flexDirection: 'column',
        overflow: 'hidden',
        boxSizing: 'border-box',
      }}>
        {renderEmbeddedListaTable()}
      </section>
    </div>
  );
}
