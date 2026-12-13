import {success,failure} from "./actions.js";
export class AgentEngine {
 #agents=new Map(); #tick=0; #busy=false;
 constructor(sequences,world){this.sequences=sequences;this.world=world;}
 add(id){if(typeof id!=="string"||!id.trim()||this.#agents.has(id))return failure("INVALID_AGENT","Invalid or duplicate agent");this.#agents.set(id,{id,status:"idle",run:null});return success(id);}
 assign(id,program,params={}){
  const a=this.#agents.get(id);if(!a)return failure("UNKNOWN_AGENT",id);
  if(this.#busy||["running","paused"].includes(a.status))return failure("AGENT_BUSY",id);
  const result=this.sequences.start(program,{world:this.world,agentId:id},params);
  if(!result.ok)return result;
  a.run=result.value;a.status="ready";return success(id);
 }
 start(id){return this.#transition(id,["ready","paused"],"running");}
 pause(id){return this.#transition(id,["running"],"paused");}
 #transition(id,from,to){const a=this.#agents.get(id);if(!a)return failure("UNKNOWN_AGENT",id);if(this.#busy||!from.includes(a.status))return failure("INVALID_STATE",a.status);a.status=to;return success(id);}
 stop(id){const a=this.#agents.get(id);if(!a)return failure("UNKNOWN_AGENT",id);if(this.#busy||!["ready","running","paused"].includes(a.status))return failure("INVALID_STATE",a.status);a.run.stop();a.status="stopped";return success(id);}
 snapshot(){return {tick:this.#tick,agents:[...this.#agents.values()].map(a=>({id:a.id,status:a.status,program:a.run?.snapshot()??null}))};}
 tick(){
  if(this.#busy)throw Error("Reentrant tick");
  this.#busy=true;
  try{this.#tick++;const active=[...this.#agents.values()].filter(a=>a.status==="running");
   for(const a of active){const s=a.run.step();if(["completed","failed","stopped"].includes(s.status))a.status=s.status;}
   return this.snapshot();
  }finally{this.#busy=false;}
 }
}
