/* 강사·트레이너 전용 가입 링크로 들어온 분은 가입 화면에서 역할과 단지가 미리 골라져 있어요 */
(function () {
  var KEY = 'apthome_join';
  function get() {
    try {
      var j = JSON.parse(localStorage.getItem(KEY) || 'null');
      if (!j || !j.role || Date.now() - (j.t || 0) > 864e5) { localStorage.removeItem(KEY); return null; }
      return j;
    } catch (e) { return null; }
  }
  if (window.AH && AH.roleFields) {
    var R = AH.roleFields;
    AH.roleFields = function (e) { var j = get(); return R(e || (j && j.role) || 'resident'); };
  }
  function fix() {
    var j = get(); if (!j) return;
    var me = window.App && App.me;
    if (me && me.id && !me._preview && (me.requestedRole === j.role || me.role === j.role)) { localStorage.removeItem(KEY); return; }
    document.querySelectorAll('input[name=reqRole]:checked').forEach(function (r) {
      var f = r.form; if (!f || f.dataset.jfix) return; f.dataset.jfix = '1';
      if (r.value !== 'resident' && window.App && App.CHANGE && App.CHANGE.reqRole) App.CHANGE.reqRole(r);
      var c = f.querySelector('input[name=aptIds][value="' + j.apt + '"]'); if (c) c.checked = true;
    });
    if (/^#\/start/.test(location.hash) && !document.querySelector('.join-tag')) {
      var s = document.querySelector('.auth-card .go-steps');
      if (s) s.insertAdjacentHTML('afterend', '<div class="join-tag"><b>GX·PT 강사·트레이너 가입</b><small>로그인하면 강사·트레이너와 이 단지가 미리 골라져 있어요. 여러 단지에서 수업하시면 다음 화면에서 더 고를 수 있어요.</small></div>');
    }
    if (!window.App || !App.me) {
      var pk = document.querySelector('.auth-card .apt-pick');
      if (pk && !document.querySelector('.join-tag')) pk.insertAdjacentHTML('beforebegin', '<div class="join-tag"><b>GX·PT 강사·트레이너 가입</b><small>수업하는 단지 하나를 먼저 눌러 주세요. 여러 단지에서 수업하시면 다음 화면에서 더 고를 수 있어요.</small></div>');
    }
  }
  function start() {
    if (!get()) return;
    var st = document.createElement('style');
    st.textContent = '.join-tag{display:grid;gap:2px;margin:0 0 14px;padding:12px 14px;border-radius:14px;background:#fff4e8;border:1px solid #fed7aa;text-align:left}.join-tag b{font-size:16px;color:#c2410c}.join-tag small{font-size:13.5px;color:#7c2d12}';
    document.head.appendChild(st);
    fix();
    new MutationObserver(function () { fix(); }).observe(document.body, { childList: true, subtree: true });
  }
  document.readyState === 'loading' ? document.addEventListener('DOMContentLoaded', start) : start();
})();
