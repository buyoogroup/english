/* 회원 뽑기(달별 수강자·재등록 대상), 한 사람 전체 이력, 다음 달로 복사, 시간표 인쇄, 도움·의견, 새 단지 짧은 주소 */
(function () {
  if (!window.Admin || !window.AdminKit || window.Admin7) return;
  const K = window.AdminKit, KEY = 'apthome_admin_apt';
  // 정산 화면은 총괄관리자면 전체 단지부터 보여 줘요(단지 관리자는 자기 단지)
  const bsDef = () => { const m = App.me || {}; return m.role === 'admin' ? 'all' : 'apt'; };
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
.a7-tabs2{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:4px;padding:4px;margin:0 0 12px;border-radius:14px;background:#eef3f8}
.a7-tabs2 button{height:44px;border:0;border-radius:11px;background:transparent;font-size:15px;font-weight:800;color:#3d5168;white-space:nowrap;cursor:pointer;padding:0 2px}
.a7-tabs2 button.on{background:#fff;color:#0b5cad;box-shadow:0 2px 6px rgba(15,29,51,.1)}
.a7-bar{display:flex;flex-wrap:wrap;gap:8px;align-items:center;margin:0 0 10px}
.a7-seg.sm{gap:0;border:1.5px solid #c9d9ea;border-radius:11px;overflow:hidden;background:#fff;flex-wrap:nowrap}
.a7-seg.sm button{height:40px;padding:0 12px;border:0;border-radius:0;border-left:1px solid #e4eaf1;font-size:14px;display:inline-flex;align-items:center;justify-content:center}
.a7-seg.sm button:first-child{border-left:0}
.a7-month.sm{height:40px}
.a7-warn.sm,.a7-okline.sm{font-size:14px;padding:8px 12px;margin:0 0 12px}
.a7-tabs{display:flex;gap:6px;flex-wrap:wrap;margin:0 0 14px}
.a7-tabs button{height:50px;padding:0 18px;border-radius:14px;border:1.5px solid #c9d9ea;background:#fff;font-size:16px;font-weight:800;color:#344054;cursor:pointer}
.a7-tabs button.on{background:#0f1d33;border-color:#0f1d33;color:#fff}
.a7-warn{display:flex;gap:8px;align-items:flex-start;margin:12px 0 0;padding:12px 14px;border-radius:12px;background:#fef0c7;color:#93370d;font-size:15px;font-weight:700;word-break:keep-all}
.a7-okline{display:flex;gap:8px;align-items:center;margin:12px 0 0;padding:12px 14px;border-radius:12px;background:#dcfae6;color:#067647;font-size:15px;font-weight:700}
.a7-kpis{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:10px}
.a7-kpis div{background:#f5f8fb;border-radius:14px;padding:14px}
.a7-kpis small{display:block;font-size:13.5px;color:#4b5b70;font-weight:700}
.a7-kpis b{display:block;font-size:22px;color:#0f1d33;margin:4px 0 2px}
.a7-kpis span{font-size:13px;color:#667085}.a7-kpis span.up{color:#067647;font-weight:700}.a7-kpis span.down{color:#b42318;font-weight:700}
.a7-msg{width:100%;margin-top:12px;border:1.5px solid #c9d9ea;border-radius:12px;padding:12px;font-size:15px;font-family:inherit;line-height:1.5}
.a7-ready{display:flex;align-items:center;justify-content:space-between;gap:14px;flex-wrap:wrap;background:#dcfae6;border:1.5px solid #75e0a7;border-radius:18px;padding:16px 18px;margin:0 0 16px}
.a7-ready b{display:flex;align-items:center;gap:6px;font-size:17px;color:#067647}
.a7-ready span{display:block;font-size:14.5px;color:#085d3a;margin-top:4px;word-break:keep-all}
.a7-ready button{height:48px;padding:0 18px;border-radius:12px;border:0;background:#067647;color:#fff;font-size:15.5px;font-weight:800;cursor:pointer;display:inline-flex;align-items:center;gap:6px}
.a7-his[disabled]{opacity:.45;cursor:default}
@media(max-width:700px){.a7-kpis{grid-template-columns:1fr 1fr}.a7-tabs button{flex:1 1 45%;padding:0 10px;font-size:15px}}
.a7-help{display:inline-flex;align-items:center;gap:6px;height:42px;padding:0 14px;border-radius:999px;border:1.5px solid #c9d9ea;background:#fff;color:#0f1d33;font-size:15px;font-weight:800;cursor:pointer;white-space:nowrap;margin-right:6px}
@media(max-width:700px){.a7-help span{display:none}.a7-help{padding:0 10px}}
.a7-hopt{display:flex;flex-direction:column;gap:10px}
.a7-hopt a,.a7-hopt button{display:flex;align-items:center;gap:12px;min-height:60px;padding:0 18px;border-radius:14px;border:1.5px solid #c9d9ea;background:#fff;font-size:17px;font-weight:800;color:#0f1d33;text-decoration:none;cursor:pointer;text-align:left}
.a7-hopt .k{background:#fee500;border-color:#fee500;color:#191919}
.a7-hopt small{display:block;font-size:13.5px;font-weight:600;color:#4b5b70}
@media(max-width:700px){.a7-kv{grid-template-columns:1fr}.a7-tbl .hide-m{display:none}.a7-row>b{min-width:0;width:100%}
  .a7-tbl[data-lab],.a7-tbl[data-lab] tbody{display:block}
  .a7-tbl[data-lab] thead{display:none}
  .a7-tbl[data-lab] tr{display:flex;flex-wrap:wrap;column-gap:14px;padding:12px 2px;border-bottom:1px solid #e4eaf1}
  .a7-tbl[data-lab] td{flex:1 1 100%;min-width:0}
  .a7-tbl[data-lab] td.a7-ti{order:-1}
  .a7-tbl[data-lab] td.a7-half{flex:0 0 auto;justify-content:flex-start;gap:6px}
  .a7-tbl[data-lab] td .a7-v{min-width:0;text-align:right}
  .a7-tbl[data-lab] tr:last-child{border-bottom:0}
  .a7-tbl[data-lab] td{display:flex!important;flex-direction:row!important;justify-content:space-between;align-items:center;gap:12px;padding:4px 0!important;border:0;text-align:right!important;white-space:normal!important;word-break:keep-all}
  .a7-tbl[data-lab] td[data-l]::before{content:attr(data-l);flex:none;color:#667085;font-size:14.5px;font-weight:700;text-align:left}
  .a7-tbl[data-lab] td.a7-ti{justify-content:flex-start;text-align:left!important;padding-bottom:6px!important}
  .a7-tbl[data-lab] td.a7-ti::before{display:none}
  .a7-tbl[data-lab] td.a7-ti b{font-size:17px}
  .a7-tbl[data-lab] td.a7-act{display:block!important;padding-top:8px!important}
  .a7-tbl[data-lab] td.a7-act::before{display:none}
  .a7-tbl[data-lab] td.a7-act button{width:100%;min-height:46px;margin:4px 0 0}
  .a7-tbl[data-lab] td.a7-span{justify-content:flex-end}
  .a7-tbl[data-lab] td:empty{display:none!important}}
`;
    document.head.appendChild(st);
  }
  // 휴대폰에서 표가 옆으로 잘리지 않게: 칸마다 제목을 붙여 두고, 좁은 화면에서는 줄을 카드처럼 세로로 보여 줘요
  const TITLE_COL = /^(단지|강사|수업|이름|프로그램|회원)$/, HALF = /^(동|호)$/;
  function labelTbls() {
    document.querySelectorAll('.a7-tbl:not([data-lab])').forEach((t) => {
      const hs = [...t.querySelectorAll('thead th')].map((x) => x.textContent.trim());
      t.querySelectorAll('tbody tr').forEach((tr) => {
        let i = 0, ti = false;
        [...tr.children].forEach((td) => {
          const span = td.colSpan || 1;
          if (span > 1) td.classList.add('a7-span');
          else if (!hs[i]) { if (td.querySelector('button,a')) td.classList.add('a7-act'); }
          else if (!ti && i < 3 && TITLE_COL.test(hs[i])) { td.classList.add('a7-ti'); ti = true; }
          else {
            td.dataset.l = hs[i];
            if (HALF.test(hs[i])) td.classList.add('a7-half');
            // 글자와 작은 글씨가 따로 흩어지지 않게 한 덩어리로 묶어요
            if (td.childNodes.length > 1 && !td.querySelector('input,select,textarea,button')) td.innerHTML = `<span class="a7-v">${td.innerHTML}</span>`;
          }
          i += span;
        });
      });
      t.dataset.lab = '1';
    });
  }
  let labQ = 0;
  new MutationObserver(() => { if (labQ) return; labQ = requestAnimationFrame(() => { labQ = 0; labelTbls(); }); }).observe(document.body, { childList: true, subtree: true });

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
    if (window.AHWhoOk) list = list.filter((o) => AHWhoOk(o.u && (o.u.role || 'resident') === 'resident' ? o.u : (o.items[0] && o.items[0].a) || {}));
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
        <td class="hide-m" style="white-space:nowrap">${o.dong ? esc(o.dong) + '동 ' + esc(o.ho || '') + '호' : (o.u && o.u.outsider === true) || o.items.some((r) => r.a.outsider) ? '<span class="out-chip">외부 회원</span>' : '-'}</td>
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
        ${window.AHWhoSeg && AHWhoSeg('pick', '', null) ? `<div class="a7-row"><b>회원 구분</b>${AHWhoSeg('pick', '', null)}</div>` : ''}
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
    const dongho = (u && u.outsider === true) ? '외부 회원' + (window.AHOut && u.region ? ' · ' + AHOut.regionText(u.region) : '') : (u && u.dong) ? `${u.dong}동 ${u.ho || ''}호` : (f.dong ? `${f.dong}동 ${f.ho || ''}호` : (f.outsider ? '외부 회원' + (f.region ? ' · ' + f.region : '') : '-'));
    const byM = new Map();
    R.slice().sort((x, y) => (String(y.month) > String(x.month) ? 1 : String(y.month) < String(x.month) ? -1 : 0) || (String(y.a.createdAt || '') > String(x.a.createdAt || '') ? 1 : -1)).forEach((r) => {
      const k = r.month || ''; if (!byM.has(k)) byM.set(k, []); byM.get(k).push(r);
    });
    const ds = (s) => String(s || '').slice(0, 10).replace(/-/g, '.');
    const tl = [...byM.entries()].map(([m, list]) => `<div class="a7-mon"><h4>${icon('calendar', 18)} ${m ? esc(m.replace('-', '년 ').replace(/^(\d+년 )0?/, '$1') + '월') : '달 모름'} <small>${list.filter((r) => r.a.status === 'applied').length}개 수강</small></h4>
      ${list.map((r) => { const s = ST[r.a.status] || ['?', 'gray']; return `<div class="a7-it"><div class="t"><b>${esc(r.name)}</b><small>${esc(aptNm(r.a.aptId))}${r.p && r.p.instructor ? ' · ' + esc(/강사|진$|센터/.test(r.p.instructor) ? r.p.instructor : r.p.instructor + ' 강사') : ''} · 신청 ${ds(r.a.createdAt)}${r.a.memo ? ' · ' + esc(r.a.memo) : ''}</small></div><span class="a7-tag ${s[1]}">${s[0]}${r.a.status === 'waiting' && r.a.waitingOrder ? ' ' + r.a.waitingOrder + '번' : ''}</span></div>`; }).join('')}</div>`).join('');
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
  { const st = document.createElement('style'); st.textContent = `.a7g{margin:4px 0 8px;font-size:17px;font-weight:900;color:#0f1d33}.a7g small{font-size:13.5px;font-weight:700;color:#64748b;margin-left:6px}
.a7to{display:grid;grid-template-columns:repeat(3,1fr);gap:8px;margin-bottom:16px}.a7to label{cursor:pointer}.a7to input{position:absolute;opacity:0;pointer-events:none}
.a7to span{display:grid;place-items:center;min-height:58px;border-radius:14px;border:2px solid #d0d8e2;background:#fff;font-size:19px;font-weight:900;color:#0f1d33}.a7to span small{font-size:12.5px;font-weight:700;color:#64748b}
.a7to input:checked+span{border-color:#1677d2;background:#eef6ff;color:#1677d2}
.a7mh{display:flex;align-items:center;justify-content:space-between;margin:10px 0 6px}.a7mh b{font-size:15px}.a7all{min-height:36px;padding:0 12px;border-radius:10px;border:1.5px solid #1677d2;background:#fff;color:#1677d2;font:inherit;font-size:14px;font-weight:800;cursor:pointer}
.a7more{margin:12px 0 6px}.a7more summary{cursor:pointer;font-size:14.5px;font-weight:700;color:#475467}.a7h{margin:12px 0 0;padding:10px 12px;border-radius:12px;background:#f6f9fc;font-size:14px;line-height:1.6;color:#344054;word-break:keep-all}`; document.head.appendChild(st); }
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
  const SEA = (m) => (m === 12 || m <= 2 ? '겨울' : m <= 5 ? '봄' : m <= 8 ? '여름' : '가을');
  // 이름 바꾸기: "12월" → "1월", 계절이 바뀌면 "겨울" → "봄"
  const bumpTo = (s, from, to) => {
    let out = bumpName(s, from, to);
    const fs = SEA(Number(from.slice(5))), ts = SEA(Number(to.slice(5)));
    if (fs !== ts) out = String(out || '').replace(new RegExp(fs + '(\\s*학기)?'), (a, b) => ts + (b || ''));
    return out;
  };
  // 이름이 그대로면 뒤에 (1월)처럼 달을 붙여 헷갈리지 않게 해요
  const newName = (s, from, to) => { const o = bumpTo(s, from, to); return o === s && from !== to ? `${s} (${Number(to.slice(5))}월)` : o;
  };
  const mDiff = (a, b) => { const [y1, m1] = a.split('-').map(Number), [y2, m2] = b.split('-').map(Number); return (y2 - y1) * 12 + (m2 - m1); };
  function copyModal() {
    const id = cur(), now = thisM();
    const to = K.F('a7cpTo', '') || addM(now, 1);
    const all = L('liteProgs').filter((p) => p.aptId === id);
    const byM = {}; all.forEach((p) => { const m = progMonth(p) || now; (byM[m] = byM[m] || []).push(p); });
    const months = Object.keys(byM).sort().reverse().slice(0, 4);
    const tos = [now, addM(now, 1), addM(now, 2)];
    const ap = byId('apartments', id) || {};
    openModal('지난 수업으로 새로 열기', `<form data-form="a7Copy" id="a7cpF" class="form">
      <p class="a7g">① 몇 월 수업으로 열까요</p>
      <div class="a7to">${tos.map((m) => `<label><input type="radio" name="to" value="${m}" ${m === to ? 'checked' : ''} data-change="a7CpTo"><span>${mLabel(m)}${m === now ? '<small>이번 달</small>' : m === addM(now, 1) ? '<small>다음 달</small>' : ''}</span></label>`).join('')}</div>
      <p class="a7g">② 가져올 수업을 골라 주세요 <small>${esc(ap.name || '')}</small></p>
      ${months.length ? months.map((m) => `<div class="a7mh"><b>${mLabel(m)} 수업 ${byM[m].length}개</b><button type="button" class="a7all" data-m="${m}">이 달 모두</button></div>
        <div class="a7-pick">${byM[m].sort((x, y) => cmp(x.name, y.name)).map((p) => { const nn = newName(p.name, m, to); return `<label><input type="checkbox" name="p_${esc(p.id)}" data-m="${m}"><span><b>${esc(nn)}</b><small>${esc([nn !== p.name && '지금 이름: ' + p.name, p.instructor, p.schedule].filter(Boolean).join(' · '))}</small></span></label>`; }).join('')}</div>`).join('')
        : '<div class="a7-empty" style="padding:20px">가져올 수업이 없어요. 아래 [처음부터 새로 만들기]를 눌러 주세요.</div>'}
      <details class="a7more"><summary>다른 단지에도 같이 만들기</summary><div class="a7-pick" style="max-height:30vh">${L('apartments').slice().sort((x, y) => (y.id === id) - (x.id === id) || cmp(x.name, y.name)).map((a) => `<label><input type="checkbox" name="a_${esc(a.id)}" ${a.id === id ? 'checked' : ''}><span><b>${esc(a.name)}</b>${a.id === id ? '<small>지금 단지</small>' : ''}</span></label>`).join('')}</div></details>
      <p class="a7g">③ 재등록 기간 <small>(선택)</small></p>
      <label class="a7rn">재등록 마감 <input type="datetime-local" name="renewEnd"><small>넣으면 이 시각까지는 지금 그 수업을 듣는 분만 신청하고, 지나면 누구나 신청해요. 비우면 처음부터 누구나 신청해요. 같은 단지에 만드는 수업에만 적용돼요.</small></label>
      <p class="a7h">강사·사진·시간·수강료는 그대로, 신청자는 0명에서 시작해요. 신청 날짜는 고른 달에 맞게 옮겨져요.<br>만든 수업은 <b>숨김</b>으로 생겨요. 이름·날짜를 확인하고 <b>보이기</b>를 누르면 신청을 받아요.</p>
    </form>`, { wide: true, footer: `<button class="btn outline" data-act="lEdit">＋ 처음부터 새로 만들기</button><button class="btn primary" type="submit" form="a7cpF">${icon('copy', 16)} 골라서 만들기</button>` });
    const f = document.getElementById('a7cpF'); if (!f) return;
    f.querySelectorAll('.a7all').forEach((b) => b.onclick = () => { const xs = f.querySelectorAll(`input[data-m="${b.dataset.m}"]`); const on = ![...xs].every((x) => x.checked); xs.forEach((x) => { x.checked = on; }); b.textContent = on ? '이 달 모두 빼기' : '이 달 모두'; });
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
    const cls = new Map();
    L('attendance').forEach((a) => {
      const t = a.createdAt || (a.date ? a.date + 'T' + (a.time || '00:00') : '');
      if (a.kind === 'class') { if (a.userId) cls.set(a.userId, (cls.get(a.userId) || 0) + 1); if (a.by) { const b = scan.get(a.by) || { n: 0, last: '' }; b.n++; if (t > b.last) b.last = t; scan.set(a.by, b); } return; }
      const o = att.get(a.userId) || { n: 0, last: '' }; o.n++; if (t > o.last) o.last = t; att.set(a.userId, o);
      if (a.by) { const b = scan.get(a.by) || { n: 0, last: '' }; b.n++; if (t > b.last) b.last = t; scan.set(a.by, b); }
    });
    IX = { appsBy, appsByProg, att, scan, cls }; IXt = Date.now(); return IX;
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
        const tids = (p.trainerIds && p.trainerIds.length) ? p.trainerIds : p.trainerId ? [p.trainerId] : [];
        const hit = tids.length ? tids.includes(u.id) : (!!nz(p.instructor) && keys.some((k) => nz(p.instructor).includes(k) || k.includes(nz(p.instructor))));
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
    const cn = ix.cls.get(u.id) || 0;
    out.push(`<span>총 이용 <b>${(at ? at.n : 0) + apps + cn}회</b><small style="color:#667085">(출입 ${at ? at.n : 0} · 신청 ${apps}${cn ? ' · 수업 출석 ' + cn : ''})</small></span>`);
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


  /* ---------- 정산·부과: GX 수강료 정산 내역서, 매출, 강사 급여, 확정 안내 ---------- */
  const won = (n) => (Math.round(Number(n) || 0)).toLocaleString() + '원';
  const priceOf = (r) => Number(r.p ? r.p.price : r.a.progPrice) || 0;
  const insOf = (r) => { const p = r.p; if (r.a && r.a.trainerId) { const t0 = byId('users', r.a.trainerId); if (t0 && t0.name) return t0.name; } const tl = p ? ((p.trainerIds && p.trainerIds.length) ? p.trainerIds : p.trainerId ? [p.trainerId] : []) : []; if (tl.length) { const nm = tl.map((id) => (byId('users', id) || {}).name).filter(Boolean); if (nm.length) return nm.join(', '); } return String((p ? p.instructor : r.a.progIns) || '').trim() || '강사 미정'; };
  const rate = () => { const v = Number((db().settings || {}).shareRate); return isFinite(v) && v >= 0 ? v : 10; };
  const nowK = () => new Date(Date.now() + 9 * 36e5).toISOString().slice(0, 16);
  const isClosed = (p) => p.status === 'closed' || (p.applyEnd && String(p.applyEnd).slice(0, 16) < nowK());
  function billData(scope, month) {
    const R = rows(scope).filter((r) => r.month === month);
    const ok = R.filter((r) => r.a.status === 'applied' || r.a.status === 'confirmed' || r.a.status === 'paid');
    const progs = L('liteProgs').filter((p) => (scope === 'all' || p.aptId === scope) && progMonth(p) === month);
    return { R, ok, progs, open: progs.filter((p) => !p.hidden && !isClosed(p)), wait: R.filter((r) => r.a.status === 'waiting').length, can: R.filter((r) => r.a.status === 'cancelled').length };
  }
  function households(ok) {
    const H = new Map();
    ok.filter((r) => priceOf(r) > 0).forEach((r) => {
      const d = String(r.a.dong || '').trim(), h = String(r.a.ho || '').trim();
      const k = d && h ? d + '|' + h : 'x|' + keyOf(r.a.name, r.a.phone);
      let o = H.get(k); if (!o) { o = { dong: d, ho: h, names: new Set(), items: [], sum: 0, apt: r.a.aptId }; H.set(k, o); }
      o.names.add(r.a.name); o.items.push(r); o.sum += priceOf(r);
    });
    return [...H.values()].sort((x, y) => (!x.dong - !y.dong) || cmp(x.dong, y.dong) || cmp(x.ho, y.ho));
  }
  const MSEG = [['last', '지난달'], ['this', '이번 달'], ['next', '다음 달']];
  function billMonth() { const m = K.F('a7bm', 'this'), tm = thisM(); return m === 'last' ? addM(tm, -1) : m === 'next' ? addM(tm, 1) : m === 'this' ? tm : (K.F('a7bmPick', '') || tm); }
  function billPage() {
    const id = cur(), ap = byId('apartments', id) || {}, month = billMonth();
    const tab = K.F('a7bt', 'bill'), scopeAll = K.F('a7bs', bsDef()) === 'all' && tab !== 'notice';
    const scope = scopeAll ? 'all' : id;
    const seg = (k, v, opts) => `<div class="a7-seg">${opts.map(([val, lab]) => `<button class="${v === val ? 'on' : ''}" data-act="a7Set" data-k="${k}" data-v="${val}">${lab}</button>`).join('')}</div>`;
    const D = billData(scope, month);
    const TABS = [['bill', '정산 내역서'], ['sales', '매출'], ['pay', '강사 급여'], ['notice', '수강 안내']];
    const mv = K.F('a7bm', 'this');
    const head = `
      <div class="a7-tabs2">${TABS.map(([k, l]) => `<button class="${tab === k ? 'on' : ''}" data-act="a7Set" data-k="a7bt" data-v="${k}">${l}</button>`).join('')}</div>
      <div class="a7-bar">
        <div class="a7-seg sm">${MSEG.map(([val, lab]) => `<button class="${mv === val ? 'on' : ''}" data-act="a7Set" data-k="a7bm" data-v="${val}">${lab}</button>`).join('')}<button class="${mv === 'pick' ? 'on' : ''}" data-act="a7Set" data-k="a7bm" data-v="pick" aria-label="달 고르기">${icon('calendar', 16)}</button></div>
        ${mv === 'pick' ? `<input type="month" class="a7-month sm" value="${esc(month)}" data-change="a7Month" data-k="a7bmPick" aria-label="달 고르기">` : ''}
        ${tab === 'notice' ? '' : `<div class="a7-seg sm">${[['apt', esc(ap.name || '이 단지')], ['all', '전체 단지']].map(([v, l]) => `<button class="${(scopeAll ? 'all' : 'apt') === v ? 'on' : ''}" data-act="a7Set" data-k="a7bs" data-v="${v}">${l}</button>`).join('')}</div>`}
      </div>
      ${D.open.length ? `<p class="a7-warn sm">${icon('alert', 16)} ${mLabel(month)} 수업 중 아직 접수 중인 수업이 ${D.open.length}개 있어요. 마감 뒤 다시 확인하면 인원이 바뀔 수 있어요.</p>` : D.progs.length ? `<p class="a7-okline sm">${icon('check', 16)} ${mLabel(month)} 수업 ${D.progs.length}개 접수가 모두 마감됐어요.</p>` : ''}`;
    let body = '';
    if (tab === 'bill') body = billTab(scope, month, D, ap);
    else if (tab === 'sales') body = salesTab(scope, month, D);
    else if (tab === 'pay') body = payTab(scope, month, D);
    else body = noticeTab(id, month, D, ap);
    return K.shell('bill', '정산·부과', head + body);
  }
  function billTab(scope, month, D, ap) {
    if (scope === 'all') {
      const aps = L('apartments').filter((a) => !a.test && !a.ended).sort((x, y) => (Number(x.order) || 999) - (Number(y.order) || 999));
      const rowsH = aps.map((a) => { const d = billData(a.id, month), hh = households(d.ok), sum = hh.reduce((n, h) => n + h.sum, 0); const done = ((db().settings || {}).billLog || {})[a.id + '|' + month];
        return d.progs.length ? `<tr><td><b>${esc(a.name)}</b></td><td>${hh.length}세대</td><td><b>${won(sum)}</b></td><td>${d.open.length ? `<span class="a7-tag amber">접수 중 ${d.open.length}</span>` : '<span class="a7-tag green">마감</span>'}${done ? ' <span class="a7-tag blue">보냄</span>' : ''}</td><td><button class="a7-his" data-act="a7BillApt" data-id="${esc(a.id)}">내역서 보기</button></td></tr>` : ''; }).join('');
      return `<div class="a7-box" style="padding:8px 12px">${rowsH ? `<table class="a7-tbl"><thead><tr><th>단지</th><th>부과 세대</th><th>부과 금액</th><th>상태</th><th></th></tr></thead><tbody>${rowsH}</tbody></table>` : `<div class="a7-empty">${mLabel(month)} 수업이 있는 단지가 없어요</div>`}</div>`;
    }
    const hh = households(D.ok), sum = hh.reduce((n, h) => n + h.sum, 0), noDH = hh.filter((h) => !h.dong || !h.ho).length;
    const free = D.ok.filter((r) => priceOf(r) <= 0).length;
    const done = ((db().settings || {}).billLog || {})[scope + '|' + month];
    return `<div class="a7-box">
        <p class="a7-say">${esc(ap.name || '')} ${mLabel(month)} 수강료 관리비 부과: ${hh.length}세대 · ${won(sum)}<small>수강 확정 ${D.ok.length}건 기준 · 대기 ${D.wait}건과 취소 ${D.can}건은 빼고 계산했어요${free ? ` · 무료 수업 ${free}건 제외` : ''}${done ? ` · ${fmtT(done)}에 내보냄` : ''}</small></p>
        ${noDH ? `<p class="a7-warn">${icon('alert', 18)} 동·호가 없는 분이 ${noDH}명 있어요. 표 맨 위에 있으니 관리사무소에 보내기 전에 확인해 주세요.</p>` : ''}
        <div class="a7-big"><button class="p" data-act="a7BillPdf">${icon('download', 20)} PDF로 저장</button><button class="o" data-act="a7BillPrint">${icon('print', 20)} 인쇄하기</button><button class="o" data-act="a7BillView">${icon('eye', 20)} 미리 보기</button><button class="o" data-act="a7BillCsv">${icon('download', 20)} 엑셀</button></div>
        <p class="a-help" style="margin:12px 0 0;display:block">${icon('help', 15)} 정산 내역서(1쪽 정산 요약 + 붙임 세대별 명세)로 나오고, 대표이사 직인이 자동으로 찍혀요. "PDF로 저장"을 누르면 파일이 바로 내려받아지고, 그대로 관리사무소에 카톡·메일로 보내면 돼요.</p>
      </div>
      <div class="a7-box" style="padding:8px 12px">${hh.length ? `<table class="a7-tbl"><thead><tr><th>동</th><th>호</th><th>이름</th><th>수업</th><th style="text-align:right">금액</th></tr></thead><tbody>
        ${hh.map((h) => `<tr${!h.dong || !h.ho ? ' style="background:#fff6f5"' : ''}><td>${esc(h.dong) || '<b style="color:#b42318">없음</b>'}</td><td>${esc(h.ho) || '<b style="color:#b42318">없음</b>'}</td><td><b>${[...h.names].map(esc).join(', ')}</b></td><td class="a7-pg">${h.items.map((r) => `${esc(r.name)} <small style="color:#667085">${won(priceOf(r))}</small>`).join('<br>')}</td><td style="text-align:right;white-space:nowrap"><b>${won(h.sum)}</b></td></tr>`).join('')}
        <tr><td colspan="4" style="text-align:right"><b>합계</b></td><td style="text-align:right;white-space:nowrap"><b>${won(sum)}</b></td></tr></tbody></table>` : `<div class="a7-empty">${mLabel(month)}에 부과할 수강료가 없어요</div>`}</div>`;
  }
  function salesTab(scope, month, D) {
    const r = rate(), prev = billData(scope, addM(month, -1));
    const sum = (list) => list.reduce((n, x) => n + priceOf(x), 0);
    const total = sum(D.ok), ptotal = sum(prev.ok), diff = total - ptotal;
    let byApt = '';
    if (scope === 'all') {
      const aps = L('apartments').filter((a) => !a.test).sort((x, y) => (!!x.ended - !!y.ended) || (Number(x.order) || 999) - (Number(y.order) || 999));
      byApt = aps.map((a) => { const ok = D.ok.filter((x) => x.a.aptId === a.id), s2 = sum(ok); return ok.length ? `<tr><td><b>${esc(a.name)}</b></td><td>${ok.length}건</td><td><b>${won(s2)}</b></td><td>${won(s2 * r / 100)}</td><td>${won(s2 - s2 * r / 100)}</td></tr>` : ''; }).join('');
    }
    const byProg = new Map(); D.ok.forEach((x) => { const k = (scope === 'all' ? aptNm(x.a.aptId) + ' · ' : '') + x.name; const o = byProg.get(k) || { n: 0, s: 0, ins: insOf(x) }; o.n++; o.s += priceOf(x); byProg.set(k, o); });
    const progRows = [...byProg.entries()].sort((a, b) => b[1].s - a[1].s).map(([k, o]) => `<tr><td>${esc(k)}</td><td>${esc(o.ins)}</td><td>${o.n}명</td><td><b>${won(o.s)}</b></td></tr>`).join('');
    return `<div class="a7-box">
        <div class="a7-kpis"><div><small>${mLabel(month)} 수강료 합계</small><b>${won(total)}</b><span class="${diff >= 0 ? 'up' : 'down'}">지난달보다 ${diff >= 0 ? '+' : ''}${won(diff)}</span></div>
          <div><small>수강 확정</small><b>${D.ok.length}건</b><span>지난달 ${prev.ok.length}건</span></div>
          <div><small>단지 몫(${r}%)</small><b>${won(total * r / 100)}</b><span>수강 인원과 관계없이 우선 배분</span></div>
          <div><small>회사 몫</small><b>${won(total - total * r / 100)}</b><span>강사 급여 지급 전</span></div></div>
        <div class="a7-row" style="margin-top:14px"><b>단지 몫 비율</b><input type="number" class="a7-month" style="width:110px" min="0" max="100" step="0.5" value="${r}" data-change="a7Rate" aria-label="단지 몫 비율"> %<div style="flex:1"></div><button class="a7-his" data-act="a7SalesCsv">${icon('download', 16)} 엑셀로 받기</button></div>
      </div>
      ${byApt ? `<div class="a7-box" style="padding:8px 12px"><table class="a7-tbl"><thead><tr><th>단지</th><th>수강</th><th>수강료</th><th>단지 몫</th><th>회사 몫</th></tr></thead><tbody>${byApt}</tbody></table></div>` : ''}
      <div class="a7-box" style="padding:8px 12px">${progRows ? `<table class="a7-tbl"><thead><tr><th>수업</th><th>강사</th><th>인원</th><th>수강료</th></tr></thead><tbody>${progRows}</tbody></table>` : `<div class="a7-empty">${mLabel(month)} 매출이 없어요</div>`}</div>`;
  }
  const PAYM = { pct: '수강료의 %', head: '수강생 1명당', prog: '수업 1개당(한 달)' };
  function payCalc(o, rule) { const v = Number(rule.v) || 0; return rule.mode === 'pct' ? o.s * v / 100 : rule.mode === 'head' ? o.n * v : rule.mode === 'prog' ? o.progs.size * v : 0; }
  function payList(D) {
    const P = new Map();
    D.ok.forEach((x) => { const k = insOf(x); const o = P.get(k) || { n: 0, s: 0, progs: new Set(), apts: new Set(), ids: new Set() }; o.n++; o.s += priceOf(x); o.progs.add(x.a.progId); o.apts.add(aptNm(x.a.aptId)); P.set(k, o); });
    const month = D.R[0] ? D.R[0].month : '';
    L('attendance').forEach((a) => { if (a.kind !== 'class' || String(a.date || '').slice(0, 7) !== month) return; P.forEach((o) => { if (o.progs.has(a.progId)) o.att = (o.att || 0) + 1; }); });
    return [...P.entries()].sort((a, b) => cmp(a[0], b[0]));
  }
  function payTab(scope, month, D) {
    const S = db().settings || {}, rule = S.payRule || { mode: '', v: 0 }, ov = S.payOver || {};
    const list = payList(D);
    const rowsH = list.map(([k, o]) => { const rr = ov[k] ? Object.assign({}, rule, ov[k]) : rule; const pay = payCalc(o, rr);
      return `<tr><td><b>${esc(k)}</b><small style="display:block;color:#667085">${[...o.apts].map(esc).join(', ')}</small></td><td>${o.progs.size}개</td><td>${o.n}명</td><td>${o.att ? o.att + '번' : '-'}</td><td>${won(o.s)}</td><td style="white-space:nowrap">${rr.mode ? `<b>${won(pay)}</b>${ov[k] ? '<small style="display:block;color:#175cd3">따로 정한 기준</small>' : ''}` : '<span style="color:#98a2b3">기준 필요</span>'}</td><td style="white-space:nowrap"><button class="a7-his" data-act="a7PayOne" data-k="${esc(k)}">기준</button> <button class="a7-his" data-act="a7Contract" data-k="${esc(k)}" data-apts="${esc([...o.apts].join(', '))}" data-progs="${esc([...o.progs].map((id) => progName(byId('liteProgs', id) || { name: '' })).filter(Boolean).join(', '))}" data-pay="${rr.mode ? Math.round(pay) : ''}">계약서</button></td></tr>`; }).join('');
    const tot = list.reduce((n, [k, o]) => n + (rule.mode || ov[k] ? payCalc(o, ov[k] ? Object.assign({}, rule, ov[k]) : rule) : 0), 0);
    return `<div class="a7-box">
        <p class="a7-say">${mLabel(month)} 강사 급여: ${list.length}명 · ${won(tot)}<small>${rule.mode ? `기본 기준: ${PAYM[rule.mode]} ${rule.mode === 'pct' ? rule.v + '%' : won(rule.v)}` : '아직 급여 기준이 없어요. 아래 "기본 기준 정하기"를 눌러 주세요'} · 출석은 강사가 출석 체크한 횟수예요</small></p>
        <div class="a7-big"><button class="o" data-act="a7PayRule">${icon('settings', 20)} 기본 기준 정하기</button><button class="p" data-act="a7PayCsv">${icon('download', 20)} 급여표 엑셀</button></div>
      </div>
      <div class="a7-box" style="padding:8px 12px">${rowsH ? `<table class="a7-tbl"><thead><tr><th>강사</th><th>수업</th><th>수강생</th><th>출석 체크</th><th>수강료</th><th>지급액</th><th></th></tr></thead><tbody>${rowsH}</tbody></table>` : `<div class="a7-empty">${mLabel(month)}에 수업한 강사가 없어요</div>`}</div>`;
  }
  function noticeTab(id, month, D, ap) {
    const U = userIndex(), progs = D.progs.filter((p) => !p.hidden);
    const rowsH = progs.map((p) => { const ok = D.ok.filter((r) => r.a.progId === p.id), users = ok.filter((r) => U.get(r.key)).length;
      return `<tr><td><b>${esc(progName(p))}</b><small style="display:block;color:#667085">${esc(p.schedule || '')}</small></td><td>${ok.length}명</td><td>${isClosed(p) ? '<span class="a7-tag green">마감</span>' : '<span class="a7-tag amber">접수 중</span>'}</td><td>${p.confirmNoticeAt ? `<span class="a7-tag blue">${fmtT(p.confirmNoticeAt)} 보냄</span>` : `<button class="a7-his" data-act="a7Notice" data-id="${esc(p.id)}" ${users ? '' : 'disabled'}>앱 알림 ${users}명</button>`}</td></tr>`; }).join('');
    const msg = `[아파트홈] ${ap.name || ''} ${Number(month.slice(5))}월 GX 수강이 확정되었습니다. 수업 시간은 아파트홈 앱의 프로그램 화면에서 확인해 주세요. 수강료는 관리비로 부과됩니다.`;
    return `<div class="a7-box">
        <p class="a7-say">${esc(ap.name || '')} ${mLabel(month)} 수강 확정 안내<small>앱 알림은 아파트홈에 가입한 분께만 가요. 문자로도 보내려면 알리고용 엑셀을 받아 올리세요.</small></p>
        <div class="a7-big"><button class="o" data-act="a7AligoCsv">${icon('download', 20)} 알리고용 번호 엑셀</button><button class="o" data-act="a7CopyMsg">${icon('copy', 20)} 안내 문구 복사</button></div>
        <textarea id="a7msg" class="a7-msg" rows="3">${esc(msg)}</textarea>
      </div>
      <div class="a7-box" style="padding:8px 12px">${rowsH ? `<table class="a7-tbl"><thead><tr><th>수업</th><th>확정</th><th>접수</th><th>앱 알림</th></tr></thead><tbody>${rowsH}</tbody></table>` : `<div class="a7-empty">${mLabel(month)} 수업이 없어요</div>`}</div>`;
  }
  // GX 수강료 정산 내역서(관리비 부과 요청): 1쪽 정산 요약 + 붙임 세대별 명세, 대표이사 직인 자동, 인쇄와 PDF 저장
  async function sealImg() { if (window.__ahSeal !== undefined) return window.__ahSeal; try { const j = await AH.fn('lite', { op: 'seal' }); window.__ahSeal = (j && j.png) || ''; } catch (e) { window.__ahSeal = ''; } return window.__ahSeal; }
  async function billDoc(mode) {
    const id = cur(), ap = byId('apartments', id) || {}, month = billMonth(), D = billData(id, month), hh = households(D.ok), sum = hh.reduce((n, h) => n + h.sum, 0);
    if (!hh.length) return toast('부과할 수강료가 없어요', 'err');
    const w = window.open('', '_blank'); if (!w) return toast('팝업이 막혔어요. 브라우저 주소창 오른쪽에서 팝업을 허용해 주세요', 'err');
    try { w.document.write('<p style="font:16px sans-serif;padding:24px">정산 내역서를 만드는 중…</p>'); } catch (e) {}
    const SEAL = await sealImg();
    const y = month.slice(0, 4), m = Number(month.slice(5)), d = new Date(), ds = `${d.getFullYear()}. ${d.getMonth() + 1}. ${d.getDate()}.`;
    const docNo = `SR-${month.replace('-', '')}-${String((window.AH_SHORT && AH_SHORT[id]) || 'AP').toUpperCase()}`;
    const cls = (n) => String(n || '').replace(/^\s*(\d{2}\s*\/\s*)?\d{1,2}\s*월\s*/, '').trim() || String(n || '');
    const rt = rate(), share = Math.round(sum * rt / 100);
    const by = new Map(); D.ok.filter((r) => priceOf(r) > 0).forEach((r) => { const k = cls(r.name); const o = by.get(k) || { n: 0, p: priceOf(r), s: 0 }; o.n++; o.s += priceOf(r); by.set(k, o); });
    const progRows = [...by.entries()].sort((a, b) => b[1].s - a[1].s);
    // 붙임 쪽 나누기: 한 쪽에 25줄 정도(두 줄로 넘어가는 이름·수업은 그만큼 더 셈), 아래 쪽 번호 줄과 겹치지 않게
    const pages = []; let cur2 = [], units = 0; const PER = 25;
    const unitOf = (h) => { const nm = [...h.names].join(', ').length; const cl = h.items.reduce((n, r) => n + Math.max(1, Math.ceil(cls(r.name).length / 18)), 0); return Math.max(1, Math.ceil(nm / 10), cl); };
    hh.forEach((h, i) => { const u = unitOf(h); if (units + u > PER && cur2.length) { pages.push(cur2); cur2 = []; units = 0; } cur2.push([i + 1, h]); units += u; });
    if (cur2.length > 1 && units + 1 > PER) { const last = cur2.pop(); pages.push(cur2); cur2 = [last]; }
    if (cur2.length) pages.push(cur2);
    const total = 1 + pages.length;
    const foot = (n) => `<div class="pf"><span>${esc(docNo)}</span><span>(주)선라이즈컨설팅 · GX 수강료 정산 내역서</span><span>${n} / ${total}</span></div>`;
    const title = `${ap.name || ''} ${y}년 ${m}월 GX 수강료 정산 내역서`;
    const lastD = new Date(Number(y), m, 0).getDate();
    const p1 = `<section class="page">
      <header class="lh"><div class="brand"><i></i><div><b>(주)선라이즈컨설팅</b><small>아파트 커뮤니티 GX 프로그램 운영</small></div></div><div class="r">대구시 수성구 상록로16길 41<br>업무 전화 010-9465-0199 · parkjd0128@kakao.com</div></header>
      <div class="tt"><span class="ym">${y}년 ${m}월분</span><h1>GX 수강료 정산 내역서</h1><p class="to">${esc(ap.name || '')} 관리사무소장 귀하</p></div>
      <table class="meta"><tr><th>문서번호</th><td>${esc(docNo)}</td><th>발행일</th><td>${ds}</td></tr>
        <tr><th>정산 기간</th><td>${y}. ${m}. 1. ~ ${y}. ${m}. ${lastD}.</td><th>발신</th><td>(주)선라이즈컨설팅</td></tr></table>
      <div class="sum"><div><small>부과 세대</small><b>${hh.length}<em>세대</em></b></div><div class="big"><small>부과 총액</small><b>${won(sum)}</b></div><div><small>단지 귀속금 (총수입 ${rt}%)</small><b>${won(share)}</b></div></div>
      <p class="lead">${y}년 ${m}월 ${esc(ap.name || '')} GX 프로그램 수강료를 아래와 같이 정산하였으니,<br>해당 세대의 ${m}월분 관리비에 부과하여 주시기 바랍니다.</p>
      <h2>수업별 정산</h2>
      <table class="grid"><thead><tr><th>수업</th><th class="c">인원</th><th class="r">단가</th><th class="r">금액</th></tr></thead><tbody>
        ${progRows.map(([k, o]) => `<tr><td>${esc(k)}</td><td class="c">${o.n}명</td><td class="r">${won(o.p)}</td><td class="r">${won(o.s)}</td></tr>`).join('')}
        <tr class="t"><td>합계</td><td class="c">${progRows.reduce((n, x) => n + x[1].n, 0)}명</td><td></td><td class="r">${won(sum)}</td></tr></tbody></table>
      <ul class="notes"><li>정산 기준: ${m}월 수강이 확정된 신청만 포함했어요(대기·취소·무료 수업 제외).</li><li>세대별 금액: 붙임 「세대별 정산 명세」를 참고해 주세요.</li><li>붙임: 세대별 정산 명세 ${pages.length}쪽</li></ul>
      <div class="sign"><p class="dt">${ds}</p><p class="nm">(주)선라이즈컨설팅 대표이사<span class="who">박 정 동${SEAL ? `<img class="seal" src="${SEAL}" alt="대표이사 직인">` : '<span class="seal0">(인)</span>'}</span></p></div>
      ${foot(1)}</section>`;
    const ps = pages.map((list, pi) => `<section class="page"><h2 class="ah">붙임. ${esc(ap.name || '')} ${y}년 ${m}월 세대별 정산 명세${pages.length > 1 ? ` (${pi + 1}/${pages.length})` : ''}</h2>
      <table class="grid"><thead><tr><th class="c">번호</th><th class="c">동</th><th class="c">호</th><th>성명</th><th>수업</th><th class="r">금액</th></tr></thead><tbody>
      ${list.map(([no, h]) => `<tr><td class="c">${no}</td><td class="c">${esc(h.dong)}</td><td class="c">${esc(h.ho)}</td><td>${[...h.names].map(esc).join(', ')}</td><td>${h.items.map((r) => esc(cls(r.name))).join('<br>')}</td><td class="r">${won(h.sum)}</td></tr>`).join('')}
      ${pi === pages.length - 1 ? `<tr class="t"><td colspan="5">합계 ${hh.length}세대</td><td class="r">${won(sum)}</td></tr>` : ''}</tbody></table>
      ${foot(pi + 2)}</section>`).join('');
    const fname = `${(ap.name || '단지').replace(/\s+/g, '')}_${y}년${m}월_GX수강료_정산내역서`;
    try { w.document.open(); } catch (e) {}
    w.document.write(`<!DOCTYPE html><html lang="ko"><head><meta charset="utf-8"><title>${esc(fname)}</title><link rel="stylesheet" href="https://cdn.jsdelivr.net/gh/orioncactus/pretendard@v1.3.9/dist/web/variable/pretendardvariable-dynamic-subset.min.css"><style>
      @page{size:A4;margin:0}
      *{box-sizing:border-box;-webkit-print-color-adjust:exact;print-color-adjust:exact}
      body{margin:0;background:#e9edf2;font-family:'Pretendard Variable',Pretendard,'Malgun Gothic','Apple SD Gothic Neo',-apple-system,sans-serif;color:#111827;word-break:keep-all}
      .bar{position:sticky;top:0;z-index:5;display:flex;gap:10px;align-items:center;justify-content:center;padding:12px;background:#0f1d33}
      .bar span{color:#cbd5e1;font-size:14px;margin-right:8px}
      .bar button{height:46px;padding:0 20px;border-radius:10px;border:0;font-size:16px;font-weight:800;cursor:pointer;font-family:inherit}
      .bar .pdf{background:#c8a35a;color:#0f1d33}.bar .pr{background:#fff;color:#0f1d33}.bar .x{background:transparent;color:#fff;border:1.5px solid #64748b}
      .page{position:relative;width:210mm;height:297mm;margin:14px auto;background:#fff;padding:16mm 17mm 20mm;box-shadow:0 2px 14px rgba(0,0,0,.12);overflow:hidden;page-break-after:always}
      .page:last-child{page-break-after:auto}
      .lh{display:flex;justify-content:space-between;align-items:center;padding-bottom:10px;border-bottom:1px solid #d6dde7}
      .lh .brand{display:flex;align-items:center;gap:10px}.lh .brand i{width:8px;height:30px;border-radius:2px;background:linear-gradient(#0f1d33 60%,#c8a35a 60%)}
      .lh b{display:block;font-size:16px;color:#0f1d33;letter-spacing:-.01em}.lh small{font-size:10.5px;color:#6b7280}.lh .r{text-align:right;font-size:10px;color:#6b7280;line-height:1.55}
      .tt{text-align:center;margin:26px 0 18px}
      .tt .ym{display:inline-block;padding:3px 12px;border-radius:99px;background:#f4efe3;color:#8a6a2a;font-size:12px;font-weight:800;letter-spacing:.04em}
      h1{font-size:28px;letter-spacing:.08em;margin:10px 0 6px;color:#0f1d33;font-weight:900}
      .tt .to{margin:0;font-size:14px;color:#374151;font-weight:700}
      table{width:100%;border-collapse:collapse;font-size:12.5px}
      .meta{border-top:2px solid #0f1d33;border-bottom:1px solid #0f1d33}
      .meta th,.meta td{padding:8px 10px;text-align:left;border-bottom:1px solid #e5e7eb}
      .meta tr:last-child th,.meta tr:last-child td{border-bottom:0}
      .meta th{width:72px;color:#6b7280;font-weight:700;font-size:11.5px}
      .meta td{color:#111827;font-weight:600}
      .sum{display:grid;grid-template-columns:1fr 1.4fr 1fr;gap:10px;margin:18px 0 16px}
      .sum div{padding:12px 14px;border-radius:10px;background:#f5f7fa;text-align:left}
      .sum div.big{background:#0f1d33;color:#fff}
      .sum small{display:block;font-size:10.5px;color:#6b7280;margin-bottom:4px}.sum .big small{color:#c8a35a}
      .sum b{font-size:18px;color:#0f1d33;font-weight:900}.sum .big b{font-size:22px;color:#fff}.sum em{font-style:normal;font-size:12px;margin-left:2px}
      .lead{margin:0 0 18px;font-size:13.5px;line-height:1.75;text-align:center;color:#1f2937}
      h2{font-size:13.5px;margin:0 0 8px;color:#0f1d33;display:flex;align-items:center;gap:6px}
      h2:before{content:"";width:4px;height:14px;border-radius:2px;background:#c8a35a}
      .grid th{background:#f1f4f8;color:#374151;padding:8px 9px;text-align:left;font-weight:800;font-size:11.5px;border-top:2px solid #0f1d33;border-bottom:1px solid #cbd5e1}
      .grid td{padding:7px 9px;border-bottom:1px solid #e5e7eb;vertical-align:top;line-height:1.45}
      .grid .c{text-align:center}.grid .r{text-align:right;white-space:nowrap;font-variant-numeric:tabular-nums}
      .grid tr.t td{font-weight:900;border-top:1.5px solid #0f1d33;border-bottom:2px solid #0f1d33;background:#fbf8f1;font-size:13px}
      .notes{margin:14px 0 0;padding:10px 14px 10px 28px;background:#f8fafc;border-radius:8px;font-size:11.5px;color:#4b5563;line-height:1.75}
      .sign{position:absolute;left:17mm;right:17mm;bottom:30mm;text-align:center}
      .sign .dt{margin:0 0 14px;font-size:14px;color:#374151;letter-spacing:.06em}
      .sign .nm{margin:0;font-size:17px;font-weight:800;color:#0f1d33;letter-spacing:.02em}
      .sign .who{position:relative;display:inline-block;margin-left:12px;letter-spacing:.3em;padding-right:52px}
      .sign .seal{position:absolute;right:-44px;top:50%;width:25mm;height:auto;transform:translateY(-50%);mix-blend-mode:multiply}
      .sign .seal0{position:absolute;right:-6px;top:50%;transform:translateY(-50%);display:inline-grid;place-items:center;width:46px;height:46px;border:1.5px solid #b91c1c;border-radius:50%;color:#b91c1c;font-size:12px;letter-spacing:0}
      .ah{font-size:15px;margin-bottom:12px;padding-bottom:9px;border-bottom:2px solid #0f1d33}
      .ah:before{display:none}
      .pf{position:absolute;left:17mm;right:17mm;bottom:10mm;display:flex;justify-content:space-between;align-items:center;font-size:9.5px;color:#9ca3af;border-top:1px solid #d7dde5;padding-top:6px;background:#fff;letter-spacing:.02em}.pf span:nth-child(2){color:#6b7280}
      .busy{position:fixed;inset:0;z-index:9;background:rgba(15,29,51,.7);color:#fff;display:none;place-items:center;font-size:20px;font-weight:800}
      @media print{body{background:#fff}.bar,.busy{display:none!important}.page{margin:0;box-shadow:none}}
    </style></head><body>
      <div class="bar"><span>${esc(title)}</span><button class="pdf" id="bPdf">PDF로 저장</button><button class="pr" onclick="print()">인쇄하기</button><button class="x" onclick="close()">닫기</button></div>
      <div class="busy" id="busy">PDF를 만드는 중이에요…</div>
      ${p1}${ps}
      <script src="https://cdn.jsdelivr.net/npm/html2canvas@1.4.1/dist/html2canvas.min.js"><\/script>
      <script src="https://cdn.jsdelivr.net/npm/jspdf@2.5.1/dist/jspdf.umd.min.js"><\/script>
      <script>
        async function makePdf(){
          var b=document.getElementById('busy'); b.style.display='grid';
          try{
            var J=window.jspdf.jsPDF, doc=new J({unit:'mm',format:'a4'}), pg=document.querySelectorAll('.page');
            for(var i=0;i<pg.length;i++){ var sh=pg[i].style.boxShadow; pg[i].style.boxShadow='none'; var c=await html2canvas(pg[i],{scale:2,backgroundColor:'#ffffff'}); pg[i].style.boxShadow=sh; if(i) doc.addPage(); doc.addImage(c.toDataURL('image/jpeg',0.92),'JPEG',0,0,210,297); }
            doc.save(${JSON.stringify(fname + '.pdf')});
          }catch(e){ alert('PDF를 만들지 못했어요. "인쇄하기"에서 대상을 "PDF로 저장"으로 골라 주세요'); }
          b.style.display='none';
        }
        document.getElementById('bPdf').onclick=makePdf;
        ${mode === 'pdf' ? "window.addEventListener('load',function(){setTimeout(makePdf,300)});" : ''}
        ${mode === 'print' ? "window.addEventListener('load',function(){setTimeout(function(){print()},400)});" : ''}
      <\/script></body></html>`);
    w.document.close(); markBill(id, month);
  }
  function markBill(id, month) { const S = db().settings = db().settings || {}; S.billLog = Object.assign({}, S.billLog || {}); S.billLog[id + '|' + month] = new Date().toISOString(); save(); }
  function prep(a) {
    const d = new Date(Date.now() + 9 * 36e5).getUTCDate(), m = d >= 10 ? addM(thisM(), 1) : thisM();
    const ps = L('liteProgs').filter((p) => p.aptId === a.id && progMonth(p) === m);
    if (!ps.length) return `<div class="a6-prep"><b>${mLabel(m)} 준비</b><span class="no">아직 수업이 없어요</span><button data-act="a7PrepCopy" data-id="${esc(a.id)}">다음 달로 복사</button></div>`;
    const vis = ps.filter((p) => !p.hidden), noEnd = vis.filter((p) => !p.applyEnd).length, noIns = vis.filter((p) => !p.trainerId && !String(p.instructor || '').trim()).length, noPrice = vis.filter((p) => p.price === undefined || p.price === null || p.price === '').length, hid = ps.length - vis.length;
    const it = (ok, t) => `<span class="${ok ? 'ok' : 'no'}">${ok ? '✓ ' : ''}${t}</span>`;
    return `<div class="a6-prep"><b>${mLabel(m)} 준비</b>${it(true, '수업 ' + vis.length + '개')}${hid ? it(false, '숨김 ' + hid + '개') : ''}${it(!noEnd, noEnd ? '마감일 없음 ' + noEnd : '마감일')}${it(!noIns, noIns ? '강사 없음 ' + noIns : '강사')}${it(!noPrice, noPrice ? '가격 없음 ' + noPrice : '가격')}</div>`;
  }
  function closedBanner() {
    const out = [], tm = thisM(), log = (db().settings || {}).billLog || {}, now = nowK();
    L('apartments').filter((a) => !a.test && !a.ended).forEach((a) => {
      [tm, addM(tm, 1)].forEach((m) => {
        const ps = L('liteProgs').filter((p) => p.aptId === a.id && !p.hidden && progMonth(p) === m);
        if (!ps.length || ps.some((p) => !isClosed(p)) || log[a.id + '|' + m]) return;
        const lastEnd = ps.map((p) => String(p.applyEnd || '')).sort().pop();
        if (lastEnd && lastEnd.slice(0, 10) < new Date(Date.now() + 9 * 36e5 - 25 * 864e5).toISOString().slice(0, 10)) return;
        out.push({ a, m });
      });
    });
    if (!out.length) return '';
    return `<button type="button" class="a7-ready-s" data-act="a7BillGo" data-id="${esc(out[0].a.id)}" data-m="${out[0].m}">${icon('list', 15)}<span>정산 내역서 보낼 곳 <b>${out.length}</b> <small>${out.map((o) => esc(o.a.name.split(' ')[0]) + ' ' + mLabel(o.m)).join(' · ')}</small></span><i>보기 ›</i></button>`;
  }

  /* ---------- 화면 손보기 ---------- */
  function decorate(h, t) {
    // 왼쪽 메뉴: "사람 찾기·관리" 바로 아래 "회원 뽑기"
    const nav = `<a href="#/admin/pick" class="${t === 'pick' ? 'on' : ''}">${icon('download', 18)}<span>회원 뽑기·연락처</span></a>`;
    const m = h.match(/<a href="#\/admin\/people"[^>]*>[\s\S]*?<\/a>/) || h.match(/<a href="#\/admin\/members"[^>]*>[\s\S]*?<\/a>/);
    if (m) h = h.replace(m[0], m[0] + nav);
    // 프로그램 신청자 화면: 다음 달로 복사 + 시간표 인쇄
    if (t === 'members') { try { h = memberStats(h); } catch (e) { console.error(e); } }
    h = h.replace(/단지 정산/g, '정산·부과');
    if (t === 'bill') h = h.replace(/<a href="#\/admin\/settle"([^>]*)class="([^"]*)"/, (m0, a1, c1) => `<a href="#/admin/settle"${a1}class="${c1} on"`);
    if (t === 'all') { try { const bn = closedBanner(); if (bn) h = h.includes('<div class="a6-bn"></div>') ? h.replace('<div class="a6-bn"></div>', bn) : h.replace('<div class="a6-sum">', bn + '<div class="a6-sum">'); } catch (e) { console.error(e); } }
    if (t === 'lite') h = h.replace('<button class="btn sm primary" data-act="lEdit">', `<button class="btn sm outline" data-act="a7Print">${icon('print', 16)} 시간표 인쇄</button><button class="btn sm outline" data-act="a7CopyOpen">${icon('copy', 16)} 다음 달로 복사</button><button class="btn sm primary" data-act="lEdit">`);
    // 도움 버튼
    h = h.replace('<div class="a-top-r">', `<div class="a-top-r"><button class="a7-help" data-act="a7Help" aria-label="도움 요청">${icon('help', 18)}<span>도움·의견</span></button>`);
    return h;
  }

  const R0 = Admin.render.bind(Admin);
  if (window.Admin4 && Admin4.pages) Admin4.pages.pick = page;
  if (window.Admin4 && Admin4.pages) Admin4.pages.bill = billPage;
  Admin.render = function (t) { if (t === 'settle') t = 'bill'; return decorate(R0(t), t); };

  /* 프로그램을 지워도 신청 기록(회원 이력)은 남겨요 */
  const delOrig = App.ACT.lDel;
  App.ACT.lDel = function (el) {
    const p = byId('liteProgs', el.dataset.id); if (!p) return delOrig && delOrig(el);
    const n = L('liteApps').filter((a) => a.progId === p.id).length;
    confirmBox(`'${p.name}'을(를) 지울까요?${n ? ` 신청자 ${n}명의 기록은 회원 이력에 그대로 남겨 둬요.` : ''}`, () => {
      const nm = progName(p), mo = progMonth(p), at = new Date().toISOString();
      L('liteApps').forEach((a) => { if (a.progId === p.id) { a.progName = nm; a.progMonth = mo; a.progPrice = Number(p.price) || 0; a.progIns = p.instructor || ''; a.progDeletedAt = at; a.updatedAt = at; } });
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
    a7CpTo(el) { if (!el.value) return; K.setF('a7cpTo', el.value); copyModal(); },
  });
  Object.assign(App.FORM, {
    a7Copy(f) {
      const to = f.to || addM(thisM(), 1);
      const pIds = Object.keys(f).filter((k) => k.startsWith('p_')).map((k) => k.slice(2));
      const aIds = Object.keys(f).filter((k) => k.startsWith('a_')).map((k) => k.slice(2));
      if (!pIds.length) return toast('복사할 수업을 하나 이상 골라 주세요', 'err');
      if (!aIds.length) return toast('만들 단지를 하나 이상 골라 주세요', 'err');
      const now = new Date().toISOString(); let made = 0, skip = 0;
      aIds.forEach((aid) => pIds.forEach((pid) => {
        const p = byId('liteProgs', pid); if (!p) return;
        const from = progMonth(p) || thisM(), dm = mDiff(from, to);
        const nm = newName(p.name, from, to);
        if (L('liteProgs').some((x) => x.aptId === aid && x.name === nm)) { skip++; return; }
        const c = JSON.parse(JSON.stringify(p));
        delete c.cwId; delete c._setCurrent;
        Object.assign(c, { id: uid('lp'), aptId: aid, name: nm, group: bumpTo(p.group || '', from, to), current: 0, hidden: true, status: 'open',
          applyStart: shiftDate(p.applyStart, dm), applyEnd: shiftDate(p.applyEnd, dm), changeUntil: shiftDate(p.changeUntil, dm), createdAt: now, updatedAt: '', copiedFrom: p.id,
          // 재등록 기간: 같은 단지면 원래 수업 수강생을 먼저 받아요
          reapply: !!(f.renewEnd && aid === p.aptId), renewFrom: aid === p.aptId ? [p.id] : [], renewEnd: f.renewEnd && aid === p.aptId ? f.renewEnd : '' });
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
  const goPage = (aptId, page) => { if (aptId) localStorage.setItem(KEY, aptId); location.hash = '#/admin/' + page; App.refresh(); };
  Object.assign(App.ACT, {
    a7BillApt(el) { localStorage.setItem(KEY, el.dataset.id); K.setF('a7bs', 'apt'); App.refresh(); },
    a7BillGo(el) { K.setF('a7bm', el.dataset.m === thisM() ? 'this' : 'next'); K.setF('a7bt', 'bill'); K.setF('a7bs', 'apt'); goPage(el.dataset.id, 'bill'); },
    a7PrepCopy(el) { const m = addM(thisM(), new Date(Date.now() + 9 * 36e5).getUTCDate() >= 10 ? 0 : -1); K.setF('a7cpFrom', m); goPage(el.dataset.id, 'lite'); setTimeout(copyModal, 400); },
    a7BillPrint() { billDoc('print'); },
    a7BillPdf() { billDoc('pdf'); },
    a7BillView() { billDoc('view'); },
    a7BillCsv() {
      const id = cur(), month = billMonth(), D = billData(id, month), hh = households(D.ok);
      if (!hh.length) return toast('부과할 수강료가 없어요', 'err');
      const out = [['번호', '동', '호', '이름', '수업', '금액(원)']].concat(hh.map((h, i) => [i + 1, h.dong, h.ho, [...h.names].join(', '), h.items.map((r) => r.name + '(' + priceOf(r) + ')').join(' / '), h.sum]));
      out.push(['', '', '', '', '합계', hh.reduce((n, h) => n + h.sum, 0)]);
      download(`${aptNm(id)}_${month}_GX수강료_정산내역.csv`, toCSV(out), 'text/csv'); markBill(id, month); toast('정산 내역서를 엑셀로 받았어요');
    },
    a7SalesCsv() {
      const scope = K.F('a7bs', bsDef()) === 'all' ? 'all' : cur(), month = billMonth(), D = billData(scope, month), rt = rate();
      const out = [['단지', '수업', '강사', '이름', '동', '호', '수강료', `단지 몫(${rt}%)`]].concat(D.ok.map((x) => [aptNm(x.a.aptId), x.name, insOf(x), x.a.name, x.a.dong || '', x.a.ho || '', priceOf(x), Math.round(priceOf(x) * rt / 100)]));
      download(`${scope === 'all' ? '전체단지' : aptNm(scope)}_${month}_매출.csv`, toCSV(out), 'text/csv');
    },
    a7PayRule() {
      const R = (db().settings || {}).payRule || { mode: 'pct', v: '' };
      openModal('강사 급여 기본 기준', `<form data-form="a7PayRule" id="a7prF" class="form">
        <label>어떻게 계산할까요<select name="mode">${Object.entries(PAYM).map(([k, l]) => `<option value="${k}" ${R.mode === k ? 'selected' : ''}>${l}</option>`).join('')}</select></label>
        <label>값 (수강료의 %면 숫자만, 그 밖에는 원)<input name="v" inputmode="decimal" value="${esc(R.v || '')}" placeholder="예: 60 또는 20000" required></label>
        <p class="fine">강사마다 다르면 급여표에서 그 강사 줄의 "기준"을 눌러 따로 정할 수 있어요.</p></form>`, { sheet: true, footer: '<button class="btn primary block" type="submit" form="a7prF">저장</button>' });
    },
    // 강사 계약서: 계약서에 들어갈 정보를 복사해 두고 전자서명(MM사인)을 열어요. 붙여 넣고 보내면 강사가 휴대폰으로 서명해요
    a7Contract(el) {
      const d = el.dataset, nm = String(d.k || '').replace(/\s*강사$/, '');
      const u = (db().users || []).find((x) => x.role === 'trainer' && x.name === nm) || {};
      const txt = [`강사 이름: ${nm}`, u.phone ? `연락처: ${u.phone}` : '', d.apts ? `단지: ${d.apts}` : '', d.progs ? `수업: ${d.progs}` : '', d.pay ? `이번 달 지급액: ${Number(d.pay).toLocaleString()}원` : ''].filter(Boolean).join('\n');
      const go = () => { window.open('https://mmsign.netlify.app/', '_blank', 'noopener'); };
      openModal(`${esc(nm)} 강사 계약서`, `<p class="a-help" style="display:block;margin:0 0 10px">아래 정보를 복사해 두고 전자서명 화면을 열어요. 표준 계약서에 붙여 넣어 보내면 강사가 휴대폰으로 확인하고 서명해요. 만날 필요가 없어요.</p>
        <pre style="white-space:pre-wrap;background:#f5f8fb;border-radius:12px;padding:14px;font:inherit;font-size:16px;line-height:1.7;margin:0">${esc(txt)}</pre>
        <button class="btn primary block" data-act="a7ContractGo" style="min-height:54px;font-size:17px;margin-top:14px">정보 복사하고 전자서명 열기</button>`);
      App.ACT.a7ContractGo = () => { try { navigator.clipboard.writeText(txt).then(() => toast('계약서 정보를 복사했어요. 전자서명 화면에 붙여 넣으세요'), () => {}); } catch (e) {} go(); };
    },
    a7PayOne(el) {
      const k = el.dataset.k, O = ((db().settings || {}).payOver || {})[k] || {};
      openModal(`${k} 강사 급여 기준`, `<form data-form="a7PayOne" id="a7poF" class="form"><input type="hidden" name="k" value="${esc(k)}">
        <label>계산 방식<select name="mode"><option value="">기본 기준 따르기</option>${Object.entries(PAYM).map(([m, l]) => `<option value="${m}" ${O.mode === m ? 'selected' : ''}>${l}</option>`).join('')}</select></label>
        <label>값<input name="v" inputmode="decimal" value="${esc(O.v || '')}" placeholder="비워 두면 기본 기준"></label></form>`, { sheet: true, footer: '<button class="btn primary block" type="submit" form="a7poF">저장</button>' });
    },
    a7PayCsv() {
      const scope = K.F('a7bs', bsDef()) === 'all' ? 'all' : cur(), month = billMonth(), D = billData(scope, month), S = db().settings || {}, rule = S.payRule || {}, ov = S.payOver || {};
      const out = [['강사', '단지', '수업 수', '수강생', '출석 체크', '수강료 합계', '기준', '지급액']].concat(payList(D).map(([k, o]) => { const rr = ov[k] ? Object.assign({}, rule, ov[k]) : rule; return [k, [...o.apts].join(', '), o.progs.size, o.n, o.att || 0, o.s, rr.mode ? PAYM[rr.mode] + ' ' + rr.v : '기준 없음', rr.mode ? Math.round(payCalc(o, rr)) : '']; }));
      download(`${scope === 'all' ? '전체단지' : aptNm(scope)}_${month}_강사급여.csv`, toCSV(out), 'text/csv');
    },
    a7Notice(el) {
      const p = byId('liteProgs', el.dataset.id); if (!p) return;
      const month = progMonth(p), U = userIndex(), ok = rows(p.aptId).filter((r) => r.a.progId === p.id && ['applied', 'confirmed', 'paid'].includes(r.a.status));
      const to = [...new Set(ok.map((r) => U.get(r.key)).filter(Boolean))];
      if (!to.length) return toast('앱에 가입한 수강생이 없어요', 'err');
      confirmBox(`'${progName(p)}' 수강생 ${to.length}명에게 "수강이 확정됐어요" 앱 알림을 보낼까요?`, () => {
        const now = new Date().toISOString(), me = App.me || {};
        to.forEach((u) => L('notifications').unshift({ id: uid('nt'), userId: u.id, text: `${aptNm(p.aptId)} ${mLabel(month)} '${progName(p)}' 수강이 확정됐어요. 수강료는 관리비로 부과돼요.`, link: 'home', createdAt: now, read: false, from: me.id || '' }));
        p.confirmNoticeAt = now; p.updatedAt = now; save(); toast(`${to.length}명에게 알림을 보냈어요`); App.refresh();
      }, { ok: '보내기' });
    },
    a7AligoCsv() {
      const id = cur(), month = billMonth(), D = billData(id, month), seen = new Set();
      const out = [['휴대폰번호', '이름', '단지', '수업']];
      D.ok.forEach((r) => { const ph = tel(r.a.phone); if (dg(ph).length < 10 || seen.has(dg(ph) + r.a.progId)) return; seen.add(dg(ph) + r.a.progId); out.push([ph, r.a.name, aptNm(r.a.aptId), r.name]); });
      if (out.length < 2) return toast('보낼 번호가 없어요', 'err');
      download(`${aptNm(id)}_${month}_수강확정_알리고.csv`, toCSV(out), 'text/csv'); toast(`${out.length - 1}건을 받았어요. 알리고 "엑셀 대량 발송"에 올려 주세요`);
    },
    async a7CopyMsg() { const t = document.getElementById('a7msg'); try { await navigator.clipboard.writeText(t.value); toast('안내 문구를 복사했어요'); } catch (e) { t.select(); toast('문구를 길게 눌러 복사해 주세요'); } },
  });
  Object.assign(App.CHANGE, {
    a7Rate(el) { const v = Number(el.value); if (!isFinite(v) || v < 0 || v > 100) return toast('0에서 100 사이로 넣어 주세요', 'err'); db().settings = Object.assign(db().settings || {}, { shareRate: v }); save(); toast(`단지 몫을 ${v}%로 정했어요`); App.refresh(); },
  });
  Object.assign(App.FORM, {
    a7PayRule(f) { const v = Number(String(f.v).replace(/[^\d.]/g, '')); if (!f.mode || !isFinite(v) || v <= 0) return toast('값을 확인해 주세요', 'err'); db().settings = Object.assign(db().settings || {}, { payRule: { mode: f.mode, v } }); save(); closeModal(); toast('급여 기준을 저장했어요'); App.refresh(); },
    a7PayOne(f) { const S = db().settings = db().settings || {}, ov = Object.assign({}, S.payOver || {}); const v = Number(String(f.v || '').replace(/[^\d.]/g, '')); if (f.mode && v > 0) ov[f.k] = { mode: f.mode, v }; else delete ov[f.k]; S.payOver = ov; save(); closeModal(); toast('저장했어요'); App.refresh(); },
  });
  try { autoShort(); } catch (e) { console.error(e); }
  window.Admin7 = { progMonth, person, autoShort, prep };
  try { App.refresh(); } catch (e) {}
})();
