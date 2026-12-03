/* 출석·입장 QR 인쇄: A4 한 장에 하나씩, 깔끔하게. items = [{ kind: 'class'|'entry', apt, title, teacher, schedule, svg }] */
(function () {
  'use strict';
  const E = (v) => String(v == null ? '' : v).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const CSS = `
@page{size:A4 portrait;margin:0}
*{box-sizing:border-box;margin:0;padding:0}
html,body{background:#fff}
body{font-family:"Pretendard Variable",Pretendard,-apple-system,"Apple SD Gothic Neo","Malgun Gothic",sans-serif;color:#101828;-webkit-print-color-adjust:exact;print-color-adjust:exact;word-break:keep-all}
.pg{--ac:#1570d6;--acs:#eaf3fe;width:210mm;height:297mm;padding:14mm 16mm 12mm;display:flex;flex-direction:column;page-break-after:always;break-after:page;position:relative;overflow:hidden}
.pg.ent{--ac:#0b8a5a;--acs:#e6f6ee}
.pg:last-child{page-break-after:auto;break-after:auto}
.top{display:flex;align-items:center;justify-content:space-between}
.brand{display:flex;align-items:center;gap:2.6mm;font-size:15pt;font-weight:800;color:#1570d6;letter-spacing:-.01em}
.brand i{width:8.4mm;height:8.4mm;border-radius:2.2mm;background:#1570d6;display:grid;place-items:center}
.brand i svg{width:5mm;height:5mm}
.apt{font-size:15pt;font-weight:700;color:#475467}
.main{flex:1;display:flex;flex-direction:column;align-items:center;justify-content:space-evenly;padding:4mm 0}
.hd{text-align:center}
.kind{display:inline-flex;align-items:center;gap:2.4mm;padding:2.2mm 6.5mm;border-radius:99mm;background:var(--acs);color:var(--ac);font-size:18pt;font-weight:800;letter-spacing:.04em}
.kind:before{content:"";width:2.6mm;height:2.6mm;border-radius:50%;background:var(--ac)}
h1{margin-top:5mm;font-size:44pt;line-height:1.18;font-weight:900;letter-spacing:-.03em}
h1.l{font-size:36pt}h1.xl{font-size:29pt}
.meta{margin-top:4.5mm;display:flex;justify-content:center;align-items:center;flex-wrap:wrap;font-size:22pt;font-weight:700;color:#475467}
.meta b{color:#101828;font-weight:800}
.meta i{display:inline-block;width:.6mm;height:6mm;background:#d0d5dd;margin:0 5mm;border-radius:1mm}
.qrw{width:104mm;height:104mm;padding:9mm;position:relative}
.pg.lt .qrw{width:92mm;height:92mm;padding:8mm}
.qrw svg{width:100%;height:100%;display:block}
.qrw u{position:absolute;width:15mm;height:15mm;border:0 solid var(--ac)}
.qrw u:nth-of-type(1){top:0;left:0;border-width:1.6mm 0 0 1.6mm;border-top-left-radius:5mm}
.qrw u:nth-of-type(2){top:0;right:0;border-width:1.6mm 1.6mm 0 0;border-top-right-radius:5mm}
.qrw u:nth-of-type(3){bottom:0;left:0;border-width:0 0 1.6mm 1.6mm;border-bottom-left-radius:5mm}
.qrw u:nth-of-type(4){bottom:0;right:0;border-width:0 1.6mm 1.6mm 0;border-bottom-right-radius:5mm}
.cap{text-align:center;font-size:28pt;line-height:1.32;font-weight:800;letter-spacing:-.02em;color:#344054}
.cap em{font-style:normal;font-weight:900;color:var(--ac)}
.main>div:last-child{width:100%}.steps{width:100%;display:grid;grid-template-columns:repeat(3,1fr);position:relative}
.steps:before{content:"";position:absolute;top:6mm;left:16.6%;right:16.6%;height:.7mm;background:#d9e2ec}
.steps div{text-align:center;position:relative}
.steps b{display:inline-grid;place-items:center;width:12mm;height:12mm;border-radius:50%;background:var(--ac);color:#fff;font-size:18pt;font-weight:800;box-shadow:0 0 0 2.4mm #fff}
.steps p{margin-top:3mm;font-size:18pt;font-weight:800;line-height:1.35;color:#101828}
.steps p small{display:block;font-size:14pt;font-weight:700;color:#667085}
.tip{margin-top:5mm;text-align:center;font-size:14pt;font-weight:700;color:#475467}.tip b{color:var(--ac)}
.foot{padding-top:4mm;border-top:.4mm solid #eaecf0;display:flex;justify-content:space-between;align-items:center;font-size:12.5pt;font-weight:600;color:#667085}
.foot b{color:#1570d6;font-weight:800}
@media screen{body{background:#e9edf2}.pg{margin:8mm auto;box-shadow:0 2mm 8mm rgba(0,0,0,.12);background:#fff}}`;
  const HOME = '<svg viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M3 10.5 12 3l9 7.5V20a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z"/></svg>';
  function page(x) {
    const entry = x.kind === 'entry';
    const t = String(x.title || ''), cls = t.length > 26 ? 'xl' : t.length > 16 ? 'l' : '';
    const meta = entry ? [] : [x.teacher ? `<span><b>${E(x.teacher)}</b> 강사</span>` : '', x.schedule ? `<span>${E(x.schedule)}</span>` : ''].filter(Boolean);
    const steps = entry ? ['카메라로<br>QR 비추기', '뜨는 주소<br>누르기', '입장 완료!<small>나갈 때 한 번 더</small>'] : ['카메라로<br>QR 비추기', '뜨는 주소<br>누르기', '출석<br>완료!'];
    const lt = t.length > 22 || (!entry && x.teacher && x.schedule && (x.teacher + x.schedule).length > 18);
    return `<section class="pg${entry ? ' ent' : ''}${lt ? ' lt' : ''}">
      <div class="top"><div class="brand"><i>${HOME}</i>아파트홈</div><div class="apt">${E(x.apt || '')}</div></div>
      <div class="main">
        <div class="hd"><div class="kind">${entry ? '커뮤니티센터 입장' : '수업 출석'}</div>
        <h1 class="${cls}">${E(t)}</h1>
        ${meta.length ? `<div class="meta">${meta.join('<i></i>')}</div>` : ''}</div>
        <div class="qrw"><u></u><u></u><u></u><u></u>${x.svg || ''}</div>
        <p class="cap">휴대폰 카메라로 찍으면<br><em>${entry ? '바로 입장' : '바로 출석'}</em>돼요</p>
        <div><div class="steps">${steps.map((s, i) => `<div><b>${i + 1}</b><p>${s}</p></div>`).join('')}</div>
        <p class="tip">아파트홈 앱의 <b>QR 찍기</b>로 찍으면 주소를 누를 필요 없이 바로 돼요</p></div>
      </div>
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
