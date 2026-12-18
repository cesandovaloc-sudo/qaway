import { useMemo, useState } from 'react';
import {
  Activity, ArrowUpRight, Bell, BookImage,
  CalendarDays, CheckCircle2, ChevronDown, ChevronLeft, ChevronRight,
  CircleHelp, Clapperboard, Clock3, FileImage, Film, FolderKanban,
  Grid2X2, Image, Images, Layers3, LayoutDashboard, Megaphone, Menu,
  MessageSquareText, MoreHorizontal, Palette, Plus, Send, ShieldCheck,
  Sparkles, Target, Video, WandSparkles, X
} from 'lucide-react';

type Section = 'Producción' | 'Inicio' | 'Proyectos' | 'Planificación' | 'Calendario' | 'Biblioteca' | 'Marca' | 'Agentes y Skills' | 'Integraciones' | 'Analítica';
type ContentType = 'Video' | 'Imagen' | 'Carrusel';

const nav: { label: Section; icon: typeof LayoutDashboard; group?: string }[] = [
  { label: 'Inicio', icon: LayoutDashboard },
  { label: 'Proyectos', icon: FolderKanban },
  { label: 'Producción', icon: Clapperboard },
  { label: 'Planificación', icon: Grid2X2 },
  { label: 'Calendario', icon: CalendarDays },
  { label: 'Biblioteca', icon: Images },
  { label: 'Marca', icon: Palette },
  { label: 'Agentes y Skills', icon: WandSparkles },
  { label: 'Integraciones', icon: Layers3 },
  { label: 'Analítica', icon: Activity },
];

const agents = [
  ['Director creativo', 'Concepto y dirección'], ['Copywriting', 'Guion y textos'],
  ['Dirección de arte', 'Estilo y composición'], ['Diseño gráfico', 'Piezas e imágenes'],
  ['Storyboard', 'Escenas y secuencia'], ['Control de calidad', 'Revisión de entregables'],
];
const scenes = [
  { title: 'Idea / Gancho', kind: 'Concepto', cls: 'scene-red', text: 'Tu negocio merece una mejor presencia digital' },
  { title: 'Problema', kind: 'Escena 01', cls: 'scene-photo', text: 'Una web lenta hace perder oportunidades' },
  { title: 'Solución', kind: 'Escena 02', cls: 'scene-ui', text: 'Diseño web pensado para convertir' },
  { title: 'Beneficios', kind: 'Escena 03', cls: 'scene-benefits', text: 'Diseño · Rendimiento · Claridad' },
  { title: 'Cierre / CTA', kind: 'Marca', cls: 'scene-end', text: 'Qaway Lab · Hablemos de tu proyecto' },
];

function BrandMark() { return <div className="brand-lockup"><div className="brand-symbol"><i/><i/></div><div><b>Qaway Lab</b><span>Creative Studio</span></div></div>; }

function PreviewArt({ type }: { type: ContentType }) {
  if (type === 'Imagen') return <div className="artboard image-art"><div className="art-topline">QAWAY LAB <span>ESTRATEGIA DIGITAL</span></div><div className="image-headline">Tu marca<br/>merece <em>destacar.</em></div><div className="image-sub">Diseño y soluciones digitales para hacer crecer tu negocio.</div><div className="image-graphic"><div className="graphic-window"><div className="window-dots"><i/><i/><i/></div><div className="window-bars"><b/><b/><b/></div><div className="window-card"/></div><div className="graphic-orbit"/></div><div className="image-footer"><span>DISEÑO · TECNOLOGÍA · ESTRATEGIA</span><b>QAWAYLAB.COM</b></div></div>;
  if (type === 'Carrusel') return <div className="artboard carousel-art"><div className="carousel-cover"><span>QAWAY LAB / GUÍA RÁPIDA</span><h2>3 claves para<br/><em>digitalizar</em><br/>tu negocio</h2><b>DESLIZA PARA DESCUBRIR <ArrowUpRight size={15}/></b></div><div className="carousel-mini"><span>01 / 04</span><strong>Organiza<br/>tus procesos.</strong><small>Menos tareas manuales.<br/>Más claridad para crecer.</small></div></div>;
  return <div className="artboard video-art"><div className="video-copy"><span className="eyebrow"><i/> QAWAY LAB / SERVICIOS DIGITALES</span><h2>Desarrollo<br/>Web <em>Profesional</em></h2><p>Sitios modernos, rápidos<br/>y enfocados en resultados.</p><div className="red-rule"/><div className="benefit-row"><span><Grid2X2/>Diseño<br/>moderno</span><span><Activity/>Alto<br/>rendimiento</span><span><Target/>Orientado<br/>a resultados</span></div></div><div className="laptop-wrap"><div className="laptop-screen"><div className="screen-brand">◩ Qaway Lab</div><div className="screen-nav">Inicio　Servicios　Contacto</div><div className="screen-hero">Tu negocio<br/><b>en la web.</b></div><div className="screen-button">Conversemos</div><div className="screen-mountain"/></div><div className="laptop-base"/></div><div className="video-brand">◩ QAWAY LAB</div></div>;
}

function App() {
  const [section, setSection] = useState<Section>('Producción');
  const [contentType, setContentType] = useState<ContentType>('Video');
  const [objective, setObjective] = useState('Vender servicios');
  const [duration, setDuration] = useState('30 s');
  const [project, setProject] = useState('Desarrollo Web Profesional');
  const [showCreate, setShowCreate] = useState(false);
  const [notice, setNotice] = useState('');
  const [month, setMonth] = useState(11);
  const [selectedDay, setSelectedDay] = useState(26);
  const [mobileNav, setMobileNav] = useState(false);
  const [generated, setGenerated] = useState(false);
  const monthName = useMemo(() => new Date(2026, month, 1).toLocaleDateString('es-PE', { month: 'long', year: 'numeric' }), [month]);
  const showNotice = (message: string) => { setNotice(message); window.setTimeout(() => setNotice(''), 2600); };

  const renderWorkspace = () => {
    if (section !== 'Producción') {
      const descriptions: Record<Section, string> = {
        Inicio: 'Resumen de actividad, proyectos y próximos contenidos.', Proyectos: 'Organiza campañas, marcas y entregables en un solo lugar.',
        Producción: 'Crea contenido visual para tus canales.', Planificación: 'Organiza ideas, temas, guiones y piezas por producir.',
        Calendario: 'Controla fechas de entrega, revisión y publicación.', Biblioteca: 'Centraliza imágenes, videos, diseños y recursos de marca.',
        Marca: 'Administra identidades visuales y lineamientos por marca.', 'Agentes y Skills': 'Configura los asistentes que participan en la creación de contenido.',
        Integraciones: 'Conecta canales sociales y servicios externos.', Analítica: 'Consulta el rendimiento de tu contenido y publicaciones.',
      };
      return <div className="module-view"><div className="module-heading"><div><div className="kicker">QAWAY LAB / WORKSPACE</div><h1>{section}</h1><p>{descriptions[section]}</p></div><button className="primary-btn" onClick={() => setShowCreate(true)}><Plus size={16}/> Nuevo {section === 'Proyectos' ? 'proyecto' : 'contenido'}</button></div>
        {section === 'Biblioteca' ? <div className="library-grid"><div className="library-drop" onClick={() => showNotice('Selector de archivos: conectar con almacenamiento al implementar backend.')}><Images size={28}/><b>Agregar recursos</b><span>Imágenes, videos, logos y documentos</span></div>{['Campaña web Qaway','Identidad Qaway Lab','Plantillas sociales','Recursos de producto'].map((x,i)=><div className="library-item" key={x}><div className={`library-thumb thumb-${i}`}><Image size={30}/></div><b>{x}</b><small>{[12,8,16,5][i]} archivos · Biblioteca de marca</small></div>)}</div> : section === 'Calendario' ? <CalendarPanel monthName={monthName} month={month} setMonth={setMonth} selectedDay={selectedDay} setSelectedDay={setSelectedDay}/> : section === 'Integraciones' ? <div className="integration-grid">{[['Facebook','Página de Qaway Lab','f'],['Instagram','@qawaylab','◎'],['TikTok','@qawaylab','♪']].map(([n,d,l])=><div className="integration-card" key={n}><div className="social-letter">{l}</div><div><b>{n}</b><small>{d}</small></div><span className="status-pill pending">Por conectar</span><button className="secondary-btn" onClick={()=>showNotice(`La conexión con ${n} requiere configurar su API oficial.`)}>Configurar</button></div>)}</div> : <div className="module-placeholder"><div className="placeholder-icon"><Layers3 size={28}/></div><h2>{section === 'Agentes y Skills' ? 'Equipo de creación' : section === 'Marca' ? 'Marcas y lineamientos' : section === 'Analítica' ? 'Rendimiento de contenido' : section === 'Planificación' ? 'Tablero editorial' : section === 'Proyectos' ? 'Proyectos activos' : 'Resumen de actividad'}</h2><p>Este módulo forma parte de la arquitectura del Creative Studio. La vista está preparada para incorporar sus datos y operaciones sin alterar el espacio de producción aprobado.</p><div className="placeholder-stats"><div><b>12</b><span>Contenidos</span></div><div><b>8</b><span>Publicados</span></div><div><b>5</b><span>En proceso</span></div></div></div>}
      </div>;
    }
    return <div className="production-layout">
      <section className="setup-panel panel"><div className="panel-title"><div><div className="kicker">CREATIVE WORKSPACE</div><h1>Nuevo contenido</h1><p>Prepara una pieza visual para tu marca o campaña.</p></div><button className="icon-btn" aria-label="Más opciones"><MoreHorizontal size={19}/></button></div>
        <div className="step-tabs"><span className="active"><Target size={14}/> Objetivo</span><span><FileImage size={14}/> Formato</span><span><Palette size={14}/> Estilo</span><span><MessageSquareText size={14}/> Detalles</span></div>
        <div className="field-label">Objetivo del contenido</div><div className="objective-list">{[['Vender servicios','Promociona un servicio o producto',Megaphone],['Contenido educativo','Explica, enseña o comparte conocimiento',BookImage],['Construir marca','Fortalece identidad y posicionamiento',ShieldCheck]].map(([name,desc,Icon])=>{const I=Icon as typeof Megaphone;return <button key={name as string} className={`objective-option ${objective===name?'selected':''}`} onClick={()=>setObjective(name as string)}><span className="option-icon"><I size={19}/></span><span><b>{name as string}</b><small>{desc as string}</small></span>{objective===name&&<CheckCircle2 className="option-check" size={19}/>}</button>})}</div>
        <div className="field-label">Tipo de contenido</div><div className="type-switch">{(['Video','Imagen','Carrusel'] as ContentType[]).map((t)=>{const Icon=t==='Video'?Video:t==='Imagen'?Image:Images;return <button key={t} className={contentType===t?'active':''} onClick={()=>setContentType(t)}><Icon size={16}/>{t}</button>})}</div>
        <label className="field-label" htmlFor="topic">Tema o servicio</label><input id="topic" className="text-input" value={project} onChange={e=>setProject(e.target.value)} placeholder="Ej. Desarrollo web profesional"/>
        <div className="field-label">Duración / piezas</div><div className="duration-options">{(contentType==='Video'?['15 s','30 s','60 s','1–3 min']:contentType==='Imagen'?['Post 4:5','Story 9:16','Cuadrado 1:1','Horizontal']:['3 láminas','5 láminas','7 láminas','10 láminas']).map(d=><button key={d} className={duration===d?'active':''} onClick={()=>setDuration(d)}>{d}</button>)}</div>
        <button className="generate-btn" onClick={()=>{setGenerated(true);showNotice(`${contentType} preparado como borrador de producción.`)}}><Sparkles size={17}/> Preparar contenido con agentes</button><p className="helper-note">Los agentes preparan concepto, textos, dirección visual y propuesta de piezas. No abre un editor de video.</p>
      </section>
      <section className="preview-column"><div className="preview-panel panel"><div className="preview-head"><div><span className="live-dot"/> VISTA PREVIA DE CONTENIDO <span className="draft-tag">{generated?'BORRADOR PREPARADO':'PROPUESTA'}</span></div><button className="icon-btn" onClick={()=>showNotice('La descarga estará disponible al conectar el servicio de generación.')} aria-label="Más acciones"><MoreHorizontal size={19}/></button></div><PreviewArt type={contentType}/><div className="preview-controls"><span><span className="play-dot"/> {contentType==='Video'?'Vista de concepto · 30 s':contentType==='Imagen'?'Vista de pieza gráfica':'Vista de carrusel · 5 láminas'}</span><span className="preview-ratio">{contentType==='Video'?'16:9':contentType==='Imagen'?'4:5':'4:5'} <ChevronDown size={13}/></span></div></div>
        <div className="storyboard-panel panel"><div className="storyboard-heading"><div><b>{contentType==='Video'?'Secuencia de escenas':contentType==='Imagen'?'Composición de la pieza':'Secuencia del carrusel'}</b><small>Propuesta visual · puedes revisar cada elemento</small></div><button className="text-action" onClick={()=>showNotice('La edición de escenas se incorporará como gestión de contenido, no como editor multipista.')}>Ver estructura <ArrowUpRight size={14}/></button></div><div className="scene-list">{(contentType==='Imagen'?[{title:'Titular',kind:'Texto principal',cls:'scene-red',text:'Tu marca merece destacar.'},{title:'Visual',kind:'Imagen principal',cls:'scene-ui',text:'Composición gráfica'},{title:'Beneficio',kind:'Mensaje',cls:'scene-benefits',text:'Diseño y estrategia'},{title:'Identidad',kind:'Marca',cls:'scene-end',text:'Qaway Lab'}]:scenes).map((s,i)=><button className="scene-card" key={s.title} onClick={()=>showNotice(`Elemento seleccionado: ${s.title}`)}><div className={`scene-thumb ${s.cls}`}>{i===0?<span>◩ Qaway Lab</span>:i===1?<div className="mini-person"/>:i===2?<div className="mini-window"><i/><i/><i/></div>:i===3?<div className="mini-bars"><i/><i/><i/></div>:<b>◩ QAWAY</b>}</div><b>{s.title}</b><small>{s.kind}</small></button>)}</div></div>
      </section>
      <aside className="right-column"><div className="agents-panel panel"><div className="side-panel-heading"><b>Agentes de creación</b><span className="count-badge">6</span></div>{agents.map(([name,desc])=><div className="agent-row" key={name}><span className="agent-icon"><WandSparkles size={16}/></span><span><b>{name}</b><small>{desc}</small></span><CheckCircle2 size={16} className="agent-ok"/></div>)}</div>
        <div className="result-panel panel"><div className="side-panel-heading"><b>Entregables</b><span className="soft-tag">En preparación</span></div><div className="deliverable"><span className="deliver-icon"><ContentIcon type={contentType}/></span><span><b>{contentType==='Video'?'Video conceptual':contentType==='Imagen'?'Pieza gráfica':'Carrusel'}</b><small>{contentType==='Video'?'MP4 · 30 s · 16:9':contentType==='Imagen'?'PNG/JPG · 4:5':'5 láminas · 4:5'}</small></span></div><div className="deliverable muted"><span className="deliver-icon"><MessageSquareText size={18}/></span><span><b>Copy y descripción</b><small>Texto principal · CTA · hashtags</small></span></div><button className="secondary-btn full" onClick={()=>showNotice('Los entregables se habilitan al integrar el servicio de generación.')}>Ver entregables <ArrowUpRight size={14}/></button></div>
      </aside>
    </div>;
  };

  return <div className="creative-studio-v1 app-shell"><header className="topbar"><button className="mobile-menu" onClick={()=>setMobileNav(!mobileNav)} aria-label="Abrir menú"><Menu/></button><BrandMark/><div className="top-tabs"><button className={section==='Producción'?'active':''} onClick={()=>setSection('Producción')}><Sparkles size={16}/> Crear contenido</button><button className={section==='Planificación'?'active':''} onClick={()=>setSection('Planificación')}><Grid2X2 size={16}/> Planificar</button><button className={section==='Biblioteca'?'active':''} onClick={()=>setSection('Biblioteca')}><Images size={16}/> Biblioteca</button><button className={section==='Marca'?'active':''} onClick={()=>setSection('Marca')}><Palette size={16}/> Marca</button></div><div className="top-actions"><button className="icon-btn notification" aria-label="Notificaciones"><Bell size={19}/><i/></button><div className="profile"><span>Q</span><b>Qaway Lab</b><ChevronDown size={14}/></div></div></header>
    <aside className={`sidebar ${mobileNav?'open':''}`}><button className="new-project" onClick={()=>setShowCreate(true)}><Plus size={18}/> Nuevo proyecto</button><div className="nav-list">{nav.map(({label,icon:Icon})=><button key={label} className={`nav-item ${section===label?'active':''}`} onClick={()=>{setSection(label);setMobileNav(false)}}><Icon size={17}/>{label}</button>)}</div><div className="sidebar-bottom"><div className="studio-card"><div className="studio-glow"/><b>Estudio de contenido</b><span>Creación visual y estrategia<br/>con agentes especializados.</span><div className="studio-wave"><i/><i/><i/><i/><i/></div></div><div className="sidebar-foot"><CircleHelp size={14}/> Centro de ayuda <span>v0.1</span></div></div></aside>
    <main className="main-area">{renderWorkspace()}</main>
    {showCreate&&<div className="modal-backdrop" onClick={()=>setShowCreate(false)}><div className="create-modal" onClick={e=>e.stopPropagation()}><button className="modal-close" onClick={()=>setShowCreate(false)}><X size={18}/></button><div className="kicker">NUEVO ESPACIO DE TRABAJO</div><h2>Crear proyecto</h2><p>Organiza una campaña o línea de contenido para una marca.</p><label>Nombre del proyecto</label><input className="text-input" defaultValue="Nueva campaña"/><label>Marca</label><select className="text-input"><option>Qaway Lab</option><option>Mesa Selecta</option><option>Cliente</option></select><button className="generate-btn" onClick={()=>{setShowCreate(false);showNotice('Proyecto de ejemplo creado en la interfaz.')}}><Plus size={16}/> Crear proyecto</button></div></div>}
    {notice&&<div className="toast"><CheckCircle2 size={17}/>{notice}</div>}
  </div>;
}

function ContentIcon({type}:{type:ContentType}) { return type==='Video'?<Film size={19}/>:type==='Imagen'?<Image size={19}/>:<Images size={19}/>; }

function CalendarPanel({monthName,month,setMonth,selectedDay,setSelectedDay}:{monthName:string;month:number;setMonth:(n:number)=>void;selectedDay:number;setSelectedDay:(n:number)=>void}) {
  const first = new Date(2026,month,1).getDay(); const offset = (first+6)%7; const days = new Date(2026,month+1,0).getDate();
  return <div className="calendar-full panel"><div className="calendar-title"><b>{monthName}</b><div><button className="icon-btn" onClick={()=>setMonth(month-1)}><ChevronLeft size={17}/></button><button className="icon-btn" onClick={()=>setMonth(month+1)}><ChevronRight size={17}/></button></div></div><div className="calendar-grid">{['L','M','M','J','V','S','D'].map((d,i)=><span className="weekday" key={`${d}${i}`}>{d}</span>)}{Array.from({length:offset},(_,i)=><span key={`e${i}`}/>)}{Array.from({length:days},(_,i)=>i+1).map(d=><button key={d} className={`${d===selectedDay?'selected':''} ${[8,18,24,26].includes(d)?'has-event':''}`} onClick={()=>setSelectedDay(d)}>{d}</button>)}</div><div className="calendar-legend"><span><i className="dot-delivery"/> Entrega</span><span><i className="dot-review"/> Revisión</span><span><i className="dot-post"/> Publicación</span></div><div className="day-events"><b>Actividades · {selectedDay} {monthName.split(' ')[0]}</b><div><Clock3 size={15}/> Revisión de contenido <span>10:00</span></div><div><Send size={15}/> Publicación programada <span>16:00</span></div></div></div>;
}

export default App;
