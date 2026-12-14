import {test} from "node:test";
import assert from "node:assert/strict";
import {ActionEngine,success} from "../core/actions.js";
import {SequenceEngine} from "../core/sequences.js";
import {LogicEngine} from "../core/logic.js";
import {AgentEngine} from "../core/agents.js";
function setup(){const a=new ActionEngine(),s=new SequenceEngine(a),l=new LogicEngine(a),world={log:[]},g=new AgentEngine(s,world,null,l);a.register({id:"work",parse:success,check:()=>success(null),execute:c=>{c.world.log.push(c.agentId);return success(null);}});l.register({id:"loop",parameters:[],body:[{type:"repeat",count:3,body:[{type:"action",action:"work"}]}]});return {g,world,l};}
test("logic agents interleave",()=>{const {g,world}=setup();for(const id of ["a","b"]){g.add(id);assert.equal(g.assign(id,"loop",{},"logic").ok,true);g.start(id);}for(let i=0;i<20;i++)g.tick();assert.deepEqual(world.log,["a","b","a","b","a","b"]);assert.equal(g.snapshot().agents[0].status,"completed");});
test("logic pause and resume",()=>{const {g,world}=setup();g.add("a");g.assign("a","loop",{},"logic");g.start("a");g.tick();g.pause("a");for(let i=0;i<5;i++)g.tick();assert.equal(world.log.length,0);g.start("a");for(let i=0;i<20;i++)g.tick();assert.equal(world.log.length,3);});
test("logic stop prevents remaining work",()=>{const {g,world}=setup();g.add("a");g.assign("a","loop",{},"logic");g.start("a");g.tick();g.stop("a");for(let i=0;i<20;i++)g.tick();assert.equal(world.log.length,0);});
