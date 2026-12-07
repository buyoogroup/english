// 아파트홈 알림: 꼭 필요한 알림만 휴대폰(웹 푸시)으로 보내요.
// - 알림 기록이 생기면 데이터베이스가 이 함수를 불러요(op: push).
// - 밤 9시~아침 8시는 보내지 않고 모았다가 아침에 한 번에 알려요(op: morning).
// - 아침에 관리자에게 하루 요약을 한 건 보내요(op: morning).
// - 저녁에 내일 수업 안내를 보내요(op: evening). 원데이는 전날, 매주 수업은 그달 첫 수업 전날만.
// 열쇠(VAPID_PRIVATE_JWK, VAPID_PUBLIC, NOTIFY_KEY)는 함수 비밀값에만 둬요.
import { createClient } from "npm:@supabase/supabase-js@2";

const CORS = { "Access-Control-Allow-Origin": "*", "Access-Control-Allow-Headers": "content-type, apikey, authorization, x-client-info", "Access-Control-Allow-Methods": "GET, POST, OPTIONS" };
const json = (b: unknown, s = 200) => new Response(JSON.stringify(b), { status: s, headers: { ...CORS, "content-type": "application/json" } });
const sb = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, { auth: { persistSession: false } });
const KEY = Deno.env.get("NOTIFY_KEY") || "";
const PUB = Deno.env.get("VAPID_PUBLIC") || "";
const PRIV = (() => { try { return JSON.parse(Deno.env.get("VAPID_PRIVATE_JWK") || "{}"); } catch { return {}; } })();
const SUBJ = "mailto:help@apt-home.co.kr";
const enc = new TextEncoder();
const kst = (t = Date.now()) => new Date(t + 9 * 3600e3);
const kday = (t = Date.now()) => kst(t).toISOString().slice(0, 10);

// ── 어떤 알림을 휴대폰으로 보낼지 (나머지는 앱 안 종 표시로만)
const PUSH = /^새 (커뮤니티 문의|민원|IT운영지원 문의)|새 가입 승인 요청|가입 승인 요청|확인 부탁드려요|강사 수업 확인 요청|맡은 수업이 연결됐어요|수업 연결 요청이 반려|이용권 입금 확인 요청|^새 주문|답변이 달렸어요|승인됐어요|승인되었|반이 바뀌었어요|자리가 나서|신청이 취소됐어요|내일 수업|첫 수업이 내일|PT가 (확정|취소)|PT 시간이 바뀌었|PT 예약 확정|관리자에 의해 취소|^어제 아파트홈|^밤사이|^새 강사 문의|^강사님께 새 질문|^수업 안내|^설문이 끝났어요|^설문 결과를 보냈어요/;
const quiet = () => { const h = kst().getUTCHours(); return h >= 21 || h < 8; };

// ── 웹 푸시 도우미 (RFC 8291 aes128gcm, VAPID ES256)
const b64u = (a: Uint8Array) => btoa(String.fromCharCode(...a)).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
const ub64 = (s: string) => { s = s.replace(/-/g, "+").replace(/_/g, "/"); while (s.length % 4) s += "="; return Uint8Array.from(atob(s), (c) => c.charCodeAt(0)); };
const cat = (...a: Uint8Array[]) => { const o = new Uint8Array(a.reduce((n, x) => n + x.length, 0)); let i = 0; for (const x of a) { o.set(x, i); i += x.length; } return o; };
async function hkdf(salt: Uint8Array, ikm: Uint8Array, info: Uint8Array, len: number) {
  const k = await crypto.subtle.importKey("raw", ikm, "HKDF", false, ["deriveBits"]);
  return new Uint8Array(await crypto.subtle.deriveBits({ name: "HKDF", hash: "SHA-256", salt, info }, k, len * 8));
}
async function encrypt(sub: any, text: string) {
  const ua = ub64(sub.keys.p256dh), auth = ub64(sub.keys.auth);
  const as = await crypto.subtle.generateKey({ name: "ECDH", namedCurve: "P-256" }, true, ["deriveBits"]) as CryptoKeyPair;
  const asPub = new Uint8Array(await crypto.subtle.exportKey("raw", as.publicKey));
  const uaKey = await crypto.subtle.importKey("raw", ua, { name: "ECDH", namedCurve: "P-256" }, false, []);
  const ecdh = new Uint8Array(await crypto.subtle.deriveBits({ name: "ECDH", public: uaKey }, as.privateKey, 256));
  const ikm = await hkdf(auth, ecdh, cat(enc.encode("WebPush: info\0"), ua, asPub), 32);
  const salt = crypto.getRandomValues(new Uint8Array(16));
  const cek = await hkdf(salt, ikm, enc.encode("Content-Encoding: aes128gcm\0"), 16);
  const nonce = await hkdf(salt, ikm, enc.encode("Content-Encoding: nonce\0"), 12);
  const key = await crypto.subtle.importKey("raw", cek, "AES-GCM", false, ["encrypt"]);
  const ct = new Uint8Array(await crypto.subtle.encrypt({ name: "AES-GCM", iv: nonce }, key, cat(enc.encode(text), new Uint8Array([2]))));
  const rs = new Uint8Array([0, 0, 16, 0]);
  return cat(salt, rs, new Uint8Array([asPub.length]), asPub, ct);
}
let signKey: CryptoKey | null = null;
async function vapid(endpoint: string) {
  if (!signKey) signKey = await crypto.subtle.importKey("jwk", { ...PRIV, ext: true, key_ops: ["sign"] }, { name: "ECDSA", namedCurve: "P-256" }, false, ["sign"]);
  const aud = new URL(endpoint).origin;
  const h = b64u(enc.encode(JSON.stringify({ typ: "JWT", alg: "ES256" })));
  const p = b64u(enc.encode(JSON.stringify({ aud, exp: Math.floor(Date.now() / 1000) + 12 * 3600, sub: SUBJ })));
  const sig = new Uint8Array(await crypto.subtle.sign({ name: "ECDSA", hash: "SHA-256" }, signKey, enc.encode(h + "." + p)));
  return `vapid t=${h}.${p}.${b64u(sig)}, k=${PUB}`;
}
async function sendTo(userId: string, msg: { title: string; body: string; url: string; tag?: string }) {
  const { data: subs } = await sb.from("records").select("id,data").eq("col", "pushSubs").eq("user_id", userId);
  let ok = 0;
  for (const s of subs || []) {
    const sub = s.data?.sub; if (!sub?.endpoint || !sub?.keys) continue;
    try {
      const body = await encrypt(sub, JSON.stringify(msg));
      const r = await fetch(sub.endpoint, { method: "POST", headers: { authorization: await vapid(sub.endpoint), "content-encoding": "aes128gcm", "content-type": "application/octet-stream", ttl: "86400", urgency: "high" }, body });
      if (r.status === 404 || r.status === 410) await sb.from("records").delete().eq("col", "pushSubs").eq("id", s.id);
      else if (r.ok) ok++;
    } catch (_e) { /* 한 기기가 실패해도 나머지는 계속 */ }
  }
  return ok;
}
const urlOf = (link: string) => /^\/[a-z]/.test(String(link || "")) ? String(link) : "/#/" + String(link || "home").replace(/^#?\/?/, "");
// 휴대폰 알림을 누르면 그 알림이 가리키는 일(문의 답장 창 등)이 바로 열리도록 알림 번호를 붙여요
const deepOf = (link: string, id: string) => { const u0 = urlOf(link); return u0.startsWith("/#/") && id ? "/?n=" + encodeURIComponent(id) + u0.slice(1) : u0; };
const titleOf = (t: string) => /^새 |승인 요청|입금 확인|^어제 아파트홈/.test(t) ? "아파트홈 관리" : "아파트홈";

// 알림 한 건을 기록으로 남겨요 (그러면 데이터베이스가 다시 push를 불러요)
async function addNoti(userId: string, text: string, link: string, from = "") {
  const id = crypto.randomUUID(), now = new Date().toISOString();
  await sb.from("records").insert({ col: "notifications", id, apt_id: null, user_id: userId, extra: from || null, data: { id, userId, from, text, link, read: false, createdAt: now } });
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: CORS });
  if (req.method === "GET") return json({ key: PUB });
  let b: any; try { b = await req.json(); } catch { return json({ error: "잘못된 요청이에요" }, 400); }

  // ── 휴대폰 알림 받기 등록·해제 (로그인한 사람)
  if (b.op === "sub" || b.op === "unsub") {
    const token = (req.headers.get("authorization") || "").replace(/^Bearer\s+/i, "");
    const { data: au } = token ? await sb.auth.getUser(token) : { data: null as any };
    const email = String(au?.user?.email || "").toLowerCase(); if (!email) return json({ error: "로그인이 필요해요" }, 401);
    const { data: us } = await sb.from("records").select("id,data").eq("col", "users");
    const u = (us || []).find((x: any) => String(x.data?.email || "").toLowerCase() === email || (x.data?.emails || []).map((e: string) => String(e).toLowerCase()).includes(email));
    if (!u) return json({ error: "가입을 먼저 마쳐 주세요" }, 403);
    const sub = b.sub || {}; if (!sub.endpoint || !/^https:\/\//.test(sub.endpoint)) return json({ error: "잘못된 구독이에요" }, 400);
    const id = "ps" + b64u(new Uint8Array(await crypto.subtle.digest("SHA-256", enc.encode(sub.endpoint)))).slice(0, 20);
    if (b.op === "unsub") { await sb.from("records").delete().eq("col", "pushSubs").eq("id", id); return json({ ok: true }); }
    const rec = { id, sub: { endpoint: sub.endpoint, keys: { p256dh: String(sub.keys?.p256dh || ""), auth: String(sub.keys?.auth || "") } }, ua: String(b.ua || "").slice(0, 120), createdAt: new Date().toISOString() };
    await sb.from("records").upsert({ col: "pushSubs", id, apt_id: null, user_id: u.id, extra: null, data: rec }, { onConflict: "col,id" });
    if (b.test) await sendTo(u.id, { title: "아파트홈", body: "휴대폰 알림이 켜졌어요. 중요한 소식만 알려 드릴게요.", url: "/#/home", tag: "welcome" });
    return json({ ok: true });
  }

  if (b.key !== KEY || !KEY) return json({ error: "권한이 없어요" }, 403);

  // ── 알림 한 건이 생겼을 때
  if (b.op === "push") {
    const { data: r } = await sb.from("records").select("id,user_id,data").eq("col", "notifications").eq("id", String(b.id || "")).maybeSingle();
    const n = r?.data; if (!n || n.read) return json({ ok: true, skip: "none" });
    const text = String(n.text || "");
    if (!PUSH.test(text)) return json({ ok: true, skip: "quietlevel" });
    if (quiet() && !/^밤사이/.test(text)) { await sb.from("records").update({ data: { ...n, pushLater: true } }).eq("col", "notifications").eq("id", r!.id); return json({ ok: true, later: true }); }
    const sent = await sendTo(String(r!.user_id || n.userId), { title: titleOf(text), body: text, url: deepOf(n.link, r!.id), tag: "n-" + r!.id });
    return json({ ok: true, sent });
  }

  // ── 아침: 밤사이 모인 알림 한 번에, 관리자 하루 요약
  if (b.op === "morning") {
    const since = new Date(Date.now() - 14 * 3600e3).toISOString();
    const { data: later } = await sb.from("records").select("id,user_id,data").eq("col", "notifications").eq("data->>pushLater", "true").gte("data->>createdAt", since);
    const by = new Map<string, any[]>();
    (later || []).filter((x: any) => !x.data?.read).forEach((x: any) => { const k = String(x.user_id || x.data?.userId); (by.get(k) || by.set(k, []).get(k)!).push(x.data); });
    let flushed = 0;
    if (!b.dry) for (const [uid, L] of by) { const first = L.sort((a, c) => String(c.createdAt).localeCompare(String(a.createdAt)))[0]; flushed += await sendTo(uid, { title: "아파트홈", body: L.length > 1 ? `밤사이 새 알림 ${L.length}건 · ${first.text}` : first.text, url: deepOf(first.link, first.id), tag: "night" }); }
    if (!b.dry) for (const x of later || []) await sb.from("records").update({ data: { ...x.data, pushLater: false } }).eq("col", "notifications").eq("id", x.id);

    // 관리자 요약 (어제 0시~오늘 0시, 한국 시간)
    const y0 = new Date(Date.parse(kday(Date.now() - 864e5) + "T00:00:00+09:00")).toISOString(), y1 = new Date(Date.parse(kday() + "T00:00:00+09:00")).toISOString();
    const { data: us } = await sb.from("records").select("id,data").eq("col", "users");
    const U = us || [];
    const newU = U.filter((x: any) => String(x.data?.createdAt || "") >= y0 && String(x.data?.createdAt || "") < y1).length;
    const pend = U.filter((x: any) => x.data?.status === "pending" || (x.data?.memberships || []).some((m: any) => m.status === "pending")).length;
    const { count: apps } = await sb.from("records").select("id", { count: "exact", head: true }).eq("col", "liteApps").gte("data->>createdAt", y0).lt("data->>createdAt", y1);
    const { data: cps } = await sb.from("records").select("data").eq("col", "complaints");
    const open = (cps || []).map((x: any) => x.data || {}).filter((c: any) => { const t = Array.isArray(c.thread) ? c.thread : []; const last = t.length ? t[t.length - 1].by : (c.reply ? "op" : "user"); if (c.kind === "coach" && last !== "op" && last !== "trainer" && Date.now() - Date.parse(c.lastUserAt || c.createdAt || 0) < 864e5) return false; return last === "user" || (c.status !== "완료" && !c.reply); }).length;
    const parts = [newU ? `새 가입 ${newU}명` : "", apps ? `새 신청 ${apps}건` : "", open ? `답장할 문의 ${open}건` : "", pend ? `승인 대기 ${pend}명` : ""].filter(Boolean);
    let digest = 0;
    if (b.dry) return json({ ok: true, dry: true, night: (later || []).length, parts });
    if (parts.length) {
      const { data: st } = await sb.from("records").select("data").eq("col", "settings").eq("id", "main").maybeSingle();
      const pick: string[] = Array.isArray(st?.data?.notiTo) && st!.data.notiTo.length ? st!.data.notiTo : U.filter((x: any) => x.data?.role === "admin").map((x: any) => x.id);
      for (const id of pick) { await addNoti(id, `어제 아파트홈: ${parts.join(" · ")}`, "admin/all"); digest++; }
    }
    return json({ ok: true, flushed, digest });
  }

  // ── 설문이 끝나면(마감 시각이 지나거나 관리자가 닫으면) 총괄관리자와 그 단지 관리자에게 결과 보고서 링크를 알려요
  if (b.op === "svSweep") {
    const nowK = kst(Date.now()).toISOString().slice(0, 16), agoK = kst(Date.now() - 3 * 864e5).toISOString().slice(0, 16), agoU = new Date(Date.now() - 3 * 864e5).toISOString();
    const { data: svs } = await sb.from("records").select("id,apt_id,data,updated_at").eq("col", "surveys");
    let sent = 0, marked = 0, reopened = 0; let users: any[] | null = null;
    for (const r of svs || []) {
      const S: any = r.data || {}, st = String(S.startAt || "").slice(0, 16), en = String(S.endAt || "").slice(0, 16);
      const started = !st || st <= nowK, ended = started && ((en && en <= nowK) || S.active === false);
      if (!ended) { if (S.doneNoticeAt) { await sb.from("records").update({ data: { ...S, doneNoticeAt: null } }).eq("col", "surveys").eq("id", r.id); reopened++; } continue; }
      if (S.doneNoticeAt) continue;
      const recent = (en && en >= agoK) || (S.active === false && String(r.updated_at || "") >= agoU);
      const now = new Date().toISOString();
      if (!recent || b.dry) { if (!b.dry) { await sb.from("records").update({ data: { ...S, doneNoticeAt: now, doneNoticeSilent: true } }).eq("col", "surveys").eq("id", r.id); marked++; } continue; }
      if (!users) { const { data: us } = await sb.from("records").select("id,data").eq("col", "users"); users = us || []; }
      const ap = String(r.apt_id || S.aptId || "");
      const isStaff = (d: any) => (d.status === "approved" && d.role === "staff" && d.aptId === ap) || (d.memberships || []).some((m: any) => m.status === "approved" && m.role === "staff" && m.aptId === ap);
      const to = users.filter((x: any) => x.data?.status !== "blocked" && (x.data?.role === "admin" || isStaff(x.data || {}))).map((x: any) => x.id);
      const { count } = await sb.from("records").select("id", { count: "exact", head: true }).eq("col", "surveyAnswers").eq("data->>surveyId", r.id);
      const n = (Number(S.imported?.total) || 0) + (count || 0);
      const title = String(S.title || "").replace(/\uFEFF/g, "").trim().slice(0, 50);
      await sb.from("records").update({ data: { ...S, doneNoticeAt: now } }).eq("col", "surveys").eq("id", r.id);
      for (const uid of to) { await addNoti(uid, `설문이 끝났어요: ${title} · 응답 ${n}명. 결과 보고서를 확인해 주세요`, `/r/${r.id}`); sent++; }
    }
    return json({ ok: true, sent, marked, reopened });
  }

  // ── 저녁: 내일 수업 안내 (원데이는 전날, 매주 수업은 그달 첫 수업 전날만)
  if (b.op === "evening") {
    const tm = kst(Date.now() + 864e5), M = tm.getUTCMonth() + 1, D = tm.getUTCDate(), WD = "일월화수목금토"[tm.getUTCDay()];
    const { data: ps } = await sb.from("records").select("id,apt_id,data").eq("col", "liteProgs");
    const targets: { p: any; first: boolean }[] = [];
    for (const r of ps || []) {
      const P = r.data || {}; if (P.hidden || P.status === "closed") continue;
      const sc = String(P.schedule || "");
      const dates = [...sc.matchAll(/(\d{1,2})\s*(?:월\s*|\/)(\d{1,2})\s*일?/g)].map((m) => [Number(m[1]), Number(m[2])]);
      if (dates.length) { if (dates.some(([m, d]) => m === M && d === D)) targets.push({ p: r, first: false }); continue; }
      const nm = String(P.name || "").match(/(^|[^0-9])(1[0-2]|[1-9])\s*월/); if (!nm || Number(nm[2]) !== M) continue;
      const days = new Set([...sc.replace(/\d+\s*월/g, " ").matchAll(/(^|[^가-힣])([월화수목금토일]+)(?:요일)?(?=[^가-힣]|$)/g)].flatMap((m) => m[2].split("")));
      if (!days.has(WD)) continue;
      // 그달에 이 요일 중 가장 이른 날이 내일인지
      let first = 0; for (let d = 1; d <= 31; d++) { const t = new Date(Date.UTC(tm.getUTCFullYear(), M - 1, d)); if (t.getUTCMonth() !== M - 1) break; if (days.has("일월화수목금토"[t.getUTCDay()])) { first = d; break; } }
      if (first === D) targets.push({ p: r, first: true });
    }
    if (!targets.length) return json({ ok: true, sent: 0, progs: 0 });
    const { data: us } = await sb.from("records").select("id,data").eq("col", "users");
    const byPhone = new Map((us || []).map((x: any) => [String(x.data?.phone || "").replace(/\D/g, ""), x.id]));
    // 한 사람에게 하루 한 번만: 내일 수업이 여러 개면 한 알림에 모아요 (같은 수업 중복 신청도 한 번)
    const per = new Map<string, { first: boolean; items: string[] }>();
    for (const { p, first } of targets) {
      const { data: la } = await sb.from("records").select("data").eq("col", "liteApps").eq("extra", p.id);
      const tmr = String(p.data?.schedule || "").match(/(\d{1,2}:\d{2})/);
      const label = `${String(p.data?.name || "").slice(0, 40)}${tmr ? " " + tmr[1] : ""}`;
      for (const a of (la || []).map((x: any) => x.data || {}).filter((a: any) => ["applied", "confirmed", "paid"].includes(a.status))) {
        const uid = byPhone.get(String(a.phone || "").replace(/\D/g, "")); if (!uid) continue;
        const o = per.get(uid) || { first: false, items: [] as string[] };
        if (!o.items.includes(label)) o.items.push(label);
        o.first = o.first || first; per.set(uid, o);
      }
    }
    if (b.dry) return json({ ok: true, dry: true, progs: targets.length, people: per.size });
    let sent = 0;
    for (const [uid, o] of per) { await addNoti(uid, `${o.first ? "이번 달 첫 수업이 내일이에요" : "내일 수업이 있어요"}: ${o.items[0]}${o.items.length > 1 ? ` 외 ${o.items.length - 1}개` : ""}`, "home"); sent++; }
    return json({ ok: true, sent });
  }

  return json({ error: "알 수 없는 요청이에요" }, 400);
});
