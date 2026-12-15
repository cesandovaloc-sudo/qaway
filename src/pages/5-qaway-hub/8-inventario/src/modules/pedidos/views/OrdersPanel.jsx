import React, { useMemo, useState, useEffect, useRef } from "react";
import "./OrdersPanel.css";
import { WorkspaceShell, ModuleHeader } from "@/shared/shell";
import {
  Search, Building2, Bell, Moon, ChevronDown, ChevronUp, ChevronLeft,
  ChevronRight, Package, Users, Folder, MapPin, ShoppingCart, UserRound,
  Receipt, Tag, Truck, CheckCircle2, CircleX, Clock3, Layers, CalendarDays,
  CalendarCheck, SlidersHorizontal, Filter, MoreHorizontal, Plus, ArrowLeft,
  Eye, Pencil, Copy, Send, Printer, FileDown, Ban, Trash2, MapPinned,
  ClipboardList, Box, CreditCard, Navigation, Mail, Phone, MessageCircle,
  Warehouse, Flag, CircleDollarSign, Check, ExternalLink, RotateCcw,
  FileText, Store, Camera, Share2, Smartphone, PackageCheck, ShieldCheck,
  CircleHelp, Save, X, ChevronRight as RightIcon
} from "lucide-react";

const seedOrders = [
  { id:"PED-2026-045", initials:"MD", date:"25/09/2026", time:"16:28", client:"Comercial Martínez SAC", type:"Empresa", channel:"Tienda online", total:1250, orderStatus:"En preparación", deliveryStatus:"Pendiente", paymentStatus:"Pagado", dueDate:"27/09/2026", slot:"09:00 - 13:00", linkedSale:"VEN-2026-087", method:"Yape", operation:"YAP123456789", address:"Av. Los Olivos 123, Urbanización Santa Rosa, Lima", district:"Lima", mode:"Envío por transportista", carrier:"Rappi", products:[{name:"Café Mesa Selecta Molido 250 g",code:"MS-001",qty:5,price:250,discount:0},{name:"Café Kiénti Typica Molido 250 g",code:"KT-001",qty:3,price:280,discount:5}], notes:"Entregar en recepción. Coordinar por WhatsApp antes de la entrega.", phone:"+51 987 654 321", email:"ventas@comercialmartinez.pe", warehouse:"Almacén principal", priority:"Normal"},
  { id:"PED-2026-044", initials:"MD", date:"24/09/2026", time:"11:22", client:"Juan Pérez Díaz", type:"Cliente retail", channel:"WhatsApp", total:830, orderStatus:"Listo para despacho", deliveryStatus:"Programada", paymentStatus:"Pagado", dueDate:"26/09/2026", slot:"14:00 - 18:00", linkedSale:"VEN-2026-086", method:"Transferencia bancaria", operation:"BCP-87654321", address:"Av. Brasil 450, Jesús María, Lima", district:"Lima", mode:"Envío por transportista", carrier:"Olva Courier", products:[{name:"Café Mesa Selecta Molido 250 g",code:"MS-001",qty:2,price:250,discount:0}], notes:"", phone:"+51 999 123 456", email:"juan@email.com", warehouse:"Almacén principal", priority:"Normal"},
  { id:"PED-2026-043", initials:"JD", date:"23/09/2026", time:"17:45", client:"Distribuidora Inka", type:"Empresa", channel:"Tienda física", total:2450, orderStatus:"En preparación", deliveryStatus:"Pendiente", paymentStatus:"Pendiente", dueDate:"—", slot:"—", linkedSale:"", method:"—", operation:"", address:"—", district:"", mode:"Recojo en tienda", carrier:"", products:[], notes:"", phone:"", email:"", warehouse:"Almacén principal", priority:"Normal"},
  { id:"PED-2026-042", initials:"CC", date:"22/09/2026", time:"10:18", client:"Café del Valle SAC", type:"Empresa", channel:"Instagram", total:680.50, orderStatus:"En camino", deliveryStatus:"En ruta", paymentStatus:"Pagado", dueDate:"25/09/2026", slot:"10:00 - 14:00", linkedSale:"", method:"Yape", operation:"", address:"Av. Arequipa 1200, Lima", district:"Lima", mode:"Envío por transportista", carrier:"Rappi", products:[], notes:"", phone:"", email:"", warehouse:"Almacén principal", priority:"Normal"},
  { id:"PED-2026-041", initials:"EP", date:"21/09/2026", time:"15:20", client:"Emprendimientos R&C", type:"Empresa", channel:"Facebook", total:3120, orderStatus:"Entregado", deliveryStatus:"Entregado", paymentStatus:"Pagado", dueDate:"23/09/2026", slot:"—", linkedSale:"", method:"Yape", operation:"", address:"Lima, Perú", district:"Lima", mode:"Envío por transportista", carrier:"Olva Courier", products:[], notes:"", phone:"", email:"", warehouse:"Almacén principal", priority:"Normal"},
  { id:"PED-2026-040", initials:"MR", date:"20/09/2026", time:"12:10", client:"María Rodríguez", type:"Cliente retail", channel:"Teléfono", total:540, orderStatus:"Cancelado", deliveryStatus:"Cancelado", paymentStatus:"Reembolsado", dueDate:"—", slot:"—", linkedSale:"", method:"—", operation:"", address:"—", district:"", mode:"Recojo en tienda", carrier:"", products:[], notes:"", phone:"", email:"", warehouse:"Almacén principal", priority:"Normal"},
  { id:"PED-2026-039", initials:"JB", date:"19/09/2026", time:"09:35", client:"Luis Barrientos", type:"Cliente retail", channel:"Tienda física", total:1890, orderStatus:"Listo para despacho", deliveryStatus:"Programada", paymentStatus:"Pagado", dueDate:"24/09/2026", slot:"15:00 - 19:00", linkedSale:"", method:"Transferencia bancaria", operation:"", address:"Lima, Perú", district:"Lima", mode:"Envío por transportista", carrier:"Rappi", products:[], notes:"", phone:"", email:"", warehouse:"Almacén principal", priority:"Normal"},
  { id:"PED-2026-038", initials:"DN", date:"18/09/2026", time:"14:50", client:"Distribuciones Norte", type:"Empresa", channel:"Otros", total:960, orderStatus:"En preparación", deliveryStatus:"Pendiente", paymentStatus:"Pendiente", dueDate:"26/09/2026", slot:"—", linkedSale:"", method:"—", operation:"", address:"—", district:"", mode:"Envío por transportista", carrier:"", products:[], notes:"", phone:"", email:"", warehouse:"Almacén principal", priority:"Normal"},
];

const money = n => `S/ ${Number(n || 0).toLocaleString("es-PE",{minimumFractionDigits:2,maximumFractionDigits:2})}`;
const channels = ["Tienda online","WhatsApp","Tienda física","Instagram","Facebook","Teléfono","Otros"];
const statusClass = s => {
  if (["Entregado","Pagado"].includes(s)) return "green";
  if (["En preparación","Pendiente"].includes(s)) return "orange";
  if (["Listo para despacho","Programada","En camino","En ruta"].includes(s)) return "blue";
  if (["Cancelado","Reembolsado"].includes(s)) return "red";
  return "gray";
};

export default function PedidosPanel() {
  const [orders, setOrders] = useState(seedOrders);
  const [page, setPage] = useState("list");
  const [selected, setSelected] = useState(seedOrders[0]);
  const [menuId, setMenuId] = useState(null);
  const [query, setQuery] = useState("");
  const [channel, setChannel] = useState("Todos");
  const [orderFilter, setOrderFilter] = useState("Todos");
  const [deliveryFilter, setDeliveryFilter] = useState("Todos");
  const [checked, setChecked] = useState([]);
  const [toast, setToast] = useState("");
  const [newOrder, setNewOrder] = useState({client:"",channel:"Tienda online",date:"2026-09-28",status:"En preparación",priority:"Normal",warehouse:"Almacén principal",mode:"Envío por transportista",dueDate:"",slot:"",address:"",carrier:"Rappi",notes:"",method:"Transferencia bancaria",payment:"Pendiente",products:[]});
  const [activeTab, setActiveTab] = useState("Resumen");

  const actionsMenuRef = useRef(null);
  useEffect(() => {
    function handleClickOutside(event) {
      if (actionsMenuRef.current && !actionsMenuRef.current.contains(event.target)) setMenuId(null);
    }
    function handleEscape(event) {
      if (event.key === "Escape") setMenuId(null);
    }
    document.addEventListener("mousedown", handleClickOutside);
    document.addEventListener("keydown", handleEscape);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      document.removeEventListener("keydown", handleEscape);
    };
  }, []);

  const notify = msg => { setToast(msg); window.setTimeout(()=>setToast(""),2600); };
  const filtered = useMemo(() => orders.filter(o => {
    const text = `${o.id} ${o.client} ${o.phone || ""}`.toLowerCase();
    return text.includes(query.toLowerCase()) && (channel==="Todos" || o.channel===channel) && (orderFilter==="Todos" || o.orderStatus===orderFilter) && (deliveryFilter==="Todos" || o.deliveryStatus===deliveryFilter);
  }), [orders,query,channel,orderFilter,deliveryFilter]);

  const updateOrder = (id, patch) => setOrders(prev => prev.map(o => o.id===id ? {...o,...patch} : o));
  const openDetail = o => { setSelected(o); setActiveTab("Resumen"); setPage("detail"); setMenuId(null); };
  const create = () => {
    if (!newOrder.client.trim()) return notify("Ingresa el nombre del cliente.");
    const id = `PED-2026-${String(orders.length+46).padStart(3,"0")}`;
    const o = {...newOrder,id,initials:newOrder.client.split(/\s+/).slice(0,2).map(x=>x[0]).join("").toUpperCase(),date:"28/09/2026",time:"18:12",type:"Cliente retail",total:newOrder.products.reduce((s,p)=>s+p.qty*p.price,0),deliveryStatus:"Pendiente",paymentStatus:newOrder.payment,dueDate:newOrder.dueDate || "—",slot:newOrder.slot || "—",linkedSale:"",method:newOrder.method,operation:"",products:newOrder.products,phone:"",email:"",district:"Lima"};
    setOrders(prev=>[o,...prev]); setSelected(o); setPage("detail"); notify("Pedido creado correctamente.");
  };
  const action = (label,o) => {
    setMenuId(null);
    if (label==="Ver detalle") openDetail(o);
    else if (label==="Editar pedido") { setSelected(o); setPage("new"); setNewOrder({...newOrder,...o,client:o.client}); }
    else if (label==="Cancelar pedido") { updateOrder(o.id,{orderStatus:"Cancelado",deliveryStatus:"Cancelado"}); notify("Pedido cancelado."); }
    else if (label==="Eliminar pedido") { setOrders(prev=>prev.filter(x=>x.id!==o.id)); notify("Pedido eliminado."); }
    else if (label==="Ver seguimiento" || label==="Generar despacho" || label==="Asignar transportista" || label==="Enviar notificación" || label==="Ver mapa" || label==="Descargar PDF" || label==="Duplicar pedido" || label==="Convertir en cotización") notify(`${label}: acción lista para conectar con el módulo correspondiente.`);
  };

  return <WorkspaceShell capsule={false}>
    <ModuleHeader
      title="Pedidos"
      description="Gestiona los pedidos de todos los canales. Controla su preparación, despacho y entrega."
      icon={<Package size={20} strokeWidth={1.8} />}
      actions={
        page==="list" ? (
          <button type="button" className="btn primary" onClick={()=>{setNewOrder({client:"",channel:"Tienda online",date:"2026-09-28",status:"En preparación",priority:"Normal",warehouse:"Almacén principal",mode:"Envío por transportista",dueDate:"",slot:"",address:"",carrier:"Rappi",notes:"",method:"Transferencia bancaria",payment:"Pendiente",products:[]});setPage("new");}}><Plus size={15}/> Nuevo pedido</button>
        ) : (
          <button type="button" className="btn" onClick={()=>setPage("list")}><ArrowLeft size={15}/> Volver a pedidos</button>
        )
      }
    />
    <div className="orders-app" style={{display:"block",minHeight:"auto",background:"transparent"}}>
    
    <div className="main" style={{padding:0}}>
      {page==="list" && <>
        <div className="stats">
          {[["Total de pedidos","42","↑ 18%","box"],["Pendientes de preparación","12","","clock"],["En camino","8","","truck"],["Entregados","18","","check"],["Cancelados","4","","x"]].map(([label,val,delta,icon])=><div className="stat" key={label}><div className={`stat-icon ${icon}`}>{icon==="box"?<Package/>:icon==="clock"?<Clock3/>:icon==="truck"?<Truck/>:icon==="check"?<CheckCircle2/>:<CircleX/>}</div><div><small>{label}</small><strong>{val} {delta&&<em>{delta}</em>}</strong>{delta&&<small className="muted">vs. mes anterior</small>}</div></div>)}
        </div>
        <div className="filters"><div className="searchbox"><Search size={17}/><input value={query} onChange={e=>setQuery(e.target.value)} placeholder="Buscar por número de pedido, cliente, teléfono..."/></div><select aria-label="Fecha"><option>Últimos 30 días</option><option>Hoy</option><option>Últimos 7 días</option><option>Este mes</option></select><select value={channel} onChange={e=>setChannel(e.target.value)}><option>Todos</option>{channels.map(c=><option key={c}>{c}</option>)}</select><select value={orderFilter} onChange={e=>setOrderFilter(e.target.value)}><option>Todos</option>{["En preparación","Listo para despacho","En camino","Entregado","Cancelado"].map(s=><option key={s}>{s}</option>)}</select><select value={deliveryFilter} onChange={e=>setDeliveryFilter(e.target.value)}><option>Todos</option>{["Pendiente","Programada","En ruta","Entregado","Cancelado"].map(s=><option key={s}>{s}</option>)}</select><button className="outline" onClick={()=>{setQuery("");setChannel("Todos");setOrderFilter("Todos");setDeliveryFilter("Todos");}}><Filter size={16}/> Más filtros</button></div>
        <div className="table-card"><div className="table-scroll"><table><thead><tr><th><input type="checkbox" checked={checked.length===filtered.length&&filtered.length>0} onChange={e=>setChecked(e.target.checked?filtered.map(o=>o.id):[])}/></th>{["N° Pedido","Fecha","Cliente","Canal","Total","Estado del pedido","Estado de entrega","Estado de pago","Fecha promesa","Acciones"].map(x=><th key={x}>{x} {x!=="Acciones"&&<span className="sort">↕</span>}</th>)}</tr></thead><tbody>{filtered.map(o=><tr key={o.id}><td><input type="checkbox" checked={checked.includes(o.id)} onChange={e=>setChecked(p=>e.target.checked?[...p,o.id]:p.filter(x=>x!==o.id))}/></td><td><div className="orderid"><span className="avatar">{o.initials}</span><a onClick={()=>openDetail(o)}>{o.id}</a></div></td><td><span className="muted">{o.date}</span><br/><span className="muted">{o.time}</span></td><td>{o.client}<small className="muted block">{o.type}</small></td><td><span className={`channel ${o.channel.replaceAll(" ","-")}`}>{channelIcon(o.channel)}{o.channel}</span></td><td>{money(o.total)}</td><td><Badge value={o.orderStatus}/></td><td><Badge value={o.deliveryStatus}/></td><td><Badge value={o.paymentStatus}/></td><td><span className="muted">{o.dueDate}</span><small className="muted block">{o.slot}</small></td><td className="action-cell" ref={menuId === o.id ? actionsMenuRef : null}><button className="icon-btn" onClick={()=>setMenuId(menuId===o.id?null:o.id)}><MoreHorizontal/></button>{menuId===o.id&&<div className="dropdown">{["Ver detalle","Editar pedido","Duplicar pedido","Generar despacho","Asignar transportista","Enviar notificación","Ver mapa","Descargar PDF","Convertir en cotización","Cancelar pedido","Eliminar pedido"].map((a,i)=><button key={a} className={i>8?"danger":""} onClick={()=>action(a,o)}>{[<Eye/>,<Pencil/>,<Copy/>,<Truck/>,<Users/>,<Send/>,<MapPin/>,<FileDown/>,<FileText/>,<Ban/>,<Trash2/>][i]}{a}</button>)}</div>}</td></tr>)}</tbody></table></div><div className="pagination"><span>Mostrando 1 a {filtered.length} de {filtered.length===8?"42":filtered.length} pedidos</span><div>Filas por página <select><option>10</option><option>25</option><option>50</option></select><button disabled><ChevronLeft/></button><button className="current">1</button><button>2</button><button>3</button><button>4</button><button>5</button><button><ChevronRight/></button></div></div></div>
      </>}
      {page==="new" && <NewOrder newOrder={newOrder} setNewOrder={setNewOrder} onCancel={()=>setPage("list")} onCreate={create}/>}
      {page==="detail" && <OrderDetail order={selected} activeTab={activeTab} setActiveTab={setActiveTab} onBack={()=>setPage("list")} onEdit={()=>{setNewOrder({...newOrder,...selected,client:selected.client});setPage("new");}} onStatus={s=>{updateOrder(selected.id,{orderStatus:s});setSelected({...selected,orderStatus:s});notify("Estado del pedido actualizado.");}} notify={notify}/>}
    </div>
    {toast&&<div className="toast"><CheckCircle2 size={18}/>{toast}</div>}
  </div>
  </WorkspaceShell>;
}

function Badge({value}) { return <span className={`badge ${statusClass(value)}`}>{value}</span>; }
function channelIcon(c) {
  if(c==="WhatsApp") return <MessageCircle size={17}/>;
  if(c==="Tienda online") return <ShoppingCart size={17}/>;
  if(c==="Tienda física") return <Store size={17}/>;
  if(c==="Instagram") return <Camera size={17}/>;
  if(c==="Facebook") return <Share2 size={17}/>;
  if(c==="Teléfono") return <Phone size={16}/>;
  return <CircleHelp size={16}/>;
}

function NewOrder({newOrder:n,setNewOrder:set,onCancel,onCreate}) {
  const patch=(k,v)=>set(p=>({...p,[k]:v}));
  const addProduct=()=>set(p=>({...p,products:[...p.products,{name:"Café Mesa Selecta Molido 250 g",code:"MS-001",qty:1,price:250,discount:0}]}));
  const total=n.products.reduce((s,p)=>s+p.qty*p.price*(1-(p.discount||0)/100),0);
  return <><div className="page-head"><button className="head-icon back" onClick={onCancel}><ArrowLeft/></button><div><h1>Nuevo pedido</h1><p>Registra un nuevo pedido. Define los productos, la entrega y el seguimiento.</p></div></div>
    <div className="new-layout"><div className="form-column">
      <section className="form-card"><SectionTitle n="1" title="Cliente" desc="Selecciona el cliente para el pedido." right={<button className="outline compact" onClick={()=>patch("client", "Nuevo cliente") }><Plus size={15}/> Nuevo cliente</button>}/><label>Cliente <b>*</b><input value={n.client} onChange={e=>patch("client",e.target.value)} placeholder="Buscar cliente por nombre, RUC, DNI o teléfono..."/></label>{n.client&&<div className="client-selected"><Users/><div><b>{n.client}</b><small>Cliente seleccionado · Ver perfil →</small></div></div>}</section>
      <section className="form-card"><SectionTitle n="2" title="Información del pedido" desc="Define los datos principales del pedido."/><div className="form-grid"><label>Fecha de pedido <b>*</b><input type="date" value={n.date} onChange={e=>patch("date",e.target.value)}/></label><label>Canal de origen <b>*</b><select value={n.channel} onChange={e=>patch("channel",e.target.value)}>{channels.map(c=><option key={c}>{c}</option>)}</select></label><label>Venta asociada<select><option>Seleccionar venta (opcional)</option></select></label><label>Estado del pedido <b>*</b><select value={n.status} onChange={e=>patch("status",e.target.value)}>{["En preparación","Listo para despacho","En camino","Entregado","Cancelado"].map(s=><option key={s}>{s}</option>)}</select></label><label>Prioridad<select value={n.priority} onChange={e=>patch("priority",e.target.value)}><option>Normal</option><option>Alta</option><option>Urgente</option></select></label><label>Almacén de preparación <b>*</b><select value={n.warehouse} onChange={e=>patch("warehouse",e.target.value)}><option>Almacén principal</option><option>Almacén secundario</option></select></label></div></section>
      <section className="form-card"><SectionTitle n="3" title="Productos" desc="Agrega los productos al pedido." right={<button className="outline compact" onClick={addProduct}><Plus size={15}/> Agregar producto</button>}/>{n.products.length===0?<div className="empty"><Package/><b>No hay productos agregados</b><span>Agrega productos para comenzar el pedido.</span><button className="outline compact" onClick={addProduct}><Plus size={15}/> Agregar producto</button></div>:<div className="product-list">{n.products.map((p,i)=><div className="product-row" key={i}><b>{p.name}</b><span>{p.code}</span><input type="number" min="1" value={p.qty} onChange={e=>patch("products",n.products.map((x,j)=>i===j?{...x,qty:+e.target.value}:x))}/><span>{money(p.price)}</span><button className="icon-btn danger" onClick={()=>patch("products",n.products.filter((_,j)=>j!==i))}><Trash2/></button></div>)}</div>}</section>
      <section className="form-card"><SectionTitle n="4" title="Entrega y logística" desc="Define cómo y cuándo se entregará el pedido."/><div className="form-grid"><label>Modalidad de entrega<select value={n.mode} onChange={e=>patch("mode",e.target.value)}><option>Envío por transportista</option><option>Entrega a domicilio</option><option>Recojo en tienda</option><option>Entrega inmediata</option></select></label><label>Fecha prometida<input type="date" value={n.dueDate} onChange={e=>patch("dueDate",e.target.value)}/></label><label>Franja horaria<select value={n.slot} onChange={e=>patch("slot",e.target.value)}><option value="">Seleccionar franja</option><option>09:00 - 13:00</option><option>14:00 - 18:00</option><option>18:00 - 21:00</option></select></label><label>Dirección de entrega<input value={n.address} onChange={e=>patch("address",e.target.value)} placeholder="Dirección del cliente"/></label><label>Transportista<select value={n.carrier} onChange={e=>patch("carrier",e.target.value)}><option>Rappi</option><option>Olva Courier</option><option>Shalom</option><option>Otro</option></select></label><label>Observaciones<input value={n.notes} onChange={e=>patch("notes",e.target.value)} placeholder="Indicaciones para preparación o entrega..."/></label></div></section>
    </div><aside className="summary-column"><section className="form-card summary"><h3><ShoppingCart/> Resumen del pedido</h3><p>Productos ({n.products.length}) <b>{money(total)}</b></p><p>Descuento total <b>− {money(0)}</b></p><hr/><p>Subtotal <b>{money(total/1.18)}</b></p><p>IGV (18%) <b>{money(total-total/1.18)}</b></p><hr/><h2>Total <strong>{money(total)}</strong></h2></section><section className="form-card"><h3><CreditCard/> Estado de pago</h3><label>Estado de pago<select value={n.payment} onChange={e=>patch("payment",e.target.value)}><option>Pendiente</option><option>Pagado</option><option>Reembolsado</option></select></label><label>Método de pago<select value={n.method} onChange={e=>patch("method",e.target.value)}><option>Transferencia bancaria</option><option>Yape</option><option>Plin</option><option>Efectivo</option><option>Tarjeta</option></select></label></section><section className="form-card"><h3><FileText/> Notas adicionales</h3><textarea value={n.notes} onChange={e=>patch("notes",e.target.value)} placeholder="Instrucciones, notas para preparación o entrega..."/></section></aside></div>
    <div className="sticky-actions"><button className="outline" onClick={onCancel}><RotateCcw size={16}/> Cancelar</button><span/><button className="primary" onClick={onCreate}><Save size={16}/> Crear pedido <RightIcon size={16}/></button></div></>;
}
function SectionTitle({n,title,desc,right}) {return <div className="section-title"><span>{n}</span><div><h3>{title}</h3><p>{desc}</p></div>{right&&<div className="section-right">{right}</div>}</div>;}

function OrderDetail({order:o,activeTab,setActiveTab,onBack,onEdit,onStatus,notify}) {
  const tabs=["Resumen","Productos","Pago","Logística","Historial"];
  return <><div className="detail-head"><button className="head-icon back" onClick={onBack}><ArrowLeft/></button><div><h1>{o.id}</h1><p>{o.date} {o.time}　|　Canal: {o.channel}　|　Cliente: {o.client}</p></div><Badge value={o.orderStatus}/><button className="outline" onClick={()=>notify("Menú de acciones disponible al conectar el flujo.")}><MoreHorizontal/> Más acciones</button></div>
    <div className="steps">{["Pedido creado","Pago confirmado","En preparación","Despachado","En ruta","Entregado"].map((s,i)=><div className={`step ${i<(o.orderStatus==="Entregado"?6:o.orderStatus==="En camino"?5:o.orderStatus==="Listo para despacho"?4:3)?"done":""}`} key={s}><span>{i<2?<Check size={17}/>:i===2?<Package size={17}/>:i===3?<Truck size={17}/>:i===4?<Navigation size={17}/>:<ShieldCheck size={17}/>}</span><b>{s}</b>{i===0&&<small>{o.date} {o.time}</small>}</div>)}</div>
    <div className="detail-tabs">{tabs.map(t=><button className={activeTab===t?"selected":""} key={t} onClick={()=>setActiveTab(t)}>{t}</button>)}</div>
    {activeTab==="Resumen" ? <div className="detail-grid"><div className="detail-main">
      <div className="detail-actions"><button className="primary" onClick={()=>onStatus(o.orderStatus==="En preparación"?"Listo para despacho":o.orderStatus==="Listo para despacho"?"En camino":"Entregado")}><CheckSquareIcon/> Actualizar estado</button><button className="outline" onClick={()=>notify("Despacho generado.")}><Truck/> Generar despacho</button><button className="outline" onClick={()=>notify("Transportista asignado.")}><Users/> Asignar transportista</button><button className="outline" onClick={()=>notify("Notificación preparada.")}><Send/> Enviar notificación</button></div>
      <section className="form-card"><h3><Package/> Información del pedido</h3><div className="info-grid">{[["Código",o.id],["Estado del pedido",o.orderStatus],["Fecha de pedido",`${o.date} ${o.time}`],["Estado de pago",o.paymentStatus],["Cliente",o.client],["Venta asociada",o.linkedSale||"—"],["Canal de origen",o.channel],["Almacén de preparación",o.warehouse],["Prioridad",o.priority],["Modalidad de entrega",o.mode],["Fecha prometida",o.dueDate]].map(([k,v])=><div key={k}><small>{k}</small><b>{v}</b></div>)}</div></section>
      <section className="form-card"><h3><PackageCheck/> Productos del pedido <button className="text-button" onClick={()=>notify("Edición de productos.")}>＋ Agregar producto</button></h3>{o.products?.length?o.products.map((p,i)=><div className="product-row" key={i}><b>{p.name}</b><span>{p.code}</span><span>Cant. {p.qty}</span><span>{money(p.price)}</span><b>{money(p.qty*p.price)}</b></div>):<p className="muted">No hay detalle de productos cargado para este pedido de muestra.</p>}</section>
      <section className="form-card"><h3><FileText/> Observaciones <button className="text-button" onClick={()=>notify("Edición de observaciones.")}>Editar</button></h3><p>{o.notes||"Sin observaciones registradas."}</p></section>
    </div><aside className="detail-side"><section className="form-card"><h3><Users/> Cliente <button className="text-button">Ver perfil →</button></h3><b>{o.client}</b><p className="muted">{o.type}</p><p><Phone size={15}/> {o.phone||"Sin teléfono"}</p><p><Mail size={15}/> {o.email||"Sin correo"}</p><p><MapPin size={15}/> {o.address}</p><button className="outline full" onClick={()=>notify("Abriendo conversación de WhatsApp.")}><MessageCircle/> Abrir en WhatsApp</button></section><section className="form-card summary"><h3><CircleDollarSign/> Resumen del pedido</h3><p>Subtotal <b>{money(o.total/1.18)}</b></p><p>IGV (18%) <b>{money(o.total-o.total/1.18)}</b></p><hr/><h2>Total <strong>{money(o.total)}</strong></h2></section><section className="form-card"><h3><Truck/> Datos de entrega</h3><p><MapPin size={15}/> {o.address}</p><p><CalendarDays size={15}/> {o.dueDate} · {o.slot}</p><p><Truck size={15}/> {o.carrier||"Sin transportista asignado"}</p><button className="outline full" onClick={()=>notify("Vista de mapa disponible al integrar mapas.")}><MapPinned/> Ver mapa</button></section></aside></div> : <section className="form-card tab-panel"><h3>{activeTab}</h3>{activeTab==="Productos"?o.products?.map((p,i)=><p key={i}>{p.name} · {p.qty} × {money(p.price)}</p>):activeTab==="Pago"? <><p>Estado: <Badge value={o.paymentStatus}/></p><p>Método: {o.method||"—"}</p><p>N.° de operación: {o.operation||"—"}</p></>:activeTab==="Logística"?<><p>Modalidad: {o.mode}</p><p>Transportista: {o.carrier||"Sin asignar"}</p><p>Fecha prometida: {o.dueDate} · {o.slot}</p><p>Dirección: {o.address}</p></>:<p>Pedido creado el {o.date} a las {o.time}. Los eventos adicionales aparecerán aquí cuando se registren.</p>}</section>}
    <div className="sticky-actions"><button className="outline" onClick={onBack}><ArrowLeft size={16}/> Volver</button><span/><button className="outline" onClick={onEdit}><Pencil size={16}/> Editar</button><button className="outline" onClick={()=>notify("Preparando impresión del pedido.")}><Printer size={16}/> Imprimir</button></div></>;
}
function CheckSquareIcon(){return <CheckCircle2 size={17}/>}

