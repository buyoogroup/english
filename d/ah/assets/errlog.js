/* 화면에서 난 오류를 운영사 오류 기록으로 보내요 (총괄관리자: 그 밖의 도구 → 오류 기록)
   같은 오류는 한 번만, 한 번 접속에 최대 25개만 보내요. 비밀번호·전화번호 같은 입력값은 보내지 않아요 */
(function () {
  if (window.AH_ERR) return;
  var sent = {}, n = 0, VER = 'v1';
  var skip = /ResizeObserver|Script error\.?$|chrome-extension:|moz-extension:|safari-extension:|Non-Error promise rejection|AbortError|Load failed$|NetworkError when attempting|cancelled|취소/i;
  var mask = function (s) { return String(s == null ? '' : s).replace(/01[016789][-\s]?\d{3,4}[-\s]?\d{4}/g, '010-****-****').replace(/[\w.+-]+@[\w-]+\.[\w.]+/g, '***@***').slice(0, 600); };
  function post(body) {
    try {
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
