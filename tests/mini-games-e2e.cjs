const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const {chromium}=require(process.env.MOE_PLAYWRIGHT_DIR||'/Users/linhongyi/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright');
const root=path.resolve(__dirname,'..'),base=process.env.MOE_TEST_URL||'http://127.0.0.1:8787';
const catalog=JSON.parse(fs.readFileSync(path.join(root,'data/catalog.json'),'utf8'));
const games=JSON.parse(fs.readFileSync(path.join(root,'site/games/manifest.json'),'utf8')).games;
const results=[];
const chrome=process.env.MOE_CHROME||'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
(async()=>{
 const browser=await chromium.launch({headless:true,executablePath:chrome});
 try{
  const context=await browser.newContext();const page=await context.newPage();const errors=[];page.on('pageerror',e=>errors.push(e.message));
  await page.goto(base);await page.waitForSelector('.app-card');
  for(const [width,height] of [[320,640],[360,640],[393,852],[430,932],[667,360],[844,390],[1440,900]]){
   await page.setViewportSize({width,height});
   for(const route of ['discover','games','downloads','updates','favorites','sources','app/noname','app/minimetro']){
    await page.evaluate(route=>{location.hash=route;},route);await page.waitForFunction(route=>location.hash==='#'+route,route);await page.waitForTimeout(50);
    const metrics=await page.evaluate(()=>({width:innerWidth,height:innerHeight,docW:document.documentElement.scrollWidth,docH:document.documentElement.scrollHeight,bodyH:document.body.scrollHeight,contentH:document.querySelector('.page-scroll').clientHeight}));
    assert.ok(metrics.docW<=width,JSON.stringify({route,...metrics}));assert.ok(metrics.docH<=height&&metrics.bodyH<=height,JSON.stringify({route,...metrics}));assert.ok(metrics.contentH>=50,JSON.stringify({route,...metrics}));
   }
   results.push({name:`fixed shell fits ${width}x${height}, 8 routes`,passed:true});
  }
  await page.setViewportSize({width:393,height:852});await page.goto(base+'/#games');await page.waitForSelector('.app-card');assert.equal(await page.locator('.app-card').count(),games.length);assert.equal(await page.locator('.play-button').count(),0);
  await page.locator('.app-card[data-app="minimetro"]').click();await page.waitForSelector('.play-button');assert.equal(await page.locator('.play-button').count(),1);assert.match(await page.locator('h1').innerText(),/模拟地铁/);
  await page.evaluate(()=>{location.hash='games';});await page.waitForSelector('.app-card');
  await page.getByRole('searchbox').fill('地铁');assert.equal(await page.locator('.app-card').count(),1);assert.match(await page.locator('#result-count').textContent(),/找到 1/);assert.equal(await page.getByRole('button',{name:'清除搜索'}).isVisible(),true);await page.getByRole('button',{name:'清除搜索'}).click();assert.equal(await page.locator('.app-card').count(),games.length);
  await page.screenshot({path:path.join(root,'artifacts/mini-games-mobile.png')});results.push({name:'all bundled mini games, search count and clear stay in sync',passed:true});
  for(const game of games){
   await page.goto(base+'/player.html?id='+game.id);await page.waitForFunction(()=>document.querySelector('#game-message').hidden);const frame=page.frames().find(f=>f.url().includes('/games/'+game.id+'/'));
   assert.ok(frame,game.id);assert.equal(await frame.evaluate(()=>typeof window.MoeNative),'undefined');
   await frame.evaluate(()=>{window.hostFrames=0;window.hostTicks=0;setInterval(()=>hostTicks++,20);function tick(){window.hostFrames++;requestAnimationFrame(tick);}requestAnimationFrame(tick);});await page.waitForTimeout(80);
   await page.locator('#pause-game').click();for(let n=0;n<50&&!(await frame.evaluate(()=>MoeGameHost.paused));n++)await page.waitForTimeout(20);assert.equal(await frame.evaluate(()=>MoeGameHost.paused),true);const count=await frame.evaluate(()=>window.hostFrames),ticks=await frame.evaluate(()=>window.hostTicks);await page.waitForTimeout(140);assert.equal(await frame.evaluate(()=>window.hostFrames),count,game.id+' freezes while paused');assert.equal(await frame.evaluate(()=>window.hostTicks),ticks,game.id+' timers freeze while paused');
   await page.locator('#resume-game').click();await page.waitForTimeout(100);assert.ok(await frame.evaluate(()=>window.hostFrames)>count,game.id+' resumes');
   results.push({name:`${game.id} loads actual offline bundle; pause/resume freezes animation clock`,passed:true});
  }
  await page.goto(base+'/player.html?id=../../index');await page.waitForSelector('#game-message.error');assert.match(await page.locator('#game-message').innerText(),/没有找到/);assert.equal(await page.locator('#game-frame').getAttribute('src'),null);results.push({name:'invalid mini game path is rejected',passed:true});
  assert.deepEqual(errors,[]);await context.close();
  const nativeContext=await browser.newContext({viewport:{width:393,height:852}});const nativePage=await nativeContext.newPage();
  const release=catalog.apps[0].releases[0],fixture={catalog,miniGames:games,market:null,self:{packageName:'cat.moercat.market',version:'1.1.0',versionCode:18},installed:{},source:base,preferences:{wifiOnly:false},availableBytes:8*1024**3,downloads:Array.from({length:35},(_,i)=>({...release,appId:'legado',name:'阅读 Legado',downloadId:i+1,releaseId:release.id,status:i%3===0?'running':'failed',bytes:100+i,total:release.size,url:release.downloadUrl,error:i%3===0?'':'连接中断，可重试'}))};
  await nativeContext.addInitScript(fixture=>{
   window.fixture=fixture;window.bridgeCalls=[];window.MoeNative={request(raw){const request=JSON.parse(raw);window.bridgeCalls.push(request);setTimeout(()=>{let result=structuredClone(window.fixture);if(request.method==='setDownloadPreferences'){window.fixture.preferences.wifiOnly=request.args.wifiOnly;result=true;}if(request.method==='clearCompletedDownloads'){const before=window.fixture.downloads.length;window.fixture.downloads=window.fixture.downloads.filter(d=>!['ready','failed','missing'].includes(d.status));result=before-window.fixture.downloads.length;}window.Moe.receive({id:request.id,result});},0);}};
  },fixture);
  await nativePage.goto(base+'/#downloads');await nativePage.waitForSelector('.download-card');await nativePage.locator('.page-scroll').evaluate(el=>el.scrollTop=600);const before=await nativePage.locator('.page-scroll').evaluate(el=>el.scrollTop);const headerBefore=await nativePage.locator('.page-head').boundingBox();
  await nativePage.evaluate(()=>{fixture.downloads[0].bytes+=1024*1024;Moe.event();});await nativePage.waitForTimeout(250);assert.equal(await nativePage.locator('.page-scroll').evaluate(el=>el.scrollTop),before);assert.equal((await nativePage.locator('.page-head').boundingBox()).y,headerBefore.y);assert.equal(await nativePage.evaluate(()=>window.scrollY),0);results.push({name:'download polling keeps list position and shell header fixed',passed:true});
  await nativePage.locator('#mobile-nav a[href="#sources"]').click();await nativePage.locator('#wifi-only').check();await nativePage.waitForFunction(()=>fixture.preferences.wifiOnly);assert.ok(await nativePage.evaluate(()=>bridgeCalls.some(c=>c.method==='setDownloadPreferences'&&c.args.wifiOnly)));results.push({name:'Wi-Fi preference reaches native bridge',passed:true});
  await nativePage.locator('#mobile-nav a[href="#games"]').click();await nativePage.waitForSelector('.app-card');await nativePage.locator('.app-card').first().click();await nativePage.waitForSelector('[data-action="play"]');await nativePage.locator('[data-action="play"]').click();await nativePage.waitForFunction(()=>bridgeCalls.some(c=>c.method==='playMiniGame'));results.push({name:'native mini game launch uses dedicated bridge action',passed:true});
  await nativePage.locator('#mobile-nav a[href="#downloads"]').click();await nativePage.getByRole('button',{name:'清理文件'}).click();await nativePage.locator('#confirm-delete').click();await nativePage.waitForFunction(()=>fixture.downloads.every(d=>d.status==='running'));assert.equal(await nativePage.locator('.download-card').count(),12);results.push({name:'confirmed cleanup preserves active downloads',passed:true});
  await nativePage.locator('.page-scroll').evaluate(el=>el.scrollTop=0);await nativePage.screenshot({path:path.join(root,'artifacts/downloads-fixed-mobile.png')});await nativeContext.close();
 }finally{await browser.close();fs.writeFileSync(path.join(root,'artifacts/mini-games-web-result.json'),JSON.stringify(results,null,2));}
 console.log(`PASS: ${results.length} mini game/layout cases.`);
})().catch(error=>{console.error(error);process.exitCode=1;});
