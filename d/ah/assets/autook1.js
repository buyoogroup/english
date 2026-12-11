// 입주민은 가입하면 바로 승인돼요(강사·관계자·외부인은 지금처럼 운영사 승인). 승인 대기 중인 입주민이 들어오면 한 번 서버에서 승인을 마쳐요
(function () {
  if (!window.App || window.AHAutoOk) return; window.AHAutoOk = 1;
  let tries = 0, busy = false, done = false;
  const inPv = () => { try { return !!sessionStorage.getItem('apthome_preview'); } catch (e) { return false; } };
  async function check() {
    if (done || busy) return;
    const m = window.Session && Session.get && Session.get();
    if (!m || !m.id) { if (++tries < 40) setTimeout(check, 800); return; }
    if (inPv() || !window.AH || !AH.fn) return;
    if (m.status !== 'pending' || m.role !== 'resident' || ['trainer', 'staff'].includes(m.requestedRole) || m.outsider === true || !m.aptId) { done = true; return; }
    busy = true;
    let j = null; try { j = await AH.fn('account', { op: 'selfApprove' }); } catch (e) { busy = false; return; }
    busy = false; done = true;
    if (!j || !j.ok) return;
    try { m.status = 'approved'; m.autoApproved = true; m.approvedAt = new Date().toISOString(); const u = window.byId && byId('users', m.id); if (u) Object.assign(u, { status: 'approved', autoApproved: true, approvedAt: m.approvedAt }); } catch (e) {}
    try { if (AH.pull) await AH.pull(['users']); } catch (e) {}
    try { App.render(); } catch (e) {}
    try { toast('가입이 완료됐어요. 이제 모든 기능을 쓸 수 있어요'); } catch (e) {}
  }
  window.AHAutoOkNow = () => { done = false; check(); };
  setTimeout(check, 1200);
  // 가입 직후에도 한 번 더 확인해요
  window.addEventListener('hashchange', () => { if (!done) setTimeout(check, 600); });
  setInterval(() => { if (!done) check(); }, 3000);
})();
