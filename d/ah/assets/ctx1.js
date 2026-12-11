// 관리자 단지 맞추기: 위쪽에서 고른 단지가 회원·신청자·예약·정산 등 모든 화면의 단지 칸에 똑같이 적용돼요.
// 화면 안쪽 단지 칸을 바꾸면 위쪽 단지도 같이 바뀌어요. "전체 단지"는 직접 골랐을 때만 보여요.
(function () {
  if (!window.App || window.AHCtx) return; window.AHCtx = 1;
  const T = 'apthome_admin_apt';
  const KEYS = ['memApt', 'bkApt', 'carApt', 'cmApt', 'cpApt', 'facApt', 'gxApt', 'ntApt', 'orApt', 'prApt', 'psApt', 'ptApt', 'vtApt', 'atApt', 'svApt', 'rvApt', 'crmApt', 'mApt'];
  const cur = () => { try { const v = localStorage.getItem(T); return v && window.byId && byId('apartments', v) ? v : ''; } catch (e) { return ''; } };
  const setAll = (id) => { if (!id) return; KEYS.forEach((k) => { App.ui['a_' + k] = id; }); };
  // 처음 관리자 화면을 열 때: 아직 고른 적이 없는 칸은 위쪽 단지로 맞춰요
  let inited = false;
  const init = () => { if (inited) return; const id = cur(); if (!id) return; inited = true; KEYS.forEach((k) => { if (App.ui['a_' + k] === undefined) App.ui['a_' + k] = id; }); };
  const wrap = (name) => { const f = App.ACT && App.ACT[name]; if (!f || f.__ctx) return; App.ACT[name] = function () { const r = f.apply(this, arguments); setAll(cur()); try { App.refresh ? App.refresh() : App.render(); } catch (e) {} return r; }; App.ACT[name].__ctx = 1; };
  // 위험한 일(단지 삭제·백업 가져오기·기본 데이터 넣기)은 이름을 직접 적어야 실행돼요
  const guard = () => {
    const A = App.ACT || {};
    if (A.aBaseData && !A.aBaseData.__g) { A.aBaseData = function () { if (window.toast) toast('실제 운영 중이라 기본 단지·시설 넣기는 막아 두었어요', 'err'); }; A.aBaseData.__g = 1; }
    if (A.aImport && !A.aImport.__g) { const f = A.aImport; A.aImport = function (t) { const m = (window.Session && Session.get && Session.get()) || {}; if (m.role !== 'admin') { if (window.toast) toast('총괄관리자만 할 수 있어요', 'err'); return; } const ok = prompt('백업 파일을 가져오면 지금 화면의 자료를 덮어써요.\n정말 하려면 아래에 "가져오기"라고 적어 주세요.'); if ((ok || '').trim() !== '가져오기') { if (t) t.value = ''; if (window.toast) toast('가져오기를 취소했어요'); return; } return f.apply(this, arguments); }; A.aImport.__g = 1; }
    if (A.aDelApt && !A.aDelApt.__g) { const f = A.aDelApt; A.aDelApt = function (t) { const ap = window.byId && byId('apartments', t && t.dataset && t.dataset.id); if (!ap) return; const ok = prompt(`'${ap.name}' 단지를 지우면 시설·수업·공지가 함께 지워져요.\n정말 지우려면 단지 이름을 똑같이 적어 주세요.`); if ((ok || '').replace(/\s/g, '') !== String(ap.name).replace(/\s/g, '')) { if (window.toast) toast('단지 이름이 달라서 지우지 않았어요'); return; } return f.apply(this, arguments); }; A.aDelApt.__g = 1; }
  };
  const hook = () => { ['aSetApt', 'aSetAptTo', 'aPickApt', 'ovGo'].forEach(wrap); guard(); };
  hook(); setTimeout(hook, 1500); setTimeout(hook, 5000);
  // 화면 안쪽 단지 칸을 바꾸면 위쪽 단지도 같이
  document.addEventListener('change', (e) => {
    const el = e.target; if (!el || !el.dataset || !KEYS.includes(el.dataset.k)) return;
    const v = el.value; if (!v || v === 'all' || !(window.byId && byId('apartments', v))) return;
    try { localStorage.setItem(T, v); } catch (err) {}
    setTimeout(() => setAll(v), 0);
  }, true);
  // 관리자 메뉴 서랍: 맨 위에 닫기 단추를 두고, 메뉴를 누르면 저절로 닫혀요
  const drawer = () => {
    const sd = document.querySelector('.nav-open .a-side'); if (!sd || sd.querySelector('.a-side-x')) return;
    sd.insertAdjacentHTML('afterbegin', '<button type="button" class="a-side-x" data-act="aNav" aria-label="메뉴 닫기">✕ 메뉴 닫기</button>');
  };
  document.addEventListener('click', (e) => { if (e.target && e.target.closest && e.target.closest('[data-act="aNav"]')) { setTimeout(drawer, 60); setTimeout(drawer, 300); } });
  document.addEventListener('click', (e) => {
    const a = e.target && e.target.closest && e.target.closest('.a-side a[href]'); if (!a || !App.ui.navOpen) return;
    App.ui.navOpen = false; setTimeout(() => { try { App.refresh ? App.refresh() : App.render(); } catch (err) {} }, 30);
  }, true);
  const r0 = App.render;
  App.render = function () { if (/^#\/admin/.test(location.hash || '')) init(); const v = r0.apply(this, arguments); setTimeout(drawer, 0); return v; };
})();
