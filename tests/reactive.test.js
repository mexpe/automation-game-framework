import {test} from "node:test";
import assert from "node:assert/strict";
import {ActionEngine,success} from "../core/actions.js";
import {SequenceEngine} from "../core/sequences.js";
import {AgentEngine} from "../core/agents.js";
import {EventEngine} from "../core/events.js";
import {ReactiveEngine} from "../core/reactive.js";
function setup(){const a=new ActionEngine(),s=new SequenceEngine(a),e=new EventEngine(),world={count:0},g=new AgentEngine(s,world,e),r=new ReactiveEngine(e,g);a.register({id:"work",parse:()=>success(null),check:()=>success(null),execute:()=>success(++world.count)});s.register({id:"work",parameters:[],steps:[{action:"work",input:null}]});g.add("a");return {g,e,r,world};}
const rule={id:"restart",event:"agent.completed",command:{type:"launch",agent:{$event:"data.id"},program:"work"}};
test("completion restarts on next tick",()=>{const {g,r,world}=setup();r.register(rule);g.assign("a","work");g.start("a");g.tick();assert.equal(world.count,1);assert.equal(g.snapshot().agents[0].status,"running");g.tick();assert.equal(world.count,2);});
test("match and once",()=>{const {g,e,r}=setup();r.register({...rule,event:"go",once:true,match:[{path:"data.flag",equals:true}]});e.emit("go",{id:"a",flag:false});e.flush();assert.equal(g.snapshot().agents[0].status,"idle");e.emit("go",{id:"a",flag:true});e.flush();assert.equal(g.snapshot().agents[0].status,"running");assert.equal(r.exportState()[0].enabled,false);});
test("failed launch does not disable once rule",()=>{const {e,r}=setup();r.register({...rule,once:true});e.emit("agent.completed",{id:"missing"});e.flush();assert.equal(r.drainResults()[0].result.ok,false);assert.equal(r.exportState()[0].enabled,true);});
test("restore rules and reject duplicates",()=>{const {r}=setup();r.register(rule);r.enable(rule.id,false);const y=setup();y.r.restoreState(r.exportState());assert.deepEqual(y.r.exportState(),r.exportState());assert.throws(()=>y.r.restoreState([rule,rule]));assert.equal(y.r.exportState()[0].enabled,false);});
test("missing event reference isolated",()=>{const {e,r}=setup();r.register(rule);e.emit("agent.completed",{});assert.equal(e.flush().errors.length,0);assert.equal(r.drainResults()[0].result.code,"REACTIVE_ERROR");});
