const assert = require('node:assert/strict');
const { execFileSync } = require('node:child_process');
const fs = require('node:fs');
const http = require('node:http');
const path = require('node:path');
const root = path.resolve(__dirname, '..');
const adbPath = path.join(process.env.ANDROID_HOME || path.join(process.env.HOME, 'Library/Android/sdk'), 'platform-tools/adb');
const device = process.env.MOE_EMULATOR || 'emulator-5554';
const adb = (...args) => execFileSync(adbPath, ['-s', device, ...args], { encoding: 'utf8' }).trim();
const delay = ms => new Promise(resolve => setTimeout(resolve, ms));
const baseline = process.argv.includes('--baseline');
const catalog = JSON.parse(fs.readFileSync(path.join(root, 'data/catalog.json'), 'utf8'));
for (const app of catalog.apps) for (const release of app.releases) release.downloadUrl = `/packages/${release.id}.apk`;
let markSlow;
const slowStarted = new Promise(resolve => { markSlow = resolve; });
const server = http.createServer((req, res) => {
  if (new URL(req.url, 'http://localhost').pathname.endsWith('/catalog.json')) {
    const send = () => { res.writeHead(200, { 'Content-Type': 'application/json' }); res.end(JSON.stringify(catalog)); };
    if (req.url.startsWith('/slow/')) { markSlow(); setTimeout(send, 16000); } else send();
    return;
  }
  if (req.url.startsWith('/packages/')) {
    const file = path.join(root, 'data/packages', path.basename(req.url));
    const size = fs.statSync(file).size;
    const match = req.headers.range?.match(/^bytes=(\d+)-/);
    const start = match ? Number(match[1]) : 0;
    res.writeHead(start ? 206 : 200, { 'Content-Type': 'application/vnd.android.package-archive', 'Content-Length': size - start, 'Accept-Ranges': 'bytes', ...(start ? { 'Content-Range': `bytes ${start}-${size - 1}/${size}` } : {}) });
    const input = fs.createReadStream(file, { start }); input.pipe(res); res.on('close', () => input.destroy());
    return;
  }
  res.writeHead(404); res.end();
});
let socket;
let sequence = 0;
const pending = new Map();
function protocol(method, params = {}) {
  return new Promise((resolve, reject) => {
    const id = ++sequence;
    pending.set(id, { resolve, reject });
    socket.send(JSON.stringify({ id, method, params }));
  });
}
async function evaluate(expression) {
  const result = await protocol('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true });
  if (result.exceptionDetails) throw Error(result.exceptionDetails.exception?.description || result.exceptionDetails.text);
  return result.result.value;
}
const native = (method, args = {}) => evaluate(`testNative(${JSON.stringify(method)},${JSON.stringify(args)})`);
async function connect() {
  for (let attempt = 0; attempt < 40; attempt++) {
    try {
      const pid = adb('shell', 'pidof', 'cat.moercat.market');
      adb('forward', 'tcp:9223', `localabstract:webview_devtools_remote_${pid}`);
      const tabs = await (await fetch('http://127.0.0.1:9223/json/list')).json();
      if (!tabs[0]) throw Error('Waiting for WebView');
      socket = new WebSocket(tabs[0].webSocketDebuggerUrl);
      await new Promise((resolve, reject) => { socket.onopen = resolve; socket.onerror = reject; });
      socket.onmessage = message => {
        const data = JSON.parse(message.data), job = pending.get(data.id);
        if (job) { pending.delete(data.id); data.error ? job.reject(Error(JSON.stringify(data.error))) : job.resolve(data.result); }
      };
      await evaluate(`(() => { const jobs=new Map();let seq=900000;const receive=Moe.receive;Moe.receive=message=>{const job=jobs.get(message.id);if(job){jobs.delete(message.id);message.error?job.reject(Error(message.error)):job.resolve(message.result);}else receive(message);};window.testNative=(method,args={})=>new Promise((resolve,reject)=>{const id=++seq;jobs.set(id,{resolve,reject});MoeNative.request(JSON.stringify({id,method,args}));});return true; })()`);
      return;
    } catch (error) { socket?.close(); if (attempt === 39) throw error; await delay(300); }
  }
}

(async () => {
  assert.match(device, /^emulator-/);
  assert.equal(adb('shell', 'getprop', 'ro.kernel.qemu'), '1');
  await new Promise(resolve => server.listen(8790, '127.0.0.1', resolve));
  adb('shell', 'am', 'force-stop', 'cat.moercat.market');
  adb('shell', 'am', 'start', '-n', 'cat.moercat.market/.MainActivity');
  await connect();
  let state = await native('setSource', { url: 'http://10.0.2.2:8790' });
  for (const download of state.downloads.filter(d => d.appId === 'noname')) await native('delete', { downloadId: download.downloadId });
  await evaluate(`Moe.event();location.hash='discover';true`);
  await delay(300);
  await evaluate(`window.slowResult=null;testNative('setSource',{url:'http://10.0.2.2:8790/slow'}).then(()=>window.slowResult='ok',error=>window.slowResult=error.message);true`);
  await slowStarted;
  const started = Date.now();
  const ping = native('getState').then(() => Date.now() - started);
  const app = state.catalog.apps.find(app => app.id === 'noname');
  const release = app.releases[0];
  if (state.installed[release.packageName]?.versionCode >= release.versionCode) {
    // Preserve the emulator's installed game and saves; its normal button correctly opens the app.
    await native('download', { appId: app.id, releaseId: release.id });
    await evaluate(`Moe.event();location.hash='downloads';true`);
  } else {
    await evaluate(`document.querySelector('[data-action="download"][data-app="noname"]').click();true`);
  }
  if (baseline) {
    await delay(12500);
    const toast = await evaluate(`document.querySelector('#toast').textContent`);
    assert.match(toast, /连接超时/);
    const blockedFor = await ping;
    assert.ok(blockedFor >= 12000);
    console.log(`REPRODUCED: clicking Noname while source sync is slow shows "${toast}"; native state blocked for ${blockedFor} ms.`);
  } else {
    const blockedFor = await Promise.race([ping, delay(3000).then(() => { throw Error('getState blocked behind source sync'); })]);
    for (let attempt = 0; attempt < 20 && await evaluate('location.hash') !== '#downloads'; attempt++) await delay(100);
    assert.equal(await evaluate('location.hash'), '#downloads');
    state = await native('getState');
    let record = state.downloads.find(d => d.appId === 'noname');
    assert.ok(record, 'Noname download was queued before source sync finished');
    assert.equal(await evaluate('window.slowResult'), null);
    console.log(`PASS: Noname queued during slow sync; native response ${blockedFor} ms.`);
    let sawVerifying = false;
    for (let attempt = 0; attempt < 180; attempt++) {
      const begin = Date.now();
      state = await native('getState');
      assert.ok(Date.now() - begin < 3000, 'Download progress remains responsive during APK verification');
      record = state.downloads.find(d => d.appId === 'noname');
      if (record.status === 'failed') throw Error(record.error);
      if (record.status === 'verifying') sawVerifying = true;
      if (record.status === 'ready') break;
      await delay(400);
    }
    assert.equal(record.status, 'ready');
    assert.equal(record.bytes, record.size);
    for (let attempt = 0; attempt < 50 && await evaluate('window.slowResult') === null; attempt++) await delay(400);
    assert.equal(await evaluate('window.slowResult'), 'ok');
    assert.doesNotMatch(await evaluate(`document.querySelector('#toast').textContent`), /连接超时/);
    fs.writeFileSync(path.join(root, 'artifacts/download-concurrency-result.json'), JSON.stringify({ passed: true, responseMs: blockedFor, sawVerifying, bytes: record.bytes, sha256: record.sha256 }, null, 2));
    console.log(`PASS: actual Noname APK (${record.bytes} bytes) downloaded and verified; verification state observed: ${sawVerifying}.`);
  }
})().catch(error => { console.error(error); process.exitCode = 1; }).finally(() => {
  socket?.close(); server.closeAllConnections(); server.close();
});
