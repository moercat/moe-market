const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const {execFileSync}=require('node:child_process');
const root=path.resolve(__dirname,'..');
const adbPath=path.join(process.env.HOME,'Library/Android/sdk/platform-tools/adb');
const adb=(...args)=>execFileSync(adbPath,['-s','emulator-5554',...args],{encoding:'utf8'}).trim();
const delay=ms=>new Promise(r=>setTimeout(r,ms));
let socket,seq=0;const pending=new Map();
function protocol(method,params={}){return new Promise((resolve,reject)=>{const id=++seq;pending.set(id,{resolve,reject});socket.send(JSON.stringify({id,method,params}));});}
async function evaluate(expression){const r=await protocol('Runtime.evaluate',{expression,awaitPromise:true,returnByValue:true});if(r.exceptionDetails)throw Error(r.exceptionDetails.exception?.description||r.exceptionDetails.text);return r.result.value;}
const native=(method,args={})=>evaluate(`testNative(${JSON.stringify(method)},${JSON.stringify(args)})`);
(async()=>{
  assert.equal(adb('shell','getprop','ro.kernel.qemu'),'1');
  adb('shell','am','force-stop','cat.moercat.market');
  adb('shell','am','start','-n','cat.moercat.market/.MainActivity');
  let tab;
  for(let i=0;i<30;i++){
    try{
      const pid=adb('shell','pidof','cat.moercat.market');adb('forward','tcp:9223',`localabstract:webview_devtools_remote_${pid}`);
      const tabs=await(await fetch('http://127.0.0.1:9223/json/list')).json();if(!tabs[0])throw Error('waiting');tab=tabs[0];break;
    }catch(e){if(i===29)throw e;await delay(400);}
  }
  socket=new WebSocket(tab.webSocketDebuggerUrl);await new Promise((r,j)=>{socket.onopen=r;socket.onerror=j;});
  socket.onmessage=e=>{const r=JSON.parse(e.data),p=pending.get(r.id);if(p){pending.delete(r.id);r.error?p.reject(Error(JSON.stringify(r.error))):p.resolve(r.result);}};
  for(let i=0;i<50;i++){if(await evaluate(`Boolean(window.Moe && window.MoeNative)`))break;if(i===49)throw Error('WebView UI did not initialize');await delay(200);}
  await evaluate(`(()=>{let n=900000;const jobs=new Map(),previous=Moe.receive;Moe.receive=m=>{const p=jobs.get(m.id);if(p){jobs.delete(m.id);m.error?p.reject(Error(m.error)):p.resolve(m.result);}else previous(m);};window.testNative=(method,args={})=>new Promise((resolve,reject)=>{const id=++n;jobs.set(id,{resolve,reject});MoeNative.request(JSON.stringify({id,method,args}));});return true;})()`);
  let state=await native('getState');
  const baseline=process.argv.includes('--baseline');
  const catalog=JSON.parse(fs.readFileSync(path.join(root,'data/catalog.json'),'utf8'));
  const app=catalog.apps.find(a=>a.id==='legado');const release=app.releases[0];
  let slow=false;
  const server=require('node:http').createServer((req,res)=>{
    const pathname=new URL(req.url,'http://localhost').pathname;
    if(pathname==='/catalog.json'){
      const fixture=structuredClone(catalog);fixture.apps.find(a=>a.id==='legado').releases[0].downloadUrl=slow?'http://10.0.2.2:8792/slow.apk':'http://10.0.2.2:8792/missing.apk';
      res.writeHead(200,{'Content-Type':'application/json'});res.end(JSON.stringify(fixture));
    }else if(pathname==='/slow.apk'){
      res.writeHead(200,{'Content-Type':'application/vnd.android.package-archive','Content-Length':release.size});res.write(Buffer.alloc(1024));
    }else{res.writeHead(404);res.end();}
  });
  await new Promise(r=>server.listen(8792,'127.0.0.1',r));
  async function clearTestDownloads(){for(const d of (await native('getState')).downloads.filter(d=>d.appId==='legado'))await native('delete',{downloadId:d.downloadId});}
  const report={baseline};
  try{
    await clearTestDownloads();
    await native('setSource',{url:'http://10.0.2.2:8792'});
    let old=await native('download',{appId:'legado',releaseId:release.id});
    for(let i=0;i<100;i++){
      old=(await native('getState')).downloads.find(d=>d.appId==='legado');if(old.status==='failed')break;await delay(200);
    }
    assert.equal(old.status,'failed');
    await native('setSource',{url:'https://124.220.71.133/moe-market'});
    let replacement=await native('retry',{downloadId:old.downloadId});
    assert.equal(replacement.url,baseline?'http://10.0.2.2:8792/missing.apk':'https://124.220.71.133/moe-market/packages/'+release.id+'.apk');
    assert.equal(replacement.sha256,old.sha256);
    console.log(baseline?'REPRODUCED: retry after switching source still uses the old failing URL.':'PASS: failed task retry uses the selected Tencent URL.');
    report.retryUrl=replacement.url;
    await clearTestDownloads();
    if(!baseline){
      slow=true;
      await native('setSource',{url:'http://10.0.2.2:8792'});
      old=await native('download',{appId:'legado',releaseId:release.id});
      await native('setSource',{url:'https://124.220.71.133/moe-market'});
      await evaluate(`Moe.event();location.hash='downloads';true`);
      for(let i=0;i<20;i++){if(await evaluate(`Boolean(document.querySelector('[data-action="switch-download-source"]'))`))break;await delay(100);}
      assert.ok(await evaluate(`Boolean(document.querySelector('[data-action="switch-download-source"]'))`));
      await evaluate(`document.querySelector('[data-action="switch-download-source"]').click();true`);
      for(let i=0;i<40;i++){
        replacement=(await native('getState')).downloads.find(d=>d.appId==='legado');
        if(replacement&&replacement.downloadId!==old.downloadId)break;
        await delay(100);
      }
      assert.notEqual(replacement.downloadId,old.downloadId);
      assert.equal(replacement.url,'https://124.220.71.133/moe-market/packages/'+release.id+'.apk');
      assert.equal(replacement.sha256,old.sha256);report.activeTaskSwitchUrl=replacement.url;
      console.log('PASS: active task exposes the source-switch button and restarts from Tencent.');
    }
  }finally{
    await clearTestDownloads();await native('setSource',{url:'https://124.220.71.133/moe-market'});server.closeAllConnections();server.close();
  }
  fs.writeFileSync(path.join(root,'artifacts/source-switch-'+(baseline?'baseline':'fixed')+'.json'),JSON.stringify(report,null,2)+'\n');
  if(!baseline){
    const started=Date.now();let record;
    do{
      state=await native('getState');record=state.downloads.find(d=>d.appId==='noname');
      if(!record)break;if(record.status==='failed')throw Error(record.error);if(record.status==='ready')break;await delay(1000);
    }while(Date.now()-started<600000);
    if(record){
      assert.equal(record.status,'ready');assert.equal(record.bytes,91747336);
      report.publicNonameDownload={passed:true,bytes:record.bytes,url:record.url,sha256:record.sha256};
      fs.writeFileSync(path.join(root,'artifacts/publish-1.0.9-tencent-download.json'),JSON.stringify(report,null,2)+'\n');
      console.log('PASS: public Tencent Noname APK completed and passed native verification.',record.bytes);
    }
  }
})().catch(e=>{console.error(e);process.exitCode=1;}).finally(()=>{socket?.close();});
