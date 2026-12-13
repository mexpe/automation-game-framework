import {test} from "node:test";
import assert from "node:assert/strict";
import {ActionEngine,success,failure} from "../core/actions.js";
function setup(){
 const engine=new ActionEngine(), context={world:{units:5},agentId:"a"};
 engine.register({id:"consume",parse:x=>Number.isSafeInteger(x)&&x>0?success(x):failure("INVALID_PARAMS","Positive integer required"),check:(c,n)=>c.world.units>=n?success(null):failure("INSUFFICIENT","Not enough units"),execute:(c,n)=>success(c.world.units-=n)});
 return {engine,context};
}
test("executes action",()=>{const {engine,context}=setup();assert.deepEqual(engine.run("consume",context,2),success(3));});
test("rejects invalid input",()=>{const {engine,context}=setup();assert.equal(engine.run("consume",context,-1).code,"INVALID_PARAMS");assert.equal(context.world.units,5);});
test("checks prerequisites",()=>{const {engine,context}=setup();assert.equal(engine.run("consume",context,6).code,"INSUFFICIENT");assert.equal(context.world.units,5);});
test("unknown action",()=>{const {engine,context}=setup();assert.equal(engine.run("missing",context,1).code,"UNKNOWN_ACTION");});
test("lists actions",()=>assert.deepEqual(setup().engine.list(),["consume"]));
test("duplicate registration",()=>assert.throws(()=>setup().engine.register({id:"consume"})));
test("reports exceptions",()=>{const {engine,context}=setup();engine.register({id:"broken",parse:success,check:()=>success(null),execute:()=>{throw Error("broken");}});assert.equal(engine.run("broken",context,null).code,"ACTION_EXCEPTION");});
