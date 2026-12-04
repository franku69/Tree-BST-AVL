from pathlib import Path
import os,json,mimetypes
from playwright.sync_api import sync_playwright
ROOT=Path(__file__).resolve().parent.parent
checks=[];errors=[]
def ok(v,label):
 assert v,label
 checks.append(label);print('PASS:',label,flush=True)
hooks='''window.winterQA={state,player,pet,worlds,generateWorld,resetPlayer,updateWinterEnemy,updateEnemies,shootSnowball,spawnBoss,bossProfile,bossFireVolley,beginBossSpecial,updateBoss,applyBossDamage,defeatBoss,draw,drawWinterBoss,drawWinterEnemy,drawPetSprite,startReindeerRide,tickReindeerRide,update,selectPet,cancelLoop,rebuildEnemyIndex,stage(l){cancelLoop();for(const el of UI.overlays)el.classList.remove('show');state.level=l;state.started=true;state.paused=false;state.bossDefeated[l]=false;state.assessmentPassed[l]=false;generateWorld(l);resetPlayer(false);},stop(){cancelLoop();state.paused=false;},position(e){player.x=e.x-55;player.y=e.y+e.h-player.h;player.invuln=0;player.health=5;},cameraNear(e){state.camera.x=Math.max(0,e.x-W*.5);state.camera.y=Math.max(0,e.y-H*.55);draw();}};'''
with sync_playwright() as p:
 browser=p.chromium.launch(executable_path='/usr/bin/chromium',headless=True,args=['--no-sandbox','--disable-dev-shm-usage'])
 context=browser.new_context(viewport={'width':1440,'height':900},service_workers='block')
 page=context.new_page();page.on('pageerror',lambda e:errors.append(str(e)))
 import re,base64
 html=(ROOT/'index.html').read_text()
 html=re.sub(r'<link rel="stylesheet" href="([^"]+)"[^>]*>',lambda m:'<style>'+(ROOT/m[1].split('?')[0]).read_text()+'</style>',html)
 def script(m):
  name=m[1].split('?')[0];code=(ROOT/name).read_text()
  if name=='game.js':code=code.rsplit('})();',1)[0]+hooks+'\n})();'
  return '<script>'+code.replace('</script','<\\/script')+'</script>'
 html=re.sub(r'<script src="([^"]+)"[^>]*></script>',script,html)
 for asset in (ROOT/'assets').iterdir():
  uri='data:'+mimetypes.guess_type(asset.name)[0]+';base64,'+base64.b64encode(asset.read_bytes()).decode()
  html=re.sub(re.escape('assets/'+asset.name)+r'(?:\?v=[a-zA-Z0-9]+)?',lambda m:uri,html)
 page.set_content(html,wait_until='domcontentloaded');page.wait_for_function('!!window.winterQA')
 ok(page.locator('[data-pet=reindeer]').count()==1,'reindeer selection present')
 page.locator('#teamName').fill('Winter QA');page.locator('[data-pet=reindeer]').click();page.locator('#startBtn').click();page.locator('#introBtn').click();page.evaluate('winterQA.stop()')
 ok(page.evaluate('winterQA.state.petId==="reindeer"'),'reindeer selected through real setup')
 for l in range(5):
  counts=page.evaluate('l=>{const q=winterQA;q.stage(l);return [q.state.enemies.filter(e=>e.type==="snowman").length,q.state.enemies.filter(e=>e.type==="snow_golem").length]}',l)
  ok(counts==[2,2],f'world {l+1} contains two snowmen and two snow golems')
 page.evaluate('winterQA.stage(0)')
 ok(page.evaluate('''()=>{const q=winterQA,e=q.state.enemies.find(e=>e.type==='snowman');q.position(e);e.shoot=.01;q.updateWinterEnemy(e,{x:q.player.x+12,y:q.player.y+22},1/60);return q.state.projectiles.some(p=>p.kind==='snowball'&&p.vx<0);}'''),'snowman fires aimed snowball')
 ok(page.evaluate('''()=>{const q=winterQA,e=q.state.enemies.find(e=>e.type==='snow_golem');q.player.x=e.x-15;q.player.y=e.y+e.h-q.player.h;q.player.invuln=0;q.player.health=5;e.windup=0;e.strikeCd=0;const p={x:q.player.x+12,y:q.player.y+22};q.updateWinterEnemy(e,p,1/60);if(e.windup<=0||q.player.health!==5)return false;for(let i=0;i<34;i++)q.updateWinterEnemy(e,p,1/60);return q.player.health===3&&e.strikeCd>0;}'''),'golem telegraphs and delivers two-heart melee hit')
 page.evaluate('winterQA.stage(0)')
 # Compare steady speeds on cleared corridor, use update for physics rather than just constants.
 res=page.evaluate('''()=>{const q=winterQA;q.state.enemies=[];q.rebuildEnemyIndex();q.player.x=128;q.state.keys.d=true;for(let i=0;i<20;i++)q.update(1/60);const normal=q.player.vx;q.state.keys.d=false;return normal;}''')
 page.keyboard.press('r')
 ok(page.evaluate('winterQA.pet.rideTime===10'),'R activates 10-second ride')
 boosted=page.evaluate('''()=>{const q=winterQA;q.state.keys.d=true;for(let i=0;i<20;i++)q.update(1/60);q.state.keys.d=false;return q.player.vx;}''')
 ok(boosted/res>1.55 and boosted/res<1.66,f'actual running speed boosted by approximately 60% ({res:.2f} -> {boosted:.2f})')
 ok(page.evaluate('''()=>{const q=winterQA;for(let i=0;i<580;i++)q.tickReindeerRide(1/60);return q.pet.rideTime===0&&q.pet.rideCd>19.9&&!q.startReindeerRide();}'''),'ride expires after 600 simulation steps; cooldown blocks immediate repeat')
 ok(page.evaluate('''()=>{const q=winterQA;for(let i=0;i<1201;i++)q.tickReindeerRide(1/60);return q.startReindeerRide()&&q.pet.rideTime===10;}'''),'ride available after 20-second recovery')
 page.evaluate('winterQA.stage(1)');ok(page.evaluate('winterQA.pet.rideTime===0 && winterQA.pet.rideCd>0'),'world transition cancels active ride without bypassing recovery')
 for l in [3,4]:
  data=page.evaluate('''l=>{const q=winterQA;q.stage(l);q.state.assessmentPassed[l]=true;q.spawnBoss();const b=q.state.boss;q.player.x=b.x-100;q.player.y=b.y+b.h-q.player.h;q.player.invuln=100;q.cameraNear(b);return {name:q.worlds[l].boss,h:b.h,hp:b.hp};}''',l)
  ok(data['name']==(['FROST WEREWOLF','SANTA CLAUS'][l-3]) and data['h']>64 and data['hp']==l+6,f'world {l+1} boss name, larger sprite and unchanged HP')
  ok(page.evaluate('''()=>{const q=winterQA,b=q.state.boss,p={x:q.player.x+12,y:q.player.y+22};q.bossFireVolley(b,p,q.bossProfile(),0);return q.state.projectiles.some(s=>s.skin===(q.state.level===3?'iceClaw':'snowball'));}'''),f'world {l+1} themed projectile volley')
  actions=page.evaluate('''()=>{const q=winterQA,b=q.state.boss,p={x:q.player.x+12,y:q.player.y+22};let out=[];for(let i=0;i<q.bossProfile().specials.length;i++){q.beginBossSpecial(b,p,q.bossProfile());out.push(b.action);for(let j=0;j<120;j++)q.updateBoss(1/60);}return out;}''')
  ok(all(a.startswith('telegraph-') for a in actions),f'world {l+1} special attack cycle runs')
  ok(page.evaluate('''()=>{const q=winterQA,b=q.state.boss;b.action='chase';b.hitGuard=0;b.hp=1;q.applyBossDamage(b,1,1);return q.state.bossDefeated[q.state.level]&&b.dead;}'''),f'world {l+1} boss defeat unlocks existing progression')
 ok(not errors,'no uncaught JavaScript errors')
 browser.close()
(ROOT/'tests/winter_combat_results.json').write_text(json.dumps({'checks':checks,'errors':errors,'scope':'Chromium inlined local assets, real start and R key; deterministic test-only state hooks for combat and simulation. No full manual playthrough, touch device or live service worker test.'},indent=2)+'\n')
