import {success,failure} from "./actions.js";
export class AgentEngine {
 #agents=new Map(); #tick=0; #busy=false; #current=null;
 constructor(sequences,world,events=null,logic=null){this.sequences=sequences;this.world=world;this.events=events;this.logic=logic;}
 add(id){if(typeof id!=="string"||!id.trim()||this.#agents.has(id))return failure("INVALID_AGENT","Invalid or duplicate agent");this.#agents.set(id,{id,status:"idle",run:null});return success(id);}
 assign(id,program,params={},kind="sequence") {
  const a=this.#agents.get(id);if(!a)return failure("UNKNOWN_AGENT",id);
  if(this.#current===id||["running","paused"].includes(a.status))return failure("AGENT_BUSY",id);
  const engine=kind==="sequence"?this.sequences:kind==="logic"?this.logic:null;if(!engine)return failure("UNKNOWN_PROGRAM_KIND",kind);
  const result=engine.start(program,{world:this.world,agentId:id},params);
  if(!result.ok)return result;
  a.kind=kind;a.run=result.value;a.status="ready";return success(id);
 }
 start(id){return this.#transition(id,["ready","paused"],"running");}
 pause(id){return this.#transition(id,["running"],"paused");}
 #transition(id,from,to){const a=this.#agents.get(id);if(!a)return failure("UNKNOWN_AGENT",id);if(this.#current===id||!from.includes(a.status))return failure("INVALID_STATE",a.status);a.status=to;return success(id);}
 stop(id){const a=this.#agents.get(id);if(!a)return failure("UNKNOWN_AGENT",id);if(this.#current===id||!["ready","running","paused"].includes(a.status))return failure("INVALID_STATE",a.status);a.run.stop();a.status="stopped";return success(id);}
 exportState(){if(this.#busy)throw Error("Cannot save during tick");return {tick:this.#tick,agents:[...this.#agents.values()].map(a=>{return {id:a.id,status:a.status,kind:a.kind??"sequence",run:a.run?.exportState()??null};})};}
 restoreState(data){if(this.#busy||!Number.isSafeInteger(data.tick)||data.tick<0||!Array.isArray(data.agents))throw Error("Invalid scheduler state");const next=new Map();for(const a of data.agents){if(typeof a.id!=="string"||!a.id.trim()||next.has(a.id)||!["idle","ready","running","paused","completed","failed","stopped"].includes(a.status)||(a.status==="idle")!==(a.run===null))throw Error("Invalid saved agent");const kind=a.kind??"sequence";const engine=kind==="sequence"?this.sequences:kind==="logic"?this.logic:null;if(!engine)throw Error("Unknown saved program kind");const run=a.run?engine.restoreRun(a.run,{world:this.world,agentId:a.id}):null;if(run){const s=run.snapshot().status;if(!(["running","paused"].includes(a.status)?["ready","running"].includes(s):s===a.status))throw Error("Inconsistent run status");}next.set(a.id,{id:a.id,status:a.status,kind,run});}this.#agents=next;this.#tick=data.tick;}
 snapshot(){return {tick:this.#tick,agents:[...this.#agents.values()].map(a=>({id:a.id,status:a.status,program:a.run?.snapshot()??null}))};}
 tick(){
  if(this.#busy)throw Error("Reentrant tick");
  this.#busy=true;
  try{this.#tick++;const active=[...this.#agents.values()].filter(a=>a.status==="running");
   for(const a of active){if(a.status!=="running")continue;this.#current=a.id;const s=a.run.step();if(["completed","failed","stopped"].includes(s.status)){a.status=s.status;this.events?.emit("agent."+s.status,{id:a.id,tick:this.#tick});}}
   this.events?.emit("simulation.tick",{tick:this.#tick});
  }finally{this.#current=null;this.#busy=false;}
  this.events?.flush();return this.snapshot();
 }
}
