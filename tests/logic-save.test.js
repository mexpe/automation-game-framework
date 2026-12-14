import {test} from "node:test";
import assert from "node:assert/strict";
import {ActionEngine,success} from "../core/actions.js";
import {LogicEngine} from "../core/logic.js";
import {SequenceEngine} from "../core/sequences.js";
import {AgentEngine} from "../core/agents.js";
import {ResourceEngine} from "../core/resources.js";
import {simulationPersistence} from "../core/simulation-save.js";
function setup(){const a=new ActionEngine(),l=new LogicEngine(a),s=new SequenceEngine(a),r=new ResourceEngine(),g=new AgentEngine(s,{resources:r},null,l);a.register({id:"work",duration:3,parse:success,check:()=>success(null),execute:c=>c.world.resources.transact([{type:"produce",inventory:c.agentId,resource:"ore",amount:1}])});return {l,r,g,p:simulationPersistence({sequences:s,resources:r,agents:g,logic:l})};}
test("restore nested logical program without repeating effects",()=>{const x=setup();x.l.register({id:"sub",parameters:[],body:[{type:"action",action:"work"}]});x.l.register({id:"main",parameters:[],body:[{type:"repeat",count:3,body:[{type:"call",program:"sub"}]}]});x.r.add("a");x.g.add("a");x.g.assign("a","main",{},"logic");x.g.start("a");for(let i=0;i<30&&x.r.available("a","ore").value<1;i++)x.g.tick();assert.equal(x.r.available("a","ore").value,1);const y=setup();assert.equal(y.p.load(x.p.save().value).ok,true);for(let i=0;i<40;i++)y.g.tick();assert.equal(y.r.available("a","ore").value,3);assert.equal(y.g.snapshot().agents[0].status,"completed");});
