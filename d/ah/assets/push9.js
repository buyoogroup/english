/* 휴대폰 알림 켜기와 "확인할 알림" 띠
   - 꼭 필요한 알림만 휴대폰으로 와요(문의 답변, 승인, 반 변경, 수업 전날, 관리자는 새 문의·승인 요청)
   - 밤 9시~아침 8시에는 모아 두었다가 아침에 한 번에 알려요 */
(function () {
  if (window.U9Push || !window.App) return; window.U9Push = true;
  const PUB = 'BCyRvi8yJ0NpsqmjscWMoIg_Y1RoutDCr74A2KfirO4f1-3K6ph2cYEZNJQumTGQY6bv6drXgBYNi5_g9gbswzs';
  const st = document.createElement('style');
  st.textContent = `
.u9-card{position:fixed;left:12px;right:12px;bottom:calc(84px + env(safe-area-inset-bottom));z-index:60;max-width:520px;margin:0 auto;background:#10263a;color:#fff;border-radius:18px;padding:14px 16px;box-shadow:0 12px 30px rgba(16,38,58,.35);display:flex;gap:12px;align-items:center;animation:u9up .3s ease}
.u9-card .t{flex:1;min-width:0}.u9-card b{display:block;font-size:15.5px;line-height:1.4;word-break:keep-all}.u9-card small{display:block;font-size:13px;opacity:.85;margin-top:2px;word-break:keep-all}
.u9-card .bt{display:flex;flex-direction:column;gap:6px;flex:none}
.u9-card button{border:0;border-radius:10px;padding:9px 12px;font:inherit;font-size:14px;font-weight:800;cursor:pointer;white-space:nowrap}
.u9-card .y{background:#4ade80;color:#06301b}.u9-card .n{background:transparent;color:#cfe3f3;padding:4px 8px;font-size:13px}
#modal.open~.u9-card,#modal.open~.u9-bar{display:none}
.u9-bar{position:fixed;left:50%;top:calc(10px + env(safe-area-inset-top));transform:translateX(-50%);z-index:70;display:flex;align-items:center;gap:10px;max-width:calc(100% - 24px);padding:10px 12px 10px 16px;border-radius:999px;background:#fff;border:1.5px solid #f5a524;box-shadow:0 10px 24px rgba(16,38,58,.18);font-size:14.5px;font-weight:800;color:#5a3a06;animation:u9dn .3s ease}
.u9-bar button{border:0;border-radius:999px;padding:6px 12px;background:#f5a524;color:#fff;font:inherit;font-size:13.5px;font-weight:800;cursor:pointer;white-space:nowrap}
.u9-bar i{font-style:normal;cursor:pointer;color:#98a2b3;padding:0 4px}
.u9-bar{width:max-content}.u9-bar span{white-space:nowrap;overflow:hidden;text-overflow:ellipsis;min-width:0}.u9-bar i{flex:none}
.u9-st{display:flex;align-items:center;justify-content:space-between;gap:8px;margin:0 0 10px;padding:9px 12px;border-radius:12px;background:#f2f4f7;font-size:13.5px;font-weight:700;color:#344054;word-break:keep-all}
.u9-st.on{background:#ecfdf3;color:#067647}.u9-st button{border:0;border-radius:999px;padding:6px 12px;background:#1677d2;color:#fff;font:inherit;font-size:13px;font-weight:800;cursor:pointer;white-space:nowrap}
@keyframes u9up{from{opacity:0;transform:translateY(20px)}}@keyframes u9dn{from{opacity:0;transform:translate(-50%,-10px)}}
`;
  document.head.appendChild(st);
  const me = () => (window.Session && Session.get && Session.get()) || App.me || null;
  const boss = (m) => !!m && (m.role === 'admin' || m.role === 'staff' || (window.isAdmin && isAdmin(m)));
  const trn = (m) => !!m && !boss(m) && (m.role === 'trainer' || (m.memberships || []).some((x) => x.role === 'trainer' && x.status === 'approved'));
  const preview = () => { try { return !!sessionStorage.getItem('apthome_preview'); } catch (e) { return false; } };
  const ios = /iphone|ipad|ipod/i.test(navigator.userAgent), standalone = (window.matchMedia && matchMedia('(display-mode: standalone)').matches) || navigator.standalone === true;
  const ub64 = (s) => { s = s.replace(/-/g, '+').replace(/_/g, '/'); while (s.length % 4) s += '='; return Uint8Array.from(atob(s), (c) => c.charCodeAt(0)); };
  const supported = () => 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window;
  async function sub() { const r = await navigator.serviceWorker.ready; return r.pushManager.getSubscription(); }
  async function state() {
    if (!supported()) return ios && !standalone ? 'ios' : 'no';
    if (Notification.permission === 'denied') return 'denied';
    try { return (await sub()) ? 'on' : 'off'; } catch (e) { return 'off'; }
  }
  async function turnOn(silent) {
    if (!supported()) return false;
    const p = Notification.permission === 'granted' ? 'granted' : await Notification.requestPermission();
    if (p !== 'granted') { if (!silent) toast('휴대폰 설정에서 아파트홈 알림을 허용해 주세요', 'err'); return false; }
    const r = await navigator.serviceWorker.ready;
    let s = await r.pushManager.getSubscription();
    if (!s) s = await r.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: ub64(PUB) });
    await AH.fn('notify', { op: 'sub', sub: s.toJSON(), ua: navigator.userAgent, test: !silent });
    try { localStorage.setItem('u9_on', '1'); } catch (e) {}
    if (!silent) toast('휴대폰 알림을 켰어요. 중요한 소식만 알려 드릴게요');
    return true;
  }
  window.U9 = { state, turnOn };

  // 알림 창 맨 위: 휴대폰 알림 상태
  window.U9Status = async function () {
    const box = document.getElementById('u9St'); if (!box) return;
    const s = await state();
    box.className = 'u9-st' + (s === 'on' ? ' on' : '');
    box.innerHTML = s === 'on' ? '📱 휴대폰 알림 켜짐 · 밤 9시~아침 8시는 모아서 아침에 알려요'
      : s === 'ios' ? '📱 아이폰은 사파리에서 "홈 화면에 추가"한 아파트홈 앱에서 알림을 받을 수 있어요'
      : s === 'denied' ? '📱 휴대폰 설정에서 아파트홈 알림이 꺼져 있어요. 설정에서 허용해 주세요'
      : s === 'no' ? '📱 이 브라우저는 휴대폰 알림을 지원하지 않아요'
      : '<span>📱 중요한 알림을 휴대폰으로 받아 보세요</span><button type="button" data-act="u9On">켜기</button>';
  };
  App.ACT.u9On = async function (el) { if (el) el.disabled = true; try { await turnOn(false); } catch (e) { toast('알림을 켜지 못했어요. 잠시 뒤 다시 해 주세요', 'err'); } window.U9Status(); const c = document.querySelector('.u9-card'); if (c) c.remove(); };
  App.ACT.u9Later = function () { try { localStorage.setItem('u9_later', String(Date.now())); } catch (e) {} const c = document.querySelector('.u9-card'); if (c) c.remove(); };
  App.ACT.u9Bar = function () { const b = document.querySelector('.u9-bar'); if (b) b.remove(); App.ACT.openNotis ? App.ACT.openNotis() : (window.U7Notis && U7Notis(40)); };

  // 알림 창이 열리면 맨 위에 상태 줄을 넣어요
  new MutationObserver(() => {
    const sum = document.querySelector('.modal .u7-nl, .modal .u7-sum, .modal .u8-nset');
    if (sum && !document.getElementById('u9St')) { const d = document.createElement('div'); d.id = 'u9St'; d.className = 'u9-st'; const host = sum.closest('.modal-body, .modal') || sum.parentElement; const first = host.querySelector('.u8-nset') || host.querySelector('.u7-nl') || sum; first.parentElement.insertBefore(d, first); window.U9Status(); }
  }).observe(document.body, { childList: true, subtree: true });

  // 처음 한 번: 알림 켜기 안내 카드, 확인할 알림 띠
  const IMP = /^새 (커뮤니티 문의|민원|IT운영지원 문의|강사 문의)|새 가입 승인 요청|입금 확인 요청|답변이 달렸어요|승인됐어요|반이 바뀌었어요|자리가 나서|신청이 취소됐어요|내일 수업|첫 수업이 내일|^어제 아파트홈|^강사님께 새 질문|^수업 안내|운영사가 대신 답했어요/;
  let done = false;
  async function first() {
    const m = me(); if (!m || !m.id || preview() || done) return; done = true;
    // 확인할 알림 띠 (접속할 때 한 번)
    try {
      if (!sessionStorage.getItem('u9_bar')) {
        sessionStorage.setItem('u9_bar', '1');
        const L = ((window.db && db().notifications) || []).filter((a) => a.userId === m.id && !a.read && IMP.test(String(a.text || '')));
        if (L.length) {
          const qs = L.filter((a) => /문의/.test(a.text)).length, ap = L.filter((a) => /승인 요청/.test(a.text)).length;
          const t = boss(m) && (qs || ap) ? [qs ? `답장할 문의 ${qs}건` : '', ap ? `승인 요청 ${ap}건` : ''].filter(Boolean).join(' · ') : `확인할 알림 ${L.length}건`;
          const b = document.createElement('div'); b.className = 'u9-bar'; b.innerHTML = `<span>🔔 ${t}</span><button type="button" data-act="u9Bar">보기</button><i onclick="this.parentElement.remove()">✕</i>`;
          document.body.appendChild(b); setTimeout(() => { b.remove(); }, 9000);
        }
      }
    } catch (e) {}
    // 휴대폰 알림
    const s = await state();
    if (s === 'off' && Notification.permission === 'granted' && localStorage.getItem('u9_on')) { try { await turnOn(true); } catch (e) {} return; }
    let later = 0; try { later = Number(localStorage.getItem('u9_later') || 0); } catch (e) {}
    if (s !== 'off' || Notification.permission !== 'default' || Date.now() - later < 14 * 864e5) return;
    setTimeout(() => {
      if (document.querySelector('.u9-card') || document.querySelector('#modal.open')) return;
      const c = document.createElement('div'); c.className = 'u9-card';
      c.innerHTML = `<div class="t"><b>📱 중요한 소식만 휴대폰으로 알려 드릴까요?</b><small>${boss(me()) ? '새 문의, 승인 요청, 아침 하루 요약' : trn(me()) ? '수강생 질문, 문의 답변, 휴강 안내' : '문의 답변, 승인, 반 변경, 수업 전날 안내'} · 밤에는 보내지 않아요</small></div><div class="bt"><button type="button" class="y" data-act="u9On">알림 받기</button><button type="button" class="n" data-act="u9Later">나중에</button></div>`;
      document.body.appendChild(c);
    }, 2500);
  }
  if (navigator.serviceWorker) navigator.serviceWorker.addEventListener('message', (e) => { if (e.data && e.data.ahGo) { const u = new URL(e.data.ahGo); if (u.pathname !== '/' && u.pathname !== location.pathname) location.href = u.href; else { location.hash = u.hash || '#/home'; if ((u.searchParams.get('n') || u.searchParams.get('m')) && window.U8Deep) U8Deep(u.searchParams); } } });
  const iv = setInterval(() => { if (me() && me().id && window.db) { clearInterval(iv); first(); } }, 800);
  setTimeout(() => clearInterval(iv), 60000);
})();
