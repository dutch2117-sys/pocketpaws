'use strict';
const fs=require('fs'),vm=require('vm'),assert=require('assert');
const html=fs.readFileSync('index.html','utf8');
const sources=['content.js','game.js','activities.js'].map(n=>fs.readFileSync(''+n,'utf8'));
function harness(stored){
 const elements=new Map(), intervals=[],timeouts=[],events={},dataNodes=[];let locationNodes=[];
 function attributes(tag){return [...tag.matchAll(/([\w-]+)="([^"]*)"/g)].map(a=>[a[1],a[2]])}
 function parse(txt,owner){const tags=[...txt.matchAll(/<(?:button|div|span|canvas|input|select|nav|section|header|main|audio)\b[^>]*>/gi)];for(let [,] of []){};for(const m of tags){const at=Object.fromEntries(attributes(m[0])),n=at.id?get(at.id):mk('');for(const [k,v] of Object.entries(at)){if(k.startsWith('data-'))n.dataset[k.slice(5).replace(/-([a-z])/g,(_,c)=>c.toUpperCase())]=v;else if(k==='class')n.className=v;else if(k==='placeholder'||k==='value')n[k]=v}if(/\bdisabled(?:\s|>)/.test(m[0]))n.disabled=true;else n.disabled=false;if(Object.keys(n.dataset).length)dataNodes.push({n,owner})}}
 function mk(id){let markup='';const n={id,style:{setProperty(){}},dataset:{},textContent:'',value:'',placeholder:'',className:'',classList:{add(){},remove(){},toggle(){}},addEventListener(){},setAttribute(){},getBoundingClientRect(){return {left:0,top:0,width:1024,height:560}},getContext(){return {imageSmoothingEnabled:false,clearRect(){},save(){},restore(){},translate(){},scale(){},drawImage(){}}},appendChild(){},play(){return Promise.resolve()},pause(){},closest(){return null},setPointerCapture(){},hasPointerCapture(){return false},click(){this.onclick?.({stopPropagation(){},preventDefault(){},target:this})},remove(){},offsetWidth:100};Object.defineProperty(n,'innerHTML',{get:()=>markup,set:v=>{markup=String(v);for(let i=dataNodes.length-1;i>=0;i--)if(dataNodes[i].owner===id||(id==='panel'&&dataNodes[i].owner!=='root'&&dataNodes[i].owner!=='collectLayer'))dataNodes.splice(i,1);parse(markup,id)}});return n}
 const get=id=>{if(!elements.has(id))elements.set(id,mk(id));return elements.get(id)};
 const qAll=sel=>{const m=sel.match(/\[data-([\w-]+)(?:="([^"]*)")?\]/);if(!m)return [];const k=m[1].replace(/-([a-z])/g,(_,c)=>c.toUpperCase());return dataNodes.map(x=>x.n).filter(n=>n.dataset[k]!=null&&(m[2]==null||n.dataset[k]===m[2]))};
 const doc={hidden:false,getElementById:get,createElement:tag=>mk(tag),addEventListener(){},querySelector:sel=>qAll(sel)[0]||get(sel),querySelectorAll:qAll};
 let storage=stored?JSON.stringify(stored):null;
 const sandbox={document:doc,window:{addEventListener:(type,fn)=>events[type]=fn,location:{protocol:'file:',hostname:''},confirm:()=>true},navigator:{},localStorage:{getItem:()=>storage,setItem:(k,v)=>storage=v},Image:class{constructor(){this.complete=false;this.naturalWidth=0}},requestAnimationFrame(){},setInterval(fn){intervals.push(fn)},setTimeout(fn){timeouts.push(fn);return timeouts.length},clearTimeout(){},performance:{now:()=>0},console,Math,Date,JSON,Blob,URL};
 parse(html,'root');vm.createContext(sandbox);for(const src of sources)vm.runInContext(src,sandbox);events.DOMContentLoaded();
 function run(expr){return vm.runInContext(expr,sandbox)}
 function click(sel,value){let n=qAll(sel).find(x=>value===undefined||Object.values(x.dataset).includes(String(value)));assert(n,'missing '+sel+' '+value);n.click()}
 function flush(){for(let i=0;i<timeouts.length;i++){try{timeouts[i]()}catch(e){if(!String(e).includes('remove is not a function'))throw e}}timeouts.length=0}
 return {run,get,click,qAll,doc,intervals,timeouts,flush,saved:()=>JSON.parse(storage)};
}
let g=harness();assert.equal(g.run('dialog'),'adopt');assert.equal(g.run('p().pets.length'),0);
g.click('[data-species]','cat');g.click('[data-breed]','calico');g.get('newPetName').value='Mochi';g.get('adoptNow').onclick();
assert.equal(g.run('a().species'),'cat');assert.equal(g.run('a().breed'),'calico');assert.equal(g.run('a().name'),'Mochi');assert.equal(g.run('dialog'),null);
assert.equal(g.saved().profiles[0].pets[0].species,'cat');
g.run('walkTo(80,80)');assert.equal(g.run('pose'),'walk');assert.equal(g.run('facing'),1);
for(let t=0;t<280;t++)g.run('loop('+ (1000+t*16)+')');
assert.equal(g.run('pos.x'),80);assert.equal(g.run('motion'),null);g.run('walkTo(30,70)');assert.equal(g.run('facing'),-1);g.run('cancelMotion()');
g.run("gain('hunger',20,3,'🍖','Yum',false)");assert.equal(g.run('a().stats.hunger'),92);assert.equal(g.run('p().coins'),203);
g.run("openShop('Outfits')");assert(g.get('panel').innerHTML.includes('Unicorn Horn'));
assert.equal(g.run("buyItem('rainbow-collar')"),true);assert(g.run("p().owned.includes('rainbow-collar')"));assert.equal(g.run('a().outfit.collar'),'rainbow-collar');
assert.equal(g.run("buyItem('rainbow-collar')"),false);g.run("equip(itemBy('rainbow-collar'))");assert.equal(g.run('a().outfit.collar'),null);
g.run('p().xp=xpForLevel(10);p().coins=5000');
assert.equal(g.run("buyItem('rainbow-home')"),true);assert.equal(g.run('p().home'),'rainbow-home');assert.equal(g.run("buyItem('sports-bed')"),true);assert.equal(g.run('p().decor.bed'),'sports-bed');assert.equal(g.run("buyItem('sports-park')"),true);
g.run("close();switchLocation('park')");assert(g.run('inPark()'));assert.equal(g.run('walkItems.length'),8);
for(let i=0;i<5;i++)g.run('pos={x:walkItems['+i+'].x,y:walkItems['+i+'].y};checkCollect()');
assert.equal(g.run('p().walks'),1);assert.equal(g.run('walkCompleted'),true);assert(g.run('p().discoveries.length')>=5);
g.run("switchLocation('home');a().sick='Sniffles';a().stats.health=75;openVet()");g.get('treat').onclick();g.get('treat').onclick();g.get('treat').onclick();assert.equal(g.run('a().sick'),null);assert.equal(g.run('a().stats.health'),100);
g.run("a().friend=20;openTricks()");g.click('[data-trick]','sit');assert(g.run("a().tricks.includes('sit')"));
g.run("openAdopt(true)");g.click('[data-species]','rabbit');g.get('newPetName').value='Clover';g.get('adoptNow').onclick();assert.equal(g.run('a().species'),'rabbit');assert.equal(g.run('p().pets.length'),2);
g.run('math()');let ans=g.run('question.ans'),bal=g.run('p().coins');g.click('[data-answer]',ans);assert.equal(g.run('p().coins'),bal+5);
g.run("targetGame('fetch')");for(let i=0;i<10;i++)g.click('[data-target]',0);assert.equal(g.run('dialog'),'result');assert.equal(g.run('p().gameWins.fetch'),1);
g.run("targetGame('bubble')");for(let i=0;i<12;i++)g.click('[data-target]',0);assert.equal(g.run('p().gameWins.bubble'),1);

g.run('countGame()');const countMarkup=g.get('panel').innerHTML, treats=countMarkup.match(/class="treats"[^>]*>([^<]+)/)[1];let count=Array.from(treats).length;let countBal=g.run('p().coins');g.click('[data-count]',count);assert.equal(g.run('p().coins'),countBal+5);
g.run('findGame()');for(let i=0;i<12&&g.run('dialog')==='find';i++)g.click('[data-find]',i);assert.equal(g.run('p().gameWins.find'),1);
g.run('soccerGame()');for(let i=0;i<5;i++){const m=g.get('goalChoices').innerHTML.match(/data-goal="(\d)"[^>]*>🧤/);assert(m);const goal=(Number(m[1])+1)%3;g.click('[data-goal]',goal);g.timeouts.pop()()}assert.equal(g.run('p().gameWins.soccer'),1);
g.run('obstacleGame()');for(let i=0;i<6;i++){g.get('jumpButton').onclick();g.timeouts.pop()()}assert.equal(g.run('p().gameWins.obstacle'),1);
g.run('sortGame()');for(let i=0;i<6;i++){const food=({'Dog':'🦴','Cat':'🐟','Rabbit':'🥕','Hamster':'🌰','Bird':'🌾','Turtle':'🥬'})[g.get('sortPrompt').textContent.replace('Which pretend treat matches the ','').replace('?','')];assert(food);g.click('[data-food]',food);g.timeouts.pop()()}assert.equal(g.run('p().gameWins.sort'),1);
g.run('memoryGame()');const remaining=new Set(Array.from({length:12},(_,i)=>i));while(remaining.size&&g.run('dialog')==='memory'){const i=[...remaining][0];let matched=false;for(const j of [...remaining].slice(1)){const before=g.get('gameScore').textContent;g.click('[data-card]',i);g.click('[data-card]',j);g.timeouts.pop()();if(g.run('dialog')==='result'||g.get('gameScore').textContent!==before){remaining.delete(i);remaining.delete(j);matched=true;break}}assert(matched)}assert.equal(g.run('p().gameWins.match'),1);
g.run("close();a().stats.clean=30;startAction('bath')");for(let i=0;i<12;i++)g.run('lastScrub=0;scrub()');assert.equal(g.run('a().stats.clean'),64);assert.equal(g.run('mode'),null);

g.run('openSettings()');assert(g.get('panel').innerHTML.includes('Export save'));
let seconds=g.run('a().seconds');g.doc.hidden=true;g.intervals[0]();assert.equal(g.run('a().seconds'),seconds);g.doc.hidden=false;g.intervals[0]();assert.equal(g.run('a().seconds'),seconds+1);
g.run('current=1');assert.equal(g.run('p().pets.length'),0);assert.equal(g.run('p().coins'),200);
let old=harness({schema:2,current:0,profiles:[{name:'Kid',coins:321,level:2,pets:[{id:'old-1',species:'dog',name:'Buddy',friend:17,seconds:212,stats:{hunger:61,thirst:58,happy:90,clean:87,energy:69}}],activePet:'old-1'}]});
assert.equal(old.run('a().name'),'Buddy');assert.equal(old.run('a().breed'),'golden');assert.equal(old.run('a().stats.hunger'),61);assert.equal(old.run('a().stats.health'),100);assert.equal(old.run('p().coins'),321);assert.equal(old.run('a().friend'),17);assert.equal(old.run('p().level'),2);assert.equal(old.run('p().legacyFreeSecond'),true);
let old1=harness({current:0,profiles:[{name:'Kid',pet:'Buddy',coins:321,friend:17,seconds:212,stats:{hunger:61,thirst:58,happy:90,clean:87,energy:69},math:'auto',attempts:[1,0],level:2}]});assert.equal(old1.run('a().name'),'Buddy');assert.equal(old1.run('p().coins'),321);
console.log('PASS: new game, breed adoption, legacy v0.1/v0.2 saves, movement, care, XP, store purchase/equip, home/park selection, park collection, vet, tricks, multiple pets/species, all nine mini-games, staged bath, settings, background pause, profile isolation.');
