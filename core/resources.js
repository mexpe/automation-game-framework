import {success,failure} from "./actions.js";
const valid=n=>Number.isSafeInteger(n)&&n>0;
const name=x=>typeof x==="string"&&x.trim().length>0;
export class ResourceEngine {
 #inventories=new Map(); #holds=new Map();
 add(id,capacity=Number.MAX_SAFE_INTEGER){
  if(!name(id)||this.#inventories.has(id)||!Number.isSafeInteger(capacity)||capacity<0)return failure("INVALID_INVENTORY",String(id));
  this.#inventories.set(id,{capacity,stock:new Map()});return success(id);
 }
 restoreState(data){const next=new ResourceEngine();for(const i of data.inventories){if(!next.add(i.id,i.capacity).ok)throw Error("Invalid inventory");for(const [resource,amount] of Object.entries(i.stock)){if(!next.transact([{type:"produce",inventory:i.id,resource,amount}]).ok)throw Error("Invalid stock");}}for(const h of data.reservations){if(!next.transact([{...h,type:"reserve"}]).ok)throw Error("Invalid reservation");}this.#inventories=next.#inventories;this.#holds=next.#holds;}
 snapshot(){return {inventories:[...this.#inventories].map(([id,i])=>({id,capacity:i.capacity,stock:Object.fromEntries(i.stock)})),reservations:[...this.#holds].map(([id,h])=>({id,...h}))};}
 available(id,resource){const i=this.#inventories.get(id);if(!i)return failure("UNKNOWN_INVENTORY",id);let n=i.stock.get(resource)??0;for(const h of this.#holds.values())if(h.inventory===id&&h.resource===resource)n-=h.amount;return success(n);}
 transact(operations){
  const inventories=structuredClone(this.#inventories),holds=structuredClone(this.#holds);
  try{
   if(!Array.isArray(operations)||!operations.length)throw Error("Empty transaction");
   const get=id=>{const i=inventories.get(id);if(!i)throw Error("Unknown inventory: "+id);return i;};
   const free=(id,r)=>{let n=get(id).stock.get(r)??0;for(const h of holds.values())if(h.inventory===id&&h.resource===r)n-=h.amount;return n;};
   const change=(id,r,n)=>{const i=get(id),next=(i.stock.get(r)??0)+n;if(!Number.isSafeInteger(next)||next<0)throw Error("Invalid balance");if(next===0)i.stock.delete(r);else i.stock.set(r,next);let total=0;for(const q of i.stock.values()){total+=q;if(!Number.isSafeInteger(total)||total>i.capacity)throw Error("Capacity exceeded");}};
   for(const o of operations){
    if(o.type==="release"||o.type==="commit"){
     const h=holds.get(o.id);if(!h||h.owner!==o.owner)throw Error("Unknown or unauthorized reservation");
     holds.delete(o.id);
     if(o.type==="commit"){change(h.inventory,h.resource,-h.amount);if(o.to!==undefined)change(o.to,h.resource,h.amount);}
     continue;
    }
    if(!name(o.resource)||!valid(o.amount))throw Error("Invalid resource or amount");
    if(o.type==="produce")change(o.inventory,o.resource,o.amount);
    else if(o.type==="consume"||o.type==="transfer"){
     if(free(o.inventory,o.resource)<o.amount)throw Error("Insufficient available stock");
     change(o.inventory,o.resource,-o.amount);
     if(o.type==="transfer")change(o.to,o.resource,o.amount);
    }else if(o.type==="reserve"){
     if(!name(o.id)||!name(o.owner)||holds.has(o.id)||free(o.inventory,o.resource)<o.amount)throw Error("Invalid reservation or insufficient stock");
     holds.set(o.id,{inventory:o.inventory,resource:o.resource,amount:o.amount,owner:o.owner});
    }else throw Error("Unknown operation");
   }
   this.#inventories=inventories;this.#holds=holds;return success(this.snapshot());
  }catch(e){return failure("RESOURCE_TRANSACTION_FAILED",String(e));}
 }
}
