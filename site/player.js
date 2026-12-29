"use strict";
(() => {
  const frame = document.querySelector('#game-frame'), message = document.querySelector('#game-message');
  const menu = document.querySelector('#pause-menu'), pauseButton = document.querySelector('#pause-game');
  let timer, game;
  function pause(value) {menu.hidden = !value;frame.contentWindow?.postMessage({type:'moe-game-pause', paused:value}, location.origin);}
  function showError(text) {clearTimeout(timer);message.hidden=false;message.classList.add('error');message.querySelector('h1').textContent='暂时无法打开游戏';message.querySelector('p').textContent=text;document.querySelector('#retry-game').hidden=false;pauseButton.disabled=true;}
  function load() {
    message.hidden=false;message.classList.remove('error');message.querySelector('h1').textContent='正在打开游戏…';document.querySelector('#retry-game').hidden=true;
    frame.src=game.entry;clearTimeout(timer);timer=setTimeout(()=>showError('游戏加载超时，请检查网络后重试。'),15000);
  }
  window.addEventListener('message', event => {
    if(event.origin!==location.origin || event.source!==frame.contentWindow || event.data?.type!=='moe-game-ready')return;
    clearTimeout(timer);message.hidden=true;pauseButton.disabled=false;
  });
  pauseButton.addEventListener('click',()=>pause(true));document.querySelector('#resume-game').addEventListener('click',()=>pause(false));document.querySelector('#retry-game').addEventListener('click',load);
  document.addEventListener('keydown',event=>{if(event.key==='Escape')pause(menu.hidden);});
  document.querySelector('#fullscreen-game').addEventListener('click',async()=>{try{await document.documentElement.requestFullscreen();if(game.orientation==='landscape')await screen.orientation?.lock?.('landscape');pause(false);}catch{menu.querySelector('p').textContent='当前浏览器不支持全屏，可横放手机继续游玩。';}});
  (async()=>{try{
    const response=await fetch('games/manifest.json',{cache:'no-cache'});if(!response.ok)throw Error('小游戏目录暂时无法读取。');
    const manifest=await response.json(),id=new URLSearchParams(location.search).get('id');game=manifest.games.find(item=>item.id===id && item.entry===`games/${item.id}/index.html` && /^[a-z][a-z0-9-]{0,39}$/.test(item.id));
    if(!game)throw Error('没有找到这款小游戏，请返回喵仓刷新列表。');document.querySelector('#game-title').textContent=game.name;document.title=`${game.name} · 喵仓`;load();
  }catch(error){showError(error.message);document.querySelector('#retry-game').hidden=true;}})();
})();
