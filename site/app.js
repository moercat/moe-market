"use strict";
(() => {
  const paths = {
    grid: '<rect x="3" y="3" width="7" height="7" rx="2"/><rect x="14" y="3" width="7" height="7" rx="2"/><rect x="3" y="14" width="7" height="7" rx="2"/><rect x="14" y="14" width="7" height="7" rx="2"/>',
    download: '<path d="M12 3v12m-5-5 5 5 5-5M4 16v4a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-4"/>',
    bookmark: '<path d="M6 4a1 1 0 0 1 1-1h10a1 1 0 0 1 1 1v17l-6-4-6 4Z"/>',
    source: '<ellipse cx="12" cy="5" rx="8" ry="3"/><path d="M4 5v7c0 4 16 4 16 0V5M4 12v7c0 4 16 4 16 0v-7"/>',
    search: '<circle cx="10.5" cy="10.5" r="6.5"/><path d="m16 16 4.5 4.5"/>',
    refresh: '<path d="M20 8a8 8 0 0 0-14-3L3 8m0-5v5h5M4 16a8 8 0 0 0 14 3l3-3m0 5v-5h-5"/>',
    settings: '<path d="m10 3-.6 2.4-2 .9L5 5.5 3 9l1.8 1.6v2.8L3 15l2 3.5 2.4-.8 2 .9.6 2.4h4l.6-2.4 2-.9 2.4.8 2-3.5-1.8-1.6v-2.8L21 9l-2-3.5-2.4.8-2-.9L14 3Z"/><circle cx="12" cy="12" r="3"/>',
    close: '<path d="m6 6 12 12M6 18 18 6"/>',
    'arrow-right': '<path d="M4 12h16m-6-6 6 6-6 6"/>',
    'arrow-left': '<path d="M20 12H4m6-6-6 6 6 6"/>',
    'arrow-up-right': '<path d="M5 19 19 5M5 5h14v14"/>',
    check: '<path d="m5 12 4 4L19 6"/>',
    shield: '<path d="m12 2 8 4v6c0 5-8 10-8 10S4 17 4 12V6Z"/><path d="m8 12 3 3 5-6"/>',
    code: '<path d="m7 6-6 6 6 6m10-12 6 6-6 6M14 3l-4 18"/>',
    leaf: '<path d="M20 3c-2 6-1 8-4 13-3 5-12 4-12-2C4 6 14 7 20 3ZM3 22l12-12"/>',
    book: '<path d="M12 6C9 3 4 3 2 4v15c5-1 7 0 10 2 3-2 5-3 10-2V4c-2-1-7-1-10 2Zm0 0v15"/>',
    folder: '<path d="M3 6V4h6l3 3h9v13H3V6Z"/>',
    cards: '<rect x="4" y="3" width="12" height="17" rx="2" transform="rotate(-10 10 12)"/><path d="m18 6 3 1-2 15-11-2m1-9 2-2 2 2-2 3Z"/>',
    puzzle: '<path d="M4 9V4h5a3 3 0 1 1 6 0h5v5a3 3 0 1 0 0 6v5h-5a3 3 0 1 0-6 0H4v-5a3 3 0 1 0 0-6Z"/>',
    phone: '<rect x="6" y="2" width="12" height="20" rx="3"/><path d="M10 5h4m-3 14h2"/>',
    time: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
    sort: '<path d="M4 5h15M4 12h10M4 19h5m8-4 3 4 3-4m-3-5v9"/>',
    github: '<path d="M9 20c-5 2-5-2-7-2m14 4v-4a3 3 0 0 0-1-3c4-.5 6-2 6-5a4 4 0 0 0-1-3 4 4 0 0 0 0-4s-2 0-4 2a14 14 0 0 0-8 0C6 3 4 3 4 3a4 4 0 0 0 0 4 4 4 0 0 0-1 3c0 3 2 4.5 6 5a3 3 0 0 0-1 3v4"/>',
    trash: '<path d="M3 6h18M9 6V3h6v3M5 6l1 15h12l1-15M10 10v7m4-7v7"/>',
    share: '<circle cx="18" cy="4" r="3"/><circle cx="5" cy="12" r="3"/><circle cx="18" cy="20" r="3"/><path d="m8 10 7-4M8 14l7 4"/>',
    spark: '<path d="m12 2 2.5 7.5L22 12l-7.5 2.5L12 22l-2.5-7.5L2 12l7.5-2.5Z"/>',
  };
  const icon = (name) => `<svg viewBox="0 0 24 24" aria-hidden="true">${paths[name] || paths.grid}</svg>`;
  const $ = (selector) => document.querySelector(selector);
  const esc = (value) => String(value ?? "").replace(/[&<>"']/g, (c) => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const size = (bytes) => {if (!bytes) return '0 B';const i=Math.min(3,Math.floor(Math.log(Number(bytes))/Math.log(1024)));return `${(Number(bytes)/1024**i).toFixed(i?1:0)} ${['B','KiB','MiB','GiB'][i]}`;};
  const date = (value) => value ? new Date(value).toLocaleDateString('zh-CN', {year:'numeric',month:'2-digit',day:'2-digit'}).replaceAll('/','.') : '等待发布';
  const storage = {get(k,fallback){try{return JSON.parse(localStorage.getItem(k)) ?? fallback;}catch{return fallback;}}, set(k,v){try{localStorage.setItem(k,JSON.stringify(v));}catch{}}};
  const native = !!window.MoeNative;
  const SELF_ID = 'moe-market';
  const SELF_PACKAGE = 'cat.moercat.market';
  const pending = new Map();
  let seq = 0;
  let toastTimer;
  let syncBusy = false;
  let pollBusy = false;
  let batchBusy = false;
  let playingBusy = false;
  let renderedRoute = '';
  const scrollPositions = new Map(), transfers = new Map();
  const state = {catalog:null,market:null,self:null,downloads:[],installed:{},source:'',miniGames:[],preferences:{wifiOnly:false},availableBytes:null,recent:storage.get('moe-recent-games',{}),sort:'recent',filter:'全部',search:'',favorites:storage.get('moe-favorites',[]),error:'',connected:false};

  window.Moe = {
    receive(message) {
      const request = pending.get(message.id);
      if (!request) return;
      pending.delete(message.id);
      clearTimeout(request.timer);
      if (message.error) request.reject(new Error(message.error)); else request.resolve(message.result);
    },
    event() { refreshState(); },
    back() {
      if ($('#settings-dialog').open) { $('#settings-dialog').close(); return; }
      if ($('#confirm-dialog').open) { $('#confirm-dialog').close(); return; }
      if (route() !== 'discover') location.hash = 'discover'; else call('exit').catch(()=>{});
    },
  };
  function call(method, args = {}) {
    return new Promise((resolve,reject) => {
      const id = ++seq;
      const syncing = method === 'sync' || method === 'setSource';
      const timer = setTimeout(() => {pending.delete(id);reject(new Error(syncing?'应用源同步超时，稍后可重试，已有下载不受影响。':'操作响应超时，请到下载管理查看任务状态。'));}, syncing ? 45000 : 12000);
      pending.set(id,{resolve,reject,timer});
      window.MoeNative.request(JSON.stringify({id,method,args}));
    });
  }
  function toast(message) {
    $('#toast').textContent = message;
    $('#toast').classList.add('visible');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => $('#toast').classList.remove('visible'),4000);
  }
  function hydrateIcons(root = document) {root.querySelectorAll('[data-icon]').forEach(el => {el.innerHTML = icon(el.dataset.icon);});}
  function route() {return location.hash.slice(1).split('?')[0] || 'discover';}
  function appById(id) {return id === SELF_ID ? selfApp() : state.catalog?.apps.find(app => app.id === id);}
  function releaseById(app,id) {return app?.releases.find(r => r.id === id);}
  function selfInstalled() {return state.self || state.installed[SELF_PACKAGE] || null;}
  function selfRelease() {
    const m = state.market;
    if (!m || typeof m !== 'object' || !m.version || !(Number(m.versionCode) > 0)) return null;
    return {
      id: `${SELF_ID}-${m.versionCode}`, packageName: m.packageName || SELF_PACKAGE,
      versionCode: Number(m.versionCode), version: String(m.version), size: Number(m.size) || 0,
      minSdk: Number(m.minSdk) || 26, sha256: m.sha256 || '', signerSha256: m.signerSha256 || '',
      downloadUrl: m.downloadUrl || '', channel: m.channel === 'preview' ? 'preview' : 'stable', source: 'github',
      notes: Array.isArray(m.notes) ? m.notes : [], publishedAt: m.publishedAt || null,
    };
  }
  function selfApp() {
    const release = selfRelease();
    if (!release) return null;
    return {id: SELF_ID, name: '喵仓', shortName: '喵仓', icon: 'assets/brand.svg', category: '工具',
      tagline: 'moercat 的个人应用小集。', summary: '管理下载与更新，把自己二开的应用收在一起。',
      description: 'moercat 的个人 Android 应用小集与自更新客户端。', repo: 'moercat/moe-market', license: 'Private',
      packageNames: [release.packageName], releases: [release]};
  }
  function selfUpdate() {
    const app = selfApp(), installed = selfInstalled();
    if (!app || !installed) return null;
    const release = app.releases[0];
    return release.versionCode > installed.versionCode ? {app, update: {current: {packageName: release.packageName, installed, release}, release}} : null;
  }
  function latest(app, packageName) {return app.releases.filter(release => !packageName || release.packageName === packageName).sort((a,b) => (a.channel === 'preview') - (b.channel === 'preview') || b.versionCode - a.versionCode)[0];}
  function downloadFor(release) {return state.downloads.find(d => d.releaseId === release?.id && d.sha256 === release?.sha256);}
  function statusFor(release) {
    if (!release) return '等待发布';
    const installed = state.installed[release.packageName] || (release.packageName === SELF_PACKAGE ? selfInstalled() : null);
    const download = downloadFor(release);
    if (installed?.versionCode >= release.versionCode) return '打开';
    if (download?.status === 'ready') return '安装';
    if (['pending','running','paused','verifying'].includes(download?.status)) return download.status === 'verifying' ? '校验中' : '下载中';
    if (installed) return '更新';
    return '下载';
  }
  function installedVersions(app) {
    return [...new Set(app.packageNames || [])].filter(packageName => state.installed[packageName]).map(packageName => ({packageName, installed:state.installed[packageName], release:latest(app,packageName)}));
  }
  function installedFor(app) {return installedVersions(app)[0] || null;}
  function allInstalledEntries() {
    const entries = state.catalog?.apps.flatMap(app => installedVersions(app).map(current => ({app, current}))) || [];
    const app = selfApp(), installed = selfInstalled();
    if (app && installed) entries.push({app, current: {packageName: app.releases[0].packageName, installed, release: app.releases[0]}});
    return entries;
  }
  function updatesFor(app) {
    return installedVersions(app).filter(current => current.release && current.release.versionCode > current.installed.versionCode).map(current => ({current, release:current.release}));
  }
  function updateFor(app) {return updatesFor(app)[0] || null;}
  function preferredRelease(app) {return updateFor(app)?.release || installedVersions(app).find(current => current.release)?.release || latest(app);}
  function allUpdates() {
    const updates = state.catalog?.apps.flatMap(app => updatesFor(app).map(update => ({app,update}))) || [];
    const self = selfUpdate();
    if (self) updates.unshift(self);
    return updates;
  }
  function queuedUpdate(release) {return ['pending','running','paused','verifying','ready'].includes(downloadFor(release)?.status);}
  async function requestUpdate(app, release) {return app.id === SELF_ID ? call('updateSelf') : call('download', {appId: app.id, releaseId: release.id});}
  function selfBanner() {
    const self = selfUpdate();
    if (!self) return '';
    return `<div class="sync-warning" data-action="goto-updates" role="link" tabindex="0" style="cursor:pointer">${icon('refresh')} 喵仓有新版本 v${esc(self.update.release.version)}（当前 v${esc(self.update.current.installed.version)}），点此前往更新中心</div>`;
  }
  function updateCount() {
    return allUpdates().length;
  }
  function downloadButton(app,release,primary=false) {
    const status = statusFor(release);
    const active = ['下载中','校验中'].includes(status);
    return `<button class="${primary?'primary-button':'download-pill'} ${!release?'waiting':''}" data-action="${release?'download':'pending'}" data-app="${esc(app.id)}" data-release="${esc(release?.id)}" ${active?'aria-label="查看下载进度"':''}>${status==='下载'||status==='更新'?icon('download'):status==='打开'?icon('arrow-up-right'):status==='安装'?icon('phone'):''}${primary && status === '下载'?'下载并安装':status}</button>`;
  }
  function navMarkup(page, mobile=false) {
    const items = [['discover','grid','应用'],['games','puzzle','小游戏'],['updates','refresh','更新'],['downloads','download','下载'],...(!mobile?[['favorites','bookmark','收藏']]:[]),['sources','settings','我的']];
    return items.map(([id,ico,title]) => `<a href="#${id}" class="nav-item ${page===id?'active':''}" ${page===id?'aria-current="page"':''}>${icon(ico)}<span>${title}</span>${id==='updates'&&updateCount()?`<i class="count update-count">${updateCount()}</i>`:''}</a>`).join('');
  }
  function miniFor(app) {return app && state.miniGames.find(game=>game.id===app.id);}
  function playButton(game) {return `<button class="play-button" data-action="play" data-game="${esc(game.id)}">${icon('puzzle')}开始游戏</button>`;}
  function pageLayout(head, body) {return `<header class="page-head"><div class="page-inner">${head}</div></header><section class="page-scroll" tabindex="0" aria-label="内容区域"><div class="page-inner">${body}</div></section>`;}
  function confirmAction(title,description,label,operation) {
    const dialog=$('#confirm-dialog');dialog.querySelector('h2').textContent=title;dialog.querySelector('p').textContent=description;
    const button=$('#confirm-delete');button.textContent=label;
    button.onclick=async()=>{dialog.close();try{await operation();}catch(error){toast(error.message);}};dialog.showModal();
  }
  function transferInfo(download) {
    const rate=transfers.get(download.downloadId)?.rate||0;
    if(!rate||download.status!=='running')return '';
    const seconds=Math.max(0,Math.ceil((download.total-download.bytes)/rate));
    return `<span>${size(rate)}/s</span><span>约剩 ${seconds>60?`${Math.ceil(seconds/60)} 分钟`:`${seconds} 秒`}</span>`;
  }
  function sampleTransfers(downloads) {
    const now=performance.now();
    for(const d of downloads||[]){const previous=transfers.get(d.downloadId);let rate=previous?.rate||0;
      if(previous&&previous.url===d.url&&d.bytes>=previous.bytes&&now>previous.time+100)rate=(d.bytes-previous.bytes)*1000/(now-previous.time);
      transfers.set(d.downloadId,{bytes:d.bytes||0,time:now,rate,url:d.url});
    }
    const ids=new Set((downloads||[]).map(d=>d.downloadId));for(const id of transfers.keys())if(!ids.has(id))transfers.delete(id);
  }

  function appCard(app) {
    const release=preferredRelease(app),game=miniFor(app),installed=installedFor(app),update=updateFor(app);
    const installedLabel=update?'有更新':installed?'已安装':'';
    return `<article class="app-card market-app-card" data-action="detail" data-app="${esc(app.id)}" role="link" tabindex="0" aria-label="查看 ${esc(app.name)} 详情">
      <div class="market-card-main"><a href="#app/${esc(app.id)}" class="market-icon-link"><img class="market-app-icon" src="${esc(app.icon)}" alt="${esc(app.shortName||app.name)} 图标"></a>
      <div class="market-card-copy"><div class="market-card-title"><h3><a href="#app/${esc(app.id)}">${esc(app.name)}</a></h3>${installedLabel?`<em class="installed-label ${update?'has-update':''}">${installedLabel}</em>`:''}</div>
      <p>${esc(app.summary)}</p><div class="market-card-meta"><span>${game?(native?'免安装 · 离线可玩':'免安装 · 浏览器游玩'):esc(app.category)}</span><span>${game?`内置 v${esc(game.version)} · ${game.saveMode==='run'?'自动存档':game.saveMode==='checkpoint'?'阶段存档':'仅保存成绩'}`:release?`v${esc(release.version)}`:'待发布'}</span>${!game&&release?`<span>${size(release.size)}</span>`:''}</div></div></div>
      <div class="market-card-actions">${game?playButton(game):downloadButton(app,release)}${game?`<button class="soft-button" data-action="detail" data-app="${esc(app.id)}">详情 / APK</button>`:''}</div></article>`;
  }
  function filteredApps(favoritesOnly=false) {
    const gamesOnly=route()==='games';
    const apps=state.catalog.apps.filter(a=>(!gamesOnly||miniFor(a))&&(!favoritesOnly||state.favorites.includes(a.id))&&(state.filter==='全部'||gamesOnly||state.filter===a.category)&&`${a.name} ${a.shortName} ${a.summary} ${a.repo}`.toLowerCase().includes(state.search.trim().toLowerCase()));
    return apps.sort((a,b)=>state.sort==='name'?a.name.localeCompare(b.name,'zh-CN'):state.sort==='size'?(preferredRelease(a)?.size??Infinity)-(preferredRelease(b)?.size??Infinity):state.sort==='played'?(state.recent[b.id]||0)-(state.recent[a.id]||0):new Date(preferredRelease(b)?.publishedAt||0)-new Date(preferredRelease(a)?.publishedAt||0));
  }
  function cardsMarkup(favoritesOnly=false) {
    const apps=filteredApps(favoritesOnly);
    return apps.length?apps.map(appCard).join(''):empty('search','还没有找到应用',state.search?'换个关键词，或试试其他分类。':favoritesOnly?'在应用详情页点一下书签，把喜欢的应用收在这里。':route()==='games'?'更新喵仓后即可使用内置小游戏。':'应用正在准备中，稍后再来看看。');
  }
  function empty(ico,title,description,action='') {return `<div class="empty">${icon(ico)}<h2>${title}</h2><p>${description}</p>${action}</div>`;}
  function warning() {return state.error?`<div class="sync-warning">${icon('source')} ${esc(state.error)} 已保留上次加载的应用列表。</div>`:'';}
  function renderDiscover(favoritesOnly=false) {
    const gamesOnly=route()==='games',categories=[...new Set(state.catalog.apps.map(a=>a.category))];
    const title=favoritesOnly?'我的收藏':gamesOnly?'随时玩一局':'我的应用小集';
    const sorting=`<label class="sort-control"><span class="sr-only">应用排序</span><select id="app-sort" aria-label="应用排序">${[['recent','最近更新'],['name','名称排序'],['size','包体大小'],...(gamesOnly?[['played','最近玩过']]:[])].map(([value,label])=>`<option value="${value}" ${state.sort===value?'selected':''}>${label}</option>`).join('')}</select></label>`;
    return pageLayout(`<div class="market-heading"><div><h1>${title}</h1><p>${gamesOnly?'免安装，打开就能玩。':'自己的作品，放在一起。'}</p></div>${gamesOnly?sorting:`<span class="collection-count">${state.catalog.apps.length} 款</span>`}</div>
      <div class="market-search-row"><label class="market-search">${icon('search')}<input id="app-search" type="search" placeholder="${gamesOnly?'查找小游戏':'查找应用'}" aria-label="搜索应用" value="${esc(state.search)}"><button class="market-search-clear" data-action="clear-search" aria-label="清除搜索" ${state.search?'':'hidden'}>${icon('close')}</button></label></div>
      ${gamesOnly?'':`<div class="list-toolbar"><div class="market-categories">${['全部',...categories].map(c=>`<button class="market-category ${state.filter===c?'active':''}" data-action="filter" data-filter="${esc(c)}">${esc(c)}</button>`).join('')}</div>${sorting}</div>`}<div id="result-count" class="result-count" aria-live="polite" ${state.search?'':'hidden'}>找到 ${filteredApps(favoritesOnly).length} 款</div>`,
      `${selfBanner()}${warning()}${gamesOnly?'<div class="mini-note">小游戏存档独立保存在喵仓中，与独立安装的游戏 App 分开。</div>':''}<div id="app-grid" class="app-grid">${cardsMarkup(favoritesOnly)}</div>`);
  }
  function renderDetail(id) {
    const app = appById(id);
    if (!app) return empty('search','这个应用暂时不在仓库里','可以返回应用列表看看。','<a class="primary-button" href="#discover">返回应用列表</a>');
    const r = preferredRelease(app);
    const saved = state.favorites.includes(id);
    return `<button class="back-link" data-action="back">${icon('arrow-left')}返回应用列表</button><article class="detail-hero"><div class="detail-identity"><img class="app-icon" src="${esc(app.icon)}" alt="${esc(app.shortName)} 图标"><div class="identity-text"><h1>${esc(app.name)}</h1><p>${esc(app.tagline)}</p></div><div class="detail-actions"><button class="save-button ${saved?'saved':''}" data-action="favorite" data-app="${esc(id)}" aria-label="${saved?'取消收藏':'收藏应用'}" aria-pressed="${saved}">${icon('bookmark')}</button>${miniFor(app)?playButton(miniFor(app)):""}${downloadButton(app,r,!miniFor(app))}</div></div>${miniFor(app)?`<p class="mini-note">内置小游戏 v${esc(miniFor(app).version)} · ${miniFor(app).orientation==='landscape'?'横屏':'竖屏'} · ${miniFor(app).saveMode==='run'?'游戏自动存档':miniFor(app).saveMode==='checkpoint'?'进度按游戏存档点恢复':'仅保存最佳成绩，退出后对局重开'}</p>`:""}<div class="detail-stats"><div class="detail-stat"><small>当前版本</small><b>${r?'v'+esc(r.version):'等待发布'}</b></div><div class="detail-stat"><small>安装包大小</small><b>${size(r?.size)}</b></div><div class="detail-stat"><small>系统要求</small><b>${r?`Android ${androidVersion(r.minSdk)}+`:'Android'}</b></div><div class="detail-stat"><small>开源许可</small><b>${esc(app.license)}</b></div></div></article><div class="detail-grid"><section class="panel"><h2>关于这款应用</h2><p>${esc(app.description)}</p>${(app.features||[]).map(f=>`<div class="feature"><span>${icon(f.icon)}</span><div><h3>${esc(f.title)}</h3><p>${esc(f.description)}</p></div></div>`).join('')}<a class="source-link" href="https://github.com/${esc(app.repo)}" target="_blank" rel="noopener">${icon('github')}查看源代码 ${icon('arrow-up-right')}</a>${r?.sourceArchive?`<br><a class="source-link" href="${esc(resolveURL(r.sourceArchive))}">${icon('code')}下载此版本源码</a>`:''}</section><section class="panel"><div class="release-heading"><h2>版本动态</h2><span>${r?(r.channel==='preview'?'测试版':'正式版'):'敬请期待'}</span></div>${r?`<div class="release-tag">v${esc(r.version)} <small>${date(r.publishedAt)}</small></div><ul class="notes">${(r.notes||['此版本未提供更新说明。']).map(n=>`<li>${esc(n)}</li>`).join('')}</ul><div class="release-notice">${r.source==='local'?'本地构建导入。版本号与日期读取自安装包，不代表当前源码的全部改动。':'此安装包来自维护者的 GitHub Release。'}</div><dl class="info-rows"><dt>包名</dt><dd>${esc(r.packageName)}</dd><dt>版本代码</dt><dd>${r.versionCode}</dd><dt>CPU 架构</dt><dd>${esc((r.abis||[]).join(' / ')||'通用')}</dd><dt>发布来源</dt><dd>${r.source==='local'?'本地安装包':'GitHub Releases'}</dd></dl><div class="hash-line">SHA-256<br>${esc(r.sha256)}${r.signerSha256?`<br><br>签名证书 SHA-256<br>${esc(r.signerSha256)}`:''}</div>`:`<p>这个项目已加入仓库，Android 安装包还在准备中。</p><div class="release-notice">维护者导入安装包后，刷新应用列表即可下载。</div>`}</section></div>${app.releases.length>1?`<section class="panel" style="margin-top:22px"><h2>历史版本</h2><div class="release-list">${[...app.releases].sort((a,b)=>b.versionCode-a.versionCode).map(rel=>`<div class="release-row"><div><b>v${esc(rel.version)} · ${rel.channel==='preview'?'测试版':'正式版'}</b><small>${date(rel.publishedAt)} · ${size(rel.size)} · ${esc(rel.packageName)}</small></div>${downloadButton(app,rel)}</div>`).join('')}</div></section>`:''}`;
  }
  function androidVersion(api) {return ({23:'6.0',24:'7.0',25:'7.1',26:'8.0',27:'8.1',28:'9',29:'10',30:'11',31:'12',32:'12L',33:'13',34:'14',35:'15',36:'16'})[api]||`API ${api}`;}
  function downloadSourceName(address) {try{const host=new URL(address).hostname;return host==='124.220.71.133'?'腾讯云':host==='github.com'?'GitHub':host;}catch{return '未知';}}
  function renderDownloads() {
    const statuses={pending:'等待系统开始下载',running:'正在下载',paused:'等待网络或下载条件满足',verifying:'正在验证安装包',ready:'校验通过，可以安装',failed:'下载失败',missing:'下载文件已被清除'};
    const completed=state.downloads.filter(d=>['ready','failed','missing'].includes(d.status));
    return pageLayout(`<div class="market-heading"><div><h1>下载管理</h1><p>${native?`已记录 ${state.downloads.length} 个任务${state.availableBytes==null?'':` · 可用 ${size(state.availableBytes)}`}`:'网页下载由浏览器管理'}</p></div>${native&&completed.length?'<button class="soft-button" data-action="clear-downloads">清理文件</button>':''}</div>`,
      !native?empty('phone','用喵仓 App 管理下载','网页下载由浏览器管理。Android 客户端可查看进度、校验并安装 APK。',state.market?`<a class="primary-button" href="${esc(resolveURL(state.market.downloadUrl))}">安装喵仓 Android</a>`:''):
      !state.downloads.length?empty('download','这里还没有下载记录','选择应用下载，或在小游戏里直接开始玩。','<a href="#discover" class="primary-button">浏览应用</a>'):
      `<div class="download-list">${state.downloads.map(d=>{
        const app=appById(d.appId),installed=(state.installed[d.packageName]||(d.packageName===SELF_PACKAGE?selfInstalled():null))?.versionCode>=d.versionCode;
        const pct=d.total>0?Math.min(100,100*d.bytes/d.total):0,current=releaseById(app,d.releaseId),active=['pending','running','paused','verifying'].includes(d.status);
        const canSwitch=current?.sha256===d.sha256&&d.url!==resolveURL(current.downloadUrl)&&['pending','running','paused','failed','missing'].includes(d.status);
        return `<article class="download-card ${active&&!canSwitch&&!installed?'simple-download':''}"><img class="app-icon" src="${esc(app?.icon||'assets/brand.svg')}" alt=""><div class="download-info"><h3>${esc(app?.name||d.name)}</h3><small>v${esc(d.version)} · ${esc(downloadSourceName(d.url))}</small><p class="${d.status==='failed'?'error':''}">${installed?'已安装此版本':esc(d.error||statuses[d.status]||d.status)}</p>
        ${active?`<div class="progress-track" role="progressbar" aria-label="${esc(d.name)} 下载进度" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${Math.round(pct)}"><span style="width:${pct}%"></span></div><div class="download-amount"><span>${size(d.bytes)} / ${size(d.total)}</span><span>${Math.round(pct)}%</span></div><div class="download-amount">${transferInfo(d)}</div>`:`<p>${size(d.size)}${d.status==='ready'?' · SHA-256 已验证':''}</p>`}</div>
        <div class="download-controls">${canSwitch?`<button class="soft-button" data-action="switch-download-source" data-download="${d.downloadId}">换源重下</button>`:''}${installed?`<button class="download-pill" data-action="open" data-package="${esc(d.packageName)}">打开</button>`:d.status==='ready'?`<button class="download-pill" data-action="install" data-download="${d.downloadId}">安装</button>`:['failed','missing'].includes(d.status)?`<button class="soft-button" data-action="retry" data-download="${d.downloadId}">重新下载</button>`:''}<button class="icon-button" data-action="delete" data-download="${d.downloadId}" aria-label="${['running','pending','paused'].includes(d.status)?'取消下载':'删除下载'}">${icon(['running','pending','paused'].includes(d.status)?'close':'trash')}</button></div></article>`;
      }).join('')}</div>`);
  }
  function renderUpdates() {
    if (!native) return `<span class="eyebrow">KEEP THINGS FRESH</span><h1 class="page-title">更新中心</h1><p class="page-subtitle">安装喵仓 Android 后，这里会自动识别手机上的应用版本。</p>${empty('phone','更新中心在 Android 客户端可用','网页版可以浏览和下载应用，客户端会读取已安装版本，提示哪些应用需要更新。',state.market?`<a class="primary-button" href="${esc(resolveURL(state.market.downloadUrl))}">${icon('phone')}安装喵仓 Android</a>`:'<a href="#discover" class="soft-button">去发现应用</a>')}`;
    const updates = allUpdates();
    const installed = allInstalledEntries().filter(({current}) => !current.release || current.release.versionCode <= current.installed.versionCode);
    const toDownload = updates.filter(({update}) => !queuedUpdate(update.release));
    const hasInstalled = updates.length + installed.length > 0;
    const hasAvailable = installed.some(({current}) => current.release);
    const emptyState = !hasInstalled ? empty('phone','还没有安装仓库中的应用','安装应用后，这里会显示已安装版本和可用更新。','<a href="#discover" class="primary-button">去发现应用</a>') : !hasAvailable ? empty('time','暂无可用版本','已识别手机上的应用，等待仓库发布对应安装包后即可检查更新。') : empty('check','当前无需更新','已发布的对应版本没有可用更新。');
    return `<span class="eyebrow">KEEP THINGS FRESH</span><h1 class="page-title">更新中心${updates.length?`<span class="title-count">${updates.length}</span>`:''}</h1><p class="page-subtitle">把常用的应用，保持在最新状态。</p>${warning()}${updates.length?`<section class="update-section"><div class="section-top"><div class="section-heading"><h2>可以更新</h2><span class="tiny-label">AVAILABLE NOW</span></div>${toDownload.length?`<button class="soft-button" data-action="update-all" ${batchBusy?'disabled':''}>${batchBusy?'正在加入队列…':'全部更新'}</button>`:''}</div><div class="download-list">${updates.map(({app,update})=>`<article class="download-card update-card"><img class="app-icon" src="${esc(app.icon)}" alt=""><div class="download-info"><h3>${esc(app.name)} · ${update.release.channel==='preview'?'测试版':'正式版'}</h3><p>已安装 v${esc(update.current.installed.version)} · 新版 v${esc(update.release.version)} · ${size(update.release.size)}</p><small class="update-notes">${esc((update.release.notes||[])[0]||'此版本未提供更新说明。')}</small></div><div class="download-controls">${downloadButton(app,update.release)}</div></article>`).join('')}</div></section>`:emptyState}${installed.length?`<section class="update-section installed-section"><div class="section-top"><div class="section-heading"><h2>已安装</h2><span class="tiny-label">ON YOUR DEVICE</span></div></div><div class="installed-list">${installed.map(({app,current})=>`<div class="installed-row"><img class="app-icon" src="${esc(app.icon)}" alt=""><div><b>${esc(app.name)}</b><small>v${esc(current.installed.version)} · ${!current.release?'暂无可用版本':current.installed.versionCode>current.release.versionCode?'已安装更高版本':'已是最新版本'}</small><small>${esc(current.packageName)}</small></div><span>${icon(current.release?'check':'time')}</span></div>`).join('')}</div></section>`:''}`;
  }
  function renderSources() {
    return pageLayout('<div class="market-heading"><div><h1>我的</h1><p>收藏、下载设置和应用源。</p></div></div>',`${warning()}
      <div class="account-links"><a href="#favorites">${icon('bookmark')}我的收藏 <b>${state.favorites.length}</b>${icon('arrow-right')}</a><a href="#updates">${icon('phone')}已安装应用 <b>${allInstalledEntries().length}</b>${icon('arrow-right')}</a></div>
      <section class="panel source-panel"><h2>下载设置</h2><label class="preference-row"><span><b>仅在 Wi-Fi 下下载</b><small>对新建和重试的 APK 下载任务生效</small></span><input id="wifi-only" type="checkbox" role="switch" ${state.preferences.wifiOnly?'checked':''} ${native?'':'disabled'}></label>${!native?'<p>此设置在 Android 客户端使用。</p>':''}</section>
      <section class="panel source-panel"><div class="section-top"><h2>应用源</h2><span class="status-pill">${state.connected?'已连接':'离线目录'}</span></div><p>${state.connected?'已连接远程目录，下载按当前源提供的地址进行。':'当前保留可用目录，联网后可检查新版本。'}</p><div class="source-state">${icon('source')}<div><b>${esc(state.catalog.name)}</b><small>${esc(state.source||'内置应用目录')}</small></div></div><dl class="info-rows"><dt>可用应用</dt><dd>${state.catalog.apps.length} 款</dd><dt>目录更新</dt><dd>${date(state.catalog.updatedAt)}</dd><dt>内置小游戏</dt><dd>${state.miniGames.length} 款 · 离线可玩</dd></dl><div class="button-row"><button class="primary-button" data-action="refresh">${icon('refresh')}检查新版本</button><button class="soft-button" data-action="settings">设置地址</button></div></section>
      <section class="panel source-panel"><h2>关于喵仓</h2><p>当前客户端 ${esc(state.self?.version||'网页版')} · moercat 的个人应用小集</p><p>无需账号，不含统计 SDK。小游戏数据保存在本机，卸载喵仓会清除其本地数据。</p><div class="button-row"><a class="soft-button" href="https://github.com/moercat/moe-market">项目与反馈</a><a class="soft-button" href="#games">浏览小游戏</a></div></section>`);
  }
  function render() {
    const previous=$('.page-scroll');if(previous&&renderedRoute)scrollPositions.set(renderedRoute,previous.scrollTop);
    const page=route(),active=page.startsWith('app/')?'discover':page;
    $('#client-version').textContent=state.self?.version?`喵仓 Android · ${state.self.version}`:'喵仓网页版';
    $('#desktop-nav').innerHTML=navMarkup(active);$('#mobile-nav').innerHTML=navMarkup(active==='favorites'?'sources':active,true);
    $('#client-install').innerHTML=!native&&state.market?`<a class="install-market" href="${esc(resolveURL(state.market.downloadUrl))}">安装喵仓</a>`:'';
    $('#page-label').textContent=({discover:'应用小集',games:'小游戏',updates:'更新中心',downloads:'下载管理',favorites:'我的收藏',sources:'我的'})[active]||'应用小集';
    $('.connection').classList.toggle('offline',!state.connected);$('#connection-text').textContent=state.connected?'应用源已连接':'使用内置目录';
    if(!state.catalog){$('#main').innerHTML=pageLayout('',`<div class="loading">${icon('refresh')}正在打开应用小集…</div>`);return;}
    $('#main').innerHTML=page.startsWith('app/')?renderDetail(decodeURIComponent(page.slice(4))):page==='updates'?renderUpdates():page==='downloads'?renderDownloads():page==='sources'?renderSources():renderDiscover(page==='favorites');
    // Legacy detail/update templates share the same fixed header + scroll body contract.
    if(!$('#main > .page-scroll')){
      const header=document.createElement('header');header.className='page-head';
      const heading=document.createElement('div');heading.className='page-inner';header.appendChild(heading);
      for(const child of [...$('#main').children])if(child.matches('.page-title,.page-subtitle,.eyebrow,.back-link'))heading.appendChild(child);
      const scroll=document.createElement('section');scroll.className='page-scroll';scroll.tabIndex=0;scroll.setAttribute('aria-label','内容区域');
      const inner=document.createElement('div');inner.className='page-inner';while($('#main').firstChild)inner.appendChild($('#main').firstChild);scroll.appendChild(inner);$('#main').append(header,scroll);
    }
    renderedRoute=page;$('.page-scroll').scrollTop=scrollPositions.get(page)||0;
    $('#app-search')?.addEventListener('input',event=>{state.search=event.target.value;$('#app-grid').innerHTML=cardsMarkup(page==='favorites');$('#result-count').textContent=`${state.search?'找到':'共'} ${filteredApps(page==='favorites').length} 款`;$('.market-search-clear').hidden=!state.search;$('#result-count').hidden=!state.search;});
    $('#app-sort')?.addEventListener('change',event=>{state.sort=event.target.value;$('#app-grid').innerHTML=cardsMarkup(page==='favorites');});
    $('#wifi-only')?.addEventListener('change',async event=>{const value=event.target.checked;event.target.disabled=true;try{await call('setDownloadPreferences',{wifiOnly:value});state.preferences.wifiOnly=value;toast(value?'新下载将等待 Wi-Fi':'新下载可使用当前网络');}catch(error){event.target.checked=!value;toast(error.message);}finally{event.target.disabled=false;}});
  }
  function applyState(data) {
    sampleTransfers(data.downloads);
    Object.assign(state,{miniGames:data.miniGames||state.miniGames,preferences:data.preferences||state.preferences,availableBytes:data.availableBytes??state.availableBytes,catalog:data.catalog,source:data.source||'',downloads:data.downloads||[],installed:data.installed||{},self:data.self||state.self,market:data.market||null});
  }
  async function refreshState() {
    if (!native || pollBusy || document.hidden) return;
    pollBusy=true;
    try {const data=await call('getState');const changed=JSON.stringify([state.catalog,state.source,state.market,state.self,state.downloads,state.installed,state.preferences])!==JSON.stringify([data.catalog,data.source,data.market,data.self,data.downloads,data.installed,data.preferences||state.preferences]);applyState(data);if((changed||route()==='downloads'&&state.downloads.some(d=>d.status==='running')) && !$('#settings-dialog').open && !$('#confirm-dialog').open && !$('#app-search')?.matches(':focus')) render();}catch(e){console.warn(e.message);}finally{pollBusy=false;}
  }
  function resolveURL(path) {return new URL(path,state.source?`${state.source.replace(/\/$/,'')}/`:location.href).href;}
  async function fetchCatalog(source) {
    const url = new URL(source || location.href);
    if (!['http:','https:'].includes(url.protocol)||url.username||url.password||url.search||url.hash) throw new Error('请填写 HTTP 或 HTTPS 下载站地址。');
    const base = url.href.replace(/(?:\/catalog\.json)?\/$/,'').replace(/\/catalog\.json$/,'');
    const response = await fetch(`${base}/catalog.json`,{cache:'no-store',signal:AbortSignal.timeout(20000)});
    if(!response.ok)throw new Error(`应用源返回 ${response.status}，请确认地址。`);
    const catalog=await response.json();
    if(catalog.schemaVersion!==1||!Array.isArray(catalog.apps)||catalog.apps.some(a=>!a.id||!Array.isArray(a.releases))) throw new Error('这个地址不是有效的喵仓应用源。');
    return {catalog,source:base};
  }
  async function sync(source) {
    if(syncBusy)return;
    syncBusy=true;
    document.querySelectorAll('[data-action="refresh"] svg').forEach(el=>el.classList.add('spinning'));
    try {
      if(native)applyState(await call(source?'setSource':'sync',source?{url:source}:{}));
      else {const result=await fetchCatalog(source||state.source||new URL('.',location.href).href.replace(/\/$/,''));Object.assign(state,result);storage.set('moe-source',result.source);storage.set('moe-catalog',result.catalog);}
      state.connected=true;state.error='';render();const self=selfUpdate();toast(self?`发现喵仓新版本 v${self.update.release.version}，可在更新中心更新`:'应用列表已更新');
    }catch(e){state.error=e.message;state.connected=false;render();throw e;}
    finally{syncBusy=false;document.querySelectorAll('.spinning').forEach(el=>el.classList.remove('spinning'));}
  }
  async function handleAction(button) {
    const action=button.dataset.action;
    const app=appById(button.dataset.app);
    switch(action){
      case 'detail': location.hash=`app/${button.dataset.app}`;break;
      case 'back': location.hash=miniFor(appById(decodeURIComponent(route().slice(4))))?'games':'discover';break;
      case 'play': {
        if(playingBusy)break;const game=state.miniGames.find(item=>item.id===button.dataset.game);if(!game)throw Error('小游戏暂时不可用，请更新喵仓。');
        playingBusy=true;button.disabled=true;try{if(native)await call('playMiniGame',{gameId:game.id});else location.assign(`player.html?id=${encodeURIComponent(game.id)}`);state.recent[game.id]=Date.now();storage.set('moe-recent-games',state.recent);}finally{playingBusy=false;button.disabled=false;}break;
      }
      case 'clear-downloads': confirmAction('清理下载文件？','将删除已下载、失败和失效的 APK 及记录；未安装的包需要重新下载。正在下载的任务、已安装应用和小游戏存档会保留。','清理文件',async()=>{const count=await call('clearCompletedDownloads');await refreshState();render();toast(`已清理 ${count} 个任务`);});break;
      case 'goto-updates': location.hash='updates';break;
      case 'explore': $('#apps-section').scrollIntoView({behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth',block:'start'});break;
      case 'filter': state.filter=button.dataset.filter;render();break;
      case 'clear-search': state.search='';render();$('#app-search')?.focus();break;
      case 'favorite': state.favorites=state.favorites.includes(app.id)?state.favorites.filter(id=>id!==app.id):[...state.favorites,app.id];storage.set('moe-favorites',state.favorites);render();toast(state.favorites.includes(app.id)?'已加入收藏':'已取消收藏');break;
      case 'settings': $('#source-url').value=state.source||new URL('.',location.href).href.replace(/\/$/,'');$('#source-error').textContent='';$('#settings-dialog').showModal();break;
      case 'choose-source': if(syncBusy)return;button.disabled=true;try{await sync(button.dataset.source);$('#settings-dialog').close();}finally{button.disabled=false;}break;
      case 'close-settings': $('#settings-dialog').close();break;
      case 'refresh': if(native && !state.source){$('#source-url').value='';$('#source-error').textContent='';$('#settings-dialog').showModal();}else await sync();break;
      case 'update-all': {
        if(!native){toast('请在 Android 客户端使用全部更新');break;}
        if(batchBusy)break;
        const updates=allUpdates().filter(({update})=>!queuedUpdate(update.release));
        batchBusy=true;button.disabled=true;
        let added=0;const failed=[];
        try{
          for(const {app,update} of updates){
            try{
              const download=downloadFor(update.release);
              if(download && ['failed','missing'].includes(download.status)) await call('retry',{downloadId:download.downloadId});
              else await requestUpdate(app,update.release);
              added++;
            }catch(error){failed.push(app.name);}
          }
          await refreshState();
        }finally{batchBusy=false;render();}
        toast(failed.length?`已加入 ${added} 个更新，${failed.length} 个失败（${failed.join('、')}），可单独重试`:added?`已加入 ${added} 个更新，下载完成后请确认安装`:'更新已在下载或等待安装');break;
      }
      case 'pending': location.hash=`app/${app.id}`;toast('安装包还在准备中，发布后就能下载');break;
      case 'download': {
        const release=releaseById(app,button.dataset.release);
        if(!release)throw new Error('找不到这个版本，请刷新应用列表。');
        if(!native){toast('正在交给浏览器下载，完成后打开 APK 安装');location.assign(resolveURL(release.downloadUrl));break;}
        const status=statusFor(release);
        if(status==='打开'){await call('open',{packageName:release.packageName});break;}
        if(['下载中','校验中'].includes(status)){location.hash='downloads';break;}
        if(status==='安装'){await call('install',{downloadId:downloadFor(release).downloadId});await refreshState();toast('正在校验安装包，完成后打开系统安装器');break;}
        const download=downloadFor(release);
        if(download && ['failed','missing'].includes(download.status)) await call('retry',{downloadId:download.downloadId});
        else await requestUpdate(app,release);
        await refreshState();toast('已加入下载队列');location.hash='downloads';break;
      }
      case 'install': await call('install',{downloadId:Number(button.dataset.download)});await refreshState();toast('正在校验安装包，完成后打开系统安装器');break;
      case 'open': await call('open',{packageName:button.dataset.package});break;
      case 'delete': confirmAction('删除下载文件？','将清除此安装包和下载记录，已安装的应用会保留。','删除文件',async()=>{await call('delete',{downloadId:Number(button.dataset.download)});await refreshState();render();toast('已清除下载文件');});break;
      case 'cancel-delete': $('#confirm-dialog').close();break;
      case 'switch-download-source': await call('switchDownloadSource',{downloadId:Number(button.dataset.download)});await refreshState();render();toast('已使用当前应用源重新下载');break;
      case 'retry': await call('retry',{downloadId:Number(button.dataset.download)});await refreshState();render();break;
    }
  }
  document.addEventListener('click',async e=>{
    const button=e.target.closest('[data-action]');
    if(button){e.preventDefault();try{await handleAction(button);}catch(error){toast(error.message);}return;}
    const anchor=e.target.closest('a[href^="https:"],a[href^="http:"]');
    if(native && anchor){e.preventDefault();try{await call('external',{url:anchor.href});}catch(error){toast(error.message);}}
  });
  document.addEventListener('error',event=>{const img=event.target;if(img instanceof HTMLImageElement&&!img.dataset.fallback){img.dataset.fallback='true';img.src='assets/brand.svg';}},true);
  document.addEventListener('keydown',e=>{if(e.key==='Enter'&&e.target.matches('.card-cover[role="link"],.market-app-card[role="link"]'))e.target.click();});
  window.addEventListener('hashchange',()=>{render();});
  document.addEventListener('visibilitychange',()=>{if(!document.hidden)refreshState();});
  $('#source-form').addEventListener('submit',async e=>{
    e.preventDefault();const button=e.submitter;button.disabled=true;$('#source-error').textContent='';
    try{await sync($('#source-url').value.trim());$('#settings-dialog').close();}catch(error){$('#source-error').textContent=error.message;}finally{button.disabled=false;}
  });
  async function init(){
    hydrateIcons();render();
    if(!native){try{const response=await fetch('games/manifest.json',{cache:'no-cache'});if(response.ok)state.miniGames=(await response.json()).games||[];}catch{}}
    if(native){
      try{applyState(await call('getState'));render();if(state.source)sync().catch(()=>{});else{state.error='';render();}}catch(error){state.error=error.message;render();}
      setInterval(refreshState,1500);
    }else{
      state.catalog=storage.get('moe-catalog',null);
      state.source=storage.get('moe-source',new URL('.',location.href).href.replace(/\/$/,''));
      try{const result=await fetchCatalog(state.source);Object.assign(state,result);storage.set('moe-catalog',result.catalog);state.connected=true;}catch(error){state.error=error.message;}
      try{const response=await fetch('market.json',{cache:'no-store'});if(response.ok)state.market=await response.json();}catch{}
      if(!state.catalog){$('#main').innerHTML=empty('source','暂时连接不上应用源','请检查网络或切换下载源。','<button class="primary-button" data-action="settings">设置应用源</button>');return;}
      render();
    }
  }
  init();
})();
