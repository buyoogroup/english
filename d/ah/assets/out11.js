/* 아파트홈: 외부 회원(이 아파트에 살지 않는 분)
   1) 외부 회원을 받는 단지(아파트 설정 outsiderOk)는 가입 첫 질문 "어떤 분이세요?"에 [외부 회원] 칸이 생겨요
   2) 외부 회원은 동·호수 대신 사는 동네만 눌러서 골라요(구 → 동). 상세 주소는 받지 않아요
   3) 가입을 마치면 "이제 할 수 있는 것" 안내가 떠요
   4) 동·호를 엉터리로 적었거나 운영사가 다시 확인하라고 표시한 회원은 로그인할 때 한 번 다시 골라요
   5) 외부 회원은 입주민 전용 기능(이웃 게시판 글쓰기, 투표, 방문차량)을 쓰지 않아요
   6) 관리자 화면 공통: 전체 · 입주민 · 외부 회원 구분 보기(AHWho) */
(function () {
  if (!window.App || !window.AH || window.AHOut) return;
  const E = (s) => (window.esc ? esc(s) : String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c])));

  /* ---------- 대구 구·군과 동 (자주 쓰는 이름) ---------- */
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
  const allows = (id) => { const a = apt(mainId(id)); return !!(a && a.outsiderOk && !a.ended); };
  const anyAllows = () => ((window.db && db().apartments) || []).some((a) => a && a.outsiderOk && !a.test && !a.ended);
  const baseOf = (id) => { const p = String((apt(mainId(id)) || {}).address || '').trim().split(/\s+/); return { sido: p[0] || '대구광역시', gu: p[1] || '중구' }; };
  const clean = (s, n) => String(s || '').replace(/[<>"'`]/g, '').replace(/\s+/g, ' ').trim().slice(0, n || 20);
  function regionText(r) {
    if (!r) return '';
    if (r.text) return clean(r.text, 40);
    return [SHORT[r.sido] || r.sido, r.gu, r.dong].filter(Boolean).join(' ');
  }
  const isOut = (u) => !!(u && u.outsider === true);
  const meU = () => { const s = window.Session && Session.get && Session.get(); return s ? (byId('users', s.id) || s) : null; };

  /* ---------- 화면 모양 ---------- */
  const css = `
  #spF .role-pick.ow4{grid-template-columns:1fr 1fr!important;gap:8px}
  #spF .role-pick.ow4 legend{grid-column:1/-1}
  #spF .role-pick.ow4 .rp span{min-height:80px;padding:12px 10px!important;gap:3px}
  #spF .role-pick.ow4 .rp b{font-size:17px}
  #spF .role-pick.ow4 .rp small{display:block!important;font-size:13px;line-height:1.35;word-break:keep-all}
  #spF .role-pick.ow4 .rp.sub span{min-height:0;padding:10px!important;flex-direction:row;align-items:center;gap:6px}
  #spF .role-pick.ow4 .rp.sub b{font-size:14.5px}
  #spF .role-pick.ow4 .rp.sub small{display:none!important}
  .rp.rp-out input:checked+span{background:#fff4e0!important;border-color:#f59e0b!important;color:#7a4300!important;box-shadow:0 0 0 3px rgba(245,158,11,.22)!important}
  .rp.rp-out span>i{font-style:normal;font-size:20px;line-height:1}
  .ow-hint{margin:2px 0 0;padding:12px 14px;border-radius:14px;background:#f2f8fd;color:#1f4d73;font-size:15px;font-weight:700;line-height:1.5}
  .ow-note{display:flex;gap:10px;align-items:flex-start;margin:10px 0 0;padding:12px 14px;border-radius:14px;background:#fff8ec;border:1.5px solid #fde1b5;color:#4a3300;font-size:15px;line-height:1.5;word-break:keep-all}
  .ow-note i{font-style:normal;font-size:22px;line-height:1.2;flex:none}
  .ow-note b{color:#10263a}
  .rg{display:grid;gap:10px;margin:2px 0 0;padding:14px;border-radius:16px;background:#fffaf1;border:1.5px solid #fde1b5}
  .rg .rg-t{font-size:17px;font-weight:800;color:#10263a}
  .rg .rg-t small{display:block;font-size:13.5px;font-weight:600;color:#7a5a20;margin-top:2px}
  .rg select,.rg input{width:100%;box-sizing:border-box;min-height:52px;font-size:17px;font-weight:700;padding:10px 12px;border:2px solid #e6d3ad;border-radius:14px;background:#fff;color:#10263a;font-family:inherit}
  .rg select:focus,.rg input:focus{outline:none;border-color:#f59e0b}
  .rg label{display:grid;gap:6px;font-size:14.5px;font-weight:700;color:#5b4a2a}
  .rg-chips{display:grid;grid-template-columns:repeat(3,1fr);gap:6px}
  .rg-chip{position:relative;margin:0!important;display:block!important;padding:0!important}
  .rg-chip input{position:absolute;opacity:0;width:1px;height:1px;pointer-events:none}
  .rg-chip span{display:flex;align-items:center;justify-content:center;min-height:48px;padding:6px 4px;border-radius:12px;border:2px solid #ead9b8;background:#fff;font-size:16px;font-weight:800;color:#3d3020;text-align:center;cursor:pointer;word-break:keep-all;line-height:1.2}
  .rg-chip input:checked+span{background:#f59e0b;border-color:#f59e0b;color:#fff;box-shadow:0 5px 14px rgba(245,158,11,.3)}
  .rg-chip.more span{font-size:13.5px;color:#7a5a20;background:#fffaf1;border-style:dashed}
  .rg-chip input:focus-visible+span{outline:3px solid #fbbf24;outline-offset:2px}
  .ow-two .rg-chip input:checked+span{background:#1784d1;border-color:#1784d1}
  .ow-two .rg-chip.o input:checked+span{background:#f59e0b;border-color:#f59e0b}
  .oc-pick{display:flex;align-items:center;gap:14px;width:100%;text-align:left;padding:16px;margin:0 0 10px;border:2px solid #cfdbe7;border-radius:18px;background:#fff;cursor:pointer;font-family:inherit}
  .oc-pick i{font-style:normal;font-size:32px;flex:none}
  .oc-pick b{display:block;font-size:20px;color:#10263a}
  .oc-pick small{display:block;font-size:14.5px;color:#5d6e7e;font-weight:600;margin-top:2px}
  .oc-pick:active,.oc-pick:hover{border-color:#1784d1;background:#f2f9fe}
  .oc-pick.o:active,.oc-pick.o:hover{border-color:#f59e0b;background:#fff8ec}
  .oc-dh{display:grid;grid-template-columns:1fr 1fr;gap:8px}
  .oc-dh label{display:grid;gap:6px;font-size:15px;font-weight:700;color:#41556a}
  .oc-dh input{width:100%;box-sizing:border-box;font-size:24px;font-weight:800;text-align:center;padding:14px 8px;border:2px solid #cfdbe7;border-radius:14px;font-family:inherit}
  .oc-dh input:focus{outline:none;border-color:#1784d1}
  .oc-back{background:none;border:0;color:#1784d1;font-size:15.5px;font-weight:700;padding:6px 0;margin:0 0 6px;cursor:pointer;font-family:inherit}
  .ph-box.wide{max-width:460px;max-height:calc(100vh - 32px);overflow:auto}
  .out-chip{display:inline-block;padding:2px 8px;border-radius:999px;background:#fff3dc;color:#9a5b00;font-size:12.5px;font-weight:800;vertical-align:middle;font-style:normal;white-space:nowrap}
  .wl{display:grid;gap:10px}
  .wl-top{text-align:center;padding:6px 0 4px}
  .wl-top i{display:inline-grid;place-items:center;width:64px;height:64px;border-radius:50%;background:#e7f7ee;color:#16a34a;font-size:34px;font-style:normal;font-weight:800}
  .wl-top h3{margin:10px 0 4px;font-size:22px;color:#10263a}
  .wl-top p{margin:0;font-size:15.5px;color:#4a5b6b;line-height:1.55}
  .wl-go{display:flex;align-items:center;gap:12px;width:100%;padding:14px 16px;border-radius:16px;border:2px solid #d3dfeb;background:#fff;font:inherit;text-align:left;cursor:pointer}
  .wl-go b{display:block;font-size:18px;color:#10263a}
  .wl-go small{display:block;font-size:14px;color:#5b6b7c;margin-top:2px}
  .wl-go span.ic{flex:none;width:46px;height:46px;border-radius:14px;display:grid;place-items:center;background:#e1f1fc;font-size:24px}
  .wl-go.p{background:#1784d1;border-color:#1784d1}.wl-go.p b,.wl-go.p small{color:#fff}.wl-go.p span.ic{background:rgba(255,255,255,.2)}
  .wl-fine{font-size:13.5px;color:#667085;text-align:center;margin:2px 0 0;line-height:1.5}
  .who-seg{display:inline-flex;gap:4px;padding:4px;border-radius:14px;background:#eef3f8;flex-wrap:wrap;vertical-align:middle}
  .who-seg button{height:40px;padding:0 14px;border-radius:10px;border:0;background:none;font:inherit;font-size:14.5px;font-weight:800;color:#41556a;cursor:pointer;white-space:nowrap}
  .who-seg button b{font-weight:800;opacity:.65;margin-left:5px}
  .who-seg button.on{background:#fff;color:#10263a;box-shadow:0 2px 6px rgba(16,38,58,.14)}
  .who-seg button.on.o{color:#b45309}.who-seg button.on.r{color:#135f97}`;
  const st = document.createElement('style'); st.textContent = css; document.head.appendChild(st);

  /* ---------- 사는 동네 고르기: 구는 고르고, 동은 눌러서 ---------- */
  function chipsHTML(list, sel) {
    return list.map((d) => `<label class="rg-chip"><input type="radio" name="rgDong" value="${d}" ${d === sel ? 'checked' : ''}><span>${d}</span></label>`).join('') +
      `<label class="rg-chip more"><input type="radio" name="rgDong" value="_type" ${sel === '_type' ? 'checked' : ''}><span>목록에 없어요</span></label>`;
  }
  function regionHTML(aptId, cur) {
    const b = baseOf(aptId), dgu = b.sido === '대구광역시', r = cur || {};
    const gu = r.text ? 'etc' : (r.gu || (dgu && DAEGU[b.gu] ? b.gu : 'etc'));
    const list = DAEGU[gu] || [], dong = r.dong || '', inList = list.includes(dong);
    const guOpts = dgu || r.gu ? Object.keys(DAEGU).map((g) => `<option value="${g}" ${g === gu ? 'selected' : ''}>대구 ${g}</option>`).join('') : '';
    return `<div class="rg" data-rg>
      <span class="rg-t">사는 동네를 눌러 주세요<small>상세 주소는 받지 않아요. 어디서 오시는지 통계로만 써요.</small></span>
      <label>구<select name="rgGu" data-rg-gu>${guOpts}<option value="etc" ${gu === 'etc' ? 'selected' : ''}>${dgu ? '대구 밖이에요' : '직접 적을게요'}</option></select></label>
      <div class="rg-chips" data-rg-chips ${gu === 'etc' ? 'hidden' : ''}>${chipsHTML(list, inList ? dong : (dong ? '_type' : ''))}</div>
      <label data-rg-tw ${gu === 'etc' || (dong && !inList) ? '' : 'hidden'}><span data-rg-tl>${gu === 'etc' ? '사는 곳' : '동 이름'}</span><input name="rgText" maxlength="30" value="${E(r.text || (!inList ? dong : ''))}" placeholder="${gu === 'etc' ? '예: 경북 경산시 중방동' : '예: 남산동'}"></label></div>`;
  }
  function bindRegion(root) {
    const box = root.querySelector('[data-rg]'); if (!box || box._b) return; box._b = 1;
    const gu = box.querySelector('[data-rg-gu]'), chips = box.querySelector('[data-rg-chips]'), tw = box.querySelector('[data-rg-tw]'), tl = box.querySelector('[data-rg-tl]'), ti = tw.querySelector('input');
    const sync = () => {
      const etc = gu.value === 'etc', typed = !!box.querySelector('input[name="rgDong"][value="_type"]:checked');
      chips.hidden = etc; tw.hidden = !(etc || typed);
      tl.textContent = etc ? '사는 곳' : '동 이름'; ti.placeholder = etc ? '예: 경북 경산시 중방동' : '예: 남산동';
    };
    gu.addEventListener('change', () => { chips.innerHTML = chipsHTML(DAEGU[gu.value] || [], ''); ti.value = ''; sync(); if (gu.value === 'etc') setTimeout(() => ti.focus(), 50); });
    chips.addEventListener('change', () => { sync(); if (box.querySelector('input[name="rgDong"][value="_type"]:checked')) setTimeout(() => ti.focus(), 50); });
    sync();
  }
  function readRegion(v) {
    const g = String(v.rgGu || ''), d = String(v.rgDong || ''), t = clean(v.rgText, 30);
    if (!g) return { err: '사는 구를 골라 주세요' };
    if (g === 'etc') { if (t.length < 2) return { err: '사는 곳을 적어 주세요 (예: 경북 경산시 중방동)' }; return { r: { text: t } }; }
    if (!DAEGU[g]) return { err: '사는 구를 다시 골라 주세요' };
    if (!d) return { err: '사는 동을 눌러 주세요' };
    let dong = d;
    if (d === '_type') { dong = t; if (dong.length < 2) return { err: '동 이름을 적어 주세요 (예: 남산동)' }; }
    return { r: { sido: '대구광역시', gu: g, dong: clean(dong, 12) } };
  }

  /* ---------- 1) 가입 화면: "어떤 분이세요?"에 외부 회원 칸 ---------- */
  function syncForm(f) {
    if (!f || !f.isConnected) return;
    const sel = f.querySelector('select[name="aptId"]'), aid = sel ? sel.value : '';
    const fs = f.querySelector('.role-pick'); if (!fs) return;
    const ok = allows(aid);
    let outL = fs.querySelector('.rp-out');
    const resR = fs.querySelector('input[name="reqRole"][value="resident"]:not([data-out])');
    const resL = resR && resR.closest('.rp');
    if (ok && !outL && resL) {
      const d = document.createElement('label'); d.className = 'rp rp-out';
      d.innerHTML = '<input type="radio" name="reqRole" value="resident" data-out="1" data-change="reqRole"><span><i>🚶</i><b>외부 회원</b><small>다른 곳에 살아요<br>수업·시설만 이용</small></span>';
      resL.parentNode.insertBefore(d, resL.nextSibling); outL = d;
      // 처음엔 아무것도 안 눌린 상태로: 입주민인지 외부 회원인지 꼭 고르게
      if (!f._owPicked) fs.querySelectorAll('input[name="reqRole"]').forEach((x) => { x.checked = false; });
      fs.classList.add('ow4');
      fs.querySelectorAll('input[name="reqRole"][value="trainer"],input[name="reqRole"][value="staff"]').forEach((x) => x.closest('.rp').classList.add('sub'));
      const lg = fs.querySelector('legend'); if (lg) { lg.dataset.o = lg.dataset.o || lg.textContent; lg.textContent = '어떤 분이세요? 하나를 눌러 주세요'; }
      const b = resL.querySelector('b'), s = resL.querySelector('small'); if (b) b.textContent = '입주민'; if (s) { s.dataset.o = s.dataset.o || s.textContent; s.innerHTML = '이 아파트에 살아요<br>동·호수를 적어요'; }
    }
    if (!ok && outL) {
      if ((outL.querySelector('input').checked || !fs.querySelector('input[name="reqRole"]:checked')) && resR) resR.checked = true;
      outL.remove(); outL = null; fs.classList.remove('ow4');
      fs.querySelectorAll('.rp.sub').forEach((x) => x.classList.remove('sub'));
      const lg = fs.querySelector('legend'); if (lg && lg.dataset.o) lg.textContent = lg.dataset.o;
      const s = resL && resL.querySelector('small'); if (s && s.dataset.o) s.textContent = s.dataset.o;
    }
    const picked = fs.querySelector('input[name="reqRole"]:checked');
    const role = picked ? picked.value : '';
    const out = !!(picked && picked.dataset.out);
    let who = f.querySelector('input[name="who"]');
    if (!who) { who = document.createElement('input'); who.type = 'hidden'; who.name = 'who'; f.appendChild(who); }
    who.value = !ok ? '' : out ? 'out' : role === 'resident' ? 'res' : '';
    const showDH = role === 'resident' && !out;
    f.querySelectorAll('.dongho').forEach((x) => { x.hidden = !showDH; });
    f.querySelectorAll('.dongho input').forEach((x) => { x.required = showDH; });
    let rg = f.querySelector('[data-ow-rg]');
    if (ok && out && !rg) {
      const host = f.querySelector('.dongho') || f.querySelector('.apt-one');
      const d = document.createElement('div'); d.setAttribute('data-ow-rg', ''); d.innerHTML = regionHTML(aid);
      host.parentNode.insertBefore(d, host); rg = d; bindRegion(d);
    }
    if (rg) rg.hidden = !(ok && out);
    let hint = f.querySelector('.ow-hint');
    if (ok && !picked && !hint) { hint = document.createElement('p'); hint.className = 'ow-hint'; hint.textContent = '👆 입주민인지 외부 회원인지 먼저 눌러 주세요'; fs.parentNode.insertBefore(hint, fs.nextSibling); }
    if (hint) hint.hidden = !(ok && !picked);
    const lab = f.querySelector('.apt-lab');
    if (lab && ok && out) lab.textContent = '다니실 아파트';
    else if (lab && lab.textContent === '다니실 아파트') lab.textContent = '우리 아파트';
  }
  function enhanceSignup() {
    const f = document.getElementById('spF'); if (!f || f._ow) return; f._ow = 1;
    const run = () => setTimeout(() => syncForm(f), 0);
    f.addEventListener('change', (e) => { if (e.target && e.target.name === 'reqRole') f._owPicked = 1; run(); });
    f.addEventListener('click', (e) => { if (e.target.closest('.rp')) run(); });
    run();
  }
  const oOpen = window.openModal;
  if (oOpen) window.openModal = function () { const r = oOpen.apply(this, arguments); try { enhanceSignup(); } catch (e) { console.error(e); } return r; };

  // 가입하기: 외부 회원이면 동·호 대신 사는 동네를 함께 저장해요
  const oSP = App.FORM.socialProfile;
  if (oSP) App.FORM.socialProfile = async function (e, form) {
    const extra = {};
    if (e && allows(e.aptId) && !['trainer', 'staff'].includes(e.reqRole)) {
      if (e.who !== 'res' && e.who !== 'out') return toast('입주민인지 외부 회원인지 먼저 눌러 주세요', 'err');
      if (e.who === 'out') {
        const x = readRegion(e); if (x.err) return toast(x.err, 'err');
        e.dong = ''; e.ho = ''; e.reqRole = 'resident';
        Object.assign(extra, { outsider: true, region: x.r, outsiderAt: new Date().toISOString() });
      } else extra.outsider = false;
    }
    const arr = db().users, op = arr.push;
    if (Object.keys(extra).length) arr.push = function (u) { if (u && !u.outsiderAt && u.email) Object.assign(u, extra); return op.apply(this, arguments); };
    let r;
    try { r = await oSP.call(this, e, form); } finally { if (arr.push !== op) arr.push = op; }
    if (extra.outsider) setTimeout(welcome, 1300);
    return r;
  };

  /* ---------- 2) 가입 뒤 안내 ---------- */
  function welcome() {
    const u = meU(); if (!u || !isOut(u)) return;
    const mw = document.getElementById('modal'); if (mw && /open/.test(mw.className) && mw.innerHTML.trim()) return setTimeout(welcome, 1500);
    if (document.getElementById('phDim') || document.getElementById('ocDim')) return setTimeout(welcome, 1500);
    const a = apt(mainId(u.aptId)) || {};
    openModal('가입을 마쳤어요', `<div class="wl">
      <div class="wl-top"><i>✓</i><h3>${E(u.name)}님, 환영해요</h3><p><b>${E(a.name || '')}</b><br>외부 회원으로 가입했어요 · ${E(regionText(u.region))}</p></div>
      <button class="wl-go p" data-act="openCard"><span class="ic">📝</span><span><b>프로그램 신청하기</b><small>무료 체험, 필라테스, PT</small></span></button>
      <button class="wl-go" data-act="goPass"><span class="ic">🔲</span><span><b>내 입장 QR 보기</b><small>센터 입구에서 보여 주세요</small></span></button>
      <button class="wl-go" data-act="goAsk"><span class="ic">💬</span><span><b>궁금한 것 묻기</b><small>운영사가 답해 드려요</small></span></button>
      <p class="wl-fine">이웃 게시판 글쓰기, 투표, 방문차량은 입주민 전용이에요</p></div>`, { sheet: true });
    document.querySelectorAll('#modal .wl-go').forEach((b) => b.addEventListener('click', () => { try { closeModal(); } catch (x) {} }, true));
  }

  /* ---------- 3) 다시 확인 (예: 동·호를 99999로 적은 분) ---------- */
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
  function show(html, wide) {
    close(); open = true;
    const d = document.createElement('div'); d.className = 'ph-dim'; d.id = 'ocDim';
    d.innerHTML = `<div class="ph-box${wide ? ' wide' : ''}" role="dialog" aria-modal="true">${html}</div>`;
    document.body.appendChild(d); return d;
  }
  function ask(u) {
    const a = apt(mainId(u.aptId)) || {};
    const d = show(`<div class="ph-ic">🏠</div><h2>회원 정보를 한 번만 확인해 주세요</h2>
      <p><b>${E(a.name || '우리 아파트')}</b> 회원 정보의 동·호수가 맞지 않게 적혀 있어요. 아래에서 하나를 눌러 주세요.</p>
      <button class="oc-pick" data-w="res"><i>🏠</i><span><b>이 아파트에 살아요</b><small>입주민 · 동·호수를 적어요</small></span></button>
      ${allows(u.aptId) ? `<button class="oc-pick o" data-w="out"><i>🚶</i><span><b>다른 곳에 살아요</b><small>외부 회원 · 사는 동네만 눌러요</small></span></button>` : ''}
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
    const d = show(`<button class="oc-back" id="ocBack">‹ 다시 고르기</button><h2>사는 동네를 눌러 주세요</h2>
      <p>외부 회원으로 이용해요. 동·호수는 적지 않아요.</p>
      <form id="ocF">${regionHTML(u.aptId, u.region)}</form>
      <div class="ph-err" id="ocErr"></div><button class="ph-go" id="ocGo">저장하고 계속하기</button>`, true);
    d.querySelector('#ocBack').addEventListener('click', () => ask(u));
    const f = d.querySelector('#ocF'), err = d.querySelector('#ocErr');
    bindRegion(f);
    d.querySelector('#ocGo').addEventListener('click', () => {
      const x = readRegion(Object.fromEntries(new FormData(f)));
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
    if (document.getElementById('phDim')) return setTimeout(check, 1500);
    const mw = document.getElementById('modal'); if (mw && mw.innerHTML.trim() && /open/.test(mw.className)) return setTimeout(check, 1500);
    const s = window.Session && Session.get && Session.get();
    if (!s || !AH._full) return;
    const u = byId('users', s.id) || s;
    if (needCheck(u)) ask(u);
  }

  /* ---------- 4) 화면 손보기: 시작 화면 안내, 외부 회원 홈 ---------- */
  function decorate() {
    try {
      const pk = document.querySelector('.auth-card .picked');
      if (pk && !pk.parentNode.querySelector('.ow-note')) {
        const id = localStorage.getItem('apthome_pick_apt');
        if (id && allows(id)) { const n = document.createElement('div'); n.className = 'ow-note'; n.innerHTML = '<i>🚶</i><span><b>이 아파트에 살지 않아도 괜찮아요.</b><br>외부 회원으로 가입해 수업과 시설을 이용할 수 있어요. 가입할 때 <b>[외부 회원]</b>을 누르세요.</span>'; pk.parentNode.insertBefore(n, pk.nextSibling); }
      }
      const gn = document.querySelector('.auth-card .go-now');
      if (gn && !document.querySelector('.auth-card .picked') && !gn.parentNode.querySelector('.ow-note') && anyAllows() && /골라/.test(gn.textContent)) {
        const n = document.createElement('div'); n.className = 'ow-note'; n.innerHTML = '<i>🚶</i><span>아파트에 살지 않으셔도 <b>다니실 아파트</b>를 고르면 돼요. 외부 회원으로 가입할 수 있어요.</span>'; gn.parentNode.insertBefore(n, gn.nextSibling);
      }
      const u = meU();
      if (u && isOut(u) && !(window.isAdmin && isAdmin(u))) {
        const hs = document.querySelector('.hero-sub');
        if (hs && !hs.dataset.ow) { hs.dataset.ow = 1; hs.innerHTML = '<span class="out-chip" style="background:rgba(255,255,255,.92)">외부 회원</span> ' + E(regionText(u.region)); }
        document.querySelectorAll('[data-act="goComm"][data-tab="board"]').forEach((b) => {
          if (b.dataset.ow) return; b.dataset.ow = 1;
          const hasMy = !!document.querySelector('[data-act="openMyBookings"]');
          if (hasMy) b.dataset.tab = 'notice'; else { b.dataset.act = 'openMyBookings'; b.removeAttribute('data-tab'); }
          const t = [...b.querySelectorAll('b,span')].find((x) => /이웃 게시판/.test(x.textContent) && !x.children.length); if (t) t.textContent = hasMy ? '공지' : '내 예약';
        });
      }
    } catch (e) { console.error(e); }
  }
  const oRender = App.render;
  App.render = function () { const r = oRender.apply(this, arguments); setTimeout(decorate, 30); setTimeout(check, 700); return r; };
  setTimeout(check, 1800); setTimeout(decorate, 600);
  window.addEventListener('hashchange', () => setTimeout(decorate, 60));

  // 외부 회원은 입주민 전용 기능을 쓰지 않아요
  const block = (name, msg) => { const o = App.ACT && App.ACT[name]; if (!o) return; App.ACT[name] = function () { const u = meU(); if (u && isOut(u)) return toast(msg); return o.apply(this, arguments); }; };
  block('castVote', '투표는 이 아파트 입주민만 할 수 있어요');
  block('newPost', '이웃 게시판 글쓰기는 입주민만 할 수 있어요');
  block('openCars', '방문차량 등록은 입주민만 할 수 있어요');
  const oNP = App.FORM && App.FORM.newPost;
  if (oNP) App.FORM.newPost = function () { const u = meU(); if (u && isOut(u)) return toast('이웃 게시판 글쓰기는 입주민만 할 수 있어요'); return oNP.apply(this, arguments); };
  const oCar = App.FORM && App.FORM.addCar;
  if (oCar) App.FORM.addCar = function () { const u = meU(); if (u && isOut(u)) return toast('방문차량 등록은 입주민만 할 수 있어요'); return oCar.apply(this, arguments); };

  /* ---------- 5) 내 정보 수정 ---------- */
  const oEP = App.ACT && App.ACT.editProfile;
  if (oEP) App.ACT.editProfile = function () {
    const r = oEP.apply(this, arguments);
    const f = document.getElementById('pfForm'), u = meU();
    if (!f || !u || f._ow || (u.role || 'resident') !== 'resident' || !(allows(u.aptId) || isOut(u))) return r;
    f._ow = 1;
    const dh = f.querySelector('input[name="dong"]'); const row = dh && dh.closest('.row2'); if (!row) return r;
    const out = isOut(u);
    const d = document.createElement('div');
    d.innerHTML = `<div data-ow><span style="display:block;font-size:15px;font-weight:800;margin:0 0 8px">회원 구분</span>
      <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px" class="ow-two">
        <label class="rg-chip"><input type="radio" name="who" value="res" ${out ? '' : 'checked'}><span>🏠 입주민</span></label>
        <label class="rg-chip o"><input type="radio" name="who" value="out" ${out ? 'checked' : ''}><span>🚶 외부 회원</span></label></div>
      <div data-ow-rg style="margin-top:10px" ${out ? '' : 'hidden'}>${regionHTML(u.aptId, u.region)}</div></div>`;
    const ow = d.firstElementChild; row.parentNode.insertBefore(ow, row);
    bindRegion(ow);
    const sync = () => { const w = (ow.querySelector('input[name="who"]:checked') || {}).value; row.hidden = w === 'out'; ow.querySelector('[data-ow-rg]').hidden = w !== 'out'; };
    ow.querySelector('.ow-two').addEventListener('change', sync); sync();
    return r;
  };
  const oFP = App.FORM && App.FORM.editProfile;
  if (oFP) App.FORM.editProfile = function (t) {
    const u = meU();
    if (u && t && (t.who === 'out' || t.who === 'res')) {
      if (t.who === 'out') {
        const x = readRegion(t); if (x.err) return toast(x.err, 'err');
        t.dong = ''; t.ho = '';
        Object.assign(u, { outsider: true, region: x.r, outsiderAt: u.outsiderAt || new Date().toISOString(), recheck: false });
      } else {
        if (!/^\d{2,4}$/.test(String(t.dong || '').trim()) || !/^\d{2,5}$/.test(String(t.ho || '').trim())) return toast('동·호수를 숫자로 적어 주세요 (예: 101동 1203호)', 'err');
        u.outsider = false; delete u.region; u.recheck = false;
      }
    }
    return oFP.apply(this, arguments);
  };

  /* ---------- 6) 관리자 공통: 전체 · 입주민 · 외부 회원 ---------- */
  const dg = (v) => String(v || '').replace(/\D/g, '');
  let phoneIdx = null, phoneAt = 0;
  function userByPhone(p) {
    if (!phoneIdx || Date.now() - phoneAt > 3000) { phoneIdx = new Map(); ((window.db && db().users) || []).forEach((u) => { const k = dg(u.phone); if (k.length >= 10 && !phoneIdx.has(k)) phoneIdx.set(k, u); }); phoneAt = Date.now(); }
    return phoneIdx.get(dg(p));
  }
  // 회원이나 신청 기록이 누구인지: 'out' 외부 회원, 'res' 입주민, 'etc' 강사·관리자
  function whoOf(x) {
    if (!x) return 'res';
    if (x.email !== undefined || x.memberships !== undefined) { if (x.outsider === true) return 'out'; return (x.role || 'resident') === 'resident' ? 'res' : 'etc'; }
    if (x.outsider === true) return 'out';
    const u = x.userId ? byId('users', x.userId) : userByPhone(x.phone);
    return u && u.outsider === true ? 'out' : 'res';
  }
  const WK = 'ah_who';
  const whoGet = () => { try { const v = localStorage.getItem(WK); return v === 'res' || v === 'out' ? v : 'all'; } catch (e) { return 'all'; } };
  const whoOk = (x) => { const w = whoGet(); return w === 'all' || whoOf(x) === w; };
  // 외부 회원을 받는 단지가 있거나 외부 회원이 있을 때만 보여요
  function whoSeg(kind, id, list) {
    if (!anyAllows() && !((window.db && db().users) || []).some(isOut)) return '';
    const w = whoGet(), n = (k) => list.filter((x) => k === 'all' || whoOf(x) === k).length;
    const b = (k, lab, c) => `<button type="button" class="${w === k ? 'on ' + c : ''}" data-act="ahWho" data-v="${k}" data-kind="${kind || ''}" data-id="${E(id || '')}">${lab}${list ? `<b>${n(k)}</b>` : ''}</button>`;
    return `<div class="who-seg" role="group" aria-label="회원 구분">${b('all', '전체', '')}${b('res', '🏠 입주민', 'r')}${b('out', '🚶 외부 회원', 'o')}</div>`;
  }
  const whoChip = (x) => (whoOf(x) === 'out' ? '<span class="out-chip">외부 회원</span>' : '');
  App.ACT.ahWho = function (el) {
    try { localStorage.setItem(WK, el.dataset.v); } catch (e) {}
    if (el.dataset.kind === 'apps' && App.ACT.lAppsF) { const v = window.AdminKit ? AdminKit.F('laSt', 'live') : 'live'; return App.ACT.lAppsF({ dataset: { v, id: el.dataset.id } }); }
    App.refresh ? App.refresh() : App.render();
  };
  window.AHWhoOf = whoOf; window.AHWhoOk = whoOk; window.AHWhoSeg = whoSeg; window.AHWhoChip = whoChip; window.AHWhoGet = whoGet;

  window.AHOut = { DAEGU, allows, anyAllows, regionText, isOut, needCheck, regionHTML, bindRegion, readRegion, check, welcome };
})();
