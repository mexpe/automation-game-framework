import {PersistenceEngine} from "./persistence.js";
export function simulationPersistence({sequences,resources,agents,logic=null}){
 const p=new PersistenceEngine();
 for(const [id,module,capture] of [["sequences",sequences,()=>sequences.exportState()],...(logic?[["logic",logic,()=>logic.exportState()]]:[]),["resources",resources,()=>resources.snapshot()],["agents",agents,()=>agents.exportState()]])p.register(id,{capture,validate:v=>v!==null&&typeof v==="object",restore:v=>module.restoreState(v)});
 return p;
}
