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
  // 문의한 분이 이 단지에서 신청한 수업(어떤 프로그램, 강사, 지금 상태)을 문의 카드에 바로 보여요
  function histMini(m) {
    const u = byId('users', m.userId); if (!u || !window.U8Hist) return '';
    const H = U8Hist(m, u); const md = (d) => { const t = Date.parse(d || 0); if (!t) return ''; const q = new Date(t + 9 * 36e5).toISOString(); return Number(q.slice(5, 7)) + '월 ' + Number(q.slice(8, 10)) + '일'; };
    if (!H.length) return `<div class="a9-hm"><b>📋 ${E(u.name || '')}님 신청 내역</b><p class="none">이 단지에서 신청한 수업이 없어요</p></div>`;
    return `<div class="a9-hm"><b>📋 ${E(u.name || '')}님 신청 내역 ${H.length}건</b>${H.slice(0, 6).map((x) => `<p class="${x.on ? '' : 'x'}"><i class="${x.a.status === 'waiting' ? 'w' : x.on ? '' : 'x'}">${E(x.st)}</i><span><b>${E(x.p.name || '지난 수업')}</b><small>${E([x.tn ? '강사 ' + x.tn : '', x.p.schedule, (x.a.appliedAt || x.a.createdAt) ? md(x.a.appliedAt || x.a.createdAt) + ' 신청' : '', x.a.movedFromName ? x.a.movedFromName + '에서 옮김' : '', x.a.cancelledAt ? md(x.a.cancelledAt) + ' 취소' : ''].filter(Boolean).join(' · '))}</small></span></p>`).join('')}</div>`;
  }
  const stateOf = (m) => (window.U8Need && U8Need(m) ? 'need' : m.status === '완료' ? 'done' : 'wait');
  // 완료 처리한 사람·시간 (예전 기록은 사람이 안 남아 있어요)
  const doneLine = (m) => m.status !== '완료' ? '' : `<p class="a9-done">✓ 완료 처리 · ${m.doneBy ? E(m.doneBy) : '누가 했는지 기록 없음 (12월 5일 전에는 안 남았어요)'}${m.doneAt ? ' · ' + E(fmtDT(m.doneAt)) : ''}${U8Need && U8Need(m) ? ' <b>· 그 뒤 입주민이 다시 물어봤어요</b>' : ''}</p>`;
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
  .a9-det .a9-act{display:flex!important;flex-wrap:nowrap!important;gap:6px!important;align-items:center;}.a9-det .a9-act>*{flex:0 0 auto;min-height:46px!important;height:46px;padding:0 11px!important;font-size:15px!important;white-space:nowrap;margin:0!important;border-radius:12px}.a9-det .a9-act .a9-fwbtn{flex:1 1 auto;min-width:0;overflow:hidden;text-overflow:ellipsis}.a9-det .a9-act select.st-sel{width:auto!important;min-width:0;padding:0 22px 0 9px!important}
  @media (max-width:560px){.a9-det{padding-left:14px!important}}
  .a9-tprow>td{padding:0 0 12px!important;border:0!important;display:block}.a9-tprow>td::before{display:none!important}.a9-tp2{margin:0;border:1.5px solid #cfe2f3;border-radius:14px;background:#f6faff;overflow:hidden}.a9-tp2>summary{display:flex;gap:10px;align-items:center;padding:10px 12px;cursor:pointer;list-style:none}.a9-tp2>summary::-webkit-details-marker{display:none}.a9-tp2>summary img,.a9-tp2 .nop{width:56px;height:56px;border-radius:12px;object-fit:cover;flex:none;background:#e9eef4;display:grid;place-items:center;font-size:11.5px;color:#667085}.a9-tp2>summary span{display:flex;flex-direction:column;min-width:0}.a9-tp2>summary b{font-size:15.5px}.a9-tp2>summary small{font-size:13px;color:#667085;word-break:keep-all}.a9-tp2>.ta{padding:0 12px 12px}
  .a9-done{margin:6px 0 0;padding:7px 10px;border-radius:10px;background:#f2f4f7;color:#475467;font-size:14px;word-break:keep-all}.a9-done b{color:#b42318}
  .a9-hm{margin:10px 0 0;padding:10px 12px;border-radius:12px;background:#f6f8fb;border:1px solid #e3e8ef}.a9-hm>b{display:block;font-size:14.5px;margin-bottom:4px}.a9-hm p{display:flex;gap:8px;align-items:flex-start;margin:0;padding:6px 0;border-top:1px solid #eef1f5}.a9-hm p.none{color:#667085;font-size:14px;border:0}.a9-hm i{flex:none;font-style:normal;font-size:12.5px;font-weight:800;padding:2px 8px;border-radius:99px;background:#e7f6ec;color:#067647}.a9-hm i.w{background:#fff4e5;color:#9a5b00}.a9-hm i.x{background:#f2f4f7;color:#667085}.a9-hm span{display:flex;flex-direction:column;min-width:0}.a9-hm span b{font-size:15px;word-break:keep-all}.a9-hm small{font-size:13px;color:#667085;word-break:keep-all}.a9-hm p.x span b{color:#667085}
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
    else if (m.move) g = '<b>답장</b>을 누르면 <b>반 옮기기</b> 버튼이 있어요. 옮긴 뒤 답장을 보내면 끝이에요.';
    else if (/반 변경|취소|환불/.test(tx)) g = '<b>답장</b>을 누르면 이 분이 신청한 수업이 보여요. 반을 옮기거나 취소한 뒤 답장을 보내세요. 마감이 지난 요청이면 가능 여부를 먼저 알려 주세요.';
    else if (/휴강|대강|시간|장소/.test(tx)) g = '강사님께 확인한 뒤 <b>답장하기</b>에서 수강생 알림을 보낼 수 있어요.';
    else if (k === 'coach' || /강사/.test(tx)) g = '강사님이 답할 질문이에요. 하루가 지나도 답이 없으면 강사님께 연락해 주세요.';
    else g = '<b>답장</b>을 눌러 답을 보내세요. 빠른 답장 버튼을 누르면 문장이 바로 들어가요.';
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
        ${doneLine(m)}
        ${k !== 'trainer' ? histMini(m) : ''}
        ${gdOf(m, s, k)}
        ${(m.fwdLog || []).length ? `<p class="a9-fw">📨 ${(m.fwdLog || []).slice(-2).map((f) => `${E((f.to || []).map((id) => (byId('users', id) || {}).name || '').filter(Boolean).join(', '))} 님께 확인 요청함 · ${E(fmtDT(f.at))}`).join('<br>')}</p>` : ''}
        ${window.U8AdmThread ? U8AdmThread(m) : m.reply ? `<div class="reply"><b>답변</b><p class="pre">${E(m.reply)}</p></div>` : ''}
        <div class="a9-act">
          <button class="btn sm primary" data-act="aReply" data-id="${E(m.id)}">${s === 'need' ? '답장' : '대화'}</button>
          ${k !== 'trainer' ? `<button class="btn sm outline a9-fwbtn" data-act="a9Fwd" data-id="${E(m.id)}">담당자 확인 요청</button>` : ''}
          <select class="st-sel" data-change="aCpSt" data-id="${E(m.id)}" aria-label="처리 상태">${['접수', '처리중', '완료'].map((f) => `<option ${f === m.status ? 'selected' : ''}>${f}</option>`).join('')}</select>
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
  // 담당자 찾기: 이 분 수업을 맡은 강사(지정된 강사 먼저, 이름만 같은 강사는 '확인 필요'), 다른 강사, 단지 관리자, 총괄관리자
  const roleIn = (u, ap, r) => (u.role === r && u.status === 'approved' && u.aptId === ap) || (u.memberships || []).some((x) => x.aptId === ap && x.role === r && x.status === 'approved');
  const nzN = (v) => String(v || '').replace(/\s|강사|선생님?|트레이너|코치/g, '');
  const tidsOf = (p) => (p.trainerIds && p.trainerIds.length ? p.trainerIds : p.trainerId ? [p.trainerId] : []);
  const nameHit = (p, t) => { const k = nzN(p.instructor); return k.length >= 2 && (nzN(t.name).length >= 2 && (nzN(t.name).includes(k) || k.includes(nzN(t.name))) || (t.affiliation && nzN(t.affiliation).length >= 2 && k.includes(nzN(t.affiliation)))); };
  // 같은 사람이 계정을 여러 개 갖고 있으면(전화번호가 같으면) 한 줄로 보여요. 알림은 그 계정들 모두에 가요
  const realPh = (v) => { const d = dg(v); return d.length >= 10 && !/^01\d(\d)\1{6,7}$/.test(d) ? d : ''; };
  const uniqP = (list) => { const out = [], by = {}; list.forEach((u) => { const k = realPh(u.phone) ? 'p' + realPh(u.phone) : 'i' + u.id; if (by[k]) { by[k]._ids.push(u.id); if (!(by[k].photo || by[k].profileImg) && (u.photo || u.profileImg)) Object.assign(by[k], { photo: u.photo, profileImg: u.profileImg }); return; } const c = Object.assign({}, u, { _ids: [u.id] }); by[k] = c; out.push(c); }); return out; };
  function peopleOf(m) {
    const ap = m.aptId, U = db().users || [], meId = (App.me || {}).id;
    const T = U.filter((u) => roleIn(u, ap, 'trainer')), S = U.filter((u) => u.id !== meId && roleIn(u, ap, 'staff')), A = U.filter((u) => u.id !== meId && u.role === 'admin');
    const me = byId('users', m.userId) || {}, ph = dg(me.phone);
    const apps = (db().liteApps || []).filter((a) => a.aptId === ap && ph && dg(a.phone) === ph && a.status !== 'cancelled');
    // 문의할 때 고른 수업이 있으면 그 수업 강사만 담당으로 봐요 (신청한 다른 수업 강사와 섞이지 않게)
    const progs = (db().liteProgs || []).filter((p) => (m.progId ? p.id === m.progId : apps.some((a) => a.progId === p.id)));
    const sure = new Set(), guess = new Set(), what = {};
    progs.forEach((p) => {
      const ids = tidsOf(p), byApp = apps.filter((a) => a.progId === p.id && a.trainerId).map((a) => a.trainerId);
      T.forEach((t) => {
        // 이 분이 신청한 수업의 강사 이름(또는 소속)과 맞으면 담당으로 봐요. 같은 이름이 여럿일 때만 확인을 부탁해요
        const nmAll = !ids.length && !byApp.length ? T.filter((x) => nameHit(p, x)) : [];
        const ok = ids.includes(t.id) || byApp.includes(t.id) || (nmAll.length === 1 && nmAll[0].id === t.id), nm = nmAll.length > 1 && nmAll.some((x) => x.id === t.id);
        if (ok) sure.add(t.id); else if (nm) guess.add(t.id); else return;
        (what[t.id] = what[t.id] || []).push(p.name);
      });
    });
    const teach = (t) => (db().liteProgs || []).filter((p) => p.aptId === ap && !p.hidden && (tidsOf(p).includes(t.id) || (!tidsOf(p).length && nameHit(p, t)))).map((p) => p.name);
    return { T, S, A, sure, guess, what, teach };
  }
  const smsUrl = (phones, body) => { const ios = /iPhone|iPad|iPod/i.test(navigator.userAgent); return ios ? `sms:/open?addresses=${phones.join(',')}&body=${encodeURIComponent(body)}` : `sms:${phones.join(',')}?body=${encodeURIComponent(body)}`; };
  const ymd2 = (d) => { const t = Date.parse(d || 0); if (!t) return ''; const k = new Date(t + 9 * 36e5).toISOString(); return Number(k.slice(5, 7)) + '월 ' + Number(k.slice(8, 10)) + '일'; };
  // 이 입주민이 뭘 신청했고 어떻게 다녀갔는지 한눈에
  function residentBox(m, u) {
    const H = window.U8Hist ? U8Hist(m, u) : [];
    const at = (db().attendance || []).filter((a) => a.userId === u.id && a.aptId === m.aptId).sort((a, b) => String(b.date || '').localeCompare(String(a.date || '')));
    const m30 = new Date(Date.now() - 30 * 864e5 + 9 * 36e5).toISOString().slice(0, 10), n30 = at.filter((a) => String(a.date || '') >= m30).length;
    const qs = (db().complaints || []).filter((c) => c.userId === u.id).length;
    const mb = u.aptId === m.aptId ? u : (u.memberships || []).find((x) => x.aptId === m.aptId) || {};
    const dh = mb.dong ? `${mb.dong}동 ${mb.ho || ''}호` : '';
    return `<div class="a9-rb"><b>${E(u.name || '입주민')}님${dh ? ' · ' + E(dh) : ''}</b>
      <small>${E(aptName(m.aptId))}${u.createdAt ? ' · ' + E(ymd2(u.createdAt)) + ' 가입' : ''}</small>
      <div class="a9-rh">${H.length ? H.slice(0, 8).map((x) => `<p class="${x.on ? '' : 'x'}"><i class="${x.a.status === 'waiting' ? 'w' : x.on ? '' : 'x'}">${E(x.st)}</i><span>${E(x.p.name || '지난 수업')}<small>${E([x.tn ? '강사 ' + x.tn : '', x.p.schedule, (x.a.appliedAt || x.a.createdAt) ? ymd2(x.a.appliedAt || x.a.createdAt) + ' 신청' : '', x.a.movedFromName ? x.a.movedFromName + '에서 옮김' : '', x.a.cancelledAt ? ymd2(x.a.cancelledAt) + ' 취소' : ''].filter(Boolean).join(' · '))}</small></span></p>`).join('') : '<p class="none">신청한 수업이 없어요</p>'}</div>
      <div class="a9-ra"><span>🚪 입장 최근 30일 <b>${n30}번</b>${at[0] ? ` (마지막 ${E(ymd2(at[0].date + 'T00:00:00+09:00'))})` : ''}</span><span>💬 문의 <b>${qs}건</b></span></div></div>`;
  }
  function personRow(p, kind, on, note, teach) {
    const tel = dg(p.phone), role = kind === 't' ? '강사' : kind === 's' ? '단지 관리자' : '총괄관리자';
    const tl = teach || [];
    return `<div class="a9-pr"><label><input type="checkbox" name="fw" value="${E((p._ids || [p.id]).join(','))}" ${on ? 'checked' : ''}><span><b>${E(p.name || '')} <em>${role}</em></b><small>${E(tel ? tel.replace(/^(\d{3})(\d{3,4})(\d{4})$/, '$1-$2-$3') : '번호 없음')}${note ? ' · ' + note : ''}</small></span></label>
      <details class="a9-pf"><summary>프로필</summary><div>
        ${p.photo || p.profileImg ? `<img src="${E(p.photo || p.profileImg)}" alt="">` : ''}
        <dl><dt>역할</dt><dd>${role}${p.affiliation ? ' · ' + E(p.affiliation) : ''}</dd>
        ${tel ? `<dt>전화</dt><dd><a href="tel:${E(tel)}">${E(tel.replace(/^(\d{3})(\d{3,4})(\d{4})$/, '$1-$2-$3'))}</a></dd>` : ''}
        ${(p.specialties || []).length ? `<dt>분야</dt><dd>${E(p.specialties.join(', '))}</dd>` : ''}${p.years ? `<dt>경력</dt><dd>${E(p.years)}</dd>` : ''}
        ${kind === 't' ? `<dt>맡은 수업</dt><dd>${tl.length ? E(tl.join(', ')) : '지정된 수업 없음'}</dd>` : ''}
        ${p.createdAt ? `<dt>가입</dt><dd>${E(ymd2(p.createdAt))}</dd>` : ''}${p.bio ? `<dt>소개</dt><dd>${E(String(p.bio).slice(0, 120))}</dd>` : ''}</dl></div></details></div>`;
  }
  App.ACT.a9Fwd = function (el) {
    const m = byId('complaints', el.dataset.id); if (!m) return;
    const P = peopleOf(m), u = byId('users', m.userId) || {};
    if (!P.T.length && !P.S.length && !P.A.length) return toast('이 단지에 보낼 담당자가 없어요. 회원 화면에서 강사·단지 관리자 승인부터 해 주세요');
    const bd = String(m.body || m.title || '').replace(/\s+/g, ' ').trim(), hs = window.U8Hist ? U8Hist(m, u).filter((x) => x.on) : [], hl = hs.length ? `\n신청: ${hs.slice(0, 2).map((x) => (x.st !== '신청' ? x.st + ' ' : '') + (x.p.name || '') + (x.p.schedule ? '(' + x.p.schedule + ')' : '')).join(', ')}${hs.length > 2 ? ` 외 ${hs.length - 2}개` : ''}` : '', msg = `[아파트홈] 문의 확인 부탁드려요\n${aptName(m.aptId)} · ${u.name || '입주민'}님\n"${bd.length > 40 ? bd.slice(0, 40) + '…' : bd}"${hl}\nhttps://apt-home.co.kr/q/${m.id}`;
    const mine = P.T.filter((t) => P.sure.has(t.id) || P.guess.has(t.id)), other = P.T.filter((t) => !mine.includes(t));
    const tNote = (t) => (P.what[t.id] ? E([...new Set(P.what[t.id])].join(', ')) : '') + (P.guess.has(t.id) ? ' <i class="a9-gs">같은 이름 강사가 여럿이에요 · 전화번호로 확인해 주세요</i>' : '');
    const grp = (title, list, kind, on, note) => list.length ? `<p class="a9-gt">${title}</p>${uniqP(list).map((x) => personRow(x, kind, on(x), note(x), kind === 't' ? P.teach(x) : null)).join('')}` : '';
    const anyMine = mine.length > 0, Sx = uniqP(P.S), none = !anyMine && !Sx.length;
    // 담당 강사와 단지 관리자만 보여요. 둘 다 없을 때만 이 단지 강사·총괄관리자를 보여 줘요
    const Ax = none ? uniqP(P.A) : [];
    openModal('담당자에게 확인 요청', `${residentBox(m, u)}
      <p class="a9-hint">${m.progName ? `📚 입주민이 고른 수업: <b>${E(m.progName)}</b><br>` : ''}${anyMine ? '이 분 수업을 맡은 강사를 골라 뒀어요.' : (Sx.length ? '이 분 수업에 지정된 강사가 없어요. 단지 관리자를 골라 뒀어요.' : '담당 강사와 단지 관리자가 없어요. 받을 사람을 골라 주세요.')} 받을 사람을 고르면 번호와 내용이 채워진 문자가 열려요. <b>프로필</b>을 누르면 그 사람 정보를 바로 볼 수 있어요.</p>
      <div class="a9-fwl">${grp('이 분 수업 담당 강사', mine, 't', (t) => P.sure.has(t.id) || (!P.sure.size && P.guess.has(t.id)), tNote)}
      ${grp('단지 관리자', Sx, 's', () => !anyMine, () => '')}
      ${none ? grp('이 단지 강사', other, 't', () => false, () => '') + grp('총괄관리자', Ax, 'a', () => !other.length, () => '') : ''}</div>
      <label style="display:block;margin:14px 0 6px;font-weight:700;font-size:15px">보낼 문자 <small style="font-weight:600;color:#667085">(고쳐도 돼요)</small></label><textarea id="a9FwT" rows="6" style="width:100%;font-size:15.5px;line-height:1.55;padding:12px;border-radius:12px;border:1.5px solid #d0d8e2">${E(msg)}</textarea>
      <button class="btn primary block" data-act="a9FwdGo" data-id="${E(m.id)}" style="min-height:54px;font-size:17px;margin-top:12px">📨 문자 보내기</button>
      <p class="a9-hint" style="margin-top:8px">링크를 누르면 강사는 질문함에서, 관리자는 관리자 화면 답장 창에서 이 문의가 바로 열려요.</p>`, { sheet: true });
  };
  App.ACT.a9FwdGo = async function (el) {
    const ids = [...new Set([...document.querySelectorAll('#modal input[name=fw]:checked')].flatMap((x) => x.value.split(',')).filter(Boolean))], body = (document.getElementById('a9FwT') || {}).value || '';
    if (!ids.length) return toast('받을 사람을 골라 주세요');
    el.disabled = true; el.textContent = '보내는 중…';
    let j = {}; try { j = await AH.fn('lite', { op: 'fwdTrainer', id: el.dataset.id, to: ids }); } catch (e) { j = { error: '연결이 잠시 불안정해요. 다시 눌러 주세요' }; }
    if (j.error) { el.disabled = false; el.textContent = '📨 문자 보내기'; return toast(j.error); }
    const m = byId('complaints', el.dataset.id); if (m) { m.fwdLog = [...(m.fwdLog || []), { to: ids, by: (App.me || {}).id, name: (App.me || {}).name, at: new Date().toISOString() }]; }
    const phones = [...new Set((j.to || []).map((x) => String(x.phone || '').replace(/\D/g, '')).filter(Boolean))];
    try { navigator.clipboard && navigator.clipboard.writeText(body); } catch (e) {}
    if (phones.length) location.href = smsUrl(phones, body);
    closeModal(); App.refresh();
    toast(phones.length ? '문자 앱을 열었어요. 보내기만 누르세요 (문구도 복사해 뒀어요)' : '번호가 없어 문구만 복사했어요. 앱 알림은 보냈어요');
  };
  App.ACT.a9Tog = function (el) {
    const id = el.dataset.id, r = el.closest('.a9-row'); if (!r) return;
    const det = r.querySelector('.a9-det'), open = det.hidden;
    det.hidden = !open; r.classList.toggle('open', open); el.setAttribute('aria-expanded', String(open));
    if (open) openSet.add(id); else openSet.delete(id);
  };


  /* ---------- 강사: 여러 명 지정(프로그램 편집 창 모양), 회원 수정 창에 학력·소개 이미지 ---------- */
  const st2 = document.createElement('style');
  st2.textContent = `.a9-fwl{gap:0!important}.a9-fwl .a9-pr>label{border:0!important;border-radius:0!important}.a9-fwl .a9-pr em,.a9-fwl .a9-pr b em{display:inline}.a9-fwl .a9-pf dl small{display:inline}.a9-rb{padding:12px 14px;border-radius:14px;background:#f6f8fb;border:1px solid #e3e8ef;margin-bottom:10px}.a9-rb>b{display:block;font-size:16.5px}.a9-rb>small{display:block;color:#667085;font-size:13.5px;margin-top:2px}
  .a9-rh{margin-top:8px;border-top:1px solid #e9edf3}.a9-rh p{display:flex;gap:8px;align-items:flex-start;margin:0;padding:7px 0;border-bottom:1px solid #eef1f5}.a9-rh p.none{color:#667085;font-size:14px}
  .a9-rh i{flex:none;font-style:normal;font-size:12.5px;font-weight:800;padding:2px 8px;border-radius:99px;background:#e7f6ec;color:#067647}.a9-rh i.w{background:#fff4e5;color:#9a5b00}.a9-rh i.x{background:#f2f4f7;color:#667085}
  .a9-rh span{display:flex;flex-direction:column;min-width:0;font-size:15px;font-weight:700;word-break:keep-all}.a9-rh small{font-weight:500;font-size:13px;color:#667085}.a9-rh p.x span{color:#667085}
  .a9-ra{display:flex;flex-wrap:wrap;gap:6px 14px;margin-top:8px;font-size:14px;color:#344054}
  .a9-hint{margin:0 0 8px;color:#4b5b70;font-size:14.5px;line-height:1.5;word-break:keep-all}.a9-gt{margin:12px 0 6px;font-size:14px;font-weight:800;color:#344054}.a9-more{margin-top:10px;border:1.5px dashed #cfd8e3;border-radius:14px;padding:0 12px}.a9-more>summary{list-style:none;cursor:pointer;min-height:50px;display:flex;align-items:center;gap:8px;font-weight:800;font-size:15.5px;color:#344054}.a9-more>summary::-webkit-details-marker{display:none}.a9-more>summary::before{content:'▸';color:#98a2b3}.a9-more[open]>summary::before{content:'▾'}.a9-more>summary small{color:#667085;font-weight:700}.a9-more[open]{padding-bottom:10px}
  .a9-pr{border:1.5px solid #e3e8ef;border-radius:14px;margin-bottom:8px;background:#fff;overflow:hidden}.a9-pr>label{display:flex;gap:10px;align-items:center;padding:12px;margin:0;cursor:pointer}
  .a9-pr input[type=checkbox]{width:24px;height:24px;flex:none}.a9-pr label span{display:flex;flex-direction:column;min-width:0}.a9-pr label b{font-size:16px}.a9-pr em{font-style:normal;font-size:12.5px;font-weight:700;color:#175cd3;background:#eef4ff;border-radius:99px;padding:1px 7px;margin-left:4px}
  .a9-pr label small{font-size:13.5px;color:#667085;word-break:keep-all}.a9-gs{font-style:normal;color:#b54708;font-weight:700}
  .a9-pf summary{padding:8px 12px;border-top:1px solid #eef1f5;font-size:14px;font-weight:700;color:#175cd3;cursor:pointer;list-style:none}.a9-pf summary::-webkit-details-marker{display:none}.a9-pf summary::before{content:'👤 '}
  .a9-pf[open] summary{background:#f6f9ff}.a9-pf>div{display:flex;gap:12px;padding:10px 12px 12px;align-items:flex-start}.a9-pf img{width:64px;height:80px;object-fit:cover;border-radius:10px;flex:none}
  .a9-pf dl{display:grid;grid-template-columns:auto 1fr;gap:4px 10px;margin:0;font-size:14px;min-width:0}.a9-pf dt{color:#667085;font-weight:600}.a9-pf dd{margin:0;word-break:keep-all}.a9-pf a{color:#175cd3;font-weight:700}
  .lp-trs{display:grid;gap:8px;margin:4px 0}.lp-trs-t{font-weight:700}.lp-trs-l{display:flex;flex-wrap:wrap;gap:6px}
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

/* 목록 사진(썸네일)에 보일 곳 고르기: 사진에서 얼굴·로고를 누르거나, 얼굴 자동 찾기 */
(function () {
  if (!window.App || !App.ACT) return;
  const st = document.createElement('style');
  st.textContent = `.lp-fp{display:grid;gap:6px;margin:4px 0 10px;padding:12px;border-radius:14px;background:#f6f9fc;border:1px solid #dfe7f0}.lp-fp>b{font-size:15px}.lp-fp>small{font-size:13.5px;color:#4b5b70;word-break:keep-all}
.lp-fp-r{display:flex;gap:10px;align-items:flex-start}.lp-fp-big{position:relative;flex:1;min-width:0;border-radius:10px;overflow:hidden;background:#e9eef4;cursor:crosshair;min-height:60px}
.lp-fp-big img{display:block;width:100%;height:auto;pointer-events:none}.lp-fp-big i{position:absolute;width:26px;height:26px;margin:-13px 0 0 -13px;border-radius:50%;border:3px solid #fff;box-shadow:0 0 0 2px #1677d2,0 2px 6px rgba(0,0,0,.35);pointer-events:none}
.lp-fp-sm{flex:none;width:84px;height:84px;border-radius:14px;overflow:hidden;background:#e9eef4;border:2px solid #1677d2}.lp-fp-sm img{width:100%;height:100%;object-fit:cover;display:block}
.lp-fp-auto{justify-self:start;padding:8px 14px;border-radius:999px;border:1.5px solid #c9dcf2;background:#fff;color:#175cd3;font:inherit;font-size:14.5px;font-weight:800;cursor:pointer}`;
  document.head.appendChild(st);
  const box = () => document.querySelector('#modal .lp-fp');
  const setPos = (x, y) => {
    const b = box(); if (!b) return;
    const pos = `${Math.round(x)}% ${Math.round(y)}%`;
    b.querySelector('input[name=imgPos]').value = pos;
    const i = b.querySelector('.lp-fp-big i'); if (i) { i.style.left = Math.round(x) + '%'; i.style.top = Math.round(y) + '%'; }
    const sm = b.querySelector('.lp-fp-sm img'); if (sm) sm.style.objectPosition = pos;
  };
  const curSrc = () => { const f = document.querySelector('#modal input[name=image]'); return f ? f.value.trim() : ''; };
  const sync = () => {
    const b = box(); if (!b) return; const src = curSrc();
    const big = b.querySelector('.lp-fp-big'), sm = b.querySelector('.lp-fp-sm');
    const bi = big.querySelector('img'), si = sm.querySelector('img');
    if (!src) { if (bi) bi.remove(); if (si) si.remove(); return; }
    if (bi && bi.getAttribute('src') === src) return;
    big.querySelectorAll('img').forEach((x) => x.remove()); sm.innerHTML = '';
    const a = document.createElement('img'); a.src = src; a.alt = ''; big.prepend(a);
    const c = document.createElement('img'); c.src = src; c.alt = ''; sm.appendChild(c);
    setPos(50, 50); auto(true);
  };
  App.ACT.lpFocus = function (el, ev) {
    const img = el.querySelector('img'); if (!img || !ev) return;
    const r = img.getBoundingClientRect(); const x = ((ev.clientX - r.left) / r.width) * 100, y = ((ev.clientY - r.top) / r.height) * 100;
    setPos(Math.max(0, Math.min(100, x)), Math.max(0, Math.min(100, y)));
  };
  // 얼굴(살색이 모인 곳)을 먼저 찾고, 없으면 색이 진하고 글자·로고처럼 대비가 큰 곳을 골라요
  async function auto(quiet) {
    const src = curSrc(); if (!src) return quiet || toast('먼저 대표 사진을 넣어 주세요');
    try {
      if ('FaceDetector' in window) {
        const im = await loadImg(src); const fs = await new window.FaceDetector({ maxDetectedFaces: 3 }).detect(im);
        if (fs && fs.length) { const f = fs.sort((a, b) => b.boundingBox.width - a.boundingBox.width)[0].boundingBox; setPos((f.x + f.width / 2) / im.naturalWidth * 100, (f.y + f.height / 2) / im.naturalHeight * 100); return quiet || toast('얼굴을 찾았어요'); }
      }
      const im = await loadImg(src), W = 48, H = Math.max(8, Math.round(48 * im.naturalHeight / im.naturalWidth));
      const cv = document.createElement('canvas'); cv.width = W; cv.height = H; const cx = cv.getContext('2d'); cx.drawImage(im, 0, 0, W, H);
      const d = cx.getImageData(0, 0, W, H).data, G = 6, gw = W / G, gh = H / G, skin = Array(G * G).fill(0), sal = Array(G * G).fill(0);
      for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
        const k = (y * W + x) * 4, r = d[k], g = d[k + 1], b = d[k + 2], cb = 128 - 0.169 * r - 0.331 * g + 0.5 * b, cr = 128 + 0.5 * r - 0.419 * g - 0.081 * b;
        const cell = Math.min(G - 1, Math.floor(y / gh)) * G + Math.min(G - 1, Math.floor(x / gw));
        if (cb > 77 && cb < 127 && cr > 137 && cr < 173 && r > 95 && r > g && r > b) skin[cell]++;
        const mx = Math.max(r, g, b), mn = Math.min(r, g, b); sal[cell] += (mx - mn) / 255 + (x > 0 ? Math.abs(r - d[k - 4]) / 255 : 0);
      }
      const per = (W * H) / (G * G); let best = -1, bi = 0;
      skin.forEach((v, i) => { if (v / per > 0.25 && v > best) { best = v; bi = i; } });
      let msg = '얼굴로 보이는 곳을 골랐어요';
      if (best < 0) { sal.forEach((v, i) => { if (v > best) { best = v; bi = i; } }); msg = '얼굴은 못 찾아서 로고·글자처럼 눈에 띄는 곳을 골랐어요'; }
      setPos(((bi % G) + 0.5) / G * 100, (Math.floor(bi / G) + 0.5) / G * 100);
      if (!quiet) toast(msg + '. 다르면 사진에서 직접 눌러 주세요');
    } catch (e) { if (!quiet) toast('자동으로 찾지 못했어요. 사진에서 얼굴이나 로고를 직접 눌러 주세요'); }
  }
  function loadImg(src) { return new Promise((ok, no) => { const i = new Image(); i.crossOrigin = 'anonymous'; i.onload = () => ok(i); i.onerror = no; i.src = src; }); }
  App.ACT.lpFocusAuto = function () { auto(false); };
  // 사진을 바꾸면 미리보기도 같이 바뀌어요. 처음 여는데 위치가 비어 있으면 자동으로 한 번 찾아요
  document.addEventListener('input', (e) => { if (e.target && e.target.name === 'image' && e.target.closest('#lpF')) setTimeout(sync, 50); });
  document.addEventListener('change', (e) => { if (e.target && e.target.name === 'image' && e.target.closest('#lpF')) setTimeout(sync, 50); });
  new MutationObserver(() => { const b = box(); if (!b || b.dataset.init) return; b.dataset.init = '1'; if (!b.querySelector('input[name=imgPos]').value && curSrc()) auto(true);
    const pv = document.querySelector('#lpF .ip-prev'); if (pv) new MutationObserver(() => setTimeout(sync, 80)).observe(pv, { childList: true, subtree: true }); }).observe(document.body, { childList: true, subtree: true });
})();


/* 승인 대기 회원: 내가 바로 못 하면 단지 관리자·총괄관리자에게 승인 요청 문자를 만들어 보내요 */
(function () {
  if (!window.App || !App.ACT) return;
  const E = (v) => (window.esc ? esc(v) : String(v == null ? '' : v)), dg = (v) => String(v || '').replace(/\D/g, '');
  const fmt = (t) => t.replace(/^(\d{3})(\d{3,4})(\d{4})$/, '$1-$2-$3');
  const realPh = (v) => { const d = dg(v); return d.length >= 10 && !/^01\d(\d)\1{6,7}$/.test(d) ? d : ''; };
  const RL = { trainer: '강사', staff: '단지 관리자', resident: '입주민', admin: '총괄관리자' };
  const md = (d) => { const t = Date.parse(d || 0); if (!t) return ''; const k = new Date(t + 9 * 36e5).toISOString(); return Number(k.slice(5, 7)) + '월 ' + Number(k.slice(8, 10)) + '일'; };
  const stIn = (u, ap) => (u.role === 'staff' && u.status === 'approved' && u.aptId === ap) || (u.memberships || []).some((x) => x.aptId === ap && x.role === 'staff' && x.status === 'approved');
  const smsUrl = (phones, body) => /iPhone|iPad|iPod/i.test(navigator.userAgent) ? `sms:/open?addresses=${phones.join(',')}&body=${encodeURIComponent(body)}` : `sms:${phones.join(',')}?body=${encodeURIComponent(body)}`;
  App.ACT.a9AprFwd = function (el) {
    const u = byId('users', el.dataset.id); if (!u) return;
    const mb = u.status === 'pending' ? { aptId: u.aptId, role: u.requestedRole || u.role, dong: u.dong, ho: u.ho } : (u.memberships || []).find((x) => x.status === 'pending') || { aptId: u.aptId, role: u.role };
    const ap = mb.aptId, role = RL[mb.role === 'admin' ? 'resident' : mb.role] || '입주민', meId = (App.me || {}).id;
    const one = (L) => { const seen = new Set(); return L.filter((x) => { const k = realPh(x.phone) ? realPh(x.phone) : x.id; if (seen.has(k)) return false; seen.add(k); return true; }); };
    const S = one((db().users || []).filter((x) => x.id !== meId && stIn(x, ap))), A = one((db().users || []).filter((x) => x.id !== meId && x.role === 'admin')).filter((a) => !S.some((x) => realPh(x.phone) && realPh(x.phone) === realPh(a.phone)));
    if (!S.length && !A.length) return toast('보낼 단지 관리자나 총괄관리자가 없어요');
    const where = u.outsider ? '외부 회원' + (u.region && (u.region.text || u.region.gu) ? ' · ' + (u.region.text || [u.region.gu, u.region.dong].filter(Boolean).join(' ')) : '') : (mb.dong ? `${mb.dong}동 ${mb.ho || ''}호` : '');
    const aff = u.affiliation || mb.affiliation || '';
    const msg = `[아파트홈] 가입 승인 부탁드려요\n${aptName(ap)} · ${u.name || ''}님 (${role} 신청${aff ? ' · ' + aff : ''})\n${[where, md(u.createdAt || mb.requestedAt) ? md(u.createdAt || mb.requestedAt) + ' 가입' : ''].filter(Boolean).join(' · ')}\nhttps://apt-home.co.kr/?a=${encodeURIComponent(u.id)}#/admin/members`;
    const row = (p, kind, on) => { const t = dg(p.phone); return `<div class="a9-pr"><label><input type="checkbox" name="afw" value="${E(p.id)}" data-ph="${E(t)}" ${on ? 'checked' : ''}><span><b>${E(p.name || '')} <em>${kind}</em></b><small>${E(t ? fmt(t) : '번호 없음')}</small></span></label></div>`; };
    openModal('담당자에게 승인 요청', `<div class="a9-rb"><b>${E(u.name || '')}님 · ${E(role)} 신청</b><small>${E(aptName(ap))}${aff ? ' · ' + E(aff) : ''}</small>
        <div class="a9-ra"><span>📞 ${E(dg(u.phone) ? fmt(dg(u.phone)) : '번호 없음')}</span>${where ? `<span>🏠 ${E(where)}</span>` : ''}<span>🗓 ${E(md(u.createdAt) || '')} 가입</span></div></div>
      <p class="a9-hint">승인할 사람을 고르면 번호와 내용이 채워진 문자가 열려요. 링크를 누르면 관리자 화면 회원 목록에서 이 분이 바로 보여요.</p>
      <div class="a9-fwl">${S.length ? `<p class="a9-gt">이 단지 관리자</p>${S.map((p) => row(p, '단지 관리자', true)).join('')}` : ''}${A.length ? (S.length ? `<details class="a9-more"><summary>총괄관리자에게도 보내기 <small>${A.length}명</small></summary>${A.map((p) => row(p, '총괄관리자', false)).join('')}</details>` : `<p class="a9-gt">총괄관리자</p>${A.map((p) => row(p, '총괄관리자', true)).join('')}`) : ''}</div>
      <label style="display:block;margin:14px 0 6px;font-weight:700;font-size:15px">보낼 문자 <small style="font-weight:600;color:#667085">(고쳐도 돼요)</small></label><textarea id="a9AprT" rows="5" style="width:100%;font-size:15.5px;line-height:1.55;padding:12px;border-radius:12px;border:1.5px solid #d0d8e2">${E(msg)}</textarea>
      <button class="btn primary block" data-act="a9AprGo" style="min-height:54px;font-size:17px;margin-top:12px">📨 문자 보내기</button>`, { sheet: true });
  };
  App.ACT.a9AprGo = function () {
    const ph = [...new Set([...document.querySelectorAll('#modal input[name=afw]:checked')].map((x) => x.dataset.ph).filter(Boolean))], body = (document.getElementById('a9AprT') || {}).value || '';
    if (!document.querySelector('#modal input[name=afw]:checked')) return toast('받을 사람을 골라 주세요');
    try { navigator.clipboard && navigator.clipboard.writeText(body); } catch (e) {}
    if (ph.length) location.href = smsUrl(ph, body);
    closeModal(); toast(ph.length ? '문자 앱을 열었어요. 보내기만 누르세요 (문구도 복사해 뒀어요)' : '번호가 없어 문구만 복사했어요');
  };
  // 승인 버튼 옆에 "승인 요청" 버튼을 붙여요 (회원 목록, 승인 대기 창 어디서든)
  const isTrA = (u) => !!u && (u.role === 'trainer' || u.requestedRole === 'trainer' || (u.memberships || []).some((m) => m.role === 'trainer'));
  const add = () => document.querySelectorAll('[data-act="aApprove"]').forEach((b) => {
    if (b.dataset.a9 || !b.dataset.id) return; b.dataset.a9 = '1';
    // 강사 신청자는 회원 카드에서 바로 사진과 소개를 펼쳐 볼 수 있게 (승인 대기 창은 원래 있어요)
    const u0 = byId('users', b.dataset.id), tr = b.closest('tr');
    if (u0 && isTrA(u0) && window.AHTrainerInfo && tr && !(tr.nextElementSibling && tr.nextElementSibling.classList.contains('a9-tprow')) && !b.closest('#pendList')) {
      const ph = u0.photo || (u0.photos || [])[0];
      const d = document.createElement('details'); d.className = 'a9-tp2'; d.open = true;
      d.innerHTML = `<summary>${ph ? `<img src="${E(ph)}" alt="">` : '<span class="nop">사진 없음</span>'}<span><b>강사 사진·소개 자세히</b><small>${E([u0.affiliation, (u0.specialties || []).slice(0, 2).join(', '), u0.years].filter(Boolean).join(' · ') || '아직 적은 정보가 없어요')}</small></span></summary><div class="tr-admin ta">${AHTrainerInfo(u0)}</div>`;
      const nr = document.createElement('tr'); nr.className = 'a9-tprow'; const td = document.createElement('td'); td.colSpan = tr.children.length || 1; td.appendChild(d); nr.appendChild(td); tr.insertAdjacentElement('afterend', nr);
    }
    // 한 사람에게 승인 버튼이 여러 개여도(강사로 승인, 입주민으로) 승인 요청은 하나만
    const box = b.closest('.pend-i, tr, .crm-act, .card') || b.parentElement;
    if (box && box.querySelector(`.a9-aprb[data-id="${b.dataset.id}"]`)) return;
    const x = document.createElement('button'); x.type = 'button'; x.className = (b.className || 'btn').replace(/\bprimary\b/, 'outline') + ' a9-aprb'; x.dataset.act = 'a9AprFwd'; x.dataset.id = b.dataset.id; x.textContent = '📨 승인 요청';
    b.insertAdjacentElement('afterend', x);
  });
  new MutationObserver(() => add()).observe(document.body, { childList: true, subtree: true });
  add();
})();

/* 설문 결과 창: 결과 보고서(화면·PDF)와 관리자에게 보내기 버튼 */
(function () {
  const go = (id, q) => { location.href = '/r/' + encodeURIComponent(id) + (q || ''); };
  const wrap = (n) => {
    const o = window.App && App.ACT && App.ACT.svResult; if (!o) return n < 30 && setTimeout(() => wrap(n + 1), 400); if (o.a9r) return;
    const w = function (el) {
      const r = o.apply(this, arguments), id = el && el.dataset && el.dataset.id;
      setTimeout(() => { const ft = document.querySelector('#modal .modal-foot, #modal footer, #modal .foot'), box = ft || document.querySelector('#modal .modal-body, #modal'); if (!box || !id || box.querySelector('.a9-svr')) return;
        box.insertAdjacentHTML(ft ? 'afterbegin' : 'beforeend', `<div class="a9-svr"><button type="button" class="btn primary" data-act="a9SvRep" data-id="${esc(id)}">📄 결과 보고서 보기 · PDF</button><button type="button" class="btn outline" data-act="a9SvShare" data-id="${esc(id)}">관리자에게 보내기</button></div>`); }, 60);
      return r; };
    w.a9r = 1; App.ACT.svResult = w;
  };
  if (window.App && App.ACT) { App.ACT.a9SvRep = (el) => go(el.dataset.id); App.ACT.a9SvShare = (el) => go(el.dataset.id, '?share=1'); }
  wrap(0);
  const st = document.createElement('style');
  st.textContent = '.a9-svr{display:flex;flex-wrap:wrap;gap:8px;width:100%;margin-bottom:8px}.a9-svr .btn{flex:1 1 180px;min-height:50px;font-size:16px;font-weight:800}';
  document.head.appendChild(st);
})();


/* 신청자 화면: 수업 카드를 누르면 수업 정보를 자세히 보여 줘요 */
(function () {
  if (!window.App || !App.ACT) return;
  const E = (v) => (window.esc ? esc(v) : String(v == null ? '' : v).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c])));
  const L = (k) => (window.db ? db()[k] || [] : []);
  const WK = '일월화수목금토';
  const kd = (v, withT) => {
    if (!v) return '';
    const s = String(v); let d;
    if (/Z$|[+-]\d\d:\d\d$/.test(s)) d = new Date(new Date(s).getTime() + 9 * 36e5); else d = new Date(s.length <= 10 ? s + 'T00:00:00Z' : s + 'Z');
    if (isNaN(d)) return E(s);
    const t = `${d.getUTCFullYear()}년 ${d.getUTCMonth() + 1}월 ${d.getUTCDate()}일 (${WK[d.getUTCDay()]})`;
    return withT && s.length > 10 ? `${t} ${String(d.getUTCHours()).padStart(2, '0')}:${String(d.getUTCMinutes()).padStart(2, '0')}` : t;
  };
  const won = (v) => { const n = Number(String(v || '').replace(/[^\d]/g, '')); return n ? n.toLocaleString('ko-KR') + '원' : '무료'; };
  const st = document.createElement('style');
  st.textContent = `.lp-top[data-act=lpInfo]{cursor:pointer;border-radius:12px;transition:background .15s}.lp-top[data-act=lpInfo]:active{background:#eef4fb}
.lp-more{display:inline-flex;align-items:center;gap:2px;margin-top:4px;font-size:13.5px;font-weight:800;color:#1677d2}
.lpi-img{display:block;width:100%;max-height:300px;object-fit:contain;background:#f1f5f9;border-radius:14px;margin-bottom:12px}
.lpi-h{display:grid;gap:4px;margin-bottom:10px}.lpi-h small{font-size:14px;color:#64748b}.lpi-h b{font-size:20px;line-height:1.35;word-break:keep-all}
.lpi-dl{display:grid;grid-template-columns:auto 1fr;gap:0;margin:0 0 12px;border:1px solid #e2e8f0;border-radius:14px;overflow:hidden}
.lpi-dl dt,.lpi-dl dd{margin:0;padding:11px 12px;border-bottom:1px solid #eef2f6;font-size:15px}.lpi-dl dt{background:#f8fafc;color:#475569;font-weight:700;white-space:nowrap}.lpi-dl dd{font-weight:700;color:#0f172a;word-break:keep-all}
.lpi-dl dt:nth-last-of-type(1),.lpi-dl dd:last-of-type{border-bottom:0}.lpi-dl a{color:#1677d2}
.lpi-n{display:grid;grid-template-columns:repeat(3,1fr);gap:8px;margin:0 0 12px}.lpi-n div{padding:12px 6px;border-radius:14px;background:#f1f5f9;text-align:center}.lpi-n b{display:block;font-size:22px}.lpi-n small{font-size:13px;color:#64748b}
.lpi-tx{white-space:pre-wrap;margin:0 0 12px;padding:12px;border-radius:14px;background:#f8fafc;font-size:15px;line-height:1.65;color:#1e293b}
.lpi-bt{display:grid;grid-template-columns:1fr 1fr;gap:8px}.lpi-bt .btn{min-height:50px;font-size:16px}
.lp-grid{gap:8px!important}.lp-card{padding:10px 10px 8px!important;gap:6px!important}.lp-top{gap:10px!important}.lp-name{margin-top:2px!important}.lp-more{margin-top:1px}.lp-card>small.muted{font-size:12.5px;margin:-2px 0}
.lp-act6{display:grid!important;grid-template-columns:1.4fr repeat(5,1fr);gap:4px!important;margin-top:2px}
.la{display:flex;flex-direction:column;align-items:center;justify-content:center;gap:2px;min-width:0;min-height:50px;padding:4px 1px;border-radius:10px;border:1px solid #dbe3ec;background:#fff;color:#1f2937;font:inherit;cursor:pointer;text-decoration:none}
.la i{font-style:normal;font-size:18px;line-height:1}.la b{font-size:12.5px;font-weight:800;white-space:nowrap;letter-spacing:-.4px;overflow:hidden;text-overflow:ellipsis;max-width:100%}
.la:active{transform:scale(.96)}.la-p{background:#1677d2;border-color:#1677d2;color:#fff}.la-x{color:#dc2626;border-color:#fecaca;background:#fff5f5}.la-on{background:#fef3c7;border-color:#fcd34d}
.confirm-msg{white-space:pre-line;line-height:1.6}
.lp-add2{display:grid;grid-template-columns:1fr 1fr;gap:8px;margin:0 0 10px}.lp-add2 .btn{min-height:54px;font-size:16px;font-weight:800;padding:0 6px;justify-content:center;white-space:nowrap}.lp-add2 .btn.outline{border:2px solid #1677d2;color:#1677d2;background:#fff}`;
  document.head.appendChild(st);
  App.ACT.lpInfo = function (el) {
    const p = L('liteProgs').find((x) => x.id === el.dataset.id); if (!p) return;
    const A = L('liteApps').filter((a) => a.progId === p.id);
    const nOn = A.filter((a) => a.status === 'applied' || a.status === 'confirmed' || a.status === 'approved').length;
    const nW = A.filter((a) => a.status === 'waiting').length, nX = A.filter((a) => a.status === 'cancelled').length;
    const tids = p.trainerIds && p.trainerIds.length ? p.trainerIds : p.trainerId ? [p.trainerId] : [];
    const T = tids.map((id) => L('users').find((u) => u.id === id)).filter(Boolean);
    const fmt = (x) => String(x || '').replace(/\D/g, '').replace(/^(\d{3})(\d{3,4})(\d{4})$/, '$1-$2-$3');
    const apt = window.aptName ? aptName(p.aptId) : '';
    const stt = p.hidden ? '숨김' : p.status === 'closed' ? '마감' : p.max && (p.current || 0) >= p.max ? '정원 마감' : '모집중';
    const row = (k, v) => (v ? `<dt>${k}</dt><dd>${v}</dd>` : '');
    const imgs = [p.image, ...((p.images || []))].filter(Boolean);
    openModal('수업 자세히 보기', `${imgs[0] ? `<img class="lpi-img" src="${E(imgs[0])}" alt="">` : ''}
      <div class="lpi-h"><small>${E([apt, p.group && p.group + (p.opt ? ' · ' + p.opt : '')].filter(Boolean).join(' · '))}</small><b>${E(p.name)}</b></div>
      <div class="lpi-n"><div><b>${nOn || p.current || 0}${p.max ? `<small> / ${p.max}</small>` : ''}</b><small>수강</small></div><div><b>${nW}</b><small>대기</small></div><div><b>${nX}</b><small>취소</small></div></div>
      <dl class="lpi-dl">
        ${row('상태', E(stt))}
        ${row('강사', E(p.instructor || '') + (T.length ? T.map((u) => `<br><small>${E(u.name)} ${u.phone ? `<a href="tel:${E(String(u.phone).replace(/\D/g, ''))}">${E(fmt(u.phone))}</a>` : ''}</small>`).join('') : ''))}
        ${row('요일·시간', E(p.schedule || ''))}
        ${row('수강료', E(won(p.price)))}
        ${row('정원', p.max ? `${p.max}명` : '정해지지 않음')}
        ${row('신청 시작', kd(p.applyStart, 1) || '바로')}
        ${row('신청 마감', kd(p.applyEnd, 1) || '정하지 않음 (계속 받아요)')}
        ${row('취소 마감', kd(p.changeUntil, 1))}
        ${row('신청 코드', p.code ? E(p.code) : '')}
        ${row('처음 만든 날', kd(p.createdAt, 1))}
        ${row('마지막 수정', kd(p.updatedAt, 1))}
      </dl>
      ${p.instructorInfo ? `<p class="lpi-tx">${E(p.instructorInfo)}</p>` : ''}
      <div class="lpi-bt"><button type="button" class="btn primary" data-act="lApps" data-id="${E(p.id)}">신청자 보기</button><button type="button" class="btn outline" data-act="lEdit" data-id="${E(p.id)}">수정</button></div>`, { sheet: true });
  };
})();

/* 오류 기록: 사용자 화면에서 난 오류를 모아 봐요 (총괄관리자만) */
(function () {
  if (!window.App || !App.ACT) return;
  const E = (v) => (window.esc ? esc(v) : String(v == null ? '' : v));
  const KIND = { sync: '저장 실패', server: '서버 거절', toast: '빨간 안내', js: '화면 오류', promise: '화면 오류', login: '로그인 과정' };
  const kt = (s) => { const d = new Date(new Date(s).getTime() + 9 * 36e5); return isNaN(d) ? '' : `${d.getUTCMonth() + 1}/${d.getUTCDate()} ${String(d.getUTCHours()).padStart(2, '0')}:${String(d.getUTCMinutes()).padStart(2, '0')}`; };
  const dev = (ua) => /iPhone|iPad/.test(ua) ? '아이폰' : /Android/.test(ua) ? '안드로이드' : /Windows/.test(ua) ? '윈도우 PC' : /Mac/.test(ua) ? '맥' : '기타';
  const st = document.createElement('style');
  st.textContent = `.el-f{display:flex;gap:6px;flex-wrap:wrap;margin-bottom:10px}.el-f button{min-height:38px;padding:0 12px;border-radius:999px;border:1.5px solid #d0d8e2;background:#fff;font:inherit;font-size:14px;font-weight:800;cursor:pointer}.el-f button.on{background:#0f1d33;color:#fff;border-color:#0f1d33}
.el-g{border:1px solid #e2e8f0;border-radius:14px;margin-bottom:8px;overflow:hidden}.el-g>summary{list-style:none;cursor:pointer;padding:11px 12px;display:grid;gap:3px}.el-g>summary::-webkit-details-marker{display:none}
.el-g b{font-size:15px;word-break:break-all}.el-g small{font-size:12.5px;color:#64748b}.el-k{display:inline-block;padding:1px 8px;border-radius:999px;font-size:12px;font-weight:800;margin-right:4px}
.el-k.k-sync,.el-k.k-server{background:#fee2e2;color:#b91c1c}.el-k.k-toast{background:#fef3c7;color:#92400e}.el-k.k-login{background:#dcfce7;color:#166534}.el-k.k-js,.el-k.k-promise{background:#e0e7ff;color:#3730a3}
.el-r{padding:8px 12px;border-top:1px solid #eef2f6;font-size:13px;line-height:1.55;word-break:break-all}.el-r i{font-style:normal;color:#475467}.el-r code{display:block;margin-top:3px;padding:6px 8px;background:#f8fafc;border-radius:8px;font-size:12px;white-space:pre-wrap}`;
  document.head.appendChild(st);
  let LOGS = [], F = 'all';
  const draw = () => {
    const box = document.getElementById('elBox'); if (!box) return;
    const xs = LOGS.filter((x) => F === 'all' || (F === 'js' ? /js|promise/.test(x.kind) : x.kind === F));
    const g = {}; xs.forEach((x) => { const k = x.kind + '|' + x.msg; (g[k] = g[k] || []).push(x); });
    const gs = Object.values(g).sort((a, b) => (b[0].at || '').localeCompare(a[0].at || ''));
    const day = LOGS.filter((x) => Date.now() - new Date(x.at).getTime() < 864e5).length;
    box.innerHTML = `<p style="margin:0 0 10px;font-size:14px;color:#475467">최근 30일 기록 ${LOGS.length}건 · 오늘(24시간) <b>${day}건</b>. 같은 오류는 한 줄로 묶었어요. 눌러서 누가·어디서·언제 났는지 보세요.</p>
      <div class="el-f">${[['all', '전체'], ['login', '로그인 과정'], ['sync', '저장 실패'], ['server', '서버 거절'], ['toast', '빨간 안내'], ['js', '화면 오류']].map(([k, t]) => `<button type="button" class="${F === k ? 'on' : ''}" data-f="${k}">${t}</button>`).join('')}</div>
      ${gs.length ? gs.slice(0, 80).map((a) => { const x = a[0], ppl = [...new Set(a.map((y) => y.name || '로그인 전'))];
        return `<details class="el-g"><summary><span><span class="el-k k-${E(x.kind)}">${E(KIND[x.kind] || x.kind)}</span><small>${kt(x.at)} · ${a.length}번 · ${E(ppl.slice(0, 3).join(', '))}${ppl.length > 3 ? ` 외 ${ppl.length - 3}명` : ''}</small></span><b>${E(x.msg)}</b></summary>
          ${a.slice(0, 15).map((y) => `<div class="el-r"><i>${kt(y.at)} · ${E(y.name || '로그인 전')}${y.role ? ' (' + E(y.role) + ')' : ''} · ${E(window.aptName && y.apt ? aptName(y.apt) : '')} · ${dev(y.ua || '')} · 화면 ${E(y.url || '')}</i>${y.code ? `<br>코드 ${E(y.code)}` : ''}${y.detail ? `<code>${E(y.detail)}</code>` : ''}${(y.batch || []).length ? `<code>저장하려던 것: ${E(y.batch.join(', '))}</code>` : ''}</div>`).join('')}</details>`; }).join('') : '<p class="muted" style="padding:16px 0;text-align:center">기록된 오류가 없어요 👍</p>'}`;
    box.querySelectorAll('.el-f button').forEach((b) => { b.onclick = () => { F = b.dataset.f; draw(); }; });
  };
  App.ACT.errLogs = async function () {
    openModal('🐞 오류 기록', '<div id="elBox"><p class="muted" style="padding:20px 0;text-align:center">불러오는 중…</p></div>', { wide: true });
    let j; try { j = await AH.fn('lite', { op: 'errLogs' }); } catch (e) { j = { error: '불러오지 못했어요' }; }
    if (j.error) { const b = document.getElementById('elBox'); if (b) b.innerHTML = `<p class="muted" style="padding:20px 0;text-align:center">${E(j.error)}</p>`; return; }
    LOGS = j.logs || []; F = 'all'; draw();
  };
})();
