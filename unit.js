/*
 * 創作單位（選填）輸入框：選歌草稿、上傳譜、曲序「加一首歌」共用。
 * 點進去先列最常用的幾個，打字就列出相符的，點一下就填好（避免同一個單位有好幾種寫法）。
 * 用法：HTML 放 YH_UNIT.html(目前的值, 其他屬性)；值變了會發出一般的 input 事件。
 */
(function () {
  var COUNT = null, asked = false;
  var esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
  var norm = function (s) { return String(s || '').toLowerCase().replace(/[\s\p{P}\p{S}]/gu, ''); };
  function count(songs) { var m = {}; (songs || []).forEach(function (s) { if (s.unit) m[s.unit] = (m[s.unit] || 0) + 1; }); COUNT = Object.keys(m).sort(function (a, b) { return m[b] - m[a]; }); }
  /* 找譜頁存在這台裝置的歌單；沒開過找譜頁的話跟後端拿一次 */
  function load(then) {
    if (COUNT) return;
    try { var v = localStorage.getItem('yh|charts'); if (v) count(JSON.parse(v)); } catch (e) {}
    if (COUNT || asked) return;
    asked = true;
    google.script.run.withSuccessHandler(function (d) { count(d); try { localStorage.setItem('yh|charts', JSON.stringify(d)); } catch (e) {} then(); }).withFailureHandler(function () { asked = false; }).listCharts();
  }
  function show(el) {
    var box = el.closest('.yu').querySelector('.yus'); if (!box) return;
    load(function () { if (document.activeElement === el) show(el); });
    var q = norm(el.value), all = COUNT || [];
    var hit = q ? all.filter(function (u) { return norm(u).indexOf(q) >= 0 && u !== el.value; }) : all;
    box.innerHTML = hit.slice(0, 4).map(function (u) { return '<button type="button" data-yu="' + esc(u) + '">' + esc(u) + '</button>'; }).join('');
  }
  window.YH_UNIT = {
    html: function (value, attrs) {
      return '<div class="yu"><label>創作單位（可不填）<input class="yui" value="' + esc(value || '') + '" placeholder="例如：讚美之泉" autocomplete="off" maxlength="40" ' + (attrs || '') + '></label><div class="yus"></div></div>';
    },
    /* 新歌建好後存創作單位；這首其實已經有填的就不動它。存不進去不影響新歌本身 */
    save: function (song, unit) {
      unit = String(unit || '').trim();
      if (!unit || !song || !song.歌曲ID || song.創作單位) return Promise.resolve('');
      return new Promise(function (ok, no) { google.script.run.withSuccessHandler(function () { ok(unit); }).withFailureHandler(no).updateField('歌曲', song.歌曲ID, '創作單位', unit); });
    }
  };
  document.addEventListener('focusin', function (e) { if (e.target.classList && e.target.classList.contains('yui')) show(e.target); });
  document.addEventListener('input', function (e) { if (e.target.classList && e.target.classList.contains('yui')) show(e.target); });
  /* 按建議時不要讓輸入框先失去焦點（手機鍵盤收起會讓畫面跳動、點不到） */
  document.addEventListener('mousedown', function (e) { if (e.target.closest && e.target.closest('[data-yu]')) e.preventDefault(); });
  document.addEventListener('focusout', function (e) { if (e.target.classList && e.target.classList.contains('yui')) { var b = e.target.closest('.yu').querySelector('.yus'); if (b) b.innerHTML = ''; } });
  document.addEventListener('click', function (e) {
    var b = e.target.closest && e.target.closest('[data-yu]'); if (!b) return;
    e.preventDefault(); e.stopPropagation();
    var el = b.closest('.yu').querySelector('.yui');
    el.value = b.dataset.yu; el.dispatchEvent(new Event('input', { bubbles: true })); el.blur();
  }, true);
  var css = document.createElement('style');
  css.textContent = '.yu label{display:block;font-size:14px;color:var(--sub,#5C5953)}' +
    '.yu .yui{display:block;width:100%;box-sizing:border-box;min-height:44px;margin-top:2px;padding:0 2px;border:0;border-bottom:1px solid #BDBDB8;border-radius:0;background:transparent;color:var(--ink,#1A1A1A);font:inherit;font-size:17px;outline:0}' +
    '.yu .yui:focus{border-bottom-color:var(--ink,#1A1A1A)}' +
    '.yus{display:flex;flex-wrap:wrap;gap:8px;margin-top:8px}.yus:empty{display:none}' +
    '.yus button{min-height:44px;padding:0 14px;border:1px solid #B9B5AC;border-radius:0;background:transparent;color:var(--ink,#1A1A1A);font:inherit;font-size:16px}';
  document.head.appendChild(css);
})();
