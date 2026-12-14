import {PersistenceEngine} from "./persistence.js";
export function simulationPersistence({sequences,resources,agents}){
 const p=new PersistenceEngine();
 for(const [id,module,capture] of [["sequences",sequences,()=>sequences.exportState()],["resources",resources,()=>resources.snapshot()],["agents",agents,()=>agents.exportState()]])p.register(id,{capture,validate:v=>v!==null&&typeof v==="object",restore:v=>module.restoreState(v)});
 return p;
}
