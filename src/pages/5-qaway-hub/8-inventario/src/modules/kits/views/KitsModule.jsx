import React, { useState } from 'react';
import "./KitsModule.css";
import { Package } from 'lucide-react';
import { WorkspaceShell, ModuleHeader } from '@/shared/shell';

const kits = [
  {sku:'KIT-OF-001',name:'Kit Oficina Esencial',type:'Paquete',parts:3,price:125,cost:82.4,margin:34,stock:25},
  {sku:'KIT-CAF-001',name:'Pack Café Ejecutivo',type:'Kit armado',parts:4,price:120,cost:78.5,margin:35,stock:18},
  {sku:'KIT-ESC-001',name:'Kit Inicio de Clases',type:'Paquete',parts:5,price:150,cost:102.3,margin:32,stock:12},
  {sku:'KIT-LIM-001',name:'Combo Limpieza',type:'Paquete',parts:4,price:95,cost:63.2,margin:33,stock:8},
  {sku:'KIT-STR-001',name:'Kit Streaming Básico',type:'Kit armado',parts:4,price:290,cost:205,margin:29,stock:5}
];
const fmt=n=>'S/ '+Number(n).toFixed(2);
export default function KitsModule(){
 const [view,setView]=useState('Lista de kits'),[query,setQuery]=useState(''),[type,setType]=useState('Todos'),[selected,setSelected]=useState(1),[drawer,setDrawer]=useState(false);
 const data=kits.filter(k=>(type==='Todos'||k.type===type)&&k.name.toLowerCase().includes(query.toLowerCase()));
 return <WorkspaceShell capsule={false}>
 <ModuleHeader
   title={view}
   description={view==='Lista de kits'?'Agrupa productos para venderlos como una solución, controlar sus componentes y calcular su precio.':'Administra '+view.toLowerCase()+' de tus kits y paquetes.'}
   icon={<Package size={20} strokeWidth={1.8} />}
   actions={
     <div className="flex flex-wrap gap-2">
       {['Lista de kits','Componentes','Tipos de kits','Configuración'].map(v=>(
         <button key={v} type="button" className={view===v?'btn primary':'btn'} onClick={()=>{setView(v);setDrawer(false)}}>{v}</button>
       ))}
     </div>
   }
 />
 <div className="kits" style={{display:'block',minHeight:'auto',background:'transparent'}}>
 <div className={drawer?'narrow':''}>
 <div className="stats">{[['12','Kits activos'],['48','Productos agrupados'],['S/ 4,680.00','Valor de venta de kits'],['8','Kits con stock disponible']].map(s=><div className="stat"><b>{s[0]}</b><span>{s[1]}</span></div>)}</div>
 {view==='Lista de kits'&&<section className="panel"><div className="tabs">{['Todos','Paquete','Kit armado'].map(t=><button className={type===t?'on':''} onClick={()=>setType(t)}>{t==='Todos'?'Todos los kits':t==='Paquete'?'Paquetes':'Kits armados'}</button>)}<button onClick={()=>setView('Componentes')}>Componentes</button></div><div className="filters"><input value={query} onChange={e=>setQuery(e.target.value)} placeholder="⌕ Buscar kit por nombre o SKU..."/><button>Más filtros</button></div><div className="scroll"><table><thead><tr>{['Kit / Paquete','SKU','Tipo','Componentes','Precio de venta','Costo estimado','Margen','Disponibilidad','Estado','Acciones'].map(x=><th>{x}</th>)}</tr></thead><tbody>{data.map(k=><tr onClick={()=>{setSelected(kits.indexOf(k));setDrawer(true)}}><td><b>{k.name}</b></td><td>{k.sku}</td><td>{k.type}</td><td>{k.parts} prod.</td><td>{fmt(k.price)}</td><td>{fmt(k.cost)}</td><td><em>{k.margin}%</em></td><td>{k.stock} kits</td><td><em>Activo</em></td><td><button>✎</button> <button>•••</button></td></tr>)}</tbody></table></div><footer>Mostrando {data.length} de 12 kits　　Filas por página　10　　‹　1　2　›</footer></section>}
 {view==='Componentes'&&<section className="panel"><h3>Componentes de kits</h3><table><thead><tr><th>Kit / Paquete</th><th>Producto (componente)</th><th>SKU</th><th>Cantidad</th><th>Costo unit.</th><th>Stock actual</th><th>Estado</th></tr></thead><tbody>{[['Pack Café Ejecutivo','Café El Colono Premium','COL-250-MOL','1 un.','S/ 72.00','99'],['Pack Café Ejecutivo','Taza de cerámica','TAZ-001','2 un.','S/ 4.50','45'],['Pack Café Ejecutivo','Filtro de papel #2','FIL-002','1 caja','S/ 3.50','120'],['Pack Café Ejecutivo','Cafetera de goteo','CAF-001','1 un.','S/ 28.00','18']].map(r=><tr>{r.map(c=><td>{c}</td>)}<td>Activo</td></tr>)}</tbody></table></section>}
 {view==='Tipos de kits'&&<section className="panel"><h3>Tipos de kits</h3><table><thead><tr><th>Tipo de kit</th><th>Descripción</th><th>Kits asociados</th><th>Productos promedio</th><th>Uso en ventas</th><th>Estado</th></tr></thead><tbody>{[['Kit armado','Conjunto de productos predefinidos y listos para la venta',6,4.2],['Kit personalizado','El cliente selecciona los componentes del kit',3,3.5],['Kit de regalo','Kits con presentación especial para obsequios',2,4],['Kit promocional','Kits con precio especial y promociones',4,3.8],['Kit corporativo','Kits diseñados para empresas y pedidos por volumen',1,5]].map(r=><tr>{r.map(c=><td>{c}</td>)}<td>Sí</td><td>Activo</td></tr>)}</tbody></table></section>}
 {view==='Configuración'&&<div className="settings">{['Información general','Ajustes de componentes','Precios y promociones','Inventario','Ventas y documentos','Configuración avanzada'].map((s,i)=><section className="panel"><h3>{s}</h3>{(i===0?['Código base: KIT-','Unidad por defecto: Unidad','Estado por defecto: Activo','Tipo por defecto: Kit armado']:i===1?['Permitir componentes opcionales','Validar stock de componentes','Permitir sustitución','Sugerir componentes alternativos']:i===2?['Cálculo de precio: Suma de componentes','Redondeo: Sin redondeo','Permitir promociones','Mostrar ahorro']:i===3?['Descontar stock: Al vender el kit','Manejo de stock: Sin stock propio','Controlar stock mínimo']:i===4?['Permitir venta de kits','Mostrar componentes en documentos']:['Generar kit en almacén','Requerir aprobación para cambios']).map(t=><p><input type="checkbox"/> {t}</p>)}</section>)}</div>}
 </div>
 {drawer&&<aside className="drawer"><button onClick={()=>setDrawer(false)}>×</button><h2>{kits[selected].name}</h2><p>SKU: {kits[selected].sku}</p><hr/>Tipo: {kits[selected].type}<hr/>Precio de venta: {fmt(kits[selected].price)}<hr/>Costo estimado: {fmt(kits[selected].cost)}<hr/>Margen: {kits[selected].margin}%<hr/>Disponibilidad: {kits[selected].stock} kits<h3>Productos incluidos</h3><p>Café, taza, filtro y cafetera</p><button className="primary">Editar kit</button></aside>}
 </div>
 </WorkspaceShell>;
}
