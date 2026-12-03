/* 관리자 메뉴 정리
   1) 회원 관련 메뉴 4개(가입 승인·회원, 사람 찾기, 회원 뽑기·연락처, 입주민·외부 회원)를 왼쪽 메뉴에서 "회원" 하나로 묶고,
      그 화면들 맨 위에 같은 탭 줄을 붙여서 옮겨 다니게 해요. 화면 주소와 기능은 그대로예요.
   2) "다른 메뉴" 묶음 이름을 알기 쉽게 바꿔요. */
(function () {
  if (!window.Admin || window.A10) return; window.A10 = true;
  const E = (v) => String(v ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  // 메뉴 묶음: [대표 화면, 왼쪽 메뉴 이름, [화면, 탭 이름]...]
  const GROUPS = [
    ['all', '한눈에', [['all', '전체 단지'], ['dashboard', '이 단지'], ['check', '오늘 챙길 일']]],
    ['members', '회원', [['members', '승인·목록'], ['people', '사람 찾기'], ['pick', '연락처'], ['outs', '입주민·외부']]],
    ['notices', '소식·소통', [['notices', '공지'], ['community', '게시판'], ['votes', '투표'], ['surveys', '설문']]],
    ['scan', '', [['scan', 'QR 찍기'], ['attendance', '입장 기록']]],
    ['pt', '개인 운동(PT)·강사', [['pt', 'PT·강사'], ['reviews', '트레이너 후기']]]];
  const groupOf = (t) => GROUPS.find((g) => g[2].some((x) => x[0] === t));
  const L = (k) => (window.db && db()[k]) || [];
  const linkRe = (k) => new RegExp('<a href="#\\/admin\\/' + k + '"[^>]*>[\\s\\S]*?<\\/a>');
  function badge(k) {
    if (k === 'members') return L('users').filter((u) => u.status === 'pending' || (u.memberships || []).some((m) => m.status === 'pending')).length;
    if (k === 'check') { try { return window.Admin4 && Admin4.urgent ? Admin4.urgent() : 0; } catch (e) { return 0; } }
    return 0;
  }
  function tabs(g, t) {
    return `<div class="a10-tabs" role="tablist">${g[2].map(([k, n]) => { const b = badge(k); return `<a role="tab" href="#/admin/${k}" class="${t === k ? 'on' : ''}">${E(n)}${b ? ` <i>${b}</i>` : ''}</a>`; }).join('')}</div>`;
  }
  const R0 = Admin.render.bind(Admin);
  Admin.render = function (t) {
    let h = R0(t);
    try {
      // 왼쪽 메뉴: 묶음마다 대표 하나만 남기고 이름 바꾸기
      GROUPS.forEach(([main0, label, list]) => {
        if (!label) return;
        const main = [main0, ...list.map((x) => x[0])].find((k) => linkRe(k).test(h)); if (!main) return;
        const m = h.match(linkRe(main));
        let one = m[0].replace(/<span>[^<]*<\/span>/, `<span>${label}</span>`);
        const on = list.some((x) => x[0] === t);
        one = one.replace(/class="([^"]*)"/, (x, c) => `class="${on ? (c.includes('on') ? c : (c + ' on').trim()) : c.replace(/\bon\b/, '').trim()}"`);
        if (main === 'all' && badge('check') && !/class="nb"/.test(one)) one = one.replace('</span>', `</span><i class="nb">${badge('check')}</i>`);
        h = h.replace(m[0], one);
        list.forEach(([k]) => { if (k !== main) h = h.replace(linkRe(k), ''); });
      });
      // 아래 탭: "승인" → "회원"
      h = h.replace(/(<nav class="a-tab">[\s\S]*?href="#\/admin\/members"[\s\S]*?<span>)승인(<\/span>)/, '$1회원$2');
      // 묶음 이름
      h = h.replace('<div class="nav-g">입주민 소식</div>', '<div class="nav-g">소식·소통</div>').replace('<div class="nav-g">수업·시설</div>', '<div class="nav-g">프로그램·예약</div>');
      // 왼쪽 맨 위 "전체 단지 한눈에"에도 오늘 챙길 일 숫자
      { const b = badge('check'); if (b) h = h.replace(/(<a class="a6-navall[^"]*" href="#\/admin\/all"><span>[^<]*<\/span>)/, `$1<i class="nb">${b}</i>`); }
      if (['all', 'dashboard', 'check'].includes(t)) h = h.replace(/<a class="a6-navall(?! on)/, '<a class="a6-navall on');
      // 묶인 화면들 위에 같은 탭 줄
      const g = groupOf(t);
      if (g) {
        const i = h.indexOf('<div class="a-content">');
        if (i >= 0) { const j = i + '<div class="a-content">'.length; const k = h.indexOf('<h1', j); const at = k >= 0 && k - j < 4000 ? k : j; h = h.slice(0, at) + tabs(g, t) + h.slice(at); }
      }
    } catch (e) { console.error(e); }
    return h;
  };

  const st = document.createElement('style');
  st.textContent = `.a10-tabs{display:flex;gap:6px;overflow-x:auto;scrollbar-width:none;margin:0 0 14px;padding:4px;border-radius:14px;background:#eef3f8}.a10-tabs::-webkit-scrollbar{display:none}
.a10-tabs a{flex:1 1 0;min-width:max-content;text-align:center;padding:10px 8px;border-radius:11px;color:#3d5168;font-weight:800;font-size:14px;text-decoration:none;white-space:nowrap}
.a10-tabs a.on{background:#fff;color:#0b5cad;box-shadow:0 2px 6px rgba(15,29,51,.08)}
.a10-tabs a i{font-style:normal;display:inline-block;min-width:18px;padding:0 6px;margin-left:4px;border-radius:999px;background:#ef4444;color:#fff;font-size:12px;line-height:18px}
.a10-more{display:block;width:calc(100% - 16px);margin:6px 8px;padding:8px 10px;border-radius:10px;border:1px dashed #c9d6e3;background:transparent;color:#5b6b80;font:inherit;font-size:13px;font-weight:700;text-align:left;cursor:pointer}`;
  document.head.appendChild(st);
})();
