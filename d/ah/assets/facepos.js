/* 목록 사진(썸네일)에 보일 곳을 아직 안 정한 수업: 사진에서 얼굴(살색이 모인 곳)을 찾아 그쪽이 보이게 해요.
   화면에서만 맞추고 저장은 하지 않아요. 같은 사진은 한 번만 계산해요 */
(function () {
  if (window.AH_FP) return;
  const KEY = 'ah_fp1:';
  const get = (s) => { try { return localStorage.getItem(KEY + s); } catch (e) { return null; } };
  const put = (s, v) => { try { localStorage.setItem(KEY + s, v); } catch (e) {} };
  const busy = new Map();
  function calc(src) {
    if (busy.has(src)) return busy.get(src);
    const p = new Promise((ok) => {
      const im = new Image(); im.crossOrigin = 'anonymous';
      im.onload = () => {
        try {
          const W = 60, H = Math.max(10, Math.round(60 * im.naturalHeight / im.naturalWidth));
          const cv = document.createElement('canvas'); cv.width = W; cv.height = H; const cx = cv.getContext('2d'); cx.drawImage(im, 0, 0, W, H);
          const d = cx.getImageData(0, 0, W, H).data, G = 8, gw = W / G, gh = H / G, skin = Array(G * G).fill(0);
          for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
            const k = (y * W + x) * 4, r = d[k], g = d[k + 1], b = d[k + 2], cb = 128 - 0.169 * r - 0.331 * g + 0.5 * b, cr = 128 + 0.5 * r - 0.419 * g - 0.081 * b;
            if (cb > 77 && cb < 127 && cr > 137 && cr < 173 && r > 95 && r > g && r > b && r - Math.min(g, b) > 15) skin[Math.min(G - 1, Math.floor(y / gh)) * G + Math.min(G - 1, Math.floor(x / gw))]++;
          }
          const per = (W * H) / (G * G);
          // 살색이 가장 많이 모인 칸과 그 둘레를 묶어 가운데를 잡아요 (위쪽 얼굴을 조금 더 쳐 줘요)
          let bi = -1, bv = 0;
          skin.forEach((v, i) => { const sc = (v / per) * (1.15 - Math.floor(i / G) / G * 0.3); if (v / per > 0.22 && sc > bv) { bv = sc; bi = i; } });
          if (bi < 0) return ok('');
          const bx = bi % G, by = Math.floor(bi / G); let sx = 0, sy = 0, sw = 0;
          for (let yy = by - 1; yy <= by + 1; yy++) for (let xx = bx - 1; xx <= bx + 1; xx++) { if (xx < 0 || yy < 0 || xx >= G || yy >= G) continue; const w = skin[yy * G + xx]; sx += (xx + 0.5) * w; sy += (yy + 0.5) * w; sw += w; }
          ok(`${Math.round(sx / sw / G * 100)}% ${Math.round(Math.max(0, sy / sw / G * 100 - 4))}%`);
        } catch (e) { ok(''); }
      };
      im.onerror = () => ok('');
      im.src = src;
    }).then((v) => { put(src, v || '-'); return v; });
    busy.set(src, p); return p;
  }
  function apply(img) {
    img.dataset.fpd = '1';
    const src = img.getAttribute('src'); if (!src || /^data:/.test(src)) return;
    const c = get(src); if (c) { if (c !== '-') img.style.objectPosition = c; return; }
    calc(src).then((v) => { if (v) img.style.objectPosition = v; });
  }
  window.AH_FP = apply;
  const scan = () => document.querySelectorAll('img[data-fp]:not([data-fpd])').forEach(apply);
  new MutationObserver(scan).observe(document.documentElement, { childList: true, subtree: true });
  if (document.readyState !== 'loading') scan(); else document.addEventListener('DOMContentLoaded', scan);
})();
