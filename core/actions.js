export const success = value => ({ok:true,value});
export const failure = (code,message) => ({ok:false,code,message});
export class ActionEngine {
  #actions = new Map();
  register(action) {
    if(typeof action.id !== "string" || !action.id.trim() || this.#actions.has(action.id)) throw new Error("Invalid or duplicate action ID");
    for(const key of ["parse","check","execute"]) if(typeof action[key] !== "function") throw new Error("Missing "+key);
    if(action.duration!==undefined&&typeof action.duration!=="function"&&(!Number.isSafeInteger(action.duration)||action.duration<1))throw Error("Invalid duration");
    this.#actions.set(action.id,{...action});
  }
  list(){return [...this.#actions.keys()];}
  duration(id,context,input){
    const a=this.#actions.get(id);if(!a)return failure("UNKNOWN_ACTION",id);
    try{const p=a.parse(input);if(!p.ok)return p;const n=typeof a.duration==="function"?a.duration(context,p.value):a.duration??1;return Number.isSafeInteger(n)&&n>=1?success(n):failure("INVALID_DURATION",id);}catch(e){return failure("ACTION_EXCEPTION",String(e));}
  }
  run(id,context,input){
    const action=this.#actions.get(id);
    if(!action)return failure("UNKNOWN_ACTION",id);
    try{
      const params=action.parse(input);
      if(!params.ok)return params;
      const check=action.check(context,params.value);
      if(!check.ok)return check;
      return action.execute(context,params.value);
    }catch(error){return failure("ACTION_EXCEPTION",String(error));}
  }
}
