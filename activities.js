'use strict';
// Places, dressing, shopping, adoption, games, and parent controls.
const bgImages={};let bgActive='';let walkItems=[],walkCount=0,walkGoal=5,walkCompleted=false,walkSerial=0;
const catalogState={category:'Outfits',theme:'All',ownedOnly:false,note:''};
function canvasArt(canvas,key,index){
 const b=sheets[key]?.bounds[index];if(!canvas||!b)return;
 const c=canvas.getContext('2d');c.clearRect(0,0,canvas.width,canvas.height);c.imageSmoothingEnabled=false;
 const w=b.r-b.l+1,h=b.b-b.t+1,scale=Math.min((canvas.width-8)/w,(canvas.height-8)/h),dw=w*scale,dh=h*scale;
 c.drawImage(b.surface,b.l,b.t,w,h,(canvas.width-dw)/2,(canvas.height-dh)/2,dw,dh);
}
function previewSpec(species,breed){
 const i=['lab','dalmatian','calico','siamese'].indexOf(breed),j=['rabbit','hamster','bird','turtle'].indexOf(species);
 return i>=0?['breeds',i*4]:j>=0?['species',j*4]:species==='cat'?['cat',4]:['dogIdle',0];
}
function refreshArt(){
 document.querySelectorAll('canvas[data-art-key]').forEach(c=>canvasArt(c,c.dataset.artKey,Number(c.dataset.artIndex)));
 document.querySelectorAll('canvas[data-place]').forEach(c=>{let item=itemBy(c.dataset.place);if(item)drawPlace(c,item,false)});
 lastDraw='';drawSprite();
}
function artTag(key,index,cls=''){return '<canvas class="'+cls+'" width="140" height="105" data-art-key="'+key+'" data-art-index="'+index+'" aria-hidden="true"></canvas>'}
function petTag(species,breed){const [k,i]=previewSpec(species,breed);return artTag(k,i,'pet-card-preview')}
function getBg(src){if(bgImages[src])return bgImages[src];const img=new Image();bgImages[src]=img;img.onload=()=>{if(!document.hidden)drawBackground();refreshArt()};img.src=src;return img}
function drawPlace(canvas,item,cover=true){
 const img=getBg(item.src);if(!img.complete||!img.naturalWidth)return;
 const ctx=canvas.getContext('2d');const w=canvas.width,h=canvas.height;ctx.imageSmoothingEnabled=false;ctx.clearRect(0,0,w,h);
 let sx=0,sy=0,sw=img.naturalWidth,sh=img.naturalHeight;
 if(item.cell!==null){sw=Math.floor(sw/2);sh=Math.floor(sh/2);sx=(item.cell%2)*sw;sy=Math.floor(item.cell/2)*sh}
 const scale=cover?Math.max(w/sw,h/sh):Math.min(w/sw,h/sh);
 const dw=sw*scale,dh=sh*scale;ctx.drawImage(img,sx,sy,sw,sh,(w-dw)/2,(h-dh)/2,dw,dh);
}
function drawBackground(){
 const canvas=$('background'),scene=$('scene');if(!canvas||!scene)return;
 const rect=scene.getBoundingClientRect(),w=Math.max(1,Math.round(rect.width)),h=Math.max(1,Math.round(rect.height));
 if(canvas.width!==w||canvas.height!==h){canvas.width=w;canvas.height=h}
 const item=itemBy(inPark()?p().park:p().home)||HOMES[0];drawPlace(canvas,item);
}
window.addEventListener('resize',drawBackground);
document.addEventListener('visibilitychange',()=>{if(!document.hidden)drawBackground()});
const decorPositions={bed:[31,53],rug:[51,72],bowl:[67,80],toy:[83,58],wall:[54,25]};
function refreshDecor(){
 const layer=$('decorLayer');layer.innerHTML='';if(inPark())return;
 for(const [slot,id] of Object.entries(p().decor)){const item=itemBy(id),xy=decorPositions[slot];if(!item||!xy||!p().owned.includes(id))continue;
 const div=document.createElement('div');div.className='decor-item';div.dataset.slot=slot;div.style.left=xy[0]+'%';div.style.top=xy[1]+'%';
 if(item.art!=null)div.innerHTML=artTag('items',item.art);else div.innerHTML='<div class="decor-symbol" style="background:'+safe(item.color)+'">'+item.icon+'</div>';layer.appendChild(div);
 }
 refreshArt();
}
function renderLocation(){
 const park=inPark();$('scene').classList.toggle('park',park);document.querySelector('nav.bottom:not(#walkBar)').hidden=park;$('walkBar').hidden=!park;$('walkInfo').hidden=!park;$('collectLayer').hidden=!park;
 $('homeBtn').classList.toggle('selected',!park);$('parkBtn').classList.toggle('selected',park);
 $('scene').setAttribute('aria-label',park?'Walk in '+(itemBy(p().park)?.name||'the park'):'Your pet’s home');
 $('prompt').textContent=park?'Tap a spot or hold an arrow to explore.':a()?'Tap '+a().name+' to pet them, or tap the floor to walk.':'Adopt a pet to begin!';
 drawBackground();refreshDecor();if(park)renderWalk();render();
}
function switchLocation(next){
 if(!a()){openAdopt(false);return}stopAction();walkSerial++;manualDir=null;
 sceneLocation=next;pos=next==='park'?{x:50,y:85}:{x:53,y:76};paintPosition();setPose('sit');
 if(next==='park'){walkItems=[];walkCount=0;walkCompleted=false;spawnWalkItems()}else{$('collectLayer').innerHTML='';walkItems=[]}
 renderLocation();save();
}
$('homeBtn').onclick=()=>{if(inPark()||!a())switchLocation('home')};$('parkBtn').onclick=()=>{if(!inPark())switchLocation('park')};$('endWalk').onclick=()=>switchLocation('home');
const collectibleTypes=[{id:'coin',icon:'🪙'},{id:'treat',icon:'🍪'},{id:'butterfly',icon:'🦋'},{id:'toy',icon:'🎾'},{id:'chest',icon:'🎁'},{id:'flower',icon:'🌼'}];
function spawnWalkItems(){
 const coords=[[22,68],[36,42],[55,53],[74,38],[84,67],[47,76],[68,87],[18,45],[88,47],[36,90]];
 const jitter=()=>Math.random()*4-2;
 walkItems=coords.slice().sort(()=>Math.random()-.5).slice(0,8).map(([x,y],i)=>({...collectibleTypes[i%collectibleTypes.length],uid:walkSerial+'-'+i,x:x+jitter(),y:clamp(y+jitter(),parkMinY()+3,89),taken:false}));renderWalk();
}
function renderWalk(){
 if(!inPark())return;$('walkProgress').textContent=walkCompleted?'Walk complete! Explore again or head home.':'Collect '+walkCount+'/'+walkGoal+' items';
 $('walkInfo').textContent='🎒 '+walkCount+' finds • '+(p().walks||0)+' walks';
 const layer=$('collectLayer');layer.innerHTML=walkItems.filter(x=>!x.taken).map(x=>'<button class="collectible" data-collect="'+x.uid+'" style="left:'+x.x+'%;top:'+x.y+'%" aria-label="Walk to '+x.id+'">'+x.icon+'</button>').join('');
 document.querySelectorAll('[data-collect]').forEach(b=>b.onclick=e=>{e.stopPropagation();const item=walkItems.find(x=>x.uid===b.dataset.collect);if(item&&!item.taken){manualDir=null;walkTo(item.x,item.y)}});
}
function checkCollect(){
 if(dialog||!inPark()||!a())return;
 const rect=$('scene').getBoundingClientRect(),pet=a();
 for(const item of walkItems){if(item.taken)continue;const dx=(item.x-pos.x)*rect.width/100,dy=(item.y-pos.y)*rect.height/100;if(Math.hypot(dx,dy)>24)continue;
  item.taken=true;walkCount++;const discovery=p().park+':'+item.id;if(!p().discoveries.includes(discovery))p().discoveries.push(discovery);
  const reward=item.id==='chest'?9:item.id==='coin'?5:2;
  if(item.id==='treat')pet.stats.hunger=clamp(pet.stats.hunger+7);pet.stats.happy=clamp(pet.stats.happy+3);
  pet.stats.thirst=clamp(pet.stats.thirst-1.5);pet.stats.clean=clamp(pet.stats.clean-.7);award(reward,5);particles(item.icon,2);rewardSound();say('Found '+item.id+'! +'+reward+' 🪙');
  if(walkCount>=walkGoal&&!walkCompleted){walkCompleted=true;p().walks++;pet.friend+=2;pet.stats.happy=clamp(pet.stats.happy+12);award(15,22);say('Walk complete! +15 🪙');particles('⭐',6)}
  renderWalk();save();
 }
 if(walkItems.length&&walkItems.every(x=>x.taken)){walkItems=[];let serial=++walkSerial;setTimeout(()=>{if(inPark()&&walkSerial===serial){walkCount=0;walkCompleted=false;spawnWalkItems()}},1800)}
}
document.querySelectorAll('[data-dir]').forEach(b=>{const stop=()=>{manualDir=null;if(inPark())setPose('stand')};b.addEventListener('pointerdown',e=>{e.preventDefault();if(!inPark()||!a())return;b.setPointerCapture(e.pointerId);motion=null;manualDir=b.dataset.dir.split(',').map(Number);gait=0;setPose('walk')});b.addEventListener('pointerup',stop);b.addEventListener('pointercancel',stop);b.addEventListener('lostpointercapture',stop)});
window.addEventListener('keydown',e=>{if(!inPark()||dialog||!a())return;const dirs={ArrowUp:[0,-1],ArrowDown:[0,1],ArrowLeft:[-1,0],ArrowRight:[1,0]};if(dirs[e.key]){e.preventDefault();motion=null;manualDir=dirs[e.key]}});window.addEventListener('keyup',e=>{if(e.key.startsWith('Arrow')&&inPark()){manualDir=null;setPose('stand')}});
function rewardSound(){if(!p().effects)return;const el=$('rewardEffect');el.volume=clamp(p().effectVolume,0,100)/100;el.currentTime=0;el.play().catch(()=>{})}
function equipped(item){
 if(item.category==='Outfits')return a()?.outfit[item.slot]===item.id;
 if(item.category==='Furniture')return p().decor[item.slot]===item.id;
 if(item.category==='Home')return p().home===item.id;
 if(item.category==='Park')return p().park===item.id;
 return false;
}
function equip(item){
 if(!p().owned.includes(item.id))return false;
 if(item.category==='Outfits'){if(!a())return false;a().outfit[item.slot]=equipped(item)?null:item.id;lastDraw='';drawSprite()}
 if(item.category==='Furniture'){if(equipped(item))delete p().decor[item.slot];else p().decor[item.slot]=item.id;refreshDecor()}
 if(item.category==='Home'){p().home=item.id;switchLocation('home')}
 if(item.category==='Park'){p().park=item.id;if(inPark())switchLocation('park')}
 save();return true;
}
function buyItem(id){
 const item=itemBy(id);if(!item||p().owned.includes(id)||playerLevel()<item.level||p().coins<item.price)return false;
 p().coins-=item.price;p().owned.push(id);equip(item);award(0,3);rewardSound();particles('⭐',3);save();return true;
}
function itemArt(item){
 if(item.src)return '<div class="art"><canvas width="240" height="135" data-place="'+item.id+'" aria-hidden="true"></canvas></div>';
 if(item.art!=null)return '<div class="art">'+artTag('items',item.art)+'</div>';
 return '<div class="art"><span class="generic" style="background:'+item.color+'30">'+item.icon+'</span></div>';
}
function openShop(category=catalogState.category){
 if(!a()){openAdopt(false);return}stopAction();catalogState.category=category;
 const list=CATALOG.filter(it=>it.category===category&&(catalogState.theme==='All'||catalogState.theme===it.theme)&&(!catalogState.ownedOnly||p().owned.includes(it.id)));
 const cats=['Outfits','Furniture','Home','Park'];
 open('shop','<div class="panel-top"><h2>🛍️ Pet Shop</h2><span class="collection-badge">🪙 '+p().coins+'</span><button class="close-x" id="close">✕</button></div><div class="tabs">'+cats.map(x=>'<button data-category="'+x+'" class="'+(x===category?'selected':'')+'">'+x+'</button>').join('')+'<button id="wardrobe" class="'+(catalogState.ownedOnly?'selected':'')+'">'+(catalogState.ownedOnly?'✓ My items':'My items')+'</button></div><div class="catalog-top"><label for="themeSelect">Collection</label><select id="themeSelect">'+['All','Rainbow','Sports','Cozy','Adventure'].map(x=>'<option>'+x+'</option>').join('')+'</select><button id="jersey" '+(!p().owned.includes('custom-jersey')?'disabled':'')+'>🎨 Design jersey</button></div><div class="shop-note" id="shopNote">'+safe(catalogState.note||'')+'</div><div class="catalog">'+(list.length?list.map(item=>{const owned=p().owned.includes(item.id),used=equipped(item),locked=playerLevel()<item.level&&!owned,needCoins=!owned&&p().coins<item.price;let action=owned?(used?(item.category==='Home'||item.category==='Park'?'In use':'Remove'):(item.category==='Home'||item.category==='Park'?'Use':'Equip')):locked?'🔒 Level '+item.level:'🪙 '+item.price;return '<div class="item-card '+(owned?'owned':'')+' '+(locked?'locked':'')+'">'+itemArt(item)+'<strong>'+safe(item.name)+'</strong><small>'+safe(item.theme)+(owned?' • Owned':'')+'</small><button class="'+((owned||!locked&&!needCoins)?'primary':'')+'" data-shop="'+item.id+'" '+(locked||needCoins||(used&&(item.category==='Home'||item.category==='Park'))?'disabled':'')+'>'+action+'</button></div>'}).join(''):'<p>No items in this collection yet.</p>')+'</div>',true);
 $('close').onclick=()=>{catalogState.note='';close()};$('themeSelect').value=catalogState.theme;$('themeSelect').onchange=e=>{catalogState.theme=e.target.value;catalogState.note='';openShop()};
 $('wardrobe').onclick=()=>{catalogState.ownedOnly=!catalogState.ownedOnly;catalogState.note='';openShop()};
 $('jersey').onclick=()=>{if(p().owned.includes('custom-jersey'))openJersey()};
 document.querySelectorAll('[data-category]').forEach(b=>b.onclick=()=>{catalogState.theme='All';catalogState.note='';openShop(b.dataset.category)});
 document.querySelectorAll('[data-shop]').forEach(b=>b.onclick=()=>{const item=itemBy(b.dataset.shop);if(!item)return;const owned=p().owned.includes(item.id),ok=owned?equip(item):buyItem(item.id);catalogState.note=ok?(owned?'Updated: ':'Purchased: ')+item.name+'!':'Not available yet.';openShop()});
 refreshArt();
}
$('shopBtn').onclick=()=>{catalogState.ownedOnly=false;catalogState.note='';openShop()};
function openJersey(){
 if(!a()||!p().owned.includes('custom-jersey'))return;const pet=a();let draftColor=pet.jersey.color;
 const colors=['#178e9b','#6246a8','#1b4768','#e7433d','#2d8a59','#f1b347','#d95b92','#111827','#f5f4e9'];
 open('jersey','<h2>🎨 Design your jersey</h2><p>Pick a team color and number.</p><div class="profile-row">'+colors.map(c=>'<button data-color="'+c+'" style="background:'+c+';color:'+(c==='#f5f4e9'?'#222':'#fff')+';min-width:44px;height:44px;border:2px solid #8c795e" aria-label="Color '+c+'"> '+(pet.jersey.color===c?'✓':'')+' </button>').join('')+'</div><label>Jersey number</label><input type="number" id="jerseyNumber" min="0" max="99" value="'+clamp(pet.jersey.number,0,99)+'"><button class="primary" id="saveJersey">Wear jersey</button><button id="close">Back</button>');
 document.querySelectorAll('[data-color]').forEach(b=>b.onclick=()=>{draftColor=b.dataset.color;document.querySelectorAll('[data-color]').forEach(x=>x.textContent=x===b?'✓':'')});
 $('saveJersey').onclick=()=>{pet.jersey.color=draftColor;pet.jersey.number=clamp(Math.round(Number($('jerseyNumber').value)||0),0,99);pet.outfit.body='custom-jersey';lastDraw='';drawSprite();save();close()};$('close').onclick=()=>openShop('Outfits')
}
function drawOutfit(c,pet,kind,x,y,w,h){
 // Frame-relative anchors place apparel on the head, neck, and torso, so it moves with the pet.
 const front=kind==='sit',sleep=kind==='sleep',eating=kind==='eat',side=!front&&!sleep;
 const headX=x+w*(front?.43:sleep?.37:eating?.79:.75),headY=Math.max(18,y+h*(sleep?.37:eating?.52:.11));
 const bodyX=x+w*(front?.47:side?.43:.58),bodyY=y+h*(front?.68:sleep?.56:.57);
 const body=itemBy(pet.outfit.body),collar=itemBy(pet.outfit.collar),head=itemBy(pet.outfit.head);
 function pixelRect(px,py,pw,ph,color){c.fillStyle=color;c.fillRect(Math.round(px),Math.round(py),Math.round(pw),Math.round(ph))}
 if(body){const jersey=body.id.includes('jersey'),bw=w*(front?.53:.49),bh=h*.23,px=bodyX-bw/2,py=bodyY-bh/2,color=body.id==='custom-jersey'?pet.jersey.color:body.color;
  pixelRect(px,py+3,bw,bh,'#3e302b');pixelRect(px+2,py,bw-4,bh-3,color);
  if(body.id==='rainbow-scarf'||body.id==='unicorn-suit'){['#f080a0','#e9bd71','#84d59a','#7dc6e4','#ab95dc'].forEach((col,i)=>pixelRect(px+2+i*(bw-4)/5,py,(bw-4)/5,bh-3,col))}
  else {pixelRect(px+2,py+bh*.66,bw-4,4,'#fff1d6');if(jersey){c.fillStyle='#fff8e6';c.font='bold '+Math.max(12,Math.round(bh*.7))+'px monospace';c.textAlign='center';c.textBaseline='middle';c.fillText(body.id==='custom-jersey'?String(pet.jersey.number):'12',bodyX,bodyY-1)}else if(body.id==='fairy-wings'){pixelRect(px-9,py-15,bw*.48,bh*.8,'#efd1f1');pixelRect(px+bw*.65,py-15,bw*.48,bh*.8,'#e1b6ea')}}
 }
 if(collar&&!sleep){const neckX=x+w*(front?.45:side?.59:.5),neckY=y+h*(front?.49:eating?.45:.45),cw=w*.30;pixelRect(neckX-cw/2,neckY,cw,6,'#49352b');pixelRect(neckX-cw/2+2,neckY-1,cw-4,5,collar.color);pixelRect(neckX-2,neckY+4,5,5,'#f5cd69')}
 if(head){const b=head.art==null?null:sheets.items?.bounds[head.art],size=Math.min(w*.44,h*.39);
  if(b){let sw=b.r-b.l+1,sh=b.b-b.t+1,sc=Math.min(size/sw,size/sh);c.drawImage(b.surface,b.l,b.t,sw,sh,headX-sw*sc/2,headY-sh*sc*.55,sw*sc,sh*sc)}
  else {pixelRect(headX-size*.40,headY,size*.8,5,head.color);pixelRect(headX-size*.26,headY-4,size*.52,4,'#fff1d5')}
 }
}
let selectedBreed=null,selectedType='dog';
function canAdopt(){return p().pets.length===0||p().pets.length===1&&p().legacyFreeSecond||p().pets.length<petSlots(playerLevel())}
function adoptionPrice(){return p().pets.length===0||p().pets.length===1&&p().legacyFreeSecond?0:500+Math.max(0,p().pets.length-1)*150}
function openAdopt(additional=false){
 stopAction();const initial=!a();if(!initial&&!canAdopt()){openPets();return}
 selectedType='dog';selectedBreed=typeOf('dog').breeds[0][0];
 const price=adoptionPrice();
 open('adopt','<div class="panel-top"><h2>'+(initial?'🐾 Choose your first pet!':'🐾 Adopt a new friend')+'</h2><span class="collection-badge">'+(price?'🪙 '+price:'Free')+'</span></div><div class="pet-select-grid" id="typePicker"></div><div id="breedPicker" class="breed-picker"></div><div style="text-align:center"><label for="newPetName">Name your pet</label><input id="newPetName" maxlength="18" placeholder="Sunny" autocomplete="off"><button class="primary" id="adoptNow">Bring home</button>'+(initial?'<button id="chooseProfile">Change player</button>':'<button id="close">Cancel</button>')+'<p class="note" id="adoptNote"></p></div>',true);
 function choices(){
  const types=initial?PET_TYPES.slice(0,2):PET_TYPES;
  $('typePicker').innerHTML=types.map(t=>'<button class="pet-choice '+(selectedType===t.id?'selected':'')+'" data-species="'+t.id+'" '+(playerLevel()<t.level?'disabled':'')+'>'+petTag(t.id,t.breeds[0][0])+'<span class="pet-label">'+safe(t.baby)+'</span>'+(playerLevel()<t.level?'<small>🔒 Level '+t.level+'</small>':'')+'</button>').join('');
  $('breedPicker').innerHTML=typeOf(selectedType).breeds.map(([id,n])=>'<button data-breed="'+id+'" class="'+(id===selectedBreed?'selected':'')+'">'+petTag(selectedType,id)+'<br>'+safe(n)+'</button>').join('');
  document.querySelectorAll('[data-species]').forEach(b=>b.onclick=()=>{selectedType=b.dataset.species;selectedBreed=typeOf(selectedType).breeds[0][0];$('newPetName').placeholder=({cat:'Mochi',rabbit:'Clover',hamster:'Nibbles',bird:'Kiwi',turtle:'Shelly'})[selectedType]||'Sunny';choices()});
  document.querySelectorAll('[data-breed]').forEach(b=>b.onclick=()=>{selectedBreed=b.dataset.breed;choices()});refreshArt();
 }
 choices();
 $('adoptNow').onclick=()=>{if(playerLevel()<typeOf(selectedType).level||!canAdopt()||p().coins<price){$('adoptNote').textContent='Earn more coins or unlock another pet slot first.';return}
  const name=$('newPetName').value.trim()||$('newPetName').placeholder;const pet=petRecord(selectedType,name,{breed:selectedBreed});p().coins-=price;if(p().pets.length===1)p().legacyFreeSecond=false;p().pets.push(pet);checkAchievements();changePet(pet.id);close();say('Welcome home, '+name+'!');particles('❤️');sound();
 };
 if(initial)$('chooseProfile').onclick=openProfiles;else $('close').onclick=close;
}
const MILESTONES=[
 ['first-walk','First Walk','Complete a walk',25,v=>v.walks>=1],
 ['explorer','Explorer','Complete 5 walks',75,v=>v.walks>=5],
 ['friends','Best Friends','Reach friendship 20',50,v=>v.pets.some(x=>x.friend>=20)],
 ['grown','All Grown Up','Raise a pet to adulthood',100,v=>v.pets.some(x=>x.seconds>=9000)],
 ['pet-family','Pet Family','Adopt two pets',50,v=>v.pets.length>=2],
 ['fashion','Fashion Star','Own 8 outfits',75,v=>v.owned.filter(id=>itemBy(id)?.category==='Outfits').length>=8],
 ['decorator','Interior Designer','Own 5 decorations',75,v=>v.owned.filter(id=>itemBy(id)?.category==='Furniture').length>=5],
 ['learning','Learning Star','Complete 20 learning activities',50,v=>(v.gameWins.math||0)+(v.gameWins.count||0)+(v.gameWins.match||0)+(v.gameWins.sort||0)>=20],
 ['collector','Treasure Collector','Discover 12 different park finds',75,v=>v.discoveries.length>=12],
 ['trickster','Trick Trainer','Teach five tricks to a pet',75,v=>v.pets.some(x=>x.tricks.length>=5)]
];
function checkAchievements(){const v=p();for(const [id,_,__,coins,test] of MILESTONES){if(!v.achievements.includes(id)&&test(v)){v.achievements.push(id);v.coins+=coins}}}
function openMilestones(){checkAchievements();render();save();open('milestones','<h2>🏆 Milestones</h2><div class="pet-list" style="max-height:60vh">'+MILESTONES.map(([id,name,desc,coins])=>'<div class="progress-box"><b>'+(p().achievements.includes(id)?'✅':'⭐')+' '+name+'</b><br><small>'+desc+' · 🪙 '+coins+'</small></div>').join('')+'</div><button id="close">Back to pets</button>');$('close').onclick=openPets}
function openPets(){
 if(!a()){openAdopt();return}stopAction();const pet=a(),lv=playerLevel(),grow=pet.seconds>=9000?100:Math.round(pet.seconds/9000*100);
 open('pets','<div class="panel-top"><h2>🐾 '+safe(p().name)+'’s pets</h2><button class="close-x" id="close">✕</button></div><div class="pet-list">'+p().pets.map(x=>'<button data-petid="'+x.id+'"><span>'+typeOf(x.species).icon+' '+safe(x.name)+' · '+safe(breedName(x.species,x.breed))+'</span><span>'+ (x.id===p().activePet?'At home':'Visit')+'</span></button>').join('')+'</div><div class="progress-box"><b>'+safe(pet.name)+'</b> · '+safe(pet.trait)+'<p>Favorite: '+({Playful:'Playing',Curious:'Walks',Sleepy:'Naps',Energetic:'Running',Affectionate:'Cuddles'})[pet.trait]+'</p><p>Friendship '+pet.friend+' • '+(pet.seconds>=9000?'Adult':pet.seconds>=2700?'Juvenile':'Baby')+'</p><div class="progress-track"><i style="width:'+grow+'%"></i></div><small>Growth '+grow+'% · 150 minutes of active play to adulthood</small></div><div class="tabs"><button id="rename">Rename</button><button id="wardrobePet">Wardrobe</button><button id="trickPet">Tricks</button><button id="milestonePet">Milestones</button><button id="adoptMore" class="primary" '+(!canAdopt()?'disabled':'')+'>'+ (canAdopt()?'Adopt a pet'+(adoptionPrice()?' · 🪙 '+adoptionPrice():' · Free'):'More pet slots at level '+([5,7,10,15,20].find(n=>n>lv)||20))+'</button></div><div class="progress-box"><b>Level '+lv+'</b> · '+p().xp+' XP · '+p().walks+' walks<br><small>'+p().discoveries.length+' park discoveries · '+Object.values(p().gameWins).reduce((n,x)=>n+Number(x||0),0)+' games completed</small></div>');
 document.querySelectorAll('[data-petid]').forEach(b=>b.onclick=()=>{changePet(b.dataset.petid);close()});$('rename').onclick=openRename;$('wardrobePet').onclick=()=>{catalogState.ownedOnly=true;catalogState.theme='All';openShop('Outfits')};$('trickPet').onclick=openTricks;$('milestonePet').onclick=openMilestones;$('adoptMore').onclick=()=>openAdopt(true);$('close').onclick=close;
}
function openTricks(){
 if(!a())return;stopAction();const pet=a();
 open('tricks','<h2>⭐ Teach '+safe(pet.name)+'</h2><p>Care for your pet to build friendship and unlock tricks.</p><div class="trick-grid">'+TRICKS.map(t=>{const unlocked=pet.friend>=t.friend&&playerLevel()>=t.level,learned=pet.tricks.includes(t.id);return '<button data-trick="'+t.id+'" '+(!unlocked?'disabled':'')+'>'+t.icon+' '+t.name+'<br><small>'+(learned?'Perform':unlocked?'Teach':'🔒 Friendship '+t.friend+' · Lv. '+t.level)+'</small></button>'}).join('')+'</div><button id="close">Back</button>');
 $('close').onclick=close;document.querySelectorAll('[data-trick]').forEach(b=>b.onclick=()=>{const t=TRICKS.find(x=>x.id===b.dataset.trick);if(!t||pet.friend<t.friend||playerLevel()<t.level)return;const isNew=!pet.tricks.includes(t.id);if(isNew){pet.tricks.push(t.id);award(15,12)}close();if(t.id==='sit')setPose('sit');else if(t.id==='bow')setPose('play');else if(t.id==='shake'){setPose('stand');particles('🐾',3)}else{$('pet').dataset.trick=t.id;happyMotion();setTimeout(()=>delete $('pet').dataset.trick,1200)}say(t.name+'!'+(isNew?' +15 🪙':''));pet.stats.happy=clamp(pet.stats.happy+5);particles('⭐');sound();save()});
}
function openGames(){
 if(!a()){openAdopt();return}stopAction();
 open('games','<div class="panel-top"><h2>🎮 Play & Learn</h2><span class="collection-badge">🪙 '+p().coins+'</span><button class="close-x" id="close">✕</button></div><div class="games-grid">'+GAMES.map(g=>'<button class="game-card" data-game="'+g.id+'"><span class="big">'+g.icon+'</span><b>'+g.name+'</b><small>'+g.group+' · '+g.desc+'</small></button>').join('')+'</div>',true);
 $('close').onclick=close;document.querySelectorAll('[data-game]').forEach(b=>b.onclick=()=>({math,count:countGame,match:memoryGame,fetch:()=>targetGame('fetch'),bubble:()=>targetGame('bubble'),find:findGame,soccer:soccerGame,obstacle:obstacleGame,sort:sortGame})[b.dataset.game]?.());
}
let miniSerial=0;
function gameHeader(title,progress){return '<div class="panel-top"><h2>'+title+'</h2><button id="gameBack" class="close-x">Back</button></div><div class="score-row"><span id="gameScore">'+progress+'</span><span>🪙 '+p().coins+'</span></div>'}
function gameBack(){const b=$('gameBack');if(b)b.onclick=()=>{miniSerial++;openGames()}}
function finishGame(id,coins,xp=20){
 const pet=a();if(!pet)return;p().gameWins[id]=(p().gameWins[id]||0)+1;pet.stats.happy=clamp(pet.stats.happy+7);pet.friend+=1;award(coins,xp);rewardSound();miniSerial++;
 open('result','<h2>🌟 Great job!</h2><div class="vet-icon">🏆</div><p>+ '+coins+' coins · + '+xp+' XP</p><p>'+safe(pet.name)+' had fun!</p><button class="primary" id="again">Play again</button><button id="gamesBack">More games</button><button id="close">Home</button>');
 $('again').onclick=()=>({math,count:countGame,match:memoryGame,fetch:()=>targetGame('fetch'),bubble:()=>targetGame('bubble'),find:findGame,soccer:soccerGame,obstacle:obstacleGame,sort:sortGame})[id]?.();$('gamesBack').onclick=openGames;$('close').onclick=close;
}
function countGame(){
 if(!a())return;const v=p(),pet=a(),level=v.count==='auto'?v.countLevel:Number(v.count),range=level===2?10:5,n=1+Math.floor(Math.random()*range),food=({cat:'🐟',rabbit:'🥕',hamster:'🌰',bird:'🌾',turtle:'🥬'})[pet.species]||'🦴';
 let ops=[n];while(ops.length<3){let x=clamp(n+Math.floor(Math.random()*7)-3,0,range+1);if(!ops.includes(x))ops.push(x)}ops.sort(()=>Math.random()-.5);const token=++miniSerial;let first=true,done=false;
 open('count','<h2>🥣 Fill the Bowl</h2><p>How many treats are there?</p><div class="treats" style="max-width:100%;word-break:break-all">'+food.repeat(n)+'</div><div class="math-choices">'+ops.map(x=>'<button data-count="'+x+'">'+x+'</button>').join('')+'</div><p class="math-note" id="countNote">Count each treat!</p><button id="gameBack">Back to games</button>');
 gameBack();document.querySelectorAll('[data-count]').forEach(b=>b.onclick=()=>{if(done||token!==miniSerial)return;const ok=Number(b.dataset.count)===n;if(first){v.countAttempts.push(ok?1:0);v.countAttempts=v.countAttempts.slice(-20);first=false}
  if(!ok){$('countNote').textContent='Try again!';save();return}
  done=true;award(5,4);v.gameWins.count=(v.gameWins.count||0)+1;if(v.count==='auto'&&v.countAttempts.length===20&&v.countAttempts.reduce((sum,i)=>sum+i,0)>=16){v.countLevel=2;v.countAttempts=[]}
  $('countNote').textContent='Great job! +5 coins';rewardSound();save();setTimeout(()=>{if(dialog==='count'&&token===miniSerial)countGame()},850);
 });
}
function memoryGame(){
 const symbols=['⚽','🦴','🧸','⭐','🎀','🚀'];const size=playerLevel()>=6?6:4,deck=symbols.slice(0,size).flatMap(x=>[x,x]).sort(()=>Math.random()-.5);
 const token=++miniSerial;let opened=[],matched=new Set(),locked=false;
 open('memory',gameHeader('🧩 Toy Match','Find all '+size+' pairs')+'<div id="memoryGrid" class="memory-grid"></div><p id="memoryNote">Tap two cards to find a match.</p>',true);gameBack();
 function draw(){const grid=$('memoryGrid');if(!grid)return;grid.innerHTML=deck.map((s,i)=>'<button data-card="'+i+'" class="'+(matched.has(i)?'matched':opened.includes(i)?'open':'')+'" '+(matched.has(i)?'disabled':'')+'>'+(matched.has(i)||opened.includes(i)?s:'🐾')+'</button>').join('');
 $('gameScore').textContent=matched.size/2+'/'+size+' pairs';
 document.querySelectorAll('[data-card]').forEach(b=>b.onclick=()=>{if(locked||token!==miniSerial)return;let i=Number(b.dataset.card);if(opened.includes(i)||matched.has(i))return;opened.push(i);draw();if(opened.length===2){locked=true;const [x,y]=opened,ok=deck[x]===deck[y];$('memoryNote').textContent=ok?'Great match!':'Try another pair.';setTimeout(()=>{if(token!==miniSerial||dialog!=='memory')return;if(ok){matched.add(x);matched.add(y);rewardSound()}opened=[];locked=false;if(matched.size===deck.length){finishGame('match',20,22);return}draw()},ok?350:650)}});
 }
 draw();
}
function targetGame(id){
 const fetch=id==='fetch',goal=fetch?10:12,token=++miniSerial;let score=0;
 open(id,gameHeader(fetch?'🎾 Fetch':'🫧 Bubble Pop','0/'+goal)+'<div class="game-board" id="targetBoard"></div><p>'+ (fetch?'Tap the ball and your pet will catch it!':'Pop the bubbles!')+'</p>',true);gameBack();
 function draw(){let board=$('targetBoard');if(!board)return;const count=fetch?1:Math.min(5,goal-score);board.innerHTML=Array.from({length:count},(_,i)=>'<button class="target" data-target="'+i+'" style="left:'+(13+Math.random()*74)+'%;top:'+(17+Math.random()*66)+'%" aria-label="'+(fetch?'Ball':'Bubble')+'">'+(fetch?'🎾':'🫧')+'</button>').join('');
 $('gameScore').textContent=score+'/'+goal;document.querySelectorAll('[data-target]').forEach(b=>b.onclick=()=>{if(token!==miniSerial||b.disabled)return;b.disabled=true;score++;rewardSound();if(score>=goal){finishGame(id,fetch?20:15,20);return}draw()});
 }draw();
}
function findGame(){
 const token=++miniSerial,spots=[...Array(12).keys()].sort(()=>Math.random()-.5),found=new Set(spots.slice(0,5)),seen=new Set();let count=0;
 open('find',gameHeader('🍪 Find the Treats','0/5 treats')+'<div id="findGrid" class="memory-grid"></div><p>Look inside each basket!</p>',true);gameBack();
 function draw(){let grid=$('findGrid');grid.innerHTML=Array.from({length:12},(_,i)=>'<button data-find="'+i+'" '+(seen.has(i)?'disabled':'')+'>'+ (seen.has(i)?(found.has(i)?'🍪':'🍃'):'🧺')+'</button>').join('');$('gameScore').textContent=count+'/5 treats';
 document.querySelectorAll('[data-find]').forEach(b=>b.onclick=()=>{if(token!==miniSerial)return;let i=Number(b.dataset.find);if(seen.has(i))return;seen.add(i);if(found.has(i)){count++;rewardSound()}if(count===5){finishGame('find',20,20);return}draw()})}draw();
}
function soccerGame(){
 const token=++miniSerial;let goals=0,blocked=1;
 open('soccer',gameHeader('⚽ Pet Soccer','0/5 goals')+'<div class="game-board" id="soccerBoard" style="background:repeating-linear-gradient(90deg,#96c47a 0,#96c47a 14%,#87b76d 14%,#87b76d 28%)"><div style="position:absolute;left:12%;right:12%;top:12%;height:45%;border:5px solid white;border-radius:8px;background:repeating-linear-gradient(0deg,#fff2 0,#fff2 2px,transparent 2px,transparent 16px)"></div><div id="goalChoices" style="position:absolute;top:24%;left:14%;right:14%;display:flex;justify-content:space-evenly"></div><div id="kickBall" style="position:absolute;left:50%;bottom:10%;font-size:48px;transform:translateX(-50%);transition:transform .3s">⚽</div></div><p id="soccerNote">Tap an open goal or swipe the ball toward it.</p>',true);gameBack();
 let busyKick=false;function round(){if(dialog!=='soccer'||token!==miniSerial)return;blocked=Math.floor(Math.random()*3);busyKick=false;$('kickBall').style.transform='translateX(-50%)';$('goalChoices').innerHTML=['⬅️','⬆️','➡️'].map((x,i)=>'<button data-goal="'+i+'" style="width:27%;min-height:55px;font-size:25px;background:'+(i===blocked?'#f1bfa3':'#e9f7ce')+'">'+(i===blocked?'🧤':x)+'</button>').join('');$('gameScore').textContent=goals+'/5 goals';document.querySelectorAll('[data-goal]').forEach(b=>b.onclick=()=>kick(Number(b.dataset.goal)))}
 function kick(i){if(busyKick||token!==miniSerial)return;busyKick=true;$('kickBall').style.transform='translate('+((i-1)*120-24)+'px,-105px) scale(.6)';if(i===blocked){$('soccerNote').textContent='Good try! Try the open side.'}else{goals++;$('soccerNote').textContent='GOAL!';rewardSound()}setTimeout(()=>{if(dialog!=='soccer'||token!==miniSerial)return;if(goals>=5)finishGame('soccer',25,25);else round()},500)}
 let touch=null;$('soccerBoard').addEventListener('pointerdown',e=>{if(e.target.closest('[data-goal]'))return;touch={x:e.clientX,y:e.clientY};$('soccerBoard').setPointerCapture(e.pointerId)});$('soccerBoard').addEventListener('pointerup',e=>{if(!touch)return;const dx=e.clientX-touch.x;touch=null;kick(dx<-30?0:dx>30?2:1)});round();
}
function obstacleGame(){
 const token=++miniSerial;let stage=0,jumping=false;
 open('obstacle',gameHeader('🏁 Obstacle Course','0/6 jumps')+'<div class="game-board" style="background:#a5d793"><div style="position:absolute;left:0;right:0;bottom:20%;height:18%;background:#b99463;border-top:4px solid #e8c797"></div><div id="jumper" style="position:absolute;left:25%;bottom:24%;font-size:48px;transition:transform .25s">'+typeOf(a().species).icon+'</div><div id="obstacleItem" style="position:absolute;left:50%;bottom:25%;font-size:40px;transition:transform .25s">🪵</div></div><button class="primary" id="jumpButton" style="min-height:54px;font-size:22px">⬆️ Jump!</button><p>Help your pet jump each obstacle. No rush!</p>',true);gameBack();
 $('jumpButton').onclick=()=>{if(jumping||token!==miniSerial)return;jumping=true;$('jumper').style.transform='translate(65px,-65px) rotate(-8deg)';$('obstacleItem').style.transform='translateX(-150px)';rewardSound();setTimeout(()=>{if(dialog!=='obstacle'||token!==miniSerial)return;stage++;if(stage>=6){finishGame('obstacle',20,22);return}$('gameScore').textContent=stage+'/6 jumps';$('jumper').style.transform='';$('obstacleItem').style.transform='';$('obstacleItem').textContent=['🪵','🪨','🧱','🌿'][stage%4];jumping=false},450)};
}
function sortGame(){
 const options=[['🐶','🦴','Dog'],['🐱','🐟','Cat'],['🐰','🥕','Rabbit'],['🐹','🌰','Hamster'],['🐦','🌾','Bird'],['🐢','🥬','Turtle']];
 const token=++miniSerial;let index=0,deck=options.slice().sort(()=>Math.random()-.5),locked=false;
 open('sort',gameHeader('🍎 Food Sort','0/6 matches')+'<div style="text-align:center;font-size:65px" id="sortPet"></div><p id="sortPrompt" style="text-align:center;font-size:18px;font-weight:800"></p><div class="food-choices" id="foodChoices"></div><p id="sortNote" class="math-note" style="text-align:center">Choose the matching pretend treat.</p>',true);gameBack();
 function round(){locked=false;const [animal,food,name]=deck[index];$('sortPet').textContent=animal;$('sortPrompt').textContent='Which pretend treat matches the '+name+'?';$('gameScore').textContent=index+'/6 matches';const opts=[food,...options.filter(x=>x[1]!==food).sort(()=>Math.random()-.5).slice(0,2).map(x=>x[1])].sort(()=>Math.random()-.5);$('foodChoices').innerHTML=opts.map(x=>'<button data-food="'+x+'">'+x+'</button>').join('');
 document.querySelectorAll('[data-food]').forEach(b=>b.onclick=()=>{if(locked||token!==miniSerial)return;if(b.dataset.food!==food){$('sortNote').textContent='Try again!';return}locked=true;rewardSound();$('sortNote').textContent='Well done!';setTimeout(()=>{if(dialog!=='sort'||token!==miniSerial)return;index++;if(index>=6)finishGame('sort',20,22);else round()},450)})}
 round();
}
function openSettings(){
 stopAction();const v=p();
 open('settings','<h2>⚙️ Parent settings</h2><p>Settings apply to '+safe(v.name)+'.</p><div class="toggle">Background music <button id="mt">'+(v.music?'On':'Off')+'</button></div><div class="settings-range"><label>Music volume</label><input id="musicVolume" type="range" min="0" max="100" value="'+v.musicVolume+'"></div><div class="toggle">Pet sounds <button id="et">'+(v.effects?'On':'Off')+'</button></div><div class="settings-range"><label>Sound volume</label><input id="effectVolume" type="range" min="0" max="100" value="'+v.effectVolume+'"></div><div class="toggle">Addition <select id="difficulty"><option value="auto">Automatic</option><option value="1">Within 5 (pictures)</option><option value="2">Within 10 (pictures)</option><option value="4">Within 10 (numbers)</option><option value="3">Within 20</option></select></div><div class="toggle">Counting <select id="countDifficulty"><option value="auto">Automatic</option><option value="1">Count to 5</option><option value="2">Count to 10</option></select></div><button id="exportSave">Export save</button><button id="importSave">Import save</button><input id="importFile" type="file" accept=".json,application/json" hidden><p id="saveNote" class="note">Your pets are saved on this device; they do not get hungry while the game is closed.</p><button class="primary" id="close">Done</button>');
 $('difficulty').value=v.math;$('difficulty').onchange=e=>{v.math=e.target.value;save()};$('countDifficulty').value=v.count;$('countDifficulty').onchange=e=>{v.count=e.target.value;save()};
 $('mt').onclick=()=>{v.music=!v.music;audioStart();save();openSettings()};$('et').onclick=()=>{v.effects=!v.effects;save();openSettings()};
 $('musicVolume').oninput=e=>{v.musicVolume=Number(e.target.value);audioStart();save()};$('effectVolume').oninput=e=>{v.effectVolume=Number(e.target.value);save()};
 $('exportSave').onclick=()=>{save();const blob=new Blob([JSON.stringify({schema:3,profiles,current},null,2)],{type:'application/json'}),url=URL.createObjectURL(blob),link=document.createElement('a');link.href=url;link.download='pocket-paws-save.json';link.click();setTimeout(()=>URL.revokeObjectURL(url),1000);$('saveNote').textContent='Save file exported.'};
 $('importSave').onclick=()=>$('importFile').click();$('importFile').onchange=async e=>{const f=e.target.files?.[0];if(!f)return;const note=$('saveNote');if(f.size>2e6){note.textContent='This file is too large.';return}try{const data=JSON.parse(await f.text());if(!Array.isArray(data.profiles)||data.profiles.length!==3||!data.profiles.every(x=>x&&typeof x==='object'&&typeof x.name==='string'))throw Error('Not a Pocket Paws save');if(!window.confirm('Replace all three profiles on this device with this saved copy?'))return;stopAction();profiles=Array.from({length:3},(_,i)=>migrate(data.profiles[i],i));current=clamp(Number(data.current)||0,0,2);save();sceneLocation='home';if(a()){changePet(p().activePet);close()}else{renderLocation();openAdopt()}audioStart()}catch{note.textContent='Could not open that save. Your current progress is unchanged.'}};
 $('close').onclick=close;
}
$('settingsBtn').onclick=()=>openSettings();
