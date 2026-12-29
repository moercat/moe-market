"use strict";
(() => {
  // A game owns its rules and save format. The host only controls time and audio.
  const raf = window.requestAnimationFrame.bind(window);
  const caf = window.cancelAnimationFrame.bind(window);
  const jobs = new Map(), audio = new Set(), hostSuspended = new Set();
  const timeout = window.setTimeout.bind(window), cancelTimeout = window.clearTimeout.bind(window);
  const timers = new Map();
  let timerSequence = 0;
  let sequence = 0, paused = false, pausedAt = 0, suspendedTime = 0;
  function schedule(id, job) {
    job.handle = raf(timestamp => {
      job.handle = 0;
      if (paused) return;
      jobs.delete(id);
      job.callback(timestamp - suspendedTime);
    });
  }
  window.requestAnimationFrame = callback => {
    const id = ++sequence, job = {callback, handle: 0};
    jobs.set(id, job);
    if (!paused) schedule(id, job);
    return id;
  };
  window.cancelAnimationFrame = id => {
    const job = jobs.get(id);
    if (job?.handle) caf(job.handle);
    jobs.delete(id);
  };
  function scheduleTimer(id, job) {
    job.due = performance.now() + job.remaining;
    job.handle = timeout(() => {
      job.handle = 0;
      if (paused) return;
      if (job.repeat) {job.remaining=job.repeat;scheduleTimer(id,job);} else timers.delete(id);
      job.callback(...job.args);
    },job.remaining);
  }
  function makeTimer(callback, delay, args, repeat) {
    if(typeof callback!=='function')throw new TypeError('Game timers require a function callback');
    const id=++timerSequence,ms=Math.max(0,Number(delay)||0),job={callback,args,remaining:ms,repeat:repeat?Math.max(1,ms):0,handle:0,due:0};
    timers.set(id,job);if(!paused)scheduleTimer(id,job);return id;
  }
  window.setTimeout=(callback,delay,...args)=>makeTimer(callback,delay,args,false);
  window.setInterval=(callback,delay,...args)=>makeTimer(callback,delay,args,true);
  window.clearTimeout=window.clearInterval=id=>{const job=timers.get(id);if(job?.handle)cancelTimeout(job.handle);timers.delete(id);};
  for (const key of ['AudioContext', 'webkitAudioContext']) {
    const Original = window[key];
    if (!Original) continue;
    window[key] = class extends Original {
      constructor(...args) {
        super(...args);audio.add(this);
        const silence = () => {if(paused&&this.state==='running'){hostSuspended.add(this);this.suspend().catch(()=>{});}};
        this.addEventListener('statechange',silence);silence();
      }
    };
  }
  const reasons = new Set();
  function setPaused(value, reason = 'host') {
    if (value) reasons.add(reason); else reasons.delete(reason);
    const next = reasons.size > 0;
    if (paused === next) return;
    paused = next;
    if (paused) {
      pausedAt = performance.now();
      for (const job of jobs.values()) {if (job.handle) caf(job.handle);job.handle = 0;}
      for (const job of timers.values()) {if(job.handle){job.remaining=Math.max(0,job.due-performance.now());cancelTimeout(job.handle);job.handle=0;}}
      for (const context of audio) if (context.state === 'running') {hostSuspended.add(context);context.suspend().catch(() => {});}
      // Existing game exports (e.g. Town Mayor) save their own data on pagehide.
      window.dispatchEvent(new Event('pagehide'));
    } else {
      suspendedTime += performance.now() - pausedAt;
      for (const [id, job] of jobs) schedule(id, job);
      for (const [id, job] of timers) scheduleTimer(id, job);
      for (const context of hostSuspended) if (context.state === 'suspended') context.resume().catch(() => {});
      hostSuspended.clear();
    }
    window.dispatchEvent(new CustomEvent('moe-game-lifecycle', {detail:{paused}}));
  }
  window.MoeGameHost = Object.freeze({setPaused, get paused() {return paused;}});
  document.addEventListener('visibilitychange', () => setPaused(document.hidden, 'visibility'));
  window.addEventListener('message', event => {
    if (event.source !== window.parent || event.origin !== location.origin) return;
    if (event.data?.type === 'moe-game-pause') setPaused(!!event.data.paused);
  });
  window.addEventListener('load', () => {
    if (window.parent !== window) window.parent.postMessage({type:'moe-game-ready'}, location.origin);
  });
})();
