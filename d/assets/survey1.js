/* 아파트홈: 프로그램 신청 때 받는 운동 설문(관심 종목, 성별, 연령대, 직업 유형, 희망 요일·시간 등)
   신청 화면(card.html)과 관리자 신청자 화면이 함께 써요. 서버(lite 함수)에도 같은 보기 목록이 있어요. */
(function () {
  'use strict';
  var Q = [
    { k: 'sports', ask: '어떤 운동에 관심 있으세요?', t: '관심 있는 운동', multi: 1, req: 1, opts: ['헬스·PT', '필라테스', '요가', '줌바·댄스', '스트레칭·체형교정', '골프', '어린이 체육', '기타'] },
    { k: 'goal', ask: '운동하시려는 이유는 무엇인가요?', t: '운동하려는 이유', multi: 1, req: 1, opts: ['체중 관리', '체형·자세 교정', '통증 완화', '근력·체력 향상', '건강 유지', '스트레스 해소'] },
    { k: 'exp', ask: '운동해 보신 적 있으세요?', t: '운동 경험', req: 1, opts: ['처음이에요', '조금 해 봤어요', '꾸준히 하고 있어요'] },
    { k: 'gender', ask: '신청하시는 분의 성별을 골라 주세요', t: '성별', req: 1, opts: ['여성', '남성'] },
    { k: 'age', ask: '신청하시는 분의 연령대를 골라 주세요', t: '연령대', req: 1, opts: ['10대', '20대', '30대', '40대', '50대', '60대', '70대 이상'] },
    { k: 'job', ask: '하시는 일을 골라 주세요', t: '하시는 일', req: 1, opts: ['사무직', '현장·기술직', '서비스·판매직', '자영업', '전문직', '주부', '학생', '은퇴·기타'] },
    { k: 'days', ask: '운동하기 좋은 요일을 골라 주세요', t: '운동하기 좋은 요일', multi: 1, req: 1, opts: ['월', '화', '수', '목', '금', '토', '일'] },
    { k: 'times', ask: '운동하기 좋은 시간을 골라 주세요', t: '운동하기 좋은 시간', multi: 1, req: 1, opts: ['새벽 (6~9시)', '오전 (9~12시)', '점심 (12~14시)', '오후 (14~18시)', '저녁 (18~21시)', '밤 (21시 이후)'] }
  ];
  var esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
  var arr = function (v) { return [].concat(v == null || v === '' ? [] : v); };

  /* 신청 화면: 설문 칸 */
  function form() {
    return '<div class="sv" id="svBox"><div class="sv-hd"><small>프로그램과 시간표를 정하는 데만 써요. 눌러서 고르면 돼요.</small><div class="sv-cnt" id="svCnt"></div></div>' +
      Q.map(function (q, i) {
        return '<fieldset class="sv-q" data-k="' + q.k + '"><legend><i>' + (i + 1) + '</i>' + esc(q.t) + (q.multi ? ' <em>여러 개 골라도 돼요</em>' : '') + (q.req ? '' : ' <em class="o">선택</em>') + '</legend><div class="sv-ops' + (q.k === 'days' ? ' d' : '') + '">' +
          q.opts.map(function (o) { return '<label class="sv-op"><input type="' + (q.multi ? 'checkbox' : 'radio') + '" name="sv_' + q.k + '" value="' + esc(o) + '"><span>' + esc(o) + '</span></label>'; }).join('') +
          '</div></fieldset>';
      }).join('') +
      '<label class="sv-memo"><span><i>' + (Q.length + 1) + '</i>하고 싶은 말 <em class="o">선택</em></span><input name="sv_memo" maxlength="100" placeholder="예: 허리가 약해서 천천히 배우고 싶어요"></label></div>';
  }
  function read(f) {
    var o = {};
    Q.forEach(function (q) {
      var v = [].slice.call(f.querySelectorAll('input[name="sv_' + q.k + '"]:checked')).map(function (x) { return x.value; });
      if (v.length) o[q.k] = q.multi ? v : v[0];
    });
    var m = f.querySelector('input[name=sv_memo]'); if (m && m.value.trim()) o.memo = m.value.trim().slice(0, 100);
    return o;
  }
  function missing(o) { return Q.filter(function (q) { return q.req && !arr(o[q.k]).length; }); }
  function count(f) {
    var c = document.getElementById('svCnt'); if (!c) return;
    var req = Q.filter(function (q) { return q.req; }), m = missing(read(f));
    var n = req.length - m.length;
    c.innerHTML = n === req.length ? '<b class="ok">✓ 설문을 다 골랐어요</b>' : '꼭 고를 것 ' + req.length + '개 중 <b>' + n + '개</b> 골랐어요';
    var mini = document.getElementById('svMini');
    if (mini) mini.innerHTML = n === req.length ? '<b class="ok">✓ 설문 완료! 동의 체크 후 신청하기</b>' : '설문 ' + req.length + '개 중 <b>' + n + '개</b> 골랐어요';
    var er = document.getElementById('aErr'); if (er && /^설문/.test(er.textContent)) er.textContent = m.length ? '설문 ' + (Q.indexOf(m[0]) + 1) + '번 "' + m[0].t + '"을(를) 골라 주세요' + (m.length > 1 ? ' (남은 문항 ' + m.length + '개)' : '') : '';
    Q.forEach(function (q) { var fs = f.querySelector('.sv-q[data-k="' + q.k + '"]'); if (fs && arr(read(f)[q.k]).length) fs.classList.remove('bad'); });
  }
  function bind(f) {
    if (!f) return;
    f.addEventListener('change', function () { count(f); });
    count(f);
  }
  /* 빠진 문항이 있으면 그 문항으로 데려가요 */
  function check(f) {
    var o = read(f), m = missing(o);
    if (!m.length) return { ok: true, data: o };
    var first = null;
    m.forEach(function (q) { var fs = f.querySelector('.sv-q[data-k="' + q.k + '"]'); if (fs) { fs.classList.add('bad'); first = first || fs; } });
    if (first) try { first.scrollIntoView({ behavior: 'smooth', block: 'center' }); } catch (e) {}
    var i = Q.indexOf(m[0]) + 1;
    return { ok: false, msg: '설문 ' + i + '번 "' + m[0].t + '"을(를) 골라 주세요' + (m.length > 1 ? ' (남은 문항 ' + m.length + '개)' : '') };
  }

  /* 관리자: 한 줄 요약, 집계, 엑셀 */
  function short(s) {
    if (!s) return '';
    return [arr(s.sports).join('·'), s.gender, s.age, s.job, arr(s.days).join(''), arr(s.times).map(function (x) { return x.split(' ')[0]; }).join('·')].filter(Boolean).join(' / ');
  }
  function live(apps) { return (apps || []).filter(function (a) { return a.status !== 'cancelled' && a.survey; }); }
  function panel(apps, prog) {
    var L = live(apps);
    if (!(prog && prog.survey) && !L.length) return '';
    var head = '<div class="svp-h"><b>📊 운동 설문 결과</b><span>응답 ' + L.length + '명 (취소 제외)</span><button type="button" class="btn sm outline" data-act="svCsv" data-id="' + esc(prog ? prog.id : '') + '">설문 결과 엑셀</button></div>';
    if (!L.length) return '<section class="svp">' + head + '<p class="fine">아직 응답이 없어요. 신청이 들어오면 여기에 모여요.</p></section>';
    var body = Q.map(function (q) {
      var c = {}; q.opts.forEach(function (o) { c[o] = 0; });
      var n = 0;
      L.forEach(function (a) { var v = arr(a.survey[q.k]); if (v.length) n++; v.forEach(function (x) { c[x] = (c[x] || 0) + 1; }); });
      if (!n) return '';
      var mx = Math.max.apply(null, Object.keys(c).map(function (k) { return c[k]; }).concat(1));
      var top = Object.keys(c).filter(function (k) { return c[k] === mx && mx > 0; });
      return '<div class="svp-q"><div class="svp-t">' + esc(q.t) + (q.multi ? ' <small>여러 개 선택</small>' : '') + '<span class="svp-top">가장 많음: ' + esc(top.join(', ')) + '</span></div>' +
        q.opts.map(function (o) {
          var v = c[o] || 0, p = Math.round(v / L.length * 100);
          return '<div class="svp-r' + (v === mx && v ? ' top' : '') + '"><span>' + esc(o) + '</span><i><b style="width:' + Math.round(v / mx * 100) + '%"></b></i><em>' + v + '명 · ' + p + '%</em></div>';
        }).join('') + '</div>';
    }).join('');
    var memos = L.filter(function (a) { return a.survey.memo; });
    return '<section class="svp">' + head + '<div class="svp-g">' + body + '</div>' +
      (memos.length ? '<div class="svp-m"><b>하고 싶은 말 ' + memos.length + '개</b>' + memos.map(function (a) { return '<p><span>' + esc(a.name) + '</span>' + esc(a.survey.memo) + '</p>'; }).join('') + '</div>' : '') + '</section>';
  }
  function csv(apps, name) {
    var L = live(apps);
    var cols = ['이름', '연락처', '동', '호', '상태', '신청 일시'].concat(Q.map(function (q) { return q.t; })).concat(['하고 싶은 말']);
    var st = { applied: '신청', waiting: '대기', cancelled: '취소' };
    var q = function (v) { v = String(v == null ? '' : v); return /[",\n]/.test(v) ? '"' + v.replace(/"/g, '""') + '"' : v; };
    var rows = L.map(function (a) {
      return [a.name, a.phone, a.dong, a.ho, st[a.status] || a.status, String(a.createdAt || '').slice(0, 16).replace('T', ' ')]
        .concat(Q.map(function (k) { return arr(a.survey[k.k]).join(', '); })).concat([a.survey.memo || '']).map(q).join(',');
    });
    var blob = new Blob(['﻿' + [cols.map(q).join(',')].concat(rows).join('\r\n')], { type: 'text/csv;charset=utf-8' });
    var u = URL.createObjectURL(blob), el = document.createElement('a');
    el.href = u; el.download = (name || '설문') + '_설문결과.csv'; document.body.appendChild(el); el.click(); el.remove();
    setTimeout(function () { URL.revokeObjectURL(u); }, 2000);
  }
  if (window.App && App.ACT) App.ACT.svCsv = function (t) {
    var p = window.byId && byId('liteProgs', t.dataset.id); if (!p) return;
    csv((db().liteApps || []).filter(function (a) { return a.progId === p.id; }), p.name);
  };

  var css = '.svm{display:grid;gap:3px;padding:12px;border-radius:12px;background:rgba(34,197,94,.1);margin-bottom:8px;font-size:13.5px}.svm b{font-size:14.5px;margin-bottom:4px}.svm div{display:flex;gap:10px}.svm span{flex:none;width:118px;opacity:.7}.svm em{font-style:normal;font-weight:600}' + '.wz-p{animation:wzIn .22s ease-out}@keyframes wzIn{from{opacity:0;transform:translateX(16px)}to{opacity:1;transform:none}}.wz-p.shake{animation:wzSh .4s}@keyframes wzSh{0%,100%{transform:none}25%{transform:translateX(-6px)}75%{transform:translateX(6px)}}.sheet .wz-n,.wz-n{margin:4px 0 6px;font-size:15px;font-weight:800;color:#1784d1}.sheet .wz-q,.wz-q{margin:0 0 6px;font-size:24px;line-height:1.35;letter-spacing:-.3px;color:#10263a}.wz-s{margin:0 0 18px;font-size:16px;color:#5b6b7c}.wz-s b{color:#10263a}.wz-ops{display:grid;gap:10px}.wz-ops.c2{grid-template-columns:1fr 1fr}.wz-ops.c4{grid-template-columns:repeat(4,1fr)}.wz-op{position:relative;margin:0!important;display:block!important;padding:0!important}.wz-op input{position:absolute;opacity:0;width:1px;height:1px;pointer-events:none}.wz-op span{display:flex;align-items:center;justify-content:center;min-height:58px;padding:10px 12px;border-radius:16px;border:2px solid #d3dfeb;background:#fff;font-size:18px;font-weight:700;color:#22364a;text-align:center;line-height:1.3;cursor:pointer}.wz-op input:checked+span{background:#1784d1;border-color:#1784d1;color:#fff;box-shadow:0 6px 16px rgba(23,132,209,.25)}.wz-op input:checked+span:before{content:"✓";margin-right:6px}.wz-ops.c4 .wz-op input:checked+span:before{content:""}.wz-op input:focus-visible+span{outline:3px solid #9cc9ea;outline-offset:2px}.wz-memo{width:100%;box-sizing:border-box;min-height:58px;padding:14px 16px!important;font-size:18px!important;border:2px solid #d3dfeb!important;border-radius:16px!important;background:#fff;outline:none}.wz-memo:focus{border-color:#1784d1!important}.wz-bar{height:6px;border-radius:6px;background:#e6edf4;overflow:hidden;margin:0 0 10px}.wz-bar i{display:block;height:100%;width:0;background:#1784d1;border-radius:6px;transition:width .25s}.wz-foot{position:sticky;bottom:calc(-20px - env(safe-area-inset-bottom));margin:22px -20px calc(-20px - env(safe-area-inset-bottom));padding:12px 20px calc(14px + env(safe-area-inset-bottom));background:var(--surface,#fff);border-top:1px solid #e2e8f0;z-index:3}.wz-foot .err{margin:0 0 8px;min-height:0;text-align:center;font-size:15.5px;font-weight:700}.wz-foot .err:empty{display:none}.wz-foot .btns{margin-top:0}.wz-foot .btn{min-height:56px;font-size:18px}.wz-foot .btn.wz-off{opacity:.45}.wz-sum{display:grid;gap:8px;margin:4px 0 16px;padding:14px;border-radius:16px;background:#f4f8fc}.wz-sum div{display:flex;gap:10px;font-size:15px;line-height:1.45}.wz-sum span{flex:none;width:118px;color:#5b6b7c}.wz-sum b{color:#10263a}.wz-hint{margin:14px 0 0;padding:14px;border-radius:16px;background:#fff8ec;border:1px solid #fde1b5;font-size:16px;line-height:1.5;color:#7a4b00}.wz-hint b{color:#10263a}' + '.sv{margin:0 0 6px;padding:14px;border-radius:16px;background:#f4f9fe;border:1px solid #d6e8f6}.sv-hd>b{display:block;font-size:18px;color:#10263a}.sv-cnt b{display:inline!important;font-size:inherit}.sv-hd small{display:block;margin-top:2px;font-size:14px;color:#5b6b7c;line-height:1.5}.sv-cnt{margin-top:8px;font-size:14.5px;color:#1f4d73}.sv-cnt .ok{color:#127a45}' +
    '.sv-q{margin:14px 0 0;padding:12px 0 0;border:0;box-shadow:0 -1px 0 #dfeaf3;min-width:0}.sv-q legend{float:left;width:100%;margin-bottom:10px}.sv .sv-q{border:none!important;border-inline:none!important}.sv-q .sv-ops{margin-top:0}.sv-q legend+*{clear:both}.sv-q legend{display:flex;align-items:center;flex-wrap:wrap;gap:6px;padding:0;font-size:17px;font-weight:800;color:#10263a}.sv-q legend i,.sv-memo i{display:inline-grid;place-items:center;width:24px;height:24px;border-radius:50%;background:#1784d1;color:#fff;font-style:normal;font-size:13px}.sv-q legend em,.sv-memo em{font-style:normal;font-size:12.5px;font-weight:600;color:#1784d1;background:#e3f1fb;border-radius:6px;padding:1px 6px}.sv em.o{color:#6b7b8b;background:#eef2f6}' +
    '.sv-q.bad{background:#fff4f4;border-radius:12px;padding:12px 8px 8px;box-shadow:0 0 0 2px #f3a5a5}.sv-q.bad legend{color:#c0392b}' +
    '.sv-ops{display:flex;flex-wrap:wrap;gap:8px;margin-top:10px}.sv-op{position:relative;margin:0!important;display:inline-flex!important;width:auto!important;padding:0!important}.sv-op input{position:absolute;opacity:0;width:1px;height:1px;pointer-events:none}.sv-op span{display:inline-block;min-height:44px;padding:11px 15px;border-radius:999px;border:1.5px solid #cfdce8;background:#fff;font-size:16px;font-weight:700;color:#2b3f52;line-height:1.2;cursor:pointer}.sv-op input:checked+span{background:#1784d1;border-color:#1784d1;color:#fff}.sv-op input:checked+span:before{content:"✓ "}.sv-op input:focus-visible+span{outline:2px solid #1784d1;outline-offset:2px}' +
    '.sv-ops.d{gap:5px}.sv-ops.d .sv-op span{width:40px;padding:11px 0;text-align:center}.sv-ops.d .sv-op input:checked+span:before{content:""}' +
    '.sv-memo{display:block;margin-top:14px;padding-top:12px;border-top:1px solid #dfeaf3}.sv-memo>span{display:flex;align-items:center;gap:6px;font-size:17px;font-weight:800;color:#10263a;margin-bottom:8px}.sv-memo input{width:100%;box-sizing:border-box}' +
    '.svp{margin-top:16px;padding:14px;border-radius:14px;border:1px solid rgba(148,163,184,.35)}.svp-h{display:flex;align-items:center;gap:10px;flex-wrap:wrap}.svp-h b{font-size:16px}.svp-h span{opacity:.7;font-size:13.5px;flex:1}.svp-g{display:grid;grid-template-columns:repeat(auto-fill,minmax(260px,1fr));gap:12px;margin-top:12px}.svp-q{padding:10px;border-radius:12px;background:rgba(148,163,184,.1)}.svp-t{font-weight:800;font-size:14px;margin-bottom:6px}.svp-t small{font-weight:500;opacity:.6}.svp-top{display:block;font-weight:600;font-size:12.5px;color:#22c55e;margin-top:2px}' +
    '.svp-r{display:grid;grid-template-columns:96px 1fr 82px;align-items:center;gap:6px;font-size:13px;margin-top:4px}.svp-r i{height:9px;border-radius:5px;background:rgba(148,163,184,.25);overflow:hidden}.svp-r i b{display:block;height:100%;background:#3b82f6;border-radius:5px}.svp-r.top i b{background:#22c55e}.svp-r.top span{font-weight:800}.svp-r em{font-style:normal;text-align:right;opacity:.8}.svp-m{margin-top:12px}.svp-m p{margin:4px 0;font-size:13.5px}.svp-m p span{display:inline-block;min-width:56px;font-weight:700;margin-right:8px}.sv-short{display:block;font-size:12px;opacity:.75;margin-top:2px;max-width:260px;white-space:normal}';
  var st = document.createElement('style'); st.textContent = css; (document.head || document.documentElement).appendChild(st);

  /* 한 화면에 질문 하나씩: 어르신도 헷갈리지 않게 */
  function pages() {
    return Q.map(function (q, i) {
      var cols = q.k === 'days' ? 'c4' : q.opts.length > 4 ? 'c2' : 'c1';
      return '<div class="wz-p" data-k="' + q.k + '" hidden><p class="wz-n">질문 ' + (i + 1) + ' / ' + (Q.length + 1) + '</p><h3 class="wz-q">' + esc(q.ask) + '</h3>' +
        '<p class="wz-s">' + (q.multi ? '<b>여러 개</b> 골라도 돼요' : q.req ? '<b>하나만</b> 골라 주세요' : '없으면 <b>건너뛰기</b>를 눌러 주세요') + '</p>' +
        '<div class="wz-ops ' + cols + '">' + q.opts.map(function (o) { return '<label class="wz-op"><input type="' + (q.multi ? 'checkbox' : 'radio') + '" name="sv_' + q.k + '" value="' + esc(o) + '"><span>' + esc(o) + '</span></label>'; }).join('') + '</div></div>';
    }).join('') +
      '<div class="wz-p" data-k="memo" hidden><p class="wz-n">질문 ' + (Q.length + 1) + ' / ' + (Q.length + 1) + '</p><h3 class="wz-q">하고 싶은 말이 있으면 적어 주세요</h3><p class="wz-s">없으면 <b>건너뛰기</b>를 눌러 주세요</p><input class="wz-memo" name="sv_memo" maxlength="100" placeholder="예: 허리가 약해서 천천히 배우고 싶어요"></div>';
  }
  function wizard(f, onClose) {
    var P = [].slice.call(f.querySelectorAll('.wz-p')), cur = 0;
    var prev = f.querySelector('#wzPrev'), next = f.querySelector('#wzNext'), go = f.querySelector('#aBtn'), bar = f.querySelector('#wzBar'), err = f.querySelector('#aErr');
    var qOf = function (pg) { var k = pg.dataset.k; return Q.filter(function (q) { return q.k === k; })[0]; };
    var answered = function (pg) { var q = qOf(pg); return !q || !q.req || f.querySelectorAll('input[name="sv_' + q.k + '"]:checked').length > 0; };
    var hasVal = function (pg) { var q = qOf(pg); if (q) return f.querySelectorAll('input[name="sv_' + q.k + '"]:checked').length > 0; var m = pg.querySelector('.wz-memo'); return !!(m && m.value.trim()); };
    function show(i) {
      cur = Math.max(0, Math.min(P.length - 1, i));
      P.forEach(function (pg, j) { pg.hidden = j !== cur; });
      var pg = P[cur], k = pg.dataset.k, q = qOf(pg), last = cur === P.length - 1;
      prev.textContent = cur === 0 ? '닫기' : '이전';
      next.hidden = last; go.hidden = !last;
      next.textContent = k === 'intro' ? '설문 시작하기' : (q && !q.req) || k === 'memo' ? (hasVal(pg) ? '다음' : '건너뛰기') : '다음';
      next.classList.toggle('wz-off', !answered(pg));
      var qs = P.filter(function (x) { return x.dataset.k !== 'intro' && x.dataset.k !== 'agree'; }), qi = qs.indexOf(pg);
      bar.style.width = (k === 'intro' ? 0 : k === 'agree' ? 100 : Math.round((qi + 1) / (qs.length + 1) * 100)) + '%';
      if (err) err.textContent = '';
      if (k === 'agree') summary();
      var sh = f.closest('#sheet') || f.parentElement; if (sh) sh.scrollTop = 0;
    }
    function summary() {
      var box = f.querySelector('#wzSum'); if (!box) return; var o = read(f);
      box.innerHTML = Q.filter(function (q) { return arr(o[q.k]).length; }).map(function (q) { return '<div><span>' + esc(q.t) + '</span><b>' + esc(arr(o[q.k]).join(', ')) + '</b></div>'; }).join('') + (o.memo ? '<div><span>하고 싶은 말</span><b>' + esc(o.memo) + '</b></div>' : '');
    }
    next.addEventListener('click', function () {
      if (!answered(P[cur])) { if (err) err.textContent = '하나 이상 골라 주세요'; P[cur].classList.add('shake'); setTimeout(function () { P[cur].classList.remove('shake'); }, 500); return; }
      show(cur + 1);
    });
    prev.addEventListener('click', function () { if (cur === 0) { onClose && onClose(); return; } show(cur - 1); });
    f.addEventListener('change', function (ev) {
      var pg = P[cur], q = qOf(pg);
      next.classList.toggle('wz-off', !answered(pg));
      if (q && !q.req || pg.dataset.k === 'memo') next.textContent = hasVal(pg) ? '다음' : '건너뛰기';
      if (err && answered(pg)) err.textContent = '';
      /* 하나만 고르는 질문은 누르면 잠깐 보여 주고 다음으로 */
      if (q && !q.multi && ev.target && ev.target.type === 'radio') setTimeout(function () { if (P[cur] === pg) show(cur + 1); }, 350);
    });
    f.addEventListener('input', function (ev) { if (ev.target.classList.contains('wz-memo')) next.textContent = ev.target.value.trim() ? '다음' : '건너뛰기'; });
    f.addEventListener('keydown', function (ev) { if (ev.key === 'Enter' && ev.target.tagName === 'INPUT' && cur < P.length - 1) { ev.preventDefault(); next.click(); } });
    show(0);
    return { show: show, page: function (k) { var i = P.findIndex(function (x) { return x.dataset.k === k; }); if (i >= 0) show(i); } };
  }
  function memberBox(u) {
    var s = u && u.fitSurvey; if (!s) return '';
    return '<div class="svm"><b>🏃 운동 설문 (' + esc(String(s.at || '').slice(0, 10)) + ')</b>' + Q.filter(function (q) { return arr(s[q.k]).length; }).map(function (q) { return '<div><span>' + esc(q.t) + '</span><em>' + esc(arr(s[q.k]).join(', ')) + '</em></div>'; }).join('') + (s.memo ? '<div><span>하고 싶은 말</span><em>' + esc(s.memo) + '</em></div>' : '') + '</div>';
  }
  if (window.MutationObserver) new MutationObserver(function () {
    var f = document.getElementById('usF'); if (!f || f.querySelector('.svm') || !window.byId) return;
    var id = f.querySelector('input[name=id]'); var u = id && id.value && byId('users', id.value); if (!u || !u.fitSurvey) return;
    var d = document.createElement('div'); d.innerHTML = memberBox(u); f.insertBefore(d.firstChild, f.firstChild);
  }).observe(document.documentElement, { childList: true, subtree: true });
  window.AHSurvey = { Q: Q, memberBox: memberBox, form: form, pages: pages, wizard: wizard, read: read, bind: bind, check: check, short: short, panel: panel, csv: csv };
})();
