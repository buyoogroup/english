/* 앱 안에서 QR 찍기: 수업 출석 QR·문 QR을 아파트홈 안에서 찍으면 주소를 누를 필요 없이 바로 출석·입장돼요 */
(function () {
  'use strict';
  const css = document.createElement('style');
  css.textContent = `.qr-duo{display:grid;grid-template-columns:1fr 1fr;gap:10px;margin:12px 0 10px}
.qr-duo>button{margin:0!important;flex-direction:column!important;align-items:flex-start!important;gap:4px!important;padding:16px 14px!important;min-height:126px;border-radius:18px!important;text-align:left}
.qr-duo>button>svg{display:none}
.qr-duo>button>span{width:48px!important;height:48px!important;margin-bottom:6px}
.qr-duo>button b{font-size:18px!important;line-height:1.25}.qr-duo>button small{font-size:14px!important;word-break:keep-all}
.hero-card{min-height:150px!important}
.ms-cta{display:flex;align-items:center;gap:14px;width:100%;margin:10px 0 0;padding:16px;border-radius:18px;border:1.5px solid #bfe0f6;background:#fff;color:#10263a;font:inherit;text-align:left;cursor:pointer}
.ms-cta>span{width:48px;height:48px;border-radius:14px;background:#e8f4fc;color:#1784d1;display:grid;place-items:center;flex:none}
.ms-cta div{flex:1;min-width:0;display:flex;flex-direction:column}
.ms-cta b{font-size:18px}.ms-cta small{font-size:14px;color:#4b5b70}
.ms-ov{position:fixed;inset:0;z-index:9999;background:#000;display:flex;flex-direction:column}
.ms-ov video{flex:1;width:100%;height:100%;object-fit:cover}
.ms-ov .ms-fr{position:absolute;left:50%;top:44%;width:min(70vw,320px);aspect-ratio:1;transform:translate(-50%,-50%);border-radius:24px;box-shadow:0 0 0 2000px rgba(0,0,0,.45);border:4px solid #fff}
.ms-ov .ms-tx{position:absolute;left:0;right:0;top:calc(44% + min(35vw,160px) + 24px);text-align:center;color:#fff;font-size:21px;font-weight:800;padding:0 20px;word-break:keep-all}
.ms-ov .ms-x{position:absolute;left:16px;right:16px;bottom:calc(20px + env(safe-area-inset-bottom));height:60px;border-radius:16px;border:0;background:#fff;color:#10263a;font:inherit;font-size:19px;font-weight:800}`;
  document.head.appendChild(css);
  const CAM = '<svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><path d="M3 7V4h3M21 7V4h-3M3 17v3h3M21 17v3h-3M7 12h10"/></svg>';
  let st = null;
  function stop() { if (st && st.stream) st.stream.getTracks().forEach((t) => t.stop()); if (st && st.el) st.el.remove(); st = null; }
  function codeOf(txt) {
    const m = /^https?:\/\/(?:www\.)?(?:apt-home\.co\.kr|[^/]*netlify\.app|localhost(?::\d+)?|127\.0\.0\.1(?::\d+)?)\/at\/([A-Za-z0-9]{8,40})\b/.exec(String(txt || '').trim());
    return m ? m[1] : '';
  }
  async function open() {
    if (st) return;
    const el = document.createElement('div'); el.className = 'ms-ov';
    el.innerHTML = '<video playsinline muted autoplay></video><div class="ms-fr"></div><p class="ms-tx">수업 출석 QR이나 문 QR을<br>네모 안에 비춰 주세요</p><button class="ms-x" type="button">닫기</button>';
    document.body.appendChild(el); st = { el };
    el.querySelector('.ms-x').onclick = stop;
    const tx = el.querySelector('.ms-tx');
    try {
      st.stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment', width: { ideal: 1280 } }, audio: false });
    } catch (e) { tx.innerHTML = '카메라를 쓸 수 없어요.<br>설정에서 카메라를 허락하거나<br>휴대폰 기본 카메라로 찍어 주세요'; return; }
    if (!st) return;
    const v = el.querySelector('video'); v.srcObject = st.stream; try { await v.play(); } catch (e) {}
    let det = null; if ('BarcodeDetector' in window) { try { det = new BarcodeDetector({ formats: ['qr_code'] }); } catch (e) {} }
    if (!det && !window.jsQR) await new Promise((ok) => { const s = document.createElement('script'); s.src = '/assets/qrscan.js?v=1'; s.onload = ok; s.onerror = ok; document.head.appendChild(s); });
    const cv = document.createElement('canvas'), cx = cv.getContext('2d', { willReadFrequently: true });
    let warnAt = 0;
    const loop = async () => {
      if (!st) return;
      let txt = '';
      try {
        if (v.readyState >= 2) {
          if (det) { const r = await det.detect(v); txt = r && r[0] ? r[0].rawValue : ''; }
          else if (window.jsQR) { const w = 640, h = Math.round(w * v.videoHeight / v.videoWidth) || 640; cv.width = w; cv.height = h; cx.drawImage(v, 0, 0, w, h); const r = jsQR(cx.getImageData(0, 0, w, h).data, w, h); txt = r ? r.data : ''; }
        }
      } catch (e) {}
      const c = codeOf(txt);
      if (c) { try { navigator.vibrate && navigator.vibrate(60); } catch (e) {} tx.textContent = '찍었어요. 잠시만요…'; stop(); location.href = '/at/' + c; return; }
      if (txt && Date.now() - warnAt > 2500) { warnAt = Date.now(); tx.innerHTML = '아파트홈 출석·입장 QR이 아니에요<br>다른 QR을 비춰 주세요'; }
      setTimeout(loop, 180);
    };
    loop();
  }
  window.addEventListener('hashchange', stop);
  if (window.App && App.ACT) App.ACT.memScan = open; else document.addEventListener('DOMContentLoaded', () => { if (window.App && App.ACT) App.ACT.memScan = open; });
  // 첫 화면 "내 입장 QR" 아래에 "QR 찍기"를 붙여요
  const add = () => {
    try { if (window.App && App.ACT && !App.ACT.memScan) App.ACT.memScan = open; } catch (e) {}
    document.querySelectorAll('.pass-cta[data-act="goPass"]').forEach((b) => {
      if (b.parentElement && b.parentElement.classList.contains('qr-duo')) return;
      const box = document.createElement('div'); box.className = 'qr-duo';
      const cd = b.previousElementSibling && b.previousElementSibling.classList.contains('cls-duo') ? b.previousElementSibling : null; if (cd) cd.style.marginBottom = '10px';
      b.insertAdjacentElement('beforebegin', box); box.appendChild(b);
      const sm = b.querySelector('small'); if (sm) sm.textContent = '입구에서 보여 주기';
      const n = document.createElement('button'); n.type = 'button'; n.className = 'ms-cta'; n.setAttribute('data-act', 'memScan');
      n.innerHTML = `<span>${CAM}</span><div><b>QR 찍기</b><small>수업 출석·문 열기</small></div>`;
      box.appendChild(n);
    });
  };
  new MutationObserver(add).observe(document.documentElement, { childList: true, subtree: true });
  add();
  // 동·호수는 숫자만: "102동", "ㅂ1204", "1004호"처럼 적어도 숫자만 남겨요 (가입, 내 정보, 관리자 수정 모두)
  const onlyNum = (e) => {
    const t = e.target; if (!t || t.tagName !== 'INPUT' || !/^(dong|ho)$/.test(t.name || '')) return;
    if (t.inputMode !== 'numeric') t.inputMode = 'numeric';
    const v = String(t.value || ''), nv = v.replace(/[^0-9]/g, '').slice(0, 5);
    if (v !== nv) { const pos = Math.max(0, (t.selectionStart || nv.length) - (v.length - nv.length)); t.value = nv; try { t.setSelectionRange(pos, pos); } catch (x) {} }
  };
  document.addEventListener('input', onlyNum, true);
  document.addEventListener('change', onlyNum, true);
  document.addEventListener('focusin', (e) => { const t = e.target; if (t && t.tagName === 'INPUT' && /^(dong|ho)$/.test(t.name || '')) { t.inputMode = 'numeric'; t.setAttribute('pattern', '[0-9]*'); if (t.value && /[^0-9]/.test(t.value)) onlyNum(e); } }, true);
  window.AHMemScan = { open, stop, codeOf };
})();
