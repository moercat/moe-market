const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const {chromium}=require(process.env.MOE_PLAYWRIGHT_DIR||'/Users/linhongyi/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright');
const root=path.resolve(__dirname,'..');
const base=process.env.MOE_TEST_URL||'http://127.0.0.1:8787';
const chrome=process.env.MOE_CHROME||'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const catalog=JSON.parse(fs.readFileSync(path.join(root,'data/catalog.json'),'utf8'));
const games=JSON.parse(fs.readFileSync(path.join(root,'site/games/manifest.json'),'utf8')).games;
const results=[];
(async()=>{
 const browser=await chromium.launch({headless:true,...(fs.existsSync(chrome)?{executablePath:chrome}:{})});
 try{
  const context=await browser.newContext();const page=await context.newPage();const errors=[];page.on('pageerror',e=>errors.push(e.message));
  for(const [width,height] of [[390,844],[320,640],[844,390],[1440,900]]){
   await page.setViewportSize({width,height});await page.goto(base+'/#discover');await page.waitForSelector('.app-card');
   assert.equal(await page.locator('.app-card').count(),catalog.apps.length);
   const tile=await page.evaluate(()=>{
    const tiles=[...document.querySelectorAll('.app-card')];
    const first=tiles[0].getBoundingClientRect(),icon=tiles[0].querySelector('.market-app-icon').getBoundingClientRect();
    return {cols:getComputedStyle(document.querySelector('.app-grid')).gridTemplateColumns.split(' ').length,icon:Math.round(icon.width),buttonsInTiles:tiles.reduce((n,t)=>n+t.querySelectorAll('button').length,0),hasSummary:tiles.every(t=>t.querySelector('.sr-only')?.textContent.length>0)};
   });
   assert.ok(tile.buttonsInTiles===0,'tiles stay icon + name; actions live on detail');
   assert.ok(tile.hasSummary,'tile keeps accessible summary');
   assert.equal(tile.cols,width>=1240?8:width>=760?6:4);
   assert.ok(tile.icon>=(width<=360?56:60));
   const shell=await page.evaluate(()=>({docW:document.documentElement.scrollWidth,docH:document.documentElement.scrollHeight,innerW:innerWidth,innerH:innerHeight,headH:document.querySelector('.page-head').getBoundingClientRect().height,scrollH:document.querySelector('.page-scroll').clientHeight,scrollTopMax:document.querySelector('.page-scroll').scrollHeight-document.querySelector('.page-scroll').clientHeight}));
   assert.ok(shell.docW<=shell.innerW&&shell.docH<=shell.innerH,JSON.stringify({width,height,...shell}));
   assert.ok(shell.headH<=(height<520?56:width<700?92:110),JSON.stringify({width,height,...shell}));
   assert.ok(shell.scrollH>150&&shell.scrollTopMax>=0,'content area owns vertical scrolling');
   if(width<700||height<520){
    const headBefore=await page.locator('.page-head').boundingBox();
    await page.locator('.page-scroll').evaluate(el=>el.scrollTop=260);await page.waitForTimeout(60);
    const headAfter=await page.locator('.page-head').boundingBox();
    assert.equal(headAfter.y,headBefore.y);assert.equal(await page.evaluate(()=>scrollY),0);
    const small=await page.evaluate(()=>[...document.querySelectorAll('button,select,.market-search,.back-link')].filter(e=>{const r=e.getBoundingClientRect();return r.width>0&&r.height>0&&r.top<innerHeight&&r.bottom>0&&!e.closest('.app-tile')&&!e.closest('dialog')&&getComputedStyle(e).visibility!=='hidden';}).map(e=>{const r=e.getBoundingClientRect();return {t:(e.textContent||e.getAttribute('aria-label')||e.className||'').trim().slice(0,12),w:Math.round(r.width),h:Math.round(r.height)};}).filter(x=>x.w<44||x.h<44));
    if(width>=390&&height>=640)assert.deepEqual(small,[],[width,height]);
    else assert.ok(small.every(x=>x.h>=40),JSON.stringify(small));
   }
   // tile click opens detail; game detail exposes the only start button
   await page.locator('.app-card[data-app="minimetro"]').click();await page.waitForURL('**/#app/minimetro');await page.waitForSelector('.play-button');
   assert.match(await page.locator('h1').innerText(),/模拟地铁/);
   const detail=await page.evaluate(()=>({docW:document.documentElement.scrollWidth,docH:document.documentElement.scrollHeight,innerW:innerWidth,innerH:innerHeight,play:(()=>{const r=document.querySelector('.play-button').getBoundingClientRect();return [Math.round(r.width),Math.round(r.height)]})(),back:(()=>{const r=document.querySelector('.back-link').getBoundingClientRect();return [Math.round(r.width),Math.round(r.height)]})()}));
   assert.ok(detail.docW<=detail.innerW&&detail.docH<=detail.innerH);assert.ok(detail.play[1]>=44&&detail.back[1]>=44);
   // games list is the same icon grid and opens detail
   await page.goto(base+'/#games');await page.waitForSelector('.app-card');assert.equal(await page.locator('.app-card').count(),games.length);assert.equal(await page.locator('.play-button').count(),0);
   await page.locator('.app-card').nth(3).click();await page.waitForSelector('.play-button');
   // settings sheet: fixed head/footer, scrollable body
   await page.goto(base+'/#sources');await page.waitForSelector('.account-links');await page.getByRole('button',{name:'设置地址'}).click();await page.waitForSelector('#settings-dialog[open]');await page.waitForTimeout(260);
   const dlg=await page.evaluate(()=>{const d=document.querySelector('#settings-dialog'),b=d.querySelector('.dialog-body'),f=d.querySelector('.dialog-footer button').getBoundingClientRect(),h=d.querySelector('.dialog-heading').getBoundingClientRect(),r=d.getBoundingClientRect();return {inside:r.left>=-0.5&&r.right<=innerWidth+0.5&&r.top>=-0.5&&r.bottom<=innerHeight+0.5,btn:[Math.round(f.width),Math.round(f.height)],headFixed:h.top>=r.top-1,footFixed:f.bottom<=r.bottom+1};});
   assert.ok(dlg.inside,JSON.stringify(dlg));assert.ok(dlg.btn[1]>=44&&dlg.headFixed&&dlg.footFixed);
   await page.keyboard.press('Escape');
   for(const route of ['discover','favorites','sources','downloads','updates']){
    await page.evaluate(r=>{location.hash=r;},route);await page.waitForTimeout(60);
    const ok=await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth&&document.documentElement.scrollHeight<=innerHeight&&!!document.querySelector('.page-scroll')&&document.querySelector('.page-scroll').clientHeight>=50);
    assert.ok(ok,`${width}x${height} ${route} fits shell`);
   }
   results.push({name:`${width}x${height}: icon grid tiles, fixed header, detail action, settings sheet fit`,passed:true});
  }
  assert.deepEqual(errors,[]);
 }finally{await browser.close();}
 fs.writeFileSync(path.join(root,'artifacts/layout-test-result.json'),JSON.stringify(results,null,2));
 console.log(`PASS: ${results.length} store layout cases.`);
})().catch(error=>{console.error(error);process.exitCode=1;});
