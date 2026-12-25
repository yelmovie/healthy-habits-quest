import {chromium} from 'playwright';
import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';

const out=path.resolve('../.tmp/one-screen-20261108');
fs.mkdirSync(path.join(out,'tmp'),{recursive:true});
process.env.TMPDIR=path.join(out,'tmp');process.env.XDG_CACHE_HOME=out;
const browser=await chromium.launch({executablePath:'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',headless:true,args:[`--disk-cache-dir=${out}/chrome-cache`,`--crash-dumps-dir=${out}/crashes`,'--disable-breakpad','--disable-crash-reporter']});
const ctx=await browser.newContext({viewport:{width:1280,height:800},reducedMotion:'reduce'});
const p=await ctx.newPage();p.setDefaultTimeout(8000);const checks=[],errors=[];
p.on('pageerror',e=>errors.push(e.message));
await p.goto('http://127.0.0.1:5342');
const key='invisible-traces-science-save-v1';
const state=()=>p.evaluate(k=>JSON.parse(localStorage.getItem(k)),key);
const click=async(action,id)=>p.locator(`[data-action="${action}"]${id?`[data-id="${id}"]`:''}`).first().click();
const auto=()=>p.locator('.playback-toggle').click();
const speed=value=>p.locator('[data-select=playback-speed]').selectOption(String(value));
async function seed(route,{apply=false}={}){
 await p.evaluate(async({route,apply,key})=>{
  const {fixtureFor,derive}=await import('/src/simulation/model.ts');
  const s=fixtureFor(route==='P01'?1:5,{sound:false,reduced:true,large:false});
  if(route==='P08'){s.experiment={action:'washHands',prediction:'unsure',tick:0,pinned:'',explanation:'',baselineSeen:true};}
  if(apply){s.strategy={asked:[],placements:[{site:'classroom',actionId:'ventilation'},{site:'cafeteria',actionId:'portionFood'},{site:'gym',actionId:'washHands'}],simulated:true};s.checks={book:1,air:1,cough:1,bottle:1,berry:1,stew:1};s.final.phase='apply';}
  derive(s);s.route=route;s.lastRoute=route;localStorage.setItem(key,JSON.stringify(s));
 },{route,apply,key});await p.reload();await p.locator('.page-content').waitFor();
}
try{
 await seed('P01');await speed(2);await auto();
 await p.waitForFunction(k=>JSON.parse(localStorage.getItem(k)).found.length===3,key);
 assert.equal((await state()).route,'P01');assert.deepEqual((await state()).clues,[]);
 checks.push('automatic scan records three observations and stops before evidence selection');

 // 옛 미션 3(P05 되감기·P06 실험) 자동재생 점검은 2026-12-18 활동이 카드 놀이로 바뀌어 뺐다(카드 놀이에는 자동재생이 없다).

 await seed('P08');await speed(2);await auto();await p.waitForFunction(()=>document.querySelector('[data-range=comparison]').value==='5');
 assert.equal((await state()).experiment.pinned,'');assert.equal((await state()).experiment.explanation,'');assert.equal((await state()).completed.includes('P08'),false);
 checks.push('comparison plays at the chosen speed and waits for the learner to mark/explain');

 await seed('P09');await click('questions');await p.locator('[data-modal=question]').first().click();
 assert.equal((await state()).strategy.asked.length,1);await p.locator('[data-modal=question]').first().click();assert.equal((await state()).strategy.asked.length,1);
 await p.locator('[data-modal=close]').click();assert.equal(await p.locator('[data-action=questions] b').textContent(),'2');
 checks.push('question dialog updates the remaining count and re-reading costs no extra question');

 await seed('P10',{apply:true});const plan=structuredClone((await state()).strategy.placements);await speed(2);await auto();
 await p.getByRole('heading',{name:'우리의 발견이 학교를 바꿨어요.'}).waitFor();
 assert.equal((await state()).final.applied.length,3);assert.deepEqual((await state()).strategy.placements,plan);assert.deepEqual((await state()).strategy.asked,[]);
 checks.push('automatic practice carries out only the chosen plan and reaches the ending');

 assert.equal(errors.length,0);console.log(JSON.stringify({pass:true,checks,errors},null,2));
}finally{fs.writeFileSync(path.join(out,'playback-results.json'),JSON.stringify({checks,errors},null,2));await browser.close();}
