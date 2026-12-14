/* 한 사람에게만 한 번 띄우는 확인 창.
   운영사가 그 사람 앞으로 pop 표시가 있는 알림을 남겨 두면, 다음에 앱을 열 때 화면 가운데에 크게 한 번 보여요.
   버튼을 누르거나 닫으면 다시 뜨지 않아요(알림에 popDone 시각을 남겨요). */
(function () {
  if (window.AHPop) return; window.AHPop = true;
  var esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
  var st = document.createElement('style');
  st.textContent = '.ahp-dim{position:fixed;inset:0;z-index:2000;background:rgba(16,24,40,.55);display:flex;align-items:center;justify-content:center;padding:18px}' +
    '.ahp{width:100%;max-width:440px;background:#fff;border-radius:22px;padding:24px 20px 18px;box-shadow:0 20px 50px rgba(0,0,0,.25);max-height:90vh;overflow-y:auto}' +
    '.ahp h3{margin:0 0 10px;font-size:21px;line-height:1.35;word-break:keep-all}.ahp p{margin:0 0 8px;font-size:17px;line-height:1.6;color:#344054;white-space:pre-wrap;word-break:keep-all}' +
    '.ahp .b{display:grid;gap:8px;margin-top:16px}.ahp button{min-height:56px;border-radius:14px;font:inherit;font-size:17.5px;font-weight:800;cursor:pointer}' +
    '.ahp .ok{background:#1677d2;color:#fff;border:0}.ahp .no{background:#fff;color:#344054;border:1.5px solid #d0d5dd}';
  document.head.appendChild(st);
  var shown = {};
  function me() { try { return (window.Session && Session.get && Session.get()) || (window.App && App.me) || null; } catch (e) { return null; } }
  function list() { try { return (window.db && db().notifications) || []; } catch (e) { return []; } }
  function done(n, how) {
    n.popDone = new Date().toISOString(); n.popHow = how; n.read = true; n.opened = n.opened || n.popDone;
    try { save(); } catch (e) {}
  }
  function check() {
    // 다른 창(실명 확인, 안내 창 등)이 떠 있으면 그게 닫힌 뒤에 보여요
    if (document.querySelector('.ahp-dim')) return;
    var busy = [].slice.call(document.querySelectorAll('.modal-wrap.open, .sh-dim, [role="dialog"]')).some(function (x) { return x.getClientRects().length && getComputedStyle(x).visibility !== 'hidden'; });
    if (busy) return;
    var u = me(); if (!u || !u.id || u._preview) return;
    var n = list().find(function (x) { return x && x.pop && x.userId === u.id && !x.popDone && !shown[x.id]; });
    if (!n) return;
    shown[n.id] = 1;
    var el = document.createElement('div'); el.className = 'ahp-dim';
    el.innerHTML = '<div class="ahp" role="dialog" aria-modal="true"><h3>' + esc(n.popTitle || '확인해 주세요') + '</h3><p>' + esc(n.text || '') + '</p><div class="b">' +
      (n.link ? '<button class="ok" data-p="go">' + esc(n.popBtn || '확인하러 가기') + '</button>' : '') +
      '<button class="' + (n.link ? 'no' : 'ok') + '" data-p="x">' + esc(n.link ? (n.popNo || '나중에 할게요') : '확인했어요') + '</button></div></div>';
    document.body.appendChild(el);
    el.addEventListener('click', function (e) {
      var a = e.target && e.target.dataset && e.target.dataset.p; if (!a) return;
      done(n, a === 'go' ? 'go' : 'close'); el.remove();
      if (a === 'go' && n.link) { if (/^\//.test(n.link)) location.href = n.link; else location.hash = '#/' + n.link; }
    });
  }
  // 로그인하고 자료를 받아오기까지 시간이 걸려서 처음 1분은 자주, 그 뒤로는 화면이 바뀔 때 확인해요
  var k = 0, t = setInterval(function () { check(); if (++k > 90) clearInterval(t); }, 2000);
  window.addEventListener('hashchange', function () { setTimeout(check, 600); });
  document.addEventListener('visibilitychange', function () { if (!document.hidden) setTimeout(check, 800); });
})();
