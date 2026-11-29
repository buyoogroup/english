/* (선택) 새 수업·모집 소식 받기 동의: 한 번만 묻고, 내 정보 수정에서 언제든 바꿀 수 있어요 */
(function () {
  if (window.User7) return; window.User7 = true;
  const meU = () => { const s = window.Session && Session.get && Session.get(); return s ? (byId('users', s.id) || s) : null; };

  async function setMkt(on, from) {
    const u = meU(); if (!u) return;
    const now = new Date().toISOString();
    Object.assign(u, { mktConsent: !!on, mktAt: now, mktAsked: true, mktFrom: from, updatedAt: now });
    try { save(); if (AH.remote && AH.remote.sync) await AH.remote.sync(); } catch (e) { console.error(e); }
  }

  /* 내 정보 수정 창에 동의 칸 넣기 */
  const ep = App.ACT && App.ACT.editProfile;
  if (ep) App.ACT.editProfile = function () {
    const r = ep.apply(this, arguments);
    const f = document.getElementById('pfForm'), u = meU();
    if (f && u && !f.querySelector('[name="mkt"]')) {
      const d = document.createElement('label');
      d.style.cssText = 'display:flex;gap:10px;align-items:flex-start;padding:14px;border-radius:14px;background:var(--surface2,#f5f8fb);cursor:pointer;margin-top:6px';
      d.innerHTML = '<input type="hidden" name="mktShown" value="1"><input type="checkbox" name="mkt" style="width:24px;height:24px;flex:none;margin:1px 0 0" ' + (u.mktConsent ? 'checked' : '') + '><span style="font-size:15.5px;font-weight:700;line-height:1.5">새 수업·모집 소식을 문자나 카톡으로 받을게요 (선택)<br><small style="font-weight:500;color:var(--sub,#667085)">체크를 풀면 더 이상 보내지 않아요</small></span>';
      const fine = f.querySelector('.fine'); f.insertBefore(d, fine || null);
    }
    return r;
  };
  const fp = App.FORM && App.FORM.editProfile;
  if (fp) App.FORM.editProfile = function (t) {
    const u = meU();
    if (u && t && t.mktShown && !!t.mkt !== (u.mktConsent === true)) Object.assign(u, { mktConsent: !!t.mkt, mktAt: new Date().toISOString(), mktAsked: true, mktFrom: 'profile' });
    return fp.apply(this, arguments);
  };

  /* 처음 한 번만 묻기 (입주민, 휴대폰 번호가 있고, 다른 창이 없을 때) */
  let tries = 0;
  function ask() {
    if (++tries > 20) return;
    try {
      if (sessionStorage.getItem('apthome_preview') || sessionStorage.getItem('u7_asked')) return;
      const u = meU();
      if (!u || !AH._full) return setTimeout(ask, 3000);
      if ((window.isAdmin && isAdmin(u)) || (u.role && u.role !== 'resident')) return;
      if (u.mktAsked || u.mktConsent === true) return;
      if (String(u.phone || '').replace(/\D/g, '').length < 10) return setTimeout(ask, 4000);
      const mw = document.getElementById('modal'); if (mw && mw.innerHTML.trim() && /open/.test(mw.className)) return setTimeout(ask, 4000);
      sessionStorage.setItem('u7_asked', '1');
      openModal('새 수업 소식, 받아 보실래요?', `<div style="text-align:center;padding:4px 2px 0">
        <div style="font-size:44px;line-height:1">📩</div>
        <p style="font-size:17px;line-height:1.6;margin:12px 0 6px;font-weight:700">우리 단지에 새 운동 수업이 열리거나<br>모집이 시작되면 문자·카톡으로 알려 드릴게요</p>
        <p style="font-size:14.5px;color:var(--sub,#667085);margin:0 0 18px">선택이에요. 받지 않아도 앱은 그대로 쓸 수 있고,<br>내 정보 수정에서 언제든 바꿀 수 있어요.</p>
        <button class="btn primary block" data-act="u7Yes" style="height:56px;font-size:17px">네, 받을게요</button>
        <button class="btn outline block" data-act="u7No" style="height:52px;font-size:16px;margin-top:10px">괜찮아요</button></div>`, { sheet: true });
    } catch (e) { console.error(e); }
  }
  Object.assign(App.ACT, {
    async u7Yes() { closeModal(); await setMkt(true, 'ask'); toast('새 수업 소식을 보내 드릴게요'); },
    async u7No() { closeModal(); await setMkt(false, 'ask'); toast('알겠어요. 보내지 않을게요'); },
  });
  setTimeout(ask, 6000);
})();
