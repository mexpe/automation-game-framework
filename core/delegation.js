import {success,failure} from "./actions.js";
export class DelegationEngine {
 #nodes=new Map();
 constructor(agents,resources,{maxAgents=1000,maxChildren=20,maxDepth=8}={}){
  for(const n of [maxAgents,maxChildren,maxDepth])if(!Number.isSafeInteger(n)||n<1)throw Error("Invalid limits");
  Object.assign(this,{agents,resources,maxAgents,maxChildren,maxDepth});
 }
 root(id){if(this.#nodes.size>=this.maxAgents||this.#nodes.has(id))return failure("LIMIT_OR_DUPLICATE",id);const result=this.agents.add(id);if(result.ok)this.#nodes.set(id,{parent:null,depth:0});return result;}
 hire(parent,id,cost){
  const p=this.#nodes.get(parent);
  if(!p||typeof id!=="string"||!id.trim()||this.#nodes.has(id)||this.agents.snapshot().agents.some(a=>a.id===id))return failure("INVALID_HIRE",String(id));
  if(this.#nodes.size>=this.maxAgents||p.depth>=this.maxDepth||[...this.#nodes.values()].filter(n=>n.parent===parent).length>=this.maxChildren)return failure("EXPANSION_LIMIT",parent);
  if(!cost||!Number.isSafeInteger(cost.amount)||cost.amount<1||typeof cost.resource!=="string")return failure("INVALID_COST",id);
  const payment=this.resources.transact([{type:"consume",inventory:parent,resource:cost.resource,amount:cost.amount}]);
  if(!payment.ok)return payment;
  const added=this.agents.add(id);
  if(!added.ok){const refund=this.resources.transact([{type:"produce",inventory:parent,resource:cost.resource,amount:cost.amount}]);return refund.ok?added:failure("REFUND_FAILED",id);}
  this.#nodes.set(id,{parent,depth:p.depth+1});return success(id);
 }
 #allowed(parent,id){return this.#nodes.get(id)?.parent===parent&&this.#nodes.has(parent);}
 assign(parent,id,program,params={}){return this.#allowed(parent,id)?this.agents.assign(id,program,params):failure("FORBIDDEN",id);}
 start(parent,id){return this.#allowed(parent,id)?this.agents.start(id):failure("FORBIDDEN",id);}
 pause(parent,id){return this.#allowed(parent,id)?this.agents.pause(id):failure("FORBIDDEN",id);}
 stop(parent,id){return this.#allowed(parent,id)?this.agents.stop(id):failure("FORBIDDEN",id);}
 restoreState(data){if(!Array.isArray(data)||data.length>this.maxAgents)throw Error("Invalid hierarchy");const next=new Map(),ids=new Set(this.agents.snapshot().agents.map(a=>a.id));for(const n of data){if(!ids.has(n.id)||next.has(n.id)||!Number.isSafeInteger(n.depth)||n.depth<0||n.depth>this.maxDepth)throw Error("Invalid node");next.set(n.id,{parent:n.parent,depth:n.depth});}for(const [id,n] of next){if(n.parent===null?n.depth!==0:!next.has(n.parent)||next.get(n.parent).depth+1!==n.depth)throw Error("Invalid parent");if([...next.values()].filter(x=>x.parent===id).length>this.maxChildren)throw Error("Child limit");}this.#nodes=next;}
 snapshot(){return [...this.#nodes].map(([id,n])=>({id,...n}));}
 registerActions(actions,cost){
  const parse=p=>p&&typeof p==="object"&&!Array.isArray(p)&&typeof p.id==="string"?success(p):failure("INVALID_PARAMS","Expected agent ID");
  for(const [name,execute] of Object.entries({
   hire:(c,p)=>this.hire(c.agentId,p.id,cost),
   assign:(c,p)=>this.assign(c.agentId,p.id,p.program,p.params),
   start:(c,p)=>this.start(c.agentId,p.id),
   pause:(c,p)=>this.pause(c.agentId,p.id),
   stop:(c,p)=>this.stop(c.agentId,p.id)
  }))actions.register({id:"delegation."+name,parse,check:()=>success(null),execute});
 }
}
