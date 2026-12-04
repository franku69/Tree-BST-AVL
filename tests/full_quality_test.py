from pathlib import Path
from http.server import ThreadingHTTPServer, SimpleHTTPRequestHandler
from functools import partial
from threading import Thread
from playwright.sync_api import sync_playwright
import json, hashlib, io, re, base64, mimetypes
from PIL import Image, ImageChops
ROOT=Path(__file__).resolve().parent.parent
checks=[]; errors=[]
def ok(v,label):
 assert v,label
 checks.append(label);print('PASS',label,flush=True)
server=ThreadingHTTPServer(('127.0.0.1',0),partial(SimpleHTTPRequestHandler,directory=str(ROOT)))
Thread(target=server.serve_forever,daemon=True).start()
try:
 with sync_playwright() as p:
  b=p.chromium.launch(executable_path='/usr/bin/chromium',headless=True,args=['--no-sandbox','--disable-dev-shm-usage','--mute-audio'])
  c=b.new_context(viewport={'width':1280,'height':900},service_workers='block');page=c.new_page();page.on('pageerror',lambda e:errors.append(str(e)))
  page.evaluate("Object.defineProperty(navigator,'hardwareConcurrency',{get:()=>2}); Object.defineProperty(navigator,'deviceMemory',{get:()=>2}); Object.defineProperty(window,'localStorage',{value:{getItem:()=> 'eco',setItem:()=>{},removeItem:()=>{}}});")
  html=(ROOT/'index.html').read_text()
  html=re.sub(r'<link rel="stylesheet" href="([^"]+)"[^>]*>',lambda m:'<style>'+(ROOT/m[1].split('?')[0]).read_text()+'</style>',html)
  def script(m):
   name=m[1].split('?')[0];code=(ROOT/name).read_text()
   if name=='game.js':code=code.rsplit('})();',1)[0]+"window.qualityQA={state,PERF,UI,show,hide,canvas,draw,cancelLoop,terrainCache,emptyTerrainSurfaces,paintTerrainChunk};})();"
   return '<script>'+code.replace('</script','<\\/script')+'</script>'
  html=re.sub(r'<script src="([^"]+)"[^>]*></script>',script,html)
  for asset in (ROOT/'assets').iterdir():
   if 'assets/'+asset.name not in html:continue
   uri='data:'+mimetypes.guess_type(asset.name)[0]+';base64,'+base64.b64encode(asset.read_bytes()).decode()
   html=re.sub(re.escape('assets/'+asset.name)+r'(?:\?v=[a-zA-Z0-9]+)?',lambda m:uri,html)
  page.set_content(html,wait_until='load');page.wait_for_function('!!window.qualityQA')
  ok(page.evaluate("qualityQA.PERF.richFx && qualityQA.PERF.targetFps===60 && qualityQA.canvas.width===1280 && qualityQA.canvas.height===720 && !document.documentElement.classList.contains('low-fx')"),'weak device hints and old Eco preference cannot reduce quality')
  ok(page.locator('#worldBackdrop').evaluate("e=>e.complete&&e.naturalWidth===1280&&e.naturalHeight===960&&e.src.startsWith('data:image/gif')"),'original full-resolution GIF loads')
  ok('data:image/gif' in page.locator('#startScreen').evaluate("e=>getComputedStyle(e,'::before').backgroundImage"),'start screen uses original GIF')
  page.locator('#teamName').fill('Full quality QA');page.locator('#startBtn').click();page.locator('#introBtn').click();page.wait_for_timeout(300)
  ok(page.evaluate('qualityQA.state.started && !qualityQA.state.paused'),'game starts')
  # Screenshot the actual rendered background in an isolated image, using the same loaded source.
  page.evaluate("()=>{const i=document.getElementById('worldBackdrop');i.style.zIndex='10000';i.style.pointerEvents='none';}")
  a=Image.open(io.BytesIO(page.locator('#worldBackdrop').screenshot())).convert('RGB');page.wait_for_timeout(550);z=Image.open(io.BytesIO(page.locator('#worldBackdrop').screenshot())).convert('RGB')
  ok(ImageChops.difference(a,z).getbbox() is not None,'GIF visibly animates during gameplay')
  page.evaluate("qualityQA.show(qualityQA.UI.puzzle)");page.wait_for_timeout(150)
  a=Image.open(io.BytesIO(page.locator('#worldBackdrop').screenshot())).convert('RGB');page.wait_for_timeout(550);z=Image.open(io.BytesIO(page.locator('#worldBackdrop').screenshot())).convert('RGB')
  ok(ImageChops.difference(a,z).getbbox() is not None,'GIF visibly animates while quiz overlay is open')
  page.evaluate("document.getElementById('worldBackdrop').style.zIndex='';qualityQA.hide(qualityQA.UI.puzzle)")
  session=c.new_cdp_session(page);session.send('Emulation.setCPUThrottlingRate',{'rate':4});page.wait_for_timeout(2000)
  ok(page.evaluate('qualityQA.PERF.richFx && qualityQA.canvas.width===1280 && qualityQA.canvas.height===720'),'full quality retained under CPU throttling')
  ok(not errors,'no uncaught browser errors');b.close()
finally:
 server.shutdown();(ROOT/'tests/full_quality_results.json').write_text(json.dumps({'checks':checks,'errors':errors},indent=2))
