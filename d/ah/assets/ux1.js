(function () {
  'use strict';
  var deferred = null;
  var ua = navigator.userAgent || '';
  var isIOS = /iPhone|iPad|iPod/i.test(ua) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  var isAndroid = /Android/i.test(ua);
  var isKakao = /KAKAOTALK/i.test(ua);
  var inApp = isKakao || /NAVER\(inapp|Instagram|FBAN|FBAV|Line\/|DaumApps|everytimeApp/i.test(ua);
  var isSamsung = /SamsungBrowser/i.test(ua);
  var isMobile = isIOS || isAndroid;
  var isCriOS = /CriOS/i.test(ua);
  var isSafari = isIOS && /Safari/i.test(ua) && !/CriOS|FxiOS|EdgiOS|OPiOS|Whale/i.test(ua) && !inApp;
  var safariVer = +((ua.match(/Version\/(\d+)/) || [])[1] || 0);
  var isChromeAnd = isAndroid && /Chrome\//.test(ua) && !isSamsung && !/EdgA|OPR|Whale|; wv\)/i.test(ua) && !inApp;
  function compactBar() {
    // 아이폰 iOS 26 사파리는 공유 버튼이 오른쪽 아래 더보기 안에 들어가 있음
    return isSafari && safariVer >= 26;
  }

  function standalone() {
    try { return (window.matchMedia && matchMedia('(display-mode: standalone)').matches) || navigator.standalone === true; } catch (e) { return false; }
  }
  function ls(k, v) {
    try { if (v === undefined) return localStorage.getItem(k); localStorage.setItem(k, v); } catch (e) { return null; }
  }
  function snoozed() {
    var t = +(ls('ah_inst_x') || 0);
    return ls('ah_inst') === '1' || Date.now() - t < 7 * 864e5;
  }

  if ('serviceWorker' in navigator && location.protocol === 'https:') {
    window.addEventListener('load', function () { navigator.serviceWorker.register('/sw.js').catch(function () {}); });
  }
  var doneShown = false;
  window.addEventListener('beforeinstallprompt', function (e) { e.preventDefault(); deferred = e; schedule(); });
  window.addEventListener('appinstalled', function () {
    ls('ah_inst', '1');
    document.querySelectorAll('.inst-bar,.inst-top').forEach(function (n) { n.remove(); });
    showDone();
  });

  var ICON = '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="6" y="2" width="12" height="20" rx="3"/><path d="M12 7v7m-3-3 3 3 3-3"/></svg>';
  var SHARE = '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" style="vertical-align:-3px"><path d="M12 3v12M8 7l4-4 4 4"/><path d="M5 11v8a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-8"/></svg>';
  function steps(list) {
    return '<ol class="inst-steps">' + list.map(function (s) { return '<li><span>' + s + '</span></li>'; }).join('') + '</ol>';
  }
  var MORE = '<b class="inst-k">···</b>';
  function guideHtml() {
    if (isIOS && !isSafari) return steps([
      '주소창 오른쪽 공유 버튼 ' + SHARE + ' 누르기',
      '<b>홈 화면에 추가</b> 누르기',
      '오른쪽 위 <b>추가</b> 누르기'
    ]);
    if (isIOS) return steps((compactBar() ? ['오른쪽 아래 ' + MORE + ' 누르고 <b>공유</b> ' + SHARE + ' 누르기'] : ['아래 공유 버튼 ' + SHARE + ' 누르기']).concat([
      '<b>홈 화면에 추가</b> 누르기',
      '오른쪽 위 <b>추가</b> 누르기'
    ]));
    if (isSamsung) return steps([
      '주소창 오른쪽 <b>설치 아이콘</b> 누르기',
      '<b>설치</b> 누르면 끝',
      '아이콘이 안 보이면 아래 메뉴 <b class="inst-k">≡</b> 에서 <b>현재 페이지 추가</b> 후 <b>홈 화면</b>'
    ]);
    return steps([
      '오른쪽 위 메뉴에서 <b>앱 설치</b> 누르기',
      '<b>설치</b> 누르면 끝'
    ]);
  }

  function phone(note) {
    var apps = ['#ffd166', '#06d6a0', '#ef476f', '#118ab2', '#8d99ae', '#f78c6b', '#83c5be', '#b5838d', '#ffb4a2', '#9d4edd', '#2ec4b6'];
    var cells = apps.map(function (c) { return '<i style="background:' + c + '"></i>'; }).join('');
    return '<div class="inst-phone"><div class="inst-screen">' + cells +
      '<span class="inst-me"><img src="/icons/icon-192.png" alt=""><em>아파트홈</em></span></div></div>' +
      '<p class="inst-where">' + note + '</p>';
  }
  var WHERE = '휴대폰 <b>홈 화면</b>에 아파트홈 아이콘이 생겨요. 바로 안 보이면 홈 화면을 옆으로 넘겨 <b>맨 끝 페이지</b>를 보거나, 앱 목록에서 <b>아파트홈</b>을 찾으세요.';
  function showDone() {
    if (doneShown) return;
    doneShown = true;
    sheet('<div class="inst-head"><span class="inst-ic ok">✓</span><b>설치가 끝났어요</b>' +
      '<button type="button" class="inst-close" data-inst="close" aria-label="닫기">✕</button></div>' +
      phone(WHERE) + '<button type="button" class="inst-ok" data-inst="close">확인</button>');
  }
  var dim = null;
  function closeGuide() { if (dim) { dim.remove(); dim = null; } }
  function sheet(inner, extra, top) {
    closeGuide();
    dim = document.createElement('div');
    dim.className = 'inst-dim' + (top ? ' ios' : '');
    dim.innerHTML = '<div class="inst-sheet" role="dialog" aria-modal="true" aria-label="앱으로 설치하기">' + inner + '</div>' + (extra || '');
    dim.addEventListener('click', function (e) {
      var t = e.target.closest('[data-inst]');
      if (e.target === dim || (t && t.getAttribute('data-inst') === 'close')) return closeGuide();
      if (t && t.getAttribute('data-inst') === 'go') { closeGuide(); install(); return; }
      if (t && t.getAttribute('data-inst') === 'later') { ls('ah_ask_x', String(Date.now())); return closeGuide(); }
      if (t && t.getAttribute('data-inst') === 'ext') {
        location.href = 'kakaotalk://web/openExternal?url=' + encodeURIComponent(location.href);
      }
    });
    document.body.appendChild(dim);
  }
  function arrowHtml() {
    if (/iPad/.test(ua) || navigator.platform === 'MacIntel') return '';
    if ((isIOS && !isSafari) || isSamsung) return '<div class="inst-arrow tr"><b>↑</b><span>' + (isSamsung ? '여기 설치 아이콘' : '여기 공유 버튼') + '</span></div>';
    if (isSafari) return compactBar()
      ? '<div class="inst-arrow br"><span>여기 눌러 공유</span><b>↓</b></div>'
      : '<div class="inst-arrow"><span>여기 공유 버튼</span><b>↓</b></div>';
    return '';
  }
  function openGuide() {
    var arrow = arrowHtml();
    var top = arrow && arrow.indexOf(' tr') < 0;
    sheet('<div class="inst-head"><span class="inst-ic">' + ICON + '</span><b>아파트홈 앱으로 설치하기</b>' +
      '<button type="button" class="inst-close" data-inst="close" aria-label="닫기">✕</button></div>' +
      guideHtml() + phone(WHERE) +
      '<button type="button" class="inst-ok" data-inst="close">확인</button>', arrow, top);
  }

  var installedApp = false;
  function checkInstalled() {
    if (!navigator.getInstalledRelatedApps) return Promise.resolve(false);
    return navigator.getInstalledRelatedApps().then(function (l) { installedApp = !!(l && l.length); return installedApp; }).catch(function () { return false; });
  }
  checkInstalled().then(function (v) { if (v) { document.querySelectorAll('.inst-bar').forEach(function (n) { n.remove(); }); schedule(); } });
  function showHave() {
    sheet('<div class="inst-head"><span class="inst-ic ok">✓</span><b>이미 설치돼 있어요</b>' +
      '<button type="button" class="inst-close" data-inst="close" aria-label="닫기">✕</button></div>' +
      phone(WHERE) + '<button type="button" class="inst-ok" data-inst="close">확인</button>');
  }
  function fire(d) {
    deferred = null;
    try {
      d.prompt();
      (d.userChoice || Promise.resolve({})).then(function (r) { if (r && r.outcome === 'accepted') { ls('ah_inst', '1'); showDone(); } });
    } catch (e) {}
  }
  function install() {
    if (installedApp) return showHave();
    if (deferred) return fire(deferred);
    if (isKakao) { location.href = 'kakaotalk://web/openExternal?url=' + encodeURIComponent(location.href); return; }
    if (inApp) return openInApp();
    if (isIOS) return openGuide();
    if (waiting) return;
    // 안드로이드: 브라우저 설치창이 준비되면 바로 띄우고, 끝내 안 오면 짧은 안내
    waiting = true;
    var t0 = Date.now();
    (function wait() {
      if (deferred) { waiting = false; return fire(deferred); }
      if (Date.now() - t0 > 1200) { waiting = false; return checkInstalled().then(function (v) { v ? showHave() : openGuide(); }); }
      setTimeout(wait, 100);
    })();
  }
  function openInApp() {
    sheet('<div class="inst-head"><span class="inst-ic">' + ICON + '</span><b>브라우저에서 열어 주세요</b>' +
      '<button type="button" class="inst-close" data-inst="close" aria-label="닫기">✕</button></div>' +
      '<p class="inst-lead">지금 화면은 다른 앱 안에서 열려 있어서 설치가 안 돼요.</p>' +
      steps(['오른쪽 위 또는 아래 메뉴에서 <b>다른 브라우저로 열기</b> 누르기', '열린 화면에서 <b>앱 설치</b> 다시 누르기']) +
      '<button type="button" class="inst-ok" data-inst="close">확인</button>');
  }
  var waiting = false;
  function canInstall() {
    if (standalone()) return false;
    return isMobile || !!deferred || installedApp;
  }
  function label() {
    if (installedApp) return '설치됨';
    if (isKakao || inApp) return '브라우저로 열기';
    return '앱 설치';
  }
  window.AHInstall = install;

  function bar(kind) {
    var d = document.createElement('div');
    d.className = 'inst-bar' + (kind === 'me' ? ' me' : '');
    d.innerHTML = '<span class="inst-ic">' + ICON + '</span>' +
      '<span class="inst-t"><b>' + ((isKakao || inApp) ? '브라우저에서 열면 앱 설치가 돼요' : '아파트홈 앱 설치') + '</b><small>' + ((isKakao || inApp) ? '지금 앱 안에서는 설치가 안 돼요' : '휴대폰 앱 목록에 바로 생겨요') + '</small></span>' +
      '<button type="button" class="inst-go">' + ((isKakao || inApp) ? '열기' : '설치') + '</button>' +
      (kind === 'me' ? '' : '<button type="button" class="inst-x" aria-label="일주일 동안 숨기기">✕</button>');
    d.querySelector('.inst-go').addEventListener('click', install);
    var x = d.querySelector('.inst-x');
    if (x) x.addEventListener('click', function () { ls('ah_inst_x', String(Date.now())); d.remove(); });
    return d;
  }

  var DAY = { '월': '월요일', '화': '화요일', '수': '수요일', '목': '목요일', '금': '금요일', '토': '토요일', '일': '일요일' };
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function isAge(t) { return /(개월|세|살|학년|초등|유아|성인|어린이|시니어)/.test(t); }
  function liteCards(root) {
    root.querySelectorAll('.lite-list .ll .grow > small:not(.ll-meta):not([data-ux])').forEach(function (s) {
      var parts = s.textContent.split(' · ').map(function (x) { return x.trim(); }).filter(Boolean);
      if (!parts.length) return;
      var when = [], ages = [];
      parts.forEach(function (p, i) {
        if (i === 0 && !isAge(p)) when.push(DAY[p] ? '매주 ' + DAY[p] : p);
        else ages.push(p);
      });
      var box = document.createElement('div');
      box.className = 'll-info';
      box.innerHTML = (when.length ? '<div class="ll-when">' + esc(when.join(' · ')) + '</div>' : '') +
        (ages.length ? '<div class="ll-ages">' + ages.map(function (a) { return '<span>' + esc(a) + '</span>'; }).join('') + '</div>' : '');
      s.setAttribute('data-ux', '1');
      s.hidden = true;
      s.parentNode.insertBefore(box, s.nextSibling);
    });
  }

  function topBtn() {
    var act = document.querySelector('.r-top .r-actions');
    if (!act) return;
    var old = act.querySelector('.inst-top');
    if (old) { var sp = old.querySelector('span'); if (sp && sp.textContent !== label()) sp.textContent = label(); return; }
    var b = document.createElement('button');
    b.type = 'button';
    b.className = 'inst-top';
    b.innerHTML = ICON + '<span>' + label() + '</span>';
    b.addEventListener('click', install);
    act.insertBefore(b, act.firstChild);
  }
  function apply() {
    var main = document.querySelector('main.r-main');
    if (main) liteCards(main);
    if (!main || standalone()) return;
    if (canInstall()) topBtn(); else document.querySelectorAll('.inst-top').forEach(function (n) { n.remove(); });
    var h = location.hash || '';
    if (/^#\/(home)?$/.test(h) || h === '') {
      if (isMobile && canInstall() && !installedApp && !snoozed() && !main.querySelector('.inst-bar')) {
        var hero = main.querySelector('.hero-card');
        var b = bar('home');
        if (hero && hero.nextSibling) hero.parentNode.insertBefore(b, hero.nextSibling); else main.insertBefore(b, main.firstChild);
      }
    } else if (/^#\/me/.test(h)) {
      if (canInstall() && !installedApp && !main.querySelector('.inst-bar')) main.insertBefore(bar('me'), main.firstChild);
      else if (!canInstall() || installedApp) main.querySelectorAll('.inst-bar').forEach(function (n) { n.remove(); });
    }
  }

  // 로그인 직후 한 번: 앱으로 설치할지 물어보기
  function ss(k, v) {
    try { if (v === undefined) return sessionStorage.getItem(k); if (v === null) sessionStorage.removeItem(k); else sessionStorage.setItem(k, v); } catch (e) { return null; }
  }
  var asked = false;
  function askAfterLogin() {
    if (document.querySelector('.auth-page')) { ss('ah_ask', '1'); return; }
    if (asked || ss('ah_ask') !== '1') return;
    if (!document.querySelector('.r-top, .a-top')) return;
    asked = true;
    ss('ah_ask', null);
    if (standalone() || !isMobile || installedApp || ls('ah_inst') === '1') return;
    setTimeout(function () {
      if (dim || installedApp || standalone()) return;
      var go = (isKakao || inApp) ? '브라우저로 열기' : '설치하기';
      sheet('<div class="inst-head"><span class="inst-ic">' + ICON + '</span><b>아파트홈 앱을 설치할까요?</b>' +
        '<button type="button" class="inst-close" data-inst="later" aria-label="닫기">✕</button></div>' +
        '<p class="inst-lead">' + ((isKakao || inApp) ? '지금은 다른 앱 안이라 설치가 안 돼요. 브라우저에서 열면 바로 설치할 수 있어요.' : '설치하면 홈 화면에서 한 번에 열 수 있어요.') + '</p>' +
        phone('설치하면 휴대폰 <b>홈 화면</b>에 이렇게 생겨요') +
        '<div class="inst-btns"><button type="button" class="inst-ok inst-sub" data-inst="later">다음에</button>' +
        '<button type="button" class="inst-main" data-inst="go">' + go + '</button></div>');
    }, 600);
  }

  var queued = false;
  function schedule() {
    if (queued) return;
    queued = true;
    (window.requestAnimationFrame || setTimeout)(function () { queued = false; try { apply(); } catch (e) {} try { askAfterLogin(); } catch (e) {} });
  }
  function start() {
    new MutationObserver(schedule).observe(document.body, { childList: true, subtree: true });
    window.addEventListener('hashchange', schedule);
    schedule();
  }
  if (document.body) start(); else document.addEventListener('DOMContentLoaded', start);
})();
