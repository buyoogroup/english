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
.tl-it.on{border-color:#1677d2;background:#f6faff}
.tl-ser{margin:0 0 10px;padding:10px 10px 2px;border-radius:16px;background:#f8fafc;border:1.5px dashed #c7d7ea}.tl-ser .tl-it{margin-bottom:8px}
.tl-sh{display:flex;flex-wrap:wrap;align-items:center;gap:4px 8px;margin:0 2px 8px}.tl-sh b{font-size:15.5px;color:#0f1d33}.tl-sh small{flex:1;min-width:140px;font-size:13px;color:#667085}
.tl-sa{min-height:40px;padding:0 12px;border-radius:10px;border:0;background:#0f1d33;color:#fff;font:inherit;font-size:14px;font-weight:800;cursor:pointer}.tl-none{display:block;width:100%;margin-top:8px;min-height:48px;border-radius:14px;border:1.5px solid #d0d8e2;background:#fff;font:inherit;font-size:15.5px;font-weight:700;color:#475467;cursor:pointer}
.tl-pf{display:flex;gap:12px;padding:12px 14px;border-radius:14px;background:#f6f8fb;border:1px solid #e3e8ef;margin-bottom:10px}.tl-pf img{width:64px;height:80px;object-fit:cover;border-radius:10px;flex:none}
.tl-pf dl{display:grid;grid-template-columns:auto 1fr;gap:4px 10px;margin:0;font-size:14.5px;min-width:0}.tl-pf dt{color:#667085;font-weight:600}.tl-pf dd{margin:0;word-break:keep-all}.tl-pf a{color:#175cd3;font-weight:700}
.tl-npv{padding:12px;margin-bottom:8px;border-radius:14px;background:#fffbeb;border:1.5px solid #fcd34d}.tl-npv b{display:block;font-size:16px}.tl-npv small{display:block;font-size:13.5px;color:#713f12;margin-top:2px}.tl-npv p{margin:6px 0 0;font-size:14px;white-space:pre-wrap}
.tl-npt{margin:0 0 8px;font-size:14px;color:#475467;word-break:keep-all}
.tl-emp{margin:0 0 8px;font-size:14px;color:#667085}
.tl-nw{margin:4px 0 12px}.tl-nb{width:100%;min-height:52px;border-radius:14px;border:1.5px dashed #f59e0b;background:#fffbeb;color:#92400e;font:inherit;font-size:15.5px;font-weight:700;cursor:pointer}.tl-nb b{font-weight:900}
.tl-nf{display:grid;gap:10px}.tl-nfi{display:grid;gap:8px;padding:12px;border-radius:16px;background:#fffbeb;border:1.5px solid #fcd34d}
.tl-nfi label{display:grid;gap:4px;font-size:14px;font-weight:800;color:#713f12}.tl-nfi label i{font-style:normal;font-size:12px;color:#b45309;margin-left:4px}
.tl-nfi input,.tl-nfi textarea{width:100%;box-sizing:border-box;padding:12px;border-radius:12px;border:1.5px solid #e5d3a1;background:#fff;font:inherit;font-size:16px;font-weight:600;color:#0f172a}
.tl-n2{display:grid;grid-template-columns:1fr 1fr;gap:8px}.tl-nx{justify-self:end;border:0;background:none;color:#9a3412;font:inherit;font-size:13.5px;font-weight:700;text-decoration:underline;cursor:pointer}
.tl-nmore{min-height:46px;border-radius:12px;border:1.5px solid #fcd34d;background:#fff;color:#92400e;font:inherit;font-size:15px;font-weight:800;cursor:pointer}
.tl-warn{margin:0 0 10px;padding:10px 12px;border-radius:12px;background:#fff4e5;color:#93370d;font-size:14.5px;font-weight:700;word-break:keep-all}`;
  document.head.appendChild(st);

  /* ---------- 강사: 내 수업 고르기 ---------- */
  let asked = false;
  // 같은 수업인데 달·학기·연령만 다른 것들을 한 묶음으로 봐요 (예: 트니트니 엄마랑 아가랑 겨울 12~19개월 / 20~28개월)
  const serName = (p) => String(p.name || '').replace(/\d{1,2}\s*월(분)?/g, ' ').replace(/[(\[]?\s*\d+\s*[~\-]\s*\d+\s*개월\s*[)\]]?/g, ' ').replace(/\d+\s*개월\s*(이상|이하|부터)?/g, ' ')
    .replace(/(봄|여름|가을|겨울)\s*(학기)?/g, ' ').replace(/\d+\s*(기|학기|차)\b/g, ' ').replace(/[()\[\]·,]/g, ' ').replace(/\s+/g, ' ').trim();
  const serKey = (p) => (p.apt || '') + '|' + (p.group ? 'g:' + p.group : serName(p).toLowerCase().replace(/\s/g, ''));
  const SEEN = 'tl_sib_seen';
  async function openPick(force) {
    let j; try { j = await AH.fn('lite', { op: 'trProgs' }); } catch (e) { return force && toast('수업 목록을 불러오지 못했어요. 잠시 뒤 다시 해 주세요'); }
    if (!j) return;
    const P = j.progs || [], APTS = j.apts || [];
    if (!P.length && !APTS.length) return force && toast('내 단지에 아직 등록된 수업이 없어요');
    const pend = j.claim && j.claim.status === 'pending', pids = pend ? j.claim.ids || [] : [];
    // 내 수업과 같은 묶음인데 아직 연결 안 된 수업(새로 생긴 다음 달·다른 연령 반 등)
    const myKeys = new Set(P.filter((p) => p.mine).map(serKey));
    P.forEach((p) => { p.sib = !p.mine && !p.other && myKeys.has(serKey(p)); });
    let seen = []; try { seen = JSON.parse(localStorage.getItem(SEEN) || '[]'); } catch (e) {}
    const fresh = P.filter((p) => p.sib && !pids.includes(p.id) && !seen.includes(p.id));
    if (!force && !j.need && !fresh.length) return;
    const hasMine = P.some((p) => p.mine);
    const OFF = P.filter((p) => p.offer);
    const on = (p) => p.mine || p.offer || (!OFF.length && (p.guess || p.sib)) || pids.includes(p.id);
    const by = {}; APTS.forEach((a) => { by[a.name] = by[a.name] || []; }); P.forEach((p) => { (by[p.apt] = by[p.apt] || []).push(p); });
    const aidOf = (nm) => (APTS.find((a) => a.name === nm) || {}).id || '';
    const newBox = (a) => `<div class="tl-nw" data-apt="${E(aidOf(a))}"><button type="button" class="tl-nb">🆕 목록에 없는 <b>새로 열 수업</b>이에요</button><div class="tl-nf" hidden></div></div>`;
    const item = (p) => `<label class="tl-it ${on(p) ? 'on' : ''}"><input type="checkbox" name="tlp" value="${E(p.id)}" data-sk="${E(serKey(p))}" ${on(p) ? 'checked' : ''} ${p.mine ? 'disabled' : ''}>
      <span><b>${E(p.name)}</b><small>${E([p.schedule, p.instructor ? '강사 이름: ' + p.instructor : ''].filter(Boolean).join(' · '))}</small>
      ${p.mine ? '<em class="m">이미 연결됐어요</em>' : p.offer ? '<em class="g">관리자가 골라 둔 수업이에요</em>' : p.sib ? '<em class="g">내 수업과 같은 묶음이에요</em>' : p.guess ? '<em class="g">내 이름과 같아요</em>' : p.other ? '<em class="o">다른 강사가 맡고 있어요</em>' : ''}</span></label>`;
    const block = (list) => { const g = {}, order = []; list.forEach((p) => { const k = serKey(p); if (!g[k]) { g[k] = []; order.push(k); } g[k].push(p); });
      return order.map((k) => { const L2 = g[k]; if (L2.length < 2) return item(L2[0]);
        const free = L2.filter((p) => !p.mine && !p.other).length;
        return `<div class="tl-ser"><div class="tl-sh"><b>📦 ${E(L2[0].group || serName(L2[0]) || L2[0].name)}</b><small>같은 수업 ${L2.length}개 · 달·학기·연령만 달라요</small>${free ? `<button type="button" class="tl-sa" data-sk="${E(k)}">묶음 모두 고르기</button>` : ''}</div>${L2.map(item).join('')}</div>`; }).join(''); };
    const intro = OFF.length ? `관리자가 강사님 수업으로 <b>${OFF.length}개</b>를 골라 두었어요. <b>맞으면 아래 파란 단추만 누르면</b> 바로 연결돼요. 아닌 수업은 체크를 빼 주세요.`
      : j.waiting && !hasMine ? '가입 승인을 기다리는 동안 <b>내가 맡을 수업</b>을 미리 골라 두세요. 승인되면 바로 연결돼요. 같은 수업의 다른 달·연령 반은 <b>묶음으로 한 번에</b> 고르고, 목록에 없으면 <b>새로 열 수업</b>에 적어 주세요.'
      : fresh.length && !force ? `🆕 내 수업과 같은 묶음 수업이 <b>${fresh.length}개</b> 새로 있어요. 맞으면 그대로 승인 요청을 보내 주세요. 빠뜨리면 그 수업 명단과 질문을 못 봐요.`
      : pend ? '보낸 요청을 관리자가 확인하고 있어요. 고칠 게 있으면 다시 골라서 보내 주세요.'
      : hasMine ? '맡은 수업이 늘었으면 <b>더 골라서 승인 요청</b>을 보내 주세요. 이미 연결된 수업은 그대로 있어요. 같은 수업의 다른 달·연령 반은 묶음으로 한 번에 고를 수 있어요.'
      : '이름이 같은 강사가 있을 수 있어서, <b>내 수업을 직접 고르고 관리자 승인</b>을 받아요. 같은 수업의 다른 달·연령 반은 <b>묶음으로 한 번에</b> 골라 주세요. 승인되면 신청자 명단과 수강생 질문을 볼 수 있어요.';
    const must = !hasMine && !pend && !OFF.length;
    openModal(hasMine ? '맡은 수업 추가 신청' : j.waiting ? '가입 마지막 단계: 맡을 수업 고르기' : '내가 맡은 수업 고르기', `<p class="tl-intro">${intro}</p>
      ${Object.keys(by).map((a) => `${Object.keys(by).length > 1 || !by[a].length ? `<p class="tl-apt">${E(a)}</p>` : ''}${by[a].length ? block(by[a]) : '<p class="tl-emp">이 단지에는 아직 등록된 수업이 없어요</p>'}${newBox(a)}`).join('')}
      <button type="button" class="btn primary block" data-act="tlSend" style="min-height:54px;font-size:17px;margin-top:8px">${OFF.length ? '✓ 맞아요, 제 수업이에요' : hasMine ? '고른 수업 추가 승인 요청' : '이 수업들로 승인 요청'}</button>
      ${must ? '<button type="button" class="tl-none" data-act="tlNoList">목록에 제 수업이 없어요 (새로 열 수업 적기)</button>' : `<button type="button" class="tl-none" data-act="${hasMine ? 'tlLater' : 'tlNone'}">${hasMine ? '다음에 할게요' : '아직 맡은 수업이 없어요'}</button>`}`, { sheet: true });
    try { localStorage.setItem(SEEN, JSON.stringify([...new Set([...seen, ...fresh.map((p) => p.id)])].slice(-300))); } catch (e) {}
    const box = document.getElementById('modal');
    const sync = () => box.querySelectorAll('.tl-ser').forEach((sb) => { const bt = sb.querySelector('.tl-sa'); if (!bt) return; const xs = [...sb.querySelectorAll('input[name=tlp]:not(:disabled)')].filter((x) => !x.closest('.tl-it').querySelector('em.o')); bt.textContent = xs.length && xs.every((x) => x.checked) ? '묶음 모두 빼기' : '묶음 모두 고르기'; });
    box.querySelectorAll('input[name=tlp]').forEach((x) => x.addEventListener('change', () => {
      x.closest('.tl-it').classList.toggle('on', x.checked);
      // 하나를 고르면 같은 묶음(다른 강사가 맡지 않은 것)도 함께 골라요
      if (x.checked) { let n = 0; box.querySelectorAll(`input[name=tlp][data-sk="${CSS.escape(x.dataset.sk)}"]:not(:disabled)`).forEach((y) => { if (!y.checked && !y.closest('.tl-it').querySelector('em.o')) { y.checked = true; y.closest('.tl-it').classList.add('on'); n++; } }); if (n) toast(`같은 묶음 ${n}개도 함께 골랐어요. 아니면 빼 주세요`); }
      sync(); }));
    box.querySelectorAll('.tl-sa').forEach((bt) => bt.onclick = () => { const xs = [...box.querySelectorAll(`input[name=tlp][data-sk="${CSS.escape(bt.dataset.sk)}"]:not(:disabled)`)].filter((x) => !x.closest('.tl-it').querySelector('em.o')); const all = xs.every((x) => x.checked); xs.forEach((x) => { x.checked = !all; x.closest('.tl-it').classList.toggle('on', !all); }); sync(); });
    sync();
    // 새로 열 수업: 기본 정보 칸 (이름만 꼭, 나머지는 아는 만큼)
    const nf = () => `<div class="tl-nfi"><label><span>수업 이름 <i>꼭</i></span><input name="nn" maxlength="60" placeholder="예: 트니트니 엄마랑 아가랑 봄 12~19개월"></label>
      <label><span>요일·시간 <i>꼭</i></span><input name="ns" maxlength="60" placeholder="예: 수 10:10~10:50"></label>
      <div class="tl-n2"><label><span>대상 <i>꼭</i></span><input name="nt" maxlength="40" placeholder="예: 12~19개월, 성인"></label><label><span>시작 예정 <i>꼭</i></span><input name="nst" maxlength="20" placeholder="예: 3월, 1월 5일"></label></div>
      <div class="tl-n2"><label>정원<input name="nm" inputmode="numeric" maxlength="10" placeholder="예: 10명"></label><label>수강료<input name="np" maxlength="30" placeholder="예: 12만원(11회)"></label></div>
      <label>더 알릴 것<textarea name="nmo" rows="2" maxlength="300" placeholder="재료비, 준비물 등"></textarea></label><button type="button" class="tl-nx">이 칸 지우기</button></div>`;
    box.querySelectorAll('.tl-nw').forEach((w) => {
      const f = w.querySelector('.tl-nf'), b = w.querySelector('.tl-nb');
      const add = () => { f.insertAdjacentHTML('beforeend', nf()); const all = f.querySelectorAll('.tl-nfi'); const last = all[all.length - 1]; last.querySelector('.tl-nx').onclick = () => { last.remove(); if (!f.querySelector('.tl-nfi')) { f.hidden = true; b.hidden = false; } }; last.querySelector('[name=nn]').focus(); };
      b.onclick = () => { b.hidden = true; f.hidden = false; f.innerHTML = '<button type="button" class="tl-nmore">＋ 새 수업 하나 더</button>'; f.querySelector('.tl-nmore').onclick = () => { add(); f.appendChild(f.querySelector('.tl-nmore')); }; add(); f.appendChild(f.querySelector('.tl-nmore')); };
    });
  }
  App.ACT.tlSend = async function (el) {
    const ids = [...document.querySelectorAll('#modal input[name=tlp]:checked:not(:disabled)')].map((x) => x.value);
    const v = (r, n) => ((r.querySelector(`[name=${n}]`) || {}).value || '').trim();
    const newProgs = [...document.querySelectorAll('#modal .tl-nfi')].map((r) => ({ aptId: r.closest('.tl-nw').dataset.apt, name: v(r, 'nn'), schedule: v(r, 'ns'), target: v(r, 'nt'), start: v(r, 'nst'), max: v(r, 'nm'), price: v(r, 'np'), memo: v(r, 'nmo') }));
    const rows = [...document.querySelectorAll('#modal .tl-nfi')];
    for (let i = 0; i < newProgs.length; i++) {
      const x = newProgs[i], r = rows[i]; if (!(x.name || x.schedule || x.target || x.start || x.max || x.price || x.memo)) continue;
      const miss = [['nn', '수업 이름', x.name.length >= 2], ['ns', '요일·시간', x.schedule], ['nt', '대상', x.target], ['nst', '시작 예정', x.start]].find((m) => !m[2]);
      if (miss) { const f = r.querySelector(`[name=${miss[0]}]`); f && f.focus(); f && f.scrollIntoView({ block: 'center' }); return toast(`새로 열 수업의 ${miss[1]}을(를) 넣어 주세요`); }
    }
    const nps = newProgs.filter((x) => x.name.length >= 2 && x.schedule && x.target && x.start);
    if (!ids.length && !nps.length) return toast('맡은 수업을 고르거나, 새로 열 수업 이름을 넣어 주세요');
    el.disabled = true; el.textContent = '보내는 중…';
    let j = {}; try { j = await AH.fn('lite', { op: 'trClaim', ids, newProgs: nps }); } catch (e) { j = { error: '연결이 잠시 불안정해요. 다시 눌러 주세요' }; }
    if (j.error) { el.disabled = false; el.textContent = '다시 보내기'; return toast(j.error); }
    closeModal();
    if (j.linked) { toast(`수업 ${j.linked}개가 연결됐어요. 이제 신청자 명단과 출석부를 볼 수 있어요`); setTimeout(() => confirmBox(`수업 ${j.linked}개가 연결됐어요.\n지금 내 수업 화면에서 신청자 명단과 출석부를 볼까요?`, () => { location.href = '/class'; }, { ok: '내 수업 보기' }), 600); return; }
    toast('요청했어요. 관리자가 승인하면 알림으로 알려 드려요');
  };
  App.ACT.tlNone = async function () {
    try { await AH.fn('lite', { op: 'trClaim', none: true }); } catch (e) {}
    closeModal(); toast('알겠어요. 맡은 수업이 생기면 내 정보에서 다시 고를 수 있어요');
  };
  App.ACT.tlOpen = function () { openPick(true); };
  App.ACT.tlNoList = function () { const b = document.querySelector('#modal .tl-nw .tl-nb'); if (b && !b.hidden) b.click(); const f = document.querySelector('#modal .tl-nfi [name=nn]'); if (f) { f.scrollIntoView({ block: 'center' }); setTimeout(() => f.focus(), 200); } toast('새로 열 수업의 이름·요일·시간·대상·시작 예정을 적어 주세요'); };
  App.ACT.tlLater = function () { closeModal(); toast('내 정보의 "맡은 수업 추가 신청"에서 언제든 다시 고를 수 있어요'); };
  const iv = setInterval(() => {
    const m = me(); if (!(m && m.id && window.AH && AH.fn)) return;
    clearInterval(iv);
    const full = L('users').find((u) => u.id === m.id) || m;
    const q = new URLSearchParams(location.search);
    if (q.get('tl')) { try { history.replaceState(null, '', location.pathname + location.hash); } catch (e) {} return openPick(true); }
    const waitTr = !!full && full.role !== 'admin' && ((full.role === 'trainer' && full.status === 'pending') || (full.memberships || []).some((m) => m.role === 'trainer' && m.status === 'pending')) && !(full.progClaim && (full.progClaim.status === 'pending' || full.progClaim.none));
    if ((!isTr(full) && !waitTr) || asked) return;
    asked = true;
    // 가입 승인을 기다리는 강사는 수업을 고를 때까지 들어올 때마다 물어봐요
    if (!waitTr) { try { if (sessionStorage.getItem('tl_ask')) return; sessionStorage.setItem('tl_ask', '1'); } catch (e) {} }
    setTimeout(() => { if (!document.querySelector('#modal.open')) openPick(false); }, waitTr ? 700 : 1500);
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
      ${(t.role === 'trainer' && t.status === 'pending') || (t.memberships || []).some((m) => m.role === 'trainer' && m.status === 'pending') ? '<p class="tl-warn">⏳ 아직 가입(단지) 승인 전인 강사예요. <b>회원 승인</b>을 먼저 하고, 그다음 여기서 수업 연결을 승인해 주세요.</p>' : ''}
      ${P.length || !(pc.newProgs || []).length ? `<p class="tl-apt">이 강사가 맡는다고 고른 수업 ${P.length}개</p>` : ''}
      ${P.length ? P.map((p) => `<label class="tl-it on"><input type="checkbox" name="tlo" value="${E(p.id)}" checked ${pc.status !== 'pending' ? 'disabled' : ''}><span><b>${E(p.name)}</b><small>${E([window.aptName ? aptName(p.aptId) : '', p.schedule, p.instructor ? '강사 이름: ' + p.instructor : ''].filter(Boolean).join(' · '))}</small>
        ${tids(p).length ? `<em class="${tids(p).includes(t.id) ? 'm' : 'o'}">${tids(p).includes(t.id) ? '이미 연결됨' : '지금 담당: ' + E(tids(p).map(tn).join(', '))}</em>` : ''}</span></label>`).join('') : ((pc.newProgs || []).length ? '' : '<p class="muted">고른 수업이 없어요</p>')}
      ${(pc.newProgs || []).length ? `<p class="tl-apt">🆕 목록에 없는 새로 열 수업 ${pc.newProgs.length}개</p>${pc.newProgs.map((x) => `<div class="tl-npv"><b>${E(x.name)}</b><small>${E([window.aptName ? aptName(x.aptId) : '', x.schedule, x.target && '대상 ' + x.target, x.start && x.start + ' 시작', x.max && '정원 ' + x.max, x.price && '수강료 ' + x.price].filter(Boolean).join(' · '))}</small>${x.memo ? `<p>${E(x.memo)}</p>` : ''}</div>`).join('')}<p class="tl-npt">확인한 뒤 <b>프로그램 추가</b>에서 수업을 만들고, 이 강사를 담당으로 연결해 주세요.</p>` : ''}
      ${pc.status === 'pending' ? `<button type="button" class="btn primary block" data-act="tlOk" data-tid="${E(t.id)}" data-np="${P.length ? '' : (pc.newProgs || []).length ? '1' : ''}" style="min-height:54px;font-size:17px;margin-top:8px">${P.length ? '✓ 맞아요, 승인' : '✓ 확인했어요'}</button>
      <button type="button" class="tl-none" data-act="tlNo" data-tid="${E(t.id)}">아니에요, 반려</button>` : ''}`, { sheet: true });
  };
  App.ACT.tlOk = async function (el) {
    const ids = [...document.querySelectorAll('#modal input[name=tlo]:checked')].map((x) => x.value);
    if (!ids.length && !el.dataset.np) return toast('승인할 수업을 골라 주세요');
    el.disabled = true; const t0 = el.textContent; el.textContent = '저장하는 중…';
    let j = {}; try { j = await AH.fn('lite', { op: 'trClaimOk', tid: el.dataset.tid, ids }); } catch (e) { j = { error: '연결이 잠시 불안정해요. 다시 눌러 주세요' }; }
    if (j.error) { el.disabled = false; el.textContent = t0; return toast(j.error); }
    try { await AH.pull(['users', 'liteProgs']); } catch (e) {}
    closeModal(); toast(j.n ? `수업 ${j.n}개를 연결했어요. 강사에게 알림이 갔어요` : '확인했어요. 강사에게 알림이 갔어요'); try { App.refresh(); } catch (e) {}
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
  /* ---------- 실명 확인: 처음 들어올 때 한 번 "이 이름이 실명이 맞나요?" (실명 인증은 아니에요) ---------- */
  let rnOpen = false;
  const okName = (v) => { const t = String(v || '').trim(); return /^[가-힣]{2,5}$/.test(t.replace(/\s+/g, '')) || /^[A-Za-z]{2,}( [A-Za-z]{2,}){1,3}$/.test(t); };
  const meFull = () => { const m = me(); return (m && m.id && L('users').find((u) => u.id === m.id)) || m || {}; };
  function needRN() { const f = meFull(); if (!f.id || f.guest) return false; return f.needRealName === true || !f.realNameOk; }
  function openRN(edit) {
    if (!needRN()) return; rnOpen = true;
    const f = meFull(), ok = okName(f.name) && !edit && f.needRealName !== true; // 관리자가 '실명 다시 받기'를 켠 계정은 바로 적는 칸으로
    const ask = `<p class="tl-intro">수강료 정산과 출석 확인, 강사·관리자 연락이 헷갈리지 않도록 아파트홈은 <b>실명</b>으로 이용하고 있어요.<br><small>휴대폰 인증 같은 건 따로 하지 않아요. 맞는지만 눌러 주시면 돼요.</small></p>
      <div style="padding:16px;border-radius:16px;background:#fff;border:1.5px solid #cfe2f3;text-align:center;margin-bottom:12px"><small style="color:#667085;font-size:14px">지금 이름</small><b style="display:block;font-size:24px;margin-top:4px">${E(f.name || '')}</b></div>
      <button type="button" class="btn primary block" data-act="rnYes" style="min-height:56px;font-size:17.5px">네, 제 실명이 맞아요</button>
      <button type="button" class="tl-none" data-act="rnEdit">아니요, 실명으로 고칠게요</button>`;
    const form = `<p class="tl-intro">수강료 정산과 출석 확인, 강사·관리자 연락이 헷갈리지 않도록 아파트홈은 <b>실명</b>으로 이용하고 있어요.${f.needRealName === true ? '<br>번거롭게 해 드려 죄송해요. 실명으로 한 번만 적어 주시면 돼요.' : ''}<br><small>휴대폰 인증 같은 건 따로 하지 않아요.</small>${f.name ? `<br><small>지금 이름: <b>${E(f.name)}</b></small>` : ''}</p>
      <label style="display:block;font-weight:700;font-size:15.5px;margin:4px 0 6px">실명</label>
      <input id="rnIn" type="text" autocomplete="name" maxlength="30" placeholder="예: 홍길동" value="${okName(f.name) && f.needRealName !== true ? E(f.name) : ''}" style="width:100%;min-height:54px;font-size:19px;padding:0 14px;border-radius:14px;border:1.5px solid #c9d6e3">
      <label style="display:flex;gap:10px;align-items:center;margin:12px 0 0;font-size:15.5px;font-weight:700"><input id="rnOk" type="checkbox" style="width:24px;height:24px"> 제 실명이 맞아요</label>
      <button type="button" class="btn primary block" data-act="rnSave" style="min-height:54px;font-size:17px;margin-top:12px">저장하고 들어가기</button>
      <button type="button" class="tl-none" data-act="logout">다음에 할게요 · 로그아웃</button>`;
    openModal(ok ? '이 이름이 실명이 맞나요?' : f.needRealName === true ? '실명을 한 번만 확인할게요' : '실명을 적어 주세요', ok ? ask : form, { sheet: true, onClose: () => { rnOpen = false; setTimeout(() => { if (needRN() && !document.querySelector('#modal.open')) openRN(); }, 250); } });
    if (!ok) setTimeout(() => { const x = document.getElementById('rnIn'); if (x) x.focus(); }, 200);
  }
  async function rnSend(v, el, label) {
    if (el) { el.disabled = true; el.textContent = '저장하는 중…'; }
    let j = {}; try { j = await AH.fn('lite', { op: 'realName', name: v }); } catch (e) { j = { error: '연결이 잠시 불안정해요. 다시 눌러 주세요' }; }
    if (j.error) { if (el) { el.disabled = false; el.textContent = label; } return toast(j.error); }
    const m = me(), f = L('users').find((u) => u.id === (m || {}).id), now = new Date().toISOString();
    [m, f, App.me].forEach((x) => { if (x) { x.name = j.name; x.needRealName = false; x.realNameOk = now; } });
    rnOpen = false; closeModal(); toast(`${j.name}님, 고마워요. 확인했어요`); try { App.render(); } catch (e) {}
  }
  App.ACT.rnYes = function (el) { rnSend(meFull().name, el, '네, 제 실명이 맞아요'); };
  App.ACT.rnEdit = function () { rnOpen = false; try { closeModal(); } catch (e) {} setTimeout(() => openRN(true), 150); };
  App.ACT.rnSave = function (el) {
    const raw = ((document.getElementById('rnIn') || {}).value || '').trim().replace(/\s+/g, ' '), v = /[가-힣]/.test(raw) ? raw.replace(/\s+/g, '') : raw;
    if (!okName(v)) return toast('실명을 적어 주세요. 한글은 2~5글자(예: 홍길동), 외국 이름은 이름과 성을 띄어서(예: John Smith)');
    if (!(document.getElementById('rnOk') || {}).checked) return toast('"제 실명이 맞아요"에 체크해 주세요');
    rnSend(v, el, '저장하고 들어가기');
  };
  // 다른 꼭 해야 할 창(강사 정보 등)이 없을 때 띄워요
  const rv = setInterval(() => { if (needRN() && !rnOpen && !document.querySelector('#modal.open') && !document.querySelector('.auth-page')) { clearInterval(rv); openRN(); } }, 1200);
  setTimeout(() => clearInterval(rv), 120000);
  // 관리자: 회원 카드의 "수정" 옆에 "실명 받기" (다음 로그인 때 실명을 적게 해요)
  App.ACT.a9RN = function (el) { const u = byId('users', el.dataset.id); if (!u) return; u.needRealName = !u.needRealName; try { save(); } catch (e) {} toast(u.needRealName ? `${u.name || ''}님이 다음에 들어올 때 실명을 다시 확인하게 했어요` : '실명 다시 받기를 껐어요'); try { App.refresh(); } catch (e) {} };
  const addRN = () => document.querySelectorAll('[data-act="aEditUser"][data-id]').forEach((b) => {
    if (b.dataset.rn) return; b.dataset.rn = '1'; const u = byId('users', b.dataset.id); if (!u || u.id === (me() || {}).id) return;
    const x = document.createElement('button'); x.type = 'button'; x.className = (b.className || 'btn sm outline').replace(/\bprimary\b/, 'outline'); x.dataset.act = 'a9RN'; x.dataset.id = u.id;
    x.textContent = u.needRealName ? '실명 다시 받는 중 ✓' : '실명 다시 받기'; b.insertAdjacentElement('afterend', x);
  });
  new MutationObserver(addRN).observe(document.body, { childList: true, subtree: true });
  /* 강사 내 정보: "내가 맡은 수업 고르기" 줄 (승인 전에도 다시 고를 수 있게) */
  const st3 = document.createElement('style');
  st3.textContent = `.tl-mine{display:flex;align-items:center;gap:12px;width:100%;margin:10px 0;padding:14px 16px;border-radius:16px;border:1.5px solid #cfe2f3;background:#fff;font:inherit;text-align:left;cursor:pointer}.tl-mine b{display:block;font-size:16px}.tl-mine small{color:#667085;font-size:13.5px}.tl-mine i{font-style:normal;font-size:22px}`;
  document.head.appendChild(st3);
  const addMine = () => {
    if (!location.hash.startsWith('#/me') || document.querySelector('.tl-mine')) return;
    const f = meFull(); if (!isTr(f)) return;
    const card = [...document.querySelectorAll('main button, main a, main .card')].find((x) => /내 수업 신청자 보기/.test(x.textContent || '') && (x.textContent || '').length < 80);
    if (!card) return;
    const pc = f.progClaim || {}, sub = pc.status === 'pending' ? '관리자 승인을 기다리는 중이에요' : pc.status === 'ok' ? '수업이 늘었으면 더 골라서 승인 요청을 보내요' : '내 수업을 고르면 관리자가 확인해요';
    const b = document.createElement('button'); b.type = 'button'; b.className = 'tl-mine'; b.dataset.act = 'tlOpen';
    b.innerHTML = `<i>📚</i><span><b>${pc.status === 'ok' ? '맡은 수업 추가 신청' : '내가 맡은 수업 고르기'}</b><small>${E(sub)}</small></span>`;
    card.insertAdjacentElement('afterend', b);
  };
  new MutationObserver(addMine).observe(document.body, { childList: true, subtree: true });
})();

/* 단지 관리자: 위쪽 단지 고르기에서 다른 단지를 고르면 "이 단지의 단지 관리자를 신청할까요?" */
(function () {
  if (!window.App || !App.ACT) return;
  const E = (v) => (window.esc ? esc(v) : String(v == null ? '' : v));
  const me = () => (window.Session && Session.get && Session.get()) || null;
  const stOk = (u) => !!u && !isAdmin(u) && ((u.role === 'staff' && u.status === 'approved') || (u.memberships || []).some((m) => m.role === 'staff' && m.status === 'approved'));
  const mineIds = (u) => [u.aptId, ...(u.memberships || []).filter((m) => m.status === 'approved').map((m) => m.aptId)].filter(Boolean);
  const pendIds = (u) => (u.memberships || []).filter((m) => m.status === 'pending').map((m) => m.aptId);
  const others = (u) => { const own = [...mineIds(u), ...pendIds(u)]; return ((db() || {}).apartments || []).filter((a) => a && !a.test && !a.parentApt && !a.ended && a.id !== 'apt7' && !own.includes(a.id)).sort((a, b) => String(a.name).localeCompare(String(b.name), 'ko')); };
  const deco = () => {
    const u = me(); if (!stOk(u)) return;
    const box = document.querySelector('.r-top .r-apt'); if (!box || box.dataset.sx) return; box.dataset.sx = '1';
    const O = others(u), P = pendIds(u).map((id) => byId('apartments', id)).filter(Boolean); if (!O.length && !P.length) return;
    let sel = box.querySelector('select.apt-select');
    if (!sel) { const b = box.querySelector('.apt-name'), cur = byId('apartments', u.aptId) || {}; sel = document.createElement('select'); sel.className = 'apt-select'; sel.setAttribute('aria-label', '단지 선택'); sel.innerHTML = `<option value="${E(cur.id || '')}" selected>${E(b ? b.textContent : cur.name || '')}</option>`; if (b) b.replaceWith(sel); else box.appendChild(sel); }
    if (P.length) sel.insertAdjacentHTML('beforeend', `<optgroup label="승인 기다리는 단지">${P.map((a) => `<option value="${E(a.id)}" data-pend="1">${E(a.name)} (승인 대기)</option>`).join('')}</optgroup>`);
    if (O.length) sel.insertAdjacentHTML('beforeend', `<optgroup label="다른 단지 관리 신청">${O.map((a) => `<option value="${E(a.id)}" data-req="1">${E(a.name)}</option>`).join('')}</optgroup>`);
    sel.dataset.prev = sel.value;
  };
  // 신청할 단지를 고르면 단지 바꾸기 대신 신청 창을 띄워요
  document.addEventListener('change', (e) => {
    const sel = e.target; if (!sel || !sel.matches || !sel.matches('.r-top select.apt-select')) return;
    const op = sel.selectedOptions && sel.selectedOptions[0]; if (!op || !(op.dataset.req || op.dataset.pend)) { sel.dataset.prev = sel.value; return; }
    e.stopImmediatePropagation(); e.stopPropagation();
    const id = op.value; sel.value = sel.dataset.prev || sel.options[0].value;
    if (op.dataset.pend) return toast(`${aptName(id)} 단지 관리자 신청을 총괄관리자가 확인하고 있어요. 승인되면 알림으로 알려 드려요`);
    openModal('이 단지의 단지 관리자를 신청할까요?', `<div style="padding:16px;border-radius:16px;background:#fff;border:1.5px solid #cfe2f3;text-align:center;margin-bottom:12px"><small style="color:#667085;font-size:14px">신청할 단지</small><b style="display:block;font-size:22px;margin-top:4px">${E(aptName(id))}</b></div>
      <p class="tl-intro">총괄관리자가 확인하고 승인하면 이 단지의 회원·신청·문의도 함께 관리할 수 있어요. 승인 전에는 이 단지 정보가 보이지 않아요.</p>
      <button type="button" class="btn primary block" data-act="sxReq" data-id="${E(id)}" style="min-height:56px;font-size:17.5px">네, 단지 관리자를 신청할게요</button>
      <button type="button" class="tl-none" data-act="closeModal">아니요</button>`, { sheet: true });
  }, true);
  App.ACT.sxReq = async function (el) {
    const u = me() || {}; el.disabled = true; el.textContent = '신청하는 중…';
    if (App.FORM && App.FORM.addApt) return App.FORM.addApt({ aptId: el.dataset.id, reqRole: 'staff', affiliation: u.affiliation || '단지 관리자', dong: '', ho: '' });
    el.disabled = false; el.textContent = '네, 단지 관리자를 신청할게요'; toast('지금은 신청할 수 없어요. 내 정보에서 다른 단지 추가 가입으로 신청해 주세요');
  };
  new MutationObserver(deco).observe(document.body, { childList: true, subtree: true });
})();
