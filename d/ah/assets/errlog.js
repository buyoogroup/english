/* 화면에서 난 오류를 운영사 오류 기록으로 보내요 (총괄관리자: 그 밖의 도구 → 오류 기록)
   같은 오류는 한 번만, 한 번 접속에 최대 25개만 보내요. 비밀번호·전화번호 같은 입력값은 보내지 않아요 */
(function () {
  if (window.AH_ERR) return;
  var sent = {}, n = 0, VER = 'v1';
  var skip = /ResizeObserver|Script error\.?$|chrome-extension:|moz-extension:|safari-extension:|Non-Error promise rejection|AbortError|Load failed$|NetworkError when attempting|cancelled|취소/i;
  var mask = function (s) { return String(s == null ? '' : s).replace(/01[016789][-\s]?\d{3,4}[-\s]?\d{4}/g, '010-****-****').replace(/[\w.+-]+@[\w-]+\.[\w.]+/g, '***@***').slice(0, 600); };
  function post(body, n) {
    try {
      var C0 = window.APTHOME_CONFIG || {};
      if (typeof window.AH_ERR_CALL !== 'function' && !(window.AH && typeof AH.fn === 'function') && !C0.supabaseUrl) { if ((n || 0) < 8) setTimeout(function () { post(body, (n || 0) + 1); }, 1000); return; }
      if (typeof window.AH_ERR_CALL === 'function') return Promise.resolve(window.AH_ERR_CALL(body)).catch(function () {});
      if (window.AH && typeof AH.fn === 'function') return AH.fn('lite', body).catch(function () {});
      var C = window.APTHOME_CONFIG || {}; if (!C.supabaseUrl) return;
      fetch(C.supabaseUrl + '/functions/v1/lite', { method: 'POST', headers: { 'content-type': 'application/json', apikey: C.supabaseKey || '', authorization: 'Bearer ' + (C.supabaseKey || '') }, body: JSON.stringify(body), keepalive: true }).catch(function () {});
    } catch (e) {}
  }
  function log(kind, err, extra) {
    try {
      var e = err || {}, msg = mask(e.message || e.msg || (typeof e === 'string' ? e : '') || String(e));
      if (!msg || skip.test(msg)) return;
      var key = kind + '|' + msg.slice(0, 120); if (sent[key] || n >= 25) return; sent[key] = 1; n++;
      var x = extra || {};
      post({ op: 'errLog', kind: kind, msg: msg, code: String(e.code || e.status || '').slice(0, 40), detail: mask([e.details, e.hint, x.detail, e.stack && String(e.stack).split('\n').slice(0, 4).join(' | ')].filter(Boolean).join(' / ')),
        batch: x.batch || [], url: (location.pathname + location.hash).slice(0, 300), ver: VER });
    } catch (q) {}
  }
  window.AH_ERR = log;
  // 로그인 과정 기록 (휴대폰에서 로그인이 멈출 때 어디서 멈췄는지 보려고). 기기마다 임시 번호를 붙여 한 사람의 흐름을 이어 봐요
  var dev = ''; try { dev = localStorage.getItem('ah_dev') || ''; if (!dev) { dev = Math.random().toString(36).slice(2, 8); localStorage.setItem('ah_dev', dev); } } catch (e) {}
  var ua = navigator.userAgent || '', env = /KAKAOTALK/i.test(ua) ? '카톡 안 창' : /NAVER\(inapp/i.test(ua) ? '네이버 앱 안 창' : (window.matchMedia && matchMedia('(display-mode: standalone)').matches) ? '설치한 앱' : /SamsungBrowser/.test(ua) ? '삼성 인터넷' : /CriOS|Chrome/.test(ua) ? '크롬' : /Safari/.test(ua) ? '사파리' : '기타';
  var tn = 0;
  window.AH_TRACE = function (step, more) {
    try { if (tn >= 20) return; tn++;
      var sb = false; try { sb = Object.keys(localStorage).some(function (k) { return /^sb-.*-auth-token$/.test(k) && localStorage.getItem(k); }); } catch (e) {}
      var q = location.search.replace(/(code|naver_token|access_token|state)=[^&]+/g, '$1=…');
      post({ op: 'errLog', kind: 'login', msg: step, detail: mask('기기 ' + dev + ' · ' + env + ' · 로그인 ' + (sb ? '돼 있음' : '안 됨') + ' · 주소 ' + q + (more ? ' · ' + more : '')), url: (location.pathname + location.hash).slice(0, 300), ver: VER });
    } catch (e) {}
  };
  (function () {
    var s = location.search + location.hash;
    var err = (s.match(/error_description=([^&#]+)/) || [])[1] || (s.match(/[?&#]error=([^&#]+)/) || [])[1];
    if (err) setTimeout(function () { AH_TRACE('로그인 돌아옴: 실패 알림', decodeURIComponent(String(err).replace(/\+/g, ' '))); }, 1500);
    else if (/[?&](code|naver_token)=/.test(s)) {
      setTimeout(function () { AH_TRACE('로그인 돌아옴'); }, 1500);
      setTimeout(function () { var ok = false; try { ok = !!(window.Session && Session.get && Session.get()); } catch (e) {} var mt = ''; try { var mo = document.querySelector('#modal.open'); mt = mo ? (mo.innerText || '').slice(0, 40) : ''; } catch (e) {} AH_TRACE(ok ? '로그인 완료' : /내 정보|가입|어떤 분/.test(mt) ? '새로 가입: 정보 입력 화면' : '로그인 돌아왔는데 12초째 로그인 안 됨', mt ? '열린 창: ' + mt.replace(/\s+/g, ' ') : ''); }, 12000);
    } else if (/[?&]al=/.test(s)) setTimeout(function () { AH_TRACE('앱 안에서 자동 로그인 시작 화면'); }, 1500);
  })();
  window.addEventListener('error', function (ev) { if (ev && ev.filename && !/apt-home|localhost|127\.0\.0\.1/.test(ev.filename)) return; log('js', ev && (ev.error || { message: ev.message, stack: (ev.filename || '') + ':' + (ev.lineno || '') })); });
  window.addEventListener('unhandledrejection', function (ev) { log('promise', ev && ev.reason); });
  // 빨간 안내(오류 알림)가 뜨면 그 문구도 남겨요
  var wrap = function () {
    if (typeof window.toast !== 'function' || window.toast._ah) return;
    var t = window.toast, w = function (m, type) { try { if (type === 'err') log('toast', { message: m }); } catch (e) {} return t.apply(this, arguments); };
    w._ah = 1; window.toast = w;
  };
  wrap(); document.addEventListener('DOMContentLoaded', wrap); setTimeout(wrap, 1500); setTimeout(wrap, 5000);
})();

/* 새로 바뀐 내용 자동 반영: 사이트가 새로 올라가면 열린 화면도 다시 불러와요 (로그인은 그대로)
   - 다른 앱 갔다가 돌아올 때 바로, 화면을 보는 중이면 손을 뗀 지 20초 뒤에 조용히 새로고침
   - 글을 쓰는 중이거나 창이 열려 있으면 기다렸다가 해요 */
(function () {
  if (window.AH_UPD) return; window.AH_UPD = 1;
  var tag = '', stale = false, lastAct = Date.now(), PAGE = location.pathname.replace(/\/$/, '') || '/index.html';
  var src = /\.html$/.test(PAGE) ? PAGE : PAGE === '/class' ? '/class.html' : PAGE === '/pt' ? '/pt.html' : '/index.html';
  ['pointerdown', 'keydown', 'input', 'scroll', 'touchstart'].forEach(function (e) { document.addEventListener(e, function () { lastAct = Date.now(); }, { passive: true, capture: true }); });
  var busy = function () {
    var a = document.activeElement;
    if (a && /INPUT|TEXTAREA|SELECT/.test(a.tagName) && a.value) return true;
    var m = document.getElementById('modal'); if (m && m.classList.contains('open')) return true;
    if (document.querySelector('.rpv.on, #rpv:not([hidden]), body.rp-on, #cav, .pt-sheet, body.pt-busy')) return true;
    return false;
  };
  var reload = function () { try { sessionStorage.setItem('ah_upd_at', String(Date.now())); } catch (e) {} location.reload(); };
  var check = async function () {
    try {
      var r = await fetch(src + '?_v=' + Date.now(), { method: 'HEAD', cache: 'no-store' });
      var t = r.headers.get('etag') || r.headers.get('last-modified') || '';
      if (!t) return;
      if (!tag) { tag = t; return; }
      if (t !== tag) stale = true;
    } catch (e) {}
  };
  var tick = function () {
    if (!stale) return;
    try { if (Date.now() - Number(sessionStorage.getItem('ah_upd_at') || 0) < 60e3) return; } catch (e) {}
    if (document.hidden) return;
    if (!busy() && Date.now() - lastAct > 20e3) reload();
  };
  document.addEventListener('visibilitychange', function () { if (document.hidden) return; check().then(function () { if (stale && !busy()) reload(); }); });
  setTimeout(check, 4000); setInterval(check, 90e3); setInterval(tick, 5e3);
})();
