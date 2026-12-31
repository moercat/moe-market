"use strict";
(() => {
  const frame = document.querySelector('#game-frame'), message = document.querySelector('#game-message');
  const menu = document.querySelector('#pause-menu'), pauseButton = document.querySelector('#pause-game');
  const pauseView = document.querySelector('#pause-view'), pauseActions = document.querySelector('#pause-actions');
  const confirmView = document.querySelector('#confirm-view'), confirmActions = document.querySelector('#confirm-actions');
  const confirmText = document.querySelector('#confirm-text'), confirmOk = document.querySelector('#confirm-ok');
  const saveHintEl = document.querySelector('#pause-save-hint'), pauseNote = document.querySelector('#pause-note');
  const backLink = document.querySelector('#message-back');
  const SAVE_HINTS = {run:'退出后从最近一次自动存档继续。', checkpoint:'按游戏存档点保存，未到存档点的对局可能结束。', scores:'仅保存最佳成绩，退出后本局将重新开始。'};
  let timer, game, ready = false, paused = false, confirmKind = '';
  function saveHint() {return SAVE_HINTS[game?.saveMode] || SAVE_HINTS.checkpoint;}
  function showConfirmView(value) {
    pauseView.hidden = value; pauseActions.hidden = value;
    confirmView.hidden = !value; confirmActions.hidden = !value;
  }
  function pause(value) {
    if (value && !ready) return;
    paused = !!value;
    showConfirmView(false);
    confirmKind = '';
    if (paused) {
      document.querySelector('#pause-game-name').textContent = game?.name || '小游戏';
      saveHintEl.textContent = `存档规则：${saveHint()}`;
      pauseNote.textContent = '暂停期间计时、动画与音频保持冻结，继续游戏后恢复原状态。';
    }
    menu.hidden = !paused;
    frame.contentWindow?.postMessage({type:'moe-game-pause', paused:paused}, location.origin);
  }
  function askConfirm(kind) {
    if (!paused) pause(true);
    confirmKind = kind;
    const action = kind === 'reload' ? '重新载入' : '退出';
    confirmText.textContent = `要${action}“${game?.name || '当前游戏'}”吗？${saveHint()}未保存的对局可能结束。`;
    confirmOk.textContent = kind === 'reload' ? '重新载入' : '退出小游戏';
    confirmOk.className = kind === 'reload' ? '' : 'danger';
    showConfirmView(true);
  }
  function showError(text) {
    clearTimeout(timer); paused = false; menu.hidden = true; ready = false;
    message.hidden = false; message.classList.add('error');
    message.querySelector('h1').textContent = '暂时无法打开游戏';
    message.querySelector('p').textContent = text;
    document.querySelector('#retry-game').hidden = false;
    if (backLink) backLink.hidden = false;
    pauseButton.disabled = true;
  }
  function load() {
    ready = false; paused = false; menu.hidden = true; showConfirmView(false); pauseButton.disabled = true;
    message.hidden = false; message.classList.remove('error'); message.querySelector('h1').textContent = '正在打开游戏…'; message.querySelector('p').textContent = '首次加载后即可开始。'; document.querySelector('#retry-game').hidden = true;
    if (backLink) backLink.hidden = true;
    frame.src = game.entry; clearTimeout(timer);
    timer = setTimeout(() => showError('游戏加载超时，请检查网络后重试。'), 15000);
  }
  window.addEventListener('message', event => {
    if (event.origin !== location.origin || event.source !== frame.contentWindow || event.data?.type !== 'moe-game-ready') return;
    clearTimeout(timer); message.hidden = true; ready = true; pauseButton.disabled = false;
    frame.contentWindow?.postMessage({type:'moe-game-pause', paused:menu.hidden === false}, location.origin);
  });
  pauseButton.addEventListener('click', () => pause(true));
  document.querySelector('#resume-game').addEventListener('click', () => pause(false));
  document.querySelector('#reload-game').addEventListener('click', () => askConfirm('reload'));
  document.querySelector('#exit-game').addEventListener('click', () => askConfirm('exit'));
  document.querySelector('#confirm-cancel').addEventListener('click', () => { confirmKind = ''; showConfirmView(false); });
  confirmOk.addEventListener('click', () => {
    if (confirmKind === 'reload') { showConfirmView(false); confirmKind = ''; menu.hidden = true; load(); }
    else if (confirmKind === 'exit') { location.href = './#games'; }
  });
  document.querySelector('#retry-game').addEventListener('click', load);
  document.addEventListener('keydown', event => {
    if (event.key !== 'Escape') return;
    if (!confirmView.hidden) { confirmKind = ''; showConfirmView(false); return; }
    if (ready) pause(menu.hidden);
  });
  document.querySelector('#fullscreen-game').addEventListener('click', async () => {
    try {
      await document.documentElement.requestFullscreen();
      if (game.orientation === 'landscape') await screen.orientation?.lock?.('landscape');
      pause(false);
    } catch { pauseNote.textContent = '当前浏览器不支持全屏，可横放手机继续游玩。'; }
  });
  (async () => { try {
    const response = await fetch('games/manifest.json', {cache:'no-cache'}); if (!response.ok) throw Error('小游戏目录暂时无法读取。');
    const manifest = await response.json(), id = new URLSearchParams(location.search).get('id');
    game = manifest.games.find(item => item.id === id && item.entry === `games/${item.id}/index.html` && /^[a-z][a-z0-9-]{0,39}$/.test(item.id));
    if (!game) throw Error('没有找到这款小游戏，请返回喵仓刷新列表。');
    document.querySelector('#game-title').textContent = game.name; document.querySelector('#pause-game-name').textContent = game.name; document.title = `${game.name} · 喵仓`;
    load();
  } catch (error) { showError(error.message); document.querySelector('#retry-game').hidden = true; } })();
})();
