/* 관리자 메뉴 정리
   1) 회원 관련 메뉴 4개(가입 승인·회원, 사람 찾기, 회원 뽑기·연락처, 입주민·외부 회원)를 왼쪽 메뉴에서 "회원" 하나로 묶고,
      그 화면들 맨 위에 같은 탭 줄을 붙여서 옮겨 다니게 해요. 화면 주소와 기능은 그대로예요.
   2) "다른 메뉴" 묶음 이름을 알기 쉽게 바꿔요. */
(function () {
  if (!window.Admin || window.A10) return; window.A10 = true;
  // 체험 프로그램 카드의 '시간 등록' 줄
  { const st = document.createElement('style'); st.textContent = '.lp-otgo{display:flex;align-items:center;justify-content:space-between;gap:10px;margin:10px 0 0;padding:13px 16px;border-radius:14px;background:#eef5fd;border:1.5px solid #b9d6f5;color:#175cd3;text-decoration:none}.lp-otgo span{display:grid;gap:2px}.lp-otgo b{font-size:16px;font-weight:800}.lp-otgo small{font-size:13px;color:#4b6b8f;font-weight:600}.lp-otgo i{font-style:normal;font-size:22px;font-weight:800}.rn-box{margin:10px 0;padding:12px 14px;border:1.5px solid #b9d6f5;border-radius:14px;background:#f5f9ff}.rn-box .check{margin:0 0 6px}.rn-chip{display:inline-block;margin-left:6px;padding:1px 7px;border-radius:999px;font-size:11.5px;font-weight:800;background:#f2f4f7;color:#475467;vertical-align:middle}.rn-chip.rn-y{background:#e8f5ec;color:#067647}.a7rn{display:block;margin:4px 0 10px;font-weight:700}.a7rn input{display:block;margin-top:6px;width:100%;max-width:280px;min-height:44px}.a7rn small{display:block;margin-top:4px;color:#667085;font-weight:500}.tp-edit{margin:12px 0;padding:12px 14px;border:1.5px solid #b9d6f5;border-radius:14px;background:#f5f9ff}.tp-list{display:grid;gap:6px;max-height:280px;overflow-y:auto;margin-top:8px}.tp-list .am{display:flex;gap:8px;align-items:flex-start;padding:8px 10px;border-radius:10px;background:#fff;border:1px solid #e4e7ec}.tp-list .am input{margin-top:3px}.tp-list small{display:block;color:#667085;font-size:12.5px;font-weight:500}'; document.head.appendChild(st); }
  const E = (v) => String(v ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  // 메뉴 묶음: [대표 화면, 왼쪽 메뉴 이름, [화면, 탭 이름]...]
  const GROUPS = [
    ['all', '한눈에', [['all', '전체 단지'], ['check', '오늘 챙길 일']]],
    ['members', '회원', [['members', '승인·목록'], ['people', '사람 찾기'], ['pick', '연락처'], ['outs', '입주민·외부']]],
    ['notices', '소식·소통', [['notices', '공지'], ['community', '게시판'], ['votes', '투표'], ['surveys', '설문']]],
    ['qr', '', [['qr', 'QR 보여주기'], ['attendance', '입장 기록']]],
    ['programs', '운동 수업·강사', [['programs', '수업'], ['pt', '강사'], ['ptbook', '🧘 PT 예약'], ['otbook', '🏋️ 무료 체험 관리'], ['ctbook', '📝 계약서'], ['reviews', '강사 후기']]]];
  const groupOf = (t) => GROUPS.find((g) => g[2].some((x) => x[0] === t));
  const L = (k) => (window.db && db()[k]) || [];
  const linkRe = (k) => new RegExp('<a href="#\\/admin\\/' + k + '"[^>]*>[\\s\\S]*?<\\/a>');
  function badge(k) {
    if (k === 'members') return L('users').filter((u) => u.status === 'pending' || (u.memberships || []).some((m) => m.status === 'pending')).length;
    if (k === 'check') { try { return window.Admin4 && Admin4.urgent ? Admin4.urgent() : 0; } catch (e) { return 0; } }
    return 0;
  }
  const allN = () => { try { return window.A6Todo ? A6Todo() : badge('check'); } catch (e) { return 0; } };
  function tabs(g, t) {
    return `<div class="a10-tabs" role="tablist">${g[2].map(([k, n]) => { const b = badge(k); return `<a role="tab" href="${k === 'ptbook' ? '/pt?apt=' + encodeURIComponent((() => { try { return localStorage.getItem('apthome_admin_apt') || ''; } catch (e) { return ''; } })()) : k === 'otbook' ? '/ot' : k === 'ctbook' ? '/contract' : '#/admin/' + k}" class="${t === k ? 'on' : ''}">${E(n)}${b ? ` <i>${b}</i>` : ''}</a>`; }).join('')}</div>`;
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
        if (main === 'all' && allN() && !/class="nb"/.test(one)) one = one.replace('</span>', `</span><i class="nb">${allN()}</i>`);
        h = h.replace(m[0], one);
        list.forEach(([k]) => { if (k !== main) h = h.replace(linkRe(k), ''); });
      });
      // 아래 탭: "승인" → "회원"
      h = h.replace(/(<nav class="a-tab">[\s\S]*?href="#\/admin\/members"[\s\S]*?<span>)승인(<\/span>)/, '$1회원$2');
      // 묶음 이름
      h = h.replace('<div class="nav-g">입주민 소식</div>', '<div class="nav-g">소식·소통</div>').replace('<div class="nav-g">수업·시설</div>', '<div class="nav-g">프로그램·예약</div>');
      // 왼쪽 맨 위 "전체 단지 한눈에"에도 오늘 챙길 일 숫자
      { const b = allN(); if (b) h = h.replace(/(<a class="a6-navall[^"]*" href="#\/admin\/all"><span>[^<]*<\/span>)/, `$1<i class="nb">${b}</i>`); }
      if (['all', 'dashboard', 'check'].includes(t)) h = h.replace(/<a class="a6-navall(?! on)/, '<a class="a6-navall on');
      // 묶인 화면들 위에 같은 탭 줄
      const g = groupOf(t);
      if (g) {
        const i = h.indexOf('<div class="a-content">');
        if (i >= 0) { const j = i + '<div class="a-content">'.length; const k = h.indexOf('<h1', j); const at = k >= 0 && k - j < 4000 ? k : j; h = h.slice(0, at) + tabs(g, t) + h.slice(at); }
      }
      if (t === 'lite') h = liteTidy(h);
    } catch (e) { console.error(e); }
    return h;
  };

  /* 프로그램 신청자 화면: 숫자는 한 줄, 거르기는 버튼 한 줄, 잘 안 쓰는 도구는 접어 두기 */
  function liteTidy(h) {
    const K = window.AdminKit; if (!K) return h;
    let sum = '';
    h = h.replace(/<div class="lp-kpi"><div><small>신청 가능<\/small><b>(\d+)<\/b><\/div><div><small>오늘 신청<\/small><b>(\d+)<\/b><\/div><div><small>전체 신청<\/small><b>(\d+)<\/b><\/div><\/div>/, (m, a, b, c) => { sum = `<p class="lp-sum">신청 받는 중 <b>${a}</b>개 · 오늘 신청 <b>${b}</b>명 · 전체 신청 <b>${c}</b>명</p>`; return ''; });
    let link = '';
    h = h.replace(/\s*<section class="a-card lp-link[^"]*">[\s\S]*?<\/section>/, (m) => { link = m.replace(/class="a-card lp-link[^"]*"/, 'class="a-card lp-link"').replace(/<button class="btn sm outline lp-fold-btn"[\s\S]*?<\/button>/, ''); return ''; });
    h = h.replace('<div class="cls-slot"></div>', '');
    const i = h.indexOf('<div class="toolbar">'), j = h.indexOf('<div class="lp-grid">', i);
    if (i < 0 || j < 0) return h;
    const tb = h.slice(i, j);
    const pick = (re) => { const m = tb.match(re); return m ? m[0] : ''; };
    const search = pick(/<div class="search">[\s\S]*?<\/div>/);
    const csv = pick(/<button class="btn sm outline" data-act="lCsvAll">[\s\S]*?<\/button>/);
    const prt = pick(/<button class="btn sm outline" data-act="a7Print">[\s\S]*?<\/button>/);
    const cpy = pick(/<button class="btn sm outline" data-act="a7CopyOpen">[\s\S]*?<\/button>/);
    const todoN = (tb.match(/할 일 있는 것\((\d+)\)/) || [])[1] || 0, hidN = (tb.match(/숨긴 것\((\d+)\)/) || [])[1] || 0;
    const show = K.F('lpShow', 'visible'), stv = K.F('lpSt', 'all');
    const cur = stv === 'closed' ? 'past' : stv === 'all' ? 'all' : stv;
    const chip = (v, txt) => `<button type="button" class="${cur === v ? 'on' : ''}" data-act="a10LpF" data-v="${v}">${txt}</button>`;
    const nt = `${sum}
      <div class="lp-add2"><button class="btn primary" data-act="lEdit">${icon('plus', 18)} 새로 만들기</button><button class="btn outline" data-act="a7CopyOpen">📅 지난 수업으로 새로 열기</button></div>
      <div class="lp-tb">${search}</div>
      <div class="lp-fch">${chip('all', '전체')}${chip('open', '모집 중')}${chip('todo', '할 일' + (+todoN ? ' ' + todoN : ''))}${chip('past', '지난 것')}</div>
      <details class="lp-tools"><summary>${icon('settings', 17)}<span><b>그 밖의 도구</b><small>강사별 화면, 출석 QR 인쇄, 신청 주소, 엑셀, 시간표</small></span>${icon('down', 18)}</summary>
        <div class="lp-tools-b"><div class="cls-slot"></div><div class="lp-tbtn">${csv}${prt}${cpy}<a class="btn sm outline" href="/class">${icon('qr', 16)} 출석 QR 인쇄</a><a class="btn sm outline" href="/class#plog">🔒 출석부 받기 기록</a>${window.isAdmin && isAdmin(App.me) ? '<button class="btn sm outline" data-act="errLogs">🐞 오류 기록</button>' : ''}<a class="btn sm outline" href="/class#links">🔗 단지·수업 링크 모음</a></div>${link}</div></details>
      `;
    return (h.slice(0, i) + nt + h.slice(j)).replace('프로그램이 없어요. 오른쪽 위 프로그램 추가로 만들어 주세요.', cur === 'all' ? '프로그램이 없어요. 위의 프로그램 추가로 만들어 주세요.' : '여기에 해당하는 프로그램이 없어요.');
  }
  /* 입장·출석 QR: 관리자는 QR을 보여 주고, 입주민이 휴대폰 카메라로 찍어요 */
  const QRG = () => window.qrcode ? Promise.resolve() : new Promise((ok, no) => { const sc = document.createElement('script'); sc.src = '/assets/qrgen.js'; sc.onload = ok; sc.onerror = no; document.head.appendChild(sc); });
  const qrSvg = (url) => { const q = qrcode(0, 'M'); q.addData(url); q.make(); return q.createSvgTag(10, 2).replace(/width="\d+px" height="\d+px"/, 'width="100%" height="100%"'); };
  const curApt = () => { const id = localStorage.getItem('apthome_admin_apt'); return id && window.byId && byId('apartments', id) ? id : ((App.me && App.me.aptId) || ((db().apartments || [])[0] || {}).id); };
  let QC = {};
  async function loadEntry(apt, renew) {
    const box = document.getElementById('a10qr'); if (!box) return;
    try { await QRG(); const j = await AH.fn('lite', { op: 'classQR', entry: apt, renew: !!renew }); if (!j || !j.code) throw new Error((j && j.error) || '만들지 못했어요');
      QC[apt] = j.code; box.innerHTML = qrSvg(location.origin + '/at/' + j.code);
    } catch (e) { box.innerHTML = `<p class="muted" style="padding:30px 10px;text-align:center">${E(e.message || 'QR을 불러오지 못했어요')}</p>`; }
  }
  function qrPage() {
    const apt = curApt(), a = (window.byId && byId('apartments', apt)) || {};
    setTimeout(() => { loadEntry(apt); if (window.AHGate) AHGate.mount(apt); }, 30);
    return K().shell('qr', '입장·출석 QR', `
      <section class="a10q">
        <div class="a10q-h"><b>커뮤니티센터 입장 QR</b><small>${E(a.name || '')}</small></div>
        <p class="a10q-s">출입구에 붙여 두면 입주민이 <b>휴대폰 카메라로 찍기만 하면</b> 입장·퇴장이 기록돼요. 관리자는 찍을 필요가 없어요.</p>
        <div class="a10q-img" id="a10qr"><p class="muted" style="padding:40px 0;text-align:center">QR을 불러오는 중…</p></div>
        <div class="a10q-b"><button class="btn primary" data-act="a10QrPrint">${icon('print', 18)} 인쇄하기</button><button class="btn outline" data-act="a10QrNew">새로 만들기</button></div>
      </section>
      <div id="a10gate"></div>
      <a class="a10q-go" href="/class?qr=1">${icon('clip', 20)}<span><b>수업 출석 QR</b><small>강사님 수업마다 QR 하나. 보여 주거나 인쇄하기</small></span>${icon('right', 18)}</a>
      <a class="a10q-old" href="#/scan">휴대폰 QR을 못 찍는 분은 내가 대신 찍기</a>`);
  }
  const K = () => window.AdminKit;
  if (window.Admin4 && Admin4.pages) Admin4.pages.qr = qrPage;
  App.ACT.a10QrNew = () => { const apt = curApt(); if (confirm('새 QR을 만들면 예전에 붙여 둔 QR은 더 이상 쓸 수 없어요. 새로 만들까요?')) loadEntry(apt, true); };
  App.ACT.a10QrPrint = () => {
    const apt = curApt(), a = (window.byId && byId('apartments', apt)) || {}, c = QC[apt]; if (!c) return toast('QR을 불러온 뒤 눌러 주세요');
    const w = window.open('', '_blank'); if (!w) return toast('팝업이 막혔어요. 다시 눌러 주세요');
    w.document.write('<p style="font:16px sans-serif;padding:24px">인쇄 화면을 준비하는 중…</p>');
    const go = () => AHQRPrint([{ kind: 'entry', apt: a.name || '', title: (a.name || '') + ' 커뮤니티센터', svg: qrSvg(location.origin + '/at/' + c) }], w);
    if (window.AHQRPrint) return go();
    const sc = document.createElement('script'); sc.src = '/assets/qrprint.js?v=5'; sc.onload = go; document.head.appendChild(sc);
  };
  App.ACT.a10LpF = (el) => {
    const K = window.AdminKit, v = el.dataset.v;
    const m = { all: ['all', 'all'], open: ['visible', 'open'], todo: ['visible', 'todo'], past: ['all', 'closed'] }[v] || ['all', 'all'];
    K.setF('lpShow', m[0]); K.setF('lpSt', m[1]); App.refresh();
  };

  const st = document.createElement('style');
  st.textContent = `.a10-tabs{display:flex;gap:6px;overflow-x:auto;scrollbar-width:none;margin:0 0 14px;padding:4px;border-radius:14px;background:#eef3f8}.a10-tabs::-webkit-scrollbar{display:none}
.a10-tabs a{flex:1 1 0;min-width:max-content;text-align:center;padding:10px 8px;border-radius:11px;color:#3d5168;font-weight:800;font-size:14px;text-decoration:none;white-space:nowrap}
.a10-tabs a.on{background:#fff;color:#0b5cad;box-shadow:0 2px 6px rgba(15,29,51,.08)}
.a10-tabs a i{font-style:normal;display:inline-block;min-width:18px;padding:0 6px;margin-left:4px;border-radius:999px;background:#ef4444;color:#fff;font-size:12px;line-height:18px}
.lp-sum{margin:0 0 10px;font-size:15px;color:#4b5b70}.lp-sum b{color:#0f1d33;font-size:16.5px}
.lp-addbig{width:100%;min-height:52px!important;font-size:16.5px!important;margin:0 0 10px;display:flex;align-items:center;justify-content:center;gap:6px}
.lp-tb .search{width:100%;margin:0 0 8px}.lp-tb .search input{width:100%}
.lp-fch{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:6px;margin:0 0 10px}
.lp-fch button{height:42px;border-radius:11px;border:1.5px solid #c9d9ea;background:#fff;font:inherit;font-size:14px;font-weight:800;color:#3d5168;white-space:nowrap;padding:0 2px;cursor:pointer}
.lp-fch button.on{background:#1677d2;border-color:#1677d2;color:#fff}
.lp-tools{margin:0 0 14px;border:1px solid #dbe6f1;border-radius:14px;background:#fff}
.lp-tools>summary{list-style:none;display:flex;align-items:center;gap:10px;padding:12px 14px;cursor:pointer;color:#3d5168}
.lp-tools>summary::-webkit-details-marker{display:none}
.lp-tools>summary span{flex:1;min-width:0;display:flex;flex-direction:column}
.lp-tools>summary b{font-size:15px;color:#0f1d33}.lp-tools>summary small{font-size:12.5px;color:#7a8594;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.lp-tools[open]>summary svg:last-child{transform:rotate(180deg)}
.lp-tools-b{padding:0 12px 12px;display:flex;flex-direction:column;gap:10px}
.lp-tbtn{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:6px}
.lp-tbtn .btn{width:100%;font-size:13.5px!important;padding:0 4px!important;white-space:nowrap}
.lp-tools .lp-link{margin:0;box-shadow:none}
.lp-tools .cls-slot .cls-cta{margin:0}
.a10q{background:#fff;border:1px solid #dbe6f1;border-radius:18px;padding:16px;margin:0 0 14px;text-align:center}
.a10q-h{display:flex;flex-direction:column;gap:2px}.a10q-h b{font-size:19px}.a10q-h small{color:#4b5b70;font-size:14px}
.a10q-s{margin:8px 0 6px;font-size:14.5px;color:#4b5b70;word-break:keep-all;line-height:1.55}
.a10q-img{width:min(72vw,300px);margin:6px auto 10px}
.a10q-b{display:grid;grid-template-columns:2fr 1fr;gap:8px}.a10q-b .btn{min-height:50px!important;font-size:16px!important}
.a10q-go{display:flex;align-items:center;gap:12px;padding:16px;border-radius:16px;background:#fff;border:1.5px solid #bfe0f6;color:#10263a;text-decoration:none;margin:0 0 12px}
.a10q-go span{flex:1;display:flex;flex-direction:column}.a10q-go b{font-size:17px}.a10q-go small{color:#4b5b70;font-size:13.5px}
.a10q-old{display:block;text-align:center;color:#7a8594;font-size:13.5px;text-decoration:underline;padding:6px}
.a10-more{display:block;width:calc(100% - 16px);margin:6px 8px;padding:8px 10px;border-radius:10px;border:1px dashed #c9d6e3;background:transparent;color:#5b6b80;font:inherit;font-size:13px;font-weight:700;text-align:left;cursor:pointer}`;
  document.head.appendChild(st);
})();
