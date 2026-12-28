const fs=require('fs'),vm=require('vm'),assert=require('assert'),crypto=require('crypto');
const src=fs.readFileSync('entrega/Code_Stock_Sucursales_72.gs','utf8');new vm.Script(src);const js=src.slice(src.indexOf('// Recuperacion de entradas iniciales interrumpidas:'));
const id='IM-PRUEBA-RECUPERACION-95',fecha=new Date('2026-12-27T20:00:00Z');
function fixture(n=6,completas=2,boundaryApplied=false){
 const tables={IngresosMasivos:[['ID','Usuario','Sucursal','Indice','Datos','Estado','Resultado','Fecha']],prod:[Array(16).fill('')],ex:[Array(5).fill('')],lots:[Array(12).fill('')],mov:[Array(16).fill('')]};
 for(let i=0;i<n;i++){
 const c='SKU-'+i,x={codigo:c,marca:'Marca',modelo:'Modelo'+i,color:'Negro',talla:'39',tipo:'INDIVIDUAL',escala:'',cantidad:1,costo:10};tables.IngresosMasivos.push([id,'admin','A',i,JSON.stringify(x),'PREPARADO','',fecha]);
 const cantidad=i<completas||i===completas&&boundaryApplied?1:0;tables.prod.push([c,'Marca','Modelo'+i,'Categoria','Negro','39',10,20,cantidad,0,'','SI','','INDIVIDUAL','','SI']);tables.ex.push([c,'A',cantidad,0,'']);
 if(i<=completas)tables.lots.push(['ORIGINAL-'+i,c,fecha,'A',1,1,10,'INDIVIDUAL','','admin','INGRESO MASIVO INICIAL '+id,'SI']);
 if(i<completas)tables.mov.push([fecha,id,c,'Marca','Modelo'+i,'Negro','39','ENTRADA',1,0,1,20,20,'admin','EXISTENCIA ANTERIOR · Lote ORIGINAL-'+i,'A']);
 }
 tables.IngresosMasivos.push([id,'admin','A',-1,'','EN_PROCESO','',fecha]);
 let writes=0,fail=0,released=0;const sheets={},formulas={};
 class Sheet{constructor(name){this.name=name;}getLastRow(){return tables[this.name].length;}getDataRange(){return {getValues:()=>structuredClone(tables[this.name])};}getRange(r,c,n=1,w=1){const h=this;return{getValue:()=>structuredClone(tables[h.name][r-1]?.[c-1]??''),getFormula:()=>formulas[h.name+'|'+r+'|'+c]||'',setNumberFormat(){return this;},getValues:()=>Array.from({length:n},(_,i)=>Array.from({length:w},(_,j)=>structuredClone(tables[h.name][r+i-1]?.[c+j-1]??''))),getFormulas:()=>Array.from({length:n},(_,i)=>Array.from({length:w},(_,j)=>formulas[h.name+'|'+(r+i)+'|'+(c+j)]||'')),setValue(v){return this.setValues([[v]]);},setValues(vv){for(let i=0;i<n;i++){tables[h.name][r+i-1]??=[];for(let j=0;j<w;j++){const v=vv[i][j];if(typeof v==='string'&&v.startsWith('=')){formulas[h.name+'|'+(r+i)+'|'+(c+j)]=v;tables[h.name][r+i-1][c+j-1]='';}else tables[h.name][r+i-1][c+j-1]=v;}}writes++;if(writes===fail)throw Error('Interrupcion simulada');}};}appendRow(v){this.getRange(this.getLastRow()+1,1,1,v.length).setValues([v]);}}
 for(const name of Object.keys(tables))sheets[name]=new Sheet(name);
 const ss={getSheetByName:n=>sheets[n]||null};const ctx={CONFIG:{PRODUCTOS:'prod',EXISTENCIAS:'ex',LOTES:'lots',MOV:'mov'},auth_:()=>{if(ctx.ses.rol!=='ADMIN')throw Error('No autorizado');return ctx.ses;},ses:{usuario:'admin',rol:'ADMIN'},sucursalUso_:(s,suc)=>suc,LockService:{getDocumentLock:()=>({tryLock:()=>ctx.available,releaseLock:()=>released++})},available:true,miFilas73_:()=>[],norm_:v=>String(v??'').trim().toUpperCase(),contFirma_:v=>crypto.createHash('sha256').update(JSON.stringify(v)).digest('hex'),compraBorradorValor_:v=>v instanceof Date?v.toISOString():v,hoja_:n=>{if(!sheets[n])throw Error('No sheet '+n);return sheets[n];},inventariableProducto_:f=>f[15],SpreadsheetApp:{getActiveSpreadsheet:()=>ss,flush(){}},hojaOCrea_:(s,n)=>{if(!sheets[n]){tables[n]=[];sheets[n]=new Sheet(n);}return sheets[n];},masivoEspacio_:()=>{}};
 vm.createContext(ctx);vm.runInContext(js,ctx);const run=(p={})=>ctx.recuperarInicial95_({id,sucursal:'A',aplicar:'NO',...p});
 const stock=()=>JSON.stringify([tables.prod,tables.ex,tables.lots,tables.mov]);return {ctx,tables,formulas,run,stock,get writes(){return writes;},set fail(v){fail=v;},get released(){return released;}};
}
function finish(f){let r=f.run();if(r.estado==='PREVIA')r=f.run({aplicar:'SI',firma:r.firma});for(let i=0;r.estado==='PENDIENTE'&&i<105;i++)r=f.run({aplicar:'SI'});assert.equal(r.estado,'RECUPERADO');return r;}
let f=fixture(),before=f.stock(),r=f.run();assert.equal(r.estado,'PREVIA');assert.equal(r.verificadas,2);assert.equal(r.porRecuperar,4);assert.equal(f.stock(),before);assert.equal(f.writes,0);assert.throws(()=>f.run({aplicar:'SI',firma:'mala'}),/previa/);assert.equal(f.writes,0);
f.run({aplicar:'SI',firma:r.firma});assert.throws(()=>f.ctx.bloquearRecuperacion95_('venta'),/pendiente/);f.ctx.bloquearRecuperacion95_('buscar');const originales=JSON.stringify(f.tables.mov.slice(0,3));finish(f);assert.equal(f.tables.lots.length,7);assert.equal(f.tables.mov.length,7);assert(f.tables.ex.slice(1).every(x=>x[2]===1));assert(f.tables.prod.slice(1).every(x=>x[8]===1));assert.equal(JSON.stringify(f.tables.mov.slice(0,3)),originales);before=f.stock();finish(f);assert.equal(f.stock(),before);f.ctx.bloquearRecuperacion95_('venta');
f=fixture(6,2,true);finish(f);assert(f.tables.ex.slice(1).every(x=>x[2]===1));assert.equal(f.tables.mov.length,7);
// Exact reported shape: 196 references, 98 entries complete, one lot without movement.
f=fixture(196,98);r=finish(f);assert.equal(r.referencias,196);assert.equal(r.verificadas,98);assert.equal(f.tables.lots.length,197);assert.equal(f.tables.mov.length,197);assert(f.tables.ex.slice(1).every(x=>x[2]===1));
// Every acknowledged/lost write boundary may be retried without adding twice.
for(let at=1;at<30;at++){f=fixture(5,1);f.fail=at;try{finish(f);}catch(e){assert.match(e.message,/Interrupcion/);}f.fail=0;finish(f);assert.equal(f.tables.lots.length,6);assert.equal(f.tables.mov.length,6);assert(f.tables.ex.slice(1).every(x=>x[2]===1));}
for(const mutate of [f=>f.tables.lots.push([...f.tables.lots[1]]),f=>f.tables.ex[4][2]=7,f=>f.tables.prod[4][8]=2,f=>f.tables.prod[4][2]='Otro',f=>f.tables.mov.push([new Date('2026-12-28'), 'VENTA','SKU-3','','','','','SALIDA',1,1,0,0,0,'','','A']),f=>f.tables.prod.splice(4,1),f=>f.tables.lots[3][5]=0]){f=fixture();mutate(f);before=f.stock();r=f.run();assert.equal(r.estado,'BLOQUEADO');assert.equal(f.stock(),before);assert.equal(f.writes,0);}
f=fixture();f.ctx.ses.rol='BODEGA';assert.throws(()=>f.run(),/autorizado/);f=fixture();f.ctx.ses.usuario='otro';assert.throws(()=>f.run(),/usuario/);f=fixture();f.ctx.available=false;assert.equal(f.run().estado,'EJECUTANDO');assert.equal(f.writes,0);assert.equal(f.released,0);
f=fixture();r=f.run();f.run({aplicar:'SI',firma:r.firma});f.tables.ex[4][2]=9;before=f.stock();assert.throws(()=>finish(f),/dato cambio/);assert.equal(f.stock(),before);
f=fixture();r=f.run();f.run({aplicar:'SI',firma:r.firma});f.tables.IngresosMasivos[1][4]='{}';assert.throws(()=>finish(f));
// The original verifier must accept every repaired record and close only the receipt.
f=fixture(196,98);finish(f);f.ctx.masivoAuth_=()=>({ses:f.ctx.ses,suc:'A'});f.ctx.num_=x=>Number(x)||0;
vm.runInContext(src.slice(src.indexOf('function verificarInicial82_('),src.indexOf('// Imagen opcional por marca/modelo/color:')),f.ctx);
before=f.stock();r=f.ctx.verificarInicial82_({id,cerrar:'SI'});assert.equal(r.estado,'COMPLETADO');assert.equal(r.resultado.referencias,196);assert.equal(f.stock(),before);
// No read/write of QR formula cells is included in the recovery plan.
f=fixture();f.formulas['prod|4|13']='=IMAGE("QR")';finish(f);assert.equal(f.formulas['prod|4|13'],'=IMAGE("QR")');
// Restore initial data from the server even when no local draft remains: read-only.
f=fixture(196,98);before=f.stock();r=f.ctx.restaurarInicial96_({id,sucursal:'A'});assert.equal(r.carga.filas.length,196);assert.equal(r.carga.opciones.modo,'INICIAL');assert.equal(r.carga.id,id);assert.equal(r.carga.enviado,true);assert.equal(r.carga.filas[98].codigoMaestro,'SKU-98');assert.equal(f.stock(),before);assert.equal(f.writes,0);
f=fixture();f.tables.mov.splice(1);assert.throws(()=>f.ctx.restaurarInicial96_({id,sucursal:'A'}),/evidencia/);assert.equal(f.writes,0);
f=fixture();f.ctx.ses.usuario='otro';assert.throws(()=>f.ctx.restaurarInicial96_({id,sucursal:'A'}),/usuario/);
f=fixture();f.ctx.ses.rol='BODEGA';assert.throws(()=>f.ctx.restaurarInicial96_({id,sucursal:'A'}),/autorizado/);
assert(src.includes("bloquearRecuperacion95_(a)"));
const html=fs.readFileSync('entrega/index.html','utf8');for(const m of html.matchAll(/<script(?:\s[^>]*)?>([\s\S]*?)<\/script>/g))new vm.Script(m[1]);assert(html.includes('Revisar / recuperar pendientes del mismo ID'));assert(html.includes("if(BM_BUSY||!SESION||SESION.rol!=='ADMIN')return"));
console.log('OK recuperar95: 196/98/99, previa sin escrituras, permisos, lotes/saldos/historial, plan durable, bloques, bloqueo global, cambio de datos e interrupciones/reintentos sin duplicar');

module.exports={fixture};
