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
  const size = (bytes) => bytes ? `${(Number(bytes) / 1048576).toFixed(1)} MB` : '—';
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
  const state = {catalog:null,market:null,self:null,downloads:[],installed:{},source:'',filter:'全部',search:'',favorites:storage.get('moe-favorites',[]),error:'',connected:false};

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
  function navMarkup(page) {
    const items = [['discover','grid','应用小集'],['updates','refresh','更新中心'],['downloads','download','下载管理'],['favorites','bookmark','我的收藏'],['sources','source','应用源']];
    return items.map(([id,ico,title]) => `<a href="#${id}" class="nav-item ${page===id?'active':''}" ${page===id?'aria-current="page"':''}>${icon(ico)}<span>${title}</span>${id==='discover'?`<i class="count">${state.catalog?.apps.length || 0}</i>`:''}${id==='updates'&&updateCount()?`<i class="count update-count">${updateCount()}</i>`:''}</a>`).join('');
  }
  const heroArt = `<div class="hero-art" aria-hidden="true"><svg viewBox="0 0 420 300"><defs><linearGradient id="book" x1="0" x2="1" y1="0" y2="1"><stop stop-color="#e8ebce"/><stop offset="1" stop-color="#9baa80"/></linearGradient><linearGradient id="tile"><stop stop-color="#49684e"/><stop offset="1" stop-color="#344e3b"/></linearGradient></defs><ellipse cx="239" cy="160" rx="145" ry="104" stroke="#749464" opacity=".2" transform="rotate(-27 239 160)"/><ellipse cx="239" cy="160" rx="180" ry="67" stroke="#749464" opacity=".2" transform="rotate(-27 239 160)"/><circle cx="232" cy="151" r="102" fill="#789055" opacity=".06"/><g transform="translate(170 56) rotate(12 65 70)"><rect width="137" height="148" rx="27" fill="#102d26" opacity=".25" transform="translate(8 11)"/><rect width="137" height="148" rx="27" fill="url(#tile)" stroke="#799667" stroke-width=".7"/><path d="M68 47C51 34 29 37 22 42v59c20-4 33 1 46 10 16-10 29-15 47-10V42c-12-6-33-7-47 5Z" fill="url(#book)"/><path d="M68 47v64m-34-58q13-3 24 3M34 65q13-3 24 3m20-12q12-5 25-3M78 68q12-5 25-3" stroke="#607250" stroke-width="1.3"/></g><g transform="translate(97 160) rotate(-17 35 35)"><rect x="5" y="7" width="75" height="75" rx="20" fill="#102d26" opacity=".3"/><rect width="75" height="75" rx="20" fill="#c1d795"/><rect x="20" y="17" width="28" height="40" rx="4" fill="#496440" transform="rotate(-10 34 37)"/><path d="m38 30 7 8-7 8-7-8Z" fill="#e4eacb"/><path d="m50 24 8 2-6 37-24-4" stroke="#6c8453" stroke-width="1.5"/></g><g transform="translate(317 34) rotate(13)"><rect width="48" height="48" rx="13" fill="#92a96a"/><path d="m14 23 1-11 9 7 9-7 1 11q6 15-10 15T14 23" fill="#d4e1a9"/><path d="M19 26h1m9 0h1" stroke="#647d4f" stroke-width="2.4" stroke-linecap="round"/></g><path d="m127 73 3 8 8 3-8 3-3 8-3-8-8-3 8-3Z" fill="#c5d994"/><path d="m337 206 2 6 6 2-6 2-2 6-2-6-6-2 6-2Z" fill="#99b276"/><circle cx="110" cy="128" r="3" fill="#b3ca8c"/><circle cx="327" cy="120" r="3" fill="#799b61"/><circle cx="275" cy="239" r="3" fill="#799b61"/></svg></div>`;
  function cover(app,detail=false) {
    const reading = app.id === 'legado';
    const art = reading ? `<svg viewBox="0 0 220 210"><defs><linearGradient id="page-${detail}" x1="0" y1="0" x2="1" y2="1"><stop stop-color="#fafbf0"/><stop offset="1" stop-color="#d1dbc1"/></linearGradient></defs><circle cx="126" cy="110" r="80" fill="#cbd7ba" opacity=".45"/><g transform="translate(51 35) rotate(13 65 75)"><path d="m3 12 76 0 44 28v122l-45-26H3Z" fill="#7e936d"/><path d="M15 7h64l44 30v116l-44-25H15Z" fill="#b1c19c"/><path d="M17 6c26-3 43 3 62 16 18-10 38-10 58-5v117c-22-6-39-2-58 7-21-13-39-16-62-11Z" fill="url(#page-${detail})" stroke="#aebc9e" stroke-width=".7"/><path d="M79 22v119M29 35q21-1 38 9M29 46q21-1 38 9M29 57q21-1 38 9M91 41q17-7 33-4M91 52q17-7 33-4M91 63q17-7 33-4" stroke="#8d9f7c" stroke-width="1"/><path d="m109 16 9 1v41l-5-7-4 5Z" fill="#738962"/></g><path d="M187 51v28m-14-14h28" stroke="#8da178" stroke-width="1"/><circle cx="34" cy="142" r="2.5" fill="#9caf89"/></svg>` : `<svg viewBox="0 0 220 210"><defs><linearGradient id="card-${detail}"><stop stop-color="#fcf9ee"/><stop offset="1" stop-color="#e9e0cc"/></linearGradient></defs><circle cx="122" cy="110" r="80" fill="#e2d4bc" opacity=".55"/><g transform="translate(56 34) rotate(-17 55 80)"><rect x="-5" y="12" width="94" height="135" rx="9" fill="#baae95" opacity=".5"/><rect width="94" height="135" rx="8" fill="#7b7e66"/><rect x="7" y="7" width="80" height="121" rx="4" stroke="#cbd0ae" stroke-width=".6"/><path d="m46 40 18 28-18 28-18-28Z" stroke="#c2c8a7" stroke-width="1"/><path d="m46 50 11 18-11 18-11-18Z" fill="#b8c09d"/></g><g transform="translate(108 50) rotate(12 42 67)"><rect x="4" y="6" width="88" height="132" rx="8" fill="#a59678" opacity=".22"/><rect width="88" height="132" rx="8" fill="url(#card-${detail})" stroke="#c9bc9f" stroke-width=".7"/><rect x="7" y="7" width="74" height="118" rx="4" fill="none" stroke="#b7a98a" stroke-width=".7"/><path d="m44 38 20 27-20 27-20-27Z" fill="#a48b65"/><path d="m44 48 12 17-12 17-12-17Z" fill="#d9c8a7"/><path d="m16 18 5 7-5 7-5-7Zm56 82 5 7-5 7-5-7Z" fill="#a48b65"/></g><path d="M193 31v19m-9-9h18" stroke="#b19f7c" stroke-width="1"/><circle cx="30" cy="115" r="2" fill="#b6a685"/></svg>`;
    return `<div class="card-cover ${esc(app.theme)}" ${detail?'':`data-action="detail" data-app="${esc(app.id)}" role="link" tabindex="0" aria-label="查看 ${esc(app.name)} 详情"`}><span class="cover-label">${reading?'A LITTLE MORE READING':'A LITTLE MORE PLAYING'}</span><div class="cover-title">${reading?'书里的世界，<br>慢慢读。':'好戏开场，<br>即刻入局。'}</div><span class="cover-footnote">${reading?'YOUR STORIES, YOUR PACE.':'YOUR CARDS, YOUR RULES.'}</span><div class="cover-art" aria-hidden="true">${art}</div><span class="cover-badge">${esc(app.category)} · 定制版</span></div>`;
  }
  function appCard(app) {
    const release = preferredRelease(app);
    const installed = installedFor(app);
    const update = updateFor(app);
    const installedLabel = update ? '有更新' : installed ? '已安装' : '';
    return `<article class="app-card market-app-card" data-action="detail" data-app="${esc(app.id)}" role="link" tabindex="0" aria-label="查看 ${esc(app.name)} 详情"><div class="market-card-main"><a href="#app/${esc(app.id)}" class="market-icon-link"><img class="market-app-icon" src="${esc(app.icon)}" alt="${esc(app.shortName)} 图标"></a><div class="market-card-copy"><div class="market-card-title"><h3><a href="#app/${esc(app.id)}">${esc(app.name)}</a></h3>${installedLabel?`<em class="installed-label ${update?'has-update':''}">${installedLabel}</em>`:''}</div><small class="market-developer">${icon('code')}moercat 定制版 · ${esc(app.category)}</small><p>${esc(app.summary)}</p><div class="market-card-meta"><span>${release?`v${esc(release.version)}`:'待发布'}</span><i></i><span>${release?size(release.size):'安装包准备中'}</span><i></i><span>${app.license}</span></div></div>${downloadButton(app,release)}</div></article>`;
  }
  function filteredApps(favoritesOnly=false) {
    return state.catalog.apps.filter(a => (!favoritesOnly || state.favorites.includes(a.id)) && (state.filter==='全部'||state.filter===a.category) && `${a.name} ${a.shortName} ${a.summary} ${a.repo}`.toLowerCase().includes(state.search.toLowerCase()));
  }
  function cardsMarkup(favoritesOnly=false) {
    const apps = filteredApps(favoritesOnly);
    return apps.length ? apps.map(appCard).join('') : empty('search','还没有找到应用',state.search?'换个关键词，或试试其他分类。':favoritesOnly?'在应用详情页点一下书签，把喜欢的应用收在这里。':'应用正在准备中，稍后再来看看。');
  }
  function empty(ico,title,description,action='') {return `<div class="empty">${icon(ico)}<h2>${title}</h2><p>${description}</p>${action}</div>`;}
  function warning() {return state.error?`<div class="sync-warning">${icon('source')} ${esc(state.error)} 已保留上次加载的应用列表。</div>`:'';}
  function renderDiscover(favoritesOnly=false) {
    const categories = [...new Set(state.catalog.apps.map(a=>a.category))];
    const featured = state.catalog.apps.find(a => a.releases.length) || state.catalog.apps[0];
    const visible = filteredApps(favoritesOnly).length;
    return `${selfBanner()}<div class="market-heading"><div><span class="eyebrow">MOERCAT 应用小集</span><h1>${favoritesOnly?'我的收藏':'我的应用小集'}</h1><p>${favoritesOnly?'收藏的应用会出现在这里。':'小而精选，持续打磨。'}</p></div><span class="market-source-pill">${icon('shield')}私有应用源</span></div><section class="market-search-row"><label class="market-search">${icon('search')}<input id="app-search" type="search" placeholder="查找我的应用" aria-label="搜索应用" value="${esc(state.search)}">${state.search?`<button class="market-search-clear" data-action="clear-search" aria-label="清除搜索">${icon('close')}</button>`:''}</label><button class="market-filter-button" data-action="settings">${icon('settings')}应用源</button></section>${favoritesOnly?'':`<section class="featured-market"><div class="featured-copy"><span class="featured-label">精选应用</span><h2>${esc(featured?.name||'你的应用')}</h2><p>${esc(featured?.tagline||'把自己常用的软件收在一起。')}</p><div class="featured-actions"><button class="primary-button" data-action="detail" data-app="${esc(featured?.id||'')}">查看详情 ${icon('arrow-right')}</button><span>${featured?.releases.length?'可直接下载':'安装包准备中'}</span></div></div><div class="featured-visual">${featured?`<img src="${esc(featured.icon)}" alt=""><strong>${esc(featured.shortName)}</strong><small>${esc(featured.category)}</small>`:''}</div></section>`}${warning()}<section id="apps-section" class="market-apps-section"><div class="market-section-head"><div><h2>${favoritesOnly?'已收藏':'应用小集'}</h2><span>${state.search?`找到 ${visible} 款应用`:favoritesOnly?'你保存的应用':'共 '+state.catalog.apps.length+' 款应用'}</span></div><span class="sort-label">${icon('sort')}最近更新</span></div><div class="market-categories"><button class="market-category ${state.filter==='全部'?'active':''}" data-action="filter" data-filter="全部">全部</button>${categories.map(c=>`<button class="market-category ${state.filter===c?'active':''}" data-action="filter" data-filter="${esc(c)}">${esc(c)}</button>`).join('')}</div><div id="app-grid" class="app-grid">${cardsMarkup(favoritesOnly)}</div></section>`;
  }
  function renderDetail(id) {
    const app = appById(id);
    if (!app) return empty('search','这个应用暂时不在仓库里','可以返回应用列表看看。','<a class="primary-button" href="#discover">返回应用列表</a>');
    const r = preferredRelease(app);
    const saved = state.favorites.includes(id);
    return `<button class="back-link" data-action="back">${icon('arrow-left')}返回应用列表</button><article class="detail-hero">${cover(app,true)}<div class="detail-identity"><img class="app-icon" src="${esc(app.icon)}" alt="${esc(app.shortName)} 图标"><div class="identity-text"><h1>${esc(app.name)}</h1><p>${esc(app.tagline)}</p></div><div class="detail-actions"><button class="save-button ${saved?'saved':''}" data-action="favorite" data-app="${esc(id)}" aria-label="${saved?'取消收藏':'收藏应用'}" aria-pressed="${saved}">${icon('bookmark')}</button>${downloadButton(app,r,true)}</div></div><div class="detail-stats"><div class="detail-stat"><small>当前版本</small><b>${r?'v'+esc(r.version):'等待发布'}</b></div><div class="detail-stat"><small>安装包大小</small><b>${size(r?.size)}</b></div><div class="detail-stat"><small>系统要求</small><b>${r?`Android ${androidVersion(r.minSdk)}+`:'Android'}</b></div><div class="detail-stat"><small>开源许可</small><b>${esc(app.license)}</b></div></div></article><div class="detail-grid"><section class="panel"><h2>关于这款应用</h2><p>${esc(app.description)}</p>${app.features.map(f=>`<div class="feature"><span>${icon(f.icon)}</span><div><h3>${esc(f.title)}</h3><p>${esc(f.description)}</p></div></div>`).join('')}<a class="source-link" href="https://github.com/${esc(app.repo)}" target="_blank" rel="noopener">${icon('github')}查看源代码 ${icon('arrow-up-right')}</a>${r?.sourceArchive?`<br><a class="source-link" href="${esc(resolveURL(r.sourceArchive))}">${icon('code')}下载此版本源码</a>`:''}</section><section class="panel"><div class="release-heading"><h2>版本动态</h2><span>${r?(r.channel==='preview'?'测试版':'正式版'):'敬请期待'}</span></div>${r?`<div class="release-tag">v${esc(r.version)} <small>${date(r.publishedAt)}</small></div><ul class="notes">${(r.notes||['此版本未提供更新说明。']).map(n=>`<li>${esc(n)}</li>`).join('')}</ul><div class="release-notice">${r.source==='local'?'本地构建导入。版本号与日期读取自安装包，不代表当前源码的全部改动。':'此安装包来自维护者的 GitHub Release。'}</div><dl class="info-rows"><dt>包名</dt><dd>${esc(r.packageName)}</dd><dt>版本代码</dt><dd>${r.versionCode}</dd><dt>CPU 架构</dt><dd>${esc((r.abis||[]).join(' / ')||'通用')}</dd><dt>发布来源</dt><dd>${r.source==='local'?'本地安装包':'GitHub Releases'}</dd></dl><div class="hash-line">SHA-256<br>${esc(r.sha256)}${r.signerSha256?`<br><br>签名证书 SHA-256<br>${esc(r.signerSha256)}`:''}</div>`:`<p>这个项目已加入仓库，Android 安装包还在准备中。</p><div class="release-notice">维护者导入安装包后，刷新应用列表即可下载。</div>`}</section></div>${app.releases.length>1?`<section class="panel" style="margin-top:22px"><h2>历史版本</h2><div class="release-list">${[...app.releases].sort((a,b)=>b.versionCode-a.versionCode).map(rel=>`<div class="release-row"><div><b>v${esc(rel.version)} · ${rel.channel==='preview'?'测试版':'正式版'}</b><small>${date(rel.publishedAt)} · ${size(rel.size)} · ${esc(rel.packageName)}</small></div>${downloadButton(app,rel)}</div>`).join('')}</div></section>`:''}`;
  }
  function androidVersion(api) {return ({23:'6.0',24:'7.0',25:'7.1',26:'8.0',27:'8.1',28:'9',29:'10',30:'11',31:'12',32:'12L',33:'13',34:'14',35:'15',36:'16'})[api]||`API ${api}`;}
  function downloadSourceName(address) {try{const host=new URL(address).hostname;return host==='124.220.71.133'?'腾讯云':host==='github.com'?'GitHub':host;}catch{return '未知';}}
  function renderDownloads() {
    const statuses = {pending:'等待系统开始下载',running:'正在下载',paused:'等待网络恢复',verifying:'正在验证安装包',ready:'校验通过，可以安装',failed:'下载失败',missing:'下载文件已被清除'};
    return `<span class="eyebrow">READY WHEN YOU ARE</span><h1 class="page-title">下载管理</h1><p class="page-subtitle">每一个新版本，都从这里出发。</p>${!native?empty('phone','用喵仓 App 管理下载','网页下载由浏览器管理。安装喵仓 Android 客户端，可以查看进度、验证安装包并调用系统安装器。',state.market?`<a class="primary-button" href="${esc(resolveURL(state.market.downloadUrl))}">${icon('phone')}安装喵仓 Android</a>`:'<a href="#discover" class="soft-button">去发现应用</a>'):!state.downloads.length?empty('download','这里还没有下载记录','去挑一款应用，让好用的新版本来到手机上。','<a href="#discover" class="primary-button">去发现应用</a>'):`<div class="download-list">${state.downloads.map(d=>{const app=appById(d.appId);const installed=(state.installed[d.packageName]||(d.packageName===SELF_PACKAGE?selfInstalled():null))?.versionCode>=d.versionCode;const pct=d.total>0?Math.min(100,100*d.bytes/d.total):0;const current=releaseById(app,d.releaseId);const canSwitch=current?.sha256===d.sha256&&d.url!==resolveURL(current.downloadUrl)&&['pending','running','paused','failed','missing'].includes(d.status);return `<article class="download-card"><img class="app-icon" src="${esc(app?.icon||'assets/brand.svg')}" alt=""><div class="download-info"><h3>${esc(app?.name||d.name)} <span class="muted">v${esc(d.version)}</span></h3><small>下载源：${esc(downloadSourceName(d.url))}</small><p class="${d.status==='failed'?'error':''}">${installed?'已安装此版本':esc(d.error||statuses[d.status]||d.status)}</p>${['pending','running','paused','verifying'].includes(d.status)?`<div class="progress-track"><span style="width:${pct}%"></span></div><div class="download-amount"><span>${size(d.bytes)} / ${size(d.total)}</span><span>${Math.round(pct)}%</span></div>`:`<p>${size(d.size)} · ${d.status==='ready'?'SHA-256 已验证':'可删除记录后重新下载'}</p>`}</div><div class="download-controls">${canSwitch?`<button class="soft-button" data-action="switch-download-source" data-download="${d.downloadId}">换源重下</button>`:''}${installed?`<button class="download-pill" data-action="open" data-package="${esc(d.packageName)}">打开</button>`:d.status==='ready'?`<button class="download-pill" data-action="install" data-download="${d.downloadId}">${icon('phone')}安装</button>`:['failed','missing'].includes(d.status)?`<button class="soft-button" data-action="retry" data-download="${d.downloadId}">重新下载</button>`:''}<button class="icon-button" data-action="delete" data-download="${d.downloadId}" aria-label="${['running','pending','paused'].includes(d.status)?'取消下载':'删除下载'}">${icon(['running','pending','paused'].includes(d.status)?'close':'trash')}</button></div></article>`;}).join('')}</div>`}`;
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
    return `<span class="eyebrow">SMALL REPOSITORY, BIG IDEAS</span><h1 class="page-title">我的应用源</h1><p class="page-subtitle">一个固定入口，装下你持续打磨的作品。</p>${warning()}<section class="panel source-panel"><h2>moercat 的应用小集</h2><p>当前使用内置目录。连接 GitHub Pages 或你自己的静态下载站后，刷新即可收到新版本。</p><div class="source-state">${icon('source')}<div><b>${esc(state.catalog.name)}</b><small>${esc(state.source||'内置应用目录 · 尚未连接远程源')}</small></div><span class="source-count">${state.catalog.apps.length} 款</span></div><dl class="info-rows"><dt>已可下载</dt><dd>${state.catalog.apps.filter(a=>a.releases.length).length} 款应用</dd><dt>安装包数量</dt><dd>${state.catalog.apps.reduce((n,a)=>n+a.releases.length,0)} 个版本</dd><dt>上次更新</dt><dd>${date(state.catalog.updatedAt)}</dd><dt>网络状态</dt><dd>${state.connected?'已连接':'使用内置目录'}</dd></dl><button class="primary-button" data-action="refresh">${icon('refresh')}检查新版本</button><button class="soft-button" style="margin-left:8px" data-action="settings">设置地址</button></section><div class="note-card source-panel"><span class="note-icon">${icon('shield')}</span><div><h3>安装前，多一道确认。</h3><p>Android 客户端会校验 SHA-256、包名、版本与签名，安装由系统完成。</p></div></div>`;
  }
  function render() {
    const page = route();
    const active = page.startsWith('app/')?'discover':page;
    $('#desktop-nav').innerHTML = $('#mobile-nav').innerHTML = navMarkup(active);
    $('#client-install').innerHTML = !native && state.market ? `<a class="install-market" href="${esc(resolveURL(state.market.downloadUrl))}">${icon('phone')}安装喵仓</a>` : '';
    $('#page-label').textContent = ({discover:'应用小集',updates:'更新中心',downloads:'下载管理',favorites:'我的收藏',sources:'应用源'})[active] || '应用小集';
    const connection = $('.connection');
    connection.classList.toggle('offline',!state.connected);
    $('#connection-text').textContent = state.connected?'应用源已连接':'使用内置目录';
    if (!state.catalog) {$('#main').innerHTML=`<div class="loading">${icon('refresh')}正在打开你的应用仓库…</div>`;return;}
    $('#main').innerHTML = page.startsWith('app/')?renderDetail(decodeURIComponent(page.slice(4))):page==='updates'?renderUpdates():page==='downloads'?renderDownloads():page==='sources'?renderSources():renderDiscover(page==='favorites');
    $('#app-search')?.addEventListener('input',e=>{state.search=e.target.value;$('#app-grid').innerHTML=cardsMarkup(page==='favorites');});
  }
  function applyState(data) {
    Object.assign(state,{catalog:data.catalog,source:data.source||'',downloads:data.downloads||[],installed:data.installed||{},self:data.self||state.self,market:data.market||null});
  }
  async function refreshState() {
    if (!native || pollBusy || document.hidden) return;
    pollBusy=true;
    try {const data=await call('getState');const changed=JSON.stringify([state.catalog,state.source,state.market,state.self,state.downloads,state.installed])!==JSON.stringify([data.catalog,data.source,data.market,data.self,data.downloads,data.installed]);applyState(data);if(changed && !$('#settings-dialog').open && !$('#app-search')?.matches(':focus')) render();}catch(e){console.warn(e.message);}finally{pollBusy=false;}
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
      case 'back': location.hash='discover';break;
      case 'goto-updates': location.hash='updates';break;
      case 'explore': $('#apps-section').scrollIntoView({behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth',block:'start'});break;
      case 'filter': state.filter=button.dataset.filter;render();break;
      case 'clear-search': state.search='';render();break;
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
      case 'delete': {
        const dialog=$('#confirm-dialog');
        $('#confirm-delete').onclick=async()=>{dialog.close();try{await call('delete',{downloadId:Number(button.dataset.download)});await refreshState();render();toast('已清除下载文件');}catch(e){toast(e.message);}};
        dialog.showModal();break;
      }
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
  document.addEventListener('keydown',e=>{if(e.key==='Enter'&&e.target.matches('.card-cover[role="link"],.market-app-card[role="link"]'))e.target.click();});
  window.addEventListener('hashchange',()=>{render();window.scrollTo(0,0);});
  document.addEventListener('visibilitychange',()=>{if(!document.hidden)refreshState();});
  $('#source-form').addEventListener('submit',async e=>{
    e.preventDefault();const button=e.submitter;button.disabled=true;$('#source-error').textContent='';
    try{await sync($('#source-url').value.trim());$('#settings-dialog').close();}catch(error){$('#source-error').textContent=error.message;}finally{button.disabled=false;}
  });
  async function init(){
    hydrateIcons();render();
    if(native){
      try{applyState(await call('getState'));render();if(state.source)sync().catch(()=>{});else{state.error='';render();}}catch(error){state.error=error.message;render();}
      setInterval(refreshState,1500);
    }else{
      state.catalog=storage.get('moe-catalog',null);
      state.source=storage.get('moe-source',new URL('.',location.href).href.replace(/\/$/,''));
      try{const result=await fetchCatalog(state.source);Object.assign(state,result);storage.set('moe-catalog',result.catalog);state.connected=true;}catch(error){state.error=error.message;}
      try{const response=await fetch('market.json',{cache:'no-store'});if(response.ok)state.market=await response.json();}catch{}
      if(!state.catalog){$('#main').innerHTML=empty('source','暂时连接不上应用源','请检查网络，或连接下载站所在的 Wi-Fi。','<button class="primary-button" data-action="settings">设置应用源</button>');return;}
      render();
    }
  }
  init();
})();
