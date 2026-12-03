/* 관리자 메뉴 정리
   1) 회원 관련 메뉴 4개(가입 승인·회원, 사람 찾기, 회원 뽑기·연락처, 입주민·외부 회원)를 왼쪽 메뉴에서 "회원" 하나로 묶고,
      그 화면들 맨 위에 같은 탭 줄을 붙여서 옮겨 다니게 해요. 화면 주소와 기능은 그대로예요.
   2) "다른 메뉴" 묶음 이름을 알기 쉽게 바꾸고, 한 번도 안 쓴 메뉴는 접어 둬요(누르면 다시 보여요). */
(function () {
  if (!window.Admin || window.A10) return; window.A10 = true;
  const E = (v) => String(v ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const MEM = ['members', 'people', 'pick', 'outs'];
  const TABS = [['members', '승인·목록'], ['people', '사람 찾기'], ['pick', '연락처'], ['outs', '입주민·외부']];
  const L = (k) => (window.db && db()[k]) || [];
  const linkRe = (k) => new RegExp('<a href="#\\/admin\\/' + k + '"[^>]*>[\\s\\S]*?<\\/a>');
  const showAll = () => { try { return localStorage.getItem('a10_all') === '1'; } catch (e) { return false; } };
  // 한 번도 안 쓴 메뉴: 자료가 하나도 없으면 접어요
  const unused = () => {
    const u = [];
    if (!L('programs').length) u.push('programs');
    if (!L('facilities').length) u.push('facilities');
    if (!L('gxBookings').length && !L('facilityBookings').length) u.push('bookings');
    if (!L('plans').length && !L('passes').length) u.push('passes');
    if (!L('reviews').length) u.push('reviews');
    if (!L('ptRequests').length && !L('users').some((x) => x.role === 'trainer')) u.push('pt');
    if (!L('votes').length) u.push('votes');
    if (!L('surveys').length) u.push('surveys');
    return u;
  };

  function tabs(t) {
    const pend = L('users').filter((u) => u.status === 'pending' || (u.memberships || []).some((m) => m.status === 'pending')).length;
    return `<div class="a10-tabs" role="tablist">${TABS.map(([k, n]) => `<a role="tab" href="#/admin/${k}" class="${t === k ? 'on' : ''}">${E(n)}${k === 'members' && pend ? ` <i>${pend}</i>` : ''}</a>`).join('')}</div>`;
  }

  const R0 = Admin.render.bind(Admin);
  Admin.render = function (t) {
    let h = R0(t);
    try {
      // 왼쪽 메뉴: 회원 메뉴 하나로
      const m = h.match(linkRe('members'));
      if (m) {
        let one = m[0].replace(/가입 승인·회원/, '회원');
        if (MEM.includes(t)) one = one.replace(/class="([^"]*)"/, (x, c) => `class="${c.includes('on') ? c : (c + ' on').trim()}"`);
        h = h.replace(m[0], one);
        ['people', 'pick', 'outs'].forEach((k) => { h = h.replace(linkRe(k), ''); });
      }
      // 아래 탭: "승인" → "회원"
      h = h.replace(/(<nav class="a-tab">[\s\S]*?href="#\/admin\/members"[\s\S]*?<span>)승인(<\/span>)/, '$1회원$2');
      // 묶음 이름
      h = h.replace('<div class="nav-g">입주민 소식</div>', '<div class="nav-g">소식·소통</div>').replace('<div class="nav-g">수업·시설</div>', '<div class="nav-g">프로그램·예약</div>');
      // 안 쓴 메뉴 접기
      if (!showAll()) {
        const u = unused(); let n = 0;
        u.forEach((k) => { if (k === t) return; const r = linkRe(k); if (r.test(h)) { h = h.replace(r, ''); n++; } });
        if (n && h.includes('<div class="nav-g">운영·설정</div>')) h = h.replace('<div class="nav-g">운영·설정</div>', `<button type="button" class="a10-more" data-act="a10All">아직 안 쓴 메뉴 ${n}개 보기</button><div class="nav-g">운영·설정</div>`);
      } else if (h.includes('<div class="nav-g">운영·설정</div>')) {
        h = h.replace('<div class="nav-g">운영·설정</div>', '<button type="button" class="a10-more" data-act="a10All">안 쓴 메뉴 다시 접기</button><div class="nav-g">운영·설정</div>');
      }
      // 회원 화면들 위에 탭 줄
      if (MEM.includes(t)) {
        const i = h.indexOf('<div class="a-content">');
        if (i >= 0) { const j = i + '<div class="a-content">'.length; const k = h.indexOf('<h1', j); const at = k >= 0 && k - j < 4000 ? k : j; h = h.slice(0, at) + tabs(t) + h.slice(at); }
      }
    } catch (e) { console.error(e); }
    return h;
  };
  App.ACT.a10All = function () { try { localStorage.setItem('a10_all', showAll() ? '0' : '1'); } catch (e) {} App.render(); };

  const st = document.createElement('style');
  st.textContent = `.a10-tabs{display:flex;gap:6px;overflow-x:auto;scrollbar-width:none;margin:0 0 14px;padding:4px;border-radius:14px;background:#eef3f8}.a10-tabs::-webkit-scrollbar{display:none}
.a10-tabs a{flex:1 1 0;min-width:max-content;text-align:center;padding:10px 8px;border-radius:11px;color:#3d5168;font-weight:800;font-size:14px;text-decoration:none;white-space:nowrap}
.a10-tabs a.on{background:#fff;color:#0b5cad;box-shadow:0 2px 6px rgba(15,29,51,.08)}
.a10-tabs a i{font-style:normal;display:inline-block;min-width:18px;padding:0 6px;margin-left:4px;border-radius:999px;background:#ef4444;color:#fff;font-size:12px;line-height:18px}
.a10-more{display:block;width:calc(100% - 16px);margin:6px 8px;padding:8px 10px;border-radius:10px;border:1px dashed #c9d6e3;background:transparent;color:#5b6b80;font:inherit;font-size:13px;font-weight:700;text-align:left;cursor:pointer}`;
  document.head.appendChild(st);
})();
