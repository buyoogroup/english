/* 알림을 누르면 그 일을 처리하는 곳으로 바로 가요.
   문의 알림은 알림 창에서 바로 답장을 보낼 수 있어요. */
(function () {
  if (window.U8Noti || !window.App) return; window.U8Noti = true;

  const st = document.createElement('style');
  st.textContent = `
.u8-sec{margin:0 0 14px}.u8-sec h4{margin:4px 2px 8px;font-size:15px;display:flex;align-items:center;gap:6px}.u8-sec h4 b{background:#e5484d;color:#fff;border-radius:99px;padding:1px 8px;font-size:13px}.u8-sec.todo{background:#fff6f6;border:1px solid #f6caca;border-radius:16px;padding:10px 10px 2px}.u8-sec.past h4 b{background:#98a2b3}.u8-sec:not(.todo):not(.past) h4 b{background:#1677d2}.u8-none{background:#eefaf3;color:#16794a;border-radius:12px;padding:10px 12px;font-weight:700;margin:0 0 12px}
button.u7-n{width:100%;text-align:left;font:inherit;color:inherit;cursor:pointer;background:#fff}
.u7-n .go{display:block;margin-top:4px;font-size:13px;font-weight:800;color:#1677d2}
.u7-n.amber .go{color:#b54708}.u7-n.red .go{color:#b42318}
.u7-n .gd b{display:inline!important;font-size:inherit!important;color:inherit!important;font-weight:800}
.u7-n .gd{display:block;margin-top:6px;padding:7px 10px;border-radius:10px;background:#fff8e6;color:#7a4a00;font-size:13.5px;font-weight:600;line-height:1.45;word-break:keep-all}.u7-n.done .gd,.u7-n.green .gd{background:#f2f4f7;color:#475467}
.u8-q{background:#f6f9fc;border:1px solid #dbe6f1;border-radius:16px;padding:14px 16px;margin:0 0 12px}
.u8-who{display:flex;align-items:baseline;flex-wrap:wrap;gap:4px 8px;margin-bottom:8px}
.u8-who b{font-size:17px}.u8-who small{color:#5b6475;font-size:13.5px}
.u8-cat{display:inline-block;padding:3px 10px;border-radius:999px;background:#fff3e0;color:#b54708;font-size:12.5px;font-weight:800;margin-bottom:6px}
.u8-q h3{margin:2px 0 6px;font-size:17px;line-height:1.4;word-break:keep-all}
.u8-q p{margin:0;color:#344054;font-size:15px;white-space:pre-wrap;word-break:keep-all}
.u8-prev{border-left:4px solid #17b26a;background:#ecfdf3;border-radius:12px;padding:10px 12px;margin:0 0 12px}
.u8-prev b{display:block;font-size:13.5px;color:#067647;margin-bottom:2px}
.u8-prev p{margin:0;white-space:pre-wrap;font-size:15px}.u8-prev small{display:block;color:#5b6475;font-size:12.5px;margin-top:4px}
.u8-quick{display:flex;gap:6px;margin:0 0 8px;overflow-x:auto;scrollbar-width:none;padding-bottom:2px}.u8-quick::-webkit-scrollbar{display:none}.u8-quick button{flex:none;white-space:nowrap}
.u8-quick button{padding:7px 11px;border-radius:999px;border:1.5px solid #cfe0f1;background:#fff;font:inherit;font-size:13.5px;font-weight:700;color:#175cd3;cursor:pointer}
button.u8-more{display:inline-flex;margin-top:10px;padding:8px 14px;border-radius:999px;border:1.5px solid #1677d2;background:#fff;color:#1677d2;font:inherit;font-size:14px;font-weight:800;cursor:pointer}
.u8-th{display:flex;flex-direction:column;gap:8px;margin-top:10px}
.u8-th.adm{max-height:260px;overflow:auto;margin:0 0 12px;padding:2px}
.u8-b{max-width:88%;padding:9px 12px;border-radius:14px;font-size:15px;line-height:1.5}
.u8-b small{display:block;font-size:12px;font-weight:700;opacity:.75;margin-bottom:2px}
.u8-b p{margin:0;white-space:pre-wrap;word-break:keep-all;overflow-wrap:anywhere}
.u8-b.op,.u8-b.mine{align-self:flex-start;background:#ecfdf3;border:1px solid #abefc6;color:#05603a}
.u8-b.me,.u8-b.you{align-self:flex-end;background:#eef4ff;border:1px solid #c7d7fe;color:#1d2939}
.u8-th.adm .u8-b.mine{align-self:flex-end}.u8-th.adm .u8-b.you{align-self:flex-start;background:#f2f4f7;border-color:#e4e7ec}
.u8-hn{margin:4px 0 0;font-size:14px;color:#667085}.u8-ap.x span{color:#667085}.u8-ap i.x{background:#f2f4f7!important;color:#667085!important}.u8-apps b small{font-weight:600;color:#667085}.u8-nw{display:flex;flex-direction:column}.u8-nw>.u7-n{margin-bottom:0}.u8-nfw{align-self:flex-end;margin:6px 4px 12px;padding:9px 14px;min-height:42px;border-radius:999px;border:1.5px solid #c9dcf2;background:#f3f8ff;color:#175cd3;font:inherit;font-size:15px;font-weight:800;cursor:pointer}.u8-fwb{display:flex;align-items:center;justify-content:center;gap:6px;width:100%;min-height:48px;margin:10px 0 2px;border-radius:14px;border:1.5px solid #c9dcf2;background:#f3f8ff;color:#175cd3;font:inherit;font-size:16px;font-weight:800;cursor:pointer}.u8-fwb small{font-weight:600;color:#667085}
.u8-late{display:inline-block;margin:0 6px 6px 0;padding:3px 10px;border-radius:999px;background:#fee4e2;color:#b42318;font-size:12.5px;font-weight:800}
.u8-nset{display:block;margin:0 0 10px auto;padding:6px 12px;border-radius:999px;border:1px solid #d0d5dd;background:#fff;font:inherit;font-size:13px;font-weight:700;color:#475467;cursor:pointer}
.r-foot .so-tel{display:block;margin:4px 0 6px;font-weight:700}.r-foot .so-tel a{color:inherit;text-decoration:underline}
.u7-sum button{border:0;font:inherit;cursor:pointer;padding:5px 11px;border-radius:999px;font-size:13px;font-weight:800}
.u7-sum button.on{outline:2px solid currentColor}.u7-sum button:not(.red):not(.amber){background:#eef2f6;color:#344054}
.u8-tel{margin-left:auto;padding:5px 11px;border-radius:999px;background:#1677d2;color:#fff;font-size:13px;font-weight:800;text-decoration:none}
.u8-apps{border:1px solid #dbe6f1;background:#fff;border-radius:14px;padding:10px 12px;margin:0 0 12px}
.u8-apps>b{display:block;font-size:13.5px;color:#5b6475;margin-bottom:6px}
.u8-ap{display:flex;align-items:center;justify-content:space-between;gap:10px;padding:7px 0;border-top:1px solid #f1f5f9}.u8-ap:first-of-type{border-top:0}
.u8-ap span{flex:1;min-width:0;font-weight:700;font-size:14.5px;word-break:keep-all}.u8-ap small{display:block;font-weight:500;font-size:12.5px;color:#5b6475}
.u8-ap i{font-style:normal;display:inline-block;margin-right:6px;padding:1px 8px;border-radius:999px;background:#dcfae6;color:#067647;font-size:12px;font-weight:800}.u8-ap i.w{background:#fef0c7;color:#93370d}
.u8-ap .btn{flex:none}
.u8-th.adm-list{margin:8px 0 4px}.u8-th.adm-list .u8-b{max-width:100%}
.a-card.cp .row-between{flex-wrap:wrap;gap:6px}.a-card.cp .apt-act{flex-wrap:wrap;gap:6px}.a-card.cp{min-width:0;max-width:100%;box-sizing:border-box}
.a-card.cp.need{border-left:4px solid #f5a524;background:#fffdf7}
.u8-wrap{min-width:0;width:100%;max-width:100%}
.u8-quick{width:0;min-width:100%}
.u8-wrap>*{min-width:0;max-width:100%}
.u8-who small{flex-basis:100%;order:3}
.u8-th.adm{background:transparent}
#u8F textarea{width:100%;min-height:110px;padding:12px 14px;border:1.5px solid #cfd8e3;border-radius:14px;font:inherit;font-size:16px;line-height:1.5;resize:vertical;box-sizing:border-box}
#u8F textarea:focus{outline:0;border-color:#1677d2;box-shadow:0 0 0 3px rgba(22,119,210,.15)}
.u8-done{display:flex;align-items:center;gap:8px;margin-top:10px;font-size:14.5px;font-weight:700;color:#344054}
.u8-done input{width:20px;height:20px}
.u8-mv{border:2px solid #1677d2;background:#f0f7ff;border-radius:16px;padding:14px;margin:0 0 12px}
.u8-mv b{display:block;font-size:14px;color:#175cd3;margin-bottom:4px}
.u8-mv p{margin:0 0 10px;font-size:17px;font-weight:800;word-break:keep-all}.u8-mv p span{color:#1677d2;margin:0 4px}.u8-mv p small{font-size:13px;font-weight:700;color:#5b6475}
.u8-mv.ok{border-color:#17b26a;background:#ecfdf3}.u8-mv.ok b{color:#067647;font-size:16px}.u8-mv.ok small{color:#5b6475;font-size:13px}
.u8-h{margin:4px 2px 6px;font-size:13.5px;font-weight:800;color:#5b6475}
.u8-list{display:flex;flex-direction:column;gap:8px}
.u8-pr{display:flex;align-items:center;justify-content:space-between;gap:10px;width:100%;text-align:left;padding:13px 14px;border-radius:14px;border:1.5px solid #dbe6f1;background:#fff;font:inherit;cursor:pointer}
.u8-pr:hover{border-color:#1677d2}.u8-pr b{display:block;font-size:16px;word-break:keep-all}.u8-pr small{display:block;font-size:13px;color:#5b6475;word-break:keep-all}
.u8-pr i{flex:none;font-style:normal;font-size:13px;font-weight:800;padding:4px 10px;border-radius:999px;background:#e0efff;color:#175cd3;white-space:nowrap}.u8-pr i.full{background:#fef0c7;color:#93370d}
.u8-to{display:flex;flex-wrap:wrap;align-items:center;gap:6px;margin:0 0 8px;padding:8px 12px;border-radius:12px;background:#f4f3ff;border:1px solid #d9d6fe;color:#3e1c96;font-size:14px;font-weight:800;word-break:keep-all}
.u8-to.tr{background:#fffaeb;border-color:#fedf89;color:#93370d}.u8-to small{font-weight:600;color:#5b6475;font-size:12.5px;flex-basis:100%}
.u8-b.tch{align-self:flex-start;background:#f4f3ff;border:1px solid #d9d6fe;color:#3e1c96}
.u8-th.adm .u8-b.tch{align-self:flex-start}
.u8-off{border:2px solid #f79009;background:#fffaeb;border-radius:16px;padding:14px;margin:0 0 12px}.u8-off b{display:block;color:#93370d;font-size:15px;margin-bottom:4px}.u8-off p{margin:0 0 10px;font-size:14px;color:#5b6475}
.u8-off.ok{border-color:#17b26a;background:#ecfdf3}.u8-off.ok b{color:#067647}
.u8-more{margin-top:10px}.u8-more summary{cursor:pointer;font-weight:800;font-size:14px;color:#344054;padding:6px 2px}
`;
  document.head.appendChild(st);

  const E = (v) => (window.esc ? esc(v) : String(v == null ? '' : v).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c])));
  // 검수 모드(입주민 화면 미리 보기)에서는 관리자 본인의 알림을 섞지 않고 미리 보기 계정 기준으로만 보여 줘요
  const inPv = () => { try { return !!JSON.parse(sessionStorage.getItem('apthome_preview') || 'null'); } catch (e) { return false; } };
  const me = () => (inPv() && App.me && App.me._preview ? App.me : (window.Session && Session.get && Session.get()) || App.me || {});
  const amAdmin = () => { const m = me(); return !!m && (m.role === 'admin' || m.role === 'staff' || (window.isAdmin && isAdmin(m)) || (m.memberships || []).some((x) => x.role === 'staff' && x.status === 'approved')); };
  const L = (c) => (window.db && db()[c]) || [];
  const find = (c, id) => L(c).find((x) => x.id === id);
  const ago = (s) => { const d = (Date.now() - Date.parse(s || 0)) / 6e4; if (!(d >= 0)) return ''; if (d < 1) return '방금'; if (d < 60) return Math.floor(d) + '분 전'; if (d < 1440) return Math.floor(d / 60) + '시간 전'; if (d < 10080) return Math.floor(d / 1440) + '일 전'; const k = new Date(Date.parse(s) + 9 * 36e5); return (k.getUTCMonth() + 1) + '월 ' + k.getUTCDate() + '일'; };
  const when = (s) => { const k = new Date(Date.parse(s || 0) + 9 * 36e5); if (isNaN(k)) return ''; return (k.getUTCMonth() + 1) + '월 ' + k.getUTCDate() + '일 ' + String(k.getUTCHours()).padStart(2, '0') + ':' + String(k.getUTCMinutes()).padStart(2, '0'); };
  const nk = (v) => String(v || '').replace(/\s/g, '');

  const dg = (v) => String(v || '').replace(/\D/g, '');
  const kst = (iso) => { const t = Date.parse(iso || 0); return isNaN(t) ? '' : new Date(t + 9 * 36e5).toISOString().slice(0, 16); };
  // 문의 대화: 예전 답변(reply)만 있는 문의도 대화로 보여 줘요
  function thr(c) {
    const t = Array.isArray(c.thread) && c.thread.length ? c.thread.slice() : [];
    if (c.reply) {
      const ops = t.filter((m) => m.by === 'op'), last = ops[ops.length - 1];
      if (!last || (last.text !== c.reply && String(c.repliedAt || '') > String(last.at || ''))) t.push({ by: 'op', name: c.repliedByName || '', text: c.reply, at: c.repliedAt || c.createdAt });
    }
    return t.sort((a, b) => String(a.at || '').localeCompare(String(b.at || '')));
  }
  const lastBy = (c) => { const t = thr(c); return t.length ? t[t.length - 1].by : ''; };
  const md = (d) => d ? Number(String(d).slice(5, 7)) + '월 ' + Number(String(d).slice(8, 10)) + '일' : '';
  // 누가 한 말인지: 입주민(또는 강사가 보낸 문의면 강사) / 강사님 답변 / 운영사 답변
  const whoOf = (c, m, uName) => m.by === 'user' ? (c.kind === 'trainer' ? (uName ? uName + ' 강사' : '강사') : (uName || '입주민')) : m.by === 'trainer' ? (m.name || c.trainerName || '') + ' 강사님 답변' : '운영사 답변' + (m.name ? ' · ' + m.name : '');
  const clsOf = (m, adm) => m.by === 'user' ? (adm ? 'you' : 'me') : m.by === 'trainer' ? 'tch' : (adm ? 'mine' : 'op');
  // 강사님께 온 질문인지, 강사가 보낸 문의인지 한 줄로
  const toLine = (c) => c.kind === 'coach' ? `<div class="u8-to">📮 ${E(c.trainerName || '수업')} 강사님께 온 질문${c.progName ? ' · ' + E(c.progName) : ''}<small>${(c.toTrainer || []).length ? '강사님이 먼저 답해요. 운영사가 답하면 "운영사 답변"으로 나가고 강사님도 함께 봐요' : '강사 계정이 연결되지 않아 운영사가 받아요'}</small></div>`
    : c.kind === 'trainer' ? `<div class="u8-to tr">🧑‍🏫 강사가 보낸 문의${c.progName ? ' · ' + E(c.progName) : ''}${c.offDate ? ' · ' + E(md(c.offDate)) : ''}</div>` : '';
  // 강사님께 온 질문은 하루 동안 강사님 몫이에요 (그 뒤에도 답이 없으면 운영사 할 일로)
  const coachWait = (c) => c.kind === 'coach' && (c.toTrainer || []).length && !['op', 'trainer'].includes(lastBy(c)) && Date.now() - Date.parse(c.lastUserAt || c.createdAt || 0) < 864e5;
  // 신청 마감 뒤에 들어온 요청인지
  function lateOf(c) {
    const at = kst(c.createdAt); if (!at) return null;
    let P = null;
    if (c.move) P = find('liteProgs', c.move.from) || find('liteProgs', c.move.to);
    else if (/프로그램|반 변경|수업/.test(String(c.category || ''))) {
      const u = find('users', c.userId), ph = dg(u && u.phone); if (!ph) return null;
      const ps = L('liteApps').filter((a) => a.aptId === c.aptId && dg(a.phone) === ph && !/cancel/.test(String(a.status || ''))).map((a) => find('liteProgs', a.progId)).filter((x) => x && x.applyEnd);
      if (ps.length && ps.every((x) => String(x.applyEnd) < at)) P = ps.sort((x, y) => String(y.applyEnd).localeCompare(String(x.applyEnd)))[0];
    }
    if (!P || !P.applyEnd || !(at > String(P.applyEnd))) return null;
    const e = String(P.applyEnd); return { name: P.name, end: Number(e.slice(5, 7)) + '월 ' + Number(e.slice(8, 10)) + '일 ' + e.slice(11, 16) };
  }
  // 답장이 필요한 문의인지 (아직 답이 없거나, 입주민이 이어서 보냈거나)
  // 관리자가 '완료'로 바꾼 문의는 끝난 거예요(그 뒤에 입주민이 또 보내면 서버가 '접수'로 되돌려요)
  window.U8Need = (c) => { if (coachWait(c)) return false; const lb = lastBy(c);
    // 완료여도 입주민이 마지막으로 물어본 뒤 아무도 답하지 않았으면 답장 필요(누가 언제 완료했는지 기록이 있으면 그 뒤에 물어본 것만)
    if (c.status === '완료') return lb === 'user' && (!c.doneAt || String(c.lastUserAt || '') > String(c.doneAt));
    return (!c.reply || lb === 'user') && lb !== 'trainer' || lb === 'user'; };
  window.U8AdmThread = (c) => { const t = thr(c), u = find('users', c.userId) || {}, tl = toLine(c) + (coachWait(c) ? '<span class="u8-late" style="background:#f4f3ff;color:#3e1c96">강사님 답변 기다리는 중</span>' : '');
    if (!t.length) return tl;
    return tl + `<div class="u8-th adm-list">${t.slice(-4).map((m) => `<div class="u8-b ${clsOf(m, true)}"><small>${E(whoOf(c, m, u.name))} · ${E(when(m.at))}</small><p>${E(m.text)}</p></div>`).join('')}${t.length > 4 ? `<small class="muted">앞의 대화 ${t.length - 4}개는 "대화 보기"에서 볼 수 있어요</small>` : ''}</div>`; };

  // 입주민 문의 화면에 대화와 "이어서 보내기"
  window.U8Thread = function (c) {
    const t = thr(c);
    const items = t.map((m) => `<div class="u8-b ${clsOf(m, false)}"><small>${m.by === 'user' ? '나' : E(whoOf(c, m, ''))} · ${E(when(m.at))}</small><p>${E(m.text)}</p></div>`).join('');
    return `${items ? `<div class="u8-th">${items}</div>` : ''}<button type="button" class="u8-more" data-act="u8AskMore" data-id="${E(c.id)}">이어서 보내기</button>`;
  };

  // 이 알림이 가리키는 문의 찾기 (보낸 사람과 제목이 같은 문의 중 시각이 가장 가까운 것)
  function cOf(n) {
    if (n && n.cid) { const c0 = find('complaints', n.cid); if (c0) return c0; }
    const t = String(n.text || '');
    if (!(n.link === 'admin/complaints' || /^새 (민원|문의|IT운영지원|커뮤니티 문의)/.test(t))) return null;
    const at = Date.parse(n.createdAt || 0) || 0;
    const C = L('complaints').filter((c) => (!n.from || c.userId === n.from) && c.title && nk(t).includes(nk(c.title).slice(0, 40)));
    if (!C.length) return null;
    return C.sort((a, b) => Math.abs((Date.parse(a.createdAt) || 0) - at) - Math.abs((Date.parse(b.createdAt) || 0) - at))[0];
  }
  const pendOf = (u) => !!u && (u.status === 'pending' || (u.memberships || []).some((x) => x.status === 'pending'));
  function userOf(n) {
    const u = n.from && find('users', n.from); if (u) return u;
    const m = String(n.text || '').match(/:\s*([^(\s]+)/); const nm = m ? nk(m[1]) : '';
    return nm ? L('users').find((x) => nk(x.name) === nm) : null;
  }
  // 입주민이 직접 취소·반 변경한 알림: 어느 프로그램인지
  function selfP(n) {
    const t = String(n.text || '');
    if (!(n.kind === 'selfCancel' || n.kind === 'selfMove' || /^직접 (취소|반 변경):/.test(t))) return null;
    if (n.prog) return find('liteProgs', n.prog) || null;
    const m = t.match(/·\s*(.+?)(\s*→|\s*\(|$)/); const nm = m ? nk(m[1]) : '';
    return nm ? L('liteProgs').find((p) => nk(p.name) === nm) || null : null;
  }
  // 지금도 빈자리와 대기자가 같이 있으면 할 일이 남았어요
  function seatTodo(n) {
    const p = selfP(n); if (!p) return false;
    const A = L('liteApps').filter((a) => a.progId === p.id);
    const used = A.filter((a) => ['applied', 'confirmed', 'paid'].includes(a.status)).length, max = Number(p.max) || 0;
    return A.some((a) => a.status === 'waiting') && (!max || used < max);
  }
  // 알림마다 '어떻게 하면 되는지' 한 줄
  function guide(n) {
    const t = String(n.text || '');
    if (amAdmin() && selfP(n)) {
      if (seatTodo(n)) return '📌 할 일: 눌러서 신청자 화면을 열고 <b>대기 올리기</b> 버튼을 누르세요. 올라간 분께 문자로 알려 주면 끝이에요.';
      if (/대기 취소/.test(t)) return '📌 대기하던 분이 빠졌어요. 따로 할 일은 없어요.';
      return '📌 마감 전 직접 처리라 따로 할 일은 없어요. 빈자리가 있고 대기자가 없으면 그대로 두면 돼요.';
    }
    if (amAdmin() && n.kind === 'trClaim') { const t0 = find('users', n.tid); return t0 && t0.progClaim && t0.progClaim.status === 'pending' ? '📌 할 일: 눌러서 강사가 고른 수업과 전화번호가 맞는지 보고 <b>승인</b>을 누르세요. 이름이 같은 강사가 있으면 알려 드려요.' : ''; }
    if (amAdmin()) {
      const c = cOf(n);
      if (c) {
        if (!window.U8Need(c)) return '';
        if (c.move) return '📌 할 일: 눌러서 <b>옮기기</b> 버튼을 누르고 답장을 보내세요.';
        if (/반 변경|취소/.test(String(c.category || '') + t)) return '📌 할 일: 눌러서 이 분의 신청 수업을 보고, 반을 옮기거나 취소한 뒤 답장을 보내세요.';
        return '📌 할 일: 눌러서 내용을 읽고 답장을 보내세요. 빠른 답장 버튼을 누르면 문장이 바로 들어가요.';
      }
      if (/강사님께 온 질문\(확인용\)/.test(t)) return '📌 강사님이 답할 질문이에요. 하루가 지나도 답이 없으면 강사님께 연락해 주세요.';
      if (/새 입주민 가입|가입 요청|승인 요청/.test(t)) { const u = userOf(n); if (!(u && pendOf(u))) return '';
        const tr = u.role === 'trainer' || /트레이너|강사/.test(t), st = u.role === 'staff' || /단지 관리자/.test(t), out = u.outsider === true;
        return tr ? '📌 할 일: 눌러서 이름·연락처와 맡을 수업이 맞는지 보고 <b>승인</b>을 누르세요.' : st ? '📌 할 일: 눌러서 이름·연락처와 담당 단지가 맞는지 보고 <b>승인</b>을 누르세요.' : out ? '📌 할 일: 눌러서 이름·사는 동네를 보고 <b>승인</b>을 누르세요.' : '📌 할 일: 눌러서 이름·동호수가 맞는지 보고 <b>승인</b>을 누르세요.'; }
      if (/^새 주문|주문 /.test(t)) return '📌 할 일: 눌러서 주문과 입금을 확인하세요.';
    }
    return '';
  }
  // 마지막 운영사 답장을 다른 담당자가 보냈는지
  function otherAns(c) {
    try { const t = thr(c).filter((m) => m.by === 'op'); const l = t[t.length - 1]; const my = (me() || {}).name || ''; return !!(l && l.name && my && l.name !== my); } catch (e) { return false; }
  }
  // 어디로 갈지
  function target(n) {
    const t = String(n.text || '');
    if (amAdmin()) {
      if (n.kind === 'trClaim' && n.tid && App.ACT.a9Claim) return { claim: n.tid, go: '고른 수업 확인하고 승인하기' };
      if (/^어제 아파트홈/.test(t)) return { daily: n.createdAt || new Date().toISOString(), go: '어제 처리 내역 보기' };
      const c = cOf(n); if (c) return { reply: c };
      const sp = selfP(n); if (sp) return { hash: 'admin/lite', prog: sp.id, go: seatTodo(n) ? '신청자 화면 열고 대기 올리기' : '신청자 보기' };
      if (n.link === 'admin/complaints') return Date.now() - (Date.parse(n.createdAt || 0) || 0) > 864e5 ? null : { hash: 'admin/complaints', go: '문의 화면 열기' };
      if (n.link === 'admin/members' || /새 입주민 가입|새 가입 승인 요청|가입 요청|승인 요청/.test(t)) { const u = userOf(n); return { hash: 'admin/members', name: u ? u.name : '', uid: u ? u.id : '', go: u && pendOf(u) ? '승인하러 가기' : (u && ['trainer', 'staff'].includes(u.requestedRole || u.role) ? '강사 정보 보기' : '회원 보기') }; }
      if (/^새 주문|주문 /.test(t)) return { hash: 'admin/orders', go: '주문 보기' };
    }
    if (/^\/[a-z]/.test(String(n.link || ''))) return { url: n.link, go: /class/.test(n.link) ? '질문함 열기' : /^\/pt/.test(n.link) ? '예약 보기' : '열기' };
    if (n.link) return { hash: n.link, go: '열기' };
    if (/^문의 '|^민원 '|답변이 달렸어요/.test(t)) return { hash: 'ask', go: '내 문의 보기' };
    if (/^새 공지/.test(t)) return { hash: 'home', go: '공지 보기' };
    if (/^주문 /.test(t)) return { hash: 'me', go: '내 정보 보기' };
    if (/승인됐어요|승인되었|계정/.test(t)) return { hash: 'home', go: '홈으로' };
    return null;
  }
  // 눌러서 확인한 알림은 그 사람 알림에만 '확인함'으로 남아요(승인 필요·답장하기처럼 아직 할 일이 남은 건 그대로)
  function kind(n) { const k = kind0(n); return n && n.opened && !['red', 'amber', 'done'].includes(k[0]) ? ['done', '확인함'] : k; }
  function kind0(n) {
    if (amAdmin() && n && n.kind === 'trClaim') { const t = find('users', n.tid), pc = t && t.progClaim; return pc && pc.status === 'pending' ? ['red', '승인 필요'] : ['done', pc && pc.status === 'ok' ? '승인됨' : '처리됨']; }
    if (amAdmin() && n && /^어제 아파트홈/.test(String(n.text || ''))) { const left = dailyLeft(n.createdAt); return left ? ['gray', `남은 일 ${left}건`] : ['done', '다 처리됨']; }
    if (amAdmin()) {
      const c = cOf(n);
      if (!c && n.link === 'admin/complaints' && (n.orphan || Date.now() - (Date.parse(n.createdAt || 0) || 0) > 864e5)) return ['done', '지워진 글'];
      if (c) return window.U8Need(c) ? ['amber', '답장하기'] : coachWait(c) ? ['gray', '강사 답변 대기'] : ['done', otherAns(c) ? '다른 담당자 답변' : '답변 완료'];
      if (selfP(n)) return seatTodo(n) ? ['amber', '대기 올리기'] : ['done', /^직접 취소/.test(n.text) ? '취소됨' : '변경됨'];
      if (n.link === 'admin/members') { const u = userOf(n); if (u) return pendOf(u) ? ['red', '승인 필요'] : u.autoApproved ? ['done', '자동 승인'] : ['done', '승인됨']; if (n.orphan || Date.now() - (Date.parse(n.createdAt || 0) || 0) > 7 * 864e5) return ['done', '지워진 계정']; }
    }
    return window.U7Kind ? U7Kind(n) : ['gray', '알림'];
  }

  const n0Pend = (n) => { try { if (n.link !== 'admin/members') return null; const u = userOf(n); return u && pendOf(u) ? u : null; } catch (e) { return null; } };
  let NF = '';
  function notis(limit, dark) {
    const m = me();
    const all = L('notifications').filter((a) => a.userId === m.id).sort((x, y) => String(y.createdAt || '').localeCompare(String(x.createdAt || ''))).slice(0, limit);
    notis._a = [limit, dark];
    const unread = new Set(all.filter((a) => !a.read && !autoJoin(a)).map((a) => a.id));
    all.forEach((a) => { a.read = true; }); try { save(); } catch (e) {}
    const row = (a, k) => {
      const tg = target(a), go = tg ? (tg.reply ? (window.U8Need(tg.reply) ? '바로 답장하기 ›' : otherAns(tg.reply) ? '다른 담당자가 답했어요 · 나도 답장하기 ›' : '대화 보기 · 더 답장하기 ›') : (tg.go || '열기') + ' ›') : '';
      const gd = k[0] === 'red' || k[0] === 'amber' ? guide(a) : '';
      const inner = `<div class="t"><b>${E(autoJoin(a) ? String(a.text).replace(/^(새 )?가입 승인 요청/, '새 입주민 가입') : a.text)}</b><small>${ago(a.createdAt)}</small>${gd ? `<span class="gd">${gd}</span>` : ''}${go ? `<span class="go">${go}</span>` : ''}</div><span class="c">${k[1]}</span>`;
      const pu = amAdmin() && k[0] === 'red' && n0Pend(a);
      const fw = tg && tg.reply && tg.reply.kind !== 'trainer' && App.ACT.a9Fwd && window.U8Need(tg.reply) ? `<button type="button" class="u8-nfw" data-act="a9Fwd" data-id="${E(tg.reply.id)}">📨 담당자에게 확인 요청</button>` : pu && App.ACT.a9AprFwd ? `<button type="button" class="u8-nfw" data-act="a9AprFwd" data-id="${E(pu.id)}">📨 담당자에게 승인 요청</button>` : '';
      return tg ? `<div class="u8-nw"><button type="button" class="u7-n ${k[0]} ${unread.has(a.id) ? 'new' : ''}" data-act="u8Go" data-id="${E(a.id)}">${inner}</button>${fw}</div>`
        : `<div class="u7-n ${k[0]} ${unread.has(a.id) ? 'new' : ''}">${inner}</div>`;
    };
    // 1) 지금 해야 할 일: 같은 일(같은 문의·같은 회원)은 하나로, 승인 → 답장 → 대기 올리기 순서
    const T = amAdmin() && window.U8Todo ? U8Todo().filter((x) => x.real) : [];
    const pri = (x) => x.k[0] === 'red' ? 0 : 1;
    T.sort((a, b) => pri(a) - pri(b) || String(b.n.createdAt || '').localeCompare(String(a.n.createdAt || '')));
    const tkeys = new Set(T.map((x) => x.key)), tids = new Set(T.map((x) => x.n.id));
    // 2) 나머지: 해야 할 일과 같은 대상의 알림은 빼고(중복), 새 알림 → 지난 알림
    const rest = all.filter((a) => !tids.has(a.id) && !tkeys.has(keyOf(a)));
    const fresh = rest.filter((a) => unread.has(a.id)), old = rest.filter((a) => !unread.has(a.id));
    const sec = (t, n, html, cls) => n ? `<div class="u8-sec ${cls || ''}"><h4>${t} <b>${n}</b></h4>${html}</div>` : '';
    const body = all.length || T.length ? `<div class="u7-nl">
      ${sec('📌 지금 해야 할 일', T.length, T.map((x) => row(x.n, x.k)).join(''), 'todo')}
      ${sec('🔔 새 알림', fresh.length, fresh.map((a) => row(a, kind(a))).join(''))}
      ${sec(T.length || fresh.length ? '지난 알림' : '알림', old.length, old.map((a) => row(a, kind(a))).join(''), 'past')}
      ${!T.length && amAdmin() ? '<p class="u8-none">✅ 지금 처리할 일은 없어요</p>' : ''}</div>` : '<p class="muted" style="text-align:center;padding:30px 0">새 알림이 없어요</p>';
    const isBoss = m.role === 'admin' || (window.isAdmin && isAdmin(m));
    openModal('알림', (isBoss ? '<button type="button" class="u8-nset" data-act="u8NotiTo">⚙︎ 문의 알림 받는 사람</button>' : '') + body, dark ? {} : { sheet: true });
    try { App.refresh(); } catch (e) {}
  }
  // 입주민은 가입하면 바로 승인돼요. 그 가입 알림은 할 일이 아니라 안내라서 종 숫자에 넣지 않아요
  function autoJoin(n) { try { if (!/가입 승인 요청|새 입주민 가입/.test(String(n.text || ''))) return false; const u = userOf(n); return !!(u && u.autoApproved && !pendOf(u)); } catch (e) { return false; } }
  window.U8AutoJoin = autoJoin;
  // 알림 하나가 가리키는 대상(같은 대상이면 같은 일)
  function keyOf(n) { try { const tg = target(n); if (!tg) return 'n:' + n.id; return tg.claim ? 'c:' + tg.claim : tg.reply ? 'r:' + tg.reply.id : tg.uid ? 'u:' + tg.uid : tg.prog ? 'p:' + tg.prog : 'n:' + n.id; } catch (e) { return 'n:' + n.id; } }
  // 종 숫자: 지금 해야 할 일 + 아직 안 본 새 알림 (알림 창 위쪽 두 묶음 숫자의 합과 같아요)
  window.U8Badge = function () {
    try {
      const m = me(); if (!m) return 0;
      const T = amAdmin() && window.U8Todo ? U8Todo().filter((x) => x.real) : [];
      const tk = new Set(T.map((x) => x.key)), ti = new Set(T.map((x) => x.n.id));
      const un = L('notifications').filter((a) => a.userId === m.id && !a.read && !ti.has(a.id) && !tk.has(keyOf(a)) && !autoJoin(a)).length;
      return T.length + un;
    } catch (e) { return 0; }
  };

  const QUICK = [['확인, 처리할게요', '네, 확인했어요. 바로 처리해 드릴게요.'], ['시간 변경 완료', '네, 시간 변경해 드렸어요.'], ['취소 완료', '네, 취소 처리해 드렸어요.'], ['강사님께 전달', '담당 강사님께 전달했어요. 곧 연락드릴게요.'], ['확인 후 안내', '확인 후 다시 안내해 드릴게요.'], ['마감 후라 어려워요', '죄송하지만 신청이 마감된 뒤라 반 변경·취소가 어려워요. 양해 부탁드려요.']];
  // 문의 종류(입주민이 누른 버튼)에 맞춘 빠른 답장. 누르면 문장이 들어가고, 보내기만 누르면 돼요
  const INTENT_OF = (c) => c.intent || (/반 변경|취소/.test(String(c.category || '')) ? (/바꾸|변경|옮/.test(String(c.body || '')) ? 'move' : 'cancel') : /입금|이용권/.test(String(c.category || '')) ? 'pay' : /수업|예약/.test(String(c.category || '')) ? 'when' : /강사/.test(String(c.category || '')) ? 'coach' : '');
  function quickOf(c) {
    const pn = c.progName ? `${c.progName} ` : '';
    const a = c.appId ? find('liteApps', c.appId) : null, wo = a && a.status === 'waiting' && a.waitingOrder;
    const late = '죄송하지만 취소·변경 기간이 지나서 요청을 받을 수 없어요. 양해 부탁드려요.';
    const M = {
      cancel: [['취소 처리했어요', `네, ${pn}신청을 취소해 드렸어요. 다시 신청하시면 맨 뒤 순서로 접수돼요.`], ['기간이 지나 어려워요', late], ['확인 후 안내', '확인 후 다시 안내해 드릴게요.']],
      move: [['반 옮겨 드렸어요', '네, 반을 옮겨 드렸어요. 바꾼 반에서는 순서가 맨 뒤예요.'], ['자리가 없어 대기예요', '바꾸시려는 반은 정원이 차서 지금은 대기로만 옮길 수 있어요. 대기로 옮겨 드릴까요?'], ['기간이 지나 어려워요', late]],
      when: [['일정 안내', `${pn}수업은 프로그램 안내에 적힌 일정대로 진행돼요. 바뀌면 바로 알림으로 알려 드릴게요.`], ['장소 안내', '수업은 단지 커뮤니티센터에서 진행돼요. 시작 5분 전까지 와 주세요.'], ['준비물 안내', '편한 운동복과 실내 운동화, 물만 챙겨 오시면 돼요.']],
      pay: [['입금 확인했어요', '네, 입금 확인했어요. 신청이 확정됐어요.'], ['아직 입금 전이에요', '아직 입금이 확인되지 않았어요. 입금하셨다면 입금자 이름을 알려 주세요.'], ['계좌 안내', '수강료 입금 계좌는 신청 화면의 입금 안내에 있어요. 입금자 이름은 신청한 분 이름으로 해 주세요.']],
      wait: [['순서 안내', wo ? `지금 대기 ${wo}번이에요. 자리가 나면 순서대로 바로 연락드릴게요.` : '지금 순서는 신청 화면의 내 신청 내역에서 바로 볼 수 있어요.'], ['자리 나면 연락', '자리가 나면 대기 순서대로 바로 연락드릴게요.']],
      coach: [['강사님께 전달', '담당 강사님께 전달했어요. 곧 답을 드릴게요.'], ['처음이어도 괜찮아요', '처음 오셔도 괜찮아요. 강사님이 수준에 맞춰 천천히 알려 드려요.']]
    };
    const k = INTENT_OF(c), base = [['확인, 처리할게요', '네, 확인했어요. 바로 처리해 드릴게요.'], ['확인 후 안내', '확인 후 다시 안내해 드릴게요.']];
    const list = (M[k] || QUICK.slice(0, 4)).concat(M[k] ? base.filter((b) => !(M[k] || []).some((x) => x[0] === b[0])) : []);
    return list;
  }
  // 취소 요청이면 버튼 하나로 취소까지
  function cancelBox(c) {
    if (INTENT_OF(c) !== 'cancel' || !c.appId) return '';
    const a = find('liteApps', c.appId); if (!a) return '';
    const p = find('liteProgs', a.progId) || {};
    if (/cancel/.test(String(a.status || ''))) return `<div class="u8-mv ok"><b>✓ ${E(p.name || c.progName || '')} 신청이 취소돼 있어요</b><small>아래에서 답장을 보내면 입주민에게 알림이 가요</small></div>`;
    return `<div class="u8-mv"><b>취소 요청</b><p>${E(p.name || c.progName || '수업')}${p.opt ? ' · ' + E(p.opt) : ''} <small>(${a.status === 'waiting' ? '대기 ' + (a.waitingOrder || '') + '번' : '신청'})</small></p>
      <button type="button" class="btn primary block" data-act="u8DoCancel" data-c="${E(c.id)}">이 신청 취소 처리하기</button></div>`;
  }
  // 이 분이 이 단지에서 신청한 수업 (반 옮기기·확인을 답장 창에서 바로)
  // 이 입주민의 신청 이력(이 단지): 지금 신청·대기 먼저, 취소는 아래로
  const mdd = (d) => { const k = kst(d); return k ? Number(k.slice(5, 7)) + '월 ' + Number(k.slice(8, 10)) + '일' : ''; };
  // 수업 강사 이름: 지정된 강사가 있으면 그 사람, 없으면 프로그램에 적힌 강사 이름
  const nzT = (v) => String(v || '').replace(/\s|강사|선생님?|트레이너|코치/g, '');
  const trIn = (u, ap) => (u.role === 'trainer' && u.status === 'approved' && u.aptId === ap) || (u.memberships || []).some((x) => x.aptId === ap && x.role === 'trainer' && x.status === 'approved');
  window.U8TName = (p, a) => {
    const ids = a && a.trainerId ? [a.trainerId] : (p.trainerIds && p.trainerIds.length ? p.trainerIds : p.trainerId ? [p.trainerId] : []);
    const ns = ids.map((id) => (find('users', id) || {}).name).filter(Boolean); if (ns.length) return ns.join(', ');
    const ins = String(p.instructor || '').trim(), k = nzT(ins); if (k.length < 2) return ins;
    // 지정은 안 됐지만 이 단지 강사 중 이름이나 소속이 딱 한 명 맞으면 그 사람 이름으로
    const hit = L('users').filter((u) => trIn(u, p.aptId) && ((nzT(u.name).length >= 2 && (nzT(u.name).includes(k) || k.includes(nzT(u.name)))) || (nzT(u.affiliation).length >= 2 && (k.includes(nzT(u.affiliation)) || nzT(u.affiliation).includes(k)))));
    return hit.length === 1 ? (nzT(hit[0].name) === k ? hit[0].name : `${hit[0].name}(${ins})`) : ins;
  };
  window.U8Hist = (c, u) => {
    const ph = dg(u && u.phone); if (!ph) return [];
    return L('liteApps').filter((a) => a.aptId === c.aptId && dg(a.phone) === ph).map((a) => ({ a, p: find('liteProgs', a.progId) || {} }))
      .sort((x, y) => (x.a.status === 'cancelled') - (y.a.status === 'cancelled') || String(y.a.appliedAt || y.a.createdAt || '').localeCompare(String(x.a.appliedAt || x.a.createdAt || '')))
      .map((x) => Object.assign(x, { tn: window.U8TName(x.p, x.a), st: x.a.status === 'waiting' ? `대기${x.a.waitingOrder ? ' ' + x.a.waitingOrder + '번' : ''}` : x.a.status === 'cancelled' ? '취소' : x.a.status === 'moving' ? '옮기는 중' : '신청', on: x.a.status !== 'cancelled' }));
  };
  function appsBox(c, u) {
    const H = window.U8Hist(c, u);
    if (!H.length) return dg(u && u.phone) ? '<div class="u8-apps"><b>신청 이력</b><p class="u8-hn">이 단지에서 신청한 수업이 없어요</p></div>' : '';
    const on = H.filter((x) => x.on).length;
    const row = (x0) => { const { a, p, st, on: live } = x0;
      const sub = [p.schedule, x0.tn ? '강사 ' + x0.tn : '', Number(p.price) ? Math.round(p.price / 1e3) / 10 + '만원' : '', (a.appliedAt || a.createdAt) ? mdd(a.appliedAt || a.createdAt) + ' 신청' : '', a.movedFromName ? mdd(a.movedAt) + ' ' + a.movedFromName + '에서 옮김' : '', a.cancelledAt ? mdd(a.cancelledAt) + ' 취소' + (a.cancelledBy === 'self' ? '(본인)' : a.cancelledBy ? '(운영사)' : '') : ''].filter(Boolean).join(' · ');
      return `<div class="u8-ap ${live ? '' : 'x'}"><span><i class="${a.status === 'waiting' ? 'w' : live ? '' : 'x'}">${st}</i>${E(p.name || '지난 수업')}${sub ? `<small>${E(sub)}</small>` : ''}</span>${live && p.id && !p.hidden ? `<button type="button" class="btn xs outline" data-act="u8Move" data-id="${E(a.id)}">반 옮기기</button>` : ''}</div>`;
    };
    return `<div class="u8-apps"><b>신청 이력 ${H.length}건${on && on < H.length ? ` <small>(지금 ${on}개 · 취소 ${H.length - on}개)</small>` : ''}</b>${H.slice(0, 10).map(row).join('')}</div>`;
  }

  // 반 바꾸기 요청이면: 버튼 하나로 반을 옮겨요
  function moveBox(c) {
    const m = c.move || {}, a = find('liteApps', m.app), to = find('liteProgs', m.to);
    const done = c.moveDone || (a && a.progId === m.to);
    if (done) return `<div class="u8-mv ok"><b>✓ ${E(m.toName || (to && to.name) || '')}(으)로 옮겼어요</b><small>아래에서 답장을 보내면 입주민에게 알림이 가요</small></div>`;
    const used = to ? L('liteApps').filter((x) => x.progId === to.id && ['applied', 'confirmed', 'paid'].includes(x.status)).length : 0, max = to ? Number(to.max) || 0 : 0;
    return `<div class="u8-mv"><b>반 바꾸기 요청</b><p>${E(m.fromName || '지금 반')} <span>→</span> ${E(m.toName || '새 반')}${max ? ` <small>(${used}/${max}명)</small>` : ''}</p>
      <button type="button" class="btn primary block" data-act="u8DoMove" data-c="${E(c.id)}">${E(m.toName || '새 반')}(으)로 옮기기</button></div>`;
  }
  async function moveApp(appId, to, req) {
    const run = (wait) => AH.fn('lite', { op: 'moveApp', id: appId, to, req: req || '', wait: !!wait });
    try { return await run(false); }
    catch (e) {
      if (/자리가 없어요/.test(e.message)) {
        if (!confirm(e.message + '\n대기 순번으로 옮길까요?')) return null;
        return await run(true);
      }
      throw e;
    }
  }
  async function afterMove() { try { await AH.pull(['liteApps', 'liteProgs', 'complaints']); } catch (e) {} }

  // 강사 휴강·대강 문의: 확인 뒤 수강생에게 알림 (관리자가 눌러야만 나가요)
  function offBox(c) {
    if (!c.progId || !/휴강|대강|시간|장소/.test(String(c.category || ''))) return '';
    const s = c.offSent;
    if (s) return `<div class="u8-off ok"><b>✓ 수강생 ${s.n}명에게 알림을 보냈어요</b><p>${E(when(s.at))} · ${E(s.text || '')}${s.miss ? ` · 앱 계정이 없는 ${s.miss}명은 전화로 알려 주세요` : ''}</p></div>`;
    return `<div class="u8-off"><b>수강생에게 알릴까요?</b><p>${E(c.progName || '이 수업')}${c.offDate ? ' · ' + E(md(c.offDate)) : ''} 내용을 확인했으면 수강생 모두에게 한 번에 알릴 수 있어요.</p><button type="button" class="btn primary block" data-act="u8Off" data-id="${E(c.id)}">수강생에게 알림 보내기</button></div>`;
  }
  function openReply(c) {
    const u = find('users', c.userId) || {}, a = find('apartments', c.aptId) || {};
    const mem = (u.memberships || []).find((x) => x.aptId === c.aptId) || {};
    const dong = mem.dong || u.dong, ho = mem.ho || u.ho;
    const late = lateOf(c), t = thr(c);
    const boss = me().role === 'admin' || (window.isAdmin && isAdmin(me())), tel = dg(u.phone);
    const html = `<div class="u8-wrap">${toLine(c)}<div class="u8-q"><div class="u8-who"><b>${E(u.name || '입주민')}${c.kind === 'trainer' ? ' 강사' : ''}</b>${boss && tel.length >= 10 ? `<a class="u8-tel" href="tel:${tel}">📞 전화</a>` : ''}<small>${[a.name, dong ? dong + '동 ' + (ho || '') + '호' : '', when(c.createdAt)].filter(Boolean).map(E).join(' · ')}</small></div>
      ${late ? `<span class="u8-late">신청 마감 후 요청 · ${E(late.end)} 마감</span>` : ''}
      ${c.category ? `<span class="u8-cat">${E(c.category)}</span>` : ''}<h3>${E(c.title)}</h3>${c.body ? `<p>${E(c.body)}</p>` : ''}</div>
      ${c.move ? moveBox(c) + appsBox(c, u) : c.kind === 'trainer' ? offBox(c) : cancelBox(c) || appsBox(c, u)}
      ${c.kind !== 'trainer' && App.ACT.a9Fwd ? `<button type="button" class="u8-fwb" data-act="a9Fwd" data-id="${E(c.id)}">📨 담당자에게 확인 요청 <small>(강사·관리자)</small>${(c.fwdLog || []).length ? ' <small>· 보낸 적 있음</small>' : ''}</button>` : ''}
      ${t.length ? `<div class="u8-th adm">${t.map((m) => `<div class="u8-b ${clsOf(m, true)}"><small>${E(whoOf(c, m, u.name))} · ${E(when(m.at))}</small><p>${E(m.text)}</p></div>`).join('')}</div>` : ''}
      <form id="u8F" data-form="u8Reply"><input type="hidden" name="id" value="${E(c.id)}">
        <div class="u8-quick">${quickOf(c).map(([l, q]) => `<button type="button" data-act="u8Q" data-t="${E(q)}">${E(l)}</button>`).join('')}</div>
        <textarea name="reply" placeholder="${t.length ? '이어서 보낼 말을 적어 주세요' : '답장을 적어 주세요. 위 버튼을 누르면 문장이 들어가요'}" required></textarea>
        <label class="u8-done"><input type="checkbox" name="done" ${c.status === '처리중' ? '' : 'checked'}> 처리 끝(완료)으로 표시</label>
      </form></div>`;
    openModal('문의 답장', html, { sheet: true, footer: `${!window.U8Need(c) && c.status !== '완료' ? `<button type="button" class="btn outline" data-act="u8DoneOnly" data-id="${E(c.id)}">답장 없이 완료</button>` : ''}<button type="button" class="btn ghost" data-act="u8All">문의 화면</button><button type="submit" class="btn primary" form="u8F">${t.length ? '보내기' : '답장 보내기'}</button>` });
    setTimeout(() => { const th = document.querySelector('.u8-th.adm'); if (th) th.scrollTop = th.scrollHeight; }, 50);
    setTimeout(() => { const ta = document.querySelector('#u8F textarea'); if (ta && (!c.reply || lastBy(c) === 'user')) ta.focus(); }, 250);
  }

  // 로그인(앱을 열었을 때) 새 대화가 와 있으면 그 대화창으로 바로 가요
  //  관리자: 입주민이 새로 글을 더한 문의 → 답장 창 / 강사: 새 수강생 질문 → 질문함 / 입주민: 새 답변 → 내 문의의 그 대화
  function hiTitle(title) {
    if (!title) return false;
    const w = document.createTreeWalker(document.querySelector('main') || document.body, NodeFilter.SHOW_TEXT);
    let nd; while ((nd = w.nextNode())) { if (String(nd.nodeValue || '').includes(title)) { const el = nd.parentElement && nd.parentElement.closest('article,li,section > div,[class*="card"]'); if (el) { el.scrollIntoView({ block: 'center', behavior: 'smooth' }); el.style.outline = '3px solid #1677d2'; el.style.outlineOffset = '2px'; el.style.borderRadius = '16px'; setTimeout(() => { el.style.outline = ''; }, 3500); return true; } } }
    return false;
  }
  function autoOpen() {
    if (window.__u8auto || window.__todoGate === 2) return true;
    if (window.__todoGate === 1) return false;
    const m = me(); if (!m || !m.id) return false;
    const h = (location.hash || '#/home').replace(/^#\/?/, '');
    if (h && !/^(home|admin(\/(dashboard|all|check))?\/?)$/.test(h)) { window.__u8auto = 1; return true; }
    if (document.querySelector('#modal.open')) return false;
    const ns = L('notifications').filter((a) => a.userId === m.id && !a.read).sort((x, y) => String(y.createdAt || '').localeCompare(String(x.createdAt || '')));
    const mark = (n) => { n.read = true; n.opened = n.opened || new Date().toISOString(); try { save(); } catch (e) {} };
    for (const n of ns.slice(0, 30)) {
      const tg = target(n); if (!tg) continue;
      if (amAdmin() && tg.reply && window.U8Need(tg.reply)) { window.__u8auto = 1; mark(n); openReply(tg.reply); return true; }
      if (!amAdmin() && tg.url && /^\/class/.test(tg.url) && /질문|문의|답/.test(String(n.text || ''))) { window.__u8auto = 1; mark(n); location.href = tg.url; return true; }
      if (!amAdmin() && tg.hash === 'ask') {
        window.__u8auto = 1; mark(n);
        const mine = L('complaints').filter((c) => c.userId === m.id).sort((x, y) => String(y.repliedAt || y.updatedAt || y.createdAt || '').localeCompare(String(x.repliedAt || x.updatedAt || x.createdAt || '')));
        const c = mine[0];
        location.hash = '#/ask';
        let k = 0; const look = () => { if (!(c && hiTitle(c.title)) && ++k < 15) setTimeout(look, 200); }; setTimeout(look, 400);
        return true;
      }
    }
    return false;
  }
  let autoN = 0; const autoTry = () => { if (autoOpen() || ++autoN > 6) return; setTimeout(autoTry, 1500); }; setTimeout(autoTry, 2000);

  // 어제 요약 알림에서 지금 남은 일(승인 대기 + 답장 필요) 수
  function dailyLeft(iso) {
    try {
      const t0 = Date.parse(iso) || Date.now(), kd = (ms) => new Date(ms + 9 * 36e5).toISOString().slice(0, 10);
      const day = kd(t0 - 864e5), inDay = (v) => !!v && kd(Date.parse(v)) === day;
      const u = L('users').filter((x) => inDay(x.createdAt) && (x.status === 'pending' || (x.memberships || []).some((m) => m.status === 'pending'))).length;
      const c = L('complaints').filter((x) => (inDay(x.createdAt) || thr(x).some((m) => inDay(m.at))) && window.U8Need && U8Need(x)).length;
      return u + c;
    } catch (e) { return 0; }
  }
  // "어제 아파트홈" 요약을 누르면: 어제 들어온 가입·신청·문의를 하나씩, 누가 언제 처리했는지까지
  function openDaily(iso) {
    const t0 = Date.parse(iso) || Date.now(), kd = (ms) => new Date(ms + 9 * 36e5).toISOString().slice(0, 10);
    const day = kd(t0 - 864e5), inDay = (v) => !!v && kd(Date.parse(v)) === day;
    const nm = (id) => { const u = find('users', id); return u ? u.name : ''; };
    const hm = (v) => { const k = kst(v); return k ? `${Number(k.slice(5, 7))}/${Number(k.slice(8, 10))} ${k.slice(11, 16)}` : ''; };
    const ap = (id) => (window.aptName ? aptName(id) : '') || '';
    const RL = { trainer: '강사', staff: '단지 관리자', resident: '입주민', admin: '관리자' };
    // 처리한 사람: 역할(이름) 예) 관리자(박정동), 강사(김은혜)
    const whoR = (id) => { const u = id && find('users', id); return u ? `${RL[u.role] || '관리자'}(${u.name || ''})` : '관리자'; };
    const whoN = (m) => { const r = m.by === 'trainer' ? '강사' : '관리자'; return m.name ? `${r}(${m.name})` : r; };
    const row = (main, sub, st, cls, act) => `<div class="dy-r"><div class="g"><b>${main}</b><small>${sub}</small></div><span class="dy-s ${cls}">${st}</span>${act || ''}</div>`;
    // 가입
    const us = L('users').filter((u) => inDay(u.createdAt)).sort((a, b) => String(b.createdAt).localeCompare(String(a.createdAt)));
    const uRows = us.map((u) => {
      const role = RL[u.requestedRole || u.role] || '입주민', pend = u.status === 'pending' || (u.memberships || []).some((m) => m.status === 'pending');
      const st = pend ? '승인 대기' : u.status === 'approved' ? (u.autoApproved && !u.approvedBy ? '자동 승인' : `승인 · ${E(whoR(u.approvedBy))}${u.approvedAt ? ' ' + hm(u.approvedAt) : ''}`) : u.status === 'rejected' ? '거절' : u.status === 'blocked' ? '정지' : E(u.status || '');
      return row(`${E(u.name)} <i>${E(role)}</i>`, `${E(ap(u.aptId))}${u.affiliation ? ' · ' + E(u.affiliation) : ''} · ${hm(u.createdAt)} 가입`, st, pend ? 'w' : 'o', `<button type="button" class="dy-go" data-act="u8DyUser" data-id="${E(u.id)}">${pend ? '승인하러' : '보기'} ›</button>`);
    });
    // 신청
    const as = L('liteApps').filter((a) => inDay(a.createdAt)).sort((a, b) => String(b.createdAt).localeCompare(String(a.createdAt)));
    const aRows = as.map((a) => {
      const pg = find('liteProgs', a.progId) || {}, by = a.statusBy || a.cancelledById ? ' · ' + E(whoR(a.cancelledById || a.statusBy)) : '', stx = a.status === 'cancelled' ? (a.cancelledBy === 'admin' || a.cancelledById ? '취소' + (by || ' · 관리자') : a.cancelledBy ? '본인 취소' : '취소') : a.status === 'waiting' ? `대기${a.waitingOrder ? ' ' + a.waitingOrder + '번' : ''}${by}` : '신청됨' + by;
      return row(E(a.name || ''), `${E(pg.name || a.progName || '')} · ${E(ap(a.aptId || pg.aptId))} · ${hm(a.createdAt)}`, stx, a.status === 'cancelled' ? 'n' : a.status === 'waiting' ? 'w' : 'o', `<button type="button" class="dy-go" data-act="lApps" data-id="${E(a.progId)}" data-app="${E(a.id)}">보기 ›</button>`);
    });
    // 문의: 어제 들어왔거나 어제 대화가 오간 것
    const cs = L('complaints').filter((c) => inDay(c.createdAt) || thr(c).some((m) => inDay(m.at))).sort((a, b) => String(b.createdAt).localeCompare(String(a.createdAt)));
    const cRows = cs.map((c) => {
      const T = thr(c), lastAns = T.filter((m) => m.by !== 'user').pop(), need = window.U8Need ? U8Need(c) : false;
      const who = lastAns ? `${E(whoN(lastAns))} ${hm(lastAns.at)}` : '';
      const st = need ? '답장 필요' : c.status === '완료' && !lastAns ? '답장 없이 완료' : lastAns ? `답장 · ${who}` : E(c.status || '접수');
      return row(E(c.title || ''), `${E(nm(c.userId) || '')} · ${E(ap(c.aptId))} · ${hm(c.createdAt)}`, st, need ? 'w' : 'o', `<button type="button" class="dy-go" data-act="u8DyAsk" data-id="${E(c.id)}">${need ? '답장하기' : '대화 보기'} ›</button>`);
    });
    const sec = (title, n, rows, empty) => `<h3 class="dy-h">${title} <span>${n}</span></h3>${rows.length ? `<div class="dy-l">${rows.join('')}</div>` : `<p class="dy-e">${empty}</p>`}`;
    const todo = us.filter((u) => u.status === 'pending' || (u.memberships || []).some((m) => m.status === 'pending')).length + cs.filter((c) => window.U8Need && U8Need(c)).length;
    openModal(`${Number(day.slice(5, 7))}월 ${Number(day.slice(8, 10))}일 아파트홈 정리`, `<p class="dy-lead">${todo ? `<b>아직 남은 일 ${todo}건</b>이 있어요. 주황색이 남은 일이에요.` : '어제 들어온 일은 <b>모두 처리됐어요</b>. 누가 언제 처리했는지 아래에서 볼 수 있어요.'}</p>
      ${sec('새 가입', us.length, uRows, '어제 새로 가입한 분이 없어요')}${sec('새 신청', as.length, aRows, '어제 들어온 신청이 없어요')}${sec('문의', cs.length, cRows, '어제 들어온 문의가 없어요')}`, { sheet: true });
  }
  const dyCss = document.createElement('style');
  dyCss.textContent = `.dy-lead{margin:0 0 10px;padding:12px 14px;border-radius:14px;background:#f2f7fd;font-size:15px;color:#24405c;word-break:keep-all}
.dy-h{margin:16px 0 6px;font-size:17px;display:flex;align-items:center;gap:6px}.dy-h span{font-size:14px;color:#5b6b7f;font-weight:700}
.dy-l{border:1px solid #e4ebf3;border-radius:14px;overflow:hidden}
.dy-r{display:flex;align-items:center;gap:8px;padding:11px 12px;border-bottom:1px solid #eef2f6}.dy-r:last-child{border-bottom:0}
.dy-r .g{flex:1;min-width:0}.dy-r b{display:block;font-size:15.5px;word-break:keep-all}.dy-r b i{font-style:normal;font-size:12.5px;color:#1d6fb8;background:#eaf3fe;border-radius:6px;padding:1px 6px;margin-left:4px}
.dy-r small{display:block;font-size:13px;color:#5b6b7f;word-break:keep-all}
.dy-s{flex:none;max-width:42%;text-align:right;font-size:12.5px;font-weight:800;border-radius:8px;padding:4px 7px;word-break:keep-all;line-height:1.3}
.dy-s.o{background:#e6f6ee;color:#067647}.dy-s.w{background:#fff4e5;color:#b54708}.dy-s.n{background:#f2f4f7;color:#667085}
.dy-go{flex:none;border:1.5px solid #c9d9ea;background:#fff;border-radius:10px;padding:7px 9px;font:inherit;font-size:13px;font-weight:800;color:#1f3550;cursor:pointer}
.dy-e{margin:0;color:#667085;font-size:14px;padding:6px 2px}`;
  document.head.appendChild(dyCss);

  Object.assign(App.ACT, {
    u8DyUser(el) { const u = find('users', el.dataset.id); if (!u) return toast('지워진 회원이에요'); try { closeModal(); } catch (e) {} App.ACT.u8Go({ dataset: { id: '__dy' } }, { hash: 'admin/members', name: u.name, uid: u.id }); },
    u8DyAsk(el) { const c = find('complaints', el.dataset.id); if (!c) return toast('지워진 문의예요'); openReply(c); },
    async u8Go(el, forced) {
      if (forced && (forced instanceof Event || !(forced.hash || forced.daily || forced.reply || forced.url || forced.claim))) forced = null; // 클릭 이벤트가 두 번째로 넘어와요
      const n = forced ? null : L('notifications').find((x) => x.id === el.dataset.id); if (!forced && !n) return;
      if (n && !n.opened) { n.read = true; n.opened = new Date().toISOString(); try { save(); } catch (e) {} }
      // 알림은 왔는데 그 문의가 아직 이 화면에 안 들어와 있으면: 새로 받아 온 뒤 바로 답장 창을 열어요(그냥 창만 닫히지 않게)
      if (n && amAdmin() && !cOf(n) && (n.link === 'admin/complaints' || /^새 (민원|문의|IT운영지원|커뮤니티 문의)/.test(String(n.text || ''))) && window.AH && AH.pull) {
        try { if (el && el.classList) el.classList.add('u8-loading'); await AH.pull(['complaints']); } catch (e) {}
        const c = cOf(n); if (c) return openReply(c);
        n.checked = n.checked || new Date().toISOString(); try { save(); } catch (e) {}
        try { closeModal(); } catch (e) {}
        return toast('원래 글이 지워져서 답장할 곳이 없어요. 확인한 것으로 정리했어요');
      }
      const tg = forced || target(n); if (!tg) return;
      if (tg.reply) return openReply(tg.reply);
      if (tg.claim) return App.ACT.a9Claim({ dataset: { tid: tg.claim } });
      if (tg.daily) { n.opened = n.opened || new Date().toISOString(); try { save(); } catch (e) {} return openDaily(tg.daily); }
      if (tg.url) { location.href = tg.url; return; }
      try { closeModal(); } catch (e) {}
      if (tg.name && window.AdminKit && AdminKit.setF) { AdminKit.setF('memQ', tg.name); AdminKit.setF('memApt', 'all'); AdminKit.setF('memRole', 'all'); AdminKit.setF('memStatus', 'all'); }
      if (tg.name) { try { localStorage.setItem('ah_who', 'all'); } catch (e) {} if (window.AdminKit && AdminKit.setF) AdminKit.setF('mem_page', 1); }
      if (tg.uid) { const want = tg.uid; let n = 0; const op = () => { const b = document.querySelector(`[data-act="aEditUser"][data-id="${want}"]`); const tr = b && b.closest('tr'); if (tr) { tr.classList.add('open'); tr.scrollIntoView({ block: 'center', behavior: 'smooth' }); tr.style.outline = '3px solid #1677d2'; tr.style.outlineOffset = '2px'; setTimeout(() => { tr.style.outline = ''; }, 2500); } else if (++n < 20) setTimeout(op, 150); }; setTimeout(op, 250); }
      const h = '#/' + String(tg.hash).replace(/^#?\/?/, '');
      if (location.hash === h) App.render(); else location.hash = h;
      window.scrollTo(0, 0);
      if (tg.prog) setTimeout(() => { try { const f = App.ACT && App.ACT.lApps; f && f({ dataset: { id: tg.prog } }); } catch (e) {} }, 350);
    },
    u8Q(el) {
      const ta = document.querySelector('#u8F textarea'); if (!ta) return;
      const v = ta.value.trim(); ta.value = v ? v + ' ' + el.dataset.t : el.dataset.t; ta.focus();
    },
    u8DoneOnly(el) {
      const c = find('complaints', el.dataset.id); if (!c) return;
      c.status = '완료'; c.doneAt = new Date().toISOString(); c.doneBy = (me() || {}).name || ''; c.doneById = (me() || {}).id || '';
      try { save(); } catch (e) {}
      try { closeModal(); } catch (e) {}
      toast('완료로 표시했어요'); try { App.refresh(); } catch (e) {}
    },
    u8DoCancel(el) {
      const c = find('complaints', el.dataset.c); if (!c) return;
      const a = find('liteApps', c.appId); if (!a) return;
      const p = find('liteProgs', a.progId) || {};
      const go = () => {
        const was = a.status; a.status = 'cancelled'; a.cancelledAt = new Date().toISOString(); a.cancelledBy = 'admin'; a.cancelReq = c.id; a.waitingOrder = null; a.updatedAt = a.cancelledAt;
        if (was === 'applied' && p.current) p.current = Math.max(0, p.current - 1);
        try { save(); } catch (e) {}
        const keep = (document.querySelector('#u8F textarea') || {}).value || '';
        openReply(c);
        const t2 = document.querySelector('#u8F textarea'); if (t2) t2.value = keep.trim() || `네, ${p.name || '수업'} 신청을 취소해 드렸어요. 다시 신청하시면 맨 뒤 순서로 접수돼요.`;
        const waiters = L('liteApps').filter((x) => x.progId === a.progId && x.status === 'waiting');
        toast(was !== 'waiting' && waiters.length ? `취소했어요. 대기자가 ${waiters.length}명 있어요. 신청자 화면에서 대기 올리기를 눌러 주세요` : '취소했어요');
      };
      if (window.confirmBox) confirmBox(`${a.name}님의 ${p.name || '수업'} 신청을 취소할까요?`, go); else if (confirm('이 신청을 취소할까요?')) go();
    },
    async u8DoMove(el) {
      const c = find('complaints', el.dataset.c); if (!c || !c.move) return;
      el.disabled = true; el.textContent = '옮기는 중…';
      try {
        const j = await moveApp(c.move.app, c.move.to, c.id);
        if (!j) { el.disabled = false; el.textContent = (c.move.toName || '새 반') + '(으)로 옮기기'; return; }
        await afterMove();
        const c2 = find('complaints', c.id) || c; c2.moveDone = c2.moveDone || new Date().toISOString();
        const ta = document.querySelector('#u8F textarea');
        const keep = ta ? ta.value.trim() : '';
        openReply(c2);
        const t2 = document.querySelector('#u8F textarea');
        if (t2) t2.value = keep || (j.status === 'waiting' ? `네, ${j.toName}(으)로 옮겨 드렸어요. 지금은 정원이 차서 대기 ${j.waitingOrder}번이에요. 자리가 나면 바로 알려 드릴게요.` : `네, ${j.toName}(으)로 옮겨 드렸어요. 그 시간에 뵐게요.`);
        toast(j.status === 'waiting' ? `${j.name}님을 ${j.toName} 대기 ${j.waitingOrder}번으로 옮겼어요` : `${j.name}님을 ${j.toName}(으)로 옮겼어요. 답장을 보내 주세요`);
      } catch (e) { el.disabled = false; el.textContent = '다시 옮기기'; toast(e.message || '옮기지 못했어요', 'err'); }
    },
    // 신청자 목록에서 바로 반 옮기기
    u8Move(el) {
      const a = find('liteApps', el.dataset.id); if (!a) return;
      const cur = find('liteProgs', a.progId) || {};
      const grp = String(cur.group || '').trim();
      const cand = L('liteProgs').filter((p) => p.aptId === a.aptId && p.id !== a.progId && !p.hidden && p.status !== 'closed')
        .map((p) => ({ p, same: !!grp && String(p.group || '').trim() === grp, used: L('liteApps').filter((x) => x.progId === p.id && ['applied', 'confirmed', 'paid'].includes(x.status)).length, max: Number(p.max) || 0 }))
        .sort((x, y) => (y.same - x.same) || String(x.p.name).localeCompare(String(y.p.name), 'ko'));
      const row = (o) => `<button type="button" class="u8-pr" data-act="u8MoveTo" data-app="${E(a.id)}" data-to="${E(o.p.id)}" data-back="${E(a.progId)}"><span><b>${E(o.p.opt && o.same ? o.p.opt : o.p.name)}</b><small>${E([o.same && o.p.opt ? o.p.name : '', o.p.schedule].filter(Boolean).join(' · '))}</small></span><i class="${o.max && o.used >= o.max ? 'full' : ''}">${o.max ? (o.used >= o.max ? '정원 참 · 대기로' : `${o.used}/${o.max}명`) : `${o.used}명`}</i></button>`;
      App._u8back = document.getElementById('u8F') ? (document.querySelector('#u8F input[name=id]') || {}).value || '' : '';
      openModal('반 옮기기', `<div class="u8-wrap"><div class="u8-q"><div class="u8-who"><b>${E(a.name)}</b><small>${[a.dong ? a.dong + '동 ' + (a.ho || '') + '호' : '', '지금 ' + (cur.opt || cur.name || '')].filter(Boolean).map(E).join(' · ')}</small></div></div>
        ${cand.length ? `${cand.some((o) => o.same) ? '<p class="u8-h">같은 묶음의 다른 반</p>' : ''}<div class="u8-list">${cand.filter((o) => o.same).map(row).join('')}</div>${cand.some((o) => !o.same) ? `<details class="u8-more"${cand.some((o) => o.same) ? '' : ' open'}><summary>다른 수업 ${cand.filter((o) => !o.same).length}개</summary><div class="u8-list">${cand.filter((o) => !o.same).map(row).join('')}</div></details>` : ''}` : '<p class="muted">옮길 수 있는 수업이 없어요</p>'}
        <p class="muted" style="font-size:13.5px;margin-top:10px">옮기면 정원 숫자도 바로 맞춰지고, 신청 기록에 "옮김"이 남아요.</p></div>`, { sheet: true });
    },
    async u8MoveTo(el) {
      if (el.disabled) return; el.disabled = true; const i = el.querySelector('i'); if (i) i.textContent = '옮기는 중…';
      try {
        const j = await moveApp(el.dataset.app, el.dataset.to, '');
        if (!j) { el.disabled = false; if (i) i.textContent = '다시 고르기'; return; }
        await afterMove(); closeModal();
        toast(j.status === 'waiting' ? `${j.name}님을 ${j.toName} 대기 ${j.waitingOrder}번으로 옮겼어요` : `${j.name}님을 ${j.toName}(으)로 옮겼어요`);
        const back = App._u8back; App._u8back = '';
        if (back && find('complaints', back)) { openReply(find('complaints', back)); const t2 = document.querySelector('#u8F textarea'); if (t2 && !t2.value.trim()) t2.value = j.status === 'waiting' ? `네, ${j.toName}(으)로 옮겨 드렸어요. 지금은 정원이 차서 대기 ${j.waitingOrder}번이에요.` : `네, ${j.toName}(으)로 옮겨 드렸어요.`; }
        else if (App.ACT.lApps && el.dataset.back) App.ACT.lApps({ dataset: { id: el.dataset.back } }); else App.refresh();
      } catch (e) { el.disabled = false; if (i) i.textContent = '다시 고르기'; toast(e.message || '옮기지 못했어요', 'err'); }
    },
    u8NF(el) { NF = el.dataset.k || ''; const a = notis._a || [40, false]; notis(a[0], a[1]); },
    u8AskMore(el) {
      const c = find('complaints', el.dataset.id); if (!c) return;
      openModal('이어서 보내기', `<p class="muted" style="margin:0 0 8px">'${E(c.title)}' ${c.kind === 'coach' ? '질문에 이어서 보내요. 강사님이 보고 답해 드려요.' : '문의에 이어서 보내요. 운영사가 보고 답해 드려요.'}</p>
        <form id="u8M" data-form="u8AskSend"><input type="hidden" name="id" value="${E(c.id)}"><textarea name="text" required maxlength="500" placeholder="예: 두 번째 시간으로 꼭 부탁드려요" style="width:100%;min-height:110px;padding:12px 14px;border:1.5px solid #cfd8e3;border-radius:14px;font:inherit;font-size:16px;box-sizing:border-box"></textarea></form>
        <p class="muted" style="font-size:13.5px;margin-top:8px">답변 시간: 평일 오전 10시~오후 5시 · 급하면 커뮤니티 운영사 010-9465-0199</p>`,
        { sheet: true, footer: '<button type="button" class="btn ghost" data-act="closeModal">닫기</button><button type="submit" class="btn primary" form="u8M">보내기</button>' });
      setTimeout(() => { const ta = document.querySelector('#u8M textarea'); if (ta) ta.focus(); }, 250);
    },
    u8NotiTo() {
      let ids = []; try { ids = ((db().settings || {}).notiTo || []).slice(); } catch (e) {}
      const A = L('users').filter((x) => x.role === 'admin' && x.status !== 'blocked').sort((x, y) => String(x.name).localeCompare(String(y.name), 'ko'));
      openModal('문의 알림 받는 사람', `<p class="muted" style="margin:0 0 10px">입주민 문의가 오면 알림을 받을 사람을 골라 주세요. 아무도 고르지 않으면 총괄관리자 모두에게 가요. 그 단지의 단지관리자는 언제나 받아요.</p>
        <form id="u8N" data-form="u8NotiSave"><div class="u8-list">${A.map((x) => `<label class="u8-pr" style="cursor:pointer"><span><b>${E(x.name || '이름 없음')}</b><small>${E(x.email || '')}</small></span><input type="checkbox" name="u_${E(x.id)}" ${ids.includes(x.id) ? 'checked' : ''} style="width:22px;height:22px"></label>`).join('')}</div></form>`,
        { sheet: true, footer: '<button type="button" class="btn ghost" data-act="closeModal">닫기</button><button type="submit" class="btn primary" form="u8N">저장</button>' });
    },
    async u8Off(el) {
      const c = find('complaints', el.dataset.id); if (!c) return;
      el.disabled = true; el.textContent = '수강생 확인 중…';
      let d; try { d = await AH.fn('lite', { op: 'offNotice', id: c.id, text: '확인', dry: true }); } catch (e) { el.disabled = false; el.textContent = '수강생에게 알림 보내기'; return toast(e.message || '확인하지 못했어요', 'err'); }
      const off = /휴강|대강/.test(c.category || ''), def = `${c.progName || '수업'} ${c.offDate ? md(c.offDate) + ' ' : ''}수업은 ${off ? '휴강이에요. 다음 수업 때 뵐게요' : '시간·장소가 바뀌었어요. 자세한 내용은 공지를 확인해 주세요'}.`;
      App._u8offBack = c.id;
      openModal('수강생에게 알림', `<div class="u8-wrap"><p class="muted" style="margin:0 0 8px">수강생 <b>${d.n}명</b>에게 알림이 가요. 보내면 되돌릴 수 없어요.</p>
        <form id="u8O" data-form="u8OffSend"><input type="hidden" name="id" value="${E(c.id)}"><textarea name="text" maxlength="140" required style="width:100%;min-height:96px;padding:12px 14px;border:1.5px solid #cfd8e3;border-radius:14px;font:inherit;font-size:16px;box-sizing:border-box">${E(def)}</textarea></form>
        ${d.miss.length ? `<p class="muted" style="font-size:13.5px;margin-top:8px">앱 계정이 없어 알림이 안 가는 분 ${d.miss.length}명: ${E(d.miss.slice(0, 12).join(', '))}${d.miss.length > 12 ? ' 외' : ''}. 전화로 알려 주세요.</p>` : ''}</div>`,
        { sheet: true, footer: `<button type="button" class="btn ghost" data-act="u8OffBack">뒤로</button><button type="submit" class="btn primary" form="u8O">${d.n}명에게 보내기</button>` });
    },
    u8OffBack() { const c = find('complaints', App._u8offBack); if (c) openReply(c); else closeModal(); },
    u8All() { try { closeModal(); } catch (e) {} if (location.hash === '#/admin/complaints') App.render(); else location.hash = '#/admin/complaints'; },
  });
  Object.assign(App.FORM, {
    async u8AskSend(f) {
      const c = find('complaints', f.id), t = String(f.text || '').trim(); if (!c || !t) return toast('보낼 내용을 적어 주세요', 'err');
      if (!(window.AH && AH.fn)) return toast('지금은 보낼 수 없어요', 'err');
      try {
        await AH.fn('lite', { op: 'askMore', id: c.id, text: t, apt: c.aptId });
        try { await AH.pull(['complaints']); } catch (e) {}
        closeModal(); toast(c.kind === 'coach' ? '보냈어요. 강사님이 보고 답해 드려요' : '보냈어요. 운영사가 보고 답해 드려요'); App.refresh();
      } catch (e) { toast(e.message || '보내지 못했어요', 'err'); }
    },
    async u8OffSend(f) {
      const c = find('complaints', f.id); if (!c) return;
      const btn = document.querySelector('button[form="u8O"]'); if (btn) { if (btn.disabled) return; btn.disabled = true; btn.textContent = '보내는 중…'; }
      try {
        const j = await AH.fn('lite', { op: 'offNotice', id: c.id, text: String(f.text || '').trim() });
        try { await AH.pull(['complaints']); } catch (e) {}
        const c2 = find('complaints', c.id) || c; if (!c2.offSent) c2.offSent = j;
        openReply(c2);
        const ta = document.querySelector('#u8F textarea'); if (ta && !ta.value.trim()) ta.value = `확인했어요. 수강생 ${j.n}명에게 알림을 보냈어요.${j.miss ? ` 앱 계정이 없는 ${j.miss}명(${(j.missNames || []).slice(0, 6).join(', ')})은 따로 연락 부탁드려요.` : ''}`;
        toast(`수강생 ${j.n}명에게 알림을 보냈어요`);
      } catch (e) { if (btn) { btn.disabled = false; btn.textContent = '다시 보내기'; } toast(e.message || '보내지 못했어요', 'err'); }
    },
    u8NotiSave(f) {
      const ids = Object.keys(f).filter((k) => k.startsWith('u_')).map((k) => k.slice(2));
      const st = db().settings || (db().settings = {}); st.notiTo = ids; save(); closeModal();
      toast(ids.length ? `문의 알림을 ${ids.length}명에게 보내요` : '문의 알림을 총괄관리자 모두에게 보내요');
    },
    u8Reply(f) {
      const c = find('complaints', f.id); if (!c) return toast('문의를 찾지 못했어요', 'err');
      const r = String(f.reply || '').trim(); if (!r) return toast('답장 내용을 적어 주세요', 'err');
      const m = me(), first = !thr(c).length, now = new Date().toISOString();
      const t = thr(c).slice(); t.push({ by: 'op', name: m.name || '', text: r, at: now });
      c.thread = t.slice(-60); c.reply = r; c.status = f.done ? '완료' : '처리중'; c.repliedAt = now; c.repliedBy = m.id || ''; c.repliedByName = m.name || ''; if (f.done) { c.doneAt = now; c.doneBy = m.name || ''; c.doneById = m.id || ''; }
      try { notify(c.userId, `문의 '${c.title}'에 답변이 달렸어요`, c.kind === 'trainer' ? '/class#q' : 'ask'); } catch (e) {}
      if (c.kind === 'coach') try { (c.toTrainer || []).forEach((id) => notify(id, `운영사가 대신 답했어요: ${c.title}`, '/class#q')); } catch (e) {}
      save(); closeModal();
      toast((first ? '답장을 보냈어요. ' : '이어서 보냈어요. ') + (c.kind === 'trainer' ? '강사님께 알림이 갔어요' : c.kind === 'coach' ? '입주민과 강사님께 알림이 갔어요' : '입주민에게 알림이 갔어요'));
      try { App.refresh(); } catch (e) {}
    },
  });

  window.U7Notis = (l, d) => { NF = ''; notis(l, d); };
  App.ACT.openNotis = function () { NF = ''; notis(40, false); };
  // 관리 화면의 예전 "답변 달기" 단추도 새 답장 창으로 (관리자 화면은 나중에 불러와져서 덮어써지므로 다시 걸어요)
  const hook = () => { const f = App.ACT.aReply; if (f && !f._u8) { const g = (el) => { const c = find('complaints', el.dataset ? el.dataset.id : el.id); if (c) openReply(c); else f(el); }; g._u8 = true; App.ACT.aReply = g; } };
  // 신청자 상태를 바꾸면 입주민에게 꼭 필요한 것만 알려요 (대기 → 확정, 취소)
  const hook2 = () => { const ch = App.CHANGE && App.CHANGE.lAppSt; if (ch && !ch._u8) { const g = (el, ev) => { const a = find('liteApps', el.dataset.id), old = a && a.status; ch(el, ev);
    try { const nw = a && a.status; if (!a || old === nw) return; const p = find('liteProgs', a.progId) || {}, ph = dg(a.phone); const u = ph.length >= 10 ? L('users').find((x) => dg(x.phone) === ph) : null; if (!u) return;
      if (old === 'waiting' && ['applied', 'confirmed', 'paid'].includes(nw)) notify(u.id, `자리가 나서 신청이 확정됐어요: ${p.name || ''}`, 'home');
      else if (nw === 'cancelled') notify(u.id, `신청이 취소됐어요: ${p.name || ''}. 궁금한 점은 문의로 알려 주세요`, 'ask');
      else return; save(); } catch (e) {} }; g._u8 = true; App.CHANGE.lAppSt = g; } };
  hook(); hook2(); setInterval(() => { hook(); hook2(); }, 1500);

  // 앱 안 문의·민원 쓰기: 분류는 버튼으로, 자주 쓰는 문장은 눌러서 바로 채우기
  const SENT = [
    [/취소|변경/, ['수업 신청을 취소하고 싶어요', '다른 반으로 바꾸고 싶어요', '대기 순서가 궁금해요']],
    [/이용권|결제|주문/, ['이용권 기간이 궁금해요', '이용권을 연장하고 싶어요', '환불이 되나요?']],
    [/수업|예약|프로그램|신청/, ['첫 수업이 언제인가요?', '수업 장소가 어디인가요?', '준비물이 있나요?']],
    [/강사/, ['처음인데 따라갈 수 있을까요?', '운동복·준비물이 궁금해요']],
    [/앱|사용|오류|운영|IT/, ['알림이 안 와요', '로그인이 안 돼요', '화면이 안 열려요']],
    [/소음|주차|시설|청소|민원|관리|보수|안전/, ['소음이 심해요', '주차 문제가 있어요', '고장 난 시설이 있어요', '청소가 필요해요']]];
  const sentOf = (cat) => { const m = SENT.find(([r]) => r.test(String(cat || ''))); return m ? m[1] : ['확인 부탁드려요']; };
  function cpEnhance() {
    const f = document.getElementById('cpForm'); if (!f || f.dataset.u8) return; f.dataset.u8 = '1';
    const sel = f.querySelector('select[name=category]'), ti = f.querySelector('input[name=title]'), bd = f.querySelector('textarea[name=body]');
    if (!sel || !ti || !bd) return;
    // 제목 칸은 숨기고, 보낼 때 내용 첫 줄로 저절로 채워요
    try { const tl = ti.closest('label') || ti.parentElement; if (tl && tl !== f) tl.style.display = 'none'; ti.removeAttribute('required');
      f.addEventListener('submit', () => { const pg = f.dataset.prog || ''; if (pg && bd.value.indexOf(pg) < 0) bd.value = '[' + pg + '] ' + bd.value.trim(); if (!ti.value.trim()) { const fl = String(bd.value || '').trim().split('\n')[0].trim(); ti.value = fl.length > 40 ? fl.slice(0, 40) + '…' : fl; } }, true);
      bd.placeholder = '문장을 누르면 바로 채워져요. 그대로 보내도 되고, 더 할 말이 있으면 적어 주세요'; } catch (e) {}
    const opts = [...sel.options].map((o) => o.value);
    let last = '';
    // 단지와 수업을 먼저 골라 둬요: 방금 보던 수업 → 신청한 수업 순. 수업 얘기가 아니면 '그 외'
    const apNow = (window.ASK_APT && ASK_APT()) || ((window.App && App.me) || {}).aptId || '';
    const mine = (() => { try {
      const me = window.App && App.me, ph = dg(me && me.phone), out = [], seen = {};
      const add = (p, how) => { if (!p || !p.id || seen[p.id] || (p.aptId && apNow && p.aptId !== apNow)) return; seen[p.id] = 1; out.push({ id: p.id, name: [p.name || '', p.opt && p.group ? p.opt : ''].filter(Boolean).join(' '), how }); };
      try { const lv = JSON.parse(localStorage.getItem('ah_last_prog') || 'null'); if (lv && lv.id && Date.now() - (lv.at || 0) < 3 * 36e5) add(find('liteProgs', lv.id), '방금 본 수업'); } catch (e) {}
      if (ph.length >= 8) L('liteApps').filter((a) => dg(a.phone) === ph && a.status !== 'cancelled' && (!apNow || !a.aptId || a.aptId === apNow)).sort((x, y) => String(y.createdAt || '').localeCompare(String(x.createdAt || ''))).forEach((a) => add(find('liteProgs', a.progId) || { id: a.progId, name: a.progName, aptId: a.aptId }, a.status === 'waiting' ? '대기 중' : '신청한 수업'));
      return out.filter((x) => x.name).slice(0, 6);
    } catch (e) { return []; } })();
    const allP = (() => { try { return L('liteProgs').filter((p) => p.aptId === apNow && !p.hidden && !p.ended && !mine.some((m) => m.id === p.id)).map((p) => ({ id: p.id, name: [p.name || '', p.opt && p.group ? p.opt : ''].filter(Boolean).join(' ') })).filter((x) => x.name).sort((x, y) => x.name.localeCompare(y.name, 'ko')).slice(0, 60); } catch (e) { return []; } })();
    const myApts = (() => { try { const me = (window.App && App.me) || {}; return [me.aptId, ...(me.memberships || []).filter((m) => m.status === 'approved').map((m) => m.aptId)].filter((x, i, A) => x && A.indexOf(x) === i && find('apartments', x)); } catch (e) { return []; } })();
    const isPrg = /커뮤니티|강사/.test((f.closest('.modal') || document).querySelector('h3') ? (f.closest('.modal') || document).querySelector('h3').textContent : '');
    if (isPrg && mine.length && f.dataset.pid === undefined) { f.dataset.pid = mine[0].id; f.dataset.prog = mine[0].name; }
    const box = document.createElement('div'); box.className = 'u8-cp';
    const draw = () => {
      const P = isPrg; let k = 0; const N = () => ++k; const pid = f.dataset.pid || '', other = !pid;
      const apLine = `<div class="u8-ap1">📍 <b>${E((find('apartments', apNow) || {}).name || '우리 단지')}</b> 문의${myApts.length > 1 ? `<select class="u8-aps">${myApts.map((id) => `<option value="${E(id)}" ${id === apNow ? 'selected' : ''}>${E((find('apartments', id) || {}).name || '')}</option>`).join('')}</select>` : ''}</div>`;
      const extra = allP.find((x) => x.id === pid);
      box.innerHTML = apLine + (P ? `<b class="u8-st"><i>${N()}</i>어떤 수업에 대한 문의인가요? <small>${mine.length ? '골라 뒀어요. 아니면 바꿔 주세요' : '수업 문의면 골라 주세요'}</small></b><div class="u8-cp-pg">${mine.map((t) => `<button type="button" data-pg="${E(t.id)}" class="${pid === t.id ? 'on' : ''}">${E(t.name)}<small>${E(t.how)}</small></button>`).join('')}${extra ? `<button type="button" data-pg="${E(extra.id)}" class="on">${E(extra.name)}</button>` : ''}<button type="button" data-pg="" class="u8-etc ${other ? 'on' : ''}">그 외 (수업 말고 다른 문의)</button></div>${allP.length ? `<select class="u8-allp"><option value="">다른 수업 고르기 (${allP.length}개)</option>${allP.map((x) => `<option value="${E(x.id)}">${E(x.name)}</option>`).join('')}</select>` : ''}` : '') + `<b class="u8-st"><i>${N()}</i>무엇에 대한 문의인가요?</b><div class="u8-cc n${opts.length}">${opts.map((o) => `<button type="button" data-v="${E(o)}" class="${o === sel.value ? 'on' : ''}">${E(o)}</button>`).join('')}</div>
        <b class="u8-st"><i>${N()}</i>하고 싶은 말을 고르세요 <small>눌러서 고르면 돼요</small></b><div class="u8-cs">${sentOf(sel.value).map((t) => `<button type="button" data-t="${E(t)}" class="${t === last ? 'on' : ''}">${E(t)}<span>›</span></button>`).join('')}</div>
        <b class="u8-st"><i>${N()}</i>더 할 말 <small>안 적어도 돼요</small></b>`;
    };
    const pick = (id) => { const x = [...mine, ...allP].find((y) => y.id === id); f.dataset.pid = x ? x.id : ''; f.dataset.prog = x ? x.name : ''; if (!x && sel.value === opts[0] && opts.includes('기타')) sel.value = '기타'; draw(); };
    draw(); sel.closest('label').style.display = 'none'; sel.closest('label').before(box);
    box.addEventListener('change', (e) => {
      if (e.target.matches('.u8-allp')) { if (e.target.value) pick(e.target.value); return; }
      if (e.target.matches('.u8-aps')) { try { localStorage.setItem('apthome_admin_apt', e.target.value); } catch (x) {} const kind = (f.querySelector('input[name=kind]') || {}).value || 'community'; closeModal(); try { App.refresh(); } catch (x) {} setTimeout(() => App.ACT.newAsk({ dataset: { kind } }), 200); }
    });
    box.addEventListener('click', (e) => {
      const b = e.target.closest('button'); if (!b) return;
      if (b.dataset.pg !== undefined) { pick(b.dataset.pg); return; }
      if (b.dataset.v) { sel.value = b.dataset.v; draw(); return; }
      if (b.dataset.t) { const cur = bd.value.trim(); if (!cur || cur === last) bd.value = b.dataset.t; else if (cur.indexOf(last) === 0 && last) bd.value = b.dataset.t + cur.slice(last.length); else if (cur.indexOf(b.dataset.t) < 0) bd.value = b.dataset.t + '\n' + cur; last = b.dataset.t; ti.value = ''; [...box.querySelectorAll('.u8-cs button')].forEach((x) => x.classList.toggle('on', x === b)); }
    });
    bd.placeholder = '예: 처음이라 걱정돼요';
    try { const bl = bd.closest('label'); if (bl) [...bl.childNodes].forEach((x) => { if (x.nodeType === 3 && /내용/.test(x.textContent)) x.textContent = ''; }); } catch (e) {}
  }
  // 문의를 저장할 때 고른 수업 번호도 같이 남겨요 (관리자 화면에서 담당 강사를 바로 찾아요)
  const wrapSave = (n) => { const F0 = App.FORM && App.FORM.newComplaint; if (F0 && !F0.u8) { const w = function (data) { const f = document.getElementById('cpForm'), pid = f && f.dataset.pid, arr = (window.db && db().complaints) || null; let op = null;
      if (pid && arr) { const pg = find('liteProgs', pid) || {}; op = arr.push; arr.push = function (x) { try { if (x && typeof x === 'object') Object.assign(x, { progId: pid, progName: (f.dataset.prog || pg.name || '').slice(0, 60) }); } catch (e) {} return op.apply(this, arguments); }; }
      try { return F0.apply(this, arguments); } finally { if (op) arr.push = op; try { localStorage.removeItem('ah_last_prog'); } catch (e) {} } }; w.u8 = 1; App.FORM.newComplaint = w; } else if (!F0 && n < 20) setTimeout(() => wrapSave(n + 1), 300); };
  wrapSave(0);
  // 수업 신청 화면 아래 '문의하기'로 들어오면 커뮤니티 문의 창을 바로 열어요
  const askDeep = () => { if (!/^#\/ask\?new=community/.test(location.hash)) return; const go = (k) => { if (!(window.App && App.me && App.ACT && App.ACT.newAsk)) return k < 30 && setTimeout(() => go(k + 1), 300); try { history.replaceState(null, '', location.pathname + location.search + '#/ask'); } catch (e) {} App.ACT.newAsk({ dataset: { kind: 'community' } }); }; go(0); };
  askDeep(); window.addEventListener('hashchange', askDeep);
  const wrapAsk = (n) => { const _na = App.ACT && App.ACT.newAsk; if (_na && !_na.u8) { const w = function () { const r = _na.apply(this, arguments); setTimeout(cpEnhance, 250); setTimeout(cpEnhance, 600); return r; }; w.u8 = 1; App.ACT.newAsk = w; } else if (!_na && n < 20) setTimeout(() => wrapAsk(n + 1), 300); };
  wrapAsk(0);
  const cps = document.createElement('style');
  cps.textContent = `.u8-cp b{display:block;margin:6px 0 6px;font-size:15px}.u8-cp b small{color:#667085;font-weight:600;font-size:12.5px;margin-left:4px}
.u8-cc,.u8-cs{display:flex;flex-wrap:wrap;gap:6px;margin-bottom:8px}
.u8-cc button,.u8-cs button{padding:9px 13px;border-radius:999px;border:1.5px solid #cfe0f1;background:#fff;font:inherit;font-size:14.5px;font-weight:700;color:#344054;cursor:pointer}
.u8-cc button.on{background:#1677d2;border-color:#1677d2;color:#fff}.u8-ap1{display:flex;align-items:center;flex-wrap:wrap;gap:6px;margin:0 0 8px;padding:10px 12px;border-radius:12px;background:#f6f8fb;border:1px solid #e3e8ef;font-size:15px}.u8-ap1 select,.u8-allp{min-height:44px;border-radius:12px;border:1.5px solid #cfe0f1;background:#fff;font:inherit;font-size:15px;padding:0 10px}.u8-ap1 select{margin-left:auto}.u8-allp{width:100%;margin:2px 0 10px}
.u8-cp-pg{display:flex;flex-wrap:wrap;gap:6px;margin-bottom:8px}.u8-cp-pg button{display:flex;flex-direction:column;align-items:flex-start;padding:9px 13px;border-radius:14px;border:1.5px solid #cfe0f1;background:#fff;font:inherit;font-size:15px;font-weight:800;color:#344054;cursor:pointer;text-align:left}.u8-cp-pg button small{font-size:12px;font-weight:700;color:#667085;margin-top:1px}.u8-cp-pg button.on{background:#1677d2;border-color:#1677d2;color:#fff}.u8-cp-pg button.on small{color:#dbeafe}.u8-cp-pg button.u8-etc{font-weight:700}.u8-cs button.on{background:#eaf3fd;border-color:#1677d2;color:#0b5cad}`;
  document.head.appendChild(cps);

  // 아래 '승인' 탭이나 메뉴로 회원 화면에 들어오면 예전 검색어를 지우고 승인 대기부터 보여 줘요
  document.addEventListener('click', (e) => {
    const a = e.target.closest && e.target.closest('a[href="#/admin/members"]'); if (!a || !window.AdminKit || !AdminKit.setF) return;
    const pend = L('users').some((u) => pendOf(u));
    AdminKit.setF('memQ', ''); AdminKit.setF('memApt', 'all'); AdminKit.setF('memRole', 'all'); AdminKit.setF('memStatus', pend ? 'pending' : 'all');
  }, true);
  // 휴대폰 알림이나 문자 링크로 들어오면(?n=알림번호, ?m=문의번호) 그 일을 바로 열어요
  window.U8Deep = function (qs) {
    const q = qs || new URLSearchParams(location.search), nid = q.get('n'), mid = q.get('m'), aid = q.get('a');
    if (aid && !nid && !mid) { // 가입 승인 요청 링크: 회원 목록에서 그 분만 보이게
      try { if (!qs) history.replaceState(null, '', location.pathname + (location.hash || '')); } catch (e) {}
      let n0 = 0; const go = async () => { n0++; const m0 = me(); if (!(m0 && m0.id && window.db && window.AdminKit && AdminKit.setF)) return n0 < 40 && setTimeout(go, 500); if (!amAdmin()) return;
        let u = find('users', aid); if (!u && window.AH && AH.pull) { try { await AH.pull(['users']); } catch (e) {} u = find('users', aid); } if (!u) return;
        AdminKit.setF('memQ', u.name || ''); AdminKit.setF('memApt', 'all'); AdminKit.setF('memRole', 'all'); AdminKit.setF('memStatus', 'all'); try { localStorage.setItem('ah_who', 'all'); } catch (e) {}
        location.hash = '#/admin/members'; try { App.render(); } catch (e) {} };
      return go();
    }
    if (!nid && !mid) return;
    try { if (!qs) history.replaceState(null, '', location.pathname + (location.hash || '')); } catch (e) {}
    let tries = 0, pulled = false;
    const run = async () => {
      tries++;
      const m0 = me(); if (!(m0 && m0.id && window.db && App.ACT)) return tries < 40 && setTimeout(run, 500);
      if (mid && !amAdmin()) return; // 관리자 화면 링크인데 관리자가 아니면 그냥 둬요
      if (mid && !find('complaints', mid)) { if (!pulled && window.AH && AH.pull) { pulled = true; try { await AH.pull(['complaints']); } catch (e) {} } if (!find('complaints', mid)) return tries < 40 && setTimeout(run, 600); }
      if (nid && !find('notifications', nid)) { if (!pulled && window.AH && AH.pull) { pulled = true; try { await AH.pull(['notifications']); } catch (e) {} } if (!find('notifications', nid)) return tries < 40 && setTimeout(run, 600); }
      if (mid) { const c = find('complaints', mid); if (c) { try { location.hash = '#/admin/complaints'; } catch (e) {} setTimeout(() => openReply(c), 300); } return; }
      setTimeout(() => App.ACT.u8Go({ dataset: { id: nid } }), 300);
    };
    run();
  };
  // 먼저 처리할 일 (todo1.js): 내 알림 중 아직 할 일이 남은 것(승인 필요·답장하기·대기 올리기). 같은 일은 하나로 묶어요
  window.U8Thr = (c) => { try { return thr(c); } catch (e) { return []; } };
  window.U8Todo = function () {
    if (!amAdmin()) return [];
    const m = me(), seen = new Map();
    L('notifications').filter((a) => a.userId === m.id && !a.passed).sort((x, y) => String(y.createdAt || '').localeCompare(String(x.createdAt || ''))).forEach((n) => {
      let k, tg; try { k = kind0(n); if (!['red', 'amber'].includes(k[0])) return; tg = target(n); } catch (e) { return; }
      if (!tg) return;
      const c = tg.reply || null, tu = tg.claim ? find('users', tg.claim) : tg.uid ? find('users', tg.uid) : null, p = tg.prog ? find('liteProgs', tg.prog) : null;
      const key = tg.claim ? 'c:' + tg.claim : c ? 'r:' + c.id : tg.uid ? 'u:' + tg.uid : tg.prog ? 'p:' + tg.prog : 'n:' + n.id;
      // 실제로 처리할 대상(문의·승인·대기·강사 수업 확인)이 있는 일인지. 대상이 없는 '확인 필요' 알림은 한 번 확인하면 목록에서 빠져요
      const real = !!(c || tg.claim || tg.prog || (tu && pendOf(tu)));
      if (!real && (n.opened || n.checked)) return;
      if (seen.has(key)) return;
      const pm = tu && ((tu.memberships || []).find((x) => x.status === 'pending') || {});
      const apt = (c && c.aptId) || (p && p.aptId) || (pm && pm.aptId) || (tu && tu.aptId) || '';
      let gd = ''; try { gd = guide(n); } catch (e) {}
      seen.set(key, { key, n, k, tg, gd, apt, c, u: tu, p, real });
    });
    return [...seen.values()];
  };
  window.U8Deep();
})();
