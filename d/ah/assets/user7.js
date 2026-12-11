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
      // 신청·문의 중간에 끼어들지 않게: 첫 화면(홈)에서만, 창을 닫았으면 7일 동안은 다시 묻지 않아요
      try { if (Date.now() - Number(localStorage.getItem('u7_later') || 0) < 7 * 864e5) return; } catch (e) {}
      if (!/^#?\/?(home)?$/.test(location.hash || '')) return setTimeout(ask, 5000);
      const u = meU();
      if (!u || !AH._full) return setTimeout(ask, 3000);
      if ((window.isAdmin && isAdmin(u)) || (u.role && u.role !== 'resident')) return;
      if (u.mktAsked || u.mktConsent === true) return;
      if (String(u.phone || '').replace(/\D/g, '').length < 10) return setTimeout(ask, 4000);
      const mw = document.getElementById('modal'); if (mw && mw.innerHTML.trim() && /open/.test(mw.className)) return setTimeout(ask, 4000);
      sessionStorage.setItem('u7_asked', '1'); try { localStorage.setItem('u7_later', String(Date.now())); } catch (e) {}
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
  setTimeout(ask, 12000);
})();

/* 화면 다듬기: 단지 이름 두 줄로 다 보이게, 문의 내역 간격, 알림 중요도 색 */
(function () {
  if (window.U7UI) return; window.U7UI = true;
  const st = document.createElement('style'); st.id = 'u7css';
  st.textContent = `
.ask-list+.sec-head,.sec-head.mt{margin-top:28px}
.u7-sw{position:relative;display:block;min-width:0;flex:1 1 auto}
.u7-sw>select{position:absolute!important;inset:0;width:100%!important;height:100%!important;opacity:0;cursor:pointer;z-index:2}
.u7-nm{text-wrap:balance;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden;word-break:keep-all;overflow-wrap:anywhere;font-weight:800;line-height:1.22;padding-right:18px;background:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='12' height='12' viewBox='0 0 24 24' fill='none' stroke='%236b7280' stroke-width='3' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='m6 9 6 6 6-6'/%3E%3C/svg%3E") no-repeat right 2px center}
.r-apt .u7-nm{font-size:18px;color:var(--text,#0f1d33)}
.a-top-r .u7-sw{max-width:420px}
.a-top-r .u7-nm{font-size:16px;color:var(--pri,#1677d2)}
.r-top .r-apt{overflow:visible}
@media(max-width:480px){
  .r-top{align-items:center}
  .r-top .r-actions{gap:6px;flex:none}
  .r-top .inst-top,.r-top .r-actions .pill-btn{flex-direction:column;justify-content:center;gap:1px;height:auto;min-height:46px;min-width:50px;padding:5px 7px;border-radius:12px;font-size:11.5px;line-height:1.15}
  .r-top .inst-top svg,.r-top .r-actions .pill-btn svg{width:18px;height:18px}
  .r-apt .u7-nm{font-size:17px}
  .a-top-r .a7-help{display:none}
  .a-top-r .a6-topall{height:38px;padding:0 10px;font-size:14px}
  .a-top-r .u7-nm{font-size:15px}
}
.u7-nl{display:flex;flex-direction:column;gap:8px}
.u7-sum{display:flex;gap:8px;flex-wrap:wrap;margin:0 0 6px}
.u7-sum span{padding:6px 12px;border-radius:999px;font-size:14px;font-weight:800}
.u7-n{display:flex;gap:12px;align-items:flex-start;padding:14px 14px 14px 12px;border-radius:14px;background:#fff;border:1px solid #e4eaf1;border-left:5px solid #cbd5e1;text-decoration:none;color:inherit}
.u7-n .t{flex:1;min-width:0}
.u7-n .t b{display:block;font-size:15.5px;line-height:1.45;font-weight:700;word-break:keep-all;overflow-wrap:anywhere;color:#0f1d33}
.u7-n .t small{display:block;margin-top:3px;font-size:13.5px;color:#667085}
.u7-n .c{flex:none;padding:4px 9px;border-radius:999px;font-size:12.5px;font-weight:800;white-space:nowrap}
.u7-n.new .t b{font-weight:800}
.u7-n.new .t small::before{content:'새 알림 · ';color:#d92d20;font-weight:800}
.u7-n.red{border-left-color:#e5484d;background:#fff6f5}.u7-n.red .c,.u7-sum .red{background:#fee4e2;color:#b42318}
.u7-n.amber{border-left-color:#f5a524}.u7-n.amber .c,.u7-sum .amber{background:#fef0c7;color:#93370d}
.u7-n.green{border-left-color:#17b26a}.u7-n.green .c{background:#dcfae6;color:#067647}
.u7-n.blue{border-left-color:#1677d2}.u7-n.blue .c,.u7-sum .blue{background:#e0efff;color:#175cd3}
.u7-n.done{border-left-color:#d0d5dd;opacity:.75}.u7-n.done .c{background:#eef2f6;color:#475467}
.u7-n.gray .c{background:#eef2f6;color:#475467}
`;
  document.head.appendChild(st);

  /* 단지 이름: 고르는 칸은 그대로 두고, 위에 이름을 두 줄까지 보여 줘요 */
  // 단지 고르는 칸: 운영 중인 단지를 정해 둔 순서대로, 운영이 끝난 단지는 맨 아래 "지난 단지" 묶음으로
  function orderSel(sel) {
    const opts = [...sel.querySelectorAll('option')];
    const sig = opts.map((o) => o.value).join(',') + '|' + opts.map((o) => { const a = byId('apartments', o.value); return a && a.ended ? 1 : 0; }).join('');
    if (sel.dataset.u7o === sig) return;
    const keep = sel.value, ap = (o) => byId('apartments', o.value) || null;
    const ordv = (a) => (a && a.order !== undefined && a.order !== null && a.order !== '' ? Number(a.order) : 999);
    const head = opts.filter((o) => !ap(o)), body = opts.filter((o) => ap(o));
    const live = body.filter((o) => !ap(o).ended).sort((x, y) => ordv(ap(x)) - ordv(ap(y)) || x.textContent.localeCompare(y.textContent, 'ko'));
    const ended = body.filter((o) => ap(o).ended).sort((x, y) => x.textContent.localeCompare(y.textContent, 'ko'));
    sel.querySelectorAll('optgroup').forEach((g) => g.remove());
    head.concat(live).forEach((o) => sel.appendChild(o));
    const meU = (window.Session && Session.get && Session.get()) || {}, mgr = meU.role === 'admin' || meU.role === 'staff' || (meU.memberships || []).some((m) => m.role === 'staff' && m.status === 'approved');
    if (!mgr) { ended.filter((o) => o.value !== keep).forEach((o) => o.remove()); ended.splice(0, ended.length, ...ended.filter((o) => o.value === keep)); }
    if (ended.length) { const g = document.createElement('optgroup'); g.label = '지난 단지 (운영 종료)'; ended.forEach((o) => g.appendChild(o)); sel.appendChild(g); }
    sel.value = keep;
    sel.dataset.u7o = [...sel.querySelectorAll('option')].map((o) => o.value).join(',') + '|' + [...sel.querySelectorAll('option')].map((o) => { const a = byId('apartments', o.value); return a && a.ended ? 1 : 0; }).join('');
  }
  function wrapSel() {
    document.querySelectorAll('select.apt-select, select.a-apt').forEach((sel) => { try { orderSel(sel); } catch (e) {} });
    document.querySelectorAll('.r-apt select.apt-select, .a-top-r select.a-apt').forEach((sel) => {
      let sw = sel.parentElement;
      if (!sw.classList.contains('u7-sw')) {
        sw = document.createElement('span'); sw.className = 'u7-sw';
        sel.parentNode.insertBefore(sw, sel); sw.appendChild(sel);
        const nm = document.createElement('span'); nm.className = 'u7-nm'; nm.setAttribute('aria-hidden', 'true'); sw.insertBefore(nm, sel);
        sel.addEventListener('change', () => { const o = sel.options[sel.selectedIndex]; nm.textContent = o ? o.textContent : ''; });
      }
      const nm = sw.querySelector('.u7-nm'), o = sel.options[sel.selectedIndex], t = o ? o.textContent : '';
      if (nm && nm.textContent !== t) nm.textContent = t;
    });
  }
  let q = 0;
  new MutationObserver(() => { if (q) return; q = requestAnimationFrame(() => { q = 0; try { wrapSel(); } catch (e) {} }); }).observe(document.documentElement, { childList: true, subtree: true });
  wrapSel();

  /* 알림: 중요도에 따라 색을 나눠요 */
  const nk = (v) => String(v || '').replace(/\s/g, '');
  function kind(n) {
    const t = String(n.text || '');
    if (/승인 요청|가입 요청/.test(t)) {
      const m = t.match(/요청:\s*([^(\s]+)/), nm = m ? nk(m[1]) : '';
      const pend = (db().users || []).some((u) => nk(u.name) === nm && (u.status === 'pending' || (u.memberships || []).some((x) => x.status === 'pending')));
      return pend ? ['red', '승인 필요'] : ['done', '처리됨'];
    }
    if (/^새 (민원|문의|IT운영지원|커뮤니티|주문)|입금|요청:|대기/.test(t)) return ['amber', '확인 필요'];
    if (/취소|정지|해제|바뀌었어요|상태:/.test(t)) return ['amber', '확인해 주세요'];
    if (/승인됐어요|답변이 달렸어요|완료|확정|예약했어요/.test(t)) return ['green', '완료'];
    if (/^새 |좋아해요|댓글/.test(t)) return ['blue', '소식'];
    return ['gray', '알림'];
  }
  function notis(limit, dark) {
    // 검수 모드에서는 관리자 본인 알림(다른 단지 신청자 이름 등)을 보여 주지 않아요
    let pv = false; try { pv = !!sessionStorage.getItem('apthome_preview'); } catch (e) {}
    const me = (pv && App.me && App.me._preview ? App.me : (window.Session && Session.get && Session.get()) || App.me) || {};
    const list = (db().notifications || []).filter((a) => a.userId === me.id).slice(0, limit);
    const unread = new Set(list.filter((a) => !a.read).map((a) => a.id));
    list.forEach((a) => { a.read = true }); save();
    const ks = list.map(kind), cnt = (c) => ks.filter((k) => k[0] === c).length;
    const sum = [cnt('red') ? `<span class="red">승인 필요 ${cnt('red')}건</span>` : '', cnt('amber') ? `<span class="amber">확인 필요 ${cnt('amber')}건</span>` : '', unread.size ? `<span class="blue">새 알림 ${unread.size}개</span>` : ''].join('');
    const body = list.length ? `<div class="u7-nl">${sum ? `<div class="u7-sum">${sum}</div>` : ''}${list.map((a, i) => { const k = ks[i]; const tag = a.link ? 'a' : 'div'; return `<${tag} ${a.link ? `href="#/${esc(a.link)}" data-act="closeModal"` : ''} class="u7-n ${k[0]} ${unread.has(a.id) ? 'new' : ''}"><div class="t"><b>${esc(a.text)}</b><small>${ago(a.createdAt)}</small></div><span class="c">${k[1]}</span></${tag}>`; }).join('')}</div>`
      : '<p class="muted" style="text-align:center;padding:30px 0">새 알림이 없어요</p>';
    openModal('알림', body, dark ? {} : { sheet: true });
    App.refresh();
  }
  window.U7Notis = notis; window.U7Kind = kind;
  if (App.ACT && App.ACT.openNotis) App.ACT.openNotis = function () { notis(40, false); };
})();

/* 총괄관리자는 앱을 처음 열면 "전체 단지 한눈에" 화면부터 */
(function () {
  if (window.U7Land) return; window.U7Land = true;
  const h0 = location.hash || '';
  if (!/^(#\/?|#\/home)?$/.test(h0)) return;
  let tries = 0;
  (function go() {
    try {
      if (sessionStorage.getItem('u7_adm_land') || sessionStorage.getItem('apthome_preview')) return;
      const me = window.Session && Session.get && Session.get();
      if (!me) { if (++tries < 40) setTimeout(go, 150); return; }
      sessionStorage.setItem('u7_adm_land', '1');
      if (me.role === 'admin' && window.isAdmin && isAdmin(me) && /^(#\/?|#\/home)?$/.test(location.hash || '')) location.replace('#/admin/all');
    } catch (e) {}
  })();
})();
