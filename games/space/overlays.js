// Independent overlay switches and drawing callbacks.
export class OverlayRegistry {
 #items=new Map();
 register(id,{enabled=false,canvas=null,world=null}={}){if(this.#items.has(id))throw Error('Duplicate overlay '+id);this.#items.set(id,{enabled,canvas,world});}
 enabled(id){return this.#items.get(id)?.enabled===true}
 toggle(id){const item=this.#items.get(id);if(!item)throw Error('Unknown overlay '+id);return item.enabled=!item.enabled}
 drawCanvas(context){for(const item of this.#items.values())if(item.enabled&&item.canvas)item.canvas(context)}
 syncWorld(context){for(const item of this.#items.values())if(item.world)item.world(context,item.enabled)}
}
