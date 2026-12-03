/* 같은 사람(이름·휴대폰·단지·동호수가 모두 같음)의 계정이 둘 이상이면, 로그인할 때 하나만 고르게 해서 깔끔하게 정리해요 */
(function () {
  'use strict';
  if (window.AHDup) return; window.AHDup = true;
  const E = (v) => String(v == null ? '' : v).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  let busy = false, tries = 0, data = null, pick = '';
  const ymd = (s) => { const d = new Date(s); return isNaN(d) ? '' : `${d.getFullYear()}.${d.getMonth() + 1}.${d.getDate()}`; };
  function step1() {
    const L = data.list;
    openModal('계정이 ' + L.length + '개 있어요', `<div class="dp">
      <p class="dp-lead"><b>${E(data.name)}</b>님 이름으로 아파트홈 계정이 ${L.length}개 있어요.<br>앞으로는 <b>계정 1개로만</b> 쓸 수 있어요. 어떤 계정으로 쓰시겠어요?</p>
      <div class="dp-list">${L.map((x) => `<label class="dp-i ${x.id === pick ? 'on' : ''}"><input type="radio" name="dpk" value="${E(x.id)}" ${x.id === pick ? 'checked' : ''}>
        <span class="dp-t"><b>${E((x.via || []).join('·') || '이메일')} 로그인</b>${x.cur ? '<i>지금 들어온 계정</i>' : ''}${x.id === data.recommend ? '<i class="r">추천</i>' : ''}
        <small>${E(x.email)}</small><small>${x.apt ? E(x.apt) + (x.dong ? ' ' + E(x.dong) + '동 ' + E(x.ho) + '호' : '') + ' · ' : ''}${x.status === 'approved' ? '승인됨' : '승인 대기'} · 신청·기록 ${x.records}건 · ${ymd(x.createdAt)} 가입</small></span></label>`).join('')}</div>
      <p class="dp-fine">기록이 많은 계정을 추천해요. 어느 쪽을 골라도 신청·출석 기록은 모두 남는 계정으로 옮겨져요.</p></div>`,
      { footer: '<button type="button" class="btn ghost" data-act="dpLater">나중에</button><button type="button" class="btn primary" data-act="dpNext">이 계정으로 쓸게요</button>' });
    document.querySelectorAll('.dp-i input').forEach((r) => r.onchange = () => { pick = r.value; document.querySelectorAll('.dp-i').forEach((l) => l.classList.toggle('on', l.querySelector('input').checked)); });
  }
  function step2() {
    const keep = data.list.find((x) => x.id === pick); const drop = data.list.filter((x) => x.id !== pick);
    openModal('다른 계정은 삭제돼요', `<div class="dp">
      <div class="dp-keep">✓ 남는 계정 <b>${E((keep.via || []).join('·') || '이메일')} 로그인</b><small>${E(keep.email)}</small></div>
      <div class="dp-drop">${drop.map((x) => `<div>✕ 삭제되는 계정 <b>${E((x.via || []).join('·') || '이메일')} 로그인</b><small>${E(x.email)}</small></div>`).join('')}</div>
      <ul class="dp-ul"><li>삭제되는 계정의 신청·출석·문의 기록은 <b>남는 계정으로 옮겨져요</b></li><li>삭제되는 계정으로 로그인해도 <b>남는 계정으로 들어와요</b></li><li>한 번 정리하면 되돌릴 수 없어요</li></ul>
      <p class="dp-q">동의하십니까?</p></div>`,
      { footer: '<button type="button" class="btn ghost" data-act="dpBack">다시 고르기</button><button type="button" class="btn primary" data-act="dpGo">동의하고 정리하기</button>' });
  }
  Object.assign(App.ACT, {
    dpNext() { if (!pick) return toast('계정을 하나 골라 주세요', 'err'); step2(); },
    dpBack() { step1(); },
    dpLater() { closeModal(); toast('다음에 들어오실 때 다시 여쭤볼게요'); },
    async dpGo(el) {
      if (el) { el.disabled = true; el.textContent = '정리하는 중…'; }
      try { await AH.acct('dupMerge', { keep: pick, agree: true }); }
      catch (e) { if (el) { el.disabled = false; el.textContent = '다시 누르기'; } return toast('정리하지 못했어요. 운영사(010-9465-0199)에 알려 주세요', 'err'); }
      closeModal(); toast('계정을 하나로 정리했어요');
      try { if (AH.pull) await AH.pull(['users']); } catch (e) {}
      setTimeout(() => location.reload(), 700);
    },
  });
  async function check() {
    if (busy) return; if (++tries > 40) return;
    try {
      const me = window.Session && Session.get && Session.get();
      if (!me || !AH.acct || (window.isAdmin && isAdmin(me))) return setTimeout(check, 3000);
      if (sessionStorage.getItem('ah_dup_' + me.id) || sessionStorage.getItem('apthome_preview')) return;
      if (document.querySelector('#modal.open') || document.querySelector('.auth-page')) return setTimeout(check, 3000);
      busy = true; sessionStorage.setItem('ah_dup_' + me.id, '1');
      const r = await AH.acct('dupCheck', {});
      if (r && Array.isArray(r.list) && r.list.length > 1) { data = r; pick = r.recommend || r.list[0].id; step1(); }
    } catch (e) { console.warn(e); }
  }
  const st = document.createElement('style');
  st.textContent = `.dp-lead{margin:0 0 14px;font-size:16px;line-height:1.6;word-break:keep-all}
.dp-list{display:flex;flex-direction:column;gap:10px}
.dp-i{display:flex;gap:12px;align-items:flex-start;padding:14px;border:1.5px solid #d3e3f2;border-radius:14px;cursor:pointer;background:#fff}
.dp-i.on{border-color:#1677d2;background:#eef6fe}
.dp-i input{width:22px;height:22px;margin-top:2px;flex:none}
.dp-t{display:flex;flex-direction:column;gap:3px;min-width:0}.dp-t b{font-size:16.5px}
.dp-t i{font-style:normal;display:inline-block;width:max-content;font-size:12px;font-weight:800;padding:2px 8px;border-radius:999px;background:#e4e7ec;color:#344054;margin-top:2px}.dp-t i.r{background:#dcfae6;color:#067647}
.dp-t small{color:#4b5b70;font-size:13.5px;word-break:break-all}
.dp-fine{margin:12px 0 0;font-size:13px;color:#667085;word-break:keep-all}
.dp-keep,.dp-drop>div{display:flex;flex-direction:column;gap:2px;padding:12px 14px;border-radius:12px;margin-bottom:8px;font-size:15px}
.dp-keep{background:#ecfdf3;border:1px solid #abefc6;color:#067647}.dp-drop>div{background:#fef3f2;border:1px solid #fecdca;color:#b42318}
.dp-keep small,.dp-drop small{color:#475467;word-break:break-all}
.dp-ul{margin:10px 0 0;padding-left:20px;font-size:14.5px;line-height:1.7;word-break:keep-all}
.dp-q{margin:14px 0 0;font-size:18px;font-weight:800;text-align:center}`;
  document.head.appendChild(st);
  setTimeout(check, 4000);
})();
