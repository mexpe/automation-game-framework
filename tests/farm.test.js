import {test} from "node:test";
import assert from "node:assert/strict";
import {ActionEngine} from "../core/actions.js";
import {SequenceEngine} from "../core/sequences.js";
import {AgentEngine} from "../core/agents.js";
import {createFarm,registerFarmActions,cultivation} from "../games/farm/index.js";
test("two agents reuse parameterized cultivation",()=>{const w=createFarm(),a=new ActionEngine(),s=new SequenceEngine(a),g=new AgentEngine(s,w);registerFarmActions(a);s.register(cultivation);for(const field of ["A","B"]){g.add(field);assert.equal(g.assign(field,"cultivate",{field}).ok,true);g.start(field);}for(let i=0;i<10;i++)g.tick();assert.equal(w.money,20);assert.equal(w.grain,0);assert.ok(g.snapshot().agents.every(a=>a.status==="completed"));});
test("farm rejects invalid action order",()=>{const w=createFarm(),a=new ActionEngine();registerFarmActions(a);assert.equal(a.run("harvest",{world:w,agentId:"a"},"A").ok,false);assert.equal(w.grain,0);});
