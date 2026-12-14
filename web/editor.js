import {ActionEngine,success,failure} from "../core/actions.js";
import {SequenceEngine} from "../core/sequences.js";
import {AgentEngine} from "../core/agents.js";
import {EventEngine} from "../core/events.js";
import {ResourceEngine} from "../core/resources.js";
import {simulationPersistence} from "../core/simulation-save.js";
const $=id=>document.getElementById(id);
const actions=new ActionEngine(), sequences=new SequenceEngine(actions),events=new EventEngine(),resources=new ResourceEngine(),world={resources},agents=new AgentEngine(sequences,world,events);
for(const type of ["produce","consume"])actions.register({id:type,parse:n=>Number.isSafeInteger(n)&&n>0?success(n):failure("INVALID","Positive integer required"),check:()=>success(null),execute:(c,n)=>c.world.resources.transact([{type,inventory:c.agentId,resource:"units",amount:n}])});
const persistence=simulationPersistence({sequences,resources,agents,events});
let steps=[],version=0,program=null;
persistence.register("editor",{capture:()=>({steps,version,program}),validate:d=>!!d&&Array.isArray(d.steps)&&Number.isSafeInteger(d.version)&&d.version>=0&&(d.program===null||typeof d.program==="string"),restore:d=>{({steps,version,program}=d);}});
const status=m=>$("status").textContent=m;
const render=()=>{$("steps").replaceChildren();steps.forEach((s,i)=>{const li=document.createElement("li");li.textContent=s.action+" "+s.input+" ";for(const [label,delta] of [["↑",-1],["↓",1],["Elimina",0]]){const b=document.createElement("button");b.textContent=label;b.disabled=delta!==0&&(i+delta<0||i+delta>=steps.length);b.onclick=()=>{if(delta===0)steps.splice(i,1);else [steps[i],steps[i+delta]]=[steps[i+delta],steps[i]];render();};li.append(b);}$("steps").append(li);});$("state").textContent=JSON.stringify({simulation:agents.snapshot(),resources:resources.snapshot()},null,2);};
for(const id of actions.list()){$("action").add(new Option(id,id));}
$("add").onclick=()=>{const n=Number($("input").value);if(!Number.isSafeInteger(n)||n<1)return status("Quantità non valida");steps.push({action:$("action").value,input:n});render();};
$("save").onclick=()=>{try{const id="program-"+(++version);sequences.register({id,parameters:[],steps});program=id;status("Registrato "+id);}catch(e){status(String(e));}};
$("assign").onclick=()=>{const id=$("agent").value.trim();if(!program||!id)return status("Registra un programma e inserisci un ID");const a=agents.add(id);if(!a.ok)return status(a.message);resources.add(id,1000);const b=agents.assign(id,program);if(!b.ok)return status(b.message);const c=agents.start(id);status(c.ok?"Agente avviato":c.message);render();};
$("tick").onclick=()=>{try{agents.tick();render();}catch(e){status(String(e));}};render();

$("save-game").onclick=()=>{try{const s=persistence.save();if(!s.ok)return status(s.message);localStorage.setItem("agf.save.v1",s.value);status("Partita salvata");}catch(e){status(String(e));}};
$("load-game").onclick=()=>{try{const raw=localStorage.getItem("agf.save.v1");if(raw===null)return status("Nessun salvataggio");const s=persistence.load(raw);status(s.ok?"Partita caricata":s.message);render();}catch(e){status(String(e));}};
