import test from 'node:test';
import assert from 'node:assert/strict';
import {SimulationClock} from './clock.js';
import {createShip,advanceShip} from './simulation.js';
test('fixed steps independent of callback cadence',()=>{function run(interval){const c=new SimulationClock(),ship=createShip();ship.target={x:1000,y:0};let ticks=0;for(let t=0;t<=1000;t+=interval)c.advance(t,true,dt=>{ticks++;advanceShip(ship,dt)});return {ticks,x:ship.x}}assert.deepEqual(run(10),run(25));assert.equal(run(25).ticks,20)});
test('pause, reset and long gaps are bounded',()=>{const c=new SimulationClock();let n=0;const tick=()=>n++;c.advance(0,true,tick);c.advance(100,false,tick);assert.equal(n,0);c.reset();c.advance(10000,true,tick);assert.equal(n,0);c.advance(20000,true,tick);assert.equal(n,5)});
