// 강사 홈과 내 정보에 "내 수업 신청자" 단추(누르면 /class 화면)
(function () {
  if (!window.App) return;
  const isTr = (u) => !!u && (["trainer", "staff"].includes(u.role) && u.status === "approved" || (u.memberships || []).some((m) => ["trainer", "staff"].includes(m.role) && m.status === "approved"));
  const st = document.createElement("style");
  st.textContent = `.cls-cta{display:flex;align-items:center;gap:14px;width:100%;text-align:left;padding:16px;margin:0 0 12px;border-radius:18px;background:#fff;border:1.5px solid #bfe0f6;text-decoration:none;color:#10263a;box-shadow:0 2px 10px rgba(23,132,209,.08)}
  .cls-cta .ic{flex:none;width:48px;height:48px;border-radius:14px;background:#e1f1fc;color:#1784d1;display:grid;place-items:center}
  .cls-cta b{display:block;font-size:18px}.cls-cta small{display:block;color:#4b5263;font-size:14.5px;word-break:keep-all}.cls-cta .grow{flex:1;min-width:0}
  .cls-duo{display:grid;grid-template-columns:1fr 1fr;gap:10px;margin:12px 0 10px}
  .cls-tile{display:flex;flex-direction:column;align-items:flex-start;gap:4px;padding:16px 14px;border-radius:18px;background:#fff;border:1.5px solid #bfe0f6;text-decoration:none;color:#10263a;box-shadow:0 2px 10px rgba(23,132,209,.08);min-height:126px}
  .cls-tile .ic{width:48px;height:48px;border-radius:14px;background:#e1f1fc;color:#1784d1;display:grid;place-items:center;margin-bottom:6px}
  .cls-tile b{font-size:18px;line-height:1.25}.cls-tile small{font-size:14px;color:#4b5263;word-break:keep-all}`;
  document.head.appendChild(st);
  const html = `<a class="cls-cta" href="/class"><span class="ic"><svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.9M16 3.1a4 4 0 0 1 0 7.8"/></svg></span><span class="grow"><b>내 수업 신청자 보기</b><small>신청한 분 이름·연락처·동호수를 한눈에 봐요</small></span><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#7a8191" stroke-width="2.4" stroke-linecap="round"><path d="m9 18 6-6-6-6"/></svg></a>`;
  const duo = `<div class="cls-duo"><a class="cls-tile" href="/class?qr=1"><span class="ic"><svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><path d="M14 14h3v3h-3zM20 14v.01M14 20h.01M17 20h4"/></svg></span><b>수업 출석 QR</b><small>보여 주거나 인쇄하기</small></a><a class="cls-tile" href="/class"><span class="ic"><svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.9M16 3.1a4 4 0 0 1 0 7.8"/></svg></span><b>내 수업 신청자</b><small>이름·연락처·동호수</small></a></div>`;
  function add() {
    const me = window.Session && Session.get && Session.get();
    if (!me || document.querySelector(".cls-cta,.cls-duo")) return;
    const full = (location.hash || "#/home").replace(/^#\/?/, "");
    if (full.startsWith("admin/lite") && window.isAdmin && isAdmin(me)) {
      const t = document.querySelector(".cls-slot") || document.querySelector(".a-main h1, main h1, .page-title, h1");
      if (t) t.insertAdjacentHTML(t.classList.contains("cls-slot") ? "afterbegin" : "afterend", html.replace("내 수업 신청자 보기", "강사별 신청자 화면").replace("신청한 분 이름·연락처·동호수를 한눈에 봐요", "강사 배정, 중복 확인, 강사 화면 미리보기를 한곳에서 해요"));
      return;
    }
    if (!isTr(me)) return;
    const h = full.split(/[/?]/)[0] || "home";
    if (h !== "home" && h !== "me") return;
    const pc = document.querySelector(".pass-cta"), anchor = (pc && (pc.closest(".qr-duo") || pc)) || document.querySelector(".page-title");
    if (!anchor) return;
    if (anchor.classList.contains("page-title")) anchor.insertAdjacentHTML("afterend", html); else anchor.insertAdjacentHTML("beforebegin", h === "home" ? duo : html);
  }
  const r = App.render;
  App.render = function () { const x = r.apply(this, arguments); setTimeout(add, 50); return x; };
  window.addEventListener("hashchange", () => setTimeout(add, 120));
  setTimeout(add, 1200);
})();
