// Only loaded by the hosted analytics build. Nothing is queued before consent.
(() => {
  'use strict';
  if (!/^https?:$/.test(location.protocol) || window.atlasStats) return;
  const key = 'atlas.stats.v1', lifetime = 90 * 86400000;
  const el = id => document.getElementById(id);
  const home = el('home'), city = el('city'), wait = el('wait');
  if (!home || !city || !wait) return;
  const restricted = () => navigator.globalPrivacyControl === true ||
    [navigator.doNotTrack, window.doNotTrack, navigator.msDoNotTrack].some(v => v === '1' || v === 'yes');
  const random = () => Array.from(crypto.getRandomValues(new Uint8Array(16)),
    byte => byte.toString(16).padStart(2, '0')).join('');
  const disabled = {blocked:true};
  function read() {
    try {
      if (restricted() || !window.crypto?.getRandomValues || !window.fetch) {
        localStorage.removeItem(key);
        return disabled;
      }
      const raw = localStorage.getItem(key);
      if (!raw) return null;
      const pref = JSON.parse(raw), now = Date.now();
      if (pref && Number.isSafeInteger(pref.until) && pref.until > now && pref.until <= now + lifetime &&
          (pref.id === null || (typeof pref.id === 'string' && /^[0-9a-f]{32}$/.test(pref.id)))) return pref;
      localStorage.removeItem(key);
      return null;
    } catch { return disabled; }
  }

  // Reserve space for both the map and direct links to embedded pages.
  const style = document.createElement('style');
  style.textContent = `
    #viewer{height:calc(100% - var(--atlas-foot,0px))}
    #listing{max-height:calc(100% - var(--hd) - var(--atlas-foot,0px) - 36px)}
    @media(max-width:385px){.mapTools{bottom:calc(86px + env(safe-area-inset-bottom))}}
    #atlasPrivacy{font:inherit;line-height:1.65;white-space:nowrap;color:#255b51;text-decoration:underline;text-underline-offset:2px}
    #atlasConsent{position:absolute;inset:auto 0 0;z-index:4;max-height:50vh;overflow:auto;background:#fff;
      padding:12px 18px calc(12px + env(safe-area-inset-bottom));border-top:1px solid #d8e3df;
      color:#334842;font-size:13px;line-height:1.55;box-shadow:0 -4px 16px #162f2409}
    #atlasConsent>div{max-width:950px;margin:auto;display:flex;align-items:center;gap:24px}
    #atlasConsent strong{font-size:14px;color:#173d35}
    #atlasConsent .info{flex:1}
    #atlasConsent #atlasLater{float:right;min-height:24px;color:#435c56;background:none;padding:0 4px;font-weight:400}
    #atlasConsent .choices{display:flex;gap:10px;flex-shrink:0}
    #atlasConsent button{font-size:13px;border-radius:8px;background:#f0f5f3;color:#174d40;
      padding:8px 14px;min-height:36px;white-space:nowrap;font-weight:600}
    #atlasConsent #atlasAgree{background:#185548;color:white}
    #atlasConsent summary{cursor:pointer;color:#1e5b4f;font-size:12px}
    #atlasConsent details{margin-top:3px}
    @media(max-width:720px){
      #atlasConsent{font-size:12px;padding:9px 14px calc(9px + env(safe-area-inset-bottom))}
      #atlasConsent>div{display:block}
      #atlasConsent .choices{justify-content:end;margin-top:6px}
      #atlasConsent button{flex:1;padding:6px 12px}
    }
    @media(max-height:480px){
      #atlasConsent{font-size:12px;padding:6px 10px;line-height:1.4}
      #atlasConsent>div{display:flex;gap:12px}
      #atlasConsent .choices{margin:0;display:grid;gap:4px}
      #atlasConsent button{padding:4px 10px;min-height:32px}
    }`;
  document.head.append(style);
  const settings = document.createElement('button');
  settings.id = 'atlasPrivacy';
  settings.textContent = '统计设置';
  settings.setAttribute('aria-controls','atlasConsent');
  city.querySelector('.scale .project-notice').before(settings);
  const box = document.createElement('section');
  box.id = 'atlasConsent';
  box.hidden = true;
  box.setAttribute('aria-labelledby','atlasPrompt');
  box.innerHTML = `<div><div class="info"><button id="atlasLater" aria-label="收起，稍后可在地图的统计设置中修改">收起</button><strong id="atlasPrompt"></strong>
    <p id="atlasExplain"></p>
    <details><summary>数据说明</summary>统计只发往本站，用于了解哪些楼盘有查询需求。随机标识有效期最多 90 天，到期后再次使用时自动清除。你可以在地图底部的「统计设置」停止统计并清除本机标识。后台滚动展示近 90 天的数据，超期记录分批清理。撤回不会删除已提交的记录。</details>
    </div><div class="choices"><button id="atlasDecline"></button><button id="atlasAgree"></button></div></div>`;
  document.body.append(box);
  const agree = el('atlasAgree'), decline = el('atlasDecline');
  function resize() {
    const bottom = box.offsetHeight + 'px';
    if (city.style.bottom === bottom) return;
    city.style.bottom = bottom;
    document.documentElement.style.setProperty('--atlas-foot',bottom);
    if (!home.hidden) window.dispatchEvent(new Event('resize'));
  }
  let optedOut = false;
  function show(pref) {
    const locked = pref?.blocked;
    el('atlasPrompt').textContent = locked ? '使用统计已关闭' :
      pref?.id ? '已同意使用统计' : '是否参与使用统计？';
    el('atlasExplain').textContent = locked ? '浏览器隐私设置或本地存储限制已阻止统计，你仍可正常使用沙盘。' :
      '为改进日照查询，本站用随机浏览器标识统计访问、楼盘编号和查询次数，不记录房号。标识有效期 90 天，可随时撤回。';
    decline.textContent = locked ? '知道了' : pref?.id ? '停止统计并清除标识' : '不同意';
    agree.hidden = !!locked;
    agree.textContent = pref?.id ? '保持开启' : '同意统计';
    box.querySelector('details').open = false;
    box.hidden = false;
    settings.setAttribute('aria-expanded','true');
    resize();
  }
  function close() {
    box.hidden = true;
    settings.setAttribute('aria-expanded','false');
    resize();
  }
  if ('ResizeObserver' in window) new ResizeObserver(resize).observe(box);
  else {
    window.addEventListener('resize',resize);
    box.querySelector('details').addEventListener('toggle',resize);
  }

  // Only opaque random values, an allowlisted event type and a project ID leave the page.
  let page, visitor, day, pending, active;
  const visited = new Set();
  function permitted() {
    return !optedOut && !document.hidden && !document.prerendering && read()?.id;
  }
  function post(type,site='') {
    try {
      const event = random();
      fetch('/api/atlas-event',{
        method:'POST', mode:'same-origin', credentials:'same-origin', referrerPolicy:'no-referrer',
        redirect:'error', cache:'no-store', keepalive:true, headers:{'Content-Type':'application/json'},
        body:JSON.stringify({v:1,type,visitor,page,event,site})
      }).catch(()=>{});
    } catch { /* Analytics must never interrupt the map. */ }
  }
  function record(site='', query=false) {
    if (!wait.hidden) return;
    const id = permitted();
    if (!id) return;
    if (id !== visitor) {
      try { page = random(); } catch { return; }
      visitor = id;
      visited.clear();
      post('open');
    }
    if (!site || !/^[a-z0-9-]{1,40}$/.test(site)) return;
    const today = Math.floor((Date.now()+8*3600000)/86400000);
    if (today !== day) { day = today; visited.clear(); }
    if (!visited.has(site)) {
      visited.add(site);
      post('site',site);
    }
    if (query) post('query',site);
  }
  function refresh() {
    if (active && active.doc !== el('viewer')?.contentDocument) active = null;
    if (wait.hidden) {
      record();
      active?.ready();
    }
  }
  function reset() {
    pending = visitor = page = null;
    visited.clear();
  }
  function choose(yes) {
    if (!yes) { optedOut = true; reset(); }
    try {
      if (!yes) localStorage.removeItem(key);
      if (read()?.blocked) return close();
      if (!yes || !read()?.id) localStorage.setItem(key,JSON.stringify({id:yes ? random() : null,until:Date.now()+lifetime}));
      if (yes && !read()?.id) throw Error();
      optedOut = !yes;
      close();
      if (yes) refresh();
    } catch {
      optedOut = true;
      if (yes) show(disabled);
      else close();
    }
  }
  agree.onclick = event => { if (event.isTrusted) choose(true); };
  decline.onclick = () => read()?.blocked ? close() : choose(false);
  el('atlasLater').onclick = close;
  settings.onclick = () => box.hidden ? show(read()) : close();
  window.addEventListener('storage',event => {
    if (event.key !== key && event.key !== null) return;
    const pref = read();
    optedOut = !pref?.id;
    if (visitor !== pref?.id) reset();
    close();
    if (pref?.id) refresh();
  });
  document.addEventListener('visibilitychange',refresh);
  window.addEventListener('pageshow',refresh);
  new MutationObserver(refresh).observe(wait,{attributeFilter:['hidden']});

  // Require a trusted gesture and an actual calculation with changed inputs.
  // The comparison stays in memory inside this frame. No unit, floor or date is sent.
  function observeQueries(doc, id, duration) {
    const byId = key => doc.getElementById(key);
    const state = () => JSON.stringify([
      ...['building','floor','sampleV9','date','eaves'].map(k=>byId(k)?.value),
      ...['context','south','relief'].map(k=>byId(k)?.checked),
      Array.from(byId('units').children).findIndex(b=>b.classList.contains('active'))
    ]);
    let last = state(), trusted = false, next = 0;
    function arm(e) {
      if (!e.isTrusted || !e.target.closest?.(e.type === 'pointerup' ? '#map' : e.type === 'change'
        ? '#building,#floor,#sampleV9,#date,#eaves,#context,#south,#relief'
        : '#units button,#seasons button,#prev,#next,#today,#labels .blabel,.floorRow,#eaveTip button')) return;
      trusted = true;
      setTimeout(()=>{ trusted = false; },0);
    }
    for (const name of ['pointerup','click','change']) doc.addEventListener(name,arm,true);
    new MutationObserver(()=>{
      const current = state(), changed = last !== current;
      last = current;
      if (trusted && changed && active?.doc === doc && performance.now() >= next) {
        next = performance.now()+450;
        record(id,true);
      }
      trusted = false;
    }).observe(duration,{childList:true});
  }
  const handled = new WeakSet();
  function attach(win,mode,id) {
    const doc = win.document;
    if (!doc || handled.has(doc)) return;
    handled.add(doc);
    active = null;
    const link = pending;
    pending = null;
    if (mode === 'quick') {
      // Observe only the result being rendered, never the selected point, home or form values.
      const duration = doc.getElementById('duration'), result = doc.getElementById('result');
      doc.getElementById('simulate')?.addEventListener('click', e => {
        if (!e.isTrusted || !duration || !result || !permitted()) return;
        const calculated = new MutationObserver(() => {
          calculated.disconnect();
          if (el('viewer')?.contentDocument === doc && !result.hidden && doc.querySelector('#scene[data-view]'))
            record('quick',true);
        });
        calculated.observe(duration,{childList:true});
        // Validation failures never update the result. Ignore any later automatic refresh.
        setTimeout(()=>calculated.disconnect(),0);
      },true);
      return;
    }
    if (mode === 'winter') {
      doc.addEventListener('click',e=>{
        if (!e.isTrusted || !e.target.closest?.('tbody a[href*="building="]') || !permitted()) return;
        pending = {id:doc.getElementById('site').value,until:Date.now()+30000};
      },true);
      return;
    }
    if (mode !== 'site') return;
    const duration = doc.getElementById('duration'), loading = doc.getElementById('loading');
    if (!duration || !loading) return;
    let bound = false;
    function ready() {
      if (bound || active?.doc !== doc || loading.hidden !== true || !duration.querySelector('b') ||
          !wait.hidden || !permitted()) return;
      bound = true;
      const viaWinter = link?.id === id && link.until >= Date.now() && new URLSearchParams(win.location.search).has('unit');
      record(id,viaWinter);
      observeQueries(doc,id,duration);
    }
    active = {doc,ready};
    if (!loading.hidden) {
      const observer = new MutationObserver(()=>{
        if (loading.hidden) { observer.disconnect(); ready(); }
      });
      observer.observe(loading,{attributeFilter:['hidden']});
    }
    ready();
  }
  window.atlasStats = {attach};
  const pref = read();
  if (!pref) show(null); else close();
  // A cached child page can finish loading before this deferred script.
  const frame = el('viewer'), view = frame?.contentDocument?.querySelector('meta[name="atlas-view"]')?.content;
  if (view && !frame.contentWindow.atlasAssetFailed) {
    if (view === 'winter' || view === 'quick') attach(frame.contentWindow,view);
    else if (view.startsWith('site-')) attach(frame.contentWindow,'site',view.slice(5));
  }
  refresh();
})();
