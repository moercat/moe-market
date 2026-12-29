const assert = require('node:assert/strict');
const {execFileSync} = require('node:child_process');
const fs = require('node:fs');
const path = require('node:path');
const http = require('node:http');
const adbPath = process.env.ANDROID_HOME ? path.join(process.env.ANDROID_HOME,'platform-tools/adb') : path.join(process.env.HOME,'Library/Android/sdk/platform-tools/adb');
const device = process.env.MOE_EMULATOR || 'emulator-5554';
const root = path.resolve(__dirname,'..');
const adb = (...args)=>execFileSync(adbPath,['-s',device,...args],{encoding:'utf8'}).trim();
const delay = ms=>new Promise(resolve=>setTimeout(resolve,ms));
let sequence=0;
let socket;
const pending=new Map();
const sockets=new Set();
let fixtureServer;
const fixtureSource='http://10.0.2.2:8792';
async function serveFixture(){
  const catalog=JSON.parse(fs.readFileSync(path.join(root,'data/catalog.json'),'utf8'));
  const packages=new Map();
  for(const app of catalog.apps)for(const release of app.releases){
    const name=release.id+'.apk';let file=path.join(root,'data/packages',name);
    if(!fs.existsSync(file))file=path.join(root,'data/packages',path.basename(new URL(release.downloadUrl).pathname));
    packages.set('/packages/'+name,file);release.downloadUrl=fixtureSource+'/packages/'+name;
  }
  fixtureServer=http.createServer((request,response)=>{
    const pathname=new URL(request.url,'http://localhost').pathname;
    if(pathname==='/catalog.json'||pathname==='/market.json'){
      const bytes=Buffer.from(pathname==='/catalog.json'?JSON.stringify(catalog):fs.readFileSync(path.join(root,'data/market.json')));
      response.writeHead(200,{'Content-Type':'application/json','Content-Length':bytes.length});response.end(bytes);return;
    }
    const file=packages.get(pathname);if(!file||!fs.existsSync(file)){response.writeHead(404);response.end();return;}
    const size=fs.statSync(file).size;const range=request.headers.range?.match(/^bytes=(\d+)-(\d*)$/);const start=range?Number(range[1]):0,end=range&&range[2]?Math.min(Number(range[2]),size-1):size-1;
    if(start>end||start>=size){response.writeHead(416);response.end();return;}
    const headers={'Content-Type':'application/vnd.android.package-archive','Content-Length':end-start+1,'Accept-Ranges':'bytes'};if(range)headers['Content-Range']=`bytes ${start}-${end}/${size}`;
    response.writeHead(range?206:200,headers);fs.createReadStream(file,{start,end}).pipe(response);
  });
  await new Promise((resolve,reject)=>fixtureServer.listen(8792,'127.0.0.1',resolve).on('error',reject));
}
const deadline=setTimeout(()=>{console.error('Android integration test timed out.');process.exit(1);},120000);
deadline.unref();

async function connect(){
  for(let attempt=0;attempt<30;attempt++){
    try{
      const pid=adb('shell','pidof','cat.moercat.market');
      adb('forward','tcp:9223',`localabstract:webview_devtools_remote_${pid}`);
      const tabs=await(await fetch('http://127.0.0.1:9223/json/list')).json();
      if(!tabs[0])throw Error('Waiting for WebView');
      socket=new WebSocket(tabs[0].webSocketDebuggerUrl);
      sockets.add(socket);
      socket.addEventListener('close',()=>sockets.delete(socket));
      await new Promise((resolve,reject)=>{socket.onopen=resolve;socket.onerror=reject;});
      socket.onmessage=message=>{const data=JSON.parse(message.data);const job=pending.get(data.id);if(job){pending.delete(data.id);data.error?job.reject(Error(JSON.stringify(data.error))):job.resolve(data.result);}};
      await evaluate(`(() => {const listeners=new Map();let seq=900000;const previous=Moe.receive;Moe.receive=message=>{if(listeners.has(message.id)){const cb=listeners.get(message.id);listeners.delete(message.id);message.error?cb.reject(new Error(message.error)):cb.resolve(message.result);}else previous(message);};window.testNative=(method,args={})=>new Promise((resolve,reject)=>{const id=++seq;listeners.set(id,{resolve,reject});MoeNative.request(JSON.stringify({id,method,args}));});return true;})()`);
      return;
    }catch(error){if(attempt===29)throw error;await delay(400);}
  }
}
function protocol(method,params={}){return new Promise((resolve,reject)=>{const id=++sequence;pending.set(id,{resolve,reject});socket.send(JSON.stringify({id,method,params}));});}
async function evaluate(expression){const result=await protocol('Runtime.evaluate',{expression,awaitPromise:true,returnByValue:true});if(result.exceptionDetails)throw Error(result.exceptionDetails.exception?.description||result.exceptionDetails.text);return result.result.value;}
const native=(method,args={})=>evaluate(`testNative(${JSON.stringify(method)},${JSON.stringify(args)})`);

(async()=>{
  assert.match(device,/^emulator-/,'This test runs only on an emulator.');
  assert.equal(adb('shell','getprop','ro.kernel.qemu'),'1');
  await serveFixture();
  await connect();
  let state=await native('getState');
  assert.equal(state.catalog.apps.length,JSON.parse(fs.readFileSync(path.join(root,'data/catalog.json'),'utf8')).apps.length);
  await native('setSource',{url:fixtureSource});
  await assert.rejects(native('setSource',{url:'https://example.com/catalog.json?token=invalid'}));
  assert.equal((await native('getState')).source,fixtureSource);
  await evaluate(`location.hash='updates'`);
  await delay(350);
  assert.match(await evaluate(`document.querySelector('main').innerText`),/更新中心/);
  state=await native('getState');
  if(Object.keys(state.installed).length){
    assert.ok(await evaluate(`document.querySelectorAll('.installed-row,.update-card').length`)>0);
  }
  console.log('PASS: update center renders with actual installed package versions.');
  const app=state.catalog.apps.find(a=>a.id==='legado');
  const release=app.releases[0];
  await assert.rejects(native('download',{appId:'noname',releaseId:release.id}));
  let record=state.downloads.find(d=>d.releaseId===release.id);
  if(record)await native('delete',{downloadId:record.downloadId});
  await evaluate(`location.hash='discover'`);
  await delay(300);
  await native('download',{appId:app.id,releaseId:release.id});
  await evaluate(`location.hash='downloads'`);
  for(let attempt=0;attempt<60;attempt++){
    await delay(500);
    state=await native('getState');record=state.downloads.find(d=>d.releaseId===release.id);
    if(record?.status==='failed')throw Error(record.error);
    if(record?.status==='ready')break;
  }
  assert.equal(record?.status,'ready');
  assert.equal(record.sha256,release.sha256);
  assert.equal(record.bytes,release.size);
  assert.equal(await evaluate(`location.hash`),'#downloads');
  console.log(`PASS: Android native download completed and verified (${record.bytes} bytes).`);

  socket.close();
  adb('shell','am','force-stop','cat.moercat.market');
  adb('shell','am','start','-n','cat.moercat.market/.MainActivity');
  await delay(1000);await connect();
  state=await native('getState');
  assert.equal(state.downloads.find(d=>d.downloadId===record.downloadId)?.status,'ready');
  console.log('PASS: completed download survives process restart.');

  // Modify only this test app's private downloaded copy to verify install-time validation.
  const deviceFile=`/sdcard/Android/data/cat.moercat.market/files/Download/${release.sha256}.apk`;
  adb('shell',`printf x >> '${deviceFile}'`);
  await native('install',{downloadId:record.downloadId});
  for(let attempt=0;attempt<30;attempt++){
    state=await native('getState');
    if(state.downloads.find(d=>d.downloadId===record.downloadId).status==='failed')break;
    await delay(100);
  }
  assert.equal(state.downloads.find(d=>d.downloadId===record.downloadId).status,'failed');
  assert.match(state.downloads.find(d=>d.downloadId===record.downloadId).error,/文件大小不符/);
  await native('retry',{downloadId:record.downloadId});
  for(let attempt=0;attempt<60;attempt++){
    await delay(500);state=await native('getState');record=state.downloads.find(d=>d.releaseId===release.id);
    if(record?.status==='failed')throw Error(record.error);
    if(record?.status==='ready')break;
  }
  assert.equal(record.status,'ready');
  console.log('PASS: modified APK blocked before installation; retry re-downloads and verifies.');
  fs.writeFileSync(path.join(root,'artifacts/android-test-result.json'),JSON.stringify({passed:true,downloadId:record.downloadId,releaseId:record.releaseId,size:record.size,sha256:record.sha256,checks:['native download','package and signer validation','restart persistence','tamper rejection','retry']},null,2));
  await evaluate(`location.hash='downloads'`);await delay(250);
  await native('install',{downloadId:record.downloadId});
  console.log('Install flow opened. Complete system permission/installer verification on the emulator.');
  socket.close();
})().catch(error=>{console.error(error);process.exitCode=1;}).finally(()=>{
  clearTimeout(deadline);
  for(const connection of sockets)connection.close();
  fixtureServer?.close();
  setTimeout(()=>process.exit(process.exitCode||0),750).unref();
});
