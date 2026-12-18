// 회원 수강 계약서 안내: 서명할 수강 계약서가 있으면 앱을 열 때 한 번 알려 줘요(닫을 수 있어요, 창을 닫을 때까지 한 번만)
(function () {
  if (!window.App || window.AHMc1) return; window.AHMc1 = 1;
  let tries = 0;
  const inPv = () => { try { return !!sessionStorage.getItem('apthome_preview'); } catch (e) { return false; } };
  async function check() {
    const m = window.Session && Session.get && Session.get();
    if (!m || !m.id) { if (++tries < 30) setTimeout(check, 800); return; }
    if (m.role === 'admin' || inPv() || !window.AH || !AH.fn) return;
    const k = 'ah_mc_seen_' + m.id;
    try { if (sessionStorage.getItem(k)) return; sessionStorage.setItem(k, '1'); } catch (e) { /* 저장이 안 돼도 괜찮아요 */ }
    let j = null; try { j = await AH.fn('lite', { op: 'mcMine' }); } catch (e) { return; }
    const P = (j && j.pend) || []; if (!P.length) return;
    // 강사 계약서 서명 창이 떠 있으면 그게 먼저예요
    if (window.__todoGate === 2) return;
    const e = window.esc || ((s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c])));
    const html = `<div style="text-align:center;padding:6px 4px 2px"><div style="font-size:44px">🧾</div><p style="font-size:17px;line-height:1.6;margin:8px 0 0;word-break:keep-all"><b>${e(P[0].title || P[0].aptName + ' 수강 계약서')}</b>가 도착했어요.<br>내용을 확인하고 서명해 주세요.</p>${P.length > 1 ? `<p style="font-size:14px;color:#667085;margin:6px 0 0">서명할 계약서가 ${P.length}개 있어요</p>` : ''}</div>`;
    try { openModal('수강 계약서가 도착했어요', html, { footer: `<a class="btn primary block" href="${P.length > 1 ? '/mcontract' : '/mcontract?id=' + encodeURIComponent(P[0].id)}" style="min-height:54px;display:flex;align-items:center;justify-content:center;font-size:17px">계약서 읽고 서명하기</a>` }); } catch (err) { /* 창을 못 띄워도 알림으로 받아요 */ }
  }
  setTimeout(check, 2600);
})();
