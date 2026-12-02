/* 관리자: 외부 회원·설문 통계
   - 왼쪽 메뉴 "외부 회원·설문": 입주민과 외부 회원 수, 외부 회원이 사는 동네, 운동 설문(시간대·요일·직업 등)을 나눠 비교
   - 아파트 수정 창: "외부 회원 가입 받기" 켜고 끄기
   - 회원 수정 창: 외부 회원 여부, 사는 동네, "다음 로그인 때 다시 확인" 표시 */
(function () {
  if (!window.Admin || !window.AdminKit || window.Admin8) return;
  window.Admin8 = true;
  const K = window.AdminKit, KEY = 'apthome_admin_apt';
  const O = () => window.AHOut || { regionText: () => '', allows: () => false };
  const L = (c) => db()[c] || [];
  const arr = (v) => [].concat(v == null || v === '' ? [] : v);
  const cur = () => { const id = localStorage.getItem(KEY); return id && byId('apartments', id) ? id : ((App.me && App.me.aptId) || (L('apartments')[0] || {}).id); };
  const master = () => !!(App.me && App.me.role === 'admin' && window.adminEmails && adminEmails().includes(String(App.me.email || '').toLowerCase()));
  const kst = (s) => String(s || '').slice(0, 10).replace(/-/g, '.');
  const GOAL = 100;

  const css = `
  .o8-tiles{display:grid;grid-template-columns:repeat(4,1fr);gap:10px}
  .o8-tiles>div{padding:14px;border-radius:14px;background:#f4f8fc;border:1px solid #e1eaf3}
  .o8-tiles small{display:block;font-size:13.5px;color:#4b5b70;font-weight:700}
  .o8-tiles b{display:block;font-size:28px;color:#10263a;margin-top:2px}
  .o8-tiles em{font-style:normal;font-size:13px;color:#667085}
  .o8-tiles .o b{color:#c76a00}
  .o8-goal{height:10px;border-radius:6px;background:#e6edf4;overflow:hidden;margin-top:8px}
  .o8-goal i{display:block;height:100%;background:#f59e0b;border-radius:6px}
  .o8-say{margin:14px 0 0;padding:14px 16px;border-radius:14px;background:#fff8ec;border:1px solid #fde1b5;font-size:16px;line-height:1.6;color:#4a3300}
  .o8-say b{color:#10263a}
  .o8-h{display:flex;align-items:center;gap:10px;flex-wrap:wrap;margin:0 0 12px}
  .o8-h h3{margin:0;font-size:18px;color:#10263a}
  .o8-h>span:not(.a7-tag){flex:1;font-size:14px;color:#667085}
  .o8-leg{display:flex;gap:14px;white-space:nowrap;font-size:14px;font-weight:700;color:#344054}
  .o8-leg i{display:inline-block;width:12px;height:12px;border-radius:3px;margin-right:5px;vertical-align:-1px}
  .o8-g{display:grid;grid-template-columns:repeat(auto-fill,minmax(330px,1fr));gap:12px}
  .o8-q{padding:12px;border-radius:14px;background:#f7fafd;border:1px solid #e4ecf4}
  .o8-q h4{margin:0 0 8px;font-size:15.5px;color:#10263a}
  .o8-q h4 small{font-weight:600;color:#667085;font-size:12.5px;margin-left:4px}
  .o8-r{display:grid;grid-template-columns:104px 1fr;gap:8px;align-items:center;margin-top:6px;font-size:13.5px}
  .o8-r>span{font-weight:700;color:#344054;word-break:keep-all}
  .o8-bars{display:grid;gap:3px}
  .o8-bar{display:grid;grid-template-columns:1fr 66px;gap:6px;align-items:center}
  .o8-bar i{height:9px;border-radius:5px;background:#e6edf4;overflow:hidden}
  .o8-bar i b{display:block;height:100%;border-radius:5px}
  .o8-bar em{font-style:normal;font-size:12.5px;color:#475467;text-align:right;white-space:nowrap}
  .o8-bar.r b{background:#1677d2}.o8-bar.o b{background:#f59e0b}
  .o8-r.top>span{color:#10263a}.o8-r.top>span:after{content:' ★';color:#f59e0b}
  .o8-area{display:grid;gap:6px}
  .o8-area div{display:grid;grid-template-columns:150px 1fr 60px;gap:8px;align-items:center;font-size:15px}
  .o8-area i{height:12px;border-radius:6px;background:#eef2f6;overflow:hidden}
  .o8-area i b{display:block;height:100%;background:#f59e0b;border-radius:6px}
  .o8-area em{font-style:normal;text-align:right;font-weight:700}
  .o8-empty{padding:16px;border-radius:12px;background:#f7f9fb;color:#667085;font-size:15px;text-align:center}
  .o8-btn{height:42px;padding:0 14px;border-radius:12px;border:1.5px solid #c9d9ea;background:#fff;font-size:14.5px;font-weight:800;color:#1677d2;cursor:pointer}
  .o8-btn.p{background:#1677d2;border-color:#1677d2;color:#fff}
  .o8-sv{font-size:13px;color:#475467}
  .o8-fix{display:grid;gap:8px;margin:8px 0 0;padding:12px;border-radius:12px;background:#fff7f6;border:1px solid #f5c7c2}
  .o8-fix .t{font-size:13.5px;color:#7a2e26;font-weight:700}
  .o8-edit{display:grid;gap:8px;margin:6px 0;padding:12px;border-radius:12px;background:rgba(245,158,11,.08);border:1px solid rgba(245,158,11,.35)}
  .o8-edit .row{display:flex;gap:8px;align-items:center;flex-wrap:wrap}
  .o8-btn.sm{height:36px;padding:0 10px;font-size:13.5px}.o8-btn.on{background:#fff4e0;border-color:#f59e0b;color:#b45309}
  .o8-res{display:inline-block;padding:2px 8px;border-radius:999px;background:#e3f1fb;color:#135f97;font-size:12.5px;font-weight:800;white-space:nowrap}
  .o8-foot{margin:12px 0 0;font-size:13.5px;color:#667085;line-height:1.5}
  .o8-h .who-seg{margin-right:4px}
  @media(max-width:760px){.o8-tiles{grid-template-columns:1fr 1fr}.o8-area div{grid-template-columns:110px 1fr 48px}.o8-g{grid-template-columns:1fr}}`;
  const st = document.createElement('style'); st.textContent = css; document.head.appendChild(st);

  /* ---------- 모으기 ---------- */
  function calc(scope) {
    const id = cur();
    const inApt = (u) => scope === 'all' ? true : (u.aptId === id || (AH.mainApt && AH.mainApt(u.aptId) === id));
    const us = L('users').filter((u) => u && !u._pub && (u.role || 'resident') === 'resident' && u.status !== 'rejected' && u.status !== 'blocked' && inApt(u));
    const out = us.filter((u) => u.outsider === true), res = us.filter((u) => u.outsider !== true);
    const wk = new Date(Date.now() - 7 * 864e5).toISOString();
    const fix = us.filter((u) => window.AHOut && AHOut.needCheck(u));
    return { id, us, out, res, fix, newOut: out.filter((u) => String(u.outsiderAt || u.createdAt || '') >= wk).length };
  }
  function areaRows(out) {
    const m = new Map();
    out.forEach((u) => { const k = O().regionText(u.region) || '동네 모름'; m.set(k, (m.get(k) || 0) + 1); });
    const list = [...m.entries()].sort((a, b) => b[1] - a[1]);
    if (!list.length) return '<div class="o8-empty">아직 외부 회원이 없어요. 전단지 QR로 가입이 들어오면 여기에 모여요.</div>';
    const mx = list[0][1];
    return '<div class="o8-area">' + list.map(([k, n]) => `<div><span>${esc(k)}</span><i><b style="width:${Math.round(n / mx * 100)}%"></b></i><em>${n}명</em></div>`).join('') + '</div>';
  }
  const Qs = () => ((window.AHSurvey && AHSurvey.Q) || []).filter((q) => ['times', 'days', 'job', 'age', 'gender', 'sports', 'goal', 'exp'].includes(q.k));
  function tally(list, q) {
    const c = {}; let n = 0;
    list.forEach((u) => { const v = arr((u.fitSurvey || {})[q.k]); if (v.length) n++; v.forEach((x) => { c[x] = (c[x] || 0) + 1; }); });
    return { c, n };
  }
  function topOf(t) { const ks = Object.keys(t.c); if (!ks.length) return []; const mx = Math.max(...ks.map((k) => t.c[k])); return ks.filter((k) => t.c[k] === mx); }
  function compare(res, out) {
    const R = res.filter((u) => u.fitSurvey), Ot = out.filter((u) => u.fitSurvey);
    if (!R.length && !Ot.length) return '<div class="o8-empty">아직 설문 응답이 없어요. 프로그램 신청 때 설문이 함께 모여요.</div>';
    return '<div class="o8-g">' + Qs().map((q) => {
      const a = tally(R, q), b = tally(Ot, q);
      if (!a.n && !b.n) return '';
      const ta = topOf(a), tb = topOf(b);
      const rows = q.opts.map((o) => {
        const va = a.c[o] || 0, vb = b.c[o] || 0;
        if (!va && !vb) return '';
        const pa = a.n ? Math.round(va / a.n * 100) : 0, pb = b.n ? Math.round(vb / b.n * 100) : 0;
        return `<div class="o8-r${(vb && tb.includes(o)) || (va && ta.includes(o)) ? ' top' : ''}"><span>${esc(o)}</span><div class="o8-bars">
          <div class="o8-bar r"><i><b style="width:${pa}%"></b></i><em>${va}명 ${pa}%</em></div>
          <div class="o8-bar o"><i><b style="width:${pb}%"></b></i><em>${vb}명 ${pb}%</em></div></div></div>`;
      }).join('');
      return `<div class="o8-q"><h4>${esc(q.t)}${q.multi ? '<small>여러 개 선택</small>' : ''}</h4>${rows}</div>`;
    }).join('') + '</div>';
  }
  // 한눈에 보는 한 줄 요약
  function say(res, out) {
    const line = (list, who) => {
      const L2 = list.filter((u) => u.fitSurvey); if (!L2.length) return '';
      const get = (k) => { const q = Qs().find((x) => x.k === k); return q ? topOf(tally(L2, q)).slice(0, 2).join('·') : ''; };
      const t = get('times'), d = get('days'), j = get('job'), a = get('age');
      return `<b>${who}</b> ${L2.length}명 응답 · 가장 많은 분 <b>${[a, j].filter(Boolean).join(' · ') || '-'}</b> · 좋아하는 때 <b>${[d && d + '요일', t].filter(Boolean).join(' ') || '-'}</b>`;
    };
    const s = [line(res, '입주민'), line(out, '외부 회원')].filter(Boolean);
    return s.length ? `<p class="o8-say">📌 ${s.join('<br>📌 ')}</p>` : '';
  }

  /* ---------- 화면 ---------- */
  function page() {
    const scope = K.F('o8scope', 'apt') === 'all' ? 'all' : 'apt';
    const c = calc(scope), ap = byId('apartments', c.id) || {};
    const seg = `<div class="a7-seg"><button class="${scope === 'apt' ? 'on' : ''}" data-act="o8Set" data-v="apt">${esc(ap.name || '이 단지')}</button><button class="${scope === 'all' ? 'on' : ''}" data-act="o8Set" data-v="all">전체 단지</button></div>`;
    const svR = c.res.filter((u) => u.fitSurvey).length, svO = c.out.filter((u) => u.fitSurvey).length;
    const goalP = Math.min(100, Math.round(c.out.length / GOAL * 100));
    const onOff = scope === 'apt' ? (ap.outsiderOk ? `<span class="a7-tag green">외부 회원 가입 받는 중</span> <button class="o8-btn" data-act="o8Toggle" data-id="${esc(ap.id)}">가입 받기 끄기</button>`
      : `<span class="a7-tag gray">외부 회원 가입 꺼짐</span> <button class="o8-btn p" data-act="o8Toggle" data-id="${esc(ap.id)}">이 단지 외부 회원 가입 받기</button>`) : '';
    const who = window.AHWhoGet ? AHWhoGet() : 'all';
    const people = (who === 'out' ? c.out : who === 'res' ? c.res : c.us).slice().sort((a, b) => (b.outsider === true) - (a.outsider === true) || String(b.outsiderAt || b.createdAt || '').localeCompare(String(a.outsiderAt || a.createdAt || '')));
    const lim = Number(K.F('o8lim', 60)) || 60;
    const sh = (u) => (window.AHSurvey && u.fitSurvey ? AHSurvey.short(u.fitSurvey) : '');
    const place = (u) => u.outsider === true ? esc(O().regionText(u.region) || '동네 미등록') : (u.dong ? esc(u.dong) + '동 ' + esc(u.ho || '') + '호' : '-');
    const chip = (u) => u.outsider === true ? '<span class="out-chip">외부 회원</span>' : '<span class="o8-res">입주민</span>';
    const fixT = (u) => window.AHOut && AHOut.needCheck(u) ? `<small class="d-block" style="color:#b42318;font-weight:700">${u.recheck === true ? '다음 로그인 때 본인 확인' : '동·호 확인 필요'}</small>` : '';
    const rows = people.slice(0, lim).map((u) => `<tr><td>${chip(u)}</td><td><b>${esc(u.name)}</b>${fixT(u)}</td><td>${place(u)}</td>${scope === 'all' ? `<td>${esc(aptName(u.aptId))}</td>` : ''}<td class="hide-m o8-sv">${esc(sh(u) || '설문 전')}</td><td class="hide-m" style="white-space:nowrap">${kst(u.outsiderAt || u.createdAt)}</td>
      <td style="white-space:nowrap"><button class="o8-btn sm" data-act="aEditUser" data-id="${esc(u.id)}">수정</button> <button class="o8-btn sm ${u.recheck === true ? 'on' : ''}" data-act="o8Re" data-id="${esc(u.id)}" title="다음 로그인 때 본인이 입주민인지 외부 회원인지 다시 고르게 해요">${u.recheck === true ? '확인 요청 취소' : '본인 확인 요청'}</button></td></tr>`).join('');
    const body = `
      <p class="a-help" style="margin:-8px 0 16px">${icon('help', 16)} 입주민과 외부 회원을 <b>한 화면에서 함께</b> 보거나, 위 단추로 <b>나눠서</b> 볼 수 있어요. 외부 회원은 사는 동네만 받고 바로 가입돼요.</p>
      <div class="a7-box"><div class="o8-h">${seg}<span></span>${onOff}</div>
        <div class="o8-tiles">
          <div><small>입주민</small><b>${c.res.length}명</b><em>설문 응답 ${svR}명</em></div>
          <div class="o"><small>외부 회원</small><b>${c.out.length}명</b><em>설문 응답 ${svO}명</em></div>
          <div class="o"><small>외부 회원 목표 ${GOAL}명</small><b>${goalP}%</b><div class="o8-goal"><i style="width:${goalP}%"></i></div></div>
          <div><small>최근 7일 새 외부 회원</small><b>${c.newOut}명</b><em>외부 회원 비율 ${c.us.length ? Math.round(c.out.length / c.us.length * 100) : 0}%</em></div>
        </div>${say(c.res, c.out)}</div>
      <div class="a7-box"><div class="o8-h"><h3>회원 명단</h3>${window.AHWhoSeg ? AHWhoSeg('outs', '', c.us) : ''}<span></span>${master() ? `<button class="o8-btn p" data-act="o8Csv">${icon('download', 16)} 엑셀로 받기 (${who === 'out' ? '외부 회원' : who === 'res' ? '입주민' : '전체'})</button>` : ''}</div>
        ${people.length ? `<table class="a7-tbl"><thead><tr><th>구분</th><th>이름</th><th>동·호 / 사는 동네</th>${scope === 'all' ? '<th>단지</th>' : ''}<th class="hide-m">설문</th><th class="hide-m">가입일</th><th></th></tr></thead><tbody>${rows}</tbody></table>
        ${people.length > lim ? `<button class="a7-more" data-act="o8More">${people.length - lim}명 더 보기</button>` : ''}` : '<div class="o8-empty">이 구분에 맞는 회원이 없어요</div>'}
        <p class="o8-foot">연락처는 <b>가입 승인·회원</b>이나 <b>회원 뽑기·연락처</b>에서 봐요. 같은 [전체 · 입주민 · 외부 회원] 단추가 그 화면들과 프로그램 신청자 창에도 있어요.</p></div>
      <div class="a7-box"><div class="o8-h"><h3>외부 회원은 어디서 오나요</h3><span>사는 동네 기준</span></div>${areaRows(c.out)}</div>
      <div class="a7-box"><div class="o8-h"><h3>운동 설문 비교</h3><span>운동하기 좋은 시간·요일, 하시는 일 등</span><div class="o8-leg"><span><i style="background:#1677d2"></i>입주민</span><span><i style="background:#f59e0b"></i>외부 회원</span></div></div>${compare(c.res, c.out)}</div>`;
    return K.shell('outs', '입주민·외부 회원', body);
  }

  /* ---------- 동작 ---------- */
  Object.assign(App.ACT, {
    o8Set(el) { K.setF('o8scope', el.dataset.v); App.refresh(); },
    o8More() { K.setF('o8lim', (Number(K.F('o8lim', 60)) || 60) + 100); App.refresh(); },
    o8Re(el) {
      const u = byId('users', el.dataset.id); if (!u) return;
      const on = u.recheck !== true;
      confirmBox(on ? `${u.name}님이 다음에 로그인하면 입주민인지 외부 회원인지 본인이 다시 고르게 할까요?` : `${u.name}님 본인 확인 요청을 취소할까요?`, () => {
        u.recheck = on; u.updatedAt = new Date().toISOString(); save(); toast(on ? '다음 로그인 때 본인 확인 창이 떠요' : '확인 요청을 취소했어요'); App.refresh();
      }, { ok: on ? '요청하기' : '취소하기' });
    },
    o8Toggle(el) {
      const a = byId('apartments', el.dataset.id); if (!a) return;
      const on = !a.outsiderOk;
      confirmBox(on ? `'${a.name}'에서 외부 회원 가입을 받을까요? 가입 화면에 "이 아파트에 사세요?"가 나오고, 외부 회원은 사는 동네만 적고 바로 가입돼요.` : `'${a.name}'의 외부 회원 가입을 끌까요? 이미 가입한 외부 회원은 그대로 남아요.`, () => {
        a.outsiderOk = on; a.updatedAt = new Date().toISOString(); save(); toast(on ? '외부 회원 가입을 켰어요' : '외부 회원 가입을 껐어요'); App.refresh();
      }, { ok: on ? '켜기' : '끄기' });
    },
    o8Csv() {
      if (!master()) return toast('엑셀 받기는 총괄관리자만 할 수 있어요', 'err');
      const scope = K.F('o8scope', 'apt') === 'all' ? 'all' : 'apt', c = calc(scope);
      const who = window.AHWhoGet ? AHWhoGet() : 'all'; const list = who === 'out' ? c.out : who === 'res' ? c.res : c.us;
      const Q = (window.AHSurvey && AHSurvey.Q) || [];
      const rows = [['구분', '이름', '연락처', '단지', '동', '호', '사는 동네', '가입일'].concat(Q.map((q) => q.t))].concat(
        list.map((u) => [u.outsider === true ? '외부 회원' : '입주민', u.name, u.phone, aptName(u.aptId), u.outsider === true ? '' : u.dong, u.outsider === true ? '' : u.ho, O().regionText(u.region), kst(u.createdAt)]
          .concat(Q.map((q) => arr((u.fitSurvey || {})[q.k]).join(', ')))));
      download(`${who === 'out' ? '외부회원' : who === 'res' ? '입주민' : '입주민_외부회원'}_설문_${today()}.csv`, toCSV(rows), 'text/csv'); toast('엑셀 파일로 받았어요');
    }
  });

  /* ---------- 아파트 수정 창: 외부 회원 가입 받기 ---------- */
  function aptForm() {
    const f = document.getElementById('aptF'); if (!f || f.querySelector('[name="outsiderOk"]')) return;
    const id = (f.querySelector('input[name="id"]') || {}).value, a = id ? byId('apartments', id) : null;
    const host = f.querySelector('input[name="facLabel"]'); const lab = host && host.closest('label'); if (!lab) return;
    const d = document.createElement('label'); d.className = 'check';
    d.style.cssText = 'display:flex;gap:10px;align-items:flex-start;padding:12px;border-radius:12px;background:rgba(245,158,11,.1);border:1px solid rgba(245,158,11,.35)';
    d.innerHTML = `<input type="checkbox" name="outsiderOk" value="1" ${a && a.outsiderOk ? 'checked' : ''} style="width:22px;height:22px;flex:none"><span><b>외부 회원 가입 받기</b><small class="d-block muted">이 아파트에 살지 않는 분도 가입할 수 있어요. 동·호 대신 사는 동네(시·구·동)만 받고 바로 승인돼요.</small></span>`;
    lab.parentNode.insertBefore(d, lab.nextSibling);
  }
  const oSA = App.FORM.aSaveApt;
  if (oSA) App.FORM.aSaveApt = function (t) {
    const on = t.outsiderOk === '1' || t.outsiderOk === 'on';
    const before = new Set(L('apartments').map((a) => a.id));
    const r = oSA.apply(this, arguments);
    const a = t.id ? byId('apartments', t.id) : L('apartments').find((x) => !before.has(x.id));
    if (a && !!a.outsiderOk !== on) { a.outsiderOk = on; save(); }
    return r;
  };

  /* ---------- 회원 수정 창: 외부 회원·사는 동네·다시 확인 ---------- */
  function userForm() {
    const f = document.getElementById('usF'); if (!f || f.querySelector('[name="o8out"]')) return;
    const id = (f.querySelector('input[name="id"]') || {}).value, u = id ? byId('users', id) : null;
    const dh = f.querySelector('input[name="dong"]'); const row = dh && dh.closest('.row2'); if (!row) return;
    const d = document.createElement('div'); d.className = 'o8-edit';
    d.innerHTML = `<div class="row"><label class="check" style="display:flex;gap:8px;align-items:center"><input type="checkbox" name="o8out" value="1" ${u && u.outsider === true ? 'checked' : ''}> <b>외부 회원</b> <small class="muted">(이 아파트에 살지 않음)</small></label></div>
      <label>사는 동네 <small class="muted">예: 대구 중구 남산동 · 상세 주소는 적지 않아요</small><input name="o8region" maxlength="40" value="${esc(u ? O().regionText(u.region) : '')}"></label>
      <label class="check" style="display:flex;gap:8px;align-items:center"><input type="checkbox" name="o8re" value="1" ${u && u.recheck === true ? 'checked' : ''}> 다음 로그인 때 입주민인지 외부 회원인지 다시 확인받기</label>`;
    row.parentNode.insertBefore(d, row.nextSibling);
  }
  function parseRegion(s) {
    s = String(s || '').replace(/[<>"'`]/g, '').replace(/\s+/g, ' ').trim().slice(0, 40);
    if (!s) return null;
    const p = s.split(' '), D = (window.AHOut && AHOut.DAEGU) || {};
    let i = 0; if (/^대구/.test(p[0])) i = 1;
    if (D[p[i]] && p[i + 1] && p.length === i + 2) return { sido: '대구광역시', gu: p[i], dong: p[i + 1] };
    return { text: s };
  }
  const oSU = App.FORM.aSaveUser;
  if (oSU) App.FORM.aSaveUser = function (t) {
    const r = oSU.apply(this, arguments);
    const u = t && t.id && byId('users', t.id);
    if (u && t.o8region !== undefined) {
      const out = t.o8out === '1' || t.o8out === 'on', reg = parseRegion(t.o8region), re = t.o8re === '1' || t.o8re === 'on';
      u.outsider = out;
      if (out) { if (reg) u.region = reg; u.outsiderAt = u.outsiderAt || new Date().toISOString(); } else delete u.region;
      u.recheck = re; u.updatedAt = new Date().toISOString();
      save(); try { App.refresh(); } catch (e) {}
    }
    return r;
  };
  if (window.MutationObserver) {
    let q = 0;
    new MutationObserver(() => { if (q) return; q = 1; setTimeout(() => { q = 0; try { aptForm(); userForm(); } catch (e) { console.error(e); } }, 60); })
      .observe(document.documentElement, { childList: true, subtree: true });
  }

  /* ---------- 메뉴에 넣기 ---------- */
  if (window.Admin4 && Admin4.pages) Admin4.pages.outs = page;
  const R0 = Admin.render.bind(Admin);
  Admin.render = function (t) {
    let h = R0(t);
    try {
      const n = calc('all').out.length;
      const nav = `<a href="#/admin/outs" class="${t === 'outs' ? 'on' : ''}">${icon('users', 18)}<span>입주민·외부 회원${n ? ` <b style="font-size:12px;background:#f59e0b;color:#fff;border-radius:999px;padding:1px 7px;margin-left:4px">${n}</b>` : ''}</span></a>`;
      const m = h.match(/<a href="#\/admin\/pick"[^>]*>[\s\S]*?<\/a>/) || h.match(/<a href="#\/admin\/people"[^>]*>[\s\S]*?<\/a>/) || h.match(/<a href="#\/admin\/members"[^>]*>[\s\S]*?<\/a>/);
      if (m && !h.includes('href="#/admin/outs"')) h = h.replace(m[0], m[0] + nav);
    } catch (e) { console.error(e); }
    return h;
  };
})();
