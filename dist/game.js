import * as THREE from 'https://cdn.jsdelivr.net/npm/three@0.164.1/build/three.module.js';

const canvas = document.querySelector('#view');
const scene = new THREE.Scene();
scene.background = new THREE.Color(0x171719);
scene.fog = new THREE.FogExp2(0x171719, 0.026);
const camera = new THREE.PerspectiveCamera(73, innerWidth / innerHeight, 0.08, 100);
camera.rotation.order = 'YXZ';
scene.add(camera);
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(devicePixelRatio, 1.7));
renderer.setSize(innerWidth, innerHeight);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.15;

const $ = (id) => document.getElementById(id);
const ui = {
  hud: $('hud'), start: $('start-screen'), pause: $('pause-screen'), over: $('gameover-screen'),
  round: $('round'), wave: $('wave-state'), health: $('health'), healthFill: $('health-fill'),
  score: $('score'), ammo: $('ammo'), kills: $('kills'), hit: $('hitmarker'), damage: $('damage-flash'),
  message: $('center-message'), toast: $('toast'), finalRound: $('final-round'), finalKills: $('final-kills'), finalScore: $('final-score')
};
const mat = (color, roughness = 0.9, extra = {}) => new THREE.MeshStandardMaterial({ color, roughness, ...extra });
const mats = {
  ground: mat(0x343333), concrete: mat(0x55514b), darkConcrete: mat(0x343538), brick: mat(0x514842),
  wood: mat(0x514334), metal: mat(0x343b3c, 0.62, { metalness: 0.38 }), rust: mat(0x704638),
  glass: new THREE.MeshStandardMaterial({ color: 0x7d5234, emissive: 0x8c5426, emissiveIntensity: 1.4, roughness: .4 }),
  bone: mat(0xc5b99d),
};
const ambient = new THREE.HemisphereLight(0x95a3b2, 0x29221e, 1.35); scene.add(ambient);
const moon = new THREE.DirectionalLight(0x9ca9bf, 1.25); moon.position.set(-8, 15, 5); moon.castShadow = true;
moon.shadow.mapSize.set(1024, 1024); moon.shadow.camera.left = -24; moon.shadow.camera.right = 24; moon.shadow.camera.top = 24; moon.shadow.camera.bottom = -24; scene.add(moon);
const fireLight = new THREE.PointLight(0xff673a, 22, 14, 2); fireLight.position.set(6, 3.2, -4); scene.add(fireLight);

function box(parent, x, y, z, w, h, d, material, cast = true) {
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), material);
  mesh.position.set(x, y, z); mesh.castShadow = cast; mesh.receiveShadow = true; parent.add(mesh); return mesh;
}
function cylinder(parent, x, y, z, rTop, rBottom, h, material, sides = 8) {
  const mesh = new THREE.Mesh(new THREE.CylinderGeometry(rTop, rBottom, h, sides), material);
  mesh.position.set(x, y, z); mesh.castShadow = true; mesh.receiveShadow = true; parent.add(mesh); return mesh;
}

// A fenced-in, ruined district built from procedural geometry.
const floor = new THREE.Mesh(new THREE.PlaneGeometry(90, 90), mats.ground);
floor.rotation.x = -Math.PI / 2; floor.position.y = -0.035; floor.receiveShadow = true; scene.add(floor);
const grid = new THREE.GridHelper(80, 40, 0x534a42, 0x44403b); grid.position.y = 0.002; grid.material.transparent = true; grid.material.opacity = .24; scene.add(grid);
// Broken perimeter walls, with open passages on each side.
for (const [x, z, w, d, h] of [[0,-24,52,1,7],[0,24,52,1,6],[-24,0,1,48,6],[24,0,1,48,7]]) {
  box(scene, x, h/2, z, w, h, d, mats.darkConcrete, false);
}
for (let i=0;i<34;i++) {
  const a = i / 34 * Math.PI * 2, r = 22.8 + Math.sin(i*12.7)*.4;
  if (Math.abs(Math.cos(a)) < .88 && Math.abs(Math.sin(a)) < .88) continue;
  const x = Math.cos(a)*r, z = Math.sin(a)*r, h = 2.4 + (i*37%47)/18;
  box(scene,x,h/2,z, .22,h,.22,mats.rust);
  if (i%2===0) box(scene,x,h,z,.25,.13,.25,mats.metal);
}
// Bombed-out facades and skeletal windows surrounding the play space.
for (const [x,z,rot] of [[-18,-18,.2],[18,-17,-.18],[-18,18,-.12],[18,17,.18],[-2,-21,.04],[4,21,-.1]]) {
  const b = new THREE.Group(); b.position.set(x,0,z); b.rotation.y=rot; scene.add(b);
  box(b,0,3.8,0,8,7.6,.65,mats.brick);
  box(b,0,7.65,0,8.5,.4,.9,mats.concrete);
  for(let wx=-2.6;wx<=2.7;wx+=2.6) {
    box(b,wx,3.7,.35,1.15,3.3,.12,mats.metal);
    box(b,wx,3.7,.43,.83,2.95,.08,mats.glass,false);
    box(b,wx,5.5,.48,1.3,.13,.18,mats.concrete);
    box(b,wx,2,.48,1.3,.13,.18,mats.concrete);
    box(b,wx,3.7,.48,.12,3.6,.18,mats.concrete);
  }
  box(b,-3,1.2,.6,1.4,2.4,.15,mats.darkConcrete);
  box(b,3.2,1.2,.6,1.4,2.4,.15,mats.darkConcrete);
}
// Rubble, crates, wreckage, and a few low covers.
const rubbleMat = [mats.concrete,mats.darkConcrete,mats.brick,mats.wood];
for(let i=0;i<34;i++) {
  const a=i*2.399, r=5.5+(i*17%120)/10, x=Math.cos(a)*r,z=Math.sin(a)*r;
  const size=.28+(i*13%45)/100;
  const rock=box(scene,x,size*.35,z,size*1.6,size*.7,size,rubbleMat[i%4]); rock.rotation.set((i%5)*.11,(i*7)%6,.14*(i%3));
}
const coverSpots=[[-8,-5],[8,5],[-10,7],[10,-7],[-4,12],[4,-12],[0,7],[0,-8]];
coverSpots.forEach(([x,z],i)=>{
  const crate=box(scene,x,.65,z,2.2,1.3,1.5,i%2?mats.wood:mats.metal); crate.rotation.y=(i%3)*.35;
  if(i%2===0){box(scene,x,.68,z,2.25,.12,1.56,mats.rust);}
});
// LAMPS, spattered light and animated embers establish the nighttime silhouette.
const lampMat = new THREE.MeshStandardMaterial({color:0xffb779,emissive:0xff6a33,emissiveIntensity:2});
for(const [x,z] of [[-11,-11],[11,-11],[-11,11],[11,11],[0,0]]) {
  cylinder(scene,x,2.1,z,.06,.09,4.2,mats.metal,7);
  const bulb=new THREE.Mesh(new THREE.SphereGeometry(.14,8,8),lampMat);bulb.position.set(x,4.1,z);scene.add(bulb);
  const light=new THREE.PointLight(0xff8448, x===0?16:9, x===0?12:9,2);light.position.set(x,3.9,z);scene.add(light);
}
const embers=[];
for(let i=0;i<70;i++){
  const ember=new THREE.Mesh(new THREE.SphereGeometry(.025+(i%3)*.012,5,5),new THREE.MeshBasicMaterial({color:i%3?0xff7a43:0xffc276,transparent:true,opacity:.35+Math.random()*.5}));
  ember.position.set((Math.random()-.5)*38,.2+Math.random()*5,(Math.random()-.5)*38);ember.userData.baseY=ember.position.y;scene.add(ember);embers.push(ember);
}

const player = { x:0, z:0, yaw:0, pitch:0, health:100, score:0, kills:0, ammo:12, magazine:12, reserve:Infinity, round:0, alive:false, paused:true, reloading:false };
const zombies=[];
let spawnLeft=0, spawnTimer=0, roundDelay=0, fireTimer=0, recoil=0, bob=0, hitTimeout=0, messageTimeout=0, damageCooldown=0, soundOn=true, audio=null;
const clock=new THREE.Clock(), raycaster=new THREE.Raycaster();
const tempV=new THREE.Vector3();
const held=new Set(), touchMove=new Set();
let mobileFire=false, pointerLocked=false, dragging=false, previousTouch=null;

function playTone(freq,duration,type='square',volume=.035,slide=0) {
  if(!soundOn)return;
  try {
    audio ||= new (window.AudioContext||window.webkitAudioContext)();
    const osc=audio.createOscillator(), gain=audio.createGain();
    osc.type=type;osc.frequency.setValueAtTime(freq,audio.currentTime);if(slide)osc.frequency.exponentialRampToValueAtTime(Math.max(30,freq+slide),audio.currentTime+duration);
    gain.gain.setValueAtTime(volume,audio.currentTime);gain.gain.exponentialRampToValueAtTime(.001,audio.currentTime+duration);
    osc.connect(gain);gain.connect(audio.destination);osc.start();osc.stop(audio.currentTime+duration);
  } catch {}
}
function showToast(text) { ui.toast.textContent=text;ui.toast.classList.add('show');setTimeout(()=>ui.toast.classList.remove('show'),1700); }
function showMessage(text,duration=1800) { ui.message.textContent=text;ui.message.classList.add('show');clearTimeout(messageTimeout);messageTimeout=setTimeout(()=>ui.message.classList.remove('show'),duration); }
function updateHud() {
  ui.round.textContent=String(player.round).padStart(2,'0');ui.health.textContent=Math.max(0,Math.ceil(player.health));ui.healthFill.style.width=`${Math.max(0,player.health)}%`;
  ui.score.textContent=String(player.score).padStart(6,'0');ui.ammo.textContent=player.ammo;ui.kills.textContent=player.kills;
  $('reserve').textContent='∞';$('wave-state').textContent=spawnLeft||zombies.length?'THE DEAD ARE RISING':'CLEAR THE DISTRICT';
}

const zombieColors=[0x5b6250,0x59614e,0x625448,0x46534c,0x6a5548,0x4d5650];
const zombieSkin=[0x6d7861,0x7b735d,0x63705b,0x76695c,0x586553];
function makeZombie(x,z) {
  const root=new THREE.Group();root.position.set(x,0,z);scene.add(root);
  const body=new THREE.Group();body.position.y=.95;root.add(body);
  const cloth=mat(zombieColors[Math.floor(Math.random()*zombieColors.length)]), skin=mat(zombieSkin[Math.floor(Math.random()*zombieSkin.length)]);
  const dark=mat(0x282e2a), eye=new THREE.MeshStandardMaterial({color:0xd54c36,emissive:0xa42618,emissiveIntensity:2});
  const torso=new THREE.Mesh(new THREE.BoxGeometry(.61,.8,.36),cloth);torso.position.y=.1;torso.castShadow=true;body.add(torso);
  const shoulder=new THREE.Mesh(new THREE.SphereGeometry(.34,8,7),cloth);shoulder.scale.set(1,.7,.8);shoulder.position.y=.42;shoulder.castShadow=true;body.add(shoulder);
  const head=new THREE.Mesh(new THREE.SphereGeometry(.245,9,8),skin);head.position.set(0,.69,-.015);head.castShadow=true;body.add(head);
  const jaw=new THREE.Mesh(new THREE.BoxGeometry(.24,.1,.19),dark);jaw.position.set(0,.54,-.14);body.add(jaw);
  for(const s of [-1,1]){
    const e=new THREE.Mesh(new THREE.SphereGeometry(.027,6,6),eye);e.position.set(s*.082,.72,-.231);body.add(e);
    const arm=new THREE.Group();arm.position.set(s*.39,.36,0);body.add(arm);
    const upper=new THREE.Mesh(new THREE.CylinderGeometry(.11,.14,.48,7),cloth);upper.position.y=-.2;upper.rotation.z=s*.16;upper.castShadow=true;arm.add(upper);
    const hand=new THREE.Mesh(new THREE.SphereGeometry(.105,7,6),skin);hand.position.set(s*.045,-.49,-.04);hand.castShadow=true;arm.add(hand);
    const leg=new THREE.Group();leg.position.set(s*.18,-.34,0);body.add(leg);
    const thigh=new THREE.Mesh(new THREE.CylinderGeometry(.13,.1,.48,7),dark);thigh.position.y=-.22;thigh.castShadow=true;leg.add(thigh);
    const foot=new THREE.Mesh(new THREE.BoxGeometry(.17,.13,.3),cloth);foot.position.set(0,-.47,-.07);foot.castShadow=true;leg.add(foot);
    root.userData[s<0?'leftArm':'rightArm']=arm;root.userData[s<0?'leftLeg':'rightLeg']=leg;
  }
  // Torn cloth and a few bright wounds give each silhouette a readable face.
  const gash=new THREE.Mesh(new THREE.BoxGeometry(.1,.24,.018),new THREE.MeshBasicMaterial({color:0x9b3d2c}));gash.position.set(.13,.16,-.187);gash.rotation.z=-.2;body.add(gash);
  const hp=60+player.round*24;
  const data={root,body,hp,maxHp:hp,speed:1.04+Math.min(player.round*.035,.82),attack:0,phase:Math.random()*6,dead:false};
  root.traverse(o=>{if(o.isMesh)o.userData.enemy=data;});zombies.push(data);return data;
}
function startRound() {
  player.round++;spawnLeft=4+player.round*3;spawnTimer=.45;roundDelay=0;
  showMessage(`NIGHT ${String(player.round).padStart(2,'0')}`,1700);playTone(360,.2,'sine',.04,-100);updateHud();
}
function spawnZombie() {
  const angle=Math.random()*Math.PI*2;
  let r=17+Math.random()*3;
  let x=player.x+Math.cos(angle)*r,z=player.z+Math.sin(angle)*r;
  x=THREE.MathUtils.clamp(x,-21,21);z=THREE.MathUtils.clamp(z,-21,21);
  if(Math.hypot(x-player.x,z-player.z)<12){x=-x;z=-z;}
  makeZombie(x,z);
}
function removeZombie(z) {
  z.dead=true;scene.remove(z.root);const idx=zombies.indexOf(z);if(idx>=0)zombies.splice(idx,1);
  player.kills++;player.score+=100+player.round*10;updateHud();
  if(player.kills%10===0){player.health=Math.min(100,player.health+12);showToast('FIELD DRESSING +12 VITALS');}
  playTone(150,.08,'sawtooth',.025,-90);
}
function shoot() {
  if(!player.alive||player.paused||player.reloading||fireTimer>0)return;
  if(player.ammo<=0){playTone(170,.045,'square',.018,-35);fireTimer=.22;showToast('DRY — PRESS R TO RELOAD');return;}
  player.ammo--;fireTimer=.22;recoil=Math.min(recoil+.065,.18);updateHud();playTone(110,.11,'sawtooth',.055,-75);
  const origin=camera.position.clone(),direction=new THREE.Vector3();camera.getWorldDirection(direction);
  raycaster.set(origin,direction);raycaster.far=48;
  const targets=[];for(const z of zombies)z.root.traverse(o=>{if(o.isMesh)targets.push(o);});
  const hits=raycaster.intersectObjects(targets,false);
  let impact=null;
  for(const hit of hits){const enemy=hit.object.userData.enemy;if(enemy&&!enemy.dead){enemy.hp-=34;impact=hit.point;ui.hit.classList.add('show');clearTimeout(hitTimeout);hitTimeout=setTimeout(()=>ui.hit.classList.remove('show'),105);playTone(420,.055,'sine',.02,120);if(enemy.hp<=0)removeZombie(enemy);break;}}
  const end=impact||origin.clone().addScaledVector(direction,38);
  const tracerGeo=new THREE.BufferGeometry().setFromPoints([origin.clone().addScaledVector(direction,.65),end]);
  const tracer=new THREE.Line(tracerGeo,new THREE.LineBasicMaterial({color:impact?0xffba70:0xd6c6a3,transparent:true,opacity:.65}));scene.add(tracer);setTimeout(()=>{scene.remove(tracer);tracer.geometry.dispose();tracer.material.dispose();},65);
}
function reload() {
  if(!player.alive||player.paused||player.reloading||player.ammo===player.magazine)return;
  player.reloading=true;$('reload-hint').textContent='RELOADING…';playTone(410,.06,'triangle',.02,-140);
  setTimeout(()=>{if(!player.alive)return;player.ammo=player.magazine;player.reloading=false;$('reload-hint').textContent='R — RELOAD';updateHud();playTone(270,.06,'triangle',.02,90);},850);
}
function hurt(amount) {
  if(damageCooldown>0||!player.alive)return;damageCooldown=.42;player.health-=amount;
  ui.damage.classList.add('show');setTimeout(()=>ui.damage.classList.remove('show'),140);playTone(72,.16,'sawtooth',.035,-32);updateHud();
  if(player.health<=0)endGame();
}
function endGame() {
  player.health=0;player.alive=false;player.paused=true;document.exitPointerLock?.();
  ui.finalRound.textContent=player.round;ui.finalKills.textContent=player.kills;ui.finalScore.textContent=player.score.toLocaleString();ui.over.hidden=false;
}

// A compact first-person sidearm, animated independently from the world.
const weapon=new THREE.Group();camera.add(weapon);weapon.position.set(.34,-.31,-.62);
const gunMetal=mat(0x282b2d,.36,{metalness:.72}),gunBlack=mat(0x171a1b,.4,{metalness:.52});
box(weapon,0,0,0,.16,.17,.42,gunMetal);box(weapon,0,-.17,.08,.105,.27,.15,mat(0x443a31));
box(weapon,0,.035,-.26,.105,.095,.35,gunBlack);box(weapon,0,-.075,-.34,.075,.05,.22,gunMetal);
box(weapon,.004,-.01,-.445,.035,.025,.035,mats.glass);
const muzzle=new THREE.Mesh(new THREE.SphereGeometry(.09,8,8),new THREE.MeshBasicMaterial({color:0xffd18a,transparent:true,opacity:.9}));muzzle.position.set(0,.01,-.48);muzzle.visible=false;weapon.add(muzzle);
const muzzleLight=new THREE.PointLight(0xff9a54,0,3);muzzleLight.position.set(0,.02,-.52);weapon.add(muzzleLight);
const gunHand=new THREE.Mesh(new THREE.BoxGeometry(.14,.16,.18),mat(0x77705e));gunHand.position.set(-.04,-.1,.07);weapon.add(gunHand);
const gunArm=new THREE.Mesh(new THREE.CylinderGeometry(.085,.12,.34,8),mat(0x414749));gunArm.rotation.x=-.8;gunArm.position.set(-.08,-.24,.17);weapon.add(gunArm);

function beginGame() {
  for(const z of [...zombies])scene.remove(z.root);zombies.length=0;
  player.x=0;player.z=0;player.yaw=0;player.pitch=0;player.health=100;player.score=0;player.kills=0;player.ammo=12;player.round=0;player.alive=true;player.paused=false;player.reloading=false;
  spawnLeft=0;roundDelay=0;ui.start.hidden=true;ui.over.hidden=true;ui.pause.hidden=true;ui.hud.hidden=false;
  updateHud();startRound();if(matchMedia('(pointer:fine)').matches)canvas.requestPointerLock?.();
}
function pauseGame() {
  if(!player.alive||player.paused)return;player.paused=true;ui.pause.hidden=false;
  if(document.pointerLockElement)document.exitPointerLock();
}
function resumeGame() {
  if(!player.alive)return;player.paused=false;ui.pause.hidden=true;
  if(matchMedia('(pointer:fine)').matches)canvas.requestPointerLock?.();
}
$('start-button').addEventListener('click',beginGame);
$('restart-button').addEventListener('click',beginGame);
$('resume-button').addEventListener('click',resumeGame);
$('quit-button').addEventListener('click',()=>{ui.pause.hidden=true;ui.hud.hidden=true;ui.start.hidden=false;player.alive=false;player.paused=true;});
$('sound-toggle').addEventListener('click',()=>{soundOn=!soundOn;$('sound-toggle').innerHTML=`♫ <span>SOUND ${soundOn?'ON':'OFF'}</span>`;if(soundOn)playTone(480,.06,'sine',.02,120);});
canvas.addEventListener('click',()=>{if(player.alive&&!player.paused&&matchMedia('(pointer:fine)').matches&&!pointerLocked)canvas.requestPointerLock?.();});
document.addEventListener('pointerlockchange',()=>{
  pointerLocked=document.pointerLockElement===canvas;
  if(player.alive&&!player.paused&&!pointerLocked&&matchMedia('(pointer:fine)').matches)pauseGame();
});
document.addEventListener('mousemove',e=>{
  if(!pointerLocked||!player.alive||player.paused)return;
  player.yaw-=e.movementX*.0022;player.pitch=THREE.MathUtils.clamp(player.pitch-e.movementY*.0019,-1.25,1.25);
});
document.addEventListener('keydown',e=>{
  const key=e.key.toLowerCase();held.add(key);
  if([' ','arrowup','arrowdown','arrowleft','arrowright'].includes(key))e.preventDefault();
  if(key==='r')reload();if(key==='escape'&&player.alive&&!player.paused&&!pointerLocked)pauseGame();
});
document.addEventListener('keyup',e=>held.delete(e.key.toLowerCase()));
window.addEventListener('blur',()=>{held.clear();if(player.alive&&!player.paused&&matchMedia('(pointer:fine)').matches)pauseGame();});
document.addEventListener('mousedown',e=>{if(e.button===0&&player.alive&&!player.paused)fireHeld=true;});
document.addEventListener('mouseup',e=>{if(e.button===0)fireHeld=false;});
let fireHeld=false;
canvas.addEventListener('pointerdown',e=>{if(e.pointerType==='touch'&&player.alive&&!player.paused){dragging=true;previousTouch={x:e.clientX,y:e.clientY};canvas.setPointerCapture(e.pointerId);}});
canvas.addEventListener('pointermove',e=>{
  if(e.pointerType==='touch'&&dragging&&previousTouch){player.yaw-=(e.clientX-previousTouch.x)*.006;player.pitch=THREE.MathUtils.clamp(player.pitch-(e.clientY-previousTouch.y)*.005,-1.2,1.2);previousTouch={x:e.clientX,y:e.clientY};}
});
canvas.addEventListener('pointerup',()=>{dragging=false;previousTouch=null;});
for(const btn of document.querySelectorAll('[data-move]')){
  const move=btn.dataset.move;
  btn.addEventListener('pointerdown',e=>{e.preventDefault();touchMove.add(move);btn.setPointerCapture(e.pointerId);});
  for(const type of ['pointerup','pointercancel','lostpointercapture'])btn.addEventListener(type,()=>touchMove.delete(move));
}
const mobileFireButton=$('mobile-fire');
mobileFireButton.addEventListener('pointerdown',e=>{e.preventDefault();mobileFire=true;mobileFireButton.setPointerCapture(e.pointerId);});
for(const type of ['pointerup','pointercancel','lostpointercapture'])mobileFireButton.addEventListener(type,()=>mobileFire=false);
$('mobile-reload').addEventListener('pointerdown',e=>{e.preventDefault();reload();});

function update(dt,time) {
  fireTimer=Math.max(0,fireTimer-dt);damageCooldown=Math.max(0,damageCooldown-dt);
  if(!player.alive||player.paused){weapon.visible=false;return;}
  weapon.visible=true;
  const fwd=(held.has('w')||held.has('arrowup')||touchMove.has('forward')?1:0)-(held.has('s')||held.has('arrowdown')||touchMove.has('back')?1:0);
  const side=(held.has('d')||held.has('arrowright')||touchMove.has('right')?1:0)-(held.has('a')||held.has('arrowleft')||touchMove.has('left')?1:0);
  const fast=held.has('shift')?1.38:1, moving=!!(fwd||side);if(moving)bob+=dt*(held.has('shift')?12:9);else bob*=Math.max(0,1-dt*4);
  const speed=4.5*fast, forwardX=-Math.sin(player.yaw),forwardZ=-Math.cos(player.yaw),rightX=Math.cos(player.yaw),rightZ=-Math.sin(player.yaw);
  player.x+=((forwardX*fwd+rightX*side)*speed*dt);player.z+=((forwardZ*fwd+rightZ*side)*speed*dt);
  player.x=THREE.MathUtils.clamp(player.x,-20.3,20.3);player.z=THREE.MathUtils.clamp(player.z,-20.3,20.3);
  camera.position.set(player.x,1.64+Math.sin(bob)*.025,player.z);camera.rotation.set(player.pitch+recoil,player.yaw,0,'YXZ');recoil=Math.max(0,recoil-dt*.42);
  weapon.position.y=-.31+Math.sin(bob)*.014;weapon.rotation.x=Math.sin(bob*.5)*.025;weapon.position.z=-.62+recoil*.35;
  if(fireHeld||mobileFire)shoot();
  const spawnInterval=Math.max(.43,.92-player.round*.018);
  if(spawnLeft>0){spawnTimer-=dt;if(spawnTimer<=0){spawnZombie();spawnLeft--;spawnTimer=spawnInterval;updateHud();}}
  for(const z of [...zombies]){
    const dx=player.x-z.root.position.x,dz=player.z-z.root.position.z,dist=Math.hypot(dx,dz)||.001;
    z.attack-=dt;z.phase+=dt*(2.5+z.speed);
    z.root.rotation.y=Math.atan2(-dx,-dz);
    z.body.rotation.z=Math.sin(z.phase*2)*.035;
    z.root.userData.leftArm.rotation.x=Math.sin(z.phase)*.45-.25;
    z.root.userData.rightArm.rotation.x=-Math.sin(z.phase)*.45-.25;
    z.root.userData.leftLeg.rotation.x=-Math.sin(z.phase)*.52;
    z.root.userData.rightLeg.rotation.x=Math.sin(z.phase)*.52;
    if(dist>1.18){
      let vx=dx/dist,vz=dz/dist;
      for(const other of zombies){if(other===z)continue;const ox=z.root.position.x-other.root.position.x,oz=z.root.position.z-other.root.position.z,od=Math.hypot(ox,oz);if(od>0&&od<.7){vx+=ox/od*(.7-od)*1.5;vz+=oz/od*(.7-od)*1.5;}}
      const vl=Math.hypot(vx,vz)||1;z.root.position.x+=vx/vl*z.speed*dt;z.root.position.z+=vz/vl*z.speed*dt;
    }else if(z.attack<=0){z.attack=1.05;hurt(7+Math.min(player.round*.65,9));}
  }
  if(spawnLeft===0&&zombies.length===0){roundDelay+=dt;if(roundDelay>2.2){startRound();}}
  if(muzzle.visible){muzzle.visible=false;muzzleLight.intensity=0;}
  if((fireHeld||mobileFire)&&player.ammo>0&&fireTimer>.14){muzzle.visible=true;muzzleLight.intensity=4;}
  updateHud();
}
function frame() {
  requestAnimationFrame(frame);const dt=Math.min(clock.getDelta(),.04),t=clock.elapsedTime;
  for(const [i,e] of embers.entries()){e.position.y=e.userData.baseY+Math.sin(t*1.1+i)*.15;e.position.x+=Math.sin(t*.3+i)*.0008;}
  fireLight.intensity=18+Math.sin(t*8)*2.5;
  update(dt,t);renderer.render(scene,camera);
}
frame();
window.addEventListener('resize',()=>{camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();renderer.setPixelRatio(Math.min(devicePixelRatio,1.7));renderer.setSize(innerWidth,innerHeight);});
