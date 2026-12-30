const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const root = path.resolve(__dirname, '..');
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
  return {catalog, installed, downloads:[], source:'http://127.0.0.1:8787', market:null};
}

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
          if(request.method==='download'){
            if((window.fixture.failures||[]).includes(request.args.appId))error='此应用下载失败';
            else{
              const app=window.fixture.catalog.apps.find(a=>a.id===request.args.appId);
              const release=app.releases.find(r=>r.id===request.args.releaseId);
              window.fixture.downloads.push({...release,appId:app.id,releaseId:release.id,downloadId:window.fixture.downloads.length+1,status:'pending'});
              result=true;
            }
          }
          if(request.method==='updateSelf'){
            const m=window.fixture.market;
            window.fixture.downloads.push({...m,id:`moe-market-${m.versionCode}`,releaseId:`moe-market-${m.versionCode}`,appId:'moe-market',name:'喵仓',downloadId:window.fixture.downloads.length+1,status:'pending',bytes:0,total:m.size,error:''});
            result=true;
          }
          window.Moe.receive({id:request.id,result,error});
        },0);
      }};
    },data);
    try{
      await page.goto('http://127.0.0.1:8787/#updates');
      await page.waitForFunction(()=>document.querySelector('#connection-text').textContent==='应用源已连接');
      await check(page);
      assert.deepEqual(errors,[],'No JavaScript errors');
      results.push({name,passed:true});console.log('PASS:',name);
    }catch(error){results.push({name,passed:false,error:error.message,runtimeErrors:errors});console.log('FAIL:',name,error.message.split('\n')[0],errors);}
    finally{await context.close();}
  }
  try{
    await test('installed latest version renders without a crash',fixture([release(stablePackage,100)],{[stablePackage]:{versionCode:100,version:'1.100'}}),async page=>{
      await page.waitForSelector('.installed-row');
      assert.match(await page.locator('.installed-row').innerText(),/1\.100/);
    });
    await test('stable and preview packages never compare version codes',fixture([release(stablePackage,200),release(previewPackage,20)],{[previewPackage]:{versionCode:20,version:'1.20'}}),async page=>{
      assert.equal(await page.locator('.update-card').count(),0);
      await page.waitForSelector('.installed-row');
      assert.match(await page.locator('.installed-row').innerText(),/1\.20/);
      await page.locator('#mobile-nav a[href="#discover"]').click();
      await page.waitForSelector('.app-card');
      assert.match(await page.locator('.app-card').first().innerText(),/已装|更新/);
      await page.locator('.app-card').first().click();
      await page.waitForSelector('.download-pill');
      assert.equal(await page.locator('.download-pill').innerText(),'打开');
      assert.equal(await page.locator('.download-pill').getAttribute('data-release'),`${previewPackage}-20`);
    });
    await test('two installed channels update only the older matching package',fixture([release(stablePackage,200),release(previewPackage,50)],{[stablePackage]:{versionCode:200,version:'1.200'},[previewPackage]:{versionCode:10,version:'1.10'}}),async page=>{
      await page.waitForSelector('.update-card');
      assert.equal(await page.locator('.update-card').count(),1);
      assert.equal(await page.locator('.update-card button').getAttribute('data-release'),`${previewPackage}-50`);
      assert.match(await page.locator('.installed-row').innerText(),/1\.200/);
    });
    await test('no installed apps has an accurate empty state',fixture([release(stablePackage,100)]),async page=>{
      assert.match(await page.locator('.empty').innerText(),/还没有安装/);
      assert.doesNotMatch(await page.locator('.empty').innerText(),/已经是最新/);
    });
    await test('installed package remains visible before its first release',fixture([],{[stablePackage]:{versionCode:50,version:'1.50'}}),async page=>{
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
    queued.downloads=[{...release(stablePackage,100),releaseId:`${stablePackage}-100`,appId:'legado',downloadId:7,status:'ready'}];
    await test('batch update does not re-download an APK already ready to install',queued,async page=>{
      await page.waitForSelector('.update-card');
      assert.equal(await page.getByRole('button',{name:'全部更新',exact:true}).count(),0);
      assert.equal(await page.locator('.update-card button').innerText(),'安装');
    });
    const active=copy(queued);active.downloads[0].status='running';
    await test('batch update skips an APK already downloading',active,async page=>{
      await page.waitForSelector('.update-card');
      assert.equal(await page.getByRole('button',{name:'全部更新',exact:true}).count(),0);
      assert.equal(await page.locator('.update-card button').innerText(),'下载中');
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
        await page.locator('#mobile-nav a[href="#sources"]').click();
        await page.getByRole('button',{name:'设置地址',exact:true}).click();
        await page.getByRole('button',{name,exact:true}).click();
        await page.waitForFunction(url=>window.bridgeCalls.some(c=>c.method==='setSource'&&c.args.url===url),url);
        await page.waitForFunction(()=>!document.querySelector('#settings-dialog').open);
      }
    });
    await test('background catalog changes repaint cards without download changes',fixture([release(stablePackage,100)]),async page=>{
      await page.locator('#mobile-nav a[href="#discover"]').click();
      await page.waitForSelector('.app-card');
      await page.evaluate(()=>{window.fixture.catalog.apps[0].summary='后台新目录已显示';window.Moe.event();});
      await page.waitForFunction(()=>document.querySelector('.app-card').textContent.includes('后台新目录已显示'));
    });
    const selfMarket={packageName:'cat.moercat.market',versionCode:7,version:'1.0.6',size:80000,minSdk:26,sha256:'a'.repeat(64),signerSha256:'b'.repeat(64),downloadUrl:'https://github.com/moercat/moe-market/releases/download/v1.0.6/miaocang-1.0.6.apk',notes:['喵仓自更新测试']};
    const selfUpdateFixture=fixture([release(stablePackage,100)],{[stablePackage]:{versionCode:100,version:'1.100'}});
    selfUpdateFixture.self={packageName:'cat.moercat.market',versionCode:6,version:'1.0.5'};
    selfUpdateFixture.market=selfMarket;
    await test('self update appears and triggers updateSelf',selfUpdateFixture,async page=>{
      await page.waitForSelector('.update-card');
      assert.match(await page.locator('.update-card').innerText(),/喵仓/);
      assert.equal(await page.locator('#mobile-nav .update-count').innerText(),'1');
      await page.locator('.update-card button').click();
      await page.waitForFunction(()=>window.bridgeCalls.some(c=>c.method==='updateSelf'));
      await page.waitForSelector('.download-card');
      assert.match(await page.locator('.download-card').innerText(),/喵仓/);
    });
    const selfCurrentFixture=fixture([release(stablePackage,100)],{[stablePackage]:{versionCode:100,version:'1.100'}});
    selfCurrentFixture.self={packageName:'cat.moercat.market',versionCode:6,version:'1.0.5'};
    selfCurrentFixture.market={...selfMarket,versionCode:6,version:'1.0.5'};
    await test('self current version shows as installed without update card',selfCurrentFixture,async page=>{
      await page.waitForSelector('.installed-row');
      assert.match(await page.locator('.installed-section').innerText(),/喵仓/);
      assert.match(await page.locator('.installed-section').innerText(),/1\.0\.5/);
      assert.equal(await page.locator('.update-card').count(),0);
    });
    const selfNewerFixture=fixture([],{});
    selfNewerFixture.self={packageName:'cat.moercat.market',versionCode:8,version:'1.0.7'};
    selfNewerFixture.market={...selfMarket,versionCode:7,version:'1.0.6'};
    await test('self newer installed version is described accurately',selfNewerFixture,async page=>{
      await page.waitForSelector('.installed-row');
      assert.match(await page.locator('.installed-section').innerText(),/已安装更高版本/);
      assert.equal(await page.locator('.update-card').count(),0);
    });
  }finally{await browser.close();}
  fs.writeFileSync(path.join(root,'artifacts/updates-test-result.json'),JSON.stringify(results,null,2));
  if(results.some(r=>!r.passed))process.exitCode=1;
})().catch(error=>{console.error(error);process.exitCode=1;});
