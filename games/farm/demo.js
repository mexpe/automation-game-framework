import {ActionEngine} from "../../core/actions.js";
import {SequenceEngine} from "../../core/sequences.js";
import {AgentEngine} from "../../core/agents.js";
import {createFarm,registerFarmActions,cultivation} from "./index.js";
const $=id=>document.getElementById(id),world=createFarm(),actions=new ActionEngine(),seq=new SequenceEngine(actions),agents=new AgentEngine(seq,world);
registerFarmActions(actions);
const names={move:"Spostati",plow:"Ara",sow:"Semina",water:"Annaffia",wait:"Attendi",harvest:"Raccogli",sell:"Vendi"},stages={empty:"Libero",plowed:"Arato",sown:"Seminato",watered:"Annaffiato",ripe:"Maturo"};
let steps=[],version=0;
for(const [id,label] of Object.entries(names))$("action").add(new Option(label,id));
for(const f of ["A","B"])agents.add(f);
function render(){const s=agents.snapshot();$("world").textContent="Tick "+s.tick+" · Denaro "+world.money+" · Grano "+world.grain+" · "+Object.entries(world.fields).map(([id,f])=>"Campo "+id+": "+stages[f.stage]).join(" · ");$("steps").replaceChildren(...steps.map((x,i)=>{const li=document.createElement("li");li.textContent=names[x.action]+(x.action==="sell"?" 5 grano":" campo selezionato");const b=document.createElement("button");b.textContent="Elimina";b.onclick=()=>{steps.splice(i,1);render();};li.append(b);return li;}));$("agents").replaceChildren(...s.agents.map(a=>{const p=document.createElement("p");p.textContent="Agente "+a.id+" · "+a.status+(a.program?" · "+a.program.completed+"/"+a.program.total+(a.program.error?" · "+a.program.error.message:""):"");return p;}));}
$("add").onclick=()=>{const action=$("action").value;steps.push({action,input:action==="sell"?5:{$ref:"field"}});render();};
$("preset").onclick=()=>{steps=structuredClone(cultivation.steps);render();};
$("clear").onclick=()=>{steps=[];render();};
$("launch").onclick=()=>{try{const field=$("field").value,id="farm-"+(++version);seq.register({id,parameters:["field"],steps});const r=agents.assign(field,id,{field});const result=r.ok?agents.start(field):r;$("status").textContent=result.ok?"Programma avviato":result.message;render();}catch(e){$("status").textContent=e.message;}};
$("tick").onclick=()=>{agents.tick();render();};render();
