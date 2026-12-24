'use strict';
// Shared progression/catalog data. All purchases use earnable in-game coins.
const MAX_LEVEL=25;
const PET_TYPES=[
 {id:'dog',name:'Dog',baby:'Puppy',icon:'🐶',level:1,breeds:[['golden','Golden Retriever'],['lab','Black Labrador'],['dalmatian','Dalmatian']]},
 {id:'cat',name:'Cat',baby:'Kitten',icon:'🐱',level:1,breeds:[['tabby','Orange Tabby'],['calico','Calico'],['siamese','Siamese']]},
 {id:'rabbit',name:'Rabbit',baby:'Bunny',icon:'🐰',level:7,breeds:[['bunny','Floppy-eared Bunny']]},
 {id:'hamster',name:'Hamster',baby:'Hamster',icon:'🐹',level:10,breeds:[['hamster','Golden Hamster']]},
 {id:'bird',name:'Bird',baby:'Parakeet',icon:'🐦',level:15,breeds:[['parakeet','Turquoise Parakeet']]},
 {id:'turtle',name:'Turtle',baby:'Turtle',icon:'🐢',level:20,breeds:[['turtle','Green Turtle']]}
];
const typeOf=id=>PET_TYPES.find(t=>t.id===id)||PET_TYPES[0];
const breedName=(species,breed)=>typeOf(species).breeds.find(x=>x[0]===breed)?.[1]||typeOf(species).breeds[0][1];
const traits=['Playful','Curious','Sleepy','Energetic','Affectionate'];
const levelFor=xp=>Math.min(MAX_LEVEL,1+Math.floor(Math.sqrt(Math.max(0,xp)/26)));
const xpForLevel=l=>26*(l-1)**2;
const petSlots=l=>l>=20?6:l>=15?5:l>=10?4:l>=7?3:l>=5?2:1;
const HOMES=[
 {id:'cottage',name:'Starter Cottage',theme:'Cozy',price:0,level:1,src:'assets/cottage.png',cell:null},
 {id:'rainbow-home',name:'Rainbow Retreat',theme:'Rainbow',price:750,level:3,src:'assets/homes.webp',cell:0},
 {id:'sports-home',name:'All-Star Clubhouse',theme:'Sports',price:750,level:3,src:'assets/homes.webp',cell:1},
 {id:'woodland-home',name:'Woodland Cabin',theme:'Cozy',price:1000,level:5,src:'assets/homes.webp',cell:2},
 {id:'royal-home',name:'Royal Palace',theme:'Rainbow',price:2000,level:10,src:'assets/homes.webp',cell:3},
 {id:'champion-home',name:"Champion's Penthouse",theme:'Sports',price:2000,level:10,src:'assets/extras.webp',cell:0},
 {id:'space-home',name:'Starship Suite',theme:'Adventure',price:1750,level:12,src:'assets/extras.webp',cell:1}
].map(x=>({...x,category:'Home'}));
const PARKS=[
 {id:'neighborhood',name:'Neighborhood Park',theme:'Cozy',price:0,level:1,src:'assets/parks.webp',cell:0},
 {id:'rainbow-park',name:'Rainbow Gardens',theme:'Rainbow',price:750,level:3,src:'assets/parks.webp',cell:1},
 {id:'sports-park',name:'All-Star Sports Park',theme:'Sports',price:750,level:3,src:'assets/parks.webp',cell:2},
 {id:'beach',name:'Sunny Shores',theme:'Adventure',price:1000,level:6,src:'assets/parks.webp',cell:3},
 {id:'forest',name:'Enchanted Forest',theme:'Cozy',price:1500,level:12,src:'assets/extras.webp',cell:2},
 {id:'winter',name:'Winter Wonderland',theme:'Cozy',price:1500,level:12,src:'assets/extras.webp',cell:3}
].map(x=>({...x,category:'Park'}));
const OUTFITS=[
 ['unicorn','Unicorn Horn','Rainbow',180,1,'head',0,'🦄','#e7a8ed'],
 ['crown','Princess Crown','Rainbow',250,2,'head',1,'👑','#e6b74c'],
 ['football','Football Helmet','Sports',180,1,'head',2,'🏈','#3978b1'],
 ['baseball','Baseball Cap','Sports',100,1,'head',3,'🧢','#ba4543'],
 ['bow','Sparkly Bow','Rainbow',100,1,'head',4,'🎀','#ed86ba'],
 ['wizard','Wizard Hat','Adventure',220,3,'head',5,'⭐','#7f72d4'],
 ['astronaut','Space Helmet','Adventure',400,6,'head',6,'🚀','#d8ecee'],
 ['pirate','Pirate Hat','Adventure',250,4,'head',7,'🏴‍☠️','#342f32'],
 ['rainbow-collar','Rainbow Collar','Rainbow',50,1,'collar',null,'🌈','#ec7caf'],
 ['heart-collar','Heart Collar','Rainbow',70,1,'collar',null,'💗','#ed7196'],
 ['star-collar','Star Collar','Adventure',75,1,'collar',null,'⭐','#eac64b'],
 ['blue-collar','All-Star Collar','Sports',50,1,'collar',null,'🏅','#2c81bf'],
 ['green-collar','Forest Collar','Cozy',50,1,'collar',null,'🍃','#499863'],
 ['purple-collar','Purple Collar','Cozy',50,1,'collar',null,'💜','#9c73d0'],
 ['football-jersey','Football Jersey','Sports',150,1,'body',null,'🏈','#6e55a0'],
 ['hockey-jersey','Hockey Sweater','Sports',200,2,'body',null,'🏒','#1e8064'],
 ['baseball-jersey','Baseball Jersey','Sports',170,2,'body',null,'⚾','#284d76'],
 ['soccer-jersey','Soccer Jersey','Sports',150,1,'body',null,'⚽','#ed8f48'],
 ['basketball-jersey','Basketball Jersey','Sports',175,2,'body',null,'🏀','#c85637'],
 ['custom-jersey','Design a Jersey','Sports',220,3,'body',null,'🏆','#178e9b'],
 ['rainbow-scarf','Rainbow Scarf','Rainbow',150,1,'body',null,'🌈','#cb80d9'],
 ['fairy-wings','Fairy Wings','Rainbow',250,3,'body',null,'🦋','#dac3ed'],
 ['unicorn-suit','Unicorn Costume','Rainbow',350,4,'body',null,'🦄','#f0c5e7'],
 ['princess-cape','Royal Cape','Rainbow',240,3,'body',null,'👑','#ce69a4'],
 ['superhero','Superhero Cape','Adventure',220,3,'body',null,'🦸','#d04d50'],
 ['dino','Dinosaur Costume','Adventure',300,4,'body',null,'🦕','#68a965'],
 ['space-suit','Space Suit','Adventure',350,5,'body',null,'🚀','#d7dbe2'],
 ['explorer-scarf','Explorer Bandana','Adventure',100,1,'collar',null,'🧭','#c78540'],
 ['winter-scarf','Winter Scarf','Cozy',150,2,'body',null,'🧣','#bc5d5c'],
 ['flower-crown','Flower Crown','Cozy',140,2,'head',null,'🌼','#e7c651'],
 ['sunglasses','Sunny Sunglasses','Adventure',130,2,'head',null,'🕶️','#3a3d4d'],
 ['sports-band','Sports Headband','Sports',90,1,'head',null,'🏅','#65a9c8']
].map(([id,name,theme,price,level,slot,art,icon,color])=>({id,name,theme,price,level,slot,art,icon,color,category:'Outfits'}));
const DECOR=[
 ['rainbow-bed','Rainbow Bed','Rainbow',250,1,'bed',8,'🛏️','#e6a5dd'],
 ['sports-bed','All-Star Bed','Sports',250,1,'bed',9,'🛏️','#2e5a88'],
 ['woodland-bed','Leafy Bed','Cozy',220,2,'bed',10,'🛏️','#7ea363'],
 ['royal-bed','Royal Cushion','Rainbow',500,5,'bed',11,'🛏️','#d6b260'],
 ['rainbow-rug','Rainbow Cushion','Rainbow',200,2,'rug',12,'🌈','#eda6dd'],
 ['sports-rug','Sports Ball Rug','Sports',200,2,'rug',13,'🏀','#426c93'],
 ['pink-bowl','Pink Food Bowl','Rainbow',100,1,'bowl',14,'🥣','#e888bc'],
 ['blue-bowl','Blue Water Bowl','Sports',100,1,'bowl',15,'💧','#5daece'],
 ['ball','Soccer Ball','Sports',100,1,'toy',null,'⚽','#eeeeee'],
 ['football-toy','Football Toy','Sports',100,1,'toy',null,'🏈','#b97947'],
 ['hockey-toy','Hockey Puck','Sports',125,2,'toy',null,'🏒','#3f5268'],
 ['unicorn-plush','Unicorn Plush','Rainbow',150,1,'toy',null,'🦄','#e4b8eb'],
 ['teddy','Teddy Bear','Cozy',120,1,'toy',null,'🧸','#b58a58'],
 ['rocket-toy','Toy Rocket','Adventure',170,3,'toy',null,'🚀','#ce6e55'],
 ['star-rug','Star Rug','Adventure',230,3,'rug',null,'⭐','#9171bf'],
 ['heart-rug','Heart Rug','Rainbow',220,2,'rug',null,'💗','#eb83a4'],
 ['garden-rug','Garden Rug','Cozy',200,2,'rug',null,'🌿','#75a667'],
 ['pennant','Team Pennant','Sports',175,3,'wall',null,'🏆','#397cb3'],
 ['rainbow-art','Rainbow Wall Art','Rainbow',175,3,'wall',null,'🌈','#cf86c7'],
 ['star-art','Star Wall Art','Adventure',200,3,'wall',null,'🌟','#a78acb']
].map(([id,name,theme,price,level,slot,art,icon,color])=>({id,name,theme,price,level,slot,art,icon,color,category:'Furniture'}));
const CATALOG=[...OUTFITS,...DECOR,...HOMES,...PARKS];
const itemBy=id=>CATALOG.find(x=>x.id===id);
const TRICKS=[
 {id:'sit',name:'Sit',icon:'🐾',friend:3,level:1},
 {id:'shake',name:'Shake',icon:'🤝',friend:8,level:2},
 {id:'jump',name:'Jump',icon:'⬆️',friend:14,level:3},
 {id:'spin',name:'Spin',icon:'🔄',friend:20,level:4},
 {id:'bow',name:'Take a Bow',icon:'💚',friend:28,level:5},
 {id:'dance',name:'Dance',icon:'💃',friend:40,level:7},
 {id:'roll',name:'Roll Over',icon:'🌟',friend:55,level:9}
];
const GAMES=[
 {id:'math',name:'Treat Time',icon:'🦴',desc:'Addition',group:'Learn'},
 {id:'count',name:'Fill the Bowl',icon:'🥣',desc:'Counting',group:'Learn'},
 {id:'match',name:'Toy Match',icon:'🧩',desc:'Memory matching',group:'Learn'},
 {id:'fetch',name:'Fetch',icon:'🎾',desc:'Catch ten balls',group:'Play'},
 {id:'bubble',name:'Bubble Pop',icon:'🫧',desc:'Pop twelve bubbles',group:'Play'},
 {id:'find',name:'Find the Treats',icon:'🍪',desc:'Search the room',group:'Play'},
 {id:'soccer',name:'Pet Soccer',icon:'⚽',desc:'Score five goals',group:'Play'},
 {id:'obstacle',name:'Obstacle Course',icon:'🏁',desc:'Tap to jump',group:'Play'},
 {id:'sort',name:'Food Sort',icon:'🍎',desc:'Match food to its animal',group:'Learn'}
];
