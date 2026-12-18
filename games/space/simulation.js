// Pure simulation operations, independent of DOM and renderer.
export function createShip(){return {x:65,y:0,a:0,target:null,moving:false}}
export function advanceShip(ship,dt){ship.moving=false;if(!ship.target)return;const dx=ship.target.x-ship.x,dy=ship.target.y-ship.y,d=Math.hypot(dx,dy);if(d<.1){ship.target=null;return}const step=Math.min(d,dt*38);ship.a=Math.atan2(dy*.6,dx);ship.x+=dx/d*step;ship.y+=dy/d*step;ship.moving=true}
