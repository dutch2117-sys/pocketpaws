'use strict';
const $=id=>document.getElementById(id), clamp=(v,l=0,h=100)=>Math.max(l,Math.min(h,v));
const KEY='pocketpaws-v01'; // Keep the existing save key so v0.1 profiles migrate.
const defs=[['hunger','🍖','Hunger',90,'#f1b86e'],['thirst','💧','Thirst',75,'#75c8fa'],['happy','❤️','Happiness',60,'#f696ad'],['clean','🫧','Cleanliness',120,'#8adbc8'],['energy','⚡','Energy',120,'#f7d96f'],['health','🩺','Health',0,'#94d288']];
const newStats=()=>({hunger:72,thirst:75,happy:78,clean:72,energy:85,health:100});
const illnessDelay=()=>1500+Math.floor(Math.random()*1200);
const petRecord=(species,name,old={})=>({id:typeof old.id==='string'&&/^[a-z0-9-]{1,48}$/i.test(old.id)?old.id:Date.now().toString(36)+'-'+Math.random().toString(36).slice(2,8),species,name:String(name||typeOf(species).baby).slice(0,18),breed:typeOf(species).breeds.some(b=>b[0]===old.breed)?old.breed:typeOf(species).breeds[0][0],trait:traits.includes(old.trait)?old.trait:traits[Math.floor(Math.random()*traits.length)],friend:Math.max(0,Number(old.friend)||0),seconds:Math.max(0,Number(old.seconds)||0),stats:Object.fromEntries(Object.entries({...newStats(),...old.stats}).filter(([k])=>k in newStats()).map(([k,v])=>[k,clamp(Number(v)||0)])),sick:old.sick||null,nextIllness:old.nextIllness??((old.seconds||0)+illnessDelay()),outfit:{head:null,collar:null,body:null,...old.outfit},jersey:{color:'#178e9b',number:12,...old.jersey},tricks:Array.isArray(old.tricks)?old.tricks:[]});
const newProfile=i=>({name:'Player '+(i+1),icon:'🐾',coins:200,xp:0,music:true,effects:true,musicVolume:24,effectVolume:45,math:'auto',attempts:[],level:1,count:'auto',countLevel:1,countAttempts:[],pets:[],activePet:null,owned:['cottage','neighborhood'],home:'cottage',park:'neighborhood',decor:{},walks:0,discoveries:[],gameWins:{},achievements:[],legacyFreeSecond:false});
function migrate(old,i){
  const v={...newProfile(i),...old};
  if(Array.isArray(old?.pets)){v.pets=old.pets.filter(x=>x&&PET_TYPES.some(t=>t.id===x.species)).map(x=>petRecord(x.species,x.name,x));}
  else if(old&&(old.seconds>0||old.friend>0||(old.pet&&old.pet!=='Sunny')||old.coins!==200)){v.pets=[petRecord('dog',old.pet||'Sunny',old)];v.activePet=v.pets[0].id;}
  else v.pets=[];
  if(!v.pets.some(x=>x.id===v.activePet))v.activePet=v.pets[0]?.id||null;
  v.name=String(v.name||'Player '+(i+1)).slice(0,18);v.icon=['🐾','🐶','🐱','🦄','🌈','🏈','⭐','🚀'].includes(v.icon)?v.icon:'🐾';v.achievements=Array.isArray(v.achievements)?v.achievements:[];v.coins=Math.max(0,Math.floor(Number(v.coins)||0));v.level=[1,2,3,4].includes(v.level)?v.level:1;v.countLevel=v.countLevel===2?2:1;v.musicVolume=clamp(Number(v.musicVolume)||0);v.effectVolume=clamp(Number(v.effectVolume)||0);v.xp=old?.xp==null?v.pets.reduce((n,x)=>n+x.friend*4+Math.floor(x.seconds/30),0):Math.max(0,Number(old.xp)||0);
  v.owned=Array.from(new Set(['cottage','neighborhood',...(Array.isArray(v.owned)?v.owned.filter(x=>itemBy(x)):[])]));if(!v.owned.includes(v.home)||!HOMES.some(x=>x.id===v.home))v.home='cottage';if(!v.owned.includes(v.park)||!PARKS.some(x=>x.id===v.park))v.park='neighborhood';
  v.decor=v.decor&&typeof v.decor==='object'?v.decor:{};v.discoveries=Array.isArray(v.discoveries)?v.discoveries:[];v.gameWins=v.gameWins&&typeof v.gameWins==='object'?v.gameWins:{};v.attempts=Array.isArray(v.attempts)?v.attempts:[];v.countAttempts=Array.isArray(v.countAttempts)?v.countAttempts:[];
  if(old?.xp==null&&v.pets.length===1)v.legacyFreeSecond=true;
  // Remove stale legacy pet fields; all care state now lives in the pet record.
  for(const k of ['pet','species','friend','seconds','stats','sick','nextIllness'])delete v[k];
  return v;
}
let stored;try{stored=JSON.parse(localStorage.getItem(KEY))}catch{}
let profiles=Array.from({length:3},(_,i)=>migrate(stored?.profiles?.[i],i)),current=clamp(stored?.current||0,0,2);
const p=()=>profiles[current],a=()=>p().pets.find(x=>x.id===p().activePet),noun=()=>typeOf(a()?.species).baby.toLowerCase(),playerLevel=()=>levelFor(p().xp);
let sceneLocation='home',manualDir=null; const inPark=()=>sceneLocation==='park';
function award(coins=0,xp=0){const prev=playerLevel();p().coins=Math.max(0,p().coins+coins);p().xp=Math.max(0,p().xp+xp);if(typeof checkAchievements==='function')checkAchievements();const next=playerLevel();if(next>prev){p().coins+=50*(next-prev);if(a())say('Level '+next+'! +'+(50*(next-prev))+' 🪙');}render();save();}

function save(){try{localStorage.setItem(KEY,JSON.stringify({schema:3,profiles,current}))}catch{}}
let mode=null,scrubs=0,bathStage=0,sleeping=false,bubbleTimer,actionTimer,dialog=null,question=null,lastScrub=0,chosen='dog',lastActivity=Date.now(),busy=false,actionId=0,vetStep=0;
const canvas=$('sprite'),ctx=canvas.getContext('2d',{alpha:true});ctx.imageSmoothingEnabled=false;
let sheets={},pos={x:53,y:76},facing=1,pose='sit',motion=null,frame=0,lastTime=0,gait=0,lastDraw='',idleStart=Date.now();
const specs={dogIdle:['assets/puppy.png',1,1],dogWalk:['assets/dog-walk.webp',4,2],dogPoses:['assets/dog-poses.webp',2,2],cat:['assets/cat-poses.webp',4,2],breeds:['assets/breeds.webp',4,4],species:['assets/species.webp',4,4],items:['assets/items.webp',4,4],adults:['assets/adults.webp',3,2]};
function preload(key,[src,cols,rows]){
 const img=new Image();img.onload=()=>{sheets[key]={img,cols,rows,bounds:scan(img,cols,rows)};lastDraw='';if(typeof refreshArt==='function')refreshArt();};img.onerror=()=>{console.warn('Sprite unavailable:',src);lastDraw=''};img.src=src;
}
function scan(img,cols,rows){
 // Decode the atlas as separate sprites. Transparent or near-white backing at the
 // cell perimeter is treated as transparent when compositing the game character.
 const w=Math.floor(img.width/cols),h=Math.floor(img.height/rows),results=[];
 for(let i=0;i<cols*rows;i++){
  const surface=document.createElement('canvas');surface.width=w;surface.height=h;
  const c=surface.getContext('2d',{willReadFrequently:true});
  const sx=Math.floor((i%cols)*img.width/cols),sy=Math.floor(Math.floor(i/cols)*img.height/rows);
  c.drawImage(img,sx,sy,w,h,0,0,w,h);
  const pixels=c.getImageData(0,0,w,h),data=pixels.data;
  const seen=new Uint8Array(w*h),queue=new Int32Array(w*h);let head=0,tail=0;
  const add=n=>{if(n<0||n>=w*h||seen[n])return;seen[n]=1;const j=n*4,lo=Math.min(data[j],data[j+1],data[j+2]),hi=Math.max(data[j],data[j+1],data[j+2]);if(data[j+3]<90||(lo>194&&hi-lo<33)){queue[tail++]=n;data[j+3]=0}};
  for(let x=0;x<w;x++){add(x);add((h-1)*w+x)}for(let y=0;y<h;y++){add(y*w);add(y*w+w-1)}
  while(head<tail){let n=queue[head++],x=n%w;if(x>0)add(n-1);if(x<w-1)add(n+1);add(n-w);add(n+w)}
  c.putImageData(pixels,0,0);
  let l=w,r=0,t=h,b=0;
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){if(data[(y*w+x)*4+3]>96){l=Math.min(l,x);r=Math.max(r,x);t=Math.min(t,y);b=Math.max(b,y)}}
  if(r<l||b<t){l=0;t=0;r=w-1;b=h-1}
  results.push({surface,w,h,l,r,t,b});
 }
 return results;
}
function drawAdoptPreview(){
 const target=$('catPreview'),b=sheets.cat?.bounds[4];if(!target||!b)return;
 const c=target.getContext('2d');c.imageSmoothingEnabled=false;c.clearRect(0,0,128,128);
 const w=b.r-b.l+1,h=b.b-b.t+1,scale=Math.min(115/w,115/h),dw=w*scale,dh=h*scale;
 c.drawImage(b.surface,b.l,b.t,w,h,(128-dw)/2,(128-dh)/2,dw,dh);
}
Object.entries(specs).forEach(([k,v])=>preload(k,v));
function frameSpec(){
 const pet=a(),cat=pet?.species==='cat',kind=pose,variant=['lab','dalmatian','calico','siamese'].indexOf(pet?.breed),other=['rabbit','hamster','bird','turtle'].indexOf(pet?.species);
 if(kind==='sit'&&pet?.seconds>=9000&&(pet.species==='dog'||pet.species==='cat')){const adultIndex=['golden','lab','dalmatian','tabby','calico','siamese'].indexOf(pet.breed);if(adultIndex>=0&&sheets.adults)return ['adults',adultIndex,200]}
 if(variant>=0||other>=0){const row=variant>=0?variant:other,key=variant>=0?'breeds':'species';return [key,row*4+(kind==='walk'?1+frame%2:kind==='sleep'?3:kind==='eat'||kind==='play'?1:0),kind==='sleep'?120:other===1?115:other===2?130:other===3?110:182]}

 if(cat){const index=kind==='walk'?frame%4:kind==='eat'?5:kind==='sleep'?6:kind==='play'?7:4;return ['cat',index,kind==='sleep'?105:kind==='eat'||kind==='play'?150:kind==='walk'?167:190]}
 if(kind==='walk')return ['dogWalk',frame%8,168];
 if(kind==='stand')return ['dogPoses',0,168];
 if(kind==='eat')return ['dogPoses',1,150];
 if(kind==='sleep')return ['dogPoses',2,105];
 if(kind==='play')return ['dogPoses',3,150];
 return ['dogIdle',0,197];
}
function drawSprite(){
 if(!a())return;
 const [key,i,height]=frameSpec();let sheet=sheets[key],idx=i;
 if(!sheet){sheet=sheets.dogIdle;idx=0;if(!sheet)return}
 const b=sheet.bounds[idx];if(!b)return;
 const k=[key,i,facing,height,Math.round(pose==='eat'?Math.sin(performance.now()/120)*1.7:0),a().seconds>=9000?2:a().seconds>=2700?1:0,JSON.stringify(a().outfit),JSON.stringify(a().jersey)].join('|');if(k===lastDraw)return;lastDraw=k;
 ctx.clearRect(0,0,256,256);ctx.save();ctx.imageSmoothingEnabled=false;
 const w=b.r-b.l+1,h=b.b-b.t+1,stage=a().seconds>=9000?1.13:a().seconds>=2700?1:0.86;
 const cohort=pose==='walk'&&sheet===sheets[key]?(key==='breeds'||key==='species'?sheet.bounds.slice(Math.floor(i/4)*4+1,Math.floor(i/4)*4+3):sheet.bounds.slice(0,a().species==='cat'?4:8)):[b];const maxW=Math.max(...cohort.map(z=>z.r-z.l+1)),maxH=Math.max(...cohort.map(z=>z.b-z.t+1));const scale=Math.min(222/maxW,height/maxH)*stage,dw=Math.min(244,w*scale),dh=h*dw/w;
 // Walk direction is horizontal. The sitting front view stays expressive.
 if(facing<0){ctx.translate(256,0);ctx.scale(-1,1)}
 const dip=pose==='eat'?Math.sin(performance.now()/120)*1.6:0;
 ctx.drawImage(b.surface,b.l,b.t,w,h,(256-dw)/2,236-dh+dip,dw,dh);if(typeof drawOutfit==='function')drawOutfit(ctx,a(),pose,(256-dw)/2,236-dh+dip,dw,dh);
 ctx.restore();
}
function paintPosition(){const el=$('anchor');el.style.left=pos.x+'%';el.style.top=pos.y+'%';}
function setPose(k){pose=k;$('pet').dataset.pose=k;frame=0;lastDraw='';drawSprite();idleStart=Date.now();}
function cancelMotion(){motion=null;gait=0;frame=0;if(a())setPose(sleeping?'sleep':'sit')}
function petSpeed(){return ({dog:170,cat:155,rabbit:145,hamster:120,bird:180,turtle:70})[a()?.species]||155}
function parkMinY(){return p().park==='rainbow-park'||p().park==='sports-park'?30:47}
function walkTo(x,y,arrive){
 const rect=$('scene').getBoundingClientRect();x=clamp(x,inPark()?8:19,inPark()?92:88);y=clamp(y,inPark()?parkMinY():55,91);manualDir=null;
 if(Math.abs(x-pos.x)>0.7)facing=x>pos.x?1:-1;
 const dx=(x-pos.x)*rect.width/100,dy=(y-pos.y)*rect.height/100;
 const d=Math.hypot(dx,dy);if(d<4){motion=null;pos={x,y};paintPosition();setPose('stand');arrive?.();return;}
 // Ground-speed is constant in screen pixels, with short acceleration and braking at each end.
 motion={start:{...pos},end:{x,y},distance:d,length:0,arrive};gait=0;frame=0;setPose('walk');lastActivity=Date.now();
}
function loop(t){
 const dt=lastTime?Math.min(.04,(t-lastTime)/1000):0;lastTime=t;
 if(!document.hidden&&manualDir&&a()&&inPark()){
  const r=$('scene').getBoundingClientRect(),[dx,dy]=manualDir,speed=petSpeed();let x=clamp(pos.x+dx*speed*dt/r.width*100,8,92),y=clamp(pos.y+dy*speed*dt/r.height*100,parkMinY(),91);
  const moved=Math.hypot((x-pos.x)*r.width/100,(y-pos.y)*r.height/100);if(moved>.01){if(dx)facing=dx>0?1:-1;if(pose!=='walk')setPose('walk');gait+=moved;frame=Math.floor(gait/(a().species==='cat'?20:11))%8;pos={x,y};paintPosition();}
 }else if(!document.hidden&&motion&&a()){
  const m=motion;let rem=m.distance-m.length;const speed=Math.min(petSpeed(),65+Math.sqrt(m.length)*12,50+Math.sqrt(Math.max(0,rem))*17);
  const step=Math.min(rem,speed*dt);m.length+=step;gait+=step;let f=m.length/m.distance;
  pos={x:m.start.x+(m.end.x-m.start.x)*f,y:m.start.y+(m.end.y-m.start.y)*f};paintPosition();
  frame=Math.floor(gait/(a().species==='cat'?20:11))%(a().species==='cat'?4:8);
  if(rem<=step+.03){motion=null;setPose('stand');m.arrive?.();}
 }
 if(!document.hidden&&!motion&&!manualDir&&!busy&&!sleeping&&!dialog&&a()&&pose==='stand'&&Date.now()-idleStart>1600){setPose('sit')}
 if(!document.hidden&&inPark()&&a()&&typeof checkCollect==='function')checkCollect();drawSprite();requestAnimationFrame(loop);
}
requestAnimationFrame(loop);
function render(){
 const pet=a();$('coins').textContent='🪙 '+p().coins;$('profilesBtn').textContent=p().icon;$('profilesBtn').title=p().name;const lv=playerLevel(),xp=xpForLevel(lv),next=xpForLevel(lv+1);$('playerXP').innerHTML='Lv. '+lv+'<i style="width:'+ (lv>=MAX_LEVEL?100:clamp((p().xp-xp)/(next-xp)*100))+'%"></i>';
 $('anchor').style.display=pet?'':'none';$('petname').textContent=pet?.name||'Adopt a pet';
 $('stage').textContent=pet?((pet.seconds>=9000?'Adult':pet.seconds>=2700?'Juvenile':'Baby')+' '+typeOf(pet.species).name.toLowerCase()+' • Friendship '+pet.friend):'Choose your companion';
 $('stats').innerHTML=pet?defs.map(([k,e,label,_,c])=>'<div class="stat '+(pet.stats[k]<35?'urgent':'')+'" aria-label="'+label+' '+Math.round(pet.stats[k])+' percent"><span class="emoji">'+e+'</span><div class="meter"><i style="width:'+pet.stats[k]+'%;background:'+c+'"></i></div><span>'+Math.round(pet.stats[k])+'%</span></div>').join(''):'';
 const low=pet&&defs.find(d=>pet.stats[d[0]]<35);
 $('status').textContent=pet?.sick?'🩺 '+pet.name+' needs a checkup':low?low[1]+' '+pet.name+' needs '+low[2].toLowerCase():(inPark()?'🌳 '+(itemBy(p().park)?.name||'Park'):'🏡 '+(itemBy(p().home)?.name||'Home'));
 document.querySelector('[data-action="vet"]').classList.toggle('selected',!!pet?.sick&&mode!=='vet');
 $('pet').setAttribute('aria-label',pet?'Pet '+pet.name:'Pet');
}
function audioStart(){const m=$('music');m.volume=clamp(p().musicVolume,0,100)/100;if(p().music&&m.paused)m.play().catch(()=>{});if(!p().music)m.pause()}
function sound(){if(p().effects&&a()){const el=$(a().species==='cat'?'catEffect':a().species==='dog'?'effect':'rewardEffect');if(!el)return;el.volume=clamp(p().effectVolume,0,100)/100;el.currentTime=0;el.play().catch(()=>{})}}
document.addEventListener('pointerdown',audioStart,{passive:true});document.addEventListener('visibilitychange',()=>{if(document.hidden){save();$('music').pause()}else if(p().music)audioStart()});
function say(t){$('bubble').textContent=t;$('bubble').classList.add('show');clearTimeout(bubbleTimer);bubbleTimer=setTimeout(()=>$('bubble').classList.remove('show'),2100)}
function particles(emoji,n=5){let el=$('anchor');for(let i=0;i<n;i++){let s=document.createElement('span');s.className='particle';s.textContent=emoji;s.style.left=(25+Math.random()*50)+'%';s.style.top=(30+Math.random()*40)+'%';s.style.setProperty('--dx',((Math.random()-.5)*120)+'px');el.appendChild(s);setTimeout(()=>s.remove(),1050)}}
function happyMotion(){const x=$('pet');x.classList.remove('active');void x.offsetWidth;x.classList.add('active');setTimeout(()=>x.classList.remove('active'),600)}
function gain(k,amount,coins,e,msg,animate=true){const pet=a();if(!pet)return;lastActivity=Date.now();const before=pet.stats[k];pet.stats[k]=clamp(before+amount);const reward=Math.min(coins,Math.ceil((pet.stats[k]-before)/5));pet.friend+=1;const favorite=(pet.trait==='Affectionate'&&msg==='I love you!')||(pet.trait==='Playful'&&msg==='Great catch!');if(favorite&&before<99)pet.friend++;award(reward,before<99?5:1);particles(e);say(msg+(reward?' +'+reward+' 🪙':''));if(animate)happyMotion();sound();render();save()}
function resetMode(){mode=null;scrubs=0;bathStage=0;$('object').classList.remove('visible');document.querySelectorAll('.action').forEach(b=>b.classList.remove('selected'));$('pet').classList.remove('bathe');$('prompt').textContent=a()?(inPark()?'Tap a spot or hold an arrow to explore.':'Tap '+a().name+' to pet them, or tap the floor to walk.'):'Adopt a pet to begin!';render()}
function stopAction(){actionId++;busy=false;manualDir=null;clearTimeout(actionTimer);sleeping=false;cancelMotion();resetMode();$('bubble').classList.remove('show');}
function wake(){if(sleeping){sleeping=false;setPose('stand');say('Good morning!')}}
function startAction(k){
 if(!a()){openAdopt(false);return;}
 stopAction();lastActivity=Date.now();
 if(k==='vet'){openVet();return;}if(k==='tricks'){openTricks();return;}
 mode=k;document.querySelector('[data-action="'+k+'"]').classList.add('selected');
 if(k==='sleep'){
  busy=true;const token=++actionId;$('prompt').textContent='Walking to bed…';
  walkTo(32,56,()=>{if(token!==actionId)return;sleeping=true;busy=false;setPose('sleep');say('Zzz…');$('prompt').textContent='Resting! Tap your pet to wake them.';});return;
 }
 if(['feed','water','play'].includes(k)){const o=$('object');o.textContent={feed:'🥣',water:'💧',play:'🎾'}[k];o.style.left=k==='play'?'78%':'68%';o.style.top='80%';o.classList.add('visible');$('prompt').textContent={feed:'Tap the food bowl to feed your pet!',water:'Tap the water bowl to give your pet a drink!',play:'Tap the ball to play!'}[k];return}
 $('prompt').textContent=k==='bath'?'Soap: rub your pet (0/4)':'Rub your pet to brush their fur! (0/6)';$('pet').classList.add('bathe');
}
function scrub(){if(mode!=='bath'&&mode!=='brush')return;if(Date.now()-lastScrub<125)return;lastScrub=Date.now();scrubs++;
 if(mode==='bath'){const icons=['🫧','💧','✨'],labels=['Soap: rub your pet','Rinse: wash off bubbles','Dry: towel your pet'];particles(icons[bathStage],2);if(scrubs>=4){scrubs=0;bathStage++;if(bathStage>=3){resetMode();gain('clean',34,10,'🫧','So clean!');return}}$('prompt').textContent=labels[bathStage]+' ('+scrubs+'/4)';}
 else{particles('✨',2);$('prompt').textContent='Brushing! ('+scrubs+'/6)';if(scrubs>=6){resetMode();gain('clean',17,5,'✨','Soft and shiny!')}}
}
$('pet').addEventListener('pointerdown',e=>{e.stopPropagation();if(!a())return;if(sleeping){wake();resetMode();return}if(busy||motion)return;if(mode==='bath'||mode==='brush'){scrub();$('pet').setPointerCapture(e.pointerId);return}gain('happy',5,0,'❤️','I love you!')});
$('pet').addEventListener('pointermove',e=>{if(e.buttons||$('pet').hasPointerCapture(e.pointerId))scrub()});$('pet').addEventListener('click',e=>e.stopPropagation());
$('object').onclick=e=>{
 e.stopPropagation();const k=mode,pet=a();if(!pet||!['feed','water','play'].includes(k)||busy)return;const token=++actionId;busy=true;
 const target=k==='play'?78:68;const side=pos.x<=target?1:-1;const x=target-side*6.8;
 $('prompt').textContent=k==='play'?'Chasing the ball…':k==='feed'?'Walking to the food bowl…':'Walking to the water bowl…';
 walkTo(x,87,()=>{if(token!==actionId||a()!==pet)return;facing=side;setPose(k==='play'?'play':'eat');$('prompt').textContent=k==='play'?'Playing!':k==='feed'?'Eating…':'Drinking…';
 actionTimer=setTimeout(()=>{if(token!==actionId||a()!==pet)return;busy=false;resetMode();setPose('stand');if(k==='feed')gain('hunger',28,3,'🍖','Yummy!',false);if(k==='water')gain('thirst',30,3,'💧','Refreshing!',false);if(k==='play'){pet.stats.energy=clamp(pet.stats.energy-3);gain('happy',25,5,'🎾','Great catch!')}},k==='play'?700:1450);
 });
};
$('scene').onclick=e=>{if(!a()||e.target.closest('.hud,.status,.prompt,.object,.pet,.collectible,#walkInfo'))return;stopAction();const r=$('scene').getBoundingClientRect();walkTo(100*(e.clientX-r.left)/r.width,100*(e.clientY-r.top)/r.height)};
document.querySelectorAll('.action').forEach(b=>b.onclick=()=>startAction(b.dataset.action));
function safe(s){return String(s).replace(/[&<>"']/g,x=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[x]))}
function open(type,html,wide=false){dialog=type;$('panel').classList.toggle('wide',wide);$('panel').innerHTML=html;$('modal').classList.add('show')}
function close(){if(dialog==='adopt'&&!a())return;dialog=null;$('modal').classList.remove('show');$('panel').innerHTML=''}
function changePet(id){stopAction();p().activePet=id;sceneLocation='home';pos={x:53,y:76};paintPosition();facing=1;setPose('sit');render();resetMode();save();if(typeof renderLocation==='function')renderLocation()}
function openRename(){const pet=a();open('name','<h2>Name your '+noun()+'</h2><input id="petInput" maxlength="18" value="'+safe(pet.name)+'"><button id="saveName">Save</button><button id="close">Cancel</button>');$('saveName').onclick=()=>{pet.name=$('petInput').value.trim()||pet.name;render();resetMode();save();close()};$('close').onclick=close}
function openProfiles(){
 const wasAdoption=!a();stopAction();open('profiles','<h2>Who is playing?</h2><div class="profile-row">'+profiles.map((v,i)=>'<button data-profile="'+i+'">'+safe(v.icon)+'<br>'+safe(v.name)+'<br><small>'+safe(v.pets.find(x=>x.id===v.activePet)?.name||'Choose a pet')+'</small></button>').join('')+'</div><p>Each player has their own pets and coins.</p><input id="profileName" maxlength="18" value="'+safe(p().name)+'"><button id="renamePlayer">Rename current player</button><div class="profile-icons">'+['🐾','🐶','🐱','🦄','🌈','🏈','⭐','🚀'].map(i=>'<button data-profile-icon="'+i+'" class="'+(i===p().icon?'primary':'')+'">'+i+'</button>').join('')+'</div><button id="close">Back</button>');
 document.querySelectorAll('[data-profile]').forEach(b=>b.onclick=()=>{stopAction();current=Number(b.dataset.profile);if(a()){changePet(p().activePet);close()}else{render();openAdopt(false)}audioStart();save()});$('renamePlayer').onclick=()=>{p().name=$('profileName').value.trim()||'Player '+(current+1);render();save();openProfiles()};document.querySelectorAll('[data-profile-icon]').forEach(b=>b.onclick=()=>{p().icon=b.dataset.profileIcon;render();save();openProfiles()});$('close').onclick=()=>wasAdoption?openAdopt(false):close()
}
$('profilesBtn').onclick=openProfiles;$('petsBtn').onclick=()=>openPets();
const illnesses=['Sniffles','Sore paw','Upset tummy'];
function openVet(){
 const pet=a();if(!pet)return;stopAction();vetStep=0;
 function visit(){
  const steps=pet.sick==='Sore paw'?['Look at the paw','Clean the little scrape','Apply a pretend bandage']:pet.sick==='Upset tummy'?['Check temperature','Give pretend tummy medicine','Offer a cozy rest']:['Check temperature','Listen to breathing','Give pretend medicine'];
  open('vet','<h2>🩺 Pet clinic</h2><div class="vet-icon">'+(pet.sick?'🩹':'💚')+'</div><p>'+safe(pet.name)+(pet.sick?' has '+safe(pet.sick.toLowerCase())+'. Let’s help!':' is feeling healthy and happy!')+'</p>'+(pet.sick?'<p>Step '+(vetStep+1)+' of 3</p><button class="primary" id="treat">'+steps[vetStep]+'</button>':'<button class="primary" id="close">Back home</button><p class="note">Vet visits are always free.</p>')+(pet.sick?'<button id="close">Back</button>':''));
  const treat=$('treat');if(treat)treat.onclick=()=>{vetStep++;if(vetStep>=3){pet.sick=null;pet.stats.health=100;pet.nextIllness=pet.seconds+illnessDelay();pet.friend+=3;award(0,20);render();save();close();particles('💚');say('Feeling all better!');sound()}else visit()};$('close').onclick=close;
 }
 visit();
}
function math(){
 if(!a()){openAdopt(false);return}
 const v=p(),pet=a(),lv=v.math==='auto'?v.level:Number(v.math),max=[0,5,10,20,10][lv]||5,x=1+Math.floor(Math.random()*(max-1)),y=1+Math.floor(Math.random()*(max-x)),ans=x+y,ops=[ans];while(ops.length<3){let n=clamp(ans+Math.floor(Math.random()*7)-3,0,max+2);if(!ops.includes(n))ops.push(n)}ops.sort(()=>Math.random()-.5);question={ans,answered:false};const round=question,food=({cat:'🐟',rabbit:'🥕',hamster:'🌰',bird:'🌾',turtle:'🥬'})[pet.species]||'🦴';
 open('math','<h2>🐾 Treat Time</h2><p>Help '+safe(pet.name)+' count the treats.</p>'+(lv<3?'<div class="treats">'+food.repeat(x)+' + '+food.repeat(y)+'</div>':'')+'<div class="math-equation">'+x+' + '+y+' = ?</div><div class="math-choices">'+ops.map(n=>'<button data-answer="'+n+'">'+n+'</button>').join('')+'</div><p class="math-note" id="mathNote">Earn 5 coins for each correct answer!</p><button id="close">Back to games</button>');
 document.querySelectorAll('[data-answer]').forEach(b=>b.onclick=()=>{if(round.answered)return;const ok=Number(b.dataset.answer)===round.ans;if(!round.tried){v.attempts.push(ok?1:0);v.attempts=v.attempts.slice(-20);round.tried=true}if(!ok){$('mathNote').textContent='Try again!';save();return}round.answered=true;award(5,4);v.gameWins.math=(v.gameWins.math||0)+1;if(v.math==='auto'&&v.attempts.length===20&&v.attempts.reduce((m,n)=>m+n,0)>=16&&v.level!==3){v.level=v.level===1?2:v.level===2?4:3;v.attempts=[]}$('mathNote').textContent='Great job! +5 coins';render();save();sound();setTimeout(()=>{if(dialog==='math'&&question===round)math()},900)});$('close').onclick=openGames
}
$('mathBtn').onclick=()=>{stopAction();openGames()};$('modal').onclick=e=>{if(e.target===$('modal')&&!(dialog==='adopt'||(!a()&&dialog==='profiles')))close()};
setInterval(()=>{
 if(document.hidden||!a())return;let pet=a();pet.seconds++;
 for(const [k,_,__,minutes] of defs){if(k==='health'){if(pet.sick)pet.stats.health=Math.max(55,pet.stats.health-.025);continue}if(k==='energy'&&sleeping)pet.stats[k]=clamp(pet.stats[k]+.65);else {const factor=(pet.trait==='Energetic'&&k==='energy')?.82:(pet.trait==='Sleepy'&&k==='energy')?1.18:(pet.trait==='Playful'&&k==='happy')?1.12:1;pet.stats[k]=clamp(pet.stats[k]-factor*100/(minutes*60))}}
 if(!pet.sick&&pet.seconds>=pet.nextIllness){pet.sick=illnesses[Math.floor(Math.random()*illnesses.length)];pet.stats.health=80;say('I need a checkup!');save()}
 if(sleeping&&pet.stats.energy>=100){wake();resetMode();say('All rested!')}
 // Small, occasional spontaneous wander, only after a quiet moment and no active task.
 if(!inPark()&&!motion&&!mode&&!dialog&&!sleeping&&!busy&&Date.now()-lastActivity>45000){lastActivity=Date.now();walkTo(30+Math.random()*45,69+Math.random()*16)}
 render();if(pet.seconds%30===0)award(0,1);if(pet.seconds%10===0)save()
},1000);
window.addEventListener('pagehide',save);
window.addEventListener('DOMContentLoaded',()=>{paintPosition();render();resetMode();renderLocation();if(!a())openAdopt(false);else setPose('sit');if('serviceWorker' in navigator&&locationProtocol())navigator.serviceWorker.register('./sw.js').catch(()=>{});});
function locationProtocol(){return window.location.protocol==='https:'||window.location.hostname==='localhost'}
