import {PersistenceEngine} from "./persistence.js";
export function simulationPersistence({sequences,resources,agents,logic=null,delegation=null,events=null,reactive=null}){
 const p=new PersistenceEngine({dependencyOrder:true});
 for(const [id,module,capture] of [["sequences",sequences,()=>sequences.exportState()],...(logic?[["logic",logic,()=>logic.exportState()]]:[]),["resources",resources,()=>resources.snapshot()],["agents",agents,()=>agents.exportState()],...(delegation?[["delegation",delegation,()=>delegation.snapshot()]]:[]),...(events?[["events",events,()=>events.exportState()]]:[]),...(reactive?[["reactive",reactive,()=>reactive.exportState()]]:[])])p.register(id,{capture,validate:v=>v!==null&&typeof v==="object",restore:v=>module.restoreState(v)});
 return p;
}
