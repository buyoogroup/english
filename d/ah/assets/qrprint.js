/* 출석·입장 QR 인쇄: A4 한 장에 하나씩, 깔끔하게. items = [{ kind: 'class'|'entry', apt, title, teacher, schedule, svg }] */
(function () {
  'use strict';
  const E = (v) => String(v == null ? '' : v).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const CSS = `
@page{size:A4 portrait;margin:0}
*{box-sizing:border-box;margin:0;padding:0}
html,body{background:#fff}
body{font-family:"Pretendard Variable",Pretendard,-apple-system,"Apple SD Gothic Neo","Malgun Gothic",sans-serif;color:#0f1d33;-webkit-print-color-adjust:exact;print-color-adjust:exact;word-break:keep-all}
.pg{width:210mm;height:297mm;padding:13mm 14mm 11mm;display:flex;flex-direction:column;page-break-after:always;break-after:page;position:relative;overflow:hidden}
.pg:last-child{page-break-after:auto;break-after:auto}
.top{display:flex;align-items:center;justify-content:space-between;padding-bottom:4mm;border-bottom:.6mm solid #e3ebf3}
.brand{display:flex;align-items:center;gap:3mm;font-size:16pt;font-weight:800;color:#1677d2}
.brand i{width:9mm;height:9mm;border-radius:2.4mm;background:#1677d2;display:grid;place-items:center}
.brand i svg{width:5.4mm;height:5.4mm}
.apt{font-size:16pt;font-weight:700;color:#4b5b70}
.kind{align-self:center;margin-top:6mm;padding:2.5mm 8mm;border-radius:99mm;font-size:19pt;font-weight:800;letter-spacing:.02em}
.kind.c{background:#e8f2fd;color:#175cd3}.kind.e{background:#e7f8ee;color:#067647}
h1{margin-top:4mm;text-align:center;font-size:42pt;line-height:1.2;font-weight:900;letter-spacing:-.02em}
h1.l{font-size:34pt}h1.xl{font-size:28pt}
.meta{margin-top:4mm;display:flex;justify-content:center;flex-wrap:wrap;gap:3mm}
.meta span{display:inline-flex;align-items:center;gap:2mm;padding:2.5mm 5mm;border-radius:3mm;background:#f3f6fa;font-size:21pt;font-weight:700;color:#344054}
.meta b{color:#0f1d33}
.qrw{margin:6mm auto 0;width:100mm;height:100mm;padding:6mm;border-radius:7mm;border:.8mm solid #0f1d33;position:relative;background:#fff}
.pg.lt .qrw{width:88mm;height:88mm}.qrw svg{width:100%;height:100%;display:block}
.cap{margin-top:6mm;text-align:center;font-size:27pt;line-height:1.3;font-weight:900}
.cap em{font-style:normal;color:#1677d2}
.steps{margin-top:5mm;display:grid;grid-template-columns:repeat(3,1fr);gap:4mm}
.steps div{border:.5mm solid #dbe6f1;border-radius:4mm;padding:3.5mm 2mm;text-align:center}
.steps b{display:inline-grid;place-items:center;width:10mm;height:10mm;border-radius:50%;background:#1677d2;color:#fff;font-size:17pt;margin-bottom:2mm}
.steps p{font-size:17pt;font-weight:800;line-height:1.35;color:#344054}
.foot{margin-top:auto;padding-top:4mm;border-top:.6mm solid #e3ebf3;display:flex;justify-content:space-between;align-items:center;font-size:13pt;color:#667085}
.foot b{color:#1677d2}
@media screen{body{background:#e9edf2}.pg{margin:8mm auto;box-shadow:0 2mm 8mm rgba(0,0,0,.12);background:#fff}}`;
  const HOME = '<svg viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M3 10.5 12 3l9 7.5V20a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z"/></svg>';
  function page(x) {
    const entry = x.kind === 'entry';
    const t = String(x.title || ''), cls = t.length > 26 ? 'xl' : t.length > 16 ? 'l' : '';
    const meta = entry ? [] : [x.teacher ? `<span>👤 <b>${E(x.teacher)}</b> 강사</span>` : '', x.schedule ? `<span>🕒 ${E(x.schedule)}</span>` : ''].filter(Boolean);
    const steps = entry ? ['카메라로<br>QR 비추기', '뜨는 주소<br>누르기', '입장 완료!<br>나갈 때 한 번 더'] : ['카메라로<br>QR 비추기', '뜨는 주소<br>누르기', '출석 완료!'];
    return `<section class="pg${t.length > 22 || (!entry && x.teacher && x.schedule && (x.teacher + x.schedule).length > 18) ? ' lt' : ''}">
      <div class="top"><div class="brand"><i>${HOME}</i>아파트홈</div><div class="apt">${E(x.apt || '')}</div></div>
      <div class="kind ${entry ? 'e' : 'c'}">${entry ? '커뮤니티센터 입장' : '수업 출석'}</div>
      <h1 class="${cls}">${E(t)}</h1>
      ${meta.length ? `<div class="meta">${meta.join('')}</div>` : ''}
      <div class="qrw">${x.svg || ''}</div>
      <p class="cap">📱 휴대폰 카메라로 찍으면<br><em>${entry ? '바로 입장' : '바로 출석'}</em>돼요</p>
      <div class="steps">${steps.map((s, i) => `<div><b>${i + 1}</b><p>${s}</p></div>`).join('')}</div>
      <div class="foot"><span>아이디·비밀번호 없이 카카오톡·네이버로 바로 돼요</span><b>apt-home.co.kr</b></div>
    </section>`;
  }
  window.AHQRPrint = function (items, win) {
    const w = win || window.open('', '_blank');
    if (!w) { try { window.toast && toast('팝업이 막혔어요. 다시 눌러 주세요'); } catch (e) {} return false; }
    w.document.open();
    w.document.write(`<!doctype html><html lang="ko"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${E(items.length === 1 ? items[0].title : '출석 QR ' + items.length + '장')}</title>
      <link rel="stylesheet" href="https://cdn.jsdelivr.net/gh/orioncactus/pretendard@v1.3.9/dist/web/variable/pretendardvariable-dynamic-subset.min.css"><style>${CSS}</style></head>
      <body>${items.map(page).join('')}<script>(function(){var go=function(){setTimeout(function(){window.print()},250)};try{(document.fonts&&document.fonts.ready?document.fonts.ready:Promise.resolve()).then(go)}catch(e){go()}})()<\/script></body></html>`);
    w.document.close();
    return true;
  };
})();
