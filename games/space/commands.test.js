import test from 'node:test';
import assert from 'node:assert/strict';
import {createSpaceActions} from './commands.js';
import {createShip,advanceShip} from './simulation.js';
test('space commands accept movement, advance and stop',()=>{const engine=createSpaceActions(),ship=createShip(),ctx={ship,local:true};assert.equal(engine.run('ship.move',ctx,{x:100,y:0}).ok,true);assert.equal(ship.x,65);advanceShip(ship,0.1);assert.ok(ship.x>65);assert.equal(engine.run('ship.stop',ctx).ok,true);assert.equal(ship.target,null);assert.equal(ship.moving,false)});
test('invalid and remote commands do not mutate ship',()=>{const engine=createSpaceActions(),ship=createShip();assert.equal(engine.run('ship.move',{ship,local:true},{x:NaN,y:0}).ok,false);assert.equal(engine.run('ship.move',{ship,local:false},{x:100,y:0}).ok,false);assert.equal(engine.run('ship.stop',{ship,local:false}).ok,false);assert.equal(ship.target,null)});
