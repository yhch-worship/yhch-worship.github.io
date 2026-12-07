/*
 * YHCH 敬拜網站：所有頁面共用（放在 GitHub Pages）
 * 資料都在 Apps Script 後端（API_URL），網頁用 fetch 去拿，不經過 Google 登入。
 * 個人連結：網址 ?k=代碼。代碼記在這支手機（localStorage 'yh|k'），網址列會自動拿掉代碼。
 * 舊的頁面程式用的是 google.script.run / google.script.url / google.script.history，
 * 這裡做一個同樣用法的 google 物件，所以頁面本身幾乎不用改。
 */
(function () {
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
  var NAV = [['setlist', '📋', '曲序'], ['pick', '🎵', '選歌'], ['charts', '🎼', '找譜']];
  window.YH_HOME = function () { return '<a class="yhhome" href="' + ROOT + '" aria-label="主頁" title="主頁">⌂</a>'; };
  window.YH_NAV = function (cur) {
    return '<nav class="yhnav" aria-label="功能">' + NAV.map(function (n) {
      return '<a href="' + ROOT + FILES[n[0]] + '"' + (n[0] === cur ? ' class="on" aria-current="page"' : '') + ' title="' + n[2] + '"><span>' + n[1] + '</span><b>' + n[2] + '</b></a>';
    }).join('') + '</nav>';
  };
  var css = document.createElement('style');
  css.textContent =
    '@view-transition{navigation:auto}' +
    '.yhnav{display:flex;gap:4px;flex-shrink:0}' +
    'nav.yhnav a,body a.yhhome{display:inline-flex;align-items:center;justify-content:center;gap:4px;height:40px;min-width:40px;padding:0 10px;border-radius:20px;border:1px solid #3B4A58;color:#fff;text-decoration:none;font-size:14px;font-weight:700;white-space:nowrap;line-height:1}' +
    'body a.yhhome{font-size:20px;padding:0;flex-shrink:0}' +
    'nav.yhnav a span{font-size:17px}' +
    'nav.yhnav a.on{border-color:#F5B83D;color:#F5B83D;background:rgba(245,184,61,.12)}' +
    '@media(max-width:600px){nav.yhnav a{padding:0;width:44px;flex-direction:column;gap:1px;border-radius:12px}nav.yhnav a span{font-size:16px}nav.yhnav a b{font-size:10px;font-weight:700}}';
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

  /* ---------- 個人代碼 ---------- */
  var P = params(), K = String(P.k || '').trim().toUpperCase().replace(/[^A-Z0-9]/g, '');
  try {
    if (K) localStorage.setItem('yh|k', K);
    else K = localStorage.getItem('yh|k') || '';
  } catch (e) {}
  if (P.k != null) {
    delete P.k;
    try { history.replaceState(history.state, '', location.pathname + qs(P) + location.hash); } catch (e) {}
  }
  window.YK = K;

  function noKey() {
    document.body.innerHTML = '<div style="font-family:sans-serif;max-width:520px;margin:0 auto;padding:48px 24px;line-height:1.7;color:#14202B">' +
      '<div style="font-size:24px;font-weight:700;margin-bottom:12px">請用你的個人連結打開</div>' +
      '<div style="font-size:17px;color:#5B6875">這個網站只開放給敬拜團同工。<br>請點孟軒用 LINE 私訊給你的那條連結，點一次之後，這支手機就會記住你。</div></div>';
  }
  window.noKey = noKey;
  if (!K) {
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', noKey); else noKey();
  }

  /* ---------- 跟後端要資料 ---------- */
  function call(name, args) {
    return fetch(API_URL, {
      method: 'POST', credentials: 'omit', redirect: 'follow',
      headers: { 'Content-Type': 'text/plain;charset=utf-8' },
      body: JSON.stringify({ k: K, name: name, args: args })
    }).then(function (r) {
      if (!r.ok) throw new Error('連線失敗（' + r.status + '），請重新整理');
      return r.json();
    }).then(function (j) {
      if (!j || !j.ok) throw new Error((j && j.error) || '發生錯誤，請重新整理');
      return j.data;
    }, function (e) {
      throw new Error(e && /NEED_KEY/.test(e.message) ? e.message : '網路不穩，請重新整理再試一次');
    });
  }
  function runner() {
    var ok = null, no = null, R = new Proxy({}, {
      get: function (t, n) {
        if (n === 'withSuccessHandler') return function (h) { ok = h; return R; };
        if (n === 'withFailureHandler') return function (h) { no = h; return R; };
        if (n === 'withUserObject') return function () { return R; };
        return function () {
          var a = Array.prototype.slice.call(arguments);
          call(n, a).then(function (d) { if (ok) ok(d); }, function (e) {
            if (/NEED_KEY/.test(e.message)) { try { localStorage.removeItem('yh|k'); } catch (x) {} noKey(); return; }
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
    p = Object.assign({}, p || {}); delete p.page; delete p.k;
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

  /* 站內連結：舊式網址換成頁面檔，並帶上代碼（手機萬一沒記住也能用；打開後網址列會自動拿掉） */
  document.addEventListener('click', function (e) {
    var a = e.target && e.target.closest && e.target.closest('a[href]');
    if (!a || a.href.indexOf(ROOT) !== 0) return;
    var h = fixUrl(a.href);
    if (K && !/[?&]k=/.test(h)) h = h.replace(/(#.*)?$/, function (m) { return (h.indexOf('?') >= 0 ? '&' : '?') + 'k=' + encodeURIComponent(K) + m; });
    a.href = h;
  }, true);
})();
