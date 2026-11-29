// 휴대폰 번호 필수 확인
// 1) 카카오·네이버 가입 때 번호를 꼭 받고, 네이버 번호와 다르면 어느 쪽이 맞는지 한 번 더 물어요
// 2) 이미 가입한 사람도 번호가 없거나 잘못되어 있으면 로그인할 때마다 먼저 받아요
// 3) 네이버로 들어온 사람의 저장 번호가 네이버 번호와 다르면 한 번 확인해요
(function () {
  if (!window.App || !window.AH) return;
  const dg = (s) => String(s || "").replace(/\D/g, "");
  const ok = (s) => /^01[016789]\d{7,8}$/.test(dg(s));
  const fmt = (s) => { const d = dg(s); return d.length === 11 ? d.replace(/(\d{3})(\d{4})(\d{4})/, "$1-$2-$3") : d.length === 10 ? d.replace(/(\d{3})(\d{3})(\d{4})/, "$1-$2-$3") : String(s || "").trim(); };
  const esc2 = (s) => (window.esc ? esc(s) : String(s || "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c])));
  const naverPhone = () => { const m = AH.authMeta || {}; const isNv = App.authProvider === "naver" || m.provider === "naver"; const p = m.phone || m.mobile || ""; return isNv && ok(p) ? fmt(p) : ""; };

  const css = `
  .ph-dim{position:fixed;inset:0;z-index:9000;background:rgba(16,38,58,.55);display:grid;place-items:center;padding:16px}
  .ph-box{width:100%;max-width:420px;background:#fff;border-radius:22px;padding:26px 22px 20px;box-shadow:0 20px 60px rgba(0,0,0,.25);font-family:inherit}
  .ph-ic{width:58px;height:58px;border-radius:18px;background:#e1f1fc;color:#1784d1;display:grid;place-items:center;font-size:30px;margin-bottom:14px}
  .ph-box h2{font-size:22px;line-height:1.35;margin:0 0 8px;color:#10263a;word-break:keep-all}
  .ph-box p{font-size:16px;line-height:1.55;color:#4a5b6b;margin:0 0 16px;word-break:keep-all}
  .ph-in{width:100%;font-size:24px;font-weight:700;letter-spacing:1px;padding:16px;border:2px solid #cfdbe7;border-radius:14px;text-align:center;font-family:inherit;color:#10263a}
  .ph-in:focus{outline:none;border-color:#1784d1}
  .ph-err{min-height:22px;color:#d92d20;font-size:15px;font-weight:600;margin:8px 2px 4px;word-break:keep-all}
  .ph-go{width:100%;font-size:19px;font-weight:800;padding:17px;border:0;border-radius:14px;background:#1784d1;color:#fff;margin-top:4px;cursor:pointer;font-family:inherit}
  .ph-go:disabled{opacity:.6}
  .ph-pick{display:block;width:100%;text-align:left;padding:16px 18px;margin:0 0 10px;border:2px solid #cfdbe7;border-radius:16px;background:#fff;cursor:pointer;font-family:inherit}
  .ph-pick small{display:block;font-size:14px;color:#5d6e7e;font-weight:600;margin-bottom:4px}
  .ph-pick b{display:block;font-size:23px;color:#10263a;letter-spacing:.5px}
  .ph-pick:active,.ph-pick:hover{border-color:#1784d1;background:#f2f9fe}
  .ph-sub{display:flex;justify-content:space-between;gap:10px;margin-top:12px}
  .ph-sub button{background:none;border:0;color:#5d6e7e;font-size:15px;text-decoration:underline;padding:8px 4px;cursor:pointer;font-family:inherit}`;
  const st = document.createElement("style"); st.textContent = css; document.head.appendChild(st);

  let open = false;
  const close = () => { document.getElementById("phDim")?.remove(); open = false; };
  const show = (html) => { close(); open = true; const d = document.createElement("div"); d.className = "ph-dim"; d.id = "phDim"; d.innerHTML = `<div class="ph-box" role="dialog" aria-modal="true">${html}</div>`; document.body.appendChild(d); return d; };
  const autoHyphen = (inp) => inp.addEventListener("input", () => { const d = dg(inp.value).slice(0, 11); inp.value = d.length > 7 ? d.replace(/(\d{3})(\d{3,4})(\d{0,4})/, (m, a, b, c) => [a, b, c].filter(Boolean).join("-")) : d.length > 3 ? d.slice(0, 3) + "-" + d.slice(3) : d; });

  // 두 번호 중 고르기
  function pick(nv, typed, done, typeOwn) {
    const d = show(`<div class="ph-ic">📱</div><h2>휴대폰 번호를 한 번만 확인해 주세요</h2>
      <p>네이버에 등록된 번호와 입력하신 번호가 달라요. <b>지금 쓰고 있는 번호</b>를 눌러 주세요.</p>
      <button class="ph-pick" data-v="${esc2(nv)}"><small>네이버에 등록된 번호</small><b>${esc2(nv)}</b></button>
      <button class="ph-pick" data-v="${esc2(typed)}"><small>입력하신 번호</small><b>${esc2(typed)}</b></button>
      <div class="ph-sub"><button type="button" data-own>둘 다 아니에요, 다시 입력할게요</button></div>`);
    d.querySelectorAll(".ph-pick").forEach((b) => b.addEventListener("click", () => { close(); done(b.dataset.v); }));
    d.querySelector("[data-own]").addEventListener("click", () => { close(); typeOwn(); });
  }

  // 번호 입력 받기(닫기 없음, 로그아웃만 가능)
  function ask(me, why) {
    const nv = naverPhone();
    const d = show(`<div class="ph-ic">📱</div><h2>휴대폰 번호를 입력해 주세요</h2>
      <p>${why || "출입 QR, 프로그램 신청 확인, 예전 기록 찾기에 꼭 필요해요. 한 번만 입력하면 돼요."}</p>
      <input class="ph-in" id="phIn" type="tel" inputmode="numeric" autocomplete="tel" placeholder="010-0000-0000" value="${esc2(ok(me.phone) ? fmt(me.phone) : nv)}">
      <div class="ph-err" id="phErr"></div>
      <button class="ph-go" id="phGo">저장하고 계속하기</button>
      <div class="ph-sub"><span></span><button type="button" data-act="logout" id="phOut">다른 계정으로 로그인</button></div>`);
    const inp = d.querySelector("#phIn"), err = d.querySelector("#phErr"), go = d.querySelector("#phGo");
    autoHyphen(inp); setTimeout(() => inp.focus(), 50);
    d.querySelector("#phOut").addEventListener("click", () => close());
    const submit = () => {
      const v = inp.value;
      if (!ok(v)) { err.textContent = "010으로 시작하는 휴대폰 번호 10~11자리를 입력해 주세요"; inp.focus(); return; }
      const typed = fmt(v);
      if (nv && dg(nv) !== dg(typed)) return pick(nv, typed, (c) => saveMe(me, c, nv), () => ask(me, "지금 쓰고 있는 휴대폰 번호를 다시 입력해 주세요."));
      saveMe(me, typed, nv);
    };
    go.addEventListener("click", submit);
    inp.addEventListener("keydown", (e) => { if (e.key === "Enter") submit(); });
  }

  async function saveMe(me, phone, nv) {
    const u = byId("users", me.id) || me;
    u.phone = fmt(phone); u.phoneAt = new Date().toISOString();
    if (nv) u.phoneNaverChecked = dg(nv) + "|" + dg(u.phone);
    try { save(); if (AH.remote && AH.remote.sync) await AH.remote.sync(); } catch (e) { console.error(e); toast("저장하지 못했어요. 다시 눌러 주세요", "err"); return ask(me); }
    close(); toast("휴대폰 번호를 저장했어요"); App.render();
  }

  function check() {
    if (open || sessionStorage.getItem("apthome_preview")) return;
    const mw = document.getElementById("modal"); if (mw && mw.innerHTML.trim()) return setTimeout(check, 1500); // 가입·연결 같은 다른 확인 창이 먼저
    const me = window.Session && Session.get && Session.get();
    if (!me || !AH._full) return;
    if (window.isAdmin && isAdmin(me)) return; // 총괄관리자는 묻지 않음
    if (!ok(me.phone)) return ask(me);
    const nv = naverPhone();
    const key = nv ? dg(nv) + "|" + dg(me.phone) : "";
    let pre = ""; try { pre = localStorage.getItem("ah_phchk") || ""; } catch {}
    if (nv && pre === key && me.phoneNaverChecked !== key) { const u = byId("users", me.id); if (u) { u.phoneNaverChecked = key; try { save(); } catch {} } return; }
    if (nv && dg(nv) !== dg(me.phone) && me.phoneNaverChecked !== key) {
      pick(nv, fmt(me.phone), (c) => saveMe(me, c, nv), () => ask(me, "지금 쓰고 있는 휴대폰 번호를 다시 입력해 주세요."));
    }
  }

  // 새로 가입할 때: 번호 형식 확인 + 네이버 번호와 다르면 확인
  const origSP = App.FORM.socialProfile;
  if (origSP) App.FORM.socialProfile = async function (e, form) {
    if (!ok(e.phone)) return toast("010으로 시작하는 휴대폰 번호를 정확히 입력해 주세요", "err");
    e.phone = fmt(e.phone);
    const nv = naverPhone();
    if (nv && dg(nv) !== dg(e.phone) && !e._phOk) {
      const vals = e;
      return pick(nv, e.phone, (c) => { vals.phone = c; vals._phOk = 1; try { localStorage.setItem("ah_phchk", dg(nv) + "|" + dg(c)); } catch {} App.FORM.socialProfile(vals, form); },
        () => { const i = document.querySelector('#spF input[name="phone"]'); if (i) { i.value = ""; i.focus(); } toast("지금 쓰는 휴대폰 번호를 다시 입력해 주세요"); });
    }
    return origSP.call(this, e, form);
  };

  const origRender = App.render;
  App.render = function () { const r = origRender.apply(this, arguments); setTimeout(check, 400); return r; };
  setTimeout(check, 1200);
  window.AHPhone = { check, ok, fmt };
})();
