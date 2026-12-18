// Read-only inspector presentation. No physical units are inferred.
export const kinds={system:'Sistema',star:'Stella',planet:'Pianeta',moon:'Luna',asteroid:'Asteroide',comet:'Cometa',dwarf:'Pianeta nano',dust:'Polvere',ship:'Astronave'};
export function entityLabel(e){return e.data.name||kinds[e.kind]+' '+e.id.split(':').at(-1)}
export function inspectEntity(e,ship,planetTypes){
 if(!e)return [];
 const d=e.kind==='ship'&&ship?.id===e.id?ship:e.data;
 const rows=[['Categoria',kinds[e.kind]],['Identificatore',e.id],['Entità padre',e.parentId||'—']];
 const fields={seed:'Seed',name:'Nome',code:'Classe',label:'Classificazione',temperature:'Temperatura (K)',radius:'Raggio (unità grafiche)',size:'Dimensione (unità grafiche)',r:'Orbita (unità convenzionali)',ecc:'Eccentricità',moons:'Lune',ring:'Anelli',index:'Indice',x:'X (unità convenzionali)',y:'Y (unità convenzionali)',moving:'In movimento',target:'Destinazione',speed:'Parametro orbitale'};
 for(const [key,label] of Object.entries(fields))if(d[key]!==undefined)rows.push([label,typeof d[key]==='boolean'?(d[key]?'Sì':'No'):d[key]===null?'—':typeof d[key]==='number'?String(Number(d[key].toPrecision(7))):typeof d[key]==='object'?JSON.stringify(d[key]):String(d[key])]);
 if(e.kind==='planet')rows.push(['Tipo',planetTypes[d.type]?.[0]||'—']);
 if(e.kind==='asteroid')rows.push(['Tipo',['Carbonaceo','Roccioso','Metallico','Ghiacciato'][d.type]||'—']);
 return rows;
}
