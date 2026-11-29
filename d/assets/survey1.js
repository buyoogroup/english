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
    var m = f.querySelector('[name=sv_memo]'); if (m && m.value.trim()) o.memo = m.value.trim().slice(0, 100);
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

  var css = '.fb-n{margin:0 0 6px;font-size:14px;font-weight:800;color:#1784d1}.fb-ops{display:grid;gap:8px;margin-top:14px}.fb-ops.c2{grid-template-columns:1fr 1fr}.fb-ops.face{grid-template-columns:1fr}.fb-o{min-height:54px;padding:10px 12px;border-radius:14px;border:2px solid #d3dfeb;background:#fff;font:inherit;font-size:17px;font-weight:700;color:#22364a;cursor:pointer;line-height:1.3}.fb-o:active{transform:scale(.98);border-color:#1784d1;background:#eaf4fc}.fbq{padding:10px 12px;border-radius:12px;background:rgba(148,163,184,.1)}.fbq.warn{box-shadow:inset 3px 0 0 #ef4444}.fbq .fbp-t{margin:0 0 6px}.fbq .fbp-t small{font-weight:500;opacity:.7}.fbq .svp-r{grid-template-columns:150px 1fr 48px}.fbp-g{grid-template-columns:repeat(auto-fill,minmax(320px,1fr))!important}' + ".fb{margin:16px 0 0;padding:18px 16px;border-radius:20px;background:#fff;border:2px solid #cfe3f3;box-shadow:0 8px 22px rgba(23,132,209,.10);text-align:center}.fb.done{border-color:#bbe5cc;background:#f2fbf5}.fb-h{display:block;font-size:20px;color:#10263a}.fb-s{display:block;margin-top:4px;font-size:14.5px;color:#5b6b7c;line-height:1.5}.fb-faces{display:grid;grid-template-columns:repeat(5,1fr);gap:6px;margin-top:14px}.fb-f{display:grid;justify-items:center;gap:4px;padding:10px 2px;border-radius:14px;border:2px solid #e2ebf3;background:#f8fbfe;cursor:pointer;font:inherit}.fb-f i{font-style:normal;font-size:32px;line-height:1}.fb-f span{font-size:12.5px;font-weight:700;color:#33475b;word-break:keep-all}.fb-f:active{transform:scale(.96);border-color:#1784d1}.fb-tags{display:flex;flex-wrap:wrap;justify-content:center;gap:8px;margin-top:14px}.fb-t{min-height:44px;padding:10px 15px;border-radius:999px;border:2px solid #d3dfeb;background:#fff;font:inherit;font-size:16px;font-weight:700;color:#22364a;cursor:pointer}.fb-t.on{background:#1784d1;border-color:#1784d1;color:#fff}.fb-t.on:before{content:'✓ '}.fb-memo{display:block;width:100%;box-sizing:border-box;margin-top:12px;min-height:50px;padding:12px 14px;border-radius:14px;border:2px solid #d3dfeb;font:inherit;font-size:16px}.fb-btns{display:grid;grid-template-columns:1fr 1.4fr;gap:8px;margin-top:12px}.fb-btns button{min-height:52px;border-radius:14px;font:inherit;font-size:17px;font-weight:800;cursor:pointer;border:0}.fb-skip{background:#eef3f8;color:#33475b}.fb-send{background:#1784d1;color:#fff}.fbp{margin:0 0 14px;padding:16px}.fbp-h{display:flex;align-items:center;gap:10px;flex-wrap:wrap}.fbp-h b{font-size:17px}.fbp-h>span{flex:1;opacity:.7;font-size:13.5px}.fbp-seg{display:flex;gap:4px}.fbp-seg button{padding:6px 12px;border-radius:999px;border:1px solid rgba(148,163,184,.4);background:none;color:inherit;font:inherit;font-size:13px;cursor:pointer}.fbp-seg button.on{background:#3b82f6;border-color:#3b82f6;color:#fff}.fbp-tiles{display:grid;grid-template-columns:repeat(4,1fr);gap:10px;margin-top:12px}.fbp-tiles div{padding:12px;border-radius:12px;background:rgba(148,163,184,.12)}.fbp-tiles small{display:block;opacity:.7;font-size:12.5px}.fbp-tiles b{font-size:22px}.fbp-tiles em{font-style:normal;font-size:13px;opacity:.6}.fbp-tiles .g b{color:#22c55e}.fbp-tiles .r b{color:#ef4444}.fbp-g{display:grid;grid-template-columns:1fr 1fr;gap:14px;margin-top:12px}.fbp-t{margin:12px 0 6px;font-weight:800;font-size:14px}.fbp-list{display:grid;gap:6px}.fbp-list>div{display:flex;gap:10px;padding:10px 12px;border-radius:12px;background:rgba(148,163,184,.1)}.fbp-list>div.bad{background:rgba(239,68,68,.12)}.fbp-list .f{font-size:24px}.fbp-list .w{display:grid;gap:2px}.fbp-list small{opacity:.7}.fbp-list em{font-style:normal}@media(max-width:700px){.fbp-tiles{grid-template-columns:1fr 1fr}.fbp-g{grid-template-columns:1fr}}" + '.wz-foot.m{margin:18px 0 0;bottom:0;padding:12px 0 calc(12px + env(safe-area-inset-bottom))}.wz-m .wz-p{min-height:300px}.sv-prompt{display:flex;align-items:center;gap:12px;width:100%;margin:14px 0 0;padding:16px;border-radius:18px;border:2px solid #fbbf24;background:#fffbeb;text-align:left;cursor:pointer;font:inherit;color:#10263a}.sv-prompt.on{background:#fff3c4;box-shadow:0 0 0 4px rgba(251,191,36,.25);animation:spIn .4s ease-out}@keyframes spIn{from{transform:scale(.97)}to{transform:none}}.sp-ic{flex:none;font-size:30px}.sp-t{flex:1;min-width:0;display:grid;gap:2px}.sp-t b{font-size:18px}.sp-t small{font-size:14.5px;color:#7a4b00}.sp-go{flex:none;padding:11px 16px;border-radius:999px;background:#f59e0b;color:#fff;font-weight:800;font-size:16px}' + '.svm{display:grid;gap:3px;padding:12px;border-radius:12px;background:rgba(34,197,94,.1);margin-bottom:8px;font-size:13.5px}.svm b{font-size:14.5px;margin-bottom:4px}.svm div{display:flex;gap:10px}.svm span{flex:none;width:118px;opacity:.7}.svm em{font-style:normal;font-weight:600}' + '.wz-p{animation:wzIn .22s ease-out}@keyframes wzIn{from{opacity:0;transform:translateX(16px)}to{opacity:1;transform:none}}.wz-p.shake{animation:wzSh .4s}@keyframes wzSh{0%,100%{transform:none}25%{transform:translateX(-6px)}75%{transform:translateX(6px)}}.sheet .wz-n,.wz-n{margin:4px 0 6px;font-size:15px;font-weight:800;color:#1784d1}.sheet .wz-q,.wz-q{margin:0 0 6px;font-size:24px;line-height:1.35;letter-spacing:-.3px;color:#10263a}.wz-s{margin:0 0 18px;font-size:16px;color:#5b6b7c}.wz-s b{color:#10263a}.wz-ops{display:grid;gap:10px}.wz-ops.c2{grid-template-columns:1fr 1fr}.wz-ops.c4{grid-template-columns:repeat(4,1fr)}.wz-op{position:relative;margin:0!important;display:block!important;padding:0!important}.wz-op input{position:absolute;opacity:0;width:1px;height:1px;pointer-events:none}.wz-op span{display:flex;align-items:center;justify-content:center;min-height:58px;padding:10px 12px;border-radius:16px;border:2px solid #d3dfeb;background:#fff;font-size:18px;font-weight:700;color:#22364a;text-align:center;line-height:1.3;cursor:pointer}.wz-op input:checked+span{background:#1784d1;border-color:#1784d1;color:#fff;box-shadow:0 6px 16px rgba(23,132,209,.25)}.wz-op input:checked+span:before{content:"✓";margin-right:6px}.wz-ops.c4 .wz-op input:checked+span:before{content:""}.wz-op input:focus-visible+span{outline:3px solid #9cc9ea;outline-offset:2px}.wz-memo{width:100%;box-sizing:border-box;font-family:inherit;resize:none;min-height:58px;padding:14px 16px!important;font-size:18px!important;border:2px solid #d3dfeb!important;border-radius:16px!important;background:#fff;outline:none}.wz-memo:focus{border-color:#1784d1!important}.wz-bar{height:6px;border-radius:6px;background:#e6edf4;overflow:hidden;margin:0 0 10px}.wz-bar i{display:block;height:100%;width:0;background:#1784d1;border-radius:6px;transition:width .25s}.wz-foot{position:sticky;bottom:calc(-20px - env(safe-area-inset-bottom));margin:22px -20px calc(-20px - env(safe-area-inset-bottom));padding:12px 20px calc(14px + env(safe-area-inset-bottom));background:var(--surface,#fff);border-top:1px solid #e2e8f0;z-index:3}.wz-foot .err{margin:0 0 8px;min-height:0;text-align:center;font-size:15.5px;font-weight:700}.wz-foot .err:empty{display:none}.wz-foot .btns{margin-top:0}.wz-foot .btn{min-height:56px;font-size:18px}.wz-foot .btn.wz-off{opacity:.45}.wz-sum{display:grid;gap:8px;margin:4px 0 16px;padding:14px;border-radius:16px;background:#f4f8fc}.wz-sum div{display:flex;gap:10px;font-size:15px;line-height:1.45}.wz-sum span{flex:none;width:118px;color:#5b6b7c}.wz-sum b{color:#10263a}.wz-hint{margin:14px 0 0;padding:14px;border-radius:16px;background:#fff8ec;border:1px solid #fde1b5;font-size:16px;line-height:1.5;color:#7a4b00}.wz-hint b{color:#10263a}' + '.sv{margin:0 0 6px;padding:14px;border-radius:16px;background:#f4f9fe;border:1px solid #d6e8f6}.sv-hd>b{display:block;font-size:18px;color:#10263a}.sv-cnt b{display:inline!important;font-size:inherit}.sv-hd small{display:block;margin-top:2px;font-size:14px;color:#5b6b7c;line-height:1.5}.sv-cnt{margin-top:8px;font-size:14.5px;color:#1f4d73}.sv-cnt .ok{color:#127a45}' +
    '.sv-q{margin:14px 0 0;padding:12px 0 0;border:0;box-shadow:0 -1px 0 #dfeaf3;min-width:0}.sv-q legend{float:left;width:100%;margin-bottom:10px}.sv .sv-q{border:none!important;border-inline:none!important}.sv-q .sv-ops{margin-top:0}.sv-q legend+*{clear:both}.sv-q legend{display:flex;align-items:center;flex-wrap:wrap;gap:6px;padding:0;font-size:17px;font-weight:800;color:#10263a}.sv-q legend i,.sv-memo i{display:inline-grid;place-items:center;width:24px;height:24px;border-radius:50%;background:#1784d1;color:#fff;font-style:normal;font-size:13px}.sv-q legend em,.sv-memo em{font-style:normal;font-size:12.5px;font-weight:600;color:#1784d1;background:#e3f1fb;border-radius:6px;padding:1px 6px}.sv em.o{color:#6b7b8b;background:#eef2f6}' +
    '.sv-q.bad{background:#fff4f4;border-radius:12px;padding:12px 8px 8px;box-shadow:0 0 0 2px #f3a5a5}.sv-q.bad legend{color:#c0392b}' +
    '.sv-ops{display:flex;flex-wrap:wrap;gap:8px;margin-top:10px}.sv-op{position:relative;margin:0!important;display:inline-flex!important;width:auto!important;padding:0!important}.sv-op input{position:absolute;opacity:0;width:1px;height:1px;pointer-events:none}.sv-op span{display:inline-block;min-height:44px;padding:11px 15px;border-radius:999px;border:1.5px solid #cfdce8;background:#fff;font-size:16px;font-weight:700;color:#2b3f52;line-height:1.2;cursor:pointer}.sv-op input:checked+span{background:#1784d1;border-color:#1784d1;color:#fff}.sv-op input:checked+span:before{content:"✓ "}.sv-op input:focus-visible+span{outline:2px solid #1784d1;outline-offset:2px}' +
    '.sv-ops.d{gap:5px}.sv-ops.d .sv-op span{width:40px;padding:11px 0;text-align:center}.sv-ops.d .sv-op input:checked+span:before{content:""}' +
    '.sv-memo{display:block;margin-top:14px;padding-top:12px;border-top:1px solid #dfeaf3}.sv-memo>span{display:flex;align-items:center;gap:6px;font-size:17px;font-weight:800;color:#10263a;margin-bottom:8px}.sv-memo input{width:100%;box-sizing:border-box}' +
    '.svp{margin-top:16px;padding:14px;border-radius:14px;border:1px solid rgba(148,163,184,.35)}.svp-h{display:flex;align-items:center;gap:10px;flex-wrap:wrap}.svp-h b{font-size:16px}.svp-h span{opacity:.7;font-size:13.5px;flex:1}.svp-g{display:grid;grid-template-columns:repeat(auto-fill,minmax(260px,1fr));gap:12px;margin-top:12px}.svp-q{padding:10px;border-radius:12px;background:rgba(148,163,184,.1)}.svp-t{font-weight:800;font-size:14px;margin-bottom:6px}.svp-t small{font-weight:500;opacity:.6}.svp-top{display:block;font-weight:600;font-size:12.5px;color:#22c55e;margin-top:2px}' +
    '.svp-r{display:grid;grid-template-columns:96px 1fr 82px;align-items:center;gap:6px;font-size:13px;margin-top:4px}.svp-r i{height:9px;border-radius:5px;background:rgba(148,163,184,.25);overflow:hidden}.svp-r i b{display:block;height:100%;background:#3b82f6;border-radius:5px}.svp-r.top i b{background:#22c55e}.svp-r.top span{font-weight:800}.svp-r em{font-style:normal;text-align:right;opacity:.8}.svp-m{margin-top:12px}.svp-m p{margin:4px 0;font-size:13.5px}.svp-m p span{display:inline-block;min-width:56px;font-weight:700;margin-right:8px}.sv-short{display:block;font-size:12px;opacity:.75;margin-top:2px;max-width:260px;white-space:normal}';
  var st = document.createElement('style'); st.textContent = css; (document.head || document.documentElement).appendChild(st);

  /* 한 화면에 질문 하나씩: 어르신도 헷갈리지 않게 (신청 설문과 아파트 설문이 같이 써요)
     질문 모양: { k, ask, multi, req, opts:[글 또는 {v,l}], type:'TEXT'|'RATING'|'' } */
  function qPages(L, pre) {
    return L.map(function (q, i) {
      var head = '<p class="wz-n">질문 ' + (i + 1) + ' / ' + L.length + '</p><h3 class="wz-q">' + esc(q.ask) + '</h3>';
      if (q.type === 'TEXT') return '<div class="wz-p" data-k="' + esc(q.k) + '" hidden>' + head + '<p class="wz-s">' + (q.req ? '짧게 적어 주세요' : '없으면 <b>건너뛰기</b>를 눌러 주세요') + '</p><textarea class="wz-memo" name="' + pre + esc(q.k) + '" rows="3" maxlength="300" placeholder="' + esc(q.ph || '예: 저녁 수업이 더 있으면 좋겠어요') + '"></textarea></div>';
      var opts = q.opts || [], cols = q.cols || (opts.length > 4 ? 'c2' : 'c1');
      return '<div class="wz-p" data-k="' + esc(q.k) + '" hidden>' + head +
        '<p class="wz-s">' + (q.multi ? '<b>여러 개</b> 골라도 돼요' : q.req ? '<b>하나만</b> 골라 주세요' : '없으면 <b>건너뛰기</b>를 눌러 주세요') + '</p>' +
        '<div class="wz-ops ' + cols + '">' + opts.map(function (o) { var v = typeof o === 'object' ? o.v : o, l = typeof o === 'object' ? o.l : o; return '<label class="wz-op"><input type="' + (q.multi ? 'checkbox' : 'radio') + '" name="' + pre + esc(q.k) + '" value="' + esc(v) + '"><span>' + esc(l) + '</span></label>'; }).join('') + '</div></div>';
    }).join('');
  }
  var PQ = function () { return Q.map(function (q) { return { k: q.k, t: q.t, ask: q.ask, multi: q.multi, req: q.req, opts: q.opts, cols: q.k === 'days' ? 'c4' : null }; }).concat([{ k: 'memo', t: '하고 싶은 말', ask: '하고 싶은 말이 있으면 적어 주세요', type: 'TEXT', ph: '예: 허리가 약해서 천천히 배우고 싶어요' }]); };
  function pages() { return qPages(PQ(), 'sv_'); }
  function wizard(f, onClose, opt) {
    opt = opt || {};
    var L = opt.Q || PQ(), pre = opt.pre || 'sv_';
    var P = [].slice.call(f.querySelectorAll('.wz-p')), cur = 0;
    var prev = f.querySelector('#wzPrev'), next = f.querySelector('#wzNext'), go = f.querySelector('#aBtn'), bar = f.querySelector('#wzBar'), err = f.querySelector('#aErr');
    var qOf = function (pg) { var k = pg.dataset.k; return L.filter(function (q) { return String(q.k) === k; })[0]; };
    var els = function (q) { return [].slice.call(f.querySelectorAll('[name="' + pre + q.k + '"]')); };
    var hasVal = function (pg) { var q = qOf(pg); if (!q) return false; return els(q).some(function (x) { return x.type === 'checkbox' || x.type === 'radio' ? x.checked : !!x.value.trim(); }); };
    var answered = function (pg) { var q = qOf(pg); return !q || !q.req || hasVal(pg); };
    function label(pg) { var q = qOf(pg); if (!q) return '다음'; if (!q.req) return hasVal(pg) ? '다음' : '건너뛰기'; return hasVal(pg) ? '다음' : (q.multi ? '골라 주세요' : '눌러서 골라 주세요'); }
    function show(i) {
      cur = Math.max(0, Math.min(P.length - 1, i));
      P.forEach(function (pg, j) { pg.hidden = j !== cur; });
      var pg = P[cur], k = pg.dataset.k, last = cur === P.length - 1;
      prev.textContent = cur === 0 ? '닫기' : '이전';
      next.hidden = last; go.hidden = !last;
      next.textContent = k === 'intro' ? (opt.startLabel || '설문 시작하기') : label(pg);
      next.classList.toggle('wz-off', !answered(pg));
      var qs = P.filter(function (x) { return x.dataset.k !== 'intro' && x.dataset.k !== 'agree'; }), qi = qs.indexOf(pg);
      bar.style.width = (k === 'intro' ? 0 : k === 'agree' ? 100 : Math.round((qi + 1) / (qs.length + 1) * 100)) + '%';
      if (err) err.textContent = '';
      if (k === 'agree') summary();
      var sh = f.closest('#sheet') || f.closest('.modal-body') || f.parentElement; if (sh) sh.scrollTop = 0;
    }
    function summary() {
      var box = f.querySelector('#wzSum'); if (!box) return;
      box.innerHTML = L.map(function (q) {
        var v = els(q).filter(function (x) { return x.type === 'checkbox' || x.type === 'radio' ? x.checked : x.value.trim(); }).map(function (x) {
          if (x.type !== 'checkbox' && x.type !== 'radio') return x.value.trim();
          var lb = x.parentNode.querySelector('span'); return lb ? lb.textContent : x.value;
        });
        return v.length ? '<div><span>' + esc(q.t || q.ask) + '</span><b>' + esc(v.join(', ')) + '</b></div>' : '';
      }).join('');
    }
    next.addEventListener('click', function () {
      if (!answered(P[cur])) { if (err) err.textContent = '하나 이상 골라 주세요'; P[cur].classList.add('shake'); setTimeout(function () { P[cur].classList.remove('shake'); }, 500); return; }
      show(cur + 1);
    });
    prev.addEventListener('click', function () { if (cur === 0) { onClose && onClose(); return; } show(cur - 1); });
    f.addEventListener('change', function (ev) {
      var pg = P[cur], q = qOf(pg);
      next.classList.toggle('wz-off', !answered(pg));
      if (q) next.textContent = label(pg);
      if (err && answered(pg)) err.textContent = '';
      /* 하나만 고르는 질문은 누르면 잠깐 보여 주고 다음으로 */
      if (q && !q.multi && ev.target && ev.target.type === 'radio') setTimeout(function () { if (P[cur] === pg) show(cur + 1); }, 350);
    });
    f.addEventListener('input', function () { var pg = P[cur]; if (qOf(pg)) { next.textContent = label(pg); next.classList.toggle('wz-off', !answered(pg)); } });
    f.addEventListener('keydown', function (ev) { if (ev.key === 'Enter' && ev.target.tagName === 'INPUT' && cur < P.length - 1) { ev.preventDefault(); next.click(); } });
    show(0);
    return { show: show };
  }

  /* ===== 아파트 설문(설문 관리에서 만든 설문)도 한 화면에 질문 하나씩 ===== */
  var KST = function () { return new Date(Date.now() + 324e5).toISOString().slice(0, 16); };
  function live2(s) { var t = KST(); return s.active !== false && (!s.startAt || t >= s.startAt.slice(0, 16)) && (!s.endAt || t <= s.endAt.slice(0, 16)); }
  function done2(s, u) { return ((window.db && db().surveyAnswers) || []).some(function (a) { return a.surveyId === s.id && a.userId === u.id; }); }
  function typeOf(q) { return q.type === 'MULTIPLE_CHOICE' || (q.multi && q.type !== 'TEXT' && q.type !== 'RATING') ? 'MULTI' : q.type === 'TEXT' ? 'TEXT' : q.type === 'RATING' ? 'RATING' : (q.options || []).length ? 'SINGLE' : 'TEXT'; }
  var RATE = [{ v: '5', l: '★★★★★ 아주 좋아요' }, { v: '4', l: '★★★★ 좋아요' }, { v: '3', l: '★★★ 보통이에요' }, { v: '2', l: '★★ 아쉬워요' }, { v: '1', l: '★ 많이 아쉬워요' }];
  function aptQ(s) {
    return (s.questions || []).map(function (q) {
      var ty = typeOf(q), o = q.options || [];
      return { k: q.id, t: q.text, ask: q.text, req: !!q.required, multi: ty === 'MULTI', type: ty === 'TEXT' ? 'TEXT' : '', opts: ty === 'RATING' ? RATE : o, cols: ty === 'RATING' ? 'c1' : o.length === 7 && o.every(function (x) { return String(x).length <= 2; }) ? 'c4' : null };
    });
  }
  function openApt(s) {
    var L = aptQ(s);
    openModal(s.title, '<form id="svA" class="form wz wz-m"><input type="hidden" name="_sid" value="' + esc(s.id) + '"><div class="wz-bar"><i id="wzBar"></i></div>' +
      '<div class="wz-p" data-k="intro"><p class="wz-n">설문</p><h3 class="wz-q">' + esc(s.title) + '</h3>' + (s.desc ? '<p class="wz-s" style="white-space:pre-wrap">' + esc(s.desc) + '</p>' : '') +
      '<p class="wz-hint">질문 <b>' + L.length + '개</b>예요. 한 화면에 하나씩 나오고, <b>눌러서 고르기</b>만 하면 돼요.' + (s.anonymous ? '<br>익명 설문이라 누가 답했는지는 알 수 없어요.' : '') + '</p></div>' +
      qPages(L, 'q_') +
      '<div class="wz-p" data-k="agree" hidden><p class="wz-n">마지막이에요</p><h3 class="wz-q">고른 내용을 확인하고<br>제출하기를 눌러 주세요</h3><div class="wz-sum" id="wzSum"></div></div>' +
      '<div class="wz-foot m"><div class="err" id="aErr"></div><div class="btns"><button type="button" class="btn ghost" id="wzPrev">닫기</button><button type="button" class="btn primary" id="wzNext">다음</button><button class="btn primary" type="submit" id="aBtn" hidden>제출하기</button></div></div></form>', { sheet: true });
    var f = document.getElementById('svA'); if (!f) return;
    wizard(f, function () { closeModal(); }, { Q: L, pre: 'q_' });
    f.addEventListener('submit', function (ev) {
      ev.preventDefault(); ev.stopPropagation();
      var d = Object.fromEntries(new FormData(f));
      var u = App.me && byId('users', App.me.id);
      var had = (db().surveyAnswers || []).length;
      App.FORM.saveSurvey(d, f);
      if ((db().surveyAnswers || []).length > had) setTimeout(thanks, 350);
      /* GX 선호도 조사는 회원 정보에도 정리해 둬요 */
      if (s.kind === 'gx' && u && done2(s, u)) {
        var a = ((db().surveyAnswers || []).filter(function (x) { return x.surveyId === s.id && x.userId === u.id; })[0] || {}).answers || {};
        var fs = { at: new Date().toISOString(), from: 'gx', survey: s.id, apt: s.aptId };
        ['sports', 'days', 'times', 'gender', 'age', 'job'].forEach(function (k) { if (a[k] != null && a[k] !== '') fs[k] = a[k]; });
        if (a.want) fs.memo = a.want; if (a.sat) fs.sat = a.sat;
        u.fitSurvey = Object.assign({}, u.fitSurvey || {}, fs); try { save(); } catch (x) {}
      }
    }, true);
  }
  function hook() {
    if (!window.App || !App.ACT || App.ACT._svw) return;
    var orig = App.ACT.openSurvey;
    App.ACT.openSurvey = function (el) {
      var s = window.byId && byId('surveys', el.dataset.id), u = App.me;
      if (s && u && live2(s) && !done2(s, u) && (s.questions || []).length) return openApt(s);
      return orig && orig(el);
    };
    App.ACT._svw = 1;
    /* 관리자: GX 선호도 조사 바로 만들기 */
    App.ACT.svGx = function () {
    if (App.FORM && App.FORM.svSave && !App.FORM.svSave._w) {
        var sv = App.FORM.svSave;
        App.FORM.svSave = function (t) {
          var k = App._svKind; App._svKind = null;
          var before = (db().surveys || []).map(function (x) { return x.id; });
          var r = sv.apply(this, arguments);
          if (k && !t.id) { (db().surveys || []).filter(function (x) { return before.indexOf(x.id) < 0; }).forEach(function (x) { x.kind = k; }); try { save(); } catch (x) {} }
          return r;
        };
        App.FORM.svSave._w = 1;
      }
      App._svKind = 'gx';
      App.ACT.svEdit({ dataset: {} });
      var F = document.getElementById('svF'); if (!F) return;
      var end = new Date(Date.now() + 324e5 + 14 * 864e5).toISOString().slice(0, 10) + 'T23:59';
      F.elements.title.value = 'GX 선호도 조사 (다음 달 수업 정하기)';
      F.elements.desc.value = '다음 달 GX 수업 종목과 시간표를 정하는 데 써요. 1분이면 끝나요.';
      F.elements.endAt.value = end; F.elements.anonymous.checked = false;
      var T = [
        ['sat', '이번 GX 수업은 어떠셨어요?', 'RATING', [], 1],
        ['sports', '다음에 듣고 싶은 GX 수업을 골라 주세요', 'MULTIPLE_CHOICE', ['요가', '필라테스', '줌바·댄스', '에어로빅·스텝', '스피닝', '스트레칭·체형교정', '근력 운동', '기타'], 1],
        ['days', '수업 듣기 좋은 요일을 골라 주세요', 'MULTIPLE_CHOICE', ['월', '화', '수', '목', '금', '토', '일'], 1],
        ['times', '수업 듣기 좋은 시간을 골라 주세요', 'MULTIPLE_CHOICE', ['새벽 (6~9시)', '오전 (9~12시)', '점심 (12~14시)', '오후 (14~18시)', '저녁 (18~21시)', '밤 (21시 이후)'], 1],
        ['gender', '응답하시는 분의 성별을 골라 주세요', 'SINGLE_CHOICE', ['여성', '남성'], 1],
        ['age', '응답하시는 분의 연령대를 골라 주세요', 'SINGLE_CHOICE', ['10대', '20대', '30대', '40대', '50대', '60대', '70대 이상'], 1],
        ['job', '하시는 일을 골라 주세요', 'SINGLE_CHOICE', ['사무직', '현장·기술직', '서비스·판매직', '자영업', '전문직', '주부', '학생', '은퇴·기타'], 1],
        ['want', '바라는 점이나 하고 싶은 말이 있으면 적어 주세요', 'TEXT', [], 0]
      ];
      for (var i = 1; i < T.length; i++) App.ACT.svQAdd();
      [].slice.call(F.querySelectorAll('#svQs [data-q]')).forEach(function (b, i) {
        var t = T[i]; if (!t) return;
        b.querySelector('[data-f=id]').value = t[0]; b.querySelector('[data-f=text]').value = t[1];
        b.querySelector('[data-f=type]').value = t[2]; b.querySelector('[data-f=options]').value = t[3].join('\n'); b.querySelector('[data-f=required]').checked = !!t[4];
      });
      var h = document.querySelector('#modal h2, #modal .modal-title'); if (h) h.textContent = 'GX 선호도 조사 만들기';
      F.insertAdjacentHTML('afterbegin', '<p class="fine" style="margin:0 0 8px">GX가 끝나기 1~2주 전에 열어 두세요. 입주민이 <b>입장 QR</b>을 열거나 찍을 때 참여 안내가 크게 나오고, 답은 회원 정보에도 정리돼요. 기간과 문항은 고쳐도 돼요.</p>');
    };
    /* 설문 관리 화면에 버튼 붙이기 */
    new MutationObserver(function () {
      var b = document.querySelector('[data-act="svEdit"]:not([data-id])');
      if (b && !document.querySelector('[data-act="svGx"]') && b.closest('.toolbar')) b.insertAdjacentHTML('beforebegin', '<button class="btn sm outline" data-act="svGx">🏃 GX 선호도 조사 만들기</button>');
    }).observe(document.body, { childList: true, subtree: true });
  }
  /* 입장 QR 화면: 진행 중인 설문 참여 안내 */
  /* ===== 출입할 때마다 '오늘의 질문' 하나: 매번 다른 주제로 가볍게 한 번 누르기 ===== */
  var FQ = [
    { k: 'overall', q: '오늘 운동 공간은 어떠셨어요?', face: 1, o: [['😄 아주 좋아요'], ['🙂 좋아요'], ['😐 보통이에요'], ['🙁 아쉬워요', 1], ['😣 불편해요', 1]] },
    { k: 'clean', q: '오늘 운동 공간은 깨끗했나요?', o: [['✨ 깨끗해요'], ['🙂 보통이에요'], ['🧹 청소가 필요해요', 1]] },
    { k: 'gear', q: '운동기구 상태는 어땠나요?', o: [['👍 좋아요'], ['🙂 보통이에요'], ['🔧 고장·불편한 기구가 있어요', 1]] },
    { k: 'temp', q: '실내 온도는 어땠나요?', o: [['😊 딱 좋아요'], ['🥵 더워요', 1], ['🥶 추워요', 1]] },
    { k: 'crowd', q: '오늘 붐비는 정도는 어땠나요?', o: [['🙂 여유로워요'], ['👌 적당해요'], ['😵 붐벼요', 1]] },
    { k: 'staff', q: '직원·강사님 응대는 어땠나요?', o: [['😊 친절해요'], ['🙂 보통이에요'], ['🙁 아쉬워요', 1]] },
    { k: 'shower', q: '샤워실·탈의실은 어땠나요?', o: [['👍 좋아요'], ['🙂 보통이에요'], ['🛠 개선이 필요해요', 1], ['➖ 이용 안 해요']] },
    { k: 'noise', q: '음악·소리 크기는 어땠나요?', o: [['👌 딱 좋아요'], ['🔊 조금 커요', 1], ['🔈 조금 작아요', 1]] },
    { k: 'hours', q: '운영 시간은 어떠세요?', o: [['👌 지금이 좋아요'], ['🌅 더 일찍 열면 좋겠어요', 1], ['🌙 더 늦게까지 하면 좋겠어요', 1]] },
    { k: 'when', q: '주로 언제 운동하세요?', o: [['🌅 새벽 (6~9시)'], ['☀️ 오전 (9~12시)'], ['🍱 점심 (12~14시)'], ['🌤 오후 (14~18시)'], ['🌆 저녁 (18~21시)'], ['🌙 밤 (21시 이후)']] },
    { k: 'want', q: '새로 생기면 좋을 수업은요?', o: [['🧘 요가'], ['🤸 필라테스'], ['💃 줌바·댄스'], ['🚴 스피닝'], ['🙆 스트레칭'], ['🏋️ 근력 운동'], ['👵 어르신 운동'], ['🧒 어린이 체육']] }
  ];
  var FBQ = {}; FQ.forEach(function (x) { FBQ[x.k] = x; });
  var FB = { entry: '', stage: '', q: '', memo: '' };
  var today = function () { return KST().slice(0, 10); };
  function adSlot(place) { return window.Ad && Ad.slot ? Ad.slot(place) : '<section class="ad-slot wait" data-place="' + place + '"><iframe src="/ad.html" title="쿠팡 추천 상품" scrolling="no" referrerpolicy="no-referrer-when-downgrade"></iframe><small>이 영역은 쿠팡 파트너스 활동의 일환으로, 이에 따른 일정액의 수수료를 제공받습니다.</small></section>'; }
  function myFb(u) { return ((window.db && db().surveyAnswers) || []).filter(function (a) { return a.surveyId === '_entry' && a.userId === u.id; }); }
  /* 덜 물어본 주제부터: 매번 다른 질문, 전체 만족도는 세 번에 한 번꼴 */
  function pickQ(u) {
    var mine = myFb(u), cnt = {}; mine.forEach(function (a) { var k = a.answers && (a.answers.q || (a.answers.rate ? 'overall' : '')); if (k) cnt[k] = (cnt[k] || 0) + 1; });
    var last = mine.sort(function (a, b) { return String(b.createdAt).localeCompare(String(a.createdAt)); })[0], lastK = last && last.answers && (last.answers.q || 'overall');
    var n = mine.length;
    if (n % 3 === 0 && lastK !== 'overall') return FBQ.overall;
    var L = FQ.filter(function (x) { return x.k !== 'overall' && x.k !== lastK; }).sort(function (a, b) { return (cnt[a.k] || 0) - (cnt[b.k] || 0) || FQ.indexOf(a) - FQ.indexOf(b); });
    return L[0] || FBQ.overall;
  }
  function fbRec(u) { return ((window.db && db().surveyAnswers) || []).filter(function (a) { return a.id === 'fb_' + FB.entry + '_' + u.id; })[0]; }
  function fbSave(u, apt, patch) {
    var L = db().surveyAnswers = db().surveyAnswers || [];
    var r = fbRec(u);
    if (!r) { r = { id: 'fb_' + FB.entry + '_' + u.id, surveyId: '_entry', aptId: apt, userId: u.id, date: today(), answers: {}, createdAt: new Date().toISOString() }; L.push(r); }
    r.answers = Object.assign({}, r.answers, patch); r.updatedAt = new Date().toISOString();
    try { save(); } catch (x) {}
  }
  function fbHTML(u) {
    var st = FB.stage || 'ask', Q1 = FBQ[FB.q] || FBQ.overall;
    if (st === 'ask') return '<section class="fb"><p class="fb-n">💬 오늘의 질문 · 한 번만 누르면 돼요</p><b class="fb-h">' + esc(Q1.q) + '</b>' +
      '<div class="fb-ops' + (Q1.o.length > 4 ? ' c2' : '') + (Q1.face ? ' face' : '') + '">' + Q1.o.map(function (o, i) { return '<button type="button" class="fb-o' + (o[1] ? ' neg' : '') + '" data-fbo="' + i + '">' + esc(o[0]) + '</button>'; }).join('') + '</div>' +
      '<p class="fb-s">다음에 들어오실 땐 다른 질문을 드려요</p></section>';
    if (st === 'more') return '<section class="fb"><b class="fb-h">고마워요! 전달했어요</b><small class="fb-s">더 하고 싶은 말이 있으면 적어 주세요 (안 적어도 돼요)</small>' +
      '<input class="fb-memo" maxlength="200" placeholder="예: 3번 러닝머신 소리가 나요" value="' + esc(FB.memo) + '">' +
      '<div class="fb-btns"><button type="button" class="fb-skip" data-fbgo="0">이대로 마치기</button><button type="button" class="fb-send" data-fbgo="1">보내기</button></div></section>';
    return '<section class="fb done"><b class="fb-h">✓ 의견 고마워요</b><small class="fb-s">관리사무소가 모아서 운영에 반영해요. 다음에 또 한 가지만 여쭤볼게요.</small></section>';
  }
  function prompt(el, entered, entryKey) {
    if (!el) return;
    var u = window.App && App.me; if (!u || !window.db || (window.isAdmin && isAdmin(u))) { el.innerHTML = ''; return; }
    var apt = window.Resident && Resident.myApt ? Resident.myApt() : u.aptId;
    /* 출입이 확인될 때마다 새 질문 하나 */
    if (entered) { var ek = today() + '_' + String(entryKey || Date.now()).replace(/[^\w]/g, '').slice(-10); if (FB.entry !== ek) { FB.entry = ek; FB.stage = 'ask'; FB.memo = ''; FB.q = pickQ(u).k; } }
    var L = (db().surveys || []).filter(function (s) { return s.aptId === apt && live2(s) && !done2(s, u) && (s.questions || []).length; })
      .sort(function (a, b) { return (b.kind === 'gx') - (a.kind === 'gx'); });
    var s = L[0];
    var key = [FB.entry, FB.stage, FB.q, s ? s.id : '', entered ? 1 : 0].join('|');
    if (el.dataset.k === key) return; el.dataset.k = key;
    var sv = s ? '<button type="button" class="sv-prompt' + (entered ? ' on' : '') + '" data-act="openSurvey" data-id="' + esc(s.id) + '"><span class="sp-ic">📋</span><span class="sp-t"><b>' + esc(s.kind === 'gx' ? 'GX 선호도 조사' : s.title) + '</b><small>' + (s.kind === 'gx' ? '다음 달 수업과 시간을 정해요 · 1분이면 끝나요' : '질문 ' + (s.questions || []).length + '개 · 눌러서 고르기만 하면 돼요') + '</small></span><span class="sp-go">참여하기</span></button>' : '';
    el.innerHTML = (FB.entry ? fbHTML(u) : '') + sv;
    if (!el.dataset.bound) {
      el.dataset.bound = '1';
      el.addEventListener('click', function (ev) {
        var me = App.me; if (!me) return;
        var a = window.Resident && Resident.myApt ? Resident.myApt() : me.aptId;
        var b = ev.target.closest('[data-fbo],[data-fbgo]'); if (!b) return;
        if (b.dataset.fbo) {
          var Q1 = FBQ[FB.q] || FBQ.overall, o = Q1.o[+b.dataset.fbo], p = { q: Q1.k, a: o[0].replace(/^\S+\s/, ''), neg: !!o[1] };
          if (Q1.face) p.rate = 5 - +b.dataset.fbo;
          fbSave(me, a, p); FB.stage = 'more';
        } else if (b.dataset.fbgo) { var m = el.querySelector('.fb-memo'); FB.memo = m ? m.value.trim() : ''; if (b.dataset.fbgo === '1' && FB.memo) fbSave(me, a, { memo: FB.memo }); FB.stage = 'done'; window.toast && toast('고마워요. 관리사무소에 전달했어요'); }
        el.dataset.k = ''; prompt(el, false);
      });
      el.addEventListener('input', function (ev) { if (ev.target.classList.contains('fb-memo')) FB.memo = ev.target.value; });
    }
  }

  /* ===== 관리자: 출입 의견 모아 보기 (설문 관리 화면 맨 위) ===== */
  var FBV = { days: 7 };
  function norm(a) { var x = a.answers || {}; if (!x.q && x.rate) { var f = FBQ.overall.o[5 - x.rate]; return { q: 'overall', a: f ? f[0].replace(/^\S+\s/, '') : '', neg: x.rate <= 2, rate: x.rate, memo: x.memo }; } return x; }
  function fbAdmin() {
    var aptSel = document.querySelector('[data-k="svApt"]'), apt = aptSel ? aptSel.value : 'all';
    var from = FBV.days ? new Date(Date.now() + 324e5 - (FBV.days - 1) * 864e5).toISOString().slice(0, 10) : '';
    var L = (db().surveyAnswers || []).filter(function (a) { return a.surveyId === '_entry' && (apt === 'all' || a.aptId === apt) && (!from || (a.date || '') >= from) && norm(a).q; })
      .sort(function (a, b) { return String(b.updatedAt || b.createdAt).localeCompare(String(a.updatedAt || a.createdAt)); });
    var n = L.length, rates = L.map(function (a) { return norm(a).rate; }).filter(Boolean), avg = rates.length ? rates.reduce(function (s, v) { return s + v; }, 0) / rates.length : 0;
    var neg = L.filter(function (a) { return norm(a).neg; }).length, people = {}; L.forEach(function (a) { people[a.userId] = 1; });
    var nm = function (id) { var u = window.byId && byId('users', id); return u ? u.name + (u.dong ? ' · ' + u.dong + '동 ' + u.ho + '호' : '') : '회원'; };
    var cards = FQ.map(function (Q1) {
      var A = L.filter(function (a) { return norm(a).q === Q1.k; }); if (!A.length) return '';
      var mx = 1, rows = Q1.o.map(function (o) { var l = o[0].replace(/^\S+\s/, ''), c = A.filter(function (a) { return norm(a).a === l; }).length; mx = Math.max(mx, c); return [o, l, c]; });
      var nb = A.filter(function (a) { return norm(a).neg; }).length;
      return '<div class="fbq' + (nb / A.length >= .3 ? ' warn' : '') + '"><p class="fbp-t">' + esc(Q1.q) + ' <small>' + A.length + '명' + (nb ? ' · 개선 필요 ' + nb : '') + '</small></p>' + rows.map(function (r) { return '<div class="svp-r"><span>' + esc(r[0][0]) + '</span><i><b style="width:' + Math.round(r[2] / mx * 100) + '%;background:' + (r[0][1] ? '#ef4444' : '#3b82f6') + '"></b></i><em>' + r[2] + '명</em></div>'; }).join('') + '</div>';
    }).join('');
    var memos = L.filter(function (a) { return norm(a).memo || norm(a).neg; }).slice(0, 15);
    return '<section class="a-card fbp"><div class="fbp-h"><b>📮 출입 의견</b><span>입주민이 QR로 출입할 때마다 질문 하나씩 답한 결과예요</span><div class="fbp-seg">' +
      [[7, '최근 7일'], [30, '30일'], [0, '전체']].map(function (x) { return '<button type="button" class="' + (FBV.days === x[0] ? 'on' : '') + '" data-fbd="' + x[0] + '">' + x[1] + '</button>'; }).join('') +
      '</div><button type="button" class="btn sm outline" data-fbcsv="1">엑셀</button></div>' +
      (n ? '<div class="fbp-tiles"><div><small>응답</small><b>' + n + '건</b><em> · ' + Object.keys(people).length + '명</em></div><div><small>전체 만족도</small><b>' + (avg ? avg.toFixed(1) : '-') + ' <em>/ 5</em></b></div><div class="r"><small>개선이 필요하다는 답</small><b>' + neg + '건</b></div><div><small>적어 준 한마디</small><b>' + L.filter(function (a) { return norm(a).memo; }).length + '건</b></div></div>' +
        '<div class="fbp-g">' + cards + '</div>' +
        (memos.length ? '<p class="fbp-t">확인이 필요한 의견 (개선 필요·한마디)</p><div class="fbp-list">' + memos.map(function (a) { var x = norm(a), Q1 = FBQ[x.q]; return '<div class="' + (x.neg ? 'bad' : '') + '"><span class="w"><b>' + esc(nm(a.userId)) + '</b><small>' + esc(a.date || '') + ' · ' + esc(Q1 ? Q1.q : '') + ' → ' + esc(x.a || '') + '</small>' + (x.memo ? '<em>' + esc(x.memo) + '</em>' : '') + '</span></div>'; }).join('') + '</div>' : '')
        : '<p class="fine" style="margin-top:10px">아직 모인 의견이 없어요. 입주민이 입장 QR로 출입하면 여기에 쌓여요.</p>') + '</section>';
  }
  function fbCsv() {
    var L = (db().surveyAnswers || []).filter(function (a) { return a.surveyId === '_entry' && norm(a).q; });
    var q = function (v) { v = String(v == null ? '' : v); return /[",\n]/.test(v) ? '"' + v.replace(/"/g, '""') + '"' : v; };
    var rows = [['날짜', '단지', '이름', '동', '호', '질문', '답', '개선 필요', '한마디']].concat(L.map(function (a) { var u = window.byId && byId('users', a.userId) || {}, x = norm(a); return [a.date, window.aptName ? aptName(a.aptId) : a.aptId, u.name, u.dong, u.ho, (FBQ[x.q] || {}).q || x.q, x.a, x.neg ? '예' : '', x.memo || '']; }));
    var blob = new Blob(['﻿' + rows.map(function (r) { return r.map(q).join(','); }).join('\r\n')], { type: 'text/csv;charset=utf-8' });
    var u2 = URL.createObjectURL(blob), el = document.createElement('a'); el.href = u2; el.download = '출입의견_' + today() + '.csv'; document.body.appendChild(el); el.click(); el.remove();
  }
  function fbMount() {
    if (!/^#\/admin\/surveys/.test(location.hash) || !window.db) return;
    var tb = document.querySelector('[data-act="svGx"]'), host = tb && tb.closest('.toolbar'); if (!host) return;
    var ex = document.getElementById('fbPanel');
    if (!ex) { ex = document.createElement('div'); ex.id = 'fbPanel'; host.parentNode.insertBefore(ex, host.nextSibling);
      ex.addEventListener('click', function (ev) { var d = ev.target.closest('[data-fbd]'); if (d) { FBV.days = +d.dataset.fbd; ex.innerHTML = fbAdmin(); } if (ev.target.closest('[data-fbcsv]')) fbCsv(); }); }
    var h = fbAdmin(); if (ex.dataset.h !== h) { ex.dataset.h = h; ex.innerHTML = h; }
  }
  var fbQ = 0; if (window.MutationObserver) new MutationObserver(function () { if (fbQ) return; fbQ = 1; setTimeout(function () { fbQ = 0; try { fbMount(); } catch (x) {} }, 250); }).observe(document.documentElement, { childList: true, subtree: true });

  /* 아파트 설문을 다 낸 뒤: 고맙다는 인사와 추천 상품 */
  function thanks() { if (!window.openModal) return; openModal('참여해 주셔서 고마워요', '<div class="fb done" style="margin:0 0 6px"><b class="fb-h">✓ 설문이 접수됐어요</b><small class="fb-s">모인 의견은 다음 프로그램과 시간표를 정하는 데 써요.</small></div>' + adSlot('survey-thanks'), { sheet: true, footer: '<button class="btn primary block lg" data-act="closeModal">확인</button>' }); }
  window.addEventListener('load', hook); setTimeout(hook, 0);
  function memberBox(u) {
    var s = u && u.fitSurvey; if (!s) return '';
    return '<div class="svm"><b>🏃 운동 설문 (' + esc(String(s.at || '').slice(0, 10)) + ')</b>' + Q.filter(function (q) { return arr(s[q.k]).length; }).map(function (q) { return '<div><span>' + esc(q.t) + '</span><em>' + esc(arr(s[q.k]).join(', ')) + '</em></div>'; }).join('') + (s.memo ? '<div><span>하고 싶은 말</span><em>' + esc(s.memo) + '</em></div>' : '') + '</div>';
  }
  if (window.MutationObserver) new MutationObserver(function () {
    var f = document.getElementById('usF'); if (!f || f.querySelector('.svm') || !window.byId) return;
    var id = f.querySelector('input[name=id]'); var u = id && id.value && byId('users', id.value); if (!u || !u.fitSurvey) return;
    var d = document.createElement('div'); d.innerHTML = memberBox(u); f.insertBefore(d.firstChild, f.firstChild);
  }).observe(document.documentElement, { childList: true, subtree: true });
  window.AHSurvey = { Q: Q, prompt: prompt, fbAdmin: fbAdmin, openApt: openApt, memberBox: memberBox, form: form, pages: pages, wizard: wizard, read: read, bind: bind, check: check, short: short, panel: panel, csv: csv };
})();
