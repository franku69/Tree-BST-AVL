"""Trees BST AVL browser regression: exercise all MCQs using the real app UI.
Test-only hooks bypass platform traversal/combat and shorten feedback delays.
The original Python subsystem is tested separately using legacy fixtures.
"""
from pathlib import Path
import base64, json, mimetypes, os, re
from playwright.sync_api import sync_playwright
ROOT=Path(__file__).resolve().parent.parent
BANK=json.loads((ROOT/'source/assessment-data.json').read_text())
hooks='''window.__quizTest={state,worlds,openShrine,openAssessment,openInstructor,finishGame,count:completedQuestionCount,stage:(level)=>{cancelLoop();for(const el of UI.overlays)el.classList.remove('show');state.level=level;state.started=true;state.paused=false;state.boss=null;generateWorld(level);resetPlayer(false);},guardian:()=>{state.bossDefeated[state.level]=true;},close:()=>{hide(UI.puzzle);hide(UI.assess);hide(UI.instructor);}};'''
checks=[];errors=[]
def ok(value,label):
    assert value,label
    checks.append(label);print('PASS:',label,flush=True)
def bundle():
    html=(ROOT/'index.html').read_text()
    html=re.sub(r'<link rel="stylesheet" href="([^"]+)"[^>]*>',lambda m:'<style>'+(ROOT/m[1].split('?')[0]).read_text()+'</style>',html)
    def script(m):
        name=m[1].split('?')[0];code=(ROOT/name).read_text()
        if name=='game.js':
            code=code.replace('},850);','},20);').replace('},1150);','},20);')
            code=code.rsplit('})();',1)[0]+hooks+'\n})();'
        return '<script>'+code.replace('</script','<\\/script')+'</script>'
    html=re.sub(r'<script src="([^"]+)"[^>]*></script>',script,html)
    for asset in (ROOT/'assets').iterdir():
        uri='data:'+mimetypes.guess_type(asset.name)[0]+';base64,'+base64.b64encode(asset.read_bytes()).decode()
        html=html.replace('assets/'+asset.name,uri)
    return html
try:
  with sync_playwright() as p:
    browser=p.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH','/usr/bin/chromium'),headless=True,args=['--no-sandbox','--disable-dev-shm-usage'])
    context=browser.new_context(viewport={'width':1440,'height':1050},service_workers='block')
    page=context.new_page();page.on('pageerror',lambda e:errors.append(str(e)))
    page.set_content(bundle(),wait_until='domcontentloaded');page.wait_for_function('!!window.__quizTest')
    ok('30' in page.locator('.sorting-metrics').inner_text() and 'No coding' in page.locator('#quizFlowNote').inner_text(),'start screen describes 30 MCQs')
    page.locator('#teamName').fill('Trees BST AVL QA')
    for i,field in enumerate(page.locator('.member').all()):field.fill('Member '+str(i+1))
    page.locator('#startBtn').click();page.locator('#introBtn').click()
    # Gate rejects incomplete quiz.
    page.evaluate('__quizTest.finishGame()');ok(not page.locator('#finalOverlay').evaluate("e=>e.classList.contains('show')"),'incomplete quiz cannot finish')
    bank={q['id']:q for q in BANK['questions']}
    for level,ids in enumerate(BANK['worldIds']):
      page.evaluate('level=>__quizTest.stage(level)',level)
      for i,qid in enumerate(ids[:4]):
        q=bank[qid];page.evaluate('i=>__quizTest.openShrine(i)',i)
        options=page.locator('#puzzleOptions .option-btn');assert options.count()==4
        if q.get('reference'):ok(page.locator('#puzzleQuestion img').evaluate('e=>e.complete && e.naturalWidth>0'),qid+' diagram loads in shrine')
        if q.get('referenceCode'):ok(page.locator('#puzzleQuestion pre').inner_text()==q['referenceCode'],qid+' code renders in shrine')
        if qid=='q01':
          for j in range(3):options.nth((q['a']+1)%4).evaluate('e=>e.click()')
          ok(page.evaluate('__quizTest.state.wrong===3 && __quizTest.state.academicPoints===29 && __quizTest.count()===0'),'first two wrong attempts free; third deducts one point')
        options.nth(q['a']).evaluate('e=>e.click()');page.wait_for_function(f'__quizTest.state.completedIds.has("{qid}")')
        page.wait_for_function('!document.getElementById("puzzleOverlay").classList.contains("show")')
      page.evaluate('__quizTest.openAssessment()')
      for i,qid in enumerate(ids[4:]):
        q=bank[qid];assert page.locator('.boss-option input').count()==4
        if q.get('reference'):ok(page.locator('#assessmentBody img').evaluate('e=>e.complete && e.naturalWidth>0'),qid+' diagram loads in terminal')
        if q.get('referenceCode'):ok(page.locator('#assessmentBody pre').inner_text()==q['referenceCode'],qid+' code renders in terminal')
        page.locator(f'input[name="bossq0"][value="{q["a"]}"]').evaluate('e=>e.click()');page.locator('#submitAssessment').evaluate('e=>e.click()');page.wait_for_function(f'__quizTest.state.completedIds.has("{qid}")')
        if i<len(ids[4:])-1:page.locator('#nextTerminalQuestion').evaluate('e=>e.click()')
      page.wait_for_function('!document.getElementById("assessmentOverlay").classList.contains("show")')
      ok(page.evaluate('l=>__quizTest.state.assessmentPassed[l]',level),f'world {level+1} terminal clears after all assigned questions')
      page.evaluate('__quizTest.guardian()')
    ok(page.evaluate('__quizTest.count()===30'),'all 30 unique questions completed via UI')
    page.evaluate('__quizTest.openInstructor()');ok(page.locator('#answerKey .key-world span').count()==30,'teacher key displays 30 answers');page.evaluate('__quizTest.close()')
    page.evaluate('__quizTest.finishGame()');ok(page.locator('#finalOverlay').evaluate("e=>e.classList.contains('show')"),'final completion gate opens after 30 questions and five guardians')
    ok(page.locator('#reportAcademicPoints').inner_text()=='29/30','final class points reflect original penalty rule')
    ok(not errors,'no browser JavaScript errors')
    browser.close()
finally:pass
(ROOT/'tests/browser_ide_results.json').write_text(json.dumps({'checks':checks,'errors':errors,'scope':'Chromium UI with local assets inlined for test; combat and navigation bypassed via test-only hooks; HTTP and service worker not exercised'},indent=2)+'\n')
