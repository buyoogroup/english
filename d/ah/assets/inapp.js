/* 카톡·네이버·인스타 같은 앱 안의 창으로 들어오면, 평소 쓰는 브라우저(또는 설치한 아파트홈 앱)로 같은 주소 그대로 넘겨요.
   그래야 원래 로그인이 그대로 살아 있고, 받은 링크의 화면이 권한 그대로 바로 열려요.
   한 번 넘겨 보고(같은 창에서 다시 오지 않게) 안 되면 "다른 브라우저로 열기" 안내를 띄워요. */
(function () {
  var ua = navigator.userAgent || '', href = location.href;
  if (/[?&]inapp=stay/.test(href)) { try { sessionStorage.setItem('ah_inapp_tried', '1'); } catch (e) {} return; }
  // 로그인 중인 주소(카카오·네이버 앱 로그인, 로그인 돌아오는 길)는 절대 건드리지 않아요. 건드리면 로그인이 끊겨 먹통이 돼요
  if (/[?&#](al|code|naver_token|error|error_description|access_token|state)=/.test(href) || /#\/(login|signup)/.test(href)) return;
  // 출석·출입 QR 화면은 카톡 안에서 바로 로그인하고 출석까지 끝내도록 그대로 둬요 (할머니·할아버지도 한 번에)
  if (/^\/(at|gate)(\/|\.html|$)/.test(location.pathname)) return;
  // 카카오톡 안에서 이미 로그인돼 있으면, 로그인 넘겨주기(login2)가 인터넷 창으로 옮겨 줘요
  try { if (Object.keys(localStorage).some(function (k) { return /^sb-.*-auth-token$/.test(k) && localStorage.getItem(k); })) return; } catch (e) {}
  var kakao = /KAKAOTALK/i.test(ua), android = /Android/i.test(ua), ios = /iPhone|iPad|iPod/i.test(ua);
  var other = /(NAVER\(inapp|Instagram|FBAN|FBAV|Line\/|DaumApps|everytimeApp|BAND\/|KAKAOSTORY)/i.test(ua);
  if (!kakao && !other) return;
  var tried = false; try { tried = sessionStorage.getItem('ah_inapp_tried') === '1'; } catch (e) {}
  var go = function () {
    try { sessionStorage.setItem('ah_inapp_tried', '1'); } catch (e) {}
    try { window.AH_TRACE && AH_TRACE('앱 안 창 → 인터넷 창으로 넘김'); } catch (e) {}
    if (kakao) { location.href = 'kakaotalk://web/openExternal?url=' + encodeURIComponent(href); return true; }
    if (android) { location.replace('intent://' + href.replace(/^https?:\/\//, '') + '#Intent;scheme=https;package=com.android.chrome;S.browser_fallback_url=' + encodeURIComponent(href) + ';end'); return true; }
    if (/Line\//i.test(ua) && !/openExternalBrowser=1/.test(href)) { location.replace(href + (href.indexOf('?') < 0 ? '?' : '&') + 'openExternalBrowser=1'); return true; }
    return false;
  };
  var bar = function (moved) {
    var show = function () {
      if (document.getElementById('ahInapp')) return;
      var d = document.createElement('div'); d.id = 'ahInapp';
      d.setAttribute('style', 'position:fixed;inset:0;z-index:2147483000;background:rgba(15,23,42,.55);display:grid;place-items:end center;padding:16px;font-family:inherit');
      d.innerHTML = '<div style="width:100%;max-width:440px;background:#fff;border-radius:22px;padding:22px 18px 16px;box-shadow:0 10px 40px rgba(0,0,0,.25);text-align:center;word-break:keep-all">' +
        '<b style="display:block;font-size:20px;color:#0f172a;margin-bottom:8px">' + (moved ? '평소 쓰는 브라우저로 열었어요' : '평소 쓰는 브라우저로 열어 주세요') + '</b>' +
        '<p style="margin:0 0 16px;font-size:16px;line-height:1.6;color:#334155">' + (moved ? '새 창에서 <b>로그인된 그대로</b> 이어서 보시면 돼요.<br>안 열렸으면 아래 단추를 눌러 주세요.' : (ios ? '오른쪽 아래 <b>⋯</b> 또는 <b>공유</b>에서<br><b>Safari로 열기</b>를 누르면 로그인이 그대로 이어져요.' : '오른쪽 위 <b>⋮</b>에서 <b>다른 브라우저로 열기</b>를 눌러 주세요.')) + '</p>' +
        ((kakao || android) ? '<button type="button" data-k="go" style="width:100%;min-height:56px;border:0;border-radius:16px;background:#1677d2;color:#fff;font-size:18px;font-weight:800;margin-bottom:8px">브라우저로 열기</button>' : '') +
        '<button type="button" data-k="stay" style="width:100%;min-height:48px;border:1.5px solid #cbd5e1;border-radius:14px;background:#fff;color:#334155;font-size:16px;font-weight:700">여기서 그냥 볼게요</button></div>';
      d.addEventListener('click', function (e) {
        var k = e.target && e.target.getAttribute('data-k');
        if (k === 'go') go();
        if (k === 'stay') { d.remove(); try { sessionStorage.setItem('ah_inapp_stay', '1'); } catch (x) {} }
      });
      document.body.appendChild(d);
    };
    try { if (sessionStorage.getItem('ah_inapp_stay') === '1') return; } catch (e) {}
    if (document.body) show(); else document.addEventListener('DOMContentLoaded', show);
  };
  // 화면을 다 그린 다음에 넘겨요. 읽는 도중에 넘기면 일부 휴대폰에서 화면이 하얗게 멈출 수 있어요
  var start = function () {
    setTimeout(function () {
      if (!tried) { var moved = go(); if (moved && kakao) setTimeout(function () { bar(true); }, 900); else if (!moved) bar(false); }
      else bar(false);
    }, 400);
  };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else start();
})();
