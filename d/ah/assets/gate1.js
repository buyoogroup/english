/* 출입 통제 관리(관리자 "입장·출석 QR" 화면 아래): 출입문 자동 열림 장치, 출입 시간, 방문객, 입주민 명단 맞추기 */
(function () {
  'use strict';
  const E = (v) => String(v ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const dg = (v) => String(v || '').replace(/\D/g, '');
  const nz = (v) => String(v || '').replace(/\s|동|호/g, '').replace(/^0+/, '');
  const T = (m) => { try { window.toast ? toast(m) : alert(m); } catch (e) {} };
  const WD = ['월', '화', '수', '목', '금', '토', '일'];
  let APT = '', G = null, V = null, ROST = null;

  const css = document.createElement('style');
  css.textContent = `.gt{background:#fff;border:1px solid #dbe6f1;border-radius:18px;margin:0 0 14px;overflow:hidden}
.gt>summary{list-style:none;display:flex;align-items:center;gap:12px;padding:16px;cursor:pointer}
.gt>summary::-webkit-details-marker{display:none}
.gt>summary .gi{width:42px;height:42px;border-radius:12px;display:grid;place-items:center;font-size:22px;background:#eef5fd;flex:none}
.gt>summary span{flex:1;min-width:0;display:flex;flex-direction:column}
.gt>summary b{font-size:17px;color:#0f1d33}
.gt>summary small{font-size:13.5px;color:#5b6b7f;word-break:keep-all}
.gt>summary em{font-style:normal;padding:2px 9px;border-radius:999px;background:#ef4444;color:#fff;font-size:13px;font-weight:800}
.gt>summary:after{content:"›";font-size:24px;color:#9aa8b8;transform:rotate(90deg);transition:transform .2s}
.gt[open]>summary:after{transform:rotate(-90deg)}
.gt .gb{padding:0 16px 16px}
.gt p.gs{font-size:14.5px;color:#4b5b70;line-height:1.55;margin:0 0 12px;word-break:keep-all}
.gt .row{display:flex;align-items:center;gap:10px;padding:12px;border:1px solid #e4ebf3;border-radius:14px;margin:0 0 8px}
.gt .row .g{flex:1;min-width:0}
.gt .row b{display:block;font-size:16px}
.gt .row small{display:block;font-size:13.5px;color:#5b6b7f}
.gt .dot{display:inline-block;width:9px;height:9px;border-radius:50%;margin-right:5px;background:#98a2b3}
.gt .dot.on{background:#12b76a}
.gt .bt{display:grid;grid-template-columns:repeat(auto-fit,minmax(120px,1fr));gap:8px;margin:8px 0 0}
.gt .bt button,.gt .bt a{min-height:46px;border-radius:12px;border:1.5px solid #c9d9ea;background:#fff;font:inherit;font-size:15px;font-weight:800;color:#1f3550;display:flex;align-items:center;justify-content:center;text-decoration:none;padding:0 8px;cursor:pointer}
.gt .bt .p{background:#1677d2;border-color:#1677d2;color:#fff}
.gt .bt .r{color:#d92d20;border-color:#f5c2bd}
.gt .big{width:100%;min-height:52px;border-radius:14px;border:0;background:#1677d2;color:#fff;font:inherit;font-size:16.5px;font-weight:800;cursor:pointer}
.gt .f2{display:grid;grid-template-columns:1fr 1fr;gap:8px;margin:0 0 10px}
.gt label{display:flex;flex-direction:column;gap:4px;font-size:14px;font-weight:700;color:#3d5168}
.gt input,.gt select{height:46px;border-radius:12px;border:1.5px solid #c9d9ea;padding:0 10px;font:inherit;font-size:16px;background:#fff}
.gt .wd{display:flex;gap:6px;margin:0 0 12px;flex-wrap:wrap}
.gt .wd button{flex:1 1 0;min-width:0;height:46px;border-radius:12px;border:1.5px solid #c9d9ea;background:#fff;font:inherit;font-size:16px;font-weight:800;color:#5b6b7f;cursor:pointer}
.gt .wd button.on{background:#0f1d33;border-color:#0f1d33;color:#fff}
.gt .key{background:#0f1d33;color:#fff;border-radius:14px;padding:14px;font-size:14px;line-height:1.6;word-break:break-all;margin:8px 0}
.gt .key code{font-size:15px;color:#9bd1ff}
.gt .warn{background:#fef3e2;color:#7a3d06;border-radius:12px;padding:10px 12px;font-size:14px;margin:8px 0;word-break:keep-all}
.gt .st{display:inline-block;padding:2px 8px;border-radius:999px;font-size:12.5px;font-weight:800;background:#eef2f6;color:#475467}
.gt .st.w{background:#fff4e5;color:#b54708}.gt .st.o{background:#e6f6ee;color:#067647}.gt .st.n{background:#fee4e2;color:#b42318}
.gt .sum{display:grid;grid-template-columns:repeat(2,1fr);gap:8px;margin:10px 0}
.gt .sum div{border:1px solid #e4ebf3;border-radius:14px;padding:12px;text-align:center}
.gt .sum b{display:block;font-size:24px}.gt .sum small{font-size:13px;color:#5b6b7f}
.gt .ls{max-height:280px;overflow:auto;border:1px solid #e4ebf3;border-radius:12px;margin:6px 0 10px}
.gt .ls div{padding:9px 12px;border-bottom:1px solid #f0f3f7;font-size:14.5px}
.gt .ls div:last-child{border-bottom:0}
.gt h4{font-size:15.5px;margin:14px 0 4px}`;
  document.head.appendChild(css);

  const call = (b) => AH.fn('lite', Object.assign({ apt: APT }, b));
  const ago = (t) => { if (!t) return '한 번도 연결 안 됨'; const s = Math.round((Date.now() - t) / 1000); return s < 90 ? '연결됨' : s < 3600 ? Math.round(s / 60) + '분 전 연결' : s < 86400 ? Math.round(s / 3600) + '시간 전 연결' : Math.round(s / 86400) + '일 전 연결'; };
  const nameOf = (id) => { const u = window.byId && byId('users', id); return u ? u.name : ''; };
  const memOf = (u) => { if (!u) return null; if (u.aptId === APT) return { dong: u.dong, ho: u.ho, status: u.status, main: true }; const i = (u.memberships || []).findIndex((m) => m.aptId === APT); return i >= 0 ? Object.assign({ i }, u.memberships[i]) : null; };

  async function load() {
    try { const j = await call({ op: 'gateAdmin', act: 'list' }); if (j.error) throw new Error(j.error); G = j; } catch (e) { G = { error: e.message || '불러오지 못했어요', gates: [], rules: {}, people: [] }; }
    try { const j = await call({ op: 'visits' }); V = j.list || []; } catch (e) { V = []; }
    draw();
  }

  function draw() {
    const box = document.getElementById('a10gate'); if (!box) return;
    const open = {}; box.querySelectorAll('details[data-k]').forEach((d) => { open[d.dataset.k] = d.open; });
    const g = G || { gates: [], rules: {}, people: [] };
    const waitV = (V || []).filter((x) => x.status === 'wait' && x.date === new Date(Date.now() + 9 * 3600e3).toISOString().slice(0, 10));
    const R = g.rules || {};
    box.innerHTML = `
      <details class="gt" data-k="v" ${open.v || waitV.length ? 'open' : ''}><summary><i class="gi">🙋</i><span><b>방문객</b><small>입주민이 아닌 분이 입장 QR을 찍으면 여기로 와요</small></span>${waitV.length ? `<em>${waitV.length}</em>` : ''}</summary><div class="gb">
        ${(V || []).length ? (V || []).slice(0, 20).map((x) => `<div class="row"><div class="g"><b>${E(x.name)} <span class="st ${x.status === 'wait' ? 'w' : x.status === 'ok' ? 'o' : 'n'}">${x.status === 'wait' ? '기다리는 중' : x.status === 'ok' ? '들여보냄' : '거절'}</span></b><small>${E(x.purpose)}${x.target ? ' · ' + E(x.target) : ''} · ${E(x.phone || '')} · ${E((x.date || '').slice(5).replace('-', '/'))} ${E(x.time || '')}</small>
          ${x.status === 'wait' ? `<div class="bt"><button class="p" data-gv="${E(x.id)}" data-ok="1">들여보내기${(g.gates || []).length ? '(문 열기)' : ''}</button><button class="r" data-gv="${E(x.id)}" data-ok="0">거절</button></div>` : ''}</div></div>`).join('') : '<p class="gs">최근 7일 방문객이 없어요.</p>'}
      </div></details>

      <details class="gt" data-k="g" ${open.g ? 'open' : ''}><summary><i class="gi">🚪</i><span><b>출입문 자동 열림</b><small>${(g.gates || []).length ? (g.gates || []).map((x) => E(x.name) + ' · ' + ago(x.seen)).join(', ') : '문 옆 장치와 출입 확인 화면 연결'}</small></span></summary><div class="gb">
        ${g.error ? `<p class="warn">${E(g.error)}</p>` : ''}
        <p class="gs">출입문마다 하나씩 만들어요. 문 옆 태블릿에 <b>출입 확인 화면</b>을 띄워 두면, 입주민은 휴대폰 카메라로 화면의 QR을 찍거나 아파트홈 "내 입장 QR"을 스캐너에 대서 들어가요. 문 장치를 달면 그때 문이 자동으로 열려요.</p>
        ${(g.gates || []).map((x) => `<div class="row"><div class="g"><b>${E(x.name)}</b><small><span class="dot ${Date.now() - x.seen < 90000 ? 'on' : ''}"></span>문 장치 ${ago(x.seen)}${x.off ? ' · 꺼 둠' : ''} · 열림 ${(x.ms / 1000).toFixed(1)}초</small>
          <div class="bt"><a class="p" href="/gate?g=${E(x.id)}" target="_blank" rel="noopener">출입 확인 화면 열기</a><button data-gt="test" data-id="${E(x.id)}">문 시험 열기</button><button data-gt="rekey" data-id="${E(x.id)}">장치 열쇠 다시 받기</button><button class="r" data-gt="del" data-id="${E(x.id)}">지우기</button></div></div></div>`).join('')}
        <div id="gkey"></div>
        <button class="big" data-gt="add">+ 출입문 추가</button>
      </div></details>

      <details class="gt" data-k="r" ${open.r ? 'open' : ''}><summary><i class="gi">⏰</i><span><b>출입 시간</b><small>${R.open && R.close ? E(R.open + '~' + R.close) : '시간 제한 없음'}${R.days && R.days.length < 7 ? ' · ' + E(R.days) : ''}${(g.people || []).length ? ` · 개별 ${(g.people || []).length}명` : ''}</small></span></summary><div class="gb">
        <p class="gs">이 시간에만 입장 QR로 들어갈 수 있어요. 비워 두면 언제나 돼요.</p>
        <div class="f2"><label>여는 시간<input type="time" id="gOpen" value="${E(R.open || '')}"></label><label>닫는 시간<input type="time" id="gClose" value="${E(R.close || '')}"></label></div>
        <div class="wd" id="gDays">${WD.map((d) => `<button type="button" class="${!R.days || R.days.includes(d) ? 'on' : ''}" data-d="${d}">${d}</button>`).join('')}</div>
        <button class="big" data-gt="rules">운영 시간 저장</button>
        <h4>회원별 따로 정하기</h4>
        <p class="gs">이용권 기간이 있는 분, 잠시 출입을 막을 분을 따로 정해요.</p>
        ${(g.people || []).map((x) => `<div class="row"><div class="g"><b>${E(x.name)} <small style="display:inline">${E([x.dong && x.dong + '동', x.ho && x.ho + '호'].filter(Boolean).join(' '))}</small></b><small>${x.block ? '출입 막음' : [x.from || x.to ? `${E(x.from || '처음')}~${E(x.to || '계속')}` : '', x.start && x.end ? E(x.start + '~' + x.end) : '', x.days ? E(x.days) : ''].filter(Boolean).join(' · ') || '제한 없음'}${x.memo ? ' · ' + E(x.memo) : ''}</small></div><div class="bt" style="margin:0"><button data-gp="${E(x.id)}">고치기</button></div></div>`).join('')}
        <div id="gPform"></div>
        <button class="big" data-gt="padd" style="background:#fff;color:#1677d2;border:1.5px solid #1677d2">+ 회원 찾아서 정하기</button>
      </div></details>

      <details class="gt" data-k="m" ${open.m ? 'open' : ''}><summary><i class="gi">📋</i><span><b>입주민 명단 맞추기</b><small>안면 인식·관리사무소 명단 엑셀을 올리면 아파트홈 회원과 맞춰요</small></span></summary><div class="gb">
        <p class="gs">엑셀(xlsx)이나 CSV 파일에 <b>동, 호, 이름, 전화번호</b> 칸이 있으면 돼요. 파일은 이 화면에서만 읽고 서버에 올리지 않아요.</p>
        <label class="big" style="display:flex;align-items:center;justify-content:center;cursor:pointer">명단 파일 고르기<input type="file" id="gRoster" accept=".xlsx,.xls,.csv,text/csv" style="display:none"></label>
        <div id="gRres"></div>
      </div></details>`;
  }

  async function onClick(e) {
    const t = e.target.closest('[data-gt],[data-gv],[data-gp],#gDays [data-d],[data-gpd],[data-gpsave],[data-gpdel],[data-rok]');
    if (!t || !document.getElementById('a10gate') || !document.getElementById('a10gate').contains(t)) return;
    e.preventDefault();
    if (t.dataset.d) { t.classList.toggle('on'); return; }
    if (t.dataset.gpd) { t.classList.toggle('on'); return; }
    if (t.dataset.gv) {
      t.disabled = true;
      const j = await call({ op: 'visits', id: t.dataset.gv, ok: t.dataset.ok === '1' });
      if (j.error) { t.disabled = false; return T(j.error); }
      T(t.dataset.ok === '1' ? (j.opened ? '들여보냈어요. 문을 열었어요' : '들여보냈어요') : '거절했어요'); return load();
    }
    if (t.dataset.gp) return personForm(t.dataset.gp);
    if (t.dataset.gpsave !== undefined) return personSave(t.dataset.gpsave);
    if (t.dataset.gpdel) { if (!confirm('따로 정한 것을 지울까요? 단지 운영 시간대로 돌아가요.')) return; const j = await call({ op: 'gateRules', person: { id: t.dataset.gpdel, remove: true } }); if (j.error) return T(j.error); T('지웠어요'); return load(); }
    if (t.dataset.rok) return rosterApprove();
    const a = t.dataset.gt, id = t.dataset.id;
    if (a === 'add') {
      const name = prompt('출입문 이름을 적어 주세요', '커뮤니티센터 정문'); if (name === null) return;
      const j = await call({ op: 'gateAdmin', act: 'add', name }); if (j.error) return T(j.error);
      await load(); showKey(j.id, j.key, name);
    } else if (a === 'rekey') {
      if (!confirm('새 장치 열쇠를 만들면 지금 달린 문 장치는 새 열쇠를 넣을 때까지 문을 못 열어요. 계속할까요?')) return;
      const j = await call({ op: 'gateAdmin', act: 'rekey', gate: id }); if (j.error) return T(j.error); showKey(j.id, j.key, '');
    } else if (a === 'test') {
      const j = await call({ op: 'gateAdmin', act: 'test', gate: id }); T(j.ok ? '열기 명령을 보냈어요. 1~2초 안에 문이 열려야 해요' : (j.error || '보내지 못했어요'));
    } else if (a === 'del') {
      if (!confirm('이 출입문을 지울까요? 문 장치와 출입 확인 화면이 더 이상 동작하지 않아요.')) return;
      const j = await call({ op: 'gateAdmin', act: 'del', gate: id }); if (j.error) return T(j.error); T('지웠어요'); load();
    } else if (a === 'rules') {
      const days = [...document.querySelectorAll('#gDays [data-d].on')].map((b) => b.dataset.d).join('');
      const open = document.getElementById('gOpen').value, close = document.getElementById('gClose').value;
      if ((open && !close) || (!open && close)) return T('여는 시간과 닫는 시간을 둘 다 적거나 둘 다 비워 주세요');
      if (!days) return T('요일을 하나 이상 골라 주세요');
      const j = await call({ op: 'gateRules', all: { open, close, days: days.length === 7 ? '' : days } }); if (j.error) return T(j.error); T('저장했어요'); load();
    } else if (a === 'padd') personForm('');
  }

  function showKey(id, key, name) {
    const el = document.getElementById('gkey'); if (!el) return;
    const conf = `// 아파트홈 문 장치 설정 (${name || id})\n#define AH_GATE_ID "${id}"\n#define AH_GATE_KEY "${key}"\n`;
    el.innerHTML = `<div class="key"><b>문 장치 열쇠 (지금 한 번만 보여요)</b><br>출입문 번호 <code>${E(id)}</code><br>장치 열쇠 <code>${E(key)}</code></div>
      <p class="warn">이 열쇠가 있으면 문을 열 수 있어요. 문 장치를 설치하는 분에게만 전하고, 사진으로 퍼지지 않게 해 주세요.</p>
      <div class="bt"><button class="p" id="gKeyDl">설정 파일 받기</button><button id="gKeyCp">복사하기</button></div>`;
    document.getElementById('gKeyDl').onclick = () => { const b = new Blob([conf], { type: 'text/plain' }); const a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = 'ah_gate_config.h'; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 2000); };
    document.getElementById('gKeyCp').onclick = () => { try { navigator.clipboard.writeText(conf); T('복사했어요'); } catch (e) { T('복사하지 못했어요'); } };
  }

  // 회원별 출입 기간·시간
  function personForm(id) {
    const el = document.getElementById('gPform'); if (!el) return;
    const P = ((G && G.people) || []).find((x) => x.id === id) || { id: '' };
    const members = (db().users || []).filter((u) => { const m = memOf(u); return m && m.status === 'approved'; });
    el.innerHTML = `<div class="row" style="display:block;background:#f8fbff">
      ${id ? `<b>${E(P.name)}</b>` : `<label>회원 이름이나 동·호수로 찾기<input id="gPq" placeholder="예: 홍길동 또는 102 1203" list="gPl"></label><datalist id="gPl">${members.slice(0, 2000).map((u) => { const m = memOf(u); return `<option value="${E(u.name)} ${E(m.dong || '')}동 ${E(m.ho || '')}호 #${E(u.id)}">`; }).join('')}</datalist>`}
      <div class="f2" style="margin-top:10px"><label>시작 날짜<input type="date" id="gPf" value="${E(P.from || '')}"></label><label>끝 날짜<input type="date" id="gPt" value="${E(P.to || '')}"></label></div>
      <div class="f2"><label>여는 시간<input type="time" id="gPs" value="${E(P.start || '')}"></label><label>닫는 시간<input type="time" id="gPe" value="${E(P.end || '')}"></label></div>
      <div class="wd" id="gPd">${WD.map((d) => `<button type="button" data-gpd="1" class="${!P.days || P.days.includes(d) ? 'on' : ''}" data-v="${d}">${d}</button>`).join('')}</div>
      <label style="flex-direction:row;align-items:center;gap:8px;margin:0 0 10px"><input type="checkbox" id="gPb" ${P.block ? 'checked' : ''} style="width:22px;height:22px">출입 잠시 막기</label>
      <label>메모<input id="gPm" value="${E(P.memo || '')}" placeholder="예: 3개월 이용권"></label>
      <div class="bt"><button class="p" data-gpsave="${E(id)}">저장</button>${id ? `<button class="r" data-gpdel="${E(id)}">따로 정한 것 지우기</button>` : ''}</div></div>`;
    el.scrollIntoView({ behavior: 'smooth', block: 'center' });
  }
  async function personSave(id) {
    let pid = id;
    if (!pid) { const q = (document.getElementById('gPq') || {}).value || ''; const m = /#(\S+)$/.exec(q); pid = m ? m[1] : ''; if (!pid) return T('목록에서 회원을 골라 주세요'); }
    const days = [...document.querySelectorAll('#gPd [data-v].on')].map((b) => b.dataset.v).join('');
    const v = (k) => (document.getElementById(k) || {}).value || '';
    const j = await call({ op: 'gateRules', person: { id: pid, from: v('gPf'), to: v('gPt'), start: v('gPs'), end: v('gPe'), days: days.length === 7 ? '' : days, block: !!(document.getElementById('gPb') || {}).checked, memo: v('gPm') } });
    if (j.error) return T(j.error); T('저장했어요'); load();
  }

  // 입주민 명단 맞추기
  function parseCSV(t) {
    const rows = []; let row = [], cur = '', q = false;
    for (let i = 0; i < t.length; i++) { const c = t[i]; if (q) { if (c === '"') { if (t[i + 1] === '"') { cur += '"'; i++; } else q = false; } else cur += c; } else if (c === '"') q = true; else if (c === ',') { row.push(cur); cur = ''; } else if (c === '\n' || c === '\r') { if (c === '\r' && t[i + 1] === '\n') i++; row.push(cur); rows.push(row); row = []; cur = ''; } else cur += c; }
    if (cur || row.length) { row.push(cur); rows.push(row); }
    return rows;
  }
  async function readFile(f) {
    if (/\.csv$/i.test(f.name)) { const buf = await f.arrayBuffer(); let t = new TextDecoder('utf-8').decode(buf); if (t.includes('�')) { try { t = new TextDecoder('euc-kr').decode(buf); } catch (e) {} } return parseCSV(t.replace(/^﻿/, '')); }
    if (!window.XLSX) await new Promise((ok, no) => { const s = document.createElement('script'); s.src = 'https://cdn.jsdelivr.net/npm/xlsx@0.18.5/dist/xlsx.full.min.js'; s.onload = ok; s.onerror = () => no(new Error('엑셀 읽기 도구를 불러오지 못했어요')); document.head.appendChild(s); });
    const wb = XLSX.read(await f.arrayBuffer(), { type: 'array' });
    return XLSX.utils.sheet_to_json(wb.Sheets[wb.SheetNames[0]], { header: 1, raw: false, defval: '' });
  }
  async function onFile(e) {
    const f = e.target.files && e.target.files[0]; if (!f) return; e.target.value = '';
    const out = document.getElementById('gRres'); out.innerHTML = '<p class="gs">읽는 중…</p>';
    try {
      const rows = (await readFile(f)).filter((r) => r && r.some((c) => String(c).trim()));
      let hi = rows.findIndex((r) => r.some((c) => /이름|성명/.test(c)) && r.some((c) => /동/.test(c)));
      if (hi < 0) hi = rows.findIndex((r) => r.some((c) => /이름|성명/.test(c)));
      if (hi < 0) throw new Error('첫 줄에 "동", "호", "이름", "전화번호" 같은 제목 칸이 있어야 해요');
      const H = rows[hi].map((c) => String(c).replace(/\s/g, ''));
      const col = (re) => H.findIndex((c) => re.test(c));
      const cN = col(/이름|성명|입주자/), cP = col(/전화|휴대|연락|핸드폰|폰/), cDH = col(/동호/), cD = cDH >= 0 ? -1 : col(/^동$|동번호|^동\(|동명|^동/), cH = cDH >= 0 ? -1 : col(/^호$|호수|호실|^호/);
      const L = rows.slice(hi + 1).map((r) => { let d = cD >= 0 ? r[cD] : '', h = cH >= 0 ? r[cH] : ''; if (cDH >= 0) { const m = /(\d+)\D+(\d+)/.exec(String(r[cDH])); if (m) { d = m[1]; h = m[2]; } } return { name: String(r[cN] || '').trim(), phone: dg(r[cP]), dong: nz(d), ho: nz(h) }; }).filter((x) => x.name || x.phone);
      if (!L.length) throw new Error('명단에서 사람을 찾지 못했어요');
      const users = (db().users || []).map((u) => ({ u, m: memOf(u) })).filter((x) => x.m && x.u.role !== 'admin');
      const used = new Set(), match = [];
      L.forEach((r) => {
        let hit = r.phone.length >= 10 ? users.find((x) => !used.has(x.u.id) && dg(x.u.phone) === r.phone) : null;
        if (!hit && r.name) hit = users.find((x) => !used.has(x.u.id) && String(x.u.name || '').replace(/\s/g, '') === r.name.replace(/\s/g, '') && nz(x.m.dong) === r.dong && nz(x.m.ho) === r.ho && r.dong);
        if (hit) { used.add(hit.u.id); match.push({ r, x: hit }); }
      });
      const pend = match.filter((p) => p.x.m.status === 'pending'), okd = match.filter((p) => p.x.m.status === 'approved');
      const notIn = users.filter((x) => x.m.status === 'approved' && !used.has(x.u.id) && (x.u.role || 'resident') === 'resident' && !x.u.outsider);
      const noAcc = L.filter((r) => !match.some((p) => p.r === r));
      ROST = pend;
      const room = (m) => [m.dong && m.dong + '동', m.ho && m.ho + '호'].filter(Boolean).join(' ');
      out.innerHTML = `<div class="sum"><div><b>${L.length}</b><small>명단 인원</small></div><div><b>${okd.length}</b><small>이미 승인된 회원</small></div><div><b style="color:#b54708">${pend.length}</b><small>명단에 있고 승인 기다림</small></div><div><b>${noAcc.length}</b><small>아직 가입 안 함</small></div></div>
        ${pend.length ? `<h4>승인 기다리는 분 (명단과 맞음)</h4><div class="ls">${pend.map((p) => `<div>${E(p.x.u.name)} · ${E(room(p.x.m))}</div>`).join('')}</div><button class="big" data-rok="1">${pend.length}명 한 번에 승인</button>` : ''}
        ${notIn.length ? `<h4>명단에 없는 승인 회원 ${notIn.length}명 (이사 갔는지 확인해 주세요)</h4><div class="ls">${notIn.map((x) => `<div>${E(x.u.name)} · ${E(room(x.m))}</div>`).join('')}</div>` : ''}
        ${noAcc.length ? `<h4>아직 아파트홈 가입 안 한 분 ${noAcc.length}명</h4><div class="ls">${noAcc.slice(0, 300).map((r) => `<div>${E(r.name)} · ${E(room(r))}</div>`).join('')}</div>` : ''}`;
    } catch (er) { out.innerHTML = `<p class="warn">${E(er.message || '읽지 못했어요')}</p>`; }
  }
  function rosterApprove() {
    if (!ROST || !ROST.length) return;
    if (!confirm(`명단과 맞는 ${ROST.length}명을 승인할까요?`)) return;
    let n = 0;
    ROST.forEach((p) => {
      try {
        if (p.x.m.main) { if (App.ACT.aApprove) { App.ACT.aApprove({ dataset: { id: p.x.u.id, role: 'resident' } }); n++; } }
        else if (App.ACT.aMemApprove) { App.ACT.aMemApprove({ dataset: { id: p.x.u.id, i: String(p.x.m.i) } }); n++; }
      } catch (e) {}
    });
    ROST = null; T(`${n}명을 승인했어요`);
    const out = document.getElementById('gRres'); if (out) out.innerHTML = `<p class="gs">${n}명을 승인했어요.</p>`;
  }

  document.addEventListener('click', onClick);
  document.addEventListener('change', (e) => { if (e.target && e.target.id === 'gRoster') onFile(e); });
  window.AHGate = { mount(apt) { APT = apt; const box = document.getElementById('a10gate'); if (box) box.innerHTML = '<p class="muted" style="padding:10px 4px">출입 관리 불러오는 중…</p>'; load(); } };
})();
