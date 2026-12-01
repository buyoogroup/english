/* 알림을 누르면 그 일을 처리하는 곳으로 바로 가요.
   문의 알림은 알림 창에서 바로 답장을 보낼 수 있어요. */
(function () {
  if (window.U8Noti || !window.App) return; window.U8Noti = true;

  const st = document.createElement('style');
  st.textContent = `
button.u7-n{width:100%;text-align:left;font:inherit;color:inherit;cursor:pointer;background:#fff}
.u7-n .go{display:block;margin-top:4px;font-size:13px;font-weight:800;color:#1677d2}
.u7-n.amber .go{color:#b54708}.u7-n.red .go{color:#b42318}
.u8-q{background:#f6f9fc;border:1px solid #dbe6f1;border-radius:16px;padding:14px 16px;margin:0 0 12px}
.u8-who{display:flex;align-items:baseline;flex-wrap:wrap;gap:4px 8px;margin-bottom:8px}
.u8-who b{font-size:17px}.u8-who small{color:#5b6475;font-size:13.5px}
.u8-cat{display:inline-block;padding:3px 10px;border-radius:999px;background:#fff3e0;color:#b54708;font-size:12.5px;font-weight:800;margin-bottom:6px}
.u8-q h3{margin:2px 0 6px;font-size:17px;line-height:1.4;word-break:keep-all}
.u8-q p{margin:0;color:#344054;font-size:15px;white-space:pre-wrap;word-break:keep-all}
.u8-prev{border-left:4px solid #17b26a;background:#ecfdf3;border-radius:12px;padding:10px 12px;margin:0 0 12px}
.u8-prev b{display:block;font-size:13.5px;color:#067647;margin-bottom:2px}
.u8-prev p{margin:0;white-space:pre-wrap;font-size:15px}.u8-prev small{display:block;color:#5b6475;font-size:12.5px;margin-top:4px}
.u8-quick{display:flex;flex-wrap:wrap;gap:6px;margin:0 0 8px}
.u8-quick button{padding:7px 11px;border-radius:999px;border:1.5px solid #cfe0f1;background:#fff;font:inherit;font-size:13.5px;font-weight:700;color:#175cd3;cursor:pointer}
#u8F textarea{width:100%;min-height:110px;padding:12px 14px;border:1.5px solid #cfd8e3;border-radius:14px;font:inherit;font-size:16px;line-height:1.5;resize:vertical;box-sizing:border-box}
#u8F textarea:focus{outline:0;border-color:#1677d2;box-shadow:0 0 0 3px rgba(22,119,210,.15)}
.u8-done{display:flex;align-items:center;gap:8px;margin-top:10px;font-size:14.5px;font-weight:700;color:#344054}
.u8-done input{width:20px;height:20px}
`;
  document.head.appendChild(st);

  const E = (v) => (window.esc ? esc(v) : String(v == null ? '' : v).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c])));
  const me = () => (window.Session && Session.get && Session.get()) || App.me || {};
  const amAdmin = () => { const m = me(); return !!m && (m.role === 'admin' || m.role === 'staff' || (window.isAdmin && isAdmin(m)) || (m.memberships || []).some((x) => x.role === 'staff' && x.status === 'approved')); };
  const L = (c) => (window.db && db()[c]) || [];
  const find = (c, id) => L(c).find((x) => x.id === id);
  const ago = (s) => { const d = (Date.now() - Date.parse(s || 0)) / 6e4; if (!(d >= 0)) return ''; if (d < 1) return '방금'; if (d < 60) return Math.floor(d) + '분 전'; if (d < 1440) return Math.floor(d / 60) + '시간 전'; if (d < 10080) return Math.floor(d / 1440) + '일 전'; const k = new Date(Date.parse(s) + 9 * 36e5); return (k.getUTCMonth() + 1) + '월 ' + k.getUTCDate() + '일'; };
  const when = (s) => { const k = new Date(Date.parse(s || 0) + 9 * 36e5); if (isNaN(k)) return ''; return (k.getUTCMonth() + 1) + '월 ' + k.getUTCDate() + '일 ' + String(k.getUTCHours()).padStart(2, '0') + ':' + String(k.getUTCMinutes()).padStart(2, '0'); };
  const nk = (v) => String(v || '').replace(/\s/g, '');

  // 이 알림이 가리키는 문의 찾기 (보낸 사람과 제목이 같은 문의 중 시각이 가장 가까운 것)
  function cOf(n) {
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
  // 어디로 갈지
  function target(n) {
    const t = String(n.text || '');
    if (amAdmin()) {
      const c = cOf(n); if (c) return { reply: c };
      if (n.link === 'admin/complaints') return { hash: 'admin/complaints', go: '문의 화면 열기' };
      if (n.link === 'admin/members' || /새 입주민 가입|새 가입 승인 요청|가입 요청|승인 요청/.test(t)) { const u = userOf(n); return { hash: 'admin/members', name: u ? u.name : '', go: u && pendOf(u) ? '승인하러 가기' : '회원 보기' }; }
      if (/^새 주문|주문 /.test(t)) return { hash: 'admin/orders', go: '주문 보기' };
    }
    if (n.link) return { hash: n.link, go: '열기' };
    if (/^문의 '|^민원 '|답변이 달렸어요/.test(t)) return { hash: 'ask', go: '내 문의 보기' };
    if (/^새 공지/.test(t)) return { hash: 'home', go: '공지 보기' };
    if (/^주문 /.test(t)) return { hash: 'me', go: '내 정보 보기' };
    if (/승인됐어요|승인되었|계정/.test(t)) return { hash: 'home', go: '홈으로' };
    return null;
  }
  function kind(n) {
    if (amAdmin()) {
      const c = cOf(n);
      if (c) return c.reply ? ['green', '답변 완료'] : ['amber', '답장하기'];
      if (n.link === 'admin/members') { const u = userOf(n); if (u) return pendOf(u) ? ['red', '승인 필요'] : ['done', '승인됨']; }
    }
    return window.U7Kind ? U7Kind(n) : ['gray', '알림'];
  }

  function notis(limit, dark) {
    const m = me();
    const list = L('notifications').filter((a) => a.userId === m.id).slice(0, limit);
    const unread = new Set(list.filter((a) => !a.read).map((a) => a.id));
    list.forEach((a) => { a.read = true; }); try { save(); } catch (e) {}
    const ks = list.map(kind), cnt = (c) => ks.filter((k) => k[0] === c).length;
    const sum = [cnt('red') ? `<span class="red">승인 필요 ${cnt('red')}건</span>` : '', cnt('amber') ? `<span class="amber">답장할 문의 ${cnt('amber')}건</span>` : '', unread.size ? `<span class="blue">새 알림 ${unread.size}개</span>` : ''].join('');
    const body = list.length ? `<div class="u7-nl">${sum ? `<div class="u7-sum">${sum}</div>` : ''}${list.map((a, i) => {
      const k = ks[i], tg = target(a), go = tg ? (tg.reply ? (tg.reply.reply ? '답변 보기·고치기 ›' : '바로 답장하기 ›') : (tg.go || '열기') + ' ›') : '';
      const inner = `<div class="t"><b>${E(a.text)}</b><small>${ago(a.createdAt)}</small>${go ? `<span class="go">${go}</span>` : ''}</div><span class="c">${k[1]}</span>`;
      return tg ? `<button type="button" class="u7-n ${k[0]} ${unread.has(a.id) ? 'new' : ''}" data-act="u8Go" data-id="${E(a.id)}">${inner}</button>`
        : `<div class="u7-n ${k[0]} ${unread.has(a.id) ? 'new' : ''}">${inner}</div>`;
    }).join('')}</div>` : '<p class="muted" style="text-align:center;padding:30px 0">새 알림이 없어요</p>';
    openModal('알림', body, dark ? {} : { sheet: true });
    try { App.refresh(); } catch (e) {}
  }

  const QUICK = [['확인, 처리할게요', '네, 확인했어요. 바로 처리해 드릴게요.'], ['시간 변경 완료', '네, 시간 변경해 드렸어요.'], ['취소 완료', '네, 취소 처리해 드렸어요.'], ['강사님께 전달', '담당 강사님께 전달했어요. 곧 연락드릴게요.'], ['확인 후 안내', '확인 후 다시 안내해 드릴게요.']];
  function openReply(c) {
    const u = find('users', c.userId) || {}, a = find('apartments', c.aptId) || {};
    const mem = (u.memberships || []).find((x) => x.aptId === c.aptId) || {};
    const dong = mem.dong || u.dong, ho = mem.ho || u.ho;
    const html = `<div class="u8-q"><div class="u8-who"><b>${E(u.name || '입주민')}</b><small>${[a.name, dong ? dong + '동 ' + (ho || '') + '호' : '', when(c.createdAt)].filter(Boolean).map(E).join(' · ')}</small></div>
      ${c.category ? `<span class="u8-cat">${E(c.category)}</span>` : ''}<h3>${E(c.title)}</h3>${c.body ? `<p>${E(c.body)}</p>` : ''}</div>
      ${c.reply ? `<div class="u8-prev"><b>이미 보낸 답변</b><p>${E(c.reply)}</p><small>${[c.repliedByName, c.repliedAt ? when(c.repliedAt) : '', c.status].filter(Boolean).map(E).join(' · ')}</small></div>` : ''}
      <form id="u8F" data-form="u8Reply"><input type="hidden" name="id" value="${E(c.id)}">
        <div class="u8-quick">${QUICK.map(([l, q]) => `<button type="button" data-act="u8Q" data-t="${E(q)}">${E(l)}</button>`).join('')}</div>
        <textarea name="reply" placeholder="답장을 적어 주세요. 누르면 위 문장이 들어가요" required>${E(c.reply || '')}</textarea>
        <label class="u8-done"><input type="checkbox" name="done" ${c.status === '처리중' ? '' : 'checked'}> 처리 끝(완료)으로 표시</label>
      </form>`;
    openModal('문의 답장', html, { sheet: true, footer: `<button type="button" class="btn ghost" data-act="u8All">문의 화면</button><button type="submit" class="btn primary" form="u8F">${c.reply ? '답변 고쳐 보내기' : '답장 보내기'}</button>` });
    setTimeout(() => { const ta = document.querySelector('#u8F textarea'); if (ta && !c.reply) ta.focus(); }, 250);
  }

  Object.assign(App.ACT, {
    u8Go(el) {
      const n = L('notifications').find((x) => x.id === el.dataset.id); if (!n) return;
      const tg = target(n); if (!tg) return;
      if (tg.reply) return openReply(tg.reply);
      try { closeModal(); } catch (e) {}
      if (tg.name && window.AdminKit && AdminKit.setF) { AdminKit.setF('memQ', tg.name); AdminKit.setF('memApt', 'all'); AdminKit.setF('memRole', 'all'); AdminKit.setF('memStatus', 'all'); }
      const h = '#/' + String(tg.hash).replace(/^#?\/?/, '');
      if (location.hash === h) App.render(); else location.hash = h;
      window.scrollTo(0, 0);
    },
    u8Q(el) {
      const ta = document.querySelector('#u8F textarea'); if (!ta) return;
      const v = ta.value.trim(); ta.value = v ? v + ' ' + el.dataset.t : el.dataset.t; ta.focus();
    },
    u8All() { try { closeModal(); } catch (e) {} if (location.hash === '#/admin/complaints') App.render(); else location.hash = '#/admin/complaints'; },
  });
  Object.assign(App.FORM, {
    u8Reply(f) {
      const c = find('complaints', f.id); if (!c) return toast('문의를 찾지 못했어요', 'err');
      const r = String(f.reply || '').trim(); if (!r) return toast('답장 내용을 적어 주세요', 'err');
      const m = me(), first = !c.reply;
      c.reply = r; c.status = f.done ? '완료' : '처리중'; c.repliedAt = new Date().toISOString(); c.repliedBy = m.id || ''; c.repliedByName = m.name || '';
      try { notify(c.userId, `문의 '${c.title}'에 답변이 달렸어요`, 'ask'); } catch (e) {}
      save(); closeModal();
      toast(first ? '답장을 보냈어요. 입주민에게 알림이 갔어요' : '답변을 고쳐 보냈어요');
      try { App.refresh(); } catch (e) {}
    },
  });

  window.U7Notis = notis;
  App.ACT.openNotis = function () { notis(40, false); };
})();
