export const success = value => ({ok:true,value});
export const failure = (code,message) => ({ok:false,code,message});
export class ActionEngine {
  #actions = new Map();
  register(action) {
    if(typeof action.id !== "string" || !action.id.trim() || this.#actions.has(action.id)) throw new Error("Invalid or duplicate action ID");
    for(const key of ["parse","check","execute"]) if(typeof action[key] !== "function") throw new Error("Missing "+key);
    this.#actions.set(action.id,{...action});
  }
  list(){return [...this.#actions.keys()];}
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
