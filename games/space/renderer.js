const canvas=document.querySelector('#map'),ctx=canvas.getContext('2d');
const $=s=>document.querySelector(s),tau=Math.PI*2;
let seed=741;const rand=()=>((seed=seed*16807%2147483647)/2147483647);
const stars=Array.from({length:650},()=>[rand(),rand(),rand(),rand()]);
const rocks=Array.from({length:420},()=>[rand()*tau,190+rand()*35,rand()]);
const bodies=[
['Helios','Stella',0,0,29,'#ffc56b','#ff7139'],
['Vulcan','Roccioso',76,2.7,9,'#e5a078','#713b45'],
['Eden','Terrestre',124,5.5,15,'#68e5c4','#174a77'],
['Nivalis','Ghiacciato',169,3.8,12,'#b4dfff','#486bba'],
['Atlas','Gigante gassoso',265,.5,25,'#d9b0e8','#76528c'],
['Umbra','Pianeta esterno',335,4.4,13,'#8198e9','#29335e'],
['Pioneer-01','Astronave',145+Math.random()*40,Math.random()*tau,10,'#66eaff','#174a77']
].map(([name,type,r,a,size,color,dark],i)=>({name,type,r,a,size,color,dark,i}));
let w,h,dpr,zoom=1,panX=0,panY=0,t=0,last=0,paused=false,network=false,selected=6,follow=false;
const scale=()=>Math.min(w/760,h/850)*zoom;
const position=b=>{if(b.i===6)return [ship.x,ship.y];const a=b.a+(b.i>0&&b.i<6?t*.000025*100/b.r:0);return [Math.cos(a)*b.r,Math.sin(a)*b.r]};
const ship={x:Math.cos(bodies[6].a)*bodies[6].r,y:Math.sin(bodies[6].a)*bodies[6].r,heading:0,target:null,docked:null,offsetX:0,offsetY:0};
const speed=65;
function navigate(i){select(i);if(i===6)return;paused=false;$('#pause').setAttribute('aria-pressed','false');ship.target=i;ship.docked=null;updateStatus()}
function updateFlight(dt){if(ship.docked!==null){const [x,y]=position(bodies[ship.docked]);ship.x=x+ship.offsetX;ship.y=y+ship.offsetY;return}if(ship.target===null)return;const b=bodies[ship.target],[x,y]=position(b),dx=x-ship.x,dy=y-ship.y,d=Math.hypot(dx,dy),gap=b.size+(b.i===4?30:18);if(d>0)ship.heading=Math.atan2(dy,dx)+Math.PI/2;const step=Math.min(speed*dt/1000,Math.max(0,d-gap));if(d>0){ship.x+=dx/d*step;ship.y+=dy/d*step}if(d<=gap+step){const a=d>0?Math.atan2(-dy,-dx):0;ship.offsetX=Math.cos(a)*gap;ship.offsetY=Math.sin(a)*gap;ship.x=x+ship.offsetX;ship.y=y+ship.offsetY;ship.docked=ship.target;ship.target=null;updateStatus()}}
function updateStatus(){const el=$('#flight');if(!el)return;let status='In attesa di ordini';if(ship.target!==null){const b=bodies[ship.target],[x,y]=position(b);status='In viaggio → '+b.name+' · ~'+Math.ceil(Math.max(0,Math.hypot(x-ship.x,y-ship.y)-b.size-(b.i===4?30:18))/speed)+' s'}else if(ship.docked!==null)status='Arrivata presso '+bodies[ship.docked].name;const next=(paused?'PAUSA · ':'')+status;if(el.textContent!==next)el.textContent=next}
function resize(){w=canvas.clientWidth;h=canvas.clientHeight;dpr=Math.min(devicePixelRatio||1,2);canvas.width=w*dpr;canvas.height=h*dpr}
new ResizeObserver(resize).observe(canvas);resize();
function glow(x,y,r,color){const g=ctx.createRadialGradient(x,y,0,x,y,r);g.addColorStop(0,color);g.addColorStop(1,'transparent');ctx.fillStyle=g;ctx.fillRect(x-r,y-r,r*2,r*2)}
function circle(x,y,r){ctx.beginPath();ctx.arc(x,y,r,0,tau)}
function render(now){const dt=Math.min(now-last,50);last=now;if(!paused){t+=dt;updateFlight(dt)}updateStatus();const s=scale();if(follow){const [x,y]=position(bodies[6]);panX=-x*s;panY=-y*s}
ctx.setTransform(dpr,0,0,dpr,0,0);ctx.fillStyle='#050914';ctx.fillRect(0,0,w,h);
glow(w*.25,h*.3,w*.65,'#24306b55');glow(w*.85,h*.7,w*.55,'#542c6750');glow(w*.55,h*.48,w*.35,'#0e62652b');
for(const [x,y,k,l] of stars){ctx.fillStyle='rgba(185,220,255,'+(.15+k*.7)+')';ctx.fillRect(((x*w+panX*l*.08)%w+w)%w,((y*h+panY*l*.08)%h+h)%h,k>.96?2:1,k>.96?2:1)}
ctx.save();ctx.translate(w/2+panX,h*.43+panY);ctx.scale(s,s);
ctx.lineWidth=.8/s;ctx.strokeStyle='#547c9a55';
for(const b of bodies.slice(1,6)){circle(0,0,b.r);ctx.stroke()}
for(const [a,r,k] of rocks){const ang=a+t*.000009;ctx.fillStyle=k>.9?'#b9a7a5aa':'#6d81916b';ctx.fillRect(Math.cos(ang)*r,Math.sin(ang)*r,1+k*2,1+k*2)}
if(network){const [x,y]=position(bodies[6]);for(const b of bodies.slice(1,6)){const [bx,by]=position(b);ctx.strokeStyle='#51e4ff88';ctx.setLineDash([5,7]);ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(bx,by);ctx.stroke();ctx.setLineDash([]);const f=(t*.0004+b.i*.17)%1;glow(x+(bx-x)*f,y+(by-y)*f,8,'#5eeaffbb')}}
if(ship.target!==null){const [x,y]=position(bodies[ship.target]);ctx.strokeStyle='#ffcf70';ctx.lineWidth=1.5/s;ctx.setLineDash([6/s,5/s]);ctx.beginPath();ctx.moveTo(ship.x,ship.y);ctx.lineTo(x,y);ctx.stroke();ctx.setLineDash([]);circle(x,y,bodies[ship.target].size+16/s);ctx.stroke()}
for(const b of bodies){const [x,y]=position(b);ctx.save();ctx.translate(x,y);
if(b.i===6){ctx.rotate(ship.heading);if(ship.target!==null&&!paused){glow(0,8,24,'#25cfff55');ctx.fillStyle='#5be9ff';ctx.beginPath();ctx.moveTo(-3,7);ctx.lineTo(0,19+Math.sin(t*.02)*4);ctx.lineTo(3,7);ctx.fill()}ctx.fillStyle='#d5efff';ctx.strokeStyle='#65dfff';ctx.beginPath();ctx.moveTo(0,-15);ctx.lineTo(11,10);ctx.lineTo(4,6);ctx.lineTo(0,9);ctx.lineTo(-4,6);ctx.lineTo(-11,10);ctx.closePath();ctx.fill();ctx.stroke();ctx.fillStyle='#164c75';ctx.fillRect(-2,-5,4,8);ctx.rotate(-ship.heading)}
else{glow(0,0,b.size*(b.i===0?3.5:1.7),b.color+'55');const g=ctx.createRadialGradient(-b.size*.35,-b.size*.4,1,0,0,b.size);g.addColorStop(0,b.color);g.addColorStop(.65,b.color);g.addColorStop(1,b.dark);circle(0,0,b.size);ctx.fillStyle=g;ctx.fill();ctx.save();ctx.clip();ctx.strokeStyle=b.dark+'55';ctx.lineWidth=b.size*.14;for(let j=-2;j<=2;j++){ctx.beginPath();ctx.ellipse(-b.size*.2,j*b.size*.34,b.size*1.3,b.size*.24,-.35,0,tau);ctx.stroke()}ctx.restore();if(b.i===4){ctx.strokeStyle='#d9b0e899';ctx.lineWidth=4;ctx.beginPath();ctx.ellipse(0,0,39,11,-.35,0,tau);ctx.stroke()}}
if(b.i===selected){ctx.strokeStyle='#78eaff';ctx.lineWidth=1/s;for(let j=0;j<4;j++){ctx.beginPath();ctx.arc(0,0,b.size+10/s,j*tau/4+.2,j*tau/4+1.25);ctx.stroke()}}
ctx.fillStyle=b.i===6?'#80efff':'#a9c5db';ctx.font=11/s+'px monospace';ctx.textAlign='center';ctx.fillText(b.name.toUpperCase(),0,b.size+17/s);ctx.restore()}
ctx.restore();$('#zoom').textContent='ZOOM '+Math.round(zoom*100)+'%';requestAnimationFrame(render)}
function select(i){selected=i;const b=bodies[i];$('#detail').replaceChildren();const small=document.createElement('small');small.textContent=b.type.toUpperCase()+' / 0'+i;const name=document.createElement('strong');name.textContent=b.name;const p=document.createElement('p');p.textContent=i===6?'Energia 100% · Integrità 100%':i===0?'Stella centrale · Stato stabile':'Orbita '+i+' · Non esplorato';const flight=document.createElement('p');flight.id='flight';flight.style.color='#ffcf70';$('#detail').append(small,name,p,flight);updateStatus()}
for(const b of bodies){const button=document.createElement('button');button.textContent=b.name;button.onclick=()=>navigate(b.i);$('#catalog').append(button)}
function changeZoom(f){zoom=Math.max(.65,Math.min(5,zoom*f))}
$('#in').onclick=()=>changeZoom(1.25);$('#out').onclick=()=>changeZoom(.8);
$('#home').onclick=()=>{follow=false;zoom=1;panX=panY=0};
$('#ship').onclick=()=>{select(6);follow=true;zoom=2};
$('#network').onclick=e=>{network=!network;e.currentTarget.setAttribute('aria-pressed',network)};
$('#pause').onclick=e=>{paused=!paused;e.currentTarget.setAttribute('aria-pressed',paused)};
let drag=null;canvas.addEventListener('pointerdown',e=>{if(drag)return;drag={id:e.pointerId,x:e.clientX,y:e.clientY,px:panX,py:panY,m:false};canvas.setPointerCapture(e.pointerId)});
canvas.addEventListener('pointermove',e=>{if(!drag||drag.id!==e.pointerId)return;const dx=e.clientX-drag.x,dy=e.clientY-drag.y;if(Math.hypot(dx,dy)>(e.pointerType==='touch'?14:5))drag.m=true;if(drag.m){follow=false;panX=drag.px+dx;panY=drag.py+dy}});
canvas.addEventListener('pointerup',e=>{if(!drag||drag.id!==e.pointerId)return;if(!drag.m){const rect=canvas.getBoundingClientRect(),s=scale();let best=Infinity,idx=-1;for(const b of bodies){const [x,y]=position(b),d=Math.hypot(e.clientX-rect.left-w/2-panX-x*s,e.clientY-rect.top-h*.43-panY-y*s);if(d<Math.max(28,b.size*s+12)&&d<best){best=d;idx=b.i}}if(idx>=0)navigate(idx)}drag=null});
canvas.addEventListener('pointercancel',()=>drag=null);canvas.addEventListener('wheel',e=>{e.preventDefault();changeZoom(e.deltaY<0?1.12:1/1.12)},{passive:false});
const picker=document.createElement('select');picker.id='destination';picker.setAttribute('aria-label','Destinazione');const placeholder=new Option('Viaggia verso…','');picker.add(placeholder);for(const b of bodies.slice(0,6))picker.add(new Option(b.name,String(b.i)));picker.onchange=()=>{if(picker.value!=='')navigate(Number(picker.value));picker.value=''};document.querySelector('nav').before(picker);select(6);requestAnimationFrame(render);
