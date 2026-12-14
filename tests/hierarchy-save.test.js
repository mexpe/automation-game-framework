import {test} from "node:test";
import assert from "node:assert/strict";
import {ActionEngine} from "../core/actions.js";
import {SequenceEngine} from "../core/sequences.js";
import {ResourceEngine} from "../core/resources.js";
import {AgentEngine} from "../core/agents.js";
import {DelegationEngine} from "../core/delegation.js";
import {EventEngine} from "../core/events.js";
import {simulationPersistence} from "../core/simulation-save.js";
function setup(){const s=new SequenceEngine(new ActionEngine()),r=new ResourceEngine(),e=new EventEngine(),a=new AgentEngine(s,{},e),d=new DelegationEngine(a,r);return {r,e,a,d,p:simulationPersistence({sequences:s,resources:r,agents:a,delegation:d,events:e})};}
test("restore hierarchy and queued events",()=>{const x=setup();x.d.root("boss");x.r.add("boss");x.r.transact([{type:"produce",inventory:"boss",resource:"coin",amount:10}]);assert.equal(x.d.hire("boss","child",{resource:"coin",amount:3}).ok,true);x.e.emit("first",1);x.e.emit("second",2);const y=setup(),seen=[];y.e.subscribe("*",e=>seen.push(e.data));assert.equal(y.p.load(x.p.save().value).ok,true);assert.deepEqual(y.d.snapshot(),x.d.snapshot());assert.equal(y.r.available("boss","coin").value,7);y.e.flush();assert.deepEqual(seen,[1,2]);});
test("reject invalid hierarchy without changing state",()=>{const x=setup();x.d.root("boss");assert.throws(()=>x.d.restoreState([{id:"boss",parent:"boss",depth:1}]));assert.equal(x.d.snapshot()[0].parent,null);});
test("reject malformed event queue",()=>{const x=setup();x.e.emit("valid",1);assert.throws(()=>x.e.restoreState([{type:""}]));assert.equal(x.e.exportState().length,1);});
