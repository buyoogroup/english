/* 회원 뽑기(달별 수강자·재등록 대상), 한 사람 전체 이력, 다음 달로 복사, 시간표 인쇄, 도움·의견, 새 단지 짧은 주소 */
(function () {
  if (!window.Admin || !window.AdminKit || window.Admin7) return;
  const K = window.AdminKit, KEY = 'apthome_admin_apt';
  const cur = () => { const id = localStorage.getItem(KEY); return id && byId('apartments', id) ? id : (App.me.aptId || (db().apartments[0] || {}).id); };
  const L = (c) => db()[c] || [];
  const dg = (v) => String(v || '').replace(/\D/g, '');
  const nk = (v) => String(v || '').replace(/\s/g, '').toLowerCase();
  const tel = (v) => { const d = dg(v); return d.length === 11 ? d.replace(/(\d{3})(\d{4})(\d{4})/, '$1-$2-$3') : d.length === 10 ? d.replace(/(\d{3})(\d{3})(\d{4})/, '$1-$2-$3') : String(v || ''); };
  const COL = new Intl.Collator('ko', { numeric: true }), cmp = (a, b) => COL.compare(String(a || ''), String(b || ''));
  const aptNm = (id) => (byId('apartments', id) || {}).name || '';

  /* ---------- 달 계산 ---------- */
  const kst = () => new Date(Date.now() + 9 * 36e5);
  const ym = (y, m) => { const d = new Date(Date.UTC(y, m - 1, 1)); return d.getUTCFullYear() + '-' + String(d.getUTCMonth() + 1).padStart(2, '0'); };
  const thisM = () => { const d = kst(); return ym(d.getUTCFullYear(), d.getUTCMonth() + 1); };
  const addM = (s, n) => { const [y, m] = s.split('-').map(Number); return ym(y, m + n); };
  const mLabel = (s) => { if (!s) return '달 모름'; const [y, m] = s.split('-').map(Number); return (y !== Number(thisM().slice(0, 4)) ? y + '년 ' : '') + m + '월'; };

  // 프로그램이 몇 월 수업인지: 이름의 "O월"을 먼저 보고, 없으면 신청 마감일(없으면 시작일)의 달
  const progMonth = (p, app) => {
    const txt = [p && p.name, p && p.group, app && app.progName].filter(Boolean).join(' ');
    const base = String((p && (p.applyStart || p.applyEnd)) || (app && (app.createdAt || '')) || '').slice(0, 7);
    const mm = txt.match(/(^|[^0-9])(1[0-2]|[1-9])\s*월/);
    if (mm) {
      const m = Number(mm[2]); const yy = txt.match(/(^|[^0-9])(2[0-9])\s*년/);
      let y = yy ? 2000 + Number(yy[2]) : Number(base.slice(0, 4)) || Number(thisM().slice(0, 4));
      if (!yy && base) { const bm = Number(base.slice(5, 7)); if (m < bm - 6) y++; else if (m > bm + 6) y--; }
      return ym(y, m);
    }
    if (app && app.progMonth) return app.progMonth;
    const e = String((p && (p.applyEnd || p.applyStart)) || (app && app.createdAt) || '').slice(0, 7);
    return /^\d{4}-\d{2}$/.test(e) ? e : '';
  };
  const progName = (p, app) => p ? [p.name, p.opt && !String(p.name).includes(p.opt) ? p.opt : ''].filter(Boolean).join(' ') : ((app && app.progName) || '(지운 프로그램)');

  /* ---------- 사람 묶기 ---------- */
  const ST = { applied: ['수강 확정', 'green'], waiting: ['대기', 'amber'], cancelled: ['취소', 'gray'] };
  const keyOf = (name, phone) => nk(name) + '|' + dg(phone);
  function userIndex() {
    const m = new Map();
    L('users').forEach((u) => { if (dg(u.phone).length >= 10) m.set(keyOf(u.name, u.phone), u); });
    return m;
  }
  function rows(scope) {
    const P = new Map(L('liteProgs').map((p) => [p.id, p]));
    return L('liteApps').filter((a) => scope === 'all' || a.aptId === scope).map((a) => {
      const p = P.get(a.progId);
      return { a, p, month: progMonth(p, a), name: progName(p, a), key: keyOf(a.name, a.phone) };
    });
  }
  const consentOf = (u) => u && u.mktConsent === true;

  /* ---------- 스타일 ---------- */
  if (!document.getElementById('a7css')) {
    const st = document.createElement('style'); st.id = 'a7css';
    st.textContent = `
.a7-box{background:#fff;border:1px solid #d5e4f2;border-radius:18px;padding:18px 20px;margin-bottom:16px}
.a7-row{display:flex;gap:10px;align-items:center;flex-wrap:wrap;margin-bottom:12px}
.a7-row:last-child{margin-bottom:0}
.a7-row>b{min-width:64px;font-size:16px;color:#0f1d33}
.a7-seg{display:inline-flex;flex-wrap:wrap;gap:6px}
.a7-seg button{height:46px;padding:0 16px;border-radius:12px;border:1.5px solid #c9d9ea;background:#fff;font-size:15.5px;font-weight:800;color:#344054;cursor:pointer;white-space:nowrap}
.a7-seg button.on{background:#1677d2;border-color:#1677d2;color:#fff}
.a7-chk{display:inline-flex;align-items:center;gap:8px;height:46px;padding:0 14px;border-radius:12px;background:#f5f8fb;font-size:15.5px;font-weight:700;color:#344054;cursor:pointer}
.a7-chk input{width:22px;height:22px;margin:0}
.a7-q{flex:1;min-width:200px;height:48px;border-radius:12px;border:1.5px solid #c9d9ea;padding:0 14px;font-size:16px}
.a7-month{height:46px;border-radius:12px;border:1.5px solid #c9d9ea;padding:0 12px;font-size:16px}
.a7-say{font-size:17px;font-weight:800;color:#0f1d33;margin:0 0 4px}
.a7-say small{display:block;font-size:14.5px;font-weight:600;color:#4b5b70;margin-top:4px}
.a7-big{display:flex;gap:10px;flex-wrap:wrap;margin:14px 0 0}
.a7-big button{display:inline-flex;align-items:center;gap:8px;height:52px;padding:0 20px;border-radius:14px;border:0;font-size:16.5px;font-weight:800;cursor:pointer}
.a7-big .p{background:#1677d2;color:#fff}.a7-big .o{background:#e0efff;color:#175cd3}
.a7-tbl{width:100%;border-collapse:collapse;font-size:15.5px}
.a7-tbl th{text-align:left;font-size:14px;color:#4b5b70;font-weight:700;padding:10px 8px;border-bottom:1.5px solid #e4eaf1;white-space:nowrap}
.a7-tbl td{padding:12px 8px;border-bottom:1px solid #eef2f6;vertical-align:top}
.a7-tbl td b{font-size:16px}
.a7-tbl .a7-pg{color:#344054;font-size:14.5px;line-height:1.5}
.a7-tag{display:inline-block;padding:3px 9px;border-radius:999px;font-size:13px;font-weight:800;margin:0 4px 4px 0;white-space:nowrap}
.a7-tag.green{background:#dcfae6;color:#067647}.a7-tag.amber{background:#fef0c7;color:#93370d}.a7-tag.gray{background:#eef2f6;color:#475467}.a7-tag.blue{background:#e0efff;color:#175cd3}.a7-tag.red{background:#fee4e2;color:#b42318}
.a7-his{height:42px;padding:0 14px;border-radius:10px;border:1.5px solid #1677d2;background:#fff;color:#1677d2;font-weight:800;font-size:15px;cursor:pointer;white-space:nowrap}
.a7-more{display:block;width:100%;height:50px;margin-top:12px;border-radius:12px;border:1.5px dashed #c9d9ea;background:#fff;font-size:16px;font-weight:800;color:#344054;cursor:pointer}
.a7-empty{padding:40px 10px;text-align:center;color:#667085;font-size:16px}
.a7-card{background:#f5f8fb;border-radius:16px;padding:16px;margin-bottom:16px}
.a7-card h3{margin:0 0 10px;font-size:21px;color:#0f1d33}
.a7-kv{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px 16px}
.a7-kv div small{display:block;font-size:13.5px;color:#4b5b70;font-weight:700}
.a7-kv div b{display:block;font-size:16px;color:#0f1d33;margin-top:2px;word-break:keep-all}
.a7-mon{margin:0 0 14px}
.a7-mon h4{margin:0 0 8px;font-size:17px;color:#0f1d33;display:flex;align-items:center;gap:8px}
.a7-mon h4 small{font-size:14px;color:#4b5b70;font-weight:600}
.a7-it{display:flex;gap:10px;align-items:flex-start;padding:10px 12px;border:1px solid #e4eaf1;border-radius:12px;margin-bottom:6px;background:#fff}
.a7-it .t{flex:1;min-width:0}.a7-it .t b{display:block;font-size:15.5px;word-break:keep-all}.a7-it .t small{display:block;color:#4b5b70;font-size:13.5px;margin-top:2px}
.a7-pick{max-height:46vh;overflow:auto;border:1px solid #e4eaf1;border-radius:12px;padding:6px}
.a7-pick label{display:flex;gap:10px;align-items:flex-start;padding:10px;border-radius:10px;font-size:15.5px;cursor:pointer}
.a7-pick label:hover{background:#f5f8fb}
.a7-pick input{width:22px;height:22px;margin:1px 0 0;flex:none}
.a7-pick small{display:block;color:#4b5b70;font-size:13.5px}
.a7-us{display:flex;flex-wrap:wrap;gap:6px;margin-top:8px}
.a7-us span{display:inline-flex;align-items:center;gap:4px;padding:4px 9px;border-radius:8px;background:#f2f5f9;color:#344054;font-size:13px;font-weight:600;white-space:nowrap}
.a7-us span b{color:#0f1d33;font-weight:800}
.a7-us span.role{background:#e0efff;color:#175cd3}.a7-us span.role b{color:#175cd3}
.a7-us span.off{color:#98a2b3}
.a7-help{display:inline-flex;align-items:center;gap:6px;height:42px;padding:0 14px;border-radius:999px;border:1.5px solid #c9d9ea;background:#fff;color:#0f1d33;font-size:15px;font-weight:800;cursor:pointer;white-space:nowrap;margin-right:6px}
@media(max-width:700px){.a7-help span{display:none}.a7-help{padding:0 10px}}
.a7-hopt{display:flex;flex-direction:column;gap:10px}
.a7-hopt a,.a7-hopt button{display:flex;align-items:center;gap:12px;min-height:60px;padding:0 18px;border-radius:14px;border:1.5px solid #c9d9ea;background:#fff;font-size:17px;font-weight:800;color:#0f1d33;text-decoration:none;cursor:pointer;text-align:left}
.a7-hopt .k{background:#fee500;border-color:#fee500;color:#191919}
.a7-hopt small{display:block;font-size:13.5px;font-weight:600;color:#4b5b70}
@media(max-width:700px){.a7-kv{grid-template-columns:1fr}.a7-tbl .hide-m{display:none}.a7-row>b{min-width:0;width:100%}}
`;
    document.head.appendChild(st);
  }

  /* ---------- 회원 뽑기 화면 ---------- */
  const MODES = [['last', '지난달'], ['this', '이번 달'], ['next', '다음 달'], ['re', '재등록 대상'], ['pick', '달 직접 고르기']];
  function calc() {
    const scope = K.F('a7scope', 'apt') === 'all' ? 'all' : cur();
    const mode = K.F('a7mode', 're');
    const tm = thisM();
    const reBase = K.F('a7reBase', '') || (kst().getUTCDate() >= 15 ? tm : addM(tm, -1));
    const month = mode === 'last' ? addM(tm, -1) : mode === 'this' ? tm : mode === 'next' ? addM(tm, 1) : mode === 'pick' ? (K.F('a7pickM', '') || tm) : reBase;
    const wWait = !!K.F('a7wait', false), wCan = !!K.F('a7can', false), onlyOk = !!K.F('a7mkt', false);
    const q = nk(K.F('a7q', ''));
    const R = rows(scope), U = userIndex();
    const okSt = (s) => s === 'applied' || (wWait && s === 'waiting') || (wCan && s === 'cancelled');
    let pick = R.filter((r) => r.month === month && okSt(r.a.status) && (!q || nk(r.name).includes(q) || nk(r.p && r.p.instructor).includes(q)));
    if (mode === 're') {
      const nextM = addM(month, 1);
      const has = new Set(R.filter((r) => r.month === nextM && r.a.status !== 'cancelled').map((r) => r.key));
      pick = pick.filter((r) => r.a.status === 'applied' && !has.has(r.key));
    }
    const people = new Map();
    pick.forEach((r) => {
      let o = people.get(r.key);
      if (!o) { o = { key: r.key, name: r.a.name, phone: tel(r.a.phone), dong: r.a.dong, ho: r.a.ho, apts: new Set(), items: [], u: U.get(r.key) }; people.set(r.key, o); }
      o.apts.add(r.a.aptId); o.items.push(r);
      if (!o.dong && r.a.dong) { o.dong = r.a.dong; o.ho = r.a.ho; }
    });
    let list = [...people.values()];
    if (onlyOk) list = list.filter((o) => consentOf(o.u));
    list.sort((x, y) => cmp(x.dong, y.dong) || cmp(x.ho, y.ho) || cmp(x.name, y.name));
    return { scope, mode, month, list, tm, wWait, wCan, onlyOk };
  }

  function sayOf(c) {
    if (c.mode === 're') return `${mLabel(c.month)}에 수업을 들었는데 ${mLabel(addM(c.month, 1))} 수업은 아직 신청하지 않은 분`;
    return `${mLabel(c.month)} 수업을 신청한 분`;
  }

  function page() {
    const c = calc(), id = cur(), ap = byId('apartments', id) || {};
    const lim = Number(K.F('a7lim', 200)) || 200;
    const seg = (k, v, opts) => `<div class="a7-seg">${opts.map(([val, lab]) => `<button class="${v === val ? 'on' : ''}" data-act="a7Set" data-k="${k}" data-v="${val}">${lab}</button>`).join('')}</div>`;
    const chk = (k, lab) => `<label class="a7-chk"><input type="checkbox" data-change="a7Chk" data-k="${k}" ${K.F(k, false) ? 'checked' : ''}>${lab}</label>`;
    const tbody = c.list.slice(0, lim).map((o) => {
      const tags = o.items.map((r) => `<span class="a7-tag ${(ST[r.a.status] || ST.applied)[1]}">${(ST[r.a.status] || ['?'])[0]}${r.a.status === 'waiting' && r.a.waitingOrder ? ' ' + r.a.waitingOrder + '번' : ''}</span>`);
      return `<tr><td><b>${esc(o.name)}</b>${o.u ? ` <span class="a7-tag blue">가입</span>` : ''}${consentOf(o.u) ? ` <span class="a7-tag green">소식 받기</span>` : ''}</td>
        <td style="white-space:nowrap">${esc(o.phone)}</td>
        <td class="hide-m" style="white-space:nowrap">${o.dong ? esc(o.dong) + '동 ' + esc(o.ho || '') + '호' : '-'}</td>
        <td class="a7-pg">${o.items.map((r, i) => `${esc(r.name)}${c.scope === 'all' ? ` <small style="color:#667085">(${esc(aptNm(r.a.aptId))})</small>` : ''} ${tags[i]}`).join('<br>')}</td>
        <td><button class="a7-his" data-act="a7Person" data-k="${esc(o.key)}">이력 보기</button></td></tr>`;
    }).join('');
    const body = `
      <p class="a-help" style="margin:-8px 0 16px">${icon('help', 16)} 달을 고르면 그 달 수업을 들은 분이 나와요. 엑셀로 받거나 번호만 한 번에 복사할 수 있어요.</p>
      <div class="a7-box">
        <div class="a7-row"><b>단지</b>${seg('a7scope', c.scope === 'all' ? 'all' : 'apt', [['apt', esc(ap.name || '이 단지')], ['all', '전체 단지']])}</div>
        <div class="a7-row"><b>언제</b>${seg('a7mode', c.mode, MODES)}
          ${c.mode === 'pick' ? `<input type="month" class="a7-month" value="${esc(c.month)}" data-change="a7Month" data-k="a7pickM" aria-label="달 고르기">` : ''}
          ${c.mode === 're' ? `<span style="font-size:15px;color:#4b5b70">기준 달</span><input type="month" class="a7-month" value="${esc(c.month)}" data-change="a7Month" data-k="a7reBase" aria-label="기준 달">` : ''}</div>
        <div class="a7-row"><b>더 고르기</b>${c.mode === 're' ? '' : chk('a7wait', '대기한 분도') + chk('a7can', '취소한 분도')}${chk('a7mkt', '소식 받기 동의한 분만')}
          <input class="a7-q" type="search" placeholder="수업 이름이나 강사 이름으로 좁히기" value="${esc(K.F('a7q', '') || '')}" data-input="aSearch" data-k="a7q" aria-label="수업 이름으로 좁히기"></div>
      </div>
      <div class="a7-box">
        <p class="a7-say">${sayOf(c)}: ${c.list.length.toLocaleString()}명<small>${c.scope === 'all' ? '전체 단지' : esc(ap.name || '')} 기준 · 같은 이름과 같은 번호는 한 사람으로 묶었어요${c.onlyOk ? ' · 소식 받기에 동의한 분만' : ''}</small></p>
        <div class="a7-big"><button class="p" data-act="a7Csv">${icon('download', 20)} 엑셀로 받기</button><button class="o" data-act="a7Nums">${icon('copy', 20)} 번호만 복사</button></div>
      </div>
      <div class="a7-box" style="padding:8px 12px">
        ${c.list.length ? `<table class="a7-tbl"><thead><tr><th>이름</th><th>연락처</th><th class="hide-m">동·호</th><th>수업</th><th></th></tr></thead><tbody>${tbody}</tbody></table>
        ${c.list.length > lim ? `<button class="a7-more" data-act="a7More">${(c.list.length - lim).toLocaleString()}명 더 보기</button>` : ''}` : `<div class="a7-empty">이 조건에 맞는 분이 없어요</div>`}
      </div>`;
    return K.shell('pick', '회원 뽑기', body);
  }

  /* ---------- 한 사람 전체 이력 ---------- */
  function person(key) {
    const R = rows('all').filter((r) => r.key === key);
    const U = userIndex(), u = U.get(key);
    if (!R.length && !u) return toast('기록을 찾지 못했어요', 'err');
    const f = R[0] ? R[0].a : {};
    const name = (u && u.name) || f.name, phone = tel((u && u.phone) || f.phone);
    const tm = thisM(), nm = addM(tm, 1);
    const ok = R.filter((r) => r.a.status === 'applied');
    const now = ok.filter((r) => r.month === tm), nxt = ok.filter((r) => r.month === nm);
    const apts = [...new Set(R.map((r) => r.a.aptId).concat(u ? [u.aptId].concat((u.memberships || []).map((m) => m.aptId)) : []).filter(Boolean))];
    const role = u ? ({ admin: '관리자', trainer: '강사', resident: '입주민' }[u.role] || '입주민') : '앱 가입 전(신청 기록만 있음)';
    const months = [...new Set(ok.map((r) => r.month).filter(Boolean))];
    const trainers = [...new Set(now.concat(nxt).map((r) => r.p && r.p.instructor).filter(Boolean))];
    const dongho = (u && u.dong) ? `${u.dong}동 ${u.ho || ''}호` : (f.dong ? `${f.dong}동 ${f.ho || ''}호` : '-');
    const byM = new Map();
    R.slice().sort((x, y) => (String(y.month) > String(x.month) ? 1 : String(y.month) < String(x.month) ? -1 : 0) || (String(y.a.createdAt || '') > String(x.a.createdAt || '') ? 1 : -1)).forEach((r) => {
      const k = r.month || ''; if (!byM.has(k)) byM.set(k, []); byM.get(k).push(r);
    });
    const ds = (s) => String(s || '').slice(0, 10).replace(/-/g, '.');
    const tl = [...byM.entries()].map(([m, list]) => `<div class="a7-mon"><h4>${icon('calendar', 18)} ${m ? esc(m.replace('-', '년 ').replace(/^(\d+년 )0?/, '$1') + '월') : '달 모름'} <small>${list.filter((r) => r.a.status === 'applied').length}개 수강</small></h4>
      ${list.map((r) => { const s = ST[r.a.status] || ['?', 'gray']; return `<div class="a7-it"><div class="t"><b>${esc(r.name)}</b><small>${esc(aptNm(r.a.aptId))}${r.p && r.p.instructor ? ' · ' + esc(r.p.instructor) + ' 강사' : ''} · 신청 ${ds(r.a.createdAt)}${r.a.memo ? ' · ' + esc(r.a.memo) : ''}</small></div><span class="a7-tag ${s[1]}">${s[0]}${r.a.status === 'waiting' && r.a.waitingOrder ? ' ' + r.a.waitingOrder + '번' : ''}</span></div>`; }).join('')}</div>`).join('');
    openModal(`${name}님 전체 이력`, `
      <div class="a7-card"><h3>${esc(name)} <span class="a7-tag blue">${esc(role)}</span>${consentOf(u) ? ' <span class="a7-tag green">소식 받기 동의</span>' : ''}</h3>
        <div class="a7-kv">
          <div><small>연락처</small><b>${esc(phone)}</b></div>
          <div><small>동·호</small><b>${esc(dongho)}</b></div>
          <div><small>단지</small><b>${apts.map((a) => esc(aptNm(a))).filter(Boolean).join(', ') || '-'}</b></div>
          <div><small>앱 가입일</small><b>${u && u.createdAt ? ds(u.createdAt) : '가입 전'}</b></div>
          <div><small>지금까지 수강</small><b>${ok.length}개 수업 · ${months.length}개월</b></div>
          <div><small>이번 달(${mLabel(tm)}) 수업</small><b>${now.length ? now.map((r) => esc(r.name)).join('<br>') : '없음'}</b></div>
          <div><small>다음 달(${mLabel(nm)}) 신청</small><b>${nxt.length ? nxt.map((r) => esc(r.name)).join('<br>') : '아직 없음'}</b></div>
          <div><small>담당 강사</small><b>${trainers.length ? trainers.map(esc).join(', ') : '-'}</b></div>
          <div><small>대기·취소</small><b>대기 ${R.filter((r) => r.a.status === 'waiting').length}번 · 취소 ${R.filter((r) => r.a.status === 'cancelled').length}번</b></div>
        </div></div>
      ${tl || '<div class="a7-empty">프로그램 신청 기록이 없어요</div>'}
      <p class="a-help" style="margin-top:6px">${icon('shield', 15)} 프로그램을 지워도 이분의 신청 기록은 그대로 남아요.</p>`,
      { wide: true, footer: `<button class="btn outline" data-act="a7PersonCsv" data-k="${esc(key)}">${icon('download', 16)} 이분 이력 엑셀</button><button class="btn primary" data-act="closeModal">닫기</button>` });
  }

  /* ---------- 다음 달로 복사 ---------- */
  const bumpName = (s, from, to) => {
    if (!s) return s;
    const [fy, fm] = from.split('-').map(Number), [ty, tmn] = to.split('-').map(Number);
    let out = String(s).replace(new RegExp('(^|[^0-9])' + fm + '(\\s*)월'), (all, a, sp) => a + tmn + sp + '월');
    if (fy !== ty) out = out.replace(new RegExp('(^|[^0-9])' + String(fy).slice(2) + '(\\s*)년'), (all, a, sp) => a + String(ty).slice(2) + sp + '년');
    return out;
  };
  const shiftDate = (s, n) => {
    if (!s) return '';
    const m = String(s).match(/^(\d{4})-(\d{2})-(\d{2})(.*)$/); if (!m) return s;
    const y = Number(m[1]), mo = Number(m[2]) + n, last = new Date(Date.UTC(y, mo, 0)).getUTCDate();
    const t = new Date(Date.UTC(y, mo - 1, Math.min(Number(m[3]), last)));
    return t.getUTCFullYear() + '-' + String(t.getUTCMonth() + 1).padStart(2, '0') + '-' + String(t.getUTCDate()).padStart(2, '0') + m[4];
  };
  function copyModal() {
    const id = cur(), from = K.F('a7cpFrom', '') || thisM(), to = addM(from, 1);
    const ps = L('liteProgs').filter((p) => p.aptId === id && progMonth(p) === from).sort((x, y) => (x.sort || 0) - (y.sort || 0) || cmp(x.name, y.name));
    const apts = L('apartments').slice().sort((x, y) => (y.id === id) - (x.id === id) || cmp(x.name, y.name));
    const have = L('liteProgs').filter((p) => p.aptId === id && progMonth(p) === to).length;
    openModal('다음 달로 복사', `<form data-form="a7Copy" id="a7cpF" class="form">
      <p class="a-help" style="margin:0 0 12px;display:block">${icon('help', 16)} 고른 달의 수업을 다음 달 수업으로 한 번에 만들어요. 이름의 "${Number(from.slice(5))}월"은 "${Number(to.slice(5))}월"로, 신청 기간은 한 달 뒤로 바뀌어요. 신청자는 0명에서 시작하고 숨김 상태로 만들어지니, 확인한 뒤 "보이기"를 눌러 주세요. 이미 같은 이름의 수업이 있으면 건너뛰어요.</p>
      <label>어느 달 수업을 복사할까요<input type="month" name="from" value="${esc(from)}" data-change="a7CpFrom"></label>
      <input type="hidden" name="to" value="${esc(to)}">
      <p style="margin:14px 0 6px;font-weight:800;font-size:16px">${mLabel(from)} 수업 ${ps.length}개 → ${mLabel(to)} 수업으로</p>
      ${have ? `<p style="margin:0 0 8px;font-size:14.5px;color:#93370d;font-weight:700">이 단지에 ${mLabel(to)} 수업이 이미 ${have}개 있어요. 같은 이름은 새로 만들지 않아요.</p>` : ''}
      ${ps.length ? `<div class="a7-pick">${ps.map((p) => `<label><input type="checkbox" name="p_${esc(p.id)}" checked><span><b>${esc(bumpName(p.name, from, to))}</b><small>지금: ${esc(p.name)}${p.instructor ? ' · ' + esc(p.instructor) : ''}${p.schedule ? ' · ' + esc(p.schedule) : ''}</small></span></label>`).join('')}</div>`
        : `<div class="a7-empty" style="padding:20px">${mLabel(from)} 수업이 없어요. 위에서 다른 달을 골라 보세요.</div>`}
      <p style="margin:16px 0 6px;font-weight:800;font-size:16px">어느 단지에 만들까요 <small style="font-weight:600;color:#4b5b70">여러 단지를 고르면 같은 수업이 모두 만들어져요</small></p>
      <div class="a7-pick" style="max-height:30vh">${apts.map((a) => `<label><input type="checkbox" name="a_${esc(a.id)}" ${a.id === id ? 'checked' : ''}><span><b>${esc(a.name)}</b>${a.id === id ? '<small>지금 관리 중인 단지</small>' : ''}</span></label>`).join('')}</div>
    </form>`, { wide: true, footer: ps.length ? `<button class="btn outline" data-act="closeModal">닫기</button><button class="btn primary" type="submit" form="a7cpF">${icon('copy', 16)} 다음 달 초안 만들기</button>` : '<button class="btn primary" data-act="closeModal">닫기</button>' });
  }

  /* ---------- 시간표 인쇄 ---------- */
  function printSheet() {
    const id = cur(), ap = byId('apartments', id) || {}, m = K.F('a7cpFrom', '') || thisM();
    let ps = L('liteProgs').filter((p) => p.aptId === id && !p.hidden && progMonth(p) === m);
    if (!ps.length) { const nm = addM(thisM(), 1); const q = L('liteProgs').filter((p) => p.aptId === id && !p.hidden && progMonth(p) === nm); if (q.length) return (K.setF('a7cpFrom', nm), printSheet()); }
    ps = ps.sort((x, y) => (x.sort || 0) - (y.sort || 0) || cmp(x.name, y.name));
    if (!ps.length) return toast(`${mLabel(m)}에 보이는 수업이 없어요`, 'err');
    const sh = window.AH_SHORT && AH_SHORT[id];
    const url = sh ? location.origin + '/' + sh : location.origin + '/#/a/' + encodeURIComponent(id);
    const qr = `https://api.qrserver.com/v1/create-qr-code/?size=360x360&margin=8&data=${encodeURIComponent(url)}`;
    const dt = (s) => s ? String(s).slice(5, 10).replace('-', '/') : '';
    const w = window.open('', '_blank'); if (!w) return toast('팝업이 막혔어요. 팝업을 허용해 주세요', 'err');
    w.document.write(`<!DOCTYPE html><html lang="ko"><head><meta charset="utf-8"><title>${esc(ap.name || '')} ${mLabel(m)} 시간표</title><style>
      @page{size:A4;margin:14mm}body{font-family:-apple-system,'Apple SD Gothic Neo','Malgun Gothic',sans-serif;color:#0f1d33;margin:0}
      h1{font-size:30px;margin:0 0 4px;letter-spacing:-.02em}p.s{margin:0 0 18px;font-size:16px;color:#475467}
      table{width:100%;border-collapse:collapse;font-size:15px}th{background:#0f1d33;color:#fff;text-align:left;padding:10px 8px;font-size:14px}
      td{padding:11px 8px;border-bottom:1px solid #d0d5dd;vertical-align:top}td b{font-size:16px}
      .ft{display:flex;gap:18px;align-items:center;margin-top:22px;padding:16px;border:2px solid #0f1d33;border-radius:14px}
      .ft img{width:130px;height:130px}.ft b{display:block;font-size:22px}.ft span{display:block;font-size:16px;color:#344054;margin-top:6px}
      .btn{position:fixed;top:12px;right:12px;padding:12px 20px;font-size:16px;font-weight:800;border-radius:10px;border:0;background:#1677d2;color:#fff;cursor:pointer}@media print{.btn{display:none}}
    </style></head><body><button class="btn" onclick="print()">인쇄하기</button>
      <h1>${esc(ap.name || '')} ${mLabel(m)} 프로그램 시간표</h1><p class="s">신청은 아래 QR을 휴대폰 카메라로 비추면 바로 할 수 있어요</p>
      <table><thead><tr><th>프로그램</th><th>강사</th><th>요일·시간</th><th>정원</th><th>비용</th><th>신청 기간</th></tr></thead><tbody>
      ${ps.map((p) => `<tr><td><b>${esc(progName(p))}</b></td><td>${esc(p.instructor || '')}</td><td>${esc(p.schedule || '')}</td><td>${p.max ? p.max + '명' : '-'}</td><td>${p.price ? Number(p.price).toLocaleString() + '원' : '무료'}</td><td>${dt(p.applyStart)}${p.applyEnd ? ' ~ ' + dt(p.applyEnd) : ''}</td></tr>`).join('')}
      </tbody></table>
      <div class="ft"><img src="${qr}" alt=""><div><b>QR로 신청하기</b><span>${esc(url.replace(/^https?:\/\//, ''))}</span><span>정원이 차면 대기로 신청되고, 자리가 나면 순서대로 연락드려요.</span></div></div>
    </body></html>`);
    w.document.close();
  }

  /* ---------- 새 단지 짧은 주소 자동 만들기 ---------- */
  const CHO = ['g', 'k', 'n', 'd', 't', 'r', 'm', 'b', 'p', 's', 's', 'o', 'j', 'j', 'c', 'k', 't', 'p', 'h'];
  const initials = (name) => {
    const w = String(name || '').replace(/\(.*?\)/g, '').replace(/아파트|단지|\d+차|\s/g, '');
    let out = '';
    for (const ch of w) { const c = ch.charCodeAt(0) - 0xac00; if (c >= 0 && c < 11172) out += CHO[Math.floor(c / 588)]; else if (/[a-z]/i.test(ch)) out += ch.toLowerCase(); if (out.length >= 2) break; }
    return out || 'ap';
  };
  const RESERVED = ['t', 'a', 'go', 'class', 'trainer', 'card', 'api', 'img', 'assets', 'admin', 'join', 'login'];
  function autoShort() {
    if (!window.AH_SHORT) return;
    const used = new Set(Object.values(AH_SHORT).concat(RESERVED));
    let changed = false;
    L('apartments').forEach((a) => {
      if (AH_SHORT[a.id]) return;
      if (a.short && !used.has(a.short)) { AH_SHORT[a.id] = a.short; used.add(a.short); return; }
      if (a.short) return;
      let c = initials(a.name), n = 2; while (used.has(c)) c = initials(a.name) + n++;
      a.short = c; a.updatedAt = new Date().toISOString(); AH_SHORT[a.id] = c; used.add(c); changed = true;
    });
    if (window.AH_SLUG_ID) Object.keys(AH_SHORT).forEach((k) => { AH_SLUG_ID[AH_SHORT[k]] = k; });
    if (changed) { try { save(); } catch (e) {} }
  }

  /* ---------- 도움·의견 ---------- */
  function helpModal() {
    const S = db().settings || {}, me = App.me || {};
    const kk = String(S.helpKakao || '').trim(), ph = String(S.helpPhone || '').trim();
    openModal('도움이 필요하세요?', `<div class="a7-hopt">
      ${kk ? `<a class="k" href="${esc(kk)}" target="_blank" rel="noopener">${icon('chat', 24)}<span>카카오톡으로 물어보기<small>아파트홈 상담 카톡이 열려요</small></span></a>` : ''}
      ${ph ? `<a href="tel:${esc(dg(ph))}">${icon('phone', 24)}<span>전화로 물어보기<small>${esc(ph)}</small></span></a>` : ''}
      <button data-act="a7Voice">${icon('edit', 24)}<span>의견·불편한 점 남기기<small>남긴 의견은 한곳에 모여 하나씩 처리해요</small></span></button>
      ${window.isAdmin && isAdmin(me) ? `<button data-act="a7HelpSet">${icon('settings', 24)}<span>상담 카톡·전화번호 정하기<small>${kk || ph ? '지금 정해진 연락처를 바꿔요' : '정하면 이 창에 카톡 버튼이 생겨요'}</small></span></button>` : ''}
    </div>`, { sheet: true });
  }
  function voiceModal() {
    openModal('의견 남기기', `<form data-form="a7Voice" id="a7vF" class="form">
      <label>어떤 종류인가요<select name="cat"><option>불편한 점</option><option>이런 기능이 있으면 좋겠어요</option><option>오류가 있어요</option><option>기타</option></select></label>
      <label>내용<textarea name="body" rows="6" required maxlength="2000" placeholder="편하게 적어 주세요. 어느 화면에서 무엇을 하다가 그랬는지 적어 주시면 더 빨리 고칠 수 있어요."></textarea></label>
    </form>`, { sheet: true, footer: '<button class="btn primary block" type="submit" form="a7vF">보내기</button>' });
  }


  /* ---------- 회원 카드: 역할별로 볼 수 있는 범위와 이용 기록 ---------- */
  const fmtT = (s) => { if (!s) return ''; const d = new Date(s); if (isNaN(d)) return ''; const p2 = (n) => String(n).padStart(2, '0'); const y = d.getFullYear() !== new Date().getFullYear() ? String(d.getFullYear()).slice(2) + '.' : ''; return `${y}${d.getMonth() + 1}.${d.getDate()} ${p2(d.getHours())}:${p2(d.getMinutes())}`; };
  const roleSets = (V) => {
    const tr = new Set(), st = new Set();
    if (V.status === 'approved' && V.aptId) { if (V.role === 'trainer') tr.add(V.aptId); if (V.role === 'staff') st.add(V.aptId); }
    (V.memberships || []).forEach((m) => { if (m.status === 'approved' && m.aptId) { if (m.role === 'trainer') tr.add(m.aptId); if (m.role === 'staff') st.add(m.aptId); } });
    return { tr, st };
  };
  let IX = null, IXt = 0;
  function index() {
    if (IX && Date.now() - IXt < 3000) return IX;
    const appsBy = new Map(), appsByProg = new Map(), att = new Map(), scan = new Map();
    L('liteApps').forEach((a) => {
      if (a.status === 'cancelled') return;
      const k = keyOf(a.name, a.phone); appsBy.set(k, (appsBy.get(k) || 0) + 1);
      if (!appsByProg.has(a.progId)) appsByProg.set(a.progId, []); appsByProg.get(a.progId).push(a);
    });
    L('attendance').forEach((a) => {
      const t = a.createdAt || (a.date ? a.date + 'T' + (a.time || '00:00') : '');
      const o = att.get(a.userId) || { n: 0, last: '' }; o.n++; if (t > o.last) o.last = t; att.set(a.userId, o);
      if (a.by) { const b = scan.get(a.by) || { n: 0, last: '' }; b.n++; if (t > b.last) b.last = t; scan.set(a.by, b); }
    });
    IX = { appsBy, appsByProg, att, scan }; IXt = Date.now(); return IX;
  }
  function reach(u) {
    const ix = index(), tm = thisM();
    const nz = (v) => String(v || '').replace(/\s|강사|선생님?|트레이너|코치/g, '').toLowerCase();
    const isAll = u.role === 'admin', rs = roleSets(u);
    if (!isAll && !rs.tr.size && !rs.st.size) return null;
    const keys = [nz(u.name), nz(u.affiliation), ...(u.memberships || []).map((m) => nz(m.affiliation))].filter((k) => k.length >= 2);
    const assigned = new Set(L('liteApps').filter((a) => a.trainerId === u.id).map((a) => a.progId));
    const progs = [], full = new Set();
    L('liteProgs').forEach((p) => {
      if (isAll || rs.st.has(p.aptId)) { if (!p.hidden && p.status !== 'closed') { progs.push(p); full.add(p.id); } return; }
      if (rs.tr.has(p.aptId)) {
        const hit = p.trainerId ? p.trainerId === u.id : (!!nz(p.instructor) && keys.some((k) => nz(p.instructor).includes(k) || k.includes(nz(p.instructor))));
        if (hit) { progs.push(p); full.add(p.id); return; }
      }
      if (assigned.has(p.id)) progs.push(p);
    });
    const people = new Set();
    progs.forEach((p) => (ix.appsByProg.get(p.id) || []).forEach((a) => { if (full.has(p.id) || a.trainerId === u.id) people.add(keyOf(a.name, a.phone)); }));
    const now = progs.filter((p) => progMonth(p) === tm).length;
    const apts = isAll ? L('apartments').length : new Set([...rs.tr, ...rs.st]).size;
    return { isAll, staff: !isAll && rs.st.size > 0, progs: progs.length, now, people: people.size, apts };
  }
  function ustat(u) {
    const ix = index(), r = reach(u);
    const at = ix.att.get(u.id), sc = ix.scan.get(u.id), apps = ix.appsBy.get(keyOf(u.name, u.phone)) || 0;
    const out = [];
    if (r) out.push(`<span class="role">${r.isAll ? `전체 ${r.apts}개 단지 · ` : r.staff ? `관리 단지 ${r.apts}곳 · ` : ''}볼 수 있는 프로그램 <b>${r.progs}개</b>${r.now ? `(이번 달 ${r.now})` : ''} · 회원 <b>${r.people}명</b></span>`);
    out.push(`<span>총 이용 <b>${(at ? at.n : 0) + apps}회</b><small style="color:#667085">(출입 ${at ? at.n : 0} · 신청 ${apps})</small></span>`);
    out.push(u.lastLoginAt ? `<span>최근 로그인 <b>${fmtT(u.lastLoginAt)}</b></span>` : `<span class="off">로그인 기록 없음</span>`);
    out.push(at && at.last ? `<span>출입 QR 승인 <b>${fmtT(at.last)}</b></span>` : `<span class="off">출입 QR 기록 없음</span>`);
    if (sc && sc.last) out.push(`<span>QR 확인해 준 횟수 <b>${sc.n}번</b> · 마지막 <b>${fmtT(sc.last)}</b></span>`);
    return `<div class="a7-us">${out.join('')}</div>`;
  }
  function memberStats(h) {
    const parts = h.split('<tr>');
    if (parts.length < 2) return h;
    return parts.map((c, i) => {
      if (!i) return c;
      const m = c.match(/data-change="aRole" data-id="([^"]+)"/); if (!m) return c;
      const u = byId('users', m[1]); if (!u) return c;
      if (c.indexOf('class="t-name"') < 0) return c;
      const j = c.indexOf('</div></div></td>'); if (j < 0) return c;
      return c.slice(0, j) + ustat(u) + c.slice(j);
    }).join('<tr>');
  }

  /* ---------- 화면 손보기 ---------- */
  function decorate(h, t) {
    // 왼쪽 메뉴: "사람 찾기·관리" 바로 아래 "회원 뽑기"
    const nav = `<a href="#/admin/pick" class="${t === 'pick' ? 'on' : ''}">${icon('download', 18)}<span>회원 뽑기·연락처</span></a>`;
    const m = h.match(/<a href="#\/admin\/people"[^>]*>[\s\S]*?<\/a>/) || h.match(/<a href="#\/admin\/members"[^>]*>[\s\S]*?<\/a>/);
    if (m) h = h.replace(m[0], m[0] + nav);
    // 프로그램 신청자 화면: 다음 달로 복사 + 시간표 인쇄
    if (t === 'members') { try { h = memberStats(h); } catch (e) { console.error(e); } }
    if (t === 'lite') h = h.replace('<button class="btn sm primary" data-act="lEdit">', `<button class="btn sm outline" data-act="a7Print">${icon('print', 16)} 시간표 인쇄</button><button class="btn sm outline" data-act="a7CopyOpen">${icon('copy', 16)} 다음 달로 복사</button><button class="btn sm primary" data-act="lEdit">`);
    // 도움 버튼
    h = h.replace('<div class="a-top-r">', `<div class="a-top-r"><button class="a7-help" data-act="a7Help" aria-label="도움 요청">${icon('help', 18)}<span>도움·의견</span></button>`);
    return h;
  }

  const R0 = Admin.render.bind(Admin);
  if (window.Admin4 && Admin4.pages) Admin4.pages.pick = page;
  Admin.render = function (t) { return decorate(R0(t), t); };

  /* 프로그램을 지워도 신청 기록(회원 이력)은 남겨요 */
  const delOrig = App.ACT.lDel;
  App.ACT.lDel = function (el) {
    const p = byId('liteProgs', el.dataset.id); if (!p) return delOrig && delOrig(el);
    const n = L('liteApps').filter((a) => a.progId === p.id).length;
    confirmBox(`'${p.name}'을(를) 지울까요?${n ? ` 신청자 ${n}명의 기록은 회원 이력에 그대로 남겨 둬요.` : ''}`, () => {
      const nm = progName(p), mo = progMonth(p), at = new Date().toISOString();
      L('liteApps').forEach((a) => { if (a.progId === p.id) { a.progName = nm; a.progMonth = mo; a.progDeletedAt = at; a.updatedAt = at; } });
      db().liteProgs = L('liteProgs').filter((x) => x.id !== p.id);
      save(); toast('프로그램을 지웠어요. 신청 기록은 남겨 뒀어요'); App.refresh();
    }, { ok: '지우기', danger: true });
  };

  const csvOf = (list) => [['이름', '연락처', '단지', '동', '호', '수업 달', '수업', '강사', '상태', '대기 순번', '신청 일시', '앱 가입', '소식 받기 동의']].concat(list);
  Object.assign(App.ACT, {
    a7Set(el) { K.setF(el.dataset.k, el.dataset.v); K.setF('a7lim', 200); App.refresh(); },
    a7More() { K.setF('a7lim', (Number(K.F('a7lim', 200)) || 200) + 300); App.refresh(); },
    a7Person(el) { person(el.dataset.k); },
    a7Csv() {
      const c = calc(); if (!c.list.length) return toast('받을 사람이 없어요', 'err');
      const out = [];
      c.list.forEach((o) => o.items.forEach((r) => out.push([r.a.name, tel(r.a.phone), aptNm(r.a.aptId), r.a.dong || '', r.a.ho || '', r.month, r.name, (r.p && r.p.instructor) || '', (ST[r.a.status] || [r.a.status])[0], r.a.waitingOrder || '', String(r.a.createdAt || '').slice(0, 16).replace('T', ' '), o.u ? '가입' : '', consentOf(o.u) ? '동의' : ''])));
      const sc = c.scope === 'all' ? '전체단지' : aptNm(c.scope);
      download(`${sc}_${c.mode === 're' ? '재등록대상_' : ''}${c.month}_${today()}.csv`, toCSV(csvOf(out)), 'text/csv');
      toast(`${c.list.length}명(${out.length}건)을 엑셀 파일로 받았어요`);
    },
    async a7Nums() {
      const c = calc(); if (!c.list.length) return toast('복사할 번호가 없어요', 'err');
      const txt = [...new Set(c.list.map((o) => o.phone).filter((p) => dg(p).length >= 10))].join('\n');
      try { await navigator.clipboard.writeText(txt); toast(`번호 ${txt.split('\n').length}개를 복사했어요. 문자 보낼 곳에 붙여 넣으세요`); }
      catch (e) { openModal('번호 복사', `<p class="a-help">아래 칸을 길게 눌러 전체 선택한 뒤 복사해 주세요.</p><textarea style="width:100%;height:50vh;font-size:16px" readonly>${esc(txt)}</textarea>`, { wide: true }); }
    },
    a7PersonCsv(el) {
      const R = rows('all').filter((r) => r.key === el.dataset.k), u = userIndex().get(el.dataset.k);
      if (!R.length) return toast('기록이 없어요', 'err');
      download(`${R[0].a.name}_수강이력_${today()}.csv`, toCSV(csvOf(R.map((r) => [r.a.name, tel(r.a.phone), aptNm(r.a.aptId), r.a.dong || '', r.a.ho || '', r.month, r.name, (r.p && r.p.instructor) || '', (ST[r.a.status] || [r.a.status])[0], r.a.waitingOrder || '', String(r.a.createdAt || '').slice(0, 16).replace('T', ' '), u ? '가입' : '', consentOf(u) ? '동의' : '']))), 'text/csv');
    },
    a7CopyOpen() { copyModal(); },
    a7Print() { printSheet(); },
    a7Help() { helpModal(); },
    a7Voice() { closeModal(); setTimeout(voiceModal, 120); },
    a7HelpSet() {
      const S = db().settings || {}; closeModal();
      setTimeout(() => openModal('상담 연락처 정하기', `<form data-form="a7HelpSet" id="a7hF" class="form">
        <label>카카오톡 상담 주소<input name="kk" value="${esc(S.helpKakao || '')}" placeholder="https://pf.kakao.com/... 또는 https://open.kakao.com/..."></label>
        <label>상담 전화번호<input name="ph" value="${esc(S.helpPhone || '')}" placeholder="예: 010-0000-0000" inputmode="tel"></label>
        <p class="fine">정하면 관리자·강사 화면의 "도움·의견" 창에 버튼이 생겨요. 비워 두면 버튼이 숨겨져요.</p>
      </form>`, { sheet: true, footer: '<button class="btn primary block" type="submit" form="a7hF">저장</button>' }), 120);
    },
  });
  Object.assign(App.CHANGE, {
    a7Chk(el) { K.setF(el.dataset.k, el.checked); K.setF('a7lim', 200); App.refresh(); },
    a7Month(el) { if (!el.value) return; K.setF(el.dataset.k, el.value); App.refresh(); },
    a7CpFrom(el) { if (!el.value) return; K.setF('a7cpFrom', el.value); copyModal(); },
  });
  Object.assign(App.FORM, {
    a7Copy(f) {
      const from = f.from || thisM(), to = addM(from, 1);
      const pIds = Object.keys(f).filter((k) => k.startsWith('p_')).map((k) => k.slice(2));
      const aIds = Object.keys(f).filter((k) => k.startsWith('a_')).map((k) => k.slice(2));
      if (!pIds.length) return toast('복사할 수업을 하나 이상 골라 주세요', 'err');
      if (!aIds.length) return toast('만들 단지를 하나 이상 골라 주세요', 'err');
      const now = new Date().toISOString(); let made = 0, skip = 0;
      aIds.forEach((aid) => pIds.forEach((pid) => {
        const p = byId('liteProgs', pid); if (!p) return;
        const nm = bumpName(p.name, from, to);
        if (L('liteProgs').some((x) => x.aptId === aid && x.name === nm)) { skip++; return; }
        const c = JSON.parse(JSON.stringify(p));
        delete c.cwId; delete c._setCurrent;
        Object.assign(c, { id: uid('lp'), aptId: aid, name: nm, group: bumpName(p.group || '', from, to), current: 0, hidden: true, status: 'open',
          applyStart: shiftDate(p.applyStart, 1), applyEnd: shiftDate(p.applyEnd, 1), createdAt: now, updatedAt: '', copiedFrom: p.id });
        if (aid !== p.aptId) c.trainerId = '';
        L('liteProgs').push(c); made++;
      }));
      if (!made) return toast(skip ? '이미 같은 이름의 수업이 있어서 새로 만들지 않았어요' : '만든 수업이 없어요', 'err');
      save(); closeModal(); App.refresh();
      toast(`${mLabel(to)} 수업 ${made}개를 숨김 상태로 만들었어요${skip ? ` (이미 있는 ${skip}개는 건너뜀)` : ''}. 확인한 뒤 "보이기"를 눌러 주세요`);
    },
    a7Voice(f) {
      const me = App.me || {}, body = String(f.body || '').trim(); if (!body) return toast('내용을 적어 주세요', 'err');
      L('complaints').push({ id: uid('cp'), kind: 'it', aptId: cur() || me.aptId || '', userId: me.id || '', category: '앱 의견', title: `[${f.cat || '의견'}] ` + body.slice(0, 30), body, status: '접수', reply: '', createdAt: new Date().toISOString(), from: 'help' });
      save(); closeModal(); toast('의견을 보냈어요. 고맙습니다');
    },
    a7HelpSet(f) {
      const kk = String(f.kk || '').trim(), ph = String(f.ph || '').trim();
      if (kk && !/^https:\/\/(pf|open)\.kakao\.com\//.test(kk)) return toast('카카오톡 주소는 https://pf.kakao.com/ 또는 https://open.kakao.com/ 으로 시작해야 해요', 'err');
      db().settings = Object.assign(db().settings || {}, { helpKakao: kk, helpPhone: ph });
      save(); closeModal(); toast('상담 연락처를 저장했어요');
    },
  });

  if (window.U7Notis) App.ACT.aNotis = function () { window.U7Notis(50, true); };
  try { autoShort(); } catch (e) { console.error(e); }
  window.Admin7 = { progMonth, person, autoShort };
  try { App.refresh(); } catch (e) {}
})();
