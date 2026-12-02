/* 아파트홈: 외부 회원(이 아파트에 살지 않는 분) 가입
   1) 외부 회원을 받는 단지(아파트 설정 outsiderOk)에서만 가입 화면에 "입주민 / 외부에서 다녀요"를 고르게 해요
   2) 외부 회원은 동·호수 대신 사는 동네(시·구·동)만 받아요. 상세 주소는 받지 않아요
   3) 동·호수가 맞지 않게 적힌 회원이나 운영사가 다시 확인하라고 표시한 회원은 로그인할 때 한 번 다시 골라요
   4) 내 정보 수정에서도 입주민·외부 회원을 바꿀 수 있어요 */
(function () {
  if (!window.App || !window.AH || window.AHOut) return;
  const E = (s) => (window.esc ? esc(s) : String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c])));

  /* ---------- 대구 구·군과 동 ---------- */
  const DAEGU = {
    '중구': ['남산동', '대봉동', '대신동', '동인동', '삼덕동', '성내동', '봉산동', '덕산동', '계산동', '동산동', '공평동', '문화동', '포정동', '향촌동'],
    '수성구': ['범어동', '만촌동', '수성동', '황금동', '중동', '상동', '파동', '두산동', '지산동', '범물동', '고산동'],
    '남구': ['대명동', '봉덕동', '이천동'],
    '동구': ['신암동', '신천동', '효목동', '도평동', '불로봉무동', '지저동', '동촌동', '방촌동', '해안동', '안심동', '혁신동', '공산동'],
    '서구': ['내당동', '비산동', '평리동', '상중이동', '원대동'],
    '북구': ['고성동', '칠성동', '침산동', '노원동', '산격동', '복현동', '대현동', '검단동', '무태조야동', '관문동', '태전동', '구암동', '관음동', '읍내동', '동천동', '국우동'],
    '달서구': ['성당동', '두류동', '본리동', '감삼동', '죽전동', '장기동', '용산동', '이곡동', '신당동', '월성동', '진천동', '유천동', '상인동', '도원동', '송현동', '본동'],
    '달성군': ['화원읍', '논공읍', '다사읍', '유가읍', '옥포읍', '현풍읍', '가창면', '하빈면', '구지면'],
    '군위군': ['군위읍', '소보면', '효령면', '부계면', '우보면', '의흥면', '산성면', '삼국유사면']
  };
  const SHORT = { '서울특별시': '서울', '부산광역시': '부산', '대구광역시': '대구', '인천광역시': '인천', '광주광역시': '광주', '대전광역시': '대전', '울산광역시': '울산', '세종특별자치시': '세종' };
  const apt = (id) => (window.byId && byId('apartments', id)) || null;
  const mainId = (id) => (AH.mainApt ? AH.mainApt(id) : id);
  const allows = (id) => { const a = apt(mainId(id)); return !!(a && a.outsiderOk); };
  // 단지 주소에서 기본 시·구를 정해요 (예: 대구광역시 중구 남산동 → 대구광역시, 중구)
  const baseOf = (id) => { const p = String((apt(mainId(id)) || {}).address || '').trim().split(/\s+/); return { sido: p[0] || '대구광역시', gu: p[1] || '중구', dong: p[2] || '' }; };
  const clean = (s, n) => String(s || '').replace(/[<>"'`]/g, '').replace(/\s+/g, ' ').trim().slice(0, n || 20);
  function regionText(r) {
    if (!r) return '';
    if (r.text) return clean(r.text, 40);
    return [SHORT[r.sido] || r.sido, r.gu, r.dong].filter(Boolean).join(' ');
  }
  const isOut = (u) => !!(u && u.outsider === true);
  // 동·호 표시: 외부 회원이면 "외부 · 사는 동네"
  function dongHo(u, sep) {
    if (!u) return '';
    if (isOut(u)) return '외부 회원' + (u.region ? ' · ' + regionText(u.region) : '');
    return u.dong ? u.dong + '동 ' + (u.ho || '') + '호' : '';
  }

  /* ---------- 화면 모양 ---------- */
  const css = `
  .ow{margin:4px 0 2px;padding:14px;border-radius:16px;background:#f4f9fe;border:1.5px solid #d6e8f6}
  .ow-q{display:block;font-size:18px;font-weight:800;color:#10263a;margin:0 0 10px}
  .ow-ops{display:grid;grid-template-columns:1fr 1fr;gap:8px}
  .ow-op{position:relative;margin:0!important;display:block!important;padding:0!important}
  .ow-op input{position:absolute;opacity:0;width:1px;height:1px;pointer-events:none}
  .ow-op span{display:grid;gap:3px;justify-items:center;min-height:78px;padding:12px 8px;border-radius:16px;border:2px solid #cfdce8;background:#fff;font-size:17px;font-weight:800;color:#22364a;text-align:center;line-height:1.3;cursor:pointer;word-break:keep-all}
  .ow-op span i{font-style:normal;font-size:26px;line-height:1}
  .ow-op span small{font-size:13.5px;font-weight:600;color:#5b6b7c}
  .ow-op input:checked+span{background:#1784d1;border-color:#1784d1;color:#fff;box-shadow:0 6px 16px rgba(23,132,209,.25)}
  .ow-op input:checked+span small{color:#e6f3fd}
  .ow-op input:focus-visible+span{outline:3px solid #9cc9ea;outline-offset:2px}
  .rg{display:grid;gap:10px;margin-top:12px}
  .rg .rg-t{font-size:16px;font-weight:800;color:#10263a}
  .rg .row2{display:grid;grid-template-columns:1fr 1fr;gap:8px}
  .rg select,.rg input{width:100%;box-sizing:border-box;min-height:54px;font-size:18px;font-weight:700;padding:10px 12px;border:2px solid #cfdbe7;border-radius:14px;background:#fff;color:#10263a;font-family:inherit}
  .rg select:focus,.rg input:focus{outline:none;border-color:#1784d1}
  .rg .fine{margin:0;font-size:14px;color:#5b6b7c;line-height:1.5}
  .rg label{display:grid;gap:6px;font-size:14.5px;font-weight:700;color:#41556a}
  .oc-pick{display:flex;align-items:center;gap:14px;width:100%;text-align:left;padding:16px 16px;margin:0 0 10px;border:2px solid #cfdbe7;border-radius:18px;background:#fff;cursor:pointer;font-family:inherit}
  .oc-pick i{font-style:normal;font-size:32px;flex:none}
  .oc-pick b{display:block;font-size:20px;color:#10263a}
  .oc-pick small{display:block;font-size:14.5px;color:#5d6e7e;font-weight:600;margin-top:2px}
  .oc-pick:active,.oc-pick:hover{border-color:#1784d1;background:#f2f9fe}
  .oc-dh{display:grid;grid-template-columns:1fr 1fr;gap:8px}
  .oc-dh label{display:grid;gap:6px;font-size:15px;font-weight:700;color:#41556a}
  .oc-dh input{width:100%;box-sizing:border-box;font-size:24px;font-weight:800;text-align:center;padding:14px 8px;border:2px solid #cfdbe7;border-radius:14px;font-family:inherit}
  .oc-dh input:focus{outline:none;border-color:#1784d1}
  .oc-back{background:none;border:0;color:#1784d1;font-size:15.5px;font-weight:700;padding:6px 0;margin:0 0 6px;cursor:pointer;font-family:inherit}
  .out-chip{display:inline-block;padding:2px 8px;border-radius:999px;background:#fff3dc;color:#9a5b00;font-size:12.5px;font-weight:800;vertical-align:middle}`;
  const st = document.createElement('style'); st.textContent = css; document.head.appendChild(st);

  /* ---------- 사는 동네 고르기 ---------- */
  function regionHTML(aptId, cur) {
    const b = baseOf(aptId), dg = b.sido === '대구광역시';
    const r = cur || {};
    const gu = r.text ? 'etc' : (r.gu || (dg ? b.gu : 'etc'));
    const list = DAEGU[gu] || [];
    const dong = r.dong || '';
    const inList = list.includes(dong);
    const guOpts = dg ? Object.keys(DAEGU).map((g) => `<option value="${g}" ${g === gu ? 'selected' : ''}>대구 ${g}</option>`).join('') : '';
    return `<div class="rg" data-rg>
      <span class="rg-t">어디에 사세요?</span>
      <div class="row2">
        <label>구·군<select name="rgGu" data-rg-gu>${guOpts}<option value="etc" ${gu === 'etc' ? 'selected' : ''}>${dg ? '대구 밖이에요' : '직접 적을게요'}</option></select></label>
        <label data-rg-dw ${gu === 'etc' ? 'hidden' : ''}>동<select name="rgDong" data-rg-dong>${dongOpts(list, inList ? dong : (dong ? '_type' : ''))}</select></label>
      </div>
      <label data-rg-tw ${gu === 'etc' || (dong && !inList) ? '' : 'hidden'}>${gu === 'etc' ? '사는 곳' : '동 이름'}<input name="rgText" maxlength="30" value="${E(r.text || (!inList ? dong : ''))}" placeholder="${gu === 'etc' ? '예: 경북 경산시 중방동' : '예: 남산동'}"></label>
      <p class="fine">상세 주소는 받지 않아요. 어느 동네에서 오시는지 이용 통계로만 써요.</p></div>`;
  }
  function dongOpts(list, sel) {
    return `<option value="" ${sel ? '' : 'selected'} disabled>골라 주세요</option>` + list.map((d) => `<option value="${d}" ${d === sel ? 'selected' : ''}>${d}</option>`).join('') + `<option value="_type" ${sel === '_type' ? 'selected' : ''}>목록에 없어요 (직접 적기)</option>`;
  }
  // 구를 바꾸면 동 목록을 다시 채워요
  function bindRegion(root, aptId) {
    const box = root.querySelector('[data-rg]'); if (!box || box._b) return; box._b = 1;
    const gu = box.querySelector('[data-rg-gu]'), dong = box.querySelector('[data-rg-dong]'), dw = box.querySelector('[data-rg-dw]'), tw = box.querySelector('[data-rg-tw]'), ti = tw.querySelector('input');
    const sync = () => {
      const g = gu.value, etc = g === 'etc';
      dw.hidden = etc; tw.hidden = !(etc || dong.value === '_type');
      tw.firstChild.textContent = etc ? '사는 곳' : '동 이름';
      ti.placeholder = etc ? '예: 경북 경산시 중방동' : '예: 남산동';
    };
    gu.addEventListener('change', () => { dong.innerHTML = dongOpts(DAEGU[gu.value] || [], ''); ti.value = ''; sync(); });
    dong.addEventListener('change', () => { sync(); if (dong.value === '_type') setTimeout(() => ti.focus(), 50); });
    sync();
  }
  // 고른 값 읽기: 틀리면 { err }
  function readRegion(v, aptId) {
    const b = baseOf(aptId), g = String(v.rgGu || ''), d = String(v.rgDong || ''), t = clean(v.rgText, 30);
    if (!g) return { err: '사는 구·군을 골라 주세요' };
    if (g === 'etc') {
      if (t.length < 2) return { err: '사는 곳을 적어 주세요 (예: 경북 경산시 중방동)' };
      return { r: { text: t } };
    }
    if (!DAEGU[g]) return { err: '사는 구·군을 다시 골라 주세요' };
    let dong = d;
    if (!d) return { err: '사는 동을 골라 주세요' };
    if (d === '_type') { dong = t; if (dong.length < 2) return { err: '동 이름을 적어 주세요 (예: 남산동)' }; }
    return { r: { sido: '대구광역시', gu: g, dong: clean(dong, 12) } };
  }

  /* ---------- 1) 가입 화면 ---------- */
  function owHTML(aptId) {
    return `<div class="ow" data-ow hidden>
      <span class="ow-q">이 아파트에 사세요?</span>
      <div class="ow-ops">
        <label class="ow-op"><input type="radio" name="who" value="res"><span><i>🏠</i>네, 입주민이에요<small>동·호수를 적어요</small></span></label>
        <label class="ow-op"><input type="radio" name="who" value="out"><span><i>🚶</i>아니요, 다른 곳에 살아요<small>외부 회원 · 사는 동네만</small></span></label>
      </div>
      <div data-ow-rg hidden>${regionHTML(aptId)}</div></div>`;
  }
  function syncForm(f) {
    if (!f || !f.isConnected) return;
    const role = (f.querySelector('input[name="reqRole"]:checked') || {}).value || 'resident';
    const sel = f.querySelector('select[name="aptId"]'), aid = sel ? sel.value : '';
    let ow = f.querySelector('[data-ow]');
    const ok = role === 'resident' && allows(aid);
    if (ok && ow && ow.dataset.apt !== aid) { ow.remove(); ow = null; }
    if (ok && !ow) {
      const host = f.querySelector('.apt-one') || sel; if (!host) return;
      const d = document.createElement('div'); d.innerHTML = owHTML(aid); ow = d.firstElementChild; ow.dataset.apt = aid;
      host.parentNode.insertBefore(ow, host.nextSibling);
      bindRegion(ow, aid);
    }
    const who = ow ? ((ow.querySelector('input[name="who"]:checked') || {}).value || '') : '';
    if (ow) { ow.hidden = !ok; ow.querySelectorAll('input[name="who"]').forEach((x) => { x.required = ok; }); }
    const showDH = role === 'resident' && (!ok || who === 'res');
    f.querySelectorAll('.dongho').forEach((x) => { x.hidden = !showDH; });
    f.querySelectorAll('.dongho input').forEach((x) => { x.required = showDH; });
    const rg = ow && ow.querySelector('[data-ow-rg]');
    if (rg) rg.hidden = !(ok && who === 'out');
    // 외부 회원을 받는 단지면 첫 칸 이름을 "입주민·외부 회원"으로 보여 줘요
    const rc = f.querySelector('input[name="reqRole"][value="resident"]'), sp = rc && rc.parentNode.querySelector('span');
    if (sp) { const bb = sp.querySelector('b'), sm = sp.querySelector('small'); if (bb) { if (!bb.dataset.o) bb.dataset.o = bb.textContent; bb.textContent = ok || allows(aid) ? '입주민·외부 회원' : bb.dataset.o; } if (sm) { if (!sm.dataset.o) sm.dataset.o = sm.textContent; sm.textContent = allows(aid) ? '수업·시설을 이용해요' : sm.dataset.o; } }
  }
  function enhanceSignup() {
    const f = document.getElementById('spF'); if (!f || f._ow) return; f._ow = 1;
    const run = () => setTimeout(() => syncForm(f), 0);
    f.addEventListener('change', run); f.addEventListener('click', (e) => { if (e.target.closest('.rp,.ow-op')) run(); });
    run();
  }
  const oOpen = window.openModal;
  if (oOpen) window.openModal = function () { const r = oOpen.apply(this, arguments); try { enhanceSignup(); } catch (e) { console.error(e); } return r; };

  // 가입하기: 외부 회원이면 동·호 대신 사는 동네를 함께 저장해요
  const oSP = App.FORM.socialProfile;
  if (oSP) App.FORM.socialProfile = async function (e, form) {
    const extra = {};
    if (e && !['trainer', 'staff'].includes(e.reqRole) && allows(e.aptId)) {
      if (e.who !== 'res' && e.who !== 'out') return toast('이 아파트에 사시는지 먼저 골라 주세요', 'err');
      if (e.who === 'out') {
        const x = readRegion(e, e.aptId); if (x.err) return toast(x.err, 'err');
        e.dong = ''; e.ho = '';
        Object.assign(extra, { outsider: true, region: x.r, outsiderAt: new Date().toISOString() });
      } else extra.outsider = false;
    }
    const arr = db().users, op = arr.push;
    if (Object.keys(extra).length) arr.push = function (u) { if (u && !u.outsiderAt && u.email) Object.assign(u, extra); return op.apply(this, arguments); };
    try { return await oSP.call(this, e, form); } finally { if (arr.push !== op) arr.push = op; }
  };

  /* ---------- 2) 다시 확인 (예: 동·호를 99999로 적은 분) ---------- */
  const badDH = (u) => !/^\d{2,4}$/.test(String(u.dong || '').trim()) || !/^\d{2,5}$/.test(String(u.ho || '').trim()) || /^9{4,}$/.test(String(u.ho || ''));
  function needCheck(u) {
    if (!u || (window.isAdmin && isAdmin(u))) return false;
    if ((u.role || 'resident') !== 'resident') return false;
    if (u.recheck === true) return true;
    if (!allows(u.aptId) || isOut(u)) return false;
    return badDH(u);
  }
  let open = false;
  const close = () => { document.getElementById('ocDim')?.remove(); open = false; };
  function show(html) {
    close(); open = true;
    const d = document.createElement('div'); d.className = 'ph-dim'; d.id = 'ocDim';
    d.innerHTML = `<div class="ph-box" role="dialog" aria-modal="true">${html}</div>`;
    document.body.appendChild(d); return d;
  }
  function ask(u) {
    const a = apt(mainId(u.aptId)) || {};
    const d = show(`<div class="ph-ic">🏠</div><h2>회원 정보를 한 번만 확인해 주세요</h2>
      <p><b>${E(a.name || '우리 아파트')}</b> 회원 정보의 동·호수가 맞지 않게 적혀 있어요. 아래에서 골라 주세요.</p>
      <button class="oc-pick" data-w="res"><i>🏠</i><span><b>이 아파트에 살아요</b><small>입주민 · 동·호수를 적어요</small></span></button>
      ${allows(u.aptId) ? `<button class="oc-pick" data-w="out"><i>🚶</i><span><b>다른 곳에 살아요</b><small>외부 회원 · 사는 동네만 골라요</small></span></button>` : ''}
      <div class="ph-sub"><span></span><button type="button" data-act="logout" id="ocOut">다른 계정으로 로그인</button></div>`);
    d.querySelector('#ocOut').addEventListener('click', () => close());
    d.querySelectorAll('.oc-pick').forEach((b) => b.addEventListener('click', () => (b.dataset.w === 'out' ? askOut(u) : askRes(u))));
  }
  function askRes(u) {
    const ok = !badDH(u);
    const d = show(`<button class="oc-back" id="ocBack">‹ 다시 고르기</button><h2>동·호수를 적어 주세요</h2>
      <p>운영사가 실제 입주민인지 확인할 때만 써요.</p>
      <div class="oc-dh"><label>동<input id="ocD" inputmode="numeric" maxlength="4" placeholder="101" value="${ok ? E(u.dong) : ''}"></label><label>호<input id="ocH" inputmode="numeric" maxlength="5" placeholder="1203" value="${ok ? E(u.ho) : ''}"></label></div>
      <div class="ph-err" id="ocErr"></div><button class="ph-go" id="ocGo">저장하고 계속하기</button>`);
    d.querySelector('#ocBack').addEventListener('click', () => ask(u));
    const D = d.querySelector('#ocD'), H = d.querySelector('#ocH'), err = d.querySelector('#ocErr');
    setTimeout(() => D.focus(), 50);
    d.querySelector('#ocGo').addEventListener('click', () => {
      const dv = D.value.replace(/\D/g, ''), hv = H.value.replace(/\D/g, '');
      if (!/^\d{2,4}$/.test(dv)) { err.textContent = '동을 숫자로 적어 주세요 (예: 101)'; return D.focus(); }
      if (!/^\d{2,5}$/.test(hv) || /^9{4,}$/.test(hv)) { err.textContent = '호수를 숫자로 적어 주세요 (예: 1203)'; return H.focus(); }
      saveMe(u, { outsider: false, dong: dv, ho: hv }, '입주민 정보를 저장했어요');
    });
  }
  function askOut(u) {
    const d = show(`<button class="oc-back" id="ocBack">‹ 다시 고르기</button><h2>사는 동네를 골라 주세요</h2>
      <p>외부 회원으로 이용해요. 동·호수는 적지 않아도 돼요.</p>
      <form id="ocF">${regionHTML(u.aptId, u.region)}</form>
      <div class="ph-err" id="ocErr"></div><button class="ph-go" id="ocGo">저장하고 계속하기</button>`);
    d.querySelector('#ocBack').addEventListener('click', () => ask(u));
    const f = d.querySelector('#ocF'), err = d.querySelector('#ocErr');
    bindRegion(f, u.aptId);
    d.querySelector('#ocGo').addEventListener('click', () => {
      const x = readRegion(Object.fromEntries(new FormData(f)), u.aptId);
      if (x.err) { err.textContent = x.err; return; }
      saveMe(u, { outsider: true, region: x.r, outsiderAt: u.outsiderAt || new Date().toISOString(), dong: '', ho: '' }, '외부 회원으로 저장했어요');
    });
  }
  async function saveMe(me, patch, msg) {
    const u = byId('users', me.id) || me;
    Object.assign(u, patch, { recheck: false, recheckedAt: new Date().toISOString(), updatedAt: new Date().toISOString() });
    if (!patch.outsider) delete u.region;
    try { save(); if (AH.remote && AH.remote.sync) await AH.remote.sync(); }
    catch (e) { console.error(e); toast('저장하지 못했어요. 다시 눌러 주세요', 'err'); return ask(u); }
    close(); toast(msg); App.render();
  }
  function check() {
    if (open || sessionStorage.getItem('apthome_preview')) return;
    if (document.getElementById('phDim')) return setTimeout(check, 1500); // 휴대폰 번호 확인이 먼저
    const mw = document.getElementById('modal'); if (mw && mw.innerHTML.trim() && /open/.test(mw.className)) return setTimeout(check, 1500);
    const s = window.Session && Session.get && Session.get();
    if (!s || !AH._full) return;
    const u = byId('users', s.id) || s;
    if (needCheck(u)) ask(u);
  }
  const oRender = App.render;
  App.render = function () { const r = oRender.apply(this, arguments); setTimeout(check, 700); return r; };
  setTimeout(check, 1800);

  /* ---------- 3) 내 정보 수정 ---------- */
  const meU = () => { const s = window.Session && Session.get && Session.get(); return s ? (byId('users', s.id) || s) : null; };
  const oEP = App.ACT && App.ACT.editProfile;
  if (oEP) App.ACT.editProfile = function () {
    const r = oEP.apply(this, arguments);
    const f = document.getElementById('pfForm'), u = meU();
    if (!f || !u || f._ow || (u.role || 'resident') !== 'resident' || !(allows(u.aptId) || isOut(u))) return r;
    f._ow = 1;
    const dh = f.querySelector('input[name="dong"]'); const row = dh && dh.closest('.row2'); if (!row) return r;
    const out = isOut(u);
    const d = document.createElement('div');
    d.innerHTML = `<div class="ow" data-ow><span class="ow-q">이 아파트에 사세요?</span><div class="ow-ops">
      <label class="ow-op"><input type="radio" name="who" value="res" ${out ? '' : 'checked'}><span><i>🏠</i>네, 입주민이에요</span></label>
      <label class="ow-op"><input type="radio" name="who" value="out" ${out ? 'checked' : ''}><span><i>🚶</i>다른 곳에 살아요</span></label></div>
      <div data-ow-rg ${out ? '' : 'hidden'}>${regionHTML(u.aptId, u.region)}</div></div>`;
    const ow = d.firstElementChild; row.parentNode.insertBefore(ow, row);
    bindRegion(ow, u.aptId);
    const sync = () => { const w = (ow.querySelector('input[name="who"]:checked') || {}).value; row.hidden = w === 'out'; ow.querySelector('[data-ow-rg]').hidden = w !== 'out'; };
    ow.addEventListener('change', sync); sync();
    return r;
  };
  const oFP = App.FORM && App.FORM.editProfile;
  if (oFP) App.FORM.editProfile = function (t) {
    const u = meU();
    if (u && t && (t.who === 'out' || t.who === 'res')) {
      if (t.who === 'out') {
        const x = readRegion(t, u.aptId); if (x.err) return toast(x.err, 'err');
        t.dong = ''; t.ho = '';
        Object.assign(u, { outsider: true, region: x.r, outsiderAt: u.outsiderAt || new Date().toISOString(), recheck: false });
      } else {
        if (!/^\d{2,4}$/.test(String(t.dong || '').trim()) || !/^\d{2,5}$/.test(String(t.ho || '').trim())) return toast('동·호수를 숫자로 적어 주세요 (예: 101동 1203호)', 'err');
        u.outsider = false; delete u.region; u.recheck = false;
      }
    }
    return oFP.apply(this, arguments);
  };

  /* ---------- 4) 처음 한 번 확인 창(동·호 비었을 때)은 외부 회원에게 띄우지 않아요: remote.js에서 처리 ---------- */
  window.AHOut = { DAEGU, allows, regionText, dongHo, isOut, needCheck, regionHTML, bindRegion, readRegion, check };
})();
