/* 아파트홈: 입주민이 수업 강사님께 바로 질문해요.
   강사님 번호는 그 수업을 신청(대기 포함)한 분께만 보여요. 운영사도 모든 질문을 함께 보고, 운영사가 답하면 "운영사 답변"으로 나가요. */
(function () {
  if (window.U10Coach || !window.App) return; window.U10Coach = true;
  const st = document.createElement('style');
  st.textContent = `
.ask-card.k-coach>span{background:#f4f3ff;color:#6941c6}.ask-card.k-trainer>span{background:#fffaeb;color:#b54708}
.c10-l{display:flex;flex-direction:column;gap:10px}
.c10-c{border:1.5px solid #dbe6f1;border-radius:16px;padding:14px;background:#fff}
.c10-c>b{display:block;font-size:17px;word-break:keep-all}.c10-c>small{display:block;color:#5b6475;font-size:13.5px;margin-top:2px;word-break:keep-all}
.c10-t{display:flex;align-items:center;flex-wrap:wrap;gap:8px;margin:10px 0;padding:10px 12px;border-radius:12px;background:#f4f3ff;font-weight:800;color:#3e1c96;font-size:15px}
.c10-t a{margin-left:auto;padding:7px 12px;border-radius:999px;background:#1677d2;color:#fff;text-decoration:none;font-size:14px;white-space:nowrap}
.c10-t span.no{margin-left:auto;font-size:12.5px;font-weight:600;color:#5b6475}
.c10-w{display:inline-block;margin-left:6px;padding:1px 8px;border-radius:999px;background:#fef0c7;color:#93370d;font-size:12px;font-weight:800;vertical-align:2px}
.c10-cats{display:flex;flex-wrap:wrap;gap:8px;margin:4px 0 12px}
.c10-cats label{cursor:pointer}.c10-cats input{position:absolute;opacity:0;pointer-events:none}
.c10-cats span{display:inline-block;padding:9px 14px;border-radius:999px;border:1.5px solid #cfd8e3;font-weight:800;font-size:15px;color:#344054;background:#fff}
.c10-cats input:checked+span{border-color:#6941c6;background:#f4f3ff;color:#53389e}
#c10F textarea{width:100%;min-height:120px;padding:12px 14px;border:1.5px solid #cfd8e3;border-radius:14px;font:inherit;font-size:16px;line-height:1.5;box-sizing:border-box}
.c10-n{font-size:13px;color:#5b6475;margin:10px 2px 0;line-height:1.5}
label.tcons{display:flex!important;align-items:flex-start;gap:10px;margin:10px 0 4px;padding:12px 14px;border-radius:14px;background:#f4f3ff;border:1.5px solid #d9d6fe;cursor:pointer}
label.tcons[hidden]{display:none!important}
label.tcons input{flex:none;width:24px!important;height:24px!important;margin:1px 0 0}
label.tcons b{display:block;font-size:15px;color:#3e1c96}label.tcons small{display:block;font-size:13px;color:#5b6475;font-weight:500;line-height:1.5;margin-top:2px}
`;
  document.head.appendChild(st);
  const E = (v) => (window.esc ? esc(v) : String(v == null ? '' : v).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c])));
  const ic = (n, s, c) => (window.icon ? icon(n, s, c) : '');
  const me = () => (window.Session && Session.get && Session.get()) || App.me || {};
  const rec = () => { const m = me() || {}; try { return (db().users || []).find((x) => x.id === m.id) || m; } catch (e) { return m; } };
  const isTr = () => { const m = rec() || {}; if (window.isAdmin && isAdmin(m)) return false; return m.role === 'trainer' || (m.memberships || []).some((x) => x.role === 'trainer' && x.status === 'approved'); };
  const apt = () => (window.ASK_APT ? ASK_APT() : (me().aptId || ''));
  const dg = (v) => String(v || '').replace(/\D/g, '');
  const CATS = ['수업 내용', '운동 방법', '준비물·복장', '결석·지각', '기타'];
  let LIST = [];

  // 강사 계정이면 "강사 문의(운영사에)"를 맨 위에, 수강생용 "강사님께 질문"은 그 아래에
  window.ASK_EXTRA = () => {
    const coach = `<button class="ask-card k-coach" data-act="coachAsk"><span>${ic('dumbbell', 26)}</span><div class="grow"><b>강사님께 질문</b><small>수업 내용, 운동 방법, 준비물, 결석 알림</small><em>내가 신청한 수업의 강사님이 답해요</em></div>${ic('right', 18, 'muted')}</button>`;
    const tr = `<button class="ask-card k-trainer" data-act="coachTr"><span>${ic('help', 26)}</span><div class="grow"><b>강사 문의 (운영사에)</b><small>휴강·대강, 시간·장소 변경, 수강생, 급여·정산</small><em>내 수업 화면의 질문함에서 보내고 답을 받아요</em></div>${ic('right', 18, 'muted')}</button>`;
    return isTr() ? tr + coach : coach;
  };

  async function openList() {
    openModal('강사님께 질문', '<p class="muted" style="text-align:center;padding:24px 0">내 수업을 불러오는 중이에요…</p>', { sheet: true });
    let j;
    try { j = await AH.fn('lite', { op: 'lookup', apt: apt() }); }
    catch (e) { return openModal('강사님께 질문', `<p style="padding:10px 0">${E(e.message || '불러오지 못했어요')}</p>`, { sheet: true }); }
    const seen = new Set();
    LIST = (j.list || []).filter((x) => x.teacher && !seen.has(x.progId) && seen.add(x.progId));
    const body = LIST.length ? `<div class="c10-l">${LIST.map((x, i) => `<div class="c10-c"><b>${E(x.prog)}${x.status === 'waiting' ? `<span class="c10-w">대기${x.waitingOrder ? ' ' + x.waitingOrder + '번' : ''}</span>` : ''}</b>${x.schedule ? `<small>🕒 ${E(x.schedule)}</small>` : ''}
        <div class="c10-t">🧑‍🏫 ${E(x.teacher.name || '담당')} 강사님${dg(x.teacher.phone).length >= 10 ? `<a href="tel:${dg(x.teacher.phone)}">📞 ${E(x.teacher.phone)}</a>` : '<span class="no">번호는 아직 공개 전이에요</span>'}</div>
        <button type="button" class="btn primary block" data-act="coachQ" data-i="${i}">이 수업 강사님께 질문하기</button></div>`).join('')}</div>
        <p class="c10-n">🔒 강사님 번호는 그 수업을 신청한 분께만 보여요. 수업 연락에만 써 주세요.<br>질문은 운영사도 함께 보고, 강사님이 바쁘면 운영사가 대신 답해 드려요.</p>`
      : `<p style="margin:6px 0 10px;font-size:16px;font-weight:700">신청한 수업이 아직 없어요</p><p class="muted">수업을 신청하면 그 수업 강사님께 바로 질문할 수 있어요. 지금 궁금한 점은 "커뮤니티 관리자 문의"로 보내 주세요.</p>`;
    openModal('강사님께 질문', body, { sheet: true });
  }

  Object.assign(App.ACT, {
    coachAsk() { if (location.hash !== '#/ask') { try { location.hash = '#/ask'; } catch (e) {} } setTimeout(openList, 80); },
    coachTr() { location.href = '/class#ask'; },
    coachQ(el) {
      const x = LIST[Number(el.dataset.i)]; if (!x) return;
      openModal(`${x.teacher.name || ''} 강사님께 질문`, `<form id="c10F" data-form="coachSend"><input type="hidden" name="app" value="${E(x.app)}">
        <p class="muted" style="margin:0 0 6px">${E(x.prog)}</p>
        <div class="c10-cats">${CATS.map((c, i) => `<label><input type="radio" name="category" value="${E(c)}" ${i ? '' : 'checked'}><span>${E(c)}</span></label>`).join('')}</div>
        <textarea name="body" required maxlength="1500" placeholder="예: 무릎이 안 좋은데 같이 해도 괜찮을까요?"></textarea>
        <p class="c10-n">답이 오면 알림으로 알려 드려요. 운영사도 함께 봐요.</p></form>`,
        { sheet: true, footer: '<button type="button" class="btn ghost" data-act="coachAsk">뒤로</button><button type="submit" class="btn primary" form="c10F">보내기</button>' });
      setTimeout(() => { const t = document.querySelector('#c10F textarea'); if (t) t.focus(); }, 250);
    },
  });
  Object.assign(App.FORM, {
    async coachSend(f) {
      const body = String(f.body || '').trim(); if (body.length < 2) return toast('물어볼 내용을 적어 주세요', 'err');
      const btn = document.querySelector('button[form="c10F"]'); if (btn) { if (btn.disabled) return; btn.disabled = true; btn.textContent = '보내는 중…'; }
      try {
        const j = await AH.fn('lite', { op: 'askCoach', apt: apt(), app: f.app, category: f.category, body });
        try { await AH.pull(['complaints']); } catch (e) {}
        closeModal(); toast(j.direct ? `${j.teacher || ''} 강사님께 보냈어요. 답이 오면 알려 드려요` : '보냈어요. 운영사가 강사님께 전하고 답해 드려요');
        if (location.hash !== '#/ask') location.hash = '#/ask'; else App.refresh();
      } catch (e) { if (btn) { btn.disabled = false; btn.textContent = '다시 보내기'; } toast(e.message || '보내지 못했어요', 'err'); }
    },
  });
  // 강사: 수강생에게 번호 공개 동의(필수). 동의해야 수강생 정보가 열려요. 기록은 서버에서 회원 정보에 남겨요
  const telOk = () => { const m = rec(); return !isTr() || !!m.telOpen; };
  async function markTel() {
    try { await AH.fn('lite', { op: 'telConsent' }); } catch (e) { return false; }
    try { const u = rec(); if (u && u.id) u.telOpen = u.telOpen || { at: new Date().toISOString(), ver: 1 }; } catch (e) {}
    try { if (AH.pull) await AH.pull(['users']); } catch (e) {}
    return true;
  }
  const wrapF = () => ['socialProfile', 'signup', 'addApt'].forEach((k) => {
    const f = App.FORM && App.FORM[k]; if (!f || f._tc) return;
    const g = async function (v) {
      const tr = v && v.reqRole === 'trainer';
      if (tr && !v.telOpen) { toast('강사로 가입하려면 번호 공개 동의에 체크해 주세요', 'err'); const c = document.querySelector('label.tcons'); if (c) c.scrollIntoView({ block: 'center' }); return; }
      const r = await f.apply(this, arguments);
      if (tr) setTimeout(markTel, 1500);
      return r;
    };
    g._tc = true; App.FORM[k] = g;
  });
  // 동의 창: 버튼 하나 ("동의하고 시작하기")
  function telGate(then) {
    App._telThen = then || null;
    openModal('강사님, 시작하기 전에', `<div style="text-align:center;font-size:44px;line-height:1;margin:4px 0 10px">📞</div><p style="margin:0 0 10px;font-size:17px;font-weight:800;text-align:center;word-break:keep-all">수강생과 연락할 수 있게 해 주세요</p>
      <p style="margin:0 0 8px;font-size:15.5px;line-height:1.6;word-break:keep-all">내 수업을 신청한 입주민과 대기자가 수업 문의를 위해 강사님 휴대폰 번호를 볼 수 있어요. 그 밖의 사람에게는 보이지 않아요.</p>
      <p class="c10-n" style="margin:0">동의하면 수강생 명단, 출석, 질문함, PT 예약이 열려요.</p>`,
      { sheet: true, footer: '<button type="button" class="btn primary block lg" data-act="u10Tel">동의하고 시작하기</button>' });
  }
  App.ACT.u10Tel = async (el) => {
    if (el) { el.disabled = true; el.textContent = '저장하는 중…'; }
    const ok = await markTel();
    if (!ok) { if (el) { el.disabled = false; el.textContent = '다시 누르기'; } return toast('저장하지 못했어요. 다시 눌러 주세요', 'err'); }
    try { closeModal(); } catch (e) {} toast('동의했어요. 이제 수강생 정보를 볼 수 있어요');
    const t = App._telThen; App._telThen = null; if (t) setTimeout(t, 150); else try { App.refresh(); } catch (e) {}
  };
  // 수강생 정보가 나오는 곳은 동의 뒤에만 열려요
  const gateA = () => ['openTrainerDesk', 'goScan'].forEach((k) => {
    const f = App.ACT && App.ACT[k]; if (!f || f._tg) return;
    const g = function (el) { if (!telOk()) return telGate(() => g(el)); return f.apply(this, arguments); };
    g._tg = true; App.ACT[k] = g;
  });
  const hooks = () => { wrapF(); gateA(); };
  hooks(); setInterval(hooks, 1500);
  // 로그인하면 맨 처음: 아직 동의하지 않은 강사에게 동의 창
  let tries = 0;
  const firstAsk = setInterval(() => {
    tries++;
    try {
      const m = rec(); if (tries > 60) return clearInterval(firstAsk);
      if (!m || !m.id || !window.db) return;
      if (telOk() || sessionStorage.getItem('apthome_preview')) return clearInterval(firstAsk);
      if (document.querySelector('#modal.open')) return;
      clearInterval(firstAsk); telGate();
    } catch (e) {}
  }, 1000);

  // 계정을 합친 분: 로그인하면 내 이메일을 하나 고르고, 한 번 더 확인한 뒤 합쳤다고 알려 드려요
  let PE = '';
  function pickStep1() {
    const u = rec(), o = (u.pickEmail && u.pickEmail.options) || []; if (!o.length) return;
    const cur = PE || (o.includes(String(me().email || '').toLowerCase()) ? String(me().email).toLowerCase() : o[0]);
    openModal('계정 확인', `<p style="margin:0 0 6px;font-size:16px;line-height:1.6;word-break:keep-all">${E(u.name || '')}님, 예전 커뮤니티 웰에 같은 분 계정이 두 개 있어서 <b>하나로 합쳐요</b>.</p>
      <p style="margin:0 0 12px;font-size:15px;color:#5b6475;word-break:keep-all">앞으로 쓸 내 이메일을 골라 주세요.</p>
      <form id="peF" class="c10-cats" style="flex-direction:column">${o.map((x) => `<label style="display:block"><input type="radio" name="em" value="${E(x)}" ${x === cur ? 'checked' : ''}><span style="display:block;padding:14px 16px;font-size:17px">${E(x)}</span></label>`).join('')}</form>`,
      { sheet: true, footer: '<button type="button" class="btn primary block lg" data-act="u10Pe1">다음</button>' });
  }
  App.ACT.u10Pe1 = () => { const f = document.getElementById('peF'); const v = f && f.em && f.em.value; if (!v) return toast('이메일을 골라 주세요', 'err'); PE = v;
    openModal('이 이메일이 맞나요?', `<p style="margin:0 0 10px;font-size:20px;font-weight:800;text-align:center;word-break:break-all">${E(v)}</p><p style="margin:0;font-size:15.5px;line-height:1.6;word-break:keep-all;text-align:center">이 이메일로 두 계정을 하나로 합쳐요.<br>신청 내역과 정보는 그대로 이어져요.</p>`,
      { sheet: true, footer: '<button type="button" class="btn ghost" data-act="u10Pe0">다시 고르기</button><button type="button" class="btn primary" data-act="u10Pe2">맞아요, 합쳐 주세요</button>' }); };
  App.ACT.u10Pe0 = () => pickStep1();
  App.ACT.u10Pe2 = async (el) => {
    if (el) { el.disabled = true; el.textContent = '합치는 중…'; }
    try { await AH.fn('lite', { op: 'pickEmail', email: PE }); } catch (e) { if (el) { el.disabled = false; el.textContent = '다시 누르기'; } return toast(e.message || '저장하지 못했어요', 'err'); }
    try { const u = rec(); delete u.pickEmail; u.email = PE; } catch (e) {}
    try { if (AH.pull) await AH.pull(['users']); } catch (e) {}
    openModal('계정을 하나로 합쳤어요', `<div style="text-align:center;font-size:44px;line-height:1;margin:4px 0 10px">✅</div><p style="margin:0;font-size:16px;line-height:1.6;text-align:center;word-break:keep-all">이제 <b>${E(PE)}</b> 계정 하나로 쓰시면 돼요.<br>예전 신청 내역과 정보는 그대로 있어요.</p>`,
      { sheet: true, footer: '<button type="button" class="btn primary block lg" data-act="closeModal">확인</button>' });
  };
  let peTries = 0;
  const peAsk = setInterval(() => {
    peTries++;
    try {
      if (peTries > 60) return clearInterval(peAsk);
      const m = rec(); if (!m || !m.id || !window.db) return;
      if (!m.pickEmail || sessionStorage.getItem('apthome_preview')) return clearInterval(peAsk);
      if (document.querySelector('#modal.open')) return;
      clearInterval(peAsk); pickStep1();
    } catch (e) {}
  }, 1000);

  // 입주민 홈: 프로그램 목록과 내 신청 내역은 서버에서 받아 와요 (입주민 화면은 전체 신청 기록을 직접 읽을 수 없어서)
  const CF = window.APTHOME_CONFIG || {};
  const PROG = {}, MINE = {};
  const boss = () => { const m = rec() || {}; return (window.isAdmin && isAdmin(m)) || m.role === 'admin'; };
  async function loadProgs(apt) {
    if (!apt || PROG[apt] === 'loading') return; PROG[apt] = 'loading';
    try {
      const r = await fetch(CF.supabaseUrl + '/functions/v1/lite?apt=' + encodeURIComponent(apt));
      const j = await r.json();
      PROG[apt] = (j.programs || []).map((p) => ({ id: p.id, aptId: apt, name: p.name, group: p.group, opt: p.opt, instructor: p.instructor, schedule: p.schedule, max: p.max, current: p.current, price: p.price, applyStart: p.applyStart, applyEnd: p.applyEnd, sort: p.sort, image: p.image, status: p.state === 'closed' ? 'closed' : '', hidden: false }));
    } catch (e) { PROG[apt] = []; }
    if (/^#\/home/.test(location.hash) || location.hash === '') try { App.refresh(); } catch (e) {}
  }
  async function loadMine(apt) {
    if (!apt || MINE[apt] === 'loading') return; MINE[apt] = 'loading';
    try { const j = await AH.fn('lite', { op: 'lookup', apt }); MINE[apt] = (j.list || []).filter((x) => !/cancel/.test(String(x.status || '')) && !x.hidden); }
    catch (e) { MINE[apt] = []; }
    if (/^#\/home/.test(location.hash) || location.hash === '') try { App.refresh(); } catch (e) {}
  }
  const hookR2 = () => {
    const R = window.R2; if (!R || R._c10) return; R._c10 = true;
    const ln = R.liteNow;
    R.liteNow = function (apt) {
      const D = db();
      if (boss() || (D.liteProgs || []).some((p) => p.aptId === apt)) return ln.apply(this, arguments);
      const c = PROG[apt]; if (!Array.isArray(c)) { loadProgs(apt); return '<section class="sec"><p class="muted" style="text-align:center;padding:14px 0">프로그램을 불러오는 중이에요…</p></section>'; }
      const kp = D.liteProgs, ka = D.liteApps; D.liteProgs = c; D.liteApps = [];
      try { return ln.apply(this, arguments); } finally { D.liteProgs = kp; D.liteApps = ka; }
    };
    const ml = R.myLite;
    R.myLite = function (apt) {
      if (boss() || sessionStorage.getItem('apthome_preview')) return ml.apply(this, arguments);
      const L = MINE[apt]; if (!Array.isArray(L)) { loadMine(apt); return ''; }
      if (!L.length) return '';
      const st = (x) => x.status === 'waiting' ? `<span class="chip amber">대기 ${x.waitingOrder || ''}번</span>` : `<span class="chip green">신청 완료</span>`;
      const tch = (x) => { const t = x.teacher; if (!t || !t.name) return ''; const ph = dg(t.phone);
        return `<div class="c10-t" style="margin:8px 0 0;padding:8px 10px;font-size:14px">🧑‍🏫 ${E(t.name)} 강사님${ph.length >= 10 ? `<a href="tel:${ph}" style="margin-left:auto">📞 전화</a>` : ''}<button type="button" class="btn xs outline" data-act="coachAsk" style="${ph.length >= 10 ? '' : 'margin-left:auto'}">질문</button></div>`; };
      return `<section class="sec"><div class="sec-head"><h3>내가 신청한 수업</h3>${L.length > 4 ? `<button class="link" data-act="coachAsk">전체 ${L.length}개</button>` : ''}</div><div class="list-card">${L.slice(0, 4).map((x) => `<div class="row-item" style="display:block"><div style="display:flex;align-items:center;gap:10px"><div class="grow" style="min-width:0"><b>${E(x.prog)}</b><small class="d-block">${E(x.schedule || '')}</small></div>${st(x)}</div>${tch(x)}</div>`).join('')}</div></section>`;
    };
  };
  hookR2(); setInterval(hookR2, 1500);
  // "내 예약" 창 맨 위에 내가 신청한 수업도 함께
  const mineHtml = (L) => L.length ? `<h4>내가 신청한 수업</h4><div class="list-card" style="margin-bottom:14px">${L.slice(0, 8).map((x) => `<div class="row-item"><span class="kind k-gx">${ic('clip', 16)}</span><div class="grow"><b>${E(x.prog)}</b><small>${E(x.schedule || '')}${x.teacher && x.teacher.name ? ' · ' + E(x.teacher.name) + ' 강사' : ''}</small></div>${x.status === 'waiting' ? `<span class="chip amber">대기 ${x.waitingOrder || ''}번</span>` : '<span class="chip green">신청 완료</span>'}</div>`).join('')}</div>` : '';
  const hookMB = () => {
    const f = App.ACT && App.ACT.openMyBookings; if (!f || f._c10) return;
    const g = async function () {
      const r = f.apply(this, arguments);
      if (boss() || sessionStorage.getItem('apthome_preview')) return r;
      const apt0 = apt(); if (!Array.isArray(MINE[apt0])) { try { const j = await AH.fn('lite', { op: 'lookup', apt: apt0 }); MINE[apt0] = (j.list || []).filter((x) => !/cancel/.test(String(x.status || '')) && !x.hidden); } catch (e) { MINE[apt0] = []; } }
      const b = document.querySelector('#modal.open .modal-body'); if (b && !b.querySelector('.c10-mb')) { const d = document.createElement('div'); d.className = 'c10-mb'; d.innerHTML = mineHtml(MINE[apt0]); b.prepend(d); }
      return r;
    };
    g._c10 = true; App.ACT.openMyBookings = g;
  };
  hookMB(); setInterval(hookMB, 1500);
  // 단지를 바꾸거나 다시 들어오면 새로 받아요
  window.addEventListener('focus', () => { Object.keys(MINE).forEach((k) => delete MINE[k]); Object.keys(PROG).forEach((k) => delete PROG[k]); });

  // 신청 카드에서 "강사님께 질문"을 누르고 들어온 경우
  try { if (sessionStorage.getItem('ah_coach')) { sessionStorage.removeItem('ah_coach'); let n = 0; const t = setInterval(() => { n++; if ((window.db && db().users && me().id) || n > 40) { clearInterval(t); if (n <= 40) App.ACT.coachAsk(); } }, 250); } } catch (e) {}
})();
