from pathlib import Path
from http.server import ThreadingHTTPServer, SimpleHTTPRequestHandler
from threading import Thread
from functools import partial
from playwright.sync_api import sync_playwright
import json, time
r=Path(__file__).resolve().parent.parent
checks=[];errors=[]
def ok(value,label):
 assert value,label
 checks.append(label);print('PASS',label,flush=True)
with sync_playwright() as p:
 browser=p.chromium.launch(executable_path='/usr/bin/chromium',headless=True,args=['--no-sandbox','--disable-dev-shm-usage','--mute-audio'])
 context=browser.new_context(viewport={'width':1440,'height':900})
 page=context.new_page();page.on('pageerror',lambda e:errors.append(str(e)))
 import re,base64,mimetypes
 html=(r/'index.html').read_text()
 html=re.sub(r'<link rel="stylesheet" href="([^"]+)"[^>]*>',lambda m:'<style>'+(r/m[1].split('?')[0]).read_text()+'</style>',html)
 def script(m):
  name=m[1].split('?')[0];code=(r/name).read_text()
  if name=='game.js':code=code.rsplit('})();',1)[0]+'window.bgmQA={AudioEngine,state,show,hide,UI,finishGame};})();'
  return '<script>'+code.replace('</script','<\\/script')+'</script>'
 html=re.sub(r'<script src="([^"]+)"[^>]*></script>',script,html)
 for asset in (r/'assets').iterdir():
  if 'assets/'+asset.name not in html:continue
  uri='data:'+mimetypes.guess_type(asset.name)[0]+';base64,'+base64.b64encode(asset.read_bytes()).decode()
  html=re.sub(re.escape('assets/'+asset.name)+r'(?:\?v=[a-zA-Z0-9]+)?',lambda m:uri,html)
 page.set_content(html,wait_until='domcontentloaded');page.wait_for_function('!!window.bgmQA')
 ok(page.evaluate('bgmQA.AudioEngine.music===null'),'no autoplay before starting')
 page.locator('#teamName').fill('Music QA');page.locator('#startBtn').click();page.locator('#introBtn').click()
 page.wait_for_function('bgmQA.AudioEngine.music && bgmQA.AudioEngine.music.currentTime>0.2',timeout=12000)
 ok(page.evaluate('''()=>{let a=bgmQA.AudioEngine;return a.music.loop&&a.music.src.startsWith('data:audio/mpeg')&&Math.abs(a.music.duration-692.4)<.2&&a.musicSource!==null}'''),'three-song MP3 playing, loop enabled, Web Audio connected')
 page.wait_for_timeout(450)
 ok(page.evaluate('Math.abs(bgmQA.AudioEngine.musicBus.gain.value-.14)<.003'),'normal gain 0.14')
 t=page.evaluate('bgmQA.AudioEngine.music.currentTime');page.evaluate('bgmQA.AudioEngine.playBoss(4)');page.wait_for_timeout(200)
 ok(page.evaluate('bgmQA.AudioEngine.music.currentTime')>=t,'boss transition does not restart music')
 t=page.evaluate('bgmQA.AudioEngine.music.currentTime');page.evaluate('bgmQA.AudioEngine.playWorld(3)');page.wait_for_timeout(200)
 ok(page.evaluate('bgmQA.AudioEngine.music.currentTime')>=t,'world transition does not restart music')
 page.evaluate('bgmQA.show(bgmQA.UI.help)');page.wait_for_timeout(550)
 ok(page.evaluate('Math.abs(bgmQA.AudioEngine.musicBus.gain.value-.065)<.003'),'quiz/menu ducking gain 0.065')
 page.evaluate('bgmQA.hide(bgmQA.UI.help)');page.wait_for_timeout(500)
 page.keyboard.press('m');page.wait_for_timeout(150)
 ok(page.evaluate('bgmQA.AudioEngine.music.paused&&!bgmQA.AudioEngine.musicEnabled'),'M mutes and pauses music')
 t=page.evaluate('bgmQA.AudioEngine.music.currentTime');page.keyboard.press('m');page.wait_for_function('!bgmQA.AudioEngine.music.paused');page.wait_for_timeout(200)
 ok(page.evaluate('bgmQA.AudioEngine.music.currentTime')>=t,'M resumes same position')
 page.keyboard.press('n');page.wait_for_timeout(250)
 ok(page.evaluate('!bgmQA.AudioEngine.sfxEnabled && bgmQA.AudioEngine.musicEnabled && !bgmQA.AudioEngine.music.paused'),'N toggles SFX independently')
 for boundary in [235.3,431.1]:
  page.evaluate('(t)=>{bgmQA.AudioEngine.music.currentTime=t-.2}',boundary)
  page.wait_for_function('(t)=>bgmQA.AudioEngine.music.currentTime>t+.2',arg=boundary,timeout=8000)
  ok(page.evaluate('!bgmQA.AudioEngine.music.paused && !bgmQA.AudioEngine.music.error'),f'continuous playback through crossfade at {boundary}s')
 page.evaluate('bgmQA.AudioEngine.music.currentTime=bgmQA.AudioEngine.music.duration-.25');page.wait_for_function('bgmQA.AudioEngine.music.currentTime<2',timeout=8000)
 ok(True,'three-song soundtrack loops at end')
 page.evaluate('bgmQA.AudioEngine.stopMusic()');ok(page.evaluate('bgmQA.AudioEngine.music.paused'),'stopMusic pauses track')
 ok(not errors,'no uncaught JS errors')
 browser.close()
(r/'tests/christmas_music_results.json').write_text(json.dumps({'checks':checks,'errors':errors,'scope':'Chromium headless, inlined assets (HTTP blocked by environment), test-only hooks for transitions and actual media playback clock; audio output muted in test runner.'},indent=2)+'\n')
