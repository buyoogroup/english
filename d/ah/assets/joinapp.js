/* 강사 전용 가입 링크로 들어온 분은 가입 화면에서 역할과 단지가 미리 골라져 있어요 */
(function () {
  var KEY = 'apthome_join';
  function get() {
    try {
      var j = JSON.parse(localStorage.getItem(KEY) || 'null');
      if (!j || !j.role || Date.now() - (j.t || 0) > (j.inv ? 14 : 1) * 864e5) { localStorage.removeItem(KEY); return null; }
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
    if (me && me.id && !me._preview && (me.requestedRole === j.role || me.role === j.role)) {
      if (j.inv && !fix.claiming) { claim(j); return; }
      if (!j.inv) localStorage.removeItem(KEY); return;
    }
    // 이미 다른 역할로 가입한 계정이 전용 링크를 열면 아무것도 채우지 않아요
    if (j.inv && me && me.id && !me._preview) { localStorage.removeItem(KEY); return; }
    if (j.inv) invFill(j);
    var spf = document.getElementById('spF');
    if (spf && !spf.dataset.jrole && j.role && j.role !== 'resident') {
      var r2 = spf.querySelector('input[name=reqRole][value="' + j.role + '"]');
      if (r2) { spf.dataset.jrole = '1'; spf._owPicked = 1; if (!r2.checked) r2.click(); var c2 = spf.querySelector('select[name=aptId]'); if (c2 && !c2.value && j.apt) { c2.value = j.apt; c2.dispatchEvent(new Event('change', { bubbles: true })); } }
    }
    document.querySelectorAll('input[name=reqRole]:checked').forEach(function (r) {
      var f = r.form; if (!f || f.dataset.jfix) return; f.dataset.jfix = '1';
      if (r.value !== 'resident' && window.App && App.CHANGE && App.CHANGE.reqRole) App.CHANGE.reqRole(r);
      var c = f.querySelector('input[name=aptIds][value="' + j.apt + '"]'); if (c) c.checked = true;
    });
    if (/^#\/start/.test(location.hash) && !document.querySelector('.join-tag')) {
      var s = document.querySelector('.auth-card .go-steps');
      if (s) s.insertAdjacentHTML('afterend', j.inv ? '<div class="join-tag"><b>' + (j.name ? String(j.name).replace(/[<>&"']/g, '') + ' 강사님 ' : '강사 ') + '전용 가입 링크</b><small>카카오나 네이버로 로그인하면 이름과 단지, 미리 받은 강사 정보가 채워져 있어요. 내용을 확인하고 내 휴대폰 번호만 맞는지 본 뒤 가입을 누르면 바로 강사로 승인돼요.</small></div>' : '<div class="join-tag"><b>GX·PT 강사 가입</b><small>로그인하면 강사와 이 단지가 미리 골라져 있어요. 여러 단지에서 수업하시면 다음 화면에서 더 고를 수 있어요.</small></div>');
    }
    if (!window.App || !App.me) {
      var pk = document.querySelector('.auth-card .apt-pick');
      if (pk && !document.querySelector('.join-tag')) pk.insertAdjacentHTML('beforebegin', '<div class="join-tag"><b>GX·PT 강사 가입</b><small>수업하는 단지 하나를 먼저 눌러 주세요. 여러 단지에서 수업하시면 다음 화면에서 더 고를 수 있어요.</small></div>');
    }
  }
  // 전용 링크: 로그인한 뒤 서버에서 미리 넣어 둔 정보를 받아 가입 칸을 채워요
  var INV = null, invAsk = false;
  function invFill(j) {
    if (!INV) { if (!invAsk && window.AH && AH.fn) { invAsk = true; AH.fn('lite', { op: 'invGet', token: j.inv }).then(function (r) { if (r && r.ok && !r.used) { INV = r; fix(); } else if (r && (r.used || r.code === 'noinv')) { if (r.error && window.toast) toast(r.error, 'err'); localStorage.removeItem(KEY); } }).catch(function () { invAsk = false; }); } return; }
    document.querySelectorAll('input[name=phone]').forEach(function (ph) {
      var f = ph.form || ph.closest('form, .modal, #modal'); if (!f || f.dataset.invfill) return;
      if (!f.querySelector('input[name=reqRole], input[name=agree]')) return;
      var set = function (n, v) { var el = f.querySelector('input[name=' + n + ']'); if (el && !el.value && v) { el.value = v; el.dispatchEvent(new Event('input', { bubbles: true })); } };
      var put = function (n, v) { var el = f.querySelector('input[name=' + n + ']'); if (el && v && el.value !== v) { el.value = v; el.dispatchEvent(new Event('input', { bubbles: true })); } };
      put('name', INV.name); set('affiliation', INV.affiliation);
      if (INV.phoneTail) f.querySelectorAll('input[name=phone]').forEach(function (p2) { if (!p2.value) p2.placeholder = '끝자리 ' + INV.phoneTail + '인 내 휴대폰 번호'; });
      var rr = f.querySelector('input[name=reqRole][value=trainer]'); f._owPicked = 1; if (rr && !rr.checked) { rr.click(); if (!rr.checked) { rr.checked = true; if (window.App && App.CHANGE && App.CHANGE.reqRole) App.CHANGE.reqRole(rr); } }
      var c = f.querySelector('input[name=aptIds][value="' + INV.aptId + '"], input[name=aptId][value="' + INV.aptId + '"]'); if (c && !c.checked) c.checked = true;
      var sel = f.querySelector('select[name=aptId]'); if (sel && !sel.value) sel.value = INV.aptId;
      if (f.querySelector('input[name=affiliation]') || !f.querySelector('input[name=reqRole]')) f.dataset.invfill = '1';
      if (!f.querySelector('.join-tag')) { var first = f.querySelector('.role-pick') || f.querySelector('label, .field, input'); if (first) first.insertAdjacentHTML('beforebegin', '<div class="join-tag"><b>' + String(INV.name || '').replace(/[<>&"]/g, '') + ' 강사님 전용 가입</b><small>' + String(INV.aptName || '').replace(/[<>&"]/g, '') + ' 강사로 미리 채워 뒀어요.' + (INV.phoneTail ? ' 휴대폰 번호는 끝자리 ' + String(INV.phoneTail).replace(/\D/g, '') + '인 번호로 적어 주세요.' : '') + '</small></div>'); }
    });
  }
  function claim(j) {
    fix.claiming = true;
    if (!(window.AH && AH.fn)) { fix.claiming = false; return; }
    AH.fn('lite', { op: 'invClaim', token: j.inv }).then(function (r) {
      localStorage.removeItem(KEY);
      if (r && r.ok) { if (window.toast) toast((r.aptName || '') + ' 강사로 바로 승인됐어요', 'ok'); setTimeout(function () { location.reload(); }, 1500); }
      else if (r && r.error && window.toast) toast(r.error, 'err');
    }).catch(function () { fix.claiming = false; });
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
