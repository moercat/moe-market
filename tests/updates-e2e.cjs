const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const root = path.resolve(__dirname, '..');
const base = process.env.MOE_TEST_URL || 'http://127.0.0.1:8787';
const { chromium } = require(process.env.MOE_PLAYWRIGHT_DIR || '/Users/linhongyi/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright');
const chrome = process.env.MOE_CHROME || '/Users/linhongyi/Library/Caches/ms-playwright/chromium-1217/chrome-mac-arm64/Google Chrome for Testing.app/Contents/MacOS/Google Chrome for Testing';
const seed = JSON.parse(fs.readFileSync(path.join(root, 'data/catalog.json'), 'utf8'));
const copy = value => JSON.parse(JSON.stringify(value));
const stablePackage = 'com.legado.app.release';
const previewPackage = 'com.legado.app.debug';
function release(packageName, versionCode) {
  return {...copy(seed.apps[0].releases[0]), id:`${packageName}-${versionCode}`, packageName, versionCode, version:`1.${versionCode}`, sha256:String(versionCode).padStart(64,'0'), channel:packageName===previewPackage?'preview':'stable'};
}
function fixture(releases, installed = {}) {
  const catalog = copy(seed);
  catalog.apps = [{...catalog.apps[0], releases}];
  return {catalog, installed, downloads:[], source:base, market:null};
}
async function go(page, hash) {await page.evaluate(hash=>{location.hash=hash;},hash);await page.waitForFunction(hash=>location.hash==='#'+hash,hash);await page.waitForTimeout(80);}
async function snapRects(page,selectors){
  return page.evaluate(selectors=>{
    const out={};
    for(const sel of selectors){
      out[sel]=[...document.querySelectorAll(sel)].filter(el=>{const r=el.getBoundingClientRect(),s=getComputedStyle(el);return r.width>1&&r.height>1&&s.visibility!=='hidden'&&s.display!=='none';}).slice(0,12).map(el=>{const r=el.getBoundingClientRect();return [r.x,r.y,r.width,r.height].map(v=>Math.round(v*10)/10);});
    }
    return out;
  },selectors);
}
function assertRectsStable(before,after,label,tolerance=1){
  assert.deepEqual(Object.keys(before),Object.keys(after));
  for(const sel of Object.keys(before)){
    assert.equal(before[sel].length,after[sel].length,`${label}: visible count changed for ${sel}`);
    for(let i=0;i<before[sel].length;i++)for(let j=0;j<4;j++){
      assert.ok(Math.abs(before[sel][i][j]-after[sel][i][j])<=tolerance,`${label}: ${sel}[${i}] moved/changed ${JSON.stringify(before[sel][i])} -> ${JSON.stringify(after[sel][i])}`);
    }
  }
}
const PAGE_UNDERLAY=['.topbar','.mobile-brand','.mobile-nav .nav-item','.page-head','.account-links','.account-links a','.source-panel','.source-panel .button-row .soft-button','.settings-panel','.settings-panel .button-row button','.settings-panel .info-rows','.self-update-card','.self-update-card button','.installed-summary','.update-section','.back-link','.detail-hero','.detail-identity','.detail-actions .primary-button','.detail-stats','.version-stat','.panel','.detail-grid'];

(async()=>{
  const browser = await chromium.launch({headless:true,...(fs.existsSync(chrome)?{executablePath:chrome}:{})});
  const results = [];
  async function test(name, data, check) {
    const context = await browser.newContext({viewport:{width:393,height:852}});
    const page = await context.newPage();
    page.setDefaultTimeout(6000);
    const errors = [];
    page.on('pageerror', error => errors.push(error.message));
    await context.addInitScript(data=>{
      window.fixture=structuredClone(data);
      window.bridgeCalls=[];
      window.MoeNative={request(raw){
        const request=JSON.parse(raw);
        window.bridgeCalls.push(request);
        setTimeout(()=>{
          let result=structuredClone(window.fixture),error;
          if(request.method==='sync'||request.method==='setSource'){
            if(request.method==='setSource'&&request.args.url.includes('bad'))error='应用源同步失败：应用源返回 404，请检查下载站地址。';
            else if(request.method==='setSource')window.fixture.source=request.args.url.replace(/\/$/,'');
          }
          if(request.method==='download'){
            if((window.fixture.failures||[]).includes(request.args.appId))error='此应用下载失败';
            else{
              const app=window.fixture.catalog.apps.find(a=>a.id===request.args.appId);
              const release=app.releases.find(r=>r.id===request.args.releaseId);
              window.fixture.downloads.push({...release,appId:app.id,releaseId:release.id,downloadId:window.fixture.downloads.length+1,status:'pending',bytes:0,total:release.size,error:''});
              result=true;
            }
          }
          if(request.method==='updateSelf'){
            const m=window.fixture.market;
            window.fixture.downloads.push({...m,id:`moe-market-${m.versionCode}`,releaseId:`moe-market-${m.versionCode}`,appId:'moe-market',name:'喵仓',downloadId:window.fixture.downloads.length+1,status:'pending',bytes:0,total:m.size,error:'',version:m.version});
            result=true;
          }
          if(request.method==='clearCompletedDownloads'){
            const before=window.fixture.downloads.length;
            window.fixture.downloads=window.fixture.downloads.filter(d=>!['ready','failed','missing'].includes(d.status));
            result=before-window.fixture.downloads.length;
          }
          if(request.method==='delete'){window.fixture.downloads=window.fixture.downloads.filter(d=>d.downloadId!==request.args.downloadId);result=true;}
          if(request.method==='open'||request.method==='setDownloadPreferences')result=true;
          window.Moe.receive({id:request.id,result,error});
        },0);
      }};
    },data);
    try{
      await page.goto(base + '/#updates');
      await page.waitForFunction(()=>document.querySelector('#connection-text').textContent==='应用源已连接');
      await check(page);
      assert.deepEqual(errors,[],'No JavaScript errors');
      results.push({name,passed:true});console.log('PASS:',name);
    }catch(error){results.push({name,passed:false,error:error.message,runtimeErrors:errors});console.log('FAIL:',name,error.message.split('\n')[0],errors);}
    finally{await context.close();}
  }
  try{
    await test('installed latest version renders without a crash',fixture([release(stablePackage,100)],{[stablePackage]:{versionCode:100,version:'1.100'}}),async page=>{
      await page.waitForSelector('.installed-summary');
      assert.match(await page.locator('.installed-summary').innerText(),/已安装 1 款/);
      assert.match(await page.locator('.empty').innerText(),/当前无需更新/);
      await go(page,'installed');
      await page.waitForSelector('.installed-row');
      assert.match(await page.locator('.installed-row').innerText(),/1\.100/);
      assert.match(await page.locator('.installed-row').innerText(),/已是最新版本/);
    });
    await test('stable and preview packages never compare version codes',fixture([release(stablePackage,200),release(previewPackage,20)],{[previewPackage]:{versionCode:20,version:'1.20'}}),async page=>{
      assert.equal(await page.locator('.update-card').count(),0);
      await page.waitForSelector('.installed-summary');
      assert.match(await page.locator('.empty').innerText(),/当前无需更新/);
      await go(page,'installed');
      await page.waitForSelector('.installed-row');
      assert.match(await page.locator('.installed-row').innerText(),/1\.20/);
      await go(page,'discover');
      await page.waitForSelector('.app-card');
      assert.match(await page.locator('.app-card').first().innerText(),/已装|更新/);
      await page.locator('.app-card').first().click();
      await page.waitForSelector('.detail-actions .primary-button');
      assert.equal(await page.locator('.detail-actions .primary-button').innerText(),'打开');
      assert.equal(await page.locator('.detail-actions .primary-button').getAttribute('data-release'),`${previewPackage}-20`);
    });
    await test('two installed channels update only the older matching package',fixture([release(stablePackage,200),release(previewPackage,50)],{[stablePackage]:{versionCode:200,version:'1.200'},[previewPackage]:{versionCode:10,version:'1.10'}}),async page=>{
      await page.waitForSelector('.update-card');
      assert.equal(await page.locator('.update-card').count(),1);
      assert.equal(await page.locator('.update-card .download-controls button').getAttribute('data-release'),`${previewPackage}-50`);
      await go(page,'installed');
      await page.waitForSelector('.installed-row');
      assert.match(await page.locator('.installed-row').filter({hasText:'1.200'}).innerText(),/1\.200/);
      assert.match(await page.locator('.installed-row').filter({hasText:'1.10'}).innerText(),/可更新至 v1\.50/);
    });
    await test('no installed apps has an accurate empty state',fixture([release(stablePackage,100)]),async page=>{
      assert.match(await page.locator('.empty').innerText(),/还没有安装/);
      assert.doesNotMatch(await page.locator('.empty').innerText(),/已经是最新/);
      assert.equal(await page.locator('.installed-summary').count(),0);
    });
    await test('installed package remains visible before its first release',fixture([],{[stablePackage]:{versionCode:50,version:'1.50'}}),async page=>{
      await go(page,'installed');
      await page.waitForSelector('.installed-row');
      assert.match(await page.locator('.installed-row').innerText(),/1\.50/);
      assert.match(await page.locator('main').innerText(),/暂无可用版本/);
    });
    const batch=fixture([release(stablePackage,100)],{[stablePackage]:{versionCode:1,version:'1.1'},'com.libnoname.noname':{versionCode:1,version:'1.1'}});
    batch.catalog.apps.push({...copy(seed.apps[1]),releases:[release('com.libnoname.noname',200)]});
    batch.failures=['legado'];
    await test('batch update continues after one app fails',batch,async page=>{
      await page.getByRole('button',{name:'全部更新',exact:true}).click();
      await page.waitForFunction(()=>window.bridgeCalls.filter(c=>c.method==='download').length===2);
      assert.match(await page.locator('#toast').innerText(),/1.*失败/);
      assert.equal(await page.evaluate(()=>window.fixture.downloads[0].appId),'noname');
    });
    const queued=fixture([release(stablePackage,100)],{[stablePackage]:{versionCode:1,version:'1.1'}});
    queued.downloads=[{...release(stablePackage,100),releaseId:`${stablePackage}-100`,appId:'legado',downloadId:7,status:'ready',bytes:100,total:100,error:''}];
    await test('batch update does not re-download an APK already ready to install',queued,async page=>{
      await page.waitForSelector('.update-card');
      assert.equal(await page.getByRole('button',{name:'全部更新',exact:true}).count(),0);
      assert.equal(await page.locator('.update-card .download-controls button').innerText(),'安装');
      assert.match(await page.locator('.update-card').innerText(),/已下载并通过校验/);
    });
    const active=copy(queued);active.downloads[0].status='running';active.downloads[0].bytes=40;
    await test('batch update skips an APK already downloading',active,async page=>{
      await page.waitForSelector('.update-card');
      assert.equal(await page.getByRole('button',{name:'全部更新',exact:true}).count(),0);
      assert.equal(await page.locator('.update-card .download-controls button').innerText(),'下载中');
      assert.match(await page.locator('.update-card .update-task').innerText(),/正在下载/);
      const row=await page.evaluate(()=>{const ps=getComputedStyle,c=document.querySelector('.update-card'),b=c.querySelector('.download-pill'),pb=ps(b,'::before');return {borderLeft:parseFloat(ps(c).borderLeftWidth),radius:ps(c).borderRadius,auxVisual:parseFloat(pb.height),auxHit:Math.round(b.getBoundingClientRect().height)};});
      assert.equal(row.borderLeft,0);assert.equal(row.radius,'0px');assert.ok(row.auxVisual>=30&&row.auxVisual<=36&&row.auxHit>=44,JSON.stringify(row));
    });
    await test('320px navigation fits and exposes the update badge',fixture([release(stablePackage,100)],{[stablePackage]:{versionCode:1,version:'1.1'}}),async page=>{
      await page.setViewportSize({width:320,height:740});
      await page.waitForSelector('.update-card');
      assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true);
      const badge=page.locator('#mobile-nav .update-count');
      assert.equal(await badge.isVisible(),true);
      for(const link of await page.locator('#mobile-nav a').all()){
        const box=await link.boundingBox();assert.ok(box.x>=0&&box.x+box.width<=321,'Navigation tap target stays in viewport');
      }
      await page.screenshot({path:path.join(root,'artifacts/updates-mobile-320.png'),fullPage:true});
    });
    await test('built-in source buttons request Tencent and GitHub explicitly',fixture([release(stablePackage,100)]),async page=>{
      for(const [name,url] of [['腾讯云','https://124.220.71.133/moe-market'],['GitHub','https://moercat.github.io/moe-market']]){
        await go(page,'sources');
        await page.getByRole('button',{name:'设置地址',exact:true}).click();
        await page.getByRole('button',{name,exact:true}).click();
        await page.waitForFunction(url=>window.bridgeCalls.some(c=>c.method==='setSource'&&c.args.url===url),url);
        await page.waitForFunction(()=>!document.querySelector('#settings-dialog').open);
      }
    });
    await test('source dialog keeps input and old source on failure, then recovers',fixture([release(stablePackage,100)]),async page=>{
      await go(page,'sources');
      const oldSource=await page.evaluate(()=>window.fixture.source);
      const sourceUnderlay=await snapRects(page,PAGE_UNDERLAY);
      await page.getByRole('button',{name:'设置地址',exact:true}).click();
      await page.waitForSelector('#settings-dialog[open]');await page.waitForTimeout(220);
      assert.equal(await page.locator('#settings-dialog .dialog-heading h2').innerText(),'应用源');
      assert.equal(await page.locator('#settings-dialog .dialog-footer [data-action="close-settings"]').innerText(),'取消');
      assertRectsStable(sourceUnderlay,await snapRects(page,PAGE_UNDERLAY),'source dialog open keeps sources boxes');
      await page.locator('#settings-dialog .dialog-footer [data-action="close-settings"]').click();
      await page.waitForFunction(()=>!document.querySelector('#settings-dialog').open);await page.waitForTimeout(50);
      assertRectsStable(sourceUnderlay,await snapRects(page,PAGE_UNDERLAY),'source cancel keeps sources boxes');
      assert.equal(await page.evaluate(()=>window.fixture.source),oldSource,'canceling keeps the old source');
      await page.getByRole('button',{name:'设置地址',exact:true}).click();
      await page.waitForSelector('#settings-dialog[open]');
      assert.match(await page.locator('#source-current-url').innerText(),/127\.0\.0\.1/);
      const bad=base+'/bad-source';
      await page.locator('#source-url').fill(bad);
      await page.getByRole('button',{name:/保存并同步/}).click();
      await page.waitForFunction(()=>document.querySelector('#source-error').textContent.includes('404'));
      assert.equal(await page.locator('#settings-dialog').evaluate(el=>el.open),true);
      assert.equal(await page.locator('#source-url').inputValue(),bad,'typed input survives a failed sync');
      assert.equal(await page.evaluate(()=>window.fixture.source),oldSource,'native source stays unchanged when switching fails');
      assert.equal(await page.locator('#source-details').evaluate(el=>el.hidden),false,'error details expand on demand');
      await page.screenshot({path:path.join(root,'artifacts/source-dialog-error.png')});
      await page.keyboard.press('Escape');
      await page.waitForFunction(()=>!document.querySelector('#settings-dialog').open);
      assert.equal(await page.evaluate(()=>window.fixture.source),oldSource,'closing the dialog keeps the old source');
      await page.getByRole('button',{name:'设置地址',exact:true}).click();
      await page.locator('#source-url').fill(base);
      await page.getByRole('button',{name:/保存并同步/}).click();
      await page.waitForFunction(()=>!document.querySelector('#settings-dialog').open);
    });
    await test('background catalog changes repaint cards without download changes',fixture([release(stablePackage,100)]),async page=>{
      await go(page,'discover');
      await page.waitForSelector('.app-card');
      await page.evaluate(()=>{window.fixture.catalog.apps[0].summary='后台新目录已显示';window.Moe.event();});
      await page.waitForFunction(()=>document.querySelector('.app-card').textContent.includes('后台新目录已显示'));
    });
    const selfMarket={packageName:'cat.moercat.market',versionCode:7,version:'1.0.6',size:80000,minSdk:26,sha256:'a'.repeat(64),signerSha256:'b'.repeat(64),downloadUrl:'https://github.com/moercat/moe-market/releases/download/v1.0.6/miaocang-1.0.6.apk',notes:['喵仓自更新测试']};
    const selfUpdateFixture=fixture([release(stablePackage,100)],{[stablePackage]:{versionCode:100,version:'1.100'}});
    selfUpdateFixture.self={packageName:'cat.moercat.market',versionCode:6,version:'1.0.5'};
    selfUpdateFixture.market=selfMarket;
    await test('self update is separated from normal apps and triggers updateSelf from its dialog',selfUpdateFixture,async page=>{
      await page.waitForSelector('.self-update-card');
      assert.match(await page.locator('.self-update-card').innerText(),/喵仓/);
      assert.match(await page.locator('.self-update-card').innerText(),/v1\.0\.5 → v1\.0\.6/);
      assert.equal(await page.locator('.update-card').count(),0,'self update is not mixed into normal update cards');
      assert.equal(await page.locator('#mobile-nav .update-count').innerText(),'1');
      const selfUnderlay=await snapRects(page,PAGE_UNDERLAY);
      await page.locator('.self-update-card button').click();
      await page.waitForSelector('#self-update-dialog[open]');await page.waitForTimeout(220);
      assertRectsStable(selfUnderlay,await snapRects(page,PAGE_UNDERLAY),'self update dialog open keeps update center boxes');
      await page.screenshot({path:path.join(root,'artifacts/no-reflow-self-update.png')});
      const dialogText=await page.locator('#self-update-dialog').innerText();
      assert.match(dialogText,/当前 v1\.0\.5 → 目标 v1\.0\.6/);assert.match(dialogText,/喵仓自更新测试/);assert.match(dialogText,/安装包大小/);
      const visual=await page.evaluate(()=>{const ps=getComputedStyle,d=document.querySelector('#self-update-dialog'),actions=[...d.querySelectorAll('.dialog-footer button')];return {actions:actions.map(b=>Math.round(b.getBoundingClientRect().height)),tips:[...d.querySelectorAll('.release-notice,.info-rows')].filter(e=>e.getBoundingClientRect().width>0).map(e=>['borderTopWidth','borderLeftWidth'].map(k=>parseFloat(ps(e)[k]))),cardBorder:parseFloat(ps(document.querySelector('.self-update-card')).borderTopWidth)};});
      assert.ok(visual.actions.every(h=>h>=40&&h<=44),JSON.stringify(visual));assert.ok(visual.tips.every(v=>v.every(x=>x===0)),JSON.stringify(visual));assert.equal(visual.cardBorder,0);
      const compact=await page.evaluate(()=>{const d=document.querySelector('#self-update-dialog'),b=d.querySelector('.dialog-body'),r=d.getBoundingClientRect();return {height:r.height,viewport:innerHeight,scrollHeight:b.scrollHeight,clientHeight:b.clientHeight};});
      assert.ok(compact.height<compact.viewport,JSON.stringify(compact));
      assert.ok(compact.scrollHeight<=compact.clientHeight+2,'short self update content hugs and does not scroll');
      await page.screenshot({path:path.join(root,'artifacts/self-update-dialog.png')});
      await page.locator('#self-update-dialog [data-action="close-self-update"]').first().click();
      await page.waitForFunction(()=>!document.querySelector('#self-update-dialog').open);
      await page.waitForTimeout(60);
      assertRectsStable(selfUnderlay,await snapRects(page,PAGE_UNDERLAY),'self update dialog close keeps update center boxes');
      assert.equal(await page.evaluate(()=>window.bridgeCalls.some(c=>c.method==='updateSelf')),false,'canceling does not start a download');
      await page.locator('.self-update-card button').click();await page.waitForSelector('#self-update-dialog[open]');
      await page.locator('#self-update-dialog [data-action="self-download"]').click();
      await page.waitForFunction(()=>window.bridgeCalls.some(c=>c.method==='updateSelf'));
      await page.waitForFunction(()=>location.hash==='#downloads'&&document.querySelector('.download-card'));
      assert.match(await page.locator('.download-card').innerText(),/喵仓/);
    });
    const queuedSelf=fixture([release(stablePackage,100)],{[stablePackage]:{versionCode:100,version:'1.100'}});
    queuedSelf.self={packageName:'cat.moercat.market',versionCode:6,version:'1.0.5'};
    queuedSelf.market=selfMarket;
    queuedSelf.downloads=[{...selfMarket,id:'moe-market-7',releaseId:'moe-market-7',appId:'moe-market',name:'喵仓',downloadId:1,status:'running',bytes:40000,total:selfMarket.size,error:'',version:selfMarket.version}];
    await test('self update dialog links an existing task instead of starting a duplicate',queuedSelf,async page=>{
      await page.waitForSelector('.self-update-card');
      await page.locator('.self-update-card button').click();
      await page.waitForSelector('#self-update-dialog[open]');
      const dialogText=await page.locator('#self-update-dialog').innerText();
      assert.match(dialogText,/正在下载 50%/);
      assert.equal(await page.locator('#self-update-dialog [data-action="self-download"]').innerText(),'查看下载任务');
      await page.locator('#self-update-dialog [data-action="self-download"]').click();
      await page.waitForFunction(()=>location.hash==='#downloads'&&document.querySelector('.download-card'));
      assert.equal(await page.evaluate(()=>window.bridgeCalls.some(c=>c.method==='updateSelf')),false,'no duplicate updateSelf call');
    });
    const versionFixture=fixture([release(stablePackage,100),release(stablePackage,50)]);
    await test('version history selects the exact release and closing never initiates a download',versionFixture,async page=>{
      await go(page,'app/legado');
      await page.waitForSelector('.version-stat');
      const detailUnderlay=await snapRects(page,PAGE_UNDERLAY);
      await page.locator('.version-stat').click();
      await page.waitForSelector('#releases-dialog[open]');await page.waitForTimeout(220);
      assertRectsStable(detailUnderlay,await snapRects(page,PAGE_UNDERLAY),'version history open keeps detail boxes');
      assert.equal(await page.locator('#releases-dialog .release-item').count(),2);
      const selected='com.legado.app.release-50';
      await page.locator(`#releases-dialog .release-select[data-release="${selected}"]`).click();
      await page.waitForFunction(()=>window.bridgeCalls.some(c=>c.method==='download'));
      const calls=await page.evaluate(()=>window.bridgeCalls.filter(c=>c.method==='download'));
      assert.equal(calls.length,1);
      assert.equal(calls[0].args.appId,'legado');
      assert.equal(calls[0].args.releaseId,selected);
      await page.waitForFunction(()=>!document.querySelector('#releases-dialog').open);
      await go(page,'app/legado');
      await page.waitForSelector('.version-stat');
      const detailUnderlay2=await snapRects(page,PAGE_UNDERLAY);
      await page.locator('.version-stat').click();
      await page.waitForSelector('#releases-dialog[open]');await page.waitForTimeout(220);
      assertRectsStable(detailUnderlay2,await snapRects(page,PAGE_UNDERLAY),'version history reopen keeps detail boxes');
      await page.keyboard.press('Escape');
      await page.waitForFunction(()=>!document.querySelector('#releases-dialog').open);await page.waitForTimeout(50);
      assertRectsStable(detailUnderlay2,await snapRects(page,PAGE_UNDERLAY),'version history close keeps detail boxes');
      assert.equal(await page.evaluate(()=>window.bridgeCalls.filter(c=>c.method==='download').length),1,'closing the layer never starts a download');
    });
    await test('checking updates from settings opens the self update dialog',selfUpdateFixture,async page=>{
      await go(page,'settings');
      await page.waitForSelector('.settings-panel');
      await page.getByRole('button',{name:'检查更新',exact:true}).click();
      await page.waitForSelector('#self-update-dialog[open]');
      assert.match(await page.locator('#self-update-dialog').innerText(),/当前 v1\.0\.5 → 目标 v1\.0\.6/);
      await page.locator('#self-update-dialog [data-action="close-self-update"]').first().click();
    });
    const selfCurrentFixture=fixture([release(stablePackage,100)],{[stablePackage]:{versionCode:100,version:'1.100'}});
    selfCurrentFixture.self={packageName:'cat.moercat.market',versionCode:6,version:'1.0.5'};
    selfCurrentFixture.market={...selfMarket,versionCode:6,version:'1.0.5'};
    await test('self current version shows as installed without update card',selfCurrentFixture,async page=>{
      await page.waitForSelector('.installed-summary');
      assert.equal(await page.locator('.update-card').count(),0);
      assert.equal(await page.locator('.self-update-card').count(),0);
      await go(page,'installed');
      await page.waitForSelector('.installed-row');
      assert.match(await page.locator('main').innerText(),/喵仓/);
      assert.match(await page.locator('main').innerText(),/1\.0\.5/);
    });
    const selfNewerFixture=fixture([],{});
    selfNewerFixture.self={packageName:'cat.moercat.market',versionCode:8,version:'1.0.7'};
    selfNewerFixture.market={...selfMarket,versionCode:7,version:'1.0.6'};
    await test('self newer installed version is described accurately',selfNewerFixture,async page=>{
      await go(page,'installed');
      await page.waitForSelector('.installed-row');
      assert.match(await page.locator('main').innerText(),/已安装更高版本/);
      await go(page,'updates');
      assert.equal(await page.locator('.update-card').count(),0);
      assert.equal(await page.locator('.self-update-card').count(),0);
    });
    const notesFixture=fixture([release(stablePackage,100)],{[stablePackage]:{versionCode:1,version:'1.1'}});
    notesFixture.catalog.apps[0].releases[0].notes=['第一条变化说明：界面动线调整。','第二条变化说明：下载任务与错误分离。'];
    await test('tapping the version change expands its full notes',notesFixture,async page=>{
      await page.waitForSelector('.update-card');
      assert.equal(await page.locator('.update-notes-list').isVisible(),false);
      await page.locator('.update-change').click();
      await page.waitForFunction(()=>{const b=document.querySelector('.update-change');return b&&b.getAttribute('aria-expanded')==='true';});
      assert.equal(await page.locator('.update-notes-list').isVisible(),true);
      assert.match(await page.locator('.update-notes-list').innerText(),/第二条变化说明/);
    });
    await test('installed page open button calls native open and row opens detail',fixture([release(stablePackage,100)],{[stablePackage]:{versionCode:100,version:'1.100'}}),async page=>{
      await go(page,'installed');await page.waitForSelector('.installed-row');
      await page.locator('.installed-row .download-pill').click();
      await page.waitForFunction(()=>window.bridgeCalls.some(c=>c.method==='open'&&c.args.packageName==='com.legado.app.release'));
      assert.equal(new URL(page.url()).hash,'#installed');
      await page.locator('.installed-row').click({position:{x:80,y:40}});
      await page.waitForFunction(()=>location.hash.startsWith('#app/'));
      await page.waitForSelector('.detail-hero');
    });
    const cacheFixture=fixture([release(stablePackage,100)],{});
    cacheFixture.downloads=[
      {...release(stablePackage,100),releaseId:`${stablePackage}-100`,appId:'legado',name:'阅读 Legado',downloadId:1,status:'ready',bytes:100,total:100,error:'',url:base+'/x.apk'},
      {...release(stablePackage,100),releaseId:`${stablePackage}-100`,appId:'legado',name:'阅读 Legado',downloadId:2,status:'failed',bytes:10,total:100,error:'连接中断',url:base+'/x.apk'},
      {...release(stablePackage,100),releaseId:`${stablePackage}-100`,appId:'legado',name:'阅读 Legado',downloadId:3,status:'running',bytes:20,total:100,error:'',url:base+'/x.apk'}
    ];
    await test('settings cache management uses a destructive confirmation and keeps active tasks',cacheFixture,async page=>{
      await go(page,'settings');await page.waitForSelector('.settings-panel');
      assert.deepEqual(await page.locator('.settings-panel').evaluateAll(els=>els.map(el=>el.dataset.settingsGroup)),['download','storage','appearance','updates','about'],'settings groups stay separated');
      assert.match(await page.locator('main').innerText(),/安装包缓存/);assert.match(await page.locator('main').innerText(),/2 个任务/);
      const settingsUnderlay=await snapRects(page,PAGE_UNDERLAY);
      await page.getByRole('button',{name:'清理下载缓存',exact:true}).click();
      await page.waitForSelector('#confirm-dialog[open]');await page.waitForTimeout(220);
      assertRectsStable(settingsUnderlay,await snapRects(page,PAGE_UNDERLAY),'confirm dialog open keeps settings boxes');
      assert.match(await page.locator('#confirm-dialog').innerText(),/清理下载文件/);
      await page.screenshot({path:path.join(root,'artifacts/no-reflow-confirm.png')});
      await page.locator('#confirm-delete').click();
      await page.waitForFunction(()=>window.fixture.downloads.length===1);
      await page.waitForFunction(()=>!document.querySelector('#confirm-dialog').open);await page.waitForTimeout(120);
      assert.equal(await page.evaluate(()=>window.fixture.downloads[0].status),'running');
      assertRectsStable(settingsUnderlay,await snapRects(page,PAGE_UNDERLAY),'confirm dialog close keeps settings boxes');
    });
  }finally{await browser.close();}
  fs.writeFileSync(path.join(root,'artifacts/updates-test-result.json'),JSON.stringify(results,null,2));
  if(results.some(r=>!r.passed))process.exitCode=1;
})().catch(error=>{console.error(error);process.exitCode=1;});
