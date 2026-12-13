import {test} from "node:test";
import assert from "node:assert/strict";
import {ActionEngine,success,failure} from "../core/actions.js";
import {SequenceEngine} from "../core/sequences.js";
function setup(){
 const a=new ActionEngine(), context={world:{items:[]},agentId:"a"};
 a.register({id:"create",parse:success,check:()=>success(null),execute:(c,p)=>{c.world.items.push(p);return success(c.world.items.length-1);}});
 a.register({id:"assign",parse:success,check:()=>success(null),execute:(c,p)=>{c.world.items[p.id]=p.value;return success(null);}});
 a.register({id:"fail",parse:success,check:()=>failure("BLOCKED","blocked"),execute:()=>{throw Error("must not execute");}});
 const e=new SequenceEngine(a);
 e.register({id:"program",parameters:["value"],steps:[{action:"create",input:"initial",saveAs:"id"},{action:"assign",input:{id:{$ref:"id"},value:{$ref:"value"}}}]});
 return {e,context};
}
test("binds parameters and previous outputs",()=>{const {e,context}=setup();const r=e.start("program",context,{value:"done"}).value;assert.equal(r.run().status,"completed");assert.deepEqual(context.world.items,["done"]);});
test("tracks progress and does not rerun completed actions",()=>{const {e,context}=setup();const r=e.start("program",context,{value:1}).value;assert.equal(r.step().completed,1);assert.equal(r.step().completed,2);r.step();assert.equal(context.world.items.length,1);});
test("stops without executing remaining steps",()=>{const {e,context}=setup();const r=e.start("program",context,{value:1}).value;r.step();r.stop();assert.equal(r.run().status,"stopped");assert.deepEqual(context.world.items,["initial"]);});
test("rejects missing and extra parameters",()=>{const {e,context}=setup();assert.equal(e.start("program",context).code,"INVALID_PARAMETERS");assert.equal(e.start("program",context,{value:1,extra:2}).code,"INVALID_PARAMETERS");});
test("rejects unknown sequence",()=>{const {e,context}=setup();assert.equal(e.start("missing",context).code,"UNKNOWN_SEQUENCE");});
test("fails on action error and skips remaining steps",()=>{const {e,context}=setup();e.register({id:"bad",parameters:[],steps:[{action:"fail"},{action:"create",input:1}]});const s=e.start("bad",context).value.run();assert.equal(s.error.code,"BLOCKED");assert.equal(s.completed,0);assert.deepEqual(context.world.items,[]);});
test("missing variable fails before action",()=>{const {e,context}=setup();e.register({id:"bad",parameters:[],steps:[{action:"create",input:{$ref:"missing"}}]});assert.equal(e.start("bad",context).value.run().status,"failed");assert.deepEqual(context.world.items,[]);});
test("isolates run variables",()=>{const {e,context}=setup();const a=e.start("program",context,{value:"a"}).value,b=e.start("program",context,{value:"b"}).value;a.step();b.step();a.run();b.run();assert.deepEqual(context.world.items,["a","b"]);});
test("rejects duplicate sequence and output names",()=>{const {e}=setup();assert.throws(()=>e.register({id:"program"}));assert.throws(()=>e.register({id:"bad",parameters:["x"],steps:[{action:"create",saveAs:"x"}]}));});
