import {test} from "node:test";
import assert from "node:assert/strict";
import {ActionEngine,success} from "../core/actions.js";
import {SequenceEngine} from "../core/sequences.js";
import {LogicEngine} from "../core/logic.js";
import {AgentEngine} from "../core/agents.js";
function setup(){const a=new ActionEngine(),s=new SequenceEngine(a),l=new LogicEngine(a),world={log:[]},g=new AgentEngine(s,world,null,l);a.register({id:"work",duration:(_,n)=>n,parse:success,check:()=>success(null),execute:c=>{c.world.log.push(c.agentId);return success(null);}});s.register({id:"work",parameters:["n"],steps:[{action:"work",input:{$ref:"n"}}]});l.register({id:"work",parameters:["n"],body:[{type:"action",action:"work",input:{$ref:"n"}}]});return {g,world};}
test("timed actions complete independently",()=>{const {g,world}=setup();for(const [id,n] of [["a",3],["b",1]]){g.add(id);g.assign(id,"work",{n});g.start(id);}g.tick();assert.deepEqual(world.log,["b"]);g.tick();assert.deepEqual(world.log,["b"]);g.tick();assert.deepEqual(world.log,["b","a"]);});
test("pause freezes duration and stop cancels pending effects",()=>{const {g,world}=setup();g.add("a");g.assign("a","work",{n:3});g.start("a");g.tick();g.pause("a");g.tick();g.tick();assert.equal(g.snapshot().agents[0].program.remaining,2);g.start("a");g.tick();g.stop("a");g.tick();assert.deepEqual(world.log,[]);});
test("logic action duration",()=>{const {g,world}=setup();g.add("a");g.assign("a","work",{n:3},"logic");g.start("a");g.tick();g.tick();g.tick();assert.deepEqual(world.log,[]);g.tick();assert.deepEqual(world.log,["a"]);});
test("invalid dynamic duration fails",()=>{const {g,world}=setup();g.add("a");g.assign("a","work",{n:0});g.start("a");g.tick();assert.equal(g.snapshot().agents[0].status,"failed");assert.deepEqual(world.log,[]);});
