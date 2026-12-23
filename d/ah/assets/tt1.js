// 홈 화면 "시간표 보기" 버튼: 누르면 그 단지의 월별 시간표 이미지를 크게 보여 줘요.
// 총괄관리자는 같은 화면에서 이번 달·다음 달 시간표 이미지를 올리고 바꿀 수 있어요.
// 저장 위치: 단지(apartments) 정보의 tt 항목 { "2027-01": { url, at, by, name } }
(function () {
  if (!window.App) return;
  const st = document.createElement('style');
  st.textContent = `.tt-tile span{font-size:24px;line-height:1}
  .tt-ov{position:fixed;inset:0;z-index:9999;background:#fff;display:flex;flex-direction:column}
  .tt-hd{display:flex;align-items:center;gap:8px;padding:12px 14px;border-bottom:1px solid #e5ebf1}
  .tt-hd b{flex:1;font-size:19px;line-height:1.3;word-break:keep-all}
  .tt-x{flex:none;border:0;background:#f1f4f8;border-radius:12px;width:46px;height:46px;font-size:22px;font-weight:800}
  .tt-tabs{display:flex;gap:8px;padding:10px 14px 0;flex-wrap:wrap}
  .tt-tabs button{border:1.5px solid #d6e0ea;background:#fff;border-radius:999px;padding:9px 16px;font-size:16px;font-weight:800;color:#33404d}
  .tt-tabs button.on{background:#1677d2;border-color:#1677d2;color:#fff}
  .tt-bd{flex:1;overflow:auto;padding:12px 14px 24px;-webkit-overflow-scrolling:touch}
  .tt-bd img{display:block;width:100%;height:auto;border-radius:10px;border:1px solid #e5ebf1;background:#f7f9fb}
  .tt-tip{font-size:15px;color:#5b6876;margin:10px 2px 0;line-height:1.5;word-break:keep-all}
  .tt-big{display:block;text-align:center;margin:12px 0 0;padding:14px;border-radius:14px;background:#eef5fc;color:#0f5fae;font-weight:800;font-size:17px;text-decoration:none}
  .tt-empty{text-align:center;padding:40px 10px;color:#5b6876;font-size:17px;line-height:1.6;word-break:keep-all}
  .tt-adm{margin-top:18px;padding:14px;border-radius:14px;background:#f6f8fb;border:1px dashed #c9d6e3;display:grid;gap:10px}
  .tt-adm b{font-size:16px}.tt-adm .row{display:flex;gap:8px;flex-wrap:wrap;align-items:center}
  .tt-adm select{min-height:46px;border:1.5px solid #d6e0ea;border-radius:12px;padding:0 10px;font-size:16px;font-weight:700;background:#fff}
  .tt-adm label.btn,.tt-adm button{min-height:46px;border-radius:12px;font-size:16px;font-weight:800;padding:0 16px;display:inline-flex;align-items:center;cursor:pointer}
  .tt-up{background:#1677d2;color:#fff;border:0}.tt-del{background:#fff;color:#d64545;border:1.5px solid #f0c4c4}
  .tt-adm small{color:#6b7785;font-size:14px;line-height:1.5}`;
  document.head.appendChild(st);

  const E = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
  const me = () => (window.Session && Session.get && Session.get()) || null;
  const adm = (u) => !!(u && window.isAdmin && isAdmin(u));
  const apt = (id) => ((window.db && db().apartments) || []).find((a) => a.id === id);
  const mk = (d) => d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0');
  const addM = (n) => { const d = new Date(); d.setDate(1); d.setMonth(d.getMonth() + n); return mk(d); };
  const mLabel = (k) => { const [y, m] = k.split('-').map(Number); return (y !== new Date().getFullYear() ? y + '년 ' : '') + m + '월'; };

  // 홈 화면이 보여 주는 단지와 같은 단지를 골라요
  function curAptId() {
    const u = me(); if (!u) return '';
    const sel = localStorage.getItem('apthome_admin_apt');
    if (adm(u)) { if (sel && apt(sel)) return sel; }
    else {
      const mine = [u.aptId, ...(u.memberships || []).filter((m) => m.status === 'approved').map((m) => m.aptId)].filter((a) => a && apt(a));
      if (sel && mine.includes(sel)) return sel;
    }
    if (u.aptId && apt(u.aptId)) return u.aptId;
    const aps = (window.db && db().apartments) || [];
    return ((aps.find((a) => !a.test) || aps[0]) || {}).id || '';
  }
  // 입주민에게는 지난달·이번 달·다음 달 시간표만 보여요
  function months(a) {
    const tt = (a && a.tt) || {}, lo = addM(-1), hi = addM(1);
    return Object.keys(tt).filter((k) => tt[k] && tt[k].url && k >= lo && k <= hi).sort();
  }
  function pick(list) {
    if (!list.length) return '';
    const cur = addM(0), nx = addM(1);
    if (new Date().getDate() >= 15 && list.includes(nx)) return nx;
    if (list.includes(cur)) return cur;
    return list[list.length - 1];
  }

  function addTile() {
    try {
      const u = me(); if (!u) return;
      const h = ((location.hash || '#/home').replace(/^#\/?/, '').split(/[/?]/)[0]) || 'home';
      if (h !== 'home') return;
      const sec = document.querySelector('section.tiles'); if (!sec) return;
      const id = curAptId(), a = apt(id);
      const old = sec.querySelector('.tt-tile');
      const show = a && (months(a).length || adm(u));
      if (!show) { if (old) old.remove(); return; }
      if (old && old.dataset.apt === id) return;
      if (old) old.remove();
      const b = document.createElement('button');
      b.type = 'button'; b.className = 'tile tt-tile'; b.dataset.apt = id;
      b.innerHTML = `<span>${window.icon ? icon('calendar', 26) : '🗓️'}</span><b>시간표 보기</b>`;
      b.addEventListener('click', (ev) => { ev.preventDefault(); ev.stopPropagation(); open(id); });
      sec.appendChild(b);
      sec.classList.remove('one');
    } catch (e) { /* 버튼은 없어도 앱은 그대로 돌아가요 */ }
  }

  let OV = null, SEL = '';
  function close() { if (OV) { OV.remove(); OV = null; document.body.style.overflow = ''; } }
  function open(id) {
    close();
    const a = apt(id); if (!a) return;
    OV = document.createElement('div'); OV.className = 'tt-ov'; OV.setAttribute('role', 'dialog');
    document.body.appendChild(OV); document.body.style.overflow = 'hidden';
    SEL = pick(months(a));
    draw(id);
    history.pushState({ tt: 1 }, '');
  }
  window.addEventListener('popstate', () => { if (OV) close(); });

  function draw(id) {
    if (!OV) return;
    const a = apt(id), u = me(), list = months(a), tt = (a && a.tt) || {};
    if (SEL && !list.includes(SEL)) SEL = pick(list);
    const cur = SEL && tt[SEL];
    const nx = addM(1), now = addM(0);
    const upFor = adm(u) ? (new Date().getDate() >= 15 ? nx : now) : '';
    OV.innerHTML = `<div class="tt-hd"><b>${E(a.name)} 시간표</b><button class="tt-x" aria-label="닫기">✕</button></div>
      ${list.length > 1 ? `<div class="tt-tabs">${list.map((k) => `<button data-m="${k}" class="${k === SEL ? 'on' : ''}">${mLabel(k)}</button>`).join('')}</div>` : ''}
      <div class="tt-bd">
        ${cur ? `<img src="${E(cur.url)}" alt="${E(a.name)} ${mLabel(SEL)} 시간표">
          <p class="tt-tip">손가락 두 개로 벌리면 크게 볼 수 있어요.</p>
          <a class="tt-big" href="${E(cur.url)}" target="_blank" rel="noopener">${mLabel(SEL)} 시간표 크게 보기</a>`
        : `<div class="tt-empty">아직 올라온 시간표가 없어요.<br>시간표가 나오면 여기서 볼 수 있어요.</div>`}
        ${adm(u) ? `<div class="tt-adm"><b>시간표 올리기 (총괄관리자만 보여요)</b>
          <div class="row"><select class="tt-mon">${[addM(-1), now, nx, addM(2)].map((k) => `<option value="${k}" ${k === (SEL || upFor) ? 'selected' : ''}>${mLabel(k)} 시간표</option>`).join('')}</select>
          <label class="btn tt-up">사진 올리기<input type="file" accept="image/*" hidden class="tt-file"></label>
          ${cur ? '<button class="tt-del">이 달 시간표 빼기</button>' : ''}</div>
          <small>같은 달에 다시 올리면 새 사진으로 바뀌어요. 입주민 홈의 "시간표 보기"에 바로 나와요.</small></div>` : ''}
      </div>`;
    OV.querySelector('.tt-x').onclick = () => history.back();
    OV.querySelectorAll('.tt-tabs [data-m]').forEach((b) => b.onclick = () => { SEL = b.dataset.m; draw(id); });
    const f = OV.querySelector('.tt-file');
    if (f) f.onchange = (ev) => upload(id, OV.querySelector('.tt-mon').value, ev.target.files && ev.target.files[0]);
    const d = OV.querySelector('.tt-del');
    if (d) d.onclick = () => remove(id, SEL);
  }

  // 사진은 긴 쪽 2400px까지 줄여 글씨가 또렷하게 남게 올려요
  function shrink(file) {
    return new Promise((ok, no) => {
      const r = new FileReader(); r.onerror = () => no(new Error('사진을 읽지 못했어요'));
      r.onload = () => { const im = new Image(); im.onerror = () => no(new Error('사진을 열지 못했어요'));
        im.onload = () => { const k = Math.min(1, 2400 / Math.max(im.width, im.height)); const c = document.createElement('canvas'); c.width = Math.round(im.width * k); c.height = Math.round(im.height * k);
          const g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height); g.drawImage(im, 0, 0, c.width, c.height);
          c.toBlob((b) => (b ? ok(b) : no(new Error('사진을 줄이지 못했어요'))), 'image/jpeg', 0.92); };
        im.src = r.result; };
      r.readAsDataURL(file);
    });
  }
  async function upload(id, mon, file) {
    const u = me(); if (!file || !adm(u)) return;
    if (!/^\d{4}-\d{2}$/.test(mon)) return;
    const a = apt(id); if (!a) return;
    if (a.tt && a.tt[mon] && a.tt[mon].url && !confirm(`${mLabel(mon)} 시간표가 이미 있어요. 새 사진으로 바꿀까요?`)) return;
    try {
      window.toast && toast('시간표를 올리는 중이에요');
      const blob = await shrink(file);
      if (!(window.AH && AH.remote && AH.remote.sb)) throw new Error('서버에 연결되지 않았어요');
      const rnd = Math.random().toString(36).slice(2, 8);
      const path = `tt/${id}/${mon}-${Date.now().toString(36)}${rnd}.jpg`;
      const { error } = await AH.remote.sb.storage.from('media').upload(path, blob, { contentType: 'image/jpeg' });
      if (error) throw error;
      const url = AH.remote.sb.storage.from('media').getPublicUrl(path).data.publicUrl;
      const tt = { ...(a.tt || {}) };
      // 이전 사진 주소도 기록으로 남겨 둬요
      const prev = tt[mon] && tt[mon].url ? [{ url: tt[mon].url, at: tt[mon].at, name: tt[mon].name }, ...((tt[mon].prev) || [])].slice(0, 10) : (tt[mon] && tt[mon].prev) || [];
      tt[mon] = { url, at: new Date().toISOString(), by: u.id, name: String(u.name || '').slice(0, 20), prev };
      a.tt = tt;
      window.save && save();
      SEL = mon; draw(id); addTile();
      window.toast && toast(`${mLabel(mon)} 시간표를 올렸어요`);
    } catch (e) {
      window.toast && toast((e && e.message) || '시간표를 올리지 못했어요', 'err');
    }
  }
  function remove(id, mon) {
    const u = me(), a = apt(id); if (!adm(u) || !a || !a.tt || !a.tt[mon]) return;
    if (!confirm(`${mLabel(mon)} 시간표를 빼요. 입주민 화면에서도 안 보여요. 뺄까요?`)) return;
    const tt = { ...a.tt };
    // 사진 주소는 지우지 않고 숨김 기록으로 남겨요
    tt[mon] = { url: '', at: new Date().toISOString(), by: u.id, name: String(u.name || '').slice(0, 20), prev: [{ url: a.tt[mon].url, at: a.tt[mon].at, name: a.tt[mon].name }, ...(a.tt[mon].prev || [])].slice(0, 10) };
    a.tt = tt; window.save && save();
    SEL = ''; draw(id); addTile();
    window.toast && toast('시간표를 뺐어요');
  }

  window.TT = { open, curAptId };
  const r = App.render;
  App.render = function () { const x = r.apply(this, arguments); setTimeout(addTile, 70); return x; };
  window.addEventListener('hashchange', () => setTimeout(addTile, 150));
  setTimeout(addTile, 1300);
})();
