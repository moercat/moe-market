const assert=require('node:assert/strict');
const {execFileSync}=require('node:child_process');
const fs=require('node:fs');
const path=require('node:path');
const http=require('node:http');
const adbPath=path.join(process.env.HOME,'Library/Android/sdk/platform-tools/adb');
const adb=(...args)=>execFileSync(adbPath,['-s','emulator-5554',...args],{encoding:'utf8'}).trim();
const root=path.resolve(__dirname,'..');
const baseline=process.argv.includes('--baseline');
const fixtureDefault=process.argv.includes('--fixture-default');
const defaultSource=fixtureDefault?'http://10.0.2.2:8790':'https://moercat.github.io/moe-market';
const delay=ms=>new Promise(r=>setTimeout(r,ms));
const old=JSON.parse(execFileSync('git',['show','9457333:data/catalog.json'],{cwd:root,encoding:'utf8'}));
let seq=0,socket;const jobs=new Map();
let servedCatalog=old;
function protocol(method,params={}){return new Promise((resolve,reject)=>{const id=++seq;jobs.set(id,{resolve,reject});socket.send(JSON.stringify({id,method,params}));});}
async function evaluate(expression){const r=await protocol('Runtime.evaluate',{expression,awaitPromise:true,returnByValue:true});if(r.exceptionDetails)throw Error(r.exceptionDetails.exception?.description||r.exceptionDetails.text);return r.result.value;}
async function connect(){
  for(let i=0;i<40;i++){
    try{
      const pid=adb('shell','pidof','cat.moercat.market');adb('forward','tcp:9223',`localabstract:webview_devtools_remote_${pid}`);
      const tabs=await(await fetch('http://127.0.0.1:9223/json/list')).json();if(!tabs[0])throw Error('Waiting for WebView');
      socket=new WebSocket(tabs[0].webSocketDebuggerUrl);await new Promise((r,j)=>{socket.onopen=r;socket.onerror=j;});
      socket.onmessage=e=>{const m=JSON.parse(e.data),j=jobs.get(m.id);if(j){jobs.delete(m.id);m.error?j.reject(Error(JSON.stringify(m.error))):j.resolve(m.result);}};
      if(!await evaluate('Boolean(window.Moe&&window.MoeNative)'))throw Error('Waiting for UI');
      await evaluate(`(()=>{let id=900000;const jobs=new Map(),receive=Moe.receive;Moe.receive=m=>{const j=jobs.get(m.id);if(j){jobs.delete(m.id);m.error?j.reject(Error(m.error)):j.resolve(m.result);}else receive(m);};window.testNative=(method,args={})=>new Promise((resolve,reject)=>{const n=++id;jobs.set(n,{resolve,reject});MoeNative.request(JSON.stringify({id:n,method,args}));});return true;})()`);
      return;
    }catch(e){socket?.close();if(i===39)throw e;await delay(300);}
  }
}
const native=(method,args={})=>evaluate(`testNative(${JSON.stringify(method)},${JSON.stringify(args)})`);
async function disconnect(){socket?.close();socket=undefined;}
function prefs(source,catalog){
  const escape=s=>s.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;').replaceAll("'",'&apos;');
  const xml=`<?xml version="1.0" encoding="utf-8" standalone="yes"?><map><string name="source">${escape(source)}</string><string name="catalog">${escape(JSON.stringify(catalog))}</string><string name="downloads">[]</string></map>`;
  fs.writeFileSync(path.join(root,'artifacts/catalog-upgrade-fixture.xml'),xml);
  adb('shell','am','force-stop','cat.moercat.market');
  execFileSync(adbPath,['-s','emulator-5554','shell','run-as','cat.moercat.market','sh','-c','"mkdir -p shared_prefs; cat > shared_prefs/moe-market.xml"'],{input:xml,encoding:'utf8'});
}
const requests=[];
const server=http.createServer((req,res)=>{
  requests.push({url:req.url,cacheControl:req.headers['cache-control']});
  const f=new URL(req.url,'http://localhost').pathname;
  if(f.endsWith('/catalog.json')){res.writeHead(200,{'Content-Type':'application/json','Cache-Control':'max-age=600'});res.end(JSON.stringify(f.startsWith('/custom/')?old:servedCatalog));}
  else{res.writeHead(404);res.end();}
});
(async()=>{
  assert.equal(adb('shell','getprop','ro.kernel.qemu'),'1');
  if(!baseline)await new Promise(r=>server.listen(8790,'127.0.0.1',r));
  prefs(defaultSource,old);
  adb('shell','svc','wifi','disable');adb('shell','svc','data','disable');
  adb('shell','am','start','-n','cat.moercat.market/.MainActivity');await connect();
  let state=await native('getState');
  let card=await evaluate(`document.querySelector('.app-card[data-app="noname"]').innerText`);
  const release=state.catalog.apps.find(a=>a.id==='noname').releases[0];
  assert.equal(release.versionCode,baseline?1110801:1110802);
  assert.match(card,baseline?/1269\.0 MB/:/87\.5 MB/);
  const report={baseline,offline:{version:release.version,bytes:release.size,card}};
  console.log(baseline?'REPRODUCED: existing cache hides bundled new release while offline.':'PASS: offline upgrade shows bundled new release immediately.',release.size);
  if(!baseline){
    adb('shell','svc','wifi','enable');adb('shell','svc','data','enable');
    let response;
    if(fixtureDefault){
      for(let i=0;i<12;i++){try{response=await native('sync');break;}catch(e){if(i===11)throw e;await delay(400);}}
      assert.equal(response.catalog.apps.find(a=>a.id==='noname').releases[0].versionCode,1110802,'Stale official server cannot roll back bundled catalog');
      report.staleServerBlocked=true;
      servedCatalog=JSON.parse(fs.readFileSync(path.join(root,'data/catalog.json'),'utf8'));
      servedCatalog.updatedAt=new Date(Date.now()+60000).toISOString();
      servedCatalog.apps.find(a=>a.id==='noname').summary='新版目录已经生效';
      await native('sync');
      for(let i=0;i<20;i++){if((await evaluate(`document.querySelector('.app-card[data-app="noname"]').innerText`)).includes('新版目录已经生效'))break;await delay(100);}
      assert.match(await evaluate(`document.querySelector('.app-card[data-app="noname"]').innerText`),/新版目录已经生效/);
      report.backgroundCatalogRerendered=true;
      await disconnect();
      adb('shell','svc','wifi','disable');adb('shell','svc','data','disable');
      adb('shell','am','force-stop','cat.moercat.market');adb('shell','am','start','-n','cat.moercat.market/.MainActivity');await connect();
      assert.match(await evaluate(`document.querySelector('.app-card[data-app="noname"]').innerText`),/新版目录已经生效/);
      report.newerCachePreserved=true;
      adb('shell','svc','wifi','enable');adb('shell','svc','data','enable');
      assert.ok(requests.some(r=>r.url.includes('?_moe_sync=')&&r.cacheControl.includes('no-cache')));
    }
    for(let i=0;i<20;i++){try{response=await native('setSource',{url:'http://10.0.2.2:8790/custom'});break;}catch(e){if(i===19)throw e;await delay(500);}}
    assert.equal(response.catalog.apps.find(a=>a.id==='noname').releases[0].versionCode,1110801,'Custom catalog remains independent');
    await disconnect();
    prefs('http://10.0.2.2:8790/custom',old);
    adb('shell','am','start','-n','cat.moercat.market/.MainActivity');await connect();
    for(let i=0;i<20;i++){try{response=await native('sync');break;}catch(e){if(i===19)throw e;await delay(500);}}
    assert.equal(response.catalog.apps.find(a=>a.id==='noname').releases[0].versionCode,1110801);
    report.customSourcePreserved=true;
    await disconnect();
    prefs(defaultSource,old);
    report.requests=requests;
  }
  fs.writeFileSync(path.join(root,`artifacts/catalog-upgrade-${baseline?'baseline':fixtureDefault?'stale-server':'fixed'}.json`),JSON.stringify(report,null,2)+'\n');
})().catch(e=>{console.error(e);process.exitCode=1;}).finally(async()=>{await disconnect();server.closeAllConnections();server.close();adb('shell','svc','wifi','enable');adb('shell','svc','data','enable');});
