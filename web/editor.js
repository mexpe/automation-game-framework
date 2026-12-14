import {ActionEngine,success,failure} from "../core/actions.js";
import {SequenceEngine} from "../core/sequences.js";
import {LogicEngine} from "../core/logic.js";
import {AgentEngine} from "../core/agents.js";
import {EventEngine} from "../core/events.js";
import {ResourceEngine} from "../core/resources.js";
import {ReactiveEngine} from "../core/reactive.js";
import {simulationPersistence} from "../core/simulation-save.js";
const $=id=>document.getElementById(id);
const actions=new ActionEngine(),sequences=new SequenceEngine(actions),logic=new LogicEngine(actions),events=new EventEngine(),resources=new ResourceEngine(),agents=new AgentEngine(sequences,{resources},events,logic),reactive=new ReactiveEngine(events,agents);
for(const type of ["produce","consume"])actions.register({id:type,parse:n=>Number.isSafeInteger(n)&&n>0?success(n):failure("INVALID","Quantità non valida"),check:()=>success(null),execute:(c,n)=>c.world.resources.transact([{type,inventory:c.agentId,resource:"units",amount:n}])});
const persistence=simulationPersistence({sequences,resources,agents,events,logic,reactive});
let steps=[],version=0,program=null,ruleVersion=0;
const editorAdapter={capture:()=>({steps,version,program,ruleVersion,kind:$("kind").value,body:$("body").value}),validate:d=>!!d&&Array.isArray(d.steps)&&Number.isSafeInteger(d.version)&&d.version>=0&&(d.program===null||typeof d.program==="string"),restore:d=>{steps=d.steps;version=d.version;program=d.program;ruleVersion=d.ruleVersion??0;$("kind").value=d.kind??"sequence";$("body").value=d.body??"[]";}};
persistence.register("editor",editorAdapter);
const status=m=>$("status").textContent=m;
const labels={idle:"In attesa",ready:"Pronto",running:"In esecuzione",paused:"In pausa",completed:"Completato",failed:"Errore",stopped:"Arrestato"};
const kindOf=id=>logic.list().includes(id)?"logic":"sequence";
const button=(label,fn,disabled=false)=>{const b=document.createElement("button");b.textContent=label;b.disabled=disabled;b.onclick=fn;return b;};
const el=(tag,txt,cls)=>{const n=document.createElement(tag);if(txt!==undefined)n.textContent=txt;if(cls)n.className=cls;return n;};
const report=r=>{status(r.ok?"Operazione riuscita":({INVALID_AGENT:"Identificativo già utilizzato o non valido",AGENT_BUSY:"Agente occupato: arrestalo prima",INVALID_STATE:"Operazione non consentita nello stato attuale"}[r.code]??r.message??r.code));render();};
function launch(id){if(!program)return status("Seleziona un programma");const r=agents.assign(id,program,{},kindOf(program));if(!r.ok)return report(r);report(agents.start(id));}
function render(){
 $("linear").hidden=$("kind").value!=="sequence";$("logical").hidden=!$("linear").hidden;
 $("steps").replaceChildren();steps.forEach((s,i)=>{const li=el("li");li.append(el("span",(s.action==="produce"?"Produci ":"Consuma ")+s.input+" "),button("↑",()=>{[steps[i],steps[i-1]]=[steps[i-1],steps[i]];render();},i===0),button("↓",()=>{[steps[i],steps[i+1]]=[steps[i+1],steps[i]];render();},i===steps.length-1),button("Elimina",()=>{steps.splice(i,1);render();}));$("steps").append(li);});
 const ids=[...sequences.list(),...logic.list()];$("program").replaceChildren(new Option("Seleziona programma",""));for(const id of ids)$("program").add(new Option(id+" · "+kindOf(id),id));$("program").value=program??"";
 const snap=agents.snapshot(),stock=resources.snapshot();$("clock").textContent=snap.tick;$("count").textContent=snap.agents.length+" agenti";
 const selected=$("rule-agent").value;$("rule-agent").replaceChildren(new Option("Seleziona agente",""));$("cards").replaceChildren();
 for(const a of snap.agents){$("rule-agent").add(new Option(a.id,a.id));const card=el("article",undefined,"agent");card.append(el("strong",a.id+" · "+labels[a.status]),el("p","Risorse: "+(stock.inventories.find(i=>i.id===a.id)?.stock.units??0)));if(a.program){card.append(el("small",a.program.id+" · "+a.program.completed+(a.program.total===null?" istruzioni":"/"+a.program.total+" azioni")));if(a.program.total!==null){const p=el("progress");p.max=a.program.total;p.value=a.program.completed;card.append(p);}if(a.program.error||a.program.result?.ok===false)card.append(el("p","Errore: "+(a.program.error?.message??a.program.result.message)));}const row=el("div",undefined,"row");row.append(button("Assegna e avvia",()=>launch(a.id),!program||["running","paused"].includes(a.status)),button("Pausa",()=>report(agents.pause(a.id)),a.status!=="running"),button("Riprendi",()=>report(agents.start(a.id)),!["paused","ready"].includes(a.status)),button("Arresta",()=>report(agents.stop(a.id)),!["ready","running","paused"].includes(a.status)));card.append(row);$("cards").append(card);}
 $("rule-agent").value=selected;$("rules").replaceChildren();for(const r of reactive.exportState()){const card=el("div",undefined,"agent");card.append(el("p",r.id+" · "+r.match[0].equals+" → "+r.command.program+" · "+(r.enabled?"Attiva":"Disattivata")),button(r.enabled?"Disattiva":"Attiva",()=>report(reactive.enable(r.id,!r.enabled))),button("Elimina",()=>{reactive.remove(r.id);render();}));$("rules").append(card);}
 $("state").textContent=JSON.stringify({simulation:snap,resources:stock,rules:reactive.exportState()},null,2);
}
for(const id of actions.list())$("action").add(new Option(id==="produce"?"Produci":"Consuma",id));
$("kind").onchange=render;$("program").onchange=()=>{program=$("program").value||null;render();};
$("add").onclick=()=>{const n=Number($("input").value);if(!Number.isSafeInteger(n)||n<1)return status("Quantità non valida");steps.push({action:$("action").value,input:n});render();};
$("save").onclick=()=>{try{const id="program-"+(version+1);if($("kind").value==="logic")logic.register({id,parameters:[],body:JSON.parse($("body").value)});else sequences.register({id,parameters:[],steps});version++;program=id;status("Registrato "+id);render();}catch(e){status("Programma non valido: "+e.message);}};
$("assign").onclick=()=>{const id=$("agent").value.trim();if(!program||!id)return status("Seleziona un programma e inserisci un identificativo");const a=agents.add(id);if(!a.ok)return report(a);resources.add(id,1000);launch(id);};
$("tick").onclick=()=>{try{agents.tick();const errors=reactive.drainResults().filter(r=>!r.result.ok);status(errors.length?"Regola non riuscita: "+errors[0].result.message:"Tick avanzato");render();}catch(e){status(String(e));}};
$("rule-add").onclick=()=>{const id=$("rule-agent").value;if(!id||!program)return status("Seleziona agente e programma");try{reactive.register({id:"rule-"+(++ruleVersion),event:"agent.completed",match:[{path:"data.id",equals:id}],once:$("once").checked,command:{type:"launch",agent:id,program,kind:kindOf(program)}});status("Regola aggiunta");render();}catch(e){status(String(e));}};
$("save-game").onclick=()=>{try{const s=persistence.save();if(!s.ok)return status(s.message);localStorage.setItem("agf.save.v1",s.value);status("Partita salvata");}catch(e){status(String(e));}};
$("load-game").onclick=()=>{try{const raw=localStorage.getItem("agf.save.v1");if(raw===null)return status("Nessun salvataggio");const d=JSON.parse(raw);if(d.format==="agf"&&d.version===1&&d.modules&&Object.hasOwn(d.modules,"editor")){if(!Object.hasOwn(d.modules,"logic"))d.modules.logic=[];if(!Object.hasOwn(d.modules,"reactive"))d.modules.reactive=[];}const s=persistence.load(JSON.stringify(d));status(s.ok?"Partita caricata":s.message);render();}catch(e){status(String(e));}};render();
