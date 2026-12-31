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
    'chevron-down': '<path d="m6 9 6 6 6-6"/>',
    'chevron-right': '<path d="m9 6 6 6-6 6"/>',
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
    info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v5m0-8h.01"/>',
  };
  const icon = (name) => `<svg viewBox="0 0 24 24" aria-hidden="true">${paths[name] || paths.grid}</svg>`;
  const $ = (selector) => document.querySelector(selector);
  const esc = (value) => String(value ?? "").replace(/[&<>"']/g, (c) => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const size = (bytes) => {if (!bytes) return '0 B';const i=Math.min(3,Math.floor(Math.log(Number(bytes))/Math.log(1024)));return `${(Number(bytes)/1024**i).toFixed(i?1:0)} ${['B','KiB','MiB','GiB'][i]}`;};
  const date = (value) => value ? new Date(value).toLocaleDateString('zh-CN', {year:'numeric',month:'2-digit',day:'2-digit'}).replaceAll('/','.') : '等待发布';
  const storage = {get(k,fallback){try{return JSON.parse(localStorage.getItem(k)) ?? fallback;}catch{return fallback;}}, set(k,v){try{localStorage.setItem(k,JSON.stringify(v));}catch{}}};
  const session = {get(k,fallback){try{return JSON.parse(sessionStorage.getItem(k)) ?? fallback;}catch{return fallback;}}, set(k,v){try{sessionStorage.setItem(k,JSON.stringify(v));}catch{}}};
  const native = !!window.MoeNative;
  if (native) {
    // MainActivity pads the WebView itself for system bars, cutout and keyboard.
    // Zero the CSS safe-area variables so the page never consumes the same inset twice.
    for (const edge of ['top','right','bottom','left']) document.documentElement.style.setProperty(`--safe-${edge}`, '0px');
  }
  const SELF_ID = 'moe-market';
  const SELF_PACKAGE = 'cat.moercat.market';
  const SAVE_HINTS = {run:'退出后从最近一次自动存档继续。', checkpoint:'按游戏存档点保存，未到存档点的对局可能结束。', scores:'仅保存最佳成绩，退出后本局将重新开始。'};
  const pending = new Map();
  let seq = 0;
  let toastTimer;
  let syncBusy = false;
  let pollBusy = false;
  let batchBusy = false;
  let playingBusy = false;
  let renderedRoute = '';
  let selfUpdateApp = '';
  const scrollPositions = new Map(Object.entries(session.get('moe-scroll', {})));
  const transfers = new Map();
  const savedUi = session.get('moe-ui', {});
  const defaultLists = () => ({discover:{search:'',filter:'全部',sort:'recent'}, games:{search:'',sort:'recent'}, favorites:{search:'',sort:'recent'}});
  const savedLists = savedUi && typeof savedUi === 'object' ? savedUi.lists : null;
  const state = {
    loading:true, catalog:null, market:null, self:null, downloads:[], installed:{}, source:'', miniGames:[],
    preferences:{wifiOnly:false}, availableBytes:null,
    recent: storage.get('moe-recent-games', {}),
    favorites: storage.get('moe-favorites', []),
    lists: Object.assign(defaultLists(), savedLists || {}),
    error:'', connected:false, syncError:'', lastSync:null,
    detailOrigin: savedUi?.detailOrigin || null,
    expandedDownloads:new Set(), expandedUpdates:new Set(), expandedReleases:new Set(),
    selectionMode:false, selectedDownloads:new Set(),
  };
  const listKeys = ['discover','games','favorites'];

  function persistUi() {
    session.set('moe-ui', {lists:state.lists, detailOrigin:state.detailOrigin});
  }
  function persistScroll() {
    session.set('moe-scroll', Object.fromEntries(scrollPositions));
  }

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
      const sheet = $('#sheet-dialog'), releases = $('#releases-dialog'), selfDialog = $('#self-update-dialog'), settings = $('#settings-dialog'), confirm = $('#confirm-dialog');
      if (sheet?.open) { sheet.close(); return; }
      if (releases?.open) { releases.close(); return; }
      if (selfDialog?.open) { selfDialog.close(); return; }
      if (settings?.open) { settings.close(); return; }
      if (confirm?.open) { confirm.close(); return; }
      const page = route();
      if (page === 'downloads' && state.selectionMode) { exitSelection(); return; }
      if (page.startsWith('app/')) { location.hash = detailBackRoute(); return; }
      if (['installed','settings','favorites'].includes(page)) { location.hash = 'sources'; return; }
      if (page !== 'discover') { location.hash = 'discover'; return; }
      call('exit').catch(()=>{});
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
  function listState(key) {return state.lists[key] || (state.lists[key] = {search:'', sort:'recent', ...(key==='discover'?{filter:'全部'}:{})});}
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
  function installedPackage(release) {return release ? (state.installed[release.packageName] || (release.packageName === SELF_PACKAGE ? selfInstalled() : null)) : null;}
  function statusFor(release) {
    if (!release) return '等待发布';
    const installed = installedPackage(release);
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
  function appUpdates() {
    return state.catalog?.apps.flatMap(app => updatesFor(app).map(update => ({app,update}))) || [];
  }
  function allUpdates() {
    const updates = appUpdates();
    const self = selfUpdate();
    if (self) updates.unshift(self);
    return updates;
  }
  function updateCount() {return allUpdates().length;}
  function queuedUpdate(release) {return ['pending','running','paused','verifying','ready'].includes(downloadFor(release)?.status);}
  async function requestUpdate(app, release) {return app.id === SELF_ID ? call('updateSelf') : call('download', {appId: app.id, releaseId: release.id});}
  function selfBanner() {
    const self = selfUpdate();
    if (!self) return '';
    return `<a class="sync-warning self-banner" href="#updates">${icon('refresh')}<span>喵仓有新版本 v${esc(self.update.release.version)}（当前 v${esc(self.update.current.installed.version)}），前往更新中心查看</span></a>`;
  }
  function downloadButton(app,release,primary=false) {
    const status = statusFor(release);
    const active = ['下载中','校验中'].includes(status);
    const label = primary && status === '下载' ? '下载并安装' : !primary && status === '下载' ? '下载 APK' : status;
    return `<button class="${primary?'primary-button':'download-pill'} ${!release?'waiting':''}" data-action="${release?'download':'pending'}" data-app="${esc(app.id)}" data-release="${esc(release?.id)}" ${active?'aria-label="查看下载进度"':''}>${status==='下载'||status==='更新'?icon('download'):status==='打开'?icon('arrow-up-right'):status==='安装'?icon('phone'):''}${label}</button>`;
  }
  function navMarkup(page, mobile=false) {
    const items = [['discover','grid','应用'],['games','puzzle','小游戏'],['updates','refresh','更新'],['downloads','download','下载'],...(!mobile?[['favorites','bookmark','收藏']]:[]),['sources','settings','我的']];
    return items.map(([id,ico,title]) => `<a href="#${id}" class="nav-item ${page===id?'active':''}" ${page===id?'aria-current="page"':''}>${icon(ico)}<span>${title}</span>${id==='updates'&&updateCount()?`<i class="count update-count">${updateCount()}</i>`:''}</a>`).join('');
  }
  function miniFor(app) {return app && state.miniGames.find(game=>game.id===app.id);}
  function playButton(game) {return `<button class="play-button" data-action="play" data-game="${esc(game.id)}">${icon('puzzle')}开始游戏</button>`;}
  function pageLayout(head, body) {return `<header class="page-head"><div class="page-inner">${head}</div></header><section class="page-scroll" tabindex="0" aria-label="内容区域"><div class="page-inner">${body}</div></section>`;}
  function showDialog(dialog) {
    if(dialog.open) return;
    dialog._returnFocus=document.activeElement instanceof HTMLElement?document.activeElement:null;
    dialog.dataset.openedAt=String(Date.now());
    dialog.showModal();
  }
  function confirmAction(title,description,label,operation) {
    const dialog=$('#confirm-dialog');dialog.querySelector('h2').textContent=title;dialog.querySelector('p').textContent=description;
    const button=$('#confirm-delete');button.textContent=label;
    button.onclick=async()=>{dialog.close();try{await operation();}catch(error){toast(error.message);}};showDialog(dialog);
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
  function empty(ico,title,description,action='') {return `<div class="empty">${icon(ico)}<h2>${title}</h2><p>${description}</p>${action}</div>`;}
  function warning() {
    if (!state.error) return '';
    return `<div class="sync-warning" role="status">${icon('source')}<span class="sync-warning-text">${esc(state.error)}${state.catalog?' 已保留上次加载的应用列表。':''}</span><button class="soft-button warning-retry" data-action="refresh">重试</button></div>`;
  }
  function tileBadge(release, installed, update) {
    const download = release ? downloadFor(release) : null;
    if (download?.status === 'ready') return '<span class="tile-badge ready">待安装</span>';
    if (download && ['pending','running','paused','verifying'].includes(download.status)) return '<span class="tile-badge downloading">下载中</span>';
    if (update) return '<span class="tile-badge update">更新</span>';
    if (installed) return '<span class="tile-badge installed">已装</span>';
    return '';
  }
  function appCard(app) {
    const release=preferredRelease(app),game=miniFor(app),installed=installedFor(app),update=updateFor(app);
    const badge=tileBadge(release, installed, update);
    return `<article class="app-card market-app-card app-tile" data-action="detail" data-app="${esc(app.id)}" data-longpress="app" role="link" tabindex="0" aria-label="查看 ${esc(app.name)} 详情">
      <span class="tile-icon-wrap"><img class="market-app-icon" src="${esc(app.icon)}" alt="${esc(app.shortName||app.name)} 图标" draggable="false">${badge}</span>
      <h3><a href="#app/${esc(app.id)}">${esc(app.name)}</a></h3>
      <p class="sr-only">${esc(app.summary)}</p>
      <span class="sr-only">${game?`内置小游戏 v${esc(game.version)}`:release?`v${esc(release.version)}`:'等待发布'}</span></article>`;
  }
  function gameCard(app) {
    const release=preferredRelease(app),game=miniFor(app),installed=installedFor(app),update=updateFor(app);
    const badge=tileBadge(release, installed, update);
    return `<article class="app-card market-app-card app-tile game-tile" data-action="play" data-game="${esc(app.id)}" data-app="${esc(app.id)}" data-longpress="game" role="link" tabindex="0" aria-label="开始游戏 ${esc(app.name)}">
      <span class="tile-icon-wrap"><img class="market-app-icon" src="${esc(app.icon)}" alt="${esc(app.shortName||app.name)} 图标" draggable="false">${badge}</span>
      <h3>${esc(app.name)}</h3>
      <p class="sr-only">${esc(app.summary||app.tagline)} · 内置小游戏 v${esc(game?.version||'')}，长按查看介绍</p></article>`;
  }
  function filteredApps(key) {
    const ls=listState(key), gamesOnly=key==='games';
    const apps=(state.catalog?.apps || []).filter(a=>{
      if(key==='favorites' && !state.favorites.includes(a.id)) return false;
      if(gamesOnly && !miniFor(a)) return false;
      if(key==='discover' && ls.filter!=='全部' && ls.filter!==a.category) return false;
      return `${a.name} ${a.shortName||''} ${a.summary||''} ${a.repo||''}`.toLowerCase().includes(ls.search.trim().toLowerCase());
    });
    const order = ls.sort === 'played' && gamesOnly ? 'played' : ['name','size','recent'].includes(ls.sort) ? ls.sort : 'recent';
    return apps.sort((a,b)=>order==='name'?a.name.localeCompare(b.name,'zh-CN'):order==='size'?(preferredRelease(a)?.size??Infinity)-(preferredRelease(b)?.size??Infinity):order==='played'?(state.recent[b.id]||0)-(state.recent[a.id]||0):new Date(preferredRelease(b)?.publishedAt||0)-new Date(preferredRelease(a)?.publishedAt||0));
  }
  function cardsMarkup(key) {
    const ls=listState(key), apps=filteredApps(key);
    if (apps.length) return apps.map(app=>key==='games'?gameCard(app):appCard(app)).join('');
    if (ls.search) return empty('search','还没有找到应用',key==='games'?'换个关键词，或清空搜索查看全部小游戏。':'换个关键词，或试试其他分类。','<button class="primary-button" data-action="clear-search">清除搜索</button>');
    if (key==='favorites') return empty('bookmark','还没有收藏的应用','在应用详情页点一下书签，或长按应用图标收藏。','<a class="primary-button" href="#discover">去浏览应用</a>');
    if (key==='games') return empty('puzzle','小游戏暂时不可用','更新喵仓后即可使用内置小游戏。');
    if (ls.filter !== '全部') return empty('grid','这个分类还没有应用','可以换一个分类看看。','<button class="primary-button" data-action="reset-filter">查看全部应用</button>');
    return empty('search','应用正在准备中，稍后再来看看。','');
  }
  function recentGamesMarkup(hidden=false) {
    const apps=Object.entries(state.recent).sort((a,b)=>b[1]-a[1]).map(([id])=>state.catalog?.apps.find(a=>a.id===id)).filter(a=>a&&miniFor(a)).slice(0,4);
    if(!apps.length) return '';
    return `<section class="recent-section" aria-label="最近游玩" ${hidden?'hidden':''}><div class="section-top"><h2>最近游玩</h2><span class="muted small-text">接着上次继续</span></div><div class="recent-grid">${apps.map(app=>{const game=miniFor(app);return `<article class="recent-game" data-action="play" data-game="${esc(app.id)}" data-app="${esc(app.id)}" data-longpress="game" role="link" tabindex="0" aria-label="继续游戏 ${esc(app.name)}"><img src="${esc(app.icon)}" alt="" draggable="false"><div><b>${esc(app.name)}</b><small>v${esc(game.version)} · 最近游玩</small></div>${icon('arrow-right')}</article>`;}).join('')}</div></section>`;
  }
  function renderDiscover(key='discover') {
    const favoritesOnly=key==='favorites', gamesOnly=key==='games', ls=listState(key);
    const title=favoritesOnly?'我的收藏':gamesOnly?'随时玩一局':'我的应用小集';
    const subtitle=favoritesOnly?'收藏的应用，都在这里。':gamesOnly?'免安装，打开就能玩。':'自己的作品，放在一起。';
    const heading=`<div class="market-heading"><div><h1>${title}</h1><p>${subtitle}</p></div><span class="collection-count">${gamesOnly?`${filteredApps(key).length} 款小游戏`:favoritesOnly?`${state.favorites.length} 款收藏`:`${state.catalog?.apps.length||0} 款`}</span></div>`;
    if (!state.catalog) {
      if (state.loading) return pageLayout('', `<div class="loading">${icon('refresh')}正在打开应用小集…</div>`);
      return pageLayout(heading, empty('source','暂时连接不上应用源',state.error?esc(state.error):'请检查网络或切换应用源。','<div class="empty-actions"><button class="primary-button" data-action="refresh">重试</button><button class="soft-button" data-action="settings">设置应用源</button></div>'));
    }
    const categories=[...new Set(state.catalog.apps.map(a=>a.category))];
    const sortOptions=(gamesOnly?[['recent','最近更新'],['played','最近玩过'],['name','名称排序'],['size','包体大小']]:[['recent','最近更新'],['name','名称排序'],['size','包体大小']]);
    const sorting=`<label class="sort-control"><span class="sr-only">应用排序</span><select id="app-sort" aria-label="应用排序">${sortOptions.map(([value,label])=>`<option value="${value}" ${ls.sort===value?'selected':''}>${label}</option>`).join('')}</select></label>`;
    const toolbar=gamesOnly?`<div class="list-toolbar games-toolbar"><span class="collection-count">${ls.search?`找到 ${filteredApps(key).length} 款`:`${filteredApps(key).length} 款小游戏`}</span>${sorting}</div>`
      :favoritesOnly?`<div class="list-toolbar"><span class="collection-count">${filteredApps(key).length} 款收藏</span>${sorting}</div>`
      :`<div class="list-toolbar"><div class="market-categories">${['全部',...categories].map(c=>`<button class="market-category ${ls.filter===c?'active':''}" data-action="filter" data-filter="${esc(c)}" aria-pressed="${ls.filter===c}">${esc(c)}</button>`).join('')}</div>${sorting}</div>`;
    const searchRow=`<div class="market-search-row"><label class="market-search">${icon('search')}<input id="app-search" type="search" placeholder="${gamesOnly?'查找小游戏':'查找应用'}" aria-label="搜索应用" value="${esc(ls.search)}"><button class="market-search-clear" data-action="clear-search" aria-label="清除搜索" ${ls.search?'':'hidden'}>${icon('close')}</button></label></div>`;
    const resultCount=`<div id="result-count" class="result-count" aria-live="polite">${ls.search?`找到 ${filteredApps(key).length} 款`:`共 ${filteredApps(key).length} 款`}</div>`;
    const recent=gamesOnly ? recentGamesMarkup(false) : '';
    const note=gamesOnly?'<div class="mini-note">点按游戏开始，长按查看介绍。小游戏存档独立保存在喵仓中，与独立安装的 App 分开。</div>':'';
    const body=`${searchRow}${toolbar}${resultCount}${selfBanner()}${warning()}${recent}${note}<div id="app-grid" class="app-grid">${cardsMarkup(key)}</div>`;
    return pageLayout(heading, body);
  }
  function androidVersion(api) {return ({23:'6.0',24:'7.0',25:'7.1',26:'8.0',27:'8.1',28:'9',29:'10',30:'11',31:'12',32:'12L',33:'13',34:'14',35:'15',36:'16'})[api]||`API ${api}`;}
  function downloadSourceName(address) {try{const host=new URL(address).hostname;return host==='124.220.71.133'?'腾讯云':host==='moercat.github.io'?'GitHub':host;}catch{return '未知';}}
  function sourceName(address) {try{const host=new URL(address).hostname;return host==='124.220.71.133'?'腾讯云应用源':host==='moercat.github.io'?'GitHub 应用源':'自定义应用源';}catch{return '自定义应用源';}}
  function detailBackRoute() {
    if (state.detailOrigin && ['discover','games','favorites','installed'].includes(state.detailOrigin)) return state.detailOrigin;
    const id = decodeURIComponent(route().slice(4));
    return miniFor(appById(id)) ? 'games' : 'discover';
  }
  function detailBackLabel() {
    return ({discover:'返回应用列表', games:'返回小游戏库', favorites:'返回我的收藏', installed:'返回已安装'})[detailBackRoute()] || '返回应用列表';
  }
  function gameSaveLabel(game) {return SAVE_HINTS[game?.saveMode] || SAVE_HINTS.checkpoint;}
  function renderDetail(id) {
    const app = appById(id);
    if (!app) return pageLayout(`<button class="back-link" data-action="back">${icon('arrow-left')}返回应用列表</button>`, empty('search','这个应用暂时不在仓库里','可以返回应用列表看看。','<a class="primary-button" href="#discover">返回应用列表</a>'));
    const game=miniFor(app), r=preferredRelease(app), saved=state.favorites.includes(id);
    const releases=[...app.releases].sort((a,b)=>b.versionCode-a.versionCode);
    const primaryAction = game ? playButton(game) : downloadButton(app,r,true);
    const secondaryApk = game ? `<div class="apk-secondary"><div class="apk-secondary-text"><b>独立 Android 安装包</b><small>${r?`v${esc(r.version)} · ${size(r.size)} · 与内置小游戏存档分开`:'安装包还在准备中'}</small></div>${downloadButton(app,r,false)}</div>` : '';
    const statusForApp = game ? '' : (installedFor(app)?`已安装 v${esc(installedFor(app).installed.version)}${updateFor(app)?` · 可更新至 v${esc(updateFor(app).release.version)}`:''}`:'尚未安装');
    return pageLayout(`<button class="back-link" data-action="back">${icon('arrow-left')}${detailBackLabel()}</button>`,
      `<article class="detail-hero"><div class="detail-identity"><img class="app-icon" src="${esc(app.icon)}" alt="${esc(app.shortName||app.name)} 图标">
        <div class="identity-text"><h1>${esc(app.name)}</h1><p>${esc(app.tagline)}</p>${statusForApp?`<span class="identity-status">${esc(statusForApp)}</span>`:''}</div>
        <div class="detail-actions"><button class="save-button ${saved?'saved':''}" data-action="favorite" data-app="${esc(id)}" aria-label="${saved?'取消收藏':'收藏应用'}" aria-pressed="${saved}">${icon('bookmark')}</button>${primaryAction}</div></div>
        ${game?`<p class="mini-note">内置小游戏 v${esc(game.version)} · ${game.orientation==='landscape'?'横屏':'竖屏'} · ${esc(gameSaveLabel(game))}</p>${secondaryApk}`:''}
        <div class="detail-stats">
          <button class="detail-stat version-stat" data-action="open-releases" data-app="${esc(id)}" aria-haspopup="dialog" aria-label="当前版本${r?` v${esc(r.version)}`:''}，查看版本历史"><small>当前版本</small><b>${r?'v'+esc(r.version):'等待发布'}</b><span class="stat-hint">历史版本 ${releases.length} ${icon('chevron-right')}</span></button>
          <div class="detail-stat"><small>安装包大小</small><b>${size(r?.size)}</b></div>
          <div class="detail-stat"><small>系统要求</small><b>${r?`Android ${androidVersion(r.minSdk)}+`:'Android'}</b></div>
          <div class="detail-stat"><small>开源许可</small><b>${esc(app.license)}</b></div>
        </div></article>
      <div class="detail-grid">
        <section class="panel"><h2>关于这款应用</h2><p>${esc(app.description)}</p>${(app.features||[]).map(f=>`<div class="feature"><span>${icon(f.icon)}</span><div><h3>${esc(f.title)}</h3><p>${esc(f.description)}</p></div></div>`).join('')}
          <div class="source-links"><a class="source-link" href="https://github.com/${esc(app.repo)}" target="_blank" rel="noopener">${icon('github')}查看源代码 ${icon('arrow-up-right')}</a>${r?.sourceArchive?`<a class="source-link" href="${esc(resolveURL(r.sourceArchive))}">${icon('code')}下载此版本源码</a>`:''}</div></section>
        <section class="panel"><div class="release-heading"><h2>版本与更新</h2><span>${r?(r.channel==='preview'?'测试版':'正式版'):'敬请期待'}</span></div>${r?`<div class="release-tag">v${esc(r.version)} <small>${date(r.publishedAt)} · ${size(r.size)}</small></div><details class="detail-disclosure" id="detail-notes"><summary>查看 v${esc(r.version)} 变更说明（${(r.notes&&r.notes.length?r.notes:['此版本未提供更新说明。']).length} 条）</summary><ul class="notes">${(r.notes&&r.notes.length?r.notes:['此版本未提供更新说明。']).map(n=>`<li>${esc(n)}</li>`).join('')}</ul></details><div class="release-notice">${r.source==='local'?'本地构建导入。版本号与日期读取自安装包，不代表当前源码的全部改动。':'此安装包来自维护者的 GitHub Release。'}</div><details class="detail-disclosure" id="detail-package-info"><summary>安装包与来源信息</summary><dl class="info-rows"><dt>包名</dt><dd>${esc(r.packageName)}</dd><dt>版本代码</dt><dd>${r.versionCode}</dd><dt>CPU 架构</dt><dd>${esc((r.abis||[]).join(' / ')||'通用')}</dd><dt>发布来源</dt><dd>${r.source==='local'?'本地安装包':'GitHub Releases'}</dd></dl><div class="hash-line">SHA-256<br>${esc(r.sha256)}${r.signerSha256?`<br><br>签名证书 SHA-256<br>${esc(r.signerSha256)}`:''}</div></details>`:`<p>这个项目已加入仓库，Android 安装包还在准备中。</p><div class="release-notice">维护者导入安装包后，刷新应用列表即可下载。</div>`}</section>
      </div>`);
  }
  function renderDownloads() {
    const statuses={pending:'等待系统开始下载',running:'正在下载',paused:'等待网络或下载条件满足',verifying:'正在验证安装包',ready:'校验通过，可以安装',failed:'下载失败',missing:'下载文件已被清除'};
    const completed=state.downloads.filter(d=>['ready','failed','missing'].includes(d.status));
    const activeCount=state.downloads.filter(d=>['pending','running','paused','verifying'].includes(d.status)).length;
    const subtitle=native?`已记录 ${state.downloads.length} 个任务${activeCount?` · ${activeCount} 个进行中`:''}${state.availableBytes==null?'':` · 可用 ${size(state.availableBytes)}`}`:'网页下载由浏览器管理';
    const head=`<div class="market-heading"><div><h1>下载管理</h1><p>${subtitle}</p></div>${native&&completed.length&&!state.selectionMode?'<button class="soft-button" data-action="clear-downloads">清理文件</button>':''}</div>`;
    if(!native){
      return pageLayout(head, empty('phone','用喵仓 App 管理下载','网页下载由浏览器管理。Android 客户端可查看进度、校验并安装 APK。',state.market?`<a class="primary-button" href="${esc(resolveURL(state.market.downloadUrl))}">安装喵仓 Android</a>`:''));
    }
    if(!state.downloads.length){
      return pageLayout(head, empty('download','这里还没有下载记录','选择应用下载，或在小游戏里直接开始玩。','<a href="#discover" class="primary-button">浏览应用</a>'));
    }
    const hint=`<p class="list-hint">${state.selectionMode?'点按条目选择，底部批量重试或清理。':'点按条目查看任务详情，长按进入批量选择。'}</p>`;
    const list=`<div class="download-list" role="list">${state.downloads.map(d=>{
      const app=appById(d.appId), installed=(state.installed[d.packageName]||(d.packageName===SELF_PACKAGE?selfInstalled():null))?.versionCode>=d.versionCode;
      const pct=d.total>0?Math.min(100,100*d.bytes/d.total):0,current=releaseById(app,d.releaseId),active=['pending','running','paused','verifying'].includes(d.status);
      const canSwitch=current?.sha256===d.sha256&&d.url!==resolveURL(current.downloadUrl)&&['pending','running','paused','failed','missing'].includes(d.status);
      const selected=state.selectedDownloads.has(d.downloadId), expanded=state.expandedDownloads.has(d.downloadId);
      const label=installed?'已安装此版本':(d.error&&['failed','missing'].includes(d.status)?d.error:statuses[d.status]||d.status);
      const receipt=d.status==='ready'?`<p class="download-ready">${size(d.size)} · SHA-256 已验证</p>`:'';
      return `<article class="download-card ${selected?'selected':''} ${state.selectionMode?'selecting':''}" data-action="toggle-download" data-download="${d.downloadId}" data-longpress="download" tabindex="0" role="listitem" aria-selected="${selected}" aria-expanded="${expanded}">
        ${state.selectionMode?`<span class="select-check ${selected?'checked':''}" aria-hidden="true">${selected?icon('check'):''}</span>`:''}
        <img class="app-icon" src="${esc(app?.icon||'assets/brand.svg')}" alt="" draggable="false">
        <div class="download-info">
          <h3>${esc(app?.name||d.name)} <small class="download-version">v${esc(d.version)}</small></h3>
          <small>${esc(downloadSourceName(d.url))} · 版本代码 ${esc(d.versionCode)}</small>
          <p class="${d.status==='failed'?'error':''}">${esc(label)}</p>
          ${active?`<div class="progress-track" role="progressbar" aria-label="${esc(d.name)} 下载进度" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${Math.round(pct)}"><span style="width:${pct}%"></span></div><div class="download-amount"><span>${size(d.bytes)} / ${size(d.total)}</span><span>${Math.round(pct)}%</span></div><div class="download-amount transfer-line">${transferInfo(d)}</div>`:receipt}
          ${!state.selectionMode?`<div class="download-details" ${expanded?'':'hidden'}><dl class="info-rows"><dt>安装包</dt><dd>${esc(d.packageName)} · ${esc(d.versionCode)}</dd><dt>来源地址</dt><dd class="break">${esc(d.url)}</dd><dt>SHA-256</dt><dd class="break">${esc(d.sha256)}</dd>${d.error?`<dt>错误</dt><dd class="error">${esc(d.error)}</dd>`:''}</dl></div>`:''}
        </div>
        ${state.selectionMode?'':`<div class="download-controls">${canSwitch?`<button class="soft-button" data-action="switch-download-source" data-download="${d.downloadId}">换源重下</button>`:''}${installed?`<button class="download-pill" data-action="open" data-package="${esc(d.packageName)}">打开</button>`:d.status==='ready'?`<button class="download-pill" data-action="install" data-download="${d.downloadId}">安装</button>`:['failed','missing'].includes(d.status)?`<button class="soft-button" data-action="retry" data-download="${d.downloadId}">重新下载</button>`:''}${active?`<button class="soft-button danger-soft" data-action="delete" data-download="${d.downloadId}">取消</button>`:`<button class="soft-button danger-soft" data-action="delete" data-download="${d.downloadId}">删除</button>`}</div>`}
      </article>`;
    }).join('')}</div>`;
    return pageLayout(head, `${warning()}${hint}${list}`) + selectionBar();
  }
  function selectionBar() {
    if (!state.selectionMode) return '';
    const existing=state.downloads.map(d=>d.downloadId);
    const selected=state.downloads.filter(d=>state.selectedDownloads.has(d.downloadId));
    const retryable=selected.filter(d=>['failed','missing'].includes(d.status));
    const all=state.downloads.length>0&&selected.length===state.downloads.length;
    return `<div class="selection-bar" role="region" aria-label="批量操作"><div class="selection-info"><b>已选 ${selected.length} 项</b><button class="soft-button" data-action="select-all-downloads">${all?'取消全选':'全选'}</button></div><div class="selection-actions"><button class="soft-button" data-action="exit-selection">退出</button>${retryable.length?`<button class="soft-button" data-action="batch-retry">重试 ${retryable.length}</button>`:''}<button class="primary-button danger-button" data-action="batch-delete" ${selected.length?'':'disabled'}>清理 ${selected.length}</button></div></div>`;
  }
  function updateStatusMarkup(release) {
    const d=downloadFor(release); if(!d) return '';
    if(!['pending','running','paused','verifying','ready'].includes(d.status)) return '';
    const pct=d.total>0?Math.min(100,100*d.bytes/d.total):0;
    if(d.status==='ready') return `<div class="update-task"><span>安装包已下载并通过校验，可安装</span><a class="update-task-link" href="#downloads">下载管理</a></div>`;
    return `<div class="update-task"><span>${d.status==='verifying'?'正在校验安装包':d.status==='paused'?'下载已暂停':'正在下载'} ${Math.round(pct)}%</span><a class="update-task-link" href="#downloads">查看任务</a><div class="progress-track"><span style="width:${pct}%"></span></div></div>`;
  }
  function renderUpdates() {
    const heading=`<div class="market-heading"><div><h1 class="page-title">更新中心${updateCount()?`<span class="title-count">${updateCount()}</span>`:''}</h1><p class="page-subtitle">把常用的应用，保持在最新状态。</p></div></div>`;
    if (!native) return pageLayout(heading, `<p class="page-subtitle">安装喵仓 Android 后，这里会自动识别手机上的应用版本。</p>${empty('phone','更新中心在 Android 客户端可用','网页版可以浏览和下载应用，客户端会读取已安装版本，提示哪些应用需要更新。',state.market?`<a class="primary-button" href="${esc(resolveURL(state.market.downloadUrl))}">${icon('phone')}安装喵仓 Android</a>`:'<a href="#discover" class="soft-button">去发现应用</a>')}`);
    const updates=appUpdates();
    const self=selfUpdate();
    const installed=allInstalledEntries();
    const installedCurrent=installed.filter(({current})=>!current.release||current.release.versionCode<=current.installed.versionCode);
    const toDownload=updates.filter(({update})=>!queuedUpdate(update.release));
    const hasAny=updates.length+installed.length+(self?1:0)>0;
    const hasAvailable=installed.some(({current})=>current.release);
    const emptyState=!hasAny?empty('phone','还没有安装仓库中的应用','安装应用后，这里会显示已安装版本和可用更新。','<a href="#discover" class="primary-button">去发现应用</a>')
      :!hasAvailable&&!updates.length?empty('time','暂无可用版本','已识别手机上的应用，等待仓库发布对应安装包后即可检查更新。')
      :empty('check','当前无需更新','已发布的对应版本没有可用更新。');
    const installedSummary=installed.length?`<a class="installed-summary" href="#installed">${icon('phone')}<div><b>已安装 ${installed.length} 款应用</b><small>${updates.length?`其中 ${updates.length} 款可以更新`:'查看实际版本与状态'}</small></div>${icon('arrow-right')}</a>`:'';
    const selfSection=self?`<section class="update-section self-update-section"><div class="section-top"><div class="section-heading"><h2>喵仓客户端</h2></div><span class="status-pill">自身更新</span></div><article class="self-update-card"><img class="app-icon" src="assets/brand.svg" alt=""><div class="self-update-info"><h3>喵仓 <small>v${esc(self.update.current.installed.version)} → v${esc(self.update.release.version)}</small></h3><p>客户端更新与普通应用分开处理，校验后交给系统安装器。</p><small>${size(self.update.release.size)}${self.update.release.notes?.[0]?` · ${esc(self.update.release.notes[0])}`:''}</small></div><div class="download-controls"><button class="primary-button" data-action="open-self-update">查看更新</button></div></article></section>`:'';
    const updateList=updates.length?`<section class="update-section"><div class="section-top"><div class="section-heading"><h2>可以更新</h2></div>${toDownload.length?`<button class="soft-button" data-action="update-all" ${batchBusy?'disabled':''}>${batchBusy?'正在加入队列…':'全部更新'}</button>`:''}</div><div class="download-list">${updates.map(({app,update})=>{
      const release=update.release, expanded=state.expandedUpdates.has(release.id), notes=release.notes&&release.notes.length?release.notes:['此版本未提供更新说明。'];
      const preview=notes.length>1||String(notes[0]).length>28;
      return `<article class="download-card update-card"><img class="app-icon" src="${esc(app.icon)}" alt=""><div class="download-info"><h3>${esc(app.name)} <small class="channel-tag">${release.channel==='preview'?'测试版':'正式版'}</small></h3><button class="update-change" data-action="toggle-update-notes" data-release="${esc(release.id)}" aria-expanded="${expanded}"><span>v${esc(update.current.installed.version)} → v${esc(release.version)}</span><small>${size(release.size)} · ${expanded?'收起说明':'查看变化说明'}</small></button><ul class="notes update-notes-list" ${expanded?'':'hidden'}>${notes.map(n=>`<li>${esc(n)}</li>`).join('')}</ul>${!expanded&&preview?`<small class="update-notes">${esc(notes[0])}</small>`:''}${updateStatusMarkup(release)}</div><div class="download-controls">${downloadButton(app,release)}</div></article>`;
    }).join('')}</div></section>`:'';
    const body=`${warning()}${selfSection}${installedSummary}${updateList || (self ? '' : emptyState)}`;
    return pageLayout(heading, body);
  }
  function installedRowsMarkup(entries, emptyState) {
    if (!entries.length) return emptyState;
    return `<div class="installed-list">${entries.map(({app,current})=>{
      const installed=current.installed, release=current.release;
      const status=!release?'暂无可用版本':installed.versionCode>release.versionCode?'已安装更高版本':installed.versionCode===release.versionCode?'已是最新版本':`可更新至 v${release.version}`;
      const canDetail=!!appById(app.id);
      return `<article class="installed-row" ${canDetail?`data-action="detail" data-app="${esc(app.id)}" role="link" tabindex="0"`:'tabindex="0"'} data-longpress="installed" data-app="${esc(app.id)}" data-package="${esc(current.packageName)}" data-version="${esc(installed.version)}" data-status="${esc(status)}" aria-label="${esc(app.name)} ${esc(installed.version)}，${esc(status)}">
        <img class="app-icon" src="${esc(app.icon)}" alt="" draggable="false">
        <div class="installed-info"><b>${esc(app.name)}</b><small>已安装 v${esc(installed.version)} · <span class="${installed.versionCode< (release?.versionCode||0)?'status-update':'muted'}">${esc(status)}</span></small><small>${esc(current.packageName)}</small></div>
        <button class="download-pill" data-action="open" data-package="${esc(current.packageName)}">打开</button>
      </article>`;
    }).join('')}</div>`;
  }
  function renderInstalled() {
    const entries=allInstalledEntries();
    const heading=`<div class="market-heading"><div><h1>已安装</h1><p>${native?`${entries.length} 款应用的实际版本与状态`:'安装喵仓 Android 后可识别本机应用版本'}</p></div></div>`;
    if(!native) return pageLayout(heading, empty('phone','已安装在 Android 客户端可用','客户端会读取手机上的实际应用版本，并按包名分别显示正式版与测试版。',state.market?`<a class="primary-button" href="${esc(resolveURL(state.market.downloadUrl))}">安装喵仓 Android</a>`:''));
    return pageLayout(heading, `<button class="back-link settings-back" data-action="back">${icon('arrow-left')}返回我的</button><p class="list-hint">点按条目查看详情，长按管理应用。</p>${installedRowsMarkup(entries, empty('phone','还没有安装仓库中的应用','安装应用后，这里会显示实际安装的版本与状态。','<a href="#discover" class="primary-button">去发现应用</a>'))}`);
  }
  function renderSettings() {
    const completed=state.downloads.filter(d=>['ready','failed','missing'].includes(d.status));
    const completedBytes=completed.filter(d=>d.status==='ready').reduce((sum,d)=>sum+(Number(d.size)||0),0);
    const self=selfUpdate();
    const heading=`<div class="market-heading"><div><h1>设置</h1><p>下载偏好、缓存、外观与更新。</p></div></div>`;
    return pageLayout(heading, `<button class="back-link settings-back" data-action="back">${icon('arrow-left')}返回我的</button>${warning()}
      <section class="settings-section settings-panel" data-settings-group="download"><h2>下载</h2>
        <label class="preference-row"><span><b>仅在 Wi-Fi 下下载</b><small>对新建和重试的 APK 下载任务生效</small></span><input id="wifi-only" type="checkbox" role="switch" ${state.preferences.wifiOnly?'checked':''} ${native?'':'disabled'}></label>
        ${!native?'<p class="field-note">此设置在 Android 客户端使用。</p>':''}
      </section>
      <section class="settings-section settings-panel" data-settings-group="storage"><h2>存储</h2>
        <dl class="info-rows storage-rows"><dt>可用存储</dt><dd>${state.availableBytes==null?'Android 客户端可查看':size(state.availableBytes)}</dd><dt>安装包缓存</dt><dd>${completed.length?`${completed.length} 个任务${completedBytes?` · 已下载 ${size(completedBytes)}`:''}`:'暂无缓存'}</dd><dt>下载任务</dt><dd>${state.downloads.length} 条</dd></dl>
        <div class="button-row"><button class="soft-button danger-soft" data-action="clear-downloads" ${!native||!completed.length?'disabled':''}>${icon('trash')}清理下载缓存</button></div>
        <p class="field-note">清理前会再次确认。只删除已完成、失败和失效的安装包与记录，不中断进行中的下载，也不影响已安装应用和小游戏存档。</p>
      </section>
      <section class="settings-section settings-panel" data-settings-group="appearance"><h2>外观</h2>
        <dl class="info-rows storage-rows"><dt>主题</dt><dd>浅色</dd><dt>文字</dt><dd>跟随系统字号</dd><dt>动效</dt><dd>跟随系统“减少动效”设置</dd></dl>
      </section>
      <section class="settings-section settings-panel" data-settings-group="updates"><h2>更新与应用源</h2>
        <p>${self?`发现喵仓新版本 v${esc(self.update.release.version)}（当前 v${esc(self.update.current.installed.version)}）。`:'同步应用源，检查喵仓自身与已安装应用的新版本。'}</p>
        <div class="button-row">${self?`<button class="primary-button" data-action="open-self-update">${icon('refresh')}查看喵仓更新</button>`:''}<button class="${self?'soft-button':'primary-button'}" data-action="check-updates">${icon('refresh')}检查更新</button><button class="soft-button" data-action="settings">${icon('source')}切换应用源</button></div>
        <p class="field-note">当前应用源：${esc(sourceName(state.source||'内置应用目录'))} · ${state.connected?'已连接':'离线目录'} · ${esc(state.source||'内置应用目录')}</p>
      </section>
      <section class="settings-section settings-panel" data-settings-group="about"><h2>关于</h2>
        <dl class="info-rows storage-rows"><dt>当前版本</dt><dd>喵仓 ${esc(state.self?.version||'网页版')}</dd><dt>客户端</dt><dd>${native?'Android 客户端':'网页版'}</dd><dt>隐私</dt><dd>无需账号，不含统计 SDK</dd></dl>
        <p class="about-plain">喵仓 ${esc(state.self?.version||'网页版')} · moercat 的个人应用小集。小游戏数据保存在本机，卸载喵仓会清除其本地数据。</p>
      </section>`);
  }
  function renderSources() {
    const installedCount=allInstalledEntries().length;
    const heading=`<div class="market-heading"><div><h1>我的</h1><p>收藏、已安装、设置与应用源。</p></div></div>`;
    return pageLayout(heading, `${warning()}
      <div class="account-links">
        <a href="#favorites">${icon('bookmark')}<span>我的收藏</span><b>${state.favorites.length}</b>${icon('arrow-right')}</a>
        <a href="#installed">${icon('phone')}<span>已安装应用</span><b>${installedCount}</b>${icon('arrow-right')}</a>
        <a href="#settings">${icon('settings')}<span>设置</span><b>${state.preferences.wifiOnly?'Wi-Fi':'不限'}</b>${icon('arrow-right')}</a>
      </div>
      <section class="settings-section source-panel"><div class="section-top"><h2>应用源</h2><span class="status-pill">${state.connected?'已连接':'离线目录'}</span></div><p>${state.connected?'已连接远程目录，下载按当前源提供的地址进行。':'当前保留可用目录，联网后可检查新版本。'}</p><div class="source-state">${icon('source')}<div><b>${esc(state.catalog?.name||'内置应用目录')}</b><small>${esc(state.source||'内置应用目录')}</small></div></div><dl class="info-rows"><dt>可用应用</dt><dd>${state.catalog?.apps.length||0} 款</dd><dt>目录更新</dt><dd>${date(state.catalog?.updatedAt)}</dd><dt>内置小游戏</dt><dd>${state.miniGames.length} 款 · 离线可玩</dd></dl><div class="button-row"><button class="primary-button" data-action="refresh">${icon('refresh')}检查新版本</button><button class="soft-button" data-action="settings">设置地址</button></div></section>
      <p class="about-plain">当前客户端 ${esc(state.self?.version||'网页版')} · moercat 的个人应用小集。无需账号，不含统计 SDK。小游戏数据保存在本机，卸载喵仓会清除其本地数据。</p>
      <div class="about-links"><a href="https://github.com/moercat/moe-market">项目与反馈</a><a href="#games">浏览小游戏</a></div>`);
  }
  function render() {
    const previous=$('.page-scroll');
    if(previous&&renderedRoute){scrollPositions.set(renderedRoute,previous.scrollTop);persistScroll();}
    const page=route();
    const activePage=page.startsWith('app/')?(detailBackRoute()==='games'?'games':'discover'):page;
    const navActive=activePage==='favorites'?'sources':activePage;
    $('#client-version').textContent=state.self?.version?`喵仓 Android · ${state.self.version}`:'喵仓网页版';
    $('#desktop-nav').innerHTML=navMarkup(activePage);$('#mobile-nav').innerHTML=navMarkup(navActive,true);
    $('#client-install').innerHTML=!native&&state.market?`<a class="install-market" href="${esc(resolveURL(state.market.downloadUrl))}">安装喵仓</a>`:'';
    $('#page-label').textContent=({discover:'应用小集',games:'小游戏',updates:'更新中心',installed:'已安装',downloads:'下载管理',favorites:'我的收藏',settings:'设置',sources:'我的'})[activePage]||'应用小集';
    $('.connection').classList.toggle('offline',!state.connected);$('#connection-text').textContent=state.connected?'应用源已连接':(state.catalog?'使用内置目录':'等待连接应用源');
    let html;
    if(state.loading&&!state.catalog){
      html=pageLayout('',`<div class="loading">${icon('refresh')}正在打开应用小集…</div>`);
    }else if(page.startsWith('app/')){
      html=renderDetail(decodeURIComponent(page.slice(4)));
    }else if(page==='games') html=renderDiscover('games');
    else if(page==='favorites') html=renderDiscover('favorites');
    else if(page==='updates') html=renderUpdates();
    else if(page==='installed') html=renderInstalled();
    else if(page==='downloads') html=renderDownloads();
    else if(page==='settings') html=renderSettings();
    else if(page==='sources') html=renderSources();
    else html=renderDiscover('discover');
    $('#main').innerHTML=html;
    renderedRoute=page;
    const scroller=$('.page-scroll');
    if(scroller){
      scroller.scrollTop=scrollPositions.get(page)||0;
      scroller.addEventListener('scroll',()=>{
        // A removed page can still deliver one queued scroll event with scrollTop 0;
        // never let that stale event overwrite the saved position of its route.
        if(!scroller.isConnected||route()!==page)return;
        scrollPositions.set(page,scroller.scrollTop);persistScroll();
      },{passive:true});
    }
    bindPageListeners(page);
  }
  function bindPageListeners(page) {
    const key=listKeys.includes(page)?page:null;
    if(key){
      const ls=listState(key);
      $('#app-search')?.addEventListener('input',event=>{
        ls.search=event.target.value;persistUi();
        $('#app-grid').innerHTML=cardsMarkup(key);
        const count=filteredApps(key).length, rc=$('#result-count');
        if(rc){rc.textContent=ls.search?`找到 ${count} 款`:`共 ${count} 款`;}
        const clear=$('.market-search-clear');if(clear)clear.hidden=!ls.search;
      });
      $('#app-sort')?.addEventListener('change',event=>{ls.sort=event.target.value;persistUi();$('#app-grid').innerHTML=cardsMarkup(key);});
    }
    $('#wifi-only')?.addEventListener('change',async event=>{const value=event.target.checked;event.target.disabled=true;try{await call('setDownloadPreferences',{wifiOnly:value});state.preferences.wifiOnly=value;toast(value?'新下载将等待 Wi-Fi':'新下载可使用当前网络');}catch(error){event.target.checked=!value;toast(error.message);}finally{event.target.disabled=false;}});
  }
  function applyState(data) {
    sampleTransfers(data.downloads);
    Object.assign(state,{miniGames:data.miniGames||state.miniGames,preferences:data.preferences||state.preferences,availableBytes:data.availableBytes??state.availableBytes,catalog:data.catalog,source:data.source||'',downloads:data.downloads||[],installed:data.installed||{},self:data.self||state.self,market:data.market||null});
    const valid=new Set(state.downloads.map(d=>d.downloadId));
    for(const id of [...state.selectedDownloads]) if(!valid.has(id)) state.selectedDownloads.delete(id);
    if(state.selectionMode&&!state.selectedDownloads.size) state.selectionMode=false;
  }
  async function pullState() {
    if(!native) return;
    try{applyState(await call('getState'));}catch{}
  }
  async function refreshState() {
    if (!native || pollBusy || document.hidden) return;
    pollBusy=true;
    try {
      const data=await call('getState');
      const changed=JSON.stringify([state.catalog,state.source,state.market,state.self,state.downloads,state.installed,state.preferences,state.miniGames])!==JSON.stringify([data.catalog,data.source,data.market,data.self,data.downloads,data.installed,data.preferences??state.preferences,data.miniGames??state.miniGames]);
      applyState(data);
      const dialogOpen=!!document.querySelector('dialog[open]');
      const active=document.activeElement;
      const editing=!!(active&&['INPUT','TEXTAREA','SELECT'].includes(active.tagName));
      if(changed&&!dialogOpen&&!editing) render();
    } catch(e) {console.warn(e.message);} finally {pollBusy=false;}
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
  function setSyncingUi(busy) {
    document.querySelectorAll('[data-action="refresh"] svg,[data-action="check-updates"] svg').forEach(el=>el.classList.toggle('spinning',busy));
    const save=$('#source-save');
    if(save){save.disabled=busy;if(!save.dataset.html)save.dataset.html=save.innerHTML;save.innerHTML=busy?'正在同步…':save.dataset.html;}
    document.querySelectorAll('[data-action="choose-source"]').forEach(el=>{el.disabled=busy;});
  }
  async function sync(source) {
    if(syncBusy) throw new Error('正在同步应用源，请稍候。');
    syncBusy=true;state.syncBusy=true;setSyncingUi(true);
    try {
      let result;
      if(native){result=await call(source?'setSource':'sync',source?{url:source}:{});applyState(result);}
      else{result=await fetchCatalog(source||state.source||new URL('.',location.href).href.replace(/\/$/,''));Object.assign(state,result);storage.set('moe-source',result.source);storage.set('moe-catalog',result.catalog);}
      state.connected=true;state.error='';state.syncError='';
      state.lastSync={ok:true, at:Date.now(), message:`${sourceName(result.source)} · ${result.catalog.apps.length} 款应用`};
      render();
      return result;
    } catch(e) {
      state.syncError=e.message;state.error=e.message;state.connected=false;
      state.lastSync={ok:false, at:Date.now(), message:e.message};
      render();
      throw e;
    } finally {syncBusy=false;state.syncBusy=false;setSyncingUi(false);fillSourceDialog();}
  }
  function fillSourceDialog() {
    if(!$('#settings-dialog')) return;
    const current=state.source||'内置应用目录';
    const name=$('#source-current-name'), url=$('#source-current-url'), status=$('#source-current-status'), details=$('#source-details'), detailText=$('#source-details-text');
    if(name) name.textContent=state.catalog?.name||sourceName(current);
    if(url) url.textContent=current;
    if(status) status.textContent=state.lastSync?(state.lastSync.ok?`最近同步成功：${state.lastSync.message}`:'上次同步失败，已保留当前目录'):(state.connected?'已连接远程目录':(state.catalog?'离线目录 · 已保留上次加载的目录':'尚未连接'));
    if(details){details.hidden=!state.syncError;if(state.syncError&&detailText) detailText.textContent=state.syncError;}
    document.querySelectorAll('[data-action="choose-source"]').forEach(button=>{
      const active=button.dataset.source&&current.replace(/\/$/,'')===button.dataset.source;
      button.classList.toggle('active',!!active);button.setAttribute('aria-pressed',String(!!active));
    });
  }
  function openSourceDialog() {
    const dialog=$('#settings-dialog');
    const input=$('#source-url');
    if(input) input.value=state.source||new URL('.',location.href).href.replace(/\/$/,'');
    const error=$('#source-error');if(error) error.textContent='';
    fillSourceDialog();
    const body=dialog.querySelector('.dialog-body');if(body)body.scrollTop=0;
    showDialog(dialog);
  }
  function openSheet({iconName='info',title,body,footer}) {
    const dialog=$('#sheet-dialog');
    dialog.querySelector('.dialog-icon').innerHTML=icon(iconName);
    $('#sheet-title').textContent=title;
    $('#sheet-body').innerHTML=body;
    $('#sheet-footer').innerHTML=footer;
    const scroller=dialog.querySelector('.dialog-body');if(scroller)scroller.scrollTop=0;
    showDialog(dialog);
  }
  function longPressApp(appId) {
    const app=appById(appId);if(!app) return;
    const saved=state.favorites.includes(appId), release=preferredRelease(app), installed=installedFor(app), update=updateFor(app), game=miniFor(app);
    const status=game?'内置小游戏 · 点按开始':installed?(update?`可更新至 v${update.release.version}`:`已安装 v${installed.installed.version}`):'尚未安装';
    const body=`<div class="sheet-entity"><img class="app-icon" src="${esc(app.icon)}" alt="" draggable="false"><div><h3>${esc(app.name)}</h3><p>${esc(app.summary||app.tagline)}</p><small>${esc(status)}</small></div></div><dl class="info-rows"><dt>当前版本</dt><dd>${release?'v'+esc(release.version):'等待发布'}</dd><dt>安装包大小</dt><dd>${size(release?.size)}</dd><dt>分类</dt><dd>${esc(app.category||'应用')}</dd><dt>许可</dt><dd>${esc(app.license||'')}</dd></dl><p class="sheet-note">长按只打开本面板，不会进入详情；点按应用图标进入详情。</p>`;
    const footer=`<button class="soft-button" data-action="close-sheet">关闭</button><button class="${saved?'soft-button':'primary-button'}" data-action="favorite" data-app="${esc(appId)}" data-sheet="1">${icon('bookmark')}${saved?'取消收藏':'收藏应用'}</button>`;
    openSheet({iconName:'bookmark',title:'管理应用',body,footer});
  }
  function longPressGame(gameId) {
    const game=state.miniGames.find(item=>item.id===gameId), app=state.catalog?.apps.find(a=>a.id===gameId);
    if(!game) return;
    const release=preferredRelease(app);
    const body=`<div class="sheet-entity"><img class="app-icon" src="${esc(app?.icon||game.icon||'assets/brand.svg')}" alt="" draggable="false"><div><h3>${esc(game.name)}</h3><p>${esc(app?.tagline||'')}</p></div></div><p class="sheet-description">${esc(app?.description||app?.summary||'内置离线小游戏。')}</p><dl class="info-rows"><dt>内置版本</dt><dd>v${esc(game.version)}</dd><dt>画面方向</dt><dd>${game.orientation==='landscape'?'横屏':'竖屏'}</dd><dt>存档规则</dt><dd>${esc(gameSaveLabel(game))}</dd><dt>许可</dt><dd>${esc(game.license||'MIT')}</dd>${release?`<dt>独立安装包</dt><dd>v${esc(release.version)} · ${size(release.size)}</dd>`:''}</dl><p class="sheet-note">点按游戏直接进入播放器；小游戏数据与独立安装的 App 分开保存。</p>`;
    const footer=`<button class="soft-button" data-action="close-sheet">关闭</button>${app?`<a class="soft-button" href="#app/${esc(app.id)}" data-action="detail" data-app="${esc(app.id)}" data-sheet="1">独立 APK 详情</a>`:''}`;
    openSheet({iconName:'puzzle',title:game.name,body,footer});
  }
  function longPressInstalled(article) {
    const appId=article.dataset.app, packageName=article.dataset.package, version=article.dataset.version, status=article.dataset.status;
    const app=allInstalledEntries().find(entry=>entry.app.id===appId&&entry.current.packageName===packageName)?.app||appById(appId);
    if(!app) return;
    const body=`<div class="sheet-entity"><img class="app-icon" src="${esc(app.icon)}" alt="" draggable="false"><div><h3>${esc(app.name)}</h3><p>v${esc(version)} · ${esc(status||'')}</p><small>${esc(packageName)}</small></div></div><dl class="info-rows"><dt>包名</dt><dd>${esc(packageName)}</dd><dt>实际版本</dt><dd>v${esc(version)}</dd><dt>状态</dt><dd>${esc(status||'')}</dd></dl><p class="sheet-note">点按条目查看详情；此处提供打开应用与管理下载任务。</p>`;
    const footer=`<button class="soft-button" data-action="close-sheet">关闭</button><button class="soft-button danger-soft" data-action="uninstall" data-package="${esc(packageName)}" data-sheet="1">卸载</button><a class="soft-button" href="#downloads" data-action="goto-downloads" data-sheet="1">下载任务</a><button class="primary-button" data-action="open" data-package="${esc(packageName)}" data-sheet="1">${icon('arrow-up-right')}打开应用</button>`;
    openSheet({iconName:'phone',title:'管理已安装应用',body,footer});
  }
  function openReleases(appId, keepScroll=false) {
    const app=appById(appId);if(!app) return;
    state.openReleasesApp=appId;
    const dialog=$('#releases-dialog');
    const releases=[...app.releases].sort((a,b)=>b.versionCode-a.versionCode);
    $('#releases-title').textContent=`版本历史 · ${app.name}`;
    const bodyEl=$('#releases-body');
    const previousScroll=keepScroll?bodyEl.scrollTop:0;
    bodyEl.innerHTML=releases.length?`<p class="dialog-intro">点按版本即可下载、安装或打开；完整说明按需展开。</p><div class="release-list">${releases.map(rel=>{
      const expanded=state.expandedReleases.has(rel.id), status=statusFor(rel), current=rel===preferredRelease(app), notes=rel.notes&&rel.notes.length?rel.notes:['此版本未提供更新说明。'];
      return `<div class="release-item ${current?'current':''}">
        <div class="release-row-top">
          <button class="release-select" data-action="download" data-app="${esc(app.id)}" data-release="${esc(rel.id)}" aria-label="v${esc(rel.version)} ${rel.channel==='preview'?'测试版':'正式版'}，${status}">
            <span class="release-title"><b>v${esc(rel.version)}</b><span class="channel-tag">${rel.channel==='preview'?'测试版':'正式版'}</span>${current?'<span class="current-mark">当前</span>':''}</span>
            <small>${date(rel.publishedAt)} · ${size(rel.size)} · ${esc(rel.packageName)}</small>
            <span class="release-status">${esc(status)}</span>
          </button>
          <button class="notes-toggle" data-action="toggle-release-notes" data-release="${esc(rel.id)}" aria-expanded="${expanded}">${expanded?'收起说明':'展开说明'}</button>
        </div>
        <ul class="notes ${expanded?'':'clamped'}" ${expanded?'':'data-clamped="true"'}>${notes.map(n=>`<li>${esc(n)}</li>`).join('')}</ul>
      </div>`;
    }).join('')}</div>`:'<div class="empty"><h2>还没有可用版本</h2><p>维护者导入安装包后会显示在这里。</p></div>';
    if(!dialog.open) showDialog(dialog);
    bodyEl.scrollTop=previousScroll;
  }
  function openSelfUpdate() {
    const self=selfUpdate();if(!self) return;
    const release=self.update.release, installed=self.update.current.installed, download=downloadFor(release);
    selfUpdateApp=self.app.id;
    const dialog=$('#self-update-dialog');
    const notes=release.notes&&release.notes.length?release.notes:['此版本未提供更新说明。'];
    const keyNotes=notes.length>3?notes.slice(0,3):notes, moreNotes=notes.length>3?notes.slice(3):[];
    let taskMarkup='';
    if(download&&['pending','running','paused','verifying','ready'].includes(download.status)){
      const pct=download.total>0?Math.min(100,100*download.bytes/download.total):0;
      taskMarkup=download.status==='ready'?`<div class="update-task"><span>安装包已下载并通过校验，可前往下载管理安装</span></div>`:`<div class="update-task"><span>${download.status==='verifying'?'正在校验安装包':download.status==='paused'?'下载已暂停':'正在下载'} ${Math.round(pct)}%</span><div class="progress-track"><span style="width:${pct}%"></span></div></div>`;
    }
    const queued=!!download&&['pending','running','paused','verifying','ready'].includes(download.status);
    $('#self-update-title').textContent='更新喵仓';
    $('#self-update-body').innerHTML=`<div class="sheet-entity"><img class="app-icon" src="assets/brand.svg" alt=""><div><h3>喵仓客户端</h3><p>当前 v${esc(installed.version)} → 目标 v${esc(release.version)}</p></div></div><dl class="info-rows"><dt>版本代码</dt><dd>${release.versionCode}</dd><dt>安装包大小</dt><dd>${size(release.size)}</dd><dt>系统要求</dt><dd>Android ${androidVersion(release.minSdk)}+</dd><dt>发布通道</dt><dd>${release.channel==='preview'?'测试版':'正式版'}</dd></dl>${taskMarkup}<div class="release-notice">自身更新与普通应用分开处理：下载并校验后交给系统安装器覆盖安装。取消可继续使用当前版本。</div><h3 class="dialog-subtitle">本次变更</h3><ul class="notes">${keyNotes.map(n=>`<li>${esc(n)}</li>`).join('')}</ul>${moreNotes.length?`<details class="detail-disclosure"><summary>展开完整日志（另有 ${moreNotes.length} 条）</summary><ul class="notes">${moreNotes.map(n=>`<li>${esc(n)}</li>`).join('')}</ul></details>`:''}<div id="self-update-error" class="form-error" role="alert">${esc(state.syncError||'')}</div>`;
    const action=dialog.querySelector('[data-action="self-download"]');
    if(action) action.textContent=queued?'查看下载任务':'下载更新';
    const scroller=$('#self-update-body');if(scroller)scroller.scrollTop=0;
    showDialog(dialog);
  }
  function enterSelection(downloadId) {
    state.selectionMode=true;state.selectedDownloads.add(Number(downloadId));render();
  }
  function exitSelection() {state.selectionMode=false;state.selectedDownloads.clear();if(route()==='downloads')render();}
  function toggleDownload(downloadId) {
    if(state.selectionMode){
      if(state.selectedDownloads.has(downloadId)) state.selectedDownloads.delete(downloadId); else state.selectedDownloads.add(downloadId);
      if(!state.selectedDownloads.size) state.selectionMode=false;
    } else {
      if(state.expandedDownloads.has(downloadId)) state.expandedDownloads.delete(downloadId); else state.expandedDownloads.add(downloadId);
    }
    render();
  }
  async function checkForUpdates(openDialog) {
    if(syncBusy){toast('正在同步应用源，请稍候');return;}
    await sync();
    const self=selfUpdate(), count=appUpdates().length;
    if(self){if(openDialog) openSelfUpdate();else toast(`发现喵仓新版本 v${self.update.release.version}，可在更新中心查看`);}
    else toast(count?`应用源已更新，有 ${count} 个应用可更新`:'已是最新版本，暂无可用更新');
  }
  async function handleAction(button) {
    const action=button.dataset.action;
    const app=appById(button.dataset.app);
    switch(action){
      case 'detail': {
        $('#sheet-dialog')?.open&&$('#sheet-dialog').close();
        const origin=route();
        if(listKeys.includes(origin)||origin==='installed'){state.detailOrigin=origin;persistUi();}
        location.hash=`app/${button.dataset.app}`;break;
      }
      case 'back': {
        const page=route();
        if(page.startsWith('app/')) location.hash=detailBackRoute();
        else if(['installed','settings','favorites'].includes(page)) location.hash='sources';
        else location.hash='discover';
        break;
      }
      case 'play': {
        if(playingBusy)break;const game=state.miniGames.find(item=>item.id===button.dataset.game);if(!game)throw Error('小游戏暂时不可用，请更新喵仓。');
        playingBusy=true;button.disabled=true;
        state.recent[game.id]=Date.now();storage.set('moe-recent-games',state.recent);
        try{if(native){await call('playMiniGame',{gameId:game.id});if(route()==='games')render();}else{location.assign(`player.html?id=${encodeURIComponent(game.id)}`);}}finally{playingBusy=false;button.disabled=false;}
        break;
      }
      case 'clear-downloads': confirmAction('清理下载文件？','将删除已下载、失败和失效的 APK 及记录；未安装的包需要重新下载。正在下载的任务、已安装应用和小游戏存档会保留。','清理文件',async()=>{const count=await call('clearCompletedDownloads');await pullState();render();toast(`已清理 ${count} 个任务`);});break;
      case 'goto-updates': location.hash='updates';break;
      case 'goto-downloads': $('#sheet-dialog')?.close();location.hash='downloads';break;
      case 'filter': listState(route()==='games'?'games':'discover').filter=button.dataset.filter;persistUi();render();break;
      case 'reset-filter': listState('discover').filter='全部';persistUi();render();break;
      case 'clear-search': {const key=listKeys.includes(route())?route():'discover';listState(key).search='';persistUi();render();$('#app-search')?.focus();break;}
      case 'favorite': {
        state.favorites=state.favorites.includes(app.id)?state.favorites.filter(id=>id!==app.id):[...state.favorites,app.id];storage.set('moe-favorites',state.favorites);
        if($('#sheet-dialog')?.open)$('#sheet-dialog').close();
        render();toast(state.favorites.includes(app.id)?'已加入收藏':'已取消收藏');break;
      }
      case 'settings': openSourceDialog();break;
      case 'choose-source': {
        if(syncBusy)return;button.disabled=true;const errorEl=$('#source-error');if(errorEl)errorEl.textContent='';
        try{await sync(button.dataset.source);$('#settings-dialog').close();toast(state.syncError?'应用源同步失败':'应用源已切换并同步');}
        catch(error){if(errorEl)errorEl.textContent=error.message;fillSourceDialog();}
        finally{button.disabled=false;}
        break;
      }
      case 'close-settings': $('#settings-dialog').close();break;
      case 'refresh': {
        if(native&&!state.source){openSourceDialog();break;}
        if(syncBusy){toast('正在同步应用源，请稍候');break;}
        button.disabled=true;
        try{await checkForUpdates(false);}catch(error){toast(error.message);}finally{button.disabled=false;}
        break;
      }
      case 'check-updates': {
        if(syncBusy){toast('正在同步应用源，请稍候');break;}
        button.disabled=true;
        try{await checkForUpdates(true);}catch(error){toast(error.message);}finally{button.disabled=false;}
        break;
      }
      case 'open-self-update': openSelfUpdate();break;
      case 'close-self-update': $('#self-update-dialog').close();break;
      case 'self-download': {
        const self=selfUpdate();if(!self) throw new Error('喵仓已是最新版本。');
        const existing=downloadFor(self.update.release);
        if(existing&&['pending','running','paused','verifying','ready'].includes(existing.status)){
          $('#self-update-dialog').close();await pullState();render();
          location.hash='downloads';break;
        }
        const errorEl=$('#self-update-error');if(errorEl)errorEl.textContent='';
        button.disabled=true;
        try{await call('updateSelf');$('#self-update-dialog').close();await pullState();render();toast('已加入下载队列');location.hash='downloads';}
        catch(error){if(errorEl)errorEl.textContent=error.message;else toast(error.message);}
        finally{button.disabled=false;}
        break;
      }
      case 'open-releases': openReleases(button.dataset.app);break;
      case 'close-releases': $('#releases-dialog').close();break;
      case 'toggle-release-notes': {
        const id=button.dataset.release;
        if(state.expandedReleases.has(id)) state.expandedReleases.delete(id); else state.expandedReleases.add(id);
        const currentApp=route().startsWith('app/')?decodeURIComponent(route().slice(4)):state.openReleasesApp;
        openReleases(currentApp, true);
        break;
      }
      case 'close-sheet': $('#sheet-dialog').close();break;
      case 'toggle-update-notes': {
        const id=button.dataset.release;
        if(state.expandedUpdates.has(id)) state.expandedUpdates.delete(id); else state.expandedUpdates.add(id);
        render();break;
      }
      case 'toggle-download': toggleDownload(Number(button.dataset.download));break;
      case 'select-all-downloads': {
        const all=state.downloads.every(d=>state.selectedDownloads.has(d.downloadId));
        state.selectedDownloads=new Set(all?[]:state.downloads.map(d=>d.downloadId));
        if(!state.selectedDownloads.size) state.selectionMode=false;
        render();break;
      }
      case 'exit-selection': exitSelection();break;
      case 'batch-retry': {
        const ids=state.downloads.filter(d=>state.selectedDownloads.has(d.downloadId)&&['failed','missing'].includes(d.status)).map(d=>d.downloadId);
        if(!ids.length)break;
        let failed=0;
        for(const id of ids){try{await call('retry',{downloadId:id});}catch{failed++;}}
        state.selectionMode=false;state.selectedDownloads.clear();
        await pullState();render();
        toast(failed?`已重新开始 ${ids.length-failed} 个任务，${failed} 个失败`:`已重新开始 ${ids.length} 个下载任务`);
        break;
      }
      case 'batch-delete': {
        const ids=state.downloads.filter(d=>state.selectedDownloads.has(d.downloadId)).map(d=>d.downloadId);
        if(!ids.length)break;
        confirmAction('清理所选任务？',`将取消或清除所选的 ${ids.length} 个下载任务及其安装包文件；已安装的应用和小游戏存档会保留。`,'清理所选',async()=>{let failed=0;for(const id of ids){try{await call('delete',{downloadId:id});}catch{failed++;}}state.selectionMode=false;state.selectedDownloads.clear();await pullState();render();toast(failed?`已清理 ${ids.length-failed} 个任务，${failed} 个失败`:`已清理 ${ids.length} 个任务`);});
        break;
      }
      case 'update-all': {
        if(!native){toast('请在 Android 客户端使用全部更新');break;}
        if(batchBusy)break;
        const updates=appUpdates().filter(({update})=>!queuedUpdate(update.release));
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
          await pullState();
        }finally{batchBusy=false;render();}
        toast(failed.length?`已加入 ${added} 个更新，${failed.length} 个失败（${failed.join('、')}），可单独重试`:added?`已加入 ${added} 个更新，下载完成后请确认安装`:'更新已在下载或等待安装');break;
      }
      case 'pending': location.hash=`app/${app?.id||button.dataset.app}`;toast('安装包还在准备中，发布后就能下载');break;
      case 'download': {
        const release=releaseById(app,button.dataset.release);
        if(!release)throw new Error('找不到这个版本，请刷新应用列表。');
        if(!native){$('#releases-dialog')?.open&&$('#releases-dialog').close();toast('正在交给浏览器下载，完成后打开 APK 安装');location.assign(resolveURL(release.downloadUrl));break;}
        const status=statusFor(release);
        if(status==='打开'){$('#releases-dialog')?.open&&$('#releases-dialog').close();await call('open',{packageName:release.packageName});break;}
        if(['下载中','校验中'].includes(status)){$('#releases-dialog')?.open&&$('#releases-dialog').close();location.hash='downloads';break;}
        if(status==='安装'){await call('install',{downloadId:downloadFor(release).downloadId});$('#releases-dialog')?.open&&$('#releases-dialog').close();await pullState();render();toast('正在校验安装包，完成后打开系统安装器');break;}
        const download=downloadFor(release);
        if(download && ['failed','missing'].includes(download.status)) await call('retry',{downloadId:download.downloadId});
        else await requestUpdate(app,release);
        $('#releases-dialog')?.open&&$('#releases-dialog').close();
        await pullState();render();toast('已加入下载队列');location.hash='downloads';break;
      }
      case 'install': await call('install',{downloadId:Number(button.dataset.download)});await pullState();render();toast('正在校验安装包，完成后打开系统安装器');break;
      case 'open': await call('open',{packageName:button.dataset.package});if(button.dataset.sheet)$('#sheet-dialog')?.close();break;
      case 'uninstall': await call('uninstall',{packageName:button.dataset.package});$('#sheet-dialog')?.close();toast('请在系统确认框中完成卸载');break;
      case 'delete': {
        const id=Number(button.dataset.download), d=state.downloads.find(item=>item.downloadId===id);
        const active=d&&['pending','running','paused','verifying'].includes(d.status);
        const name=d?`${d.name} v${d.version}`:'此任务';
        if(active) confirmAction('取消下载？',`将停止“${name}”的下载并移除已下载的部分文件；已安装的应用和小游戏存档会保留。`,'取消下载',async()=>{await call('delete',{downloadId:id});state.expandedDownloads.delete(id);await pullState();render();toast('已取消下载');});
        else confirmAction('删除下载文件？',`将清除“${name}”的安装包和下载记录；已安装的应用会保留。`,'删除文件',async()=>{await call('delete',{downloadId:id});state.expandedDownloads.delete(id);await pullState();render();toast('已清除下载文件');});
        break;
      }
      case 'cancel-delete': $('#confirm-dialog').close();break;
      case 'switch-download-source': await call('switchDownloadSource',{downloadId:Number(button.dataset.download)});await pullState();render();toast('已使用当前应用源重新下载');break;
      case 'retry': await call('retry',{downloadId:Number(button.dataset.download)});await pullState();render();toast('已重新开始下载');break;
    }
  }
  // Long press: one gesture produces one result. Moving, scrolling, cancelling or
  // losing focus clears the candidate; a successful long press swallows only the
  // click of that gesture. The next independent pointerdown clears the guard so
  // the following tap is never eaten.
  let press=null, suppressClick=null, lastLongPress=null;
  const activePointers=new Set();
  function cancelPress() {
    if(!press)return;
    clearTimeout(press.timer);
    press.target.classList.remove('pressing');
    press=null;
  }
  function fireLongPress(target) {
    const now=Date.now();
    if(lastLongPress&&lastLongPress.target===target&&now-lastLongPress.at<700)return;
    lastLongPress={target,at:now};
    suppressClick=target;
    target.classList.remove('pressing');
    const type=target.dataset.longpress;
    if(type==='app') longPressApp(target.dataset.app);
    else if(type==='game') longPressGame(target.dataset.game);
    else if(type==='installed') longPressInstalled(target);
    else if(type==='download') enterSelection(Number(target.dataset.download));
  }
  document.addEventListener('pointerdown',event=>{
    suppressClick=null;
    lastLongPress=null;
    if(event.pointerType==='mouse'&&event.button!==0)return;
    activePointers.add(event.pointerId);
    if(activePointers.size>1){cancelPress();return;}
    const target=event.target.closest('[data-longpress]');
    if(!target||event.target.closest('button,input,select,label,textarea'))return;
    if(press)cancelPress();
    const pointerId=event.pointerId;
    const timer=setTimeout(()=>{if(!press||press.pointerId!==pointerId)return;const p=press;press=null;fireLongPress(p.target);},520);
    press={target,timer,x:event.clientX,y:event.clientY,pointerId};
    target.classList.add('pressing');
  },{passive:true});
  document.addEventListener('pointermove',event=>{
    if(activePointers.size>1){cancelPress();return;}
    if(!press)return;
    if(Math.hypot(event.clientX-press.x,event.clientY-press.y)>10)cancelPress();
  },{passive:true});
  document.addEventListener('pointerup',event=>{activePointers.delete(event.pointerId);cancelPress();},{passive:true});
  document.addEventListener('pointercancel',event=>{activePointers.delete(event.pointerId);suppressClick=null;cancelPress();},{passive:true});
  document.addEventListener('visibilitychange',()=>{
    if(document.hidden){suppressClick=null;activePointers.clear();cancelPress();}
  });
  window.addEventListener('blur',()=>{suppressClick=null;activePointers.clear();cancelPress();});
  window.addEventListener('scroll',()=>cancelPress(),true);
  document.addEventListener('contextmenu',event=>{
    const target=event.target.closest('[data-longpress]');
    if(!target||event.target.closest('input,select,textarea'))return;
    event.preventDefault();if(press)cancelPress();fireLongPress(target);
  });
  document.addEventListener('click',async event=>{
    if(suppressClick){
      suppressClick=null;
      event.preventDefault();event.stopImmediatePropagation();return;
    }
    const button=event.target.closest('[data-action]');
    if(button){event.preventDefault();try{await handleAction(button);}catch(error){toast(error.message);}return;}
    const anchor=event.target.closest('a[href^="https:"],a[href^="http:"]');
    if(native&&anchor){event.preventDefault();try{await call('external',{url:anchor.href});}catch(error){toast(error.message);}}
  },true);
  for(const dialog of document.querySelectorAll('dialog')){
    dialog.addEventListener('click',event=>{if(event.target===dialog){if(Date.now()-Number(dialog.dataset.openedAt||0)<300)return;const rect=dialog.getBoundingClientRect();const inside=event.clientX>=rect.left&&event.clientX<=rect.right&&event.clientY>=rect.top&&event.clientY<=rect.bottom;if(!inside)dialog.close();}});
    dialog.addEventListener('close',()=>{
      const target=dialog._returnFocus;dialog._returnFocus=null;
      if(target&&target.isConnected&&!target.disabled&&typeof target.focus==='function')target.focus({preventScroll:true});
    });
  }
  document.addEventListener('error',event=>{const img=event.target;if(img instanceof HTMLImageElement&&!img.dataset.fallback){img.dataset.fallback='true';img.src='assets/brand.svg';}},true);
  document.addEventListener('keydown',e=>{
    if((e.key==='Enter'||e.key===' ')&&e.target.matches('.card-cover[role="link"],.market-app-card[role="link"],.recent-game[role="link"],.installed-row[role="link"],.download-card')){e.preventDefault();e.target.click();}
    if(e.key==='ContextMenu'||(e.shiftKey&&e.key==='F10')){const target=document.activeElement?.closest?.('[data-longpress]');if(target){e.preventDefault();fireLongPress(target);}}
  });
  window.addEventListener('hashchange',()=>{cancelPress();render();});
  document.addEventListener('visibilitychange',()=>{if(!document.hidden)refreshState();});
  $('#source-form').addEventListener('submit',async e=>{
    e.preventDefault();if(syncBusy)return;const button=e.submitter||$('#source-save');if(button)button.disabled=true;const errorEl=$('#source-error');if(errorEl)errorEl.textContent='';
    try{await sync($('#source-url').value.trim());$('#settings-dialog').close();toast(state.syncError?'应用源同步失败':'应用源已保存并同步');}
    catch(error){if(errorEl)errorEl.textContent=error.message;fillSourceDialog();}
    finally{if(button)button.disabled=false;}
  });
  async function init(){
    hydrateIcons();render();
    if(!native){
      state.catalog=storage.get('moe-catalog',null);
      state.source=storage.get('moe-source',new URL('.',location.href).href.replace(/\/$/,''));
      scrollPositions.forEach((value,key)=>scrollPositions.set(key,value));
      try{const response=await fetch('games/manifest.json',{cache:'no-cache'});if(response.ok)state.miniGames=(await response.json()).games||[];}catch{}
      try{const result=await fetchCatalog(state.source);Object.assign(state,result);storage.set('moe-catalog',result.catalog);state.connected=true;state.error='';state.syncError='';state.lastSync={ok:true,at:Date.now(),message:`${sourceName(result.source)} · ${result.catalog.apps.length} 款应用`};}
      catch(error){state.error=error.message;state.syncError=error.message;state.connected=false;state.lastSync={ok:false,at:Date.now(),message:error.message};}
      try{const response=await fetch('market.json',{cache:'no-store'});if(response.ok)state.market=await response.json();}catch{}
      state.loading=false;render();return;
    }
    try{
      applyState(await call('getState'));state.connected=true;state.loading=false;render();
      if(state.source){sync().catch(()=>{});}else{state.connected=true;render();}
    }catch(error){state.error=error.message;state.loading=false;render();}
    setInterval(refreshState,1500);
  }
  init();
})();
