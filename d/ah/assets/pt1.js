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
  const r = App.render;
  App.render = function () { const x = r.apply(this, arguments); setTimeout(add, 60); return x; };
  window.addEventListener('hashchange', () => setTimeout(add, 140));
  setTimeout(add, 1300);
})();
