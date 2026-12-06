const fs=require('fs'),vm=require('vm'),assert=require('assert');
const source=fs.readFileSync('entrega/Code_Stock_Sucursales_72.gs','utf8');
const helper=source.slice(source.indexOf('function verificarInicial82_('));
const id='IM-PRUEBA-CARGA-82';
function fixture(){
 const tables={log:[['header'],[id,'usuario','A',0,JSON.stringify({codigo:'SKU',cantidad:2,costo:10,tipo:'INDIVIDUAL',escala:''}),'PREPARADO',''],[id,'usuario','A',-1,'','EN_PROCESO','']],lots:[['header'],['LOT-PRUEBA','SKU','fecha','A',2,2,10,'INDIVIDUAL','','usuario','INGRESO MASIVO INICIAL '+id,'SI']],mov:[['header'],['fecha',id,'SKU','Marca','Modelo','Negro','40','ENTRADA',2,0,2,20,40,'usuario','EXISTENCIA ANTERIOR · Lote LOT-PRUEBA','A']],ex:[['header'],['SKU','A',2,0,'']],prod:[['header'],['SKU','','','','','','','',2]]};
 const writes=[];let released=0,reads=0;const sheets={};for(const [name,rows] of Object.entries(tables))sheets[name]={getLastRow:()=>rows.length,getDataRange:()=>({getValues:()=>{reads++;return structuredClone(rows);}}),getRange:(r,c,n=1,w=1)=>({getValues:()=>{reads++;return rows.slice(r-1,r-1+n).map(a=>a.slice(c-1,c-1+w));},setValue:v=>{writes.push([name,r,c,v]);rows[r-1][c-1]=v;}})};
 const ctx={CONFIG:{LOTES:'lots',MOV:'mov',EXISTENCIAS:'ex',PRODUCTOS:'prod'},masivoAuth_:p=>{assert.equal(p.modo,'INICIAL');if(p.token==='denied')throw Error('No autorizado');return{ses:{usuario:'usuario'},suc:'A'};},norm_:s=>String(s).trim().toUpperCase(),num_:s=>Number(s)||0,hoja_:s=>sheets[s],SpreadsheetApp:{getActiveSpreadsheet:()=>({getSheetByName:n=>n==='IngresosMasivos'?sheets.log:null}),flush(){}},LockService:{getDocumentLock:()=>({tryLock:()=>ctx.available,releaseLock:()=>released++})},available:true};vm.createContext(ctx);vm.runInContext(helper,ctx);
 return{tables,writes,ctx,run:(cerrar='NO',extra={})=>ctx.verificarInicial82_({id,cerrar,...extra}),stock:()=>JSON.stringify([tables.lots,tables.mov,tables.ex,tables.prod]),get released(){return released;},get reads(){return reads;}};
}
let f=fixture(),before=f.stock(),r=f.run();assert.equal(r.estado,'VERIFICADO');assert.equal(r.verificadas,1);assert.equal(f.writes.length,0);assert.equal(f.released,1);
r=f.run('SI');assert.equal(r.estado,'COMPLETADO');assert.equal(r.resultado.unidades,2);assert.equal(f.stock(),before);assert.deepEqual(f.writes.map(w=>w.slice(0,3)),[['log',3,7],['log',3,6]]);f.run('SI');assert.equal(f.writes.length,2);
f=fixture();f.ctx.available=false;assert.equal(f.run('SI').estado,'EJECUTANDO');assert.equal(f.reads,0);assert.equal(f.released,0);assert.equal(f.writes.length,0);
for(const mutate of [f=>f.tables.mov.pop(),f=>f.tables.lots.push([...f.tables.lots[1]]),f=>f.tables.lots[1][4]=3,f=>f.tables.lots[1][6]=11,f=>f.tables.mov[1][14]='EXISTENCIA ANTERIOR · Lote OTRO',f=>f.tables.ex[1][2]=1,f=>f.tables.prod[1][8]=1,f=>f.tables.mov.push(['fecha',id,'OTRO','','','','','ENTRADA',1,0,1,0,0,'usuario','','A'])]){
 f=fixture();mutate(f);before=f.stock();assert.equal(f.run('SI').estado,'REQUIERE_REVISION');assert.equal(f.writes.length,0);assert.equal(f.stock(),before);assert.equal(f.tables.log[2][5],'EN_PROCESO');
}
for(const mutate of [f=>f.tables.log[1][1]='otro',f=>f.tables.log[1][2]='B',f=>f.tables.log[1][3]=2,f=>f.tables.log.push([...f.tables.log[1]]),f=>f.tables.log[1][4]='{}']){f=fixture();mutate(f);assert.throws(()=>f.run('SI'));assert.equal(f.writes.length,0);assert.equal(f.released,1);}
f=fixture();assert.throws(()=>f.run('SI',{token:'denied'}));assert.equal(f.reads,0);
// Stock sold after the original entry is preserved; only the receipt is closed.
f=fixture();f.tables.lots[1][5]=1;f.tables.ex[1][2]=1;f.tables.prod[1][8]=1;before=f.stock();assert.equal(f.run('SI').estado,'COMPLETADO');assert.equal(f.stock(),before);
// A multi-reference interrupted load cannot close while any reference lacks evidence.
f=fixture();f.tables.log.splice(2,0,[id,'usuario','A',1,JSON.stringify({codigo:'FALTA',cantidad:3,costo:10,tipo:'INDIVIDUAL',escala:''}),'PREPARADO','']);r=f.run('SI');assert.equal(r.estado,'REQUIERE_REVISION');assert.equal(r.verificadas,1);assert.equal(r.referencias,2);assert.equal(f.writes.length,0);
const html=fs.readFileSync('entrega/index.html','utf8'),js=html.slice(html.indexOf('async function bmVerificarInicial82('),html.indexOf('async function bmConsultar('));
async function ui(){let calls=[],completed=0,panel;const c={BM:{id,sucursal:'A'},TOKEN:'t',SUCURSAL:'A',bmMsg(){},$:n=>n==='bmResumen'?{after:p=>panel=p}:null,document:{createElement:()=>({style:{}})},esc:s=>String(s).replaceAll('<','&lt;'),confirm:()=>true,bmCompletar:()=>completed++,bmCall:async(a,p)=>{calls.push([a,p]);return p.cerrar==='NO'?{estado:'VERIFICADO',referencias:1,unidades:2}:{estado:'COMPLETADO',resultado:{ok:true}};}};vm.createContext(c);vm.runInContext(js,c);await c.bmVerificarInicial82();assert.equal(completed,1);assert.deepEqual(calls.map(x=>x[1].cerrar),['NO','SI']);assert(calls.every(x=>x[0]==='verificarinicial82'&&x[1].id===id));
 calls=[];c.confirm=()=>false;await assert.rejects(c.bmVerificarInicial82(),/Conserve/);assert.equal(calls.length,1);
 c.bmCall=async()=>({estado:'REQUIERE_REVISION',mensaje:'Revisar',detalle:[{codigo:'<SKU>',cantidad:2,lotes:1,movimientos:0,verificado:false,errores:['falta movimiento']}]});await assert.rejects(c.bmVerificarInicial82(),/Revisar/);assert(panel.innerHTML.includes('&lt;SKU>'));assert.equal(completed,1);
 c.bmCall=async()=>{c.SUCURSAL='B';return{estado:'VERIFICADO'};};await assert.rejects(c.bmVerificarInicial82(),/Cambio/);assert.equal(completed,1);
}
ui().then(()=>console.log('OK carga inicial82: evidencia completa, cierre sin reingreso, parciales/duplicados/permisos/lock, ventas posteriores, reintento y UI segura')).catch(e=>{console.error(e);process.exitCode=1;});
