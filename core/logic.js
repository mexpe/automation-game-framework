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
 register(def){
  const d=structuredClone(def);
  if(typeof d.id!=="string"||!d.id.trim()||this.#programs.has(d.id)||!Array.isArray(d.body)||!Array.isArray(d.parameters)||d.parameters.some(k=>typeof k!=="string"||!k.trim())||new Set(d.parameters).size!==d.parameters.length)throw Error("Invalid program");
  this.#programs.set(d.id,d);
 }
 list(){return [...this.#programs.keys()];}
 start(id,context,params={},options={}){
  const d=this.#programs.get(id);if(!d)return failure("UNKNOWN_PROGRAM",id);
  if(!params||typeof params!=="object"||Array.isArray(params)||d.parameters.some(k=>!Object.hasOwn(params,k))||Object.keys(params).some(k=>!d.parameters.includes(k)))return failure("INVALID_PARAMETERS",id);
  try{return success(new LogicRun(id,this.iterate(id,context,structuredClone(params),options)));}catch(e){return failure("INVALID_PARAMETERS",String(e));}
 }
 run(id,context,params={},options={}){const g=this.iterate(id,context,params,options);let s;do{s=g.next();}while(!s.done);return s.value;}
 *iterate(id,context,params={},options={}){
  const {maxSteps=10000,maxDepth=32}=options;
  let steps=0;
  const tick=()=>{if(steps>=maxSteps)throw Error("Instruction budget exceeded");steps++;};
  const engine=this;
  function* invoke(name,p,depth){
   if(depth>maxDepth)throw Error("Call depth exceeded");
   const d=engine.#programs.get(name);
   if(!d)throw Error("Unknown program: "+name);
   if(!p||typeof p!=="object"||Array.isArray(p)||d.parameters.some(k=>!Object.hasOwn(p,k))||Object.keys(p).some(k=>!d.parameters.includes(k)))throw Error("Invalid parameters");
   const v=new Map(d.parameters.map(k=>[k,structuredClone(p[k])]));
   const save=(k,value)=>{if(typeof k!=="string"||!k.trim())throw Error("Invalid variable");v.set(k,structuredClone(value));};
   function* block(body){
    if(!Array.isArray(body))throw Error("Invalid block");
    for(const s of body){
     tick();yield steps;
     switch(s.type){
      case "set":save(s.name,evaluate(s.value,v));break;
      case "action":{const input=evaluate(s.input,v);const d=engine.actions.duration(s.action,context,input);if(!d.ok)throw Object.assign(Error(d.message),{actionCode:d.code});for(let remaining=d.value-1;remaining>0;remaining--)yield {steps,remaining};const result=engine.actions.run(s.action,context,input);if(!result.ok)throw Object.assign(Error(result.message),{actionCode:result.code});if(s.saveAs!==undefined)save(s.saveAs,result.value);break;}
      case "if":yield* block(evaluate(s.condition,v)?s.then:s.else??[]);break;
      case "while":while(evaluate(s.condition,v)){tick();yield steps;yield* block(s.body);}break;
      case "repeat":{const n=evaluate(s.count,v);if(!Number.isSafeInteger(n)||n<0)throw Error("Invalid repeat count");for(let i=0;i<n;i++){tick();yield steps;yield* block(s.body);}break;}
      case "call":{const result=yield* invoke(s.program,evaluate(s.params??{},v),depth+1);if(s.saveAs!==undefined)save(s.saveAs,result);break;}
      default:throw Error("Unknown instruction: "+s.type);
     }
    }
   };
   yield* block(d.body);
   return d.output===undefined?Object.fromEntries(v):evaluate(d.output,v);
  };
  try{if(!Number.isSafeInteger(maxSteps)||maxSteps<1||!Number.isSafeInteger(maxDepth)||maxDepth<1||maxDepth>64)throw Error("Invalid limits");return {...success(yield* invoke(id,params,1)),steps};}
  catch(e){return {...failure(e.actionCode??"LOGIC_ERROR",String(e)),steps};}
 }
}

class LogicRun {
 #id;#generator;#status="ready";#steps=0;#result=null;#remaining=null;
 constructor(id,generator){this.#id=id;this.#generator=generator;}
 snapshot(){return {id:this.#id,status:this.#status,completed:this.#steps,total:null,result:structuredClone(this.#result),...(this.#remaining!==null?{remaining:this.#remaining}:{})};}
 step(){if(!["ready","running"].includes(this.#status))return this.snapshot();this.#status="running";const s=this.#generator.next();if(s.done){this.#result=s.value;this.#steps=s.value.steps;this.#status=s.value.ok?"completed":"failed";}else {this.#steps=typeof s.value==="number"?s.value:s.value.steps;this.#remaining=typeof s.value==="number"?null:s.value.remaining;}if(s.done)this.#remaining=null;return this.snapshot();}
 stop(){if(["ready","running"].includes(this.#status)){this.#generator.return();this.#remaining=null;this.#status="stopped";}return this.snapshot();}
}
