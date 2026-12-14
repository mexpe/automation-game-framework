import {test} from "node:test";
import assert from "node:assert/strict";
import {ActionEngine,success} from "../core/actions.js";
import {SequenceEngine} from "../core/sequences.js";
import {AgentEngine} from "../core/agents.js";
import {ResourceEngine} from "../core/resources.js";
import {DelegationEngine} from "../core/delegation.js";
const cost={resource:"credits",amount:10};
function setup(options){const a=new ActionEngine(),s=new SequenceEngine(a),world={log:[]},g=new AgentEngine(s,world),r=new ResourceEngine(),d=new DelegationEngine(g,r,options);d.root("boss");r.add("boss");r.transact([{type:"produce",inventory:"boss",resource:"credits",amount:30}]);a.register({id:"work",parse:success,check:()=>success(null),execute:c=>{c.world.log.push(c.agentId);return success(null);}});s.register({id:"work",parameters:[],steps:[{action:"work"}]});return {a,s,g,r,d,world};}
test("hire charges parent inventory",()=>{const {d,r}=setup();assert.equal(d.hire("boss","child",cost).ok,true);assert.equal(r.available("boss","credits").value,20);assert.equal(d.snapshot()[1].parent,"boss");});
test("insufficient funds prevent hiring",()=>{const {d}=setup();assert.equal(d.hire("boss","child",{...cost,amount:31}).ok,false);assert.equal(d.snapshot().length,1);});
test("duplicate hire does not charge",()=>{const {d,r}=setup();d.hire("boss","child",cost);assert.equal(d.hire("boss","child",cost).ok,false);assert.equal(r.available("boss","credits").value,20);});
test("child limit",()=>{const {d}=setup({maxChildren:1});d.hire("boss","child",cost);assert.equal(d.hire("boss","other",cost).code,"EXPANSION_LIMIT");});
test("total limit",()=>{const {d}=setup({maxAgents:1});assert.equal(d.hire("boss","child",cost).ok,false);});
test("only direct parent controls child",()=>{const {d}=setup();d.hire("boss","child",cost);d.root("other");assert.equal(d.assign("other","child","work").code,"FORBIDDEN");});
test("parent assigns and starts work",()=>{const {d,g,world}=setup();d.hire("boss","child",cost);assert.equal(d.assign("boss","child","work").ok,true);assert.equal(d.start("boss","child").ok,true);g.tick();assert.deepEqual(world.log,["child"]);});
test("depth limit",()=>{const {d,r}=setup({maxDepth:1});d.hire("boss","child",cost);r.add("child");r.transact([{type:"produce",inventory:"child",resource:"credits",amount:10}]);assert.equal(d.hire("child","grandchild",cost).code,"EXPANSION_LIMIT");});
test("program can hire via action",()=>{const {d,a,s,g}=setup();d.registerActions(a,cost);s.register({id:"expand",parameters:[],steps:[{action:"delegation.hire",input:{id:"child"}}]});g.assign("boss","expand");g.start("boss");g.tick();assert.equal(d.snapshot().length,2);});
