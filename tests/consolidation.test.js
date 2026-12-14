import {test} from "node:test";
import assert from "node:assert/strict";
import {ActionEngine,success} from "../core/actions.js";
import {SequenceEngine} from "../core/sequences.js";
import {LogicEngine} from "../core/logic.js";
import {ResourceEngine} from "../core/resources.js";
import {AgentEngine} from "../core/agents.js";
import {EventEngine} from "../core/events.js";
import {DelegationEngine} from "../core/delegation.js";
import {ReactiveEngine} from "../core/reactive.js";
import {simulationPersistence} from "../core/simulation-save.js";
function setup(id){const actions=new ActionEngine(),s=new SequenceEngine(actions),l=new LogicEngine(actions),r=new ResourceEngine(),e=new EventEngine(),a=new AgentEngine(s,{r},e,l),d=new DelegationEngine(a,r),reactive=new ReactiveEngine(e,a);actions.register({id:"work",duration:2,parse:()=>success(null),check:()=>success(null),execute:c=>c.world.r.transact([{type:"produce",inventory:c.agentId,resource:"ore",amount:1}])});s.register({id,parameters:[],steps:[{action:"work",input:null}]});d.root(id);r.add(id);a.assign(id,id);a.start(id);reactive.register({id:"repeat",event:"agent.completed",once:true,command:{type:"launch",agent:id,program:id}});return {a,r,d,e,reactive,p:simulationPersistence({sequences:s,logic:l,resources:r,agents:a,delegation:d,events:e,reactive})};}
test("full simulation resumes timed work and reactive rule after save",()=>{const x=setup("old");x.a.tick();const y=setup("new");assert.equal(y.p.load(x.p.save().value).ok,true);for(let i=0;i<3;i++){x.a.tick();y.a.tick();}assert.equal(y.r.available("old","ore").value,2);assert.equal(y.p.save().value,x.p.save().value);});
test("late load failure restores original definitions, agents and hierarchy",()=>{const x=setup("old"),y=setup("new");x.a.tick();const before=x.p.save().value;const bad=JSON.parse(y.p.save().value);bad.modules.events=[{type:""}];const result=x.p.load(JSON.stringify(bad));assert.equal(result.code,"LOAD_FAILED");assert.equal(x.p.save().value,before);x.a.tick();assert.equal(x.r.available("old","ore").value,1);});
test("early load failure restores untouched dependent modules",()=>{const x=setup("old"),y=setup("new");const before=x.p.save().value;const bad=JSON.parse(y.p.save().value);bad.modules.resources={inventories:null};assert.equal(x.p.load(JSON.stringify(bad)).code,"LOAD_FAILED");assert.equal(x.p.save().value,before);});
