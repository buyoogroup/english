// 강사 전용 가입 링크: 관리자가 이름·번호·단지를 미리 넣은 짧은 링크(apt-home.co.kr/j/코드)를 만들어 강사님께 보내요.
// 강사님이 그 링크로 가입하면 번호가 맞을 때 바로 강사로 승인돼요. (관리자 화면 > 운동 수업·강사 > 강사)
(function () {
  if (!window.App) return;
  const E = (v) => (window.esc ? esc(v) : String(v == null ? '' : v).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c])));
  const me = () => (window.Session && Session.get && Session.get()) || null;
  const staffApts = (m) => [...new Set([...(m.role === 'staff' && m.status === 'approved' && m.aptId ? [m.aptId] : []), ...(m.memberships || []).filter((x) => x.role === 'staff' && x.status === 'approved').map((x) => x.aptId)])];
  const canMake = (m) => !!m && (m.role === 'admin' || staffApts(m).length > 0);
  const aptNm = (id) => { try { return (window.aptName && aptName(id)) || ''; } catch (e) { return ''; } };
  const st = document.createElement('style');
  st.textContent = `.iv-box{margin:0 0 14px;padding:16px;border-radius:16px;background:#fff;border:1.5px solid #e4e7ec}
  .iv-box .h{display:flex;align-items:center;gap:10px}.iv-box .h b{flex:1;font-size:17px}.iv-box .h small{display:block;font-weight:500;font-size:13.5px;color:#667085;margin-top:2px}
  .iv-box .h button{flex:none;height:44px;padding:0 14px;border-radius:12px;border:0;background:#1677d2;color:#fff;font:inherit;font-weight:800;font-size:15px;cursor:pointer}
  .iv-l{margin-top:12px;display:grid;gap:8px}.iv-r{display:flex;align-items:center;gap:10px;padding:10px 12px;border-radius:12px;background:#f8fafc;border:1px solid #eef1f6}
  .iv-r .t{flex:1;min-width:0}.iv-r .t b{font-size:15.5px}.iv-r .t small{display:block;font-size:13px;color:#667085;word-break:break-all}
  .iv-r .s{flex:none;font-size:12.5px;font-weight:800;border-radius:99px;padding:3px 9px;background:#fef0c7;color:#93370d}.iv-r .s.ok{background:#dcfae6;color:#067647}.iv-r .s.x{background:#f2f4f7;color:#667085}
  .iv-r button{flex:none;height:38px;padding:0 11px;border-radius:10px;border:1.5px solid #d0d5dd;background:#fff;font:inherit;font-weight:800;font-size:13.5px;cursor:pointer}
  .iv-link{display:flex;gap:8px;align-items:center;margin:12px 0;padding:14px;border-radius:14px;background:#eef4ff;border:1.5px solid #b2ccff;font-size:18px;font-weight:800;color:#1d3a6b;word-break:break-all}
  .iv-f label{display:block;margin:0 0 12px;font-weight:700;font-size:15px}.iv-f input,.iv-f select{display:block;width:100%;height:50px;margin-top:6px;padding:0 12px;border-radius:12px;border:1.5px solid #d0d5dd;font:inherit;font-size:16.5px}
  .iv-warn{margin:10px 0;padding:12px;border-radius:12px;background:#fff4e0;color:#7c2d12;font-size:14.5px;line-height:1.5}`;
  document.head.appendChild(st);
  let LIST = null, busy = false;
  const stOf = (x) => x.usedAt ? ['ok', '가입 완료'] : x.status === 'cancelled' ? ['x', '취소함'] : Date.parse(x.exp || 0) < Date.now() ? ['x', '기간 지남'] : ['', '가입 기다리는 중'];
  // 새 링크는 이름 머리글자(apt-home.co.kr/j/cjy). 예전 무작위 코드 링크만 뒤에 이름을 붙여요
  const linkOf = (code, name) => 'https://apt-home.co.kr/j/' + code + (/[A-Z]/.test(code) && String(name || '').replace(/[^가-힣A-Za-z]/g, '') ? '/' + String(name).replace(/[^가-힣A-Za-z]/g, '').slice(0, 10) : '');
  async function load() {
    if (busy) return; busy = true;
    try { const j = await AH.fn('lite', { op: 'invList' }); LIST = j && j.ok ? j.list : []; } catch (e) { LIST = []; }
    busy = false; paint();
  }
  function html() {
    // 취소했거나 기간이 지난 링크는 목록에서 숨겨요
    const L = (LIST || []).filter((x) => x.usedAt || (x.status !== 'cancelled' && Date.parse(x.exp || 0) > Date.now())).slice(0, 8);
    return `<div id="otLink"><a href="/ot" class="iv-box" style="display:flex;align-items:center;gap:12px;text-decoration:none;color:inherit"><span style="font-size:26px">🏋️</span><span style="flex:1"><b style="font-size:17px">체험 회원 배정</b><br><small style="color:#667085;font-size:14px">무료 체험 신청자를 헬스·필라테스 강사에게 나누고, 연락·예약·등록 현황을 봐요</small></span><b style="color:#1677d2">열기 ›</b></a><a href="/contract" class="iv-box" style="display:flex;align-items:center;gap:12px;text-decoration:none;color:inherit"><span style="font-size:26px">📝</span><span style="flex:1"><b style="font-size:17px">강사 계약서</b><br><small style="color:#667085;font-size:14px">프리랜서 계약서를 만들어 강사님께 보내고, 휴대폰 서명을 받아요</small></span><b style="color:#1677d2">열기 ›</b></a><a href="/mcontract" class="iv-box" style="display:flex;align-items:center;gap:12px;text-decoration:none;color:inherit"><span style="font-size:26px">🧾</span><span style="flex:1"><b style="font-size:17px">회원 수강 계약서</b><br><small style="color:#667085;font-size:14px">수강 조건을 넣어 회원님께 보내고, 앱에서 항목별 동의와 서명을 받아요</small></span><b style="color:#1677d2">열기 ›</b></a></div><div class="iv-box" id="ivBox"><div class="h"><b>강사 전용 가입 링크<small>이름·번호·단지를 미리 넣은 짧은 링크예요. 강사님이 이 링크로 가입하면 바로 강사로 승인돼요.</small></b><button type="button" data-act="ivNew">＋ 링크 만들기</button></div>
      ${L.length ? `<div class="iv-l">${L.map((x) => { const s = stOf(x); return `<div class="iv-r"><div class="t"><b>${E(x.name)}</b> <span class="s ${s[0]}">${s[1]}</span><small>${E([aptNm(x.aptId), x.phone].filter(Boolean).join(' · '))}<br>${E(linkOf(x.code, x.name))}</small></div>${!s[0] ? `<button type="button" data-act="ivCopy" data-c="${E(x.code)}" data-n="${E(x.name || '')}">복사</button><button type="button" data-act="ivCancel" data-c="${E(x.code)}">취소</button>` : ''}</div>`; }).join('')}</div>` : ''}</div>`;
  }
  function paint() {
    const h = (location.hash || '').replace(/^#\/?/, '');
    const ol = document.getElementById('otLink'); if (ol) ol.remove();
    const old = document.getElementById('ivBox');
    if (!/^admin\/pt\b/.test(h) || !canMake(me())) { if (old) old.remove(); return; }
    if (LIST === null) { load(); return; }
    if (old) { old.outerHTML = html(); return; }
    const host = document.querySelector('.a-content');
    if (!host) return;
    const top = host.querySelector('.td-bar');
    const anchor = host.querySelector('.a-grp-tabs, [role=tablist]');
    if (anchor) anchor.insertAdjacentHTML('afterend', html()); else if (top) top.insertAdjacentHTML('afterend', html()); else host.insertAdjacentHTML('afterbegin', html());
  }
  const copy = async (t) => { try { await navigator.clipboard.writeText(t); toast('링크를 복사했어요. 카톡에 붙여 넣어 보내세요'); } catch (e) { prompt('아래 링크를 길게 눌러 복사하세요', t); } };
  App.ACT.ivCopy = (el) => copy(linkOf(el.dataset.c, el.dataset.n));
  App.ACT.ivCancel = async (el) => {
    if (!confirm('이 링크를 못 쓰게 할까요? 이미 가입한 강사님에게는 영향이 없어요')) return;
    const j = await AH.fn('lite', { op: 'invCancel', code: el.dataset.c }); if (!j || j.error) return toast((j && j.error) || '취소하지 못했어요', 'err');
    toast('링크를 취소했어요'); LIST = null; paint();
  };
  // 서버와 같은 규칙으로 이름 머리글자를 미리 보여 줘요(최지영 → cjy)
  AH.ivSlug = (name) => {
    const CHO = ['g', 'k', 'n', 'd', 't', 'r', 'm', 'b', 'p', 's', 's', '', 'j', 'j', 'c', 'k', 't', 'p', 'h'], JUNG = ['a', 'a', 'y', 'y', 'e', 'e', 'y', 'y', 'o', 'w', 'w', 'o', 'y', 'u', 'w', 'w', 'w', 'y', 'e', 'u', 'i'];
    const SUR = { '이': 'l', '리': 'l', '임': 'l', '림': 'l', '박': 'p', '유': 'y', '류': 'r', '오': 'o', '우': 'w', '안': 'a', '엄': 'e' };
    const t = String(name || '').replace(/\s+/g, ''); if (/^[A-Za-z]+$/.test(t)) return t.toLowerCase().slice(0, 8);
    let out = ''; [...t].forEach((ch, i) => { const c = ch.charCodeAt(0) - 0xac00; if (c < 0 || c > 11171) return; if (i === 0 && SUR[ch]) { out += SUR[ch]; return; } const cho = Math.floor(c / 588), jung = Math.floor((c % 588) / 28); out += i === 0 && cho === 0 ? 'k' : (CHO[cho] || JUNG[jung] || ''); });
    return /^[a-z]{2,8}$/.test(out) ? out : '';
  };
  App.ACT.ivNew = () => {
    const m = me(); if (!canMake(m)) return;
    const aps = (window.db ? db().apartments : []).filter((a) => !a.test && !a.parentApt && !a.ended && (m.role === 'admin' || staffApts(m).includes(a.id))).sort((a, b) => a.name.localeCompare(b.name, 'ko'));
    let cur = ''; try { cur = (window.curApt && curApt()) || localStorage.getItem('apthome_admin_apt') || ''; } catch (e) {}
    openModal('강사 전용 가입 링크 만들기', `<form class="iv-f" id="ivF" onsubmit="return false">
      <label>강사 이름<input name="name" maxlength="20" placeholder="예: 최지영" required oninput="var s=this.form.slug;if(s&&!s.dataset.ed)s.placeholder=AH.ivSlug(this.value)||'예: cjy'"></label>
      <label>휴대폰 번호<input name="phone" inputmode="tel" maxlength="13" placeholder="010-1234-5678" required></label>
      <label>수업할 단지<select name="aptId" required>${aps.map((a) => `<option value="${E(a.id)}" ${a.id === cur ? 'selected' : ''}>${E(a.name)}</option>`).join('')}</select></label>
      <label>링크 끝 글자 <small style="font-weight:500;color:#667085">(비우면 이름 머리글자로 만들어요)</small><span style="display:flex;align-items:center;gap:4px;font-weight:700;color:#475467">apt-home.co.kr/j/<input name="slug" maxlength="12" autocapitalize="off" autocomplete="off" placeholder="예: cjy" style="flex:1;min-width:0" oninput="this.dataset.ed=this.value?1:'';this.value=this.value.toLowerCase().replace(/[^a-z0-9]/g,'')"></span></label>
      <label>소속 <small style="font-weight:500;color:#667085">(안 써도 돼요)</small><input name="affiliation" maxlength="40" placeholder="예: 선라이즈컨설팅 필라테스"></label>
      <p class="fine" style="color:#667085;font-size:13.5px">링크는 30일 동안, 한 분만 쓸 수 있어요. 가입할 때 적은 번호가 여기 번호와 같아야 바로 승인돼요.</p></form>`,
      { sheet: true, footer: '<button type="button" class="btn ghost" data-act="closeModal">닫기</button><button type="button" class="btn primary" data-act="ivMake">링크 만들기</button>' });
  };
  App.ACT.ivMake = async (el) => {
    const f = document.getElementById('ivF'); if (!f) return;
    const v = (n) => (f.querySelector(`[name=${n}]`) || {}).value || '';
    const ph = v('phone').replace(/\D/g, '');
    if (!v('name').trim()) return toast('이름을 적어 주세요', 'err');
    if (!/^01\d{8,9}$/.test(ph)) return toast('휴대폰 번호를 정확히 적어 주세요', 'err');
    el.disabled = true; el.textContent = '만드는 중…';
    let j; try { j = await AH.fn('lite', { op: 'invMake', name: v('name').trim(), phone: ph, aptId: v('aptId'), affiliation: v('affiliation').trim(), slug: v('slug').trim() }); } catch (e) { j = { error: '연결이 잠시 불안정해요. 다시 눌러 주세요' }; }
    if (!j || j.error) { el.disabled = false; el.textContent = '링크 만들기'; return toast((j && j.error) || '만들지 못했어요', 'err'); }
    LIST = null;
    openModal('링크를 만들었어요', `<p style="margin:0 0 4px;color:#475467">${j.again ? `${E(v('name'))} 강사님께 이미 만든 링크가 있어서 그 링크를 그대로 보여 드려요.` : `${E(v('name'))} 강사님께 아래 링크를 카톡으로 보내 주세요.`}</p><div class="iv-link">${E(j.link)}</div>
      ${j.exists ? `<div class="iv-warn">이 번호로 이미 가입한 계정이 있어요(${E(j.exists.name)} · ${j.exists.role === 'trainer' ? '강사' : j.exists.role === 'admin' ? '총괄관리자' : j.exists.role === 'staff' ? '단지 관리자' : '입주민'}). 같은 분이면 링크 대신 회원 화면에서 역할을 바꿔 주세요.</div>` : ''}
      <p class="fine" style="color:#667085;font-size:13.5px">강사님이 링크를 열고 카카오나 네이버로 시작하면 이름·번호·단지가 미리 채워져 있어요.</p>`,
      { sheet: true, footer: `<button type="button" class="btn ghost" data-act="closeModal">닫기</button><button type="button" class="btn primary" data-act="ivCopy" data-c="${E(j.code)}" data-n="${E(v('name'))}">링크 복사</button>` });
    paint();
  };
  const r0 = App.render;
  App.render = function () { const x = r0.apply(this, arguments); setTimeout(paint, 90); return x; };
  window.addEventListener('hashchange', () => setTimeout(paint, 150));
})();
