// 홈 화면에 "PT·필라테스 예약" 버튼 (누르면 /pt 화면). 그 단지에서 강사가 시간을 한 번이라도 열었으면 보여요
(function () {
  if (!window.App) return;
  const st = document.createElement('style');
  st.textContent = `.pt-cta{display:flex;align-items:center;gap:14px;width:100%;text-align:left;padding:16px;margin:0 0 12px;border-radius:18px;background:linear-gradient(135deg,#5b3fd6,#7c5cf0);color:#fff;text-decoration:none;box-shadow:0 6px 18px rgba(91,63,214,.25)}
  .pt-cta .ic{flex:none;width:50px;height:50px;border-radius:15px;background:rgba(255,255,255,.18);display:grid;place-items:center;font-size:26px}
  .pt-cta .grow{flex:1;min-width:0}.pt-cta b{display:block;font-size:19px;line-height:1.3}.pt-cta small{display:block;font-size:14.5px;opacity:.92;word-break:keep-all}
  .pt-cta em{flex:none;font-style:normal;font-weight:800;font-size:15px;background:#fff;color:#4c2fc4;border-radius:12px;padding:9px 12px}`;
  document.head.appendChild(st);
  const myApts = (me) => {
    const s = new Set();
    if (me.aptId && me.status === 'approved') s.add(me.aptId);
    (me.memberships || []).forEach((m) => { if (m.status === 'approved' && m.aptId) s.add(m.aptId); });
    return s;
  };
  const isTr = (me) => (me.role === 'trainer' && me.status === 'approved') || (me.memberships || []).some((m) => m.role === 'trainer' && m.status === 'approved');
  function add() {
    try {
      const me = window.Session && Session.get && Session.get();
      if (!me || document.querySelector('.pt-cta')) return;
      const h = ((location.hash || '#/home').replace(/^#\/?/, '').split(/[/?]/)[0]) || 'home';
      if (h !== 'home') return;
      const aps = (window.db && db().apartments) || [];
      const mine = myApts(me), on = aps.filter((a) => mine.has(a.id) && a.ptOn);
      const tr = isTr(me);
      if (!on.length) return;
      const html = `<a class="pt-cta" href="/pt${on.length === 1 ? '?apt=' + encodeURIComponent(on[0].id) : ''}"><span class="ic">🧘</span><span class="grow"><b>${tr ? 'PT·필라테스 레슨' : 'PT·필라테스 예약'}</b><small>${tr ? '내 시간표 보기, 레슨 시간 열기' : '강사님이 열어 둔 시간을 골라 바로 예약해요'}</small></span><em>${tr ? '열기' : '예약'}</em></a>`;
      const pc = document.querySelector('.pass-cta'), anchor = (pc && (pc.closest('.qr-duo') || pc)) || document.querySelector('.page-title');
      if (!anchor) return;
      anchor.insertAdjacentHTML('afterend', html);
    } catch (e) { /* 홈 버튼은 없어도 앱은 그대로 돌아가요 */ }
  }
  // 체험(OT) 회원: 강사·관리자 홈에 "체험 회원" 버튼 (누르면 /ot)
  function addOt() {
    try {
      const me = window.Session && Session.get && Session.get();
      if (!me || document.querySelector('.ot-cta')) return;
      const h = ((location.hash || '#/home').replace(/^#\/?/, '').split(/[/?]/)[0]) || 'home';
      if (h !== 'home') return;
      const trA = new Set([...(me.role === 'trainer' && me.status === 'approved' && me.aptId ? [me.aptId] : []), ...(me.memberships || []).filter((m) => m.status === 'approved' && ['trainer', 'staff'].includes(m.role)).map((m) => m.aptId)]);
      if (me.role === 'staff' && me.status === 'approved' && me.aptId) trA.add(me.aptId);
      const ps = ((window.db && db().liteProgs) || []).filter((p) => p && !p.hidden && trA.has(p.aptId) && (p.ot === true || /체험|OT/i.test(String(p.name || ''))));
      if (!ps.length) {
        // 강사 계정은 프로그램 목록을 직접 못 읽어요. 서버에 한 번 물어보고(창을 닫을 때까지 기억) 체험 프로그램이 있으면 버튼을 보여요
        if (!trA.size || !window.AH || !AH.fn) return;
        const ck = 'ah_ot_has_' + me.id; let c = null; try { c = sessionStorage.getItem(ck); } catch (e) { c = null; }
        if (c !== '1') {
          if (c === '0' || addOt.busy) return;
          addOt.busy = 1;
          AH.fn('lite', { op: 'otList' }).then((j) => { const has = !!(j && j.progs && j.progs.length); try { sessionStorage.setItem(ck, has ? '1' : '0'); } catch (e) { /* 저장이 안 돼도 괜찮아요 */ } addOt.busy = 0; if (has) addOt(); }).catch(() => { addOt.busy = 0; });
          return;
        }
      }
      const tr = isTr(me) && !(me.memberships || []).some((m) => m.role === 'staff' && m.status === 'approved') && me.role !== 'staff';
      const html = `<a class="pt-cta ot-cta" href="/ot" style="background:linear-gradient(135deg,#0f5fae,#1677d2);box-shadow:0 6px 18px rgba(22,119,210,.25)"><span class="ic">🏋️</span><span class="grow"><b>${tr ? '내 체험 회원 · OT 시간표' : '체험 회원 배정 · OT 시간표'}</b><small>${tr ? '회원에게 연락하고 OT 시간표에서 수업 시간을 확정해요' : '체험 신청자를 강사에게 나누고 OT 일정을 한눈에 봐요'}</small></span><em style="color:#0f5fae">열기</em></a>${tr ? `<a class="pt-cta ot-cta mc-cta" href="/mcontract?new=1" style="background:linear-gradient(135deg,#0b7a5a,#12a37a);box-shadow:0 6px 18px rgba(18,163,122,.25)"><span class="ic">🧾</span><span class="grow"><b>수강 계약서 쓰기</b><small>상담 후 회원님과 같이 보고 서명해요</small></span><em style="color:#0b7a5a">열기</em></a>` : ''}`;
      const pt = document.querySelector('.pt-cta:not(.ot-cta)'), pc = document.querySelector('.pass-cta'), anchor = pt || (pc && (pc.closest('.qr-duo') || pc)) || document.querySelector('.page-title');
      if (!anchor) return;
      anchor.insertAdjacentHTML('afterend', html);
    } catch (e) { /* 버튼은 없어도 앱은 그대로 돌아가요 */ }
  }
  const r = App.render;
  App.render = function () { const x = r.apply(this, arguments); setTimeout(add, 60); setTimeout(addOt, 80); return x; };
  window.addEventListener('hashchange', () => { setTimeout(add, 140); setTimeout(addOt, 160); });
  setTimeout(add, 1300); setTimeout(addOt, 1350);
})();
