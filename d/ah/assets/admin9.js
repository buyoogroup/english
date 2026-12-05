/* 관리자 문의·민원: 한눈에 보고, 누르면 자세히
   - 맨 위: 답장 필요 / 기다리는 중 / 완료 숫자 칸 (누르면 그것만)
   - 목록: 한 줄 요약(제목, 누가, 언제, 마지막 말)  → 누르면 그 자리에서 펼쳐져 전체 내용, 대화, 상태, 답장 단추
   - 완료는 접어 두고 "더 보기" */
(function () {
  if (!window.Admin || !window.AdminKit || window.Admin9) return;
  window.Admin9 = true;
  const K = window.AdminKit;
  const E = (s) => esc(s == null ? '' : String(s));
  const KINDS = [['all', '전체'], ['complaint', '민원'], ['community', '커뮤니티 문의'], ['coach', '강사님께 질문'], ['trainer', '강사 문의'], ['it', '앱 사용·로그인']];
  const KCOL = { it: 'violet', community: 'blue', coach: 'green', trainer: 'amber', complaint: 'gray' };
  const kindOf = (m) => (window.ASK_KINDS && ASK_KINDS[m.kind] ? m.kind : 'complaint');
  const kindName = (k) => ((window.ASK_KINDS || {})[k] || {}).t || (KINDS.find((x) => x[0] === k) || [0, '민원'])[1];
  function thr(c) {
    const t = Array.isArray(c.thread) && c.thread.length ? c.thread.slice() : [];
    if (c.reply) { const ops = t.filter((m) => m.by === 'op'), last = ops[ops.length - 1]; if (!last || (last.text !== c.reply && String(c.repliedAt || '') > String(last.at || ''))) t.push({ by: 'op', text: c.reply, at: c.repliedAt || c.createdAt }); }
    return t.sort((a, b) => String(a.at || '').localeCompare(String(b.at || '')));
  }
  const stateOf = (m) => (m.status === '완료' ? 'done' : window.U8Need && U8Need(m) ? 'need' : 'wait');
  const ST = { need: ['답장 필요', 'amber'], wait: ['기다리는 중', 'blue'], done: ['완료', 'gray'] };
  function when(s) {
    const d = new Date(Date.parse(s || 0) + 9 * 36e5); if (isNaN(d)) return '';
    const now = new Date(Date.now() + 9 * 36e5), same = d.toISOString().slice(0, 10) === now.toISOString().slice(0, 10);
    const hm = String(d.getUTCHours()).padStart(2, '0') + ':' + String(d.getUTCMinutes()).padStart(2, '0');
    return same ? '오늘 ' + hm : (d.getUTCMonth() + 1) + '.' + d.getUTCDate() + ' ' + hm;
  }
  const openSet = window.__a9open || (window.__a9open = new Set());

  const css = `
  .a9-tiles{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:8px;margin:0 0 12px}
  .a9-tile{display:grid;gap:2px;padding:12px 10px;border-radius:14px;border:1.5px solid #e3e9f0;background:#fff;text-align:left;font:inherit;cursor:pointer;color:#10263a}
  .a9-tile small{font-size:13px;font-weight:700;color:#5b6b7c}
  .a9-tile b{font-size:26px;line-height:1.1}
  .a9-tile.need b{color:#c2410c}.a9-tile.wait b{color:#1d6fb8}.a9-tile.done b{color:#667085}
  .a9-tile.on{border-color:#10263a;box-shadow:0 0 0 2px #10263a inset}
  .a9-tile.need.on{border-color:#ea580c;box-shadow:0 0 0 2px #ea580c inset;background:#fff7ed}
  .a9-bar{display:flex;gap:8px;align-items:center;margin:0 0 10px;flex-wrap:wrap}
  .a9-kinds{display:flex;flex-wrap:wrap;gap:6px;padding:2px 0 4px;margin:0 0 10px}
  .a9-kinds::-webkit-scrollbar{display:none}
  .a9-kinds button{flex:none;height:36px;padding:0 12px;border-radius:999px;border:1px solid #d9e2ec;background:#fff;font:inherit;font-size:14px;font-weight:700;color:#41556a;cursor:pointer;white-space:nowrap}
  .a9-kinds button.on{background:#10263a;border-color:#10263a;color:#fff}
  .a9-kinds i{font-style:normal;margin-left:4px;opacity:.7}
  .a9-h{display:flex;align-items:center;gap:8px;margin:14px 2px 6px;font-size:15px;font-weight:800;color:#10263a}
  .a9-h span{font-size:13px;color:#667085;font-weight:700}
  .a9-list{display:grid;gap:6px}
  .a9-row{border:1px solid #e3e9f0;border-radius:14px;background:#fff;overflow:hidden}
  .a9-row.need{border-color:#fdba74;background:#fffaf5}
  .a9-row.open{box-shadow:0 6px 18px rgba(16,38,58,.08)}
  .a9-sum{display:grid;grid-template-columns:10px minmax(0,1fr) auto;gap:10px;align-items:start;width:100%;padding:12px 12px 12px 12px;border:0;background:none;text-align:left;font:inherit;cursor:pointer;color:inherit}
  .a9-dot{width:10px;height:10px;border-radius:50%;margin-top:6px;background:#cbd5e1}
  .need .a9-dot{background:#f97316}.wait .a9-dot{background:#3b82f6}
  .a9-m{display:grid;gap:3px;min-width:0}
  .a9-l1{display:flex;gap:8px;align-items:baseline;min-width:0}
  .a9-l1 b{flex:1;min-width:0;font-size:16px;color:#10263a;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
  .a9-l1 time{flex:none;font-size:12.5px;color:#667085;font-weight:600}
  .a9-l2{font-size:13px;color:#4b5b6c;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
  .a9-l2 em{font-style:normal;font-weight:800;margin-right:4px}
  .a9-l2 em.blue{color:#1d6fb8}.a9-l2 em.green{color:#15803d}.a9-l2 em.amber{color:#b45309}.a9-l2 em.violet{color:#6d28d9}.a9-l2 em.gray{color:#475467}
  .a9-l3{font-size:13.5px;color:#667085;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
  .a9-l3 i{font-style:normal;font-weight:700;color:#41556a}
  .a9-r{display:grid;justify-items:end;gap:6px}
  .a9-badge{font-size:12px;font-weight:800;padding:3px 8px;border-radius:999px;white-space:nowrap}
  .a9-badge.amber{background:#ffedd5;color:#c2410c}.a9-badge.blue{background:#e0efff;color:#1d6fb8}.a9-badge.gray{background:#f1f5f9;color:#667085}
  .a9-chev{font-size:18px;color:#98a2b3;line-height:1;transition:transform .15s}
  .open .a9-chev{transform:rotate(90deg)}
  .a9-det{padding:0 14px 14px 32px;border-top:1px dashed #e3e9f0}
  .a9-fw{margin:8px 0 0;padding:8px 12px;border-radius:12px;background:#eef6ff;color:#175cd3;font-size:14px;line-height:1.5}
  .a9-fwl{display:flex;flex-direction:column;gap:8px}.a9-fwl label{display:flex;align-items:center;gap:12px;padding:12px 14px;border-radius:14px;border:1.5px solid #e4eaf1;cursor:pointer}.a9-fwl input{width:22px;height:22px;flex:none}.a9-fwl b{display:block;font-size:16.5px}.a9-fwl small{display:block;color:#4b5b70;font-size:14px;margin-top:2px}
  .a9-gd{margin:10px 0 0;padding:9px 12px;border-radius:12px;background:#fff8e6;color:#7a4a00;font-size:14px;line-height:1.5;word-break:keep-all}
  .a9-det .a9-body{margin:12px 0 0;font-size:15px;line-height:1.6;color:#22364a;white-space:pre-wrap;word-break:break-word}
  .a9-det .a9-who{margin:8px 0 0;font-size:13px;color:#667085}
  .a9-act{display:flex;gap:8px;align-items:center;flex-wrap:wrap;margin-top:12px}
  .a9-act .btn{min-height:42px}
  .a9-more{display:block;width:100%;margin:6px 0 0;height:44px;border-radius:12px;border:1px dashed #cbd5e1;background:#fff;font:inherit;font-size:14.5px;font-weight:700;color:#41556a;cursor:pointer}
  .a9-empty{padding:28px 16px;text-align:center;color:#667085;font-size:15px;border:1px dashed #d9e2ec;border-radius:14px;background:#fff}
  .m-sum{display:none}
  .toolbar .who-seg{flex:none}
  @media(max-width:760px){
    .m-sum{display:flex;flex-wrap:wrap;gap:4px;align-items:center;margin-top:6px}
    .m-sum .m-c{display:inline-block;padding:2px 8px;border-radius:999px;font-size:12px;font-weight:800;background:#eef2f6;color:#475467}
    .m-sum .m-c.r{background:#e3f1fb;color:#135f97}.m-sum .m-c.green{background:#dcfce7;color:#15803d}.m-sum .m-c.amber{background:#ffedd5;color:#c2410c}.m-sum .m-c.red{background:#fee2e2;color:#b91c1c}
    .m-sum .m-t{font-size:12.5px;color:#475467}
    .a-table.cardy tr:has(select[data-change="aRole"]):not(.open)>td:not(:first-child){display:none!important}
    .a-table.cardy tr:has(select[data-change="aRole"]):not(.open) .a7-us{display:none}
    .a-table.cardy tr.open .m-sum{display:none}
    .toolbar .who-seg{grid-column:1/-1;width:100%;display:flex}
    .toolbar .who-seg button{flex:1;padding:0 6px}
  }
  @media(max-width:520px){.a9-tiles{gap:6px}.a9-tile{padding:10px 8px}.a9-tile small{font-size:12px;white-space:nowrap}.a9-tile b{font-size:22px}.a9-det{padding-left:14px}}`;
  const st = document.createElement('style'); st.textContent = css; document.head.appendChild(st);

  // 이 문의를 어떻게 처리하면 되는지 한 줄
  function gdOf(m, s, k) {
    if (s === 'done') return '';
    const tx = String(m.category || '') + ' ' + String(m.title || '');
    let g = '';
    if (s === 'wait') g = '답장을 보냈어요. 입주민이 다시 물으면 여기 맨 위로 올라와요. 해결됐으면 상태를 <b>완료</b>로 바꿔 주세요.';
    else if (m.move) g = '<b>답장하기</b>를 누르면 <b>반 옮기기</b> 버튼이 있어요. 옮긴 뒤 답장을 보내면 끝이에요.';
    else if (/반 변경|취소|환불/.test(tx)) g = '<b>답장하기</b>를 누르면 이 분이 신청한 수업이 보여요. 반을 옮기거나 취소한 뒤 답장을 보내세요. 마감이 지난 요청이면 가능 여부를 먼저 알려 주세요.';
    else if (/휴강|대강|시간|장소/.test(tx)) g = '강사님께 확인한 뒤 <b>답장하기</b>에서 수강생 알림을 보낼 수 있어요.';
    else if (k === 'coach' || /강사/.test(tx)) g = '강사님이 답할 질문이에요. 하루가 지나도 답이 없으면 강사님께 연락해 주세요.';
    else g = '<b>답장하기</b>를 눌러 답을 보내세요. 빠른 답장 버튼을 누르면 문장이 바로 들어가요.';
    return `<p class="a9-gd">📌 ${g}</p>`;
  }
  function row(m) {
    const u = byId('users', m.userId), k = kindOf(m), s = stateOf(m), t = thr(m), last = t[t.length - 1];
    const who = [u ? u.name : '-', u && u.outsider === true ? '외부 회원' : u && u.dong ? `${u.dong}동 ${u.ho || ''}호` : '', aptName(m.aptId)].filter(Boolean).join(' · ');
    const lastTxt = last ? (last.by === 'user' ? '' : last.by === 'trainer' ? '<i>강사 답변</i> ' : '<i>운영사 답변</i> ') + E(String(last.text || '').slice(0, 80)) : E(String(m.body || '').slice(0, 80));
    const open = openSet.has(m.id);
    return `<div class="a9-row ${s}${open ? ' open' : ''}" data-a9id="${E(m.id)}">
      <button type="button" class="a9-sum" data-act="a9Tog" data-id="${E(m.id)}" aria-expanded="${open}">
        <i class="a9-dot"></i>
        <span class="a9-m"><span class="a9-l1"><b>${E(m.title || m.category || '문의')}</b><time>${E(when(m.lastUserAt || m.createdAt))}</time></span>
          <span class="a9-l2"><em class="${KCOL[k] || 'gray'}">${E(kindName(k))}</em>${m.category ? E(m.category) + ' · ' : ''}${E(who)}</span>
          <span class="a9-l3">${lastTxt}</span></span>
        <span class="a9-r"><span class="a9-badge ${ST[s][1]}">${ST[s][0]}</span><span class="a9-chev">›</span></span>
      </button>
      <div class="a9-det" ${open ? '' : 'hidden'}>
        <p class="a9-body">${E(m.body)}</p>
        <p class="a9-who">${E(who)} · 접수 ${E(fmtDT(m.createdAt))}</p>
        ${gdOf(m, s, k)}
        ${(m.fwdLog || []).length ? `<p class="a9-fw">📨 ${(m.fwdLog || []).slice(-2).map((f) => `${E((f.to || []).map((id) => (byId('users', id) || {}).name || '').filter(Boolean).join(', '))} 강사님께 확인 요청함 · ${E(fmtDT(f.at))}`).join('<br>')}</p>` : ''}
        ${window.U8AdmThread ? U8AdmThread(m) : m.reply ? `<div class="reply"><b>답변</b><p class="pre">${E(m.reply)}</p></div>` : ''}
        <div class="a9-act">
          <button class="btn sm primary" data-act="aReply" data-id="${E(m.id)}">${s === 'need' ? '답장하기' : '대화 보기'}</button>
          ${k !== 'trainer' ? `<button class="btn sm outline" data-act="a9Fwd" data-id="${E(m.id)}">📨 강사 확인 요청</button>` : ''}
          <select class="st-sel" data-change="aCpSt" data-id="${E(m.id)}" aria-label="처리 상태">${['접수', '처리중', '완료'].map((f) => `<option ${f === m.status ? 'selected' : ''}>${f}</option>`).join('')}</select>
          <span style="flex:1"></span>
          <button class="btn sm outline red" data-act="aDel" data-col="complaints" data-id="${E(m.id)}">삭제</button>
        </div>
      </div></div>`;
  }

  function page() {
    const apt = K.F('cpApt', 'all'), q = K.F('cpQ', 'all'), kd = K.F('cpKind', 'all'), lim = Number(K.F('cpDoneLim', 5)) || 5;
    const base = (db().complaints || []).filter((m) => apt === 'all' || m.aptId === apt);
    const byKind = base.filter((m) => kd === 'all' || kindOf(m) === kd);
    const cnt = { need: 0, wait: 0, done: 0 }; byKind.forEach((m) => cnt[stateOf(m)]++);
    const kc = (k) => base.filter((m) => (k === 'all' || kindOf(m) === k) && stateOf(m) === 'need').length;
    const sortT = (a, b) => String(b.lastUserAt || b.createdAt).localeCompare(String(a.lastUserAt || a.createdAt));
    const grp = (s) => byKind.filter((m) => stateOf(m) === s).sort(sortT);
    const tile = (k, lab, n) => `<button type="button" class="a9-tile ${k}${q === k ? ' on' : ''}" data-act="aSetF" data-k="cpQ" data-v="${q === k ? 'all' : k}"><small>${lab}</small><b>${n}</b></button>`;
    const aptSel = `<select class="a-sel" data-change="aFilter" data-k="cpApt"><option value="all">전체 단지</option>${(db().apartments || []).filter((a) => !a.test).map((a) => `<option value="${E(a.id)}" ${a.id === apt ? 'selected' : ''}>${E(a.name)}</option>`).join('')}</select>`;
    let list = '';
    const sec = (s, title, items, more) => items.length ? `<div class="a9-h">${title}<span>${items.length}건</span></div><div class="a9-list">${items.map(row).join('')}</div>${more || ''}` : '';
    if (q === 'all') {
      const d = grp('done');
      list = sec('need', '🟠 답장이 필요해요', grp('need')) + sec('wait', '🔵 기다리는 중 · 처리 중', grp('wait')) +
        (d.length ? `<div class="a9-h">완료<span>${d.length}건</span></div><div class="a9-list">${d.slice(0, lim).map(row).join('')}</div>${d.length > lim ? `<button class="a9-more" data-act="aSetF" data-k="cpDoneLim" data-v="${lim + 20}">완료 ${d.length - lim}건 더 보기</button>` : ''}` : '');
    } else list = `<div class="a9-list">${grp(q).map(row).join('')}</div>`;
    if (!byKind.length || (q !== 'all' && !grp(q).length)) list = `<div class="a9-empty">${q === 'need' ? '답장할 문의가 없어요 👍' : '이 조건의 문의가 없어요'}</div>`;
    const body = `
      <div class="a9-tiles">${tile('all', '전체', byKind.length)}${tile('need', '답장 필요', cnt.need)}${tile('wait', '기다리는 중', cnt.wait)}${tile('done', '완료', cnt.done)}</div>
      <div class="a9-bar">${aptSel}</div>
      <div class="a9-kinds">${KINDS.map(([k, l]) => `<button type="button" class="${kd === k ? 'on' : ''}" data-act="aSetF" data-k="cpKind" data-v="${k}">${l}${k !== 'all' && kc(k) ? `<i title="답장 필요">${kc(k)}</i>` : ''}</button>`).join('')}</div>
      <p class="muted" style="margin:0 0 6px;font-size:13.5px">빨간 숫자는 답장이 필요한 문의예요. 줄을 누르면 내용과 대화가 펼쳐져요</p>
      ${list}`;
    return K.shell('complaints', '문의·민원', body);
  }

  // 펼치기·접기: 화면을 다시 그리지 않고 그 자리에서
  // 강사에게 확인 요청: 맞는 강사를 골라 [아파트홈] 문자를 휴대폰 문자 앱으로 바로 띄워요. 링크로 들어온 강사는 이 문의부터 보고 답해요
  const dg = (v) => String(v || '').replace(/\D/g, '');
  function trainersOf(m) {
    const ap = m.aptId, U = db().users || [];
    const isT = (u) => (u.role === 'trainer' && u.status === 'approved' && u.aptId === ap) || (u.memberships || []).some((x) => x.aptId === ap && x.role === 'trainer' && x.status === 'approved');
    const T = U.filter(isT);
    // 이 입주민이 신청한 수업의 강사를 먼저 골라 둬요
    const me = byId('users', m.userId) || {}, ph = dg(me.phone), nz = (v) => String(v || '').replace(/\s|강사|선생님?|트레이너|코치/g, '');
    const progs = (db().liteProgs || []).filter((p) => p.id === m.progId || (ph && (db().liteApps || []).some((a) => a.progId === p.id && a.aptId === ap && dg(a.phone) === ph && a.status !== 'cancelled')));
    const pick = new Set(), what = {};
    progs.forEach((p) => { const ids = (p.trainerIds && p.trainerIds.length ? p.trainerIds : p.trainerId ? [p.trainerId] : []); T.forEach((t) => { if (ids.includes(t.id) || (nz(p.instructor).length >= 2 && (nz(t.name).includes(nz(p.instructor)) || nz(p.instructor).includes(nz(t.name)) || (t.affiliation && nz(p.instructor).includes(nz(t.affiliation)))))) { pick.add(t.id); (what[t.id] = what[t.id] || []).push(p.name); } }); });
    return { T, pick, what };
  }
  const smsUrl = (phones, body) => { const ios = /iPhone|iPad|iPod/i.test(navigator.userAgent); return ios ? `sms:/open?addresses=${phones.join(',')}&body=${encodeURIComponent(body)}` : `sms:${phones.join(',')}?body=${encodeURIComponent(body)}`; };
  App.ACT.a9Fwd = function (el) {
    const m = byId('complaints', el.dataset.id); if (!m) return;
    const { T, pick, what } = trainersOf(m), u = byId('users', m.userId) || {};
    if (!T.length) return toast('이 단지에 승인된 강사가 없어요. 회원 화면에서 강사 승인부터 해 주세요');
    const bd = String(m.body || m.title || '').replace(/\s+/g, ' ').trim(), hs = window.U8Hist ? U8Hist(m, u).filter((x) => x.on) : [], hl = hs.length ? `\n신청: ${hs.slice(0, 2).map((x) => (x.st !== '신청' ? x.st + ' ' : '') + (x.p.name || '') + (x.p.schedule ? '(' + x.p.schedule + ')' : '')).join(', ')}${hs.length > 2 ? ` 외 ${hs.length - 2}개` : ''}` : '', msg = `[아파트홈] 문의 확인 부탁드려요\n${aptName(m.aptId)} · ${u.name || '입주민'}님\n"${bd.length > 40 ? bd.slice(0, 40) + '…' : bd}"${hl}\nhttps://apt-home.co.kr/q/${m.id}`;
    openModal('강사에게 확인 요청', `<p style="margin:0 0 12px;color:#4b5b70;font-size:15px">강사를 고르면 번호와 내용이 채워진 문자가 열려요.</p>
      <div class="a9-fwl">${T.map((t) => `<label><input type="checkbox" name="fw" value="${E(t.id)}" ${pick.has(t.id) || T.length === 1 ? 'checked' : ''}><span><b>${E(t.name || '')} 강사</b><small>${E(t.phone || '번호 없음')}${what[t.id] ? ' · ' + E([...new Set(what[t.id])].join(', ')) : ''}</small></span></label>`).join('')}</div>
      <label style="display:block;margin:14px 0 6px;font-weight:700;font-size:15px">보낼 문자</label><textarea id="a9FwT" rows="5" style="width:100%;font-size:15.5px;line-height:1.55;padding:12px;border-radius:12px;border:1.5px solid #d0d8e2">${E(msg)}</textarea>
      <button class="btn primary block" data-act="a9FwdGo" data-id="${E(m.id)}" style="min-height:54px;font-size:17px;margin-top:12px">📨 문자 보내기</button>`);
  };
  App.ACT.a9FwdGo = async function (el) {
    const ids = [...document.querySelectorAll('#modal input[name=fw]:checked')].map((x) => x.value), body = (document.getElementById('a9FwT') || {}).value || '';
    if (!ids.length) return toast('보낼 강사를 골라 주세요');
    el.disabled = true; el.textContent = '보내는 중…';
    let j = {}; try { j = await AH.fn('lite', { op: 'fwdTrainer', id: el.dataset.id, to: ids }); } catch (e) { j = { error: '연결이 잠시 불안정해요. 다시 눌러 주세요' }; }
    if (j.error) { el.disabled = false; el.textContent = '📨 문자 보내기'; return toast(j.error); }
    const m = byId('complaints', el.dataset.id); if (m) { m.fwdTo = [...new Set([...(m.fwdTo || []), ...ids])]; m.fwdLog = [...(m.fwdLog || []), { to: ids, by: (App.me || {}).id, name: (App.me || {}).name, at: new Date().toISOString() }]; }
    const phones = (j.to || []).map((x) => x.phone).filter(Boolean);
    try { navigator.clipboard && navigator.clipboard.writeText(body); } catch (e) {}
    if (phones.length) location.href = smsUrl(phones, body);
    closeModal(); App.refresh();
    toast(phones.length ? '문자 앱을 열었어요. 보내기만 누르세요 (문구도 복사해 뒀어요)' : '강사 번호가 없어 문구만 복사했어요. 앱 알림은 보냈어요');
  };
  App.ACT.a9Tog = function (el) {
    const id = el.dataset.id, r = el.closest('.a9-row'); if (!r) return;
    const det = r.querySelector('.a9-det'), open = det.hidden;
    det.hidden = !open; r.classList.toggle('open', open); el.setAttribute('aria-expanded', String(open));
    if (open) openSet.add(id); else openSet.delete(id);
  };


  /* ---------- 강사: 여러 명 지정(프로그램 편집 창 모양), 회원 수정 창에 학력·소개 이미지 ---------- */
  const st2 = document.createElement('style');
  st2.textContent = `.lp-trs{display:grid;gap:8px;margin:4px 0}.lp-trs-t{font-weight:700}.lp-trs-l{display:flex;flex-wrap:wrap;gap:6px}
  .lp-tr{position:relative;margin:0!important}.lp-tr input{position:absolute;opacity:0;width:1px;height:1px}
  .lp-tr span{display:inline-block;padding:8px 12px;border-radius:999px;border:1.5px solid #d3dfeb;background:#fff;font-size:14px;font-weight:700;color:#41556a;cursor:pointer}
  .lp-tr input:checked+span{background:#1677d2;border-color:#1677d2;color:#fff}.lp-tr input:checked+span small{color:#e1f1fc}
  .a9-tp{display:grid;gap:8px;margin:6px 0;padding:12px;border-radius:12px;background:#f2f8fd;border:1px solid #cfe2f3}
  .a9-tp .row{display:flex;gap:10px;align-items:center;flex-wrap:wrap}.a9-tp img{width:72px;height:90px;object-fit:cover;border-radius:8px;border:1px solid #d3dfeb}`;
  document.head.appendChild(st2);
  function trainerForm() {
    const f = document.getElementById('usF'); if (!f || f.querySelector('[name="a9edu"]')) return;
    const id = (f.querySelector('input[name="id"]') || {}).value, u = id ? byId('users', id) : null;
    const isT = u && (u.role === 'trainer' || (u.memberships || []).some((m) => m.role === 'trainer'));
    if (!isT) return;
    const anchor = f.querySelector('input[name="dong"]'); const host = (anchor && anchor.closest('.row2')) || f.lastElementChild; if (!host) return;
    const d = document.createElement('div'); d.className = 'a9-tp';
    d.innerHTML = `<b>강사 소개 (신청 화면에 나와요)</b>
      <label>학력 <small class="muted">예: ○○대학교 ○○과 졸업</small><input name="a9edu" maxlength="120" value="${E(u.edu || '')}"></label>
      <div class="row">${u.profileImg ? `<img src="${E(u.profileImg)}" alt="">` : ''}<div style="display:grid;gap:6px"><span>소개 이미지 <small class="muted">만들어 둔 강사 소개 이미지가 있으면 올려 주세요. 입주민이 강사를 누르면 이 이미지가 먼저 보여요</small></span>
        <div class="row"><label class="btn sm outline" style="margin:0">${u.profileImg ? '이미지 바꾸기' : '이미지 올리기'}<input type="file" accept="image/*" hidden id="a9pi"></label>${u.profileImg ? '<button type="button" class="btn sm outline red" id="a9pd">이미지 빼기</button>' : ''}</div></div></div>
      <input type="hidden" name="a9img" value="${E(u.profileImg || '')}">`;
    host.parentNode.insertBefore(d, host.nextSibling);
    const hid = d.querySelector('[name="a9img"]');
    const del = d.querySelector('#a9pd'); if (del) del.addEventListener('click', () => { hid.value = ''; const im = d.querySelector('img'); if (im) im.remove(); del.remove(); toast('저장하면 소개 이미지가 빠져요'); });
    d.querySelector('#a9pi').addEventListener('change', async (ev) => {
      const file = ev.target.files && ev.target.files[0]; if (!file) return;
      try {
        toast('이미지를 올리는 중이에요');
        const blob = await new Promise((ok, no) => { const r = new FileReader(); r.onerror = () => no(new Error('읽지 못했어요')); r.onload = () => { const im = new Image(); im.onerror = () => no(new Error('열지 못했어요')); im.onload = () => { const k = Math.min(1, 1600 / Math.max(im.width, im.height)); const c = document.createElement('canvas'); c.width = Math.round(im.width * k); c.height = Math.round(im.height * k); c.getContext('2d').drawImage(im, 0, 0, c.width, c.height); c.toBlob((b) => (b ? ok(b) : no(new Error('줄이지 못했어요'))), 'image/jpeg', 0.88); }; im.src = r.result; }; r.readAsDataURL(file); });
        if (!(AH.remote && AH.remote.sb)) throw new Error('서버에 연결되지 않았어요');
        const path = `tr/${today()}/${uid('img')}.jpg`; const { error } = await AH.remote.sb.storage.from('media').upload(path, blob, { contentType: 'image/jpeg' }); if (error) throw error;
        hid.value = AH.remote.sb.storage.from('media').getPublicUrl(path).data.publicUrl;
        let im = d.querySelector('img'); if (!im) { im = document.createElement('img'); d.querySelector('.row').prepend(im); } im.src = hid.value; toast('올렸어요. 저장을 눌러 주세요');
      } catch (e) { toast('이미지를 올리지 못했어요: ' + (e.message || ''), 'err'); }
      ev.target.value = '';
    });
  }
  const oSU = App.FORM.aSaveUser;
  if (oSU) App.FORM.aSaveUser = function (t) {
    const r = oSU.apply(this, arguments);
    const u = t && t.id && byId('users', t.id);
    if (u && t.a9edu !== undefined) { u.edu = String(t.a9edu || '').trim().slice(0, 120); u.profileImg = String(t.a9img || ''); u.updatedAt = new Date().toISOString(); save(); }
    return r;
  };
  if (window.MutationObserver) { let q = 0; new MutationObserver(() => { if (q) return; q = 1; setTimeout(() => { q = 0; try { trainerForm(); } catch (e) { console.error(e); } }, 80); }).observe(document.documentElement, { childList: true, subtree: true }); }
  // 기본 문의 화면 대신 이 화면을 써요(메뉴 꾸미기는 다른 파일들이 그대로 해요)
  if (window.Admin4 && Admin4.pages) Admin4.pages.complaints = page;
})();
