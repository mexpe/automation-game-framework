import {success,failure} from "../../core/actions.js";
export function createFarm(){return {fields:{A:{stage:"empty"},B:{stage:"empty"}},positions:{},money:0,grain:0};}
export function registerFarmActions(actions){
 const bad=m=>failure("FARM_PRECONDITION",m);
 const field=(c,id)=>Object.hasOwn(c.world.fields,id)?c.world.fields[id]:null;
 const at=(c,id)=>field(c,id)&&c.world.positions[c.agentId]===id;
 const add=(id,duration,check,execute)=>actions.register({id,duration,parse:v=>typeof v==="string"&&v.length?success(v):failure("INVALID_FIELD","Campo richiesto"),check,execute});
 add("move",1,(c,id)=>field(c,id)?success(null):bad("Campo inesistente"),(c,id)=>{Object.defineProperty(c.world.positions,c.agentId,{value:id,writable:true,enumerable:true,configurable:true});return success(id);});
 for(const [id,from,to,duration] of [["plow","empty","plowed",2],["sow","plowed","sown",1],["water","sown","watered",1],["wait","watered","ripe",3],["harvest","ripe","empty",1]])add(id,duration,(c,f)=>at(c,f)&&field(c,f).stage===from?success(null):bad("Posizione o stato del campo non valido"),(c,f)=>{field(c,f).stage=to;if(id==="harvest")c.world.grain+=5;return success(to);});
 actions.register({id:"sell",parse:n=>Number.isSafeInteger(n)&&n>0?success(n):failure("INVALID_AMOUNT","Quantità non valida"),check:(c,n)=>c.world.grain>=n?success(null):bad("Grano insufficiente"),execute:(c,n)=>{c.world.grain-=n;c.world.money+=n*2;return success(n*2);}});
}
export const cultivation={id:"cultivate",parameters:["field"],steps:[...["move","plow","sow","water","wait","harvest"].map(action=>({action,input:{$ref:"field"}})),{action:"sell",input:5}]};
