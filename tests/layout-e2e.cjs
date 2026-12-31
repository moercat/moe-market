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
async function longPress(page,locator,ms=600){await locator.scrollIntoViewIfNeeded();const box=await locator.boundingBox();await page.mouse.move(box.x+box.width/2,box.y+box.height/2);await page.mouse.down();await page.waitForTimeout(ms);await page.mouse.up();await page.waitForTimeout(80);}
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
const OVERLAY_UNDERLAY=['.topbar','.mobile-brand','#desktop-nav .nav-item','.mobile-nav .nav-item','.page-head','.market-search','.sort-control select','.result-count','.market-category','.app-card','.tile-icon-wrap','.account-links','.account-links a','.source-panel','.source-panel .button-row .soft-button','.back-link','.detail-hero','.detail-actions .play-button','.detail-stats','.version-stat','.panel','.detail-grid'];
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
   // visual feedback: compact visible control bases, aligned spacing, content-hugging rows.
   const ui=await page.evaluate(()=>{
    const pseudo=sel=>{const el=document.querySelector(sel);if(!el)return null;const s=getComputedStyle(el,'::before'),r=el.getBoundingClientRect();return {visualH:parseFloat(s.height),visualW:parseFloat(s.width),hitH:Math.round(r.height),hitW:Math.round(r.width)};};
    const topIcons=[...document.querySelectorAll('.topbar .icon-button')].filter(e=>e.getBoundingClientRect().width>0).map(e=>{const s=getComputedStyle(e,'::before'),r=e.getBoundingClientRect();return {w:parseFloat(s.width),h:parseFloat(s.height),hit:Math.round(r.height)};});
    const select=document.querySelector('.sort-control select'),sortWrap=document.querySelector('.sort-control');
    return {topIcons,searchH:Math.round(document.querySelector('.market-search').getBoundingClientRect().height),selectH:select?Math.round(select.getBoundingClientRect().height):null,sortWrapH:sortWrap?Math.round(sortWrap.getBoundingClientRect().height):null,category:pseudo('.market-category'),scrollPadBottom:parseFloat(getComputedStyle(document.querySelector('.page-scroll')).paddingBottom),panelBorder:0};
   });
   assert.ok(ui.topIcons.length>0);for(const icon of ui.topIcons){assert.ok(icon.hit>=44,JSON.stringify({width,height,icon}));assert.ok(icon.w>=28&&icon.w<=32&&icon.h>=28&&icon.h<=32,JSON.stringify({width,height,icon}));}
   assert.ok(ui.searchH>=40&&ui.searchH<=44,JSON.stringify({width,height,ui}));
   assert.ok(ui.selectH>=30&&ui.selectH<=36&&ui.sortWrapH>=44,JSON.stringify({width,height,ui}));
   assert.ok(ui.category&&ui.category.hitH>=44&&ui.category.visualH>=30&&ui.category.visualH<=36,JSON.stringify({width,height,ui}));
   assert.ok(ui.scrollPadBottom>=16,JSON.stringify({width,height,ui}));
   const noMotion=await page.evaluate(()=>['.app-tile','.market-category','.market-category.active','.soft-button','.primary-button','.download-pill'].map(sel=>{const el=document.querySelector(sel);if(!el)return null;const s=getComputedStyle(el);return {sel,transform:s.transform,transition:s.transitionProperty};}).filter(Boolean));
   for(const item of noMotion){
    const liftOnly=item.transform==='none'||item.transform==='matrix(1, 0, 0, 1, 0, -1)';
    assert.ok(liftOnly,`${width}x${height} ${item.sel} only allows 1px selected lift, got ${item.transform}`);
    assert.ok(!/(width|height|margin|padding)/.test(item.transition),`${width}x${height} ${item.sel} transition must not animate layout: ${item.transition}`);
   }
   await page.locator('.app-tile').first().scrollIntoViewIfNeeded();await page.waitForTimeout(40);
   const tileHover=await page.evaluate(()=>{const el=document.querySelector('.app-tile');const r=el.getBoundingClientRect();return [r.x,r.y,r.width,r.height].map(v=>Math.round(v*10)/10);});
   await page.locator('.app-tile').first().hover();await page.waitForTimeout(80);
   const tileHoverAfter=await page.evaluate(()=>{const r=document.querySelector('.app-tile').getBoundingClientRect();return [r.x,r.y,r.width,r.height].map(v=>Math.round(v*10)/10);});
   assert.deepEqual(tileHoverAfter,tileHover,`${width}x${height} hover has no bounding-box shift`);
   if(width<700||height<520){
    const headBefore=await page.locator('.page-head').boundingBox();
    await page.locator('.page-scroll').evaluate(el=>el.scrollTop=260);await page.waitForTimeout(60);
    const headAfter=await page.locator('.page-head').boundingBox();
    assert.equal(headAfter.y,headBefore.y);assert.equal(await page.evaluate(()=>scrollY),0);
   }
   // tile click opens detail; game detail exposes the only start button
   await page.locator('.app-card[data-app="minimetro"]').click();await page.waitForURL('**/#app/minimetro');await page.waitForSelector('.play-button');
   assert.match(await page.locator('h1').innerText(),/模拟地铁/);
   const detail=await page.evaluate(()=>({docW:document.documentElement.scrollWidth,docH:document.documentElement.scrollHeight,innerW:innerWidth,innerH:innerHeight,play:(()=>{const r=document.querySelector('.play-button').getBoundingClientRect();return [Math.round(r.width),Math.round(r.height)]})(),back:(()=>{const r=document.querySelector('.back-link').getBoundingClientRect();return [Math.round(r.width),Math.round(r.height)]})()}));
   assert.ok(detail.docW<=detail.innerW&&detail.docH<=detail.innerH);assert.ok(detail.play[1]>=40&&detail.play[1]<=44,JSON.stringify({width,height,detail}));assert.ok(detail.back[1]>=44);
   const dv=await page.evaluate(()=>{const ps=getComputedStyle,first=document.querySelector('.detail-stat'),hero=document.querySelector('.detail-hero'),note=document.querySelector('.mini-note'),notice=document.querySelector('.release-notice'),save=document.querySelector('.save-button'),saveBefore=ps(save,'::before'),apkBtn=document.querySelector('.apk-secondary .download-pill'),apkBefore=ps(apkBtn,'::before');return {statBg:ps(first).backgroundColor,statBorder:parseFloat(ps(first).borderTopWidth),heroBorder:parseFloat(ps(hero).borderTopWidth),noteBorder:parseFloat(ps(note).borderTopWidth),noticeBorder:parseFloat(ps(notice).borderTopWidth),noticeBg:ps(notice).backgroundColor,saveW:parseFloat(saveBefore.width),saveHit:Math.round(save.getBoundingClientRect().height),auxH:parseFloat(apkBefore.height),auxHit:Math.round(apkBtn.getBoundingClientRect().height)};});
   assert.equal(dv.statBg,'rgba(0, 0, 0, 0)',JSON.stringify({width,height,dv}));assert.equal(dv.statBorder,0);assert.equal(dv.heroBorder,0);assert.equal(dv.noteBorder,0);assert.equal(dv.noticeBorder,0);assert.equal(dv.noticeBg,'rgba(0, 0, 0, 0)');
   assert.ok(dv.saveW>=28&&dv.saveW<=36&&dv.saveHit>=44,JSON.stringify({width,height,dv}));assert.ok(dv.auxH>=30&&dv.auxH<=36&&dv.auxHit>=44,JSON.stringify({width,height,dv}));
   // version history is a contextual layer: not laid out on the detail page; opened from the version stat
   assert.equal(await page.locator('main .release-item').count(),0);
   assert.equal(await page.locator('main .release-row').count(),0);
   await page.locator('.version-stat').scrollIntoViewIfNeeded();await page.waitForTimeout(60);
   const detailBefore=await snapRects(page,OVERLAY_UNDERLAY);
   await page.locator('.version-stat').click();await page.waitForSelector('#releases-dialog[open]');await page.waitForTimeout(260);
   const detailOpen=await snapRects(page,OVERLAY_UNDERLAY);
   assertRectsStable(detailBefore,detailOpen,`${width}x${height} releases dialog open underlay`);
   await page.screenshot({path:path.join(root,`artifacts/no-reflow-releases-${width}x${height}.png`)});
   const releases=await page.evaluate(()=>{const d=document.querySelector('#releases-dialog'),b=d.querySelector('.dialog-body'),h=d.querySelector('.dialog-heading').getBoundingClientRect(),f=d.querySelector('.dialog-footer button').getBoundingClientRect(),r=d.getBoundingClientRect();return {count:d.querySelectorAll('.release-item').length,inside:r.left>=-0.5&&r.right<=innerWidth+0.5&&r.top>=-0.5&&r.bottom<=innerHeight+0.5,headFixed:h.top>=r.top-1,footFixed:f.bottom<=r.bottom+1,btnH:Math.round(f.height),scrollable:b.scrollHeight>b.clientHeight,text:d.innerText};});
   assert.ok(releases.count>=2,JSON.stringify(releases));assert.ok(releases.inside&&releases.headFixed&&releases.footFixed&&releases.btnH>=40&&releases.btnH<=44,JSON.stringify(releases));assert.match(releases.text,/正式版/);
   const rv=await page.evaluate(()=>{const ps=getComputedStyle,item=document.querySelector('#releases-dialog .release-item'),row=document.querySelector('#releases-dialog .release-row-top'),toggle=document.querySelector('#releases-dialog .notes-toggle'),tb=ps(toggle,'::before');return {itemBorder:parseFloat(ps(item).borderLeftWidth),itemRadius:ps(item).borderRadius,itemBg:ps(item).backgroundColor,toggleH:parseFloat(tb.height),toggleHit:Math.round(toggle.getBoundingClientRect().height),rowWidth:Math.round(row.getBoundingClientRect().width),dialogW:Math.round(document.querySelector('#releases-dialog').getBoundingClientRect().width)};});
   assert.equal(rv.itemBorder,0);assert.equal(rv.itemRadius,'0px');assert.equal(rv.itemBg,'rgba(0, 0, 0, 0)');assert.ok(rv.toggleH>=30&&rv.toggleH<=36&&rv.toggleHit>=44,JSON.stringify({width,height,rv}));
   const notesToggle=page.locator('#releases-dialog .notes-toggle').first();
   if(await notesToggle.count()){const beforeNotes=await notesToggle.getAttribute('aria-expanded');await notesToggle.click();await page.waitForTimeout(60);assert.notEqual(await notesToggle.getAttribute('aria-expanded'),beforeNotes);}
   await page.keyboard.press('Escape');await page.waitForFunction(()=>!document.querySelector('#releases-dialog').open);
   assertRectsStable(detailBefore,await snapRects(page,OVERLAY_UNDERLAY),`${width}x${height} releases dialog close underlay`);
   assert.match(await page.locator('h1').innerText(),/模拟地铁/);
   // games library tiles launch directly; long press shows the introduction sheet without navigating
   await page.goto(base+'/#games');await page.waitForSelector('.app-card');assert.equal(await page.locator('.app-card').count(),games.length);assert.equal(await page.locator('.play-button').count(),0);
   assert.equal(await page.locator('.app-card[data-action="play"]').count(),games.length);
   await page.locator('.app-card[data-action="play"]').first().scrollIntoViewIfNeeded();await page.waitForTimeout(60);
   const gamesBefore=await snapRects(page,OVERLAY_UNDERLAY);
   await longPress(page,page.locator('.app-card[data-action="play"]').first());
   await page.waitForSelector('#sheet-dialog[open]');await page.waitForTimeout(260);
   assertRectsStable(gamesBefore,await snapRects(page,OVERLAY_UNDERLAY),`${width}x${height} game intro sheet open underlay`);
   await page.screenshot({path:path.join(root,`artifacts/no-reflow-sheet-${width}x${height}.png`)});
   const intro=await page.evaluate(()=>{const d=document.querySelector('#sheet-dialog'),r=d.getBoundingClientRect(),h=d.querySelector('.dialog-heading').getBoundingClientRect(),f=d.querySelector('.dialog-footer').getBoundingClientRect();return {text:d.innerText,inside:r.left>=-0.5&&r.right<=innerWidth+0.5&&r.top>=-0.5&&r.bottom<=innerHeight+0.5,headFixed:h.top>=r.top-1,footFixed:f.bottom<=r.bottom+1};});
   assert.ok(intro.inside&&intro.headFixed&&intro.footFixed,JSON.stringify(intro));assert.match(intro.text,/存档规则/);
   assert.equal(await page.evaluate(()=>{const ps=getComputedStyle,n=document.querySelector('#sheet-body .sheet-note');return parseFloat(ps(n).borderTopWidth)+parseFloat(ps(n).borderLeftWidth);}),0,'tips use plain text or light fill, never a bordered box');
   assert.equal(new URL(page.url()).hash,'#games');
   await page.locator('#sheet-dialog [data-action="close-sheet"]').first().click();
   await page.waitForFunction(()=>!document.querySelector('#sheet-dialog').open);
   assertRectsStable(gamesBefore,await snapRects(page,OVERLAY_UNDERLAY),`${width}x${height} game intro sheet close underlay`);
   // settings/source dialog: fixed head/footer, single scrolling body
   await page.goto(base+'/#sources');await page.waitForSelector('.account-links');
   const sourceButton=page.getByRole('button',{name:'设置地址'});
   await sourceButton.scrollIntoViewIfNeeded();await page.waitForTimeout(60);
   const sourcesBefore=await snapRects(page,OVERLAY_UNDERLAY);
   await sourceButton.click();await page.waitForSelector('#settings-dialog[open]');await page.waitForTimeout(260);
   assertRectsStable(sourcesBefore,await snapRects(page,OVERLAY_UNDERLAY),`${width}x${height} source dialog open underlay`);
   await page.screenshot({path:path.join(root,`artifacts/no-reflow-source-${width}x${height}.png`)});
   const dlg=await page.evaluate(()=>{const d=document.querySelector('#settings-dialog'),b=d.querySelector('.dialog-body'),f=d.querySelector('.dialog-footer button').getBoundingClientRect(),h=d.querySelector('.dialog-heading').getBoundingClientRect(),r=d.getBoundingClientRect();return {inside:r.left>=-0.5&&r.right<=innerWidth+0.5&&r.top>=-0.5&&r.bottom<=innerHeight+0.5,btn:[Math.round(f.width),Math.round(f.height)],headFixed:h.top>=r.top-1,footFixed:f.bottom<=r.bottom+1,title:d.querySelector('.dialog-heading h2').textContent};});
   assert.ok(dlg.inside,JSON.stringify(dlg));assert.ok(dlg.btn[1]>=40&&dlg.btn[1]<=44&&dlg.headFixed&&dlg.footFixed&&dlg.title==='应用源',JSON.stringify(dlg));
   const sv=await page.evaluate(()=>{const ps=getComputedStyle,d=document.querySelector('#settings-dialog'),row=d.querySelector('.source-row'),btns=[...row.querySelectorAll('.soft-button')],body=d.querySelector('.dialog-body').getBoundingClientRect(),input=d.querySelector('#source-url'),state=d.querySelector('#source-current'),details=d.querySelector('#source-details');return {rowW:Math.round(row.getBoundingClientRect().width),btnWidths:btns.map(b=>Math.round(b.getBoundingClientRect().width)),auxH:btns.map(b=>parseFloat(ps(b,'::before').height)),auxHit:btns.map(b=>Math.round(b.getBoundingClientRect().height)),inputH:Math.round(input.getBoundingClientRect().height),stateBorder:parseFloat(ps(state).borderTopWidth),detailsBorder:parseFloat(ps(details).borderTopWidth),introBorder:parseFloat(ps(d.querySelector('.dialog-intro')).borderTopWidth)};});
   assert.ok(sv.btnWidths.every(w=>w<=Math.min(180,sv.rowW*0.5)),JSON.stringify({width,height,sv}),'source choices hug their text instead of stretching across the row');
   assert.ok(sv.auxH.every(h=>h>=30&&h<=36)&&sv.auxHit.every(h=>h>=44),JSON.stringify({width,height,sv}));assert.ok(sv.inputH>=40&&sv.inputH<=44,JSON.stringify({width,height,sv}));
   assert.equal(sv.stateBorder,0);assert.equal(sv.detailsBorder,0);assert.equal(sv.introBorder,0);
   await page.keyboard.press('Escape');await page.waitForFunction(()=>!document.querySelector('#settings-dialog').open);
   assertRectsStable(sourcesBefore,await snapRects(page,OVERLAY_UNDERLAY),`${width}x${height} source dialog close underlay`);
   for(const route of ['discover','games','favorites','sources','settings','installed','downloads','updates']){
    await page.evaluate(r=>{location.hash=r;},route);await page.waitForTimeout(80);
    const ok=await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth&&document.documentElement.scrollHeight<=innerHeight&&!!document.querySelector('.page-scroll')&&document.querySelector('.page-scroll').clientHeight>=50);
    assert.ok(ok,`${width}x${height} ${route} fits shell`);
   }
   await page.evaluate(()=>{location.hash='discover';});await page.waitForSelector('.app-card');
   await page.screenshot({path:path.join(root,`artifacts/layout-${width}x${height}.png`)});
   results.push({name:`${width}x${height}: icon grid tiles, fixed header, detail action, releases drawer, game long-press intro, settings sheet fit`,passed:true});
  }
  assert.deepEqual(errors,[]);
 }finally{await browser.close();}
 fs.writeFileSync(path.join(root,'artifacts/layout-test-result.json'),JSON.stringify(results,null,2));
 console.log(`PASS: ${results.length} store layout cases.`);
})().catch(error=>{console.error(error);process.exitCode=1;});
