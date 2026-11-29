const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict'),crypto=require('node:crypto');
const w={catalogModelData:{}};
vm.runInNewContext(fs.readFileSync('catalogo/catalogo-assets/manuales/datos.js','utf8'),{window:w});
vm.runInNewContext(fs.readFileSync('catalogo/catalogo-assets/busqueda/matrix.js','utf8'),{window:w});
for(const [id,views,rows] of [['matrix-c-es-f',18,276],['matrix-led-endurance',5,62]]){
 const base='catalogo/catalogo-assets/manuales/'+id;
 vm.runInNewContext(fs.readFileSync(base+'/datos.js','utf8'),{window:w});
 const data=w.catalogModelData[id],sources=JSON.parse(fs.readFileSync(base+'/fuentes.json','utf8'));
 assert.equal(data.views.length,views);assert.equal(data.views.reduce((n,v)=>n+v.bom.length,0),rows);
 assert(w.catalogManuals.some(m=>m.id===id&&m.brand==='matrix'));
 assert.equal(w.catalogManuals.find(m=>m.id===id).revision,crypto.createHash('sha256').update(fs.readFileSync(base+'/datos.js','utf8').replaceAll('\r\n','\n')).digest('hex').slice(0,12));
 assert(w.catalogEquipmentSearchData.matrix[id].length>0);
 for(const view of data.views){
  assert.equal(view.bom.length,sources.find(s=>s.view===view.id).references);
  assert(view.labelEn&&view.titleEn&&view.callouts.length);
  assert(fs.existsSync('catalogo/'+view.image));
  const keys=new Set();
  for(const call of view.callouts){assert(view.parts[call.item]);assert(call.x>=0&&call.x<=100&&call.y>=0&&call.y<=100);assert(!keys.has(call.key));keys.add(call.key);}
  for(const part of view.bom)assert(typeof part.item==='string'&&typeof part.reference==='string'&&typeof part.sap==='string'&&part.description);
 }
 console.log('OK:',id,views,'vistas,',rows,'filas de BOM, marcadores vinculados e índice de inventario.');
}
