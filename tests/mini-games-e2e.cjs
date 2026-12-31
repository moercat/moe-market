const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const {chromium}=require(process.env.MOE_PLAYWRIGHT_DIR||'/Users/linhongyi/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright');
const root=path.resolve(__dirname,'..'),base=process.env.MOE_TEST_URL||'http://127.0.0.1:8787';
const catalog=JSON.parse(fs.readFileSync(path.join(root,'data/catalog.json'),'utf8'));
const games=JSON.parse(fs.readFileSync(path.join(root,'site/games/manifest.json'),'utf8')).games;
const results=[];
const chrome=process.env.MOE_CHROME||'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
async function longPress(page,locator,ms=600){
  await locator.scrollIntoViewIfNeeded();
  const box=await locator.boundingBox();
  await page.mouse.move(box.x+box.width/2,box.y+box.height/2);
  await page.mouse.down();await page.waitForTimeout(ms);await page.mouse.up();await page.waitForTimeout(100);
}

async function assertVisual(page,label){
  const m=await page.evaluate(()=>{
    const visible=el=>{if(!el)return false;const r=el.getBoundingClientRect(),s=getComputedStyle(el);return r.width>0&&r.height>0&&s.visibility!=='hidden'&&s.display!=='none';};
    const topIcons=[...document.querySelectorAll('.topbar .icon-button')].filter(visible).map(e=>{const s=getComputedStyle(e,'::before'),r=e.getBoundingClientRect();return {w:parseFloat(s.width),h:parseFloat(s.height),hit:Math.round(r.height)};});
    const primary=[...document.querySelectorAll('.primary-button,.play-button')].filter(visible).map(e=>Math.round(e.getBoundingClientRect().height));
    const aux=[...document.querySelectorAll('.soft-button,.download-pill,.market-category,.notes-toggle')].filter(e=>!e.closest('.dialog-actions')&&visible(e)).map(e=>{const s=getComputedStyle(e,'::before');return {visual:parseFloat(s.height),hit:Math.round(e.getBoundingClientRect().height)};});
    const selects=[...document.querySelectorAll('.sort-control select')].filter(visible).map(e=>Math.round(e.getBoundingClientRect().height));
    const bordered=[...document.querySelectorAll('.mini-note,.release-notice,.sync-warning,.sheet-note,.field-note,.about-plain,.source-state,.source-details,.apk-secondary,.list-hint')].filter(visible).filter(e=>['borderTopWidth','borderRightWidth','borderBottomWidth','borderLeftWidth'].some(k=>parseFloat(getComputedStyle(e)[k])>0)).map(e=>e.className);
    const cards=[...document.querySelectorAll('.download-card,.installed-row,.release-item,.panel')].filter(visible).filter(e=>{const s=getComputedStyle(e);return parseFloat(s.borderLeftWidth)>0||parseFloat(s.borderTopWidth)>0||parseFloat(s.borderRadius)>0;}).map(e=>e.className);
    return {topIcons,primary,aux,selects,bordered,cards};
  });
  for(const icon of m.topIcons){assert.ok(icon.hit>=44,label+' topbar hit '+JSON.stringify(icon));assert.ok(icon.w>=28&&icon.w<=32&&icon.h>=28&&icon.h<=32,label+' topbar base '+JSON.stringify(icon));}
  for(const h of m.primary)assert.ok(h>=40&&h<=44,label+' primary height '+h);
  for(const a of m.aux){assert.ok(a.visual>=30&&a.visual<=36,label+' aux visual '+JSON.stringify(a));assert.ok(a.hit>=40,label+' aux touch '+JSON.stringify(a));}
  for(const h of m.selects)assert.ok(h>=30&&h<=36,label+' select height '+h);
  assert.deepEqual(m.bordered,[],label+' tips and info blocks carry no borders');
  assert.deepEqual(m.cards,[],label+' list rows are not boxed cards');
}

(async()=>{
 const browser=await chromium.launch({headless:true,executablePath:chrome});
 try{
  const context=await browser.newContext();const page=await context.newPage();const errors=[];page.on('pageerror',e=>errors.push(e.message));
  await page.goto(base);await page.waitForSelector('.app-card');
  for(const [width,height] of [[320,640],[360,640],[393,852],[430,932],[667,360],[844,390],[1440,900]]){
   await page.setViewportSize({width,height});
   for(const route of ['discover','games','downloads','updates','favorites','sources','settings','installed','app/noname','app/minimetro']){
    await page.evaluate(route=>{location.hash=route;},route);await page.waitForFunction(route=>location.hash==='#'+route,route);await page.waitForTimeout(50);
    const metrics=await page.evaluate(()=>({width:innerWidth,height:innerHeight,docW:document.documentElement.scrollWidth,docH:document.documentElement.scrollHeight,bodyH:document.body.scrollHeight,contentH:document.querySelector('.page-scroll').clientHeight}));
    assert.ok(metrics.docW<=width,JSON.stringify({route,...metrics}));assert.ok(metrics.docH<=height&&metrics.bodyH<=height,JSON.stringify({route,...metrics}));assert.ok(metrics.contentH>=50,JSON.stringify({route,...metrics}));
   }
   results.push({name:`fixed shell fits ${width}x${height}, 10 routes`,passed:true});
  }
  for(const [width,height] of [[390,844],[320,640],[844,390],[1440,900]]){
    await page.setViewportSize({width,height});await page.goto(base+'/#games');await page.waitForSelector('.app-card');
    await assertVisual(page,`${width}x${height} games`);
    assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth&&document.documentElement.scrollHeight<=innerHeight),true);
    await page.screenshot({path:path.join(root,`artifacts/flow-${width}x${height}.png`)});
  }
  results.push({name:'four viewports: compact game tiles, no bordered info cards, visual hierarchy rules',passed:true});
  await page.setViewportSize({width:393,height:852});await page.goto(base+'/#games');await page.waitForSelector('.app-card');assert.equal(await page.locator('.app-card').count(),games.length);assert.equal(await page.locator('.play-button').count(),0);
  assert.equal(await page.locator('.app-card[data-action="play"]').count(),games.length);
  await longPress(page,page.locator('.app-card[data-game="minimetro"]'));
  await page.waitForSelector('#sheet-dialog[open]');
  const intro=await page.locator('#sheet-dialog').innerText();
  assert.match(intro,/模拟地铁/);assert.match(intro,/存档规则/);assert.match(intro,/内置版本/);assert.match(intro,/仅保存最佳成绩/);
  assert.equal(new URL(page.url()).hash,'#games','long press must not launch or navigate');
  await page.locator('#sheet-dialog [data-action="close-sheet"]').first().click();
  await page.waitForFunction(()=>!document.querySelector('#sheet-dialog').open);
  // the next independent tap launches the game normally
  await page.locator('.app-card[data-game="minimetro"]').click();
  await page.waitForURL('**/player.html?id=minimetro');
  await page.waitForFunction(()=>document.querySelector('#game-message').hidden);
  await page.goto(base+'/#games');await page.waitForSelector('.app-card');
  await page.getByRole('searchbox').fill('地铁');assert.equal(await page.locator('.app-card').count(),1);assert.match(await page.locator('#result-count').textContent(),/找到 1/);assert.equal(await page.getByRole('button',{name:'清除搜索'}).isVisible(),true);await page.getByRole('button',{name:'清除搜索'}).click();assert.equal(await page.locator('.app-card').count(),games.length);
  await page.screenshot({path:path.join(root,'artifacts/mini-games-mobile.png')});results.push({name:'all bundled mini games, direct launch tiles, long-press intro (next tap works), search count and clear stay in sync',passed:true});
  // web player: tapping a game enters the independent full-bleed player; host controls stay compact.
  await page.locator('.app-card[data-game="minimetro"]').click();await page.waitForURL('**/player.html?id=minimetro');
  await page.waitForFunction(()=>document.querySelector('#game-message').hidden);assert.match(await page.locator('#game-title').innerText(),/模拟地铁/);
  const playerLayout=await page.evaluate(()=>{const f=document.querySelector('#game-frame').getBoundingClientRect(),b=document.querySelector('#pause-game'),pb=getComputedStyle(b,'::before'),r=b.getBoundingClientRect();return {frame:[Math.round(f.left),Math.round(f.top),Math.round(f.width),Math.round(f.height)],expected:[0,0,innerWidth,innerHeight],pauseHit:Math.round(r.height),pauseVisual:{w:parseFloat(pb.width),h:parseFloat(pb.height)},hasOldHeader:!!document.querySelector('header')};});
  assert.equal(playerLayout.hasOldHeader,false,'player has no persistent host header stealing game space');
  assert.deepEqual(playerLayout.frame,playerLayout.expected,'game iframe fills the whole viewport');
  assert.ok(playerLayout.pauseHit>=44,JSON.stringify(playerLayout));
  assert.ok(playerLayout.pauseVisual.h>=30&&playerLayout.pauseVisual.h<=36&&playerLayout.pauseVisual.w>=56,JSON.stringify(playerLayout));
  await page.evaluate(()=>{const s=document.documentElement.style;s.setProperty('--safe-top','44px');s.setProperty('--safe-right','20px');s.setProperty('--safe-bottom','34px');s.setProperty('--safe-left','16px');});
  const safeHost=await page.evaluate(()=>{const r=document.querySelector('#pause-game').getBoundingClientRect();return {top:r.top,right:innerWidth-r.right};});
  assert.ok(safeHost.top>=44&&safeHost.right>=20,JSON.stringify(safeHost));
  await page.locator('#pause-game').click();await page.waitForSelector('#pause-menu:not([hidden])');
  assert.match(await page.locator('#pause-save-hint').innerText(),/仅保存最佳成绩/);
  const safePause=await page.evaluate(()=>{const c=document.querySelector('.pause-card').getBoundingClientRect(),r=document.querySelector('#pause-menu').getBoundingClientRect();return {inside:c.left>=16-0.5&&c.right<=innerWidth-20+0.5&&c.top>=44-0.5&&c.bottom<=innerHeight-34+0.5,hugs:c.height<innerHeight,bodyScrollable:getComputedStyle(document.querySelector('#pause-view')).overflowY==='auto'};});
  assert.ok(safePause.inside&&safePause.hugs&&safePause.bodyScrollable,JSON.stringify(safePause));
  await page.evaluate(()=>{const s=document.documentElement.style;['--safe-top','--safe-right','--safe-bottom','--safe-left'].forEach(k=>s.removeProperty(k));});
  for(const [width,height] of [[320,640],[844,390]]){
    await page.setViewportSize({width,height});
    const fit=await page.evaluate(()=>{const c=document.querySelector('.pause-card').getBoundingClientRect(),h=document.querySelector('.pause-head').getBoundingClientRect(),f=document.querySelector('#pause-actions').getBoundingClientRect();return {inside:c.left>=-0.5&&c.right<=innerWidth+0.5&&c.top>=-0.5&&c.bottom<=innerHeight+0.5,headFixed:h.top>=c.top-1,footFixed:f.bottom<=c.bottom+1,scrollable:getComputedStyle(document.querySelector('#pause-view')).overflowY};});
    assert.ok(fit.inside&&fit.headFixed&&fit.footFixed&&fit.scrollable==='auto',JSON.stringify({width,height,...fit}));
    const pauseBtns=await page.evaluate(()=>[...document.querySelectorAll('.pause-foot:not([hidden]) button')].filter(b=>b.getBoundingClientRect().width>0).map(b=>Math.round(b.getBoundingClientRect().height)));
    assert.ok(pauseBtns.length>0&&pauseBtns.every(h=>h>=38&&h<=44),JSON.stringify({width,height,pauseBtns}));
  }
  await page.setViewportSize({width:393,height:852});
  await page.locator('#exit-game').click();await page.waitForSelector('#confirm-view:not([hidden])');
  assert.match(await page.locator('#confirm-text').innerText(),/模拟地铁/);assert.match(await page.locator('#confirm-text').innerText(),/未保存/);
  await page.screenshot({path:path.join(root,'artifacts/mini-games-pause-confirm.png')});
  await page.keyboard.press('Escape');await page.waitForSelector('#pause-view:not([hidden])');
  assert.equal(await page.locator('#confirm-view').isVisible(),false,'Escape closes only the confirmation layer');
  assert.equal(await page.locator('#pause-menu').isVisible(),true);
  await page.locator('#exit-game').click();await page.waitForSelector('#confirm-view:not([hidden])');
  await page.locator('#confirm-cancel').click();await page.waitForSelector('#pause-view:not([hidden])');
  await page.locator('#reload-game').click();await page.waitForSelector('#confirm-view:not([hidden])');assert.match(await page.locator('#confirm-ok').innerText(),/重新载入/);
  await page.locator('#confirm-cancel').click();
  await page.locator('#exit-game').click();await page.locator('#confirm-ok').click();await page.waitForURL('**/#games');
  await page.waitForSelector('.recent-section');assert.match(await page.locator('.recent-section').innerText(),/模拟地铁/);
  results.push({name:'web player launches directly, recent games preserved, pause/exit/reload confirmations show save hints',passed:true});
  for(const game of games){
   await page.goto(base+'/player.html?id='+game.id);await page.waitForFunction(()=>document.querySelector('#game-message').hidden);const frame=page.frames().find(f=>f.url().includes('/games/'+game.id+'/'));
   assert.ok(frame,game.id);assert.equal(await frame.evaluate(()=>typeof window.MoeNative),'undefined');
   await frame.evaluate(()=>{window.hostFrames=0;window.hostTicks=0;setInterval(()=>hostTicks++,20);function tick(){window.hostFrames++;requestAnimationFrame(tick);}requestAnimationFrame(tick);});await page.waitForTimeout(80);
   await page.locator('#pause-game').click();for(let n=0;n<50&&!(await frame.evaluate(()=>MoeGameHost.paused));n++)await page.waitForTimeout(20);assert.equal(await frame.evaluate(()=>MoeGameHost.paused),true);const count=await frame.evaluate(()=>window.hostFrames),ticks=await frame.evaluate(()=>window.hostTicks);await page.waitForTimeout(140);assert.equal(await frame.evaluate(()=>window.hostFrames),count,game.id+' freezes while paused');assert.equal(await frame.evaluate(()=>window.hostTicks),ticks,game.id+' timers freeze while paused');
   await page.locator('#resume-game').click();await page.waitForTimeout(100);assert.ok(await frame.evaluate(()=>window.hostFrames)>count,game.id+' resumes');
   results.push({name:`${game.id} loads actual offline bundle; pause/resume freezes animation clock`,passed:true});
  }
  await page.goto(base+'/player.html?id=../../index');await page.waitForSelector('#game-message.error');assert.match(await page.locator('#game-message').innerText(),/没有找到/);assert.equal(await page.locator('#game-frame').getAttribute('src'),null);assert.equal(await page.locator('#message-back').isVisible(),true);results.push({name:'invalid mini game path is rejected with a return path',passed:true});
  assert.deepEqual(errors,[]);await context.close();
  const nativeContext=await browser.newContext({viewport:{width:393,height:852}});const nativePage=await nativeContext.newPage();
  const release=catalog.apps[0].releases[0],fixture={catalog,miniGames:games,market:null,self:{packageName:'cat.moercat.market',version:'1.1.0',versionCode:18},installed:{[release.packageName]:{versionCode:1,version:'1.0.0'}},source:base,preferences:{wifiOnly:false},availableBytes:8*1024**3,downloads:Array.from({length:35},(_,i)=>({...release,appId:'legado',name:'阅读 Legado',downloadId:i+1,releaseId:release.id,status:i%3===0?'running':'failed',bytes:100+i,total:release.size,url:release.downloadUrl,error:i%3===0?'':'连接中断，可重试'}))};
  const nativeErrors=[];nativePage.on('pageerror',e=>nativeErrors.push(e.message));
  await nativeContext.addInitScript(fixture=>{
   window.fixture=fixture;window.bridgeCalls=[];window.MoeNative={request(raw){const request=JSON.parse(raw);window.bridgeCalls.push(request);setTimeout(()=>{let result=structuredClone(window.fixture);if(request.method==='setDownloadPreferences'){window.fixture.preferences.wifiOnly=request.args.wifiOnly;result=true;}if(request.method==='clearCompletedDownloads'){const before=window.fixture.downloads.length;window.fixture.downloads=window.fixture.downloads.filter(d=>!['ready','failed','missing'].includes(d.status));result=before-window.fixture.downloads.length;}if(request.method==='delete'){window.fixture.downloads=window.fixture.downloads.filter(d=>d.downloadId!==request.args.downloadId);result=true;}if(request.method==='open'||request.method==='playMiniGame'||request.method==='uninstall'){result=true;}window.Moe.receive({id:request.id,result});},0);}};
  },fixture);
  await nativePage.goto(base+'/#downloads');await nativePage.waitForSelector('.download-card');await assertVisual(nativePage,'native downloads');await nativePage.locator('.page-scroll').evaluate(el=>el.scrollTop=600);const before=await nativePage.locator('.page-scroll').evaluate(el=>el.scrollTop);const headerBefore=await nativePage.locator('.page-head').boundingBox();
  await nativePage.evaluate(()=>{fixture.downloads[0].bytes+=1024*1024;Moe.event();});await nativePage.waitForTimeout(250);assert.equal(await nativePage.locator('.page-scroll').evaluate(el=>el.scrollTop),before);assert.equal((await nativePage.locator('.page-head').boundingBox()).y,headerBefore.y);assert.equal(await nativePage.evaluate(()=>window.scrollY),0);results.push({name:'download polling keeps list position and shell header fixed',passed:true});
  // tapping a task expands its details; long press enters batch selection without triggering the tap action.
  await nativePage.locator('.download-card[data-download="2"]').click();await nativePage.waitForFunction(()=>document.querySelector('.download-card[data-download="2"]').getAttribute('aria-expanded')==='true');
  assert.match(await nativePage.locator('.download-card[data-download="2"]').innerText(),/连接中断，可重试/);
  await nativePage.locator('.download-card[data-download="2"]').click();
  await longPress(nativePage,nativePage.locator('.download-card[data-download="2"]'));
  await nativePage.waitForSelector('.selection-bar');assert.equal(await nativePage.locator('.download-card.selected').count(),1);assert.match(await nativePage.locator('.selection-bar').innerText(),/已选 1 项/);
  await nativePage.locator('.download-card[data-download="3"]').click();assert.equal(await nativePage.locator('.download-card.selected').count(),2);assert.match(await nativePage.locator('.selection-bar').innerText(),/已选 2 项/);
  await nativePage.locator('.download-card[data-download="3"]').click();assert.equal(await nativePage.locator('.download-card.selected').count(),1);
  await nativePage.getByRole('button',{name:'清理 1'}).click();await nativePage.waitForSelector('#confirm-dialog[open]');assert.match(await nativePage.locator('#confirm-dialog').innerText(),/清理所选/);
  await nativePage.locator('#confirm-delete').click();await nativePage.waitForFunction(()=>window.fixture.downloads.length===34);assert.equal(await nativePage.locator('.selection-bar').count(),0);results.push({name:'download task tap expands details; long press batch-selects and confirmed cleanup removes only selected task',passed:true});
  await nativePage.locator('#mobile-nav a[href="#sources"]').click();await nativePage.waitForSelector('.account-links');await nativePage.locator('.account-links a[href="#settings"]').click();await nativePage.waitForURL('**/#settings');
  await nativePage.waitForSelector('#wifi-only');await assertVisual(nativePage,'native settings');await nativePage.locator('#wifi-only').check();await nativePage.waitForFunction(()=>fixture.preferences.wifiOnly);assert.ok(await nativePage.evaluate(()=>bridgeCalls.some(c=>c.method==='setDownloadPreferences'&&c.args.wifiOnly)));assert.match(await nativePage.locator('main').innerText(),/安装包缓存/);results.push({name:'settings page exposes Wi-Fi preference and cache management; preference reaches native bridge',passed:true});
  await nativePage.goto(base+'/#installed');await nativePage.waitForSelector('.installed-row');await assertVisual(nativePage,'native installed');assert.match(await nativePage.locator('.installed-row').innerText(),/阅读 Legado/);assert.match(await nativePage.locator('.installed-row').innerText(),/可更新至/);
  await longPress(nativePage,nativePage.locator('.installed-row').first());await nativePage.waitForSelector('#sheet-dialog[open]');assert.match(await nativePage.locator('#sheet-dialog').innerText(),/管理已安装应用/);assert.match(await nativePage.locator('#sheet-dialog').innerText(),/可更新至/);assert.match(await nativePage.locator('#sheet-dialog').innerText(),/卸载/);
  await nativePage.locator('#sheet-dialog [data-action="uninstall"]').click();
  await nativePage.waitForFunction(()=>window.bridgeCalls.some(c=>c.method==='uninstall'&&c.args.packageName==='com.legado.app.release'));
  await nativePage.waitForFunction(()=>!document.querySelector('#sheet-dialog')?.open);
  assert.equal(await nativePage.locator('#sheet-dialog').evaluate(el=>el.open),false);assert.equal(new URL(nativePage.url()).hash,'#installed');
  results.push({name:'installed page shows actual version/status; long press management sheet handles uninstall without confusing normal open',passed:true});
  await nativePage.goto(base+'/#downloads');await nativePage.waitForSelector('.download-card');
  await nativePage.getByRole('button',{name:'清理文件'}).click();await nativePage.locator('#confirm-delete').click();await nativePage.waitForFunction(()=>fixture.downloads.every(d=>d.status==='running'));assert.equal(await nativePage.locator('.download-card').count(),12);results.push({name:'confirmed cleanup preserves active downloads',passed:true});
  await nativePage.locator('.page-scroll').evaluate(el=>el.scrollTop=0);await nativePage.screenshot({path:path.join(root,'artifacts/downloads-fixed-mobile.png')});assert.deepEqual(nativeErrors,[]);await nativeContext.close();
 }finally{await browser.close();fs.writeFileSync(path.join(root,'artifacts/mini-games-web-result.json'),JSON.stringify(results,null,2));}
 console.log(`PASS: ${results.length} mini game/layout cases.`);
})().catch(error=>{console.error(error);process.exitCode=1;});
