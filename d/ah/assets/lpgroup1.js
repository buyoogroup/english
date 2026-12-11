/* 프로그램 묶음 도우미
   1) 프로그램 추가·수정 창: 이름이 같은 프로그램(시간·요일·개월 수만 다른 것)이 있으면 "같이 묶기"를 제안해요
   2) 관리자 프로그램 화면: 묶음 정리 제안과 묶음별 시간표 표를 맨 위에 보여 줘요 */
(function () {
  if (window.__lpg1) return; window.__lpg1 = 1;
  const AGE = /\(\s*\d+\s*[~-]\s*\d+\s*(?:개월|세|살)[^)]*\)|\d+\s*[~-]\s*\d+\s*(?:개월|세|살)(?:\s*\([^)]*\))?|\(\s*\d+\s*(?:개월|세|살)[^)]*\)/;
  const DAYT = /^[\[(]?[월화수목금토일](?:\s*[,/·]?\s*[월화수목금토일])*(?:요일)?[\])]?,?$/;
  const TIMET = /^(?:오전|오후|저녁|아침|밤|낮)?\s*\d{1,2}(?::\d{2})?(?:시(?:\s*\d{1,2}\s*분|반)?)?(?:~|-)?(?:\d{1,2}(?::\d{2})?)?$|^(?:오전|오후|저녁|아침|밤|낮)$|^~$|^\d{1,2}분$|^(?:오전|오후|저녁|아침|낮|밤)반$/;
  function split(name) {
    let s = String(name || '').replace(/\s+/g, ' ').trim(), age = '';
    const m = s.match(AGE);
    if (m) { age = (m[0][0] === '(' ? m[0].slice(1, -1) : m[0]).trim(); s = (s.slice(0, m.index) + ' ' + s.slice(m.index + m[0].length)).replace(/\s+/g, ' ').trim(); }
    const keep = [], drop = [];
    s.split(' ').forEach((t, i) => { if (i > 0 && (DAYT.test(t) || TIMET.test(t))) drop.push(t); else keep.push(t); });
    const key = keep.join(' ').replace(/[\s·,\-]+$/, '').trim();
    return { key, opt: age || drop.join(' '), norm: key.replace(/\s+/g, '').toLowerCase() };
  }
  // 일정 글자에서 시간 순서를 뽑아요 (14:20, 오전 9시30분, 4:30 모두)
  const TRX = /(오전|오후|저녁|아침|밤|낮)?\s*(\d{1,2})\s*(?::\s*(\d{2})|시\s*(?:(\d{1,2})\s*분|(반))?)/;
  const tKey = (s) => { const m = String(s || '').match(TRX); if (!m || (!m[3] && !/시/.test(m[0]))) return 9999; let h = Number(m[2]); if (/오후|저녁|밤/.test(m[1] || '') && h < 12) h += 12; else if (!m[1] && h < 7) h += 12; return h * 60 + Number(m[3] || m[4] || (m[5] ? 30 : 0)); };
  window.AHLPG = { split, tKey };

  const progs = () => { try { return (db().liteProgs || []); } catch (e) { return []; } };
  const apps = () => { try { return (db().liteApps || []); } catch (e) { return []; } };
  const DAY = 864e5;
  const active = (p) => !p.hidden && p.status !== 'closed' && (!p.applyEnd || Date.parse(p.applyEnd) > Date.now() - 14 * DAY);
  const stOf = (p) => {
    const now = Date.now();
    if (p.status === 'closed' || (p.applyEnd && Date.parse(p.applyEnd) < now)) return ['x', '마감'];
    if (p.applyStart && Date.parse(p.applyStart) > now) return ['s', '모집 예정'];
    if (p.max && (p.current || 0) >= p.max) return ['w', '정원 마감'];
    return ['o', '모집중'];
  };
  const E = (s) => (window.esc ? esc(s) : String(s == null ? '' : s));

  // 같은 이름(시간만 다른) 프로그램 찾기
  function siblings(aptId, name, selfId) {
    const k = split(name).norm; if (!k || k.length < 2) return [];
    return progs().filter((p) => p.aptId === aptId && p.id !== selfId && active(p) && split(p.name).norm === k);
  }
  function suggestions(aptId) {
    const M = new Map();
    progs().filter((p) => p.aptId === aptId && active(p)).forEach((p) => { const k = split(p.name).norm; if (!k) return; if (!M.has(k)) M.set(k, []); M.get(k).push(p); });
    return [...M.values()].filter((v) => v.length > 1 && !(v.every((p) => p.group) && new Set(v.map((p) => p.group)).size === 1));
  }
  const groupName = (list) => { const g = list.map((p) => p.group).filter(Boolean); const c = {}; g.forEach((x) => c[x] = (c[x] || 0) + 1); const best = Object.keys(c).sort((a, b) => c[b] - c[a])[0]; const k = split(list[0].name).key; return best && split(best).norm === split(list[0].name).norm ? best : k; };
  function mergeList(list, name) {
    list.forEach((p) => { p.group = name; if (!p.opt) p.opt = split(p.name).opt || p.schedule || ''; p.updatedAt = new Date().toISOString(); });
  }

  // ───── 1) 추가·수정 창 제안 ─────
  let PEND = null;
  function wrapSave() {
    const F = window.App && App.FORM; if (!F || !F.lSave || F.lSave.__lpg) return;
    const o = F.lSave;
    F.lSave = function (t) {
      const r = o.apply(this, arguments);
      try {
        if (PEND && !document.getElementById('lpF')) {
          const L = PEND.ids.map((id) => byId('liteProgs', id)).filter(Boolean);
          if (L.length) { mergeList(L, PEND.name); save(); App.refresh(); toast(`${L.length + 1}개 반을 '${PEND.name}'(으)로 묶었어요`); }
        }
      } catch (e) { console.warn(e); }
      if (!document.getElementById('lpF')) PEND = null;
      return r;
    };
    F.lSave.__lpg = 1;
  }
  function formHint(form) {
    const nm = form.querySelector('[name="name"]'), gp = form.querySelector('[name="group"]'), op = form.querySelector('[name="opt"]'); if (!nm || !gp) return;
    const idEl = form.querySelector('[name="id"]'), self = idEl && idEl.value ? byId('liteProgs', idEl.value) : null;
    const aptId = self ? self.aptId : aptOfPage();
    let box = form.querySelector('.lpg-hint');
    if (!box) { box = document.createElement('div'); box.className = 'lpg-hint'; const row = gp.closest('.row2') || gp.closest('label'); row.parentNode.insertBefore(box, row); }
    const draw = () => {
      const sib = siblings(aptId || (self && self.aptId), nm.value, self && self.id);
      const gname = sib.length ? groupName(sib.concat([{ name: nm.value, group: gp.value }])) : '';
      if (!sib.length || (gp.value.trim() && sib.every((p) => p.group === gp.value.trim()))) { box.innerHTML = ''; box.style.display = 'none'; return; }
      box.style.display = '';
      const on = PEND && PEND.name === gname;
      box.innerHTML = `<b>같은 프로그램 ${sib.length}개가 더 있어요</b><small>${sib.slice(0, 4).map((p) => E(p.opt || p.name) + (p.schedule ? ' · ' + E(p.schedule) : '')).join('<br>')}</small>
        <p>묶으면 입주민 화면에 카드 하나로 보이고, 누르면 반별 시간표로 골라 신청해요.</p>
        <button type="button" class="btn sm ${on ? 'outline' : 'primary'}" data-lpg="form">${on ? '✓ 저장할 때 같이 묶여요' : `'${E(gname)}'(으)로 같이 묶기`}</button>`;
      box.querySelector('[data-lpg="form"]').onclick = () => {
        wrapSave();
        PEND = { name: gname, ids: sib.map((p) => p.id) };
        gp.value = gname; if (op && !op.value.trim()) op.value = split(nm.value).opt || '';
        draw();
      };
    };
    nm.addEventListener('input', draw); gp.addEventListener('input', draw); draw();
  }

  // ───── 2) 프로그램 화면: 묶음 정리 + 묶음별 시간표 ─────
  const OPEN = {};
  function aptOfPage() {
    const b = document.querySelector('.lp-grid [data-id]'); const p = b && byId('liteProgs', b.dataset.id);
    return p ? p.aptId : (localStorage.getItem('apthome_admin_apt') || '');
  }
  function panel(aptId) {
    const sug = suggestions(aptId);
    const G = new Map();
    progs().filter((p) => p.aptId === aptId && p.group && active(p)).forEach((p) => { if (!G.has(p.group)) G.set(p.group, []); G.get(p.group).push(p); });
    if (!sug.length && !G.size) return '';
    const AP = apps();
    const waitN = (p) => AP.filter((a) => a.progId === p.id && a.status === 'waiting').length;
    const row = (p) => { const [c, t] = stOf(p); return `<div class="lpg-r"><span class="c-opt"><b>${E(p.opt || p.name)}</b>${p.instructor ? `<small>${E(p.instructor)}</small>` : ''}</span>
      <span class="c-time">${E(p.schedule || '시간 미정')}</span><span class="c-num"><small>정원</small>${p.max || '-'}</span><span class="c-num"><small>신청</small><b>${p.current || 0}</b></span><span class="c-num"><small>대기</small>${waitN(p)}</span>
      <span class="c-st"><i class="lpg-st ${c}">${t}</i></span><span class="c-act"><button class="btn xs outline" data-act="lApps" data-id="${p.id}">신청자</button><button class="btn xs outline" data-act="lEdit" data-id="${p.id}">수정</button></span></div>`; };
    const sugHtml = sug.length ? `<div class="lpg-sug"><b>📎 묶으면 좋은 프로그램이 있어요</b><p>이름이 같고 시간·대상만 다른 프로그램이에요. 묶으면 입주민 화면에 카드 하나로 보이고 반별 시간표로 골라요.</p>
      ${sug.map((v, i) => `<div class="lpg-sr"><span><b>${E(groupName(v))}</b><small>${v.map((p) => E(split(p.name).opt || p.opt || p.schedule || p.name)).join(' · ')}</small></span><button class="btn sm primary" data-lpg-merge="${i}">${v.length}개 같이 묶기</button></div>`).join('')}</div>` : '';
    const grp = [...G.entries()].map(([g, L]) => {
      L.sort((a, b) => tKey(a.schedule) - tKey(b.schedule));
      const sum = L.reduce((n, p) => n + (p.current || 0), 0), cap = L.reduce((n, p) => n + (p.max || 0), 0), wt = L.reduce((n, p) => n + waitN(p), 0);
      const open = OPEN[g] !== undefined ? OPEN[g] : (window.innerWidth > 760 || G.size <= 1);
      return `<details class="lpg-g" data-g="${E(g)}" ${open ? 'open' : ''}><summary><b>${E(g)}</b><span>${L.length}개 반 · 신청 ${sum}${cap ? '/' + cap : ''}명${wt ? ` · 대기 ${wt}명` : ''}</span><i>${open ? '접기' : '펼치기'}</i></summary>
        <div class="lpg-h"><span class="c-opt">반</span><span class="c-time">요일·시간</span><span class="c-num">정원</span><span class="c-num">신청</span><span class="c-num">대기</span><span class="c-st">상태</span><span class="c-act"></span></div>
        ${L.map(row).join('')}<div class="lpg-add"><button class="btn xs ghost" data-act="lCopy" data-id="${L[L.length - 1].id}">＋ 같은 묶음에 반 추가(복사해서 만들기)</button></div></details>`;
    }).join('');
    return `${sugHtml}${G.size ? `<div class="lpg-tt"><div class="lpg-tth"><b>🗓 프로그램별 시간표</b><small>묶음마다 반별 시간과 신청 현황을 한 번에 봐요</small></div>${grp}</div>` : ''}`;
  }
  function inject() {
    const grid = document.querySelector('.lp-grid'); if (!grid) return;
    const host = grid.parentNode; const tb = grid.previousElementSibling && grid.previousElementSibling.classList.contains('toolbar') ? grid.previousElementSibling : grid;
    const aptId = aptOfPage(); if (!aptId) return;
    const html = panel(aptId);
    let box = document.getElementById('lpgBox');
    const sig = aptId + '|' + html.length + '|' + html.slice(0, 200);
    if (box && box.dataset.sig === sig) return;
    if (!html) { if (box) box.remove(); return; }
    if (!box) { box = document.createElement('section'); box.id = 'lpgBox'; host.insertBefore(box, tb); }
    box.dataset.sig = sig; box.innerHTML = html;
    const sug = suggestions(aptId);
    box.querySelectorAll('[data-lpg-merge]').forEach((b) => b.onclick = () => {
      const v = sug[Number(b.dataset.lpgMerge)]; if (!v) return; const name = groupName(v);
      const go = () => { mergeList(v, name); save(); toast(`${v.length}개 반을 '${name}'(으)로 묶었어요`); App.refresh(); };
      const msg = `'${name}'(으)로 묶을까요? 대상: ${v.map((p) => p.name).join(', ')}. 입주민 화면에서 카드 하나로 보이고, 정원과 신청자는 반마다 그대로 따로 관리돼요.`;
      if (window.confirmBox) confirmBox(msg, go, { ok: '묶기', dark: true }); else if (confirm(msg)) go();
    });
    box.querySelectorAll('details.lpg-g').forEach((d) => d.addEventListener('toggle', () => { OPEN[d.dataset.g] = d.open; const i = d.querySelector('summary i'); if (i) i.textContent = d.open ? '접기' : '펼치기'; }));
  }

  const css = document.createElement('style');
  css.textContent = `.lpg-hint{background:#eef6ff;border:1px solid #cfe3fb;border-radius:12px;padding:12px 14px;margin:4px 0 10px;color:#123}.lpg-hint b{display:block;font-size:15px}.lpg-hint small{display:block;color:#557;margin:4px 0;font-size:13px;line-height:1.5}.lpg-hint p{margin:4px 0 8px;font-size:13.5px;color:#345}
#lpgBox{margin:0 0 14px;display:grid;gap:12px}.lpg-sug,.lpg-tt{background:var(--surface,#fff);border:1px solid var(--line,#e3e8ef);border-radius:16px;padding:14px 16px}
.lpg-sug{background:#fffaf0;border-color:#f3d27a}.lpg-sug p{margin:4px 0 10px;font-size:14px;color:var(--sub,#555)}.lpg-sr{display:flex;align-items:center;gap:10px;padding:8px 0;border-top:1px dashed #ecd9a8}.lpg-sr span{flex:1;min-width:0}.lpg-sr small{display:block;color:var(--sub,#666);font-size:13px}
.lpg-tth{display:flex;align-items:baseline;gap:10px;flex-wrap:wrap;margin-bottom:6px}.lpg-tth small{color:var(--sub,#666)}
.lpg-g{border-top:1px solid var(--line,#e3e8ef);padding:6px 0}.lpg-g summary{display:flex;align-items:center;gap:10px;cursor:pointer;padding:8px 0;list-style:none;flex-wrap:wrap}.lpg-g summary::-webkit-details-marker{display:none}.lpg-g summary b{font-size:16px}.lpg-g summary span{color:var(--sub,#666);font-size:13.5px}.lpg-g summary i{margin-left:auto;font-style:normal;font-size:13px;color:var(--pri,#1677d2);font-weight:700}
.lpg-h,.lpg-r{display:grid;grid-template-columns:minmax(120px,1.3fr) minmax(140px,1.6fr) 56px 56px 56px 84px 150px;gap:8px;align-items:center;padding:8px 6px}
.lpg-h{font-size:12.5px;color:var(--faint,#889);font-weight:700;border-bottom:1px solid var(--line,#e3e8ef)}.lpg-h .c-num,.lpg-r .c-num{text-align:center}.lpg-r{border-bottom:1px solid #f0f2f6}.lpg-r .c-opt small{display:block;color:var(--sub,#666);font-size:12.5px}.lpg-r .c-num small{display:none}
.lpg-r .c-act{display:flex;gap:6px;justify-content:flex-end}.lpg-st{font-style:normal;font-size:12.5px;font-weight:800;padding:3px 8px;border-radius:99px;background:#eef1f5;color:#556}.lpg-st.o{background:#e6f6ec;color:#16794a}.lpg-st.w{background:#fff3dc;color:#a8650b}.lpg-st.s{background:#eaf1fd;color:#1d5fbf}
.lpg-add{padding:8px 0 2px}
@media (max-width:760px){.lpg-h{display:none}.lpg-r{grid-template-columns:1fr auto auto auto;grid-template-areas:"opt opt opt st" "time time time time" "n1 n2 n3 act";row-gap:4px;padding:10px 2px}.lpg-r .c-opt{grid-area:opt}.lpg-r .c-time{grid-area:time;color:var(--sub,#555);font-size:14px}.lpg-r .c-st{grid-area:st;text-align:right}.lpg-r .c-num:nth-of-type(3){grid-area:n1}.lpg-r .c-num:nth-of-type(4){grid-area:n2}.lpg-r .c-num:nth-of-type(5){grid-area:n3}.lpg-r .c-act{grid-area:act}.lpg-r .c-num{font-size:13.5px;text-align:left}.lpg-r .c-num small{display:inline;margin-right:3px;color:var(--faint,#889)}.lpg-sr{flex-wrap:wrap}}`;
  document.head.appendChild(css);

  let tick = 0;
  const mo = new MutationObserver(() => { if (tick) return; tick = requestAnimationFrame(() => { tick = 0; try { const f = document.getElementById('lpF'); if (f && !f.dataset.lpg) { f.dataset.lpg = '1'; wrapSave(); formHint(f); } inject(); } catch (e) { console.warn(e); } }); });
  mo.observe(document.documentElement, { childList: true, subtree: true });
})();
