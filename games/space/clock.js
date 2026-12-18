// Fixed-step simulation clock; rendering does not advance simulation state.
export class SimulationClock {
 constructor({step=1/20,maxElapsed=.25}={}){if(!Number.isFinite(step)||step<=0||!Number.isFinite(maxElapsed)||maxElapsed<step)throw Error('Invalid clock configuration');this.step=step;this.maxElapsed=maxElapsed;this.reset()}
 reset(){this.last=null;this.accumulator=0}
 advance(now,active,tick){if(!Number.isFinite(now))return 0;const elapsed=this.last===null?0:Math.max(0,Math.min(this.maxElapsed,(now-this.last)/1000));this.last=now;if(!active){this.accumulator=0;return 0}this.accumulator+=elapsed;let count=0;while(this.accumulator+1e-10>=this.step){this.accumulator=Math.max(0,this.accumulator-this.step);tick(this.step);count++}return count}
}
