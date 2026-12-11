// 계약서 먼저: 강사 계약서가 연결된 계정은 서명을 마쳐야 앱을 쓸 수 있어요(총괄관리자·검수 모드 제외)
(function () {
  if (!window.App || window.AHCtGate) return; window.AHCtGate = 1;
  let done = false, tries = 0;
  const inPv = () => { try { return !!sessionStorage.getItem('apthome_preview'); } catch (e) { return false; } };
  async function check() {
    if (done) return;
    const m = window.Session && Session.get && Session.get();
    if (!m || !m.id) { if (++tries < 30) setTimeout(check, 800); return; }
    if (m.role === 'admin' || inPv() || !window.AH || !AH.fn) { done = true; return; }
    done = true;
    let j = null; try { j = await AH.fn('lite', { op: 'ctMine' }); } catch (e) { return; }
    const P = (j && j.pend) || []; if (!P.length) return;
    window.__todoGate = 2;
    const show = () => {
      const html = `<div style="text-align:center;padding:6px 4px 2px"><div style="font-size:44px">📝</div><p style="font-size:17px;line-height:1.6;margin:8px 0 0;word-break:keep-all"><b>${(window.esc ? esc(P[0].aptName) : P[0].aptName)} 강사 계약서</b>가 도착했어요.<br>계약서를 읽고 서명하면 앱을 계속 쓸 수 있어요.</p><p style="font-size:14px;color:#667085;margin:8px 0 0">궁금한 점은 운영사(010-9465-0199)에 물어봐 주세요.</p></div>`;
      try { openModal('계약서 서명이 먼저 필요해요', html, { footer: `<a class="btn primary block" href="/contract?id=${encodeURIComponent(P[0].id)}" style="min-height:54px;display:flex;align-items:center;justify-content:center;font-size:17px">계약서 읽고 서명하기</a>` }); } catch (e) {}
      const md = document.getElementById('modal'); if (md) { md.classList.add('ct-must'); md.querySelectorAll('.modal-close,[data-act="closeModal"]').forEach((x) => { x.style.display = 'none'; }); }
    };
    show();
    // 창을 닫아도 다시 떠요(서명 전에는 앱을 못 써요)
    setInterval(() => { const md = document.getElementById('modal'); if (!md || !md.classList.contains('open') || !md.classList.contains('ct-must')) show(); }, 1500);
  }
  setTimeout(check, 1500);
})();
