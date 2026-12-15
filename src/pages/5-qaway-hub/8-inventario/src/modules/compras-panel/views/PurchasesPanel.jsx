import React, { useState } from "react";
import "./PurchasesPanel.css";
import { ShoppingBag } from "lucide-react";
import { WorkspaceShell, ModuleHeader } from "@/shared/shell";

const suppliersSeed = [
  { id: 1, name: "Café del Valle SAC", ruc: "20123456789", type: "Alimentos y bebidas", contact: "Luis Rojas", phone: "987 654 321", email: "ventas@cafedelvalle.pe", total: 18200, active: true, address: "Av. Los Olivos 123, Lima", orders: 12, receipts: 10 },
  { id: 2, name: "Distribuidora Inka", ruc: "20456789012", type: "Alimentos y bebidas", contact: "Ana Martínez", phone: "912 345 678", email: "pedidos@distribucioninka.pe", total: 12450, active: true, address: "Av. Industrial 456, Lima", orders: 8, receipts: 7 },
  { id: 3, name: "Alimentos Andinos SRL", ruc: "20678901234", type: "Alimentos y bebidas", contact: "Luis Rojas", phone: "956 789 123", email: "ventas@andinos.com.pe", total: 8960, active: true, address: "Jr. Los Andes 890, Cusco", orders: 6, receipts: 5 },
  { id: 4, name: "Embalajes Perú SAC", ruc: "20567890123", type: "Embalajes", contact: "Carlos Gómez", phone: "998 765 432", email: "ventas@embalajesperu.pe", total: 5420, active: true, address: "Av. Argentina 345, Callao", orders: 5, receipts: 4 },
  { id: 5, name: "Insumos Generales", ruc: "20198765432", type: "Insumos varios", contact: "Ana Martínez", phone: "923 456 789", email: "contacto@insumos.com.pe", total: 4380, active: true, address: "Calle Las Flores 123, Lima", orders: 4, receipts: 4 },
  { id: 6, name: "Proveedor Regional", ruc: "20345678901", type: "Insumos varios", contact: "Jorge Ramírez", phone: "945 678 123", email: "ventas@regional.pe", total: 2560, active: false, address: "Av. Regional 234, Lima", orders: 2, receipts: 2 },
  { id: 7, name: "Suministros Lima SAC", ruc: "20654321098", type: "Limpieza y oficina", contact: "María Torres", phone: "970 123 456", email: "pedidos@suministroslima.pe", total: 1980, active: true, address: "Jr. Comercio 789, Lima", orders: 2, receipts: 2 },
  { id: 8, name: "Comercializadora Orion", ruc: "20432109876", type: "Varios", contact: "Pedro Díaz", phone: "991 234 567", email: "ventas@orion.pe", total: 1250, active: false, address: "Av. Central 567, Lima", orders: 1, receipts: 1 },
];
const ordersSeed = [
  ["COM-2026-0054","25/09/2026","10:25",1,3450,"En tránsito",5,"27/09/2026"],
  ["COM-2026-0053","24/09/2026","16:40",2,5200,"Recepcionado",8,"24/09/2026"],
  ["COM-2026-0052","23/09/2026","11:15",3,2980,"En preparación",4,"26/09/2026"],
  ["COM-2026-0051","21/09/2026","14:30",4,1250,"Recepcionado",3,"21/09/2026"],
  ["COM-2026-0050","20/09/2026","09:20",5,890,"Cancelado",2,"22/09/2026"],
  ["COM-2026-0049","18/09/2026","16:05",1,4600,"En tránsito",6,"21/09/2026"],
  ["COM-2026-0048","16/09/2026","11:50",5,1380,"Recepcionado",4,"16/09/2026"],
  ["COM-2026-0047","14/09/2026","10:10",2,3120,"En preparación",5,"17/09/2026"],
].map(([id,date,time,sid,total,status,items,due])=>({id,date,time,sid,total,status,items,due}));
const receiptsSeed = [
  ["REC-2026-0012","25/09/2026","14:35",0,5,3450,"Completa","Carlos Gómez"],
  ["REC-2026-0011","24/09/2026","11:20",1,8,5200,"Completa","Ana Martínez"],
  ["REC-2026-0010","23/09/2026","16:40",2,4,2980,"Parcial","Luis Rojas"],
  ["REC-2026-0009","21/09/2026","10:15",3,3,1250,"Completa","Carlos Gómez"],
  ["REC-2026-0008","20/09/2026","09:50",4,2,890,"Con diferencias","Ana Martínez"],
  ["REC-2026-0007","18/09/2026","15:25",5,6,4600,"Completa","Luis Rojas"],
  ["REC-2026-0006","16/09/2026","11:10",6,4,1380,"Parcial","Carlos Gómez"],
  ["REC-2026-0005","14/09/2026","10:05",7,5,3120,"Completa","Ana Martínez"],
].map(([id,date,time,oi,items,total,status,responsible])=>({id,date,time,oi,items,total,status,responsible}));
const itemsSeed = [
  ["Café El Colono Premium (Molido)","COL-250-MOL","Bolsa 250 g",10,10],
  ["Kiénti Typica (Molido)","KIE-TYP-250","Bolsa 250 g",8,8],
  ["Kiénti Catimor (Grano)","KIE-CAT-250","Bolsa 250 g",5,4],
  ["Insumos Generales - Filtro papel","INS-FLT-001","Caja x 100",4,4],
];
const cash = n => "S/ " + Number(n||0).toLocaleString("es-PE",{minimumFractionDigits:2,maximumFractionDigits:2});
const statusClass = s => /Activo|Completa|Recepcionado|Completo|Pagado/.test(s) ? "green" : /tránsito|Parcial|preparación|Pendiente/.test(s) ? "amber" : /Cancelado|diferencias|Inactivo/.test(s) ? "red" : "blue";
const Badge = ({children}) => <span className={"badge "+statusClass(String(children))}>{children}</span>;
const Button = ({children,onClick,primary=false,red=false}) => <button onClick={onClick} className={"btn "+(primary?"primary ":"")+(red?"red":"")}>{children}</button>;
const Field = ({label,required,children}) => <label className="field"><span>{label}{required&&<b className="required"> *</b>}</span>{children}</label>;
const Metric = ({label,value,sub,icon="▣"}) => <div className="metric"><span className="metricIcon">{icon}</span><div><small>{label}</small><strong>{value}</strong>{sub&&<p>{sub}</p>}</div></div>;
const IconButton = ({children,onClick,title}) => <button className="iconBtn" title={title} onClick={onClick}>{children}</button>;

export default function ComprasPanel() {
  const [page,setPage] = useState("orders");
  const [suppliers,setSuppliers] = useState(suppliersSeed);
  const [orders,setOrders] = useState(ordersSeed);
  const [receipts,setReceipts] = useState(receiptsSeed);
  const [supplier,setSupplier] = useState(suppliersSeed[0]);
  const [order,setOrder] = useState(ordersSeed[0]);
  const [receipt,setReceipt] = useState(receiptsSeed[0]);
  const [form,setForm] = useState(null);
  const [q,setQ] = useState("");
  const [filter,setFilter] = useState("Todos");
  const [toast,setToast] = useState("");
  const note = msg => {setToast(msg);setTimeout(()=>setToast(""),2600)};
  const go = p => {setPage(p);setQ("");setFilter("Todos");};
  const supplierOf = id => suppliers.find(s=>s.id===id)||suppliers[0];
  const openSupplier = s => {setSupplier(s);go("supplierDetail");};
  const openOrder = o => {setOrder(o);go("orderDetail");};
  const newSupplier = () => {setForm({name:"",ruc:"",trade:"",type:"",contact:"",role:"",phone:"",email:"",website:"",address:"",country:"Perú",department:"",province:"",district:"",payment:"",creditDays:"0",currency:"Soles (S/)",creditLimit:"",includesTax:"Sí",active:true,description:"",notes:""});go("supplierForm");};
  const editSupplier = s => {setSupplier(s);setForm({...s});go("supplierForm");};
  const saveSupplier = () => {
    if(!form.name?.trim()||!form.ruc?.trim()){note("Completa el nombre o razón social y el RUC.");return;}
    if(form.id)setSuppliers(a=>a.map(s=>s.id===form.id?form:s));
    else setSuppliers(a=>[{...form,id:Date.now(),total:0,orders:0,receipts:0},...a]);
    setSupplier(form);setForm(null);go("suppliers");note("Proveedor guardado.");
  };
  const filteredSuppliers = suppliers.filter(s=>(`${s.name} ${s.ruc} ${s.contact} ${s.email}`.toLowerCase().includes(q.toLowerCase()))&&(filter==="Todos"||(filter==="Activos"?s.active:!s.active)));
  const filteredOrders = orders.filter(o=>(`${o.id} ${supplierOf(o.sid).name}`.toLowerCase().includes(q.toLowerCase()))&&(filter==="Todos"||o.status===filter));
  const filteredReceipts = receipts.filter(r=>(`${r.id} ${r.order||""} ${supplierOf(orders[r.oi]?.sid)?.name||""}`.toLowerCase().includes(q.toLowerCase()))&&(filter==="Todos"||r.status===filter));
  const saveReceipt = () => {
    const r={id:`REC-2026-${String(receipts.length+13).padStart(4,"0")}`,date:"29/09/2026",time:"09:30",oi:Math.max(0,orders.indexOf(order)),items:4,total:order.total,status:"Completa",responsible:"Carlos Gómez"};
    setReceipts(a=>[r,...a]);setReceipt(r);go("receiptDetail");note("Recepción registrada.");
  };
  const toolbar = placeholder => <div className="toolbar"><div className="search">⌕ <input value={q} onChange={e=>setQ(e.target.value)} placeholder={placeholder}/></div><select value={filter} onChange={e=>setFilter(e.target.value)}><option>Todos</option>{(page==="suppliers"?["Activos","Inactivos"]:page==="receipts"?["Completa","Parcial","Con diferencias"]:["En tránsito","Recepcionado","En preparación","Cancelado"]).map(x=><option key={x}>{x}</option>)}</select></div>;
  const head=(title,sub,action)=><div className="pageHead"><div className="headIcon">▣</div><div><h1>{title}</h1><p>{sub}</p></div>{action&&<div className="headAction">{action}</div>}</div>;
  const tableFooter=(n,label)=><div className="footer">Mostrando {n?1:0} a {n} de {n} {label}<span>Filas por página　10　 ‹　 <b>1</b>　2　›</span></div>;

  return <WorkspaceShell capsule={false}>
    <ModuleHeader
      title="Compras"
      description="Gestiona tus órdenes de compra, recepciones y proveedores. Mantén tu stock actualizado."
      icon={<ShoppingBag size={20} strokeWidth={1.8} />}
      actions={
        <div className="flex flex-wrap gap-2">
          <button type="button" className={page==="orders"||page==="orderDetail"?"btn primary":"btn"} onClick={()=>go("orders")}>Órdenes de compra</button>
          <button type="button" className={page.startsWith("receipt")?"btn primary":"btn"} onClick={()=>go("receipts")}>Recepciones</button>
          <button type="button" className={page.startsWith("supplier")?"btn primary":"btn"} onClick={()=>go("suppliers")}>Proveedores</button>
        </div>
      }
    />
    <div className="inventi" style={{display:"block",minHeight:"auto",background:"transparent"}}>
    
    <div className="main" style={{padding:0}}>

      {page==="orders"&&<>
        <div className="metrics"><Metric label="Total de compras (mes)" value={cash(18650)} sub="↑ 22% vs. mes anterior" icon="▤"/><Metric label="Órdenes pendientes" value="5" sub={cash(7320)} icon="◷"/><Metric label="En tránsito" value="3" sub={cash(4890)} icon="▰"/></div>
        {toolbar("Buscar por número de compra, proveedor, producto...")}
        <div className="tableBox"><table><thead><tr><th></th><th>N° Compra</th><th>Fecha</th><th>Proveedor</th><th>Total</th><th>Estado</th><th>Acciones</th></tr></thead><tbody>{filteredOrders.map(o=><tr key={o.id}><td><input type="checkbox"/></td><td><button className="link" onClick={()=>openOrder(o)}>{o.id}</button></td><td>{o.date}<small>{o.time}</small></td><td>{supplierOf(o.sid).name}<small>RUC: {supplierOf(o.sid).ruc}</small></td><td>{cash(o.total)}</td><td><Badge>{o.status}</Badge></td><td><IconButton title="Ver detalle" onClick={()=>openOrder(o)}>◉</IconButton></td></tr>)}</tbody></table></div>{tableFooter(filteredOrders.length,"compras")}
      </>}

      {page==="suppliers"&&<>
        {head("Compras / Proveedores","Gestiona tu catálogo de proveedores. Mantén su información actualizada para tus órdenes de compra.",<Button primary onClick={newSupplier}>＋ Nuevo proveedor　⌄</Button>)}
        <div className="metrics four"><Metric label="Total de proveedores" value={suppliers.length} sub="↑ 20% vs. mes anterior" icon="♙"/><Metric label="Proveedores activos" value={suppliers.filter(s=>s.active).length} icon="✓"/><Metric label="Proveedores con compras" value="9" sub="Últimos 6 meses" icon="◷"/><Metric label="Proveedores inactivos" value={suppliers.filter(s=>!s.active).length} icon="⊗"/></div>
        {toolbar("Buscar por nombre, RUC, contacto, correo...")}
        <div className="tableBox"><table><thead><tr><th></th><th>Proveedor</th><th>RUC</th><th>Contacto</th><th>Teléfono</th><th>Correo</th><th>Total compras (12m)</th><th>Estado</th><th>Acciones</th></tr></thead><tbody>{filteredSuppliers.map(s=><tr key={s.id}><td><input type="checkbox"/></td><td><div className="supplierCell"><i>{s.name.split(" ").slice(0,2).map(w=>w[0]).join("")}</i><span>{s.name}<small>{s.type}</small></span></div></td><td>{s.ruc}</td><td>{s.contact}</td><td><span className="wa">●</span> {s.phone}</td><td><a className="link" href={`mailto:${s.email}`}>{s.email}</a></td><td>{cash(s.total)}</td><td><Badge>{s.active?"Activo":"Inactivo"}</Badge></td><td><div className="actions"><IconButton title="Ver proveedor" onClick={()=>openSupplier(s)}>◉</IconButton><IconButton title="Editar proveedor" onClick={()=>editSupplier(s)}>✎</IconButton><IconButton title="Más acciones" onClick={()=>openSupplier(s)}>•••</IconButton></div></td></tr>)}</tbody></table></div>{tableFooter(filteredSuppliers.length,"proveedores")}
      </>}

      {page==="supplierForm"&&form&&<>
        <div className="crumb"><button onClick={()=>go("suppliers")}>Compras / Proveedores</button>　›　{form.id?"Editar proveedor":"Nuevo proveedor"}</div>
        {head(form.id?"Editar proveedor":"Nuevo proveedor","Registra la información del proveedor. Los campos marcados con * son obligatorios.",<><Button onClick={()=>go("suppliers")}>× Cancelar</Button><Button primary onClick={saveSupplier}>▣ Guardar proveedor</Button></>)}
        <div className="formGrid">
          <section className="card"><h3>▣　Información general</h3><div className="grid2">
            <Field label="Nombre o razón social" required><input value={form.name} onChange={e=>setForm({...form,name:e.target.value})} placeholder="Ej. Café del Valle SAC"/></Field>
            <Field label="RUC" required><input value={form.ruc} onChange={e=>setForm({...form,ruc:e.target.value})} placeholder="Ej. 20123456789"/></Field>
            <Field label="Nombre comercial (opcional)"><input value={form.trade||""} onChange={e=>setForm({...form,trade:e.target.value})} placeholder="Ej. Café del Valle"/></Field>
            <Field label="Tipo de proveedor"><select value={form.type||""} onChange={e=>setForm({...form,type:e.target.value})}><option value="">Seleccionar...</option>{["Alimentos y bebidas","Embalajes","Insumos varios","Limpieza y oficina","Servicios","Varios"].map(x=><option key={x}>{x}</option>)}</select></Field>
            <Field label="Descripción (opcional)"><textarea value={form.description||""} onChange={e=>setForm({...form,description:e.target.value})} placeholder="Breve descripción del proveedor..."/></Field>
          </div></section>
          <section className="card"><h3>♙　Información de contacto</h3><div className="grid2">
            <Field label="Persona de contacto"><input value={form.contact||""} onChange={e=>setForm({...form,contact:e.target.value})} placeholder="Ej. Luis Rojas"/></Field>
            <Field label="Cargo"><input value={form.role||""} onChange={e=>setForm({...form,role:e.target.value})} placeholder="Ej. Gerente Comercial"/></Field>
            <Field label="Teléfono"><input value={form.phone||""} onChange={e=>setForm({...form,phone:e.target.value})} placeholder="Ej. 987 654 321"/></Field>
            <Field label="Correo electrónico"><input type="email" value={form.email||""} onChange={e=>setForm({...form,email:e.target.value})} placeholder="ejemplo@proveedor.com"/></Field>
            <Field label="Sitio web (opcional)"><input value={form.website||""} onChange={e=>setForm({...form,website:e.target.value})} placeholder="https://www.proveedor.com"/></Field>
          </div></section>
          <section className="card"><h3>⌖　Dirección</h3><div className="grid2">
            <Field label="Dirección principal"><input value={form.address||""} onChange={e=>setForm({...form,address:e.target.value})} placeholder="Av. Los Olivos 123"/></Field>
            <Field label="País"><select value={form.country||"Perú"} onChange={e=>setForm({...form,country:e.target.value})}><option>Perú</option><option>Chile</option><option>Colombia</option></select></Field>
            <Field label="Departamento"><select value={form.department||""} onChange={e=>setForm({...form,department:e.target.value})}><option value="">Seleccionar...</option>{["Lima","Cusco","Junín","Arequipa","Piura"].map(x=><option key={x}>{x}</option>)}</select></Field>
            <Field label="Provincia"><input value={form.province||""} onChange={e=>setForm({...form,province:e.target.value})}/></Field>
            <Field label="Distrito"><input value={form.district||""} onChange={e=>setForm({...form,district:e.target.value})}/></Field>
            <Field label="Código postal (opcional)"><input value={form.postal||""} onChange={e=>setForm({...form,postal:e.target.value})} placeholder="Ej. 15001"/></Field>
          </div></section>
          <section className="card"><h3>▤　Condiciones comerciales</h3><div className="grid2">
            <Field label="Condición de pago"><select value={form.payment||""} onChange={e=>setForm({...form,payment:e.target.value})}><option value="">Seleccionar...</option>{["Contado","Transferencia bancaria","Crédito","Yape / Plin","Otro"].map(x=><option key={x}>{x}</option>)}</select></Field>
            <Field label="Días de crédito"><input type="number" value={form.creditDays||0} onChange={e=>setForm({...form,creditDays:e.target.value})}/></Field>
            <Field label="Moneda"><select value={form.currency||"Soles (S/)"} onChange={e=>setForm({...form,currency:e.target.value})}><option>Soles (S/)</option><option>Dólares (US$)</option></select></Field>
            <Field label="Límite de crédito (opcional)"><input value={form.creditLimit||""} onChange={e=>setForm({...form,creditLimit:e.target.value})} placeholder="S/ 0.00"/></Field>
            <Field label="Precio incluye IGV"><select value={form.includesTax||"Sí"} onChange={e=>setForm({...form,includesTax:e.target.value})}><option>Sí</option><option>No</option></select></Field>
            <Field label="Proveedor activo"><label className="checkLine"><input type="checkbox" checked={!!form.active} onChange={e=>setForm({...form,active:e.target.checked})}/> Sí, este proveedor está activo</label></Field>
          </div></section>
          <section className="card wide"><h3>▤　Notas y archivos</h3><div className="grid2"><Field label="Notas adicionales (opcional)"><textarea value={form.notes||""} onChange={e=>setForm({...form,notes:e.target.value})} placeholder="Información adicional sobre el proveedor..."/></Field><Field label="Documento adjunto (opcional)"><label className="upload">⇧　Arrastra un archivo aquí o haz clic para seleccionar<input type="file" accept=".pdf,.jpg,.png"/><small>Formatos: PDF, JPG, PNG (Máx. 5 MB)</small></label></Field></div></section>
        </div>
      </>}

      {page==="supplierDetail"&&<>
        <div className="crumb"><button onClick={()=>go("suppliers")}>Compras / Proveedores</button>　›　Ver proveedor</div>
        <div className="detailTitle"><button className="back" onClick={()=>go("suppliers")}>←</button><i className="avatar">{supplier.name.split(" ").slice(0,2).map(w=>w[0]).join("")}</i><div><h1>{supplier.name} <Badge>{supplier.active?"Activo":"Inactivo"}</Badge></h1><p>RUC: {supplier.ruc}　|　{supplier.type}</p></div><div className="headAction"><Button onClick={()=>editSupplier(supplier)}>✎ Editar proveedor</Button><Button onClick={()=>note("Acciones adicionales")}>••• Más acciones　⌄</Button></div></div>
        <div className="metrics four"><Metric label="Total de compras (12m)" value={cash(supplier.total)} sub="↑ 25% vs. periodo anterior"/><Metric label="Órdenes de compra" value={supplier.orders} sub="8 completadas"/><Metric label="Recepciones" value={supplier.receipts} sub="2 pendientes"/><Metric label="Última compra" value="25/09/2026" sub="REC-2026-0012"/></div>
        <div className="detailGrid">
          <section className="card"><h3>ⓘ　Información general</h3><div className="infoGrid"><Info label="Nombre o razón social" value={supplier.name}/><Info label="RUC" value={supplier.ruc}/><Info label="Nombre comercial" value={supplier.trade||supplier.name}/><Info label="Tipo de proveedor" value={supplier.type}/><Info label="Descripción" value={supplier.description||"Proveedor registrado en Inventi."} wide/></div></section>
          <section className="card"><h3>♧　Información de contacto</h3><div className="infoGrid"><Info label="Persona de contacto" value={supplier.contact}/><Info label="Cargo" value={supplier.role||"—"}/><Info label="Teléfono" value={supplier.phone}/><Info label="Dirección" value={supplier.address}/><Info label="Correo electrónico" value={supplier.email}/><Info label="Estado" value={<Badge>{supplier.active?"Activo":"Inactivo"}</Badge>}/><Info label="Sitio web" value={supplier.website||"—"}/><Info label="Fecha de registro" value="15/01/2025"/></div></section>
        </div>
        <section className="card history"><div className="tabs"><button className="active">▤　Historial de compras</button><button onClick={()=>note("Productos suministrados")}>▱　Productos suministrados</button><button onClick={()=>note("Condiciones comerciales")}>▤　Condiciones comerciales</button><button onClick={()=>note("Notas")}>▤　Notas</button><button onClick={()=>note("Archivos")}>⌁　Archivos</button></div><table><thead><tr><th>N° Compra</th><th>Fecha</th><th>Recepción</th><th>Ítems</th><th>Total</th><th>Estado</th><th>Responsable</th><th>Acciones</th></tr></thead><tbody>{orders.filter(o=>o.sid===supplier.id).map(o=><tr key={o.id}><td><button className="link" onClick={()=>openOrder(o)}>{o.id}</button></td><td>{o.date}</td><td>REC-2026-0012</td><td>{o.items}</td><td>{cash(o.total)}</td><td><Badge>{o.status==="Recepcionado"?"Completa":o.status}</Badge></td><td>Carlos Gómez</td><td><IconButton onClick={()=>openOrder(o)}>◉</IconButton></td></tr>)}</tbody></table></section>
      </>}

      {page==="receipts"&&<>
        {head("Compras / Recepciones","Registra y gestiona las recepciones de productos de tus órdenes de compra.",<Button primary onClick={()=>go("receiptForm")}>＋ Registrar recepción</Button>)}
        <div className="metrics four"><Metric label="Recepciones (mes)" value="12" sub="↑ 33% vs. mes anterior"/><Metric label="Total recibido" value={cash(18200)}/><Metric label="Recepciones pendientes" value="5" sub={cash(7320)}/><Metric label="Recepciones con diferencias" value="2" sub={cash(1180)}/></div>
        {toolbar("Buscar por N° recepción, N° compra, proveedor...")}
        <div className="tableBox"><table><thead><tr><th></th><th>N° Recepción</th><th>Fecha</th><th>N° Compra</th><th>Proveedor</th><th>Ítems</th><th>Total recibido</th><th>Estado</th><th>Responsable</th><th>Acciones</th></tr></thead><tbody>{filteredReceipts.map(r=><tr key={r.id}><td><input type="checkbox"/></td><td><button className="link" onClick={()=>{setReceipt(r);go("receiptDetail")}}>{r.id}</button></td><td>{r.date}<small>{r.time}</small></td><td><button className="link" onClick={()=>openOrder(orders[r.oi]||orders[0])}>{orders[r.oi]?.id||"COM-2026-0054"}</button></td><td>{supplierOf(orders[r.oi]?.sid||1).name}<small>RUC: {supplierOf(orders[r.oi]?.sid||1).ruc}</small></td><td>{r.items}</td><td>{cash(r.total)}</td><td><Badge>{r.status}</Badge></td><td>{r.responsible}</td><td><IconButton onClick={()=>{setReceipt(r);go("receiptDetail")}}>◉</IconButton></td></tr>)}</tbody></table></div>{tableFooter(filteredReceipts.length,"recepciones")}
      </>}

      {page==="receiptForm"&&<>
        <div className="crumb"><button onClick={()=>go("receipts")}>Compras / Recepciones</button>　›　Registrar recepción</div>
        {head("Registrar recepción","Registra los productos recibidos de una orden de compra.",<><Button onClick={()=>go("receipts")}>← Cancelar</Button><Button primary onClick={saveReceipt}>▣ Guardar recepción</Button></>)}
        <div className="receiptFormGrid">
          <section className="card"><h3>▣　1. Información principal</h3><div className="grid2">
            <Field label="Proveedor" required><select onChange={e=>{const s=suppliers.find(x=>x.id===Number(e.target.value));const o=orders.find(x=>x.sid===s?.id);if(o)setOrder(o)}} value={order.sid}><option value={1}>Café del Valle SAC</option>{suppliers.filter(s=>s.id!==1).map(s=><option value={s.id} key={s.id}>{s.name}</option>)}</select></Field>
            <Field label="N° Orden de compra"><select value={order.id} onChange={e=>setOrder(orders.find(o=>o.id===e.target.value)||orders[0])}>{orders.map(o=><option key={o.id}>{o.id}</option>)}</select></Field>
            <Field label="N° Recepción" required><input readOnly value={`REC-2026-${String(receipts.length+13).padStart(4,"0")}`}/></Field>
            <Field label="Fecha de recepción" required><input type="date" defaultValue="2026-09-29"/></Field>
            <Field label="Almacén / Sede" required><select><option>Almacén Principal - Lima</option><option>Almacén Secundario</option></select></Field>
            <Field label="Responsable" required><select><option>Carlos Gómez</option><option>Ana Martínez</option><option>Luis Rojas</option></select></Field>
            <Field label="Referencia (opcional)"><input placeholder="Guía de remisión, factura, nota..."/></Field>
          </div></section>
          <section className="card"><h3>▤　2. Documento de sustento</h3><div className="grid2"><Field label="Tipo de documento"><select><option>Guía de remisión</option><option>Factura</option><option>Boleta</option><option>Nota de entrega</option></select></Field><Field label="Serie"><input defaultValue="GR"/></Field><Field label="Número"><input defaultValue="001-012345"/></Field><Field label="Fecha de documento"><input type="date" defaultValue="2026-09-29"/></Field><Field label="Archivo"><label className="upload">⇧　Seleccionar archivo<input type="file" accept=".pdf,.jpg,.png"/><small>PDF, JPG, PNG (Máx. 5 MB)</small></label></Field></div></section>
          <section className="card"><h3>▧　3. Observaciones</h3><Field label="Observaciones (opcional)"><textarea placeholder="Ej. Productos en buen estado. Entrega parcial. Observaciones generales..."/></Field></section>
        </div>
        <section className="card productsCard"><div className="cardHead"><h3>▣　4. Productos recibidos</h3><Button onClick={()=>note("Selector de productos preparado para integración.")}>＋ Agregar productos</Button></div><div className="tableBox"><table><thead><tr><th>#</th><th>Producto</th><th>Presentación</th><th>U. medida</th><th>Cant. ordenada</th><th>Cant. a recibir</th><th>Cant. recibida</th><th>Estado</th><th>Acciones</th></tr></thead><tbody>{itemsSeed.map((p,i)=><tr key={p[1]}><td>{i+1}</td><td>{p[0]}<small>SKU: {p[1]}</small></td><td>{p[2]}</td><td>{i===3?"Caja":"Unidad"}</td><td>{p[3]}</td><td><input className="qty" type="number" defaultValue={p[3]}/></td><td><input className="qty" type="number" defaultValue={p[4]}/></td><td><Badge>{p[3]===p[4]?"Completo":"Parcial"}</Badge></td><td><IconButton onClick={e=>e.currentTarget.closest("tr").remove()}>♜</IconButton></td></tr>)}</tbody></table></div></section>
        <section className="card"><h3>⬡　5. Resumen de recepción</h3><div className="metrics three"><Metric label="Total de ítems" value="27" sub="de 27 ordenados"/><Metric label="Productos" value="4" sub="de 4 productos"/><Metric label="Estado" value={<Badge>Recepción completa</Badge>} sub="Todos los productos recibidos."/></div></section>
      </>}

      {page==="receiptDetail"&&<>
        <div className="crumb"><button onClick={()=>go("receipts")}>Compras / Recepciones</button>　›　{receipt.id}</div>
        {head(receipt.id,`${receipt.date}, ${receipt.time}　|　Proveedor: ${supplierOf(orders[receipt.oi]?.sid||1).name}`,<><Button onClick={()=>note("Vista de impresión preparada.")}>▣ Imprimir</Button><Button primary onClick={()=>note("Edición de recepción.")}>✎ Editar recepción</Button></>)}
        <div className="metrics four"><Metric label="Productos recibidos" value={receipt.items}/><Metric label="Total recibido" value={cash(receipt.total)}/><Metric label="Estado" value={<Badge>{receipt.status}</Badge>}/><Metric label="Responsable" value={receipt.responsible}/></div>
        <div className="detailGrid"><section className="card"><h3>▤　Información de recepción</h3><div className="infoGrid"><Info label="N° Recepción" value={receipt.id}/><Info label="Fecha de recepción" value={`${receipt.date} ${receipt.time}`}/><Info label="Orden de compra" value={<button className="link" onClick={()=>openOrder(orders[receipt.oi]||orders[0])}>{orders[receipt.oi]?.id}</button>}/><Info label="Proveedor" value={supplierOf(orders[receipt.oi]?.sid||1).name}/><Info label="Responsable" value={receipt.responsible}/><Info label="Estado" value={<Badge>{receipt.status}</Badge>}/></div></section><section className="card"><h3>▤　Documento de sustento</h3><div className="infoGrid"><Info label="Tipo de documento" value="Guía de remisión"/><Info label="Serie y número" value="GR 001-012345"/><Info label="Fecha de documento" value={receipt.date}/><Info label="Archivo adjunto" value="—"/></div></section></div>
        <section className="card"><h3>⬡　Productos recibidos</h3><div className="tableBox"><table><thead><tr><th>Producto</th><th>SKU</th><th>U. medida</th><th>Cant. ordenada</th><th>Cant. recibida</th><th>Estado</th></tr></thead><tbody>{itemsSeed.map(p=><tr key={p[1]}><td>{p[0]}</td><td>{p[1]}</td><td>Unidad</td><td>{p[3]}</td><td>{p[4]}</td><td><Badge>{p[3]===p[4]?"Completo":"Parcial"}</Badge></td></tr>)}</tbody></table></div></section>
      </>}

      {page==="orderDetail"&&<>
        <div className="orderDetail">
          <div className="orderHead"><span className="oc">OC</span><div><h1>{order.id}</h1><p>{order.date}, {order.time}　|　Proveedor: {supplierOf(order.sid).name}</p></div><Badge>{order.status}</Badge><button className="close" onClick={()=>go("orders")}>×</button></div>
          <div className="tabs"><button className="active">Resumen</button><button onClick={()=>note("Pestaña Productos")}>Productos</button><button onClick={()=>go("receiptForm")}>Recepción</button><button onClick={()=>note("Pestaña Pagos")}>Pagos</button><button onClick={()=>note("Historial")}>Historial</button></div>
          <div className="timeline">{["Orden creada","Confirmada","En tránsito","Recepción","Completada"].map((x,i)=><div key={x} className={i< (order.status==="Recepcionado"?5:order.status==="En tránsito"?3:2)?"done":""}><i>{i<2?"✓":i===2?"▰":"▤"}</i><b>{x}</b><small>{i===0?`${order.date}, ${order.time}`:i===1?order.date:i===2?order.date:"Pendiente"}</small></div>)}</div>
          <div className="statusBanner"><span>▰</span><div><b>{order.status==="En tránsito"?"La orden está en tránsito.":`Estado de la orden: ${order.status}.`}</b><small>Se estima la llegada el {order.due}.</small></div><Button primary onClick={()=>go("receiptForm")}>Registrar recepción　⌄</Button></div>
          <div className="orderGrid">
            <section className="card"><div className="cardHead"><h3>⬡　Información general</h3><button className="link" onClick={()=>note("Edición de compra")}>Editar</button></div><div className="infoGrid"><Info label="Proveedor" value={supplierOf(order.sid).name}/><Info label="RUC" value={supplierOf(order.sid).ruc}/><Info label="Contacto" value={supplierOf(order.sid).contact}/><Info label="Teléfono" value={supplierOf(order.sid).phone}/><Info label="Correo" value={supplierOf(order.sid).email}/><Info label="Dirección" value={supplierOf(order.sid).address}/><Info label="Fecha de orden" value={`${order.date}, ${order.time}`}/><Info label="Fecha estimada" value={order.due}/><Info label="Tipo de compra" value="Reposición de stock"/><Info label="Referencia" value="REF-2026-0987"/></div></section>
            <div className="stack"><section className="card"><h3>🛒　Resumen de compra</h3><div className="totals"><p><span>Productos ({order.items})</span><b>{cash(order.total/1.18)}</b></p><p><span>Descuentos</span><b>− S/ 0.00</b></p><p><span>Subtotal</span><b>{cash(order.total/1.18)}</b></p><p><span>IGV (18%)</span><b>{cash(order.total-order.total/1.18)}</b></p><p className="grand"><b>Total</b><strong>{cash(order.total)}</strong></p></div></section><section className="card"><h3>◷　Estado de pago <Badge>Pendiente</Badge></h3><div className="infoGrid"><Info label="Método de pago" value="Transferencia bancaria"/><Info label="Fecha de pago" value="—"/><Info label="N° operación" value="—"/></div><Button onClick={()=>note("Formulario de registro de pago.")}>▤ Registrar pago</Button></section></div>
            <section className="card"><h3>▰　Información de entrega</h3><div className="infoGrid"><Info label="Dirección de entrega" value={supplierOf(order.sid).address}/><Info label="Responsable" value="Carlos Gómez"/><Info label="Transportista" value="Shalom"/><Info label="N° seguimiento" value="SPH123456789"/></div></section>
            <div className="stack">{["✎ Editar compra","▣ Duplicar compra","⇩ Descargar PDF","➤ Enviar por correo","♜ Cancelar compra","▣ Imprimir"].map((x,i)=><Button key={x} red={i===4} onClick={()=>{if(i===4){setOrders(a=>a.map(o=>o.id===order.id?{...o,status:"Cancelado"}:o));setOrder({...order,status:"Cancelado"});note("Compra cancelada.");}else note(x)}}>{x}</Button>)}</div>
          </div>
        </div>
      </>}
    </div>
    {toast&&<div className="toast">{toast}</div>}
  </div>
  </WorkspaceShell>;
}
function Info({label,value,wide}){return <div className={"info "+(wide?"wide":"")}><small>{label}</small><div>{value}</div></div>}

