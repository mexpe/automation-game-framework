import {test} from "node:test";
import assert from "node:assert/strict";
import {ActionEngine,success,failure} from "../core/actions.js";
import {SequenceEngine} from "../core/sequences.js";
import {AgentEngine} from "../core/agents.js";
function setup(){const world={log:[]},a=new ActionEngine();a.register({id:"record",parse:success,check:()=>success(null),execute:(c,p)=>{c.world.log.push([c.agentId,p]);return success(p);}});a.register({id:"fail",parse:success,check:()=>failure("BLOCKED","blocked"),execute:()=>success(null)});const s=new SequenceEngine(a);s.register({id:"p",parameters:["x"],steps:[{action:"record",input:{$ref:"x"}},{action:"record",input:{$ref:"x"}}]});s.register({id:"bad",parameters:[],steps:[{action:"fail"}]});return {e:new AgentEngine(s,world),world};}
function add(e,id,x){e.add(id);e.assign(id,"p",{x});e.start(id);}
test("agents interleave deterministically",()=>{const {e,world}=setup();add(e,"a",1);add(e,"b",2);e.tick();assert.deepEqual(world.log,[["a",1],["b",2]]);assert.equal(e.tick().agents[0].status,"completed");assert.equal(world.log.length,4);});
test("pause and resume",()=>{const {e,world}=setup();add(e,"a",1);e.pause("a");e.tick();assert.equal(world.log.length,0);e.start("a");e.tick();assert.equal(world.log.length,1);});
test("stop is terminal",()=>{const {e,world}=setup();add(e,"a",1);e.stop("a");e.tick();assert.equal(world.log.length,0);assert.equal(e.start("a").ok,false);});
test("failure does not stop other agents",()=>{const {e,world}=setup();e.add("a");e.assign("a","bad");e.start("a");add(e,"b",2);assert.equal(e.tick().agents[0].status,"failed");assert.equal(world.log.length,1);});
test("duplicate and unknown agents",()=>{const {e}=setup();assert.equal(e.add("a").ok,true);assert.equal(e.add("a").ok,false);assert.equal(e.start("missing").ok,false);});
test("rejects reassignment while running",()=>{const {e}=setup();add(e,"a",1);assert.equal(e.assign("a","p",{x:2}).ok,false);});
test("ready agents do not execute",()=>{const {e,world}=setup();e.add("a");e.assign("a","p",{x:1});e.tick();assert.equal(world.log.length,0);});
test("completed agents can receive new work",()=>{const {e,world}=setup();add(e,"a",1);e.tick();e.tick();assert.equal(e.assign("a","p",{x:2}).ok,true);e.start("a");e.tick();assert.deepEqual(world.log.at(-1),["a",2]);});
