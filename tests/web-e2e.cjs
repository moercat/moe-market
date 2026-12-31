const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const root = path.resolve(__dirname, '..');
const base = process.env.MOE_TEST_URL || 'http://127.0.0.1:8787';
const runtime = process.env.MOE_PLAYWRIGHT_DIR || '/Users/linhongyi/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright';
const { chromium } = require(runtime);
const chrome = process.env.MOE_CHROME || '/Users/linhongyi/Library/Caches/ms-playwright/chromium-1217/chrome-mac-arm64/Google Chrome for Testing.app/Contents/MacOS/Google Chrome for Testing';

async function longPress(page,locator,ms=600){
  await locator.scrollIntoViewIfNeeded();const box=await locator.boundingBox();
  await page.mouse.move(box.x+box.width/2,box.y+box.height/2);await page.mouse.down();await page.waitForTimeout(ms);await page.mouse.up();await page.waitForTimeout(80);
}
async function assertVisualRules(page,label){
  const m=await page.evaluate(()=>{
    const visible=el=>{if(!el)return false;const r=el.getBoundingClientRect(),s=getComputedStyle(el);return r.width>0&&r.height>0&&s.visibility!=='hidden'&&s.display!=='none';};
    const topIcons=[...document.querySelectorAll('.topbar .icon-button')].filter(visible).map(e=>{const s=getComputedStyle(e,'::before'),r=e.getBoundingClientRect();return {w:parseFloat(s.width),h:parseFloat(s.height),hit:Math.round(r.height)};});
    const primary=[...document.querySelectorAll('.primary-button,.play-button')].filter(visible).map(e=>Math.round(e.getBoundingClientRect().height));
    const aux=[...document.querySelectorAll('.soft-button,.download-pill,.market-category')].filter(e=>!e.closest('.dialog-actions')&&visible(e)).map(e=>{const s=getComputedStyle(e,'::before'),r=e.getBoundingClientRect();return {visual:parseFloat(s.height),hit:Math.round(r.height)};});
    const dialogBtns=[...document.querySelectorAll('.dialog-actions button')].filter(visible).map(e=>Math.round(e.getBoundingClientRect().height));
    const inputs=[...document.querySelectorAll('.market-search,#source-url')].filter(visible).map(e=>Math.round(e.getBoundingClientRect().height));
    const bordered=[...document.querySelectorAll('.mini-note,.release-notice,.sync-warning,.sheet-note,.field-note,.about-plain,.source-state,.source-details,.apk-secondary')].filter(visible).filter(e=>['borderTopWidth','borderRightWidth','borderBottomWidth','borderLeftWidth'].some(k=>parseFloat(getComputedStyle(e)[k])>0)).map(e=>e.className);
    const boxed=[...document.querySelectorAll('.detail-stat,.download-card,.installed-row,.release-item,.panel')].filter(visible).filter(e=>{const s=getComputedStyle(e);return parseFloat(s.borderLeftWidth)>0||parseFloat(s.borderTopWidth)>0||parseFloat(s.borderRadius)>0&&e.classList.contains('download-card');}).map(e=>e.className);
    const stats=[...document.querySelectorAll('.detail-stat')].filter(visible).map(e=>{const s=getComputedStyle(e);return {bg:s.backgroundColor,border:parseFloat(s.borderTopWidth)+parseFloat(s.borderLeftWidth)};});
    return {topIcons,primary,aux,dialogBtns,inputs,bordered,boxed,stats};
  });
  for(const icon of m.topIcons){assert.ok(icon.hit>=44,label+' topbar icon touch target '+JSON.stringify(icon));assert.ok(icon.w>=28&&icon.w<=32&&icon.h>=28&&icon.h<=32,label+' topbar icon base '+JSON.stringify(icon));}
  for(const h of m.primary)assert.ok(h>=40&&h<=44,label+' primary height '+h);
  for(const a of m.aux){assert.ok(a.visual>=30&&a.visual<=36,label+' aux visual height '+JSON.stringify(a));assert.ok(a.hit>=40,label+' aux touch height '+JSON.stringify(a));}
  for(const h of m.dialogBtns)assert.ok(h>=40&&h<=44,label+' dialog action height '+h);
  for(const h of m.inputs)assert.ok(h>=40&&h<=44,label+' input height '+h);
  assert.deepEqual(m.bordered,[],label+' tips/info blocks must not carry borders');
  assert.deepEqual(m.boxed,[],label+' lists/info should not stack bordered cards');
  for(const s of m.stats){assert.equal(s.bg,'rgba(0, 0, 0, 0)',label+' stat chip background');assert.equal(s.border,0,label+' stat chip border');}
}

let browser;
(async () => {
  browser = await chromium.launch({headless:true, ...(fs.existsSync(chrome) ? {executablePath:chrome} : {})});
  const page = await browser.newPage({viewport:{width:1440,height:1080},acceptDownloads:true});
  const catalog = JSON.parse(fs.readFileSync(path.join(root,'data/catalog.json'),'utf8'));
  const appCount=catalog.apps.length, gameCount=catalog.apps.filter(app=>app.category==='游戏').length;
  const fixture=structuredClone(catalog);fixture.apps.find(app=>app.id==='legado').releases[0].downloadUrl=`/packages/${catalog.apps.find(app=>app.id==='legado').releases[0].id}.apk`;
  await page.route('**/catalog.json',route=>new URL(route.request().url()).pathname==='/catalog.json'?route.fulfill({json:fixture}):route.continue());
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  await page.goto(base);
  await page.waitForSelector('.app-card');
  assert.equal(await page.locator('.app-card').count(), appCount);
  assert.equal(await page.locator('#connection-text').textContent(), '应用源已连接');
  await assertVisualRules(page,'desktop discover');
  await page.screenshot({path:path.join(root,'artifacts/web-desktop.png'),fullPage:true});

  // long press opens the management sheet without navigating or triggering a click
  await longPress(page,page.locator('.app-card[data-app="noname"]'));
  await page.waitForSelector('#sheet-dialog[open]');
  assert.match(await page.locator('#sheet-dialog').innerText(),/管理应用/);assert.match(await page.locator('#sheet-dialog').innerText(),/无名杀/);
  assert.ok(!new URL(page.url()).hash.startsWith('#app/'),'long press does not open detail');
  await assertVisualRules(page,'app management sheet');
  await page.locator('#sheet-dialog [data-action="close-sheet"]').first().click();
  await page.waitForFunction(()=>!document.querySelector('#sheet-dialog').open);
  await page.getByRole('button',{name:'游戏',exact:true}).click();
  assert.equal(await page.locator('.app-card').count(), gameCount);
  assert.ok((await page.locator('.app-card').allTextContents()).some(text=>text.includes('无名杀')));
  await page.getByRole('button',{name:/^全部/}).click();
  await page.getByRole('searchbox').fill('legado');
  assert.equal(await page.locator('.app-card').count(), 1);
  await page.getByRole('searchbox').fill('应用不存在');
  assert.equal(await page.locator('.app-card').count(), 0);
  assert.match(await page.locator('.empty').innerText(), /还没有找到/);
  await page.getByRole('searchbox').fill('');
  await page.getByRole('link',{name:'阅读 Legado',exact:true}).click();
  await page.waitForURL('**/#app/legado');
  await page.waitForFunction(()=>document.querySelector('h1')?.textContent.includes('阅读 Legado'));
  assert.match(await page.locator('h1').textContent(), /阅读 Legado/);
  assert.match(await page.locator('.detail-stats').innerText(), /3.26122401/);
  assert.equal(await page.locator('main .release-item').count(),0,'version history is not spread out on the detail page');
  await assertVisualRules(page,'detail');
  await page.locator('.version-stat').click();await page.waitForSelector('#releases-dialog[open]');await page.waitForTimeout(230);
  assert.equal(await page.locator('#releases-dialog .release-item').count(),1);
  await assertVisualRules(page,'version history dialog');
  await page.locator('#releases-dialog .dialog-footer button').click();await page.waitForFunction(()=>!document.querySelector('#releases-dialog').open);
  await page.getByRole('button',{name:'收藏应用',exact:true}).click();
  await page.locator('#desktop-nav a[href="#favorites"]').click();
  await page.waitForURL('**/#favorites');
  await page.waitForSelector('.app-card');
  assert.equal(await page.locator('.app-card').count(), 1);
  await page.reload();
  await page.waitForSelector('.app-card');
  assert.equal(await page.locator('.app-card').count(), 1);
  await page.locator('.app-card').first().click();
  await page.waitForURL('**/#app/legado');
  const downloadButton=page.getByRole('button',{name:/下载并安装/});
  await downloadButton.waitFor();

  const downloadEvent = page.waitForEvent('download');
  await downloadButton.click();
  const download = await downloadEvent;
  assert.match(download.suggestedFilename(), /^legado-.*\.apk$/);
  assert.equal(await download.failure(), null);

  await page.locator('#desktop-nav a[href="#sources"]').click();
  await page.getByRole('button',{name:'设置地址'}).click();
  const oldSource=await page.locator('#source-current-url').innerText();
  const bad=base + '/no-such-source';
  await page.locator('#source-url').fill(bad);
  await page.getByRole('button',{name:/保存并同步/}).click();
  await page.waitForFunction(()=>document.querySelector('#source-error').textContent.includes('404'));
  assert.equal(await page.locator('#settings-dialog').evaluate(el=>el.open), true);
  assert.equal(await page.locator('#source-url').inputValue(),bad,'input survives failed sync');
  assert.equal(await page.locator('#source-current-url').innerText(),oldSource,'old source is kept after failure');
  assert.equal(await page.locator('#source-details').evaluate(el=>el.hidden),false,'error details expand on demand');
  await assertVisualRules(page,'source error dialog');
  await page.locator('#source-form small').waitFor();
  await page.screenshot({path:path.join(root,'artifacts/source-error-desktop.png')});
  await page.locator('#source-url').fill(base);
  await page.getByRole('button',{name:/保存并同步/}).click();
  await page.waitForFunction(()=>!document.querySelector('#settings-dialog').open);
  await page.setViewportSize({width:393,height:852});
  await page.locator('#mobile-nav a[href="#discover"]').click();
  await page.waitForSelector('.app-card');
  assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true);
  assert.equal(await page.locator('#mobile-nav').isVisible(),true);
  await assertVisualRules(page,'mobile discover');
  await page.screenshot({path:path.join(root,'artifacts/web-mobile.png'),fullPage:true});
  await page.getByRole('link',{name:'阅读 Legado',exact:true}).click();
  await page.waitForURL('**/#app/legado');
  await page.waitForFunction(()=>document.querySelector('h1')?.textContent.includes('阅读 Legado'));
  assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true);
  await assertVisualRules(page,'mobile detail');
  await page.screenshot({path:path.join(root,'artifacts/web-detail.png'),fullPage:true});
  await page.locator('#mobile-nav a[href="#downloads"]').click();
  await page.waitForURL('**/#downloads');
  await page.getByRole('heading',{name:'下载管理',exact:true}).waitFor();
  assert.match(await page.locator('main').innerText(), /浏览器管理/);
  await page.locator('#mobile-nav a[href="#updates"]').click();
  await page.waitForURL('**/#updates');
  await page.locator('.page-title').waitFor();
  assert.match(await page.locator('main').innerText(), /更新中心/);
  assert.match(await page.locator('main').innerText(), /Android 客户端/);
  assert.deepEqual(errors,[]);
  console.log('PASS: desktop/mobile layout, filtering, search, details, favorites persistence, long-press management, version history dialog, real APK download, source failure/recovery, visual hierarchy rules; no runtime errors.');
  await browser.close();
})().catch(async error=>{console.error(error);await browser?.close();process.exitCode=1;});
