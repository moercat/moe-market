const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const {execFileSync}=require('node:child_process');
const root=path.resolve(__dirname,'..'),adbPath=path.join(process.env.HOME,'Library/Android/sdk/platform-tools/adb'),device=process.env.MOE_EMULATOR||'emulator-5554';
const adb=(...args)=>execFileSync(adbPath,['-s',device,...args],{encoding:'utf8',timeout:20000}).trim();
const delay=ms=>new Promise(resolve=>setTimeout(resolve,ms));const sockets=new Set(),results=[];
const deadline=setTimeout(()=>{console.error('Android mini game regression timed out');process.exit(1);},240000);deadline.unref();
async function connect(match){
 for(let attempt=0;attempt<50;attempt++){
  try{
   const pid=adb('shell','pidof','cat.moercat.market');adb('forward','tcp:9226','localabstract:webview_devtools_remote_'+pid);
   const target=(await(await fetch('http://127.0.0.1:9226/json/list')).json()).find(match);if(!target)throw Error('Waiting for WebView');
   const socket=new WebSocket(target.webSocketDebuggerUrl),pending=new Map();let sequence=0;sockets.add(socket);
   await new Promise((resolve,reject)=>{socket.onopen=resolve;socket.onerror=reject;});socket.onmessage=event=>{const m=JSON.parse(event.data);if(pending.has(m.id)){const p=pending.get(m.id);pending.delete(m.id);m.error?p.reject(Error(JSON.stringify(m.error))):p.resolve(m.result);}};
   const evaluate=expression=>new Promise((resolve,reject)=>{const id=++sequence;const timer=setTimeout(()=>{pending.delete(id);reject(Error('WebView evaluation timed out'));},20000);pending.set(id,{resolve:r=>{clearTimeout(timer);r.exceptionDetails?reject(Error(r.exceptionDetails.exception?.description||r.exceptionDetails.text)):resolve(r.result?.value);},reject:error=>{clearTimeout(timer);reject(error);}});socket.send(JSON.stringify({id,method:'Runtime.evaluate',params:{expression,returnByValue:true,awaitPromise:true}}));});
   return {socket,evaluate,target};
  }catch(error){if(attempt===49)throw error;await delay(250);}
 }
}
async function installBridge(context){await context.evaluate(`(()=>{let seq=900000;const pending=new Map(),receive=Moe.receive;Moe.receive=m=>{const p=pending.get(m.id);if(p){pending.delete(m.id);m.error?p.reject(Error(m.error)):p.resolve(m.result);}else receive(m);};window.testNative=(method,args={})=>new Promise((resolve,reject)=>{const id=++seq;pending.set(id,{resolve,reject});MoeNative.request(JSON.stringify({id,method,args}));});})()`);}
async function exitGame(){adb('shell','input','keyevent','4');await delay(180);adb('shell','uiautomator','dump','/sdcard/moe-mini-test.xml');const xml=adb('shell','cat','/sdcard/moe-mini-test.xml');const node=xml.match(/<node\b[^>]*text="退出小游戏"[^>]*bounds="\[(\d+),(\d+)\]\[(\d+),(\d+)\]"/);assert.ok(node,'native exit menu');adb('shell','input','tap',String(Math.round((+node[1]+ +node[3])/2)),String(Math.round((+node[2]+ +node[4])/2)));await delay(180);adb('shell','uiautomator','dump','/sdcard/moe-mini-test.xml');const confirm=adb('shell','cat','/sdcard/moe-mini-test.xml').match(/<node\b[^>]*text="退出"[^>]*bounds="\[(\d+),(\d+)\]\[(\d+),(\d+)\]"/);assert.ok(confirm,'confirm exit');adb('shell','input','tap',String(Math.round((+confirm[1]+ +confirm[3])/2)),String(Math.round((+confirm[2]+ +confirm[4])/2)));await delay(250);}
(async()=>{
 assert.match(device,/^emulator-/);assert.equal(adb('shell','getprop','ro.kernel.qemu'),'1','Emulator only');
 adb('install','--no-incremental','-r',process.env.MOE_TEST_APK||path.join(root,'android/app/build/outputs/apk/debug/app-debug.apk'));adb('shell','am','force-stop','cat.moercat.market');
 // Clear only a stale pending installer left by the separate installer regression.
 try{const prefs=adb('shell','run-as','cat.moercat.market','cat','shared_prefs/moe-market.xml');const next=prefs.replace(/\s*<long name="pendingInstall" value="[^"]*"\s*\/>/g,'');if(next!==prefs)execFileSync(adbPath,['-s',device,'shell','run-as','cat.moercat.market','tee','shared_prefs/moe-market.xml'],{input:next,stdio:['pipe','ignore','pipe']});}catch{}
 adb('shell','am','start','-f','0x10008000','-n','cat.moercat.market/.MainActivity');
 let main=await connect(t=>t.url?.startsWith('https://appassets.androidplatform.net/'));
 for(let i=0;i<100;i++){if(await main.evaluate(`!!window.Moe&&!!document.querySelector('.app-card')`))break;await delay(100);}
 await installBridge(main);
 await main.evaluate(`testNative('setSource',{url:'http://10.0.2.2:8787'})`);const state=await main.evaluate(`testNative('getState')`);assert.equal(state.miniGames.length,JSON.parse(fs.readFileSync(path.join(root,'site/games/manifest.json'),'utf8')).games.length);
 await assert.rejects(main.evaluate(`testNative('playMiniGame',{gameId:'../../legado'})`));results.push({name:'native registry rejects path traversal',passed:true});
 const marker='mini-review-'+Date.now(),markerKey='__moe_test_'+Date.now();
 for(const game of state.miniGames){
  await main.evaluate(`location.hash='games'`);await delay(120);await main.evaluate(`document.querySelector('[data-action="play"][data-game="${game.id}"]').click()`);
  const session=await connect(t=>t.url?.includes(game.id+'.games.appassets.androidplatform.net'));
  for(let i=0;i<80;i++){if(await session.evaluate(`!!window.MoeGameHost&&document.readyState==='complete'`))break;await delay(100);}
  assert.equal(await session.evaluate(`!!document.querySelector('canvas')&&Object.keys(window).some(key=>key.startsWith('__')&&window[key]&&typeof window[key]==='object')`),true,game.id+' game script initialized');
  assert.equal(await session.evaluate(`typeof window.MoeNative`),'undefined');assert.equal(await session.evaluate(`localStorage.getItem(${JSON.stringify(markerKey)})`),null,game.id+' has isolated storage');
  await session.evaluate(`localStorage.setItem(${JSON.stringify(markerKey)},${JSON.stringify(marker+'-'+game.id)});window.hostFrames=0;window.hostTicks=0;setInterval(()=>hostTicks++,20);function hostTick(){hostFrames++;requestAnimationFrame(hostTick);}requestAnimationFrame(hostTick);`);
  await session.evaluate(`MoeGameHost.setPaused(true)`);const count=await session.evaluate('hostFrames'),ticks=await session.evaluate('hostTicks');await delay(180);assert.equal(await session.evaluate('hostFrames'),count);assert.equal(await session.evaluate('hostTicks'),ticks);await session.evaluate('MoeGameHost.setPaused(false)');await delay(180);assert.ok(await session.evaluate('hostFrames')>count);
  const landscape=await session.evaluate('innerWidth>innerHeight');assert.equal(landscape,game.orientation==='landscape',game.id+' orientation');
  fs.writeFileSync(path.join(root,'artifacts/mini-native-'+game.id+'.png'),execFileSync(adbPath,['-s',device,'exec-out','screencap','-p']));
  await exitGame();session.socket.close();results.push({name:game.id+' native launch/orientation/storage/clock pause/return',passed:true});
 }
 for(const socket of sockets)socket.close();adb('shell','am','force-stop','cat.moercat.market');adb('shell','am','start','-f','0x10008000','-n','cat.moercat.market/.MainActivity');main=await connect(t=>t.url?.startsWith('https://appassets.androidplatform.net/'));for(let i=0;i<100;i++){if(await main.evaluate(`!!window.Moe&&!!document.querySelector('.page-scroll')`))break;await delay(100);}await installBridge(main);
 await main.evaluate(`testNative('playMiniGame',{gameId:'minimetro'})`);const restored=await connect(t=>t.url?.includes('minimetro.games.appassets.androidplatform.net'));for(let i=0;i<80;i++){if(await restored.evaluate(`!!window.MoeGameHost&&document.readyState==='complete'`))break;await delay(100);}assert.equal(await restored.evaluate(`localStorage.getItem(${JSON.stringify(markerKey)})`),marker+'-minimetro');await restored.evaluate(`localStorage.removeItem(${JSON.stringify(markerKey)})`);await exitGame();restored.socket.close();results.push({name:'mini game local storage persists after process restart',passed:true});
 await main.evaluate(`testNative('setDownloadPreferences',{wifiOnly:true})`);assert.equal((await main.evaluate(`testNative('getState')`)).preferences.wifiOnly,true);await main.evaluate(`testNative('setDownloadPreferences',{wifiOnly:${!!state.preferences.wifiOnly}})`);results.push({name:'native download preference persists',passed:true});
 assert.ok(await main.evaluate(`document.querySelector('#mobile-nav a[href="#games"]')!==null`));
 console.log('PASS:',results.length,'Android mini game cases.');
})().catch(error=>{console.error(error);process.exitCode=1;}).finally(()=>{clearTimeout(deadline);for(const socket of sockets)socket.close();fs.writeFileSync(path.join(root,'artifacts/mini-games-android-result.json'),JSON.stringify({passed:!process.exitCode,results},null,2));});
