import {success,failure} from "./actions.js";
const name=x=>typeof x==="string"&&x.trim().length>0;
function resolve(x,event){if(Array.isArray(x))return x.map(v=>resolve(v,event));if(x===null||typeof x!=="object")return x;if(Object.keys(x).length===1&&Object.hasOwn(x,"$event")){if(typeof x.$event!=="string")throw Error("Invalid event reference");let v=event;for(const k of x.$event.split(".")){if(v===null||typeof v!=="object"||!Object.hasOwn(v,k))throw Error("Missing event field: "+k);v=v[k];}return structuredClone(v);}return Object.fromEntries(Object.entries(x).map(([k,v])=>[k,resolve(v,event)]));}
function validate(rule){if(!rule||!name(rule.id)||!name(rule.event)||!rule.command||!["launch","start","pause","stop"].includes(rule.command.type)||!Object.hasOwn(rule.command,"agent")||(rule.command.type==="launch"&&!Object.hasOwn(rule.command,"program"))||(rule.enabled!==undefined&&typeof rule.enabled!=="boolean")||(rule.once!==undefined&&typeof rule.once!=="boolean")||(rule.match!==undefined&&(!Array.isArray(rule.match)||rule.match.some(m=>!m||!name(m.path)||!Object.hasOwn(m,"equals")||(m.equals!==null&&!["string","number","boolean"].includes(typeof m.equals))))))throw Error("Invalid reactive rule");return {...structuredClone(rule),enabled:rule.enabled??true,once:rule.once??false};}
export class ReactiveEngine {
 #rules=new Map();#listener;#results=[];
 constructor(events,agents){this.events=events;this.agents=agents;this.#listener=events.subscribe("*",e=>this.#handle(e));}
 register(rule){const d=validate(rule);if(this.#rules.has(d.id))throw Error("Duplicate rule");this.#rules.set(d.id,d);}
 enable(id,enabled=true){const d=this.#rules.get(id);if(!d||typeof enabled!=="boolean")return failure("INVALID_RULE",id);d.enabled=enabled;return success(id);}
 remove(id){return this.#rules.delete(id);}
 exportState(){return structuredClone([...this.#rules.values()]);}
 restoreState(data){if(!Array.isArray(data))throw Error("Invalid rules");const next=new Map();for(const rule of data){const d=validate(rule);if(next.has(d.id))throw Error("Duplicate rule");next.set(d.id,d);}this.#rules=next;this.#results=[];}
 drainResults(){const r=this.#results;this.#results=[];return r;}
 dispose(){this.events.unsubscribe(this.#listener);}
 #handle(e){for(const rule of this.#rules.values()){if(!rule.enabled||rule.event!==e.type)continue;let result;try{if(!(rule.match??[]).every(m=>{try{return resolve({$event:m.path},e)===m.equals;}catch{return false;}}))continue;const c=resolve(rule.command,e);if(c.type==="launch"){result=this.agents.assign(c.agent,c.program,c.params??{},c.kind??"sequence");if(result.ok)result=this.agents.start(c.agent);}else result=this.agents[c.type](c.agent);if(result.ok&&rule.once)rule.enabled=false;}catch(err){result=failure("REACTIVE_ERROR",String(err));}this.#results.push({id:rule.id,result});if(this.#results.length>1000)this.#results.shift();}}
}
