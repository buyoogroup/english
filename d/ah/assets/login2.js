/* 카카오·네이버 로그인을 어디서든 아이디·비밀번호 없이:
   1) 인터넷 창(크롬·삼성 인터넷·사파리)에서 카카오·네이버를 누르면 → 이미 로그인돼 있는 카카오톡·네이버 앱 안에서 열어 자동 로그인
   2) 카카오톡·네이버 앱 안에서 로그인이 끝나면 → 한 번짜리 열쇠를 붙여 인터넷 창으로 보내고, 거기서도 저절로 로그인
   앱이 없거나 열리지 않으면 예전처럼 인터넷 창에서 로그인해요 */
(function () {
  'use strict';
  if (window.AHLogin2 || !window.App || !App.ACT) return; window.AHLogin2 = true;
  const UA = navigator.userAgent || '';
  const IN = window.AH_INAPP || (/KAKAOTALK/i.test(UA) ? 'kakao' : /NAVER\(inapp/i.test(UA) ? 'naver' : '');
  const MOBILE = /Android|iPhone|iPad|iPod/i.test(UA), ANDROID = /Android/i.test(UA), IOS = /iPhone|iPad|iPod/i.test(UA);
  const Q = new URLSearchParams(location.search);
  const AL = Q.get('al');
  const ss = (k, v) => { try { if (v === undefined) return sessionStorage.getItem(k); sessionStorage.setItem(k, v); } catch (e) { return null; } };
  const ls = (k) => { try { return localStorage.getItem(k) || ''; } catch (e) { return ''; } };
  const hasSb = () => { try { return Object.keys(localStorage).some((k) => /^sb-.*-auth-token$/.test(k) && localStorage.getItem(k)); } catch (e) { return false; } };

  // 카카오톡·네이버 앱 안에서 이 주소를 열기
  function appURL(p) {
    const q = new URLSearchParams({ al: p });
    const af = ls('apthome_after'), ap = ls('apthome_pick_apt');
    if (af) q.set('after', af); if (ap) q.set('apt', ap);
    const target = location.origin + '/?' + q.toString();
    return p === 'kakao' ? 'kakaotalk://inappbrowser?url=' + encodeURIComponent(target)
      : 'naversearchapp://inappbrowser?url=' + encodeURIComponent(target) + '&target=new&version=6';
  }
  function viaApp(p, fallback) {
    let left = false;
    const onHide = () => { if (document.hidden) left = true; };
    document.addEventListener('visibilitychange', onHide);
    window.addEventListener('pagehide', () => { left = true; }, { once: true });
    try { window.toast && toast(p === 'kakao' ? '카카오톡을 여는 중이에요…' : '네이버 앱을 여는 중이에요…'); } catch (e) {}
    try { window.AH_TRACE && AH_TRACE(p === 'kakao' ? '카카오톡 앱으로 보내 로그인 시작' : '네이버 앱으로 보내 로그인 시작'); } catch (e) {}
    location.href = appURL(p);
    setTimeout(() => { document.removeEventListener('visibilitychange', onHide); if (!left && !document.hidden) { try { window.AH_TRACE && AH_TRACE('앱이 안 열려 이 창에서 로그인'); } catch (e) {} fallback(); } }, IOS ? 4500 : 2200);
  }

  const oK = App.ACT.kakaoLogin, oN = App.ACT.naverLogin;
  // 2026-12-07: 카카오톡·네이버 앱 안 창으로 보내는 방식(VIA_APP)은 끔.
  //  일부 휴대폰·예전 카카오톡에서는 앱 안 창이 빈 화면으로만 열리고 멈췄어요(정선영 회사폰 영상 확인).
  //  이제는 지금 쓰는 인터넷 창에서 카카오·네이버 공식 로그인으로 바로 들어가요. 카카오 공식 화면이 카카오톡 앱 로그인도 알아서 해 줘요.
  const VIA_APP = false;
  App.ACT.kakaoLogin = function () { const a = arguments, me = this;
    if (VIA_APP && MOBILE && IN !== 'kakao' && !ss('ah_noapp_kakao')) return viaApp('kakao', () => { ss('ah_noapp_kakao', '1'); oK && oK.apply(me, a); });
    try { window.AH_TRACE && AH_TRACE('카카오 공식 로그인 시작'); } catch (e) {}
    return oK && oK.apply(this, arguments); };
  if (oN) App.ACT.naverLogin = function () { const a = arguments, me = this;
    if (VIA_APP && MOBILE && IN !== 'naver' && !ss('ah_noapp_naver')) return viaApp('naver', () => { ss('ah_noapp_naver', '1'); oN.apply(me, a); });
    try { window.AH_TRACE && AH_TRACE('네이버 공식 로그인 시작'); } catch (e) {}
    return oN.apply(this, arguments); };

  // 앱 안에서 al=kakao/naver로 열렸고 아직 로그인 전이면: 누를 것 없이 바로 로그인 시작
  // al=kakao/naver 주소로 들어오면(출석 QR 등) 앱 안이든 보통 인터넷 창이든 바로 그 로그인을 시작해요
  if (AL && (IN === AL || !IN) && /^(kakao|naver)$/.test(AL) && !hasSb() && !ss('ah_al_started')) {
    ss('ah_al_started', '1'); try { window.AH_TRACE && AH_TRACE('앱 안에서 자동 로그인 누름'); } catch (e) {}
    setTimeout(() => { try { (AL === 'kakao' ? oK : oN).call(App); } catch (e) { console.warn(e); } }, 600);
  }

  // 앱 안에서 로그인이 끝나면: 인터넷 창으로 로그인을 넘겨줘요(안드로이드 카카오톡·네이버, 아이폰 카카오톡)
  const canOut = IN === 'kakao' || (IN === 'naver' && ANDROID);
  let tries = 0;
  async function handoff() {
    if (!canOut || ss('ah_handoff_done') || ++tries > 30) return;
    const me = window.Session && Session.get && Session.get();
    if (!me || !AH.acct) return setTimeout(handoff, 1500);
    if (ls('apthome_after')) return setTimeout(handoff, 2000); // 돌아갈 화면(출석·신청)이 먼저예요
    if (document.querySelector('#modal.open')) return setTimeout(handoff, 2000); // 가입·확인 창을 쓰는 중
    ss('ah_handoff_done', '1');
    let tk = '';
    try { const r = await AH.acct('handoff', {}); tk = r && r.token; } catch (e) { try { window.AH_TRACE && AH_TRACE('인터넷 창으로 넘기기 실패', String(e && e.message || e)); } catch (x) {} return; }
    if (!tk) { try { window.AH_TRACE && AH_TRACE('인터넷 창으로 넘기기 열쇠 없음'); } catch (x) {} return; }
    try { window.AH_TRACE && AH_TRACE('인터넷 창으로 넘김'); } catch (x) {}
    const dest = location.origin + '/?naver_token=' + encodeURIComponent(tk) + (location.hash ? location.hash : '#/home');
    try { window.toast && toast('인터넷 창으로 옮겨서 계속 로그인돼 있게 할게요'); } catch (e) {}
    setTimeout(() => {
      if (IN === 'kakao') location.href = 'kakaotalk://web/openExternal?url=' + encodeURIComponent(dest);
      else location.href = 'intent://' + dest.replace(/^https?:\/\//, '') + '#Intent;scheme=https;package=com.android.chrome;end';
    }, 900);
  }
  if (canOut) setTimeout(handoff, 2500);
})();
