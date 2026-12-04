(() => {
'use strict';

/* ============================================================
   BITBOUND: TREES BST AVL EXPEDITION
   Trees BST AVL: 30 multiple-choice questions.
   All 30 questions belong to one campaign; the existing Python IDE remains bundled.
   Pure HTML/CSS/Canvas. No external libraries.
   ============================================================ */

const {compactInPlace,pushBounded,ObjectPool,SpatialHash1D,FrameBudgetGovernor,DomWriteCache,TileChunkCache,FixedStepClock}=window.BitboundCore;
const domWrites=new DomWriteCache();
const $ = (id) => document.getElementById(id);
const canvas = $('game');
const W=1280,H=720; // Identical logical viewport, input and combat in every mode.
const ctx = canvas.getContext('2d',{alpha:true,desynchronized:true});
ctx.imageSmoothingEnabled = false;

const UI = {
  hud: $('hud'), hotbar: $('hotbar'), hudWorld: $('hudWorld'), hudTitle: $('hudTitle'), hudPilot: $('hudRunner'),
  questTitle: $('questTitle'), questText: $('questText'), hudHearts: $('hudHearts'), hudScore: $('hudScore'), hudTime: $('hudTime'), hudAcademicPoints: $('hudAcademicPoints'), hudAttemptStatus: $('hudAttemptStatus'),
  interactPrompt: $('interactPrompt'), interactText: $('interactText'), toast: $('toast'), bossBar: $('bossBar'), bossName: $('bossName'), bossFill: $('bossFill'),
  start: $('startScreen'), teamName: $('teamName'), members: [...document.querySelectorAll('.member')], startBtn: $('startBtn'), startError: $('startError'),
  intro: $('worldIntro'), introNumber: $('introNumber'), introTitle: $('introTitle'), introSubtitle: $('introSubtitle'), introPilot: $('introRunner'), introMission: $('introMission'), introBtn: $('introBtn'),
  puzzle: $('puzzleOverlay'), puzzleClose: $('puzzleClose'), puzzleEyebrow: $('puzzleEyebrow'), puzzleTitle: $('puzzleTitle'), puzzleLesson: $('puzzleLesson'), puzzleQuestion: $('puzzleQuestion'), puzzleOptions: $('puzzleOptions'), puzzleFeedback: $('puzzleFeedback'),
  assess: $('assessmentOverlay'), assessClose: $('assessmentClose'), assessTitle: $('assessmentTitle'), assessBody: $('assessmentBody'), assessFeedback: $('assessmentFeedback'),
  guide: $('guideOverlay'), guideClose: $('guideClose'), guideWorld: $('guideWorld'), guideTabs: $('guideTabs'), guideContent: $('guideContent'),
  help: $('helpOverlay'), helpClose: $('helpClose'), unstuckBtn: $('unstuckBtn'), death: $('deathOverlay'), respawnBtn: $('respawnBtn'), deathCheckpoint: $('deathCheckpoint'), deathNextObjective: $('deathNextObjective'), deathInstruction: $('deathInstruction'),
  missionCompass: $('missionCompass'), objectiveDirection: $('objectiveDirection'), objectiveTitle: $('objectiveTitle'), objectiveAction: $('objectiveAction'), objectiveDistance: $('objectiveDistance'), routeTrack: $('routeTrack'), routePlayer: $('routePlayer'), respawnBanner: $('respawnBanner'), respawnBannerTitle: $('respawnBannerTitle'), respawnBannerText: $('respawnBannerText'),
  characterPreview: $('characterPreview'), hairStyle: $('hairStyle'), outfitStyle: $('outfitStyle'), skinSwatches: $('skinSwatches'), hairSwatches: $('hairSwatches'), eyeSwatches: $('eyeSwatches'), outfitSwatches: $('outfitSwatches'), accentSwatches: $('accentSwatches'), randomizeCharacter: $('randomizeCharacter'),
  final: $('finalOverlay'), reportTeam: $('reportTeam'), reportTime: $('reportTime'), reportAcademicPoints: $('reportAcademicPoints'), reportWrongAttempts: $('reportWrongAttempts'), reportRank: $('reportRank'), reportBestChain: $('reportBestChain'),
  instructor: $('instructorOverlay'), instructorClose: $('instructorClose'), answerKey: $('answerKey'), healBtn: $('healBtn'), coresBtn: $('coresBtn'), assessmentBtn: $('assessmentBtn'), bossBtn: $('bossBtn'), nextBtn: $('nextBtn'), clearSaveBtn: $('clearSaveBtn'),
  torchCount: $('torchCount'), weaponSlot: $('weaponSlot'), weaponIcon: $('weaponIcon'), weaponName: $('weaponName'), weaponCount: $('weaponCount'),
  powerSlot: $('powerSlot'), powerIcon: $('powerIcon'), powerName: $('powerName'), powerStatus: $('powerStatus'), powerLevelBadge: $('powerLevelBadge'), powerCooldownFill: $('powerCooldownFill'),
  audioPanel: $('audioPanel'), musicToggle: $('musicToggle'), sfxToggle: $('sfxToggle'),
  mobilityHud: $('mobilityHud'), dashStatus: $('dashStatus'), airJumpStatus: $('airJumpStatus'),
  campaignHud: $('campaignHud'), campaignCount: $('campaignCount'), campaignFill: $('campaignFill'), hudStreak: $('hudStreak'), rewardBanner: $('rewardBanner'), rewardTitle: $('rewardTitle'), rewardMeta: $('rewardMeta')
};

// Cache static DOM collections once instead of querying the document every frame.
UI.slots = [...document.querySelectorAll('.slot')];
UI.routeNodes = [...UI.routeTrack.querySelectorAll('.route-node')];
UI.overlays = [...document.querySelectorAll('.overlay')];
UI.petOptions = [...document.querySelectorAll('.pet-option')];
UI.performanceMode = $('performanceMode');
UI.petHud = $('petHud');UI.petHudIcon = $('petHudIcon');UI.petHudName = $('petHudName');UI.petHudPerk = $('petHudPerk');

// Preserve the original full-resolution presentation on every device.
const ANIMATED_BACKDROP='assets/Cozy_Christmas_1280x960_Smooth.gif?v=treesbstavlquality1';
const PERF={mode:'standard',targetFps:60,scale:1,frameMs:1000/60,uiInterval:.09,maxParticles:220,particleScale:.85,starCount:44,richFx:true,maxProjectiles:140,maxLoot:20,simulationRange:W*1.6};
const simulationClock=new FixedStepClock(1/60,5);
let loopHandle=0,loopTimer=0;
function refreshPerformanceLabel(){
  if(UI.performanceMode)domWrites.text(UI.performanceMode,'PERFORMANCE MODE: FULL QUALITY (60 FPS target)');
}
const TILE = 32;
const COLS = 224;
const ROWS = 42;
const GRAVITY = 0.62;
const SAVE_KEY = 'bitbound_trees_bst_avl_v1';
const LEGACY_SAVE_KEYS = ['bitbound_cs111_list_basics_v27','bitbound_cs111_list_basics_v25','bitbound_cs111_studyguide_v4','bitbound_cs111_terraria_v3'];
const SHRINE_COLS = [37, 77, 117, 157];
const TERMINAL_COL = 190;
const PORTAL_COL = 213;
const MAX_HEALTH = 5;
const CHUNK_TILES=16,CHUNK_PIXELS=CHUNK_TILES*TILE;
const terrainCache=new TileChunkCache(12,()=>{
  const surface=document.createElement('canvas');surface.width=CHUNK_PIXELS;surface.height=CHUNK_PIXELS;
  return surface;
});

/* ------------------------ Classroom Race Mode -------------- */
const CLASSROOM_RACE = Object.freeze({
  bossHp:[6,7,8,9,10],
  pilotMemberIndex:0,
  timerStartsOnFirstWorldEntry:true,
  preserveBossHpAfterDeath:true,
  recommendedSlotMinutes:20
});
const ACADEMIC_SCORING = Object.freeze({
  maximumPoints:30,
  freeWrongAttempts:2,
  pointsLostPerExtraWrong:1
});
function bossMaxHp(level=state.level){return CLASSROOM_RACE.bossHp[clamp(level,0,CLASSROOM_RACE.bossHp.length-1)];}

/* ------------------------ Tactical Mobility ---------------- */
const MOBILITY = Object.freeze({
  runSpeed:3.3,
  groundJump:-11.8,
  airJump:-10.4,
  airJumps:1,
  dashSpeed:10.6,
  dashDuration:.18,
  dashCooldown:1.05,
  dashInvuln:.28,
  fastFallAccel:1.05,
  fastFallMax:18,
  dropThroughTime:.25
});
const BOSS_PROFILES = Object.freeze([
  {move:1.08,movement:'stalker',volley:'xorSplit',shotSpeed:3.05,volleyCd:1.75,specials:['xorBlink'],firstSpecial:1.00,specialCd:3.35,tip:'XOR BLINK: it swaps sides and fires crossing bolts — watch both sides.'},
  {move:.86,movement:'tank',volley:'heavyBlock',shotSpeed:2.55,volleyCd:1.90,specials:['nandSlam'],firstSpecial:1.10,specialCd:3.75,tip:'NAND SLAM: when it jumps, get airborne before the ground wave.'},
  {move:1.02,movement:'kite',volley:'cacheTriple',shotSpeed:2.75,volleyCd:1.75,specials:['cacheMines'],firstSpecial:1.05,specialCd:3.55,tip:'CACHE MINES: keep moving and do not stand on the glowing memory markers.'},
  {move:1.20,movement:'rush',volley:'storageFan',shotSpeed:3.55,volleyCd:1.55,specials:['nandSlam','afterimageRush'],firstSpecial:1.05,specialCd:3.35,tip:'FROST WEREWOLF: jump over its ground slam and dodge its spectral pounce.'},
  {move:1.20,movement:'duelist',volley:'chronoAim',shotSpeed:3.75,volleyCd:1.35,specials:['chronoBurst','bladeStorm','timeLock','crushingDescent','afterimageRush'],firstSpecial:.35,specialCd:1.45,tip:'SANTA CLAUS: dodge snowball bursts, candy-cane volleys, gift traps and the rooftop slam. Attack between specials.'}
]);
function bossProfile(level=state.level){return BOSS_PROFILES[clamp(level,0,BOSS_PROFILES.length-1)];}
function bossFightActive(){return !!(state.boss&&state.boss.active&&!state.boss.dead&&!state.bossDefeated[state.level]);}

const Tile = Object.freeze({ AIR:0, DIRT:1, STONE:2, ORE:3, BRICK:4, WOOD:5, PLATFORM:6, METAL:7, CRYSTAL:8, ASH:9 });
const SOLID = new Set([Tile.DIRT,Tile.STONE,Tile.ORE,Tile.BRICK,Tile.WOOD,Tile.PLATFORM,Tile.METAL,Tile.CRYSTAL,Tile.ASH]);
const MINEABLE = new Set([Tile.DIRT,Tile.STONE,Tile.ORE,Tile.BRICK,Tile.WOOD,Tile.METAL,Tile.CRYSTAL,Tile.ASH]);

/* ------------------------ Weapons / Loot ------------------- */
const WEAPONS = Object.freeze({
  data_blade:   {id:'data_blade',name:'Data Blade',icon:'✦',design:'blade',type:'melee', damage:1,cooldown:.34,reach:48,color:'#78d7ff',rarity:'Starter'},
  byte_dagger:  {id:'byte_dagger',name:'Byte Dagger',icon:'†',design:'dagger',type:'melee', damage:1,cooldown:.18,reach:36,color:'#7dffae',rarity:'Mob Drop'},
  pulse_wand:   {id:'pulse_wand',name:'Pulse Wand',icon:'◈',design:'wand',type:'ranged',damage:1,cooldown:.32,speed:7.4,life:2.0,color:'#8de7ff',rarity:'Mob Drop'},
  logic_spear:  {id:'logic_spear',name:'Logic Spear',icon:'↟',design:'spear',type:'melee', damage:2,cooldown:.46,reach:76,color:'#ffe274',rarity:'Mob Drop'},
  xor_saber:    {id:'xor_saber',name:'XOR Saber',icon:'✧',design:'saber',type:'melee', damage:2,cooldown:.30,reach:60,color:'#65e7ff',rarity:'Boss Drop'},
  nand_blaster: {id:'nand_blaster',name:'NAND Blaster',icon:'▰',design:'blaster',type:'ranged',damage:2,cooldown:.50,speed:7.0,life:2.2,color:'#ffad55',rarity:'Boss Drop'},
  cache_hammer: {id:'cache_hammer',name:'Cache Hammer',icon:'◆',design:'hammer',type:'melee', damage:3,cooldown:.64,reach:58,color:'#c77dff',rarity:'Boss Drop'},
  storage_rifle:{id:'storage_rifle',name:'Storage Rifle',icon:'⌁',design:'rifle',type:'ranged',damage:2,cooldown:.26,speed:9.0,life:2.0,color:'#7dffae',rarity:'Boss Drop'},
  parity_edge:  {id:'parity_edge',name:'Parity Edge',icon:'✣',design:'edge',type:'melee', damage:4,cooldown:.38,reach:72,color:'#ff8fd8',rarity:'Boss Drop'},
  append_axe:   {id:'append_axe',name:'Bubble Axe',icon:'+',design:'appendAxe',type:'melee',damage:2,cooldown:.46,reach:60,color:'#66f0a7',rarity:'Mastery 4'},
  slice_scythe: {id:'slice_scythe',name:'Swap Scythe',icon:'[:]',design:'sliceScythe',type:'melee',damage:2,cooldown:.40,reach:90,color:'#c887ff',rarity:'Mastery 10'},
  index_bow:    {id:'index_bow',name:'Minimum Bow',icon:'[0]',design:'indexBow',type:'ranged',damage:1,cooldown:.22,speed:10.2,life:2.0,color:'#62b8ff',rarity:'Mastery 16'},
  extend_launcher:{id:'extend_launcher',name:'Insertion Launcher',icon:'EXT',design:'extendLauncher',type:'ranged',damage:1,cooldown:.56,speed:8.0,life:1.8,pellets:3,spread:.12,color:'#ffb45f',rarity:'Mastery 22'},
  sort_disc:    {id:'sort_disc',name:'Sort Disc',icon:'SRT',design:'sortDisc',type:'ranged',damage:2,cooldown:.42,speed:8.8,life:1.7,pierce:2,color:'#ffe36b',rarity:'Mastery 28'}
});
const BOSS_WEAPON_BY_WORLD = ['xor_saber','nand_blaster','cache_hammer','storage_rifle','parity_edge'];
const MOB_WEAPON_DROPS = Object.freeze({
  slime:{weapon:'byte_dagger',minLevel:0,killThreshold:3},
  bat:{weapon:'pulse_wand',minLevel:1,killThreshold:2},
  bug:{weapon:'logic_spear',minLevel:2,killThreshold:2}
});
const MASTERY_WEAPON_REWARDS = Object.freeze({4:'append_axe',10:'slice_scythe',16:'index_bow',22:'extend_launcher',28:'sort_disc'});

/* ------------------------ List Companions ----------------- */
const PETS = Object.freeze({
  index_fox:{id:'index_fox',name:'Recursion Fox',icon:'[0]',color:'#69c8ff',perk:'Loot Magnet',description:'Collects nearby weapon drops from a wider range.',pickupBonus:30},
  append_slime:{id:'append_slime',name:'Set Slime',icon:'APP',color:'#72f0a6',perk:'Faster Recovery',description:'Restores one heart every three defeated mobs.',healEvery:3},
  slice_owl:{id:'slice_owl',name:'Tuple Owl',icon:'[:]',color:'#c38aff',perk:'Quicker Dash',description:'Reduces the dash cooldown.',dashScale:.82},
  sort_bot:{id:'sort_bot',name:'Dictionary Bot',icon:'SRT',color:'#ffe36b',perk:'Faster Attacks',description:'Reduces weapon attack cooldowns.',attackScale:.88},
  reindeer:{id:'reindeer',name:'Christmas Reindeer',icon:'R',color:'#e4b17a',perk:'Ride • 10s • +60% speed',description:'Press R to mount for 10 seconds, with a 20-second recovery after the ride.',rideDuration:10,rideRecovery:20,rideSpeed:1.6}
});
const PET_IDS=Object.freeze(Object.keys(PETS));
const DEFAULT_PET_ID='index_fox';

/* ------------------------ Sorting Concept Powers ------- */
const POWER_LEVEL_XP = Object.freeze([0,4,10,18]);
const CONCEPT_POWERS = Object.freeze({
  binary_beam:{id:'binary_beam',name:'Neighbor Beam',concept:'Compare Neighboring Values',icon:'[]',color:'#65e7ff',cooldown:4.6,description:'Launches a sequence of list-element bolts.'},
  xor_burst:{id:'xor_burst',name:'Swap Burst',concept:'Swap Out-of-Order Neighbors',icon:'[:]',color:'#b67cff',cooldown:4.8,description:'Fires a pair of mirrored bolts.'},
  ram_overclock:{id:'ram_overclock',name:'Pass Boost',concept:'One Pass at a Time',icon:'DYN',color:'#7dffae',cooldown:5.0,description:'Boosts movement during a sorting pass.'},
  ascii_array:{id:'ascii_array',name:'Key Array',concept:'Sort by a Chosen Key',icon:'a,b',color:'#ffe274',cooldown:4.7,description:'Launches a sequence of key-value bolts.'},
  rle_compressor:{id:'rle_compressor',name:'Duplicate Crusher',concept:'Keep Duplicate Values',icon:'CNT',color:'#ffad55',cooldown:5.1,description:'Compresses repeated matches into a heavy packet.'},
  parity_pulse:{id:'parity_pulse',name:'Compare Pulse',concept:'Compare Before Moving',icon:'IN',color:'#ff8fd8',cooldown:5.4,description:'Checks every direction for matching targets.'},
  alu_surge:{id:'alu_surge',name:'Order Surge',concept:'Arrange Values in Order',icon:'SUM',color:'#ffcf5a',cooldown:4.8,description:'Releases an ordered ring of energy.'},
  control_command:{id:'control_command',name:'Minimum Command',concept:'minIndex = Smallest Position',icon:'[0]',color:'#74b9ff',cooldown:5.0,description:'Directs indexed bolts toward the target.'},
  bus_barrage:{id:'bus_barrage',name:'Range Barrage',concept:'range() Visits Positions',icon:'RNG',color:'#46e0d1',cooldown:4.7,description:'Sends loop packets through selected positions.'},
  register_restore:{id:'register_restore',name:'Record Restore',concept:'Move the Whole Record',icon:'MUT',color:'#7dff9b',cooldown:6.4,description:'Changes the explorer’s state by restoring health and readiness.'},
  branch_warp:{id:'branch_warp',name:'Suffix Warp',concept:'Skip the Completed Right End',icon:'-1',color:'#c58cff',cooldown:5.2,description:'Warps from the end of the current path.'},
  shift_cannon:{id:'shift_cannon',name:'Shift Cannon',concept:'Shift Larger Values Right',icon:'APP',color:'#91c8ff',cooldown:5.0,description:'Shifts a heavy projectile through the battlefield.'},
  load_store_link:{id:'load_store_link',name:'Prefix Link',concept:'Grow the Sorted Prefix',icon:'EXT',color:'#ff9f68',cooldown:4.9,description:'Links several projectiles into one ordered attack.'},
  while_loop_volley:{id:'while_loop_volley',name:'Insertion Volley',concept:'Save, Shift, Insert',icon:'FOR',color:'#ff75ad',cooldown:5.1,description:'Traverses a list of repeated attack paths.'},
  function_call:{id:'function_call',name:'Sort Call',concept:'Ascending = Smallest to Largest',icon:'SRT',color:'#a8e063',cooldown:4.8,description:'Sorts reusable attack packets toward the target.'}
});
const CONCEPT_POWER_IDS = Object.freeze(Object.keys(CONCEPT_POWERS));
// Original animated GIF is composited by the browser beneath the canvas.
const BACKGROUND_ASSETS = Object.freeze([
  Object.freeze({id:'christmas',name:'Cozy Christmas',src:ANIMATED_BACKDROP})
]);
const WORLD_BACKGROUND_IDS = Object.freeze(['christmas','christmas','christmas','christmas','christmas']);
window.BitboundGameCatalog = Object.freeze({
  conceptPowers:Object.freeze(CONCEPT_POWER_IDS.map(id=>Object.freeze({id,name:CONCEPT_POWERS[id].name,concept:CONCEPT_POWERS[id].concept}))),
  backgrounds:Object.freeze(BACKGROUND_ASSETS.map(asset=>Object.freeze({...asset}))),
  worldBackgrounds:WORLD_BACKGROUND_IDS,
  bossDesigns:Object.freeze(['control_specter','opcode_colossus','cycle_warden','signal_titan','abstraction_master']),
  mobDesigns:Object.freeze(['bit_slime','packet_bat','data_beetle']),
  weaponDesigns:Object.freeze(Object.values(WEAPONS).map(w=>Object.freeze({id:w.id,design:w.design}))),
  pets:Object.freeze(PET_IDS.map(id=>Object.freeze({...PETS[id]}))),
  masteryWeapons:MASTERY_WEAPON_REWARDS
});
function currentPower(){return CONCEPT_POWERS[state.powerId]||CONCEPT_POWERS.binary_beam;}
function powerLevelFromXp(xp=state.powerXp){let level=1;for(let i=1;i<POWER_LEVEL_XP.length;i++)if(xp>=POWER_LEVEL_XP[i])level=i+1;return level;}
function powerLevel(){return powerLevelFromXp();}
function nextPowerXp(){const lv=powerLevel();return lv>=POWER_LEVEL_XP.length?null:POWER_LEVEL_XP[lv];}
function powerCooldownMax(){return currentPower().cooldown*[1,.90,.82,.74][powerLevel()-1];}
function randomConceptPowerId(){try{const a=new Uint32Array(1);crypto.getRandomValues(a);return CONCEPT_POWER_IDS[a[0]%CONCEPT_POWER_IDS.length];}catch(e){return CONCEPT_POWER_IDS[Math.floor(Math.random()*CONCEPT_POWER_IDS.length)];}}
function addPowerXp(amount,source='MOB'){const before=powerLevel();state.powerXp+=Math.max(0,amount|0);const after=powerLevel();if(after>before){sfx.powerUp();setTimeout(()=>toast(`CONCEPT POWER UPGRADED — ${currentPower().name.toUpperCase()} LV ${after}!`,'#ffd166'),160);}updateHotbar();return after>before;}
function nearestPowerTarget(maxRange=760){return nearestHostileTarget(maxRange);}
function pushPowerProjectile({angle,speed=8.5,damage=1,life=1.7,size=10,color,glyph='',kind='conceptPower',noTile=false}){const p=playerCenter(),projectile={alive:true,friendly:true,power:true,kind,x:p.x-size/2+player.dir*12,y:p.y-size/2,w:size,h:size,vx:Math.cos(angle)*speed,vy:Math.sin(angle)*speed,damage,life,color,glyph,noTile};return queueProjectile(projectile);}
function powerAimAngle(){const p=playerCenter(),target=nearestPowerTarget();if(target)return Math.atan2((target.y+target.h/2)-p.y,(target.x+target.w/2)-p.x);return player.dir>0?0:Math.PI;}
function safeBranchWarp(distance){
  const direction=player.dir||1,target=clamp(player.x+direction*distance,0,COLS*TILE-player.w);let next=player.x;
  while(Math.abs(target-next)>1){const step=Math.sign(target-next)*Math.min(3,Math.abs(target-next));if(tileCollisionRect(next+step,player.y,player.w,player.h,true))break;next+=step;}
  player.x=next;player.vx=direction*2.4;player.invuln=Math.max(player.invuln,.38);state.camera.shake=Math.max(state.camera.shake,3);
}
function castConceptPower(){
  if(state.paused||!state.started)return;
  if(state.powerCooldown>0){toast(`${currentPower().name}: ${state.powerCooldown.toFixed(1)}s cooldown.`,'#9bb6ca');return;}
  if(state.boss&&state.boss.active&&!state.boss.dead)dismissRespawnBanner();
  const power=currentPower(),lv=powerLevel(),base=powerAimAngle();state.powerCooldown=powerCooldownMax();updateHotbar();sfx.powerCast();
  const p=playerCenter();
  burst(p.x,p.y,power.color,12+lv*3);
  if(power.id==='binary_beam'){
    const count=1+lv;for(let i=0;i<count;i++){const off=(i-(count-1)/2)*.045;pushPowerProjectile({angle:base+off,speed:9.4,damage:1,life:1.55,size:11,color:power.color,glyph:i%2?'1':'0',kind:'binaryPower'});}
    toast(`NEIGHBOR BEAM LV ${lv} — ORDERED ELEMENTS DEPLOYED!`,power.color);
  }else if(power.id==='xor_burst'){
    const offsets=lv===1?[-.22,.22]:lv===2?[-.30,-.08,.08,.30]:lv===3?[-.36,-.16,.16,.36]:[-.42,-.22,0,.22,.42];for(const off of offsets)pushPowerProjectile({angle:base+off,speed:8.5,damage:1,life:1.8,size:11,color:power.color,glyph:'⊕',kind:'xorPower'});
    toast(`SWAP BURST LV ${lv} — START IN, STOP OUT!`,power.color);
  }else if(power.id==='ram_overclock'){
    state.powerBuff=2.0+lv*.55;player.dashCd=0;player.attackCd=0;player.invuln=Math.max(player.invuln,.20+lv*.08);burst(p.x,p.y,power.color,18+lv*3);
    toast(`PASS BOOST LV ${lv} — GROW, SHRINK, MOVE!`,power.color);
  }else if(power.id==='ascii_array'){
    const letters=['A','B','C','D','E','F'];const count=1+lv;for(let i=0;i<count;i++){const off=(i-(count-1)/2)*.11;pushPowerProjectile({angle:base+off,speed:8.8,damage:1,life:1.9,size:12,color:power.color,glyph:letters[i],kind:'asciiPower'});}
    toast(`KEY ARRAY LV ${lv} — ELEMENTS LAUNCHED!`,power.color);
  }else if(power.id==='rle_compressor'){
    const damage=1+Math.ceil(lv/2),size=16+lv*3;pushPowerProjectile({angle:base,speed:7.2+lv*.35,damage,life:2.0,size,color:power.color,glyph:`${lv+2}A`,kind:'rlePower'});
    toast(`DUPLICATE CRUSHER LV ${lv} — MATCHES COUNTED!`,power.color);
  }else if(power.id==='parity_pulse'){
    const count=4+lv*2;for(let i=0;i<count;i++){const a=i*Math.PI*2/count;pushPowerProjectile({angle:a,speed:6.6+lv*.25,damage:1,life:1.15,size:10,color:power.color,glyph:i%2?'1':'0',kind:'parityPower',noTile:true});}player.invuln=Math.max(player.invuln,.24+lv*.08);
    toast(`COMPARE PULSE LV ${lv} — TARGET IN RANGE!`,power.color);
  }else if(power.id==='alu_surge'){
    const count=4+lv*2;for(let i=0;i<count;i++){const a=i*Math.PI*2/count;pushPowerProjectile({angle:a,speed:6.8+lv*.3,damage:1,life:1.35,size:11,color:power.color,glyph:i%2?'+':'∧',kind:'aluPower',noTile:true});}
    toast(`ORDER SURGE LV ${lv} — ELEMENTS TOTALED!`,power.color);
  }else if(power.id==='control_command'){
    const count=1+lv;for(let i=0;i<count;i++){const off=(i-(count-1)/2)*.09;pushPowerProjectile({angle:base+off,speed:9.0,damage:1,life:1.75,size:12,color:power.color,glyph:'CU',kind:'controlPower'});}player.invuln=Math.max(player.invuln,.16+lv*.06);
    toast(`MINIMUM COMMAND LV ${lv} — POSITION LOCKED!`,power.color);
  }else if(power.id==='bus_barrage'){
    const labels=['A','D','C'],passes=1+Math.floor((lv-1)/2);for(let pass=0;pass<passes;pass++)for(let i=0;i<labels.length;i++){const off=(i-1)*(.12+pass*.05);pushPowerProjectile({angle:base+off,speed:8.4+pass*.5,damage:1,life:1.85,size:11,color:power.color,glyph:labels[i],kind:'busPower'});}
    toast(`RANGE BARRAGE LV ${lv} — POSITIONS VISITED!`,power.color);
  }else if(power.id==='register_restore'){
    const heal=1+(lv>=3?1:0),before=player.health;player.health=Math.min(MAX_HEALTH,player.health+heal);player.dashCd=0;player.attackCd=0;player.invuln=Math.max(player.invuln,.28+lv*.06);state.powerBuff=Math.max(state.powerBuff,.7+lv*.18);burst(p.x,p.y,power.color,18+lv*3);
    toast(`RECORD RESTORE LV ${lv} — ${player.health>before?`+${player.health-before} HEALTH • `:''}STATE CHANGED!`,power.color);
  }else if(power.id==='branch_warp'){
    safeBranchWarp(72+lv*22);const after=playerCenter();burst(after.x,after.y,power.color,18+lv*2);
    toast(`SUFFIX WARP LV ${lv} — -1 FROM THE END!`,power.color);
  }else if(power.id==='shift_cannon'){
    pushPowerProjectile({angle:base,speed:8.1+lv*.35,damage:1+Math.ceil(lv/2),life:2.05,size:15+lv*2,color:power.color,glyph:'>>',kind:'shiftPower'});
    toast(`SHIFT CANNON LV ${lv} — ONE OBJECT ADDED!`,power.color);
  }else if(power.id==='load_store_link'){
    const count=2+lv;for(let i=0;i<count;i++){const off=(i-(count-1)/2)*.10;pushPowerProjectile({angle:base+off,speed:8.6,damage:1,life:1.8,size:12,color:power.color,glyph:i%2?'ST':'LD',kind:'ioPower'});}
    toast(`PREFIX LINK LV ${lv} — EVERY OBJECT ADDED!`,power.color);
  }else if(power.id==='while_loop_volley'){
    const count=3+lv*2;for(let i=0;i<count;i++){const off=(i-(count-1)/2)*.085;pushPowerProjectile({angle:base+off,speed:7.8+(i%2)*.5,damage:1,life:1.9,size:10,color:power.color,glyph:'W',kind:'loopPower'});}
    toast(`INSERTION VOLLEY LV ${lv} — VISIT EACH ELEMENT!`,power.color);
  }else{
    const count=1+lv;for(let i=0;i<count;i++){const off=(i-(count-1)/2)*.13;pushPowerProjectile({angle:base+off,speed:8.9,damage:1,life:1.85,size:12,color:power.color,glyph:'f()',kind:'functionPower'});}
    toast(`SORT CALL LV ${lv} — SMALLEST TO LARGEST!`,power.color);
  }
}

const WORLD_PALETTES = Object.freeze([
  Object.freeze({sky:["#6d73d6","#d9e6ff"],accent:"#65e7ff",accent2:"#b67cff",ground:"#5b4a39",stone:"#4a4f59",dirt:"#6d5845",brick:"#4d463e",ore:"#61e6ff",fog:"#243056"}),
  Object.freeze({sky:["#28100c","#5b2518"],accent:"#ffad55",accent2:"#ff5e5e",ground:"#5a3b2f",stone:"#453330",dirt:"#6c4935",brick:"#663427",ore:"#ffd56a",fog:"#1b0b08"}),
  Object.freeze({sky:["#10152d","#333968"],accent:"#c77dff",accent2:"#ff83ec",ground:"#45405b",stone:"#363449",dirt:"#514762",brick:"#3f3754",ore:"#b990ff",fog:"#101024"}),
  Object.freeze({sky:["#102f2a","#4c7866"],accent:"#7dffae",accent2:"#7ec8ff",ground:"#4b4938",stone:"#3f4a43",dirt:"#58604b",brick:"#3f554b",ore:"#8fffc0",fog:"#0c2421"}),
  Object.freeze({sky:["#08121e","#193b59"],accent:"#8db8ff",accent2:"#ff8fd8",ground:"#3b4b5b",stone:"#263443",dirt:"#3e5364",brick:"#263e57",ore:"#ff93df",fog:"#050b12"})
]);

/* ------------------------ Trees BST AVL World Model ---------- */
const QUESTIONS = window.BitboundQuestions;
if (!QUESTIONS) throw new Error('questions.js must load before game.js.');
QUESTIONS.validate();

const WORLD_LESSONS = Object.freeze([
  {
    "name": "TREE FOUNDATIONS",
    "subtitle": "Nodes • Edges • Depth • BFS",
    "boss": "INTELLIGENCE WARDEN",
    "mission": "Answer four multiple-choice shrines, then complete 3 terminal questions to unlock the guardian.",
    "guide": [
      {
        "title": "Tree structure",
        "html": "<h3>Tree structure</h3><p>A tree is connected and acyclic. A nonempty tree with n nodes has n − 1 edges.</p>"
      },
      {
        "title": "Relationships",
        "html": "<h3>Relationships</h3><p>The root has no parent; siblings share a parent; a leaf has no children.</p>"
      },
      {
        "title": "Depth and height",
        "html": "<h3>Depth and height</h3><p>Depth counts edges from the root. Height counts edges on the longest downward path to a leaf. A binary node has at most two children.</p>"
      },
      {
        "title": "Breadth-first traversal",
        "html": "<h3>Breadth-first traversal</h3><p>BFS uses a FIFO queue and visits nodes level by level, left to right.</p>"
      }
    ]
  },
  {
    "name": "TRAVERSALS & BST ORDER",
    "subtitle": "DFS • Python • Complexity • Ordering",
    "boss": "PERCEPTION SENTINEL",
    "mission": "Answer four multiple-choice shrines, then complete 2 terminal questions to unlock the guardian.",
    "guide": [
      {
        "title": "Preorder",
        "html": "<h3>Preorder</h3><p>Visit root, then left subtree, then right subtree.</p>"
      },
      {
        "title": "Inorder and postorder",
        "html": "<h3>Inorder and postorder</h3><p>Inorder visits left, root, right. Postorder visits left, right, root.</p>"
      },
      {
        "title": "Recursive traversal",
        "html": "<h3>Recursive traversal</h3><p>Stop when the node is None. Visiting every node once takes O(n) time.</p>"
      },
      {
        "title": "BST ordering",
        "html": "<h3>BST ordering</h3><p>All left-subtree keys must be smaller and all right-subtree keys larger than the node. Respect every ancestor’s bounds.</p>"
      }
    ]
  },
  {
    "name": "BST OPERATIONS",
    "subtitle": "Search • Insertion • Deletion • Successor",
    "boss": "LEARNING KEEPER",
    "mission": "Answer four multiple-choice shrines, then complete 2 terminal questions to unlock the guardian.",
    "guide": [
      {
        "title": "Search and insertion",
        "html": "<h3>Search and insertion</h3><p>Compare the key with the current node. Go left for smaller, right for larger. Insert at an empty child position.</p>"
      },
      {
        "title": "Minimum and successor",
        "html": "<h3>Minimum and successor</h3><p>Follow left links for the minimum. The successor is the next larger key; if a right subtree exists, use its minimum.</p>"
      },
      {
        "title": "Deletion",
        "html": "<h3>Deletion</h3><p>Remove a leaf; promote an only child; for two children replace with the inorder successor and remove its old node.</p>"
      },
      {
        "title": "Python minimum",
        "html": "<h3>Python minimum</h3><p>A loop following root.left until None locates the leftmost node.</p>"
      }
    ]
  },
  {
    "name": "AVL FOUNDATIONS & SINGLE ROTATIONS",
    "subtitle": "Skew • Height • Balance • LL / RR",
    "boss": "FROST WEREWOLF",
    "mission": "Answer four multiple-choice shrines, then complete 2 terminal questions to unlock the guardian.",
    "guide": [
      {
        "title": "BST height",
        "html": "<h3>BST height</h3><p>Sorted insertion into an ordinary BST can produce a chain. Worst-case search is O(n).</p>"
      },
      {
        "title": "AVL rule",
        "html": "<h3>AVL rule</h3><p>An AVL tree is a BST with subtree height difference at most one at every node.</p>"
      },
      {
        "title": "Balance factor",
        "html": "<h3>Balance factor</h3><p>BF = h(left) − h(right). Empty height is −1 and leaf height is 0. Allowed BF values are −1, 0, +1.</p>"
      },
      {
        "title": "Single rotations",
        "html": "<h3>Single rotations</h3><p>LL is repaired by a right rotation at the unbalanced node. RR is repaired by a left rotation.</p>"
      }
    ]
  },
  {
    "name": "AVL ROTATIONS & UPDATES",
    "subtitle": "LR / RL • Insertion • Deletion • Efficiency",
    "boss": "SANTA CLAUS",
    "mission": "Answer four multiple-choice shrines, then complete 1 terminal question to unlock the guardian.",
    "guide": [
      {
        "title": "Double rotations",
        "html": "<h3>Double rotations</h3><p>LR: left rotation at the heavy child, then right rotation at the unbalanced node. RL: right at the heavy child, then left at the unbalanced node.</p>"
      },
      {
        "title": "Insertion",
        "html": "<h3>Insertion</h3><p>Insert using BST rules, update heights bottom-up, check balance and rotate when needed.</p>"
      },
      {
        "title": "Deletion",
        "html": "<h3>Deletion</h3><p>Delete using BST rules, update heights, and repair affected ancestors up to the root. A balanced heavy child uses the outer single rotation.</p>"
      },
      {
        "title": "Complexity",
        "html": "<h3>Complexity</h3><p>AVL height is O(log n), so search, insertion and deletion are O(log n) worst case. A full traversal remains O(n).</p>"
      }
    ]
  }
]);
function makeShrine(questionId, localIndex) {
  const item = QUESTIONS.get(questionId);
  return Object.freeze({...item,
    title:`QUESTION ${item.number} — ${item.topic.toUpperCase()}`,
    lesson:`Trees BST AVL Quiz • Assessment page ${item.sourcePage} • ${item.type==='code'?'Write and test Python code.':'Choose the best answer.'}`,
    hint:`Review the ${item.topic} reminders in the Field Guide, then try again.`
  });
}
const worlds = Object.freeze(WORLD_LESSONS.map((lesson, level) => {
  const questionIds=QUESTIONS.worldIds[level];
  return Object.freeze({...WORLD_PALETTES[level],name:lesson.name,subtitle:lesson.subtitle,boss:lesson.boss,
    runnerMission:lesson.mission,guide:lesson.guide,questionIds,
    shrines:Object.freeze(questionIds.slice(0,4).map(makeShrine))});
}));

const state = {
  started:false, raceStarted:false, paused:true, level:0, team:'', members:[], score:0, wrong:0, academicPoints:ACADEMIC_SCORING.maximumPoints, deaths:0,
  elapsedBase:0, startPerf:0, selected:0, blocks:12, torches:6,
  solved: worlds.map(()=>[false,false,false,false]), assessmentPassed: worlds.map(()=>false), bossDefeated: worlds.map(()=>false),
  checkpoint:{col:4,label:'World Start'}, camera:{x:0,y:0,shake:0}, keys:Object.create(null), mouse:{x:0,y:0,down:false},
  currentInteract:null, currentShrine:null, guideTab:0, toastTimer:0, rewardTimer:0, saveTimer:0, lastTs:0, lastFrameTs:0, timerUiTs:0, uiAccumulator:0, gameTime:0, needsRender:true,
  answerStreak:0,bestStreak:0,
  world:null, torchesPlaced:[], chests:[], enemies:[], projectiles:[], particles:[], loot:[], boss:null, bossUnlocked:false,
  weapons:['data_blade'], weaponIndex:0, mobKills:{slime:0,bat:0,bug:0},totalMobKills:0,
  powerId:'binary_beam', powerXp:0, powerCooldown:0, powerBuff:0,
  completedIds:new Set(),submissions:[],instructorUsed:false,shrineSubmitting:false,assessmentSubmitting:false,debug:false, respawnBannerTimer:0, appearance:null,petId:DEFAULT_PET_ID
};

const player = {x:120,y:0,w:24,h:44,vx:0,vy:0,dir:1,onGround:false,health:MAX_HEALTH,invuln:0,attack:0,attackCd:0,runFrame:0,runClock:0,airJumps:MOBILITY.airJumps,dashCd:0,dashTime:0,dashDir:1,dropTimer:0};
const pet={x:82,y:0,phase:0,rideTime:0,rideCd:0};

const APPEARANCE_PALETTES = {
  skin:['#f4d2b8','#e7b58b','#c98b62','#a96643','#7a452e','#4e2e22'],
  hair:['#20160f','#4a2c1b','#8b542e','#d19a4a','#d8d2c2','#151a25','#6f3a80','#2e6c68'],
  eyes:['#24170f','#315c8a','#3b774d','#8a5d2a','#6e3c87','#b7d7e8'],
  outfit:['#344c78','#7b3048','#2f6a55','#765a2f','#4c3b78','#3c5d67','#8a3f2a','#424b5a'],
  accent:['#63dfff','#ffd166','#ff7a9e','#7dff9b','#c77dff','#ff9a4b','#e7edf7','#64f0d0']
};
const DEFAULT_APPEARANCE = {skin:'#e7b58b',hair:'#20160f',eyes:'#315c8a',outfit:'#344c78',accent:'#63dfff',hairStyle:'short',outfitStyle:'armor'};
function cloneAppearance(a){return {...DEFAULT_APPEARANCE,...(a||{})};}
state.appearance=cloneAppearance(DEFAULT_APPEARANCE);

const enemyIndex=new SpatialHash1D(128);
const activeEnemyBuffer=[];
const particlePool=new ObjectPool(
  ()=>({x:0,y:0,vx:0,vy:0,life:0,color:'#fff',size:2}),
  (particle,seed)=>{particle.x=seed.x;particle.y=seed.y;particle.vx=seed.vx;particle.vy=seed.vy;particle.life=seed.life;particle.color=seed.color;particle.size=seed.size;},
  256
);

function queueProjectile(projectile){
  return pushBounded(state.projectiles,projectile,PERF.maxProjectiles,{replace:item=>item.alive&&!item.power});
}


/* ------------------------ Audio Engine ---------------------- */
// One pre-mixed, three-song soundtrack. Transitions are baked into the audio,
// so the existing single playback clock remains continuous across the campaign.
const CHRISTMAS_BGM = Object.freeze({src:'assets/christmas-playlist.mp3?v=treesbstavlquality1',volume:0.14,duckedVolume:0.065});

const SFX_LIBRARY = Object.freeze({
  jump:[{freq:250,dur:.06,type:'square',gain:.035,slide:100}],
  footstep:[{freq:92,dur:.035,type:'triangle',gain:.016,slide:-12}],
  land:[{freq:78,dur:.07,type:'triangle',gain:.026,slide:-25}],
  swing:[{freq:175,dur:.055,type:'triangle',gain:.034,slide:150}],
  shoot:[{freq:430,dur:.045,type:'square',gain:.031,slide:170,wait:.028},{freq:610,dur:.055,type:'square',gain:.021,slide:-90}],
  impact:[{freq:125,dur:.055,type:'sawtooth',gain:.032,slide:-55}],
  hurt:[{freq:155,dur:.12,type:'sawtooth',gain:.037,slide:-80}],
  enemyDown:[{freq:220,dur:.055,type:'square',gain:.025,slide:-80,wait:.035},{freq:125,dur:.09,type:'triangle',gain:.025,slide:-55}],
  pickup:[{freq:660,dur:.06,type:'square',gain:.032,slide:120,wait:.04},{freq:880,dur:.085,type:'triangle',gain:.027,slide:90}],
  chest:[{freq:390,dur:.05,type:'square',gain:.026,slide:55,wait:.04},{freq:590,dur:.07,type:'triangle',gain:.028,slide:95}],
  correct:[{freq:520,dur:.07,type:'square',gain:.03,slide:45,wait:.055},{freq:700,dur:.08,type:'square',gain:.028,slide:55,wait:.055},{freq:900,dur:.11,type:'triangle',gain:.025,slide:70}],
  wrong:[{freq:135,dur:.18,type:'sawtooth',gain:.038,slide:-55}],
  shrine:[{freq:470,dur:.05,type:'sine',gain:.024,slide:50,wait:.045},{freq:650,dur:.07,type:'sine',gain:.025,slide:80}],
  terminal:[{freq:260,dur:.04,type:'square',gain:.024,slide:90,wait:.035},{freq:480,dur:.055,type:'square',gain:.022,slide:110}],
  portal:[{freq:320,dur:.22,type:'sine',gain:.036,slide:500}],
  portalOpen:[{freq:300,dur:.07,type:'sine',gain:.026,slide:120,wait:.05},{freq:520,dur:.10,type:'sine',gain:.026,slide:160}],
  mine:[{freq:145,dur:.035,type:'square',gain:.024,slide:-30}],
  place:[{freq:310,dur:.045,type:'square',gain:.021,slide:-30}],
  boss:[{freq:78,dur:.16,type:'sawtooth',gain:.037,slide:18,wait:.10},{freq:112,dur:.20,type:'sawtooth',gain:.035,slide:32}],
  bossDefeat:[{freq:230,dur:.09,type:'triangle',gain:.033,slide:140,wait:.06},{freq:430,dur:.11,type:'triangle',gain:.031,slide:190,wait:.07},{freq:760,dur:.19,type:'sine',gain:.03,slide:100}],
  uiOpen:[{freq:500,dur:.04,type:'sine',gain:.018,slide:75}],
  uiClose:[{freq:420,dur:.04,type:'sine',gain:.016,slide:-65}],
  checkpoint:[{freq:430,dur:.045,type:'square',gain:.024,slide:35,wait:.035},{freq:575,dur:.07,type:'square',gain:.025,slide:45}],
  respawn:[{freq:250,dur:.075,type:'sine',gain:.028,slide:100,wait:.045},{freq:390,dur:.10,type:'sine',gain:.026,slide:130}],
  enemyShoot:[{freq:205,dur:.04,type:'square',gain:.018,slide:55}],
  weaponDrop:[{freq:310,dur:.055,type:'triangle',gain:.025,slide:90,wait:.04},{freq:500,dur:.09,type:'triangle',gain:.026,slide:130}],
  worldAdvance:[{freq:265,dur:.06,type:'sine',gain:.024,slide:100,wait:.045},{freq:400,dur:.08,type:'sine',gain:.025,slide:120,wait:.045},{freq:580,dur:.11,type:'sine',gain:.026,slide:150}],
  dash:[{freq:190,dur:.045,type:'sawtooth',gain:.026,slide:240,wait:.02},{freq:420,dur:.055,type:'triangle',gain:.020,slide:120}],
  doubleJump:[{freq:330,dur:.05,type:'square',gain:.026,slide:150,wait:.035},{freq:560,dur:.06,type:'triangle',gain:.020,slide:110}],
  drop:[{freq:210,dur:.055,type:'triangle',gain:.021,slide:-110}],
  bossWarn:[{freq:620,dur:.055,type:'square',gain:.024,slide:-40,wait:.055},{freq:620,dur:.055,type:'square',gain:.024,slide:-40}],
  bossCharge:[{freq:145,dur:.12,type:'sawtooth',gain:.034,slide:260}],
  shockwave:[{freq:95,dur:.10,type:'triangle',gain:.035,slide:-25,wait:.04},{freq:150,dur:.13,type:'sawtooth',gain:.026,slide:-50}],
  equip:[{freq:540,dur:.045,type:'square',gain:.021,slide:35}],
  powerCast:[{freq:310,dur:.05,type:'square',gain:.026,slide:220,wait:.035},{freq:640,dur:.09,type:'triangle',gain:.025,slide:160}],
  powerUp:[{freq:420,dur:.06,type:'square',gain:.027,slide:90,wait:.045},{freq:620,dur:.08,type:'triangle',gain:.028,slide:130,wait:.045},{freq:880,dur:.12,type:'sine',gain:.026,slide:100}]
});

const AudioEngine = {
  ctx:null, master:null, sfxBus:null, musicBus:null,
  music:null, musicSource:null, musicMode:'world', level:0,
  musicEnabled:true, sfxEnabled:true, ducked:false, voices:0,
  init(){
    let created=false;
    if(!this.ctx){
      try{
        created=true;
        this.ctx=new (window.AudioContext||window.webkitAudioContext)();
        this.master=this.ctx.createGain(); this.sfxBus=this.ctx.createGain(); this.musicBus=this.ctx.createGain();
        this.sfxBus.connect(this.master); this.musicBus.connect(this.master); this.master.connect(this.ctx.destination);
        this.master.gain.value=.9; this.sfxBus.gain.value=1; this.musicBus.gain.value=CHRISTMAS_BGM.volume;
      }catch(e){ return null; }
    }
    if(this.ctx.state==='suspended'&&!document.hidden)this.ctx.resume().catch(()=>{});
    if(created)this.refreshMix();return this.ctx;
  },
  refreshMix(){
    const musicLevel=this.musicEnabled?(this.ducked?CHRISTMAS_BGM.duckedVolume:CHRISTMAS_BGM.volume):0;
    if(this.ctx){
      const now=this.ctx.currentTime;
      this.sfxBus.gain.setTargetAtTime(this.sfxEnabled?1:0,now,.02);
      this.musicBus.gain.setTargetAtTime(musicLevel,now,.08);
    }
    // Native volume is a fallback if Web Audio routing is unavailable.
    if(this.music&&!this.musicSource)this.music.volume=musicLevel;
    updateAudioButtons();
  },
  tone({freq=440,dur=.08,type='square',gain=.03,slide=0,start=0}={},bus='sfx'){
    if(document.hidden||this.voices>=(PERF.richFx?24:14)||!freq) return;
    if(!this.init())return;
    if(bus==='sfx'&&!this.sfxEnabled) return;
    if(bus==='music'&&!this.musicEnabled) return;
    const begin=this.ctx.currentTime+Math.max(0,start);
    const osc=this.ctx.createOscillator(), amp=this.ctx.createGain();
    osc.type=type; osc.frequency.setValueAtTime(freq,begin);
    if(slide) osc.frequency.linearRampToValueAtTime(Math.max(35,freq+slide),begin+dur);
    amp.gain.setValueAtTime(Math.max(.0001,gain),begin); amp.gain.exponentialRampToValueAtTime(.0001,begin+dur);
    this.voices++;osc.onended=()=>{osc.disconnect();amp.disconnect();this.voices=Math.max(0,this.voices-1);};
    osc.connect(amp); amp.connect(bus==='music'?this.musicBus:this.sfxBus); osc.start(begin); osc.stop(begin+dur+.01);
  },
  sequence(seq=[]){
    if(!this.init()||!this.sfxEnabled) return;
    let offset=0; for(const t of seq){this.tone({...t,start:offset},'sfx'); offset+=t.wait??t.dur??.05;}
  },
  prepareMusic(){
    if(this.music)return this.music;
    const audio=new Audio();
    audio.preload='metadata';audio.loop=true;audio.volume=0;
    this.music=audio;
    if(this.ctx){
      try{
        this.musicSource=this.ctx.createMediaElementSource(audio);
        this.musicSource.connect(this.musicBus);
        audio.volume=1;
      }catch(e){this.musicSource=null;}
    }
    this.refreshMix();
    audio.src=CHRISTMAS_BGM.src;
    return audio;
  },
  restart(){
    if(!state.started||!this.musicEnabled||document.hidden)return;
    this.init();
    const audio=this.prepareMusic();
    this.refreshMix();
    // Do not seek/restart the soundtrack at world or boss transitions.
    if(audio.paused)audio.play().catch(()=>{});
  },
  playWorld(level=0){this.level=level;this.musicMode='world';this.restart();},
  playBoss(level=0){this.level=level;this.musicMode='boss';this.restart();},
  stopMusic(){if(this.music)this.music.pause();},
  toggleMusic(){this.musicEnabled=!this.musicEnabled;if(this.musicEnabled)this.restart();else this.stopMusic();this.refreshMix();return this.musicEnabled;},
  toggleSfx(){this.sfxEnabled=!this.sfxEnabled;this.refreshMix();return this.sfxEnabled;},
  setDuck(v){this.ducked=!!v;this.refreshMix();}
};
function ensureAudio(){return AudioEngine.init();}
function updateAudioButtons(){
  if(UI.musicToggle){UI.musicToggle.textContent=AudioEngine.musicEnabled?'♫ MUSIC ON':'♫ MUSIC OFF';UI.musicToggle.classList.toggle('off',!AudioEngine.musicEnabled);}
  if(UI.sfxToggle){UI.sfxToggle.textContent=AudioEngine.sfxEnabled?'✦ SFX ON':'✦ SFX OFF';UI.sfxToggle.classList.toggle('off',!AudioEngine.sfxEnabled);}
}
const sfx=Object.freeze(Object.fromEntries(Object.entries(SFX_LIBRARY).map(([name,seq])=>[name,()=>AudioEngine.sequence(seq)])));

/* ------------------------ Utilities ------------------------- */
function clamp(v,a,b){return Math.max(a,Math.min(b,v));}
function lerp(a,b,t){return a+(b-a)*t;}
function randHash(x,y,s=1){ let n = (x*374761393 + y*668265263 + s*69069) >>> 0; n = (n ^ (n>>13))*1274126177 >>>0; return ((n^(n>>16))>>>0)/4294967295; }
function rects(a,b){return a.x < b.x+b.w && a.x+a.w > b.x && a.y < b.y+b.h && a.y+a.h > b.y;}
function elapsedPrecise(){return Math.max(0,state.elapsedBase + (state.started&&state.raceStarted ? (performance.now()-state.startPerf)/1000 : 0));}
function elapsed(){return Math.floor(elapsedPrecise());}
function timeFmt(sec){sec=Math.max(0,Math.floor(sec)); return `${String(Math.floor(sec/60)).padStart(2,'0')}:${String(sec%60).padStart(2,'0')}`;}
function raceTimeFmt(sec){sec=Math.max(0,Number(sec)||0);const minutes=Math.floor(sec/60),seconds=Math.floor(sec%60),tenths=Math.floor((sec-Math.floor(sec))*10);return `${String(minutes).padStart(2,'0')}:${String(seconds).padStart(2,'0')}.${tenths}`;}
function updateRaceTimerDisplay(){if(UI.hudTime&&state.raceStarted)domWrites.text(UI.hudTime,raceTimeFmt(elapsedPrecise()));}
function allCores(){return state.solved[state.level].every(Boolean);}
function solvedCoreCount(level=state.level){
  let total=0;
  for(const restored of state.solved[level])if(restored)total++;
  return total;
}
function show(el){el.classList.add('show');state.paused=true;state.needsRender=true;AudioEngine.setDuck(true);for(const k of Object.keys(state.keys))state.keys[k]=false;simulationClock.reset();cancelLoop();scheduleLoop();}
function hide(el){el.classList.remove('show');state.paused=UI.overlays.some(overlay=>overlay.classList.contains('show'));state.needsRender=true;AudioEngine.setDuck(state.paused);for(const k of Object.keys(state.keys))state.keys[k]=false;state.lastTs=0;state.lastFrameTs=0;simulationClock.reset();cancelLoop();scheduleLoop();}
function toast(msg,color='#d9edff'){ UI.toast.textContent=msg; UI.toast.style.color=color; UI.toast.classList.add('show'); clearTimeout(state.toastTimer); state.toastTimer=setTimeout(()=>UI.toast.classList.remove('show'),1800); }
function completedQuestionCount(){return state.completedIds.size;}
function markQuestionComplete(id){
  QUESTIONS.get(id); // Reject invalid IDs before they enter the progress set.
  if(state.completedIds.has(id))return false;
  state.completedIds.add(id);return true;
}
function updateCampaignHud(){
  const completed=completedQuestionCount(),total=QUESTIONS.bank.length;
  domWrites.text(UI.campaignCount,`${completed} / ${total}`);
  domWrites.style(UI.campaignFill,'width',`${completed/total*100}%`);
  domWrites.text(UI.hudStreak,`×${state.answerStreak}`);
}
function showKnowledgeReward(title,bonus){
  if(!UI.rewardBanner)return;
  domWrites.text(UI.rewardTitle,title.toUpperCase());
  domWrites.text(UI.rewardMeta,`COMPLETED ${completedQuestionCount()} / ${QUESTIONS.bank.length} • CHAIN ×${state.answerStreak}${bonus?` • +${bonus} SCORE`:''}`);
  UI.rewardBanner.classList.add('show');clearTimeout(state.rewardTimer);
  state.rewardTimer=setTimeout(()=>UI.rewardBanner.classList.remove('show'),2100);
}
function recordCorrectAnswers(count,title){
  state.answerStreak+=count;state.bestStreak=Math.max(state.bestStreak,state.answerStreak);
  const bonus=Math.min(50,Math.max(0,state.answerStreak-1)*5);state.score+=bonus;
  const masteryId=MASTERY_WEAPON_REWARDS[completedQuestionCount()];
  if(masteryId)grantWeapon(masteryId,{equip:true,announce:true,source:'TREES BST AVL MASTERY'});
  updateCampaignHud();showKnowledgeReward(title,bonus);
}
function resetKnowledgeChain(){state.answerStreak=0;updateCampaignHud();}
function expeditionRank(){
  const maximum=ACADEMIC_SCORING.maximumPoints;
  if(state.academicPoints>=maximum)return 'S';
  if(state.academicPoints>=Math.ceil(maximum*.9))return 'A';
  if(state.academicPoints>=Math.ceil(maximum*.8))return 'B';
  return 'C';
}
function academicAttemptStatus(){
  const freeRemaining=Math.max(0,ACADEMIC_SCORING.freeWrongAttempts-state.wrong);
  if(freeRemaining>0)return `${freeRemaining} free wrong attempt${freeRemaining===1?'':'s'} remaining`;
  if(state.wrong===ACADEMIC_SCORING.freeWrongAttempts)return 'Next wrong submission: -1 point';
  return 'Each additional wrong submission: -1 point';
}
function registerWrongSubmission(){
  state.wrong++;
  resetKnowledgeChain();
  let deducted=false;
  if(state.wrong>ACADEMIC_SCORING.freeWrongAttempts&&state.academicPoints>0){
    state.academicPoints=Math.max(0,state.academicPoints-ACADEMIC_SCORING.pointsLostPerExtraWrong);
    deducted=true;
  }
  updateAcademicHud();
  if(deducted)return {deducted,text:`ACADEMIC PENALTY: -1 point. ${state.academicPoints}/${ACADEMIC_SCORING.maximumPoints} points remain.`};
  if(state.wrong===1)return {deducted,text:'FREE WRONG ATTEMPT 1 OF 2 USED. One free wrong attempt remains.'};
  if(state.wrong===ACADEMIC_SCORING.freeWrongAttempts)return {deducted,text:'FREE WRONG ATTEMPT 2 OF 2 USED. The next wrong submission will deduct 1 point.'};
  return {deducted,text:`Academic points are already at 0/${ACADEMIC_SCORING.maximumPoints}.`};
}
function worldData(){return worlds[state.level];}
function currentRunner(){return (state.members&&state.members[CLASSROOM_RACE.pilotMemberIndex]) || state.team || 'Explorer';}
function surfaceAt(col){return state.world?.surface[clamp(Math.floor(col),0,COLS-1)] ?? 20;}
function setTile(c,r,id){
  if(c<0||c>=COLS||r<0||r>=ROWS||state.world.tiles[r][c]===id)return;
  state.world.tiles[r][c]=id;
  terrainCache.invalidate(Math.floor(c/CHUNK_TILES),Math.floor(r/CHUNK_TILES));
  // The tile below may gain or lose its exposed grass cap, including across chunks.
  if(r+1<ROWS)terrainCache.invalidate(Math.floor(c/CHUNK_TILES),Math.floor((r+1)/CHUNK_TILES));
  state.needsRender=true;
}
function getTile(c,r){ if(c<0||c>=COLS||r<0||r>=ROWS) return Tile.STONE; return state.world.tiles[r][c]; }
function isSolid(c,r){return SOLID.has(getTile(c,r));}
function playerCenter(){return {x:player.x+player.w/2,y:player.y+player.h/2};}
function playerInSanctuary(){
  const c=playerCenter().x/TILE;
  if(c<10)return true;
  if(SHRINE_COLS.some(sc=>Math.abs(sc-c)<4.2))return true;
  if(!state.assessmentPassed[state.level]&&Math.abs(TERMINAL_COL-c)<5.5)return true;
  if(state.bossDefeated[state.level]&&Math.abs(PORTAL_COL-c)<4.5)return true;
  return false;
}
function hashString(str){let h=2166136261>>>0; for(let i=0;i<str.length;i++){h^=str.charCodeAt(i); h=Math.imul(h,16777619);} return (h>>>0).toString(36).toUpperCase();}

function onScreen(x,y,w=0,h=0,pad=96){
  return x+w>=state.camera.x-pad && x<=state.camera.x+W+pad &&
    y+h>=state.camera.y-pad && y<=state.camera.y+H+pad;
}

function currentPet(){return PETS[state.petId]||PETS[DEFAULT_PET_ID];}
function selectPet(id){
  if(!PETS[id])return false;state.petId=id;
  for(const option of UI.petOptions){const selected=option.dataset.pet===id;option.classList.toggle('selected',selected);option.setAttribute('aria-pressed',String(selected));}
  updatePetHud();return true;
}
function updatePetHud(){const companion=currentPet();domWrites.text(UI.petHudIcon,companion.icon);domWrites.text(UI.petHudName,companion.name);domWrites.text(UI.petHudPerk,companion.rideDuration?(pet.rideTime>0?`RIDING • ${Math.ceil(pet.rideTime)}s • +60% speed`:pet.rideCd>0?`RECOVERING • ${Math.ceil(pet.rideCd)}s`:'R • RIDE READY (10s)'):companion.perk);const button=$('rideTouch');if(button){const hidden=!companion.rideDuration,disabled=pet.rideTime>0||pet.rideCd>0;if(button.hidden!==hidden)button.hidden=hidden;if(button.disabled!==disabled)button.disabled=disabled;}}
function startReindeerRide(){
  if(!state.started||state.paused||!currentPet().rideDuration)return false;
  if(pet.rideTime>0||pet.rideCd>0)return false;
  pet.rideTime=currentPet().rideDuration;pet.rideCd=0;updatePetHud();sfx.pickup();toast('REINDEER RIDE — +60% running speed for 10 seconds!','#ffe3a8');return true;
}
function tickReindeerRide(dt){
  if(pet.rideTime>0){pet.rideTime=Math.max(0,pet.rideTime-dt);if(pet.rideTime<1e-7){pet.rideTime=0;pet.rideCd=currentPet().rideRecovery||20;toast('REINDEER RESTING — ride again in 20 seconds.','#ffe3a8');}}else pet.rideCd=Math.max(0,pet.rideCd-dt);
  if(currentPet().rideDuration)updatePetHud();
}

function normalizeWeaponState(){
  if(!Array.isArray(state.weapons))state.weapons=['data_blade'];
  state.weapons=[...new Set(state.weapons.filter(id=>WEAPONS[id]))];
  if(!state.weapons.includes('data_blade'))state.weapons.unshift('data_blade');
  state.weaponIndex=clamp(Number.isFinite(state.weaponIndex)?Math.floor(state.weaponIndex):0,0,state.weapons.length-1);
}
function currentWeapon(){return WEAPONS[state.weapons[state.weaponIndex]]||WEAPONS.data_blade;}
function ownsWeapon(id){return state.weapons.includes(id);}
function weaponAlreadyDropped(id){return state.loot.some(l=>l.alive&&l.weaponId===id);}
function grantWeapon(id,{equip=true,announce=true,source='DROP'}={}){
  const w=WEAPONS[id];if(!w)return false;normalizeWeaponState();
  if(ownsWeapon(id)){if(equip)state.weaponIndex=state.weapons.indexOf(id);updateHotbar();return false;}
  state.weapons.push(id);if(equip)state.weaponIndex=state.weapons.length-1;state.score+=35;state.selected=0;updateHotbar();sfx.pickup();sfx.equip();
  if(announce)toast(`${source}: ${w.name.toUpperCase()} ACQUIRED! Press Q to cycle weapons.`,'#ffd166');
  saveGame();return true;
}
function cycleWeapon(step=1){
  if(!state.started||state.paused)return;normalizeWeaponState();if(state.weapons.length<=1){toast('No extra weapons yet. Enemies can drop gear and bosses always drop a weapon.','#9bdcff');return;}
  state.weaponIndex=(state.weaponIndex+step+state.weapons.length)%state.weapons.length;state.selected=0;updateHotbar();const w=currentWeapon();sfx.equip();toast(`EQUIPPED: ${w.name} • ${w.damage} damage${w.type==='ranged'?' • ranged':` • ${w.reach}px reach`}`,'#9bdcff');
}
function spawnWeaponDrop(id,x,y,{guaranteed=false,source='MOB'}={}){
  if(!WEAPONS[id]||ownsWeapon(id)||weaponAlreadyDropped(id))return false;
  const drop=pushBounded(state.loot,{weaponId:id,x:x-12,y:y-16,w:24,h:24,vx:(Math.random()-.5)*1.5,vy:-4.5,t:0,alive:true,guaranteed,source},PERF.maxLoot);
  if(!drop)return false;
  burst(x,y,WEAPONS[id].color,18);sfx.weaponDrop();return true;
}
function maybeDropMobWeapon(e){
  const d=MOB_WEAPON_DROPS[e.type];if(!d)return;
  state.mobKills[e.type]=(state.mobKills[e.type]||0)+1;
  if(state.level<d.minLevel||ownsWeapon(d.weapon)||weaponAlreadyDropped(d.weapon))return;
  if(state.mobKills[e.type]===d.killThreshold)spawnWeaponDrop(d.weapon,e.x+e.w/2,e.y+e.h/2,{source:'MOB DROP'});
}
function bossWeaponId(level=state.level){return BOSS_WEAPON_BY_WORLD[clamp(level,0,BOSS_WEAPON_BY_WORLD.length-1)];}
function dropBossWeapon(level,x,y){
  const id=bossWeaponId(level);if(!id||ownsWeapon(id))return false;
  return spawnWeaponDrop(id,x,y,{guaranteed:true,source:'BOSS DROP'});
}
function grantBossRewardIfMissing(level=state.level,announce=false){
  const id=bossWeaponId(level);if(!id||ownsWeapon(id))return false;return grantWeapon(id,{equip:true,announce,source:'BOSS DROP'});
}
function inferLegacyBossWeapons(){
  if(!Array.isArray(state.bossDefeated))return;
  state.bossDefeated.forEach((done,i)=>{const id=bossWeaponId(i);if(done&&id&&!state.weapons.includes(id))state.weapons.push(id);});normalizeWeaponState();
}
function nearestHostileTarget(maxRange=560){
  const p=playerCenter();let best=null,bestD=maxRange;
  enemyIndex.forEach(p.x-maxRange,p.x+maxRange,e=>{if(!e.alive)return;const d=Math.hypot((e.x+e.w/2)-p.x,(e.y+e.h/2)-p.y);if(d<bestD){best=e;bestD=d;}});
  const b=state.boss;if(b&&b.active&&!b.dead){const d=Math.hypot((b.x+b.w/2)-p.x,(b.y+b.h/2)-p.y);if(d<bestD){best=b;bestD=d;}}
  return best;
}
function firePlayerProjectile(w){
  const p=playerCenter(),target=nearestHostileTarget();let tx=p.x+player.dir*500,ty=p.y;
  if(target){tx=target.x+target.w/2;ty=target.y+target.h/2;}
  const base=Math.atan2(ty-p.y,tx-p.x),shots=w.pellets||1,spread=w.spread||0;
  for(let i=0;i<shots;i++){
    const angle=base+(i-(shots-1)/2)*spread;
    queueProjectile({x:p.x+player.dir*14,y:p.y-3,w:10,h:6,vx:Math.cos(angle)*w.speed,vy:Math.sin(angle)*w.speed,color:w.color,life:w.life||2,alive:true,friendly:true,damage:w.damage,weaponId:w.id,pierce:w.pierce||0,lastHitEnemyId:-1});
  }
  sfx.shoot();
}
function updateLoot(dt){
  const bonus=currentPet().pickupBonus||0,pickup={x:player.x-14-bonus,y:player.y-12-bonus,w:player.w+28+bonus*2,h:player.h+24+bonus*2};
  for(const l of state.loot){
    if(!l.alive)continue;l.t+=dt;l.vy=Math.min(8,l.vy+GRAVITY*.55*60*dt);
    l.x+=l.vx*60*dt;if(tileCollisionRect(l.x,l.y,l.w,l.h)){l.x-=l.vx*60*dt;l.vx*=-.35;}
    l.y+=l.vy*60*dt;if(tileCollisionRect(l.x,l.y,l.w,l.h)){l.y-=l.vy*60*dt;if(l.vy>0)l.vy=0;else l.vy*=-.2;}
    if(rects(pickup,l)||(l.guaranteed&&l.t>2.2)){l.alive=false;grantWeapon(l.weaponId,{equip:true,announce:true,source:l.source});}
  }
  compactInPlace(state.loot,l=>l.alive);
}

function shadeHex(hex,amt=-35){
  const n=parseInt(hex.replace('#',''),16),r=clamp((n>>16)+amt,0,255),g=clamp(((n>>8)&255)+amt,0,255),b=clamp((n&255)+amt,0,255);
  return '#'+[r,g,b].map(v=>Math.round(v).toString(16).padStart(2,'0')).join('');
}
function pixelRect(g,x,y,w,h,color,outline='#05080d',border=2){
  if(border>0){g.fillStyle=outline;g.fillRect(x-border,y-border,w+border*2,h+border*2);}
  g.fillStyle=color;g.fillRect(x,y,w,h);
}
function drawPixelWeapon(g,w,attack=0){
  const c=w.color,dark=shadeHex(c,-72),light=shadeHex(c,72),metal='#d8ecff',steel='#8298aa',handle='#805536',outline='#05080d';
  const attacking=attack>0;
  g.save();g.translate(20,27);
  if(w.type==='melee')g.rotate(attacking?(-1.08+(attack/.22)*1.82):-.38);else g.rotate(-.06);
  g.lineJoin='miter';g.lineCap='square';
  if(attacking&&w.type==='melee'&&PERF.richFx){g.globalAlpha=.16;g.fillStyle=c;g.fillRect(8,-9,40,18);g.globalAlpha=1;}
  switch(w.design){
    case 'dagger':
      pixelRect(g,-3,-3,9,6,handle,outline,1);pixelRect(g,5,-5,4,10,dark,outline,1);
      g.fillStyle=outline;g.beginPath();g.moveTo(8,-5);g.lineTo(30,0);g.lineTo(8,5);g.closePath();g.fill();g.fillStyle=metal;g.beginPath();g.moveTo(10,-3);g.lineTo(27,0);g.lineTo(10,3);g.closePath();g.fill();g.fillStyle=c;g.fillRect(12,-1,12,2);g.fillStyle=light;g.fillRect(24,-1,3,1);break;
    case 'wand':
      pixelRect(g,-3,-3,22,6,handle,outline,1);pixelRect(g,14,-5,7,10,steel,outline,1);pixelRect(g,20,-7,8,14,dark,outline,1);
      g.fillStyle=c;g.fillRect(22,-5,4,10);g.fillStyle=light;g.fillRect(23,-4,3,3);g.fillStyle='#f6fdff';g.fillRect(24,-2,2,2);if(attacking){pixelRect(g,31,-3,7,6,'#fff3a1',c,2);}break;
    case 'spear':
      pixelRect(g,-5,-2,40,4,handle,outline,1);pixelRect(g,5,-4,4,8,dark,outline,1);pixelRect(g,30,-3,7,6,steel,outline,1);
      g.fillStyle=outline;g.beginPath();g.moveTo(35,-8);g.lineTo(52,0);g.lineTo(35,8);g.closePath();g.fill();g.fillStyle=metal;g.beginPath();g.moveTo(37,-5);g.lineTo(49,0);g.lineTo(37,5);g.closePath();g.fill();g.fillStyle=c;g.beginPath();g.moveTo(40,-3);g.lineTo(48,0);g.lineTo(40,3);g.closePath();g.fill();g.fillStyle=light;g.fillRect(39,-1,6,2);break;
    case 'saber':
      pixelRect(g,-3,-3,10,6,'#54422f',outline,1);pixelRect(g,6,-6,5,12,dark,outline,1);pixelRect(g,10,-5,33,10,dark,outline,1);
      g.fillStyle=c;g.fillRect(12,-4,31,8);g.fillStyle=light;g.fillRect(14,-2,27,4);g.fillStyle='#f7ffff';g.fillRect(16,-1,25,2);g.fillStyle=outline;g.fillRect(24,-5,3,3);g.fillStyle='#e9fbff';g.fillRect(25,-4,1,1);break;
    case 'blaster':
      pixelRect(g,-4,-7,27,13,'#263541',outline,2);pixelRect(g,2,5,9,11,handle,outline,1);pixelRect(g,8,-4,17,8,dark,outline,1);
      g.fillStyle=c;g.fillRect(11,-3,12,6);g.fillStyle=light;g.fillRect(14,-1,6,2);pixelRect(g,23,-3,12,6,metal,outline,1);g.fillStyle=dark;g.fillRect(28,-2,5,4);if(attacking){pixelRect(g,37,-4,9,8,'#fff1a6',c,2);}break;
    case 'hammer':
      pixelRect(g,-4,-3,33,6,handle,outline,1);pixelRect(g,23,-7,9,14,steel,outline,1);pixelRect(g,28,-15,20,30,dark,outline,2);
      g.fillStyle=c;g.fillRect(31,-12,14,24);g.fillStyle=light;g.fillRect(34,-9,8,5);g.fillStyle=outline;g.fillRect(35,0,3,3);g.fillRect(40,0,3,3);g.fillStyle='#f5eaff';g.fillRect(36,1,1,1);g.fillRect(41,1,1,1);pixelRect(g,46,-10,5,20,metal,outline,1);break;
    case 'rifle':
      pixelRect(g,-6,-6,35,12,'#263746',outline,2);pixelRect(g,1,5,10,12,handle,outline,1);pixelRect(g,11,-10,14,5,dark,outline,1);pixelRect(g,15,-4,26,8,dark,outline,1);
      g.fillStyle=c;g.fillRect(18,-3,21,6);g.fillStyle=light;g.fillRect(20,-1,9,2);pixelRect(g,39,-3,14,6,metal,outline,1);g.fillStyle=dark;g.fillRect(47,-2,5,4);if(attacking){pixelRect(g,55,-3,9,6,'#fff1a6',c,2);}break;
    case 'appendAxe':
      pixelRect(g,-5,-2,39,5,handle,outline,1);pixelRect(g,26,-8,8,16,dark,outline,1);pixelRect(g,31,-14,17,12,c,outline,2);pixelRect(g,31,2,17,12,c,outline,2);g.fillStyle=light;g.fillRect(35,-11,8,3);g.fillRect(35,5,8,3);g.fillStyle='#f2fff8';g.fillRect(38,-1,3,3);g.fillRect(35,0,9,1);break;
    case 'sliceScythe':
      pixelRect(g,-6,-2,43,4,handle,outline,1);pixelRect(g,30,-5,8,10,dark,outline,1);g.fillStyle=outline;g.beginPath();g.moveTo(34,-7);g.lineTo(54,-18);g.lineTo(49,-5);g.lineTo(38,3);g.closePath();g.fill();g.fillStyle=c;g.beginPath();g.moveTo(37,-6);g.lineTo(50,-14);g.lineTo(46,-5);g.lineTo(38,1);g.closePath();g.fill();g.fillStyle=light;g.fillRect(41,-7,7,2);break;
    case 'indexBow':
      pixelRect(g,-3,-3,20,6,handle,outline,1);g.strokeStyle=c;g.lineWidth=4;g.beginPath();g.moveTo(18,-15);g.lineTo(30,0);g.lineTo(18,15);g.stroke();g.strokeStyle='#eaf7ff';g.lineWidth=1;g.beginPath();g.moveTo(18,-14);g.lineTo(18,14);g.stroke();g.fillStyle=light;g.fillRect(17,-2,31,4);g.fillStyle='#fff';g.fillRect(45,-4,3,8);break;
    case 'extendLauncher':
      pixelRect(g,-5,-8,28,16,'#263541',outline,2);pixelRect(g,1,7,10,10,handle,outline,1);for(const yy of [-8,-1,6]){pixelRect(g,19,yy,25,5,dark,outline,1);g.fillStyle=c;g.fillRect(23,yy+1,19,3);}g.fillStyle=light;g.fillRect(8,-4,8,3);break;
    case 'sortDisc':
      pixelRect(g,-4,-3,15,6,handle,outline,1);g.fillStyle=outline;g.beginPath();g.arc(26,0,14,0,Math.PI*2);g.fill();g.fillStyle=c;g.beginPath();g.arc(26,0,11,0,Math.PI*2);g.fill();g.fillStyle=dark;g.fillRect(19,-3,14,6);g.fillStyle=light;g.fillRect(24,-9,4,18);g.fillStyle='#fffbe1';g.fillRect(24,-2,4,4);break;
    case 'edge':
      pixelRect(g,-4,-3,13,6,handle,outline,1);pixelRect(g,7,-7,5,14,dark,outline,1);g.fillStyle=outline;g.beginPath();g.moveTo(10,0);g.lineTo(39,-12);g.lineTo(35,-4);g.lineTo(51,0);g.lineTo(35,4);g.lineTo(39,12);g.closePath();g.fill();g.fillStyle=c;g.beginPath();g.moveTo(13,0);g.lineTo(36,-8);g.lineTo(32,-2);g.lineTo(47,0);g.lineTo(32,2);g.lineTo(36,8);g.closePath();g.fill();g.fillStyle='#fff3ff';g.fillRect(16,-1,27,2);g.fillStyle=light;g.fillRect(29,-5,4,2);g.fillRect(29,3,4,2);break;
    case 'blade':
    default:
      pixelRect(g,-3,-3,10,6,handle,outline,1);pixelRect(g,6,-6,5,12,dark,outline,1);g.fillStyle=outline;g.beginPath();g.moveTo(10,-6);g.lineTo(40,-4);g.lineTo(50,0);g.lineTo(40,4);g.lineTo(10,6);g.closePath();g.fill();g.fillStyle=metal;g.beginPath();g.moveTo(12,-4);g.lineTo(39,-2);g.lineTo(46,0);g.lineTo(39,2);g.lineTo(12,4);g.closePath();g.fill();g.fillStyle=c;g.fillRect(15,-2,26,4);g.fillStyle=light;g.fillRect(17,-1,23,2);break;
  }
  g.restore();
}
function drawMiniWeapon(g,w,cx,cy){g.save();g.translate(cx,cy);g.scale(.46,.46);g.translate(-20,-27);drawPixelWeapon(g,w,0);g.restore();}
function drawPetSprite(g,id,x,y,scale=1,dir=1,phase=0){
  const companion=PETS[id]||PETS[DEFAULT_PET_ID],dark=shadeHex(companion.color,-70),light=shadeHex(companion.color,65),eye='#f7fbff';
  g.save();g.translate(dir<0?x+24*scale:x,y);g.scale(dir*scale,scale);
  if(id==='reindeer'){
    // Compact pixel-art deer, facing right; the caller mirrors it for left travel.
    const step=phase&&Math.sin(phase*13)>0?2:0;
    const px=(c,a,b,w,h)=>{g.fillStyle=c;g.fillRect(a,b,w,h);};
    px('#3b2420',2,11,16,8);px('#75462e',3,11,14,7);px('#a96a40',4,10,12,6);px('#e5c39b',5,10,9,2);
    px('#53332a',1,9,4,4);px('#e8d0b0',1,9,2,2);
    for(const [lx,dy] of [[4,step],[8,2-step],[13,2-step],[16,step]]){px('#553329',lx,17,2,5+dy);px('#211b25',lx,21+dy,3,2);}
    px('#885437',15,7,5,10);px('#bc8150',15,6,7,7);px('#d8b28b',19,10,5,4);px('#df3346',22,10,2,2);px('#1a1b25',19,7,2,2);px('#fff4d4',19,7,1,1);
    px('#936044',13,4,4,3);px('#f1b9a0',14,5,2,1);px('#dfc18c',16,1,2,6);px('#dfc18c',12,0,2,4);px('#dfc18c',13,3,4,2);px('#dfc18c',20,0,2,5);px('#dfc18c',18,3,3,2);
    px('#a62d3f',14,14,5,2);px('#ffd166',17,15,2,2);px('#b93442',6,10,8,3);px('#f3d180',6,12,8,1);
  }else if(id==='append_slime'){
    g.fillStyle=dark;g.fillRect(3,8,18,10);g.fillRect(6,4,12,4);g.fillStyle=companion.color;g.fillRect(5,7,14,9);g.fillRect(8,4,8,4);g.fillStyle=light;g.fillRect(8,6,5,3);g.fillStyle=eye;g.fillRect(8,10,3,3);g.fillRect(15,10,3,3);g.fillStyle='#18202c';g.fillRect(9,11,1,2);g.fillRect(16,11,1,2);g.fillRect(11,15,5,1);
  }else if(id==='slice_owl'){
    g.fillStyle=dark;g.fillRect(4,5,16,14);g.fillRect(1,9,5,8);g.fillRect(19,9,5,8);g.fillStyle=companion.color;g.fillRect(6,6,12,12);g.fillStyle=light;g.fillRect(7,8,5,6);g.fillRect(13,8,5,6);g.fillStyle=eye;g.fillRect(8,9,3,3);g.fillRect(14,9,3,3);g.fillStyle='#18202c';g.fillRect(9,10,1,2);g.fillRect(15,10,1,2);g.fillStyle='#ffd166';g.fillRect(11,13,4,3);g.fillStyle=companion.color;g.fillRect(6,2,4,5);g.fillRect(15,2,4,5);
  }else if(id==='sort_bot'){
    g.fillStyle=dark;g.fillRect(3,4,18,16);g.fillStyle=companion.color;g.fillRect(5,6,14,12);g.fillStyle=light;g.fillRect(7,8,10,5);g.fillStyle='#101824';g.fillRect(8,9,2,3);g.fillRect(14,9,2,3);g.fillStyle=eye;g.fillRect(8,9,1,1);g.fillRect(14,9,1,1);g.fillStyle=companion.color;g.fillRect(11,1,3,4);g.fillStyle='#fff8c8';g.fillRect(12,0,1,2);g.fillStyle=dark;g.fillRect(1,8,3,7);g.fillRect(21,8,3,7);g.fillRect(7,20,4,2);g.fillRect(14,20,4,2);
  }else{
    g.fillStyle=dark;g.fillRect(1,10,7,5);g.fillRect(0,7,5,5);g.fillStyle=companion.color;g.fillRect(6,6,14,12);g.fillRect(17,4,5,12);g.fillRect(8,2,5,6);g.fillRect(16,1,5,7);g.fillStyle=light;g.fillRect(7,7,8,5);g.fillRect(2,8,4,3);g.fillStyle=eye;g.fillRect(16,8,3,3);g.fillStyle='#14202b';g.fillRect(18,9,1,2);g.fillStyle='#eef8ff';g.fillRect(20,13,3,2);g.fillStyle=dark;g.fillRect(7,17,4,3);g.fillRect(15,17,4,3);
  }
  if(PERF.richFx&&phase){g.globalAlpha=.35+.15*Math.sin(phase*4);g.fillStyle=companion.color;g.fillRect(-2,21,28,2);}
  g.restore();
}
function renderPetPreviews(){
  for(const id of PET_IDS){const canvas=$('petPreview-'+id);if(!canvas)continue;const g=canvas.getContext('2d');g.imageSmoothingEnabled=false;g.clearRect(0,0,canvas.width,canvas.height);drawPetSprite(g,id,12,12,2,1,0);}
}
function initPetPicker(){
  for(const option of UI.petOptions)option.onclick=()=>selectPet(option.dataset.pet);
  renderPetPreviews();selectPet(PETS[state.petId]?state.petId:DEFAULT_PET_ID);
}
function drawAvatarSprite(g,x,y,scale=1,a=state.appearance,dir=1,rf=0,attack=0){
  a=cloneAppearance(a);g.save();g.translate(dir<0?x+24*scale:x,y);g.scale(dir*scale,scale);
  const darkOutfit=shadeHex(a.outfit,-45),pants=shadeHex(a.outfit,-65),boot=shadeHex(a.outfit,-95);
  // back-hair pieces first
  g.fillStyle=a.hair;
  if(a.hairStyle==='long'){g.fillRect(1,7,6,18);g.fillRect(17,8,5,16);}
  if(a.hairStyle==='ponytail'){g.fillRect(-3,8,7,8);g.fillRect(-6,13,6,11);g.fillRect(-5,22,5,5);}
  // head / skin
  g.fillStyle=a.skin;g.fillRect(5,7,14,12);g.fillRect(3,18,4,5);g.fillRect(18,18,4,5);
  // hair styles
  g.fillStyle=a.hair;
  if(a.hairStyle==='short'){g.fillRect(4,1,16,7);g.fillRect(1,6,5,10);}
  else if(a.hairStyle==='spiky'){g.fillRect(4,3,16,6);g.fillRect(2,6,5,9);g.fillRect(5,0,4,5);g.fillRect(10,-2,4,7);g.fillRect(16,0,4,6);}
  else if(a.hairStyle==='long'){g.fillRect(3,1,18,8);g.fillRect(1,6,5,13);}
  else if(a.hairStyle==='messy'){g.fillRect(3,2,18,7);g.fillRect(1,6,5,11);g.fillRect(3,0,5,5);g.fillRect(9,-1,5,5);g.fillRect(16,1,6,5);}
  else if(a.hairStyle==='mohawk'){g.fillRect(9,-3,7,11);g.fillRect(4,5,16,4);g.fillRect(2,7,4,8);}
  else if(a.hairStyle==='ponytail'){g.fillRect(4,1,16,7);g.fillRect(2,6,5,10);}
  // eye + eyebrow pixel
  g.fillStyle=shadeHex(a.hair,-35);g.fillRect(14,8,4,2);g.fillStyle='#f4f7ff';g.fillRect(15,10,3,3);g.fillStyle=a.eyes;g.fillRect(16,10,2,3);
  // clothing
  if(a.outfitStyle==='hoodie'){
    g.fillStyle=a.outfit;g.fillRect(4,20,16,16);g.fillRect(2,22,4,13);g.fillRect(19,22,4,13);g.fillStyle=darkOutfit;g.fillRect(4,19,16,4);g.fillRect(7,24,10,9);g.fillStyle=a.accent;g.fillRect(10,20,2,7);g.fillRect(15,20,2,7);
  }else if(a.outfitStyle==='scout'){
    g.fillStyle=a.outfit;g.fillRect(5,21,14,14);g.fillRect(2,23,4,12);g.fillRect(19,23,4,12);g.fillStyle=a.accent;g.fillRect(7,22,4,12);g.fillRect(14,22,4,12);g.fillStyle=darkOutfit;g.fillRect(5,31,14,4);g.fillStyle='#d7b56d';g.fillRect(11,31,4,4);
  }else if(a.outfitStyle==='tech'){
    g.fillStyle=darkOutfit;g.fillRect(4,20,16,16);g.fillRect(2,22,4,13);g.fillRect(19,22,4,13);g.fillStyle=a.outfit;g.fillRect(7,22,10,12);g.fillStyle=a.accent;g.fillRect(11,22,3,10);g.fillRect(7,25,3,2);g.fillRect(16,25,3,2);
  }else if(a.outfitStyle==='casual'){
    g.fillStyle=a.outfit;g.fillRect(5,21,14,14);g.fillRect(1,22,6,7);g.fillRect(18,22,6,7);g.fillStyle=a.accent;g.fillRect(5,21,14,3);
  }else{
    g.fillStyle=a.accent;g.fillRect(4,18,16,4);g.fillRect(1,20,6,5);
    g.fillStyle=a.outfit;g.fillRect(5,22,14,13);g.fillStyle=shadeHex(a.outfit,30);g.fillRect(8,23,8,10);g.fillStyle=darkOutfit;g.fillRect(2,23,4,12);g.fillRect(19,23,4,12);g.fillStyle=a.accent;g.fillRect(11,24,3,7);
  }
  // legs
  const step=rf===1?2:rf===3?-2:0;g.fillStyle=pants;g.fillRect(6,35,5,9+step);g.fillRect(14,35,5,9-step);g.fillStyle=boot;g.fillRect(4,42+step,8,3);g.fillRect(13,42-step,8,3);
  // equipped weapon: one centralized renderer keeps every weapon visually distinct.
  const wp=currentWeapon();drawPixelWeapon(g,wp,attack);
  g.restore();
}
function renderCharacterPreview(){
  const c=UI.characterPreview;if(!c)return;const g=c.getContext('2d');g.imageSmoothingEnabled=false;g.clearRect(0,0,c.width,c.height);
  const grad=g.createLinearGradient(0,0,0,c.height);grad.addColorStop(0,'#1d3751');grad.addColorStop(1,'#07101a');g.fillStyle=grad;g.fillRect(0,0,c.width,c.height);
  g.fillStyle='#203044';for(let x=0;x<c.width;x+=20)g.fillRect(x,190+(x%40?3:0),20,30);
  drawAvatarSprite(g,42,24,4,state.appearance,1,0,0);
}
function buildSwatches(container,palette,key){
  if(!container)return;container.innerHTML='';palette.forEach(color=>{const b=document.createElement('button');b.type='button';b.className='swatch';b.style.background=color;b.title=color;b.setAttribute('aria-label',`${key} ${color}`);b.onclick=()=>{state.appearance[key]=color;syncCharacterCreator();};container.appendChild(b);});
}
function syncCharacterCreator(){
  if(UI.hairStyle)UI.hairStyle.value=state.appearance.hairStyle;if(UI.outfitStyle)UI.outfitStyle.value=state.appearance.outfitStyle;
  const sets=[['skin',UI.skinSwatches],['hair',UI.hairSwatches],['eyes',UI.eyeSwatches],['outfit',UI.outfitSwatches],['accent',UI.accentSwatches]];
  for(const [key,box] of sets)if(box)[...box.children].forEach(b=>b.classList.toggle('selected',(b.style.backgroundColor||'').replace(/\s/g,'')===hexToRgbCss(state.appearance[key]).replace(/\s/g,'')));
  renderCharacterPreview();
}
function hexToRgbCss(hex){const n=parseInt(hex.replace('#',''),16);return `rgb(${n>>16}, ${(n>>8)&255}, ${n&255})`;}
function initCharacterCreator(){
  buildSwatches(UI.skinSwatches,APPEARANCE_PALETTES.skin,'skin');buildSwatches(UI.hairSwatches,APPEARANCE_PALETTES.hair,'hair');buildSwatches(UI.eyeSwatches,APPEARANCE_PALETTES.eyes,'eyes');buildSwatches(UI.outfitSwatches,APPEARANCE_PALETTES.outfit,'outfit');buildSwatches(UI.accentSwatches,APPEARANCE_PALETTES.accent,'accent');
  if(UI.hairStyle)UI.hairStyle.onchange=()=>{state.appearance.hairStyle=UI.hairStyle.value;syncCharacterCreator();};
  if(UI.outfitStyle)UI.outfitStyle.onchange=()=>{state.appearance.outfitStyle=UI.outfitStyle.value;syncCharacterCreator();};
  if(UI.randomizeCharacter)UI.randomizeCharacter.onclick=()=>{const pick=a=>a[Math.floor(Math.random()*a.length)];state.appearance={skin:pick(APPEARANCE_PALETTES.skin),hair:pick(APPEARANCE_PALETTES.hair),eyes:pick(APPEARANCE_PALETTES.eyes),outfit:pick(APPEARANCE_PALETTES.outfit),accent:pick(APPEARANCE_PALETTES.accent),hairStyle:pick(['short','spiky','long','messy','mohawk','ponytail']),outfitStyle:pick(['armor','hoodie','scout','tech','casual'])};syncCharacterCreator();};
  syncCharacterCreator();
}

function getObjective(fromX=null){
  const lvl=state.level,w=worldData();let route='';let title='';let short='';let action='';let col=4;
  const unsolved=state.solved[lvl].findIndex(v=>!v);
  if(unsolved>=0){col=SHRINE_COLS[unsolved];route=`shrine${unsolved}`;title=`Knowledge Shrine ${unsolved+1}: ${w.shrines[unsolved].title}`;short=`SHRINE ${unsolved+1}`;action='Reach the glowing shrine and press E. Discuss and answer its lesson puzzle.';}
  else if(!state.assessmentPassed[lvl]){col=TERMINAL_COL;route='terminal';title=`Boss Challenge Terminal ${lvl+1}`;short='BOSS QUIZ';action='Reach the terminal, press E, and solve the Trees BST AVL questions as a team.';}
  else if(!state.bossDefeated[lvl]){col=202;route='boss';title=w.boss;short='BOSS';action=`Enter the boss arena. Select weapon [1], use ${currentWeapon().name}, and press J to attack. Press Q to cycle collected weapons.`;}
  else{col=PORTAL_COL;route='portal';title=state.level===4?'Final Data Portal':'Data Portal';short='PORTAL';action='Reach the open portal and press E to continue.';}
  const x=col*TILE+TILE/2,y=surfaceAt(col)*TILE-60,baseX=fromX==null?playerCenter().x:fromX,delta=x-baseX,dir=Math.abs(delta)<TILE*1.3?'HERE':delta>0?'RIGHT':'LEFT';
  return {route,title,short,action,col,x,y,delta,dir,distance:Math.max(0,Math.round(Math.abs(delta)/TILE))};
}
function updateMissionGPS(){
  if(!state.started||!UI.missionCompass)return;const o=getObjective();UI.missionCompass.classList.remove('hidden');domWrites.text(UI.objectiveDirection,o.dir==='RIGHT'?'→':o.dir==='LEFT'?'←':'◆');domWrites.text(UI.objectiveTitle,`NEXT: ${o.title}`);domWrites.text(UI.objectiveAction,`${o.action} ${o.dir==='HERE'?'You are at the objective.':`Move ${o.dir.toLowerCase()}.`}`);domWrites.text(UI.objectiveDistance,o.dir==='HERE'?'OBJECTIVE HERE':`${o.distance} tiles • ${o.dir}`);
  const pct=clamp((playerCenter().x/(COLS*TILE))*100,1,99);domWrites.style(UI.routePlayer,'left',`${pct}%`);
  const routeVisual={spawn:3,shrine0:18,shrine1:33,shrine2:48,shrine3:63,terminal:77,boss:88,portal:98};
  for(const n of UI.routeNodes){const key=n.dataset.route;let done=false,current=key===o.route;if(key in routeVisual)domWrites.style(n,'left',`${routeVisual[key]}%`);if(key==='spawn')done=true;else if(key&&key.startsWith('shrine'))done=!!state.solved[state.level][Number(key.slice(-1))];else if(key==='terminal')done=state.assessmentPassed[state.level];else if(key==='boss')done=state.bossDefeated[state.level];else if(key==='portal')done=false;domWrites.toggle(n,'done',done);domWrites.toggle(n,'current',current);}
}
function populateDeathOverlay(){
  restoreCheckpointFromProgress();const fromX=(state.checkpoint.col+.5)*TILE,o=getObjective(fromX);const movement=o.dir==='HERE'?'You are already beside it.':`Move ${o.dir} about ${o.distance} tiles.`;UI.deathCheckpoint.textContent=state.checkpoint.label;UI.deathNextObjective.textContent=o.title;UI.deathInstruction.textContent=`${movement} Follow the GOLD beacon. ${o.route==='boss'?`Boss retry: SHIFT dash, SPACE twice for double-jump, S to fast-fall/drop through platforms, J attacks, Q cycles weapons.`:'Press [E] when you reach the objective.'}`;
}
function dismissRespawnBanner(){
  clearTimeout(state.respawnBannerTimer);UI.respawnBanner.classList.add('hidden');UI.respawnBanner.classList.remove('boss-respawn');
}
function showRespawnBanner(prefix='RESPAWNED'){
  const o=getObjective(),bossFight=(o.route==='boss')||(state.boss&&state.boss.active&&!state.boss.dead);
  UI.respawnBanner.classList.toggle('boss-respawn',!!bossFight);
  UI.respawnBannerTitle.textContent=`${prefix} AT ${state.checkpoint.label.toUpperCase()} • 3s PROTECTION`;
  UI.respawnBannerText.textContent=bossFight?`BOSS FIGHT RESUMED: ${worldData().boss}. Follow the GOLD beacon.`:`NEXT: ${o.title}. ${o.dir==='HERE'?'You are there now.':`Go ${o.dir} about ${o.distance} tiles.`} Follow the GOLD beacon.`;
  UI.respawnBanner.classList.remove('hidden');clearTimeout(state.respawnBannerTimer);
  state.respawnBannerTimer=setTimeout(dismissRespawnBanner,bossFight?1800:2400);
}
function respawnPlayer(){
  restoreCheckpointFromProgress();resetPlayer(true,3);makeSpawnSafe(8);hide(UI.death);sfx.respawn();showRespawnBanner();updateMissionGPS();toast('Spawn protection active. Follow the gold objective beacon.','#9dffb3');
}
function unstuckPlayer(){
  restoreCheckpointFromProgress();resetPlayer(true,3);makeSpawnSafe(8);hide(UI.help);sfx.respawn();showRespawnBanner('RETURNED');updateMissionGPS();toast('Returned to the latest checkpoint. No score penalty.','#9bdcff');
}

/* ------------------------ Saving ---------------------------- */
function saveGame(){
  // Classroom Race v12 is intentionally single-session: never persist another group's progress.
}
function loadSave(){return null;}
function clearSave(){
  try{localStorage.removeItem(SAVE_KEY);for(const key of LEGACY_SAVE_KEYS)localStorage.removeItem(key);}catch(e){}
}

/* ------------------------ World Generation ------------------ */
function generateWorld(level){
  terrainCache.clear();
  const seed=911+level*997;
  // Compact typed arrays improve cache locality and reduce memory overhead.
  const tiles=Array.from({length:ROWS},()=>new Uint8Array(COLS));
  const surface=new Int16Array(COLS);surface.fill(20);
  let h=19+level%2;
  for(let c=0;c<COLS;c++){
    if(c%6===0){const rr=randHash(c,level,seed); if(rr<.3)h--; else if(rr>.72)h++; h=clamp(h,16,22);}
    surface[c]=h;
  }
  // Make all key areas comfortably walkable.
  const flats=[4,...SHRINE_COLS,TERMINAL_COL,PORTAL_COL];
  for(const fc of flats){
    const target=surface[clamp(fc,0,COLS-1)];
    for(let c=Math.max(0,fc-5);c<=Math.min(COLS-1,fc+5);c++) surface[c]=target;
  }
  // Boss arena.
  const arenaY=surface[TERMINAL_COL];
  for(let c=TERMINAL_COL-7;c<COLS;c++) surface[c]=arenaY;

  for(let c=0;c<COLS;c++){
    for(let r=surface[c];r<ROWS;r++){
      const depth=r-surface[c];
      let id=depth<3?Tile.DIRT:Tile.STONE;
      if(level===1 && depth>6 && randHash(c,r,seed)<.08) id=Tile.ASH;
      if(level===4 && depth>3 && randHash(c,r,seed)<.06) id=Tile.METAL;
      if(depth>4 && randHash(c,r,seed)<.035) id=Tile.ORE;
      tiles[r][c]=id;
    }
  }
  // Carve underground caves while leaving a solid top walkway.
  for(let i=0;i<55;i++){
    const cx=10+Math.floor(randHash(i,seed,2)*(COLS-25));
    const cy=24+Math.floor(randHash(i,seed,3)*13);
    const rx=2+Math.floor(randHash(i,seed,4)*6), ry=1+Math.floor(randHash(i,seed,5)*3);
    for(let r=cy-ry;r<=cy+ry;r++)for(let c=cx-rx;c<=cx+rx;c++){
      const d=((c-cx)*(c-cx))/(rx*rx)+((r-cy)*(r-cy))/(ry*ry);
      if(d<1 && r>surface[clamp(c,0,COLS-1)]+3) tiles[r][c]=Tile.AIR;
    }
  }
  // Landmark architecture and traversal platforms.
  const put=(c,r,id)=>{if(c>=0&&c<COLS&&r>=0&&r<ROWS)tiles[r][c]=id;};
  for(const sc of SHRINE_COLS){
    const sy=surface[sc];
    for(let c=sc-3;c<=sc+3;c++) put(c,sy-1,Tile.BRICK);
    for(let r=sy-5;r<sy-1;r++){put(sc-3,r,Tile.BRICK);put(sc+3,r,Tile.BRICK);}
    put(sc-2,sy-5,Tile.CRYSTAL); put(sc+2,sy-5,Tile.CRYSTAL);
  }
  // terminal citadel
  const ty=surface[TERMINAL_COL];
  for(let c=TERMINAL_COL-5;c<=TERMINAL_COL+5;c++) put(c,ty-1,Tile.METAL);
  for(let r=ty-7;r<ty-1;r++){put(TERMINAL_COL-5,r,Tile.METAL);put(TERMINAL_COL+5,r,Tile.METAL);}
  for(let c=TERMINAL_COL-4;c<=TERMINAL_COL+4;c+=2) put(c,ty-7,Tile.METAL);
  // Tactical boss arena: three one-way platforms create high ground, cover, and drop-through routes.
  const battlePlatforms=[{start:195,len:5,lift:4},{start:202,len:5,lift:7},{start:209,len:4,lift:4}];
  for(const p of battlePlatforms){for(let c=p.start;c<p.start+p.len;c++)put(c,arenaY-p.lift,Tile.PLATFORM);}
  // portal pedestal
  const py=surface[PORTAL_COL];
  for(let c=PORTAL_COL-3;c<=PORTAL_COL+3;c++) put(c,py-1,Tile.BRICK);
  // Suspended platforms every so often
  for(let c=18;c<COLS-20;c+=22){
    const sy=surface[c];
    if(randHash(c,level,8)>.35){for(let x=c;x<c+5;x++)put(x,sy-4,Tile.PLATFORM);}
  }
  // Optional ore pockets sit below the route. The required mission path never needs mining.
  const tunnel=98+level*3;
  for(let c=tunnel;c<tunnel+10;c++){
    const sy=surface[c];
    if(c===tunnel+4||c===tunnel+5) put(c,sy+2,Tile.ORE);
  }

  // Reliability rule: keep a two-tile-high walking corridor clear across the entire surface.
  // This prevents decorative citadel/shrine tiles from accidentally trapping students.
  for(let c=0;c<COLS;c++){
    for(let r=Math.max(0,surface[c]-2);r<surface[c];r++) tiles[r][c]=Tile.AIR;
  }
  state.world={tiles,surface,seed};

  state.torchesPlaced=[];
  state.chests=[];
  state.loot=[];
  for(let i=0;i<8;i++){
    const c=24+i*23+(i%2)*4; if(c>=TERMINAL_COL-8) continue;
    state.chests.push({x:c*TILE+4,y:surface[c]*TILE-22,w:26,h:22,opened:false});
  }
  spawnEnemies();
  state.boss=null;
  state.bossUnlocked=state.assessmentPassed[level];
  if(state.bossUnlocked && !state.bossDefeated[level]) spawnBoss();
  else if(state.bossDefeated[level]&&!ownsWeapon(bossWeaponId(level))){const c=205,sy=surfaceAt(c);spawnWeaponDrop(bossWeaponId(level),c*TILE,sy*TILE-28,{guaranteed:true,source:'BOSS DROP'});}
}

function spawnEnemies(){
  state.enemies=[];
  const types=['slime','bat','bug'];
  for(let i=0;i<15;i++){
    const col=14+i*9+Math.floor(randHash(i,state.level,50)*5);
    if(col<12||SHRINE_COLS.some(x=>Math.abs(x-col)<6)||Math.abs(TERMINAL_COL-col)<10||Math.abs(PORTAL_COL-col)<6) continue;
    const type=types[(i+state.level)%types.length];
    const sy=surfaceAt(col);
    state.enemies.push({id:i,type,x:col*TILE,y:(sy-1)*TILE-(type==='bat'?80:28),w:type==='bat'?28:30,h:type==='bat'?20:24,vx:(i%2?1:-1)*(type==='bug'?1.35:.8),vy:0,hp:type==='bug'?3:2,maxHp:type==='bug'?3:2,alive:true,baseY:(sy-1)*TILE-80,t:randHash(i,3,state.level)*10,shoot:1+randHash(i,4,state.level)*2});
  }
  // Four extra seasonal encounters per world, away from all quiz sanctuaries.
  for(const [i,preferred] of [21,58,100,140].entries()){
    const type=i%2?'snow_golem':'snowman',w=type==='snow_golem'?38:30,h=type==='snow_golem'?50:42,hp=type==='snow_golem'?5:3;
    let col=preferred;
    for(const offset of [0,2,-2,4,-4,6,-6,8,-8]){
      const c=preferred+offset, y=surfaceAt(c)*TILE-h-1;
      if(SHRINE_COLS.some(sc=>Math.abs(sc-c)<8)||state.enemies.some(e=>Math.abs(e.x-c*TILE)<TILE*2)||tileCollisionRect(c*TILE,y,w,h,true))continue;
      col=c;break;
    }
    if(tileCollisionRect(col*TILE,surfaceAt(col)*TILE-h-1,w,h,true))continue;
    state.enemies.push({id:100+i,type,x:col*TILE,y:surfaceAt(col)*TILE-h-1,w,h,vx:0,vy:0,hp,maxHp:hp,alive:true,t:0,shoot:1.2+i*.15,homeX:col*TILE,windup:0,strikeCd:0,facing:1});
  }
  rebuildEnemyIndex();
}

/* ------------------------ Player / Physics ------------------ */
function setCheckpoint(col,label){
  state.checkpoint={col:clamp(Math.floor(col),2,COLS-3),label:label||'Checkpoint'};
}
function restoreCheckpointFromProgress(){
  if(state.bossDefeated[state.level]){setCheckpoint(205,'Boss Arena');return;}
  if(state.assessmentPassed[state.level]){setCheckpoint(TERMINAL_COL+2,'Boss Challenge Terminal');return;}
  let last=-1;for(let i=0;i<4;i++)if(state.solved[state.level][i])last=i;
  if(last>=0)setCheckpoint(SHRINE_COLS[last]+2,`Knowledge Shrine ${last+1}`);else setCheckpoint(4,'World Start');
}
function resetPlayer(toCheckpoint=false,spawnProtection=0){
  const col=toCheckpoint?(state.checkpoint?.col??4):4;
  const sy=surfaceAt(col);
  player.x=col*TILE; player.y=sy*TILE-player.h-1; player.vx=0; player.vy=0; player.health=MAX_HEALTH; player.invuln=spawnProtection; player.attack=0; player.attackCd=0;player.onGround=false;player.airJumps=MOBILITY.airJumps;player.dashCd=0;player.dashTime=0;player.dashDir=player.dir||1;player.dropTimer=0;
  state.projectiles.length=0;
  state.camera.x=clamp(player.x-W*.42,0,COLS*TILE-W); state.camera.y=clamp(player.y-H*.55,0,ROWS*TILE-H);
  resetPetPosition();
}
function resetPetPosition(){if(pet.rideTime>0){pet.rideTime=0;pet.rideCd=currentPet().rideRecovery||20;}updatePetHud();pet.x=player.x-player.dir*38;pet.y=player.y+23;pet.phase=0;}
function updatePet(dt){
  const targetX=player.x-player.dir*40,targetY=player.y+22;
  if(Math.abs(pet.x-targetX)>W*.7||Math.abs(pet.y-targetY)>H*.7){pet.x=targetX;pet.y=targetY;}
  const follow=Math.min(1,dt*(PERF.mode==='eco'?5:7));pet.x=lerp(pet.x,targetX,follow);pet.y=lerp(pet.y,targetY,follow);pet.phase+=dt;
}
function drawPet(){
  if(pet.rideTime>0)return;
  if(!onScreen(pet.x,pet.y,28,24,40))return;const bob=PERF.richFx?Math.sin(pet.phase*4)*2:0;
  ctx.save();ctx.globalAlpha=.35;ctx.fillStyle='#02060b';ctx.fillRect(Math.floor(pet.x+3),Math.floor(pet.y+20),22,4);ctx.restore();drawPetSprite(ctx,state.petId,Math.floor(pet.x),Math.floor(pet.y+bob),1,player.dir,pet.phase);
}
function makeSpawnSafe(radiusTiles=7){
  const px=player.x+player.w/2, radius=radiusTiles*TILE;
  for(const e of state.enemies){
    if(!e.alive)continue;
    const ex=e.x+e.w/2;
    if(Math.abs(ex-px)<radius){
      const dir=ex<px?-1:1; const targetCol=clamp(Math.floor(px/TILE)+dir*(radiusTiles+3),6,TERMINAL_COL-10);
      e.x=targetCol*TILE; e.y=surfaceAt(targetCol)*TILE-e.h-1;e.vy=0;
    }
  }
  if(state.boss&&state.boss.active&&!state.boss.dead){
    const col=202,sy=surfaceAt(col),savedHp=state.boss.hp;state.boss.x=col*TILE;state.boss.y=sy*TILE-state.boss.h-1;state.boss.vx=-1.1;state.boss.vy=0;if(CLASSROOM_RACE.preserveBossHpAfterDeath)state.boss.hp=Math.max(1,savedHp);else state.boss.hp=state.boss.maxHp;resetBossCombatState(state.boss,true);
  }
  rebuildEnemyIndex();
}
function tileCollisionRect(x,y,w,h,ignorePlatforms=false){
  const left=Math.floor(x/TILE), right=Math.floor((x+w-1)/TILE), top=Math.floor(y/TILE), bottom=Math.floor((y+h-1)/TILE);
  for(let r=top;r<=bottom;r++)for(let c=left;c<=right;c++){
    const id=getTile(c,r);if(SOLID.has(id)&&!(ignorePlatforms&&id===Tile.PLATFORM))return true;
  }
  return false;
}
function movePlayerX(dx){
  const step=Math.sign(dx); let remain=Math.abs(dx);
  while(remain>0){
    const d=Math.min(1,remain)*step;
    if(!tileCollisionRect(player.x+d,player.y,player.w,player.h,true)){player.x+=d;}
    else{
      let climbed=false;
      if(player.onGround&&player.dashTime<=0){
        for(let rise=1;rise<=TILE+2;rise++){
          if(!tileCollisionRect(player.x+d,player.y-rise,player.w,player.h,true)){
            player.y-=rise;player.x+=d;player.onGround=false;climbed=true;break;
          }
        }
      }
      if(!climbed){player.vx=0;if(player.dashTime>0)player.dashTime=0;break;}
    }
    remain-=Math.abs(d);
  }
}
function movePlayerY(dy){
  const step=Math.sign(dy); let remain=Math.abs(dy); player.onGround=false;
  const ignorePlatforms=step<0||player.dropTimer>0;
  while(remain>0){const d=Math.min(1,remain)*step;if(!tileCollisionRect(player.x,player.y+d,player.w,player.h,ignorePlatforms))player.y+=d;else{if(step>0)player.onGround=true;player.vy=0;break;}remain-=Math.abs(d);}
  if(tileCollisionRect(player.x,player.y+1,player.w,player.h,player.dropTimer>0))player.onGround=true;
}
function standingOnPlatform(){
  const row=Math.floor((player.y+player.h+1)/TILE),left=Math.floor((player.x+2)/TILE),right=Math.floor((player.x+player.w-3)/TILE);
  for(let c=left;c<=right;c++)if(getTile(c,row)===Tile.PLATFORM)return true;return false;
}
function jump(){
  if(state.paused||!state.started)return;
  if(player.onGround){player.vy=MOBILITY.groundJump;player.onGround=false;player.airJumps=MOBILITY.airJumps;sfx.jump();return;}
  if(player.airJumps>0){player.airJumps--;player.vy=MOBILITY.airJump;sfx.doubleJump();burst(player.x+player.w/2,player.y+player.h,'#9bdcff',10);}
}
function dash(){
  if(state.paused||!state.started||player.dashCd>0)return;
  const held=(state.keys['a']||state.keys['arrowleft']?-1:0)+(state.keys['d']||state.keys['arrowright']?1:0);
  player.dashDir=held||player.dir||1;player.dir=player.dashDir;player.dashTime=MOBILITY.dashDuration;player.dashCd=MOBILITY.dashCooldown*(currentPet().dashScale||1);player.invuln=Math.max(player.invuln,MOBILITY.dashInvuln);player.vx=player.dashDir*MOBILITY.dashSpeed;player.vy*=.25;sfx.dash();burst(player.x+player.w/2,player.y+player.h/2,'#70e5ff',12);
}
function dropOrFastFall(){
  if(state.paused||!state.started)return;
  if(player.onGround&&standingOnPlatform()){player.dropTimer=MOBILITY.dropThroughTime;player.onGround=false;player.y+=3;player.vy=3;sfx.drop();return;}
  if(!player.onGround){player.vy=Math.max(player.vy,6);sfx.drop();}
}
function attack(){
  if(state.paused||!state.started||player.attackCd>0) return;
  if(state.boss&&state.boss.active&&!state.boss.dead)dismissRespawnBanner();
  state.selected=0;updateHotbar();const w=currentWeapon();player.attack=.22;player.attackCd=w.cooldown*(currentPet().attackScale||1);
  if(w.type==='ranged'){firePlayerProjectile(w);return;}
  sfx.swing();
  const reach=w.reach||48,box={x:player.dir>0?player.x+player.w:player.x-reach,y:player.y+2,w:reach,h:40};let hits=0;
  enemyIndex.forEach(box.x,box.x+box.w,e=>{if(e.alive&&rects(box,e)){e.hp-=w.damage;e.vx+=player.dir*(2.2+w.damage*.35);hits++;burst(e.x+e.w/2,e.y+e.h/2,w.color,7);if(e.hp<=0)killEnemy(e);}});
  if(state.boss&&state.boss.active&&!state.boss.dead&&rects(box,state.boss)){if(applyBossDamage(state.boss,w.damage,player.dir,w.color)){hits++;}}
  if(hits){state.score+=hits*3;sfx.impact();}
}
function hurtPlayer(dmg=1,knock=0){
  if(player.invuln>0||state.paused) return;
  player.health-=dmg; player.invuln=1.0; player.vx=-player.dir*(knock||4.5); player.vy=-6; state.camera.shake=8; sfx.hurt(); burst(player.x+player.w/2,player.y+20,'#ff6b6b',10);
  if(player.health<=0){
    player.health=0;state.deaths++;state.score=Math.max(0,state.score-30);populateDeathOverlay();saveGame();show(UI.death);
  }
}
function killEnemy(e){if(!e.alive)return;e.alive=false;state.score+=12;state.totalMobKills++;maybeDropMobWeapon(e);const healEvery=currentPet().healEvery||4;if(state.totalMobKills%healEvery===0)player.health=Math.min(MAX_HEALTH,player.health+1);addPowerXp(1,'MOB');burst(e.x+e.w/2,e.y+e.h/2,worldData().accent2,14);sfx.enemyDown();}

/* ------------------------ Mining / Torches ------------------ */
function mouseWorld(){return {x:state.mouse.x+state.camera.x,y:state.mouse.y+state.camera.y};}
function withinReach(wx,wy,range=150){const p=playerCenter(); return Math.hypot(wx-p.x,wy-p.y)<=range;}
function handleWorldClick(button){
  if(state.paused||!state.started)return;
  ensureAudio();
  if(state.selected===1&&button===0){castConceptPower();return;}
  if(state.selected===0&&button===0){attack();return;}
  if(state.selected!==2||button!==0)return;
  const m=mouseWorld(),c=Math.floor(m.x/TILE),r=Math.floor(m.y/TILE),cx=c*TILE+TILE/2,cy=r*TILE+TILE/2;
  if(!withinReach(cx,cy)){toast('Too far away. Move closer.','#ffcf84');return;}
  if(state.torches<=0){toast('No torches left. Open chests for more.','#ffcf84');return;}
  if(getTile(c,r)===Tile.AIR){state.torchesPlaced.push({x:cx,y:cy});state.torches--;sfx.place();updateHotbar();}
}

/* ------------------------ Enemies / Boss -------------------- */
function rebuildEnemyIndex(){enemyIndex.rebuild(state.enemies);}
function projectileEnemyHit(projectile){
  return enemyIndex.some(projectile.x,projectile.x+projectile.w,enemy=>{
    if(!enemy.alive||enemy.id===projectile.lastHitEnemyId||!rects(projectile,enemy))return false;
    enemy.hp-=projectile.damage||1;enemy.vx+=Math.sign(projectile.vx)*1.4;
    projectile.lastHitEnemyId=enemy.id;
    burst(enemy.x+enemy.w/2,enemy.y+enemy.h/2,projectile.color||worldData().accent,7);
    state.score+=3;if(enemy.hp<=0)killEnemy(enemy);return true;
  });
}
function updateWinterEnemy(e,p,dt){
  const golem=e.type==='snow_golem',dx=p.x-(e.x+e.w/2),dy=p.y-(e.y+e.h/2),dist=Math.abs(dx),direction=Math.sign(dx)||1,engaged=dist< (golem?270:420)&&Math.abs(dy)<150&&!playerInSanctuary();
  e.strikeCd=Math.max(0,e.strikeCd-dt);e.facing=engaged?direction:e.facing;
  if(golem){
    if(e.windup>0){e.windup=Math.max(0,e.windup-dt);e.vx=0;if(e.windup<1e-7){e.windup=0;e.strikeCd=1.55;const reach={x:e.facing>0?e.x:e.x-20,y:e.y-3,w:e.w+20,h:e.h+6};if(rects(player,reach)&&!playerInSanctuary())hurtPlayer(2,8);burst(e.x+e.w/2,e.y+e.h-5,'#d9f4ff',8);sfx.impact();}}
    else if(engaged&&dist<e.w/2+26&&Math.abs(dy)<38&&e.strikeCd<=0){e.windup=.55;e.vx=0;}
    else{const target=engaged?direction*1.45:Math.sign(e.homeX-e.x)*.65;e.vx=lerp(e.vx,Math.abs(e.homeX-e.x)>TILE*5?Math.sign(e.homeX-e.x)*1.2:target,.15);if(!engaged&&Math.abs(e.homeX-e.x)<6)e.vx=0;}
  }else{
    e.vx*=.85;
    if(engaged){e.shoot-=dt;if(e.shoot<=0){e.shoot=2.1;shootSnowball(e.x+e.w/2,e.y+15,p.x,p.y,3.2);}}
    else e.shoot=Math.max(e.shoot,.65);
  }
  const dxMove=e.vx*60*dt;
  if(!tileCollisionRect(e.x+dxMove,e.y,e.w,e.h,true))e.x+=dxMove;
  else if(golem){for(let rise=1;rise<=TILE;rise++){if(!tileCollisionRect(e.x+dxMove,e.y-rise,e.w,e.h,true)&&tileCollisionRect(e.x,e.y+1,e.w,e.h,true)){e.x+=dxMove;e.y-=rise;break;}}}
  e.vy=Math.min(12,e.vy+GRAVITY*60*dt);let remaining=Math.abs(e.vy*60*dt),sign=Math.sign(e.vy);
  while(remaining>0){const move=Math.min(1,remaining)*sign;if(tileCollisionRect(e.x,e.y+move,e.w,e.h,true)){e.vy=0;break;}e.y+=move;remaining-=Math.abs(move);}
  if(!golem&&rects(player,e)&&!playerInSanctuary())hurtPlayer(1,4);
}
function shootSnowball(x,y,tx,ty,speed=3.2){const a=Math.atan2(ty-y,tx-x);queueProjectile({kind:'snowball',x:x-6,y:y-6,w:12,h:12,vx:Math.cos(a)*speed,vy:Math.sin(a)*speed,color:'#e7f8ff',life:3,alive:true});sfx.enemyShoot();}
function updateEnemies(dt){
  const p=playerCenter();
  activeEnemyBuffer.length=0;enemyIndex.forEach(p.x-PERF.simulationRange,p.x+PERF.simulationRange,e=>activeEnemyBuffer.push(e));
  for(const e of activeEnemyBuffer){
    if(!e.alive)continue;e.t+=dt;
    if(e.type==='snowman'||e.type==='snow_golem'){updateWinterEnemy(e,p,dt);continue;}
    if(e.type==='bat'){
      const dir=Math.sign(p.x-e.x); if(Math.abs(p.x-e.x)<430)e.vx=lerp(e.vx,dir*1.7,.025);
      e.x+=e.vx*60*dt; e.y=e.baseY+Math.sin(e.t*2.3)*34;
    }else{
      e.vy+=GRAVITY*60*dt; e.x+=e.vx*60*dt;
      if(tileCollisionRect(e.x,e.y,e.w,e.h)) {e.x-=e.vx*60*dt;e.vx*=-1;}
      e.y+=e.vy*60*dt;
      if(tileCollisionRect(e.x,e.y,e.w,e.h)){e.y-=e.vy*60*dt;if(e.vy>0){e.vy=0;if(e.type==='slime'&&Math.random()<.012)e.vy=-7;}else e.vy=0;}
      if(e.type==='bug'&&Math.abs(p.x-e.x)<420){e.shoot-=dt;if(e.shoot<=0){e.shoot=2.2;shootOrb(e.x+e.w/2,e.y+8,p.x,p.y,'#ff9a74',2.3);}}
    }
    if(rects(player,e)&&!playerInSanctuary())hurtPlayer(1,5);
  }
  rebuildEnemyIndex();
  for(const q of state.projectiles){
    if(!q.alive)continue;q.x+=q.vx*60*dt;q.y+=q.vy*60*dt;q.life-=dt;
    if(q.kind==='dataBlock')q.vy=Math.min(8.2,q.vy+.055*60*dt);
    if(q.life<=0||(!q.noTile&&tileCollisionRect(q.x,q.y,q.w,q.h))){q.alive=false;continue;}
    if(q.friendly){
      let hit=projectileEnemyHit(q);
      if(!hit&&state.boss&&state.boss.active&&!state.boss.dead&&rects(q,state.boss)){const b=state.boss;if(applyBossDamage(b,q.damage||1,Math.sign(q.vx)*.45,q.color||'#ff7b9d')){state.score+=3;q.pierce=0;hit=true;}}
      if(hit){if(q.pierce>0)q.pierce--;else q.alive=false;sfx.impact();}
    }else if(rects(player,q)){q.alive=false;if(!playerInSanctuary())hurtPlayer(1,4);}
  }
  compactInPlace(state.projectiles,q=>q.alive);
}
function shootOrb(x,y,tx,ty,color,speed=2.5){const a=Math.atan2(ty-y,tx-x);queueProjectile({x,y,w:9,h:9,vx:Math.cos(a)*speed,vy:Math.sin(a)*speed,color,life:4,alive:true});sfx.enemyShoot();}
function spawnAmbush(){
  // v3 reliability change: wrong answers create a harmless corruption pulse instead of spawning enemies on top of students.
  burst(player.x+player.w/2,player.y+20,'#ff6b9d',24);state.camera.shake=5;toast('CORRUPTION PULSE — discuss the answer and try again. No progress was lost.','#ff9ab4');
}
function resetBossCombatState(b,clean=false){
  const profile=bossProfile(),keepIndex=clean&&Number.isFinite(b.specialIndex)?b.specialIndex:0;b.action='chase';b.actionTimer=0;b.volley=clean?1.15:.75;b.special=profile.firstSpecial;b.specialIndex=keepIndex;b.specialData=null;b.phase=0;b.jumpClock=.9;b.hitGuard=0;if(!Array.isArray(b.skillThresholds))b.skillThresholds=[false,false,false,false];if(clean)b.shoot=1.5;
}
function spawnBoss(){
  if(state.bossDefeated[state.level]) return;
  const col=202, sy=surfaceAt(col), profile=bossProfile(), max=bossMaxHp(state.level);
  const size=state.level===3?{w:80,h:92}:state.level===4?{w:72,h:80}:{w:62,h:64};
  state.boss={active:true,dead:false,x:col*TILE,y:sy*TILE-size.h-1,...size,vx:-1.1,vy:0,hp:max,maxHp:max,t:0,shoot:1.5,phase:0,action:'chase',actionTimer:0,volley:.75,special:profile.firstSpecial,specialIndex:0,specialData:null,jumpClock:.9,hitGuard:0,skillThresholds:[false,false,false,false]};
  state.bossUnlocked=true; UI.bossName.textContent=worldData().boss; UI.bossBar.classList.remove('hidden'); AudioEngine.playBoss(state.level); sfx.boss(); toast(`${worldData().boss} AWAKENS! ${profile.tip}`,'#ff9fb3');
}
function arenaBounds(){return {left:(TERMINAL_COL+3)*TILE,right:(PORTAL_COL-3)*TILE};}
function arenaGroundAtX(x){return surfaceAt(clamp(Math.floor(x/TILE),0,COLS-1))*TILE;}
function bossPushProjectile(spec){
  const skin=state.level===4?({chronoBolt:'snowball',timeBlade:'candyCane',lockedBlade:'gift',afterimageBolt:'snowball',crushShard:'gift'}[spec.kind]):state.level===3?({storageShot:'iceClaw',afterimageBolt:'iceClaw'}[spec.kind]):null;
  return queueProjectile({alive:true,friendly:false,life:4,...spec,skin});
}
function aimedAngle(fromX,fromY,toX,toY){return Math.atan2(toY-fromY,toX-fromX);}
function spawnBossShockwaves(b,phase){
  const ground=arenaGroundAtX(b.x+b.w/2),y=ground-11,speed=phase?5.0:4.4;
  for(const dir of [-1,1])bossPushProjectile({kind:'shockwave',x:b.x+b.w/2-12,y,w:24,h:10,vx:dir*speed,vy:0,color:'#ffb14f',life:3.3});
  sfx.shockwave();state.camera.shake=5;
}
function prepareSpecialData(kind,b,p){
  const bounds=arenaBounds();
  if(kind==='cacheMines'){
    const base=clamp(p.x,bounds.left+46,bounds.right-46);
    b.specialData=[-92,0,92].map((off,i)=>{const x=clamp(base+off,bounds.left+24,bounds.right-24);return {x,y:arenaGroundAtX(x)-14,index:i};});
  }else if(kind==='dataRain'){
    const base=clamp(p.x,bounds.left+70,bounds.right-70), offsets=[-120,-40,40,120];
    b.specialData=offsets.map(off=>{const x=clamp(base+off,bounds.left+20,bounds.right-20);return {x,ground:arenaGroundAtX(x)};});
  }else if(kind==='timeLock'){
    b.specialData={x:clamp(p.x,bounds.left+55,bounds.right-55),y:p.y};
  }else if(kind==='crushingDescent'){
    b.specialData={x:clamp(p.x,bounds.left+42,bounds.right-42)};
  }else if(kind==='afterimageRush'){
    const left=bounds.left+28,right=bounds.right-b.w-28,mid=(left+right)/2;
    b.specialData={positions:[left,right,mid],targetX:p.x,targetY:p.y};
  }else b.specialData=null;
}
function beginBossSpecial(b,p,profile){
  const kind=profile.specials[b.specialIndex%profile.specials.length];b.specialIndex++;b.special=999;prepareSpecialData(kind,b,p);b.vx=0;sfx.bossWarn();
  const actionMap={xorBlink:'telegraph-xor',nandSlam:'telegraph-slam',cacheMines:'telegraph-mines',dataRain:'telegraph-rain',chronoBurst:'telegraph-chrono',bladeStorm:'telegraph-blades',timeLock:'telegraph-lock',crushingDescent:'telegraph-crush',afterimageRush:'telegraph-afterimage'};
  b.action=actionMap[kind]||'recover';
  const timing={chronoBurst:.62,bladeStorm:.56,timeLock:.68,crushingDescent:.62,afterimageRush:.54,nandSlam:.65};
  b.actionTimer=timing[kind]??.58;
}
function finishBossSpecial(b,profile,phase){b.action='chase';b.actionTimer=0;b.special=profile.specialCd*(phase?.84:1);b.volley=Math.max(b.volley,.42);b.specialData=null;}
function performXorBlink(b,p,phase){
  const bounds=arenaBounds(),mid=(bounds.left+bounds.right-b.w)/2;
  b.x=b.x<mid?bounds.right-b.w-18:bounds.left+18;b.y=arenaGroundAtX(b.x+b.w/2)-b.h-1;b.vx=0;b.vy=0;
  const cx=b.x+b.w/2,cy=b.y+24,a=aimedAngle(cx,cy,p.x,p.y),spread=phase?.34:.28;
  for(const off of [-spread,-.08,.08,spread])bossPushProjectile({kind:'xorBolt',x:cx-5,y:cy-5,w:10,h:10,vx:Math.cos(a+off)*3.45,vy:Math.sin(a+off)*3.45,color:'#65e7ff',life:3.5});
  burst(cx,cy,'#b67cff',22);sfx.enemyShoot();state.camera.shake=3;
}
function startNandSlam(b){b.action='slam-rise';b.actionTimer=.38;b.vy=-12.2;b.vx=0;sfx.bossCharge();}
function spawnCacheMines(b,phase){
  const mines=b.specialData||[];
  for(const m of mines)bossPushProjectile({kind:'cacheMine',x:m.x-12,y:m.y-10,w:24,h:20,vx:0,vy:0,color:'#c77dff',life:phase?2.7:2.3,noTile:true});
  sfx.shockwave();
}
function spawnDataRain(b,phase){
  const marks=b.specialData||[];
  marks.forEach((m,i)=>bossPushProjectile({kind:'dataBlock',x:m.x-10,y:m.ground-(phase?310:275)-i*14,w:20,h:20,vx:0,vy:phase?4.8:4.2,color:'#7dffae',life:3.6}));
  sfx.enemyShoot();
}
function spawnChronoBurst(b,phase){
  const cx=b.x+b.w/2,cy=b.y+24,count=phase?12:10,speed=phase?3.15:2.85,offset=(b.specialIndex%2)*Math.PI/count;
  for(let i=0;i<count;i++){const a=offset+i*Math.PI*2/count;bossPushProjectile({kind:'chronoBolt',x:cx-5,y:cy-5,w:10,h:10,vx:Math.cos(a)*speed,vy:Math.sin(a)*speed,color:'#ff8fd8',life:4.3,noTile:true});}
  burst(cx,cy,'#8db8ff',28);sfx.portal();state.camera.shake=4;
}
function spawnBladeStorm(b,p,phase){
  const cx=b.x+b.w/2,cy=b.y+22,a=aimedAngle(cx,cy,p.x,p.y),count=phase?9:7,spread=phase?.72:.58;
  for(let i=0;i<count;i++){
    const off=count===1?0:lerp(-spread,spread,i/(count-1)),ang=a+off;
    bossPushProjectile({kind:'timeBlade',x:cx-4,y:cy-10,w:8,h:20,vx:Math.cos(ang)*(phase?4.7:4.25),vy:Math.sin(ang)*(phase?4.7:4.25),color:'#ffe9a8',life:3.8,noTile:true});
  }
  burst(cx,cy,'#f6cd58',22);sfx.enemyShoot();state.camera.shake=3;
}
function spawnTimeLock(b,phase){
  const d=b.specialData||{x:player.x,y:player.y},cx=d.x+player.w/2,cy=d.y+player.h/2,count=phase?10:8,radius=phase?135:118,speed=phase?3.7:3.25;
  for(let i=0;i<count;i++){
    const a=i*Math.PI*2/count, sx=cx+Math.cos(a)*radius, sy=cy+Math.sin(a)*radius, aim=Math.atan2(cy-sy,cx-sx);
    bossPushProjectile({kind:'lockedBlade',x:sx-5,y:sy-9,w:10,h:18,vx:Math.cos(aim)*speed,vy:Math.sin(aim)*speed,color:'#9dd8ff',life:4,noTile:true});
  }
  burst(cx,cy,'#8db8ff',20);sfx.portal();state.camera.shake=3;
}
function startCrushingDescent(b){
  const d=b.specialData||{x:player.x},bounds=arenaBounds();
  b.x=clamp(d.x-b.w/2,bounds.left,bounds.right-b.w);b.y=arenaGroundAtX(b.x+b.w/2)-230;b.vx=0;b.vy=15.8;b.action='crush-fall';b.actionTimer=1.15;sfx.bossCharge();
}
function finishCrushingDescent(b,phase){
  spawnBossShockwaves(b,phase);
  const cx=b.x+b.w/2,ground=arenaGroundAtX(cx);
  for(const dir of [-1,1])bossPushProjectile({kind:'crushShard',x:cx-6,y:ground-22,w:12,h:12,vx:dir*(phase?4.2:3.7),vy:-2.5,color:'#f6cd58',life:2.6});
  burst(cx,ground-8,'#ffb14f',30);sfx.shockwave();state.camera.shake=7;
}
function performAfterimageRush(b,p,phase){
  const d=b.specialData||{},pos=d.positions||[arenaBounds().left+28,arenaBounds().right-b.w-28],targetX=d.targetX??p.x,targetY=d.targetY??p.y;
  const shots=phase?3:2;
  pos.forEach((px,index)=>{
    const py=arenaGroundAtX(px+b.w/2)-b.h-1,cx=px+b.w/2,cy=py+22,a=aimedAngle(cx,cy,targetX,targetY);
    burst(cx,cy,index%2?'#ff8fd8':'#8db8ff',12);
    for(let j=0;j<shots;j++){const off=(j-(shots-1)/2)*.15;bossPushProjectile({kind:'afterimageBolt',x:cx-5,y:cy-5,w:10,h:10,vx:Math.cos(a+off)*(phase?4.3:3.9),vy:Math.sin(a+off)*(phase?4.3:3.9),color:index%2?'#ff8fd8':'#8db8ff',life:3.4,noTile:true});}
  });
  b.x=pos[pos.length-1];b.y=arenaGroundAtX(b.x+b.w/2)-b.h-1;b.vx=0;b.vy=0;sfx.enemyShoot();state.camera.shake=4;
}

function bossFireVolley(b,p,profile,phase){
  const cx=b.x+b.w/2,cy=b.y+20,a=aimedAngle(cx,cy,p.x,p.y);
  if(profile.volley==='xorSplit'){
    for(const off of [-.13,.13])bossPushProjectile({kind:'xorBolt',x:cx-5,y:cy-5,w:10,h:10,vx:Math.cos(a+off)*profile.shotSpeed,vy:Math.sin(a+off)*profile.shotSpeed,color:'#65e7ff',life:4});
  }else if(profile.volley==='heavyBlock'){
    bossPushProjectile({kind:'heavyBlock',x:cx-8,y:cy-8,w:16,h:16,vx:Math.cos(a)*profile.shotSpeed,vy:Math.sin(a)*profile.shotSpeed,color:'#ffad55',life:4.4});
  }else if(profile.volley==='cacheTriple'){
    for(const off of [-.18,0,.18])bossPushProjectile({kind:'cacheOrb',x:cx-5,y:cy-5,w:10,h:10,vx:Math.cos(a+off)*profile.shotSpeed,vy:Math.sin(a+off)*profile.shotSpeed,color:'#c77dff',life:4.2});
  }else if(profile.volley==='storageFan'){
    for(const off of [-.22,0,.22])bossPushProjectile({kind:'storageShot',x:cx-5,y:cy-4,w:11,h:8,vx:Math.cos(a+off)*profile.shotSpeed,vy:Math.sin(a+off)*profile.shotSpeed,color:'#7dffae',life:3.8});
  }else{
    bossPushProjectile({kind:'chronoBolt',x:cx-5,y:cy-5,w:10,h:10,vx:Math.cos(a)*profile.shotSpeed,vy:Math.sin(a)*profile.shotSpeed,color:'#ff8fd8',life:4,noTile:true});
  }
  sfx.enemyShoot();b.volley=profile.volleyCd*(phase?.86:1);
}
function applyBossMovement(b,p,profile,phase,dt){
  const center=b.x+b.w/2,dx=p.x-center,dist=Math.abs(dx),dir=Math.sign(dx)||1;b.jumpClock-=dt;
  if(profile.movement==='tank'){
    b.vx=lerp(b.vx,dir*profile.move,.014);
  }else if(profile.movement==='kite'){
    const desired=dist<165?-dir:dist>285?dir:Math.sign(Math.sin(b.t*1.7));b.vx=lerp(b.vx,desired*profile.move,.024);
  }else if(profile.movement==='rush'){
    const weave=Math.sin(b.t*2.3)*.22;b.vx=lerp(b.vx,(dir+weave)*profile.move*(phase?1.14:1),.026);
    if(b.jumpClock<=0&&p.y<b.y-45){b.vy=-8.8;b.jumpClock=1.15;}
  }else if(profile.movement==='duelist'){
    const desired=dist<150?-dir:dist>245?dir:Math.sign(Math.sin(b.t*1.9));b.vx=lerp(b.vx,desired*profile.move*(phase?1.10:1),.028);
    if(b.jumpClock<=0&&Math.abs(p.y-b.y)>55){b.vy=-9.4;b.jumpClock=1.05;}
  }else{
    b.vx=lerp(b.vx,dir*profile.move*(phase?1.08:1),.020);
  }
}

function applyBossDamage(b,amount,dir=0,color='#ffffff'){
  if(!b||b.dead||!b.active)return false;
  if(state.level===4){
    if(b.hitGuard>0)return false;
    if(String(b.action).startsWith('telegraph')||b.action==='crush-fall'){
      burst(b.x+b.w/2,b.y+b.h/2,'#ff8fd8',7);return false;
    }
    amount=Math.min(amount,2);b.hitGuard=.16;
  }
  b.hp-=amount;b.vx+=dir*(1+amount*.15);burst(b.x+b.w/2,b.y+b.h/2,color,9);
  if(state.level===4&&Array.isArray(b.skillThresholds)){
    const thresholds=[8,6,4,2];
    for(let i=0;i<thresholds.length;i++)if(!b.skillThresholds[i]&&b.hp<=thresholds[i]){b.skillThresholds[i]=true;b.special=Math.min(b.special,.08);break;}
  }
  if(b.hp<=0)defeatBoss();
  return true;
}

function updateBoss(dt){
  const b=state.boss;if(!b||!b.active||b.dead)return;b.t+=dt;const profile=bossProfile(),p=playerCenter(),phase=b.hp<=b.maxHp*.5?1:0;b.phase=phase;b.volley-=dt;b.special-=dt;if(b.actionTimer>0)b.actionTimer-=dt;if(b.hitGuard>0)b.hitGuard-=dt;

  if(b.action==='telegraph-xor'&&b.actionTimer<=0){performXorBlink(b,p,phase);b.action='recover';b.actionTimer=.30;}
  else if(b.action==='telegraph-slam'&&b.actionTimer<=0)startNandSlam(b);
  else if(b.action==='slam-rise'&&b.actionTimer<=0){b.action='slam-fall';b.vy=15.5;}
  else if(b.action==='telegraph-mines'&&b.actionTimer<=0){spawnCacheMines(b,phase);b.action='recover';b.actionTimer=.34;}
  else if(b.action==='telegraph-rain'&&b.actionTimer<=0){spawnDataRain(b,phase);b.action='recover';b.actionTimer=.34;}
  else if(b.action==='telegraph-chrono'&&b.actionTimer<=0){spawnChronoBurst(b,phase);b.action='recover';b.actionTimer=.34;}
  else if(b.action==='telegraph-blades'&&b.actionTimer<=0){spawnBladeStorm(b,p,phase);b.action='recover';b.actionTimer=.30;}
  else if(b.action==='telegraph-lock'&&b.actionTimer<=0){spawnTimeLock(b,phase);b.action='recover';b.actionTimer=.36;}
  else if(b.action==='telegraph-crush'&&b.actionTimer<=0)startCrushingDescent(b);
  else if(b.action==='telegraph-afterimage'&&b.actionTimer<=0){performAfterimageRush(b,p,phase);b.action='recover';b.actionTimer=.32;}
  else if(b.action==='recover'&&b.actionTimer<=0)finishBossSpecial(b,profile,phase);

  if(b.action==='chase'&&b.special<=0)beginBossSpecial(b,p,profile);
  if(b.action==='chase'&&b.volley<=0)bossFireVolley(b,p,profile,phase);

  if(b.action.startsWith('telegraph'))b.vx=lerp(b.vx,0,.25);
  else if(b.action==='recover')b.vx*=.88;
  else if(b.action!=='slam-rise'&&b.action!=='slam-fall'&&b.action!=='crush-fall')applyBossMovement(b,p,profile,phase,dt);

  b.vy+=GRAVITY*60*dt;const dxMove=b.vx*60*dt;b.x+=dxMove;
  if(tileCollisionRect(b.x,b.y,b.w,b.h,true)){b.x-=dxMove;b.vx*=-.55;}
  const bounds=arenaBounds(),arenaRight=bounds.right-b.w;
  if(b.x<bounds.left||b.x>arenaRight){b.x=clamp(b.x,bounds.left,arenaRight);b.vx*=-.45;}
  const dyMove=b.vy*60*dt;b.y+=dyMove;
  if(tileCollisionRect(b.x,b.y,b.w,b.h,true)){
    b.y-=dyMove;
    if(b.vy>0&&b.action==='slam-fall'){spawnBossShockwaves(b,phase);b.action='recover';b.actionTimer=.38;}
    else if(b.vy>0&&b.action==='crush-fall'){finishCrushingDescent(b,phase);b.action='recover';b.actionTimer=.42;}
    b.vy=0;
  }

  if(rects(player,b))hurtPlayer(1,(b.action==='slam-fall'||b.action==='crush-fall')?8:6);
  UI.bossFill.style.width=`${Math.max(0,b.hp/b.maxHp*100)}%`;
}
function defeatBoss(){
  const b=state.boss;if(!b||b.dead)return;const rewardId=bossWeaponId(state.level),rewardName=WEAPONS[rewardId]?.name||'weapon';b.dead=true;b.active=false;state.bossDefeated[state.level]=true;setCheckpoint(205,'Boss Arena');state.score+=120;UI.bossBar.classList.add('hidden');burst(b.x+b.w/2,b.y+b.h/2,'#ffd166',60);dropBossWeapon(state.level,b.x+b.w/2,b.y+b.h/2);addPowerXp(4,'BOSS');AudioEngine.playWorld(state.level);sfx.bossDefeat();sfx.checkpoint();sfx.portalOpen();toast(`BOSS DEFEATED — ${rewardName.toUpperCase()} DROPPED! Portal open.`,'#7dff9b');saveGame();
}

/* ------------------------ Particles ------------------------- */
function burst(x,y,color,n=10){
  const capacity=Math.max(0,PERF.maxParticles-state.particles.length);
  n=Math.min(capacity,Math.ceil(n*PERF.particleScale));
  for(let i=0;i<n;i++)state.particles.push(particlePool.acquire({x,y,vx:(Math.random()-.5)*4,vy:(Math.random()-.8)*4,life:.5+Math.random()*.7,color,size:2+Math.floor(Math.random()*4)}));
}
function updateParticles(dt){for(const p of state.particles){p.x+=p.vx*60*dt;p.y+=p.vy*60*dt;p.vy+=.12*60*dt;p.life-=dt;}compactInPlace(state.particles,p=>p.life>0,p=>particlePool.release(p));}

/* ------------------------ Interactables --------------------- */
function shrineRect(i){const c=SHRINE_COLS[i], sy=surfaceAt(c); return {x:c*TILE-20,y:sy*TILE-68,w:40,h:68,type:'shrine',index:i};}
function terminalRect(){const sy=surfaceAt(TERMINAL_COL); return {x:TERMINAL_COL*TILE-26,y:sy*TILE-78,w:52,h:78,type:'terminal'};}
function portalRect(){const sy=surfaceAt(PORTAL_COL); return {x:PORTAL_COL*TILE-30,y:sy*TILE-96,w:60,h:96,type:'portal'};}
function updateInteractable(){
  state.currentInteract=null; const p={x:player.x-14,y:player.y-18,w:player.w+28,h:player.h+36};
  for(let i=0;i<4;i++){const s=shrineRect(i);if(rects(p,s)){state.currentInteract=s;break;}}
  if(!state.currentInteract){const t=terminalRect();if(rects(p,t))state.currentInteract=t;}
  if(!state.currentInteract){const po=portalRect();if(rects(p,po))state.currentInteract=po;}
  if(!state.currentInteract){for(const c of state.chests){if(!c.opened&&rects(p,c)){state.currentInteract={...c,type:'chest',ref:c};break;}}}
  if(state.currentInteract){
    let txt='INTERACT'; const o=state.currentInteract;
    if(o.type==='shrine'){const blocked=state.solved[state.level].slice(0,o.index).some(v=>!v);txt=state.solved[state.level][o.index]?'CORE RESTORED':blocked?'SHRINE LOCKED — CLEAR PREVIOUS SHRINE':'ACTIVATE KNOWLEDGE SHRINE';}
    if(o.type==='terminal')txt=allCores()?'OPEN ASSESSMENT TERMINAL':`TERMINAL LOCKED — ${solvedCoreCount()}/4 CORES`;
    if(o.type==='portal')txt=state.bossDefeated[state.level]?'ENTER DATA PORTAL':'PORTAL SEALED — DEFEAT BOSS';
    if(o.type==='chest')txt='OPEN DATA CACHE';
    domWrites.text(UI.interactText,txt);domWrites.toggle(UI.interactPrompt,'hidden',false);
  }else domWrites.toggle(UI.interactPrompt,'hidden',true);
}
function interact(){
  if(state.paused||!state.currentInteract)return;ensureAudio();const o=state.currentInteract;
  if(o.type==='shrine'){
    if(state.solved[state.level][o.index]){toast('This Knowledge Core is already restored.','#9bdcff');return;}
    if(state.solved[state.level].slice(0,o.index).some(v=>!v)){const first=state.solved[state.level].findIndex(v=>!v);toast(`This shrine is locked. Follow the GOLD beacon to Shrine ${first+1} first.`,'#ffcf84');return;}
    openShrine(o.index);
  }else if(o.type==='terminal'){
    if(!allCores()){toast(`Recover all 4 Knowledge Cores first (${solvedCoreCount()}/4).`,'#ffcf84');return;} openAssessment();
  }else if(o.type==='portal'){
    if(!allCores()||!state.assessmentPassed[state.level]){toast('Complete all assessment questions in this world before entering the portal.','#ffcf84');return;}
    if(!state.bossDefeated[state.level]){toast('The portal is sealed by the world boss.','#ff9c9c');return;} nextWorld();
  }else if(o.type==='chest'){
    o.ref.opened=true;state.torches+=2;state.score+=20;player.health=Math.min(MAX_HEALTH,player.health+1);sfx.chest();burst(o.ref.x+13,o.ref.y+10,'#ffd166',15);toast('DATA CACHE: +2 torches, +20 score.','#ffd166');updateHotbar();
  }
}

/* ------------------------ Knowledge Shrine UI --------------- */
function renderStudyReference(reference){
  if(!reference) return '';
  if(reference.type==='image'){
    const src = reference.src;
    if(!src) return '';
    return `<div class="study-reference"><div class="study-reference-kicker">${escapeHtml(reference.title||'STUDY REFERENCE')}</div>${reference.caption?`<p class="study-reference-text">${escapeHtml(reference.caption)}</p>`:''}<img class="study-reference-image" src="${escapeHtml(src)}" alt="${escapeHtml(reference.alt||'Study reference image')}"></div>`;
  }
  return '';
}
function openShrine(index){
  state.currentShrine=index; const q=worldData().shrines[index];
  UI.puzzle.classList.toggle('coding-question',q.type==='code');
  UI.puzzleEyebrow.textContent=`WORLD ${state.level+1} • KNOWLEDGE SHRINE ${index+1}/4${q.type==='code'?' • REQUIRED CODING QUESTION':''}`;
  UI.puzzleTitle.textContent=q.title; UI.puzzleLesson.innerHTML=`${q.lesson}<div class="attempt-rule">30-POINT RULE: ${academicAttemptStatus()}.</div>`; UI.puzzleQuestion.innerHTML=`<div class="question-text">${escapeHtml(q.q).replace(/\n/g,'<br>')}</div>${questionReference(q)}`; UI.puzzleOptions.innerHTML=''; UI.puzzleFeedback.textContent=''; UI.puzzleFeedback.className='feedback';
  if(q.type==='code'){
    UI.puzzleOptions.innerHTML=renderCodeIDE(q,true);
    wireCodeIDE(q,()=>answerShrineCode(q));
  }else{
    q.opts.forEach((txt,i)=>{const b=document.createElement('button');b.className='option-btn';b.innerHTML=`<span class="option-letter">${String.fromCharCode(65+i)}</span><span>${escapeHtml(txt)}</span>`;b.onclick=()=>answerShrine(i);UI.puzzleOptions.appendChild(b);});
  }
  sfx.shrine();
  show(UI.puzzle);
}
function resolveShrineAnswer(correct,q){
  const idx=state.currentShrine;if(state.solved[state.level][idx])return;
  state.submissions.push({question:q.id,correct,world:state.level+1,elapsed:elapsedPrecise()});
  if(correct){
    state.solved[state.level][idx]=true;markQuestionComplete(q.id);state.score+=60;recordCorrectAnswers(1,`${q.topic} synchronized`);setCheckpoint(SHRINE_COLS[idx]+2,`Knowledge Shrine ${idx+1}`);UI.puzzleFeedback.textContent=`CORRECT. ${q.feedback||'CORE RESTORED.'}`;UI.puzzleFeedback.className='feedback good';sfx.correct();sfx.checkpoint();burst(SHRINE_COLS[idx]*TILE,(surfaceAt(SHRINE_COLS[idx])-3)*TILE,worldData().accent,30);saveGame();setTimeout(()=>{hide(UI.puzzle);toast(`Knowledge Core ${solvedCoreCount()}/4 recovered.`,'#7dff9b');},1150);
  }else{
    const result=registerWrongSubmission();state.score=Math.max(0,state.score-10);UI.puzzleFeedback.textContent=`${q.hint||'Not quite. Use the Field Guide and try again.'} ${result.text}`;UI.puzzleFeedback.className='feedback bad';sfx.wrong();spawnAmbush();saveGame();
  }
}
function answerShrine(i){
  if(state.shrineSubmitting)return;
  const q=worldData().shrines[state.currentShrine];
  resolveShrineAnswer(i===q.a,q);
}
async function answerShrineCode(q){
  if(state.shrineSubmitting||state.solved[state.level][state.currentShrine])return;
  const missing=IDE.submissionReady(q);
  if(missing){UI.puzzleFeedback.textContent=missing;UI.puzzleFeedback.className='feedback bad';return;}
  const level=state.level,index=state.currentShrine;
  state.shrineSubmitting=true;
  try{
    const result=await runCodeIDE(q);
    if(result.stale||result.busy||state.level!==level||state.currentShrine!==index||!UI.puzzle.classList.contains('show'))return;
    if(result.infrastructureError){UI.puzzleFeedback.textContent=result.error+' No class points were deducted.';return;}
    if(!result.error&&result.correct)IDE.freeze(q.id);
    resolveShrineAnswer(!result.error&&result.correct,q);
  }finally{state.shrineSubmitting=false;}
}

/* ------------------------ Field Guide ----------------------- */
function openGuide(tab=state.guideTab){
  state.guideTab=clamp(tab,0,3);const w=worldData();UI.guideWorld.textContent=w.name;UI.guideTabs.innerHTML='';sfx.uiOpen();
  w.guide.forEach((g,i)=>{const b=document.createElement('button');b.className='guide-tab'+(i===state.guideTab?' active':'');b.textContent=`${i+1}. ${g.title}`;b.onclick=()=>openGuide(i);UI.guideTabs.appendChild(b);});
  UI.guideContent.innerHTML=w.guide[state.guideTab].html;show(UI.guide);
}

/* ------------------------ Trees BST AVL Assessment Terminal --------- */
// Topic terminals draw one pending question at a time from the validated bank.
// Set-backed progress records every correct answer exactly once.
function escapeHtml(value){
  return String(value).replace(/[&<>"']/g,char=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[char]));
}

/* ------------------------ Trees BST AVL Python IDE ---------------- */
const IDE=window.BitboundIDE;
const renderCodeIDE=(item,includeSubmit=false)=>IDE.render(item,includeSubmit);
const wireCodeIDE=(item,onSubmit)=>IDE.wire(item,onSubmit);
const runCodeIDE=(item,mode='check')=>IDE.run(item,mode);
const normalizeProgramOutput=value=>String(value??'').trim();
function questionReference(item){
  const image=item.reference?renderStudyReference(item.reference):'';
  return image+(item.referenceCode?`<div class="source-code-reference"><p>${escapeHtml(item.referenceLabel)}</p><pre><code>${escapeHtml(item.referenceCode)}</code></pre></div>`:'');
}

function renderTerminalQuestion(item,index=0){
  if(item.type==='code')return `<fieldset class="boss-question-card code-question-card"><legend>QUESTION ${item.number} • ${escapeHtml(item.topic)}</legend><p>${escapeHtml(item.q)}</p>${renderCodeIDE(item,true)}</fieldset>`;
  const options=item.opts.map((option,choice)=>`
    <label class="boss-option">
      <input type="radio" name="bossq0" value="${choice}">
      <span class="boss-option-letter">${String.fromCharCode(65+choice)}</span>
      <span>${escapeHtml(option)}</span>
    </label>`).join('');
  return `<fieldset class="boss-question-card"><legend>QUESTION ${item.number} • ${escapeHtml(item.topic)}</legend><p>${escapeHtml(item.q).replace(/\n/g,'<br>')}</p>${questionReference(item)}<div class="boss-options">${options}</div></fieldset>`;
}
function openAssessment(){
  if(!allCores()){toast('Complete the four shrines before opening this terminal.');return;}
  sfx.terminal();
  const ids=worldData().questionIds.slice(4),remaining=ids.filter(id=>!state.completedIds.has(id));
  state.currentAssessmentIds=ids;
  UI.assessTitle.textContent=`WORLD ${state.level+1} — ${worldData().name}`;
  UI.assessFeedback.textContent='';UI.assessFeedback.className='feedback';
  if(state.assessmentPassed[state.level]||!remaining.length){
    state.currentTerminalId=null;
    UI.assessBody.innerHTML=`<div class="calc-box"><b>TERMINAL CLEARED.</b><br>${state.bossDefeated[state.level]?'The guardian has been defeated. Proceed to the portal.':`Defeat ${escapeHtml(worldData().boss)} to open the portal.`}</div>`;
    show(UI.assess);return;
  }
  const id=remaining[0],item=QUESTIONS.get(id);state.currentTerminalId=id;
  UI.assess.classList.toggle('coding-question',item.type==='code');
  UI.assessBody.innerHTML=`
    <p class="terminal-instructions"><b>TERMINAL QUESTION ${ids.indexOf(id)+1} / ${ids.length}</b> · ${escapeHtml(item.topic)}<br>${item.type==='code'?'Write the requested Python program and press SUBMIT ANSWER. CHECK TESTS is optional.' :'Choose the best answer and press SUBMIT ANSWER.'} Each correct submission is saved in this quiz’s progress.<br><b>30-POINT RULE:</b> ${academicAttemptStatus()}.</p>
    ${renderTerminalQuestion(item)}
    ${item.type==='code'?'':'<button id="submitAssessment" class="big-btn submit-assessment">SUBMIT ANSWER</button>'}`;
  show(UI.assess);
  if(item.type==='code')wireCodeIDE(item,submitAssessment);
  else $('submitAssessment').onclick=submitAssessment;
  UI.assess.querySelector('.modal').scrollTop=0;
}
async function submitAssessment(){
  if(state.assessmentSubmitting||state.assessmentPassed[state.level])return;
  const level=state.level,id=state.currentTerminalId;if(!id||state.completedIds.has(id))return;
  const item=QUESTIONS.get(id),ids=worldData().questionIds.slice(4),body=UI.assessBody;
  const radio=body.querySelector('input[name="bossq0"]:checked');
  const missing=item.type==='code'?IDE.submissionReady(item):!radio?'Choose an answer before submitting.':null;
  if(missing){UI.assessFeedback.textContent=missing;UI.assessFeedback.className='feedback bad';return;}
  const code=item.type==='code'?IDE.capture(id).code:null,choice=radio?Number(radio.value):null;
  state.assessmentSubmitting=true;
  body.querySelectorAll('button,input').forEach(el=>el.disabled=true);
  try{
    let correct=false;
    if(item.type==='code'){
      const result=await runCodeIDE(item);
      if(result.stale||result.busy||result.infrastructureError){UI.assessFeedback.textContent=(result.error||'The editor changed. Please submit again.')+' No class points were deducted.';return;}
      if(IDE.capture(id)?.code!==code){UI.assessFeedback.textContent='Your code changed during checking. Submit again; no points were deducted.';return;}
      correct=!result.error&&result.correct;
    }else correct=choice===item.a;
    if(state.level!==level||state.currentTerminalId!==id||!UI.assess.classList.contains('show'))return;
    state.submissions.push({question:id,correct,world:level+1,elapsed:elapsedPrecise()});
    if(correct){
      if(item.type==='code')IDE.freeze(id);
      markQuestionComplete(id);state.score+=Math.round(180/ids.length);recordCorrectAnswers(1,`${item.topic} synchronized`);
      body.querySelectorAll('button,textarea,input').forEach(el=>el.disabled=true);
      const cleared=ids.every(qid=>state.completedIds.has(qid));
      UI.assessFeedback.className='feedback good';sfx.correct();sfx.checkpoint();saveGame();
      if(cleared){
        state.assessmentPassed[level]=true;setCheckpoint(TERMINAL_COL+2,'Assessment Terminal');
        UI.assessFeedback.textContent='CORRECT. All questions in this topic are complete. Summoning the world guardian…';
        setTimeout(()=>{if(state.level!==level)return;hide(UI.assess);if(!state.boss||state.boss.dead)spawnBoss();},850);
      }else{
        UI.assessFeedback.textContent='CORRECT. Answer recorded. Continue to the next question in this topic.';
        const next=document.createElement('button');next.className='big-btn terminal-next';next.id='nextTerminalQuestion';next.textContent='NEXT QUESTION →';
        next.onclick=()=>{if(state.level===level)openAssessment();};body.appendChild(next);
      }
    }else{
      const penalty=registerWrongSubmission();state.score=Math.max(0,state.score-25);
      UI.assessFeedback.textContent=`Review Question ${item.number}. ${item.type==='code'?'Review the failed code checks, revise your program, and submit again.':'Use the Field Guide and try again.'} ${penalty.text}`;
      UI.assessFeedback.className='feedback bad';sfx.wrong();spawnAmbush();saveGame();
    }
  }finally{
    state.assessmentSubmitting=false;
    if(state.currentTerminalId===id&&!state.completedIds.has(id)){body.querySelectorAll('button,input,textarea').forEach(el=>el.disabled=false);if(item.type==='code')IDE.refreshControls(id);}
  }
}

/* ------------------------ Level Flow ------------------------ */
function resetCampaignState(team,members){
  pet.rideTime=0;pet.rideCd=0;
  window.BitboundPythonClient.stop();window.BitboundPythonClient.clearCache();IDE.clearSession();state.completedIds.clear();state.currentTerminalId=null;state.submissions=[];state.instructorUsed=false;state.shrineSubmitting=false;state.assessmentSubmitting=false;
  for(const particle of state.particles)particlePool.release(particle);
  Object.assign(state,{
    started:true,raceStarted:false,team,members,level:0,score:500,wrong:0,
    academicPoints:ACADEMIC_SCORING.maximumPoints,deaths:0,elapsedBase:0,startPerf:0,
    blocks:12,torches:6,answerStreak:0,bestStreak:0,powerXp:0,powerCooldown:0,powerBuff:0,
    weaponIndex:0,powerId:randomConceptPowerId(),appearance:cloneAppearance(state.appearance),petId:PETS[state.petId]?state.petId:DEFAULT_PET_ID,totalMobKills:0
  });
  state.solved=worlds.map(()=>[false,false,false,false]);state.assessmentPassed=worlds.map(()=>false);state.bossDefeated=worlds.map(()=>false);
  state.weapons=['data_blade'];state.mobKills={slime:0,bat:0,bug:0};state.particles.length=0;state.projectiles.length=0;
  simulationClock.reset();state.lastTs=0;state.lastFrameTs=0;setCheckpoint(4,'World Start');updateAcademicHud();updateCampaignHud();
}
function startNew(){
  const team=UI.teamName.value.trim();const members=[team || 'Explorer'];
  if(!team){UI.startError.textContent='Enter a team name.';return;}
  ensureAudio();AudioEngine.stopMusic();if(AudioEngine.music)AudioEngine.music.currentTime=0;clearSave();resetCampaignState(team,members);
  generateWorld(0);resetPlayer(false,2);hide(UI.start);UI.hud.classList.remove('hidden');UI.hotbar.classList.remove('hidden');UI.petHud.classList.remove('hidden');UI.missionCompass.classList.remove('hidden');UI.campaignHud.classList.remove('hidden');showWorldIntro();scheduleLoop();
}
function showWorldIntro(){
  if(state.boss&&state.boss.active&&!state.boss.dead)AudioEngine.playBoss(state.level);else AudioEngine.playWorld(state.level);
  const w=worldData();UI.introNumber.textContent=`WORLD ${state.level+1} / 5`;UI.introTitle.textContent=w.name;UI.introTitle.style.color=w.accent;UI.introSubtitle.textContent=w.subtitle;UI.introPilot.textContent=currentRunner();UI.introMission.textContent=w.runnerMission;show(UI.intro);
}
function enterWorld(){
  if(CLASSROOM_RACE.timerStartsOnFirstWorldEntry&&state.level===0&&!state.raceStarted){state.raceStarted=true;state.startPerf=performance.now();sfx.checkpoint();toast(`CONCEPT POWER: ${currentPower().name.toUpperCase()} — ${currentPower().concept}. PRESS 2/K TO USE.` ,currentPower().color);saveGame();}
  hide(UI.intro);updateMissionGPS();const o=getObjective();UI.respawnBannerTitle.textContent=`WORLD ${state.level+1}: ${currentRunner().toUpperCase()} IS THE RUNNER`;UI.respawnBannerText.textContent=`FIRST TARGET: ${o.title}. Follow the GOLD beacon and Mission GPS. A/D moves, SPACE jumps, and E interacts at the objective.`;UI.respawnBanner.classList.remove('hidden');clearTimeout(state.respawnBannerTimer);state.respawnBannerTimer=setTimeout(()=>UI.respawnBanner.classList.add('hidden'),2200);
}
function nextWorld(){
  if(state.bossDefeated[state.level])grantBossRewardIfMissing(state.level,false);sfx.portal();sfx.worldAdvance();if(state.level>=worlds.length-1){finishGame();return;}
  state.level++;setCheckpoint(4,'World Start');generateWorld(state.level);resetPlayer(false,2);saveGame();showWorldIntro();
}
function finishGame(){
  if(completedQuestionCount()!==QUESTIONS.bank.length||!state.bossDefeated.every(Boolean)){
    toast(`Quiz incomplete: ${completedQuestionCount()}/${QUESTIONS.bank.length} questions cleared. Complete all questions, defeat all guardians first.`,'#ffcf84');
    return false;
  }
  AudioEngine.stopMusic();sfx.worldAdvance();
  // Freeze the official race time only after the final portal is completed.
  state.elapsedBase=elapsedPrecise();state.startPerf=performance.now();state.started=false;state.raceStarted=false;
  UI.hud.classList.add('hidden');UI.hotbar.classList.add('hidden');UI.petHud.classList.add('hidden');UI.bossBar.classList.add('hidden');UI.missionCompass.classList.add('hidden');UI.campaignHud.classList.add('hidden');UI.respawnBanner.classList.add('hidden');UI.rewardBanner.classList.remove('show');
  const deductions=Math.min(ACADEMIC_SCORING.maximumPoints,Math.max(0,state.wrong-ACADEMIC_SCORING.freeWrongAttempts));UI.reportTeam.textContent=state.team;UI.reportTime.textContent=raceTimeFmt(state.elapsedBase);UI.reportAcademicPoints.textContent=`${state.academicPoints}/${ACADEMIC_SCORING.maximumPoints}`;UI.reportWrongAttempts.textContent=`${state.wrong} wrong submission${state.wrong===1?'':'s'} • ${deductions} point deduction${deductions===1?'':'s'}`;UI.reportRank.textContent=expeditionRank();UI.reportBestChain.textContent=`BEST KNOWLEDGE CHAIN ×${state.bestStreak}`;
  clearSave();show(UI.final);
}
/* ------------------------ Update Loop ----------------------- */
function update(dt){
  if(!state.started||state.paused)return;state.gameTime+=dt;state.saveTimer+=dt;if(state.saveTimer>12){state.saveTimer=0;saveGame();}
  const k=state.keys;let dir=(k['a']||k['arrowleft']?-1:0)+(k['d']||k['arrowright']?1:0);const dashing=player.dashTime>0;const overclock=state.powerBuff>0?1.36:1;
  if(dashing){player.vx=player.dashDir*MOBILITY.dashSpeed*overclock;player.vy=lerp(player.vy,0,.14);}else{const target=dir*MOBILITY.runSpeed*overclock*(pet.rideTime>0?(currentPet().rideSpeed||1):1);player.vx=lerp(player.vx,target,dir?.23:.13);if(Math.abs(player.vx)<.02)player.vx=0;if(dir)player.dir=dir;}
  const wasGrounded=player.onGround,fallSpeed=player.vy;if(!dashing)player.vy=Math.min(14,player.vy+GRAVITY*60*dt);if((k['s']||k['arrowdown'])&&!player.onGround&&!dashing)player.vy=Math.min(MOBILITY.fastFallMax,player.vy+MOBILITY.fastFallAccel*60*dt);
  movePlayerX(player.vx*60*dt);movePlayerY(player.vy*60*dt);if(!wasGrounded&&player.onGround&&fallSpeed>4)sfx.land();if(player.onGround)player.airJumps=MOBILITY.airJumps;
  player.x=clamp(player.x,0,COLS*TILE-player.w);if(player.y>ROWS*TILE+100)hurtPlayer(MAX_HEALTH);
  if(player.invuln>0)player.invuln-=dt;if(player.attack>0)player.attack-=dt;if(player.attackCd>0)player.attackCd=Math.max(0,player.attackCd-dt*(state.powerBuff>0?1.7:1));if(player.dashCd>0)player.dashCd=Math.max(0,player.dashCd-dt*(state.powerBuff>0?1.6:1));if(player.dashTime>0)player.dashTime=Math.max(0,player.dashTime-dt);if(player.dropTimer>0)player.dropTimer=Math.max(0,player.dropTimer-dt);if(state.powerCooldown>0)state.powerCooldown=Math.max(0,state.powerCooldown-dt);if(state.powerBuff>0)state.powerBuff=Math.max(0,state.powerBuff-dt);
  if(Math.abs(player.vx)>.3&&player.onGround){player.runClock+=dt;if(player.runClock>.12){player.runClock=0;player.runFrame=(player.runFrame+1)%4;if(player.runFrame%2===0)sfx.footstep();}}else player.runFrame=0;
  tickReindeerRide(dt);updatePet(dt);updateEnemies(dt);updateBoss(dt);updateLoot(dt);updateParticles(dt);updateInteractable();
  const tx=player.x+player.w/2-W*.46,ty=player.y+player.h/2-H*.55;state.camera.x=lerp(state.camera.x,clamp(tx,0,COLS*TILE-W),.08);state.camera.y=lerp(state.camera.y,clamp(ty,0,ROWS*TILE-H),.06);state.camera.shake=Math.max(0,state.camera.shake-25*dt);
  state.uiAccumulator+=dt;
  if(state.uiAccumulator>=PERF.uiInterval){state.uiAccumulator=0;updateHud();}
}
function scheduleLoop(){
  if(loopHandle||loopTimer||document.hidden)return;
  if(!state.started){if(state.needsRender){draw();state.needsRender=false;}return;}
  if(state.paused)loopTimer=setTimeout(()=>{loopTimer=0;loop(performance.now());},100);
  else loopHandle=requestAnimationFrame(loop);
}
function cancelLoop(){if(loopHandle)cancelAnimationFrame(loopHandle);if(loopTimer)clearTimeout(loopTimer);loopHandle=0;loopTimer=0;}
function loop(ts){
  loopHandle=0;
  if(document.hidden||!state.started){scheduleLoop();return;}
  
  if(ts-state.timerUiTs>=100){state.timerUiTs=ts;updateRaceTimerDisplay();}
  if(state.paused){
    if(state.needsRender){draw();state.needsRender=false;}
    state.lastTs=0;state.lastFrameTs=0;simulationClock.reset();scheduleLoop();return;
  }
  const interval=state.lastFrameTs?ts-state.lastFrameTs:PERF.frameMs;
  if(interval+1.25<PERF.frameMs){scheduleLoop();return;}
  // Carry the fractional deadline forward instead of accidentally turning 50 FPS into 30.
  state.lastFrameTs=ts-(interval>=PERF.frameMs?interval%PERF.frameMs:0);
  const delta=state.lastTs?Math.max(0,(ts-state.lastTs)/1000):1/60;state.lastTs=ts;
  simulationClock.advance(delta,update);draw();state.needsRender=false;
  scheduleLoop();
}

/* ------------------------ Drawing --------------------------- */
function draw(){
  const w=worldData()||worlds[0];const shake=state.camera.shake?((Math.random()-.5)*state.camera.shake):0;const camX=Math.floor(state.camera.x+shake),camY=Math.floor(state.camera.y+shake*.5);
  const objective=state.started?getObjective():null;
  drawBackground();ctx.save();ctx.translate(-camX,-camY);drawWorld(w,camX,camY);drawTorches();drawChests();drawShrines();drawTerminal();drawPortal();drawObjectiveBeacon(objective);drawLoot();drawEnemies();drawProjectiles();drawBoss();drawPet();drawPlayer();drawParticles();ctx.restore();drawObjectiveEdgeArrow(objective);drawCrosshair();
}
function drawBackground(){
  // Clear the foreground; the background is separately composited.
  ctx.clearRect(0,0,W,H);
}
function tileColors(id,w){switch(id){case Tile.DIRT:return [w.dirt,'#00000025'];case Tile.STONE:return [w.stone,'#ffffff10'];case Tile.ORE:return [w.stone,w.ore];case Tile.BRICK:return [w.brick,'#ffffff12'];case Tile.WOOD:return ['#684a31','#8a6441'];case Tile.PLATFORM:return ['#8a6b49','#c09b68'];case Tile.METAL:return ['#344b5c','#6f8da0'];case Tile.CRYSTAL:return [w.stone,w.accent];case Tile.ASH:return ['#3a2f31','#7d5151'];default:return ['#000','#000'];}}
function drawTile(c,r,id,w,target=ctx,offsetX=0,offsetY=0){
  const x=c*TILE-offsetX,y=r*TILE-offsetY;const [base,detail]=tileColors(id,w);target.fillStyle=base;target.fillRect(x,y,TILE,TILE);
  if(state.level===0 && id===Tile.DIRT && getTile(c,r-1)===Tile.AIR){target.fillStyle='#4f8644';target.fillRect(x,y,32,5);target.fillStyle='#73b765';target.fillRect(x+2,y+1,11,2);target.fillRect(x+18,y+1,10,2);}
  if(id===Tile.PLATFORM){target.fillStyle=detail;target.fillRect(x,y,32,6);target.fillStyle='#0005';target.fillRect(x,y+26,32,6);return;}
  const n=randHash(c,r,state.world.seed);target.fillStyle='#00000018';target.fillRect(x,y+24,TILE,8);target.fillStyle=detail;
  if(id===Tile.ORE){const pts=[[8,8],[22,13],[14,24]];for(const p of pts){target.fillRect(x+p[0],y+p[1],5,5);target.fillRect(x+p[0]+2,y+p[1]-2,3,3);}}
  else if(id===Tile.CRYSTAL){target.fillRect(x+12,y+5,8,20);target.fillRect(x+8,y+10,16,10);}
  else if(id===Tile.BRICK||id===Tile.METAL){target.fillRect(x+1,y+15,30,2);target.fillRect(x+(r%2?16:8),y+1,2,14);target.fillRect(x+(r%2?8:22),y+17,2,14);}
  else{target.fillRect(x+5+(n*14|0),y+6,4,3);target.fillRect(x+18,y+17+(n*6|0),3,3);}
  target.strokeStyle='#00000035';target.strokeRect(x+.5,y+.5,TILE-1,TILE-1);
}
const emptyTerrainSurfaces=new WeakSet();
function paintTerrainChunk(surface,cx,cy){
  let hasTiles=false;
  const g=surface.getContext('2d'),c0=cx*CHUNK_TILES,r0=cy*CHUNK_TILES,w=worldData();
  g.clearRect(0,0,CHUNK_PIXELS,CHUNK_PIXELS);g.imageSmoothingEnabled=false;
  for(let r=r0;r<Math.min(ROWS,r0+CHUNK_TILES);r++)for(let c=c0;c<Math.min(COLS,c0+CHUNK_TILES);c++){
    const id=getTile(c,r);if(id!==Tile.AIR){hasTiles=true;drawTile(c,r,id,w,g,c0*TILE,r0*TILE);}
  }
  if(hasTiles)emptyTerrainSurfaces.delete(surface);else emptyTerrainSurfaces.add(surface);
}
function drawTerrainChunks(c0,c1,r0,r1){
  for(let cy=Math.floor(r0/CHUNK_TILES);cy<=Math.floor(r1/CHUNK_TILES);cy++){
    for(let cx=Math.floor(c0/CHUNK_TILES);cx<=Math.floor(c1/CHUNK_TILES);cx++){
      const surface=terrainCache.get(cx,cy,paintTerrainChunk);
      if(!emptyTerrainSurfaces.has(surface))ctx.drawImage(surface,cx*CHUNK_PIXELS,cy*CHUNK_PIXELS);
    }
  }
}

function drawWorld(w,camX,camY){
  const c0=clamp(Math.floor(camX/TILE)-1,0,COLS-1),c1=clamp(Math.ceil((camX+W)/TILE)+1,0,COLS-1),r0=clamp(Math.floor(camY/TILE)-1,0,ROWS-1),r1=clamp(Math.ceil((camY+H)/TILE)+1,0,ROWS-1);
  drawTerrainChunks(c0,c1,r0,r1);
  // biome decorations along surface
  for(let c=c0;c<=c1;c++)if(c%7===0){const sy=surfaceAt(c),x=c*TILE,y=sy*TILE;if(y<camY-8||y-80>camY+H)continue;if(state.level===0){if(randHash(c,sy,state.world.seed)>.45)drawWoodlandTree(x,y,w);else drawWoodlandBush(x,y,w);}else if(state.level===1)drawForgePost(x,y,w);else if(state.level===2)drawMemoryPillar(x,y,w);else if(state.level===3)drawPixelTree(x,y,w);else drawDataAntenna(x,y,w);}
  // underground darkness, lighter on surface; torches cut holes later via screen blend not full mask
  const surfaceScreenY=(18*TILE)-state.camera.y;if(camY>3*TILE){ctx.fillStyle='rgba(0,0,0,.11)';ctx.fillRect(camX,camY,W,H);}
}
function drawWoodlandTree(x,y,w){ctx.fillStyle='#6c4b2d';ctx.fillRect(x+12,y-42,8,42);ctx.fillStyle='#1f6a39';ctx.fillRect(x+2,y-66,28,16);ctx.fillRect(x-2,y-54,36,14);ctx.fillStyle='#2b8b47';ctx.fillRect(x+6,y-74,18,12);ctx.fillStyle='#79c565';ctx.fillRect(x+8,y-69,4,4);ctx.fillRect(x+20,y-59,4,4);ctx.fillRect(x+14,y-78,4,4);}
function drawWoodlandBush(x,y,w){ctx.fillStyle='#305c32';ctx.fillRect(x+5,y-10,20,10);ctx.fillRect(x+1,y-6,28,7);ctx.fillStyle='#4a944d';ctx.fillRect(x+9,y-13,8,5);ctx.fillRect(x+18,y-11,6,4);ctx.fillStyle='#e7c66a';ctx.fillRect(x+7,y-5,3,3);ctx.fillRect(x+21,y-7,3,3);}
function drawForgePost(x,y,w){ctx.fillStyle='#2b2424';ctx.fillRect(x+10,y-35,12,35);ctx.fillStyle=w.accent;ctx.fillRect(x+12,y-39,8,8);}
function drawMemoryPillar(x,y,w){ctx.fillStyle='#233249';ctx.fillRect(x+6,y-30,20,30);ctx.fillStyle=w.accent2;for(let i=0;i<4;i++)ctx.fillRect(x+10+i*4,y-23,2,12);}
function drawPixelTree(x,y,w){ctx.fillStyle='#5d3e27';ctx.fillRect(x+13,y-48,7,48);ctx.fillStyle='#2f7751';ctx.fillRect(x-4,y-68,40,20);ctx.fillRect(x+4,y-80,24,16);ctx.fillStyle=w.accent;ctx.fillRect(x+7,y-72,4,4);ctx.fillRect(x+25,y-61,4,4);}
function drawDataAntenna(x,y,w){ctx.fillStyle='#344758';ctx.fillRect(x+14,y-42,4,42);ctx.fillRect(x+8,y-32,16,3);ctx.fillStyle=w.accent2;ctx.fillRect(x+12,y-48,8,8);}
function drawTorches(){for(const t of state.torchesPlaced){if(!onScreen(t.x,t.y,1,13))continue;const f=2+Math.sin(state.gameTime*9+t.x)*1.2;ctx.fillStyle='#6b4525';ctx.fillRect(t.x-2,t.y,4,13);ctx.fillStyle='#ff8f32';ctx.fillRect(t.x-4,t.y-7-f,8,9+f);ctx.fillStyle='#ffe08a';ctx.fillRect(t.x-2,t.y-5-f,4,6);if(PERF.richFx){const g=ctx.createRadialGradient(t.x,t.y,5,t.x,t.y,95);g.addColorStop(0,'#ffcf6b33');g.addColorStop(1,'#0000');ctx.fillStyle=g;ctx.fillRect(t.x-95,t.y-95,190,190);}}}
function drawChests(){for(const c of state.chests){if(c.opened||!onScreen(c.x,c.y,c.w,c.h))continue;ctx.fillStyle='#7b552b';ctx.fillRect(c.x,c.y,c.w,c.h);ctx.fillStyle='#c89c48';ctx.fillRect(c.x,c.y+7,c.w,4);ctx.fillRect(c.x+11,c.y+8,5,7);ctx.strokeStyle='#2f1d0e';ctx.strokeRect(c.x+.5,c.y+.5,c.w-1,c.h-1);}}
function drawLoot(){
  for(const l of state.loot){
    if(!l.alive||!onScreen(l.x,l.y,l.w,l.h))continue;const w=WEAPONS[l.weaponId];if(!w)continue;const x=Math.floor(l.x),y=Math.floor(l.y-Math.sin(state.gameTime*6+l.x*.01)*3),pulse=.55+.45*Math.sin(state.gameTime*7+l.x);
    if(PERF.richFx){const g=ctx.createRadialGradient(x+12,y+12,2,x+12,y+12,30);g.addColorStop(0,w.color+'99');g.addColorStop(1,'#0000');ctx.fillStyle=g;ctx.fillRect(x-18,y-18,60,60);}
    ctx.fillStyle='#07101ddd';ctx.fillRect(x,y,24,24);ctx.strokeStyle=w.color;ctx.lineWidth=2;ctx.strokeRect(x+.5,y+.5,23,23);ctx.globalAlpha=.7+.3*pulse;drawMiniWeapon(ctx,w,x+12,y+12);ctx.globalAlpha=1;
    ctx.font='bold 8px Consolas';const label=w.name.toUpperCase(),tw=ctx.measureText(label).width+8;ctx.fillStyle='#070b11dd';ctx.fillRect(x+12-tw/2,y-15,tw,11);ctx.fillStyle=l.guaranteed?'#ffd166':'#d9edff';ctx.fillText(label,x+12,y-7);
  }
}
function drawShrines(){
  const w=worldData();for(let i=0;i<4;i++){const s=shrineRect(i);if(!onScreen(s.x,s.y,s.w,s.h))continue;const solved=state.solved[state.level][i],pulse=.5+.5*Math.sin(state.gameTime*3+i);ctx.fillStyle='#0a1320';ctx.fillRect(s.x,s.y+22,40,46);ctx.fillStyle='#45617f';ctx.fillRect(s.x-6,s.y+64,52,5);ctx.fillStyle=solved?w.accent:'#445467';ctx.fillRect(s.x+14,s.y+28,12,24);ctx.fillRect(s.x+9,s.y+35,22,10);if(PERF.richFx){ctx.globalAlpha=solved?.55+pulse*.35:.18;const g=ctx.createRadialGradient(s.x+20,s.y+34,2,s.x+20,s.y+34,42);g.addColorStop(0,solved?w.accent:'#687488');g.addColorStop(1,'#0000');ctx.fillStyle=g;ctx.fillRect(s.x-22,s.y-8,84,84);ctx.globalAlpha=1;}ctx.fillStyle=solved?'#dffcff':'#8c9db2';ctx.font='bold 10px Consolas';ctx.textAlign='center';ctx.fillText(solved?'CORE ONLINE':`SHRINE ${i+1}`,s.x+20,s.y+14);}
}
function drawTerminal(){const t=terminalRect();if(!onScreen(t.x,t.y,t.w,t.h))return;const active=allCores();ctx.fillStyle='#101b29';ctx.fillRect(t.x,t.y,t.w,t.h);ctx.fillStyle='#314b67';ctx.fillRect(t.x+5,t.y+5,t.w-10,t.h-10);ctx.fillStyle=active?worldData().accent:'#8d3c48';ctx.fillRect(t.x+11,t.y+13,t.w-22,24);ctx.fillStyle='#071018';ctx.font='bold 9px Consolas';ctx.textAlign='center';ctx.fillText(active?'ONLINE':'LOCKED',t.x+t.w/2,t.y+29);for(let i=0;i<4;i++){ctx.fillStyle=state.solved[state.level][i]?worldData().accent:'#273446';ctx.fillRect(t.x+8+i*10,t.y+49,6,6);}}
function drawPortal(){const p=portalRect();if(!onScreen(p.x,p.y,p.w,p.h))return;const open=state.bossDefeated[state.level],pulse=.5+.5*Math.sin(state.gameTime*4);ctx.fillStyle='#1b2330';ctx.fillRect(p.x+5,p.y+10,50,86);ctx.fillStyle=open?worldData().accent:'#5e2734';ctx.fillRect(p.x,p.y+10,6,86);ctx.fillRect(p.x+54,p.y+10,6,86);ctx.fillRect(p.x+6,p.y+4,48,6);if(open){if(PERF.richFx){const g=ctx.createRadialGradient(p.x+30,p.y+52,4,p.x+30,p.y+52,33);g.addColorStop(0,worldData().accent2);g.addColorStop(.6,worldData().accent+'bb');g.addColorStop(1,'#0000');ctx.fillStyle=g;ctx.fillRect(p.x,p.y+15,60,78);}ctx.globalAlpha=.4+.4*pulse;ctx.fillStyle='#fff';ctx.fillRect(p.x+26,p.y+22,8,58);ctx.globalAlpha=1;}else{ctx.fillStyle='#1a0c10';ctx.fillRect(p.x+9,p.y+15,42,75);ctx.fillStyle='#ff6b7a';ctx.font='bold 9px Consolas';ctx.textAlign='center';ctx.fillText('SEALED',p.x+30,p.y+58);}}

function drawObjectiveBeacon(o){
  if(!o)return;let bx=o.x,ground=surfaceAt(o.col)*TILE;if(o.route==='boss'&&state.boss&&state.boss.active&&!state.boss.dead){bx=state.boss.x+state.boss.w/2;ground=state.boss.y+state.boss.h;}
  if(!onScreen(bx,ground-210,1,210,24))return;const pulse=.55+.45*Math.sin(state.gameTime*5);ctx.save();if(PERF.richFx){ctx.globalAlpha=.18+.12*pulse;const g=ctx.createLinearGradient(bx,ground-210,bx,ground);g.addColorStop(0,'#ffd16600');g.addColorStop(.35,'#ffd16699');g.addColorStop(1,'#ffd16618');ctx.fillStyle=g;ctx.fillRect(bx-10,ground-210,20,205);ctx.globalAlpha=1;}
  const ay=ground-110-Math.sin(state.gameTime*4)*5;ctx.fillStyle='#ffd166';ctx.beginPath();ctx.moveTo(bx,ay+16);ctx.lineTo(bx-12,ay);ctx.lineTo(bx+12,ay);ctx.closePath();ctx.fill();ctx.strokeStyle='#fff1a8';ctx.lineWidth=2;ctx.stroke();
  ctx.font='bold 10px Consolas';ctx.textAlign='center';const label=`NEXT: ${o.short}`;const tw=ctx.measureText(label).width+18;ctx.fillStyle='#080c12dd';ctx.fillRect(bx-tw/2,ay-31,tw,20);ctx.strokeStyle='#ffd166';ctx.strokeRect(bx-tw/2+.5,ay-30.5,tw-1,19);ctx.fillStyle='#fff1a8';ctx.fillText(label,bx,ay-17);ctx.restore();
}
function drawObjectiveEdgeArrow(o){
  if(!o||state.paused)return;const sx=o.x-state.camera.x;if(sx>70&&sx<W-70)return;const right=sx>=W-70,x=right?W-118:118,y=Math.floor(H*.58),arrow=right?'→':'←';ctx.save();ctx.fillStyle='#080c12e8';ctx.fillRect(x-92,y-27,184,54);ctx.strokeStyle='#ffd166';ctx.lineWidth=3;ctx.strokeRect(x-91.5,y-26.5,183,53);ctx.textAlign='center';ctx.fillStyle='#ffd166';ctx.font='bold 26px Consolas';ctx.fillText(arrow,x+(right?64:-64),y+8);ctx.font='bold 11px Consolas';ctx.fillStyle='#fff1a8';ctx.fillText(o.short,x+(right?-18:18),y-3);ctx.font='9px Consolas';ctx.fillStyle='#b8c6d8';ctx.fillText(`${o.distance} tiles`,x+(right?-18:18),y+13);ctx.restore();
}
function drawRamOverclockAura(x,y){
  const p=currentPower();if(!['ram_overclock','register_restore'].includes(p.id)||state.powerBuff<=0)return;const cx=x+player.w/2,cy=y+player.h/2,pulse=.5+.5*Math.sin(state.gameTime*8),register=p.id==='register_restore';ctx.save();ctx.strokeStyle=p.color;ctx.lineWidth=2;ctx.globalAlpha=.45+.3*pulse;
  if(register){for(let i=0;i<4;i++){const yy=cy-23+i*12;ctx.strokeRect(cx-25-pulse*2,yy,50+pulse*4,7);ctx.fillStyle=p.color;ctx.fillRect(cx-19+i*10,yy+2,8,3);}}
  else{for(let i=0;i<3;i++){ctx.beginPath();ctx.arc(cx,cy,20+i*7+pulse*3,0,Math.PI*2);ctx.stroke();}}
  ctx.globalAlpha=.9;ctx.fillStyle='#07180f';ctx.fillRect(cx-15,cy-7,30,14);ctx.strokeRect(cx-15,cy-7,30,14);ctx.fillStyle=p.color;ctx.font='bold 8px Consolas';ctx.textAlign='center';ctx.fillText(register?'REG':'RAM',cx,cy+3);ctx.restore();
}
function drawPlayer(){
  if(player.invuln>0&&player.invuln<=1.05&&Math.floor(player.invuln*12)%2===0)return;
  const x=Math.floor(player.x),y=Math.floor(player.y);if(state.powerBuff>0)drawRamOverclockAura(x,y);if(player.dashTime>0&&PERF.richFx){ctx.save();ctx.globalAlpha=.28;drawAvatarSprite(ctx,x-player.dashDir*18,y,1,state.appearance,player.dir,player.runFrame,0);ctx.globalAlpha=.14;drawAvatarSprite(ctx,x-player.dashDir*34,y,1,state.appearance,player.dir,player.runFrame,0);ctx.restore();}if(pet.rideTime>0){
    drawPetSprite(ctx,'reindeer',x-11,y+3,1.65,player.dir,Math.abs(player.vx)>.3?state.gameTime:0);
    drawAvatarSprite(ctx,x+1,y-10,.78,state.appearance,player.dir,0,player.attack);
  }else drawAvatarSprite(ctx,x,y,1,state.appearance,player.dir,player.runFrame,player.attack);
  ctx.font='bold 9px Consolas';ctx.textAlign='center';ctx.fillStyle='#0008';ctx.fillText(currentRunner(),x+player.w/2+1,y-9+1);ctx.fillStyle='#e9f7ff';ctx.fillText(currentRunner(),x+player.w/2,y-9);
  if(player.invuln>1.1){ctx.strokeStyle='#9dffb3';ctx.lineWidth=2;ctx.strokeRect(x-4,y-4,player.w+8,player.h+8);}
}
function drawMobHealth(e,x,y){
  if(e.hp>=e.maxHp)return;const width=28,fill=Math.max(0,Math.round(width*(e.hp/e.maxHp)));ctx.fillStyle='#05080dcc';ctx.fillRect(x+1,y-7,width+2,5);ctx.fillStyle='#ff5f6d';ctx.fillRect(x+2,y-6,fill,3);
}
function drawBitSlime(e,x,y,w){
  const bounce=Math.sin(e.t*7),squish=bounce>0?1:0,body=w.accent2,dark=shadeHex(body,-75),light=shadeHex(body,70);
  ctx.fillStyle='rgba(0,0,0,.28)';ctx.fillRect(x+3,y+21,24,4);
  ctx.fillStyle='#070a12';ctx.fillRect(x+3,y+8+squish,24,15-squish);ctx.fillRect(x+6,y+4+squish,18,4);ctx.fillRect(x+1,y+16+squish,4,6);ctx.fillRect(x+25,y+16+squish,4,6);
  ctx.fillStyle=dark;ctx.fillRect(x+4,y+9+squish,22,13-squish);ctx.fillStyle=body;ctx.fillRect(x+7,y+5+squish,16,15-squish);ctx.fillRect(x+3,y+15+squish,24,7-squish);
  ctx.fillStyle=light;ctx.fillRect(x+8,y+7+squish,7,3);ctx.fillStyle='#e9fdff';ctx.fillRect(x+9,y+11+squish,5,5);ctx.fillRect(x+18,y+11+squish,5,5);ctx.fillStyle='#071018';ctx.fillRect(x+11,y+12+squish,2,3);ctx.fillRect(x+19,y+12+squish,2,3);ctx.fillRect(x+14,y+18+squish,5,2);
  ctx.fillStyle='#dffcff';ctx.font='bold 6px Consolas';ctx.textAlign='center';ctx.fillText(Math.floor(e.t*3)%2?'1':'0',x+16,y+10+squish);
}
function drawPacketBat(e,x,y,w){
  const flap=Math.sin(e.t*10)>0?0:4,body=shadeHex(w.accent2,-35),wing=w.accent2,light=shadeHex(w.accent2,70);
  ctx.fillStyle='rgba(0,0,0,.2)';ctx.fillRect(x+8,y+18,14,3);
  ctx.fillStyle='#05080d';ctx.fillRect(x+9,y+5,11,13);ctx.fillRect(x,y+2+flap,10,6);ctx.fillRect(x+20,y+2+flap,9,6);ctx.fillRect(x+2,y-1+flap,5,4);ctx.fillRect(x+23,y-1+flap,5,4);
  ctx.fillStyle=wing;ctx.fillRect(x+1,y+3+flap,9,4);ctx.fillRect(x+20,y+3+flap,8,4);ctx.fillRect(x+4,y+flap,4,4);ctx.fillRect(x+23,y+flap,4,4);
  ctx.fillStyle=body;ctx.fillRect(x+10,y+6,9,11);ctx.fillStyle=light;ctx.fillRect(x+12,y+6,5,3);ctx.fillStyle='#ffe66d';ctx.fillRect(x+11,y+10,3,3);ctx.fillRect(x+16,y+10,3,3);ctx.fillStyle='#2a0b16';ctx.fillRect(x+12,y+11,1,1);ctx.fillRect(x+17,y+11,1,1);
  ctx.fillStyle='#eafcff';ctx.fillRect(x+13,y+15,4,2);ctx.fillStyle=wing;ctx.fillRect(x+6,y+8+flap,4,2);ctx.fillRect(x+20,y+8+flap,4,2);
}
function drawDataBeetle(e,x,y,w){
  const leg=Math.sin(e.t*9)>0?0:2,shell=shadeHex(w.accent,-20),dark=shadeHex(w.accent,-85),light=shadeHex(w.accent,70);
  ctx.fillStyle='rgba(0,0,0,.3)';ctx.fillRect(x+2,y+21,27,4);
  ctx.fillStyle='#05080d';for(const yy of [8,15,20]){ctx.fillRect(x-1,y+yy+leg,8,3);ctx.fillRect(x+24,y+yy+(2-leg),8,3);}ctx.fillRect(x+5,y+3,20,19);
  ctx.fillStyle=dark;ctx.fillRect(x+6,y+4,18,17);ctx.fillStyle=shell;ctx.fillRect(x+9,y+5,12,15);ctx.fillRect(x+6,y+9,18,9);ctx.fillStyle=light;ctx.fillRect(x+10,y+6,5,3);ctx.fillStyle='#071018';ctx.fillRect(x+14,y+5,2,14);
  ctx.fillStyle='#ff6475';ctx.fillRect(x+8,y+10,3,3);ctx.fillRect(x+20,y+10,3,3);ctx.fillStyle='#ffe4e8';ctx.fillRect(x+9,y+10,1,1);ctx.fillRect(x+21,y+10,1,1);
  ctx.strokeStyle=light;ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(x+9,y+5);ctx.lineTo(x+3,y);ctx.moveTo(x+21,y+5);ctx.lineTo(x+27,y);ctx.stroke();
  ctx.fillStyle='#dffcff';ctx.fillRect(x+9,y+17,3,2);ctx.fillRect(x+18,y+17,3,2);
}
function drawWinterEnemy(e,x,y){
  ctx.save();ctx.translate(x,y);const golem=e.type==='snow_golem',r=(c,x,y,w,h)=>{ctx.fillStyle=c;ctx.fillRect(x,y,w,h);};
  if(golem){
    const step=Math.sin(e.t*8)>0?2:0;
    r('#284d69',7,12,24,27);r('#78b2ce',9,13,20,24);r('#c6e9f5',12,14,14,15);r('#e9f8ff',12,3,14,12);r('#8bb9d6',10,7,18,9);
    r('#253f56',13,9,4,3);r('#253f56',22,9,4,3);r('#ff805b',14,9,2,2);r('#ff805b',23,9,2,2);r('#8bb9d6',15,16,8,3);
    r('#39627e',0,e.windup>0?7:20,10,18);r('#39627e',28,e.windup>0?7:20,10,18);r('#cbefff',1,e.windup>0?5:19,8,11);r('#cbefff',29,e.windup>0?5:19,8,11);r('#e2f3ff',1,e.windup>0?15:29,9,8);r('#e2f3ff',28,e.windup>0?15:29,9,8);
    r('#527b96',8,36,9,12-step);r('#527b96',21,36,9,10+step);r('#bde2f0',5,46-step,13,4);r('#bde2f0',20,44+step,13,4);
    if(e.windup>0){r('#ffd36b',0,-4,38,2);r('#ffe3a6',16,-10,6,5);}
  }else{
    r('#91b7d2',4,20,22,21);r('#dceef7',6,19,18,20);r('#f5fbff',8,20,11,15);r('#a2c4db',7,9,17,15);r('#effaff',9,8,13,14);
    r('#232e3e',8,2,16,8);r('#202839',5,8,22,3);r('#bd3347',8,6,16,2);r('#273342',11,13,3,3);r('#273342',18,13,3,3);r('#ee954b',e.facing>0?17:7,16,6,2);
    r('#bc3445',6,22,20,3);r('#e85a62',20,23,4,8);r('#35475a',13,28,3,3);r('#35475a',13,34,3,3);r('#755039',1,23,7,2);r('#755039',23,23,7,2);
    if(e.shoot<.45){r('#a6d7ec',e.facing>0?23:0,16,7,7);r('#ffffff',e.facing>0?24:1,17,5,5);}
  }
  ctx.restore();
  ctx.font='bold 9px Consolas';ctx.textAlign='center';ctx.fillStyle='#08121dcc';ctx.fillRect(x+e.w/2-(golem?26:22),y-20,golem?52:44,10);ctx.fillStyle='#e6f6ff';ctx.fillText(golem?'GOLEM':'SNOWMAN',x+e.w/2,y-12);
}
function drawEnemies(){
  const w=worldData();for(const e of state.enemies){if(!e.alive||!onScreen(e.x,e.y,e.w,e.h))continue;const x=Math.floor(e.x),y=Math.floor(e.y);if(e.type==='snowman'||e.type==='snow_golem')drawWinterEnemy(e,x,y);else if(e.type==='slime')drawBitSlime(e,x,y,w);else if(e.type==='bat')drawPacketBat(e,x,y,w);else drawDataBeetle(e,x,y,w);drawMobHealth(e,x,y);}
}
function drawConceptProjectile(q){
  const cx=q.x+q.w/2,cy=q.y+q.h/2,t=state.gameTime;
  ctx.save();
  if(PERF.richFx){const glow=ctx.createRadialGradient(cx,cy,1,cx,cy,Math.max(16,q.w*2.2));glow.addColorStop(0,q.color+'cc');glow.addColorStop(1,'#0000');ctx.fillStyle=glow;ctx.fillRect(cx-q.w*2.8,cy-q.h*2.8,q.w*5.6,q.h*5.6);}
  if(q.kind==='binaryPower'){
    const ang=Math.atan2(q.vy,q.vx);ctx.translate(cx,cy);ctx.rotate(ang);ctx.fillStyle=q.color+'55';ctx.fillRect(-24,-4,34,8);ctx.fillStyle='#e8fdff';ctx.fillRect(-10,-2,22,4);ctx.strokeStyle=q.color;ctx.lineWidth=2;ctx.strokeRect(-12,-5,24,10);ctx.fillStyle='#03101a';ctx.fillRect(-8,-4,16,8);ctx.fillStyle=q.color;ctx.font='bold 8px Consolas';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(q.glyph||'01',0,0);
  }else if(q.kind==='xorPower'){
    ctx.translate(cx,cy);ctx.rotate(t*4+cx*.01);ctx.fillStyle='#170b28';ctx.beginPath();ctx.moveTo(0,-9);ctx.lineTo(9,0);ctx.lineTo(0,9);ctx.lineTo(-9,0);ctx.closePath();ctx.fill();ctx.strokeStyle=q.color;ctx.lineWidth=2;ctx.stroke();ctx.rotate(-(t*4+cx*.01));ctx.fillStyle='#f3e7ff';ctx.font='bold 11px Consolas';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText('⊕',0,1);
  }else if(q.kind==='asciiPower'){
    ctx.fillStyle='#241c08';ctx.fillRect(q.x-2,q.y-3,q.w+4,q.h+6);ctx.strokeStyle=q.color;ctx.lineWidth=2;ctx.strokeRect(q.x-1.5,q.y-2.5,q.w+3,q.h+5);ctx.fillStyle=q.color;ctx.fillRect(q.x,q.y,q.w,3);ctx.fillStyle='#fff6c5';ctx.font='bold 10px Consolas';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(q.glyph||'A',cx,cy);ctx.fillStyle='#b88b2f';for(let i=0;i<3;i++)ctx.fillRect(q.x+2+i*4,q.y+q.h-2,2,1);
  }else if(q.kind==='rlePower'){
    ctx.translate(cx,cy);const ang=Math.atan2(q.vy,q.vx);ctx.rotate(ang);ctx.fillStyle='#2a1205';ctx.beginPath();ctx.roundRect(-q.w*.65,-q.h*.42,q.w*1.3,q.h*.84,5);ctx.fill();ctx.strokeStyle=q.color;ctx.lineWidth=3;ctx.stroke();ctx.fillStyle=q.color+'88';ctx.fillRect(-q.w*.55,-2,q.w*1.1,4);ctx.fillStyle='#fff1d1';ctx.font=`bold ${Math.max(8,Math.floor(q.h*.42))}px Consolas`;ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(q.glyph||'3A',0,0);
  }else if(q.kind==='parityPower'){
    ctx.translate(cx,cy);ctx.strokeStyle=q.color;ctx.lineWidth=2;ctx.beginPath();ctx.arc(0,0,7+Math.sin(t*9)*2,0,Math.PI*2);ctx.stroke();ctx.fillStyle='#210b20';ctx.beginPath();ctx.arc(0,0,5,0,Math.PI*2);ctx.fill();ctx.fillStyle='#ffe9fb';ctx.font='bold 7px Consolas';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(q.glyph||'0',0,0);
  }else if(q.kind==='aluPower'){
    ctx.translate(cx,cy);ctx.rotate(t*2.5);ctx.fillStyle='#171207';ctx.fillRect(-7,-7,14,14);ctx.strokeStyle=q.color;ctx.lineWidth=2;ctx.strokeRect(-7.5,-7.5,15,15);for(let i=-5;i<=5;i+=5){ctx.fillStyle=q.color;ctx.fillRect(-10,i-1,3,2);ctx.fillRect(7,i-1,3,2);ctx.fillRect(i-1,-10,2,3);ctx.fillRect(i-1,7,2,3);}ctx.rotate(-t*2.5);ctx.fillStyle='#fff6c8';ctx.font='bold 8px Consolas';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(q.glyph||'+',0,0);
  }else if(q.kind==='controlPower'){
    ctx.translate(cx,cy);ctx.rotate(Math.atan2(q.vy,q.vx));ctx.fillStyle=q.color+'55';ctx.fillRect(-22,-5,28,10);ctx.fillStyle='#071427';ctx.beginPath();ctx.moveTo(-9,-7);ctx.lineTo(9,-7);ctx.lineTo(15,0);ctx.lineTo(9,7);ctx.lineTo(-9,7);ctx.closePath();ctx.fill();ctx.strokeStyle=q.color;ctx.lineWidth=2;ctx.stroke();ctx.fillStyle='#e8f5ff';ctx.font='bold 7px Consolas';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText('CU',1,0);
  }else if(q.kind==='busPower'){
    ctx.translate(cx,cy);ctx.rotate(Math.atan2(q.vy,q.vx));ctx.fillStyle='#041b19';ctx.fillRect(-12,-7,24,14);ctx.strokeStyle=q.color;ctx.lineWidth=2;ctx.strokeRect(-12.5,-7.5,25,15);for(let i=-4;i<=4;i+=4){ctx.fillStyle=i===0?'#eafffb':q.color;ctx.fillRect(-10,i-1,15,2);ctx.fillRect(7,i-2,3,4);}ctx.fillStyle='#04110f';ctx.fillRect(-9,-6,7,12);ctx.fillStyle='#eafffb';ctx.font='bold 7px Consolas';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(q.glyph||'D',-5,0);
  }else if(q.kind==='shiftPower'){
    ctx.translate(cx,cy);ctx.rotate(Math.atan2(q.vy,q.vx));ctx.fillStyle=q.color+'44';ctx.fillRect(-28,-5,34,10);ctx.strokeStyle=q.color;ctx.lineWidth=3;for(const off of [-5,4]){ctx.beginPath();ctx.moveTo(off-5,-7);ctx.lineTo(off+3,0);ctx.lineTo(off-5,7);ctx.stroke();}ctx.fillStyle='#eef7ff';ctx.beginPath();ctx.moveTo(10,-7);ctx.lineTo(18,0);ctx.lineTo(10,7);ctx.closePath();ctx.fill();
  }else if(q.kind==='ioPower'){
    ctx.translate(cx,cy);ctx.rotate(Math.atan2(q.vy,q.vx));ctx.fillStyle='#241007';ctx.fillRect(-11,-8,22,16);ctx.strokeStyle=q.color;ctx.lineWidth=2;ctx.strokeRect(-11.5,-8.5,23,17);ctx.fillStyle=q.color;ctx.fillRect(-9,-6,4,12);ctx.fillRect(5,-6,4,12);ctx.fillStyle='#fff1e6';ctx.font='bold 7px Consolas';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(q.glyph||'LD',0,0);ctx.strokeStyle='#fff1e6';ctx.lineWidth=1;ctx.beginPath();ctx.moveTo(-16,0);ctx.lineTo(-11,0);ctx.moveTo(11,0);ctx.lineTo(16,0);ctx.stroke();
  }else if(q.kind==='loopPower'){
    ctx.translate(cx,cy);ctx.rotate(t*3);ctx.strokeStyle=q.color;ctx.lineWidth=3;ctx.beginPath();ctx.arc(0,0,8,-Math.PI*.2,Math.PI*1.45);ctx.stroke();ctx.fillStyle=q.color;ctx.beginPath();ctx.moveTo(-8,-5);ctx.lineTo(-11,-10);ctx.lineTo(-4,-9);ctx.closePath();ctx.fill();ctx.rotate(-t*3);ctx.fillStyle='#2a0719';ctx.fillRect(-4,-4,8,8);ctx.fillStyle='#ffe8f2';ctx.font='bold 7px Consolas';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText('W',0,0);
  }else if(q.kind==='functionPower'){
    ctx.translate(cx,cy);ctx.rotate(Math.atan2(q.vy,q.vx));ctx.fillStyle='#101b06';ctx.fillRect(-12,-8,24,16);ctx.strokeStyle=q.color;ctx.lineWidth=2;ctx.strokeRect(-12.5,-8.5,25,17);ctx.fillStyle=shadeHex(q.color,-55);ctx.fillRect(-9,-5,18,10);ctx.fillStyle='#f2ffe6';ctx.font='bold 8px Consolas';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText('f()',0,0);ctx.fillStyle=q.color;ctx.fillRect(-14,-3,3,6);ctx.fillRect(11,-3,3,6);
  }else{
    ctx.fillStyle='#07101d';ctx.fillRect(q.x,q.y,q.w,q.h);ctx.strokeStyle=q.color;ctx.lineWidth=2;ctx.strokeRect(q.x+.5,q.y+.5,q.w-1,q.h-1);ctx.fillStyle=q.color;ctx.font=`bold ${Math.max(8,Math.floor(q.h*.58))}px Consolas`;ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(q.glyph||'01',cx,cy+1);
  }
  ctx.restore();
}
function drawWeaponProjectile(q){
  const cx=q.x+q.w/2,cy=q.y+q.h/2,angle=Math.atan2(q.vy,q.vx);ctx.save();ctx.translate(cx,cy);ctx.rotate(angle);
  if(q.weaponId==='pulse_wand'){
    ctx.rotate(state.gameTime*5);ctx.fillStyle='#071722';ctx.beginPath();ctx.moveTo(0,-7);ctx.lineTo(7,0);ctx.lineTo(0,7);ctx.lineTo(-7,0);ctx.closePath();ctx.fill();ctx.strokeStyle=q.color;ctx.lineWidth=2;ctx.stroke();ctx.fillStyle='#effcff';ctx.fillRect(-2,-2,4,4);
  }else if(q.weaponId==='index_bow'){
    ctx.fillStyle=q.color;ctx.fillRect(-13,-2,24,4);ctx.fillStyle='#eef8ff';ctx.fillRect(8,-4,4,8);ctx.fillStyle=q.color+'66';ctx.fillRect(-21,-1,9,2);
  }else if(q.weaponId==='extend_launcher'){
    ctx.fillStyle='#241406';ctx.fillRect(-9,-6,18,12);ctx.strokeStyle=q.color;ctx.lineWidth=2;ctx.strokeRect(-9,-6,18,12);ctx.fillStyle=q.color;for(const yy of [-4,0,4])ctx.fillRect(-6,yy-1,12,2);
  }else if(q.weaponId==='sort_disc'){
    ctx.rotate(state.gameTime*10);ctx.fillStyle='#241f05';ctx.beginPath();ctx.arc(0,0,8,0,Math.PI*2);ctx.fill();ctx.strokeStyle=q.color;ctx.lineWidth=3;ctx.stroke();ctx.fillStyle='#fff8c8';ctx.fillRect(-2,-6,4,12);ctx.fillRect(-6,-2,12,4);
  }else if(q.weaponId==='nand_blaster'){
    ctx.fillStyle=q.color+'55';ctx.fillRect(-18,-5,26,10);pixelRect(ctx,-8,-5,16,10,shadeHex(q.color,-55),'#130905',1);ctx.fillStyle='#fff1c9';ctx.font='bold 5px Consolas';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText('NAND',0,0);ctx.fillStyle='#fff';ctx.fillRect(8,-2,6,4);
  }else{
    ctx.fillStyle=q.color+'55';ctx.fillRect(-20,-4,28,8);pixelRect(ctx,-7,-4,17,8,shadeHex(q.color,-65),'#03100b',1);ctx.fillStyle=q.color;ctx.fillRect(-4,-2,14,4);ctx.fillStyle='#effff7';ctx.fillRect(5,-1,8,2);
  }
  ctx.restore();
}
function drawProjectiles(){for(const q of state.projectiles){
  if(!onScreen(q.x,q.y,q.w,q.h))continue;
  if(q.power){drawConceptProjectile(q);}
  else if(q.friendly&&q.weaponId){drawWeaponProjectile(q);}
  else if(q.kind==='snowball'||q.skin==='snowball'){ctx.fillStyle='#9ec6df';ctx.beginPath();ctx.arc(q.x+q.w/2,q.y+q.h/2,q.w/2,0,Math.PI*2);ctx.fill();ctx.fillStyle='#f5fdff';ctx.beginPath();ctx.arc(q.x+q.w*.42,q.y+q.h*.42,q.w*.35,0,Math.PI*2);ctx.fill();}
  else if(q.skin==='gift'){ctx.fillStyle='#bb2c49';ctx.fillRect(q.x,q.y,q.w,q.h);ctx.fillStyle='#ffdf86';ctx.fillRect(q.x+q.w*.4,q.y,q.w*.2,q.h);ctx.fillRect(q.x,q.y+q.h*.36,q.w,q.h*.2);}
  else if(q.skin==='candyCane'||q.skin==='iceClaw'){ctx.save();ctx.translate(q.x+q.w/2,q.y+q.h/2);ctx.rotate(Math.atan2(q.vy,q.vx)+Math.PI/2);ctx.fillStyle='#f3fcff';ctx.fillRect(-3,-q.h/2,6,q.h);ctx.fillStyle=q.skin==='candyCane'?'#d13c4c':'#87cbe8';for(let yy=-q.h/2;yy<q.h/2;yy+=5)ctx.fillRect(-3,yy,6,2);if(q.skin==='candyCane')ctx.fillRect(-6,-q.h/2,5,4);ctx.restore();}
  else if(q.kind==='shockwave'){ctx.fillStyle='#7c321c';ctx.fillRect(q.x,q.y+5,q.w,5);ctx.fillStyle=q.color;ctx.fillRect(q.x+3,q.y+2,q.w-6,6);ctx.fillStyle='#fff3a0';ctx.fillRect(q.x+8,q.y,q.w-16,4);}
  else if(q.kind==='cacheMine'){const pulse=.55+.45*Math.sin(state.gameTime*9+q.x*.01);ctx.fillStyle='#1b0c2a';ctx.fillRect(q.x,q.y,q.w,q.h);ctx.strokeStyle=q.color;ctx.lineWidth=2;ctx.strokeRect(q.x+.5,q.y+.5,q.w-1,q.h-1);ctx.globalAlpha=.45+.45*pulse;ctx.fillStyle='#ff83ec';ctx.fillRect(q.x+7,q.y+5,10,10);ctx.globalAlpha=1;}
  else if(q.kind==='dataBlock'){ctx.fillStyle='#0b2a20';ctx.fillRect(q.x,q.y,q.w,q.h);ctx.strokeStyle=q.color;ctx.lineWidth=2;ctx.strokeRect(q.x+.5,q.y+.5,q.w-1,q.h-1);ctx.fillStyle='#d8fff0';ctx.font='bold 8px Consolas';ctx.textAlign='center';ctx.fillText((Math.floor(q.x/10)%2)?'01':'10',q.x+q.w/2,q.y+13);}
  else if(q.kind==='heavyBlock'){ctx.fillStyle='#472713';ctx.fillRect(q.x,q.y,q.w,q.h);ctx.fillStyle=q.color;ctx.fillRect(q.x+3,q.y+3,q.w-6,q.h-6);ctx.fillStyle='#fff1a8';ctx.fillRect(q.x+6,q.y+6,4,4);}
  else if(q.kind==='timeBlade'||q.kind==='lockedBlade'){ctx.save();ctx.translate(q.x+q.w/2,q.y+q.h/2);ctx.rotate(Math.atan2(q.vy,q.vx)+Math.PI/2);ctx.fillStyle='#e6eef9';ctx.fillRect(-2,-9,4,14);ctx.fillStyle=q.color;ctx.fillRect(-3,4,6,4);ctx.fillStyle='#fff';ctx.fillRect(-1,-10,2,4);ctx.restore();}
  else if(q.kind==='crushShard'){ctx.save();ctx.translate(q.x+q.w/2,q.y+q.h/2);ctx.rotate(state.gameTime*5);ctx.fillStyle='#5d3d10';ctx.fillRect(-6,-6,12,12);ctx.strokeStyle=q.color;ctx.lineWidth=2;ctx.strokeRect(-5,-5,10,10);ctx.restore();}
  else if(q.kind==='afterimageBolt'){ctx.save();ctx.translate(q.x+q.w/2,q.y+q.h/2);ctx.rotate(Math.atan2(q.vy,q.vx));ctx.fillStyle=q.color;ctx.fillRect(-8,-2,16,4);ctx.fillStyle='#ffffff';ctx.fillRect(4,-1,5,2);ctx.restore();}
  else if(q.kind==='chronoBolt'){ctx.save();ctx.translate(q.x+q.w/2,q.y+q.h/2);ctx.rotate(state.gameTime*4);ctx.fillStyle=q.color;ctx.fillRect(-5,-2,10,4);ctx.fillStyle='#dff0ff';ctx.fillRect(-2,-5,4,10);ctx.restore();}
  else if(q.kind==='xorBolt'){ctx.fillStyle='#102b40';ctx.fillRect(q.x,q.y,q.w,q.h);ctx.strokeStyle=q.color;ctx.strokeRect(q.x+.5,q.y+.5,q.w-1,q.h-1);ctx.fillStyle='#e7fbff';ctx.fillRect(q.x+3,q.y+3,4,4);}
  else{ctx.fillStyle=q.color;ctx.fillRect(q.x,q.y,q.w,q.h);ctx.fillStyle='#fff9';ctx.fillRect(q.x+3,q.y+2,3,3);}
}}
function drawBossTelegraph(b,x,y,w){
  ctx.save();ctx.font='bold 12px Consolas';ctx.textAlign='center';
  if(b.action==='telegraph-xor'){
    ctx.strokeStyle='#65e7ff';ctx.lineWidth=3;ctx.setLineDash([8,6]);ctx.strokeRect(x-16,y-10,b.w+32,b.h+20);ctx.setLineDash([]);ctx.fillStyle='#dffcff';ctx.fillText('XOR BLINK — WATCH BOTH SIDES!',x+b.w/2,y-24);
  }else if(b.action==='telegraph-slam'){
    const gy=arenaGroundAtX(x+b.w/2);ctx.fillStyle='#ffad5555';ctx.fillRect((TERMINAL_COL+3)*TILE,gy-9,(PORTAL_COL-TERMINAL_COL-6)*TILE,9);ctx.fillStyle='#ffe4a8';ctx.fillText(state.level===3?'WOLF SLAM — GET AIRBORNE!':'NAND SLAM — GET AIRBORNE!',x+b.w/2,y-24);
  }else if(b.action==='telegraph-mines'){
    ctx.strokeStyle='#ff83ec';ctx.lineWidth=3;for(const m of (b.specialData||[])){ctx.strokeRect(m.x-14,m.y-12,28,24);}ctx.fillStyle='#ffd4fb';ctx.fillText('CACHE MINES — KEEP MOVING!',x+b.w/2,y-24);
  }else if(b.action==='telegraph-rain'){
    ctx.fillStyle='rgba(125,255,174,.18)';ctx.strokeStyle='#7dffae';ctx.lineWidth=2;for(const m of (b.specialData||[])){ctx.fillRect(m.x-14,m.ground-280,28,280);ctx.strokeRect(m.x-14,m.ground-280,28,280);}ctx.fillStyle='#d8fff0';ctx.fillText('DATA RAIN — USE COVER!',x+b.w/2,y-24);
  }else if(b.action==='telegraph-chrono'){
    ctx.save();ctx.translate(x+b.w/2,y+b.h/2);ctx.strokeStyle='#ff8fd8';ctx.lineWidth=2;for(let i=0;i<8;i++){const a=state.gameTime*1.2+i*Math.PI/4;ctx.beginPath();ctx.moveTo(Math.cos(a)*18,Math.sin(a)*18);ctx.lineTo(Math.cos(a)*60,Math.sin(a)*60);ctx.stroke();}ctx.restore();ctx.fillStyle='#ffe0f4';ctx.fillText('SNOWBALL BURST — FIND THE GAP!',x+b.w/2,y-24);
  }else if(b.action==='telegraph-blades'){
    ctx.strokeStyle='#f6cd58';ctx.lineWidth=2;for(let i=-3;i<=3;i++){ctx.beginPath();ctx.moveTo(x+b.w/2,y+22);ctx.lineTo(x+b.w/2+i*22,y-64);ctx.stroke();}ctx.fillStyle='#fff0b8';ctx.fillText('CANDY CANE VOLLEY — DASH!',x+b.w/2,y-24);
  }else if(b.action==='telegraph-lock'){
    const d=b.specialData||{x:player.x,y:player.y},cx=d.x+player.w/2,cy=d.y+player.h/2;ctx.strokeStyle='#8db8ff';ctx.lineWidth=3;ctx.beginPath();ctx.arc(cx,cy,60+Math.sin(state.gameTime*8)*8,0,Math.PI*2);ctx.stroke();ctx.fillStyle='#dbe9ff';ctx.fillText('GIFT TRAP — MOVE OUT!',cx,cy-72);
  }else if(b.action==='telegraph-crush'){
    const d=b.specialData||{x:player.x},tx=d.x,ground=arenaGroundAtX(tx);ctx.fillStyle='rgba(246,205,88,.20)';ctx.fillRect(tx-28,ground-250,56,250);ctx.strokeStyle='#f6cd58';ctx.lineWidth=2;ctx.strokeRect(tx-28,ground-250,56,250);ctx.fillStyle='#fff0b8';ctx.fillText('ROOFTOP SLAM — MOVE!',tx,ground-262);
  }else if(b.action==='telegraph-afterimage'){
    const bounds=arenaBounds();ctx.strokeStyle='#ff8fd8';ctx.lineWidth=3;ctx.setLineDash([10,7]);ctx.beginPath();ctx.moveTo(bounds.left+18,y+18);ctx.lineTo(bounds.right-18,y+18);ctx.stroke();ctx.setLineDash([]);ctx.fillStyle='#ffe0f4';ctx.fillText(state.level===3?'SPECTRAL POUNCE — KEEP MOVING!':'SLEIGH RUSH — KEEP MOVING!',x+b.w/2,y-24);
  }
  ctx.restore();
}
function drawBossAura(b,x,y,w){
  const pulse=.5+.5*Math.sin(state.gameTime*5),charging=b.action.startsWith('telegraph')||b.action==='charge'||b.action==='slam-fall';
  ctx.fillStyle='rgba(0,0,0,.34)';ctx.fillRect(x+9,y+b.h-6,b.w-18,6);
  if(PERF.richFx){const g=ctx.createRadialGradient(x+31,y+31,5,x+31,y+31,charging?52:43);g.addColorStop(0,w.accent2+(charging?'88':'55'));g.addColorStop(1,'#0000');ctx.fillStyle=g;ctx.fillRect(x-24,y-24,110,110);}
  ctx.globalAlpha=.38+.28*pulse;ctx.strokeStyle=charging?'#fff0b8':w.accent;ctx.lineWidth=2;ctx.strokeRect(x+4,y+4,b.w-8,b.h-8);ctx.globalAlpha=1;
}
function drawBossLabel(b,x,y,color){
  ctx.font='bold 10px Consolas';ctx.textAlign='center';ctx.fillStyle='#05080dcc';const label=worldData().boss,tw=ctx.measureText(label).width+10;ctx.fillRect(x+b.w/2-tw/2,y-18,tw,13);ctx.fillStyle=color;ctx.fillText(label,x+b.w/2,y-8);
  if(b.phase){ctx.fillStyle='#ff5d80';ctx.fillRect(x+23,y-23,16,3);}
}
function drawControlSpecter(x,y,b,w){
  const float=Math.round(Math.sin(state.gameTime*4)*2),yy=y+float,core=b.action==='charge'?'#fff3a8':w.accent;
  ctx.fillStyle='#0a0d18';ctx.beginPath();ctx.moveTo(x+12,yy+18);ctx.lineTo(x+50,yy+18);ctx.lineTo(x+55,yy+49);ctx.lineTo(x+44,yy+57);ctx.lineTo(x+37,yy+50);ctx.lineTo(x+30,yy+59);ctx.lineTo(x+22,yy+50);ctx.lineTo(x+12,yy+56);ctx.lineTo(x+7,yy+34);ctx.closePath();ctx.fill();
  ctx.fillStyle='#263052';ctx.fillRect(x+12,yy+19,38,31);ctx.fillStyle='#394b78';ctx.fillRect(x+17,yy+23,28,24);ctx.fillStyle='#08111e';ctx.fillRect(x+22,yy+27,18,15);ctx.strokeStyle=core;ctx.lineWidth=3;ctx.strokeRect(x+22.5,yy+27.5,17,14);ctx.fillStyle=core;ctx.fillRect(x+28,yy+32,6,6);ctx.fillStyle='#fff';ctx.fillRect(x+30,yy+33,2,2);
  ctx.fillStyle=w.accent2;ctx.fillRect(x+4,yy+26,9,7);ctx.fillRect(x+49,yy+26,9,7);ctx.fillRect(x+1,yy+30,6,4);ctx.fillRect(x+55,yy+30,6,4);
  ctx.strokeStyle=w.accent;ctx.lineWidth=2;for(const dx of [17,25,37,45]){ctx.beginPath();ctx.moveTo(x+dx,yy+19);ctx.lineTo(x+dx+(dx<31?-4:4),yy+8);ctx.stroke();ctx.fillStyle=core;ctx.fillRect(x+dx+(dx<31?-6:2),yy+5,4,4);}
  ctx.fillStyle='#c8f8ff';ctx.font='bold 7px Consolas';ctx.textAlign='center';ctx.fillText('CU',x+31,yy+46);
}
function drawOpcodeColossus(x,y,b,w){
  const hot=b.action==='charge'||b.action==='telegraph-slam',lava=hot?'#fff09b':w.accent;
  ctx.fillStyle='#120b09';ctx.fillRect(x+4,y+17,54,35);ctx.fillRect(x+9,y+8,17,15);ctx.fillRect(x+36,y+8,17,15);ctx.fillRect(x+1,y+32,12,21);ctx.fillRect(x+49,y+32,12,21);
  ctx.fillStyle='#4a2922';ctx.fillRect(x+8,y+20,46,31);ctx.fillStyle='#6f3826';ctx.fillRect(x+14,y+13,34,34);ctx.fillStyle='#261311';ctx.fillRect(x+20,y+17,22,15);ctx.fillStyle=lava;ctx.fillRect(x+24,y+21,14,7);ctx.fillStyle='#fff8cc';ctx.fillRect(x+27,y+22,8,3);
  ctx.fillStyle=w.accent2;ctx.fillRect(x+9,y+34,9,13);ctx.fillRect(x+44,y+34,9,13);ctx.fillStyle=lava;ctx.fillRect(x+3,y+47,14,9);ctx.fillRect(x+45,y+47,14,9);
  ctx.fillStyle='#130c09';ctx.fillRect(x+18,y+35,26,15);ctx.strokeStyle=lava;ctx.lineWidth=2;ctx.strokeRect(x+18.5,y+35.5,25,14);ctx.fillStyle='#ffe5a3';ctx.font='bold 8px Consolas';ctx.textAlign='center';ctx.fillText('OP',x+31,y+46);
  ctx.fillStyle=hot?'#fff4aa':'#ffad55';ctx.fillRect(x+12,y+5,6,10);ctx.fillRect(x+44,y+5,6,10);ctx.fillStyle='#2b1611';ctx.fillRect(x+13,y+3,4,5);ctx.fillRect(x+45,y+3,4,5);
}
function drawCycleWarden(x,y,b,w){
  const spin=state.gameTime*2.2,core=b.action==='charge'?'#fff':w.accent2;
  ctx.save();ctx.translate(x+31,y+31);ctx.strokeStyle='#0a0911';ctx.lineWidth=9;ctx.beginPath();ctx.arc(0,0,23,0,Math.PI*2);ctx.stroke();ctx.strokeStyle='#5b4773';ctx.lineWidth=6;ctx.beginPath();ctx.arc(0,0,22,0,Math.PI*2);ctx.stroke();for(let i=0;i<8;i++){const a=spin+i*Math.PI/4,cx=Math.cos(a)*27,cy=Math.sin(a)*27;ctx.fillStyle=i%2?w.accent:w.accent2;ctx.fillRect(Math.round(cx)-3,Math.round(cy)-3,6,6);}ctx.fillStyle='#161225';ctx.beginPath();ctx.arc(0,0,16,0,Math.PI*2);ctx.fill();ctx.strokeStyle=core;ctx.lineWidth=3;ctx.beginPath();ctx.arc(0,0,13,0,Math.PI*2);ctx.stroke();ctx.rotate(-spin*.35);ctx.strokeStyle='#f1e8ff';ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(0,0);ctx.lineTo(0,-10);ctx.moveTo(0,0);ctx.lineTo(8,4);ctx.stroke();ctx.fillStyle=core;ctx.fillRect(-3,-3,6,6);ctx.restore();
  ctx.fillStyle='#2c2440';ctx.fillRect(x+2,y+27,9,18);ctx.fillRect(x+51,y+27,9,18);ctx.fillStyle=w.accent2;ctx.fillRect(x+4,y+30,5,10);ctx.fillRect(x+53,y+30,5,10);
}
function drawSignalTitan(x,y,b,w){
  const pulse=.5+.5*Math.sin(state.gameTime*7),core=b.action==='charge'?'#fff7bb':w.accent;
  ctx.fillStyle='#07110f';ctx.fillRect(x+9,y+16,44,40);ctx.fillRect(x+3,y+25,12,24);ctx.fillRect(x+47,y+25,12,24);ctx.fillStyle='#173b35';ctx.fillRect(x+13,y+18,36,36);ctx.fillStyle='#245a4e';ctx.fillRect(x+18,y+22,26,27);
  ctx.fillStyle='#071613';ctx.fillRect(x+23,y+27,16,15);ctx.strokeStyle=core;ctx.lineWidth=2;ctx.strokeRect(x+23.5,y+27.5,15,14);ctx.fillStyle=core;ctx.fillRect(x+28,y+32,6,5);ctx.globalAlpha=.45+.5*pulse;ctx.fillStyle='#e9fff5';ctx.fillRect(x+30,y+31,2,7);ctx.globalAlpha=1;
  ctx.fillStyle=w.accent2;for(let i=0;i<3;i++){ctx.fillRect(x+4,y+28+i*7,8,3);ctx.fillRect(x+50,y+28+i*7,8,3);}ctx.fillStyle='#7dffae';ctx.fillRect(x+18,y+47,7,7);ctx.fillRect(x+37,y+47,7,7);
  ctx.strokeStyle=core;ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(x+31,y+18);ctx.lineTo(x+31,y+5);ctx.moveTo(x+25,y+19);ctx.lineTo(x+18,y+9);ctx.moveTo(x+37,y+19);ctx.lineTo(x+44,y+9);ctx.stroke();ctx.fillStyle=core;ctx.fillRect(x+28,y+1,6,6);ctx.fillRect(x+15,y+6,5,5);ctx.fillRect(x+42,y+6,5,5);
}
function drawWinterBoss(x,y,b,wolf){
  ctx.save();ctx.translate(x,y);ctx.scale(b.w/64,b.h/76);
  const r=(c,x,y,w,h)=>{ctx.fillStyle=c;ctx.fillRect(x,y,w,h);};
  const active=b.action.startsWith('telegraph')||b.action==='slam-fall'||b.action==='crush-fall',step=Math.abs(b.vx)>.3?(Math.sin(b.t*9)>0?2:0):0;
  if(wolf){
    // broad shoulders, pointed ears, icy claws and wolf muzzle
    r('#151d2b',9,24,46,35);r('#151d2b',4,27,16,32);r('#151d2b',44,27,16,32);
    r('#52657d',11,24,42,31);r('#798da4',14,23,36,11);r('#384759',8,30,10,23);r('#384759',46,30,10,23);
    r('#93a9bb',21,32,22,21);r('#c6d7dc',25,34,14,12);r('#52657d',19,50,26,10);
    r('#293646',13,53,16,19-step);r('#293646',35,53,16,17+step);r('#151d2b',9,69-step,22,5);r('#151d2b',34,67+step,22,5);
    r('#202b3c',4,51,13,11);r('#202b3c',47,51,13,11);for(const i of [0,4,8]){r('#e2f8ff',5+i,59,2,5);r('#e2f8ff',48+i,59,2,5);}
    r('#202b3c',17,6,10,18);r('#202b3c',37,6,10,18);r('#96a8b8',19,10,5,10);r('#96a8b8',40,10,5,10);
    r('#354558',17,16,30,17);r('#8195aa',19,15,26,13);r('#a8b9c7',22,25,20,9);r('#c6d7dc',25,29,14,7);r('#151d2b',28,26,8,4);r('#1a2130',24,32,16,3);
    r(active?'#ff664f':'#75eaff',22,21,6,3);r(active?'#ff664f':'#75eaff',36,21,6,3);r('#fff6d4',25,33,2,3);r('#fff6d4',37,33,2,3);
  }else{
    // Santa's red coat, white fur, belt, boots, beard and gift sack.
    r('#34242b',9,35,46,25);r('#733d34',46,20,16,34);r('#a76b4a',47,23,12,28);r('#e5b86b',48,22,9,3);
    r('#201d29',14,58,15,14-step);r('#201d29',35,58,15,12+step);r('#141620',11,69-step,20,5);r('#141620',33,67+step,20,5);
    r('#941f34',12,31,40,30);r('#dc3348',15,31,34,25);r('#f04d58',19,35,9,14);r('#941f34',4,32,14,22);r('#c92c42',46,32,14,22);
    r('#fff2e0',5,48,12,5);r('#fff2e0',47,48,12,5);r('#412633',6,53,10,7);r('#412633',48,53,10,7);r('#f9f2e7',14,56,36,5);r('#f9f2e7',30,36,5,20);
    r('#29212a',12,48,40,6);r('#efbd53',27,47,11,8);r('#352a2c',30,49,5,4);
    r('#e8b08e',20,15,24,18);r('#fff6e7',16,23,32,8);r('#e9e7e7',20,29,24,10);r('#fff6e7',24,35,16,6);r('#f4d3b8',29,22,6,5);
    r('#583037',23,20,3,3);r('#583037',38,20,3,3);r('#f9f2e7',23,18,6,2);r('#f9f2e7',35,18,6,2);r('#b83745',29,29,6,2);
    r('#a91e34',19,7,25,10);r('#dd354a',22,3,18,11);r('#d12c41',36,2,12,7);r('#fff7eb',17,13,30,5);r('#fff7eb',45,5,7,7);
    if(active){r('#f6d06b',53,25,3,3);r('#fff7eb',8,25,3,3);}
  }
  ctx.restore();
}
function drawBoss(){
  const b=state.boss;if(!b||!b.active||b.dead)return;const x=Math.floor(b.x),y=Math.floor(b.y),w=worldData();drawBossTelegraph(b,x,y,w);drawBossAura(b,x,y,w);
  if(state.level===0)drawControlSpecter(x,y,b,w);else if(state.level===1)drawOpcodeColossus(x,y,b,w);else if(state.level===2)drawCycleWarden(x,y,b,w);else if(state.level===3)drawWinterBoss(x,y,b,true);else drawWinterBoss(x,y,b,false);
  drawBossLabel(b,x,y,state.level===4?'#ffe9b0':w.accent2);
}
function drawFinalBossSprite(x,y,b,w){
  const charging=b.action.startsWith('telegraph')||b.action==='slam-fall';
  const cape=charging?'#4e1f25':'#352044';
  const gold='#f6cd58', blonde='#f5d94a', hairShadow='#c4a22d', skin='#e3b187', green='#66c765', greenDark='#2f8d43', black='#151519', magenta='#ff80c4';
  ctx.save();
  // animated royal data-cape silhouette
  const capeWave=Math.sin(state.gameTime*5)>0?2:0;
  ctx.fillStyle='#120d1c';ctx.beginPath();ctx.moveTo(x+14,y+16);ctx.lineTo(x+2,y+24+capeWave);ctx.lineTo(x+10,y+48);ctx.lineTo(x+24,y+37);ctx.closePath();ctx.fill();ctx.beginPath();ctx.moveTo(x+48,y+16);ctx.lineTo(x+60,y+24+(2-capeWave));ctx.lineTo(x+52,y+48);ctx.lineTo(x+38,y+37);ctx.closePath();ctx.fill();
  ctx.strokeStyle=magenta;ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(x+6,y+27+capeWave);ctx.lineTo(x+18,y+34);ctx.moveTo(x+56,y+27+(2-capeWave));ctx.lineTo(x+44,y+34);ctx.stroke();
  // shadow
  ctx.fillStyle='rgba(0,0,0,.35)';ctx.fillRect(x+14,y+56,36,6);
  // boots
  ctx.fillStyle=gold;ctx.fillRect(x+16,y+48,9,11);ctx.fillRect(x+37,y+48,9,11);
  ctx.fillStyle=black;ctx.fillRect(x+18,y+56,7,3);ctx.fillRect(x+37,y+56,7,3);
  // legs and pants
  ctx.fillStyle=green;ctx.fillRect(x+18,y+35,10,15);ctx.fillRect(x+34,y+35,10,15);
  ctx.fillStyle=gold;ctx.fillRect(x+17,y+41,12,4);ctx.fillRect(x+33,y+41,12,4);
  ctx.fillStyle=greenDark;ctx.fillRect(x+20,y+37,6,10);ctx.fillRect(x+36,y+37,6,10);
  // belt / waist
  ctx.fillStyle=gold;ctx.fillRect(x+23,y+30,16,5);ctx.fillStyle=magenta;ctx.fillRect(x+29,y+31,4,3);
  // cape / aura panel
  ctx.fillStyle=cape;ctx.fillRect(x+10,y+14,42,24);
  ctx.fillStyle=charging?'rgba(255,143,216,.22)':'rgba(141,184,255,.18)';ctx.fillRect(x+8,y+12,46,28);
  // torso
  ctx.fillStyle=black;ctx.fillRect(x+22,y+16,18,16);ctx.fillRect(x+25,y+12,12,4);
  ctx.fillStyle=gold;ctx.fillRect(x+22,y+16,3,16);ctx.fillRect(x+37,y+16,3,16);
  // arms
  ctx.fillStyle=skin;ctx.fillRect(x+12,y+19,10,14);ctx.fillRect(x+40,y+19,10,14);
  ctx.fillStyle=gold;ctx.fillRect(x+12,y+31,10,4);ctx.fillRect(x+40,y+31,10,4);
  ctx.fillStyle=skin;ctx.fillRect(x+11,y+33,6,10);ctx.fillRect(x+45,y+33,6,10);
  // neck/head
  ctx.fillStyle=skin;ctx.fillRect(x+27,y+10,8,5);ctx.fillRect(x+22,y+4,18,14);
  // hair
  ctx.fillStyle=blonde;ctx.fillRect(x+20,y+2,22,7);ctx.fillRect(x+18,y+6,7,8);ctx.fillRect(x+37,y+6,7,8);ctx.fillRect(x+24,y+0,4,4);ctx.fillRect(x+32,y+0,4,4);
  ctx.fillStyle=gold;ctx.fillRect(x+22,y-3,4,5);ctx.fillRect(x+29,y-6,4,7);ctx.fillRect(x+36,y-3,4,5);ctx.fillStyle=magenta;ctx.fillRect(x+30,y-4,2,2);
  ctx.fillStyle=hairShadow;ctx.fillRect(x+20,y+8,22,2);ctx.fillRect(x+21,y+10,2,4);ctx.fillRect(x+39,y+10,2,4);
  // face details
  ctx.fillStyle=black;ctx.fillRect(x+26,y+9,3,3);ctx.fillRect(x+33,y+9,3,3);
  ctx.fillStyle=magenta;ctx.fillRect(x+27,y+10,1,1);ctx.fillRect(x+34,y+10,1,1);ctx.fillRect(x+29,y+13,4,1);
  // shoulder pads / ornamental accents
  ctx.fillStyle=gold;ctx.fillRect(x+20,y+16,4,5);ctx.fillRect(x+38,y+16,4,5);
  ctx.fillStyle=green;ctx.fillRect(x+21,y+21,3,4);ctx.fillRect(x+38,y+21,3,4);
  // idle aura particles
  if(charging){
    ctx.fillStyle='rgba(255,128,196,.5)';ctx.fillRect(x+4,y+14,4,4);ctx.fillRect(x+52,y+18,4,4);ctx.fillRect(x+7,y+30,3,3);ctx.fillRect(x+50,y+34,3,3);
  }
  // floating parity blades visually connect the boss to its reward weapon
  ctx.fillStyle=magenta;ctx.fillRect(x+2,y+9,3,14);ctx.fillRect(x+57,y+9,3,14);ctx.fillStyle='#fff3ff';ctx.fillRect(x+3,y+6,1,15);ctx.fillRect(x+58,y+6,1,15);ctx.fillStyle=gold;ctx.fillRect(x,y+21,7,3);ctx.fillRect(x+55,y+21,7,3);
  ctx.restore();
}
function drawParticles(){for(const p of state.particles){if(!onScreen(p.x,p.y,p.size,p.size,24))continue;ctx.globalAlpha=clamp(p.life,0,1);ctx.fillStyle=p.color;ctx.fillRect(p.x,p.y,p.size,p.size);}ctx.globalAlpha=1;}
function drawCrosshair(){
  if(!state.started||state.paused||state.selected===1)return;const m=mouseWorld();const c=Math.floor(m.x/TILE),r=Math.floor(m.y/TILE);if(!withinReach(c*TILE+16,r*TILE+16))return;ctx.save();ctx.translate(-state.camera.x,-state.camera.y);ctx.strokeStyle=state.selected===2?'#ff9a4b':currentWeapon().color;ctx.lineWidth=2;ctx.strokeRect(c*TILE+2,r*TILE+2,TILE-4,TILE-4);ctx.restore();
}

/* ------------------------ HUD / Hotbar ---------------------- */
function updateAcademicHud(){
  if(!UI.hudAcademicPoints)return;
  domWrites.text(UI.hudAcademicPoints,`${state.academicPoints}/${ACADEMIC_SCORING.maximumPoints}`);
  domWrites.toggle(UI.hudAcademicPoints,'reduced',state.academicPoints<ACADEMIC_SCORING.maximumPoints);
  domWrites.text(UI.hudAttemptStatus,academicAttemptStatus().toUpperCase());
}
function setQuestHud(title,text){domWrites.text(UI.questTitle,title);domWrites.text(UI.questText,text);}
function updateHud(){
  const w=worldData();domWrites.text(UI.hudWorld,`WORLD ${state.level+1}/5`);domWrites.text(UI.hudTitle,w.name);domWrites.style(UI.hudTitle,'color',w.accent);domWrites.text(UI.hudPilot,`Runner: ${currentRunner()}`);const c=solvedCoreCount();
  if(!allCores())setQuestHud('RECOVER KNOWLEDGE CORES',`Cores ${c}/4 • Explore shrines and discuss each puzzle.`);
  else if(!state.assessmentPassed[state.level]){const ids=w.questionIds.slice(4),done=ids.reduce((n,id)=>n+Number(state.completedIds.has(id)),0);setQuestHud('TOPIC TERMINAL ONLINE',`${done}/${ids.length} terminal questions complete • Answer one at a time.`);}
  else if(!state.bossDefeated[state.level]){const bp=bossProfile();setQuestHud(`DEFEAT ${w.boss}`,`${bp.tip} • SHIFT dash • SPACE twice double-jump • S fast-fall/drop.`);}
  else setQuestHud('DATA PORTAL OPEN',state.level===4?'Enter the portal to finish the Trees BST AVL quiz.':'Enter the portal to reach the next world.');
  domWrites.text(UI.hudHearts,'♥'.repeat(player.health)+'♡'.repeat(MAX_HEALTH-player.health));domWrites.text(UI.hudScore,state.score);domWrites.text(UI.hudTime,raceTimeFmt(elapsedPrecise()));updateAcademicHud();updateCampaignHud();updateHotbar();updateMissionGPS();updateMobilityHud();
}
function updateMobilityHud(){
  if(!UI.mobilityHud)return;const active=bossFightActive();UI.mobilityHud.classList.toggle('hidden',!active);if(!active)return;
  if(UI.dashStatus){domWrites.text(UI.dashStatus,player.dashCd<=.02?'READY':`${player.dashCd.toFixed(1)}s`);UI.dashStatus.classList.toggle('cooling',player.dashCd>.02);}
  if(UI.airJumpStatus){const ready=player.onGround||player.airJumps>0;domWrites.text(UI.airJumpStatus,ready?'READY':'USED');UI.airJumpStatus.classList.toggle('used',!ready);}
}
function updateHotbar(){
  UI.slots.forEach((s,i)=>s.classList.toggle('selected',i===state.selected));domWrites.text(UI.torchCount,state.torches);const w=currentWeapon(),p=currentPower(),lv=powerLevel(),next=nextPowerXp();
  if(UI.weaponName)domWrites.text(UI.weaponName,w.name);
  if(UI.weaponIcon){domWrites.text(UI.weaponIcon,w.icon);domWrites.style(UI.weaponIcon,'color',w.color);}
  if(UI.weaponCount)domWrites.text(UI.weaponCount,`DMG ${w.damage} • ${w.rarity.toUpperCase()} • Q CYCLE`);
  if(UI.weaponSlot){if(UI.weaponSlot.dataset.weapon!==w.id){UI.weaponSlot.style.setProperty('--weapon-color',w.color);UI.weaponSlot.dataset.weapon=w.id;UI.weaponSlot.title=`${w.name}: ${w.damage} damage • ${w.type==='ranged'?'ranged':w.reach+'px reach'} • ${w.rarity} • Q cycles collected weapons`;}}
  if(UI.powerName)domWrites.text(UI.powerName,p.name);
  if(UI.powerIcon){domWrites.text(UI.powerIcon,p.icon);domWrites.style(UI.powerIcon,'color',p.color);}
  if(UI.powerSlot){
    if(UI.powerSlot.dataset.power!==p.id){UI.powerSlot.style.setProperty('--power-color',p.color);UI.powerSlot.dataset.power=p.id;
    UI.powerSlot.title=`${p.name}: ${p.description} Concept: ${p.concept}. Press 2 then click, or K to cast instantly without unequipping your weapon. Defeat mobs (+1 XP) and bosses (+4 XP) to upgrade.`;}
    UI.powerSlot.classList.toggle('cooldown',state.powerCooldown>.02);
  }
  const cdMax=Math.max(.001,powerCooldownMax()),cdRatio=clamp(state.powerCooldown/cdMax,0,1);
  if(UI.powerCooldownFill){domWrites.style(UI.powerCooldownFill,'width',`${Math.round(cdRatio*100)}%`);domWrites.style(UI.powerCooldownFill,'background',p.color);}
  if(UI.powerLevelBadge){domWrites.text(UI.powerLevelBadge,`LV ${lv}`);domWrites.style(UI.powerLevelBadge,'borderColor',p.color);domWrites.style(UI.powerLevelBadge,'color',p.color);}
  if(UI.powerStatus){const cd=state.powerCooldown>.02?`${state.powerCooldown.toFixed(1)}s`:'READY',xp=next===null?'MAX':`${state.powerXp}/${next} XP`;domWrites.text(UI.powerStatus,`${cd} • ${xp}`);}
}
function selectSlot(n){
  n=clamp(n,0,3);
  if(n===3){openGuide();return;}
  state.selected=n;
  // Slot changes only change the active action. Power cooldowns never lock the weapon.
  // This makes switching back to slot 1 immediately reliable after a Concept Power cast.
  if(n===0){player.attack=Math.min(player.attack,.02);}
  updateHotbar();
}

function openInstructor(){
  state.instructorUsed=true;
  const letters='ABCD';
  UI.answerKey.innerHTML=`<h3>TREES BST AVL ANSWER KEY</h3><p class="key-note">The supplied assessment includes a teacher answer key. Keep teacher materials separate from the student copy. This is a client-side classroom activity, not a secure exam system.</p>${QUESTIONS.worldIds.map((ids,worldIndex)=>`
    <section class="key-world"><b>WORLD ${worldIndex+1} — ${escapeHtml(worlds[worldIndex].name)}</b><div>${ids.map(id=>{
      const item=QUESTIONS.get(id);
      return `<span>${item.number}. ${item.type==='code'?`CODE → ${escapeHtml(item.expectedOutput)}`:letters[item.a]}</span>`;
    }).join('')}</div></section>`).join('')}
    ${QUESTIONS.bank.filter(q=>q.type==='code').map(q=>`<details class="key-solution"><summary>Question ${q.number}: ${escapeHtml(q.topic)}</summary><p>${escapeHtml(q.feedback)}</p><pre><code>${escapeHtml(q.solution)}</code></pre></details>`).join('')}`;
  sfx.uiOpen();show(UI.instructor);
}
function exportAssessmentReport(){
  IDE.download('BITBOUND_Trees_BST_AVL_Report.json',JSON.stringify({assessment:'Trees, Binary Search Trees (BST) and AVL Trees',version:QUESTIONS.version,
    assessmentMode:'single-quiz',requiredQuestions:QUESTIONS.bank.length,team:state.team,members:state.members,classPoints:state.academicPoints,maximumPoints:30,wrongSubmissions:state.wrong,
    completedQuestions:completedQuestionCount(),elapsedSeconds:elapsedPrecise(),instructorToolsOpened:state.instructorUsed,
    submissions:state.submissions,codingWork:IDE.report(),questionRoute:QUESTIONS.worldIds,codingSubmission:'not-required',note:'Locally generated classroom report. Multiple-choice responses are checked locally; this is not a tamper-proof grade record.'},null,2),'application/json');
}

/* ------------------------ Events ---------------------------- */
UI.startBtn.onclick=startNew;UI.introBtn.onclick=enterWorld;UI.puzzleClose.onclick=()=>{IDE.cancelActive();sfx.uiClose();hide(UI.puzzle);};UI.assessClose.onclick=()=>{IDE.cancelActive();sfx.uiClose();hide(UI.assess);};UI.guideClose.onclick=()=>{sfx.uiClose();hide(UI.guide);};UI.helpClose.onclick=()=>{sfx.uiClose();hide(UI.help);};UI.unstuckBtn.onclick=unstuckPlayer;UI.respawnBtn.onclick=respawnPlayer;UI.instructorClose.onclick=()=>{sfx.uiClose();hide(UI.instructor);};
UI.musicToggle.onclick=()=>{ensureAudio();AudioEngine.toggleMusic();};UI.sfxToggle.onclick=()=>{ensureAudio();AudioEngine.toggleSfx();};updateAudioButtons();
UI.healBtn.onclick=()=>{player.health=MAX_HEALTH;toast('Instructor: health restored.','#7dff9b');};UI.coresBtn.onclick=()=>{state.solved[state.level]=[true,true,true,true];worldData().questionIds.slice(0,4).forEach(markQuestionComplete);updateCampaignHud();saveGame();toast('Instructor: 4 cores granted.','#7dff9b');};UI.assessmentBtn.onclick=()=>{hide(UI.instructor);openAssessment();};UI.bossBtn.onclick=()=>{if(!state.boss||state.boss.dead){state.assessmentPassed[state.level]=true;worldData().questionIds.slice(4).forEach(markQuestionComplete);updateCampaignHud();spawnBoss();}else defeatBoss();};UI.nextBtn.onclick=()=>{hide(UI.instructor);state.bossDefeated[state.level]=true;nextWorld();};UI.clearSaveBtn.onclick=()=>{clearSave();toast('Saved mission cleared.','#ff9c9c');};

UI.slots.forEach((b,i)=>b.onclick=()=>selectSlot(i));
window.addEventListener('keydown',(e)=>{
  const k=e.key.toLowerCase();
  if(e.ctrlKey&&e.shiftKey&&e.key==='9'){e.preventDefault();openInstructor();return;}
  const tag=(e.target&&e.target.tagName)||'';if(['INPUT','TEXTAREA','SELECT'].includes(tag))return;
  if(['arrowleft','arrowright','arrowup','arrowdown',' '].includes(k)||e.key===' ')e.preventDefault();
  state.keys[k]=true;
  if(e.repeat)return;
  if(e.key===' '||k==='w'||k==='arrowup')jump();
  if(k==='shift')dash();
  if(k==='s'||k==='arrowdown')dropOrFastFall();
  if(k==='j')attack();
  if(k==='k')castConceptPower();
  if(k==='q')cycleWeapon();
  if(k==='r')startReindeerRide();
  if(k==='m'){ensureAudio();AudioEngine.toggleMusic();}
  if(k==='n'){ensureAudio();AudioEngine.toggleSfx();}
  if(k==='e')interact();
  if(k==='c')openGuide();
  if(k==='h')show(UI.help);
  if(['1','2','3','4'].includes(k))selectSlot(Number(k)-1);
  if(k==='escape'){
    const open=[UI.puzzle,UI.assess,UI.guide,UI.help,UI.instructor].find(x=>x.classList.contains('show'));
    if(open)hide(open);else show(UI.help);
  }
});
window.addEventListener('keyup',(e)=>state.keys[e.key.toLowerCase()]=false);
function updatePointer(e){const r=canvas.getBoundingClientRect(),scale=Math.min(r.width/W,r.height/H);state.mouse.x=(e.clientX-r.left-(r.width-W*scale)/2)/scale;state.mouse.y=(e.clientY-r.top-(r.height-H*scale)/2)/scale;}
canvas.addEventListener('mousemove',updatePointer);
canvas.addEventListener('mousedown',(e)=>{e.preventDefault();updatePointer(e);handleWorldClick(e.button);});canvas.addEventListener('contextmenu',(e)=>e.preventDefault());
window.addEventListener('blur',()=>{for(const k of Object.keys(state.keys))state.keys[k]=false;});
document.addEventListener('visibilitychange',()=>{
  for(const k of Object.keys(state.keys))state.keys[k]=false;
  cancelLoop();state.lastTs=0;state.lastFrameTs=0;simulationClock.reset();
  
  if(document.hidden){AudioEngine.stopMusic();if(AudioEngine.ctx)AudioEngine.ctx.suspend().catch(()=>{});}
  else {if(state.started&&AudioEngine.musicEnabled)AudioEngine.restart();state.needsRender=true;scheduleLoop();}
});

$('exportReportBtn').onclick=exportAssessmentReport;
// Touch controls map to the same actions as the keyboard, never a separate game simulation.
document.querySelectorAll('[data-control]').forEach(button=>{
  const key=button.dataset.control;
  button.addEventListener('pointerdown',event=>{event.preventDefault();button.setPointerCapture?.(event.pointerId);if(state.paused)return;
    if(key==='a'||key==='d')state.keys[key]=true;else if(key==='jump')jump();else if(key==='attack')attack();else if(key==='dash')dash();else if(key==='interact')interact();else if(key==='ride')startReindeerRide();});
  const release=()=>{if(key==='a'||key==='d')state.keys[key]=false;};
  button.addEventListener('pointerup',release);button.addEventListener('pointercancel',release);button.addEventListener('lostpointercapture',release);
});
/* ------------------------ Boot ------------------------------ */
function boot(){
  clearSave();initCharacterCreator();initPetPicker();updateHotbar();updateAcademicHud();updateCampaignHud();generateWorld(0);resetPlayer(false);
  refreshPerformanceLabel();
  draw();
}
boot();

const offlineButton=$('prepareOfflineBtn'),offlineStatus=$('offlineStatus');
const canCacheOffline='serviceWorker' in navigator&&/^https?:$/.test(location.protocol||'');
let registrationPromise=null;
function registerOfflineWorker(){
  if(!registrationPromise)registrationPromise=navigator.serviceWorker.register('sw.js?v=treesbstavlquality1').catch(error=>{registrationPromise=null;throw error;});
  return registrationPromise;
}
if(canCacheOffline){
  window.addEventListener('load',()=>registerOfflineWorker().catch(()=>{}));
  offlineButton.onclick=async()=>{
    offlineButton.disabled=true;UI.startBtn.disabled=true;
    domWrites.text(offlineStatus,'Preparing offline assets. Keep this page open.');
    try{
      const registration=await registerOfflineWorker();
      // Wait for this build, not an older active worker returned by navigator.serviceWorker.ready.
      await new Promise((resolve,reject)=>{
        const started=performance.now();
        const check=()=>{
          if(registration.active?.state==='activated'&&registration.active.scriptURL.includes('treesbstavlquality1'))return resolve();
          if(performance.now()-started>30000)return reject(Error('Offline worker did not become ready'));
          setTimeout(check,200);
        };check();
      });
      const channel=new MessageChannel();
      await new Promise((resolve,reject)=>{
        const timeout=setTimeout(()=>{channel.port1.close();reject(Error('Offline preparation timed out'));},180000);
        channel.port1.onmessage=({data})=>{
          if(data.error||data.complete){clearTimeout(timeout);channel.port1.close();if(data.error)reject(Error(data.error));else resolve();}
          else domWrites.text(offlineStatus,`Offline assets: ${data.done}/${data.total} cached.`);
        };
        registration.active.postMessage({type:'PREPARE_OFFLINE'},[channel.port2]);
      });
      domWrites.text(offlineStatus,'Full offline cache ready (subject to browser storage retention).');
    }catch(error){domWrites.text(offlineStatus,'Offline preparation failed: '+error.message+'. You can still play online or use the local launcher.');}
    finally{offlineButton.disabled=false;UI.startBtn.disabled=false;}
  };
}else if(offlineButton){offlineButton.disabled=true;domWrites.text(offlineStatus,'Offline browser caching requires HTTPS or the local launcher.');}

})();
