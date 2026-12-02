/* 관리자 문의·민원: 한눈에 보고, 누르면 자세히
   - 맨 위: 답장 필요 / 기다리는 중 / 완료 숫자 칸 (누르면 그것만)
   - 목록: 한 줄 요약(제목, 누가, 언제, 마지막 말)  → 누르면 그 자리에서 펼쳐져 전체 내용, 대화, 상태, 답장 단추
   - 완료는 접어 두고 "더 보기" */
(function () {
  if (!window.Admin || !window.AdminKit || window.Admin9) return;
  window.Admin9 = true;
  const K = window.AdminKit;
  const E = (s) => esc(s == null ? '' : String(s));
  const KINDS = [['all', '전체'], ['complaint', '민원'], ['community', '커뮤니티 문의'], ['coach', '강사님께 질문'], ['trainer', '강사 문의'], ['it', 'IT운영지원']];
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
  .a9-kinds{display:flex;gap:6px;overflow-x:auto;padding:2px 0 4px;margin:0 0 10px;scrollbar-width:none}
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
        ${window.U8AdmThread ? U8AdmThread(m) : m.reply ? `<div class="reply"><b>답변</b><p class="pre">${E(m.reply)}</p></div>` : ''}
        <div class="a9-act">
          <button class="btn sm primary" data-act="aReply" data-id="${E(m.id)}">${s === 'need' ? '답장하기' : '대화 보기'}</button>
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
      <div class="a9-kinds">${KINDS.map(([k, l]) => `<button type="button" class="${kd === k ? 'on' : ''}" data-act="aSetF" data-k="cpKind" data-v="${k}">${l}${kc(k) ? `<i>${kc(k)}</i>` : ''}</button>`).join('')}</div>
      <p class="muted" style="margin:0 0 6px;font-size:13.5px">줄을 누르면 내용과 대화가 펼쳐져요</p>
      ${list}`;
    return K.shell('complaints', '문의·민원', body);
  }

  // 펼치기·접기: 화면을 다시 그리지 않고 그 자리에서
  App.ACT.a9Tog = function (el) {
    const id = el.dataset.id, r = el.closest('.a9-row'); if (!r) return;
    const det = r.querySelector('.a9-det'), open = det.hidden;
    det.hidden = !open; r.classList.toggle('open', open); el.setAttribute('aria-expanded', String(open));
    if (open) openSet.add(id); else openSet.delete(id);
  };

  // 기본 문의 화면 대신 이 화면을 써요(메뉴 꾸미기는 다른 파일들이 그대로 해요)
  if (window.Admin4 && Admin4.pages) Admin4.pages.complaints = page;
})();
