import {success,failure} from "./actions.js";
export class EventEngine {
 #queue=[]; #listeners=new Map(); #next=0; #busy=false;
 subscribe(type,handler){if(typeof type!=="string"||!type||typeof handler!=="function")throw Error("Invalid listener");const id=++this.#next;this.#listeners.set(id,{type,handler});return id;}
 unsubscribe(id){return this.#listeners.delete(id);}
 emit(type,data=null){if(typeof type!=="string"||!type)return failure("INVALID_EVENT","Invalid type");try{this.#queue.push({type,data:structuredClone(data)});return success(null);}catch(e){return failure("INVALID_EVENT",String(e));}}
 exportState(){if(this.#busy)throw Error("Cannot save during event dispatch");return structuredClone(this.#queue);}
 restoreState(data){if(this.#busy||!Array.isArray(data)||data.some(e=>!e||typeof e.type!=="string"||!e.type||!Object.hasOwn(e,"data")))throw Error("Invalid event queue");this.#queue=structuredClone(data);}
 flush(limit=1000){
  if(this.#busy||!Number.isSafeInteger(limit)||limit<1)throw Error("Invalid flush");
  this.#busy=true;const errors=[];let processed=0;
  try{while(this.#queue.length&&processed<limit){const e=this.#queue.shift();processed++;for(const [id,l] of [...this.#listeners])if(l.type===e.type||l.type==="*"){try{l.handler(structuredClone(e));}catch(err){errors.push({id,type:e.type,message:String(err)});}}}return {processed,pending:this.#queue.length,errors};}finally{this.#busy=false;}
 }
}
