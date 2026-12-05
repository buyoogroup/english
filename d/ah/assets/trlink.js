/* 아파트홈: 강사와 수업 연결은 관리자 승인으로
   - 강사: 로그인했는데 연결된 수업이 없으면 "내 수업 고르기" 창이 떠요. 고르고 요청하면 관리자가 승인해요.
   - 관리자: 알림을 누르면 강사가 고른 수업과 강사 정보를 보고 승인·반려해요. (이름이 같은 강사가 있어도 섞이지 않게) */
(function () {
  if (window.TrLink || !window.App) return; window.TrLink = true;
  const E = (s) => (window.esc ? esc(s) : String(s == null ? '' : s));
  const dg = (v) => String(v || '').replace(/\D/g, '');
  const me = () => (window.Session && Session.get && Session.get()) || App.me || {};
  const L = (c) => { try { return (db()[c] || []); } catch (e) { return []; } };
  const isTr = (u) => !!u && u.role !== 'admin' && ((u.role === 'trainer' && u.status === 'approved') || (u.memberships || []).some((m) => m.role === 'trainer' && m.status === 'approved'));
  const ymd = (d) => { const t = Date.parse(d || 0); if (!t) return ''; const k = new Date(t + 9 * 36e5).toISOString(); return Number(k.slice(5, 7)) + '월 ' + Number(k.slice(8, 10)) + '일'; };

  const st = document.createElement('style');
  st.textContent = `.tl-intro{margin:0 0 12px;padding:12px 14px;border-radius:14px;background:#f3f8ff;border:1px solid #cfe2f3;font-size:15px;line-height:1.55;color:#1d3b5c;word-break:keep-all}
.tl-apt{margin:14px 0 6px;font-size:14px;font-weight:800;color:#344054}
.tl-it{display:flex;gap:12px;align-items:flex-start;padding:12px;margin-bottom:8px;border-radius:14px;border:1.5px solid #e3e8ef;background:#fff;cursor:pointer}
.tl-it input{width:24px;height:24px;flex:none;margin-top:2px}.tl-it span{display:flex;flex-direction:column;min-width:0}.tl-it b{font-size:16px;word-break:keep-all}
.tl-it small{font-size:13.5px;color:#667085;word-break:keep-all}.tl-it em{font-style:normal;font-size:12.5px;font-weight:800;border-radius:99px;padding:1px 8px;margin-top:4px;align-self:flex-start}
.tl-it em.g{background:#e7f6ec;color:#067647}.tl-it em.o{background:#fff4e5;color:#9a5b00}.tl-it em.m{background:#eef4ff;color:#175cd3}
.tl-it.on{border-color:#1677d2;background:#f6faff}.tl-none{display:block;width:100%;margin-top:8px;min-height:48px;border-radius:14px;border:1.5px solid #d0d8e2;background:#fff;font:inherit;font-size:15.5px;font-weight:700;color:#475467;cursor:pointer}
.tl-pf{display:flex;gap:12px;padding:12px 14px;border-radius:14px;background:#f6f8fb;border:1px solid #e3e8ef;margin-bottom:10px}.tl-pf img{width:64px;height:80px;object-fit:cover;border-radius:10px;flex:none}
.tl-pf dl{display:grid;grid-template-columns:auto 1fr;gap:4px 10px;margin:0;font-size:14.5px;min-width:0}.tl-pf dt{color:#667085;font-weight:600}.tl-pf dd{margin:0;word-break:keep-all}.tl-pf a{color:#175cd3;font-weight:700}
.tl-warn{margin:0 0 10px;padding:10px 12px;border-radius:12px;background:#fff4e5;color:#93370d;font-size:14.5px;font-weight:700;word-break:keep-all}`;
  document.head.appendChild(st);

  /* ---------- 강사: 내 수업 고르기 ---------- */
  let asked = false;
  async function openPick(force) {
    let j; try { j = await AH.fn('lite', { op: 'trProgs' }); } catch (e) { return force && toast('수업 목록을 불러오지 못했어요. 잠시 뒤 다시 해 주세요'); }
    if (!j || (!force && !j.need)) return;
    const P = j.progs || [];
    if (!P.length) return force && toast('내 단지에 아직 등록된 수업이 없어요');
    const pend = j.claim && j.claim.status === 'pending';
    const by = {}; P.forEach((p) => { (by[p.apt] = by[p.apt] || []).push(p); });
    const item = (p) => `<label class="tl-it ${p.mine || p.guess || (pend && j.claim.ids.includes(p.id)) ? 'on' : ''}"><input type="checkbox" name="tlp" value="${E(p.id)}" ${p.mine || p.guess || (pend && j.claim.ids.includes(p.id)) ? 'checked' : ''} ${p.mine ? 'disabled' : ''}>
      <span><b>${E(p.name)}</b><small>${E([p.schedule, p.instructor ? '강사 이름: ' + p.instructor : ''].filter(Boolean).join(' · '))}</small>
      ${p.mine ? '<em class="m">이미 연결됐어요</em>' : p.guess ? '<em class="g">내 이름과 같아요</em>' : p.other ? '<em class="o">다른 강사가 맡고 있어요</em>' : ''}</span></label>`;
    openModal('내가 맡은 수업 고르기', `<p class="tl-intro">${pend ? '보낸 요청을 관리자가 확인하고 있어요. 고칠 게 있으면 다시 골라서 보내 주세요.' : '이름이 같은 강사가 있을 수 있어서, <b>내 수업을 직접 고르고 관리자 승인</b>을 받아요. 승인되면 신청자 명단과 수강생 질문을 볼 수 있어요.'}</p>
      ${Object.keys(by).map((a) => `${Object.keys(by).length > 1 ? `<p class="tl-apt">${E(a)}</p>` : ''}${by[a].map(item).join('')}`).join('')}
      <button type="button" class="btn primary block" data-act="tlSend" style="min-height:54px;font-size:17px;margin-top:8px">이 수업들로 승인 요청</button>
      <button type="button" class="tl-none" data-act="tlNone">아직 맡은 수업이 없어요</button>`, { sheet: true });
    document.querySelectorAll('#modal input[name=tlp]').forEach((x) => x.addEventListener('change', () => x.closest('.tl-it').classList.toggle('on', x.checked)));
  }
  App.ACT.tlSend = async function (el) {
    const ids = [...document.querySelectorAll('#modal input[name=tlp]:checked:not(:disabled)')].map((x) => x.value);
    if (!ids.length) return toast('맡은 수업을 하나 이상 골라 주세요');
    el.disabled = true; el.textContent = '보내는 중…';
    let j = {}; try { j = await AH.fn('lite', { op: 'trClaim', ids }); } catch (e) { j = { error: '연결이 잠시 불안정해요. 다시 눌러 주세요' }; }
    if (j.error) { el.disabled = false; el.textContent = '이 수업들로 승인 요청'; return toast(j.error); }
    closeModal(); toast('요청했어요. 관리자가 승인하면 알림으로 알려 드려요');
  };
  App.ACT.tlNone = async function () {
    try { await AH.fn('lite', { op: 'trClaim', none: true }); } catch (e) {}
    closeModal(); toast('알겠어요. 맡은 수업이 생기면 내 정보에서 다시 고를 수 있어요');
  };
  App.ACT.tlOpen = function () { openPick(true); };
  const iv = setInterval(() => {
    const m = me(); if (!(m && m.id && window.AH && AH.fn)) return;
    clearInterval(iv);
    const full = L('users').find((u) => u.id === m.id) || m;
    const q = new URLSearchParams(location.search);
    if (q.get('tl')) { try { history.replaceState(null, '', location.pathname + location.hash); } catch (e) {} return openPick(true); }
    if (!isTr(full) || asked) return;
    asked = true;
    try { if (sessionStorage.getItem('tl_ask')) return; sessionStorage.setItem('tl_ask', '1'); } catch (e) {}
    setTimeout(() => { if (!document.querySelector('#modal.open')) openPick(false); }, 1500);
  }, 700);
  setTimeout(() => clearInterval(iv), 60000);

  /* ---------- 관리자: 강사 수업 연결 승인 ---------- */
  const roleIn = (u, ap, r) => (u.role === r && u.status === 'approved' && u.aptId === ap) || (u.memberships || []).some((x) => x.aptId === ap && x.role === r && x.status === 'approved');
  const nzN = (v) => String(v || '').replace(/\s|강사|선생님?|트레이너|코치/g, '');
  App.ACT.a9Claim = async function (el) {
    const tid = el.dataset.tid;
    let t = L('users').find((u) => u.id === tid);
    if (!(t && t.progClaim) && window.AH && AH.pull) { try { await AH.pull(['users', 'liteProgs']); } catch (e) {} t = L('users').find((u) => u.id === tid); }
    if (!t) return toast('강사 정보를 찾지 못했어요');
    const pc = t.progClaim || {}, ids = pc.ids || [];
    const P = ids.map((id) => L('liteProgs').find((p) => p.id === id)).filter(Boolean);
    const tel = dg(t.phone), fmt = (x) => x.replace(/^(\d{3})(\d{3,4})(\d{4})$/, '$1-$2-$3');
    const aps = [...new Set(P.map((p) => p.aptId))];
    const twins = L('users').filter((u) => u.id !== t.id && nzN(u.name) && nzN(u.name) === nzN(t.name) && aps.some((ap) => roleIn(u, ap, 'trainer')));
    const tn = (id) => (L('users').find((u) => u.id === id) || {}).name || '예전 강사';
    const tids = (p) => (p.trainerIds && p.trainerIds.length ? p.trainerIds : p.trainerId ? [p.trainerId] : []);
    const stTxt = pc.status === 'pending' ? '' : pc.status === 'ok' ? `<p class="tl-warn" style="background:#e7f6ec;color:#067647">이미 승인했어요${pc.byName ? ' (' + E(pc.byName) + ')' : ''}</p>` : pc.status === 'no' ? '<p class="tl-warn">반려한 요청이에요</p>' : '';
    openModal('강사 수업 연결 확인', `${stTxt}<div class="tl-pf">${t.photo || t.profileImg ? `<img src="${E(t.photo || t.profileImg)}" alt="">` : ''}<dl>
      <dt>강사</dt><dd><b>${E(t.name || '')}</b>${t.affiliation ? ' · ' + E(t.affiliation) : ''}</dd>
      <dt>전화</dt><dd>${tel ? `<a href="tel:${E(tel)}">${E(fmt(tel))}</a>` : '번호 없음'}</dd>
      ${(t.specialties || []).length ? `<dt>분야</dt><dd>${E(t.specialties.join(', '))}</dd>` : ''}${t.years ? `<dt>경력</dt><dd>${E(t.years)}</dd>` : ''}
      ${t.createdAt ? `<dt>가입</dt><dd>${E(ymd(t.createdAt))}</dd>` : ''}${pc.at ? `<dt>요청</dt><dd>${E(ymd(pc.at))}</dd>` : ''}</dl></div>
      ${twins.length ? `<p class="tl-warn">⚠️ 같은 이름의 강사가 ${twins.length}명 더 있어요 (${twins.map((u) => E(fmt(dg(u.phone)) || '번호 없음')).join(', ')}). 전화번호로 본인이 맞는지 확인해 주세요.</p>` : ''}
      <p class="tl-apt">이 강사가 맡는다고 고른 수업 ${P.length}개</p>
      ${P.length ? P.map((p) => `<label class="tl-it on"><input type="checkbox" name="tlo" value="${E(p.id)}" checked ${pc.status !== 'pending' ? 'disabled' : ''}><span><b>${E(p.name)}</b><small>${E([window.aptName ? aptName(p.aptId) : '', p.schedule, p.instructor ? '강사 이름: ' + p.instructor : ''].filter(Boolean).join(' · '))}</small>
        ${tids(p).length ? `<em class="${tids(p).includes(t.id) ? 'm' : 'o'}">${tids(p).includes(t.id) ? '이미 연결됨' : '지금 담당: ' + E(tids(p).map(tn).join(', '))}</em>` : ''}</span></label>`).join('') : '<p class="muted">고른 수업이 없어요</p>'}
      ${pc.status === 'pending' ? `<button type="button" class="btn primary block" data-act="tlOk" data-tid="${E(t.id)}" style="min-height:54px;font-size:17px;margin-top:8px">✓ 맞아요, 승인</button>
      <button type="button" class="tl-none" data-act="tlNo" data-tid="${E(t.id)}">아니에요, 반려</button>` : ''}`, { sheet: true });
  };
  App.ACT.tlOk = async function (el) {
    const ids = [...document.querySelectorAll('#modal input[name=tlo]:checked')].map((x) => x.value);
    if (!ids.length) return toast('승인할 수업을 골라 주세요');
    el.disabled = true; el.textContent = '저장하는 중…';
    let j = {}; try { j = await AH.fn('lite', { op: 'trClaimOk', tid: el.dataset.tid, ids }); } catch (e) { j = { error: '연결이 잠시 불안정해요. 다시 눌러 주세요' }; }
    if (j.error) { el.disabled = false; el.textContent = '✓ 맞아요, 승인'; return toast(j.error); }
    try { await AH.pull(['users', 'liteProgs']); } catch (e) {}
    closeModal(); toast(`수업 ${j.n}개를 연결했어요. 강사에게 알림이 갔어요`); try { App.refresh(); } catch (e) {}
  };
  App.ACT.tlNo = async function (el) {
    if (!confirm('이 요청을 반려할까요? 강사에게 알림이 가요')) return;
    let j = {}; try { j = await AH.fn('lite', { op: 'trClaimNo', tid: el.dataset.tid }); } catch (e) { j = { error: '연결이 잠시 불안정해요' }; }
    if (j.error) return toast(j.error);
    try { await AH.pull(['users']); } catch (e) {}
    closeModal(); toast('반려했어요'); try { App.refresh(); } catch (e) {}
  };
  /* ---------- 승인 기다리는 분: 단지 관리자·총괄관리자에게 승인 요청 ---------- */
  const st2 = document.createElement('style');
  st2.textContent = `.pending-bar{flex-wrap:wrap}.pending-bar .pb-ask{flex:1 0 100%;display:block;margin:8px 0 0;width:100%;min-height:46px;border-radius:12px;border:1.5px solid #f3c77a;background:#fff;color:#93370d;font:inherit;font-size:15.5px;font-weight:800;cursor:pointer}`;
  document.head.appendChild(st2);
  App.ACT.askApprove = async function (el) {
    el.disabled = true; const t0 = el.textContent; el.textContent = '보내는 중…';
    let j = {}; try { j = await AH.fn('lite', { op: 'askApprove' }); } catch (e) { j = { error: '연결이 잠시 불안정해요. 다시 눌러 주세요' }; }
    el.disabled = false; el.textContent = t0;
    if (j.error) return toast(j.error);
    const m = me(), body = `[아파트홈] 가입 승인 부탁드려요\n${j.apt || ''} · ${m.name || ''}님 (${j.role || '입주민'} 신청)\n연락처 ${String(m.phone || '').replace(/\D/g, '').replace(/^(\d{3})(\d{3,4})(\d{4})$/, '$1-$2-$3')}`;
    openModal('승인 요청을 보냈어요', `<p style="margin:0 0 12px;font-size:16px;line-height:1.6;word-break:keep-all">${E(j.apt || '단지')} 관리자와 운영사 휴대폰으로 <b>승인 요청 알림</b>을 보냈어요. 확인되면 알림으로 알려 드려요.</p>
      <p style="margin:0 0 10px;font-size:15px;color:#4b5b70;word-break:keep-all">급하시면 운영사에 문자도 보내 주세요. 아래 버튼을 누르면 내용이 채워진 문자가 열려요.</p>
      <a class="btn primary block" style="min-height:54px;font-size:17px;display:flex;align-items:center;justify-content:center" href="${/iPhone|iPad|iPod/i.test(navigator.userAgent) ? 'sms:/open?addresses=01094650199&body=' : 'sms:01094650199?body='}${encodeURIComponent(body)}">📨 운영사에 문자 보내기</a>`, { sheet: true });
  };
  /* ---------- 실명 받기: 관리자가 표시한 계정은 실명을 적어야 들어와요 ---------- */
  let rnOpen = false;
  function needRN() { const m = me(); if (!(m && m.id)) return false; const f = L('users').find((u) => u.id === m.id) || m; return f.needRealName === true; }
  function openRN() {
    if (rnOpen || !needRN()) return; rnOpen = true;
    openModal('실명을 적어 주세요', `<p class="tl-intro">관리자 계정은 누가 처리했는지 남기기 위해 <b>실명</b>으로 써야 해요. 한 번만 적으면 돼요.</p>
      <label style="display:block;font-weight:700;font-size:15.5px;margin:4px 0 6px">실명 (한글)</label>
      <input id="rnIn" type="text" inputmode="text" autocomplete="name" maxlength="5" placeholder="예: 홍길동" style="width:100%;min-height:54px;font-size:19px;padding:0 14px;border-radius:14px;border:1.5px solid #c9d6e3">
      <button type="button" class="btn primary block" data-act="rnSave" style="min-height:54px;font-size:17px;margin-top:12px">저장하고 들어가기</button>
      <button type="button" class="tl-none" data-act="logout">지금은 어려워요 · 로그아웃</button>`, { sheet: true, onClose: () => { rnOpen = false; setTimeout(() => { if (needRN()) openRN(); }, 250); } });
    setTimeout(() => { const i = document.getElementById('rnIn'); if (i) i.focus(); }, 200);
  }
  App.ACT.rnSave = async function (el) {
    const v = ((document.getElementById('rnIn') || {}).value || '').replace(/\s+/g, '');
    if (!/^[가-힣]{2,5}$/.test(v)) return toast('실명을 한글 2~5글자로 적어 주세요 (예: 홍길동)');
    el.disabled = true; el.textContent = '저장하는 중…';
    let j = {}; try { j = await AH.fn('lite', { op: 'realName', name: v }); } catch (e) { j = { error: '연결이 잠시 불안정해요. 다시 눌러 주세요' }; }
    if (j.error) { el.disabled = false; el.textContent = '저장하고 들어가기'; return toast(j.error); }
    const m = me(), f = L('users').find((u) => u.id === m.id); [m, f, App.me].forEach((x) => { if (x) { x.name = j.name; x.needRealName = false; } });
    rnOpen = false; closeModal(); toast(`${j.name}님, 저장했어요`); try { App.render(); } catch (e) {}
  };
  const rv = setInterval(() => { if (needRN() && !document.querySelector('#modal.open')) { clearInterval(rv); openRN(); } }, 1200);
  setTimeout(() => clearInterval(rv), 90000);
  // 관리자: 회원 카드의 "수정" 옆에 "실명 받기" (다음 로그인 때 실명을 적게 해요)
  App.ACT.a9RN = function (el) { const u = byId('users', el.dataset.id); if (!u) return; u.needRealName = !u.needRealName; try { save(); } catch (e) {} toast(u.needRealName ? `${u.name || ''}님이 다음에 들어올 때 실명을 적게 했어요` : '실명 받기를 껐어요'); try { App.refresh(); } catch (e) {} };
  const addRN = () => document.querySelectorAll('[data-act="aEditUser"][data-id]').forEach((b) => {
    if (b.dataset.rn) return; b.dataset.rn = '1'; const u = byId('users', b.dataset.id); if (!u || u.id === (me() || {}).id) return;
    const x = document.createElement('button'); x.type = 'button'; x.className = (b.className || 'btn sm outline').replace(/\bprimary\b/, 'outline'); x.dataset.act = 'a9RN'; x.dataset.id = u.id;
    x.textContent = u.needRealName ? '실명 받는 중 ✓' : '실명 받기'; b.insertAdjacentElement('afterend', x);
  });
  new MutationObserver(addRN).observe(document.body, { childList: true, subtree: true });
})();
