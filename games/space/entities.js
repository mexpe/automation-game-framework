export function galaxyId(root,s,c,g,shape){return 'universe:'+root+'/super:'+s+'/cluster:'+c+'/galaxy:'+g+'/shape:'+shape}
export function systemId(galaxy,slot){return galaxy+'/system:'+slot}
export class EntityRegistry{
 #entries=new Map();
 add(id,kind,parentId,data){if(this.#entries.has(id))throw Error('Duplicate entity: '+id);this.#entries.set(id,{id,kind,parentId,data});return id}
 get(id){const e=this.#entries.get(id);return e?structuredClone(e):null}
 exists(id){return this.#entries.has(id)}
 byType(kind){return [...this.#entries.values()].filter(e=>e.kind===kind).map(e=>structuredClone(e))}
 children(id){return [...this.#entries.values()].filter(e=>e.parentId===id).map(e=>structuredClone(e))}
 get size(){return this.#entries.size}
}
export function indexSystem(sys,asteroids,ship=null){
 const reg=new EntityRegistry(),id=sys.id;
 reg.add(id,'system',id.includes('/system:')?id.slice(0,id.lastIndexOf('/system:')):null,{seed:sys.seed,name:sys.name});
 const add=(parent,kind,i,data)=>reg.add(parent+'/'+kind+':'+i,kind,parent,data);
 sys.luminaries.forEach((p,i)=>add(id,'star',i,{...p}));
 sys.planets.forEach((p,i)=>{const {tex,...data}=p;const pid=add(id,'planet',i,data);for(let j=0;j<p.moons;j++)add(pid,'moon',j,{index:j})});
 for(const [key,kind] of [['comets','comet'],['dwarfs','dwarf'],['dust','dust']])sys.minors[key].forEach((p,i)=>add(id,kind,i,{...p}));
 asteroids.forEach(p=>{const {mesh,...data}=p;add(id,'asteroid',p.i,data)});
 if(ship)reg.add(ship.id,'ship',id,ship);
 return reg;
}
