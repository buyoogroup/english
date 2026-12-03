// 입장 QR. 입주민 휴대폰에 짧게 살아 있는 QR을 내주고(issue),
// 로그인한 관리자·강사가 찍으면(verify) 서명과 시간을 확인한 뒤 출입 기록을 남겨요.
// 같은 QR은 한 번만 쓸 수 있고, 입주민 화면은 status로 확인 결과를 받아요.
import { createClient } from "npm:@supabase/supabase-js@2";

const CORS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "content-type, apikey, authorization, x-client-info",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};
const json = (b: unknown, s = 200) => new Response(JSON.stringify(b), { status: s, headers: { ...CORS, "content-type": "application/json" } });
const low = (s: unknown) => String(s ?? "").trim().toLowerCase();
const clean = (v: unknown, n = 80) => String(v ?? "").replace(/[<>]/g, "").trim().slice(0, n);
const digits = (v: unknown) => String(v ?? "").replace(/\D/g, "").slice(0, 11);
const telFmt = (d: string) => d.length === 11 ? `${d.slice(0, 3)}-${d.slice(3, 7)}-${d.slice(7)}` : d.length === 10 ? `${d.slice(0, 3)}-${d.slice(3, 6)}-${d.slice(6)}` : d;
const kst = () => new Date(Date.now() + 9 * 3600e3).toISOString();
const LIFE = 40; // QR 한 장이 살아 있는 시간(초)

const b64u = (buf: ArrayBuffer) => btoa(String.fromCharCode(...new Uint8Array(buf))).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
let KEY: CryptoKey | null = null;
async function key(sb: any) {
  if (KEY) return KEY;
  const { data } = await sb.rpc("pass_secret");
  if (!data) throw new Error("서명 키가 없어요");
  KEY = await crypto.subtle.importKey("raw", new TextEncoder().encode(String(data)), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  return KEY;
}
async function sign(sb: any, s: string) { return b64u(await crypto.subtle.sign("HMAC", await key(sb), new TextEncoder().encode(s))).slice(0, 22); }
function same(a: string, b: string) { if (a.length !== b.length) return false; let r = 0; for (let i = 0; i < a.length; i++) r |= a.charCodeAt(i) ^ b.charCodeAt(i); return r === 0; }

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: CORS });
  const sb = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, { auth: { persistSession: false } });
  let b: any; try { b = await req.json(); } catch { return json({ error: "잘못된 요청이에요" }, 400); }

  // 누가 부르는지
  const token = (req.headers.get("authorization") || "").replace(/^Bearer\s+/i, "");
  const { data: au } = token ? await sb.auth.getUser(token) : { data: null as any };
  const email = low(au?.user?.email);
  if (!email) return json({ error: "로그인이 필요해요", code: "login" }, 401);
  const { data: us } = await sb.from("records").select("id,data").eq("col", "users");
  const all = (us || []) as any[];
  const me = all.find((x) => low(x.data.email) === email) || all.find((x) => (x.data.emails || []).map(low).includes(email));
  if (!me) return json({ error: "가입을 먼저 마쳐 주세요", code: "nouser" }, 403);
  const M = me.data;
  const { data: fixed } = await sb.rpc("admin_emails");
  const isAdmin = M.role === "admin" || (Array.isArray(fixed) && fixed.map(low).includes(email));
  const { data: aps } = await sb.from("records").select("id,data").eq("col", "apartments");
  const apts = (aps || []) as any[];
  const aptOf = (id: string) => apts.find((a) => a.id === id);
  const mainOf = (id: string) => String(aptOf(id)?.data?.parentApt || "") || id;
  // 이 단지에서 승인된 회원인지(본 단지 또는 추가 단지)
  const memberOf = (U: any, apt: string) => {
    if (U.aptId === apt && U.status === "approved") return { dong: U.dong, ho: U.ho, role: U.role };
    const m = (U.memberships || []).find((x: any) => x.aptId === apt && x.status === "approved");
    return m ? { dong: m.dong || U.dong, ho: m.ho || U.ho, role: m.role || U.role } : null;
  };

  if (b.op === "issue") {
    const apt = mainOf(clean(b.apt, 60) || M.aptId);
    if (!aptOf(apt)) return json({ error: "단지를 찾지 못했어요" }, 400);
    if (["blocked", "rejected"].includes(M.status)) return json({ error: "이용이 제한된 계정이에요. 커뮤니티 운영사(010-9465-0199)에 문의해 주세요" }, 403);
    if (!isAdmin && !memberOf(M, apt)) return json({ error: "운영사 승인 후 입장 QR을 쓸 수 있어요", code: "pending" }, 403);
    const exp = Math.floor(Date.now() / 1000) + LIFE;
    const nonce = b64u(crypto.getRandomValues(new Uint8Array(6)).buffer);
    const body = `${me.id}.${apt}.${exp}.${nonce}`;
    return json({ token: `AH1.${body}.${await sign(sb, body)}`, exp, nonce, life: LIFE });
  }

  if (b.op === "status") {
    const { data } = await sb.rpc("pass_get", { n: clean(b.nonce, 20), u: me.id });
    return json({ used: !!data, info: data || null });
  }

  if (b.op === "verify") {
    const raw = clean(b.token, 200);
    const p = raw.split(".");
    if (p.length !== 6 || p[0] !== "AH1") return json({ ok: false, reason: "아파트홈 입장 QR이 아니에요" });
    const [, uid, apt, expS, nonce, sig] = p;
    if (!same(sig, await sign(sb, `${uid}.${apt}.${expS}.${nonce}`))) return json({ ok: false, reason: "위조되었거나 손상된 QR이에요" });
    if (Number(expS) + 5 < Date.now() / 1000) return json({ ok: false, reason: "시간이 지난 QR이에요. 입주민 화면에서 새 QR을 보여 달라고 해 주세요" });
    // 찍는 사람 권한: 관리자, 또는 그 단지의 승인된 강사·관계자
    const staff = isAdmin || (() => { const m = memberOf(M, apt); return !!m && ["trainer", "staff", "admin"].includes(m.role || M.role); })();
    if (!staff) return json({ ok: false, reason: "이 단지 출입을 확인할 권한이 없어요" }, 403);
    const R = all.find((x) => x.id === uid);
    if (!R) return json({ ok: false, reason: "회원을 찾지 못했어요" });
    const U = R.data;
    const mem = memberOf(U, apt);
    if (!mem && U.role !== "admin") return json({ ok: false, reason: `${clean(U.name, 20)}님은 이 단지 승인 회원이 아니에요` });
    // 출입 시간 규칙(단지 운영 시간, 회원별 기간·시간)
    if (U.role !== "admin") {
      const { data: gr } = await sb.from("records").select("data").eq("col", "gateRules").eq("id", "gr_" + apt).maybeSingle();
      const R = gr?.data;
      if (R) {
        const d = new Date(Date.now() + 9 * 3600e3), date = d.toISOString().slice(0, 10), wd = "일월화수목금토"[d.getUTCDay()], nm = d.getUTCHours() * 60 + d.getUTCMinutes();
        const hm = (v: unknown) => { const m = /^(\d{1,2}):(\d{2})$/.exec(String(v || "")); return m ? Math.min(+m[1], 24) * 60 + Math.min(+m[2], 59) : -1; };
        const P = (R.people || {})[uid] || null;
        const nm2 = clean(U.name, 20);
        if (P && P.block) return json({ ok: false, reason: `${nm2}님은 출입이 잠시 멈춰 있어요` });
        if (P && P.from && date < P.from) return json({ ok: false, reason: `${nm2}님은 ${P.from}부터 출입할 수 있어요` });
        if (P && P.to && date > P.to) return json({ ok: false, reason: `${nm2}님 출입 기간(${P.to}까지)이 지났어요` });
        const days = String((P && P.days) || R.days || "");
        if (days && !days.includes(wd)) return json({ ok: false, reason: `오늘(${wd}요일)은 출입할 수 없는 날이에요` });
        const st = hm((P && P.start) || R.open), en = hm((P && P.end) || R.close);
        if (st >= 0 && en >= 0 && st !== en && !(st < en ? (nm >= st && nm < en) : (nm >= st || nm < en))) return json({ ok: false, reason: `출입 시간은 ${(P && P.start) || R.open}~${(P && P.end) || R.close}예요` });
      }
    }

    // 이용권과 신청 프로그램
    const today = kst().slice(0, 10);
    const { data: subs } = await sb.from("records").select("data").eq("col", "subscriptions").eq("user_id", uid);
    const sub = (subs || []).map((r: any) => r.data).filter((s: any) => s.status === "active" && String(s.end) >= today).sort((a: any, c: any) => String(c.end).localeCompare(String(a.end)))[0];
    const kids = apts.filter((a) => a.data?.parentApt === apt).map((a) => a.id);
    const phone = telFmt(digits(U.phone));
    let progs: string[] = [];
    if (phone.length >= 12) {
      const { data: la } = await sb.from("records").select("extra,data").eq("col", "liteApps").in("apt_id", [apt, ...kids]).eq("data->>phone", phone);
      const ids = [...new Set((la || []).filter((r: any) => ["applied", "confirmed", "paid"].includes(r.data.status)).map((r: any) => r.extra))];
      if (ids.length) {
        const { data: lp } = await sb.from("records").select("id,data").eq("col", "liteProgs").in("id", ids);
        progs = (lp || []).filter((r: any) => r.data.status !== "closed").map((r: any) => clean(r.data.name, 30)).slice(0, 4);
      }
    }

    // 오늘 마지막 기록을 보고 입장·퇴장을 번갈아
    const { data: ats } = await sb.from("records").select("data").eq("col", "attendance").eq("user_id", uid).eq("apt_id", apt).eq("data->>date", today);
    const last = (ats || []).map((r: any) => r.data).filter((d: any) => d && d.kind !== "class").sort((a: any, c: any) => String(c.time).localeCompare(String(a.time)))[0];
    const type = last && last.type === "입장" ? "퇴장" : "입장";
    const time = kst().slice(11, 16);
    const info = { type, time, by: clean(M.name, 20) };
    const { data: fresh } = await sb.rpc("pass_use", { n: nonce, u: uid, info });
    if (!fresh) return json({ ok: false, reason: "이미 한 번 찍은 QR이에요. 화면 캡처일 수 있으니 입주민 휴대폰에서 새 QR을 확인해 주세요" });

    const id = "at" + crypto.randomUUID().replace(/-/g, "").slice(0, 10);
    const rec = { id, aptId: apt, userId: uid, date: today, time, type, location: "커뮤니티센터", status: "확인완료", verified: true, by: me.id, byName: clean(M.name, 20), createdAt: new Date().toISOString() };
    const { error } = await sb.from("records").insert({ col: "attendance", id, apt_id: apt, user_id: uid, extra: me.id, data: rec });
    if (error) return json({ ok: false, reason: "기록을 저장하지 못했어요. 다시 찍어 주세요" }, 500);
    // 문 옆 출입 확인 화면에서 찍었으면 문을 열어요
    let opened = false;
    const gid = clean(b.gate, 40);
    if (gid) {
      const { data: g } = await sb.from("records").select("data").eq("col", "gates").eq("id", gid).maybeSingle();
      if (g && !g.data?.off && !g.data?.del && mainOf(String(g.data.aptId || "")) === apt) {
        const { data: c } = await sb.from("records").select("data").eq("col", "gateCmds").eq("id", "gc_" + gid).maybeSingle();
        const d = { seq: Number(c?.data?.seq || 0) + 1, at: Date.now(), ms: Number(g.data.ms || 1500), why: `${clean(U.name, 20)} ${type}`, by: me.id };
        const { error: ge } = await sb.from("records").upsert({ col: "gateCmds", id: "gc_" + gid, apt_id: g.data.aptId, user_id: null, extra: gid, data: d }, { onConflict: "col,id" });
        opened = !ge;
      }
    }

    // 수업 출석: 오늘 예약한 GX 수업(시작 1시간 전부터 끝날 때까지)과 확정된 PT(앞뒤 1시간)를 출석으로 바꿔요
    const classes: { title: string; time: string; kind: string }[] = [];
    if (type === "입장") {
      const mins = (s: string) => { const [h, m] = String(s || "0:0").split(":").map(Number); return (h || 0) * 60 + (m || 0); };
      const nowM = mins(time);
      const { data: gb } = await sb.from("records").select("id,data").eq("col", "gxBookings").eq("user_id", uid).eq("data->>date", today);
      const books = (gb || []).filter((r: any) => r.data.status === "booked");
      if (books.length) {
        const { data: pg } = await sb.from("records").select("id,data").eq("col", "programs").in("id", [...new Set(books.map((r: any) => r.data.programId))]);
        for (const r of books) {
          const p = (pg || []).find((x: any) => x.id === r.data.programId)?.data; if (!p) continue;
          const st = mins(p.time); const en = st + (Number(p.duration) || 60);
          if (nowM >= st - 60 && nowM <= en) {
            await sb.from("records").update({ data: { ...r.data, status: "attended", attendedAt: new Date().toISOString(), attendedBy: me.id } }).eq("col", "gxBookings").eq("id", r.id);
            classes.push({ title: clean(p.title, 30), time: String(p.time || ""), kind: "GX" });
          }
        }
      }
      const { data: pr } = await sb.from("records").select("id,data").eq("col", "ptRequests").eq("user_id", uid).eq("data->>date", today);
      for (const r of (pr || []).filter((x: any) => x.data.status === "confirmed")) {
        if (Math.abs(mins(r.data.time) - nowM) <= 60) {
          await sb.from("records").update({ data: { ...r.data, status: "done", attendedAt: new Date().toISOString(), attendedBy: me.id } }).eq("col", "ptRequests").eq("id", r.id);
          const tn = all.find((x) => x.id === r.data.trainerId)?.data?.name;
          classes.push({ title: "PT" + (tn ? " · " + clean(tn, 20) : ""), time: String(r.data.time || ""), kind: "PT" });
        }
      }
    }
    return json({
      classes, opened,
      ok: true, type, time,
      who: { name: clean(U.name, 20), dong: clean(mem?.dong, 10), ho: clean(mem?.ho, 10), apt: clean(aptOf(apt)?.data?.name, 40), role: mem?.role || U.role || "resident", outsider: U.aptId === apt && U.outsider === true },
      pass: sub ? { name: clean(sub.planName, 30), end: sub.end } : null,
      progs,
    });
  }

  return json({ error: "알 수 없는 요청이에요" }, 400);
});
