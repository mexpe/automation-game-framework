import {test} from "node:test";
import assert from "node:assert/strict";
import {ActionEngine,success} from "../core/actions.js";
import {SequenceEngine} from "../core/sequences.js";
import {ResourceEngine} from "../core/resources.js";
import {AgentEngine} from "../core/agents.js";
import {simulationPersistence} from "../core/simulation-save.js";
function setup(){const a=new ActionEngine(),s=new SequenceEngine(a),r=new ResourceEngine(),g=new AgentEngine(s,{resources:r});a.register({id:"work",duration:3,parse:success,check:()=>success(null),execute:c=>c.world.resources.transact([{type:"produce",inventory:c.agentId,resource:"ore",amount:5}])});return {s,r,g,p:simulationPersistence({sequences:s,resources:r,agents:g})};}
test("resume pending action in fresh simulation",()=>{const x=setup();x.s.register({id:"work",parameters:[],steps:[{action:"work"}]});x.r.add("a");x.g.add("a");x.g.assign("a","work");x.g.start("a");x.g.tick();const saved=x.p.save();assert.equal(saved.ok,true);const y=setup();assert.equal(y.p.load(saved.value).ok,true);assert.equal(y.g.snapshot().tick,1);y.g.tick();assert.equal(y.r.available("a","ore").value,0);y.g.tick();assert.equal(y.r.available("a","ore").value,5);y.g.tick();assert.equal(y.r.available("a","ore").value,5);});
test("reservations survive restore",()=>{const x=setup();x.r.add("a");x.r.transact([{type:"produce",inventory:"a",resource:"ore",amount:10},{type:"reserve",inventory:"a",resource:"ore",amount:4,id:"h",owner:"a"}]);const y=setup();assert.equal(y.p.load(x.p.save().value).ok,true);assert.equal(y.r.available("a","ore").value,6);});
test("invalid resource state rejected",()=>{const x=setup();x.r.add("a",2);assert.throws(()=>x.r.restoreState({inventories:[{id:"b",capacity:1,stock:{ore:2}}],reservations:[]}));assert.equal(x.r.snapshot().inventories[0].id,"a");});
