import {failure,success} from "./actions.js";
// Definitions and parameters are structured-cloneable data. {$ref:"name"} binds a variable.
const own=(o,k)=>Object.hasOwn(o,k);
function resolve(v,vars){
 if(Array.isArray(v))return v.map(x=>resolve(x,vars));
 if(v!==null&&typeof v==="object"){
  if(own(v,"$ref")&&Object.keys(v).length===1){
   if(typeof v.$ref!=="string"||!vars.has(v.$ref))throw Error("Unknown variable: "+v.$ref);
   return structuredClone(vars.get(v.$ref));
  }
  return Object.fromEntries(Object.entries(v).map(([k,x])=>[k,resolve(x,vars)]));
 }
 return v;
}
export class SequenceEngine {
 #definitions=new Map();
 constructor(actions){this.actions=actions;}
 register(def){
  const d=structuredClone(def);
  if(typeof d.id!=="string"||!d.id.trim()||this.#definitions.has(d.id))throw Error("Invalid or duplicate sequence ID");
  if(!Array.isArray(d.parameters)||d.parameters.some(x=>typeof x!=="string"||!x.trim())||new Set(d.parameters).size!==d.parameters.length)throw Error("Invalid parameters");
  if(!Array.isArray(d.steps)||!d.steps.length)throw Error("Empty sequence");
  const names=new Set(d.parameters);
  for(const s of d.steps){
   if(!s||typeof s.action!=="string"||!s.action.trim())throw Error("Invalid step");
   if(s.saveAs!==undefined){if(typeof s.saveAs!=="string"||!s.saveAs.trim()||names.has(s.saveAs))throw Error("Invalid or duplicate output");names.add(s.saveAs);}
  }
  this.#definitions.set(d.id,d);
 }
 exportState(){return structuredClone([...this.#definitions.values()]);}
 restoreState(data){const next=new SequenceEngine(this.actions);for(const d of data)next.register(d);this.#definitions=next.#definitions;}
 restoreRun(data,context){const d=this.#definitions.get(data.id);if(!d)throw Error("Unknown saved sequence");const run=new SequenceRun(this.actions,d,context,new Map());run.restoreState(data);return run;}
 list(){return [...this.#definitions.keys()];}
 start(id,context,params={}){
  const d=this.#definitions.get(id);
  if(!d)return failure("UNKNOWN_SEQUENCE",id);
  if(!params||typeof params!=="object"||Array.isArray(params)||d.parameters.some(k=>!own(params,k))||Object.keys(params).some(k=>!d.parameters.includes(k)))return failure("INVALID_PARAMETERS","Parameter names must match definition");
  try{return success(new SequenceRun(this.actions,d,context,new Map(d.parameters.map(k=>[k,structuredClone(params[k])]))));}
  catch(e){return failure("INVALID_PARAMETERS",String(e));}
 }
}
class SequenceRun {
 #actions; #definition; #context; #vars; #index=0; #status="ready"; #error=null; #pending=null;
 constructor(actions,definition,context,vars){this.#actions=actions;this.#definition=definition;this.#context=context;this.#vars=vars;}
 exportState(){return {...this.snapshot(),pending:structuredClone(this.#pending)};}
 restoreState(d){if(!Number.isSafeInteger(d.completed)||d.completed<0||d.completed>this.#definition.steps.length||!["ready","running","completed","failed","stopped"].includes(d.status)||!d.variables||typeof d.variables!=="object"||Array.isArray(d.variables)|| (d.status==="completed")!==(d.completed===this.#definition.steps.length)|| (d.pending&&(!Number.isSafeInteger(d.pending.remaining)||d.pending.remaining<1||d.status!=="running")))throw Error("Invalid saved run");this.#index=d.completed;this.#status=d.status;this.#vars=new Map(Object.entries(structuredClone(d.variables)));this.#error=structuredClone(d.error);this.#pending=structuredClone(d.pending??null);}
 snapshot(){return {id:this.#definition.id,status:this.#status,completed:this.#index,total:this.#definition.steps.length,variables:structuredClone(Object.fromEntries(this.#vars)),error:structuredClone(this.#error),...(this.#pending?{remaining:this.#pending.remaining}:{})};}
 stop(){if(this.#status==="ready"||this.#status==="running")this.#status="stopped";this.#pending=null;return this.snapshot();}
 step(){
  if(this.#status!=="ready"&&this.#status!=="running")return this.snapshot();
  this.#status="running";
  const s=this.#definition.steps[this.#index];
  try{
   if(!this.#pending){const input=resolve(s.input,this.#vars);const d=this.#actions.duration(s.action,this.#context,input);if(!d.ok){this.#error={code:d.code,message:d.message,step:this.#index};this.#status="failed";return this.snapshot();}this.#pending={input,remaining:d.value};}
   if(--this.#pending.remaining>0)return this.snapshot();
   const input=this.#pending.input;this.#pending=null;
   const result=this.#actions.run(s.action,this.#context,input);
   if(!result.ok){this.#error={code:result.code,message:result.message,step:this.#index};this.#status="failed";return this.snapshot();}
   if(s.saveAs!==undefined)this.#vars.set(s.saveAs,structuredClone(result.value));
   this.#index++;
   if(this.#index===this.#definition.steps.length)this.#status="completed";
  }catch(e){this.#error={code:"SEQUENCE_ERROR",message:String(e),step:this.#index};this.#status="failed";}
  return this.snapshot();
 }
 run(){while(this.#status==="ready"||this.#status==="running")this.step();return this.snapshot();}
}
