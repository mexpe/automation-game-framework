const panel=document.createElement("div");
panel.style.cssText="position:fixed;inset:0;pointer-events:auto;touch-action:auto;overflow:auto;z-index:2147483647;background:#080e19f5;color:#e5edf8;display:grid;place-items:center;font:16px system-ui";
panel.innerHTML='<form style="width:min(85vw,340px);display:grid;gap:14px"><h1>Capsule Galaxy MP 0.7.2</h1><label for="mp-nick">Nickname</label><input id="mp-nick" required minlength="2" maxlength="24" autocomplete="nickname" style="padding:12px;font:inherit;width:100%;pointer-events:auto;touch-action:auto"><button style="padding:12px;font:inherit">Entra nella galassia</button><output role="status" aria-live="polite"></output><small>MP 0.7.2 · Navicella personale · salvataggio permanente nel server. Usa lo stesso browser e nickname.</small></form>';
document.body.append(panel);
const form=panel.querySelector("form"),input=panel.querySelector("input"),status=panel.querySelector("output"),button=panel.querySelector("button");
const badge=document.createElement("div");
badge.style.cssText="position:fixed;top:8px;left:50%;transform:translateX(-50%);z-index:10000;background:#101b2a;color:#e5edf8;padding:6px 12px;border-radius:8px;font:12px system-ui;pointer-events:none";
badge.hidden=true;document.body.append(badge);
let socket,joined=false,nick="";
try{input.value=localStorage.getItem("capsule.mp.lastNick")||""}catch{}
window.capsuleMPSend=m=>{if(!joined||socket?.readyState!==WebSocket.OPEN)return false;socket.send(JSON.stringify(m));return true;};
setInterval(()=>window.capsuleMPSend({type:"sync"}),15000);
document.addEventListener("visibilitychange",()=>{if(!document.hidden)window.capsuleMPSend({type:"sync"});});
form.addEventListener("submit",event=>{
 event.preventDefault();if(socket && socket.readyState<2)return;
 nick=input.value.trim();let token;
 try{const key="capsule.mp.key."+nick.toLowerCase();token=localStorage.getItem(key);if(!token){token=Array.from(crypto.getRandomValues(new Uint8Array(32)),b=>b.toString(16).padStart(2,"0")).join("");localStorage.setItem(key,token);}localStorage.setItem("capsule.mp.lastNick",nick);}catch{status.textContent="Abilita il salvataggio locale del browser per accedere.";return;}
 button.disabled=true;status.textContent="Connessione...";
 socket=new WebSocket("wss://capsule-galaxy-server.mattia-expert.workers.dev/ws");
 const current=socket;
 const timeout=setTimeout(()=>{if(!joined&&socket===current){status.textContent="Timeout di connessione";current.close();}},12000);
 current.onopen=()=>current.send(JSON.stringify({type:"join",nickname:nick,token,test:new URLSearchParams(location.search).get("test")==="1"}));
 current.onmessage=event=>{let m;try{m=JSON.parse(event.data)}catch{return}
 if(m.type==="welcome"){if(m.protocol!==72||!Number.isInteger(m.spawnIndex)||!m.shipId){status.textContent="Server non ancora aggiornato a MP 0.7.2";current.close();return;}joined=true;window.capsuleMPWelcome=m;window.dispatchEvent(new CustomEvent("capsule-mp-join",{detail:m}));clearTimeout(timeout);joined=true;panel.hidden=true;panel.style.display="none";badge.hidden=false;badge.textContent=m.nickname+" · Connesso";}
 if(m.type==="location"&&joined)window.dispatchEvent(new CustomEvent("capsule-mp-location",{detail:m}));
 if(m.type==="clock"&&joined)window.dispatchEvent(new CustomEvent("capsule-mp-clock",{detail:m}));
 if(m.type==="motion"&&joined)window.dispatchEvent(new CustomEvent("capsule-mp-motion",{detail:m}));
 if(m.type==="peers"&&joined)window.dispatchEvent(new CustomEvent("capsule-mp-peers",{detail:m}));
 if(m.type==="presence"&&joined)badge.textContent=nick+" · Online: "+m.online;
 if(m.type==="error"){status.textContent=m.error;current.close();}
 };
 current.onerror=()=>{status.textContent="Errore di connessione al server";};
 current.onclose=()=>{clearTimeout(timeout);if(joined){joined=false;window.dispatchEvent(new Event('capsule-mp-disconnect'));panel.hidden=false;panel.style.display="grid";badge.hidden=true;status.textContent="Disconnesso. Accedi nuovamente.";}else if(status.textContent==="Connessione...")status.textContent="Connessione chiusa";button.disabled=false;};
});
