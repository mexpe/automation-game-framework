import {success,failure} from "./actions.js";
const ops=new Map(Object.entries({eq:(a,b)=>a===b,ne:(a,b)=>a!==b,lt:(a,b)=>a<b,lte:(a,b)=>a<=b,gt:(a,b)=>a>b,gte:(a,b)=>a>=b,add:(a,b)=>a+b,sub:(a,b)=>a-b,mul:(a,b)=>a*b,div:(a,b)=>{if(b===0)throw Error("Division by zero");return a/b;},not:a=>!a}));
function evaluate(x,v){
 if(Array.isArray(x))return x.map(y=>evaluate(y,v));
 if(x===null||typeof x!=="object")return x;
 if(Object.hasOwn(x,"$ref")&&Object.keys(x).length===1){if(!v.has(x.$ref))throw Error("Unknown variable: "+x.$ref);return structuredClone(v.get(x.$ref));}
 if(Object.hasOwn(x,"$op")){
  const args=x.args;
  if(!Array.isArray(args)||args.length!==(x.$op==="not"?1:2))throw Error("Invalid operands");
  const a=evaluate(args[0],v);
  if(x.$op==="and")return Boolean(a)&&Boolean(evaluate(args[1],v));
  if(x.$op==="or")return Boolean(a)||Boolean(evaluate(args[1],v));
  if(!ops.has(x.$op))throw Error("Unknown operator");
  return ops.get(x.$op)(a,...args.slice(1).map(y=>evaluate(y,v)));
 }
 return Object.fromEntries(Object.entries(x).map(([k,y])=>[k,evaluate(y,v)]));
}
export class LogicEngine {
 #programs=new Map();
 constructor(actions){this.actions=actions;}
 register(def){const d=structuredClone(def);if(typeof d.id!=="string"||!d.id.trim()||this.#programs.has(d.id)||!Array.isArray(d.body)||!Array.isArray(d.parameters)||d.parameters.some(k=>typeof k!=="string"||!k.trim())||new Set(d.parameters).size!==d.parameters.length)throw Error("Invalid program");this.#programs.set(d.id,d);}
 list(){return [...this.#programs.keys()];}
 exportState(){return structuredClone([...this.#programs.values()]);}
 restoreState(data){const next=new LogicEngine(this.actions);for(const d of data)next.register(d);this.#programs=next.#programs;}
 definition(id){return structuredClone(this.#programs.get(id));}
 start(id,context,params={},options={}){const d=this.definition(id);if(!d)return failure("UNKNOWN_PROGRAM",id);if(!validParams(d,params))return failure("INVALID_PARAMETERS",id);try{return success(new LogicRun(this,context,id,params,options));}catch(e){return failure("LOGIC_ERROR",String(e));}}
 restoreRun(data,context){return new LogicRun(this,context,data.id,{}, {},data);}
 run(id,context,params={},options={}){const s=this.start(id,context,params,options);if(!s.ok)return {...s,steps:0};let v;do{v=s.value.step();}while(v.status==="running"||v.status==="ready");return v.result;}
 *iterate(id,context,params={},options={}){const s=this.start(id,context,params,options);if(!s.ok)return {...s,steps:0};while(true){const v=s.value.step();if(v.status!=="running")return v.result;yield v.remaining===undefined?v.completed:{steps:v.completed,remaining:v.remaining};}}
}
function validParams(d,p){return p&&typeof p==="object"&&!Array.isArray(p)&&d.parameters.every(k=>Object.hasOwn(p,k))&&Object.keys(p).every(k=>d.parameters.includes(k));}
class LogicRun {
 #engine;#context;#state;
 constructor(engine,context,id,params,options,saved){this.#engine=engine;this.#context=context;if(saved){if(!Array.isArray(saved.frames)||!Number.isSafeInteger(saved.steps)||saved.steps<0||!["ready","running","completed","failed","stopped"].includes(saved.status)||!Number.isSafeInteger(saved.maxSteps)||saved.maxSteps<1||!Number.isSafeInteger(saved.maxDepth)||saved.maxDepth<1||saved.maxDepth>64)throw Error("Invalid logic state");this.#state=structuredClone(saved);return;}const {maxSteps=10000,maxDepth=32}=options;if(!Number.isSafeInteger(maxSteps)||maxSteps<1||!Number.isSafeInteger(maxDepth)||maxDepth<1||maxDepth>64)throw Error("Invalid limits");this.#state={id,status:"ready",steps:0,maxSteps,maxDepth,frames:[],result:null,remaining:null};this.#push(id,params);}
 #push(id,p,saveAs){const d=this.#engine.definition(id);if(!d)throw Error("Unknown program: "+id);if(!validParams(d,p))throw Error("Invalid parameters");if(this.#state.frames.length>=this.#state.maxDepth)throw Error("Call depth exceeded");this.#state.frames.push({id,vars:d.parameters.map(k=>[k,structuredClone(p[k])]),output:d.output,saveAs,tasks:[{type:"block",body:d.body,index:0}]});}
 #save(f,k,value){if(typeof k!=="string"||!k.trim())throw Error("Invalid variable");const v=new Map(f.vars);v.set(k,structuredClone(value));f.vars=[...v];}
 #eval(f,x){return evaluate(x,new Map(f.vars));}
 #tick(){if(this.#state.steps>=this.#state.maxSteps)throw Error("Instruction budget exceeded");this.#state.steps++;}
 exportState(){return structuredClone(this.#state);}
 snapshot(){const s=this.#state;return {id:s.id,status:s.status,completed:s.steps,total:null,result:structuredClone(s.result),...(s.remaining!==null?{remaining:s.remaining}:{})};}
 stop(){if(["ready","running"].includes(this.#state.status)){this.#state.status="stopped";this.#state.remaining=null;}return this.snapshot();}
 step(){const q=this.#state;if(!["ready","running"].includes(q.status))return this.snapshot();q.status="running";q.remaining=null;
 try{while(q.frames.length){const f=q.frames.at(-1),t=f.tasks.at(-1);
 if(!t){const value=f.output===undefined?Object.fromEntries(f.vars):this.#eval(f,f.output);q.frames.pop();if(!q.frames.length){q.result={...success(value),steps:q.steps};q.status="completed";return this.snapshot();}if(f.saveAs!==undefined)this.#save(q.frames.at(-1),f.saveAs,value);continue;}
 if(t.type==="block"){if(!Array.isArray(t.body))throw Error("Invalid block");if(t.index>=t.body.length){f.tasks.pop();continue;}const s=t.body[t.index++];this.#tick();f.tasks.push({type:"instruction",s});return this.snapshot();}
 if(t.type==="loop"){if(t.mode==="repeat"?t.left===0:!this.#eval(f,t.s.condition)){f.tasks.pop();continue;}if(t.mode==="repeat")t.left--;this.#tick();f.tasks.push({type:"block",body:t.s.body,index:0});return this.snapshot();}
 if(t.type==="pending"){if(t.remaining>0){q.remaining=t.remaining--;return this.snapshot();}f.tasks.pop();const result=this.#engine.actions.run(t.action,this.#context,t.input);if(!result.ok)throw Object.assign(Error(result.message),{actionCode:result.code});if(t.saveAs!==undefined)this.#save(f,t.saveAs,result.value);continue;}
 if(t.type!=="instruction")throw Error("Invalid task");f.tasks.pop();const s=t.s;
 switch(s.type){
 case "set":this.#save(f,s.name,this.#eval(f,s.value));break;
 case "action":{const input=this.#eval(f,s.input),d=this.#engine.actions.duration(s.action,this.#context,input);if(!d.ok)throw Object.assign(Error(d.message),{actionCode:d.code});f.tasks.push({type:"pending",action:s.action,input,saveAs:s.saveAs,remaining:d.value-1});break;}
 case "if":f.tasks.push({type:"block",body:this.#eval(f,s.condition)?s.then:s.else??[],index:0});break;
 case "while":f.tasks.push({type:"loop",mode:"while",s});break;
 case "repeat":{const n=this.#eval(f,s.count);if(!Number.isSafeInteger(n)||n<0)throw Error("Invalid repeat count");f.tasks.push({type:"loop",mode:"repeat",s,left:n});break;}
 case "call":this.#push(s.program,this.#eval(f,s.params??{}),s.saveAs);break;
 default:throw Error("Unknown instruction: "+s.type);
 }
 }}catch(e){q.result={...failure(e.actionCode??"LOGIC_ERROR",String(e)),steps:q.steps};q.status="failed";q.remaining=null;}return this.snapshot();}
}
