'use strict';
const $=id=>document.getElementById(id), field=$('field'), ctx=field.getContext('2d');
const clamp=(value,min=0,max=1)=>Math.max(min,Math.min(value,max));
const fmt=x=>x>=1e6?x.toExponential(2).replace('+',''):x>=10000?(x/1000).toFixed(1)+'k':Number(x.toFixed(1)).toLocaleString('en-US');
const worlds=[['Sunspire Vale','meadow'],['Moonbell Grove','night'],['Frostfall Pass','snow']];
const names=['Dewdrop','Sporecap','Brambleboar','Nightwing','Shardback','Cinder King'];
const species=s=>s%10===0?5:[0,1,2,3,4,2,0,3,1][(s-1)%10];
const fresh=()=>({s:1,h:30,g:0,b:0,e:0,p:0,q:0,c:0,f:false,a:false});
let r=fresh(), prefs={map:0,quiet:false,lite:matchMedia('(prefers-reduced-motion: reduce)').matches,numbers:true};
try {
 const old=window.self===window.top&&JSON.parse(localStorage.ember1||'null');
 if(old&&old.s>0&&old.h>0) Object.assign(r,old);
 if(window.self===window.top)Object.assign(prefs,JSON.parse(localStorage.emberView||'{}'));
} catch {}
let storageOK=true;
function save(){
 if(window.self!==window.top)return;
 try{localStorage.ember1=JSON.stringify(r);localStorage.emberView=JSON.stringify(prefs)}
 catch{if(storageOK)notify('Device storage unavailable');storageOK=false}
}
const boss=()=>r.s%10===0, maxHP=()=>30*1.12**(r.s-1)*(boss()?5:1);
const damage=(blade=r.b)=>6*1.18**blade*1.35**Math.floor(blade/10)*(1+.25*r.e)*1.22**r.p;
const cost=()=>Math.ceil(12*1.22**r.b), points=()=>Math.floor((r.s-1)/10)-r.p-r.q;
const reward=()=>Math.floor(((r.s-1)/30)**1.5);
let paused=false, panel='', now=0, lastHit=-10, lastKill=-10, sinceAuto=0, acc=0, special=false, ready=false, toastTimer;
let particles=[], labels=[], departed=null, audio;
const worldArt=worlds.map(()=>new Image()), actors=new Image(), items=new Image();
const artXY=n=>(n%4*100/3)+'% '+(Math.floor(n/4)*100/3)+'%';
const icon=n=>'<i class="ico" style="background-position:'+artXY(n)+'"></i>';
document.querySelectorAll('[data-art]').forEach(el=>el.style.backgroundPosition=artXY(+el.dataset.art));
function notify(msg){
 $('tip').hidden=true; $('toast').textContent=msg;
 clearTimeout(toastTimer);toastTimer=setTimeout(()=>$('toast').textContent='',1600)
}
function sound(freq,len=.1,kind='sine',volume=.034,end=freq){
 if(!audio||prefs.quiet||audio.state!=='running')return;
 const t=audio.currentTime,o=audio.createOscillator(),v=audio.createGain();
 o.frequency.value=freq;o.frequency.exponentialRampToValueAtTime(end,t+len);o.type=kind;
 v.gain.setValueAtTime(volume,t);v.gain.exponentialRampToValueAtTime(.0001,t+len);
 o.connect(v).connect(audio.destination);o.start();o.stop(t+len);
}
function startSound(){
 if(!prefs.quiet&&window.AudioContext){
  try {audio??=new AudioContext(); if(audio.state==='suspended')audio.resume()}catch{}
 }
}
document.addEventListener('pointerdown',startSound);
function buy(auto=false){
 if(r.g>=cost()&&Number.isFinite(cost())){
  r.g-=cost();r.b++;
  if(!auto){sound(520,.19,'sine',.09,1040);notify('Blade +1   ·   '+fmt(damage())+' DPS')}
  return true
 }
 if(!auto)notify('Need '+fmt(cost()-r.g)+' more gold');return false
}
function hit(amount,mode,visual=true,shown=amount){
 r.h-=amount;
 if(visual){
  lastHit=now;special=mode==='flare';
  if(mode!=='auto')sound(special?680:370,.16,'triangle',.07,68);
  burst(shown,special);
 }
 if(r.h>0)return;
 pending=0;sinceAuto=0;
 const loot=Math.ceil(6*1.095**(r.s-1)*(boss()?4:1)*1.32**r.q);
 if(visual){
  lastKill=now;departed=species(r.s);coins(loot);sound(820,.18,'sine',.05,1410);
  if(boss())notify('Boss defeated!   +1 skill point')
 }
 r.g+=loot;r.s++;r.h=maxHP();
 if(r.f)while(buy(true)){}
}
function flare(visual=true){
 if(r.c<100)return notify('Flare ready in '+((100-r.c)/10).toFixed(1)+'s');
 r.c=0;hit(8*damage(),'flare',visual)
}
let pending=0;
function tick(visible){
 r.c=Math.min(100,r.c+1);
 const freeFlare=r.a&&boss()&&r.c===100;
 if(freeFlare)flare(visible);
 const n=damage()*.1;
 pending+=n;
 // Apply each tick immediately. Combine the hit visuals into sword swings.
 sinceAuto++;
 const swing=sinceAuto>=5||r.h<=n;
 hit(n,'auto',visible&&swing&&!freeFlare,pending);
 if(swing){pending=0;sinceAuto=0}
}
function reset(){
 const gain=reward();
 if(!gain)return notify('Defeat the stage 30 boss first');
 if(confirm('Rekindle for '+gain+' embers? This restarts your zone, blade, gold and skills.')){
  r={...fresh(),e:r.e+gain,a:r.a,f:r.f};particles=[];labels=[];lastKill=-10;sinceAuto=0;closeMenu();notify('Rekindled!   +'+gain+' embers')
 }
}
const controls=[
 ['Strike','Slash the nearest enemy for 45% of your DPS.',8,'#60f5ff','#2170d0','strike'],
 ['Flare','Spend 100 charge for an 8× blast.',9,'#ffda46','#d73d14','flare'],
 ['Auto forge','Automatically buy blade levels with gold.',10,'#fcbb59','#9b4723','auto'],
 ['Storm seal','Automatically cast Flare on bosses.',11,'#ec9dff','#6528c4','storm'],
 ['Talents','Spend skill points from defeated bosses.',12,'#ff9685','#b12142','talents'],
 ['Rekindle','Convert a run into permanent embers.',14,'#ffdf6e','#af3f20','rebirth']
];
const tabs=[['gear','Equipment',1],['talents','Talents',2],['rules','Automation',11],['map','World map',15]];
const idTitle=Object.fromEntries([...tabs.map(a=>a.slice(0,2)),['settings','Settings'],['rebirth','Rekindle']]);
$('keys').innerHTML=controls.map(([name,info,i,c,d,a],n)=>'<button type="button" class="key" aria-label="'+name+'" data-action="'+a+'" style="--color:'+c+';--dark:'+d+'"><kbd>'+(n+1)+'</kbd>'+icon(i)+'<span class="shade"><b></b></span><span class="mini" hidden>ON</span></button>').join('');
$('tabs').innerHTML=tabs.map(([a,name,i])=>'<button aria-label="'+name+'" data-action="'+a+'">'+icon(i)+'<b class="mini" hidden></b></button>').join('');
$('steps').innerHTML='<i></i>'.repeat(9);
const keys=[...$('keys').children], rails=[...$('tabs').children];
const row=(i,t,s,action='')=>'<div class="row">'+icon(i)+'<div>'+t+'<small>'+s+'</small></div>'+action+'</div>';
const button=(a,t,dim=false,full=false)=>'<button data-action="'+a+'" class="'+(dim?'dim ':'')+(full?'full':'')+'">'+t+'</button>';
const toggle=(a,val)=>button(a,val?'On':'Off',!val);
function renderMenu(){
 if(!panel)return;
 let page='';
 switch(panel){
 case 'gear':
  page=row(0,'Skyfang  ·  Lv. '+r.b,fmt(damage())+' DPS')+
   '<p>Next level   ·   '+fmt(damage(r.b+1))+' DPS</p>'+button('buy','Upgrade   ·   '+fmt(cost())+' gold',r.g<cost(),true)+
   row(4,'Purse',fmt(r.g)+' gold')+row(10,'Auto forge','Buy levels when affordable',toggle('auto',r.f))+
   '<p>Every tenth level adds a 35% damage bonus.</p>';break;
 case 'talents':
  page='<p>'+points()+' points available. Each boss drops one point.</p>'+
   row(12,'Force  ·  '+r.p,'+22% damage',button('force','+1',!points()))+
   row(13,'Bounty  ·  '+r.q,'+32% gold',button('bounty','+1',!points()))+
   row(7,'Next point','Defeat the stage '+Math.ceil(r.s/10)*10+' boss');break;
 case 'rules':
  page=row(10,'Auto forge','Buy blade levels',toggle('auto',r.f))+row(11,'Storm seal','Use Flare on bosses',toggle('storm',r.a))+
   '<p>Both rules work while you fight and stay on after rekindling.</p>';break;
 case 'settings':
  page=row(3,'Sound','Combat effects',toggle('sound',!prefs.quiet))+row(6,'Reduced motion','Limit movement and sparks',toggle('lite',prefs.lite))+
   row(8,'Hit numbers','Show damage',toggle('numbers',prefs.numbers))+
   '<p>Tap anywhere on the trail to strike. Use 1–6 for abilities and Space to pause.</p><p>'+(storageOK?'Autosaves on this device.':'Saving unavailable.')+'</p>';break;
 case 'map':
  page=worlds.map(([name,img],i)=>'<button class="map banner '+(i===prefs.map?'selected':'')+'" data-action="map'+i+'" style="background-image:url(art/'+img+'.webp)">'+name+(i===prefs.map?'  ✓':'')+'</button>').join('')+
   '<p>Change scenery without resetting the fight.</p>';break;
 case 'rebirth':
  page=row(5,fmt(r.e)+' embers','+'+fmt(25*r.e)+'% permanent damage')+'<p>Trade this run for embers. Your blade, gold, stage and skills reset.</p>'+
   button('reset',reward()?'Rekindle   ·   +'+reward()+' embers':'Unlock at stage 30',!reward(),true);break;
 }
 if($('page').dataset.page!==page){$('page').dataset.page=page;$('page').innerHTML=page}
}
function closeMenu(){panel='';$('drawer').hidden=true;rails.forEach(b=>b.classList.remove('chosen'))}
function openMenu(a){
 if(a===panel){closeMenu();return}
 panel=a;$('drawer').hidden=false;$('panelTitle').textContent=idTitle[a];
 rails.forEach(b=>b.classList.toggle('chosen',b.dataset.action===a));
 renderMenu();$('page').scrollTop=0
}
function action(a){
 if(!ready)return;
 $('tip').hidden=true;
 if(a==='pause'){
  paused=!paused;$('resume').hidden=!paused;$('pause').setAttribute('aria-label',paused?'Resume':'Pause');save();return
 }
 if(paused)return;
 if(idTitle[a]){sound(435,.1,'sine',.04,610);openMenu(a);return}
 switch(a){
  case 'strike':hit(.45*damage(),'click');break;
  case 'flare':flare();break;
  case 'buy':buy();break;
  case 'force':case 'bounty':
   if(points()>0){r[a==='force'?'p':'q']++;sound(500,.2,'triangle',.06,1250)}
   else notify('Defeat a boss to earn a point');break;
  case 'auto':r.f=!r.f;if(r.f)while(buy(true)){}notify('Auto forge '+(r.f?'on':'off'));break;
  case 'storm':r.a=!r.a;notify('Storm seal '+(r.a?'on':'off'));break;
  case 'reset':reset();break;
  case 'sound':prefs.quiet=!prefs.quiet;startSound();sound(640);break;
  case 'lite':case 'numbers':prefs[a]=!prefs[a];break;
  default:if(/^map[0-2]$/.test(a)){prefs.map=Number(a[3]);closeMenu();sound(410,.28,'sine',.06,950)}
 }
 update();save()
}
function hover(btn,title,info){
 const hide=()=>$('tip').hidden=true;
 btn.addEventListener('pointerenter',e=>{
  if(e.pointerType!=='mouse'||$('toast').textContent||panel)return;
  $('tip').innerHTML='<b>'+title+'</b>'+(typeof info==='function'?info():info);
  $('tip').hidden=false
 });
 btn.addEventListener('pointerleave',hide)
}
keys.forEach((b,i)=>hover(b,...controls[i].slice(0,2)));
rails.forEach((b,i)=>hover(b,tabs[i][1],''));
hover($('forge'),'Upgrade blade',()=>fmt(cost())+' gold → '+fmt(damage(r.b+1))+' DPS');
hover($('mana'),'Flare','Refills in 10 seconds.');
document.addEventListener('click',e=>{let b=e.target.closest('[data-action]');if(b)action(b.dataset.action)});
for(const [id,a] of Object.entries({forge:'buy',mana:'flare',options:'settings',pause:'pause',resume:'pause'}))$(id).onclick=()=>action(a);
$('close').onclick=closeMenu;
field.onpointerdown=e=>{if(e.button===0){if(panel)closeMenu();else action('strike')}};
document.addEventListener('keydown',e=>{
 if(e.repeat)return;
 if(e.code==='Escape')return panel?closeMenu():action('pause');
 if(e.code==='Space'){e.preventDefault();action('pause')}
 if(e.key==='Enter'&&e.target===field)action('strike');
 if(!e.ctrlKey&&!e.metaKey&&/^[1-6]$/.test(e.key))action(controls[Number(e.key)-1][5])
});
window.addEventListener('pagehide',save);
document.addEventListener('visibilitychange',()=>{if(document.hidden)save()});
function txt(id,value){const el=$(id);if(el.textContent!==String(value))el.textContent=value}
function update(){
 txt('gold',fmt(r.g));txt('dps',fmt(damage())+' DPS');txt('rubies',fmt(r.e));
 txt('place',worlds[prefs.map][0]);txt('zone','Zone '+Math.ceil(r.s/10));
 txt('mob',names[species(r.s)]);txt('hp',fmt(Math.ceil(r.h))+' / '+fmt(Math.ceil(maxHP())));txt('number',r.s);
 $('target').classList.toggle('boss',boss());
 $('hpFill').style.width=(100*r.h/maxHP())+'%';
 $('trailFill').style.width=(10*((r.s-1)%10+1-r.h/maxHP()))+'%';
 [...$('steps').children].forEach((e,i)=>e.classList.toggle('done',i<(r.s-1)%10));
 const skill=rails[1].querySelector('.mini');skill.hidden=points()<1;skill.textContent=points();
 const forge=$('forge'),mana=$('mana');
 forge.querySelector('b').textContent='Lv. '+r.b;forge.querySelector('span').textContent=fmt(cost())+' G';
 forge.style.setProperty('--liquid',clamp(r.g/cost())*100+'%');forge.classList.toggle('ready',r.g>=cost());
 mana.querySelector('b').textContent=r.c+'/100';mana.style.setProperty('--liquid',r.c+'%');mana.classList.toggle('ready',r.c===100);
 keys[1].style.setProperty('--cd',(100-r.c)+'%');keys[1].querySelector('.shade b').textContent=r.c<100?Math.ceil((100-r.c)/10):'';
 keys.forEach((key,i)=>{
  const on=[false,r.c===100,r.f,r.a,points()>0,reward()>0][i];
  key.classList.toggle('active',on);key.querySelector('.mini').hidden=!(on&&(i===2||i===3))
 });
 renderMenu()
}

// Sprite rectangles in the original 1254px atlas. The bat and golem share a corner.
const atlas=[
 [11,15,391,363],[428,17,348,352],[792,69,462,294],
 [16,460,356,324],[408,438,380,347],[816,442,438,345],
 [0,875,389,318],[325,838,436,384],[774,824,480,415]
];
const heights=[.166,.174,.168,.155,.207,.249];
let needsPaint=true,W=0,H=0,U=0,X=0,Y=0,heroX=0,heroY=0,foeHeight=0,gutter=0;
const rand=(a,b)=>a+(b-a)*Math.random();
const pollen=Array.from({length:48},()=>[Math.random(),Math.random(),rand(.45,1),rand(0,6.28)]);
function resize(){
 needsPaint=true; W=field.clientWidth;H=field.clientHeight;
 const res=Math.min(devicePixelRatio||1,2,2200/Math.max(W,H));
 field.width=Math.round(W*res);field.height=Math.round(H*res);ctx.setTransform(res,0,0,res,0,0);
 U=Math.min(H,W*1.21);
}
new ResizeObserver(resize).observe(field);resize();
function burst(amount,fire){
 if(prefs.numbers)labels.push({x:X+foeHeight*.42,y:Y-foeHeight*.54,born:now,amount:fmt(amount),fire,dir:rand(.3,.7)});
 if(prefs.lite)return;
 for(let i=0;i<(fire?32:10);i++){
  const angle=rand(0,Math.PI*2),v=rand(.08,fire?.65:.30);
  particles.push({x:X-foeHeight*.36,y:Y-foeHeight*.4,born:now,vx:v*Math.cos(angle),vy:v*Math.sin(angle),duration:rand(.18,.39),fire})
 }
}
function coins(amount){
 labels.push({x:X-foeHeight*.3,y:Y-foeHeight*.8,born:now,amount:'+'+fmt(amount)+' G',gold:true,dir:-.5});
 if(prefs.lite)return;
 for(let i=0;i<9;i++)particles.push({coin:true,x:X,y:Y-foeHeight*.3,born:now+i*.021,vx:rand(-.17,.17),vy:rand(-.4,-.1),duration:rand(.65,.86)})
}
function shadow(x,y,size){
 ctx.save();ctx.translate(x,y);ctx.scale(1,.22);
 const g=ctx.createRadialGradient(0,0,0,0,0,size);
 g.addColorStop(0,'#30182dac');g.addColorStop(.68,'#37223868');g.addColorStop(1,'#321e3500');
 ctx.fillStyle=g;ctx.fillRect(-size,-size,size*2,size*2);ctx.restore()
}
function sprite(idx,x,y,h,angle=0){
 const [sx,sy,sw,sh]=atlas[idx], ratio=h/sh;
 ctx.save();ctx.translate(x,y);ctx.rotate(angle);ctx.scale(ratio,ratio);ctx.translate(-sw/2,-sh);
 if(idx===6||idx===7){
  ctx.beginPath();
  const line=idx===6?[[0,0],[sw,0],[sw,137],[309,153],[309,sh],[0,sh]]:
    [[0,0],[sw,0],[sw,sh],[0,sh],[0,190],[47,180],[47,96],[80,60],[80,0]];
  line.forEach(([a,b])=>ctx.lineTo(a,b));ctx.closePath();ctx.clip()
 }
 ctx.drawImage(actors,sx,sy,sw,sh,0,0,sw,sh);ctx.restore()
}
function environment(travel){
 const cur=worldArt[prefs.map],img=cur.complete&&cur.naturalWidth?cur:worldArt[0];
 const motion=prefs.lite?0:1;
 const ratio=W/H<.85?1.39:1.777;
 const bh=Math.max(H,W/ratio)*(1.056+.036*motion*(1-Math.cos(now*.48)));
 const bw=bh*ratio;
 const offset=motion*bw*(.009*Math.sin(now*.44)-travel*.048);
 const slope=.635/ratio;
 const dx=clamp((W-bw)/2+offset+gutter*.25,W-bw,0);
 const dy=clamp((H-bh)/2-(dx-(W-bw)/2)*slope,H-bh,0);
 ctx.drawImage(img,dx,dy,bw,bh);
 if(!prefs.lite){
  const snow=prefs.map===2;
  for(const [x,y,size,a] of pollen){
   const px=((x+now*.009*size)%1)*W+9*Math.sin(now+a);
   const py=((y+now*(snow?.14:-.03)*size+100000)%1)*H;
   ctx.globalAlpha=.68+.28*Math.sin(a+now*2);
   ctx.fillStyle=prefs.map===1?'#97fff6':snow?'#fff':'#fff8a3';
   ctx.beginPath();ctx.arc(px,py,size*U*.004,0,Math.PI*2);ctx.fill()
  }
  ctx.globalAlpha=1
 }
 // Keep feet on the painted diagonal even when the camera crops the scene.
 return x=>dy+.50*bh+(dx+bw/2-x)*slope+Math.min(.052*bh,.065*H)
}
function drawEnemy(type,x,y,h,impact,alpha=1){
 ctx.save();ctx.globalAlpha=alpha;
 shadow(x,y,h*.65);
 const phase=now*3.7+type, bat=type===3;
 const lift=prefs.lite?0:bat?h*(.22+.09*Math.sin(phase)):h*.035*(1+Math.sin(phase));
 sprite(3+type,x+impact*h*.086,y-lift-impact*h*.07,h,(prefs.lite?0:Math.cos(phase)*.027)+impact*.14);
 ctx.restore()
}
function slash(t,x,y,fire){
 if(t<0||t>1||prefs.lite)return;
 ctx.save();ctx.translate(x,y);ctx.rotate(-.6+t*1.5);ctx.globalAlpha=(1-t)**.65;
 ctx.scale(U,U);
 for(let i=0;i<3;i++){
  ctx.fillStyle=(fire?['#eb3b05','#ffac12','#fff7ab']:['#1485db','#39faff','#fff'])[i];
  ctx.beginPath();ctx.moveTo(-.05,-.126);
  ctx.quadraticCurveTo(.15-i*.015,-.045,-.018,.1);
  ctx.quadraticCurveTo(.074,-.044,-.05,-.126);ctx.fill()
 }
 ctx.restore()
}
function effects(){
 particles=particles.filter(p=>now-p.born<p.duration);
 for(const p of particles){
  if(p.born>now)continue;
  const t=(now-p.born)/p.duration;
  ctx.save();
  if(p.coin){
   const k=clamp((t-.4)/.6)**2,size=.045*U;
   const x=(p.x+p.vx*t*U)*(1-k)+k*32,y=(p.y+(p.vy*t+.21*t*t)*U)*(1-k)+k*32;
   ctx.translate(x,y);ctx.scale(.4+.6*Math.abs(Math.cos(t*12)),1);ctx.drawImage(items,0,192,192,192,-size/2,-size/2,size,size)
  }else{
   const x=p.x+p.vx*t*U,y=p.y+(p.vy*t+.11*t*t)*U;
   ctx.translate(x,y);ctx.rotate(Math.atan2(p.vy,p.vx));ctx.globalAlpha=1-t;
   ctx.fillStyle=p.fire?'#ffd034':'#ffffec';ctx.beginPath();ctx.ellipse(0,0,(1-t)*.022*U,.004*U,0,0,Math.PI*2);ctx.fill()
  }
  ctx.restore()
 }
 labels=labels.filter(p=>now-p.born<.78);
 for(const p of labels){
  const t=(now-p.born)/.78,scale=prefs.lite?1:1+.27*Math.sin(Math.min(1,t*4)*Math.PI);
  const size=Math.max(18,U*(p.fire?.071:p.gold?.039:.052))*scale;
  ctx.save();ctx.translate(p.x+U*(prefs.lite?0:p.dir*t*.22),p.y-U*(prefs.lite?0:t*.118));
  ctx.rotate(p.gold?-.08:-.13);ctx.globalAlpha=clamp((1-t)*3);
  ctx.textAlign='center';ctx.lineJoin='round';ctx.font='700 '+size+'px Quest,sans-serif';ctx.lineWidth=size*.18;
  ctx.strokeStyle=p.fire?'#991d33':'#452037';ctx.strokeText(p.amount,0,size*.055);
  ctx.lineWidth=size*.11;ctx.strokeText(p.amount,0,0);
  ctx.fillStyle=p.gold?'#ffdf32':p.fire?'#fff274':'#fff';ctx.fillText(p.amount,0,0);ctx.restore()
 }
}
function render(dt){
 const drawerRight=panel&&W>H?$('drawer').getBoundingClientRect().right:0;
 const goal=drawerRight?Math.max(0,drawerRight-W*.17):0;
 gutter+=(goal-gutter)*(prefs.lite?1:Math.min(1,dt*12));
 const age=now-lastHit,death=now-lastKill;
 const travel=prefs.lite?0:clamp(death/.43);
 const running=death<.43&&!prefs.lite;
 const moving=running?(1-travel)**2:0;
 const road=environment(prefs.lite?0:Math.sin(Math.PI*clamp(death/.85))*.48);
 const span=W-gutter;
 const center=gutter+span*.49, sep=Math.min(.26*span,.147*U);
 heroX=center-sep*1.09;X=center+sep*.88;
 heroY=road(heroX);Y=road(X);
 const step=Math.min(.328*span,.36*U);
 const impact=prefs.lite?0:clamp(1-age/.20);
 for(let i=3;i>=0;i--){
  const type=species(r.s+i),x=X+(i+moving)*step,h=heights[type]*U*(i===0?1:.84);
  if(x-h>W)continue;
  drawEnemy(type,x,road(x),h,i===0?impact:0,i===0?1:.95)
 }
 foeHeight=U*heights[species(r.s)];
 if(death<.24&&departed!==null&&!prefs.lite){
  const t=death/.24;ctx.save();ctx.globalAlpha=1-t;
  sprite(3+departed,X+t*.11*U,Y-.09*U*Math.sin(t*Math.PI),heights[departed]*U,.8*t);ctx.restore()
 }
 const heroHeight=.201*U;
 let pose=0,advance=0,jump=0;
 if(!prefs.lite){
  if(age<.145){pose=2;advance=sep*.53*(1-.36*age/.145)}
  else if(age<.255){pose=1;advance=sep*.22*(1-(age-.145)/.11);jump=.019*U*Math.sin(Math.PI*(age-.145)/.11)}
  else if(running){pose=1;jump=Math.abs(Math.sin(6.28*travel))*.027*U}
  else if(sinceAuto===4&&acc>20){pose=1;jump=.012*U}
  else jump=(1+Math.sin(now*4))*.0025*U
 }
 const px=heroX+advance,py=road(px);
 shadow(px,py,heroHeight*.59);
 sprite(pose,px,py-jump,heroHeight*(pose===2?.83:1));
 slash(age/.25,X-foeHeight*.38,Y-foeHeight*.4,special);
 effects();
 const tag=$('target');
 tag.style.left=clamp(X,gutter+tag.offsetWidth/2+8,W-tag.offsetWidth/2-8)+'px';
 tag.style.top=Math.max((W<=H?.235:.16)*H,Y-foeHeight*(species(r.s)===3?1.42:1.15)-.012*H)+'px';
 tag.style.opacity=running?clamp((travel-.15)*2.5):1
}
let last=0;
function frame(time){
 const delta=last===0?0:Math.max(0,time-last);last=time;
 if(paused&&field.width&&needsPaint){render(0);needsPaint=false}
 if(!paused){
  const dt=Math.min(.06,delta/1000);now+=dt;acc+=Math.min(delta,3600000);
  if(acc>=100){
   while(acc>=100){acc-=100;tick(acc<100)}
   update()
  }
  render(dt)
 }
 requestAnimationFrame(frame)
}
function loadImage(img,path){
 return new Promise((resolve,reject)=>{img.onload=resolve;img.onerror=reject;img.src='art/'+path+'.webp'})
}
Promise.all([loadImage(worldArt[0],'meadow'),loadImage(actors,'cast'),loadImage(items,'items')]).then(()=>{
 ready=true;$('loading').hidden=true;update();requestAnimationFrame(frame);setInterval(save,5000);
 worlds.slice(1).forEach(([,key],i)=>loadImage(worldArt[i+1],key).catch(()=>notify('Could not load '+worlds[i+1][0])))
}).catch(()=>{$('loading').innerHTML='<button onclick="location.reload()">Reload artwork</button>'});
