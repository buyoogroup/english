// 먼저 처리할 일: 총괄관리자·단지 관리자·강사가 앱을 열면, 아직 처리하지 않은 일을 먼저 보여 줘요.
// 처리하면 사라지고, 내 일이 아니면 다른 담당자에게 넘기면 더 이상 뜨지 않아요.
(function () {
  if (!window.App) return;
  const E = (v) => (window.esc ? esc(v) : String(v == null ? '' : v).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c])));
  const me = () => (window.Session && Session.get && Session.get()) || null;
  const ok = (m, r) => m && ((m.role === r && m.status === 'approved') || (m.memberships || []).some((x) => x.role === r && x.status === 'approved'));
  const isOp = (m) => !!m && (m.role === 'admin' || ok(m, 'staff'));
  const isTr = (m) => ok(m, 'trainer');
  const aptNm = (id) => { try { return (window.aptName && aptName(id)) || ''; } catch (e) { return ''; } };
  const ago = (s) => { const d = (Date.now() - Date.parse(s || 0)) / 6e4; if (!(d >= 0)) return ''; if (d < 60) return Math.max(1, Math.floor(d)) + '분 전'; if (d < 1440) return Math.floor(d / 60) + '시간 전'; return Math.floor(d / 1440) + '일 전'; };
  const st = document.createElement('style');
  st.textContent = `.td-bar{display:flex;align-items:center;gap:10px;width:100%;margin:0 0 12px;padding:13px 14px;border-radius:16px;background:#fff1f0;border:2px solid #fda29b;color:#912018;text-align:left;font:inherit;cursor:pointer}
  .td-bar .ic{flex:none;width:38px;height:38px;border-radius:12px;background:#d92d20;color:#fff;display:grid;place-items:center;font-size:19px}
  .td-bar b{flex:1;font-size:16.5px;line-height:1.35;word-break:keep-all}.td-bar b small{display:block;font-size:13.5px;font-weight:600;color:#b42318}.td-bar em{flex:none;font-style:normal;font-weight:800;font-size:14.5px;background:#d92d20;color:#fff;border-radius:10px;padding:8px 11px}
  .td-top{margin:0 0 12px;padding:12px 14px;border-radius:14px;background:#fef3f2;color:#7a271a;font-size:15px;line-height:1.55;word-break:keep-all}
  .td-it{border:1.5px solid #e4e7ec;border-radius:16px;padding:14px;margin-bottom:10px;background:#fff}
  .td-it .h{display:flex;align-items:center;gap:8px;margin-bottom:6px}.td-it .tag{flex:none;font-size:12.5px;font-weight:800;border-radius:99px;padding:3px 9px;background:#fee4e2;color:#b42318}.td-it .tag.a{background:#fef0c7;color:#93370d}.td-it .tag.q{background:#ebe9fe;color:#4a1fb8}
  .td-it .h small{flex:1;text-align:right;color:#667085;font-size:13px}
  .td-it .t{font-size:16.5px;font-weight:700;line-height:1.45;word-break:keep-all}.td-it .g{margin-top:4px;font-size:14px;color:#475467;line-height:1.5;word-break:keep-all}
  .td-it .bt{display:grid;grid-template-columns:1.25fr 1fr;gap:8px;margin-top:12px}.td-it .bt button{min-height:50px;border-radius:13px;font:inherit;font-weight:800;font-size:15.5px;cursor:pointer}
  .td-it .bt .go{background:#1677d2;color:#fff;border:0}.td-it .bt .ps{background:#fff;color:#344054;border:1.5px solid #d0d5dd}
  .td-pp{display:flex;align-items:center;gap:10px;padding:12px;border:1.5px solid #e4e7ec;border-radius:14px;margin-bottom:8px;cursor:pointer}.td-pp input{width:24px;height:24px;flex:none}
  .td-pp span{display:flex;flex-direction:column;min-width:0}.td-pp b{font-size:16px}.td-pp small{font-size:13.5px;color:#667085}.td-pp em{font-style:normal;font-size:12.5px;font-weight:700;color:#175cd3;background:#eef4ff;border-radius:99px;padding:1px 8px;margin-left:4px}
  .td-gt{margin:12px 0 6px;font-weight:800;font-size:14.5px;color:#344054}
  .td-memo{width:100%;height:50px;padding:0 12px;border-radius:12px;border:1.5px solid #d0d5dd;font:inherit;font-size:16px;margin-top:6px}
  .td-kv{margin:12px 0;border:1.5px solid #e4e7ec;border-radius:14px;overflow:hidden}.td-kv div{display:flex;gap:10px;padding:10px 12px;border-top:1px solid #f2f4f7;font-size:15px}.td-kv div:first-child{border-top:0}.td-kv span{flex:none;width:88px;color:#667085}.td-kv b{flex:1;min-width:0;word-break:break-all}
  .td-msg{margin:10px 0;padding:12px 14px;border-radius:14px;background:#f8fafc;border:1px solid #e4e7ec;font-size:15.5px;line-height:1.6;white-space:pre-wrap;word-break:keep-all}.td-msg p{margin:6px 0 0;font-weight:400}
  .td-b{margin:6px 0;padding:10px 12px;border-radius:12px;background:#f2f4f7;font-size:15px}.td-b.o{background:#eef4ff}.td-b small{display:block;color:#667085;font-size:12.5px;margin-bottom:2px}.td-b p{margin:0;white-space:pre-wrap}
  .td-ft{display:grid;grid-template-columns:1fr 1fr;gap:8px;width:100%}.td-ft .btn{min-height:50px;font-size:15.5px;margin:0}.td-ft .btn.primary{grid-column:1/-1;order:-1;min-height:56px;font-size:16.5px}.td-ft .btn:only-child{grid-column:1/-1}
  .td-done{text-align:center;padding:26px 10px}.td-done i{font-style:normal;font-size:44px}.td-done b{display:block;font-size:19px;margin-top:6px}`;
  document.head.appendChild(st);

  let QS = [], qAt = 0, shown = false, userClosed = false;
  // 검수 모드(입주민 화면 미리 보기)에서는 관리자 할 일 창·띠를 아예 안 보여 줘요
  const inPv = () => { try { return !!sessionStorage.getItem('apthome_preview'); } catch (e) { return false; } };
  // "나중에 할게요"를 누르면 그날은 창을 다시 띄우지 않아요(위쪽 띠로만 알려요)
  const kday = () => new Date(Date.now() + 9 * 36e5).toISOString().slice(0, 10);
  const laterKey = () => { const m = me(); return 'ah_td_later_' + (m && m.id || ''); };
  const laterToday = () => { try { return localStorage.getItem(laterKey()) === kday(); } catch (e) { return false; } };
  const setLater = () => { try { localStorage.setItem(laterKey(), kday()); } catch (e) {} };
  const keepUser = () => { userClosed = true; if (shown) setLater(); };
  const items = () => {
    const m = me(); if (!m) return [];
    const L = [];
    if (isOp(m) && window.U8Todo) { try { U8Todo().forEach((x) => L.push({ t: 'n', id: x.n.id, key: x.key, tag: x.k[1], cls: x.k[0] === 'red' ? '' : 'a', text: x.n.text, gd: x.gd, at: x.n.createdAt, apt: x.apt, cplx: !!x.c, n: x.n, real: x.real, c: x.c, u: x.u, p: x.p, tg: x.tg })); } catch (e) {} }
    QS.forEach((q) => { if (!L.some((x) => x.key === 'r:' + q.id)) L.push({ t: 'q', id: q.id, key: 'q:' + q.id, tag: '수강생 질문', cls: 'q', text: `${q.who ? q.who + '님 질문' : '질문'}${q.prog ? ' · ' + q.prog : ''}: ${q.title}`, gd: q.fwd ? '관리자가 확인을 부탁한 문의예요. 눌러서 답해 주세요.' : '눌러서 질문함에서 답해 주세요.', at: q.at, apt: q.aptId, aptN: q.apt, cplx: true, real: true, q }); });
    return L;
  };
  async function loadQs(force) {
    const m = me(); if (!m || !isTr(m) || !window.AH || !AH.fn) { QS = []; return; }
    if (!force && Date.now() - qAt < 5 * 60e3) return;
    qAt = Date.now();
    try { const j = await AH.fn('lite', { op: 'myTodo' }); if (j && Array.isArray(j.qs)) QS = j.qs; } catch (e) {}
  }
  function row(x) {
    return `<div class="td-it" data-key="${E(x.key)}"><div class="h"><span class="tag ${x.cls}">${E(x.tag)}</span><small>${E([x.aptN || aptNm(x.apt), ago(x.at)].filter(Boolean).join(' · '))}</small></div>
      <div class="t">${E(x.text)}</div>${x.gd ? `<div class="g">${x.gd}</div>` : ''}
      <div class="bt"><button type="button" class="go" data-act="tdView" data-k="${E(x.key)}">확인하기 ›</button><button type="button" class="ps" data-act="tdPass" data-k="${E(x.key)}">내 일이 아니에요<br><small style="font-weight:700">담당자에게 전달하기</small></button></div></div>`;
  }
  function open() {
    const L = items();
    if (!L.length) { try { closeModal(); } catch (e) {} toast('먼저 처리할 일을 모두 마쳤어요'); paintBar(); return; }
    shown = true;
    openModal(`먼저 처리할 일 ${L.length}건`, `<div class="td-top">아직 처리하지 않은 일이에요. <b>확인하기</b>를 눌러 내용을 먼저 보고 처리하세요.<br>내 일이 아니면 <b>담당자에게 전달하기</b>를 누르세요. 전달하면 이 창에 더 안 떠요.</div>${L.map(row).join('')}`,
      { sheet: true, footer: '<button type="button" class="btn ghost" data-act="tdLater">나중에 할게요</button>' });
  }
  App.ACT.tdOpen = () => open();

  // 확인하기: 내용을 먼저 보여 주고, 그다음 처리하러 가거나 확인 완료로 정리해요
  const kst = (iso) => { const t = Date.parse(iso || 0); if (isNaN(t)) return ''; const d = new Date(t + 9 * 36e5).toISOString(); return `${Number(d.slice(5, 7))}월 ${Number(d.slice(8, 10))}일 ${d.slice(11, 16)}`; };
  const uOf = (id) => { try { return (db().users || []).find((u) => u.id === id) || null; } catch (e) { return null; } };
  const tel = (v) => { const d = String(v || '').replace(/\D/g, ''); return d.length === 11 ? d.replace(/(\d{3})(\d{4})(\d{4})/, '$1-$2-$3') : String(v || ''); };
  const kv = (rows) => `<div class="td-kv">${rows.filter((r) => r[1]).map((r) => `<div><span>${E(r[0])}</span><b>${E(r[1])}</b></div>`).join('')}</div>`;
  function detail(x) {
    if (x.t === 'q') { const q = x.q || {}; return kv([['보낸 분', q.who], ['수업', q.prog], ['단지', q.apt], ['받은 때', kst(q.at)]]) + `<div class="td-msg">${E(q.title)}</div>`; }
    if (x.c) {
      const c = x.c, w = uOf(c.userId) || {}, T = (window.U8Thr ? U8Thr(c) : []);
      const msgs = T.length ? T.slice(-4).map((m) => `<div class="td-b ${m.by === 'user' ? 'u' : 'o'}"><small>${m.by === 'user' ? E(w.name || '보낸 분') : m.by === 'trainer' ? '강사님 답변' : '운영사 답변'} · ${E(kst(m.at))}</small><p>${E(m.text)}</p></div>`).join('') : '';
      return kv([['보낸 분', [w.name, w.dong ? w.dong + '동 ' + (w.ho || '') + '호' : ''].filter(Boolean).join(' · ')], ['연락처', tel(w.phone)], ['종류', c.category || (c.kind === 'coach' ? '강사님께 질문' : '문의')], ['수업', c.progName], ['받은 때', kst(c.createdAt)], ['지금 상태', c.status || '접수']])
        + `<div class="td-msg"><b>${E(c.title || '')}</b>${c.body && c.body !== c.title ? `<p>${E(c.body)}</p>` : ''}</div>${msgs ? `<p class="td-gt">주고받은 내용</p>${msgs}` : ''}`;
    }
    if (x.u) {
      const u = x.u, pm = (u.memberships || []).find((m) => m.status === 'pending') || {}, RL = { resident: '입주민', trainer: '강사', staff: '단지 관리자' };
      return kv([['이름', u.name], ['연락처', tel(u.phone)], ['단지', aptNm(pm.aptId || u.aptId)], ['동·호', (pm.dong || u.dong) ? (pm.dong || u.dong) + '동 ' + (pm.ho || u.ho || '') + '호' : ''], ['신청한 역할', RL[pm.role || u.requestedRole || u.role] || ''], ['소속', u.affiliation], ['가입한 때', kst(u.createdAt)]]);
    }
    if (x.p) { const p = x.p; return kv([['수업', p.name], ['단지', aptNm(p.aptId)], ['요일·시간', p.schedule || p.time || '']]); }
    if (x.tg && x.tg.claim) { const u = uOf(x.tg.claim) || {}; return kv([['강사', u.name], ['연락처', tel(u.phone)], ['소속', u.affiliation]]); }
    return `<div class="td-msg" style="background:#f9fafb;color:#475467">이 알림의 원래 글을 찾지 못했어요. 이미 지워졌거나 정리된 알림이에요.<br>내용만 확인하고 <b>확인했어요</b>를 누르면 목록에서 빠져요.</div>`;
  }
  App.ACT.tdView = (el) => {
    const x = items().find((i) => i.key === el.dataset.k); if (!x) return open();
    const goLab = x.t === 'q' ? '질문함에서 답하기' : (x.tg && (x.tg.reply ? '답장하러 가기' : x.tg.go)) || '처리하러 가기';
    const btns0 = x.real
      ? `<button type="button" class="btn ghost" data-act="tdOpen">목록으로</button><button type="button" class="btn outline" data-act="tdPass" data-k="${E(x.key)}">전달하기</button><button type="button" class="btn primary" data-act="tdGo" data-k="${E(x.key)}">${E(goLab)} ›</button>`
      : `<button type="button" class="btn ghost" data-act="tdOpen">목록으로</button>${x.tg && !x.c ? `<button type="button" class="btn outline" data-act="tdGo" data-k="${E(x.key)}">화면 열기</button>` : ''}<button type="button" class="btn primary" data-act="tdDone" data-k="${E(x.key)}">확인했어요</button>`;
    const btns = `<div class="td-ft">${btns0}</div>`;
    openModal('내용 확인', `<div class="td-it" style="border:0;padding:0"><div class="h"><span class="tag ${x.cls}">${E(x.tag)}</span><small>${E([x.aptN || aptNm(x.apt), ago(x.at)].filter(Boolean).join(' · '))}</small></div><div class="t">${E(x.text)}</div>${x.gd ? `<div class="g">${x.gd}</div>` : ''}</div>${detail(x)}`, { sheet: true, footer: btns });
  };
  App.ACT.tdDone = (el) => {
    const x = items().find((i) => i.key === el.dataset.k); if (!x || !x.n) return open();
    const now = new Date().toISOString(); x.n.opened = x.n.opened || now; x.n.checked = now; x.n.read = true;
    try { save(); } catch (e) {}
    toast('확인했어요. 목록에서 뺐어요');
    if (items().length) open(); else { try { closeModal(); } catch (e) {} }
    paintBar();
  };
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape') userClosed = true; }, true);
  document.addEventListener('click', (e) => { const t = e.target; if (t && t.closest && t.closest('#modal') && (t.closest('[data-act="closeModal"], .modal-close, .x, [aria-label="닫기"]') || t.id === 'modal')) keepUser(); }, true);
  App.ACT.tdLater = () => { userClosed = true; setLater(); try { closeModal(); } catch (e) {} toast('오늘은 창을 다시 띄우지 않을게요. 맨 위 빨간 띠를 누르면 언제든 볼 수 있어요'); paintBar(); };
  App.ACT.tdGo = async (el) => {
    userClosed = true;
    const x = items().find((i) => i.key === el.dataset.k); if (!x) return open();
    if (x.t === 'q') { location.href = `/class?q=${encodeURIComponent(x.id)}#q`; return; }
    try { if (window.AH && AH.loadAdmin) await AH.loadAdmin(); } catch (e) {}
    try { closeModal(); } catch (e) {}
    const h = (location.hash || '').replace(/^#\/?/, '');
    if (x.tg && x.tg.hash && !x.tg.reply && !x.tg.prog && !x.tg.uid && h === x.tg.hash) { try { App.render(); window.scrollTo(0, 0); } catch (e) {} if (!x.real && x.n) { x.n.opened = x.n.opened || new Date().toISOString(); try { save(); } catch (e) {} } toast('지금 보고 있는 화면이에요. 아래 목록에서 확인해 주세요'); paintBar(); return; }
    if (x.n && !x.real) { x.n.opened = x.n.opened || new Date().toISOString(); try { save(); } catch (e) {} }
    setTimeout(() => App.ACT.u8Go({ dataset: { id: x.id } }), 120);
  };
  App.ACT.tdPass = async (el) => {
    const x = items().find((i) => i.key === el.dataset.k); if (!x) return open();
    el.disabled = true;
    let j = {}; try { j = await AH.fn('lite', { op: 'todoPeople', apt: x.apt || '', tr: !!x.cplx }); } catch (e) { j = { error: '연결이 잠시 불안정해요. 다시 눌러 주세요' }; }
    el.disabled = false;
    if (!j || j.error) return toast((j && j.error) || '담당자 목록을 불러오지 못했어요');
    const P = j.people || [];
    if (!P.length) return toast('넘겨받을 담당자가 없어요. 총괄관리자에게 연락해 주세요');
    const grp = (r) => { const G = P.filter((p) => p.role === r); return G.length ? `<p class="td-gt">${r}</p>${G.map((p) => `<label class="td-pp"><input type="checkbox" name="tdTo" value="${E(p.id)}"><span><b>${E(p.name)} <em>${E(r)}</em></b>${p.aff ? `<small>${E(p.aff)}</small>` : ''}</span></label>`).join('')}` : ''; };
    openModal('담당자에게 전달하기', `<div class="td-it" style="background:#f9fafb"><div class="h"><span class="tag ${x.cls}">${E(x.tag)}</span><small>${E(x.aptN || aptNm(x.apt))}</small></div><div class="t">${E(x.text)}</div></div>
      <p class="td-top" style="background:#eef4ff;color:#1d3a6b">받을 사람을 고르세요. 받은 사람에게 알림이 가고, 그 사람의 처리할 일로 넘어가요.</p>
      ${grp('단지 관리자')}${grp('강사')}${grp('총괄관리자')}
      <p class="td-gt">한마디 남기기 <small style="font-weight:600;color:#667085">(안 써도 돼요)</small></p><input class="td-memo" id="tdMemo" maxlength="80" placeholder="예: 제 수업이 아니에요">`,
      { sheet: true, footer: `<button type="button" class="btn ghost" data-act="tdOpen">뒤로</button><button type="button" class="btn primary" data-act="tdPassGo" data-k="${E(x.key)}">전달하기</button>` });
  };
  App.ACT.tdPassGo = async (el) => {
    const x = items().find((i) => i.key === el.dataset.k); if (!x) return open();
    const to = [...document.querySelectorAll('#modal input[name=tdTo]:checked')].map((i) => i.value);
    if (!to.length) return toast('받을 사람을 골라 주세요');
    const note = ((document.getElementById('tdMemo') || {}).value || '').trim();
    el.disabled = true; el.textContent = '넘기는 중…';
    let j = {}; try { j = await AH.fn('lite', x.t === 'q' ? { op: 'todoPass', kind: 'q', id: x.id, to, note } : { op: 'todoPass', kind: 'n', nid: x.id, apt: x.apt || '', to, note }); } catch (e) { j = { error: '연결이 잠시 불안정해요. 다시 눌러 주세요' }; }
    if (!j || j.error) { el.disabled = false; el.textContent = '전달하기'; return toast((j && j.error) || '넘기지 못했어요'); }
    const names = (j.to || []).map((t) => t.name).join(', ');
    if (x.t === 'q') QS = QS.filter((q) => q.id !== x.id);
    else if (x.n) { x.n.passed = { at: new Date().toISOString(), to: (j.to || []).map((t) => t.name) }; x.n.read = true; }
    toast(`${names}님께 넘겼어요. 이제 이 일은 안 떠요`);
    if (items().length) open(); else { try { closeModal(); } catch (e) {} }
    paintBar();
  };

  // 홈·관리자 화면 맨 위에 "먼저 처리할 일 N건" 띠를 계속 보여 줘요
  function paintBar() {
    const old = document.querySelector('.td-bar'); const m = me();
    const n = m && !inPv() && (isOp(m) || isTr(m)) ? items().length : 0;
    if (!n) { if (old) old.remove(); return; }
    const html = `<button type="button" class="td-bar" data-act="tdOpen"><span class="ic">!</span><b>먼저 처리할 일 ${n}건<small>눌러서 하나씩 처리하거나 담당자에게 전달하세요</small></b><em>보기</em></button>`;
    if (old) { old.outerHTML = html; return; }
    const hero = document.querySelector('.r-main .hero-card'), ac = document.querySelector('.a-content'), rm = document.querySelector('.r-main');
    if (hero) hero.insertAdjacentHTML('beforebegin', html); else if (ac) ac.insertAdjacentHTML('afterbegin', html); else if (rm) rm.insertAdjacentHTML('afterbegin', html);
  }
  const r0 = App.render;
  App.render = function () { const v = r0.apply(this, arguments); setTimeout(paintBar, 80); return v; };

  // 앱을 열면 한 번: 할 일이 있으면 바로 보여 줘요
  window.__todoGate = 1;
  async function gate() {
    const m = me();
    if (!m || !m.id) { if (++gate.n < 20) return setTimeout(gate, 700); window.__todoGate = 0; return; }
    if ((!isOp(m) && !isTr(m)) || inPv()) { window.__todoGate = 0; return; }
    // 링크로 특정 화면에 바로 들어온 경우엔 그 일을 먼저 하게 둬요
    const h = (location.hash || '#/home').replace(/^#\/?/, '');
    const deep = /[?&](a|q|n|tl|al)=/.test(location.search) || (h && !/^(home|admin(\/(dashboard|all|check))?\/?)$/.test(h));
    try { if (isOp(m) && window.AH && AH.pull) await AH.pull(['notifications', 'complaints']); } catch (e) {}
    await loadQs(true);
    const L = items();
    if (!L.length || deep || shown || laterToday()) { window.__todoGate = 0; paintBar(); return; }
    paintBar();
    // 다른 창(실명 확인 등)이 떠 있으면 닫힐 때까지 기다렸다가 보여 줘요
    let w = 0; const wait = () => { if (shown) return; if (document.querySelector('#modal.open')) { if (++w < 240) setTimeout(wait, 1000); else window.__todoGate = 0; return; } if (!items().length) { window.__todoGate = 0; return; } window.__todoGate = 2; open(); paintBar(); keep(0); };
    // 첫 화면이 자리 잡으면서 창이 바로 닫혀 버리면(사람이 닫은 게 아니면) 한 번 더 띄워요
    const keep = (k) => setTimeout(() => { if (document.querySelector('#modal.open') || userClosed || k > 2) return; if (items().length) { open(); keep(k + 1); } }, 1800);
    wait();
  }
  window.AHTodoReload = async () => { await loadQs(true); paintBar(); return items().length; };
  gate.n = 0;
  setTimeout(gate, 1200);
  document.addEventListener('visibilitychange', async () => { if (document.visibilityState !== 'visible') return; await loadQs(false); paintBar(); });
})();
