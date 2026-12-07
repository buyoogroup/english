/* 총괄관리자용 "전체 단지 한눈에" 화면 + 관리 화면 전체를 크고 또렷하게 */
(function () {
  if (!window.Admin || !window.AdminKit || window.Admin6) return;
  const K = window.AdminKit, KEY = 'apthome_admin_apt';
  const N = App.ui;

  /* ---------- 스타일 ---------- */
  if (!document.getElementById('a6css')) {
    const st = document.createElement('style'); st.id = 'a6css';
    st.textContent = `
/* 관리 화면 전체: 글자 크게, 누르는 곳 넓게 */
.a-shell{font-size:16.5px}
.a-shell .a-side nav a{font-size:16.5px;min-height:48px;border-radius:12px}
.a-shell .a-side .nav-g{font-size:13.5px;font-weight:700;color:#4b6a85;letter-spacing:.02em}
.a-shell .a-title-row h1{font-size:28px;letter-spacing:-.03em}
.a-shell .a-help{font-size:16px;line-height:1.6}
.a-shell .a-table{font-size:15.5px}
.a-shell .a-table td,.a-shell .a-table th{padding-top:12px;padding-bottom:12px}
.a-shell .btn{min-height:44px;font-size:15.5px}
.a-shell .btn.sm{min-height:40px;font-size:15px}
.a-shell input,.a-shell select,.a-shell textarea{font-size:16px}
.a-shell .kpi small{font-size:14.5px}
/* 위 줄: 전체 단지 버튼 + 관리 중인 단지 */
.a6-topall{display:inline-flex;align-items:center;gap:6px;height:42px;padding:0 16px;border-radius:999px;border:1.5px solid #1677d2;color:#1677d2;background:#fff;font-weight:800;font-size:15.5px;white-space:nowrap;text-decoration:none}
.a6-topall.on{background:#1677d2;color:#fff}
.a-shell .a-apt-l{display:inline;font-size:14px;font-weight:700;color:#4b6a85;white-space:nowrap}
.a6-allnow{display:inline-flex;align-items:center;gap:8px;font-size:19px;font-weight:800;color:#0f1d33;white-space:nowrap}
.a6-navall{display:flex;align-items:center;gap:10px;margin:2px 0 10px;padding:12px 14px;border-radius:14px;background:#1677d2;color:#fff!important;font-weight:800;font-size:16.5px;text-decoration:none;box-shadow:0 6px 16px rgba(22,119,210,.25)}
.a6-navall.on{outline:3px solid rgba(22,119,210,.3)}
.a6-navall svg{flex:none}
/* 전체 단지 화면 */
.a6-sum{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:14px;margin-bottom:18px}
.a6-tile{background:#fff;border:1px solid #d5e4f2;border-radius:18px;padding:18px 20px}
.a6-tile small{display:block;font-size:15px;font-weight:600;color:#4b5b70}
.a6-tile b{display:block;margin-top:6px;font-size:32px;font-weight:800;color:#0f1d33;letter-spacing:-.02em}
.a6-tile b span{font-size:17px;font-weight:700;color:#4b5b70;margin-left:2px}
.a6-tile.warn{border-color:#f5b8b0;background:#fff6f4}.a6-tile.warn b{color:#d92d20}
.a6-todo{background:#fff;border:1.5px solid #f2c2a8;border-radius:18px;padding:18px 20px;margin-bottom:18px}
.a6-todo h3{margin:0 0 10px;font-size:19px;font-weight:800;color:#0f1d33;display:flex;align-items:center;gap:8px}
.a6-trow{display:flex;align-items:center;gap:12px;padding:12px 0;border-top:1px solid #eef2f6;flex-wrap:wrap}
.a6-trow:first-of-type{border-top:0}
.a6-trow .n{flex:1;min-width:180px;font-size:17px;font-weight:800;color:#0f1d33}
.a6-chip{display:inline-flex;align-items:center;gap:4px;padding:6px 12px;border-radius:999px;font-size:14.5px;font-weight:800;white-space:nowrap}
.a6-chip.red{background:#fee4e2;color:#b42318}.a6-chip.blue{background:#e0efff;color:#175cd3}.a6-chip.amber{background:#fef0c7;color:#93370d}.a6-chip.gray{background:#eef2f6;color:#475467}.a6-chip.green{background:#dcfae6;color:#067647}
.a6-go{display:inline-flex;align-items:center;gap:6px;height:44px;padding:0 18px;border-radius:12px;background:#1677d2;color:#fff;font-weight:800;font-size:15.5px;border:0;cursor:pointer;white-space:nowrap}
.a6-bar{display:flex;gap:10px;align-items:center;margin-bottom:14px;flex-wrap:wrap}
.a6-bar .q{flex:1;min-width:220px;position:relative}
.a6-bar .q input{width:100%;height:52px;border-radius:14px;border:1.5px solid #c9d9ea;background:#fff;padding:0 16px 0 46px;font-size:17px}
.a6-bar .q svg{position:absolute;left:16px;top:50%;transform:translateY(-50%);color:#667085}
.a6-seg{display:inline-flex;background:#e4eef8;border-radius:14px;padding:4px}
.a6-seg button{height:44px;padding:0 16px;border:0;border-radius:11px;background:transparent;font-size:15.5px;font-weight:800;color:#475467;cursor:pointer;white-space:nowrap}
.a6-seg button.on{background:#fff;color:#1677d2;box-shadow:0 2px 6px rgba(15,29,51,.08)}
.a6-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(340px,1fr));gap:16px}
.a6-card{background:#fff;border:1px solid #d5e4f2;border-radius:20px;padding:18px;display:flex;flex-direction:column;gap:14px}
.a6-card.cur{border:2px solid #1677d2;box-shadow:0 8px 22px rgba(22,119,210,.12)}
.a6-hd{display:flex;gap:14px;align-items:center}
.a6-hd img,.a6-hd .ph{width:64px;height:64px;border-radius:14px;object-fit:cover;flex:none;background:#e4eef8}
.a6-hd .t{min-width:0;flex:1}
.a6-hd .t b{display:block;font-size:19px;font-weight:800;color:#0f1d33;line-height:1.3;word-break:keep-all}
.a6-hd .t small{display:block;margin-top:3px;font-size:14.5px;color:#4b5b70}
.a6-cur{display:inline-block;margin-bottom:4px;font-size:13px;font-weight:800;color:#1677d2;background:#e0efff;border-radius:999px;padding:3px 9px}
.a6-st{display:grid;grid-template-columns:repeat(4,1fr);gap:8px}
.a6-st div,.a6-st button{background:#f5f8fb;border-radius:12px;padding:10px 6px;text-align:center;border:0;font:inherit;color:inherit;width:100%;cursor:pointer}
.a6-st button:active{transform:scale(.98)}
.a6-st button.red{background:#fff1ef}.a6-st button.red b{color:#d92d20}
.a6-cb{border:0;cursor:pointer;font-family:inherit}.a6-cb svg{margin-right:-4px;opacity:.75}.a6-cb:active{transform:scale(.97)}
.a6-nl{display:flex;flex-direction:column;gap:8px}.a6-nl button{display:flex;align-items:center;gap:12px;width:100%;min-height:64px;padding:12px 14px;border-radius:14px;border:1.5px solid #e4eaf1;background:#fff;text-align:left;font:inherit;cursor:pointer}.a6-nl button:active{background:#f5f8fb}.a6-nl .t{flex:1;min-width:0}.a6-nl b{display:block;font-size:17px;color:#0f1d33}.a6-nl small{display:block;font-size:14px;color:#4b5b70;margin-top:2px}.a6-nl .go{color:#1677d2;font-weight:800;font-size:15px;white-space:nowrap}
.a6-st small{display:block;font-size:13.5px;font-weight:600;color:#4b5b70;white-space:nowrap}
.a6-st b{display:block;margin-top:2px;font-size:21px;font-weight:800;color:#0f1d33}
.a6-st div.red{background:#fff1ef}.a6-st div.red b{color:#d92d20}
.a6-badges{display:flex;gap:6px;flex-wrap:wrap;min-height:0}
.a6-main{display:flex;align-items:center;justify-content:center;gap:8px;height:54px;border-radius:14px;background:#1677d2;color:#fff;font-size:17px;font-weight:800;border:0;cursor:pointer;width:100%}
.a6-sub{display:grid;grid-template-columns:repeat(3,1fr);gap:8px}
.a6-sub button{height:46px;border-radius:12px;border:1.5px solid #c9d9ea;background:#fff;font-size:15px;font-weight:700;color:#0f1d33;cursor:pointer;display:inline-flex;align-items:center;justify-content:center;gap:4px;white-space:nowrap}
.a6-sub button i{font-style:normal;background:#d92d20;color:#fff;border-radius:999px;font-size:12.5px;padding:1px 7px}
.a6-link{display:flex;align-items:center;gap:8px;font-size:14.5px;color:#4b5b70;border-top:1px dashed #d5e4f2;padding-top:12px}
.a6-pickbtn{display:inline-flex;align-items:center;gap:8px;height:44px;padding:0 6px 0 14px;border-radius:999px;border:1.5px solid #1677d2;background:#fff;color:#0f1d33;font-size:17px;font-weight:800;cursor:pointer;white-space:nowrap}
.a6-pickbtn:hover{background:#f0f7ff}
.a6-pickhint{display:inline-flex;align-items:center;gap:2px;height:32px;padding:0 10px;border-radius:999px;background:#1677d2;color:#fff;font-size:14px;font-weight:800}
.a6-plist{display:flex;flex-direction:column;gap:8px}
.a6-pq{height:50px;border-radius:12px;border:1.5px solid #c9d9ea;padding:0 14px;font-size:16px;margin-bottom:4px}
.a6-prow{display:flex;align-items:center;gap:12px;width:100%;padding:10px 12px;border-radius:14px;border:1.5px solid #e4eaf1;background:#fff;text-align:left;cursor:pointer;font:inherit}
.a6-prow:hover,.a6-prow:focus{border-color:#1677d2;background:#f5faff}
.a6-prow.cur{border-color:#1677d2}
.a6-prow img,.a6-prow .ph{width:52px;height:52px;border-radius:12px;object-fit:cover;flex:none;background:#e0efff}
.a6-prow .t{flex:1;min-width:0}
.a6-prow .t b{display:block;font-size:17px;color:#0f1d33;word-break:keep-all}
.a6-prow .t small{display:block;font-size:13.5px;color:#4b5b70}
.a6-prow .bd{display:flex;flex-wrap:wrap;gap:4px;margin-top:4px}
.a6-prow .go{flex:none;color:#1677d2}
.a6-pend summary{cursor:pointer;padding:12px 4px;font-size:15px;font-weight:800;color:#667085}
.a6-pend .a6-prow{opacity:.8;margin-top:8px}
@media(max-width:700px){.a6-pickbtn{font-size:15px;height:40px;padding:0 4px 0 10px}.a6-pickhint{font-size:13px;padding:0 8px}}
.a6-cur.end{color:#475467;background:#eef2f6}
.a6-card.ended{opacity:.8}
.a6-endbtn{align-self:flex-start;margin-top:-4px;padding:4px 0;font-size:13.5px;font-weight:700;color:#667085;text-decoration:underline;text-underline-offset:3px;background:none;border:0;cursor:pointer}
.a6-endtoggle{display:flex;align-items:center;justify-content:center;gap:6px;width:100%;margin:18px 0 14px;height:54px;border-radius:14px;border:1.5px dashed #c9d9ea;background:#fff;font-size:16px;font-weight:800;color:#344054;cursor:pointer}
.a6-prep{display:flex;flex-wrap:wrap;align-items:center;gap:6px;font-size:14px;color:#344054;background:#f5f8fb;border-radius:12px;padding:10px 12px}
.a6-prep b{font-size:14.5px;color:#0f1d33;margin-right:2px}
.a6-prep .ok{color:#067647;font-weight:700}.a6-prep .no{color:#b54708;font-weight:700}
.a6-prep button{margin-left:auto;padding:6px 10px;border-radius:9px;border:1.5px solid #1677d2;background:#fff;color:#1677d2;font-weight:800;font-size:13.5px;cursor:pointer}

.a6-link code{font-family:inherit;font-weight:800;color:#0f1d33;font-size:15px}
.a6-link button{margin-left:auto;height:36px;padding:0 12px;border-radius:10px;border:1.5px solid #c9d9ea;background:#fff;font-size:14px;font-weight:700;cursor:pointer;display:inline-flex;align-items:center;gap:4px}
.a6-p-dashboard>.kpis{display:none}
.a6-dash{background:#fff;border:1px solid #d5e4f2;border-radius:20px;padding:20px;margin-bottom:18px;display:flex;flex-direction:column;gap:16px}
.a6-dash .a6-hd img,.a6-dash .a6-hd .ph{width:76px;height:76px}
.a6-dash .a6-hd .t b{font-size:22px}
.a6-dash .a6-st b{font-size:26px}
.a6-quick{display:grid;grid-template-columns:repeat(4,1fr);gap:10px}
.a6-quick button,.a6-quick a{display:flex;flex-direction:column;align-items:center;justify-content:center;gap:6px;height:84px;border-radius:16px;border:1.5px solid #c9d9ea;background:#f7fbff;color:#0f1d33;font-size:16px;font-weight:800;text-decoration:none;cursor:pointer;position:relative}
.a6-quick svg{color:#1677d2}
.a6-quick i{position:absolute;top:8px;right:10px;font-style:normal;background:#d92d20;color:#fff;border-radius:999px;font-size:13px;padding:1px 8px}
.a6-back{display:inline-flex;align-items:center;gap:4px;font-size:15px;font-weight:700;color:#1677d2;text-decoration:none;margin-bottom:6px}
@media (max-width:900px){.a6-quick{grid-template-columns:repeat(2,1fr)}.a6-quick button,.a6-quick a{height:72px}}
.a6-empty{padding:40px;text-align:center;color:#667085;background:#fff;border-radius:18px;font-size:16px}
@media (max-width:900px){
 .a6-sum{grid-template-columns:repeat(2,minmax(0,1fr));gap:10px}
 .a6-tile{padding:14px 16px}.a6-tile b{font-size:27px}
 .a6-grid{grid-template-columns:1fr}
 .a6-topall{height:38px;padding:0 12px;font-size:14.5px}
 .a-shell .a-apt-l{display:none}
}
@media (max-width:420px){.a6-st b{font-size:19px}.a6-sub button{font-size:14px}}
`;
    document.head.appendChild(st);
  }

  /* ---------- 숫자 모으기 ---------- */
  const pad = (n) => String(n).padStart(2, '0');
  const dayKey = (d) => d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate());
  // 새 신청: 이 기기·이 로그인에서 눌러서 본 신청은 '새 신청'에서 빠져요
  const SEENK = () => 'a6_seen_' + ((App.me || {}).id || '');
  const seenSet = () => { try { return new Set(JSON.parse(localStorage.getItem(SEENK()) || '[]')); } catch (e) { return new Set(); } };
  const markSeen = (ids) => { try { const s = seenSet(); ids.forEach((i) => s.add(i)); localStorage.setItem(SEENK(), JSON.stringify([...s].slice(-500))); } catch (e) {} };
  const newOf = (aptId) => { const seen = seenSet(); let L = []; try { L = K.liteNew ? K.liteNew() : []; } catch (e) {} return L.filter((x) => !seen.has(x.id) && (x.aptId || (byId('liteProgs', x.progId) || {}).aptId) === aptId); };
  const cb = (cls, label, id, act, to) => `<button type="button" class="a6-chip ${cls} a6-cb" data-act="${act}" data-id="${esc(id)}"${to ? ` data-to="${to}"` : ''}>${label}${icon('right', 13)}</button>`;
  function stats() {
    const D = db(), now = Date.now(), d0 = new Date(), ym = d0.getFullYear() + '-' + pad(d0.getMonth() + 1), today = dayKey(d0);
    const S = {};
    (D.apartments || []).forEach((a) => { S[a.id] = { a, mem: 0, tr: 0, pend: 0, apps: 0, newApps: 0, wait: 0, open: 0, soon: 0, att: 0, q: 0 }; });
    (D.users || []).forEach((u) => {
      const s = S[u.aptId];
      if (s) {
        if (u.status === 'pending') s.pend++;
        else if (u.status === 'approved' && u.role === 'resident') s.mem++;
        else if (u.status === 'approved' && u.role === 'trainer') s.tr++;
      }
      (u.memberships || []).forEach((m) => { const t = S[m.aptId]; if (!t) return; if (m.status === 'pending') t.pend++; else if (m.status === 'approved' && m.role === 'trainer' && m.aptId !== u.aptId) t.tr++; });
    });
    const pa = {};
    (D.liteProgs || []).forEach((p) => {
      pa[p.id] = p.aptId; const s = S[p.aptId];
      if (!s || p.hidden || p.status === 'closed') return;
      const end = p.applyEnd ? new Date(p.applyEnd).getTime() : 0;
      if (end && end < now) return;
      s.open++; if (end && end - now < 3 * 864e5) s.soon++;
    });
    (D.liteApps || []).forEach((x) => {
      const s = S[x.aptId || pa[x.progId]]; if (!s || x.status === 'cancelled') return;
      if (String(x.appliedAt || x.createdAt || '').slice(0, 7) === ym) s.apps++;
      if (x.status === 'waiting') s.wait++;
    });
    try { const seen = seenSet(); (K.liteNew ? K.liteNew() : []).forEach((x) => { const s = S[x.aptId || pa[x.progId]]; if (s && !seen.has(x.id)) s.newApps++; }); } catch (e) {}
    (D.attendance || []).forEach((x) => { const s = S[x.aptId]; if (s && String(x.date || x.createdAt || '').slice(0, 10) === today) s.att++; });
    // 답장할 문의: 알림 화면과 같은 기준(답이 아직 없거나, 입주민이 이어서 보낸 것)
    const needQ = (c) => { try { if (window.U8Need) return !!window.U8Need(c); } catch (e) {} return !['완료', 'done', 'answered', 'closed'].includes(c.status); };
    (D.complaints || []).forEach((c) => { const s = S[c.aptId]; if (s && needQ(c)) s.q++; });
    return Object.values(S).map((s) => Object.assign(s, { todo: s.pend + s.newApps + s.q }));
  }

  /* ---------- 전체 단지 화면 ---------- */
  const shortUrl = (id) => { const sh = window.AH_SHORT && AH_SHORT[id]; return sh ? 'apt-home.co.kr/' + sh : 'apt-home.co.kr/#/a/' + id; };
  const cur = () => { const id = localStorage.getItem(KEY); return id && byId('apartments', id) ? id : (App.me.aptId || (db().apartments[0] || {}).id); };

  function badgesOf(s) {
    return [
      s.pend ? cb('red', `${icon('users', 14)} 승인 대기 ${s.pend}명`, s.a.id, 'a6Go', 'members') : '',
      s.newApps ? cb('blue', `새 신청 ${s.newApps}건`, s.a.id, 'a6New') : '',
      s.q ? cb('amber', `답할 문의 ${s.q}건`, s.a.id, 'a6Go', 'complaints') : '',
      s.soon ? cb('amber', `마감 임박 ${s.soon}개`, s.a.id, 'a6Go', 'lite') : '',
    ].join('');
  }
  function inner(s) {
    const a = s.a, id = esc(a.id), badges = badgesOf(s);
    return `${badges ? `<div class="a6-badges">${badges}</div>` : ''}
      <div class="a6-st">
        <button type="button" data-act="a6Go" data-id="${id}" data-to="members"><small>입주민</small><b>${s.mem}</b></button>
        <button type="button" data-act="a6Go" data-id="${id}" data-to="lite"><small>이번 달 신청</small><b>${s.apps}</b></button>
        <button type="button" data-act="a6Go" data-id="${id}" data-to="lite"><small>모집 중 수업</small><b>${s.open}</b></button>
        <button type="button" class="${s.pend ? 'red' : ''}" data-act="a6Go" data-id="${id}" data-to="members"><small>승인 대기</small><b>${s.pend}</b></button>
      </div>
      <button class="a6-main" data-act="a6Go" data-id="${id}" data-to="dashboard">${icon('building', 20)} 이 단지 관리하기 ${icon('right', 18)}</button>
      <div class="a6-sub">
        <button data-act="a6Go" data-id="${id}" data-to="lite">${icon('clip', 16)} 신청자</button>
        <button data-act="a6Go" data-id="${id}" data-to="members">${icon('users', 16)} 가입 승인${s.pend ? `<i>${s.pend}</i>` : ''}</button>
        <button data-act="a6Go" data-id="${id}" data-to="apartments">${icon('edit', 16)} 단지 정보</button>
      </div>
      ${window.Admin7 && Admin7.prep && !a.ended ? Admin7.prep(a) : ''}
      <div class="a6-link">${icon('link', 16)} 가입 주소 <code>${esc(shortUrl(a.id))}</code><button data-act="a6Copy" data-u="https://${esc(shortUrl(a.id))}">${icon('copy', 14)} 복사</button></div>
      <button class="a6-endbtn" data-act="a6End" data-id="${id}">${a.ended ? '다시 운영 중으로 바꾸기' : '운영 종료로 바꾸기'}</button>`;
  }
  const OPEN = new Set();
  function row(s, isCur) {
    const a = s.a, n = s.todo;
    const tag = a.ended ? '<span class="a6-rt end">운영 종료</span>' : n ? `<span class="a6-rt red">할 일 ${n}</span>` : `<span class="a6-rt ok">${icon('check', 14)}</span>`;
    return `<details class="a6-row ${n ? 'todo' : ''} ${isCur ? 'cur' : ''}" data-id="${esc(a.id)}" ${OPEN.has(a.id) ? 'open' : ''}>
      <summary>${a.image ? `<img src="${esc(a.image)}" alt="" loading="lazy">` : '<span class="ph"></span>'}
        <span class="nm"><b>${esc(a.name)}${isCur ? ' <em>관리 중</em>' : ''}</b><small>입주민 ${s.mem} · 이번 달 신청 ${s.apps} · 모집 중 ${s.open}</small></span>
        ${tag}<span class="cv">${icon('down', 18)}</span></summary>
      <div class="a6-rin">${inner(s)}</div></details>`;
  }
  function card(s, isCur) {
    const a = s.a;
    return `<div class="a6-card ${isCur ? 'cur' : ''} ${a.ended ? 'ended' : ''}">
      <div class="a6-hd">${a.image ? `<img src="${esc(a.image)}" alt="" loading="lazy">` : `<span class="ph"></span>`}
        <div class="t">${a.ended ? '<span class="a6-cur end">운영 종료</span>' : isCur ? '<span class="a6-cur">지금 관리 중</span>' : ''}<b>${esc(a.name)}</b><small>${a.households ? Number(a.households).toLocaleString() + '세대' : ''}${a.address ? ' · ' + esc(String(a.address).split(' ').slice(0, 3).join(' ')) : ''}</small></div></div>
      ${badgesOf(s) ? '' : `<div class="a6-badges"><span class="a6-chip green">${icon('check', 14)} 처리할 일 없음</span></div>`}
      ${inner(s)}
    </div>`;
  }
  document.addEventListener('toggle', (ev) => { const d = ev.target; if (!d || !d.classList || !d.classList.contains('a6-row')) return; if (d.open) OPEN.add(d.dataset.id); else OPEN.delete(d.dataset.id); }, true);

  function extraTodo() { try { return (window.Admin4 && Admin4.compute ? Admin4.compute('all') : []).filter((e) => e.lv === 1 && e.n && !['pend', 'ask'].includes(e.key)); } catch (e) { return []; } }
  // 아래 탭·왼쪽 메뉴의 "한눈에" 숫자도 이 화면의 "지금 확인할 일"과 똑같이
  window.A6Todo = function () { try { const L0 = stats().filter((s) => !s.a.ended); return L0.reduce((x, s) => x + s.todo, 0) + extraTodo().reduce((x, e) => x + e.n, 0); } catch (e) { return 0; } };
  const ord = (a) => (a.order === undefined || a.order === null || a.order === '' ? 999 : Number(a.order));
  function page() {
    const ALL = stats(), c = cur();
    const L = ALL.filter((s) => !s.a.ended), ENDED = ALL.filter((s) => s.a.ended).sort((x, y) => ord(x.a) - ord(y.a) || String(x.a.name).localeCompare(String(y.a.name), 'ko'));
    const showEnded = !!K.F('a6ended', false);
    const q = String(K.F('a6q', '') || '').trim().replace(/\s+/g, '');
    const only = K.F('a6only', false);
    const T = L.reduce((o, s) => { o.hh += Number(s.a.households) || 0; o.mem += s.mem; o.pend += s.pend; o.apps += s.apps; o.open += s.open; o.todo += s.todo; return o; }, { hh: 0, mem: 0, pend: 0, apps: 0, open: 0, todo: 0 });
    const todoL = L.filter((s) => s.todo > 0).sort((x, y) => y.todo - x.todo);
    let list = L.slice().sort((x, y) => ord(x.a) - ord(y.a) || String(x.a.name).localeCompare(String(y.a.name), 'ko'));
    if (q) list = list.filter((s) => String(s.a.name).replace(/\s+/g, '').includes(q) || String(s.a.address || '').replace(/\s+/g, '').includes(q));
    if (only) list = list.filter((s) => s.todo > 0);
    // 오늘 챙길 일 중 위 목록(승인 대기·답할 문의)과 겹치지 않는 것도 같은 목록에 넣어 한 숫자로 보여요
    const extra = extraTodo(), total = T.todo + extra.reduce((x, e) => x + e.n, 0);
    const maxMem = Math.max(1, ...L.map((s) => s.mem)), maxApp = Math.max(1, ...L.map((s) => s.apps));
    const allOpen = list.length && list.every((s) => OPEN.has(s.a.id));
    const todoRows = todoL.map((s) => `<div class="a6-trow"><span class="n">${esc(s.a.name)}<span class="cs">${s.pend ? cb('red', `승인 대기 ${s.pend}명`, s.a.id, 'a6Go', 'members') : ''}${s.newApps ? cb('blue', `새 신청 ${s.newApps}건`, s.a.id, 'a6New') : ''}${s.q ? cb('amber', `답할 문의 ${s.q}건`, s.a.id, 'a6Go', 'complaints') : ''}</span></span>
          <button class="a6-go" data-act="a6Go" data-id="${esc(s.a.id)}" data-to="${s.pend ? 'members' : s.q ? 'complaints' : 'lite'}"${!s.pend && !s.q && s.newApps ? ' data-new="1"' : ''}>확인하기 ${icon('right', 16)}</button></div>`).join('');
    const extraRows = extra.map((e) => `<div class="a6-trow"><span class="n">${esc(e.t)}<span class="cs"><span class="a6-chip amber">${esc(String(e.n))}건</span></span></span>
          ${e.act ? `<button class="a6-go" data-act="${esc(e.act)}">${esc(e.btn || '확인하기')} ${icon('right', 16)}</button>` : `<a class="a6-go" href="#/${esc(e.go || 'admin/check')}">${esc(e.btn || '확인하기')} ${icon('right', 16)}</a>`}</div>`).join('');
    const body = `
      <section class="a6s a6s-todo ${total ? '' : 'none'}">
        <h2 class="a6s-h">${total ? `${icon('alert', 20)} 지금 확인할 일 <em>${total}건</em>` : `${icon('check', 20)} 지금 확인할 일이 없어요`}</h2>
        ${total ? todoRows + extraRows : '<p class="a6s-none">새 가입, 새 신청, 답할 문의, 그 밖에 챙길 일이 모두 처리됐어요.</p>'}
      </section>
      <div class="a6-bn"></div>
      <section class="a6s">
        <div class="a6s-top"><h2 class="a6s-h">단지별로 보기 <em>${L.length}곳</em></h2><button type="button" class="a6-allbtn" data-act="a6All">${allOpen ? '모두 접기' : '모두 펼치기'}</button></div>
        <div class="a6-bar">
          <label class="q">${icon('search', 20)}<input type="search" placeholder="단지 이름으로 찾기" value="${esc(K.F('a6q', '') || '')}" data-input="aSearch" data-k="a6q" aria-label="단지 이름으로 찾기"></label>
          <div class="a6-seg"><button class="${only ? '' : 'on'}" data-act="a6Only" data-v="0">전체 ${L.length}</button><button class="${only ? 'on' : ''}" data-act="a6Only" data-v="1">할 일 있는 곳 ${todoL.length}</button></div>
        </div>
        <p class="a6-tip">단지 이름을 누르면 자세한 숫자와 관리 버튼이 펼쳐져요.</p>
        ${list.length ? `<div class="a6-list">${list.map((s) => row(s, s.a.id === c)).join('')}</div>` : `<div class="a6-empty">찾는 단지가 없어요</div>`}
        ${ENDED.length && !only ? `<button class="a6-endtoggle" data-act="a6Ended">${showEnded ? '지난 단지 접기' : `지난 단지(운영 종료) ${ENDED.length}곳 보기`} ${icon(showEnded ? 'up' : 'down', 18)}</button>
          ${showEnded ? `<div class="a6-list">${ENDED.map((s) => row(s, s.a.id === c)).join('')}</div>` : ''}` : ''}
      </section>
      <section class="a6s a6s-stat">
        <h2 class="a6s-h">${icon('chart', 20)} 전체 숫자</h2>
        <div class="a6-sum">
          <div class="a6-tile"><small>운영 단지</small><b>${L.length}<span>곳</span></b></div>
          <div class="a6-tile"><small>전체 세대</small><b>${T.hh.toLocaleString()}<span>세대</span></b></div>
          <div class="a6-tile"><small>가입 입주민</small><b>${T.mem.toLocaleString()}<span>명</span></b></div>
          <div class="a6-tile"><small>이번 달 신청</small><b>${T.apps.toLocaleString()}<span>건</span></b></div>
          <div class="a6-tile"><small>모집 중 수업</small><b>${T.open.toLocaleString()}<span>개</span></b></div>
          <div class="a6-tile ${T.pend ? 'warn' : ''}"><small>가입 승인 대기</small><b>${T.pend}<span>명</span></b></div>
        </div>
        <div class="a6-cmp"><div class="a6-cmph"><span>단지</span><span>가입 입주민</span><span>이번 달 신청</span></div>
          ${L.slice().sort((x, y) => y.mem - x.mem).map((s) => `<button type="button" class="a6-cr" data-act="a6Go" data-id="${esc(s.a.id)}" data-to="dashboard"><span class="cn">${esc(s.a.name)}</span>
            <span class="cb"><i style="width:${Math.round(s.mem / maxMem * 100)}%"></i><b>${s.mem}</b></span>
            <span class="cb ap"><i style="width:${Math.round(s.apps / maxApp * 100)}%"></i><b>${s.apps}</b></span></button>`).join('')}
        </div>
      </section>`;
    return K.shell('all', '전체 단지 한눈에', body);
  }

  function dash() {
    const id = cur(), s = stats().find((x) => x.a.id === id); if (!s) return '';
    const a = s.a;
    const chips = [s.pend ? cb('red', `승인 대기 ${s.pend}명`, a.id, 'a6Go', 'members') : '', s.newApps ? cb('blue', `새 신청 ${s.newApps}건`, a.id, 'a6New') : '', s.q ? cb('amber', `답할 문의 ${s.q}건`, a.id, 'a6Go', 'complaints') : '', s.soon ? cb('amber', `마감 임박 ${s.soon}개`, a.id, 'a6Go', 'lite') : ''].join('');
    return `<section class="a6-dash">
      <div class="a6-hd">${a.image ? `<img src="${esc(a.image)}" alt="">` : '<span class="ph"></span>'}<div class="t"><b>${a.households ? Number(a.households).toLocaleString() + '세대' : '단지 현황'}</b><small>${esc(a.address || '')}</small></div></div>
      <div class="a6-badges">${chips || `<span class="a6-chip green">${icon('check', 14)} 지금 처리할 일 없음</span>`}</div>
      <div class="a6-st"><div><small>입주민</small><b>${s.mem}</b></div><div><small>이번 달 신청</small><b>${s.apps}</b></div><div><small>모집 중 수업</small><b>${s.open}</b></div><div class="${s.pend ? 'red' : ''}"><small>승인 대기</small><b>${s.pend}</b></div></div>
      <div class="a6-quick">
        <a href="#/admin/lite">${icon('clip', 24)}프로그램 신청자${s.newApps ? `<i>${s.newApps}</i>` : ''}</a>
        <a href="#/admin/members">${icon('users', 24)}가입 승인${s.pend ? `<i>${s.pend}</i>` : ''}</a>
        <a href="#/admin/notices">${icon('megaphone', 24)}공지 쓰기</a>
        <button data-act="previewOpen">${icon('eye', 24)}입주민 화면 보기</button>
      </div>
      <div class="a6-link">${icon('link', 16)} 가입 주소 <code>${esc(shortUrl(a.id))}</code><button data-act="a6Copy" data-u="https://${esc(shortUrl(a.id))}">${icon('copy', 14)} 복사</button></div>
    </section>`;
  }

  /* ---------- 공통 틀 손보기 ---------- */
  function decorate(h, t) {
    const n = (db().apartments || []).filter((x) => !x.ended && !x.test).length;
    h = h.replace('<a class="a-brand" href="#/admin/dashboard">', '<a class="a-brand" href="#/admin/all">');
    h = h.replace('<nav><div class="nav-g">', `<nav><a class="a6-navall ${t === 'all' ? 'on' : ''}" href="#/admin/all">${icon('grid', 20)}<span>전체 단지 한눈에</span></a><div class="nav-g">`);
    if (t === 'all') {
      h = h.replace(/<span class="a-apt-l">보는 단지<\/span><select class="a-apt"[\s\S]*?<\/select>/, `<button type="button" class="a6-allnow a6-pickbtn" data-act="a6Pick" aria-label="단지 골라 들어가기">${icon('building', 20)} 전체 ${n}개 단지 <span class="a6-pickhint">단지 고르기 ${icon('down', 16)}</span></button>`);
    } else {
      h = h.replace('<span class="a-apt-l">보는 단지</span>', `<a class="a6-topall" href="#/admin/all">${icon('grid', 16)} 전체 단지</a><span class="a-apt-l">관리 중인 단지</span>`);
    }
    if (t === 'dashboard') {
      const ap = byId('apartments', cur());
      h = h.replace('<div class="a-content">', '<div class="a-content a6-p-dashboard">');
      h = h.replace('<div class="a-title-row"><h1>처음 화면</h1>', `<div class="a-title-row"><a class="a6-back" href="#/admin/all">${icon('left', 16)} 전체 단지로</a><h1>${esc(ap ? ap.name : '처음 화면')}</h1>`);
      const i = h.indexOf('<div class="a-title-row">'), j = i < 0 ? -1 : h.indexOf('</div>', i);
      if (j > 0) h = h.slice(0, j + 6) + dash() + h.slice(j + 6);
    }
    h = h.replace('<span>처음 화면</span>', '<span>단지 처음 화면</span>');
    h = h.replace(/<nav class="a-tab"><a href="#\/admin\/dashboard" class="(on)?">[\s\S]*?<\/a>/, `<nav class="a-tab"><a href="#/admin/all" class="${t === 'all' ? 'on' : ''}">${icon('grid', 22)}<span>전체 단지</span></a>`);
    return h;
  }

  const R0 = Admin.render.bind(Admin);
  if (window.Admin4 && Admin4.pages) Admin4.pages.all = page;
  Admin.render = function (t) { return decorate(R0(t), t); };

  Object.assign(App.ACT, {
    // 새 신청 누르면: 1건이면 그 신청을 바로 열고, 여러 건이면 누가 신청했는지 목록부터 보여 줘요
    a6New(el) {
      const id = el.dataset.id; localStorage.setItem(KEY, id);
      const L = newOf(id).sort((x, y) => String(y.createdAt || '').localeCompare(String(x.createdAt || '')));
      if (!L.length) { location.hash = '#/admin/lite'; return; }
      if (L.length === 1) return App.ACT.a6NewOne({ dataset: { app: L[0].id } });
      const t = (v) => { const d = new Date(v || 0); return isNaN(d) ? '' : `${d.getMonth() + 1}/${d.getDate()} ${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`; };
      openModal(`새 신청 ${L.length}건`, `<p class="a-help" style="display:block;margin:0 0 12px">누구 신청인지 누르면 바로 그 신청을 열어 확인·처리할 수 있어요.</p><div class="a6-nl">${L.map((x) => { const p = byId('liteProgs', x.progId) || {}; return `<button type="button" data-act="a6NewOne" data-app="${esc(x.id)}"><span class="t"><b>${esc(x.name || '이름 없음')}</b><small>${esc(p.name || '')}${x.dong || x.ho ? ` · ${esc(x.dong || '')}동 ${esc(x.ho || '')}호` : ''} · ${t(x.createdAt)}</small></span><span class="go">열기 ›</span></button>`; }).join('')}</div><button class="btn ghost" style="width:100%;margin-top:14px;min-height:50px" data-act="a6Go" data-id="${esc(id)}" data-to="lite" data-close="1">신청자 화면에서 모두 보기</button>`);
    },
    a6NewOne(el) {
      const x = byId('liteApps', el.dataset.app); try { closeModal(); } catch (e) {}
      if (!x) { toast('이미 지워진 신청이에요. 다른 담당자가 정리했을 수 있어요'); return; }
      markSeen([x.id]); App.refresh();
      setTimeout(() => App.ACT.lApps({ dataset: { id: x.progId, app: x.id } }), 60);
    },
    a6Go(el) {
      if (el.dataset.new) return App.ACT.a6New(el);
      if (el.dataset.close) { try { closeModal(); } catch (e) {} }
      localStorage.setItem(KEY, el.dataset.id);
      const to = '#/admin/' + (el.dataset.to || 'dashboard');
      if (location.hash === to) App.refresh(); else location.hash = to;
      window.scrollTo(0, 0);
    },
    a6All() { const L = stats().filter((x) => !x.a.ended); const all = L.every((x) => OPEN.has(x.a.id)); if (all) OPEN.clear(); else L.forEach((x) => OPEN.add(x.a.id)); App.refresh(); },
    a6Only(el) { K.setF('a6only', el.dataset.v === '1'); App.refresh(); },
    a6Pick() {
      const ALL = stats(), c = cur();
      const live = ALL.filter((x) => !x.a.ended && !x.a.test).sort((x, y) => ord(x.a) - ord(y.a) || String(x.a.name).localeCompare(String(y.a.name), 'ko'));
      const ended = ALL.filter((x) => x.a.ended).sort((x, y) => String(x.a.name).localeCompare(String(y.a.name), 'ko'));
      const row = (x) => { const a = x.a; const b = [x.pend ? `<span class="a6-chip red">승인 대기 ${x.pend}</span>` : '', x.newApps ? `<span class="a6-chip blue">새 신청 ${x.newApps}</span>` : '', x.q ? `<span class="a6-chip amber">문의 ${x.q}</span>` : ''].join('');
        return `<button type="button" class="a6-prow ${a.id === c ? 'cur' : ''}" data-act="a6Go" data-id="${esc(a.id)}" data-to="dashboard" data-close="1">${a.image ? `<img src="${esc(a.image)}" alt="" loading="lazy">` : '<span class="ph"></span>'}<span class="t"><b>${esc(a.name)}</b><small>${a.households ? Number(a.households).toLocaleString() + '세대' : ''}${a.id === c ? ' · 마지막으로 본 단지' : ''}</small>${b ? `<span class="bd">${b}</span>` : ''}</span><span class="go">${icon('right', 20)}</span></button>`; };
      openModal('어느 단지로 갈까요?', `<div class="a6-plist">
        <input type="search" class="a6-pq" placeholder="단지 이름으로 찾기" aria-label="단지 이름으로 찾기" oninput="var v=this.value.replace(/\\s/g,'');this.parentNode.querySelectorAll('.a6-prow').forEach(function(r){r.style.display=r.textContent.replace(/\\s/g,'').indexOf(v)>-1?'':'none'})">
        ${live.map(row).join('')}
        ${ended.length ? `<details class="a6-pend"><summary>지난 단지(운영 종료) ${ended.length}곳</summary>${ended.map(row).join('')}</details>` : ''}
      </div>`, { sheet: true });
    },
    a6Ended() { K.setF('a6ended', !K.F('a6ended', false)); App.refresh(); },
    a6End(el) {
      const a = byId('apartments', el.dataset.id); if (!a) return;
      const to = !a.ended;
      confirmBox(to ? `'${a.name}'을(를) 운영 종료로 바꿀까요? 단지 목록 맨 아래 "지난 단지"로 옮겨지고, 회원·신청 기록은 그대로 남아요.` : `'${a.name}'을(를) 다시 운영 중으로 바꿀까요?`, () => {
        a.ended = to; a.endedAt = to ? new Date().toISOString() : ''; a.updatedAt = new Date().toISOString(); save(); toast(to ? '지난 단지로 옮겼어요' : '운영 중으로 바꿨어요'); App.refresh();
      }, { ok: to ? '운영 종료로' : '운영 중으로' });
    },
    async a6Copy(el) {
      const u = el.dataset.u;
      try { await navigator.clipboard.writeText(u); toast('가입 주소를 복사했어요'); }
      catch (e) { window.prompt('아래 주소를 길게 눌러 복사해 주세요', u); }
    },
  });

  /* 관리자 화면에 처음 들어오면 전체 단지 화면부터 */
  try {
    const h = location.hash;
    if (!sessionStorage.getItem('a6_landed') && (h === '#/admin' || h === '#/admin/' || h === '#/admin/dashboard')) {
      sessionStorage.setItem('a6_landed', '1'); location.replace('#/admin/all');
    } else sessionStorage.setItem('a6_landed', '1');
  } catch (e) {}

  window.Admin6 = { stats };
  try { App.refresh(); } catch (e) {}
})();
