import {ActionEngine,success,failure} from '../../core/actions.js';
export function createSpaceActions(){
 const engine=new ActionEngine();
 const check=({ship,local}={})=>local&&ship?success(null):failure('SHIP_UNAVAILABLE','Nave non disponibile nel sistema attivo');
 engine.register({id:'ship.move',parse(input){return input&&Number.isFinite(input.x)&&Number.isFinite(input.y)&&Math.abs(input.x)<=1e9&&Math.abs(input.y)<=1e9?success({x:input.x,y:input.y}):failure('INVALID_TARGET','Coordinate non valide')},check,execute({ship},target){ship.target=target;return success({accepted:true,target:{...target}})}});
 engine.register({id:'ship.stop',parse(){return success(null)},check,execute({ship}){ship.target=null;ship.moving=false;return success({stopped:true})}});
 return engine;
}
