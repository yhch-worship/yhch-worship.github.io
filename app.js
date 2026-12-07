/*
 * YHCH 敬拜網站：所有頁面共用（放在 GitHub Pages）
 * 資料都在 Apps Script 後端（API_URL），網頁用 fetch 去拿，不經過 Google 登入。
 * 登入：個人連結 ?k=代碼 第一次打開時換成這台裝置的通行證（localStorage 'yh|t'），網址列會自動拿掉代碼。
 * 舊的頁面程式用的是 google.script.run / google.script.url / google.script.history，
 * 這裡做一個同樣用法的 google 物件，所以頁面本身幾乎不用改。
 */
(function () {
  /* 字級（小／中／大）記在這台裝置 */
  try { var fs0 = localStorage.getItem('yh|fs'); if (fs0) document.documentElement.dataset.fs = fs0; } catch (e) {}
  window.YH_FS = function (v) { if (v === 'm') delete document.documentElement.dataset.fs; else document.documentElement.dataset.fs = v; try { localStorage.setItem('yh|fs', v); } catch (e) {} };
  var API_URL = 'https://script.google.com/macros/s/AKfycbxFbMq8JznriX5sOuvSM_7K2C-XCqzKOiewhUj-Xm1BdGC39cN258q2FjBTS1GEqa4i/exec';
  var FILES = { home: 'index.html', setlist: 'setlist.html', pick: 'pick.html', charts: 'charts.html' };
  var ROOT = location.origin + location.pathname.replace(/[^\/]*$/, '');

  /* 主頁上的功能卡片 */
  window.YH_TOOLS = [
    { page: 'setlist', icon: '📋', name: '曲序', desc: '每場聚會的曲序、調性、段落和各樂器提醒，還有排練模式' },
    { page: 'pick', icon: '🎵', name: '選歌小幫手', desc: '查歌唱過幾次、常用調，把 LINE 歌單整理成曲序' },
    { page: 'charts', icon: '🎼', name: '找譜區', desc: '依歌名、創作單位、專輯找譜；和弦譜、鋼琴、吉他、Bass、鼓譜分開放' }
  ];
  window.ROOT = ROOT;

  /* ---------- 速度：先跟 Google 伺服器連線；換頁淡入 ---------- */
  ['https://script.google.com', 'https://script.googleusercontent.com', 'https://lh3.googleusercontent.com'].forEach(function (h) {
    var l = document.createElement('link'); l.rel = 'preconnect'; l.href = h; l.crossOrigin = ''; document.head.appendChild(l);
  });
  window.addEventListener('load', function () {
    Object.keys(FILES).forEach(function (k) {
      if (location.pathname.slice(-FILES[k].length) === FILES[k]) return;
      var l = document.createElement('link'); l.rel = 'prefetch'; l.href = ROOT + FILES[k]; document.head.appendChild(l);
    });
  });

  /* ---------- 共用上方列：⌂ 主頁＋三個功能（每頁同位置，目前這頁亮起） ---------- */
  var NAV = [['setlist', '曲序'], ['pick', '選歌'], ['charts', '找譜']];
  var HOME_SVG = '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 10.5 12 3l9 7.5"/><path d="M5 9.5V20h14V9.5"/></svg>';
  window.YH_HOME = function () { return '<a class="yhhome" href="' + ROOT + '" aria-label="主頁" title="主頁">' + HOME_SVG + '</a>'; };
  window.YH_NAV = function (cur) {
    return '<nav class="yhnav" aria-label="功能">' + NAV.map(function (n) {
      return '<a href="' + ROOT + FILES[n[0]] + '"' + (n[0] === cur ? ' class="on" aria-current="page"' : '') + '>' + n[1] + '</a>';
    }).join('') + '</nav>';
  };
  var css = document.createElement('style');
  css.textContent =
    '@view-transition{navigation:auto}' +
    '.yhnav{display:flex;gap:2px;flex-shrink:0;padding:3px;border-radius:10px;border:1px solid rgba(255,255,255,.14)}' +
    'nav.yhnav a{display:inline-flex;align-items:center;border:0;line-height:1;height:32px;padding:0 12px;border-radius:7px;color:#B8C4D0;text-decoration:none;font-size:14px;font-weight:500;white-space:nowrap;letter-spacing:.04em}' +
    'nav.yhnav a.on{background:#fff;color:#14202B;font-weight:600}' +
    'body a.yhhome{display:inline-flex;align-items:center;justify-content:center;width:38px;height:38px;border-radius:10px;border:1px solid rgba(255,255,255,.14);color:#E2E8F0;flex-shrink:0}' +
    '@media(max-width:600px){nav.yhnav a{padding:0 9px;font-size:13px;height:30px}body a.yhhome{width:36px;height:36px}}';
  document.head.appendChild(css);

  /* ---------- 資安：連結只放 http(s)，擋 javascript: 之類的連結 ---------- */
  window.safeUrl = function (u) { u = String(u == null ? '' : u).trim(); return /^https?:\/\//i.test(u) ? u : '#'; };
  /* 樂譜圖依螢幕大小下載（手機不用抓 2000px 的大圖） */
  window.YH_IMGW = Math.max(800, Math.min(2000, Math.ceil((window.innerWidth || 1000) * (window.devicePixelRatio || 1) / 200) * 200));

  /* ---------- 網址參數 ---------- */
  function params() {
    var o = {};
    new URLSearchParams(location.search).forEach(function (v, k) { o[k] = v; });
    return o;
  }
  function qs(p) {
    var u = new URLSearchParams();
    Object.keys(p || {}).forEach(function (k) { if (p[k] != null && p[k] !== '') u.set(k, p[k]); });
    var s = u.toString();
    return s ? '?' + s : '';
  }
  /* 舊式網址（ROOT?page=x&s=..）換成對應的頁面檔 */
  function fixUrl(href) {
    if (href.indexOf(ROOT) !== 0) return href;
    var u = new URL(href), p = {};
    u.searchParams.forEach(function (v, k) { p[k] = v; });
    var file = u.pathname.replace(/^.*\//, '');
    if ((file === '' || file === 'index.html') && (p.page || p.s)) {
      file = FILES[p.page] || (p.s ? FILES.setlist : FILES.home);
    }
    delete p.page;
    return ROOT + file + qs(p) + u.hash;
  }
  window.fixUrl = fixUrl;

  /* 主頁網址帶著 ?page= 或 ?s=（舊式連結）就直接轉到對應頁面 */
  (function () {
    var here = location.href.split('#')[0], to = fixUrl(location.href);
    if (to.split('#')[0] !== here) location.replace(to);
  })();

  /* ---------- 登入：個人連結 → 這台裝置的通行證 ----------
   * 個人連結 ?k=代碼 只在第一次打開時用：拿去跟後端換一張這台裝置專用的通行證（localStorage 'yh|t'），
   * 之後每次只送通行證，代碼不再留在手機裡。每人最多 3 台裝置，可以在主頁「我的裝置」移掉舊的。
   * 加到 iPhone 主畫面：主頁按鈕先拿一張 30 分鐘的一次性票 ?p=，主畫面的 App 第一次打開用它換自己的通行證。 */
  var P = params(), LS = {
    get: function (k) { try { return localStorage.getItem(k) || ''; } catch (e) { return ''; } },
    set: function (k, v) { try { localStorage.setItem(k, v); } catch (e) {} },
    del: function (k) { try { localStorage.removeItem(k); } catch (e) {} }
  };
  var clean = function (s) { return String(s || '').trim().toUpperCase().replace(/[^A-Z0-9]/g, ''); };
  var STANDALONE = !!(window.navigator.standalone || (window.matchMedia && matchMedia('(display-mode: standalone)').matches));
  var T = LS.get('yh|t'), K = clean(P.k), PT = clean(P.p), OLDK = clean(LS.get('yh|k'));
  /* 一次性票只給主畫面的 App 用；在 Safari 裡已經登入就留在網址上，讓「加到主畫面」帶過去 */
  var keepP = PT && !STANDALONE && T;
  if (P.k != null || (P.p != null && !keepP) || P.openExternalBrowser != null) {
    delete P.k; delete P.openExternalBrowser; if (!keepP) delete P.p;
    try { history.replaceState(history.state, '', location.pathname + qs(P) + location.hash); } catch (e) {}
  }
  function devLabel() {
    var u = navigator.userAgent, d = /iPad/.test(u) || (/Macintosh/.test(u) && navigator.maxTouchPoints > 1) ? 'iPad' : /iPhone/.test(u) ? 'iPhone' : /Android/.test(u) ? 'Android' : /Mac/.test(u) ? 'Mac' : /Windows/.test(u) ? 'Windows 電腦' : '電腦';
    var b = / Line\//.test(u) ? 'LINE' : /EdgA?\//.test(u) ? 'Edge' : /CriOS|Chrome\//.test(u) ? 'Chrome' : /FxiOS|Firefox\//.test(u) ? 'Firefox' : /Safari\//.test(u) ? 'Safari' : '瀏覽器';
    return d + '・' + (STANDALONE ? '主畫面 App' : b);
  }
  function post(body) {
    return fetch(API_URL, {
      method: 'POST', credentials: 'omit', redirect: 'follow',
      headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify(body)
    }).then(function (r) {
      if (!r.ok) throw new Error('連線失敗（' + r.status + '），請重新整理');
      return r.json();
    }).then(function (j) {
      if (!j || !j.ok) { var e = new Error((j && j.error) || '發生錯誤，請重新整理'); e.server = 1; throw e; }
      return j.data;
    }, function (e) {
      throw new Error(e && e.server ? e.message : '網路不穩，請重新整理再試一次');
    });
  }
  /* 要換通行證的話先換好，其他呼叫都等它 */
  var pairCode = '', pairTicket = '';
  if (!T) {
    if (K) pairCode = K; else if (PT) pairTicket = PT; else if (OLDK) pairCode = OLDK;   /* 舊版記在手機的代碼自動換成通行證 */
  }   /* 這台已經有通行證：再點一次個人連結不用再佔一台 */
  var READY = (pairCode || pairTicket) ? post({ name: 'pair', args: [pairCode, devLabel(), pairTicket] }).then(function (d) {
    T = d.t; LS.set('yh|t', T); LS.del('yh|k');
    if (d.name) LS.set('yh|name', d.name);
  }, function (e) {
    if (/TOO_MANY/.test(e.message)) { gate('tooMany', e.message.replace(/^.*TOO_MANY：/, '')); throw e; }
    if (/NEED_KEY/.test(e.message)) { LS.del('yh|k'); if (!T) { gate('apply', '這條連結不能用。請確認是孟軒給你的個人連結，或在下面申請。'); throw e; } return; }
    if (!T) { gate('msg', e.message); throw e; }
  }) : Promise.resolve();
  window.YH_READY = READY;
  if (!T && !pairCode && !pairTicket) gate('apply');

  /* ---------- 沒有通行證時的畫面：申請表 ---------- */
  var INSTS = ['鼓', '鋼琴', 'KB', '吉他', 'Bass', 'Vocal', '音控', '燈控', '影音媒體', '其他'];
  function gate(kind, note) {
    var show = function () { document.body.innerHTML = gateHtml(kind, note); if (kind === 'apply') bindApply(); };
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', show); else show();
  }
  function e_(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function gateHtml(kind, note) {
    var box = '<div style="font-family:\'Noto Sans TC\',\'PingFang TC\',system-ui,sans-serif;max-width:520px;margin:0 auto;padding:40px 22px 60px;line-height:1.7;color:#14202B">';
    var h = '<div style="font-size:24px;font-weight:700;margin-bottom:8px">YHCH 敬拜・樂手網站</div>';
    if (kind === 'tooMany') return box + h + '<div style="font-size:17px;color:#5B6875">' + e_(note) + '</div></div>';
    if (kind === 'msg') return box + h + '<div style="font-size:17px;color:#5B6875">' + e_(note) + '</div></div>';
    var chip = 'display:inline-flex;align-items:center;gap:4px;padding:8px 14px;border:1px solid #CBD3DB;border-radius:20px;font-size:15px;cursor:pointer;background:#fff';
    var inp = 'width:100%;font-size:16px;padding:10px 12px;border:1px solid #CBD3DB;border-radius:10px;margin-top:4px;box-sizing:border-box';
    return box + h +
      '<div style="font-size:15px;color:#5B6875">這個網站只開放給永和禮拜堂敬拜團同工。<br>已經有個人連結的話，直接點那條連結就好。</div>' +
      (note ? '<div style="margin-top:12px;padding:10px 12px;border-radius:10px;background:#FEF3C7;color:#92400E;font-size:14px">' + e_(note) + '</div>' : '') +
      '<form id="yhApply" style="margin-top:22px;background:#fff;border:1px solid #DCE2E8;border-radius:14px;padding:18px" novalidate>' +
      '<div style="font-size:18px;font-weight:700;margin-bottom:10px">申請使用</div>' +
      '<label style="display:block;font-size:14px;font-weight:700">名字<input name="name" maxlength="20" autocomplete="name" style="' + inp + '"></label>' +
      '<label style="display:block;font-size:14px;font-weight:700;margin-top:12px">信箱（審核通過會把個人連結寄到這裡）<input name="email" type="email" maxlength="80" autocomplete="email" inputmode="email" style="' + inp + '"></label>' +
      '<div style="font-size:14px;font-weight:700;margin-top:12px">負責什麼（可以多選）</div>' +
      '<div style="display:flex;flex-wrap:wrap;gap:8px;margin-top:6px">' + INSTS.map(function (x) {
        return '<label style="' + chip + '"><input type="checkbox" name="inst" value="' + e_(x) + '">' + e_(x) + '</label>';
      }).join('') + '</div>' +
      '<input name="other" maxlength="20" placeholder="選「其他」的話寫在這裡" style="' + inp + ';display:none">' +
      '<input name="website" tabindex="-1" autocomplete="off" aria-hidden="true" style="position:absolute;left:-9999px;width:1px;height:1px">' +
      '<div id="yhErr" style="color:#B91C1C;font-size:14px;margin-top:10px"></div>' +
      '<button style="margin-top:12px;width:100%;font-size:17px;font-weight:700;padding:12px;border:0;border-radius:12px;background:#1D4ED8;color:#fff">送出申請</button>' +
      '</form></div>';
  }
  function bindApply() {
    var f = document.getElementById('yhApply'); if (!f) return;
    f.addEventListener('change', function () {
      var o = f.querySelector('input[value="其他"]').checked; f.other.style.display = o ? 'block' : 'none';
      [].forEach.call(f.querySelectorAll('input[name=inst]'), function (c) { c.parentNode.style.borderColor = c.checked ? '#1D4ED8' : '#CBD3DB'; c.parentNode.style.background = c.checked ? '#EEF3FF' : '#fff'; });
    });
    f.addEventListener('submit', function (ev) {
      ev.preventDefault();
      var err = document.getElementById('yhErr'), btn = f.querySelector('button');
      var inst = [].filter.call(f.querySelectorAll('input[name=inst]'), function (c) { return c.checked && c.value !== '其他'; }).map(function (c) { return c.value; });
      var o = { name: f.name.value.trim(), email: f.email.value.trim(), inst: inst, other: f.querySelector('input[value="其他"]').checked ? f.other.value.trim() : '', hp: f.website.value };
      if (!o.name) { err.textContent = '請填名字'; return; }
      if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(o.email)) { err.textContent = '信箱格式不對'; return; }
      if (!inst.length && !o.other) { err.textContent = '請選負責什麼（選「其他」的話請寫一下）'; return; }
      err.textContent = ''; btn.disabled = true; btn.textContent = '送出中…';
      post({ name: 'apply', args: [o] }).then(function () {
        f.outerHTML = '<div style="margin-top:22px;background:#ECFDF5;border:1px solid #A7F3D0;border-radius:14px;padding:18px;font-size:16px">申請送出了。<br>孟軒審核通過後，會把你的個人連結寄到 <b>' + e_(o.email) + '</b>。收到信用手機點開就能用。</div>';
      }, function (e) { err.textContent = e.message.replace(/^.*?：/, function (m) { return /NEED_KEY|TOO_MANY/.test(m) ? '' : m; }); btn.disabled = false; btn.textContent = '送出申請'; });
    });
  }
  window.noKey = function () { gate('apply', '這台裝置的登入已經失效（可能被移掉了）。請再點一次你的個人連結。'); };

  /* ---------- 跟後端要資料（先等通行證） ---------- */
  function call(name, args) {
    return READY.then(function () {
      if (!T) throw new Error('NEED_KEY：還沒登入');   /* 沒通行證就不用問後端 */
      return post({ t: T, name: name, args: args });
    });
  }
  window.YH_CALL = call;
  function runner() {
    var ok = null, no = null, R = new Proxy({}, {
      get: function (t, n) {
        if (n === 'withSuccessHandler') return function (h) { ok = h; return R; };
        if (n === 'withFailureHandler') return function (h) { no = h; return R; };
        if (n === 'withUserObject') return function () { return R; };
        return function () {
          var a = Array.prototype.slice.call(arguments);
          call(n, a).then(function (d) { if (ok) ok(d); }, function (e) {
            if (/NEED_KEY/.test(e.message)) { if (T) { LS.del('yh|t'); T = ''; window.noKey(); } return; }
            if (/TOO_MANY/.test(e.message)) return;
            if (no) no(e);
          });
        };
      }
    });
    return R;
  }

  /* ---------- 換頁（取代 google.script.history / url） ---------- */
  function loc() { return { parameter: params(), parameters: {}, hash: location.hash.replace(/^#/, '') }; }
  function setUrl(fn, state, p, hash) {
    p = Object.assign({}, p || {}); delete p.page; delete p.k; delete p.p;
    try { history[fn](state, '', location.pathname + qs(p) + (hash ? '#' + hash : '')); } catch (e) {}
  }
  window.google = {
    script: {
      get run() { return runner(); },
      url: { getLocation: function (cb) { setTimeout(function () { cb(loc()); }, 0); } },
      history: {
        push: function (s, p, h) { setUrl('pushState', s, p, h); },
        replace: function (s, p, h) { setUrl('replaceState', s, p, h); },
        setChangeHandler: function (fn) { window.addEventListener('popstate', function (ev) { fn({ state: ev.state, location: loc() }); }); }
      }
    }
  };

  /* 站內連結：舊式網址換成頁面檔（代碼不再跟著連結跑） */
  document.addEventListener('click', function (e) {
    var a = e.target && e.target.closest && e.target.closest('a[href]');
    if (!a || a.href.indexOf(ROOT) !== 0) return;
    a.href = fixUrl(a.href);
  }, true);
})();
