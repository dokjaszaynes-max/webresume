// SPACE FLAPPY - complete game
const canvas = document.getElementById("game");
const ctx = canvas.getContext("2d");
const W = canvas.width, H = canvas.height;
const $ = id => document.getElementById(id);

const skins = [
  {id:"skull", name:"Skull", file:"assets/skull.png", price:0},
  {id:"shark", name:"Shark", file:"assets/shark.png", price:0}
];
const images = {};
skins.forEach(s => { images[s.id] = new Image(); images[s.id].src = s.file; });

let coins = Number(localStorage.getItem("spaceFlappyCoins") || 0);
let unlocked = JSON.parse(localStorage.getItem("spaceFlappyUnlocked") || '["skull","shark"]');
let equipped = localStorage.getItem("spaceFlappyEquipped") || "skull";
if (!unlocked.includes("skull")) unlocked.push("skull");
if (!unlocked.includes("shark")) unlocked.push("shark");

let state = "menu";
let bird, poles, crystals, score, runCoins, runCrystals, distance, speed, frame, lastTime;
let stars = Array.from({length:100}, () => ({x:Math.random()*W,y:Math.random()*H,r:Math.random()*1.8+.4,a:Math.random()*.7+.2}));
let planets = [
  {x:720,y:115,r:62,c:"#6b4ac7",ring:true},
  {x:90,y:420,r:37,c:"#2c9ba8",ring:false}
];

function save(){
  localStorage.setItem("spaceFlappyCoins", coins);
  localStorage.setItem("spaceFlappyUnlocked", JSON.stringify(unlocked));
  localStorage.setItem("spaceFlappyEquipped", equipped);
}
function updateWallets(){
  $("menu-coins").textContent = coins;
  $("shop-coins").textContent = coins;
}
function currentSkin(){ return skins.find(s=>s.id===equipped) || skins[0]; }
function showScreen(which){
  $("main-menu").classList.toggle("hidden", which!=="menu");
  $("shop-screen").classList.toggle("hidden", which!=="shop");
  $("result-screen").classList.toggle("hidden", which!=="result");
  $("hud").classList.toggle("hidden", which!=="game");
  state=which;
}
function renderMenu(){
  updateWallets();
  $("menu-bird").src=currentSkin().file;
  $("result-bird").src=currentSkin().file;
  $("selected-name").textContent=currentSkin().name.toUpperCase()+" SKIN";
}
function renderShop(){
  updateWallets();
  const list=$("skin-list"); list.innerHTML="";
  skins.forEach(s=>{
    const owned=unlocked.includes(s.id), active=equipped===s.id;
    const card=document.createElement("div"); card.className="skin-card";
    const img=document.createElement("img"); img.src=s.file; img.alt=s.name;
    const title=document.createElement("h3"); title.textContent=s.name;
    const btn=document.createElement("button");
    btn.textContent=active?"EQUIPPED":owned?"EQUIP":`BUY ${s.price}`;
    btn.disabled=active;
    btn.onclick=()=>{
      if(!owned){
        if(coins<s.price){btn.textContent="NOT ENOUGH COINS";return;}
        coins-=s.price; unlocked.push(s.id);
      }
      equipped=s.id; save(); renderShop(); renderMenu();
    };
    card.append(img,title,btn); list.append(card);
  });
}
function startGame(){
  score=0; runCoins=0; runCrystals=0; distance=0; speed=270; frame=0;
  bird={x:190,y:H/2,vy:0,r:24,rotation:0};
  poles=[]; crystals=[];
  for(let i=0;i<4;i++) addPole(W+180+i*245);
  $("score").textContent="0"; $("run-coins").textContent="0"; $("run-crystals").textContent="0";
  showScreen("game"); lastTime=performance.now();
}
function addPole(x){
  const gap=190;
  const center=155+Math.random()*(H-310);
  poles.push({x,center,gap,passed:false, crystalSpawned:false});
}
function flap(){
  if(state=== "game")bird.vy=-390;
}
function addCoins(n){
  coins+=n; runCoins+=n; save(); updateWallets();
  $("run-coins").textContent=runCoins;
}
function endGame(){
  if(state!=="game")return;
  showScreen("result");
  $("distance").textContent=Math.floor(distance)+" m";
  $("final-score").textContent=score;
  $("final-coins").textContent=runCoins;
  $("final-crystals").textContent=runCrystals;
  $("result-message").textContent=score>=30?"ASTRO PILOT! AMAZING FLIGHT!":score>=10?"NICE FLIGHT, PILOT!":"GOOD TRY, PILOT!";
}
function collectCrystal(c){
  c.collected=true; runCrystals++; addCoins(5);
  $("run-crystals").textContent=runCrystals;
}
function update(dt){
  if(state!=="game")return;
  frame+=dt; speed=Math.min(430,270+score*3);
  bird.vy+=950*dt; bird.y+=bird.vy*dt;
  bird.rotation=Math.min(.9,Math.max(-.5,bird.vy/500));
  distance+=speed*dt*.12;
  poles.forEach(p=>{
    p.x-=speed*dt;
    if(!p.passed && p.x+54<bird.x){
      p.passed=true; score++; $("score").textContent=score;
      if(score%3===0)addCoins(1);
      if(score%10===0 && !p.crystalSpawned){
        crystals.push({x:W+70,y:p.center,r:15,collected:false,missed:false,spin:0});
        p.crystalSpawned=true;
      }
    }
    const bx=bird.x, by=bird.y, br=bird.r*.72;
    if(bx+br>p.x && bx-br<p.x+54){
      if(by-br<p.center-p.gap/2 || by+br>p.center+p.gap/2) endGame();
    }
  });
  if(poles.length && poles[0].x<-70){poles.shift();addPole(poles[poles.length-1].x+245);}
  crystals.forEach(c=>{
    c.x-=speed*dt; c.spin+=dt*4;
    if(!c.collected && !c.missed && Math.hypot(c.x-bird.x,c.y-bird.y)<bird.r+15)collectCrystal(c);
    if(c.x<bird.x-40 && !c.collected)c.missed=true;
  });
  crystals=crystals.filter(c=>c.x>-40&&!c.collected&&!c.missed);
  if(bird.y-bird.r<0 || bird.y+bird.r>H)endGame();
}
function drawBackground(){
  const g=ctx.createLinearGradient(0,0,0,H);g.addColorStop(0,"#080b2b");g.addColorStop(1,"#171044");
  ctx.fillStyle=g;ctx.fillRect(0,0,W,H);
  stars.forEach(s=>{
    s.x-=18*(1/60);if(s.x<0)s.x=W;
    ctx.globalAlpha=s.a;ctx.fillStyle="#fff";ctx.beginPath();ctx.arc(s.x,s.y,s.r,0,Math.PI*2);ctx.fill();
  });ctx.globalAlpha=1;
  planets.forEach(p=>{
    ctx.save();ctx.translate(p.x,p.y);
    if(p.ring){ctx.strokeStyle="#c5a4ff88";ctx.lineWidth=9;ctx.beginPath();ctx.ellipse(0,0,p.r*1.6,p.r*.42,-.25,0,Math.PI*2);ctx.stroke();}
    const pg=ctx.createRadialGradient(-p.r*.3,-p.r*.4,2,0,0,p.r);pg.addColorStop(0,"#ffffff");pg.addColorStop(.18,p.c);pg.addColorStop(1,"#11133e");
    ctx.fillStyle=pg;ctx.beginPath();ctx.arc(0,0,p.r,0,Math.PI*2);ctx.fill();ctx.restore();
  });
}
function drawPole(p){
  const top=p.center-p.gap/2, bottom=p.center+p.gap/2;
  [{y:0,h:top,top:false},{y:bottom,h:H-bottom,top:true}].forEach(part=>{
    const grad=ctx.createLinearGradient(p.x,0,p.x+54,0);grad.addColorStop(0,"#176b9b");grad.addColorStop(.5,"#55eaff");grad.addColorStop(1,"#174477");
    ctx.fillStyle=grad;ctx.fillRect(p.x,part.y,54,part.h);
    ctx.strokeStyle="#a7f8ff";ctx.lineWidth=3;ctx.strokeRect(p.x+2,part.y,50,part.h);
    ctx.fillStyle="#9af8ff";ctx.fillRect(p.x-7,part.top?part.y:part.h-18,68,18);
    ctx.fillStyle="#173b75";for(let yy=part.y+25;yy<part.y+part.h;yy+=42)ctx.fillRect(p.x+15,yy,24,5);
  });
}
function drawBird(){
  const img=images[equipped];
  ctx.save();ctx.translate(bird.x,bird.y);ctx.rotate(bird.rotation);
  if(img && img.complete && img.naturalWidth){
    ctx.imageSmoothingEnabled=false;ctx.drawImage(img,-30,-30,60,60);
  }else{
    ctx.fillStyle=equipped=== "shark"?"#70dfff":"#ffe36e";
    ctx.beginPath();ctx.ellipse(0,0,28,21,0,0,Math.PI*2);ctx.fill();
    if(equipped=== "shark"){
      ctx.fillStyle="#dffaff";ctx.beginPath();ctx.moveTo(-28,-8);ctx.lineTo(-48,-24);ctx.lineTo(-38,4);ctx.closePath();ctx.fill();
    }else{
      ctx.fillStyle="#fff";ctx.fillRect(-10,-10,7,7);ctx.fillRect(6,-10,7,7);ctx.fillStyle="#222";ctx.fillRect(-7,-8,3,3);ctx.fillRect(8,-8,3,3);
    }
  }
  ctx.restore();
}
function drawCrystal(c){
  ctx.save();ctx.translate(c.x,c.y);ctx.rotate(c.spin);
  ctx.shadowColor="#70faff";ctx.shadowBlur=20;
  ctx.fillStyle="#8fffff";ctx.strokeStyle="#fff";ctx.lineWidth=2;
  ctx.beginPath();ctx.moveTo(0,-19);ctx.lineTo(14,-3);ctx.lineTo(8,17);ctx.lineTo(-8,17);ctx.lineTo(-14,-3);ctx.closePath();ctx.fill();ctx.stroke();
  ctx.shadowBlur=0;ctx.restore();
}
function draw(dt){
  drawBackground(dt);
  if(state=== "game"||state=== "result"){
    poles.forEach(drawPole);crystals.forEach(drawCrystal);
    if(bird)drawBird();
  }
}
function loop(now){
  const dt=Math.min((now-(lastTime||now))/1000,.035);lastTime=now;
  update(dt);draw(dt);requestAnimationFrame(loop);
}
$("play-btn").onclick=startGame;
$("shop-btn").onclick=()=>{renderShop();showScreen("shop")};
$("back-btn").onclick=()=>{renderMenu();showScreen("menu")};
$("pause-menu").onclick=()=>{renderMenu();showScreen("menu")};
$("again-btn").onclick=startGame;
$("result-menu-btn").onclick=()=>{renderMenu();showScreen("menu")};
window.addEventListener("keydown",e=>{if(e.code=== "Space"){e.preventDefault();flap();}});
canvas.addEventListener("pointerdown",flap);
renderMenu();showScreen("menu");requestAnimationFrame(loop);
