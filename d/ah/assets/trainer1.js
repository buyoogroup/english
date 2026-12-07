/* 아파트홈: 강사 정보 등록(사진·분야·경력·시간·소개)과 관리자 확인 화면 */
(function () {
  'use strict';
  var FIELDS = ['요가·필라테스', '헬스·PT', '골프', '수영·아쿠아', '댄스·에어로빅', '어르신 운동', '키즈 체육', '키즈 놀이·발달', '음악·미술', '문화·특강', '기타'];
  var TARGETS = [['adult', '성인'], ['kids', '어린이'], ['senior', '어르신'], ['all', '누구나']];

  function me() {
    try {
      var s = window.Session && Session.get && Session.get();
      if (!s || !window.db) return null;
      return db().users.find(function (u) { return u.id === s.id; }) || null;
    } catch (e) { return null; }
  }
  function isTrainer(u) {
    if (!u) return false;
    if (window.isAdmin && isAdmin(u)) return false;
    return u.role === 'trainer' || u.requestedRole === 'trainer' ||
      (u.memberships || []).some(function (m) { return m.role === 'trainer' && m.status !== 'rejected'; });
  }
  function hasPhoto(u) { return !!(u.photo || (u.photos || []).length); }
  function lesson(u) { return (u.lessons || [])[0] || null; }
  function preview() { try { return !!sessionStorage.getItem('apthome_preview'); } catch (e) { return false; } }
  function e(s) { return window.esc ? esc(s) : String(s == null ? '' : s); }

  /* 사진 줄이기 */
  function shrink(file) {
    return new Promise(function (ok, no) {
      var r = new FileReader();
      r.onerror = function () { no(new Error('사진을 읽지 못했어요')); };
      r.onload = function () {
        var img = new Image();
        img.onerror = function () { no(new Error('사진을 열지 못했어요')); };
        img.onload = function () {
          var k = Math.min(1, 900 / Math.max(img.width, img.height));
          var c = document.createElement('canvas');
          c.width = Math.round(img.width * k); c.height = Math.round(img.height * k);
          c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
          c.toBlob(function (b) { b ? ok(b) : no(new Error('사진을 줄이지 못했어요')); }, 'image/jpeg', 0.85);
        };
        img.src = r.result;
      };
      r.readAsDataURL(file);
    });
  }
  async function upload(blob) {
    var R = window.AH && AH.remote;
    if (R && R.sb) {
      var ses = await R.sb.auth.getSession();
      var uidAuth = ses && ses.data && ses.data.session && ses.data.session.user && ses.data.session.user.id;
      if (!uidAuth) throw new Error('다시 로그인해 주세요');
      var path = 'tr/' + uidAuth + '/' + Date.now() + '.jpg';
      var up = await R.sb.storage.from('media').upload(path, blob, { contentType: 'image/jpeg' });
      if (up.error) throw up.error;
      return R.sb.storage.from('media').getPublicUrl(path).data.publicUrl;
    }
    return await new Promise(function (ok) { var f = new FileReader(); f.onload = function () { ok(f.result); }; f.readAsDataURL(blob); });
  }

  var shown = false;
  /* 받는 정보 목록 */
  var KINDS = ['헬스·PT', '필라테스', '요가', '줌바·댄스', '에어로빅·스텝', '스피닝', '크로스핏·기능성', '스트레칭·체형교정', '골프', '수영·아쿠아', '어르신 운동', '키즈 체육', '키즈 놀이·발달', '음악·미술', '문화·특강', '기타'];
  var OLD = { '요가·필라테스': ['요가', '필라테스'], '댄스·에어로빅': ['줌바·댄스', '에어로빅·스텝'] };
  var WAYS = ['1:1 개인 레슨', '소그룹 (2~6명)', '단체 수업 (GX)'];
  var WHO = ['성인', '어르신', '어린이', '임산부·산후'];
  var YEARS = ['1년 미만', '1~3년', '3~5년', '5~10년', '10년 이상'];
  var DAYS = ['월', '화', '수', '목', '금', '토', '일'];
  var SLOTS = ['새벽 (6~9시)', '오전 (9~12시)', '오후 (12~18시)', '저녁 (18시 이후)'];
  var GEN = ['여성', '남성', '밝히지 않음'];
  function kinds(u) {
    if ((u.specialties || []).length) return u.specialties;
    if (!u.specialty) return [];
    return OLD[u.specialty] || (KINDS.indexOf(u.specialty) >= 0 ? [u.specialty] : ['기타']);
  }
  function done(u) { return !!(hasPhoto(u) && String(u.bio || '').trim() && kinds(u).length && u.years && u.publicOk); }
  function need(u) {
    return [['사진', hasPhoto(u)], ['수업 분야', kinds(u).length], ['경력', !!u.years], ['소개', !!String(u.bio || '').trim()]];
  }
  function chips(name, list, cur, multi) {
    cur = [].concat(cur || []);
    return '<div class="tq-chips" data-name="' + name + '">' + list.map(function (x) {
      return '<label class="tq-chip"><input type="' + (multi ? 'checkbox' : 'radio') + '" name="' + name + '" value="' + e(x) + '"' + (cur.indexOf(x) >= 0 ? ' checked' : '') + '><span>' + e(x) + '</span></label>';
    }).join('') + '</div>';
  }
  function req(t) { return '<em class="req">' + (t || '필수') + '</em>'; }
  function opt() { return '<em class="opt">선택</em>'; }
  function gal(list) {
    list = (list || []).slice(0, 4);
    return list.map(function (u, i) { return '<span class="tq-g"><img src="' + e(u) + '" alt=""><button type="button" class="tq-gx" data-i="' + i + '" aria-label="사진 빼기">×</button></span>'; }).join('') +
      (list.length < 4 ? '<button type="button" class="tq-gadd" id="tqGadd"><b>+</b><small>사진 넣기</small></button>' : '');
  }
  function form(u) {
    var L = lesson(u) || {};
    var photo = u.photo || (u.photos || [])[0] || '';
    var opt2 = function (list, cur) {
      return list.map(function (x) {
        var v = Array.isArray(x) ? x[0] : x, t = Array.isArray(x) ? x[1] : x;
        return '<option value="' + e(v) + '"' + (cur === v ? ' selected' : '') + '>' + e(t) + '</option>';
      }).join('');
    };
    return '<form data-form="trSave" id="trF" class="form tr-form tq">' +
      '<div class="tq-prog" id="tqProg"></div>' +
      '<section class="tq-step" data-s="1">' +
      '<p class="tr-lead">입주민과 운영사가 강사님을 잘 알 수 있게 알려 주세요. <b>다섯 단계</b>, 대부분 눌러서 고르는 칸이라 3분이면 끝나요.</p>' +
      '<h3 class="tq-h"><i>1</i>사진</h3>' +
      '<div class="tr-photo">' +
        '<div class="tr-ph' + (photo ? ' has' : '') + '" id="trPh" role="button" tabindex="0">' + (photo ? '<img src="' + e(photo) + '" alt="">' : '<span>얼굴 사진</span>') +
          '<input type="file" accept="image/*" id="trFile" hidden></div>' +
        '<div class="tr-pt"><b>프로필 사진' + req() + '</b><small>얼굴이 잘 보이는 밝은 사진이면 좋아요</small>' +
          '<button type="button" class="btn sm primary" id="trPick">' + (photo ? '사진 바꾸기' : '사진 고르기') + '</button></div>' +
        '<input type="hidden" name="photo" value="' + e(photo) + '">' +
      '</div>' +
      '<div class="tq-gal"><span class="tr-lab">수업하는 모습·작품 사진' + opt() + '<small> 최대 4장, 입주민에게 보여요</small></span>' +
        '<div class="tq-glist" id="tqGal">' + gal(u.gallery) + '</div><input type="file" accept="image/*" id="tqGfile" multiple hidden>' +
        '<input type="hidden" name="gallery" value="' + e(JSON.stringify((u.gallery || []).slice(0, 4))) + '"></div>' +

      '</section><section class="tq-step" data-s="2" hidden><h3 class="tq-h"><i>2</i>어떤 수업을 하세요?</h3>' +
      '<span class="tr-lab">수업 분야' + req('여러 개 가능') + '</span>' + chips('kinds', KINDS, kinds(u), 1) +
      '<span class="tr-lab">수업 방식' + opt() + '</span>' + chips('ways', WAYS, u.lessonTypes, 1) +
      '<span class="tr-lab">주로 가르치는 분' + opt() + '</span>' + chips('who', WHO, u.targets, 1) +

      '</section><section class="tq-step" data-s="3" hidden><h3 class="tq-h"><i>3</i>경력</h3>' +
      '<span class="tr-lab">가르친 기간' + req() + '</span>' + chips('years', YEARS, u.years, 0) +
      '<label><span class="tr-lab">학력' + opt() + '</span><input name="edu" maxlength="120" value="' + e(u.edu || '') + '" placeholder="예: ○○대학교 체육학과 졸업"></label>' +
      '<label><span class="tr-lab">자격증' + opt() + '</span><input name="cert" maxlength="120" value="' + e(u.cert || '') + '" placeholder="예: 생활스포츠지도사 2급, 필라테스 국제자격"></label>' +
      '<label><span class="tr-lab">주요 경력' + opt() + '</span><textarea name="career" rows="2" maxlength="300" placeholder="예: ○○필라테스 5년, ○○아파트 GX 3년">' + e(u.career || '') + '</textarea></label>' +

      '</section><section class="tq-step" data-s="4" hidden><h3 class="tq-h"><i>4</i>수업할 수 있는 시간' + opt() + '</h3><p class="tq-tip">해당하는 것을 모두 눌러 주세요. 아직 모르면 비워 두고 다음으로 넘어가도 돼요.</p>' +
      '<span class="tr-lab">요일</span>' + chips('days', DAYS, u.days, 1) +
      '<span class="tr-lab">시간대</span>' + chips('slots', SLOTS, u.slots, 1) +

      '</section><section class="tq-step" data-s="5" hidden><h3 class="tq-h"><i>5</i>소개</h3>' +
      '<label><span class="tr-lab">강사 소개' + req() + '</span><textarea name="bio" rows="3" maxlength="300" required placeholder="예: 필라테스 8년차예요. 처음 하시는 분도 쉽게 따라오게 가르쳐요">' + e(u.bio || '') + '</textarea></label>' +
      '<span class="tr-lab">성별' + opt() + '<small> 개인 레슨 강사를 고를 때 참고해요</small></span>' + chips('gender', GEN, u.gender, 0) +
      '<label><span class="tr-lab">인스타그램·블로그 주소' + opt() + '</span><input name="sns" maxlength="120" inputmode="url" value="' + e(u.sns || '') + '" placeholder="예: instagram.com/내아이디"></label>' +

      '<details class="tq-more"' + (L.name ? ' open' : '') + '><summary>새 수업을 제안하고 싶어요' + opt() + '</summary>' +
        '<label><span class="tr-lab">수업 이름</span><input name="lName" maxlength="40" value="' + e(L.name || '') + '" placeholder="예: 아침 필라테스"></label>' +
        '<div class="row2"><label><span class="tr-lab">대상</span><select name="lTarget">' + opt2(TARGETS, L.target || 'adult') + '</select></label>' +
          '<label><span class="tr-lab">요일·시간</span><input name="lTime" maxlength="40" value="' + e(L.schedule || '') + '" placeholder="월 수 금 오전 10시"></label></div>' +
        '<label><span class="tr-lab">수업 소개</span><textarea name="lIntro" rows="3" maxlength="400" placeholder="어떤 수업인지, 누구에게 좋은지 적어 주세요">' + e(L.intro || '') + '</textarea></label>' +
        '<label><span class="tr-lab">한 달 수강료(원)</span><input name="lPrice" type="number" min="0" step="1000" inputmode="numeric" value="' + (L.price || '') + '" placeholder="예: 80000"></label>' +
      '</details>' +

      '<label class="check tq-ok"><input type="checkbox" name="publicOk" required' + (u.publicOk ? ' checked' : '') + '> <span>[필수] 사진, 이름, 분야, 소개를 우리 단지 입주민 화면에 보여 주는 것에 동의해요. 연락처와 자격증·경력은 운영사만 봐요.</span></label>' +
      '<p class="fine">운영사가 확인한 뒤 승인해 드려요. 내용은 나중에 홈 화면 강사 카드에서 언제든 고칠 수 있어요. 여러 단지에서 수업하시면 <b>내 정보 &gt; 다른 단지 추가 가입</b>으로 더할 수 있어요.</p>' +
    '</section></form>';
  }
  function vals(f, n) { return f ? [].slice.call(f.querySelectorAll('input[name="' + n + '"]:checked')).map(function (x) { return x.value; }) : []; }
  var STEPS = ['사진', '수업', '경력', '시간', '소개'], cur = 1;
  function stepOk(f, n) {
    if (n === 1) return !!f.photo.value;
    if (n === 2) return vals(f, 'kinds').length > 0;
    if (n === 3) return vals(f, 'years').length > 0;
    if (n === 4) return vals(f, 'days').length + vals(f, 'slots').length > 0;
    return !!f.bio.value.trim() && f.publicOk.checked;
  }
  var MISS = { 1: '프로필 사진을 넣어 주세요', 2: '수업 분야를 하나 이상 골라 주세요', 3: '가르친 기간을 골라 주세요', 5: '강사 소개를 적고 맨 아래 동의 칸을 체크해 주세요' };
  function prog() {
    var f = document.getElementById('trF'), p = document.getElementById('tqProg'); if (!f || !p) return;
    p.innerHTML = '<div class="tq-nav">' + STEPS.map(function (t, i) {
      var n = i + 1, ok = stepOk(f, n);
      return '<button type="button" class="tq-n' + (n === cur ? ' cur' : '') + (ok ? ' ok' : '') + '" data-go="' + n + '"><i>' + (ok && n !== cur ? '✓' : n) + '</i><span>' + t + '</span></button>';
    }).join('') + '</div><div class="tq-bar"><i style="width:' + (cur * 20) + '%"></i></div>';
    draft(f);
  }
  function show(n) {
    var f = document.getElementById('trF'); if (!f) return;
    cur = Math.max(1, Math.min(5, n));
    [].forEach.call(f.querySelectorAll('.tq-step'), function (x) { x.hidden = +x.dataset.s !== cur; });
    var pv = document.getElementById('tqPrev'), nx = document.getElementById('tqNext'), sv = document.getElementById('tqSave');
    if (pv) pv.style.visibility = cur === 1 ? 'hidden' : '';
    if (nx) { nx.hidden = cur === 5; nx.textContent = cur === 4 && !stepOk(f, 4) ? '건너뛰고 다음' : '다음'; }
    if (sv) sv.hidden = cur !== 5;
    prog();
    var sc = f.parentElement; while (sc && sc !== document.body && sc.scrollHeight <= sc.clientHeight + 2) sc = sc.parentElement;
    if (sc && sc !== document.body) sc.scrollTop = 0; else f.scrollIntoView({ block: 'start' });
  }
  function next() {
    var f = document.getElementById('trF'); if (!f) return;
    if (MISS[cur] && cur < 5 && !stepOk(f, cur)) { window.toast && toast(MISS[cur], 'err'); return; }
    show(cur + 1);
  }
  /* 쓰던 내용 임시 저장: 창이 닫혀도 다시 열면 이어서 */
  var TXT = ['cert', 'career', 'bio', 'sns', 'lName', 'lTarget', 'lTime', 'lIntro', 'lPrice'], CHK = ['kinds', 'ways', 'who', 'years', 'days', 'slots', 'gender'];
  function dkey() { var u = me(); return u ? 'ah_trdraft_' + u.id : ''; }
  function draft(f) {
    var k = dkey(); if (!k || !f.dataset.ready) return;
    var o = { t: Date.now(), photo: f.photo.value, gallery: f.gallery.value, publicOk: f.publicOk.checked, c: {}, x: {} };
    CHK.forEach(function (n) { o.c[n] = vals(f, n); });
    TXT.forEach(function (n) { if (f[n]) o.x[n] = f[n].value; });
    try { localStorage.setItem(k, JSON.stringify(o)); } catch (x) {}
  }
  function restore(f, u) {
    var o = null; try { o = JSON.parse(localStorage.getItem(dkey()) || 'null'); } catch (x) {}
    if (!o || o.t < Date.parse(u.trainerProfileAt || 0) || Date.now() - o.t > 14 * 864e5) return false;
    if (o.photo) {
      f.photo.value = o.photo;
      var ph = document.getElementById('trPh'), fi = document.getElementById('trFile');
      if (ph) { ph.classList.add('has'); ph.innerHTML = '<img src="' + e(o.photo) + '" alt="">'; fi && ph.appendChild(fi); }
      var pk = document.getElementById('trPick'); if (pk) pk.textContent = '사진 바꾸기';
    }
    if (o.gallery) { f.gallery.value = o.gallery; var g = document.getElementById('tqGal'); try { g && (g.innerHTML = gal(JSON.parse(o.gallery))); } catch (x) {} }
    CHK.forEach(function (n) { var l = (o.c || {})[n] || []; [].forEach.call(f.querySelectorAll('input[name="' + n + '"]'), function (i) { i.checked = l.indexOf(i.value) >= 0; }); });
    TXT.forEach(function (n) { if (f[n] && (o.x || {})[n] != null) f[n].value = o.x[n]; });
    f.publicOk.checked = !!o.publicOk;
    return true;
  }
  function bindGallery() {
    var box = document.getElementById('tqGal'), inp = document.getElementById('tqGfile'), f = document.getElementById('trF');
    if (!box || !inp || !f) return;
    var hid = f.querySelector('input[name=gallery]');
    var get = function () { try { return JSON.parse(hid.value || '[]'); } catch (x) { return []; } };
    var put = function (l) { hid.value = JSON.stringify(l.slice(0, 4)); box.innerHTML = gal(l); };
    box.addEventListener('click', function (ev) {
      var x = ev.target.closest('.tq-gx');
      if (x) { var l = get(); l.splice(+x.dataset.i, 1); put(l); return; }
      if (ev.target.closest('#tqGadd')) inp.click();
    });
    inp.addEventListener('change', async function () {
      var files = [].slice.call(inp.files || []); if (!files.length) return;
      var l = get(); files = files.slice(0, 4 - l.length);
      var add = document.getElementById('tqGadd'); if (add) { add.disabled = true; add.innerHTML = '<small>올리는 중…</small>'; }
      for (var i = 0; i < files.length; i++) {
        try { l.push(await upload(await shrink(files[i]))); } catch (err) { console.error(err); window.toast && toast('사진 한 장을 올리지 못했어요', 'err'); }
      }
      put(l); inp.value = '';
    });
  }
  function bindPhoto() {
    var f = document.getElementById('trFile'), pick = document.getElementById('trPick'), ph = document.getElementById('trPh');
    if (!f) return;
    pick && pick.addEventListener('click', function () { f.click(); });
    ph && ph.addEventListener('click', function (ev) { if (ev.target !== f) f.click(); });
    f.addEventListener('change', async function () {
      var file = f.files && f.files[0]; if (!file) return;
      var hid = document.querySelector('#trF input[name=photo]');
      pick.disabled = true; pick.textContent = '올리는 중…';
      try {
        var url = await upload(await shrink(file));
        hid.value = url;
        ph.classList.add('has'); ph.innerHTML = '<img src="' + e(url) + '" alt="">';
        ph.appendChild(f);
        pick.textContent = '사진 바꾸기';
      } catch (err) {
        console.error(err);
        window.toast && toast('사진을 올리지 못했어요. 다시 눌러 주세요', 'err');
        pick.textContent = hid.value ? '사진 바꾸기' : '사진 고르기';
      }
      pick.disabled = false; f.value = ''; prog();
    });
  }
  function mustNow(u) { return !!u && isTrainer(u) && !done(u) && !preview() && !document.querySelector('.auth-page'); }
  function open(ev) {
    var u = me(); if (!u || !window.openModal) return;
    var must = mustNow(u);
    cur = 1;
    openModal(must ? '강사 정보를 먼저 채워 주세요' : '강사 정보 등록', form(u), {
      footer: '<div class="tq-foot"><button type="button" class="btn ghost lg" id="tqPrev">이전</button><button type="button" class="btn primary lg" id="tqNext">다음</button><button class="btn primary lg" type="submit" form="trF" id="tqSave" hidden>저장하기</button></div>' +
        (must ? '<button type="button" class="tq-out" data-act="logout">지금은 어려워요 · 로그아웃</button>' : ''),
      onClose: must ? function () { setTimeout(function () { if (mustNow(me()) && !document.querySelector('#modal.open')) open(); }, 200); } : null
    });
    var f = document.getElementById('trF'); if (!f) return;
    if (must) {
      var mw = document.getElementById('modal');
      mw.classList.add('tq-must');
      var x = mw.querySelector('.modal-head .icon-btn'); if (x) x.remove();
      var bk = mw.querySelector('.modal-back'); if (bk) bk.removeAttribute('data-act');
      var left = need(u).filter(function (y) { return !y[1]; }).map(function (y) { return y[0]; }).concat(u.publicOk ? [] : ['공개 동의']);
      var tip = document.createElement('div'); tip.className = 'tq-mustbox';
      tip.innerHTML = '<b>필수 칸만 채우면 바로 이용할 수 있어요</b><small>남은 칸: ' + e(left.join(', ')) + '</small>';
      f.insertBefore(tip, f.firstChild);
    }
    bindPhoto(); bindGallery();
    var back = restore(f, u);
    f.dataset.ready = '1';
    f.addEventListener('change', function () { prog(); var nx = document.getElementById('tqNext'); if (nx && cur === 4) nx.textContent = stepOk(f, 4) ? '다음' : '건너뛰고 다음'; });
    f.addEventListener('input', prog);
    f.addEventListener('keydown', function (ev) { if (ev.key === 'Enter' && ev.target.tagName === 'INPUT' && cur < 5) { ev.preventDefault(); next(); } });
    document.getElementById('tqProg').addEventListener('click', function (ev) { var b = ev.target.closest('[data-go]'); if (b) show(+b.dataset.go); });
    document.getElementById('tqNext').addEventListener('click', next);
    document.getElementById('tqPrev').addEventListener('click', function () { show(cur - 1); });
    var first = done(u) ? 1 : [1, 2, 3].filter(function (n) { return !stepOk(f, n); })[0] || 1;
    show(first);
    if (back) window.toast && toast('쓰던 내용을 이어서 불러왔어요');
  }
  window.AHTrainerProfile = open;

  if (window.App && App.FORM) {
    App.FORM.trSave = async function (d) {
      var u = me(); if (!u) return closeModal();
      var f = document.getElementById('trF');
      var K = vals(f, 'kinds');
      var bad = [1, 2, 3, 5].filter(function (n) { return !stepOk(f, n); })[0];
      if (bad) { show(bad); return toast(bad === 5 ? (!String(d.bio || '').trim() ? '강사 소개를 적어 주세요' : '맨 아래 동의 칸을 체크해 주세요') : MISS[bad], 'err'); }
      var ln = String(d.lName || '').trim(), li = String(d.lIntro || '').trim();
      if (ln && !li) return toast('제안할 수업의 소개를 적어 주세요', 'err');
      var gl = []; try { gl = JSON.parse(d.gallery || '[]').filter(Boolean).slice(0, 4); } catch (x) {}
      var old = lesson(u) || {};
      u.photo = d.photo;
      u.photos = [d.photo].concat((u.photos || []).filter(function (x) { return x && x !== d.photo; })).slice(0, 5);
      u.gallery = gl;
      u.specialties = K;
      u.specialty = K[0];
      u.lessonTypes = vals(f, 'ways');
      u.targets = vals(f, 'who');
      u.years = vals(f, 'years')[0];
      u.edu = String(d.edu || '').trim();
      u.cert = String(d.cert || '').trim();
      u.career = String(d.career || '').trim();
      u.days = vals(f, 'days');
      u.slots = vals(f, 'slots');
      u.bio = String(d.bio).trim();
      u.gender = vals(f, 'gender')[0] || '';
      u.sns = String(d.sns || '').trim().replace(/^https?:\/\//i, '');
      u.publicOk = u.publicOk || new Date().toISOString();
      if (ln) {
        var cat = d.lTarget === 'kids' ? 'kids' : /특강|음악|미술/.test(K[0]) ? 'class' : 'adult';
        u.lessons = [{
          id: old.id || ('ls' + Date.now().toString(36)), name: ln, target: d.lTarget, category: cat,
          schedule: String(d.lTime || '').trim(), price: +d.lPrice || 0, intro: li,
          status: old.name === ln && old.status ? old.status : 'submitted', createdAt: old.createdAt || new Date().toISOString(), updatedAt: new Date().toISOString()
        }];
      }
      u.trainerProfileAt = new Date().toISOString();
      try {
        if (AH.remote && AH.remote.sync) await AH.remote.sync(); else save();
      } catch (err) { console.error(err); return toast('저장하지 못했어요. 다시 눌러 주세요', 'err'); }
      try { localStorage.removeItem(dkey()); } catch (x) {}
      closeModal(); toast('고마워요. 운영사에 전달했어요'); App.render();
    };
  }

  /* 가입 화면: 강사를 고르면 한 줄 안내 */
  document.addEventListener('change', function (ev) {
    var t = ev.target;
    if (!t || t.name !== 'reqRole') return;
    var fs = t.closest('fieldset'); if (!fs) return;
    var hint = fs.parentNode.querySelector('.tr-hint');
    if (t.value === 'trainer') {
      if (!hint) {
        hint = document.createElement('p'); hint.className = 'tr-hint';
        hint.innerHTML = '여러 단지에서 수업하시면 아래에서 <b>수업하는 아파트를 모두</b> 골라 주세요. 가입 뒤에 <b>사진과 수업 정보</b>를 3분만 넣어 주시면 돼요.';
        fs.parentNode.insertBefore(hint, fs.nextSibling);
      }
    } else if (hint) hint.remove();
  });

  /* 홈 안내 카드 + 처음 한 번 자동으로 열기 */
  function card(u) {
    var main = document.querySelector('main.r-main');
    if (!main) return;
    var h = location.hash || '';
    var tr = isTrainer(u) && !preview(), ok = tr && done(u);
    var where = ok ? /^#\/me$/.test(h) : (/^#\/(home|me)?$/.test(h) || h === '');
    var key = ok ? 'edit' : 'need';
    var ex = main.querySelector('.tr-need');
    if (!tr || !where) { if (ex) ex.remove(); return; }
    if (ex && ex.dataset.k === key) return;
    if (ex) ex.remove();
    var d = document.createElement('button');
    d.type = 'button'; d.className = 'tr-need' + (ok ? ' tr-edit' : ''); d.dataset.k = key;
    var left = need(u).filter(function (x) { return !x[1]; }).map(function (x) { return x[0]; }).concat(u.publicOk ? [] : ['동의']);
    d.innerHTML = ok
      ? '<span class="tr-ic">✓</span><span class="tr-t"><b>내 강사 정보</b><small>사진, 분야, 시간, 소개를 언제든 고칠 수 있어요</small></span><span class="tr-go">고치기</span>'
      : '<span class="tr-ic">' + (hasPhoto(u) ? '✓' : '📷') + '</span><span class="tr-t"><b>강사 정보를 채워 주세요</b><small>' + e(left.join(', ')) + ' 칸이 남았어요</small></span><span class="tr-go">넣기</span>';
    d.addEventListener('click', open);
    main.insertBefore(d, main.firstChild);
  }
  function tick() {
    var u = me();
    if (!u || document.querySelector('.auth-page')) return;
    card(u);
    if (shown || !mustNow(u)) return;
    var modal = document.getElementById('modal');
    if ((modal && modal.classList.contains('open')) || document.querySelector('.inst-dim')) return;
    shown = true;
    setTimeout(function () { shown = false; var m2 = document.getElementById('modal'); if (mustNow(me()) && !(m2 && m2.classList.contains('open'))) open(); }, 300);
  }
  var q = false;
  function sched() { if (q) return; q = true; setTimeout(function () { q = false; try { tick(); } catch (err) {} }, 900); }
  function start() {
    new MutationObserver(sched).observe(document.body, { childList: true, subtree: true });
    window.addEventListener('hashchange', sched);
    sched();
  }
  if (document.body) start(); else document.addEventListener('DOMContentLoaded', start);

  /* 관리자: 강사가 보낸 정보 보기 (회원 수정 창, 승인 대기 목록) */
  function info(u) {
    var L = lesson(u), photo = u.photo || (u.photos || [])[0];
    var row = function (k, v) { v = [].concat(v || []).filter(Boolean).join(', '); return v ? '<div class="ta-r"><span>' + e(k) + '</span><b>' + e(v) + '</b></div>' : ''; };
    var tg = (TARGETS.find(function (x) { return x[0] === (L && L.target); }) || [0, ''])[1];
    return '<div class="ta-top">' + (photo ? '<a href="' + e(photo) + '" target="_blank" rel="noopener"><img class="ta-ph" src="' + e(photo) + '" alt=""></a>' : '<span class="ta-ph none">사진 없음</span>') +
      '<div class="grow"><b class="ta-n">' + e(u.name || '') + ' <small>' + (done(u) ? '<i class="ta-ok">정보 완료</i>' : '<i class="ta-no">정보 덜 채움</i>') + '</small></b>' +
      (u.bio ? '<p class="pre">' + e(u.bio) + '</p>' : '<p class="muted">소개를 아직 안 적었어요</p>') +
      (done(u) ? '' : '<button type="button" class="btn sm outline ta-nudge" data-act="trNudge" data-id="' + e(u.id) + '">🔔 정보 채워 달라고 알림 보내기</button>') + '</div></div>' +
      ((u.gallery || []).length ? '<div class="ta-gal">' + u.gallery.map(function (g) { return '<a href="' + e(g) + '" target="_blank" rel="noopener"><img src="' + e(g) + '" alt=""></a>'; }).join('') + '</div>' : '') +
      '<div class="ta-rows">' + row('분야', kinds(u)) + row('방식', u.lessonTypes) + row('대상', u.targets) + row('경력', u.years) + row('자격증', u.cert) + row('주요 경력', u.career) +
      row('요일', u.days) + row('시간대', u.slots) + row('성별', u.gender) + row('SNS', u.sns) + row('연락처', u.phone) + row('소속', u.affiliation) + '</div>' +
      (L ? '<div class="ta-l"><b>제안한 수업 ' + e(L.name) + '</b>' + (tg ? ' · ' + e(tg) : '') + (L.schedule ? ' · ' + e(L.schedule) : '') + (L.price ? ' · 월 ' + Number(L.price).toLocaleString('ko-KR') + '원' : '') + '<p class="pre">' + e(L.intro || '') + '</p><small class="muted">프로그램 신청 화면에 올리려면 프로그램 메뉴에서 이 내용으로 새로 만들어 주세요.</small></div>' : '');
  }
  window.AHTrainerInfo = info;
  if (window.App && App.ACT) App.ACT.trNudge = function (t) {
    var u = window.byId && byId('users', t.dataset.id); if (!u || !window.notify) return;
    var left = need(u).filter(function (x) { return !x[1]; }).map(function (x) { return x[0]; }).concat(u.publicOk ? [] : ['동의']);
    notify(u.id, '강사 정보에 ' + (left.join(', ') || '몇 가지') + ' 칸이 남았어요. 홈 화면 맨 위 파란 카드를 눌러 채워 주세요', 'home');
    window.save && save();
    t.disabled = true; t.textContent = '알림 보냈어요';
    window.toast && toast(u.name + '님께 알림을 보냈어요');
  };
  function isTr(u) { return !!u && (u.role === 'trainer' || u.requestedRole === 'trainer' || (u.memberships || []).some(function (m) { return m.role === 'trainer'; })); }
  new MutationObserver(function () {
    if (!window.byId) return;
    var f = document.getElementById('usF');
    if (f && !f.querySelector('.tr-admin')) {
      var idEl = f.querySelector('input[name=id]');
      var u = idEl && idEl.value && byId('users', idEl.value);
      if (u && isTr(u)) {
        var box = document.createElement('div'); box.className = 'tr-admin ta'; box.innerHTML = info(u);
        f.insertBefore(box, f.firstChild);
      }
    }
    var pl = document.getElementById('pendList');
    if (pl) [].forEach.call(pl.querySelectorAll('.pend-i'), function (r) {
      if (r.dataset.ta) return; r.dataset.ta = '1';
      var b = r.querySelector('[data-act=aApprove],[data-act=aMemApprove]'); var u = b && byId('users', b.dataset.id);
      if (!isTr(u)) return;
      var d = document.createElement('details'); d.className = 'ta-pend';
      d.innerHTML = '<summary>' + (hasPhoto(u) ? '<img src="' + e(u.photo || u.photos[0]) + '" alt="">' : '') + '강사 정보 보기 ' + (done(u) ? '<i class="ta-ok">완료</i>' : '<i class="ta-no">덜 채움</i>') + '</summary><div class="tr-admin ta">' + info(u) + '</div>';
      var g = r.querySelector('.grow'); (g || r).appendChild(d);
    });
  }).observe(document.body || document.documentElement, { childList: true, subtree: true });

  /* 화면 꾸밈 */
  var st = document.createElement('style');
  st.textContent = '.tq-prog{position:sticky;top:-2px;z-index:2;margin:-4px -2px 8px;padding:8px 4px 10px;background:#fff}.tq-nav{display:flex;justify-content:space-between;gap:2px}.tq-n{flex:1;display:grid;justify-items:center;gap:3px;padding:2px 0;border:0;background:none;cursor:pointer;color:#8696a7;font:inherit}.tq-n i{display:grid;place-items:center;width:30px;height:30px;border-radius:50%;background:#eef2f6;font-style:normal;font-size:14px;font-weight:800}.tq-n span{font-size:12.5px;font-weight:600}.tq-n.ok i{background:#e7f6ee;color:#127a45}.tq-n.cur i{background:#1784d1;color:#fff;box-shadow:0 0 0 4px #dbeefb}.tq-n.cur span{color:#1784d1;font-weight:800}.tq-bar{height:4px;margin-top:8px;border-radius:4px;background:#eef2f6;overflow:hidden}.tq-bar i{display:block;height:100%;background:#1784d1;transition:width .25s}.tq-step .tq-h:first-of-type{border-top:0;padding-top:0}.tq-step>.tr-lead+.tq-h{margin-top:10px}.tq-tip{margin:2px 0 6px;font-size:13.5px;color:#5b6b7c}.tq-foot{display:flex;gap:8px;width:100%}.tq-foot .btn{flex:1}.tq-foot #tqPrev{flex:0 0 30%}' +
    '.tq-h{display:flex;align-items:center;gap:8px;font-size:17px;margin:14px 0 2px;padding-top:12px;border-top:1px solid #e3edf5}.tq-h i{display:grid;place-items:center;width:24px;height:24px;border-radius:50%;background:#1784d1;color:#fff;font-style:normal;font-size:13px;font-weight:800}' +
    '.tq-chips{display:flex;flex-wrap:wrap;gap:8px;margin:2px 0 8px}.tq-chips[data-name=days]{gap:5px}.tq-chips[data-name=days] .tq-chip span{width:42px;padding:9px 0;text-align:center}.tr-need.tr-edit{background:#fff;color:#1f3b57;border:1.5px solid #cfe5f6;box-shadow:none}.tr-need.tr-edit .tr-ic{background:#e7f6ee;color:#127a45}.tr-need.tr-edit .tr-go{background:#1784d1;color:#fff}.tq .tq-chip{position:relative;margin:0;display:inline-flex;width:auto;padding:0}.tq-chip input{position:absolute;opacity:0;width:1px;height:1px;pointer-events:none}.tq-chip span{display:inline-block;padding:9px 14px;border-radius:999px;border:1.5px solid #d5e1ec;background:#fff;font-size:15px;font-weight:600;color:#33475b;cursor:pointer;line-height:1.2}.tq-chip input:checked+span{background:#1784d1;border-color:#1784d1;color:#fff}.tq-chip input:focus-visible+span{outline:2px solid #1784d1;outline-offset:2px}' +
    '.tq .tr-lab small{font-weight:400;color:#7a8a99;font-size:12.5px}.tq-gal{margin:8px 0 4px}.tq-glist{display:flex;flex-wrap:wrap;gap:8px;margin-top:6px}.tq-g{position:relative;width:76px;height:76px}.tq-g img{width:100%;height:100%;object-fit:cover;border-radius:12px}.tq-gx{position:absolute;top:-6px;right:-6px;width:24px;height:24px;border-radius:50%;border:0;background:#1f2937;color:#fff;font-size:15px;line-height:1;cursor:pointer}.tq-gadd{width:76px;height:76px;border-radius:12px;border:1.5px dashed #9cc9ea;background:#f3f9fe;color:#1784d1;display:grid;place-content:center;cursor:pointer}.tq-gadd b{font-size:24px;line-height:1}.tq-gadd small{font-size:11.5px}' +
    '.tq-more{margin:12px 0 4px;padding:10px 12px;border-radius:14px;background:#f6f8fa}.tq-more summary{font-weight:700;cursor:pointer}.tq .tq-ok{align-items:flex-start;margin-top:12px;padding:12px;border-radius:12px;background:#fff8ec;border:1px solid #fde1b5}.tq-ok span{font-size:14px;line-height:1.5}' +
    '.ta{display:block}.ta-top{display:flex;gap:12px;align-items:flex-start}.ta-ph{flex:none;width:72px;height:72px;border-radius:50%;object-fit:cover;display:grid;place-items:center;font-size:12px;background:rgba(148,163,184,.25)}.ta-n{font-size:16px}.ta-n small{margin-left:4px}.ta-ok,.ta-no{font-style:normal;font-size:12px;font-weight:700;padding:2px 8px;border-radius:999px}.ta-ok{background:#16a34a;color:#fff}.ta-no{background:#f59e0b;color:#fff}.ta-gal{display:flex;gap:6px;margin:8px 0}.ta-gal img{width:64px;height:64px;object-fit:cover;border-radius:10px}.ta-rows{display:grid;gap:3px;margin-top:8px}.ta-r{display:flex;gap:10px;font-size:13.5px}.ta-r span{flex:none;width:64px;opacity:.7}.ta-l{margin-top:8px;padding-top:8px;border-top:1px dashed rgba(148,163,184,.5)}.ta-pend{margin-top:6px}.ta-nudge{margin-top:6px}.ta-pend summary{display:inline-flex;align-items:center;gap:6px;cursor:pointer;font-size:13.5px;font-weight:700;color:#3b82f6}.ta-pend summary img{width:26px;height:26px;border-radius:50%;object-fit:cover}.ta-pend .tr-admin{margin-top:6px}';
  (document.head || document.documentElement).appendChild(st);
})();
