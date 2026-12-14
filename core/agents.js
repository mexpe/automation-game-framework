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
  a.run=result.value;a.status="ready";return success(id);
 }
 start(id){return this.#transition(id,["ready","paused"],"running");}
 pause(id){return this.#transition(id,["running"],"paused");}
 #transition(id,from,to){const a=this.#agents.get(id);if(!a)return failure("UNKNOWN_AGENT",id);if(this.#current===id||!from.includes(a.status))return failure("INVALID_STATE",a.status);a.status=to;return success(id);}
 stop(id){const a=this.#agents.get(id);if(!a)return failure("UNKNOWN_AGENT",id);if(this.#current===id||!["ready","running","paused"].includes(a.status))return failure("INVALID_STATE",a.status);a.run.stop();a.status="stopped";return success(id);}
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
