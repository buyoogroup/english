// 프로그램 신청(신청 카드). 목록 보기는 누구나, 신청과 내역 조회는 로그인한 회원만.
// 이름·연락처·동·호는 입력값이 아니라 회원 정보에서 가져와요. 데이터베이스는 서버 키로만 만짐.
import { createClient } from "npm:@supabase/supabase-js@2";

const CORS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "content-type, apikey, authorization, x-client-info",
  "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
};
const json = (b: unknown, s = 200) => new Response(JSON.stringify(b), { status: s, headers: { ...CORS, "content-type": "application/json" } });
const clean = (v: unknown, n = 40) => String(v ?? "").replace(/[<>]/g, "").trim().slice(0, n);
// 총괄관리자가 아니면 번호는 가운데를 가려서 보내요(끝 4자리만)
const maskTel = (v: unknown) => { const d = String(v ?? "").replace(/\D/g, ""); return d.length >= 8 ? d.slice(0, 3) + "-****-" + d.slice(-4) : (d ? "****" : ""); };
// 중복 확인용 열쇠: 번호를 알 수 없게 바꾼 값
const PK_SALT = (Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") || "apthome").slice(-24);
const pkey = (v: unknown) => { let h = 2166136261; const s2 = PK_SALT + String(v ?? "").replace(/\D/g, ""); for (let i = 0; i < s2.length; i++) { h ^= s2.charCodeAt(i); h = Math.imul(h, 16777619) >>> 0; } return h.toString(36); };
const digits = (v: unknown) => String(v ?? "").replace(/\D/g, "").slice(0, 11);
// 010-0000-0000처럼 임시로 넣은 번호는 진짜 번호로 보지 않아요
const realTel = (v: unknown) => { const d = String(v ?? "").replace(/\D/g, ""); return d.length >= 10 && !/^01[0-9](\d)\1{6,7}$/.test(d); };
// 진짜 번호만 같은 사람으로 봐요 (010-0000-0000 같은 임시 번호는 제외)
const realPh = (v: unknown) => { const d = digits(v); return d.length >= 10 && !/^01\d(\d)\1{6,7}$/.test(d) ? d : ""; };
const telFmt = (d: string) => d.length === 11 ? `${d.slice(0, 3)}-${d.slice(3, 7)}-${d.slice(7)}` : d.length === 10 ? `${d.slice(0, 3)}-${d.slice(3, 6)}-${d.slice(6)}` : d;
const kstNow = () => new Date(Date.now() + 9 * 3600e3).toISOString().slice(0, 16);

// 신청 때 받는 운동 설문(assets/survey1.js와 같은 보기 목록)
const SV: Record<string, { m?: 1; r?: 1; o: string[] }> = {
  sports: { m: 1, r: 1, o: ["헬스·PT", "필라테스", "요가", "줌바·댄스", "스트레칭·체형교정", "골프", "어린이 체육", "기타"] },
  goal: { m: 1, r: 1, o: ["체중 관리", "체형·자세 교정", "통증 완화", "근력·체력 향상", "건강 유지", "스트레스 해소"] },
  exp: { r: 1, o: ["처음이에요", "조금 해 봤어요", "꾸준히 하고 있어요"] },
  gender: { r: 1, o: ["여성", "남성"] },
  age: { r: 1, o: ["10대", "20대", "30대", "40대", "50대", "60대", "70대 이상"] },
  job: { r: 1, o: ["사무직", "현장·기술직", "서비스·판매직", "자영업", "전문직", "주부", "학생", "은퇴·기타"] },
  days: { m: 1, r: 1, o: ["월", "화", "수", "목", "금", "토", "일"] },
  times: { m: 1, r: 1, o: ["새벽 (6~9시)", "오전 (9~12시)", "점심 (12~14시)", "오후 (14~18시)", "저녁 (18~21시)", "밤 (21시 이후)"] },
};
const SVT: Record<string, string> = { sports: "관심 있는 운동", goal: "운동하려는 이유", exp: "운동 경험", gender: "성별", age: "연령대", job: "하시는 일", days: "운동하기 좋은 요일", times: "운동하기 좋은 시간" };
function checkSurvey(raw: any): { ok: true; data: any } | { ok: false; error: string } {
  const src = raw && typeof raw === "object" ? raw : {};
  const out: any = {};
  for (const [k, d] of Object.entries(SV)) {
    const vals = ([] as unknown[]).concat(src[k] ?? []).map((v) => String(v)).filter((v) => d.o.includes(v));
    const uniq = [...new Set(vals)].slice(0, d.o.length);
    if (d.r && !uniq.length) return { ok: false, error: `설문 "${SVT[k]}"을(를) 골라 주세요` };
    if (uniq.length) out[k] = d.m ? uniq : uniq[0];
  }
  const memo = clean(src.memo, 100); if (memo) out.memo = memo;
  out.at = new Date().toISOString();
  return { ok: true, data: out };
}

// 직접 취소·변경 기간: 관리자가 프로그램마다 '취소·변경 마감'을 넣었을 때만 열려요(비우면 닫힘, 문의로만). noSelf면 늘 닫힘
function cutOf(p: any) { let v = String((p && p.changeUntil) || "").slice(0, 16); if (v.length === 10) v += "T23:59"; return v; }
function selfOk(p: any) { if (!p || p.noSelf) return false; const c = cutOf(p); return !!c && kstNow() <= c; }
// 마감을 넣었고 이미 지났으면 취소·변경 신청 자체를 받지 않아요
function lateOf(p: any) { const c = cutOf(p); return !!c && kstNow() > c; }
const md16 = (v: string) => v ? `${Number(v.slice(5, 7))}월 ${Number(v.slice(8, 10))}일${v.length > 10 ? " " + v.slice(11, 16) : ""}` : "";
function stateOf(p: any) {
  const now = kstNow();
  if (p.status === "closed") return "closed";
  if (p.applyStart && now < p.applyStart) return "soon";
  if (p.applyEnd && now > p.applyEnd) return "closed";
  if (p.max > 0 && (p.current || 0) >= p.max) return "full";
  return "open";
}

// 이름 머리글자 링크(최지영 → cjy, 김현수 → khs, 박진석 → pjs, 이민아 → lma)
const CHO = ["g", "k", "n", "d", "t", "r", "m", "b", "p", "s", "s", "", "j", "j", "c", "k", "t", "p", "h"];
const JUNG = ["a", "a", "y", "y", "e", "e", "y", "y", "o", "w", "w", "o", "y", "u", "w", "w", "w", "y", "e", "u", "i"];
const SUR: Record<string, string> = { "이": "l", "리": "l", "임": "l", "림": "l", "박": "p", "유": "y", "류": "r", "오": "o", "우": "w", "안": "a", "엄": "e" };
function nameSlug(name: string): string {
  const t = String(name || "").replace(/\s+/g, "");
  if (/^[A-Za-z]+$/.test(t)) return t.toLowerCase().slice(0, 8);
  let out = "";
  [...t].forEach((ch, i) => {
    const c = ch.charCodeAt(0) - 0xac00;
    if (c < 0 || c > 11171) return;
    if (i === 0 && SUR[ch]) { out += SUR[ch]; return; }
    const cho = Math.floor(c / 588), jung = Math.floor((c % 588) / 28);
    out += i === 0 && cho === 0 ? "k" : (CHO[cho] || JUNG[jung] || "");
  });
  return /^[a-z]{2,8}$/.test(out) ? out : "";
}
Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: CORS });
  const sb = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, { auth: { persistSession: false } });
  const url = new URL(req.url);

  if (req.method === "GET") {
    // 짧은 주소(apt-home.co.kr/xx)로 단지 찾기: 새로 만든 단지도 바로 돼요
    const code = clean(url.searchParams.get("code"), 12).toLowerCase();
    if (code) {
      if (!/^[a-z0-9]{1,12}$/.test(code)) return json({ id: "" });
      const { data: rs } = await sb.from("records").select("id").eq("col", "apartments").eq("data->>short", code).limit(1);
      return json({ id: rs && rs[0] ? rs[0].id : "" });
    }
    // 강사 전용 가입 짧은 링크(apt-home.co.kr/j/코드): 단지만 알려 주고 개인정보는 주지 않아요
    const inv = clean(url.searchParams.get("inv"), 20);
    if (inv) {
      if (!/^[A-Za-z0-9]{2,20}$/.test(inv)) return json({ apt: "" });
      let { data: ir } = await sb.from("records").select("id,data").eq("col", "invites").eq("id", inv).maybeSingle();
      if (!ir && inv !== inv.toLowerCase()) ({ data: ir } = await sb.from("records").select("id,data").eq("col", "invites").eq("id", inv.toLowerCase()).maybeSingle());
      const I = ir?.data, live = I && I.status !== "cancelled" && !I.usedBy && Date.parse(I.exp || 0) > Date.now();
      return json({ apt: live ? I.aptId : "", code: live ? ir.id : "", name: live ? clean(I.name, 20) : "", role: I?.role || "trainer" });
    }
    const apt = clean(url.searchParams.get("apt"), 60);
    if (!apt) return json({ error: "단지를 찾지 못했어요" }, 400);
    const { data: a } = await sb.from("records").select("data").eq("col", "apartments").eq("id", apt).maybeSingle();
    if (!a) return json({ error: "단지를 찾지 못했어요" }, 404);
    const { data: ps } = await sb.from("records").select("data").eq("col", "liteProgs").eq("apt_id", apt);
    const A = a.data;
    let pay = A.payTo === "own" && A.bankAccount ? { bank: A.bankName || "", account: A.bankAccount, holder: A.bankHolder || "" } : null;
    if (!pay) {
      const { data: st } = await sb.from("records").select("data").eq("col", "settings").eq("id", "main").maybeSingle();
      const S = st?.data || {}; if (S.bankAccount) pay = { bank: S.bankName || "", account: S.bankAccount, holder: S.bankHolder || "" };
    }
    // 강사 소개: 프로그램에 지정된 강사(여러 명 가능), 없으면 이름이 같은 이 단지 강사. 공개 동의했거나 운영사가 소개 이미지를 올린 강사만
    const vis = (ps || []).map((r: any) => r.data).filter((p: any) => !p.hidden);
    const tidsP = (p: any) => (Array.isArray(p.trainerIds) && p.trainerIds.length ? p.trainerIds : p.trainerId ? [p.trainerId] : []).map(String);
    const needT = vis.some((p: any) => tidsP(p).length || String(p.instructor || "").trim());
    const trMap: Record<string, any> = {}; const tidOf: Record<string, string[]> = {};
    if (needT) {
      const { data: us0 } = await sb.from("records").select("id,data").eq("col", "users");
      const U0 = (us0 || []) as any[];
      const isTr = (V: any) => (V.status === "approved" && V.aptId === apt && V.role === "trainer") || (V.memberships || []).some((m: any) => m.aptId === apt && m.role === "trainer" && m.status === "approved");
      const nzN = (v: unknown) => String(v || "").replace(/\s|강사|선생님?|트레이너|코치/g, "").toLowerCase();
      const pub = (r: any) => { const V = r.data || {}; if (!(V.publicOk || V.profileImg)) return null;
        const arr = (x: any, n: number) => (Array.isArray(x) ? x : []).filter((v: any) => typeof v === "string" && /^https:\/\//.test(v)).slice(0, n);
        const ph = typeof V.photo === "string" && /^https:\/\//.test(V.photo) ? V.photo : (arr(V.photos, 1)[0] || "");
        return { id: r.id, name: clean(V.name, 20), photo: ph, gallery: arr(V.gallery, 4), kinds: (Array.isArray(V.specialties) ? V.specialties : V.specialty ? [V.specialty] : []).slice(0, 4).map((k: any) => clean(k, 20)),
          years: clean(V.years, 12), edu: clean(V.edu, 160), cert: clean(V.cert, 200), career: clean(V.career, 400), bio: clean(V.bio, 400), img: typeof V.profileImg === "string" && /^https:\/\//.test(V.profileImg) ? V.profileImg : "" }; };
      for (const p of vis) {
        let rs = tidsP(p).map((id: string) => U0.find((x) => x.id === id)).filter(Boolean);
        if (!rs.length && nzN(p.instructor)) rs = U0.filter((x) => isTr(x.data) && nzN(x.data.name) && (nzN(p.instructor).includes(nzN(x.data.name)) || nzN(x.data.name).includes(nzN(p.instructor)))).slice(0, 1);
        const ids: string[] = [];
        for (const r of rs) { const t = trMap[r.id] || pub(r); if (t) { trMap[r.id] = t; ids.push(r.id); } }
        tidOf[p.id] = ids;
      }
    }
    const progs = vis.map((p: any) => ({ tids: tidOf[p.id] || [], chg: selfOk(p) ? md16(cutOf(p)) : lateOf(p) ? "late|" + md16(cutOf(p)) : "no",
      id: p.id, name: p.name, group: p.group || "", opt: p.opt || "", instructor: p.instructor || "", info: p.instructorInfo || "", schedule: p.schedule || "",
      max: p.max || 0, current: p.current || 0, price: p.price || 0, image: p.image || "", imgPos: clean(p.imgPos, 20), images: p.images || [],
      applyStart: p.applyStart || "", applyEnd: p.applyEnd || "", type: p.type || "GX", needCode: !!p.code,
      reapply: !!p.reapply, renewEnd: p.reapply && Array.isArray(p.renewFrom) && p.renewFrom.length ? String(p.renewEnd || "") : "", category: p.category || "", state: stateOf(p), sort: p.sort ?? 0, createdAt: p.createdAt || "", survey: p.survey || "",
    })).sort((x: any, y: any) => (x.sort - y.sort) || String(y.createdAt).localeCompare(String(x.createdAt)));
    return json({
      apt: { id: apt, name: A.name, image: A.image || "", notice: A.liteNotice?.text || "", noticeImages: A.liteNotice?.images || [],
        openChat: A.openChatEnabled && A.openChatUrl ? A.openChatUrl : "", pay },
      programs: progs, trainers: trMap, now: kstNow(),
    });
  }

  let b: any; try { b = await req.json(); } catch { return json({ error: "잘못된 요청이에요" }, 400); }

  // 출석 QR을 찍은 사람이 아직 로그인 전일 때: 어느 단지 수업인지만 알려 줘서 가입 화면에서 단지가 미리 골라져 있게 해요
  if (b && b.op === "atInfo") {
    const code = String(b.code || "").replace(/[^A-Za-z0-9]/g, "").slice(0, 40);
    if (code.length < 8) return json({ ok: false });
    const { data: qr } = await sb.from("records").select("data").eq("col", "atCodes").eq("data->>code", code).limit(1);
    const q = qr && qr[0] ? qr[0].data || {} : null;
    if (!q) return json({ ok: false });
    const { data: ar } = await sb.from("records").select("data").eq("col", "apartments").eq("id", String(q.aptId || "")).maybeSingle();
    return json({ ok: true, aptId: String(q.aptId || ""), aptName: clean(ar?.data?.name, 40), kind: String(q.kind || "class") });
  }

  // 문 열림 장치(자동문 옆 작은 장치)가 "열어라" 명령을 기다리는 곳. 장치 열쇠로만 들어와요(회원 로그인 없음)
  if (b && b.op === "gatePoll") {
    const gid = clean(b.gate, 40), key = String(b.key || "").slice(0, 80);
    if (!gid || key.length < 16) return json({ ok: false, error: "장치 정보가 없어요" }, 400);
    const { data: g } = await sb.from("records").select("data").eq("col", "gates").eq("id", gid).maybeSingle();
    const h = [...new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(key)))].map((x) => x.toString(16).padStart(2, "0")).join("");
    if (!g || g.data?.keyHash !== h || g.data?.off) return json({ ok: false, error: "등록되지 않은 장치예요" }, 403);
    const last = Number(g.data?.seenAt || 0);
    if (Date.now() - last > 60e3) await sb.from("records").update({ data: { ...g.data, seenAt: Date.now(), fw: clean(b.fw, 20) } }).eq("col", "gates").eq("id", gid);
    const mySeq = Number(b.seq || 0), until = Date.now() + Math.min(Math.max(Number(b.wait || 20), 0), 25) * 1000;
    while (true) {
      const { data: c } = await sb.from("records").select("data").eq("col", "gateCmds").eq("id", "gc_" + gid).maybeSingle();
      const seq = Number(c?.data?.seq || 0);
      if (seq !== mySeq) {
        const fresh = Date.now() - Number(c?.data?.at || 0) < 15e3;
        return json({ ok: true, seq, open: fresh && mySeq > 0 ? Math.min(Math.max(Number(c?.data?.ms || 1500), 300), 10000) : 0 });
      }
      if (Date.now() > until) return json({ ok: true, seq, open: 0 });
      await new Promise((r) => setTimeout(r, 600));
    }
  }

  // 로그인 확인과 이 단지 회원 정보
  const low = (s: unknown) => String(s || "").trim().toLowerCase();
  const token = (req.headers.get("authorization") || "").replace(/^Bearer\s+/i, "");
  const { data: au } = token ? await sb.auth.getUser(token) : { data: null as any };
  const email = low(au?.user?.email);
  // 화면에서 난 오류를 모아 두는 곳 (관리자 오류 기록에서 봐요). 로그인 전 오류도 받아요
  const saveErr = async (who: any) => {
    const ip = String(req.headers.get("x-forwarded-for") || req.headers.get("cf-connecting-ip") || "").split(",")[0].trim().slice(0, 45);
    const since = new Date(Date.now() - 10 * 60e3).toISOString();
    const { count } = await sb.from("records").select("id", { count: "exact", head: true }).eq("col", "errLogs").gte("updated_at", since).eq("data->>ip", ip);
    if ((count || 0) > 40) return json({ ok: true, skip: true });
    const at = new Date().toISOString();
    const d = { at, kind: clean(b.kind, 20), msg: clean(b.msg, 400), code: clean(b.code, 40), detail: clean(b.detail, 600), batch: (Array.isArray(b.batch) ? b.batch : []).slice(0, 40).map((x: any) => clean(x, 80)),
      url: clean(b.url, 300), ua: clean(req.headers.get("user-agent"), 200), ver: clean(b.ver, 40), ip, uid: who?.id || "", name: clean(who?.data?.name, 20), role: clean(who?.data?.role, 12), apt: clean(who?.data?.aptId, 60), email: who ? "" : email.replace(/^(..).*@/, "$1…@") };
    await sb.from("records").insert({ col: "errLogs", id: "er_" + crypto.randomUUID(), data: d, updated_at: at });
    if (Math.random() < 0.05) { const old = new Date(Date.now() - 30 * 864e5).toISOString(); await sb.from("records").delete().eq("col", "errLogs").lt("updated_at", old); }
    return json({ ok: true });
  };
  if (b && b.op === "errLog" && !email) return await saveErr(null);
  if (!email) return json({ error: "로그인이 필요해요", code: "login" }, 401);
  const apt = clean(b.apt, 60);
  const { data: us } = await sb.from("records").select("id,data").eq("col", "users");
  const all = (us || []) as any[];
  let u: any = all.find((x) => low(x.data.email) === email) || all.find((x) => (x.data.emails || []).map(low).includes(email));
  // 아파트홈에 가입하지 않은 방문객(택배·공사·지인)도 방문 등록은 할 수 있어요. 이름·전화는 그때 적어요
  if (!u && b && (b.op === "visit" || b.op === "visitStatus") && au?.user?.id) u = { id: "guest_" + au.user.id, data: { name: clean(b.name, 20), phone: digits(b.phone), status: "guest", guest: true } };
  if (b && b.op === "errLog") return await saveErr(u || null);
  // 전용 가입 링크(강사 한 분 한 분): 링크에 담긴 번호표로 미리 넣어 둔 이름·연락처·단지를 가입 화면에 채워 줘요
  if (b && (b.op === "invGet" || b.op === "invClaim")) {
    const tk = clean(b.token, 40);
    const { data: ir } = tk ? await sb.from("records").select("id,data").eq("col", "invites").eq("id", tk).maybeSingle() : { data: null as any };
    const I = ir?.data || null;
    if (!I || I.status === "cancelled") return json({ error: "가입 링크를 찾지 못했어요. 운영사에 새 링크를 받아 주세요", code: "noinv" }, 404);
    if (Date.parse(I.exp || 0) < Date.now()) return json({ error: "가입 링크 기간이 지났어요. 운영사에 새 링크를 받아 주세요", code: "noinv" }, 410);
    const { data: ar } = await sb.from("records").select("data").eq("col", "apartments").eq("id", I.aptId).maybeSingle();
    if (b.op === "invGet") {
      if (I.usedBy) return json({ ok: true, used: true, name: I.name });
      // 짧은 링크(이름 머리글자)는 짐작할 수 있어서 번호는 끝 4자리만 알려 줘요. 승인은 가입 때 적은 번호가 맞아야 돼요
      return json({ ok: true, name: I.name, phoneTail: digits(I.phone).slice(-4), role: I.role || "trainer", aptId: I.aptId, aptName: clean(ar?.data?.name, 40), affiliation: I.affiliation || "" });
    }
    // invClaim: 가입을 마친 뒤 부르면 번호가 같을 때만 바로 강사로 승인하고 프로필 사진·경력을 붙여요
    if (!u) return json({ error: "가입을 먼저 마쳐 주세요", code: "nouser" }, 403);
    const V = u.data || {};
    if (I.usedBy && I.usedBy !== u.id) return json({ error: "이미 사용한 가입 링크예요", code: "used" }, 409);
    const noPh = !digits(I.phone);
    if (noPh) {
      // 번호 없이 만든 링크: 가입할 때 적은 번호를 그대로 받아요. 대신 이름이 링크의 이름과 같아야 하고, 처음 가입한 한 분만 쓸 수 있어요
      const nn = (v: unknown) => clean(v, 20).replace(/\s/g, "");
      if (digits(V.phone).length < 10) return json({ error: "휴대폰 번호를 먼저 적어 주세요", code: "phone" }, 400);
      if (nn(V.name) !== nn(I.name)) return json({ error: `이 링크는 ${clean(I.name, 20)} 강사님 전용이에요. 가입할 때 이름을 ${clean(I.name, 20)}(으)로 적어 주세요`, code: "name" }, 400);
    } else if (digits(V.phone).slice(-8) !== digits(I.phone).slice(-8)) return json({ error: "가입할 때 적은 휴대폰 번호가 링크에 등록된 번호와 달라요. 운영사가 확인한 뒤 승인해 드릴게요", code: "phone" }, 400);
    const now = new Date().toISOString(), ap = String(I.aptId);
    const photos = [...new Set([...(Array.isArray(V.photos) ? V.photos : []), ...(I.photo ? [I.photo] : [])])];
    const ms = (Array.isArray(V.memberships) ? V.memberships : []).filter((m: any) => !(m && m.aptId === ap));
    const nd: any = { ...V, name: V.name || I.name, role: "trainer", requestedRole: "trainer", status: "approved", aptId: ap, memberships: ms, approvedAt: now, approvedBy: "invite:" + (I.by || ""), autoApproved: true,
      affiliation: V.affiliation || I.affiliation || "", photo: V.photo || I.photo || "", photos, profileCard: I.photo || V.profileCard || "",
      cert: V.cert || I.cert || "", career: V.career || I.career || "", specialty: V.specialty || I.specialty || "", trainerProfileAt: V.trainerProfileAt || now, invite: tk };
    const { error } = await sb.from("records").update({ data: nd, apt_id: ap, updated_at: now }).eq("col", "users").eq("id", u.id);
    if (error) return json({ error: "승인 처리를 저장하지 못했어요. 잠시 뒤 다시 열어 주세요" }, 500);
    const pub = { id: u.id, name: nd.name, role: "trainer", status: "approved", aptId: ap, apts: [ap], photo: nd.photo, photos, bio: nd.bio || "", cert: nd.cert, career: nd.career, specialty: nd.specialty, memberships: [], trainerType: V.trainerType || "" };
    const { data: pr } = await sb.from("records").select("id,data").eq("col", "pubprofiles").eq("id", u.id).maybeSingle();
    if (pr) await sb.from("records").update({ data: { ...pr.data, ...pub }, apt_id: ap, updated_at: now }).eq("col", "pubprofiles").eq("id", u.id);
    else await sb.from("records").insert({ col: "pubprofiles", id: u.id, apt_id: ap, user_id: u.id, data: pub });
    await sb.from("records").update({ data: { ...I, usedBy: u.id, usedAt: now, ...(noPh ? { phone: digits(V.phone), phoneFrom: "signup" } : {}) } }).eq("col", "invites").eq("id", tk);
    // 같은 분께 만든 다른 링크(번호·단지가 같은 것)도 함께 닫아요
    const { data: sib } = await sb.from("records").select("id,data").eq("col", "invites");
    for (const r of (sib || []).filter((r: any) => !noPh && r.id !== tk && !r.data?.usedBy && r.data?.aptId === I.aptId && digits(r.data?.phone).slice(-8) === digits(I.phone).slice(-8))) await sb.from("records").update({ data: { ...r.data, usedBy: u.id, usedAt: now, closedBy: tk } }).eq("col", "invites").eq("id", r.id);
    // 가입 전에 미리 정해 둔 체험 회원 배정(otPend)을 바로 넣어요. 그사이 다른 강사로 바뀐 회원은 그대로 둬요
    let pendN = 0;
    for (const pd of (Array.isArray(I.otPend) ? I.otPend : []).slice(0, 10)) {
      const kind = pd?.kind === "p" ? "p" : pd?.kind === "h" ? "h" : "", pid = clean(pd?.progId, 80);
      if (!kind || !pid) continue;
      const ids = new Set((Array.isArray(pd.appIds) ? pd.appIds : []).map((x: unknown) => clean(x, 80)));
      const { data: pas } = await sb.from("records").select("id,data").eq("col", "liteApps").eq("extra", pid);
      for (const A of (pas || []).filter((r: any) => ids.has(r.id))) {
        const D = A.data || {}, old = D.ot?.[kind] || {};
        if (old.tid) continue;
        const side = { ...old, tid: u.id, assignedAt: now, assignedBy: "invite:" + tk, log: [...(Array.isArray(old.log) ? old.log : []), { at: now, by: u.id, name: clean(nd.name, 20), act: "배정 " + clean(nd.name, 20) + " (가입 링크로 가입하며 자동 배정)" }].slice(-1000) };
        const { error: pe } = await sb.from("records").update({ data: { ...D, ot: { ...(D.ot || {}), [kind]: side } } }).eq("col", "liteApps").eq("id", A.id);
        if (!pe) pendN++;
      }
    }
    if (pendN) { const nid = crypto.randomUUID(); await sb.from("records").insert({ col: "notifications", id: nid, apt_id: null, user_id: u.id, extra: u.id, data: { id: nid, userId: u.id, from: u.id, text: `체험 회원 ${pendN}명이 배정돼 있어요. 연락하고 체험 날짜를 잡아 주세요`, link: "/ot", read: false, createdAt: now } }); }
    const ops = all.filter((x) => x.data?.role === "admin" && x.data?.status !== "blocked").map((x) => x.id);
    const ntx = clean(`${clean(nd.name, 20)} 강사님이 전용 가입 링크로 가입했어요 (${clean(ar?.data?.name, 40)}, 번호 확인돼서 바로 승인${pendN ? `, 체험 회원 ${pendN}명 자동 배정` : ""})`, 160);
    const nrows = [...new Set(ops)].filter((id) => id !== u.id).map((id) => { const nid = crypto.randomUUID(); return { col: "notifications", id: nid, apt_id: null, user_id: id, extra: u.id, data: { id: nid, userId: id, from: u.id, text: ntx, link: "admin/members", read: false, createdAt: now } }; });
    if (nrows.length) await sb.from("records").insert(nrows);
    return json({ ok: true, name: nd.name, aptName: clean(ar?.data?.name, 40), otAssigned: pendN });
  }
  if (!u) return json({ error: "가입을 먼저 마쳐 주세요", code: "nouser" }, 403);
  const U = u.data;
  const tidsOfP = (P: any): string[] => (Array.isArray(P?.trainerIds) && P.trainerIds.length ? P.trainerIds : P?.trainerId ? [P.trainerId] : []).map(String);
  if (["blocked", "rejected"].includes(U.status)) return json({ error: "이용이 제한된 계정이에요. 커뮤니티 운영사(010-9465-0199)에 문의해 주세요", code: "blocked" }, 403);
  const isAdmin = U.role === "admin";
  // 단지 월별 시간표 이미지: 총괄관리자와 그 단지 관리자(staff)가 올리고 바꾸고 뺄 수 있어요. 이전 사진 주소는 기록으로 남겨요
  if (b.op === "ttSet") {
    const ap = clean(b.aptId, 60), mon = String(b.month || "");
    const stA = new Set<string>([...(U.role === "staff" && U.status === "approved" && U.aptId ? [U.aptId] : []), ...(U.memberships || []).filter((m: any) => m.role === "staff" && m.status === "approved").map((m: any) => m.aptId)]);
    if (!ap || !(isAdmin || stA.has(ap))) return json({ error: "총괄관리자나 이 단지 관리자만 올릴 수 있어요" }, 403);
    if (!/^20\d{2}-(0[1-9]|1[0-2])$/.test(mon)) return json({ error: "달을 골라 주세요" }, 400);
    const url = String(b.url || "");
    const pre = `https://xkicsybvfksuknbdvrrn.supabase.co/storage/v1/object/public/media/tt/${ap}/`;
    if (!b.del && !(url.startsWith(pre) && url.length < 300 && /^[\w\-./:]+$/.test(url))) return json({ error: "사진 주소가 올바르지 않아요" }, 400);
    const { data: ar } = await sb.from("records").select("id,data").eq("col", "apartments").eq("id", ap).maybeSingle();
    if (!ar) return json({ error: "단지를 찾지 못했어요" }, 404);
    const A = ar.data || {}, tt = { ...(A.tt || {}) }, old = tt[mon] || {}, now = new Date().toISOString();
    const prev = [...(old.url ? [{ url: old.url, at: old.at || "", name: old.name || "" }] : []), ...(Array.isArray(old.prev) ? old.prev : [])].slice(0, 20);
    tt[mon] = { url: b.del ? "" : url, at: now, by: u.id, name: clean(U.name, 20), prev };
    const { error } = await sb.from("records").update({ data: { ...A, tt } }).eq("col", "apartments").eq("id", ap);
    if (error) return json({ error: "저장하지 못했어요. 잠시 뒤 다시 해 주세요" }, 500);
    return json({ ok: true, tt });
  }
  // 가입 링크에 '가입하면 바로 넣을 체험 회원 배정'을 붙여 둬요(총괄관리자만). 같은 프로그램·종목은 새로 붙인 것으로 바꿔요
  if (b.op === "invPend") {
    if (!isAdmin) return json({ error: "총괄관리자만 할 수 있어요" }, 403);
    const code = clean(b.code, 40);
    const { data: ir } = code ? await sb.from("records").select("id,data").eq("col", "invites").eq("id", code).maybeSingle() : { data: null as any };
    const I = ir?.data; if (!I) return json({ error: "가입 링크를 찾지 못했어요" }, 404);
    if (I.usedBy) return json({ error: "이미 가입을 마친 링크예요. 강사 배정 화면에서 바로 넣어 주세요", code: "used" }, 409);
    if (I.status === "cancelled" || Date.parse(I.exp || 0) < Date.now()) return json({ error: "쓸 수 없는 링크예요. 새 링크를 만들어 주세요" }, 410);
    const kind = b.kind === "p" ? "p" : b.kind === "h" ? "h" : "", pid = clean(b.progId, 80);
    if (!kind || !pid) return json({ error: "프로그램과 종목을 골라 주세요" }, 400);
    const { data: P } = await sb.from("records").select("id,apt_id,data").eq("col", "liteProgs").eq("id", pid).maybeSingle();
    if (!P || String(P.apt_id || P.data?.aptId || "") !== String(I.aptId)) return json({ error: "이 링크의 단지 프로그램이 아니에요" }, 400);
    const want = [...new Set((Array.isArray(b.appIds) ? b.appIds : []).map((x: unknown) => clean(x, 80)).filter(Boolean))].slice(0, 300);
    const { data: pas } = await sb.from("records").select("id").eq("col", "liteApps").eq("extra", pid);
    const have = new Set((pas || []).map((r: any) => r.id));
    const appIds = want.filter((x) => have.has(x));
    const otPend = [...(Array.isArray(I.otPend) ? I.otPend : []).filter((x: any) => !(x?.progId === pid && x?.kind === kind)), ...(appIds.length ? [{ progId: pid, kind, appIds, at: new Date().toISOString(), by: u.id }] : [])];
    const { error } = await sb.from("records").update({ data: { ...I, otPend } }).eq("col", "invites").eq("id", code);
    if (error) return json({ error: "저장하지 못했어요. 잠시 뒤 다시 해 주세요" }, 500);
    return json({ ok: true, n: appIds.length, missing: want.length - appIds.length });
  }
  // 강사 전용 가입 링크 만들기: 이름·휴대폰·단지·소속을 미리 넣어 둔 짧은 링크
  if (b.op === "invMake" || b.op === "invList" || b.op === "invCancel") {
    const stA = new Set<string>([...(U.role === "staff" && U.status === "approved" && U.aptId ? [U.aptId] : []), ...(U.memberships || []).filter((m: any) => m.role === "staff" && m.status === "approved").map((m: any) => m.aptId)]);
    if (!isAdmin && !stA.size) return json({ error: "관리자만 만들 수 있어요" }, 403);
    const { data: ivs } = await sb.from("records").select("id,data").eq("col", "invites");
    const mineI = (ivs || []).filter((r: any) => isAdmin || stA.has(r.data?.aptId));
    if (b.op === "invList") return json({ ok: true, list: mineI.map((r: any) => ({ code: r.id, name: r.data?.name, phone: telFmt(digits(r.data?.phone)), aptId: r.data?.aptId, affiliation: r.data?.affiliation || "", exp: r.data?.exp, usedAt: r.data?.usedAt || "", status: r.data?.status || "", createdAt: r.data?.createdAt || "" })).sort((x: any, y: any) => String(y.createdAt).localeCompare(String(x.createdAt))).slice(0, 50) });
    if (b.op === "invCancel") {
      const r0 = mineI.find((r: any) => r.id === clean(b.code, 20)); if (!r0) return json({ error: "링크를 찾지 못했어요" }, 404);
      await sb.from("records").update({ data: { ...r0.data, status: "cancelled", cancelledAt: new Date().toISOString(), cancelledBy: u.id } }).eq("col", "invites").eq("id", r0.id);
      return json({ ok: true });
    }
    const ap = clean(b.aptId, 60), nm = clean(b.name, 20), ph = digits(b.phone);
    if (!nm) return json({ error: "이름을 적어 주세요" }, 400);
    const noPhone = isAdmin && b.noPhone === true && !ph;
    if (!noPhone && !/^01\d{8,9}$/.test(ph)) return json({ error: "휴대폰 번호를 정확히 적어 주세요" }, 400);
    if (!ap || !(isAdmin || stA.has(ap))) return json({ error: "단지를 골라 주세요" }, 400);
    const ex = noPhone ? null : all.find((x) => digits(x.data?.phone).slice(-8) === ph.slice(-8) && x.data?.status !== "blocked");
    // 같은 분(번호·단지가 같음)께 이미 쓸 수 있는 링크가 있으면 새로 만들지 않고 그 링크를 다시 알려 줘요
    const live = (ivs || []).find((r: any) => r.data?.status !== "cancelled" && !r.data?.usedBy && Date.parse(r.data?.exp || 0) > Date.now() && r.data?.aptId === ap && (noPhone ? !digits(r.data?.phone) && clean(r.data?.name, 20) === nm : digits(r.data?.phone).slice(-8) === ph.slice(-8)));
    if (live) return json({ ok: true, code: live.id, link: `https://apt-home.co.kr/j/${live.id}`, again: true, exists: ex ? { name: clean(ex.data?.name, 20), role: ex.data?.role } : null });
    // 링크 끝 글자: 관리자가 적은 영문(예: cjy) 또는 이름 머리글자(최지영 → cjy). 겹치면 뒤에 숫자를 붙여요
    const taken = (c: string) => (ivs || []).some((r: any) => String(r.id).toLowerCase() === c);
    const want = String(b.slug || "").trim().toLowerCase();
    if (want && !/^[a-z][a-z0-9]{1,11}$/.test(want)) return json({ error: "링크 끝 글자는 영문 소문자와 숫자로 2~12자만 쓸 수 있어요" }, 400);
    if (want && taken(want)) return json({ error: "이미 쓰고 있는 링크예요. 다른 글자로 적어 주세요", code: "slug" }, 409);
    const base = want || nameSlug(nm);
    let code = "";
    if (base) for (let k = 1; k < 100 && !code; k++) { const c = k === 1 ? base : base + k; if (!taken(c)) code = c; }
    if (!code) { const ABC = "abcdefghijkmnpqrstuvwxyz23456789"; for (let t = 0; t < 8 && !code; t++) { const c = Array.from(crypto.getRandomValues(new Uint8Array(6))).map((n) => ABC[n % ABC.length]).join(""); if (!taken(c)) code = c; } }
    if (!code) return json({ error: "링크를 만들지 못했어요. 다시 눌러 주세요" }, 500);
    const now = new Date().toISOString();
    const I = { id: code, name: nm, phone: ph, role: "trainer", aptId: ap, affiliation: clean(b.affiliation, 40), specialty: clean(b.specialty, 20), photo: /^https:\/\//.test(String(b.photo || "")) ? clean(b.photo, 300) : "", exp: new Date(Date.now() + 30 * 864e5).toISOString(), by: u.id, byName: clean(U.name, 20), createdAt: now };
    const { error } = await sb.from("records").insert({ col: "invites", id: code, data: I });
    if (error) return json({ error: "링크를 만들지 못했어요. 다시 눌러 주세요" }, 500);
    return json({ ok: true, code, link: `https://apt-home.co.kr/j/${code}`, exists: ex ? { name: clean(ex.data?.name, 20), role: ex.data?.role } : null });
  }
  // 개인정보 열람·복사 기록: 관리자 화면에서 가린 번호를 보거나 여러 명 번호를 복사하면 남겨요
  if (b.op === "piiLog") {
    const L = (Array.isArray(b.list) ? b.list : []).slice(0, 50), now = new Date().toISOString();
    const rows = L.map((x: any) => { const id = crypto.randomUUID(); return { col: "piiLogs", id, apt_id: null, user_id: u.id, extra: null, data: { id, by: u.id, name: clean(U.name, 20), role: clean(U.role, 12), act: ["view", "copy", "call"].includes(String(x?.act)) ? String(x.act) : "view", n: Math.max(1, Math.min(500, Number(x?.n) || 1)), what: clean(x?.what, 60), page: clean(x?.page, 40), at: /^\d{4}-/.test(String(x?.at || "")) ? String(x.at).slice(0, 30) : now, savedAt: now } }; });
    if (rows.length) await sb.from("records").insert(rows);
    return json({ ok: true, n: rows.length });
  }
  // 문자 발송용 명단: 총괄관리자만. 가입 회원과 프로그램 신청 기록(커뮤니티웰에서 넘어온 기록 포함)을 단지별 전화번호로 묶어 한 분당 한 줄로 줘요.
  // mode "count"는 단지별 인원만(개인정보 없음), mode "get"은 명단을 주고 누가 언제 받았는지 기록을 남겨요
  if (b.op === "smsList") {
    if (!isAdmin) return json({ error: "총괄관리자만 받을 수 있어요" }, 403);
    const all = async (col: string, cols: string) => {
      const out: any[] = [];
      for (let f = 0; f < 30000; f += 1000) {
        const { data, error } = await sb.from("records").select(cols).eq("col", col).range(f, f + 999);
        if (error) throw error;
        out.push(...(data || []));
        if (!data || data.length < 1000) break;
      }
      return out;
    };
    let us: any[] = [], aps: any[] = [], las: any[] = [];
    try { [us, aps, las] = await Promise.all([all("users", "id,apt_id,data"), all("apartments", "id,data"), all("liteApps", "id,apt_id,data")]); }
    catch (_e) { return json({ error: "명단을 불러오지 못했어요. 잠시 뒤 다시 해 주세요" }, 500); }
    const aptName = new Map(aps.map((r: any) => [String(r.id), clean(r.data?.name, 40)]));
    const M = new Map<string, any>();
    const slot = (apt: string, ph: string) => {
      const k = apt + "|" + ph.slice(-8);
      let x = M.get(k);
      if (!x) { x = { apt, ph: "", name: "", dong: "", ho: "", joined: false, outsider: false, n: 0, last: "", cw: false, ah: false, t: "" }; M.set(k, x); }
      return x;
    };
    const apps = las.map((r: any) => ({ id: String(r.id), apt: String(r.apt_id || r.data?.aptId || ""), D: r.data || {} }))
      .sort((x: any, y: any) => String(x.D.createdAt || "").localeCompare(String(y.D.createdAt || "")));
    for (const A of apps) {
      const ph = digits(A.D.phone); if (ph.length < 10 || !A.apt) continue;
      const x = slot(A.apt, ph), at = String(A.D.createdAt || "");
      x.n++; if (at > x.last) x.last = at;
      if (A.id.startsWith("cwl")) x.cw = true; else x.ah = true;
      if (!x.joined) { if (clean(A.D.name, 20)) x.name = clean(A.D.name, 20); x.ph = ph; }
      if (clean(A.D.dong, 10)) x.dong = clean(A.D.dong, 10);
      if (clean(A.D.ho, 10)) x.ho = clean(A.D.ho, 10);
    }
    for (const r of us) {
      const D = r.data || {}, role = String(D.role || "");
      if (!["resident", "outsider", "user", ""].includes(role)) continue;
      const apt = String(D.aptId || r.apt_id || ""), ph = digits(D.phone);
      if (ph.length < 10 || !apt) continue;
      const x = slot(apt, ph);
      x.joined = true; x.ph = ph; x.outsider = D.outsider === true || role === "outsider";
      if (clean(D.name, 20)) x.name = clean(D.name, 20);
      if (clean(D.dong, 10)) x.dong = clean(D.dong, 10);
      if (clean(D.ho, 10)) x.ho = clean(D.ho, 10);
    }
    const list = [...M.values()].filter((x) => aptName.has(x.apt));
    const sum: Record<string, { name: string; total: number; joined: number; unjoined: number }> = {};
    for (const x of list) { const s0 = sum[x.apt] || (sum[x.apt] = { name: aptName.get(x.apt) || "", total: 0, joined: 0, unjoined: 0 }); s0.total++; if (x.joined) s0.joined++; else s0.unjoined++; }
    const people = new Set(list.map((x) => x.ph.slice(-8))).size, unPeople = new Set(list.filter((x) => !x.joined).map((x) => x.ph.slice(-8))).size;
    const { count: prev } = await sb.from("records").select("id", { count: "exact", head: true }).eq("col", "piiLogs").eq("user_id", u.id).eq("data->>act", "sms");
    const summary = Object.entries(sum).map(([id, v]) => ({ id, ...v })).sort((a, z) => z.total - a.total);
    if (b.mode !== "get") return json({ ok: true, summary, people, unPeople, prev: prev || 0 });
    const want = clean(b.apt, 60), onlyUn = b.only === "unjoined";
    const num = (v: string) => { const n = parseInt(String(v).replace(/\D/g, ""), 10); return isNaN(n) ? 1e9 : n; };
    const rows = list.filter((x) => (want === "all" || x.apt === want) && (!onlyUn || !x.joined))
      .sort((a, z) => (aptName.get(a.apt) || "").localeCompare(aptName.get(z.apt) || "", "ko") || Number(a.joined) - Number(z.joined) || num(a.dong) - num(z.dong) || num(a.ho) - num(z.ho) || a.name.localeCompare(z.name, "ko"))
      .map((x) => ({ apt: aptName.get(x.apt) || "", name: x.name, phone: telFmt(x.ph), dong: x.dong, ho: x.ho, kind: x.outsider ? "외부" : "입주민", joined: x.joined, n: x.n, last: x.last.slice(0, 10), src: x.cw && x.ah ? "커뮤니티웰+아파트홈" : x.cw ? "커뮤니티웰" : x.ah ? "아파트홈" : "" }));
    if (want !== "all" && !aptName.has(want)) return json({ error: "단지를 다시 골라 주세요" }, 400);
    const now = new Date().toISOString(), id = crypto.randomUUID();
    const { error: le } = await sb.from("records").insert({ col: "piiLogs", id, apt_id: want === "all" ? null : want, user_id: u.id, extra: null, data: { id, by: u.id, name: clean(U.name, 20), role: clean(U.role, 12), act: "sms", n: rows.length, what: `문자 발송용 명단 · ${want === "all" ? "전체 단지" : aptName.get(want)} · ${onlyUn ? "미가입만" : "전체"}`, page: "admin/all", at: now, savedAt: now } });
    if (le) return json({ error: "받은 기록을 남기지 못해 명단을 드리지 않았어요. 잠시 뒤 다시 해 주세요" }, 500);
    return json({ ok: true, rows, nth: (prev || 0) + 1, at: now, by: clean(U.name, 20) });
  }
  if (b.op === "errLogs") {
    if (!isAdmin) return json({ error: "총괄관리자만 볼 수 있어요" }, 403);
    const { data: es } = await sb.from("records").select("id,data").eq("col", "errLogs").order("updated_at", { ascending: false }).limit(300);
    return json({ ok: true, logs: (es || []).map((r: any) => ({ id: r.id, ...r.data })) });
  }
  // 묶음 단지(예: 같은 아파트의 유아 프로그램)는 본 단지 회원도 회원으로 봐요
  const { data: apRow } = await sb.from("records").select("data").eq("col", "apartments").eq("id", apt).maybeSingle();
  const parent = String(apRow?.data?.parentApt || "");
  const same = (id: string) => id === apt || (!!parent && id === parent);
  const mem = same(U.aptId) ? { dong: U.dong, ho: U.ho, role: U.role, status: U.status }
    : (U.memberships || []).find((m: any) => same(m.aptId) && m.status !== "rejected");
  // 외부 회원(이 아파트에 살지 않는 분): 동·호 대신 사는 동네만 받아요
  const outsider = same(U.aptId) && U.outsider === true;
  const RG = U.region || {};
  const regionTxt = clean(RG.text || [String(RG.sido || "").replace(/광역시|특별시|특별자치시/, ""), RG.gu, RG.dong].filter(Boolean).join(" "), 40);
  const prof = { name: clean(U.name, 20), phone: telFmt(digits(U.phone)), dong: outsider ? "" : clean(mem?.dong, 10), ho: outsider ? "" : clean(mem?.ho, 10), status: mem?.status || U.status || "", role: mem?.role || U.role || "resident", outsider, region: outsider ? regionTxt : "" };
  const missing: string[] = [];
  if (prof.name.length < 2) missing.push("이름");
  if (digits(prof.phone).length < 10) missing.push("휴대폰 번호");
  if (!isAdmin && prof.role === "resident" && same(U.aptId) && U.recheck === true) missing.push("입주민·외부 회원 확인");
  else if (!isAdmin && prof.role === "resident" && outsider && !regionTxt) missing.push("사는 동네");
  else if (!isAdmin && prof.role === "resident" && !outsider && (!prof.dong || !prof.ho)) missing.push("동·호수");
  const member = !!mem || isAdmin;
  const me = { ...prof, member, missing, admin: isAdmin, mkt: U.mktConsent === true };

  if (b.op === "me") return json({ me });

  // 계정 합치기 뒤 본인 이메일 고르기 (관리자가 두 계정을 합친 분에게 한 번 물어봐요)
  if (b.op === "pickEmail") {
    const { data: ur } = await sb.from("records").select("id,data").eq("col", "users").eq("id", u.id).maybeSingle();
    const D = ur?.data || {}, opts = ((D.pickEmail?.options || []) as string[]).map(low);
    const pick = low(b.email);
    if (!ur || !opts.length) return json({ error: "확인할 이메일이 없어요" }, 400);
    if (!opts.includes(pick)) return json({ error: "목록에 있는 이메일을 골라 주세요" }, 400);
    // 지금 로그인한 이메일은 계속 로그인되게 남겨 둬요
    const keepLogin = email !== pick ? [email] : [];
    const nd: any = { ...D, email: pick, emails: keepLogin, emailPickedAt: new Date().toISOString() };
    delete nd.pickEmail;
    const { error } = await sb.from("records").update({ data: nd, updated_at: new Date().toISOString() }).eq("col", "users").eq("id", u.id);
    if (error) return json({ error: "저장하지 못했어요" }, 500);
    return json({ ok: true, email: pick });
  }

  // 강사: 수강생에게 번호 공개 동의 (본인 회원 정보에 기록)
  if (b.op === "telConsent") {
    const { data: ur } = await sb.from("records").select("id,data").eq("col", "users").eq("id", u.id).maybeSingle();
    if (!ur) return json({ error: "회원 정보를 찾지 못했어요" }, 404);
    if (!ur.data?.telOpen) { const { error } = await sb.from("records").update({ data: { ...ur.data, telOpen: { at: new Date().toISOString(), ver: 1, from: "class" } }, updated_at: new Date().toISOString() }).eq("col", "users").eq("id", u.id); if (error) return json({ error: "저장하지 못했어요" }, 500); }
    return json({ ok: true });
  }

  // 운영자에게 알림: 설정에서 고른 운영자(없으면 총괄관리자 모두) + 그 단지 단지관리자
  const notifyOps = async (apId: string, text: string, ex: any = null) => {
    const { data: st } = await sb.from("records").select("data").eq("col", "settings").eq("id", "main").maybeSingle();
    const pick: string[] = Array.isArray(st?.data?.notiTo) ? st!.data.notiTo : [];
    const to = new Set<string>();
    all.forEach((x: any) => {
      const d = x.data || {};
      if (pick.length ? pick.includes(x.id) : d.role === "admin") to.add(x.id);
      if ((d.memberships || []).some((m: any) => m.aptId === apId && m.role === "staff" && m.status === "approved") || (d.role === "staff" && d.aptId === apId && d.status === "approved")) to.add(x.id);
    });
    to.delete(u.id);
    const now = new Date().toISOString();
    const rows = [...to].map((id) => { const nid = crypto.randomUUID(); return { col: "notifications", id: nid, apt_id: null, user_id: id, extra: u.id, data: { ...(ex || {}), id: nid, userId: id, from: u.id, text, link: (ex && ex.link) || "admin/complaints", read: false, createdAt: now } }; });
    if (rows.length) await sb.from("records").insert(rows);
  };

  // 알림 한 건 넣기 (서버에서 넣은 알림도 휴대폰 알림 장치가 바로 받아요)
  const addNotis = async (ids: string[], text: string, link: string) => {
    const now = new Date().toISOString();
    const rows = [...new Set(ids)].filter((id) => id && id !== u.id).map((id) => { const nid = crypto.randomUUID(); return { col: "notifications", id: nid, apt_id: null, user_id: id, extra: u.id, data: { id: nid, userId: id, from: u.id, text: clean(text, 160), link, read: false, createdAt: now } }; });
    if (rows.length) await sb.from("records").insert(rows);
  };
  // 수업 강사 찾기: 담당 강사로 지정돼 있으면 그 사람, 아니면 이 단지 강사 중 이름이 같은 사람
  const trOf = (V: any, ap: string) => (V.status === "approved" && V.aptId === ap && V.role === "trainer") || (V.memberships || []).some((m: any) => m.aptId === ap && m.role === "trainer" && m.status === "approved");
  const nzT = (v: unknown) => String(v || "").replace(/\s|강사|선생님?|트레이너|코치/g, "").toLowerCase();
  const teachersOf = (P: any, ap: string) => {
    const ids0 = tidsOfP(P); if (ids0.length) return ids0.map((id: string) => all.find((x) => x.id === id)).filter(Boolean);
    const k = nzT(P.instructor); if (k.length < 2) return [];
    return all.filter((x) => trOf(x.data || {}, ap) && [nzT(x.data?.name), nzT(x.data?.affiliation)].some((y) => y.length >= 2 && (k.includes(y) || y.includes(k))));
  };
  const KIND_T: Record<string, string> = { complaint: "새 민원", community: "새 커뮤니티 문의", it: "새 IT운영지원 문의", trainer: "새 강사 문의" };
  // 문의 대화 (예전 답변만 있는 문의도 대화로)
  const threadOf = (D: any) => Array.isArray(D.thread) && D.thread.length ? D.thread.slice() : (D.reply ? [{ by: "op", name: D.repliedByName || "", text: D.reply, at: D.repliedAt || D.createdAt }] : []);


  // 강사 열쇠: 같은 단지에서 같은 강사면 같은 값 (강사 계정이 있으면 계정, 없으면 이름)
  const tkeyOf = (P: any, ap: string, pid = "") => { let t: any = null; try { t = teachersOf(P, ap)[0]; } catch (_e) { t = null; } if (t && t.id) return "u" + t.id; const k = nzT(P.instructor); return k.length >= 2 ? "n" + k : "p" + pid; };
  const tnameOf = (P: any, ap: string) => { let t: any = null; try { t = teachersOf(P, ap)[0]; } catch (_e) { t = null; } return clean(t?.data?.name || P.instructor || "", 20); };
  const h12 = async (v: string) => [...new Uint8Array(await crypto.subtle.digest("SHA-1", new TextEncoder().encode(v)))].map((x) => x.toString(16).padStart(2, "0")).join("").slice(0, 12);
  // 대표이사 직인(정산 내역서용): 총괄관리자만, 서버 기록에서 꺼내 줘요 (공개 파일에 두지 않아요)
  if (b.op === "seal") {
    if (!isAdmin) return json({ error: "총괄관리자만 쓸 수 있어요" }, 403);
    const { data: sr } = await sb.from("records").select("data").eq("col", "assets").eq("id", "seal_sunrise").maybeSingle();
    return json({ ok: true, png: String(sr?.data?.png || "") });
  }
  // ===== 출입 통제: 문 열림 장치·출입 시간 규칙·방문객 =====
  const staffOf = (ap: string) => isAdmin || (U.role === "staff" && U.aptId === ap && U.status === "approved") || (U.memberships || []).some((m: any) => m.aptId === ap && m.role === "staff" && m.status === "approved");
  const memOf = (V: any, ap: string) => (V.aptId === ap && V.status === "approved") ? { dong: V.dong, ho: V.ho, role: V.role } : ((V.memberships || []).find((m: any) => m.aptId === ap && m.status === "approved") || null);
  const rnd = (n: number) => { const abc = "ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnpqrstuvwxyz23456789", r = crypto.getRandomValues(new Uint8Array(n)); return [...r].map((x) => abc[x % abc.length]).join(""); };
  const kNow = () => { const d = new Date(Date.now() + 9 * 3600e3); return { date: d.toISOString().slice(0, 10), time: d.toISOString().slice(11, 16), wd: "일월화수목금토"[d.getUTCDay()], m: d.getUTCHours() * 60 + d.getUTCMinutes() }; };
  const hm = (v: unknown) => { const m = /^(\d{1,2}):(\d{2})$/.exec(String(v || "")); return m ? Math.min(+m[1], 24) * 60 + Math.min(+m[2], 59) : -1; };
  const getRules = async (ap: string) => { const { data } = await sb.from("records").select("data").eq("col", "gateRules").eq("id", "gr_" + ap).maybeSingle(); return data?.data || null; };
  // 이 회원이 지금 들어갈 수 있는 시간인지: 단지 운영 시간 + 회원별 기간·시간
  const accessOk = async (V: any, uid: string, ap: string) => {
    if (V.role === "admin") return { ok: true };
    const R = await getRules(ap); if (!R) return { ok: true };
    const k = kNow(), P = (R.people || {})[uid] || null;
    if (P && P.block) return { ok: false, reason: "출입이 잠시 멈춰 있어요. 관리사무소에 문의해 주세요" };
    if (P && P.from && k.date < P.from) return { ok: false, reason: `${P.from}부터 출입할 수 있어요` };
    if (P && P.to && k.date > P.to) return { ok: false, reason: `출입 기간(${P.to}까지)이 지났어요. 관리사무소에 문의해 주세요` };
    const days = String((P && P.days) || R.days || "");
    if (days && !days.includes(k.wd)) return { ok: false, reason: `오늘(${k.wd}요일)은 출입할 수 없는 날이에요` };
    const st = hm((P && P.start) || R.open), en = hm((P && P.end) || R.close);
    if (st >= 0 && en >= 0 && st !== en) { const inT = st < en ? (k.m >= st && k.m < en) : (k.m >= st || k.m < en); if (!inT) return { ok: false, reason: `출입 시간은 ${(P && P.start) || R.open}~${(P && P.end) || R.close}예요` }; }
    return { ok: true };
  };
  // 문 열기 명령 넣기 (문 장치가 1초 안에 받아서 열어요)
  const openGate = async (gid: string, why: string, ms = 0) => {
    if (!gid) return false;
    const { data: g } = await sb.from("records").select("data").eq("col", "gates").eq("id", gid).maybeSingle(); if (!g || g.data?.off) return false;
    const { data: c } = await sb.from("records").select("data").eq("col", "gateCmds").eq("id", "gc_" + gid).maybeSingle();
    const d = { seq: Number(c?.data?.seq || 0) + 1, at: Date.now(), ms: ms || Number(g.data?.ms || 1500), why: clean(why, 60), by: u.id };
    const { error } = await sb.from("records").upsert({ col: "gateCmds", id: "gc_" + gid, apt_id: g.data.aptId, user_id: null, extra: gid, data: d }, { onConflict: "col,id" });
    return !error;
  };
  const gatesOf = async (ap: string) => { const { data } = await sb.from("records").select("id,data").eq("col", "gates").eq("apt_id", ap); return (data || []).filter((g: any) => !g.data?.del); };

  if (b.op === "gateAdmin") {
    const ap = clean(b.apt, 60); if (!staffOf(ap)) return json({ error: "단지 관리자만 할 수 있어요" }, 403);
    const act = String(b.act || "list");
    if (act === "add") {
      const name = clean(b.name, 30) || "커뮤니티센터 출입문", id = "gt" + rnd(10), key = rnd(32);
      const h = [...new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(key)))].map((x) => x.toString(16).padStart(2, "0")).join("");
      const { error } = await sb.from("records").insert({ col: "gates", id, apt_id: ap, user_id: null, extra: ap, data: { id, aptId: ap, name, keyHash: h, ms: 1500, createdAt: new Date().toISOString(), by: u.id } });
      if (error) return json({ error: "만들지 못했어요" }, 500);
      return json({ ok: true, id, key });
    }
    const gid = clean(b.gate, 40);
    if (act !== "list") {
      const { data: g } = await sb.from("records").select("data").eq("col", "gates").eq("id", gid).maybeSingle();
      if (!g || g.data?.aptId !== ap) return json({ error: "장치를 찾지 못했어요" }, 404);
      if (act === "test") return json({ ok: await openGate(gid, "관리자 시험 열기") });
      if (act === "del") { await sb.from("records").update({ data: { ...g.data, del: true, off: true, delAt: new Date().toISOString() } }).eq("col", "gates").eq("id", gid); return json({ ok: true }); }
      if (act === "set") { const nd = { ...g.data, name: clean(b.name, 30) || g.data.name, ms: Math.min(Math.max(Number(b.ms || g.data.ms || 1500), 300), 10000), off: b.off === true }; await sb.from("records").update({ data: nd }).eq("col", "gates").eq("id", gid); return json({ ok: true }); }
      if (act === "rekey") { const key = rnd(32); const h = [...new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(key)))].map((x) => x.toString(16).padStart(2, "0")).join(""); await sb.from("records").update({ data: { ...g.data, keyHash: h } }).eq("col", "gates").eq("id", gid); return json({ ok: true, id: gid, key }); }
    }
    const L = (await gatesOf(ap)).map((g: any) => ({ id: g.id, name: g.data.name, ms: g.data.ms || 1500, off: !!g.data.off, seen: Number(g.data.seenAt || 0), fw: g.data.fw || "" }));
    const R = await getRules(ap);
    const ids = Object.keys((R && R.people) || {});
    const people = ids.map((id) => { const V = all.find((x: any) => x.id === id)?.data || {}; const mm = memOf(V, ap) || {}; return { id, name: clean(V.name, 20), dong: clean(mm.dong || V.dong, 10), ho: clean(mm.ho || V.ho, 10), ...(R.people[id] || {}) }; });
    return json({ ok: true, gates: L, rules: R ? { open: R.open || "", close: R.close || "", days: R.days || "" } : { open: "", close: "", days: "" }, people, now: Date.now() });
  }

  if (b.op === "gateRules") {
    const ap = clean(b.apt, 60); if (!staffOf(ap)) return json({ error: "단지 관리자만 할 수 있어요" }, 403);
    const R = (await getRules(ap)) || { aptId: ap, people: {} };
    const okT = (v: unknown) => /^\d{1,2}:\d{2}$/.test(String(v || "")) ? String(v) : "";
    const okD = (v: unknown) => /^\d{4}-\d{2}-\d{2}$/.test(String(v || "")) ? String(v) : "";
    const okW = (v: unknown) => [...new Set(String(v || "").replace(/[^월화수목금토일]/g, "").split(""))].join("");
    if (b.all) { R.open = okT(b.all.open); R.close = okT(b.all.close); R.days = okW(b.all.days); }
    if (b.person) {
      const pid = clean(b.person.id, 60); const V = all.find((x: any) => x.id === pid);
      if (!V || !memOf(V.data || {}, ap)) return json({ error: "이 단지 승인 회원이 아니에요" }, 400);
      R.people = R.people || {};
      if (b.person.remove) delete R.people[pid];
      else R.people[pid] = { from: okD(b.person.from), to: okD(b.person.to), start: okT(b.person.start), end: okT(b.person.end), days: okW(b.person.days), block: b.person.block === true, memo: clean(b.person.memo, 40) };
    }
    R.updatedAt = new Date().toISOString(); R.updatedBy = u.id; R.aptId = ap;
    const { error } = await sb.from("records").upsert({ col: "gateRules", id: "gr_" + ap, apt_id: ap, user_id: null, extra: ap, data: R }, { onConflict: "col,id" });
    if (error) return json({ error: "저장하지 못했어요" }, 500);
    return json({ ok: true });
  }

  // 출입 확인 화면(문 옆 태블릿): 30초마다 바뀌는 문 QR. 입주민이 휴대폰으로 찍으면 문이 열려요
  if (b.op === "gateQR") {
    const gid = clean(b.gate, 40);
    const { data: g } = await sb.from("records").select("data").eq("col", "gates").eq("id", gid).maybeSingle();
    if (!g || g.data?.del) return json({ error: "장치를 찾지 못했어요" }, 404);
    const ap = String(g.data.aptId || ""); if (!staffOf(ap)) return json({ error: "이 단지 관리자 계정으로 열어 주세요" }, 403);
    const rid = "aq_gate_" + gid;
    const { data: q0 } = await sb.from("records").select("data").eq("col", "atCodes").eq("id", rid).maybeSingle();
    const Q = q0?.data || {}, now = Date.now();
    if (!Q.code || Number(Q.exp || 0) - now < 8e3) {
      const nd = { id: rid, kind: "gate", gateId: gid, aptId: ap, code: rnd(14), exp: now + 40e3, prev: Q.code || "", prevExp: Number(Q.exp || 0) + 15e3 };
      const { error } = await sb.from("records").upsert({ col: "atCodes", id: rid, apt_id: ap, user_id: null, extra: "gate_" + gid, data: nd }, { onConflict: "col,id" });
      if (error) return json({ error: "QR을 만들지 못했어요" }, 500);
      const { data: ar } = await sb.from("records").select("data").eq("col", "apartments").eq("id", ap).maybeSingle();
      return json({ ok: true, code: nd.code, exp: nd.exp, name: g.data.name, apt: clean(ar?.data?.name, 40) });
    }
    const { data: ar } = await sb.from("records").select("data").eq("col", "apartments").eq("id", ap).maybeSingle();
    return json({ ok: true, code: Q.code, exp: Q.exp, name: g.data.name, apt: clean(ar?.data?.name, 40) });
  }

  // 출입 확인 화면에서 최근 출입 (문 옆 화면에 이름 띄우기)
  if (b.op === "gateFeed") {
    const gid = clean(b.gate, 40);
    const { data: g } = await sb.from("records").select("data").eq("col", "gates").eq("id", gid).maybeSingle();
    if (!g) return json({ error: "장치를 찾지 못했어요" }, 404);
    const ap = String(g.data.aptId || ""); if (!staffOf(ap)) return json({ error: "권한이 없어요" }, 403);
    const { data: c } = await sb.from("records").select("data").eq("col", "gateCmds").eq("id", "gc_" + gid).maybeSingle();
    return json({ ok: true, seq: Number(c?.data?.seq || 0), at: Number(c?.data?.at || 0), why: clean(c?.data?.why, 60) });
  }

  // 관리자가 손으로 문 열기 (출입 확인 화면의 "문 열기" 단추)
  if (b.op === "gateOpen") {
    const gid = clean(b.gate, 40);
    const { data: g } = await sb.from("records").select("data").eq("col", "gates").eq("id", gid).maybeSingle();
    if (!g) return json({ error: "장치를 찾지 못했어요" }, 404);
    if (!staffOf(String(g.data.aptId || ""))) return json({ error: "권한이 없어요" }, 403);
    return json({ ok: await openGate(gid, clean(b.why, 40) || `${clean(U.name, 20)} 직접 열기`) });
  }

  // 방문객 등록: 이 단지 회원이 아닌 분이 입장 QR을 찍었을 때
  if (b.op === "visit") {
    const code = String(b.code || "").replace(/[^A-Za-z0-9]/g, "").slice(0, 40);
    const { data: qa } = await sb.from("records").select("data").eq("col", "atCodes").eq("data->>code", code).limit(1);
    let Q = qa && qa[0] ? qa[0].data : null;
    if (!Q) { const { data: qb } = await sb.from("records").select("data").eq("col", "atCodes").eq("data->>prev", code).limit(1); Q = qb && qb[0] ? qb[0].data : null; }
    if (!Q || !["entry", "gate"].includes(Q.kind)) return json({ error: "입장 QR을 다시 찍어 주세요" }, 400);
    const ap = String(Q.aptId || "");
    const name = clean(b.name || U.name, 20), purpose = clean(b.purpose, 40), target = clean(b.target, 30);
    if (name.length < 2) return json({ error: "이름을 적어 주세요" }, 400);
    if (U.guest && digits(b.phone).length < 10) return json({ error: "연락받을 휴대폰 번호를 적어 주세요" }, 400);
    if (!purpose) return json({ error: "방문 목적을 골라 주세요" }, 400);
    const k = kNow(), id = "vs" + rnd(10);
    const { data: recent } = await sb.from("records").select("id").eq("col", "visits").eq("user_id", u.id).eq("data->>date", k.date).eq("apt_id", ap);
    if ((recent || []).length >= 5) return json({ error: "오늘은 방문 등록을 더 할 수 없어요. 관리사무소에 말씀해 주세요" }, 429);
    const rec = { id, aptId: ap, userId: u.id, name, phone: telFmt(digits(U.phone)), purpose, target, date: k.date, time: k.time, gateId: Q.kind === "gate" ? Q.gateId : "", status: "wait", createdAt: new Date().toISOString() };
    const { error } = await sb.from("records").insert({ col: "visits", id, apt_id: ap, user_id: u.id, extra: ap, data: rec });
    if (error) return json({ error: "등록하지 못했어요" }, 500);
    await notifyOps(ap, `방문객 ${name}님 (${purpose}${target ? " · " + target : ""}) 입장 확인이 필요해요`, { link: "admin/qr" });
    return json({ ok: true, id });
  }
  if (b.op === "visitStatus") {
    const { data: v } = await sb.from("records").select("data").eq("col", "visits").eq("id", clean(b.id, 30)).maybeSingle();
    if (!v || v.data?.userId !== u.id) return json({ error: "찾지 못했어요" }, 404);
    return json({ ok: true, status: v.data.status, by: clean(v.data.byName, 20) });
  }
  if (b.op === "visits") {
    const ap = clean(b.apt, 60); if (!staffOf(ap)) return json({ error: "단지 관리자만 볼 수 있어요" }, 403);
    if (b.id) {
      const { data: v } = await sb.from("records").select("data").eq("col", "visits").eq("id", clean(b.id, 30)).maybeSingle();
      if (!v || v.data?.aptId !== ap) return json({ error: "찾지 못했어요" }, 404);
      const ok = b.ok === true, nd = { ...v.data, status: ok ? "ok" : "no", byName: clean(U.name, 20), by: u.id, decidedAt: new Date().toISOString() };
      await sb.from("records").update({ data: nd }).eq("col", "visits").eq("id", v.data.id);
      let opened = false;
      if (ok) {
        const gid = v.data.gateId || clean(b.gate, 40) || ((await gatesOf(ap))[0]?.id || "");
        opened = gid ? await openGate(gid, `방문객 ${nd.name} 승인`) : false;
        const eid = "at" + crypto.randomUUID().replace(/-/g, "").slice(0, 10), k = kNow();
        await sb.from("records").insert({ col: "attendance", id: eid, apt_id: ap, user_id: v.data.userId, extra: v.data.userId, data: { id: eid, aptId: ap, userId: v.data.userId, date: k.date, time: k.time, type: "입장", location: "커뮤니티센터", status: "확인완료", verified: true, visitor: true, purpose: nd.purpose, by: u.id, byName: clean(U.name, 20), via: "방문객 승인", createdAt: new Date().toISOString() } });
      }
      if (!String(v.data.userId || "").startsWith("guest_")) await addNotis([v.data.userId], ok ? `방문이 승인됐어요${opened ? ". 문이 열렸어요" : ""}` : "방문이 승인되지 않았어요. 관리사무소에 문의해 주세요", "home");
      return json({ ok: true, opened });
    }
    const since = new Date(Date.now() + 9 * 3600e3 - 7 * 86400e3).toISOString().slice(0, 10);
    const { data } = await sb.from("records").select("data").eq("col", "visits").eq("apt_id", ap).gte("data->>date", since);
    const L = (data || []).map((r: any) => r.data).sort((x: any, y: any) => String(y.createdAt).localeCompare(String(x.createdAt))).slice(0, 60);
    return json({ ok: true, list: L });
  }

  // 입주민이 수업 출석 QR(강사가 보여 주거나 붙여 둔 QR)을 찍어 스스로 출석
  if (b.op === "selfAttend") {
    const code = String(b.code || "").replace(/[^A-Za-z0-9]/g, "").slice(0, 40);
    if (code.length < 8) return json({ ok: false, reason: "아파트홈 출석 QR이 아니에요" });
    let { data: qr } = await sb.from("records").select("data").eq("col", "atCodes").eq("data->>code", code).limit(1);
    if (!qr || !qr.length) { const { data: qp } = await sb.from("records").select("data").eq("col", "atCodes").eq("data->>prev", code).limit(1); if (qp && qp[0] && Number(qp[0].data?.prevExp || 0) > Date.now()) qr = qp; }
    if (!qr || !qr.length) { const { data: qo } = await sb.from("records").select("data").eq("col", "atCodes").eq("data->>prev", code).limit(1); if (qo && qo[0] && qo[0].data?.kind === "gate") return json({ ok: false, reason: "시간이 지난 QR이에요. 문 옆 화면의 QR을 다시 찍어 주세요" }); }
    if (qr && qr[0] && qr[0].data?.kind === "gate" && qr[0].data.code === code && Number(qr[0].data.exp || 0) + 15e3 < Date.now()) return json({ ok: false, reason: "시간이 지난 QR이에요. 문 옆 화면의 QR을 다시 찍어 주세요" });
    // 커뮤니티센터 입장 QR(붙여 둔 QR, 또는 문 옆 화면의 바뀌는 QR): 이 단지 회원이면 입장·퇴장을 번갈아 남겨요
    if (qr && qr[0] && (qr[0].data?.kind === "entry" || qr[0].data?.kind === "gate")) {
      const GATE = qr[0].data?.kind === "gate" ? String(qr[0].data.gateId || "") : "";
      const ap = String(qr[0].data.aptId || "");
      const { data: ar0 } = await sb.from("records").select("data").eq("col", "apartments").eq("id", ap).maybeSingle();
      const an = clean(ar0?.data?.name, 40);
      const mem = U.role === "admin" || (U.aptId === ap && U.status === "approved") || (U.memberships || []).some((m: any) => m.aptId === ap && m.status === "approved");
      if (!mem) return json({ ok: false, prog: an, visitor: true, pending: U.aptId === ap, reason: U.aptId === ap ? "아직 가입 승인 전이에요. 승인되면 입장할 수 있어요" : "이 단지 회원이 아니에요" });
      const acc = await accessOk(U, u.id, ap);
      if (!acc.ok) return json({ ok: false, prog: an, reason: acc.reason });
      const nowK = new Date(Date.now() + 9 * 3600e3).toISOString(), date = nowK.slice(0, 10), time = nowK.slice(11, 16);
      const { data: ats } = await sb.from("records").select("data").eq("col", "attendance").eq("user_id", u.id).eq("apt_id", ap).eq("data->>date", date);
      const lastE = (ats || []).map((x: any) => x.data || {}).filter((d: any) => d.kind !== "class").sort((x: any, y: any) => String(y.time).localeCompare(String(x.time)))[0];
      if (lastE && lastE.type === "입장" && lastE.time === time) { const op2 = GATE ? await openGate(GATE, `${clean(U.name, 20)} 입장`) : false; return json({ ok: true, entry: true, type: "입장", already: true, apt: an, name: clean(U.name, 20), time, opened: op2 }); }
      const type = lastE && lastE.type === "입장" ? "퇴장" : "입장";
      const eid = "at" + crypto.randomUUID().replace(/-/g, "").slice(0, 10);
      const { error } = await sb.from("records").insert({ col: "attendance", id: eid, apt_id: ap, user_id: u.id, extra: u.id, data: { id: eid, aptId: ap, userId: u.id, date, time, type, location: "커뮤니티센터", status: "확인완료", verified: true, by: u.id, byName: clean(U.name, 20), via: "입장 QR(회원이 찍음)", createdAt: new Date().toISOString() } });
      if (error) return json({ ok: false, prog: an, reason: "기록하지 못했어요. 잠시 뒤 다시 찍어 주세요" });
      const opened = GATE ? await openGate(GATE, `${clean(U.name, 20)} ${type}`) : false;
      return json({ ok: true, entry: true, type, apt: an, name: clean(U.name, 20), time, opened });
    }
    const pid = qr && qr[0] ? String(qr[0].data?.progId || "") : "";
    let { data: pr } = pid ? await sb.from("records").select("id,apt_id,data").eq("col", "liteProgs").eq("id", pid).maybeSingle() : { data: null as any };
    // 강사 QR: 처음 만들 때 본 수업이 없어졌으면 같은 강사의 다른 수업으로 찾아요
    if (qr && qr[0] && qr[0].data?.kind === "teacher") {
      const TQ = qr[0].data, tap = String(TQ.aptId || "");
      if (!pr || tkeyOf(pr.data || {}, tap, pr.id) !== TQ.tkey) {
        const { data: tps } = await sb.from("records").select("id,apt_id,data").eq("col", "liteProgs").eq("apt_id", tap);
        const hit = (tps || []).filter((q: any) => tkeyOf(q.data || {}, tap, q.id) === TQ.tkey).sort((x: any, y: any) => String(y.data?.createdAt || "").localeCompare(String(x.data?.createdAt || "")));
        pr = hit[0] || pr;
      }
    }
    if (!pr) return json({ ok: false, reason: "지금은 쓰지 않는 출석 QR이에요. 강사님께 새 QR을 보여 달라고 해 주세요" });
    const P0 = pr.data || {}, ap = String(pr.apt_id || P0.aptId || ""), pname = clean(P0.name, 40);
    let teacher = ""; try { const t0 = teachersOf(P0, ap)[0]; teacher = clean(t0?.data?.name || P0.instructor || "", 20); } catch (_e) { teacher = clean(P0.instructor, 20); }
    const myPh = digits(U.phone);
    if (myPh.length < 10) return json({ ok: false, prog: pname, reason: "내 정보에 휴대폰 번호가 없어요. 내 정보에서 번호를 넣어 주세요" });
    // 같은 강사의 수업이면 어느 QR을 찍어도 돼요: 내가 신청한 그 강사 수업 중 지금 시간에 맞는 수업으로 출석해요 (조금 일찍·늦게 와도 맞춰 줘요)
    const tIds0 = new Set<string>(); try { teachersOf(P0, ap).forEach((x: any) => x && tIds0.add(String(x.id))); } catch (_e) { /* 강사를 못 찾아도 찍은 수업으로는 출석돼요 */ }
    const tKey0 = nzT(P0.instructor);
    const sameT = (Q: any, qid: string) => {
      if (qid === pr.id) return true;
      let ids: string[] = []; try { ids = teachersOf(Q, ap).map((x: any) => String(x?.id || "")).filter(Boolean); } catch (_e) { ids = []; }
      if (tIds0.size && ids.some((id) => tIds0.has(id))) return true;
      const k = nzT(Q.instructor); return tKey0.length >= 2 && k.length >= 2 && (k === tKey0 || k.includes(tKey0) || tKey0.includes(k));
    };
    const { data: la0 } = await sb.from("records").select("id,apt_id,data").eq("col", "liteApps").eq("data->>phone", telFmt(myPh));
    const la1 = (la0 || []).filter((x: any) => String(x.apt_id || x.data?.aptId || "") === ap || String(x.extra || x.data?.progId || "") === pr.id);
    const pids = [...new Set(la1.map((x: any) => String(x.data?.progId || "")).filter(Boolean))];
    const { data: ps0 } = pids.length ? await sb.from("records").select("id,apt_id,data").eq("col", "liteProgs").in("id", pids.slice(0, 200)) : { data: [] as any[] };
    const pMap: Record<string, any> = {}; (ps0 || []).forEach((q: any) => { if (sameT(q.data || {}, q.id)) pMap[q.id] = q; });
    pMap[pr.id] = pr;
    const la = la1.filter((x: any) => pMap[String(x.data?.progId || "")]);
    const act = la.filter((x: any) => ["applied", "confirmed", "paid"].includes(x.data?.status));
    if (!act.length) {
      const w = la.find((x: any) => x.data?.status === "waiting");
      return json({ ok: false, prog: pname, reason: w ? `아직 대기 ${w.data.waitingOrder || ""}번이에요. 수강이 확정되면 출석할 수 있어요` : (teacher ? `${teacher} 강사님 수업 신청자가 아니에요. 신청한 수업이 맞는지 확인해 주세요` : "이 수업 신청자가 아니에요. 신청한 수업이 맞는지 확인해 주세요") });
    }
    // 수업 시간 읽기: "화 목 오전 10시", "월수금 19:30", "오후 7시 반" 같은 글에서 요일과 시작 시각을 뽑아요
    const nowD = new Date(Date.now() + 9 * 3600e3), wdN = "일월화수목금토"[nowD.getUTCDay()], nowM = nowD.getUTCHours() * 60 + nowD.getUTCMinutes();
    const readSch = (Q: any) => {
      const t0 = (String(Q.schedule || "") + " " + String(Q.name || "")).replace(/\d{1,2}\s*월(?![요])/g, " ").replace(/([월화수목금토일])요일/g, "$1 ");
      const days = (t0.match(/(?<=^|[\s,·/(월화수목금토일])[월화수목금토일](?=[월화수목금토일\s,·/)]|$)/g) || []).join("");
      const mins: number[] = [];
      const re = /(오전|오후|저녁|밤|아침|새벽)?\s*(\d{1,2})\s*(?:시\s*(?:(\d{1,2})\s*분|(반))?|:(\d{2}))/g; let m: RegExpExecArray | null;
      while ((m = re.exec(t0))) {
        let h = +m[2]; const mm = m[3] ? +m[3] : m[4] ? 30 : m[5] ? +m[5] : 0;
        if (h > 24 || mm > 59) continue;
        if (/오후|저녁|밤/.test(m[1] || "") && h < 12) h += 12; else if (!m[1] && h >= 1 && h <= 6) h += 12;
        mins.push(h * 60 + mm);
      }
      return { days, mins };
    };
    const scoreOf = (x: any) => {
      const S = readSch(pMap[String(x.data?.progId || "")]?.data || {});
      const dOk = !S.days || S.days.includes(wdN);
      const gap = S.mins.length ? Math.min(...S.mins.map((st) => nowM < st ? (st - nowM) : Math.max(0, nowM - st - 30))) : 90;
      return { dOk, gap, sc: (dOk ? 10000 : 0) - gap };
    };
    const ranked = act.map((x: any) => ({ x, ...scoreOf(x) })).sort((p1: any, p2: any) => p2.sc - p1.sc);
    const ar = ranked[0].x, best = ranked[0];
    const prU = pMap[String(ar.data?.progId || "")] || pr, P = prU.data || {};
    const pnameU = clean(P.name, 40);
    let teacherU = teacher; try { const t1 = teachersOf(P, ap)[0]; teacherU = clean(t1?.data?.name || P.instructor || teacher, 20); } catch (_e) { /* 그대로 */ }
    const nowK = new Date(Date.now() + 9 * 3600e3).toISOString(), date = nowK.slice(0, 10), time = nowK.slice(11, 16);
    const { data: ex } = await sb.from("records").select("data").eq("col", "attendance").eq("extra", ar.id).eq("data->>kind", "class").eq("data->>date", date).limit(1);
    if (ex && ex.length) return json({ ok: true, already: true, prog: pnameU, teacher: teacherU, schedule: clean(P.schedule, 40), name: clean(ar.data?.name, 20), time: clean(ex[0].data?.time, 5), date });
    const dayOk = best.dOk && best.gap <= 90;
    const id = "ac" + crypto.randomUUID().replace(/-/g, "").slice(0, 10);
    const rec = { id, kind: "class", type: "수업 출석", aptId: ap, progId: prU.id, progName: pnameU, appId: ar.id, userId: u.id, name: clean(ar.data?.name, 20), date, time, how: "self", dayOk, status: "확인완료", by: u.id, byName: clean(U.name, 20), createdAt: new Date().toISOString() };
    const { error } = await sb.from("records").insert({ col: "attendance", id, apt_id: ap, user_id: u.id, extra: ar.id, data: rec });
    if (error) return json({ ok: false, prog: pnameU, reason: "출석을 저장하지 못했어요. 잠시 뒤 다시 찍어 주세요" });
    // 커뮤니티센터 입장도 함께 남겨요 (오늘 이미 입장해 안에 있으면 건너뛰어요)
    try {
      const { data: ats } = await sb.from("records").select("data").eq("col", "attendance").eq("user_id", u.id).eq("apt_id", ap).eq("data->>date", date);
      const last = (ats || []).map((x: any) => x.data || {}).filter((d: any) => d.kind !== "class").sort((x: any, y: any) => String(y.time).localeCompare(String(x.time)))[0];
      if (!last || last.type !== "입장") {
        const eid = "at" + crypto.randomUUID().replace(/-/g, "").slice(0, 10);
        await sb.from("records").insert({ col: "attendance", id: eid, apt_id: ap, user_id: u.id, extra: u.id, data: { id: eid, aptId: ap, userId: u.id, date, time, type: "입장", location: "커뮤니티센터", status: "확인완료", verified: true, by: u.id, byName: clean(U.name, 20), via: "수업 출석 QR", progName: pnameU, createdAt: new Date().toISOString() } });
      }
    } catch (_e) { /* 입장 기록이 실패해도 수업 출석은 남아 있어요 */ }
    return json({ ok: true, prog: pnameU, teacher: teacherU, schedule: clean(P.schedule, 40), name: clean(ar.data?.name, 20), time, date, dayOk });
  }

  // 검색엔진에 새·바뀐 주소 바로 알리기(IndexNow: 네이버·빙 등). 총괄관리자만, apt-home.co.kr 주소만
  if (b.op === "indexnow") {
    if (!isAdmin) return json({ error: "총괄관리자만 할 수 있어요" }, 403);
    const KEY = "f5dd5581e1d4671443b7da4d9196ce2b";
    const urls = (Array.isArray(b.urls) ? b.urls : []).map((x: unknown) => String(x || "")).filter((x: string) => /^https:\/\/apt-home\.co\.kr\/[^\s]*$/.test(x)).slice(0, 500);
    if (!urls.length) return json({ error: "알릴 주소가 없어요" }, 400);
    const body = JSON.stringify({ host: "apt-home.co.kr", key: KEY, keyLocation: `https://apt-home.co.kr/${KEY}.txt`, urlList: urls });
    const out: Record<string, number | string> = {};
    for (const ep of ["https://searchadvisor.naver.com/indexnow", "https://api.indexnow.org/indexnow"]) {
      try { const r = await fetch(ep, { method: "POST", headers: { "Content-Type": "application/json; charset=utf-8" }, body }); out[ep] = r.status; } catch (e) { out[ep] = "실패"; }
    }
    return json({ ok: true, n: urls.length, out });
  }

  // 실명 확인: 모든 회원이 처음 들어올 때 "이 이름이 실명이 맞나요?"에 답해요(인증은 아니고 본인 확인). 관리자가 "실명 받기"를 켜면 다시 물어봐요
  if (b.op === "realName") {
    const raw = String(b.name || "").trim().replace(/\s+/g, " "), nm = /[가-힣]/.test(raw) ? raw.replace(/\s+/g, "") : raw;
    if (!(/^[가-힣]{2,5}$/.test(nm) || /^[A-Za-z]{2,}( [A-Za-z]{2,}){1,3}$/.test(nm))) return json({ error: "실명을 적어 주세요. 한글은 2~5글자(예: 홍길동), 외국 이름은 이름과 성을 띄어서(예: John Smith)" }, 400);
    const { data: ur } = await sb.from("records").select("id,data").eq("col", "users").eq("id", u.id).maybeSingle();
    if (!ur) return json({ error: "계정을 찾지 못했어요" }, 404);
    const now = new Date().toISOString();
    const nd = { ...ur.data, name: nm, needRealName: false, realNameOk: now, ...(nm !== ur.data?.name ? { nameBefore: ur.data?.name || "", nameSetAt: now } : {}) };
    const { error } = await sb.from("records").update({ data: nd, updated_at: now }).eq("col", "users").eq("id", u.id);
    if (error) return json({ error: "저장하지 못했어요. 잠시 뒤 다시 해 주세요" }, 500);
    return json({ ok: true, name: nm });
  }

  // 승인 기다리는 분이 "승인 요청 보내기"를 누르면: 그 단지 관리자·총괄관리자에게 알림(휴대폰 알림 포함). 30분에 한 번만
  if (b.op === "askApprove") {
    const pendM = (U.memberships || []).find((m: any) => m.status === "pending");
    const ap = U.status === "pending" ? String(U.aptId || "") : String(pendM?.aptId || "");
    if (!ap || !(U.status === "pending" || pendM)) return json({ error: "이미 승인됐거나 기다리는 신청이 없어요" }, 400);
    const last = Date.parse(U.askApproveAt || 0) || 0;
    if (Date.now() - last < 30 * 60e3) return json({ error: "방금 요청을 보냈어요. 30분 뒤에 다시 보낼 수 있어요" }, 429);
    const role0 = U.status === "pending" ? (U.requestedRole || U.role) : pendM?.role;
    const rn = role0 === "trainer" ? "강사" : role0 === "staff" ? "단지 관리자" : "입주민";
    const { data: ar } = await sb.from("records").select("data").eq("col", "apartments").eq("id", ap).maybeSingle();
    const now = new Date().toISOString();
    const { data: ur } = await sb.from("records").select("id,data").eq("col", "users").eq("id", u.id).maybeSingle();
    await sb.from("records").update({ data: { ...(ur?.data || U), askApproveAt: now }, updated_at: now }).eq("col", "users").eq("id", u.id);
    await notifyOps(ap, `가입 승인 요청: ${clean(U.name, 20)} (${clean(ar?.data?.name, 30)} · ${rn} 신청)`, { link: "admin/members" });
    return json({ ok: true, apt: clean(ar?.data?.name, 40), role: rn });
  }

  // 강사 ↔ 수업 연결은 관리자 승인으로 (이름이 같은 강사가 있어도 섞이지 않게)
  //  trProgs: 강사가 자기 단지 수업 목록을 보고 / trClaim: "이 수업들이 제 수업이에요" 요청 / trClaimOk·trClaimNo: 관리자가 승인·반려
  if (b.op === "trProgs" || b.op === "trClaim" || b.op === "trClaimOk" || b.op === "trClaimNo") {
    const rs = (V: any) => { const tr = new Set<string>(), st = new Set<string>();
      if (V.status === "approved" && V.aptId) { if (V.role === "trainer") tr.add(V.aptId); if (V.role === "staff") st.add(V.aptId); }
      (V.memberships || []).forEach((m: any) => { if (m.status === "approved" && m.aptId) { if (m.role === "trainer") tr.add(m.aptId); if (m.role === "staff") st.add(m.aptId); } });
      return { tr, st }; };
    const nzC = (v: unknown) => String(v || "").replace(/\s|강사|선생님?|트레이너|코치/g, "").toLowerCase();
    const { data: aps } = await sb.from("records").select("id,data").eq("col", "apartments");
    const an = new Map(((aps || []) as any[]).map((a: any) => [a.id, clean(a.data?.name, 40)]));
    if (b.op === "trProgs" || b.op === "trClaim") {
      const mine = rs(U);
      // 가입·단지 추가를 기다리는 강사도 그 단지 수업을 미리 골라 둘 수 있어요 (승인되면 관리자가 함께 연결)
      const wait = new Set<string>();
      if (U.role === "trainer" && U.status === "pending" && U.aptId) wait.add(String(U.aptId));
      (U.memberships || []).forEach((m: any) => { if (m.role === "trainer" && m.status === "pending" && m.aptId) wait.add(String(m.aptId)); });
      wait.forEach((a) => { if (mine.tr.has(a)) wait.delete(a); });
      const allow = [...mine.tr, ...wait];
      if (!allow.length) return json({ need: false, progs: [] });
      const { data: ps } = await sb.from("records").select("id,data").eq("col", "liteProgs").in("data->>aptId", allow);
      const live = ((ps || []) as any[]).filter((r: any) => !r.data?.hidden && r.data?.status !== "closed");
      const keys = [nzC(U.name), nzC(U.affiliation)].filter((k) => k.length >= 2);
      // 관리자가 미리 골라 둔 수업(제안): 강사가 확인만 하면 바로 연결돼요
      const offer: string[] = (U.progOffer && U.progOffer.status === "open" && Array.isArray(U.progOffer.ids)) ? U.progOffer.ids : [];
      const list = live.map((r: any) => { const P = r.data || {}, ids = tidsOfP(P), k = nzC(P.instructor);
        return { id: r.id, name: clean(P.name, 60), schedule: clean(P.schedule, 40), apt: an.get(String(P.aptId)) || "", instructor: clean(P.instructor, 20), group: clean(P.group, 40), end: String(P.applyEnd || "").slice(0, 10),
          offer: offer.includes(r.id) && !ids.includes(u.id), mine: ids.includes(u.id), other: ids.length > 0 && !ids.includes(u.id), guess: !ids.length && ((k.length >= 2 && keys.some((x) => k.includes(x) || x.includes(k))) || (nzC(U.affiliation).length >= 2 && nzC(P.name).includes(nzC(U.affiliation)))) }; })
        .sort((a: any, c: any) => Number(c.mine) - Number(a.mine) || Number(c.guess) - Number(a.guess) || a.name.localeCompare(c.name));
      const claim = U.progClaim || null;
      const apts = allow.map((a) => ({ id: a, name: an.get(a) || "", wait: wait.has(a) }));
      if (b.op === "trProgs") return json({ progs: list, claim, apts, waiting: wait.size > 0, need: list.some((x: any) => x.offer) || (!list.some((x: any) => x.mine) && !(claim && claim.status === "pending") && !(claim && claim.none)) });
      // 요청 저장
      const want = (Array.isArray(b.ids) ? b.ids : []).map((x: unknown) => clean(x, 80)).filter((id: string) => list.some((x: any) => x.id === id)).slice(0, 40);
      // 목록에 없는 새 수업(곧 열 예정): 기본 정보만 받아 두고 관리자가 보고 만들어요
      const nps = (Array.isArray(b.newProgs) ? b.newProgs : []).slice(0, 6).map((x: any) => ({
        aptId: allow.includes(clean(x?.aptId, 60)) ? clean(x?.aptId, 60) : allow[0], name: clean(x?.name, 60), schedule: clean(x?.schedule, 60),
        target: clean(x?.target, 40), start: clean(x?.start, 20), max: clean(x?.max, 10), price: clean(x?.price, 30), memo: clean(x?.memo, 300) })).filter((x: any) => x.name.length >= 2);
      if (nps.some((x: any) => !x.schedule || !x.target || !x.start)) return json({ error: "새로 열 수업은 이름·요일·시간·대상·시작 예정을 꼭 적어 주세요" }, 400);
      const none = !!b.none && !want.length && !nps.length;
      if (!want.length && !nps.length && !none) return json({ error: "맡은 수업을 하나 이상 고르거나, 새로 열 수업 이름을 넣어 주세요" }, 400);
      const now = new Date().toISOString(), names = want.map((id: string) => list.find((x: any) => x.id === id)!.name);
      const { data: ur } = await sb.from("records").select("id,data").eq("col", "users").eq("id", u.id).maybeSingle();
      // 관리자가 골라 둔 수업 안에서만 고르고 새 수업이 없으면, 강사 확인으로 바로 연결해요 (승인된 단지만)
      if (want.length && !nps.length && offer.length && want.every((id: string) => offer.includes(id))) {
        const linked: string[] = [];
        for (const pid of want) {
          const r = live.find((x: any) => x.id === pid); if (!r || !mine.tr.has(String(r.data?.aptId || ""))) continue;
          const ids = tidsOfP(r.data); if (ids.includes(u.id)) { linked.push(pid); continue; }
          const { error: e2 } = await sb.from("records").update({ data: { ...r.data, trainerIds: [...ids, u.id], trainerId: r.data?.trainerId || u.id, assignedAt: now, assignedBy: U.progOffer.by || u.id } }).eq("col", "liteProgs").eq("id", pid);
          if (!e2) linked.push(pid);
        }
        if (linked.length === want.length) {
          const pc2 = { ids: want, names, at: now, status: "ok", okIds: linked, by: U.progOffer.by || "", byName: U.progOffer.byName || "", doneAt: now, viaOffer: true };
          await sb.from("records").update({ data: { ...(ur?.data || U), progClaim: pc2, progOffer: { ...U.progOffer, status: "done", doneAt: now } }, updated_at: now }).eq("col", "users").eq("id", u.id);
          const aps3 = [...new Set(want.map((id: string) => String(live.find((r: any) => r.id === id)?.data?.aptId || "")).filter(Boolean))];
          for (const ap of aps3) await notifyOps(ap, `강사가 확인해서 수업이 연결됐어요: ${clean(U.name, 20)} 강사 → ${names.slice(0, 2).join(", ")}${names.length > 2 ? ` 외 ${names.length - 2}개` : ""}`, { link: "admin/members", kind: "trClaim", tid: u.id });
          return json({ ok: true, linked: linked.length, claim: pc2 });
        }
      }
      const pc = { ids: want, names, newProgs: nps, at: now, status: none ? "none" : "pending", none };
      const { error } = await sb.from("records").update({ data: { ...(ur?.data || U), progClaim: pc, ...(U.progOffer && U.progOffer.status === "open" ? { progOffer: { ...U.progOffer, status: "answered", doneAt: now } } : {}) }, updated_at: now }).eq("col", "users").eq("id", u.id);
      if (error) return json({ error: "저장하지 못했어요. 잠시 뒤 다시 해 주세요" }, 500);
      if (!none) { const aps2 = [...new Set([...want.map((id: string) => String(live.find((r: any) => r.id === id)?.data?.aptId || "")), ...nps.map((x: any) => x.aptId)].filter(Boolean))];
        const all2 = [...names, ...nps.map((x: any) => "새 수업 " + x.name)];
        for (const ap of aps2) await notifyOps(ap, `강사 수업 확인 요청: ${clean(U.name, 20)} 강사 → ${all2.slice(0, 2).join(", ")}${all2.length > 2 ? ` 외 ${all2.length - 2}개` : ""}`, { link: "admin/members", kind: "trClaim", tid: u.id }); }
      return json({ ok: true, claim: pc });
    }
    // 관리자 승인·반려
    const tid = clean(b.tid, 60), T = all.find((x) => x.id === tid);
    if (!T) return json({ error: "강사를 찾지 못했어요" }, 404);
    const TD = T.data || {}, pc = TD.progClaim || {}, my = rs(U);
    const canM = (ap: string) => isAdmin || my.st.has(ap);
    const now = new Date().toISOString();
    if (b.op === "trClaimNo") {
      await sb.from("records").update({ data: { ...TD, progClaim: { ...pc, status: "no", by: u.id, byName: clean(U.name, 20), doneAt: now } }, updated_at: now }).eq("col", "users").eq("id", tid);
      await addNotis([tid], "수업 연결 요청이 반려됐어요. 운영사에 문의해 주세요", "home");
      return json({ ok: true });
    }
    const ok = (Array.isArray(b.ids) ? b.ids : pc.ids || []).map((x: unknown) => clean(x, 80)).slice(0, 40);
    let n = 0, needOk = false; const done: string[] = [];
    for (const pid of ok) {
      const { data: pr } = await sb.from("records").select("id,apt_id,data").eq("col", "liteProgs").eq("id", pid).maybeSingle();
      if (!pr) continue; const ap = String(pr.apt_id || pr.data?.aptId || "");
      if (!canM(ap)) continue;
      if (!rs(TD).tr.has(ap)) { needOk = true; continue; }
      const ids = tidsOfP(pr.data); if (ids.includes(tid)) { done.push(pr.id); continue; }
      const nd = { ...pr.data, trainerIds: [...ids, tid], trainerId: pr.data?.trainerId || tid, assignedAt: now, assignedBy: u.id };
      const { error } = await sb.from("records").update({ data: nd }).eq("col", "liteProgs").eq("id", pr.id);
      if (!error) { n++; done.push(pr.id); }
    }
    const npOk = !ok.length && Array.isArray(pc.newProgs) && pc.newProgs.length && pc.newProgs.some((x: any) => canM(String(x.aptId || "")));
    if (!done.length && needOk) return json({ error: "이 강사의 가입(단지) 승인을 먼저 해 주세요. 그다음 수업 연결을 승인하면 돼요", code: "needMember" }, 400);
    if (!done.length && !npOk) return json({ error: "승인할 수 있는 수업이 없어요(권한이나 단지를 확인해 주세요)" }, 400);
    await sb.from("records").update({ data: { ...TD, progClaim: { ...pc, status: "ok", okIds: done, by: u.id, byName: clean(U.name, 20), doneAt: now } }, updated_at: now }).eq("col", "users").eq("id", tid);
    await addNotis([tid], done.length ? `맡은 수업이 연결됐어요(${done.length}개). 이제 신청자 명단과 질문을 볼 수 있어요` : "새로 열 수업 정보를 관리자가 확인했어요. 수업이 만들어지면 다시 알려 드려요", done.length ? "/class" : "home");
    return json({ ok: true, n: done.length });
  }

  // 강사 이상 신청자 화면: 총괄관리자는 전체, 단지관리자는 자기 단지 전체, 강사는 맡은 수업·배정받은 신청자만
  // ───── PT·필라테스 레슨 예약: 강사가 시간을 열고, 회원이 자리를 골라 예약해요 (1:1 · 2:1 · 4:1) ─────
  if (["ptHome", "ptOpen", "ptSlotEdit", "ptBook", "ptCancel", "ptMark", "ptMembers", "ptAssign", "ptPass"].includes(b.op)) {
    const KN = () => new Date(Date.now() + 9 * 3600e3).toISOString();
    const todayP = KN().slice(0, 10);
    const addD = (d: string, n: number) => new Date(Date.parse(d + "T00:00:00Z") + n * 864e5).toISOString().slice(0, 10);
    const okD = (d: unknown) => /^\d{4}-\d{2}-\d{2}$/.test(String(d)) && !isNaN(Date.parse(String(d) + "T00:00:00Z"));
    const okT = (t: unknown) => /^([01]\d|2[0-3]):[0-5]\d$/.test(String(t));
    const toMin = (t: string) => Number(t.slice(0, 2)) * 60 + Number(t.slice(3, 5));
    const fromMin = (m: number) => String(Math.floor(m / 60) % 24).padStart(2, "0") + ":" + String(m % 60).padStart(2, "0");
    const startMs = (S: any) => Date.parse(`${S.date}T${S.start}:00+09:00`);
    const WDK = "일월화수목금토";
    const dLabel = (d: string) => `${Number(d.slice(5, 7))}월 ${Number(d.slice(8, 10))}일(${WDK[new Date(d + "T00:00:00Z").getUTCDay()]})`;
    const CUT_H = 3; // 수업 시작 몇 시간 전까지 회원이 직접 취소할 수 있는지
    // 단지별 역할: 승인된 것만
    const rolesOf = (V: any) => {
      const m = new Map<string, Set<string>>();
      const add = (ap: string, r: string) => { if (!ap) return; if (!m.has(ap)) m.set(ap, new Set()); m.get(ap)!.add(r || "resident"); };
      if (V.status === "approved" && V.aptId) add(V.aptId, V.role === "admin" ? "resident" : V.role);
      (V.memberships || []).forEach((x: any) => { if (x.status === "approved") add(x.aptId, x.role); });
      return m;
    };
    const myR = rolesOf(U);
    const isTrIn = (V: any, ap: string) => !!rolesOf(V).get(ap)?.has("trainer");
    const canMgr = (ap: string) => isAdmin || !!myR.get(ap)?.has("staff");
    const { data: apRows } = await sb.from("records").select("id,data").eq("col", "apartments");
    const aptName = new Map((apRows || []).map((a: any) => [a.id, clean(a.data?.name, 40)]));
    const phOk = digits(U.phone).length >= 10;
    const slotOut = (r: any) => { const S = r.data || {}; return { id: r.id, tid: S.tid, tname: S.tname, date: S.date, start: S.start, end: S.end, dur: S.dur, kind: S.kind, cap: S.cap, memo: S.memo || "", status: S.status || "open", apt: r.apt_id }; };
    const getSlot = async (id: string) => { const { data } = await sb.from("records").select("id,apt_id,data").eq("col", "ptSlots").eq("id", clean(id, 60)).maybeSingle(); return data; };
    const booksOf = async (sid: string) => { const { data } = await sb.from("records").select("id,apt_id,user_id,data").eq("col", "ptBooks").eq("extra", sid); return (data || []) as any[]; };
    const byTime = (x: any, y: any) => String(x.data?.createdAt).localeCompare(String(y.data?.createdAt)) || String(x.id).localeCompare(String(y.id));
    const slotTxt = (S: any) => `${dLabel(S.date)} ${S.start} ${S.kind} ${S.cap}:1`;
    const putBook = async (id: string, D: any) => { const { error } = await sb.from("records").update({ data: D, updated_at: new Date().toISOString() }).eq("col", "ptBooks").eq("id", id); return !error; };
    // 취소 뒤 빈자리: 대기 첫 번째 분을 예약으로 올리고 알려 드려요
    const promote = async (sr: any) => {
      const S = sr.data || {};
      if (startMs(S) <= Date.now() || S.status !== "open") return null;
      const L = (await booksOf(sr.id)).sort(byTime);
      const n = L.filter((x) => x.data?.status === "booked").length;
      const w = L.find((x) => x.data?.status === "waiting");
      if (!w || n >= Number(S.cap || 1)) return null;
      const D = { ...w.data, status: "booked", promotedAt: new Date().toISOString() };
      if (!(await putBook(w.id, D))) return null;
      await addNotis([w.user_id], `대기하신 ${slotTxt(S)} 자리가 났어요. 예약이 확정됐어요`, "/pt");
      await addNotis([S.tid], `대기자 ${clean(D.name, 20)}님이 ${slotTxt(S)} 예약으로 올라갔어요`, "/pt");
      return D.name;
    };

    if (b.op === "ptHome") {
      // 볼 수 있는 단지: 관리자는 전부, 나머지는 승인된 단지
      // 운영 종료 단지는 빼요. 관리자는 PT를 운영하는 단지가 먼저 열려요
      const apData = (id: string) => ((apRows || []).find((a: any) => a.id === id) || {} as any).data || {};
      const apts = (isAdmin ? (apRows || []).filter((a: any) => !a.data?.parentApt).map((a: any) => a.id) : [...myR.keys()]).filter((id: string) => aptName.has(id) && !apData(id).ended);
      if (!apts.length) return json({ error: "아파트홈 단지 승인을 먼저 받아 주세요", code: "noapt" }, 403);
      const onApt = apts.find((id: string) => apData(id).ptOn);
      const ap = apts.includes(apt) ? apt : (isAdmin && onApt) ? onApt : apts.includes(U.aptId) ? U.aptId : onApt || apts[0];
      const isTr = !!myR.get(ap)?.has("trainer"), mgr = canMgr(ap);
      const trs = all.filter((x) => isTrIn(x.data || {}, ap) && x.data?.status !== "blocked").map((x) => { const V = x.data || {}; const img = [V.profileImg, V.photo].find((v: any) => typeof v === "string" && /^https:\/\//.test(v)) || ""; return { id: x.id, name: clean(V.name, 20), aff: clean(V.affiliation, 30), img }; }).sort((x, y) => x.name.localeCompare(y.name, "ko"));
      const from = (isTr || mgr) ? addD(todayP, -35) : addD(todayP, -1), to = addD(todayP, 42);
      const { data: sl } = await sb.from("records").select("id,apt_id,data").eq("col", "ptSlots").eq("apt_id", ap).gte("data->>date", from).lte("data->>date", to);
      // 강사가 회원에게 바로 잡아 준 1:1 수업은 그 회원·강사·관리자만 봐요
      const slots0 = (sl || []).filter((r: any) => r.data?.status !== "deleted" && !(r.data?.assigned && !(mgr || r.data?.tid === u.id || r.data?.assigned === u.id)));
      const { data: bk } = await sb.from("records").select("id,apt_id,user_id,extra,data").eq("col", "ptBooks").eq("apt_id", ap).gte("data->>date", from).lte("data->>date", to);
      const books = ((bk || []) as any[]).sort(byTime);
      // 회원별 누적 수업 횟수(완료) — 강사가 "몇 번째 수업"인지 볼 수 있게
      const doneCnt = new Map<string, number>();
      books.forEach((x) => { if (x.data?.status === "done") { const k = x.data.tid + "|" + x.user_id; doneCnt.set(k, (doneCnt.get(k) || 0) + 1); } });
      const seeBooks = (S: any) => mgr || S.tid === u.id;
      const slots = slots0.map((r: any) => {
        const S = r.data || {}, L = books.filter((x) => x.extra === r.id);
        const live = L.filter((x) => x.data?.status === "booked" || x.data?.status === "done" || x.data?.status === "noshow");
        const mineB = L.find((x) => x.user_id === u.id && ["booked", "waiting", "done", "noshow"].includes(x.data?.status));
        const o: any = { ...slotOut(r), n: live.length, w: L.filter((x) => x.data?.status === "waiting").length, mine: mineB ? mineB.data.status : "", mineId: mineB ? mineB.id : "" };
        if (seeBooks(S)) o.books = L.filter((x) => x.data?.status !== "cancelled").map((x) => ({ id: x.id, uid: x.user_id, name: clean(x.data?.name, 20), dong: clean(x.data?.dong, 10), ho: clean(x.data?.ho, 10), phone: telFmt(digits(x.data?.phone)), status: x.data?.status, nth: doneCnt.get(S.tid + "|" + x.user_id) || 0, at: x.data?.createdAt || "" }));
        return o;
      }).sort((x: any, y: any) => (x.date + x.start).localeCompare(y.date + y.start));
      // 내 예약 (회원)
      const my = books.filter((x) => x.user_id === u.id && x.data?.status !== "cancelled").map((x) => { const s = slots.find((y: any) => y.id === x.extra); return s ? { id: x.id, sid: s.id, status: x.data.status, date: s.date, start: s.start, end: s.end, kind: s.kind, cap: s.cap, tid: s.tid, tname: s.tname, n: s.n } : null; }).filter(Boolean)
        .sort((x: any, y: any) => (x.date + x.start).localeCompare(y.date + y.start));
      // 실적: 강사 본인 또는 관리자
      let stats: any = null;
      if (isTr || mgr) {
        const mon = /^\d{4}-\d{2}$/.test(String(b.month || "")) ? String(b.month) : todayP.slice(0, 7);
        const pm = addD(mon + "-01", -1).slice(0, 7);
        const { data: sl2 } = await sb.from("records").select("id,data").eq("col", "ptSlots").eq("apt_id", ap).gte("data->>date", pm + "-01").lte("data->>date", mon + "-31");
        const { data: bk2 } = await sb.from("records").select("id,user_id,extra,data").eq("col", "ptBooks").eq("apt_id", ap).gte("data->>date", pm + "-01").lte("data->>date", mon + "-31");
        const calc = (m: string, tid: string) => {
          const S = (sl2 || []).filter((r: any) => r.data?.status !== "deleted" && String(r.data?.date).startsWith(m) && (!tid || r.data?.tid === tid));
          const ids = new Set(S.map((r: any) => r.id));
          const B = (bk2 || []).filter((x: any) => ids.has(x.extra));
          const st = (k: string) => B.filter((x: any) => x.data?.status === k).length;
          const seats = S.reduce((a: number, r: any) => a + Number(r.data?.cap || 1), 0);
          const used = st("booked") + st("done") + st("noshow");
          return { slots: S.length, seats, used, fill: seats ? Math.round(used / seats * 100) : 0, done: st("done"), noshow: st("noshow"), cancel: st("cancelled"), booked: st("booked"), people: new Set(B.filter((x: any) => ["booked", "done", "noshow"].includes(x.data?.status)).map((x: any) => x.user_id)).size, full: S.filter((r: any) => B.filter((x: any) => x.extra === r.id && ["booked", "done", "noshow"].includes(x.data?.status)).length >= Number(r.data?.cap || 1)).length };
        };
        const tids = mgr ? trs.map((t) => t.id) : [u.id];
        stats = { month: mon, prev: pm, rows: tids.map((t) => ({ tid: t, name: (trs.find((x) => x.id === t) || {} as any).name || clean(U.name, 20), cur: calc(mon, t), prev: calc(pm, t) })), total: mgr ? { cur: calc(mon, ""), prev: calc(pm, "") } : null };
      }
      // 체험(OT) 약속: 강사가 체험 회원과 잡은 시간을 시간표에 함께 보여 줘요. 회원은 내 번호로 신청한 체험만 봐요
      const { data: oa } = await sb.from("records").select("id,data").eq("col", "liteApps").eq("apt_id", ap);
      const myTail = digits(U.phone).slice(-8), ots: any[] = [];
      ((oa || []) as any[]).forEach((r) => {
        const A = r.data || {}; if (["cancelled", "canceled", "rejected", "moved", "deleted"].includes(String(A.status || ""))) return;
        ["h", "p"].forEach((k) => {
          const o = A.ot?.[k]; if (!o || !o.tid || !["booked", "done", "noshow"].includes(o.st) || !/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(String(o.when || ""))) return;
          const date = o.when.slice(0, 10); if (date < from || date > to) return;
          const tn = clean(all.find((x) => x.id === o.tid)?.data?.name, 20), base = { appId: r.id, kind: k === "p" ? "필라테스" : "헬스", tid: o.tid, tname: tn, date, start: o.when.slice(11, 16), st: o.st };
          if (mgr || o.tid === u.id) ots.push({ ...base, name: clean(A.name, 20), phone: telFmt(digits(A.phone)), dong: clean(A.dong, 10), ho: clean(A.ho, 10) });
          else if (myTail.length === 8 && digits(A.phone).slice(-8) === myTail) ots.push(base);
        });
      });
      ots.sort((x, y) => (x.date + x.start).localeCompare(y.date + y.start));
      return json({
        ok: true, ots, me: { id: u.id, name: clean(U.name, 20), dong: clean(U.dong, 10), ho: clean(U.ho, 10), phoneOk: phOk, admin: isAdmin },
        apt: { id: ap, name: aptName.get(ap) || "" }, apts: apts.map((id: string) => ({ id, name: aptName.get(id) || "" })).filter((a: any) => a.name).sort((x: any, y: any) => x.name.localeCompare(y.name, "ko")),
        mode: mgr ? "mgr" : isTr ? "trainer" : "member", trainers: trs, slots, my, stats, today: todayP, now: KN().slice(11, 16), cutH: CUT_H,
      });
    }

    if (b.op === "ptOpen") {
      const ap = apt; if (!ap || !aptName.has(ap)) return json({ error: "단지를 골라 주세요" }, 400);
      const tid = clean(b.tid || u.id, 60);
      const T = all.find((x) => x.id === tid);
      if (!T || !isTrIn(T.data || {}, ap)) return json({ error: "이 단지에 승인된 강사만 시간을 열 수 있어요" }, 403);
      if (tid !== u.id && !canMgr(ap)) return json({ error: "다른 강사의 시간은 관리자만 열 수 있어요" }, 403);
      const cap = Number.isInteger(Number(b.cap)) && Number(b.cap) >= 1 && Number(b.cap) <= 30 ? Number(b.cap) : 0; if (!cap) return json({ error: "받을 인원은 1명부터 30명까지 적을 수 있어요" }, 400);
      const dur = Math.round(Number(b.dur)); if (!(dur >= 10 && dur <= 240)) return json({ error: "수업 길이는 10분부터 240분까지 적을 수 있어요" }, 400);
      const kind = clean(b.kind, 12) || "PT";
      const dates = [...new Set<string>((Array.isArray(b.dates) ? b.dates : []).map(String))].filter((d) => okD(d) && d >= todayP && d <= addD(todayP, 62)).sort();
      const times = [...new Set<string>((Array.isArray(b.times) ? b.times : []).map(String))].filter(okT).sort();
      if (!dates.length) return json({ error: "날짜를 하나 이상 골라 주세요" }, 400);
      if (!times.length) return json({ error: "시간을 하나 이상 골라 주세요" }, 400);
      if (dates.length * times.length > 300) return json({ error: "한 번에 300개까지 열 수 있어요. 날짜를 나눠서 열어 주세요" }, 400);
      const { data: ex } = await sb.from("records").select("data").eq("col", "ptSlots").eq("data->>tid", tid).gte("data->>date", dates[0]).lte("data->>date", dates[dates.length - 1]);
      const busy = (ex || []).map((r: any) => r.data).filter((S: any) => S && S.status !== "deleted");
      const now = new Date().toISOString(), rows: any[] = []; let skip = 0, past = 0;
      for (const d of dates) for (const t of times) {
        const s = toMin(t), e = s + dur;
        if (e > 24 * 60) { skip++; continue; }
        if (Date.parse(`${d}T${t}:00+09:00`) <= Date.now()) { past++; continue; }
        const clash = busy.concat(rows.map((r) => r.data)).some((S: any) => S.date === d && toMin(S.start) < e && s < toMin(S.end));
        if (clash) { skip++; continue; }
        const id = "ps" + crypto.randomUUID().replace(/-/g, "").slice(0, 14);
        rows.push({ col: "ptSlots", id, apt_id: ap, user_id: tid, extra: tid, data: { id, aptId: ap, tid, tname: clean(T.data?.name, 20), date: d, start: t, end: fromMin(e), dur, kind, cap, memo: clean(b.memo, 80), status: "open", by: u.id, createdAt: now } });
      }
      for (let i = 0; i < rows.length; i += 100) { const { error } = await sb.from("records").insert(rows.slice(i, i + 100)); if (error) return json({ error: "시간을 저장하지 못했어요. 잠시 뒤 다시 해 주세요" }, 500); }
      // 처음 시간을 열면 그 단지 홈 화면에 "PT·필라테스 예약" 버튼이 나오게 표시해요
      const AR = (apRows || []).find((x: any) => x.id === ap);
      if (rows.length && AR && !AR.data?.ptOn) await sb.from("records").update({ data: { ...AR.data, ptOn: true }, updated_at: new Date().toISOString() }).eq("col", "apartments").eq("id", ap);
      return json({ ok: true, made: rows.length, skip, past });
    }

    if (b.op === "ptSlotEdit") {
      const sr = await getSlot(b.id); if (!sr) return json({ error: "시간을 찾지 못했어요" }, 404);
      const S = sr.data || {};
      if (S.tid !== u.id && !canMgr(sr.apt_id)) return json({ error: "이 시간을 바꿀 권한이 없어요" }, 403);
      const act = String(b.act);
      if (act === "close" || act === "open") {
        const { error } = await sb.from("records").update({ data: { ...S, status: act === "close" ? "closed" : "open" }, updated_at: new Date().toISOString() }).eq("col", "ptSlots").eq("id", sr.id);
        if (error) return json({ error: "저장하지 못했어요" }, 500);
        if (act === "open") await promote({ ...sr, data: { ...S, status: "open" } });
        return json({ ok: true });
      }
      if (act === "delete") {
        const L = (await booksOf(sr.id)).filter((x) => ["booked", "waiting"].includes(x.data?.status));
        const now = new Date().toISOString(), why = clean(b.reason, 60);
        for (const x of L) await putBook(x.id, { ...x.data, status: "cancelled", cancelledAt: now, cancelledBy: "trainer", cancelledById: u.id, cancelWhy: why });
        if (L.length) await addNotis(L.map((x) => x.user_id), `${slotTxt(S)} 수업이 강사 사정으로 취소됐어요${why ? ` (${why})` : ""}. 다른 시간으로 다시 예약해 주세요`, "/pt");
        const { error } = await sb.from("records").update({ data: { ...S, status: "deleted", deletedAt: now, deletedBy: u.id }, updated_at: now }).eq("col", "ptSlots").eq("id", sr.id);
        if (error) return json({ error: "지우지 못했어요" }, 500);
        return json({ ok: true, told: L.length });
      }
      return json({ error: "잘못된 요청이에요" }, 400);
    }

    if (b.op === "ptBook") {
      const sr = await getSlot(b.id); if (!sr) return json({ error: "시간을 찾지 못했어요. 새로고침해 주세요" }, 404);
      const S = sr.data || {}, ap = String(sr.apt_id);
      if (!isAdmin && !myR.has(ap)) return json({ error: "이 단지 회원만 예약할 수 있어요" }, 403);
      if (S.tid === u.id) return json({ error: "내가 연 시간은 예약할 수 없어요" }, 400);
      if (!phOk) return json({ error: "내 정보에 휴대폰 번호를 넣은 뒤 예약해 주세요", code: "nophone" }, 400);
      if (S.status === "deleted") return json({ error: "강사님이 이 시간을 닫았어요" }, 400);
      if (S.status !== "open") return json({ error: "지금은 예약을 받지 않는 시간이에요" }, 400);
      if (startMs(S) <= Date.now()) return json({ error: "이미 시작했거나 지난 시간이에요" }, 400);
      const L0 = await booksOf(sr.id);
      const mine = L0.find((x) => x.user_id === u.id && ["booked", "waiting"].includes(x.data?.status));
      if (mine) return json({ ok: true, status: mine.data.status, already: true });
      const cap = Number(S.cap || 1), n0 = L0.filter((x) => x.data?.status === "booked").length;
      const wantWait = b.wait === true;
      if (n0 >= cap && !wantWait) return json({ ok: false, full: true, error: "방금 자리가 다 찼어요. 대기로 걸어 둘 수 있어요" });
      const { data: dayB } = await sb.from("records").select("id").eq("col", "ptBooks").eq("user_id", u.id).eq("data->>date", S.date).in("data->>status", ["booked", "waiting"]);
      if ((dayB || []).length >= 3) return json({ error: "하루에 3개까지 예약할 수 있어요" }, 400);
      const id = "pb" + crypto.randomUUID().replace(/-/g, "").slice(0, 14), now = new Date().toISOString();
      const D: any = { id, sid: sr.id, aptId: ap, tid: S.tid, userId: u.id, name: clean(U.name, 20), phone: telFmt(digits(U.phone)), dong: clean(U.aptId === ap ? U.dong : ((U.memberships || []).find((m: any) => m.aptId === ap) || {}).dong, 10), ho: clean(U.aptId === ap ? U.ho : ((U.memberships || []).find((m: any) => m.aptId === ap) || {}).ho, 10), date: S.date, start: S.start, status: n0 >= cap ? "waiting" : "booked", createdAt: now };
      const { error } = await sb.from("records").insert({ col: "ptBooks", id, apt_id: ap, user_id: u.id, extra: sr.id, data: D });
      if (error) return json({ error: "예약을 저장하지 못했어요. 다시 눌러 주세요" }, 500);
      // 동시에 눌러 정원을 넘었으면: 늦게 들어온 쪽을 대기로 돌려요
      if (D.status === "booked") {
        const L1 = (await booksOf(sr.id)).filter((x) => x.data?.status === "booked").sort(byTime);
        if (L1.findIndex((x) => x.id === id) >= cap) {
          if (wantWait) { D.status = "waiting"; await putBook(id, D); }
          else { await sb.from("records").delete().eq("col", "ptBooks").eq("id", id); return json({ ok: false, full: true, error: "방금 자리가 다 찼어요. 대기로 걸어 둘 수 있어요" }); }
        }
      }
      await addNotis([S.tid], `${D.status === "booked" ? "새 예약" : "대기 신청"}: ${D.name}${D.dong ? ` (${D.dong}동 ${D.ho}호)` : ""} · ${slotTxt(S)}`, "/pt");
      return json({ ok: true, status: D.status });
    }

    if (b.op === "ptCancel") {
      const { data: br } = await sb.from("records").select("id,apt_id,user_id,extra,data").eq("col", "ptBooks").eq("id", clean(b.id, 60)).maybeSingle();
      if (!br) return json({ error: "예약을 찾지 못했어요" }, 404);
      const sr = await getSlot(br.extra), S = sr?.data || {};
      const D = br.data || {}, self = br.user_id === u.id, staffSide = S.tid === u.id || canMgr(br.apt_id);
      if (!self && !staffSide) return json({ error: "이 예약을 취소할 권한이 없어요" }, 403);
      if (!["booked", "waiting"].includes(D.status)) return json({ ok: true, already: true });
      if (self && !staffSide && D.status === "booked" && startMs(S) - Date.now() < CUT_H * 3600e3) {
        const T = all.find((x) => x.id === S.tid);
        return json({ error: `수업 ${CUT_H}시간 전부터는 직접 취소할 수 없어요. 강사님께 전화로 알려 주세요`, code: "late", tel: T && T.data?.telOpen ? telFmt(digits(T.data.phone)) : "" }, 400);
      }
      const ok = await putBook(br.id, { ...D, status: "cancelled", cancelledAt: new Date().toISOString(), cancelledBy: self ? "member" : "trainer", cancelledById: u.id });
      if (!ok) return json({ error: "취소하지 못했어요. 다시 눌러 주세요" }, 500);
      if (self) await addNotis([S.tid], `예약 취소: ${clean(D.name, 20)} · ${slotTxt(S)}`, "/pt");
      else await addNotis([br.user_id], `${slotTxt(S)} 예약이 강사·관리자 쪽에서 취소됐어요`, "/pt");
      const up = D.status === "booked" && sr ? await promote(sr) : null;
      return json({ ok: true, promoted: up || "" });
    }

    // ───── 등록한 PT 회원: 체험 → 계약서 → 수강권(10·20·30회) → 강사가 수업 시간을 바로 잡아 줘요 ─────
    const sideKind = (C: any) => C.fromKind === "h" || C.fromKind === "p" ? C.fromKind : /필라/.test(String(C.terms?.kind || "")) ? "p" : /헬스|PT/i.test(String(C.terms?.kind || "")) ? "h" : "";
    const loadPtCtx = async (apList: string[]) => {
      const { data: la } = apList.length ? await sb.from("records").select("id,apt_id,data").eq("col", "liteApps").in("apt_id", apList) : { data: [] as any[] };
      const { data: mcs } = await sb.from("records").select("id,data").eq("col", "mContracts");
      return { la: (la || []) as any[], mcs: ((mcs || []) as any[]).filter((r) => r.data?.status !== "cancelled") };
    };
    const contractOf = (mcs: any[], appId: string, k: string, A: any, tid: string) => {
      const t8 = digits(A.phone).slice(-8);
      const L = mcs.filter((r) => { const C = r.data || {}; const sk = sideKind(C); return (C.fromApp === appId || (t8.length === 8 && digits(C.mphone).slice(-8) === t8 && C.by === tid)) && (!sk || sk === k); })
        .sort((x, y) => (Number(y.data?.status === "signed") - Number(x.data?.status === "signed")) || String(y.data?.createdAt || "").localeCompare(String(x.data?.createdAt || "")));
      const C = L[0]?.data; return C ? { id: C.id, status: C.status, count: Number(C.terms?.count || 0), fee: Number(C.terms?.fee || 0), start: C.terms?.start || "", end: C.terms?.end || "", kind: C.terms?.kind || "" } : null;
    };
    const acctOf = (A: any, ap: string) => { const t8 = digits(A.phone).slice(-8); if (t8.length !== 8) return null; const H = all.filter((x) => digits(x.data?.phone).slice(-8) === t8 && !["blocked", "rejected"].includes(String(x.data?.status || ""))); return H.find((x) => rolesOf(x.data || {}).has(ap)) || H.find((x) => x.data?.role !== "admin") || null; };
    const canSide = (o: any, ap: string) => !!o && !!o.tid && (o.tid === u.id || canMgr(ap));
    if (b.op === "ptMembers") {
      const aps = (isAdmin ? [...aptName.keys()] : [...myR.entries()].filter(([, s2]) => s2.has("trainer") || s2.has("staff")).map(([ap]) => ap));
      const { la, mcs } = await loadPtCtx(aps);
      const rows: any[] = [];
      la.forEach((r) => { const A = r.data || {}; if (["cancelled", "canceled", "rejected", "moved", "deleted"].includes(String(A.status || ""))) return;
        ["h", "p"].forEach((k) => { const o = A.ot?.[k]; if (!o || o.res !== "reg" || !canSide(o, r.apt_id)) return; rows.push({ r, A, k, o }); }); });
      const uids = new Map<string, string>();
      rows.forEach((x) => { const M = acctOf(x.A, x.r.apt_id); x.uid = M ? M.id : ""; if (M) uids.set(M.id, M.id); });
      let books: any[] = [];
      if (uids.size) { const { data: bk } = await sb.from("records").select("id,user_id,extra,data").eq("col", "ptBooks").in("user_id", [...uids.keys()]); books = ((bk || []) as any[]).filter((x) => ["booked", "done", "noshow"].includes(String(x.data?.status))); }
      const list = rows.map(({ r, A, k, o, uid }) => {
        const C = contractOf(mcs, r.id, k, A, o.tid);
        const S = books.filter((x) => x.user_id === uid && x.data?.tid === o.tid).map((x) => ({ id: x.id, sid: x.extra, date: x.data?.date, start: x.data?.start, status: x.data?.status })).sort((x, y) => String(x.date + x.start).localeCompare(String(y.date + y.start)));
        const pass = Number(o.pass || 0) || (C && C.count) || 0, amt = Number(o.amt || 0) || (C && C.fee) || 0;
        return { appId: r.id, amt, k, aptId: r.apt_id, aptName: aptName.get(r.apt_id) || "", name: clean(A.name, 20), phone: telFmt(digits(A.phone)), dong: clean(A.dong, 10), ho: clean(A.ho, 10), tid: o.tid, tname: clean(all.find((x) => x.id === o.tid)?.data?.name, 20), uid, contract: C, pass, passSet: !!o.pass, sessions: S, used: S.length, left: pass ? Math.max(0, pass - S.length) : null };
      }).sort((x, y) => x.name.localeCompare(y.name, "ko"));
      return json({ ok: true, me: u.id, list, today: todayP });
    }
    if (b.op === "ptPass" || b.op === "ptAssign") {
      const { data: ar } = await sb.from("records").select("id,apt_id,data").eq("col", "liteApps").eq("id", clean(b.appId, 80)).maybeSingle();
      if (!ar) return json({ error: "회원을 찾지 못했어요" }, 404);
      const k = b.k === "p" ? "p" : "h", A = ar.data || {}, o = A.ot?.[k], ap = String(ar.apt_id || "");
      if (!canSide(o, ap)) return json({ error: "담당 강사나 관리자만 할 수 있어요" }, 403);
      if (o.res !== "reg") return json({ error: "등록한 회원만 수업을 잡을 수 있어요. 먼저 '등록했어요'를 눌러 주세요" }, 400);
      if (b.op === "ptPass") {
        const n = Math.round(Number(String(b.pass ?? "").replace(/[^\d]/g, ""))); if (!(n >= 1 && n <= 200)) return json({ error: "수강 횟수를 1회부터 200회까지 숫자로 적어 주세요" }, 400);
        const hasAmt = b.amt !== undefined && b.amt !== null && String(b.amt) !== "";
        const amt = hasAmt ? Math.min(100000000, Math.round(Number(String(b.amt).replace(/[^\d]/g, "")) || 0)) : Number(o.amt || 0);
        const nd = { ...A, ot: { ...A.ot, [k]: { ...o, pass: n, amt, passAt: new Date().toISOString(), passBy: u.id, log: [...(o.log || []), { at: new Date().toISOString(), by: u.id, name: clean(U.name, 20), act: `수강권 ${n}회${hasAmt ? ` · ${amt.toLocaleString("ko-KR")}원` : ""}` }].slice(-1000) } } };
        const { error } = await sb.from("records").update({ data: nd }).eq("col", "liteApps").eq("id", ar.id);
        if (error) return json({ error: "저장하지 못했어요" }, 500);
        return json({ ok: true, pass: n, amt });
      }
      // ptAssign: 날짜·시간·길이를 받아 1:1 수업 자리를 만들고 그 회원 예약까지 한 번에 잡아요
      const M = acctOf(A, ap);
      if (!M) return json({ error: "회원님이 아파트홈에 가입해야 수업을 잡을 수 있어요. 가입을 안내해 주세요", code: "noacct" }, 400);
      const date = String(b.date || ""), start = String(b.start || ""), dur = Math.round(Number(b.dur));
      if (!okD(date) || date < todayP || date > addD(todayP, 93)) return json({ error: "날짜를 다시 골라 주세요" }, 400);
      if (!okT(start)) return json({ error: "시간을 다시 골라 주세요" }, 400);
      if (![30, 40, 50, 60, 90].includes(dur)) return json({ error: "수업 길이를 골라 주세요" }, 400);
      if (Date.parse(`${date}T${start}:00+09:00`) <= Date.now()) return json({ error: "이미 지난 시간이에요" }, 400);
      const s0 = toMin(start), e0 = s0 + dur; if (e0 > 24 * 60) return json({ error: "자정을 넘는 수업은 잡을 수 없어요" }, 400);
      const { data: ex } = await sb.from("records").select("data").eq("col", "ptSlots").eq("data->>tid", o.tid).eq("data->>date", date);
      if ((ex || []).some((r: any) => r.data?.status !== "deleted" && toMin(r.data.start) < e0 && s0 < toMin(r.data.end))) return json({ error: "그 시간에 이미 다른 수업이 있어요. 다른 시간을 골라 주세요", code: "clash" }, 400);
      // 남은 횟수 확인(수강권이 있으면)
      const { mcs } = await loadPtCtx([]);
      const C = contractOf(mcs, ar.id, k, A, o.tid), pass = Number(o.pass || 0) || (C && C.count) || 0;
      const { data: bk } = await sb.from("records").select("id,data").eq("col", "ptBooks").eq("user_id", M.id).eq("data->>tid", o.tid);
      const used = ((bk || []) as any[]).filter((x) => ["booked", "done", "noshow"].includes(String(x.data?.status))).length;
      if (pass && used >= pass && b.force !== true) return json({ error: `수강권 ${pass}회를 모두 잡았어요`, code: "full", pass, used }, 400);
      const T = all.find((x) => x.id === o.tid), kind = k === "p" ? "필라테스" : "헬스 PT", now = new Date().toISOString();
      const sid = "ps" + crypto.randomUUID().replace(/-/g, "").slice(0, 14), bid = "pb" + crypto.randomUUID().replace(/-/g, "").slice(0, 14);
      const SD = { id: sid, aptId: ap, tid: o.tid, tname: clean(T?.data?.name, 20), date, start, end: fromMin(e0), dur, kind, cap: 1, memo: "", status: "open", assigned: M.id, appId: ar.id, by: u.id, createdAt: now };
      const { error: e1 } = await sb.from("records").insert({ col: "ptSlots", id: sid, apt_id: ap, user_id: o.tid, extra: o.tid, data: SD });
      if (e1) return json({ error: "수업을 저장하지 못했어요. 잠시 뒤 다시 해 주세요" }, 500);
      const BD = { id: bid, sid, aptId: ap, tid: o.tid, userId: M.id, name: clean(A.name || M.data?.name, 20), phone: telFmt(digits(A.phone)), dong: clean(A.dong, 10), ho: clean(A.ho, 10), date, start, status: "booked", createdAt: now, assignedBy: u.id, appId: ar.id };
      const { error: e2 } = await sb.from("records").insert({ col: "ptBooks", id: bid, apt_id: ap, user_id: M.id, extra: sid, data: BD });
      if (e2) { await sb.from("records").update({ data: { ...SD, status: "deleted", deletedAt: now, deletedBy: u.id } }).eq("col", "ptSlots").eq("id", sid); return json({ error: "예약을 저장하지 못했어요. 다시 해 주세요" }, 500); }
      await addNotis([M.id], `${clean(T?.data?.name, 20)} 강사님이 ${kind} 수업을 잡았어요: ${dLabel(date)} ${start}`, "/pt");
      if (o.tid !== u.id) await addNotis([o.tid], `${clean(U.name, 20)}님이 ${clean(A.name, 20)} 회원 ${kind} 수업을 잡았어요: ${dLabel(date)} ${start}`, "/pt");
      return json({ ok: true, sid, bid, used: used + 1, pass });
    }
    if (b.op === "ptMark") {
      const { data: br } = await sb.from("records").select("id,apt_id,user_id,extra,data").eq("col", "ptBooks").eq("id", clean(b.id, 60)).maybeSingle();
      if (!br) return json({ error: "예약을 찾지 못했어요" }, 404);
      const sr = await getSlot(br.extra), S = sr?.data || {};
      if (S.tid !== u.id && !canMgr(br.apt_id)) return json({ error: "이 수업을 체크할 권한이 없어요" }, 403);
      const st = String(b.st);
      if (!["done", "noshow", "booked"].includes(st)) return json({ error: "잘못된 요청이에요" }, 400);
      if (br.data?.status === "cancelled" || br.data?.status === "waiting") return json({ error: "확정된 예약만 체크할 수 있어요" }, 400);
      if (st !== "booked" && startMs(S) - Date.now() > 60 * 60e3) return json({ error: "수업 1시간 전부터 체크할 수 있어요" }, 400);
      const ok = await putBook(br.id, { ...br.data, status: st, markedAt: new Date().toISOString(), markedBy: u.id });
      if (!ok) return json({ error: "저장하지 못했어요" }, 500);
      return json({ ok: true });
    }
  }

  if (b.op === "myClass" || b.op === "assignApp" || b.op === "assignProg" || b.op === "revealPhone" || b.op === "attend" || b.op === "attendQR" || b.op === "history" || b.op === "moveApp" || b.op === "trQs" || b.op === "trAsk" || b.op === "trReply" || b.op === "trDone" || b.op === "offNotice" || b.op === "classQR" || b.op === "fwdTrainer" || b.op === "trUp" || b.op === "svReport" || b.op === "svShare" || b.op === "roster" || b.op === "rosterAct" || b.op === "rosterLogs" || b.op === "attendMany" || b.op === "myTodo" || b.op === "todoPass" || b.op === "todoPeople" || b.op === "otList" || b.op === "otAssign" || b.op === "otAuto" || b.op === "otSet" || b.op === "otRule" || b.op === "otStep" || b.op === "ctList" || b.op === "ctMake" || b.op === "ctGet" || b.op === "ctSign" || b.op === "ctCancel" || b.op === "ctMine" || b.op === "ctSealGet" || b.op === "ctSealSet" || b.op === "mcList" || b.op === "mcMake" || b.op === "mcGet" || b.op === "mcSign" || b.op === "mcCancel" || b.op === "mcMine" || b.op === "mcPrefill" || b.op === "mcFind" || b.op === "mcEdit") {
    const roleSets = (V: any) => {
      const tr = new Set<string>(), st = new Set<string>();
      if (V.status === "approved" && V.aptId) { if (V.role === "trainer") tr.add(V.aptId); if (V.role === "staff") st.add(V.aptId); }
      (V.memberships || []).forEach((m: any) => { if (m.status === "approved" && m.aptId) { if (m.role === "trainer") tr.add(m.aptId); if (m.role === "staff") st.add(m.aptId); } });
      return { tr, st };
    };
    const mine = roleSets(U);
    const canManage = (aptId: string) => isAdmin || mine.st.has(aptId);
    // 강사는 수강생에게 번호 공개에 동의해야 수강생 정보를 볼 수 있어요 (관리자 미리보기는 예외)
    if (!isAdmin && !mine.st.size && mine.tr.size && !U.telOpen && ["myClass", "history", "revealPhone", "attend", "attendMany", "attendQR", "trQs", "trReply", "roster", "rosterAct", "otList", "otSet"].includes(b.op))
      return json({ error: "수강생 정보를 보려면 먼저 번호 공개에 동의해 주세요", code: "needTel" }, 403);
    const isTrainerOf = (x: any, aptId: string) => { const s2 = roleSets(x.data || {}); return s2.tr.has(aptId); };

    // 관리자 → 강사에게 문의 확인 요청: 그 강사가 질문함에서 이 문의를 보고 바로 답할 수 있게 열어 줘요
    if (b.op === "fwdTrainer") {
      const { data: cr } = await sb.from("records").select("id,apt_id,data").eq("col", "complaints").eq("id", clean(b.id, 80)).maybeSingle();
      if (!cr) return json({ error: "문의를 찾지 못했어요" }, 404);
      const D = cr.data || {}, ap = String(cr.apt_id || D.aptId || "");
      if (!canManage(ap)) return json({ error: "관리자만 강사에게 보낼 수 있어요" }, 403);
      const want = (Array.isArray(b.to) ? b.to : []).map((x: unknown) => clean(x, 60)).filter(Boolean).slice(0, 10);
      // 받는 사람: 강사(질문함으로), 단지 관리자·총괄관리자(관리자 화면 답장 창으로)
      const isOp = (x: any) => x.data?.role === "admin" || roleSets(x.data || {}).st.has(ap);
      const T = all.filter((x) => want.includes(x.id) && (isTrainerOf(x, ap) || (x.data?.role === "trainer" && x.data?.status === "approved") || isOp(x)));
      if (!T.length) return json({ error: "보낼 담당자를 골라 주세요" }, 400);
      const now = new Date().toISOString(), ids = T.map((x) => x.id);
      const trIds = T.filter((x) => !isOp(x)).map((x) => x.id), opIds = T.filter((x) => isOp(x)).map((x) => x.id);
      const fwdTo = [...new Set([...(Array.isArray(D.fwdTo) ? D.fwdTo : []), ...trIds])];
      const fwdLog = [...(Array.isArray(D.fwdLog) ? D.fwdLog : []), { to: ids, by: u.id, name: clean(U.name, 20), at: now }].slice(-20);
      const { error } = await sb.from("records").update({ data: { ...D, fwdTo, fwdLog, fwdAt: now } }).eq("col", "complaints").eq("id", cr.id);
      if (error) return json({ error: "저장하지 못했어요. 잠시 뒤 다시 해 주세요" }, 500);
      if (trIds.length) await addNotis(trIds, `확인 부탁드려요: ${clean(D.title || D.body, 50)}`, `/class?q=${cr.id}#q`);
      if (opIds.length) {
        const rows = opIds.filter((id) => id !== u.id).map((id) => { const nid = crypto.randomUUID(); return { col: "notifications", id: nid, apt_id: null, user_id: id, extra: u.id, data: { id: nid, userId: id, from: u.id, cid: cr.id, text: clean(`확인 부탁드려요(${clean(U.name, 20)}): ${clean(D.title || D.body, 50)}`, 160), link: "admin/complaints", read: false, createdAt: now } }; });
        if (rows.length) await sb.from("records").insert(rows);
      }
      return json({ ok: true, link: `https://apt-home.co.kr/q/${cr.id}`, to: T.map((x) => ({ id: x.id, name: clean(x.data?.name, 20), phone: digits(x.data?.phone) })) });
    }

    // 설문 결과 보고서: 총괄관리자 전체, 단지 관리자는 자기 단지 설문만. 보고서 링크(/r/설문번호)로 관리자끼리 주고받아요
    if (b.op === "svReport" || b.op === "svShare") {
      const { data: sr } = await sb.from("records").select("id,apt_id,data,updated_at").eq("col", "surveys").eq("id", clean(b.id, 60)).maybeSingle();
      if (!sr) return json({ error: "설문을 찾지 못했어요" }, 404);
      const S = sr.data || {}, ap = String(sr.apt_id || S.aptId || "");
      if (!canManage(ap)) return json({ error: "이 설문 결과는 총괄관리자와 이 단지 관리자만 볼 수 있어요", code: "deny" }, 403);
      const staffOf = (x: any) => roleSets(x.data || {}).st.has(ap);
      const ppl = all.filter((x) => x.id !== u.id && x.data?.status !== "blocked" && (x.data?.role === "admin" || staffOf(x)));
      const seenP = new Set<string>(), people = ppl.filter((x) => { const k = realPh(x.data?.phone) || x.id; if (seenP.has(k)) return false; seenP.add(k); return true; })
        .map((x) => ({ id: (realPh(x.data?.phone) ? ppl.filter((y) => realPh(y.data?.phone) === realPh(x.data?.phone)).map((y) => y.id) : [x.id]).join(","), name: clean(x.data?.name, 20), kind: x.data?.role === "admin" ? "a" : "s" }));
      if (b.op === "svShare") {
        const want = new Set((Array.isArray(b.to) ? b.to : []).flatMap((x: unknown) => String(x || "").split(",")).map((x: string) => clean(x, 60)).filter(Boolean));
        const ids = ppl.map((x) => x.id).filter((id) => want.has(id));
        if (!ids.length) return json({ error: "받을 관리자를 골라 주세요" }, 400);
        const now = new Date().toISOString(), memo = clean(b.memo, 80);
        const rows = ids.map((id) => { const nid = crypto.randomUUID(); return { col: "notifications", id: nid, apt_id: null, user_id: id, extra: u.id, data: { id: nid, userId: id, from: u.id, text: clean(`설문 결과를 보냈어요(${clean(U.name, 20)}): ${clean(S.title, 50)}${memo ? " · " + memo : ""}`, 180), link: `/r/${sr.id}`, read: false, createdAt: now } }; });
        await sb.from("records").insert(rows);
        const shareLog = [...(Array.isArray(S.shareLog) ? S.shareLog : []), { by: u.id, name: clean(U.name, 20), to: ids, at: now }].slice(-30);
        await sb.from("records").update({ data: { ...S, shareLog } }).eq("col", "surveys").eq("id", sr.id);
        return json({ ok: true, n: ids.length });
      }
      const { data: an } = await sb.from("records").select("data").eq("col", "surveyAnswers").eq("data->>surveyId", sr.id);
      const A = (an || []).map((x: any) => x.data || {});
      const byU = new Map(all.map((x) => [x.id, x.data || {}]));
      const imp = S.imported || {}, impTotal = Number(imp.total) || 0;
      const qs = (Array.isArray(S.questions) ? S.questions : []).map((q: any) => {
        const st = (Array.isArray(imp.stats) ? imp.stats : []).find((x: any) => x.id === q.id || String(x.text || "").trim() === String(q.text || "").trim()) || {};
        const ty = q.type === "TEXT" ? "TEXT" : q.type === "RATING" ? "RATING" : "CHOICE";
        const vals = A.map((a: any) => a.answers?.[q.id]).filter((v: any) => v != null && v !== "" && !(Array.isArray(v) && !v.length));
        const out: any = { id: q.id, text: clean(String(q.text || "").replace(/\uFEFF/g, ""), 300), type: ty, multi: q.multi === true, answered: vals.length };
        if (ty === "TEXT") out.texts = [...(st.texts || []).map((t: any) => clean(typeof t === "string" ? t : t?.text || t?.answer, 400)), ...vals.map((v: any) => clean(v, 400))].filter(Boolean).slice(0, 300);
        else if (ty === "RATING") { const r = st.rating || {}, c0 = Number(r.count || r.totalCount) || 0, nums = vals.map(Number).filter((n: number) => n > 0); const dist = [1, 2, 3, 4, 5].map((k) => nums.filter((n: number) => n === k).length); out.count = c0 + nums.length; out.avg = out.count ? ((Number(r.average || r.avg) || 0) * c0 + nums.reduce((x: number, y: number) => x + y, 0)) / out.count : 0; out.dist = dist; }
        else out.options = (Array.isArray(q.options) ? q.options : []).map((o: any) => { const t = String(o); const io = (st.options || []).find((v: any) => String(v.optionText || v.text || v.option || "").trim() === t.trim()); return { t: clean(t.replace(/\uFEFF/g, ""), 120), n: (Number(io?.count || io?.responseCount) || 0) + vals.filter((v: any) => [].concat(v).map(String).includes(t)).length }; });
        out.answered += Number(st.count || st.responseCount || st.totalCount) || 0;
        return out;
      });
      const { data: aps } = await sb.from("records").select("data").eq("col", "apartments").eq("id", ap).maybeSingle();
      const residents = all.filter((x) => { const d = x.data || {}; return d.status === "approved" && d.role === "resident" && (d.aptId === ap || (d.memberships || []).some((m: any) => m.aptId === ap && m.status === "approved")); });
      const hh = new Set(residents.map((x) => `${x.data.dong || ""}-${x.data.ho || ""}`).filter((k) => k !== "-")).size;
      const who = S.anonymous ? [] : A.map((a: any) => { const d: any = byU.get(a.userId) || {}; return { name: clean(d.name || "(탈퇴 회원)", 20), dong: clean(d.dong, 10), ho: clean(d.ho, 10), at: String(a.createdAt || "") }; }).sort((x: any, y: any) => x.at.localeCompare(y.at));
      return json({ ok: true, me: { name: clean(U.name, 20), admin: isAdmin }, people, survey: { id: sr.id, title: clean(String(S.title || "").replace(/\uFEFF/g, ""), 120), desc: clean(String(S.desc || "").replace(/\uFEFF/g, ""), 600), startAt: S.startAt || "", endAt: S.endAt || "", active: S.active !== false, anonymous: !!S.anonymous, doneNoticeAt: S.doneNoticeAt || "", shareLog: (S.shareLog || []).slice(-5).map((x: any) => ({ name: x.name, n: (x.to || []).length, at: x.at })) }, apt: { id: ap, name: clean(aps?.data?.name, 60) }, total: impTotal + A.length, imported: impTotal, live: A.length, households: Number(aps?.data?.households) || hh, hhBase: Number(aps?.data?.households) ? "단지 전체" : "가입", residents: residents.length, questions: qs, who });
    }

    // 강사 → 단지 관리자·총괄관리자에게 넘기기: 받을 사람 목록(list) 또는 보내기(to)
    if (b.op === "trUp") {
      if (b.as) return json({ error: "미리보기 화면에서는 할 수 없어요" }, 400);
      const { data: cr } = await sb.from("records").select("id,apt_id,data").eq("col", "complaints").eq("id", clean(b.id, 80)).maybeSingle();
      if (!cr) return json({ error: "질문을 찾지 못했어요" }, 404);
      const D = cr.data || {}, ap = String(cr.apt_id || D.aptId || "");
      const asT = (D.kind === "coach" && (D.toTrainer || []).includes(u.id)) || (D.fwdTo || []).includes(u.id);
      if (!asT && !canManage(ap)) return json({ error: "이 질문을 넘길 수 있는 분이 아니에요" }, 403);
      const { data: stg } = await sb.from("records").select("data").eq("col", "settings").eq("id", "main").maybeSingle();
      const pick: string[] = Array.isArray(stg?.data?.notiTo) ? stg!.data.notiTo : [];
      const seen = new Set<string>(), opts: any[] = [];
      const push = (x: any, kind: string) => { const ph = realPh(x.data?.phone), k = ph || x.id; if (x.id === u.id || x.data?.status === "blocked") return; const o = opts.find((y) => y.k === k); if (o) { o.ids.push(x.id); return; } if (seen.has(k)) return; seen.add(k); opts.push({ k, ids: [x.id], name: clean(x.data?.name, 20), kind, phone: ph }); };
      all.filter((x) => roleSets(x.data || {}).st.has(ap)).forEach((x) => push(x, "s"));
      all.filter((x) => x.data?.role === "admin" && (pick.length ? pick.includes(x.id) : true)).forEach((x) => push(x, "a"));
      if (!Array.isArray(b.to)) return json({ ok: true, list: opts.map((o) => ({ id: o.ids.join(","), name: o.name, kind: o.kind, phone: telFmt(o.phone) })), link: `https://apt-home.co.kr/q/${cr.id}` });
      const want = new Set((b.to as unknown[]).flatMap((x) => String(x || "").split(",")).map((x) => clean(x, 60)).filter(Boolean));
      const P = opts.filter((o) => o.ids.some((id: string) => want.has(id)));
      if (!P.length) return json({ error: "받을 사람을 골라 주세요" }, 400);
      const now = new Date().toISOString(), ids = P.flatMap((o) => o.ids);
      const upLog = [...(Array.isArray(D.upLog) ? D.upLog : []), { to: ids, by: u.id, name: clean(U.name, 20), at: now }].slice(-20);
      const { error } = await sb.from("records").update({ data: { ...D, upLog, upAt: now } }).eq("col", "complaints").eq("id", cr.id);
      if (error) return json({ error: "저장하지 못했어요. 잠시 뒤 다시 해 주세요" }, 500);
      const rows = ids.map((id) => { const nid = crypto.randomUUID(); return { col: "notifications", id: nid, apt_id: null, user_id: id, extra: u.id, data: { id: nid, userId: id, from: u.id, cid: cr.id, text: clean(`확인 부탁드려요(${clean(U.name, 20)} 강사): ${clean(D.title || D.body, 50)}`, 160), link: "admin/complaints", read: false, createdAt: now } }; });
      if (rows.length) await sb.from("records").insert(rows);
      return json({ ok: true, phones: [...new Set(P.map((o) => o.phone).filter(Boolean))] });
    }


    // ── 강사 프리랜서 계약서: 총괄관리자가 강사 이름·번호로 만들고, 강사는 로그인해서 휴대폰으로 읽고 서명해요 ──
    // 번호로 가입한 계정을 찾아 연결하고, 아직 가입 전이면 전용 가입 링크를 함께 만들어 가입하는 순간 연결돼요.
    // 연결된 강사는 계약서에 서명해야 앱을 쓸 수 있어요(총괄관리자 제외).
    if (b.op === "ctList" || b.op === "ctMake" || b.op === "ctGet" || b.op === "ctSign" || b.op === "ctCancel" || b.op === "ctMine" || b.op === "ctSealGet" || b.op === "ctSealSet") {
      const { data: apsC } = await sb.from("records").select("id,data").eq("col", "apartments");
      const apNm = new Map(((apsC || []) as any[]).map((a) => [a.id, clean(a.data?.name, 40)]));
      const liveApts = ((apsC || []) as any[]).filter((a) => !a.data?.test && !a.data?.parentApt && !a.data?.ended).map((a) => a.id);
      const myTail = digits(U.phone).slice(-8);
      const strip = (r: any) => { const D = r.data || {}; return { id: r.id, aptId: D.aptId, aptName: D.aptName, tid: D.tid || "", tname: D.tname, tphone: telFmt(digits(D.tphone)), status: D.status, start: D.terms?.start, end: D.terms?.end, createdAt: D.createdAt, byName: D.byName, signedAt: D.signedAt || "", cancelledAt: D.cancelledAt || "", inv: D.inv || "" }; };
      const canSee = (D: any) => isAdmin || (!!D.tid && D.tid === u.id);
      const sealOf = async () => { const { data: sr } = await sb.from("records").select("data").eq("col", "seals").eq("id", "sunrise").maybeSingle(); return sr?.data || null; };
      // 아직 계정이 연결되지 않은 계약서는 같은 번호로 가입한 강사 본인이 열면 그때 연결해요
      const bindMine = async () => {
        if (myTail.length !== 8) return;
        const { data: pend } = await sb.from("records").select("id,data").eq("col", "contracts").eq("data->>status", "sent");
        for (const r of ((pend || []) as any[]).filter((r) => !r.data?.tid && digits(r.data?.tphone).slice(-8) === myTail)) {
          await sb.from("records").update({ data: { ...r.data, tid: u.id, tname: clean(U.name, 20) || r.data.tname, boundAt: new Date().toISOString() }, user_id: u.id }).eq("col", "contracts").eq("id", r.id);
        }
      };
      if (b.op === "ctSealGet" || b.op === "ctSealSet") {
        if (!isAdmin) return json({ error: "도장함은 총괄관리자만 볼 수 있어요" }, 403);
        if (b.op === "ctSealGet") { const S = await sealOf(); return json({ ok: true, seal: S ? { img: S.img, name: S.name, at: S.at, byName: S.byName } : null }); }
        const img = String(b.img || "");
        if (!/^data:image\/png;base64,[A-Za-z0-9+/=]+$/.test(img) || img.length < 500 || img.length > 400000) return json({ error: "도장 그림을 다시 골라 주세요(PNG, 300KB 이하)" }, 400);
        const now = new Date().toISOString();
        const S = { img, name: clean(b.name, 40) || "(주)선라이즈컨설팅 법인 인감", at: now, by: u.id, byName: clean(U.name, 20) };
        const { data: ex0 } = await sb.from("records").select("id").eq("col", "seals").eq("id", "sunrise").maybeSingle();
        const { error } = ex0 ? await sb.from("records").update({ data: S, updated_at: now }).eq("col", "seals").eq("id", "sunrise") : await sb.from("records").insert({ col: "seals", id: "sunrise", data: S });
        if (error) return json({ error: "도장을 저장하지 못했어요" }, 500);
        return json({ ok: true });
      }
      if (b.op === "ctMine") {
        if (isAdmin) return json({ ok: true, pend: [] });
        await bindMine();
        const { data: mine } = await sb.from("records").select("id,data").eq("col", "contracts").eq("data->>status", "sent").eq("data->>tid", u.id);
        return json({ ok: true, pend: ((mine || []) as any[]).map((r) => ({ id: r.id, aptName: clean(r.data?.aptName, 40) })) });
      }
      if (b.op === "ctList") {
        if (!isAdmin) await bindMine();
        const { data: cs } = await sb.from("records").select("id,data").eq("col", "contracts");
        const L = ((cs || []) as any[]).filter((r) => canSee(r.data || {})).sort((x, y) => String(y.data?.createdAt || "").localeCompare(String(x.data?.createdAt || "")));
        return json({ ok: true, me: u.id, manage: isAdmin, list: L.map(strip), apts: isAdmin ? liveApts.map((id: string) => ({ id, name: apNm.get(id) || "" })).filter((a: any) => a.name).sort((x: any, y: any) => x.name.localeCompare(y.name, "ko")) : [], sealOk: isAdmin ? !!(await sealOf()) : undefined });
      }
      if (b.op === "ctMake") {
        if (!isAdmin) return json({ error: "계약서는 총괄관리자만 만들 수 있어요" }, 403);
        const ap = clean(b.aptId, 60);
        if (!liveApts.includes(ap)) return json({ error: "단지를 골라 주세요" }, 400);
        const nm = clean(b.name, 20), ph = digits(b.phone);
        if (!nm) return json({ error: "강사 이름을 적어 주세요" }, 400);
        if (!/^01\d{8,9}$/.test(ph)) return json({ error: "강사 휴대폰 번호를 정확히 적어 주세요" }, 400);
        const dOk = (v: unknown) => /^\d{4}-\d{2}-\d{2}$/.test(String(v || ""));
        if (!dOk(b.start) || !dOk(b.end) || String(b.end) < String(b.start)) return json({ error: "계약 기간을 바르게 골라 주세요" }, 400);
        const payType = ["month", "per", "rate"].includes(String(b.payType)) ? String(b.payType) : "";
        const num = (v: unknown) => Math.round(Number(String(v ?? "").replace(/[^\d.]/g, "")) || 0);
        const payAmt = Math.min(100000000, num(b.payAmt)), payRate = Math.min(100, Number(String(b.payRate ?? "").replace(/[^\d.]/g, "")) || 0);
        if (!payType) return json({ error: "강사료 방식을 골라 주세요" }, 400);
        if ((payType === "rate" ? !payRate : !payAmt)) return json({ error: payType === "rate" ? "강사료 비율(%)을 적어 주세요" : "강사료 금액을 적어 주세요" }, 400);
        const payDay = Math.min(31, Math.max(1, num(b.payDay) || 10));
        const S = await sealOf();
        if (!S) return json({ error: "도장함에 법인 인감이 없어요. 먼저 도장을 넣어 주세요", code: "noseal" }, 400);
        const sealHash = [...new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(String(S.img))))].map((x) => x.toString(16).padStart(2, "0")).join("").slice(0, 16);
        // 번호로 계정 찾기(동명이인 걱정 없이 번호 뒤 8자리로 맞춰요)
        const hit = all.filter((x) => digits(x.data?.phone).slice(-8) === ph.slice(-8) && !["blocked", "rejected"].includes(String(x.data?.status || "")));
        const T = hit.find((x) => isTrainerOf(x, ap)) || hit.find((x) => x.data?.role === "trainer") || hit[0] || null;
        const now = new Date().toISOString();
        let inv = "", invLink = "";
        if (!T) {
          // 가입 전이면 전용 가입 링크를 같이 만들어요(이미 있으면 그 링크)
          const { data: ivs } = await sb.from("records").select("id,data").eq("col", "invites");
          const live = ((ivs || []) as any[]).find((r) => r.data?.status !== "cancelled" && !r.data?.usedBy && Date.parse(r.data?.exp || 0) > Date.now() && r.data?.aptId === ap && digits(r.data?.phone).slice(-8) === ph.slice(-8));
          if (live) inv = live.id;
          else {
            const taken = (c: string) => ((ivs || []) as any[]).some((r) => String(r.id).toLowerCase() === c);
            const base = nameSlug(nm); for (let k = 1; k < 100 && !inv && base; k++) { const c = k === 1 ? base : base + k; if (!taken(c)) inv = c; }
            if (!inv) { const ABC = "abcdefghijkmnpqrstuvwxyz23456789"; for (let t = 0; t < 8 && !inv; t++) { const c = Array.from(crypto.getRandomValues(new Uint8Array(6))).map((n) => ABC[n % ABC.length]).join(""); if (!taken(c)) inv = c; } }
            if (!inv) return json({ error: "가입 링크를 만들지 못했어요. 다시 눌러 주세요" }, 500);
            const I = { id: inv, name: nm, phone: ph, role: "trainer", aptId: ap, affiliation: clean(b.affiliation, 40), specialty: "", photo: "", exp: new Date(Date.now() + 30 * 864e5).toISOString(), by: u.id, byName: clean(U.name, 20), createdAt: now, forContract: true };
            const { error: ie } = await sb.from("records").insert({ col: "invites", id: inv, data: I });
            if (ie) return json({ error: "가입 링크를 만들지 못했어요. 다시 눌러 주세요" }, 500);
          }
          invLink = `https://apt-home.co.kr/j/${inv}`;
        }
        const terms = { start: String(b.start), end: String(b.end), work: clean(b.work, 120) || "헬스·필라테스 개인 레슨(PT)과 체험(OT) 수업", place: clean(b.place, 80) || `${apNm.get(ap) || ""} 커뮤니티센터`, payType, payAmt, payRate, payDay, special: clean(b.special, 1500) };
        const ABC = "abcdefghijkmnpqrstuvwxyz23456789"; const id = "ct_" + Array.from(crypto.getRandomValues(new Uint8Array(10))).map((n) => ABC[n % ABC.length]).join("");
        const D = { id, tv: 1, aptId: ap, aptName: apNm.get(ap) || "", tid: T ? T.id : "", tname: nm, accName: T ? clean(T.data?.name, 20) : "", tphone: ph, inv, terms, sealHash, status: "sent", createdAt: now, by: u.id, byName: clean(U.name, 20) };
        const { error } = await sb.from("records").insert({ col: "contracts", id, apt_id: null, user_id: T ? T.id : null, data: D }); // 단지 관리자가 직접 읽지 못하게 단지 칸은 비워 둬요
        if (error) return json({ error: "계약서를 저장하지 못했어요. 잠시 뒤 다시 해 주세요" }, 500);
        if (T) await addNotis([T.id], `강사 계약서가 도착했어요(${apNm.get(ap) || ""}). 서명해야 앱을 계속 쓸 수 있어요`, `/contract?id=${id}`);
        return json({ ok: true, id, link: `https://apt-home.co.kr/contract?id=${id}`, matched: T ? { name: clean(T.data?.name, 20), role: T.data?.role } : null, invLink });
      }
      const { data: cr } = await sb.from("records").select("id,data").eq("col", "contracts").eq("id", clean(b.id, 40)).maybeSingle();
      if (cr && !isAdmin && !cr.data?.tid && cr.data?.status === "sent" && myTail.length === 8 && digits(cr.data?.tphone).slice(-8) === myTail) { await bindMine(); cr.data = { ...cr.data, tid: u.id }; }
      if (!cr || !canSee(cr.data || {})) return json({ error: "계약서를 찾지 못했어요. 계약서에 적힌 번호로 가입한 계정으로 로그인해 주세요" }, 404);
      const C = cr.data || {};
      if (b.op === "ctGet") { const S = await sealOf(); return json({ ok: true, me: u.id, manage: isAdmin, c: { ...C, tphone: telFmt(digits(C.tphone)) }, seal: S ? S.img : "" }); }
      if (b.op === "ctCancel") {
        if (!isAdmin) return json({ error: "총괄관리자만 취소할 수 있어요" }, 403);
        if (C.status !== "sent") return json({ error: C.status === "signed" ? "서명을 마친 계약서는 취소할 수 없어요" : "이미 취소한 계약서예요" }, 400);
        await sb.from("records").update({ data: { ...C, status: "cancelled", cancelledAt: new Date().toISOString(), cancelledBy: u.id } }).eq("col", "contracts").eq("id", cr.id);
        return json({ ok: true });
      }
      // ctSign: 강사 본인만, 한 번만
      if (C.tid !== u.id) return json({ error: "계약 당사자인 강사만 서명할 수 있어요" }, 403);
      if (C.status !== "sent") return json({ error: C.status === "signed" ? "이미 서명한 계약서예요" : "취소된 계약서예요" }, 400);
      if (b.agree !== true) return json({ error: "계약 내용에 동의해 주세요" }, 400);
      const sign = String(b.sign || "");
      if (!/^data:image\/png;base64,[A-Za-z0-9+/=]+$/.test(sign) || sign.length < 400 || sign.length > 160000) return json({ error: "서명을 다시 해 주세요" }, 400);
      const now = new Date().toISOString(), addr = clean(b.addr, 120), birth = /^\d{6}$/.test(String(b.birth || "")) ? String(b.birth) : "";
      const body = JSON.stringify({ id: C.id, tv: C.tv || 1, terms: C.terms, tid: C.tid, tname: C.tname, aptId: C.aptId, sealHash: C.sealHash || "", signedAt: now, addr, birth });
      const hash = [...new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(body + sign)))].map((x) => x.toString(16).padStart(2, "0")).join("");
      const ua = clean(req.headers.get("user-agent"), 160), ip = String(req.headers.get("x-forwarded-for") || req.headers.get("cf-connecting-ip") || "").split(",")[0].trim().slice(0, 45);
      const nd = { ...C, status: "signed", sign, signedAt: now, addr, birth, hash, signUa: ua, signIp: ip, signName: clean(U.name, 20) };
      const { error } = await sb.from("records").update({ data: nd }).eq("col", "contracts").eq("id", cr.id);
      if (error) return json({ error: "서명을 저장하지 못했어요. 잠시 뒤 다시 해 주세요" }, 500);
      const ops = all.filter((x) => x.data?.role === "admin" && x.data?.status !== "blocked").map((x) => x.id).concat(C.by ? [C.by] : []);
      await addNotis([...new Set(ops)], `${clean(C.tname, 20)} 강사님이 계약서에 서명했어요(${clean(C.aptName, 40)})`, `/contract?id=${cr.id}`);
      return json({ ok: true, signedAt: now, hash });
    }

    // ── 회원 수강 계약서: 강사·총괄관리자가 수강 조건을 넣고 담당자 서명을 해서 보내면, 회원이 앱에서 읽고 항목마다 동의한 뒤 서명해요 ──
    if (b.op === "mcList" || b.op === "mcMake" || b.op === "mcGet" || b.op === "mcSign" || b.op === "mcCancel" || b.op === "mcMine" || b.op === "mcPrefill" || b.op === "mcFind" || b.op === "mcEdit") {
      const { data: apsM } = await sb.from("records").select("id,data").eq("col", "apartments");
      const apNmM = new Map(((apsM || []) as any[]).map((a) => [a.id, clean(a.data?.name, 40)]));
      const liveM = ((apsM || []) as any[]).filter((a) => !a.data?.test && !a.data?.parentApt && !a.data?.ended).map((a) => a.id);
      const makeApts = isAdmin ? liveM : liveM.filter((id: string) => mine.tr.has(id));
      const myTailM = digits(U.phone).slice(-8);
      const MC_ST = ["sent", "signed", "cancelled"];
      const stripM = (r: any) => { const D = r.data || {}; return { id: r.id, aptId: D.aptId, aptName: D.aptName, mname: D.mname, mphone: telFmt(digits(D.mphone)), mid: D.mid || "", kind: D.terms?.kind, count: D.terms?.count, fee: D.terms?.fee, start: D.terms?.start, end: D.terms?.end, reg: D.terms?.reg, status: D.status, createdAt: D.createdAt, byName: D.byName, by: D.by, signedAt: D.signedAt || "", cancelledAt: D.cancelledAt || "" }; };
      const canSeeM = (D: any) => isAdmin || D.by === u.id || (!!D.mid && D.mid === u.id);
      // 아직 계정이 연결되지 않은 계약서는 같은 번호로 가입한 회원 본인이 열면 그때 연결해요
      const bindM = async () => {
        if (myTailM.length !== 8 || isAdmin) return;
        const { data: pend } = await sb.from("records").select("id,data").eq("col", "mContracts").eq("data->>status", "sent");
        for (const r of ((pend || []) as any[]).filter((r) => !r.data?.mid && r.data?.by !== u.id && digits(r.data?.mphone).slice(-8) === myTailM)) {
          await sb.from("records").update({ data: { ...r.data, mid: u.id, boundAt: new Date().toISOString() }, user_id: u.id }).eq("col", "mContracts").eq("id", r.id);
        }
      };
      if (b.op === "mcMine") {
        await bindM();
        const { data: mm } = await sb.from("records").select("id,data").eq("col", "mContracts").eq("data->>status", "sent").eq("data->>mid", u.id);
        return json({ ok: true, pend: ((mm || []) as any[]).map((r) => ({ id: r.id, aptName: clean(r.data?.aptName, 40), title: clean(r.data?.title, 60) })) });
      }
      if (b.op === "mcPrefill") {
        // 체험 회원 카드에서 '수강 계약서 보내기'를 누르면 그 회원 정보를 채워 줘요(담당 강사·총괄관리자만)
        const { data: A } = await sb.from("records").select("id,apt_id,data").eq("col", "liteApps").eq("id", clean(b.appId, 80)).maybeSingle();
        if (!A) return json({ error: "회원을 찾지 못했어요" }, 404);
        const D = A.data || {}, k = b.kind === "p" ? "p" : "h", ap = String(A.apt_id || D.aptId || "");
        if (!isAdmin && D.ot?.[k]?.tid !== u.id) return json({ error: "담당 회원만 불러올 수 있어요" }, 403);
        // 이 회원에게 이미 쓴 계약서가 있으면 새로 만들지 않고 그 계약서를 열어요(취소한 것은 빼요)
        const { data: ex } = await sb.from("records").select("id,data").eq("col", "mContracts").eq("data->>fromApp", A.id);
        const kOf = (C: any) => C.fromKind === "h" || C.fromKind === "p" ? C.fromKind : /필라/.test(String(C.terms?.kind || "")) ? "p" : /헬스|PT/i.test(String(C.terms?.kind || "")) ? "h" : "";
        const E = ((ex || []) as any[]).filter((r) => r.data?.status !== "cancelled" && (!kOf(r.data || {}) || kOf(r.data || {}) === k)).sort((x, y) => String(y.data?.createdAt || "").localeCompare(String(x.data?.createdAt || "")))[0];
        return json({ ok: true, existing: E ? { id: E.id, status: E.data?.status } : null, m: { aptId: ap, name: clean(D.name, 20), phone: telFmt(digits(D.phone)), dong: clean(D.dong, 10), ho: clean(D.ho, 10), kind: k === "p" ? "필라테스" : "헬스 PT" } });
      }
      if (b.op === "mcFind") {
        // 계약서 쓸 때 이름이나 번호 일부로 그 단지 회원을 찾아 줘요(그 단지 강사·총괄관리자만, 찾을 때마다 기록을 남겨요)
        const ap = clean(b.aptId, 60);
        if (!makeApts.includes(ap)) return json({ error: "이 단지 강사만 찾을 수 있어요" }, 403);
        const raw = clean(b.q, 20), qd = raw.replace(/\D/g, ""), qn = raw.replace(/[\s\d-]/g, "");
        const byPhone = qd.length >= 4, byName = !byPhone && qn.length >= 2;
        if (!byPhone && !byName) return json({ ok: true, list: [] });
        const hitQ = (name: string, ph: string) => byPhone ? digits(ph).includes(qd) : String(name || "").replace(/\s/g, "").includes(qn);
        const out = new Map<string, any>();
        const inApt = (V: any) => V.aptId === ap || (V.memberships || []).some((m: any) => m.aptId === ap && m.status !== "rejected");
        all.filter((x) => x.id !== u.id && x.data?.role !== "admin" && !["blocked", "rejected"].includes(String(x.data?.status || "")) && inApt(x.data || {}) && hitQ(x.data?.name, x.data?.phone)).forEach((x) => {
          const t8 = digits(x.data?.phone).slice(-8); if (t8.length !== 8 || out.has(t8)) return;
          out.set(t8, { name: clean(x.data?.name, 20), phone: telFmt(digits(x.data?.phone)), dong: clean(x.data?.dong, 10), ho: clean(x.data?.ho, 10), acct: true, outsider: !!x.data?.outsider });
        });
        const { data: las } = await sb.from("records").select("id,data").eq("col", "liteApps").eq("apt_id", ap);
        ((las || []) as any[]).filter((r) => !["cancelled", "canceled", "rejected", "deleted"].includes(String(r.data?.status || "")) && hitQ(r.data?.name, r.data?.phone)).forEach((r) => {
          const t8 = digits(r.data?.phone).slice(-8); if (t8.length !== 8 || out.has(t8)) return;
          out.set(t8, { name: clean(r.data?.name, 20), phone: telFmt(digits(r.data?.phone)), dong: clean(r.data?.dong, 10), ho: clean(r.data?.ho, 10), acct: false, outsider: !!r.data?.outsider });
        });
        const list = [...out.values()].sort((x, y) => Number(y.acct) - Number(x.acct) || x.name.localeCompare(y.name, "ko")).slice(0, 8);
        if (list.length) {
          const now = new Date().toISOString(), lid = crypto.randomUUID();
          await sb.from("records").insert({ col: "piiLogs", id: lid, apt_id: ap, user_id: u.id, extra: null, data: { id: lid, by: u.id, name: clean(U.name, 20), role: clean(U.role, 12), act: "view", n: list.length, what: `수강 계약서 회원 찾기 · ${apNmM.get(ap) || ""} · ${byPhone ? "번호" : "이름"} 검색`, page: "mcontract", at: now, savedAt: now } });
        }
        return json({ ok: true, list });
      }
      if (b.op === "mcList") {
        await bindM();
        const { data: cs } = await sb.from("records").select("id,data").eq("col", "mContracts");
        const L = ((cs || []) as any[]).filter((r) => canSeeM(r.data || {})).sort((x, y) => String(y.data?.createdAt || "").localeCompare(String(x.data?.createdAt || "")));
        return json({ ok: true, me: u.id, manage: isAdmin, canMake: makeApts.length > 0, myName: clean(U.name, 20), apts: makeApts.map((id: string) => ({ id, name: apNmM.get(id) || "" })).filter((a: any) => a.name).sort((x: any, y: any) => x.name.localeCompare(y.name, "ko")), list: L.map(stripM) });
      }
      // 계약서 문구(양식 fit1): 화면과 서명 기록이 같은 문구를 쓰도록 서버에 한 벌만 둬요
      const MC_TPL: Record<string, [string, string][]> = { fit1: [
        ["이용 규정", "PT 수업은 {APT} 입주민 및 외부 회원을 대상으로 운영됩니다. 수강 신청 후 담당 트레이너가 배정되며, 회원과 담당 트레이너 간 개별 일정 조율을 통해 수업이 진행됩니다. 확정된 수업 일정은 아파트홈 앱에 등록되며, 회원은 앱을 통해 수업 일정 및 등록 내역을 확인할 수 있습니다."],
        ["수업 운영 및 출석", "회원은 사전에 확정된 수업 시간에 맞춰 출석하여야 하며, 개인 사정으로 수업 참여가 어려운 경우 최소 3일 전까지 담당 트레이너에게 통보하여야 합니다. 개인 사정으로 인한 수업 일정 변경 및 연기는 등록 횟수에 따라 제한됩니다. [10회 등록 시: 1회, 20회 등록 시: 2회, 30회 등록 시: 3회] 사전 통보 없이 수업에 불참하는 경우 또는 규정된 사전 통보 기한을 준수하지 않은 경우 해당 수업은 진행된 것으로 간주하여 1회 차감됩니다."],
        ["안전사고 예방", "회원은 수업 전 건강 상태, 질환 및 부상 여부 등 운동에 영향을 줄 수 있는 사항을 강사에게 알립니다. 수업 중 통증, 어지러움, 호흡 불편 등 이상 증상이 발생하면 즉시 운동을 중단하고 강사에게 알립니다. 강사의 지도 및 시설 안전수칙을 준수하며, 사고 발생 시 책임은 관계 법령 및 귀책사유에 따릅니다."],
        ["개인 사정으로 인한 양도", "회원의 개인 사정으로 수강권 양도가 가능하며, 양수인은 양도인의 잔여 수업 횟수 및 유효기간 등 기존 계약상의 권리와 의무를 그대로 승계받습니다. 양도 시 30,000원의 양도 수수료가 발생하며, 양도·양수 과정에서 담당 트레이너가 변경될 수 있습니다."],
        ["휴관 및 기타 규정", "신정, 설날 및 추석 연휴(각 3일), 여름휴가 기간에는 휴점합니다. 운영 상황에 따라 휴점 일정, 임시 휴점, 운영시간 및 담당 트레이너가 변경될 수 있습니다. 그룹 수업 일정은 담당 강사의 개인 사정 또는 회사의 운영 방침에 따라 변경될 수 있으며, 천재지변 및 감염병 발생 등 불가피한 상황에서는 휴업할 수 있습니다. 귀중품은 안내데스크에 보관하여야 하며, 별도로 보관하지 않은 개인 물품의 도난, 훼손 및 분실에 대해서는 회사의 귀책사유가 없는 한 책임지지 않습니다."],
        ["계약 해지 및 환불", "환불은 등록된 수강권의 총 결제금액에서 이용한 수업에 해당하는 금액을 공제한 후 잔여 금액을 환불합니다. 단, 할인된 수강권 또는 이벤트 등으로 할인을 받을 경우, 정상금액으로 정산하여 환불합니다."],
        ["개인정보 수집 및 이용 (별도 동의)", "{APT} 피트니스 센터는 고객 관리, 계약서 작성 등 서비스 제공을 위해 최소한의 개인정보(생년월일, 연락처, 주소, 성별 등)를 수집하고 있습니다."],
      ] };
      const clausesOf = (C: any) => (MC_TPL[C.tv] || MC_TPL.fit1).map(([h, t]) => [h, t.split("{APT}").join(C.aptName || "")]);
      const reqIp = () => String(req.headers.get("x-forwarded-for") || req.headers.get("cf-connecting-ip") || "").split(",")[0].trim().slice(0, 45);
      const reqUa = () => clean(req.headers.get("user-agent"), 200);
      const viaOf = (v: unknown) => ["qr", "link", "app", "face"].includes(String(v)) ? String(v) : "app";
      const maskMail = (e: unknown) => { const x = String(e || ""); const [a, d] = x.split("@"); return d ? (a.slice(0, 2) + "***@" + d) : ""; };
      const sigOk = (s: string, max = 160000) => /^data:image\/png;base64,[A-Za-z0-9+/=]+$/.test(s) && s.length >= 400 && s.length <= max;
      const hash256 = async (s: string) => [...new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(s)))].map((x) => x.toString(16).padStart(2, "0")).join("");
      if (b.op === "mcMake" || b.op === "mcEdit") {
        // mcEdit: 회원 서명 전에는 보낸 사람(또는 총괄관리자)이 횟수·금액 등 내용을 고칠 수 있어요. 고친 기록은 남겨요
        let OLD: any = null;
        if (b.op === "mcEdit") {
          const { data: orow } = await sb.from("records").select("id,data").eq("col", "mContracts").eq("id", clean(b.id, 40)).maybeSingle();
          if (!orow) return json({ error: "계약서를 찾지 못했어요" }, 404);
          OLD = orow.data || {};
          if (!isAdmin && OLD.by !== u.id) return json({ error: "보낸 사람이나 총괄관리자만 고칠 수 있어요" }, 403);
          if (OLD.status !== "sent") return json({ error: OLD.status === "signed" ? "서명을 마친 계약서는 고칠 수 없어요" : "취소된 계약서예요" }, 400);
        }
        const ap = OLD ? String(OLD.aptId || "") : clean(b.aptId, 60);
        if (!OLD && !makeApts.includes(ap)) return json({ error: isAdmin ? "단지를 골라 주세요" : "이 단지 강사만 계약서를 보낼 수 있어요" }, 403);
        const nm = clean(b.name, 20), ph = digits(b.phone);
        if (!nm) return json({ error: "회원 이름을 적어 주세요" }, 400);
        if (!/^01\d{8,9}$/.test(ph)) return json({ error: "회원 휴대폰 번호를 정확히 적어 주세요" }, 400);
        const dOk = (v: unknown) => /^\d{4}-\d{2}-\d{2}$/.test(String(v || ""));
        const num = (v: unknown) => Math.round(Number(String(v ?? "").replace(/[^\d]/g, "")) || 0);
        const kind = clean(b.kind, 30), days = clean(b.days, 40), time = clean(b.time, 40), count = Math.min(999, num(b.count)), fee = Math.min(100000000, num(b.fee));
        const pay = ["card", "bank"].includes(String(b.pay)) ? String(b.pay) : "", reg = ["new", "re"].includes(String(b.reg)) ? String(b.reg) : "";
        if (!kind) return json({ error: "수강 종목을 골라 주세요" }, 400);
        if (!count) return json({ error: "수강 횟수를 적어 주세요" }, 400);
        if (!fee) return json({ error: "수강료를 적어 주세요" }, 400);
        if (!pay) return json({ error: "결제 방법을 골라 주세요" }, 400);
        if (!reg) return json({ error: "신규인지 재등록인지 골라 주세요" }, 400);
        if (!dOk(b.start) || !dOk(b.end) || String(b.end) < String(b.start)) return json({ error: "시작일과 종료일을 바르게 골라 주세요" }, 400);
        const ssign = String(b.sign || "") || (OLD ? String(OLD.ssign || "") : "");
        if (!sigOk(ssign)) return json({ error: "담당자 서명을 해 주세요" }, 400);
        // 번호로 회원 계정 찾기(동명이인 걱정 없이 번호 뒤 8자리로 맞춰요)
        const hit = all.filter((x) => x.id !== u.id && digits(x.data?.phone).slice(-8) === ph.slice(-8) && !["blocked", "rejected"].includes(String(x.data?.status || "")));
        const M = hit.find((x) => x.data?.aptId === ap) || hit.find((x) => x.data?.role !== "admin") || null;
        const now = new Date().toISOString();
        const terms = { kind, days, time, count, fee, pay, reg, start: String(b.start), end: String(b.end) };
        if (OLD) {
          const samePh = digits(OLD.mphone).slice(-8) === ph.slice(-8);
          const nd = { ...OLD, mname: nm, mphone: ph, mdong: clean(b.dong, 10), mho: clean(b.ho, 10), terms, ssign, mid: samePh ? (OLD.mid || (M ? M.id : "")) : (M ? M.id : ""), editedAt: now, edits: [...(Array.isArray(OLD.edits) ? OLD.edits : []), { at: now, by: u.id, name: clean(U.name, 20), before: { terms: OLD.terms, mname: OLD.mname, mphone: OLD.mphone } }].slice(-50) };
          const { error } = await sb.from("records").update({ data: nd, user_id: nd.mid || null }).eq("col", "mContracts").eq("id", OLD.id);
          if (error) return json({ error: "저장하지 못했어요. 잠시 뒤 다시 해 주세요" }, 500);
          if (nd.mid) await addNotis([nd.mid], `${clean(OLD.title, 60)} 내용이 바뀌었어요. 다시 확인하고 서명해 주세요`, `/mcontract?id=${OLD.id}`);
          return json({ ok: true, id: OLD.id, link: `https://apt-home.co.kr/mcontract?id=${OLD.id}`, matched: nd.mid ? { name: nm } : null });
        }
        const ABC = "abcdefghijkmnpqrstuvwxyz23456789"; const id = "mc_" + Array.from(crypto.getRandomValues(new Uint8Array(10))).map((n) => ABC[n % ABC.length]).join("");
        const aptName = apNmM.get(ap) || "";
        const title = (/반도/.test(aptName) ? "반도유보라" : aptName) + " 피트니스 계약서";
        const D = { id, tv: "fit1", title, aptId: ap, aptName, mid: M ? M.id : "", mname: nm, mphone: ph, mdong: clean(b.dong, 10) || (M ? clean(M.data?.dong, 10) : ""), mho: clean(b.ho, 10) || (M ? clean(M.data?.ho, 10) : ""), terms, ssign, sname: clean(U.name, 20), srole: isAdmin ? "admin" : "trainer", status: "sent", createdAt: now, by: u.id, byName: clean(U.name, 20), fromApp: clean(b.fromApp, 80), fromKind: ["h", "p"].includes(String(b.fromKind)) ? String(b.fromKind) : "", createIp: reqIp(), createUa: reqUa() };
        const { error } = await sb.from("records").insert({ col: "mContracts", id, apt_id: null, user_id: M ? M.id : null, data: D }); // 단지 관리자가 직접 읽지 못하게 단지 칸은 비워 둬요
        if (error) return json({ error: "계약서를 저장하지 못했어요. 잠시 뒤 다시 해 주세요" }, 500);
        if (M) await addNotis([M.id], `${title}가 도착했어요. 읽고 서명해 주세요`, `/mcontract?id=${id}`);
        return json({ ok: true, id, link: `https://apt-home.co.kr/mcontract?id=${id}`, matched: M ? { name: clean(M.data?.name, 20) } : null });
      }
      const { data: mr } = await sb.from("records").select("id,data").eq("col", "mContracts").eq("id", clean(b.id, 40)).maybeSingle();
      if (mr && !mr.data?.mid && mr.data?.status === "sent" && mr.data?.by !== u.id && !isAdmin && myTailM.length === 8 && digits(mr.data?.mphone).slice(-8) === myTailM) { await bindM(); mr.data = { ...mr.data, mid: u.id }; }
      if (!mr || !canSeeM(mr.data || {})) return json({ error: "계약서를 찾지 못했어요. 계약서에 적힌 번호로 가입한 계정으로 로그인해 주세요" }, 404);
      const C = mr.data || {};
      if (b.op === "mcGet") {
        // 회원 본인이 열 때마다 언제·어디서(QR·링크·앱)·어떤 기기로 열었는지 남겨요
        if (C.mid === u.id) {
          const views = [...(Array.isArray(C.views) ? C.views : []), { at: new Date().toISOString(), ip: reqIp(), ua: reqUa(), via: viaOf(b.via) }].slice(-50);
          C.views = views;
          await sb.from("records").update({ data: { ...C, views } }).eq("col", "mContracts").eq("id", mr.id);
        }
        let verified: boolean | null = null;
        if (C.status === "signed" && C.hbody) {
          try {
            const P = JSON.parse(C.hbody);
            verified = (await hash256(C.hbody + (C.sign || "") + (C.ssign || ""))) === C.hash && JSON.stringify(P.terms) === JSON.stringify(C.terms) && P.mname === C.mname && P.mphone === C.mphone && P.birth === C.birth && P.clauseHash === (await hash256(JSON.stringify(clausesOf(C))));
          } catch (e) { verified = false; }
        }
        const { views: _v, createIp: _ci, createUa: _cu, signIp: _si, signUa: _su, hbody: _hb, ...pub } = C;
        const audit = { createdAt: C.createdAt, sname: C.sname, srole: C.srole, createIp: C.createIp || "", createUa: C.createUa || "", views: (Array.isArray(C.views) ? C.views : []), signedAt: C.signedAt || "", signIp: C.signIp || "", signUa: C.signUa || "", signVia: C.signVia || "", signMode: C.signMode || "own", edits: (Array.isArray(C.edits) ? C.edits : []).map((x: any) => ({ at: x.at, name: x.name })), acct: C.acct || null, agreeAt: C.agreeAt || [], hash: C.hash || "", verified, cancelledAt: C.cancelledAt || "" };
        return json({ ok: true, me: u.id, manage: isAdmin, mine: C.mid === u.id, sender: C.by === u.id, clauses: clausesOf(C), c: { ...pub, mphone: telFmt(digits(C.mphone)) }, audit });
      }
      if (b.op === "mcCancel") {
        if (!isAdmin && C.by !== u.id) return json({ error: "보낸 사람이나 총괄관리자만 취소할 수 있어요" }, 403);
        if (C.status !== "sent") return json({ error: C.status === "signed" ? "서명을 마친 계약서는 취소할 수 없어요" : "이미 취소한 계약서예요" }, 400);
        const { error } = await sb.from("records").update({ data: { ...C, status: "cancelled", cancelledAt: new Date().toISOString(), cancelledBy: u.id } }).eq("col", "mContracts").eq("id", mr.id);
        if (error) return json({ error: "취소하지 못했어요. 잠시 뒤 다시 해 주세요" }, 500);
        return json({ ok: true });
      }
      // mcSign: 회원 본인만, 한 번만. 이용 규정 7개 항목에 모두 동의해야 서명할 수 있어요
      // 대면 서명: 보낸 강사(또는 총괄관리자) 휴대폰을 회원님께 건네 그 자리에서 서명받아요. 회원님이 번호 뒤 4자리를 직접 넣어 본인임을 확인해요
      const face = b.face === true && (C.by === u.id || isAdmin);
      if (!face && C.mid !== u.id) return json({ error: "계약서에 적힌 회원 본인만 서명할 수 있어요" }, 403);
      if (face && String(b.tail4 || "").replace(/\D/g, "") !== digits(C.mphone).slice(-4)) return json({ error: "회원님 휴대폰 번호 뒤 4자리가 계약서 번호와 달라요. 회원님께 다시 확인해 주세요", code: "tail" }, 400);
      if (!MC_ST.includes(C.status) || C.status !== "sent") return json({ error: C.status === "signed" ? "이미 서명한 계약서예요" : "취소된 계약서예요" }, 400);
      const agrees = Array.isArray(b.agrees) ? b.agrees : [];
      if (agrees.length !== 7 || agrees.some((x: unknown) => x !== true)) return json({ error: "이용 규정 7개 항목에 모두 동의해야 서명할 수 있어요" }, 400);
      const birth = String(b.birth || "");
      if (!/^(19|20)\d{2}(0[1-9]|1[0-2])(0[1-9]|[12]\d|3[01])$/.test(birth)) return json({ error: "생년월일 8자리를 바르게 적어 주세요(예: 19650814)" }, 400);
      const gender = ["m", "f"].includes(String(b.gender)) ? String(b.gender) : "";
      if (!gender) return json({ error: "성별을 골라 주세요" }, 400);
      const sign = String(b.sign || "");
      if (!sigOk(sign)) return json({ error: "서명을 다시 해 주세요" }, 400);
      const now = new Date().toISOString(), today = new Date(Date.now() + 9 * 36e5).toISOString().slice(0, 10).replace(/-/g, "");
      const age = Math.floor((Number(today) - Number(birth)) / 10000);
      if (age < 0 || age > 120) return json({ error: "생년월일을 다시 확인해 주세요" }, 400);
      if (age < 19) return json({ error: "만 19세 미만은 수강 계약을 할 수 없어요. 담당 강사님께 문의해 주세요", code: "minor" }, 400);
      const mdong = clean(b.dong, 10) || C.mdong || "", mho = clean(b.ho, 10) || C.mho || "";
      // 동의 시각(항목마다), 서명 경로, 서명한 계정 정보를 함께 남겨요
      const nowMs = Date.parse(now);
      const agreeAt = (Array.isArray(b.agreeAt) ? b.agreeAt : []).slice(0, 7).map((x: unknown) => { const t = Date.parse(String(x || "")); return Number.isFinite(t) && t <= nowMs + 60000 && t >= nowMs - 7 * 864e5 ? new Date(t).toISOString() : now; });
      while (agreeAt.length < 7) agreeAt.push(now);
      const acct = face
        ? { mode: "face", witnessId: u.id, witness: clean(U.name, 20), witnessRole: isAdmin ? "admin" : "trainer", provider: clean((Array.isArray(U.providers) ? U.providers : [])[0] || "", 12), tailTyped: true, phoneTail: digits(C.mphone).slice(-4), phoneMatch: true }
        : { mode: "own", uid: u.id, name: clean(U.name, 20), provider: clean((Array.isArray(U.providers) ? U.providers : [])[0] || "", 12), email: maskMail(U.email), phoneTail: digits(U.phone).slice(-4), phoneMatch: digits(U.phone).slice(-8) === digits(C.mphone).slice(-8) };
      const signVia = face ? "face" : viaOf(b.via), ua = reqUa(), ip = reqIp();
      const clauseHash = await hash256(JSON.stringify(clausesOf(C)));
      const hbody = JSON.stringify({ id: C.id, tv: C.tv, title: C.title, aptId: C.aptId, aptName: C.aptName, terms: C.terms, mid: C.mid, mname: C.mname, mphone: C.mphone, mdong, mho, birth, gender, agrees, agreeAt, by: C.by, sname: C.sname, createdAt: C.createdAt, edited: (Array.isArray(C.edits) ? C.edits.length : 0), signedAt: now, signIp: ip, signUa: ua, signVia, acct, clauseHash });
      const hash = await hash256(hbody + sign + (C.ssign || ""));
      const nd = { ...C, signMode: face ? "face" : "own", status: "signed", mdong, mho, birth, gender, agrees, agreeAt, sign, signedAt: now, hash, hbody, clauseHash, signUa: ua, signIp: ip, signVia, acct, signName: clean(U.name, 20) };
      const { error } = await sb.from("records").update({ data: nd }).eq("col", "mContracts").eq("id", mr.id);
      if (error) return json({ error: "서명을 저장하지 못했어요. 잠시 뒤 다시 해 주세요" }, 500);
      if (face && C.mid) await addNotis([C.mid], `${clean(C.title, 60)} 서명을 마쳤어요. 계약서를 확인해 보세요`, `/mcontract?id=${mr.id}`);
      const opsM = all.filter((x) => x.data?.role === "admin" && x.data?.status !== "blocked").map((x) => x.id).concat(C.by ? [C.by] : []);
      await addNotis([...new Set(opsM)], `${clean(C.mname, 20)} 회원님이 수강 계약서에 서명했어요(${clean(C.aptName, 40)})`, `/mcontract?id=${mr.id}`);
      return json({ ok: true, signedAt: now, hash });
    }

    // ── OT 체험 배정: 체험 신청자를 헬스·필라테스 강사에게 나눠 주고, 강사는 연락·예약·결과를 남겨요 ──
    if (b.op === "otList" || b.op === "otAssign" || b.op === "otAuto" || b.op === "otSet" || b.op === "otRule" || b.op === "otStep") {
      const OT_ST = ["", "called", "miss", "booked", "done", "noshow", "drop"], OT_RES = ["", "reg", "think", "no"];
      const dead = (A: any) => ["cancelled", "canceled", "rejected", "moved", "deleted"].includes(String(A?.status || ""));
      const isOtProg = (P: any) => !!P && (P.ot === true || /체험|OT/i.test(String(P.name || "")));
      const kindOf = (x: any) => /필라테스|pilates/i.test([x?.specialty, x?.affiliation, x?.cert, x?.trainerType, x?.career].map((v) => String(v || "")).join(" ")) ? "p" : "h";
      const trainersAt = (ap: string) => all.filter((x) => isTrainerOf(x, ap) && x.data?.status !== "blocked").map((x) => ({ id: x.id, name: clean(x.data?.name, 20), kind: kindOf(x.data), photo: clean(x.data?.photo, 300) })).sort((x, y) => x.name.localeCompare(y.name, "ko"));
      const tName = (id: string) => clean(all.find((x) => x.id === id)?.data?.name, 20);
      const loadProg = async (pid: string) => { const { data } = await sb.from("records").select("id,apt_id,data").eq("col", "liteProgs").eq("id", pid).maybeSingle(); return data; };
      const loadApps = async (pid: string) => { const { data } = await sb.from("records").select("id,apt_id,data").eq("col", "liteApps").eq("extra", pid); return ((data || []) as any[]).filter((r) => !dead(r.data)); };
      const mineOt = (A: any) => ["h", "p"].filter((k) => A?.ot?.[k]?.tid === u.id);
      // OT 시간표: 06:00~23:00 한 시간씩 17타임, 종목별 타임마다 정원 3명(프로그램에 따로 정하면 그 값)
      const OT_H0 = 6, OT_H1 = 22;
      const capOf = (P: any, k: string) => Math.max(1, Math.min(30, Number(P?.data?.otCap?.[k]) || 3));
      // 타임 간격: 프로그램마다 1시간(기본) 또는 30분. 자리 계산 열쇠는 "날짜T시:분"(간격 단위로 내림)
      const stepOf = (P: any) => Number(P?.data?.otStep) === 30 ? 30 : 60;
      const slotKey = (w: string, step = 60) => { const x = String(w || ""); if (x.length < 13) return ""; const mm = Number(x.slice(14, 16)) || 0; return x.slice(0, 13) + (step === 30 && mm >= 30 ? ":30" : ":00"); };
      const counts = (apps: any[], k: string, skip = "", step = 60) => { const m: Record<string, number> = {}; apps.forEach((A) => { if (A.id === skip) return; const o = A.data?.ot?.[k]; if (o && ["booked", "done"].includes(o.st) && o.when) { const key = slotKey(o.when, step); m[key] = (m[key] || 0) + 1; } }); return m; };
      const myKind = (ap: string) => (trainersAt(ap).find((t) => t.id === u.id) || {} as any).kind || "";
      // ── 배정 규칙: 동별 담당 강사, 외부 회원 담당, 강사 한 명당 최대 인원, 남은 회원 처리, 새 신청자 자동 배정(처음엔 꺼짐)
      const dongKey = (v: unknown) => clean(v, 10).replace(/\s/g, "").replace(/동$/, "");
      const normRule = (r: any, ap: string) => {
        const okT = new Set(trainersAt(ap).map((t) => t.id));
        const ids = (a: unknown) => [...new Set((Array.isArray(a) ? a : []).map((x: unknown) => clean(x, 60)))].filter((t) => okT.has(t)).slice(0, 20);
        const dong: Record<string, string[]> = {};
        if (r && r.dong && typeof r.dong === "object") for (const [k, v] of Object.entries(r.dong).slice(0, 60)) { const d = dongKey(k); const t = ids(v); if (d && t.length) dong[d] = t; }
        const cap = Math.max(0, Math.min(300, Math.round(Number(r?.cap) || 0)));
        return { dong, out: ids(r?.out), cap, rest: r?.rest === "even" ? "even" : "none", auto: !!r?.auto };
      };
      const planRule = (apps: any[], R: any, kind: string, ap: string) => {
        const okT = new Set(trainersAt(ap).map((t) => t.id));
        const load: Record<string, number> = {};
        apps.forEach((A) => { const t = A.data?.ot?.[kind]?.tid; if (t && okT.has(t)) load[t] = (load[t] || 0) + 1; });
        const free = apps.filter((A) => { const t = A.data?.ot?.[kind]?.tid; return !t || !okT.has(t); }).sort((x, y) => String(x.data?.createdAt || "").localeCompare(String(y.data?.createdAt || "")));
        const pool = [...new Set([...Object.values(R.dong as Record<string, string[]>).flat(), ...R.out])];
        const room = (t: string) => !R.cap || (load[t] || 0) < R.cap;
        const pick = (c: string[]) => { const okc = c.filter(room); if (!okc.length) return ""; return okc.slice().sort((x, y) => (load[x] || 0) - (load[y] || 0) || c.indexOf(x) - c.indexOf(y))[0]; };
        const plan: [any, string][] = [], left: any[] = [];
        for (const A of free) {
          const D = A.data || {};
          let t = pick(D.outsider ? R.out : (R.dong[dongKey(D.dong)] || []));
          if (!t && R.rest === "even") t = pick(pool);
          if (t) { load[t] = (load[t] || 0) + 1; plan.push([A, t]); } else left.push(A);
        }
        return { plan, left, load };
      };
      const applyPlan = async (plan: [any, string][], kind: string, how: string) => {
        const now = new Date().toISOString(), got: Record<string, number> = {};
        for (const [A, tid] of plan) {
          // 그사이 다른 사람이 배정했으면 건너뛰어요
          const { data: fresh } = await sb.from("records").select("id,data").eq("col", "liteApps").eq("id", A.id).maybeSingle();
          const D = fresh?.data || A.data || {}, old = D.ot?.[kind] || {};
          if (old.tid && old.tid !== A.data?.ot?.[kind]?.tid) continue;
          const side: any = { ...old, tid, assignedAt: now, assignedBy: u.id, log: [...(Array.isArray(old.log) ? old.log : []), { at: now, by: u.id, name: clean(U.name, 20), act: how + " " + tName(tid) }].slice(-1000) };
          const nd = { ...D, ot: { ...(D.ot || {}), [kind]: side } };
          const { error } = await sb.from("records").update({ data: nd }).eq("col", "liteApps").eq("id", A.id);
          if (error) continue;
          A.data = nd; got[tid] = (got[tid] || 0) + 1;
        }
        const kn = kind === "p" ? "필라테스" : "헬스";
        for (const [t, n] of Object.entries(got)) await addNotis([t], `${kn} 체험 회원 ${n}명이 배정됐어요. 연락하고 체험 날짜를 잡아 주세요`, "/ot");
        return got;
      };
      if (b.op === "otList") {
        const { data: ps } = await sb.from("records").select("id,apt_id,data").eq("col", "liteProgs");
        let progs = ((ps || []) as any[]).filter((r) => isOtProg(r.data) && !r.data?.hidden);
        const man = progs.filter((r) => canManage(String(r.apt_id || r.data?.aptId || "")));
        let trP: any[] = [];
        if (!man.length || mine.tr.size) {
          const cand = progs.filter((r) => mine.tr.has(String(r.apt_id || r.data?.aptId || "")));
          // 그 단지 강사면 맡은 회원이 없어도 OT 시간표에서 신청자를 맡아 예약할 수 있어요
          for (const r of cand) trP.push(r);
        }
        progs = [...man, ...trP.filter((r) => !man.some((m) => m.id === r.id))];
        if (!progs.length) return json({ ok: true, progs: [], role: "none" });
        progs.sort((x, y) => String(y.data?.createdAt || "").localeCompare(String(x.data?.createdAt || "")));
        const P = progs.find((r) => r.id === clean(b.progId, 80)) || progs[0];
        const ap = String(P.apt_id || P.data?.aptId || ""), manage = canManage(ap);
        const apps = await loadApps(P.id);
        // 새 신청자 자동 배정이 켜져 있으면, 화면을 열 때 배정 전 회원을 규칙대로 넣어요
        for (const kd of ["h", "p"]) {
          const R0 = P.data?.otRule?.[kd]; if (!R0 || !R0.auto) continue;
          try { const NR = normRule(R0, ap); const { plan } = planRule(apps, NR, kd, ap); if (plan.length) await applyPlan(plan, kd, "자동 규칙 배정"); } catch (_e) { /* 자동 배정이 안 돼도 목록은 보여요 */ }
        }
        const { data: arow } = await sb.from("records").select("data").eq("col", "apartments").eq("id", ap).maybeSingle();
        const shown = (manage ? apps : apps.filter((A) => mineOt(A.data).length)).sort((x, y) => String(x.data?.createdAt || "").localeCompare(String(y.data?.createdAt || "")));
        const side = (o: any) => o ? { tid: o.tid || "", tname: o.tid ? tName(o.tid) : "", st: o.st || "", when: o.when || "", res: o.res || "", amt: Number(o.amt) || 0, memo: o.memo || "", at: o.at || "", by: o.byName || "" } : { tid: "", tname: "", st: "", when: "", res: "", amt: 0, memo: "", at: "", by: "" };
        const list = shown.map((A) => { const D = A.data || {}; const vis = manage ? ["h", "p"] : mineOt(D); return { id: A.id, name: clean(D.name, 20), phone: telFmt(digits(D.phone)), dong: clean(D.dong, 10), ho: clean(D.ho, 10), outsider: !!D.outsider, createdAt: D.createdAt || "", mine: mineOt(D), ot: { h: vis.includes("h") ? side(D.ot?.h) : null, p: vis.includes("p") ? side(D.ot?.p) : null } }; });
        return json({ ok: true, role: manage ? "manage" : "trainer", me: u.id, progs: progs.map((r) => ({ id: r.id, name: clean(r.data?.name, 60), aptId: String(r.apt_id || r.data?.aptId || "") })), prog: { id: P.id, name: clean(P.data?.name, 60), aptId: ap, aptName: clean(arow?.data?.name, 40) }, trainers: manage ? trainersAt(ap) : [], list,
          slot: { h0: OT_H0, h1: OT_H1, step: stepOf(P), cap: { h: capOf(P, "h"), p: capOf(P, "p") }, busy: { h: counts(apps, "h", "", stepOf(P)), p: counts(apps, "p", "", stepOf(P)) } }, myKind: myKind(ap), rule: manage ? { h: P.data?.otRule?.h || null, p: P.data?.otRule?.p || null } : null,
          pool: manage ? [] : (() => { const mk = myKind(ap); if (!mk) return []; return apps.filter((A) => !A.data?.ot?.[mk]?.tid).sort((x, y) => String(x.data?.createdAt || "").localeCompare(String(y.data?.createdAt || ""))).slice(0, 300).map((A) => ({ id: A.id, name: clean(A.data?.name, 20), dong: clean(A.data?.dong, 10), ho: clean(A.data?.ho, 10), kind: mk })); })() });
      }
      if (b.op === "otAssign" || b.op === "otAuto") {
        const P = await loadProg(clean(b.progId, 80)); if (!P) return json({ error: "프로그램을 찾지 못했어요" }, 404);
        const ap = String(P.apt_id || P.data?.aptId || "");
        if (!canManage(ap)) return json({ error: "관리자만 배정할 수 있어요" }, 403);
        const kind = b.kind === "p" ? "p" : b.kind === "h" ? "h" : ""; if (!kind) return json({ error: "헬스인지 필라테스인지 골라 주세요" }, 400);
        const okT = new Set(trainersAt(ap).map((t) => t.id));
        const apps = await loadApps(P.id), now = new Date().toISOString(), got: Record<string, number> = {};
        let plan: [any, string][] = [];
        if (b.op === "otAssign") {
          const tid = clean(b.tid, 60); if (tid && !okT.has(tid)) return json({ error: "이 단지에서 승인된 강사가 아니에요" }, 400);
          const ids = new Set((Array.isArray(b.appIds) ? b.appIds : []).map((x: unknown) => clean(x, 80)).filter(Boolean).slice(0, 300));
          plan = apps.filter((A) => ids.has(A.id)).map((A) => [A, tid]);
          if (!plan.length) return json({ error: "배정할 신청자를 골라 주세요" }, 400);
        } else {
          const tids = [...new Set((Array.isArray(b.tids) ? b.tids : []).map((x: unknown) => clean(x, 60)))].filter((t) => okT.has(t));
          if (!tids.length) return json({ error: "나눠 줄 강사를 한 명 이상 골라 주세요" }, 400);
          const load: Record<string, number> = {}; tids.forEach((t) => load[t] = apps.filter((A) => A.data?.ot?.[kind]?.tid === t).length);
          const free = apps.filter((A) => !A.data?.ot?.[kind]?.tid || !okT.has(A.data.ot[kind].tid)).sort((x, y) => String(x.data?.createdAt || "").localeCompare(String(y.data?.createdAt || "")));
          free.forEach((A) => { const t = tids.slice().sort((x, y) => load[x] - load[y] || tids.indexOf(x) - tids.indexOf(y))[0]; load[t]++; plan.push([A, t]); });
          if (!plan.length) return json({ ok: true, n: 0, got: {} });
        }
        for (const [A, tid] of plan) {
          const D = A.data || {}, old = D.ot?.[kind] || {};
          if ((old.tid || "") === tid) continue;
          const side: any = { ...old, tid, assignedAt: now, assignedBy: u.id, log: [...(Array.isArray(old.log) ? old.log : []), { at: now, by: u.id, name: clean(U.name, 20), act: tid ? "배정 " + tName(tid) : "배정 해제" }].slice(-1000) };
          const { error } = await sb.from("records").update({ data: { ...D, ot: { ...(D.ot || {}), [kind]: side } } }).eq("col", "liteApps").eq("id", A.id);
          if (error) return json({ error: "저장하지 못했어요. 잠시 뒤 다시 해 주세요" }, 500);
          if (tid) got[tid] = (got[tid] || 0) + 1;
        }
        const kn = kind === "p" ? "필라테스" : "헬스";
        for (const [t, n] of Object.entries(got)) await addNotis([t], `${kn} 체험 회원 ${n}명이 배정됐어요. 연락하고 체험 날짜를 잡아 주세요`, "/ot");
        return json({ ok: true, n: Object.values(got).reduce((x, y) => x + y, 0), got: Object.fromEntries(Object.entries(got).map(([t, n]) => [tName(t), n])) });
      }
      if (b.op === "otStep") {
        const P = await loadProg(clean(b.progId, 80)); if (!P) return json({ error: "프로그램을 찾지 못했어요" }, 404);
        const ap = String(P.apt_id || P.data?.aptId || "");
        if (!canManage(ap)) return json({ error: "관리자만 바꿀 수 있어요" }, 403);
        const step = Number(b.step) === 30 ? 30 : 60;
        const { data: P2 } = await sb.from("records").select("id,data").eq("col", "liteProgs").eq("id", P.id).maybeSingle();
        const PD = P2?.data || P.data || {};
        if (stepOf({ data: PD }) === step) return json({ ok: true, step, same: true });
        const { error } = await sb.from("records").update({ data: { ...PD, otStep: step, updatedAt: new Date().toISOString() } }).eq("col", "liteProgs").eq("id", P.id);
        if (error) return json({ error: "저장하지 못했어요. 잠시 뒤 다시 해 주세요" }, 500);
        return json({ ok: true, step });
      }
      if (b.op === "otRule") {
        const P = await loadProg(clean(b.progId, 80)); if (!P) return json({ error: "프로그램을 찾지 못했어요" }, 404);
        const ap = String(P.apt_id || P.data?.aptId || "");
        if (!canManage(ap)) return json({ error: "관리자만 규칙을 정할 수 있어요" }, 403);
        const kind = b.kind === "p" ? "p" : b.kind === "h" ? "h" : ""; if (!kind) return json({ error: "헬스인지 필라테스인지 골라 주세요" }, 400);
        const mode = ["save", "preview", "apply"].includes(String(b.mode)) ? String(b.mode) : "preview";
        const NR = normRule(b.rule || P.data?.otRule?.[kind] || {}, ap);
        if (mode === "save" || mode === "apply") {
          const { data: P2 } = await sb.from("records").select("id,data").eq("col", "liteProgs").eq("id", P.id).maybeSingle();
          const PD = P2?.data || P.data || {};
          const { error } = await sb.from("records").update({ data: { ...PD, otRule: { ...(PD.otRule || {}), [kind]: { ...NR, at: new Date().toISOString(), by: u.id } } } }).eq("col", "liteProgs").eq("id", P.id);
          if (error) return json({ error: "규칙을 저장하지 못했어요. 잠시 뒤 다시 해 주세요" }, 500);
          if (mode === "save") return json({ ok: true, rule: NR });
        }
        const apps = await loadApps(P.id);
        const { plan, left, load } = planRule(apps, NR, kind, ap);
        const nm = (A: any) => ({ id: A.id, name: clean(A.data?.name, 20), dong: clean(A.data?.dong, 10), ho: clean(A.data?.ho, 10), outsider: !!A.data?.outsider });
        const per = trainersAt(ap).map((t) => ({ tid: t.id, name: t.name, kind: t.kind, add: plan.filter(([, x]) => x === t.id).length, total: load[t.id] || 0, items: plan.filter(([, x]) => x === t.id).map(([A]) => nm(A)) })).filter((x) => x.add || x.total);
        if (mode === "preview") return json({ ok: true, rule: NR, per, n: plan.length, left: left.length, leftItems: left.slice(0, 300).map(nm) });
        const got = await applyPlan(plan, kind, "규칙 배정");
        return json({ ok: true, rule: NR, n: Object.values(got).reduce((x, y) => x + y, 0), got: Object.fromEntries(Object.entries(got).map(([t, n]) => [tName(t), n])), left: left.length });
      }
      // otSet: 담당 강사나 관리자가 연락·예약·결과를 남겨요
      const { data: row } = await sb.from("records").select("id,apt_id,data").eq("col", "liteApps").eq("id", clean(b.appId, 80)).maybeSingle();
      if (!row || dead(row.data)) return json({ error: "신청을 찾지 못했어요" }, 404);
      const ap = String(row.apt_id || row.data?.aptId || ""), kind = b.kind === "p" ? "p" : "h";
      const D = row.data || {}, old = D.ot?.[kind] || {};
      let claimed = false;
      if (!canManage(ap) && old.tid !== u.id) {
        // 아직 강사가 없는 신청자는 같은 종목 강사가 시간표에서 예약하면서 맡을 수 있어요
        if (b.claim && !old.tid && myKind(ap) === kind) { old.tid = u.id; old.assignedAt = new Date().toISOString(); old.assignedBy = u.id; claimed = true; }
        else return json({ error: "담당 강사만 남길 수 있어요" }, 403);
      }
      const st = OT_ST.includes(String(b.st ?? old.st ?? "")) ? String(b.st ?? old.st ?? "") : "";
      const when = b.when === undefined ? (old.when || "") : (/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(String(b.when)) ? String(b.when) : "");
      if (st === "booked" && !when) return json({ error: "체험 날짜와 시간을 골라 주세요" }, 400);
      // 같은 강사에게 같은 시각 체험이 이미 잡혀 있으면 한 번 더 확인받아요
      if (st === "booked" && when && when !== (old.when || "") && !b.force && old.tid) {
        const { data: sib } = await sb.from("records").select("id,data").eq("col", "liteApps").eq("apt_id", ap);
        const dup = ((sib || []) as any[]).find((r) => r.id !== row.id && !dead(r.data) && ["h", "p"].some((k) => r.data?.ot?.[k]?.tid === old.tid && r.data?.ot?.[k]?.st === "booked" && r.data?.ot?.[k]?.when === when));
        if (dup) return json({ error: `이 시간에 이미 ${clean(dup.data?.name, 20)}님 체험이 잡혀 있어요`, code: "dup" }, 409);
      }
      const pidS = String(D.progId || ""), PS = st === "booked" && when && pidS ? await loadProg(pidS) : null, stepS = stepOf(PS);
      if (st === "booked" && when && slotKey(when, stepS) !== slotKey(old.st === "booked" || old.st === "done" ? old.when : "", stepS)) {
        const hh = Number(when.slice(11, 13)), mi = Number(when.slice(14, 16));
        if (b.slot && (hh < OT_H0 || hh > OT_H1)) return json({ error: "OT는 06:00부터 23:00까지 잡을 수 있어요" }, 400);
        if (b.slot && mi !== 0 && !(stepS === 30 && mi === 30)) return json({ error: "OT 시간표에 있는 시간으로 골라 주세요" }, 400);
        const P0 = PS;
        const live = pidS ? await loadApps(pidS) : [];
        const n = counts(live, kind, row.id, stepS)[slotKey(when, stepS)] || 0, cap = capOf(P0, kind);
        if (n >= cap) return json({ error: `이 시간은 ${kind === "p" ? "필라테스" : "헬스"} OT ${cap}명이 다 찼어요. 다른 시간을 골라 주세요`, code: "full" }, 409);
      }
      const res = OT_RES.includes(String(b.res ?? old.res ?? "")) ? String(b.res ?? old.res ?? "") : "";
      const amt = b.amt === undefined ? (Number(old.amt) || 0) : Math.max(0, Math.min(100000000, Math.round(Number(String(b.amt).replace(/[^\d]/g, "")) || 0)));
      const memo = b.memo === undefined ? (old.memo || "") : clean(b.memo, 200);
      const now = new Date().toISOString();
      const lab: Record<string, string> = { "": "연락 전", called: "통화함", miss: "안 받음", booked: "체험 예약", done: "체험 완료", noshow: "안 옴", drop: "체험 안 함" };
      const rl: Record<string, string> = { "": "", reg: "등록", think: "고민 중", no: "등록 안 함" };
      const act = [st !== (old.st || "") ? lab[st] + (st === "booked" ? " " + when.replace("T", " ") : "") : st === "booked" && when !== (old.when || "") ? "예약 변경 " + when.replace("T", " ") : "", res !== (old.res || "") ? "결과 " + (rl[res] || "지움") : "", amt !== (Number(old.amt) || 0) ? "금액 " + amt.toLocaleString() + "원" : "", memo !== (old.memo || "") ? "메모" : ""].filter(Boolean).join(", ");
      if (!act && !claimed) return json({ ok: true, same: true });
      const side: any = { ...old, st, when: st === "booked" || st === "done" || st === "noshow" ? when : (old.when || ""), res, amt, memo, at: now, by: u.id, byName: clean(U.name, 20), log: [...(Array.isArray(old.log) ? old.log : []), { at: now, by: u.id, name: clean(U.name, 20), act }].slice(-1000) };
      const { error } = await sb.from("records").update({ data: { ...D, ot: { ...(D.ot || {}), [kind]: side } } }).eq("col", "liteApps").eq("id", row.id);
      if (error) return json({ error: "저장하지 못했어요. 잠시 뒤 다시 해 주세요" }, 500);
      // 예약이 잡히거나 바뀌면 회원 계정(같은 단지·같은 번호)에 알려요
      try {
        if (st === "booked" && when && (old.st !== "booked" || old.when !== when)) {
          const tail = digits(D.phone).slice(-8);
          const ids = tail.length === 8 ? all.filter((x) => digits(x.data?.phone).slice(-8) === tail && (String(x.data?.aptId || x.apt_id || "") === ap || (Array.isArray(x.data?.apts) && x.data.apts.includes(ap)))).map((x) => x.id) : [];
          const wd = "일월화수목금토"[new Date(Date.UTC(+when.slice(0, 4), +when.slice(5, 7) - 1, +when.slice(8, 10))).getUTCDay()];
          const txt = `OT 수업이 ${old.st === "booked" ? "바뀌었어요" : "확정됐어요"} · ${+when.slice(5, 7)}월 ${+when.slice(8, 10)}일(${wd}) ${when.slice(11, 16)} ${kind === "p" ? "필라테스" : "헬스"} · ${tName(side.tid || old.tid)} 강사`;
          if (ids.length) await addNotis(ids, txt, "/pt");
        }
      } catch (_e) { /* 알림 실패는 예약 저장에 영향 없어요 */ }
      return json({ ok: true, claimed });
    }

    if (b.op === "assignApp" || b.op === "assignProg") {
      const col = b.op === "assignApp" ? "liteApps" : "liteProgs";
      const { data: row } = await sb.from("records").select("id,apt_id,data").eq("col", col).eq("id", clean(b.id, 80)).maybeSingle();
      if (!row) return json({ error: "찾지 못했어요" }, 404);
      const aptId = String(row.apt_id || row.data?.aptId || "");
      if (!canManage(aptId)) return json({ error: "관리자만 배정할 수 있어요" }, 403);
      const tid = clean(b.trainerId, 60);
      if (tid) { const t = all.find((x) => x.id === tid); if (!t || !isTrainerOf(t, aptId)) return json({ error: "이 단지에서 승인된 강사가 아니에요" }, 400); }
      const nd: any = { ...row.data, trainerId: tid, assignedAt: new Date().toISOString(), assignedBy: u.id };
      if (col === "liteProgs") nd.trainerIds = tid ? [tid] : [];
      const { error } = await sb.from("records").update({ data: nd }).eq("col", col).eq("id", row.id);
      if (error) return json({ error: "저장하지 못했어요" }, 500);
      return json({ ok: true });
    }

    // 이 신청(한 명)을 볼 수 있는 사람인지: 총괄관리자, 그 단지 관리자, 그 수업 강사
    const nzA = (v: unknown) => String(v || "").replace(/\s|강사|선생님?|트레이너|코치/g, "").toLowerCase();
    const myKeys = [nzA(U.name), nzA(U.affiliation), ...(U.memberships || []).map((m: any) => nzA(m.affiliation))].filter((k) => k.length >= 2);
    const canProg = (P: any, ap: string, A?: any) => {
      if (isAdmin || mine.st.has(ap)) return true;
      if (!mine.tr.has(ap)) return false;
      if (A && A.trainerId === u.id) return true;
      return tidsOfP(P).length ? tidsOfP(P).includes(u.id) : (!!nzA(P.instructor) && myKeys.some((k) => nzA(P.instructor).includes(k) || k.includes(nzA(P.instructor))));
    };
    const kday = () => new Date(Date.now() + 9 * 3600e3).toISOString();
    // 수업 출석 한 번 남기기(같은 날 같은 신청은 한 번만)
    const putAttend = async (ar: any, P: any, how: string, day = "") => {
      const A = ar.data || {}, ap = String(ar.apt_id || A.aptId || ""), now = kday(), date = day || now.slice(0, 10);
      const { data: ex } = await sb.from("records").select("id").eq("col", "attendance").eq("extra", ar.id).eq("data->>kind", "class").eq("data->>date", date).limit(1);
      if (ex && ex.length) return { already: true };
      const { data: ur } = await sb.from("records").select("id").eq("col", "users").eq("data->>phone", telFmt(digits(A.phone))).limit(1);
      const id = "ac" + crypto.randomUUID().replace(/-/g, "").slice(0, 10);
      const rec = { id, kind: "class", type: "수업 출석", aptId: ap, progId: String(A.progId || ""), progName: clean(P.name, 40), appId: ar.id, userId: ur && ur[0] ? ur[0].id : "", name: clean(A.name, 20), date, time: date === now.slice(0, 10) ? now.slice(11, 16) : "", how, status: "확인완료", by: u.id, byName: clean(U.name, 20), createdAt: new Date().toISOString() };
      const { error } = await sb.from("records").insert({ col: "attendance", id, apt_id: ap, user_id: rec.userId, extra: ar.id, data: rec });
      if (error) return { error: "출석을 저장하지 못했어요" };
      return { ok: true, rec };
    };

    // 수업 출석 QR 코드: 수업마다 하나(바뀌지 않아 인쇄해 붙여 둘 수 있어요). 새로 만들면 예전 QR은 못 써요
    if (b.op === "classQR" && b.entry) {
      const ap = clean(b.entry, 60);
      if (!canManage(ap)) return json({ error: "관리자만 입장 QR을 만들 수 있어요" }, 403);
      const rid = "aq_apt_" + ap;
      const { data: old } = await sb.from("records").select("data").eq("col", "atCodes").eq("id", rid).maybeSingle();
      let code = old?.data?.code;
      if (!code || b.renew) {
        const abc = "ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnpqrstuvwxyz23456789", rnd = crypto.getRandomValues(new Uint8Array(12));
        code = [...rnd].map((n) => abc[n % abc.length]).join("");
        const { error } = await sb.from("records").upsert({ col: "atCodes", id: rid, apt_id: ap, user_id: null, extra: "apt_" + ap, data: { id: rid, code, kind: "entry", aptId: ap, by: u.id, createdAt: new Date().toISOString() } }, { onConflict: "col,id" });
        if (error) return json({ error: "QR을 만들지 못했어요" }, 500);
      }
      return json({ ok: true, code });
    }
    if (b.op === "classQR") {
      const ids = (Array.isArray(b.ids) ? b.ids : [b.id]).map((x: unknown) => clean(x, 80)).filter(Boolean).slice(0, 300);
      if (!ids.length) return json({ error: "수업을 골라 주세요" }, 400);
      const out: Record<string, string> = {};
      for (let i = 0; i < ids.length; i += 100) {
        const part = ids.slice(i, i + 100);
        const { data: ps } = await sb.from("records").select("id,apt_id,data").eq("col", "liteProgs").in("id", part);
        const { data: qs } = await sb.from("records").select("id,data").eq("col", "atCodes").in("extra", part);
        for (const p of ps || []) {
          const ap = String(p.apt_id || p.data?.aptId || "");
          if (!canProg(p.data || {}, ap)) continue;
          if (b.byTeacher) {
            const tk = tkeyOf(p.data || {}, ap, p.id), hid = await h12(ap + "|" + tk), rid = "aq_t_" + hid;
            const { data: tq } = await sb.from("records").select("data").eq("col", "atCodes").eq("id", rid).maybeSingle();
            let tcode = tq?.data?.code;
            if (!tcode || (b.renew && ids.length === 1) || tq?.data?.progId !== p.id) {
              if (!tcode || (b.renew && ids.length === 1)) { const abc = "ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnpqrstuvwxyz23456789", rnd = crypto.getRandomValues(new Uint8Array(12)); tcode = [...rnd].map((n) => abc[n % abc.length]).join(""); }
              const row = { col: "atCodes", id: rid, apt_id: ap, user_id: null, extra: "tk_" + hid, data: { id: rid, kind: "teacher", code: tcode, tkey: tk, tname: tnameOf(p.data || {}, ap), progId: p.id, aptId: ap, by: u.id, createdAt: tq?.data?.createdAt || new Date().toISOString(), updatedAt: new Date().toISOString() } };
              const { error } = await sb.from("records").upsert(row, { onConflict: "col,id" });
              if (error) return json({ error: "QR을 만들지 못했어요" }, 500);
            }
            out[p.id] = tcode;
            continue;
          }
          const old = (qs || []).find((q: any) => q.data?.progId === p.id);
          let code = old?.data?.code;
          if (!code || (b.renew && ids.length === 1)) {
            const abc = "ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnpqrstuvwxyz23456789", rnd = crypto.getRandomValues(new Uint8Array(12));
            code = [...rnd].map((n) => abc[n % abc.length]).join("");
            const row = { col: "atCodes", id: "aq_" + p.id, apt_id: ap, user_id: null, extra: p.id, data: { id: "aq_" + p.id, code, progId: p.id, aptId: ap, by: u.id, createdAt: new Date().toISOString() } };
            const { error } = await sb.from("records").upsert(row, { onConflict: "col,id" });
            if (error) return json({ error: "QR을 만들지 못했어요" }, 500);
          }
          out[p.id] = code;
        }
      }
      return json({ ok: true, codes: out });
    }

    // 강사가 이름을 눌러 출석 표시(휴대폰이 없는 분도 되게)
    // 출석 부르기: 강사가 명단에서 온 분을 눌러 한 번에 저장 (QR 출석과 같은 기록)
    if (b.op === "attendMany") {
      const day = String(b.date || kday().slice(0, 10)), todayK2 = kday().slice(0, 10);
      if (!/^\d{4}-\d{2}-\d{2}$/.test(day) || day > todayK2 || day < new Date(Date.now() + 9 * 3600e3 - 14 * 864e5).toISOString().slice(0, 10)) return json({ error: "오늘부터 14일 전까지만 고칠 수 있어요" }, 400);
      const { data: pr } = await sb.from("records").select("id,apt_id,data").eq("col", "liteProgs").eq("id", clean(b.prog, 80)).maybeSingle();
      if (!pr) return json({ error: "수업을 찾지 못했어요" }, 404);
      const P = pr.data || {}, ap = String(pr.apt_id || P.aptId || "");
      const { data: las } = await sb.from("records").select("id,apt_id,data").eq("col", "liteApps").eq("extra", pr.id);
      const byId2 = new Map<string, any>((las || []).map((x: any) => [x.id, x]));
      const onL = [...new Set<string>((Array.isArray(b.on) ? b.on : []).map(String))].filter((id) => byId2.has(id)).slice(0, 300);
      const offL = [...new Set<string>((Array.isArray(b.off) ? b.off : []).map(String))].filter((id) => byId2.has(id) && !onL.includes(id)).slice(0, 300);
      for (const id of [...onL, ...offL]) { const ar = byId2.get(id); if (!canProg(P, ap, ar.data || {})) return json({ error: "이 수업 출석을 체크할 권한이 없어요" }, 403); }
      let made = 0, gone = 0;
      for (const id of onL) { const ar: any = byId2.get(id); if (!["applied", "confirmed", "paid"].includes(ar.data?.status)) continue; const r: any = await putAttend(ar, P, "call", day); if (r.error) return json({ error: r.error, made }, 500); if (!r.already) made++; }
      for (const id of offL) { const { data: dl } = await sb.from("records").delete().eq("col", "attendance").eq("extra", id).eq("data->>kind", "class").eq("data->>date", day).select("id"); gone += (dl || []).length; }
      return json({ ok: true, made, gone, date: day });
    }

    if (b.op === "attend") {
      const { data: ar } = await sb.from("records").select("id,apt_id,data").eq("col", "liteApps").eq("id", clean(b.id, 80)).maybeSingle();
      if (!ar) return json({ error: "찾지 못했어요" }, 404);
      const A = ar.data || {}, ap = String(ar.apt_id || A.aptId || "");
      const { data: pr } = await sb.from("records").select("data").eq("col", "liteProgs").eq("id", String(A.progId || "")).maybeSingle();
      const P = pr?.data || {};
      if (!canProg(P, ap, A)) return json({ error: "이 수업 출석을 체크할 권한이 없어요" }, 403);
      if (b.on === false) {
        const date = kday().slice(0, 10);
        await sb.from("records").delete().eq("col", "attendance").eq("extra", ar.id).eq("data->>kind", "class").eq("data->>date", date);
        return json({ ok: true, off: true });
      }
      const r = await putAttend(ar, P, "tap");
      if ((r as any).error) return json(r, 500);
      return json({ ok: true, already: !!(r as any).already });
    }

    // 강사가 입주민 휴대폰 QR(40초마다 바뀌는 입장 QR)을 찍어 출석
    if (b.op === "attendQR") {
      const raw = clean(b.token, 200), pp = raw.split(".");
      if (pp.length !== 6 || pp[0] !== "AH1") return json({ ok: false, reason: "아파트홈 QR이 아니에요" });
      const [, ruid, rapt, expS, nonce, sig] = pp;
      const { data: sec } = await sb.rpc("pass_secret");
      const key = await crypto.subtle.importKey("raw", new TextEncoder().encode(String(sec)), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
      const sg = btoa(String.fromCharCode(...new Uint8Array(await crypto.subtle.sign("HMAC", key, new TextEncoder().encode(`${ruid}.${rapt}.${expS}.${nonce}`))))).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "").slice(0, 22);
      if (sg !== sig) return json({ ok: false, reason: "위조되었거나 손상된 QR이에요" });
      if (Number(expS) + 5 < Date.now() / 1000) return json({ ok: false, reason: "시간이 지난 QR이에요. 새 QR을 보여 달라고 해 주세요" });
      const R = all.find((x) => x.id === ruid);
      if (!R) return json({ ok: false, reason: "회원을 찾지 못했어요" });
      const ph = telFmt(digits(R.data.phone)), rname = clean(R.data.name, 20);
      const okSt = (x: any) => ["applied", "confirmed", "paid"].includes(x.data?.status);
      let pr: any = null, ar: any = null;
      if (b.prog) {
        const { data: p1 } = await sb.from("records").select("id,apt_id,data").eq("col", "liteProgs").eq("id", clean(b.prog, 80)).maybeSingle();
        if (!p1) return json({ ok: false, reason: "수업을 찾지 못했어요" });
        if (!canProg(p1.data || {}, String(p1.apt_id || p1.data?.aptId || ""))) return json({ ok: false, reason: "이 수업 출석을 체크할 권한이 없어요" }, 403);
        const { data: la } = await sb.from("records").select("id,apt_id,data").eq("col", "liteApps").eq("extra", p1.id).eq("data->>phone", ph);
        ar = (la || []).find(okSt); pr = p1;
        if (!ar) return json({ ok: false, reason: `${rname}님은 이 수업 신청자가 아니에요` });
      } else {
        // 수업을 고르지 않고 찍으면: 이 강사가 볼 수 있는 수업 중 그 입주민이 신청한 이번 달 수업을 자동으로 찾아요
        const { data: la } = await sb.from("records").select("id,apt_id,extra,data").eq("col", "liteApps").eq("data->>phone", ph);
        const mine2 = (la || []).filter(okSt);
        const pids = [...new Set(mine2.map((x: any) => x.extra))];
        const { data: pl } = pids.length ? await sb.from("records").select("id,apt_id,data").eq("col", "liteProgs").in("id", pids) : { data: [] as any[] };
        const nowK = kday(), mo = Number(nowK.slice(5, 7)), dd = Number(nowK.slice(8, 10));
        const wd = "일월화수목금토"[new Date(Date.now() + 9 * 3600e3).getUTCDay()];
        const monthOk = (P: any) => { const mm = String(P.name || "").match(/(^|[^0-9])(1[0-2]|[1-9])\s*월/); return !mm || Number(mm[2]) === mo; };
        const todayHit = (P: any) => { const sc = String(P.schedule || "") + " " + String(P.name || ""); if (new RegExp(`(^|[^0-9])${mo}\\s*월\\s*${dd}\\s*일|(^|[^0-9])${mo}\\s*[./]\\s*${dd}([^0-9]|$)`).test(sc)) return true; return sc.replace(/\d+\s*월/g, "").includes(wd); };
        const P0ok = (p: any) => { const A = mine2.find((x: any) => x.extra === p.id); return !!A && canProg(p.data || {}, String(p.apt_id || p.data?.aptId || ""), A.data); };
        let cands = (pl || []).filter(P0ok).filter((p: any) => monthOk(p.data || {}));
        if (!cands.length) return json({ ok: false, reason: `${rname}님은 선생님 수업 신청자가 아니에요` });
        if (cands.length > 1) { const t = cands.filter((p: any) => todayHit(p.data || {})); if (t.length) cands = t; }
        if (cands.length > 1) return json({ ok: false, choose: cands.map((p: any) => ({ id: p.id, name: clean(p.data?.name, 40), schedule: clean(p.data?.schedule, 40) })), name: rname, reason: `${rname}님이 신청한 수업이 ${cands.length}개예요. 어느 수업인지 골라 주세요` });
        pr = cands[0]; ar = mine2.find((x: any) => x.extra === pr.id);
      }
      const P = pr.data || {};
      const { data: fresh } = await sb.rpc("pass_use", { n: nonce, u: ruid, info: { type: "수업 출석", time: kday().slice(11, 16), by: clean(U.name, 20) } });
      if (!fresh) return json({ ok: false, reason: "이미 한 번 찍은 QR이에요. 새 QR을 보여 달라고 해 주세요" });
      const r = await putAttend(ar, P, "qr");
      if ((r as any).error) return json({ ok: false, reason: (r as any).error });
      // 같은 QR로 커뮤니티센터 입장도 함께 남겨요 (오늘 이미 입장해 안에 있는 분이면 건너뛰어요)
      let entry = false;
      try {
        const nowK = kday(), today = nowK.slice(0, 10), time = nowK.slice(11, 16);
        const { data: ats } = await sb.from("records").select("data").eq("col", "attendance").eq("user_id", ruid).eq("apt_id", rapt).eq("data->>date", today);
        const last = (ats || []).map((x: any) => x.data || {}).filter((d: any) => d.kind !== "class").sort((x: any, y: any) => String(y.time).localeCompare(String(x.time)))[0];
        if (!last || last.type !== "입장") {
          const id = "at" + crypto.randomUUID().replace(/-/g, "").slice(0, 10);
          const rec = { id, aptId: rapt, userId: ruid, date: today, time, type: "입장", location: "커뮤니티센터", status: "확인완료", verified: true, by: u.id, byName: clean(U.name, 20), via: "수업 QR", progName: clean(P.name, 40), createdAt: new Date().toISOString() };
          const { error } = await sb.from("records").insert({ col: "attendance", id, apt_id: rapt, user_id: ruid, extra: u.id, data: rec });
          entry = !error;
        }
      } catch (_e) { /* 입장 기록이 실패해도 수업 출석은 남아 있어요 */ }
      return json({ ok: true, name: clean(ar.data.name, 20), id: ar.id, prog: pr.id, progName: clean(P.name, 40), already: !!(r as any).already, entry });
    }

    // 번호 한 명씩 보기: 총괄관리자가 아니면 번호를 가려서 보내고, 누를 때마다 기록을 남겨요
    // 관리자: 신청을 같은 단지의 다른 반으로 옮겨요 (정원이 차면 대기로 옮길지 물어봐요)
    if (b.op === "moveApp") {
      const { data: ar } = await sb.from("records").select("id,apt_id,data").eq("col", "liteApps").eq("id", clean(b.id, 80)).maybeSingle();
      const { data: tp } = await sb.from("records").select("id,apt_id,data").eq("col", "liteProgs").eq("id", clean(b.to, 80)).maybeSingle();
      if (!ar || !tp) return json({ error: "신청이나 수업을 찾지 못했어요" }, 404);
      const ap = String(ar.apt_id || ar.data?.aptId || "");
      if (!canManage(ap)) return json({ error: "관리자만 반을 옮길 수 있어요" }, 403);
      if (String(tp.apt_id) !== ap) return json({ error: "같은 단지 수업으로만 옮길 수 있어요" }, 400);
      const A = ar.data || {};
      if (String(A.progId) === tp.id) return json({ error: "이미 그 반이에요" }, 400);
      if (/cancel|rejected/.test(String(A.status || ""))) return json({ error: "취소된 신청은 옮길 수 없어요" }, 400);
      const T = tp.data || {}, max = Number(T.max) || 0;
      const { data: tl } = await sb.from("records").select("data").eq("col", "liteApps").eq("extra", tp.id);
      const live = (tl || []).map((x: any) => x.data || {});
      const used = live.filter((x: any) => ["applied", "confirmed", "paid"].includes(x.status)).length;
      const full = max > 0 && used >= max;
      if (full && !b.wait) return json({ error: `${clean(T.opt || T.name, 40)}은 자리가 없어요 (정원 ${max}명)`, full: true, max }, 409);
      const { data: fp } = await sb.from("records").select("data").eq("col", "liteProgs").eq("id", String(A.progId || "")).maybeSingle();
      const st = full ? "waiting" : (A.status === "waiting" ? "applied" : (A.status || "applied"));
      const wo = full ? Math.max(0, ...live.filter((x: any) => x.status === "waiting").map((x: any) => Number(x.waitingOrder) || 0)) + 1 : null;
      // 정원 숫자가 맞게: 먼저 지금 반에서 빼고, 그다음 새 반에 넣어요
      if (A.status === "applied") { const { error: e1 } = await sb.from("records").update({ data: { ...A, status: "moving" } }).eq("col", "liteApps").eq("id", ar.id); if (e1) return json({ error: "옮기지 못했어요" }, 500); }
      const nd = { ...A, progId: tp.id, status: st, waitingOrder: wo, movedFrom: String(A.progId || ""), movedFromName: clean(fp?.data?.name, 50), movedAt: new Date().toISOString(), movedBy: u.id };
      const { error: e2 } = await sb.from("records").update({ extra: tp.id, data: nd }).eq("col", "liteApps").eq("id", ar.id);
      if (e2) { if (A.status === "applied") await sb.from("records").update({ data: A }).eq("col", "liteApps").eq("id", ar.id); return json({ error: "옮기지 못했어요" }, 500); }
      if (b.req) { const { data: cr } = await sb.from("records").select("data").eq("col", "complaints").eq("id", clean(b.req, 80)).maybeSingle(); if (cr) await sb.from("records").update({ data: { ...cr.data, moveDone: new Date().toISOString(), status: cr.data.status === "접수" ? "처리중" : cr.data.status } }).eq("col", "complaints").eq("id", clean(b.req, 80)); }
      // 입주민에게 알림 (앱 회원이면)
      const ru = all.find((x: any) => digits(x.data?.phone) === digits(A.phone) && digits(A.phone).length >= 10);
      if (ru) {
        const nid = crypto.randomUUID(), fromN = clean(fp?.data?.opt || fp?.data?.name, 40), toN = clean(T.opt || T.name, 40);
        await sb.from("records").insert({ col: "notifications", id: nid, apt_id: null, user_id: ru.id, extra: u.id, data: { id: nid, userId: ru.id, from: u.id, text: `반이 바뀌었어요: ${fromN} → ${toN}${st === "waiting" ? ` (대기 ${wo}번)` : ""}`, link: "home", read: false, createdAt: new Date().toISOString() } });
      }
      return json({ ok: true, name: clean(A.name, 20), toName: clean(T.opt || T.name, 40), status: st, waitingOrder: wo });
    }

    // 한 사람의 수강 이력과 출입 이력: 그 사람 명단을 볼 수 있는 사람만 (번호는 가려서)
    if (b.op === "history") {
      const { data: ar } = await sb.from("records").select("id,apt_id,data").eq("col", "liteApps").eq("id", clean(b.id, 80)).maybeSingle();
      if (!ar) return json({ error: "찾지 못했어요" }, 404);
      const A = ar.data || {}, ap = String(ar.apt_id || A.aptId || "");
      const { data: pr0 } = await sb.from("records").select("data").eq("col", "liteProgs").eq("id", String(A.progId || ar.data?.progId || "")).maybeSingle();
      if (!canProg(pr0?.data || {}, ap, A)) return json({ error: "이 분의 이력을 볼 권한이 없어요" }, 403);
      const { data: aps } = await sb.from("records").select("id,data").eq("col", "apartments");
      const par = (aps || []).find((x: any) => x.id === ap)?.data?.parentApt || ap;
      const fam = [...new Set([ap, par, ...(aps || []).filter((x: any) => x.data?.parentApt === par).map((x: any) => x.id)])];
      const dg0 = digits(A.phone), ph = telFmt(dg0);
      const { data: la } = await sb.from("records").select("id,apt_id,extra,data").eq("col", "liteApps").eq("data->>phone", ph).in("apt_id", fam);
      const L = (la || []) as any[];
      const pids = [...new Set(L.map((x) => String(x.extra || x.data?.progId || "")).filter(Boolean))];
      const { data: pl } = pids.length ? await sb.from("records").select("id,data").eq("col", "liteProgs").in("id", pids) : { data: [] as any[] };
      const pmap = new Map((pl || []).map((x: any) => [x.id, x.data || {}]));
      const ids = L.map((x) => x.id), cnt = new Map<string, string[]>();
      for (let i = 0; i < ids.length; i += 100) {
        const { data: at } = await sb.from("records").select("extra,data").eq("col", "attendance").eq("data->>kind", "class").in("extra", ids.slice(i, i + 100));
        (at || []).forEach((r: any) => { const d = String(r.data?.date || ""); const v = cnt.get(r.extra) || []; if (d && !v.includes(d)) v.push(d); cnt.set(r.extra, v); });
      }
      const apps = L.map((x) => { const D = x.data || {}, P = pmap.get(String(x.extra || D.progId)) || {}; const ds = (cnt.get(x.id) || []).sort();
        return { name: clean(P.name || D.progName, 50), schedule: clean(P.schedule, 50), instructor: clean(P.instructor, 20), status: D.status || "", at: D.createdAt || "", n: ds.length, ds: ds.slice(-31), gone: !P.name && !!D.progName }; })
        .sort((x, y) => String(y.at).localeCompare(String(x.at)));
      const R = all.find((x) => digits(x.data?.phone) === dg0 && dg0.length >= 10);
      let entries: any[] = [];
      if (R) {
        const { data: en } = await sb.from("records").select("data").eq("col", "attendance").eq("user_id", R.id).in("apt_id", fam).limit(2000);
        entries = (en || []).map((r: any) => r.data || {}).filter((d: any) => d.kind !== "class" && d.date)
          .map((d: any) => ({ date: String(d.date).slice(0, 10), time: clean(d.time, 5), type: clean(d.type, 6), via: clean(d.via, 10) }))
          .sort((x: any, y: any) => (y.date + y.time).localeCompare(x.date + x.time));
      }
      const RU = R?.data || {}, mem = (RU.memberships || []).find((m: any) => fam.includes(m.aptId)) || {};
      return json({
        name: clean(A.name, 20), dong: clean(A.dong || mem.dong || RU.dong, 10), ho: clean(A.ho || mem.ho || RU.ho, 10),
        phone: isAdmin && !b.as ? telFmt(dg0) : maskTel(dg0), joined: RU.createdAt || "", member: !!R,
        apps, entries: entries.slice(0, 120), entryTotal: entries.length, entryDays: new Set(entries.filter((e: any) => e.type === "입장").map((e: any) => e.date)).size,
      });
    }

    if (b.op === "revealPhone") {
      const { data: ar } = await sb.from("records").select("id,apt_id,data").eq("col", "liteApps").eq("id", clean(b.id, 80)).maybeSingle();
      if (!ar) return json({ error: "찾지 못했어요" }, 404);
      const A = ar.data || {}, ap = String(ar.apt_id || A.aptId || "");
      const { data: pr } = await sb.from("records").select("data").eq("col", "liteProgs").eq("id", String(A.progId || "")).maybeSingle();
      const P = pr?.data || {};
      const nz2 = (v: unknown) => String(v || "").replace(/\s|강사|선생님?|트레이너|코치/g, "").toLowerCase();
      const ks = [nz2(U.name), nz2(U.affiliation), ...(U.memberships || []).map((m: any) => nz2(m.affiliation))].filter((k) => k.length >= 2);
      const tHit = A.trainerId === u.id || (tidsOfP(P).length ? tidsOfP(P).includes(u.id) : (!!nz2(P.instructor) && ks.some((k) => nz2(P.instructor).includes(k) || k.includes(nz2(P.instructor)))));
      if (!(isAdmin || mine.st.has(ap) || (mine.tr.has(ap) && tHit))) return json({ error: "이 번호를 볼 수 있는 권한이 없어요" }, 403);
      const nowIso = new Date().toISOString();
      if (!isAdmin) {
        const since = new Date(Date.now() - 3600e3).toISOString();
        const { count } = await sb.from("records").select("id", { count: "exact", head: true }).eq("col", "accessLogs").eq("user_id", u.id).gte("data->>at", since);
        if ((count || 0) >= 80) return json({ error: "번호를 너무 많이 열었어요. 잠시 뒤 다시 해 주세요" }, 429);
      }
      const lid = "ax" + crypto.randomUUID().replace(/-/g, "").slice(0, 12);
      await sb.from("records").insert({ col: "accessLogs", id: lid, apt_id: ap, user_id: u.id, extra: ar.id, data: { id: lid, by: u.id, byName: clean(U.name, 20), role: isAdmin ? "admin" : mine.st.has(ap) ? "staff" : "trainer", appId: ar.id, who: clean(A.name, 20), aptId: ap, what: "phone", at: nowIso } });
      return json({ phone: telFmt(digits(A.phone)) });
    }

    // 명단·출석부 내려받기: 총괄관리자, 그 단지 관리자, 그 수업 강사만. 개인정보 동의를 받고, 누가 언제 받았는지 기록해요
    if (b.op === "roster") {
      if (b.as) return json({ error: "미리보기 화면에서는 내려받을 수 없어요" }, 400);
      if (b.agree !== true) return json({ error: "개인정보 주의사항에 동의해 주세요", code: "agree" }, 400);
      const { data: pr } = await sb.from("records").select("id,apt_id,data").eq("col", "liteProgs").eq("id", clean(b.prog, 80)).maybeSingle();
      if (!pr) return json({ error: "수업을 찾지 못했어요" }, 404);
      const P = pr.data || {}, ap = String(pr.apt_id || P.aptId || "");
      const nz3 = (v: unknown) => String(v || "").replace(/\s|강사|선생님?|트레이너|코치/g, "").toLowerCase();
      const ks = [nz3(U.name), nz3(U.affiliation), ...(U.memberships || []).map((m: any) => nz3(m.affiliation))].filter((k) => k.length >= 2);
      const tFull = mine.tr.has(ap) && (tidsOfP(P).length ? tidsOfP(P).includes(u.id) : (!!nz3(P.instructor) && ks.some((k) => nz3(P.instructor).includes(k) || k.includes(nz3(P.instructor)))));
      const full = isAdmin || mine.st.has(ap) || tFull;
      const { data: ar } = await sb.from("records").select("id,data").eq("col", "liteApps").eq("extra", pr.id);
      let A = (ar || []).map((x: any) => ({ ...x.data, _id: x.id })).filter((x: any) => x.status !== "cancelled" && (b.wait === true || x.status !== "waiting"));
      if (!full) A = A.filter((x: any) => x.trainerId === u.id);
      if (!full && !A.length) return json({ error: "이 수업 명단을 받을 수 있는 분이 아니에요" }, 403);
      const since = new Date(Date.now() - 3600e3).toISOString();
      const { count } = await sb.from("records").select("id", { count: "exact", head: true }).eq("col", "accessLogs").eq("user_id", u.id).eq("data->>what", "roster").gte("data->>at", since);
      if (!isAdmin && (count || 0) >= 30) return json({ error: "한 시간에 30번까지 받을 수 있어요. 잠시 뒤 다시 해 주세요" }, 429);
      const { data: at } = await sb.from("records").select("extra,data").eq("col", "attendance").eq("data->>kind", "class").eq("data->>progId", pr.id);
      const ds = new Map<string, Set<string>>(); (at || []).forEach((r: any) => { const d = String(r.data?.date || ""); if (/^\d{4}-\d{2}-\d{2}$/.test(d)) (ds.get(r.extra) || ds.set(r.extra, new Set()).get(r.extra)!).add(d); });
      const rk = (s2: string) => s2 === "waiting" ? 1 : 0;
      A.sort((x: any, y: any) => rk(x.status) - rk(y.status) || (Number(x.waitingOrder) || 0) - (Number(y.waitingOrder) || 0) || String(x.dong || "").localeCompare(String(y.dong || ""), "ko", { numeric: true }) || String(x.ho || "").localeCompare(String(y.ho || ""), "ko", { numeric: true }) || String(x.name || "").localeCompare(String(y.name || ""), "ko"));
      const withTel = true, nowIso = new Date().toISOString(); // 출석부에는 휴대폰 번호 전체가 들어가요 (총괄관리자 결정)
      const { data: aps } = await sb.from("records").select("data").eq("col", "apartments").eq("id", ap).maybeSingle();
      const tNames = tidsOfP(P).map((id) => clean(all.find((x) => x.id === id)?.data?.name, 20)).filter(Boolean);
      // PDF 비밀번호: 받는 분 본인 휴대폰 번호(숫자만). 번호가 없으면 PDF는 못 받아요
      let pw = realPh(U.phone);
      // 내 정보에 번호가 없으면 이 창에서 한 번 받아 내 정보에 넣어요 (이미 있는 번호는 바꾸지 않아요)
      if (!pw && realPh(b.ph) && /^01\d{8,9}$/.test(realPh(b.ph))) {
        const { data: ur } = await sb.from("records").select("id,data").eq("col", "users").eq("id", u.id).maybeSingle();
        if (ur && !realPh(ur.data?.phone)) { const { error } = await sb.from("records").update({ data: { ...ur.data, phone: realPh(b.ph) }, updated_at: new Date().toISOString() }).eq("col", "users").eq("id", u.id); if (!error) { pw = realPh(b.ph); U.phone = pw; } }
      }
      if (!pw) return json({ error: "내 정보에 휴대폰 번호가 없어요. 아래 칸에 넣어 주세요", code: "nophone" }, 400);
      const lid = "ax" + crypto.randomUUID().replace(/-/g, "").slice(0, 12);
      const { count: before } = await sb.from("records").select("id", { count: "exact", head: true }).eq("col", "accessLogs").eq("user_id", u.id).eq("extra", pr.id).eq("data->>what", "roster");
      const nth = (before || 0) + 1, ua = String(req.headers.get("user-agent") || "");
      const dev = /iPhone|iPad/.test(ua) ? "아이폰" : /Android/.test(ua) ? "안드로이드" : /Windows/.test(ua) ? "윈도우 PC" : /Macintosh/.test(ua) ? "맥" : "기타";
      const ip = String(req.headers.get("x-forwarded-for") || req.headers.get("cf-connecting-ip") || "").split(",")[0].trim().slice(0, 45);
      await sb.from("records").insert({ col: "accessLogs", id: lid, apt_id: ap, user_id: u.id, extra: pr.id, data: { id: lid, by: u.id, byName: clean(U.name, 20), role: isAdmin ? "admin" : mine.st.has(ap) ? "staff" : "trainer", progId: pr.id, prog: clean(P.name, 60), aptName: clean(aps?.data?.name, 60), n: A.length, nWait: A.filter((x: any) => x.status === "waiting").length, tel: withTel, wait: b.wait === true, fmt: "pdf", locked: true, nth, dev, ua: ua.slice(0, 160), ip, aptId: ap, what: "roster", agreed: true, agreedAt: nowIso, acts: [], at: nowIso } });
      return json({ ok: true, by: clean(U.name, 20), role: isAdmin ? "총괄관리자" : mine.st.has(ap) ? "단지 관리자" : "강사", at: nowIso, logId: lid, nth, pw,
        prog: { id: pr.id, name: clean(P.name, 80), apt: clean(aps?.data?.name, 60), schedule: clean(P.schedule, 60), teacher: tNames.join(", ") || clean(P.instructor, 30), max: Number(P.max) || 0, end: P.applyEnd || "" },
        rows: A.map((x: any) => ({ name: clean(x.name, 20), dong: clean(x.dong, 10), ho: clean(x.ho, 10), child: clean(x.childName, 20), tel: withTel ? telFmt(digits(x.phone)) : "", st: x.status === "waiting" ? "대기" + (x.waitingOrder ? " " + x.waitingOrder + "번" : "") : "수강", ds: [...(ds.get(x._id) || [])].sort() })) });
    }

    // 명단 파일을 실제로 저장·인쇄했을 때 그 기록을 덧붙여요 (본인 기록만)
    if (b.op === "rosterAct") {
      const { data: lg } = await sb.from("records").select("id,user_id,data").eq("col", "accessLogs").eq("id", clean(b.id, 40)).maybeSingle();
      if (!lg || lg.user_id !== u.id || lg.data?.what !== "roster") return json({ error: "기록을 찾지 못했어요" }, 404);
      const act = ["pdf", "print", "xlsx"].includes(String(b.act)) ? String(b.act) : "";
      if (!act) return json({ error: "잘못된 요청이에요" }, 400);
      const acts = [...(Array.isArray(lg.data.acts) ? lg.data.acts : []), { act, at: new Date().toISOString() }].slice(-20);
      await sb.from("records").update({ data: { ...lg.data, acts } }).eq("col", "accessLogs").eq("id", lg.id);
      return json({ ok: true });
    }
    // 명단 받기 기록: 총괄관리자는 전체, 단지 관리자는 맡은 단지, 강사는 본인 기록. prog를 주면 내가 그 수업 명단을 몇 번 받았는지만
    if (b.op === "rosterLogs") {
      if (b.prog) { const { count } = await sb.from("records").select("id", { count: "exact", head: true }).eq("col", "accessLogs").eq("user_id", u.id).eq("extra", clean(b.prog, 80)).eq("data->>what", "roster"); return json({ ok: true, ph: realPh(U.phone), mine: count || 0 }); }
      const { data: lg } = await sb.from("records").select("data,apt_id,user_id").eq("col", "accessLogs").eq("data->>what", "roster").order("updated_at", { ascending: false }).limit(1000);
      const L = (lg || []).filter((x: any) => isAdmin || mine.st.has(String(x.apt_id || "")) || x.user_id === u.id).map((x: any) => x.data || {})
        .sort((x: any, y: any) => String(y.at).localeCompare(String(x.at))).slice(0, 400)
        .map((d: any) => ({ at: d.at, name: clean(d.byName, 20), role: d.role, apt: clean(d.aptName, 40), prog: clean(d.prog, 60), n: d.n || 0, tel: !!d.tel, wait: !!d.wait, fmt: d.fmt || "", nth: d.nth || 1, dev: d.dev || "", acts: (d.acts || []).map((a: any) => ({ act: a.act, at: a.at })), ip: isAdmin ? (d.ip || "") : "" }));
      return json({ ok: true, logs: L, scope: isAdmin ? "all" : mine.st.size ? "apt" : "me" });
    }

    // 누구 입장으로 볼지(총괄관리자는 특정 강사 화면으로 미리 볼 수 있어요)
    let V = U, vid = u.id, asMode = false;
    if (isAdmin && b.as) { const t = all.find((x) => x.id === clean(b.as, 60)); if (t) { V = t.data; vid = t.id; asMode = true; } }
    const vAdmin = isAdmin && !asMode;
    const vs = asMode ? roleSets(V) : mine;
    if (!vAdmin && !vs.tr.size && !vs.st.size) return json({ error: "강사로 승인된 계정만 볼 수 있어요", code: "notrainer" }, 403);
    // ── 질문함: 수강생이 강사에게 한 질문 + 강사가 운영사에 보낸 질문
    if (b.op === "trQs") {
      const { data: cs0 } = await sb.from("records").select("id,apt_id,user_id,data").eq("col", "complaints").in("data->>kind", ["coach", "trainer"]);
      // 관리자가 이 강사에게 확인을 부탁한 문의(커뮤니티 관리자 문의 등)도 함께 보여요
      const { data: cs1 } = vAdmin ? { data: [] } : await sb.from("records").select("id,apt_id,user_id,data").eq("col", "complaints").contains("data", { fwdTo: [vid] });
      const cs = [...(cs0 || []), ...((cs1 || []) as any[]).filter((r: any) => !["coach", "trainer"].includes(r.data?.kind))];
      const { data: aps2 } = await sb.from("records").select("id,data").eq("col", "apartments");
      const an2 = new Map((aps2 || []).map((a: any) => [a.id, a.data?.name || ""]));
      const nameOf = (id: string) => { const x = all.find((y) => y.id === id); return x ? clean(x.data?.name, 20) : ""; };
      // 입주민 문의에는 그 단지에서의 신청 이력(무엇을, 언제, 지금 상태)을 함께 보여요
      const hApts = [...new Set(((cs || []) as any[]).filter((r: any) => r.data?.kind !== "trainer").map((r: any) => String(r.apt_id || r.data?.aptId || "")).filter(Boolean))];
      const { data: hA } = hApts.length ? await sb.from("records").select("id,data").eq("col", "liteApps").in("data->>aptId", hApts) : { data: [] };
      const { data: hP } = hApts.length ? await sb.from("records").select("id,data").eq("col", "liteProgs").in("data->>aptId", hApts) : { data: [] };
      const hPm = new Map(((hP || []) as any[]).map((x: any) => [x.id, x.data || {}]));
      const histOf = (ap: string, ph: string) => !ph ? [] : ((hA || []) as any[]).map((x: any) => x.data || {}).filter((a: any) => String(a.aptId) === ap && digits(a.phone) === ph)
        .sort((a: any, b: any) => (a.status === "cancelled" ? 1 : 0) - (b.status === "cancelled" ? 1 : 0) || String(b.appliedAt || b.createdAt || "").localeCompare(String(a.appliedAt || a.createdAt || ""))).slice(0, 12)
        .map((a: any) => { const P = hPm.get(String(a.progId)) || {}; return { name: clean(P.name || a.progName, 60), sch: clean(P.schedule, 40), price: Number(P.price) || 0,
          st: a.status === "waiting" ? "대기" + (a.waitingOrder ? " " + a.waitingOrder + "번" : "") : a.status === "cancelled" ? "취소" : a.status === "moving" ? "옮기는 중" : "신청",
          at: a.appliedAt || a.createdAt || "", from: clean(a.movedFromName, 50), movedAt: a.movedAt || "", cancelAt: a.cancelledAt || "", cancelBy: a.cancelledBy === "self" ? "본인" : a.cancelledBy ? "운영사" : "" }; });
      const pack = (r: any) => {
        const D = r.data || {}, ap = String(r.apt_id || D.aptId || ""), w = all.find((y) => y.id === r.user_id)?.data || {};
        const m2 = w.aptId === ap ? w : (w.memberships || []).find((m: any) => m.aptId === ap) || {};
        return { id: r.id, kind: D.kind, apt: an2.get(ap) || "", aptId: ap, category: D.category || "", title: D.title || "", body: D.body || "", prog: D.progName || "", offDate: D.offDate || "",
          status: D.status || "접수", at: D.createdAt || "", who: clean(w.name, 20), dh: m2.dong ? `${clean(m2.dong, 10)}동 ${clean(m2.ho, 10)}호` : "", teacher: D.trainerName || (D.toTrainer || []).map(nameOf).filter(Boolean).join(", "),
          trDone: !!(D.trDone && D.trDone[vid]), fwd: (D.fwdTo || []).includes(vid) ? { by: clean((D.fwdLog || []).slice(-1)[0]?.name, 20), at: D.fwdAt || "" } : null, offSent: D.offSent || null, apps: D.kind === "trainer" ? [] : histOf(ap, digits(w.phone)), thread: threadOf(D).map((m: any) => ({ by: m.by, name: clean(m.name, 20), text: String(m.text || "").slice(0, 1000), at: m.at || "" })) };
      };
      const L = (cs || []) as any[];
      const recv = L.filter((r) => (r.data?.kind === "coach" && (vAdmin || vs.st.has(String(r.apt_id)) || (r.data?.toTrainer || []).includes(vid))) || (r.data?.kind !== "trainer" && (r.data?.fwdTo || []).includes(vid))).map(pack);
      const sent = L.filter((r) => r.data?.kind === "trainer" && (asMode ? r.user_id === vid : (r.user_id === u.id || vAdmin || vs.st.has(String(r.apt_id))))).map(pack);
      const by = (x: any, y: any) => String(y.thread.length ? y.thread[y.thread.length - 1].at : y.at).localeCompare(String(x.thread.length ? x.thread[x.thread.length - 1].at : x.at));
      return json({ recv: recv.sort(by).slice(0, 200), sent: sent.sort(by).slice(0, 200), canReply: !asMode, me: clean(U.name, 20), myPhone: vAdmin ? "" : telFmt(digits(V.phone)), telOpen: !!V.telOpen });
    }
    // 강사가 수강생 질문에 답하기 (관리자가 답하면 "운영사 답변"으로 나가요)
    if (b.op === "trReply") {
      if (asMode || b.as) return json({ error: "미리보기 화면에서는 답할 수 없어요" }, 400);
      const { data: cr } = await sb.from("records").select("id,apt_id,user_id,data").eq("col", "complaints").eq("id", clean(b.id, 80)).maybeSingle();
      if (!cr) return json({ error: "질문을 찾지 못했어요" }, 404);
      const D = cr.data || {}, ap = String(cr.apt_id || D.aptId || "");
      const asT = (D.kind === "coach" && (D.toTrainer || []).includes(u.id)) || (D.fwdTo || []).includes(u.id);
      const asOp = !asT && canManage(ap);
      if (!asT && !asOp) return json({ error: "이 질문에 답할 수 있는 분이 아니에요" }, 403);
      const text = String(b.text ?? "").replace(/[<>]/g, "").trim().slice(0, 1000); if (!text) return json({ error: "답할 내용을 적어 주세요" }, 400);
      const now = new Date().toISOString(), th = threadOf(D);
      th.push({ by: asT ? "trainer" : "op", name: clean(U.name, 20), uid: u.id, text, at: now });
      const nd: any = { ...D, thread: th.slice(-60), status: "완료", doneAt: now, doneBy: clean(U.name, 20) + (asT ? " 강사" : ""), doneById: u.id };
      if (asT) nd.lastTrainerAt = now; else { nd.reply = text; nd.repliedAt = now; nd.repliedBy = u.id; nd.repliedByName = clean(U.name, 20); }
      const { error } = await sb.from("records").update({ data: nd }).eq("col", "complaints").eq("id", cr.id);
      if (error) return json({ error: "보내지 못했어요. 잠시 뒤 다시 해 주세요" }, 500);
      await addNotis([cr.user_id], `문의 '${clean(D.title, 50)}'에 ${asT ? "강사님 " : ""}답변이 달렸어요`, D.kind === "trainer" ? "/class#q" : "ask");
      if (asOp && D.kind === "coach") await addNotis(D.toTrainer || [], `운영사가 대신 답했어요: ${clean(D.title, 50)}`, "/class#q");
      if (asT && D.kind !== "coach" && (D.fwdTo || []).includes(u.id)) await notifyOps(ap, `강사님이 답했어요(확인 요청한 문의): ${clean(D.title || D.body, 50)}`);
      return json({ ok: true, by: asT ? "trainer" : "op" });
    }
    // 강사: 운영사가 대신 답한 질문을 읽고 "확인했어요(완료)" 표시
    // ───── 먼저 처리할 일: 강사에게 온 답 안 한 질문, 그리고 "내 일이 아니에요" 넘기기 ─────
    const isOpOf = (x: any, ap: string) => x.data?.role === "admin" || roleSets(x.data || {}).st.has(ap);
    const RLN = (x: any, ap: string) => x.data?.role === "admin" ? "총괄관리자" : roleSets(x.data || {}).st.has(ap) ? "단지 관리자" : "강사";
    const peopleFor = (ap: string, withTr: boolean) => {
      const seen = new Set<string>();
      return all.filter((x) => x.id !== u.id && x.data?.status !== "blocked" && (isOpOf(x, ap) || (withTr && isTrainerOf(x, ap))))
        .map((x) => ({ id: x.id, name: clean(x.data?.name, 20), role: RLN(x, ap), aff: clean(x.data?.affiliation, 30), ph: digits(x.data?.phone) }))
        .filter((p) => { const k = p.name + "|" + (p.ph || p.id); if (!p.name || seen.has(k)) return false; seen.add(k); return true; })
        .map(({ ph, ...p }) => p)
        .sort((a, b) => ["단지 관리자", "강사", "총괄관리자"].indexOf(a.role) - ["단지 관리자", "강사", "총괄관리자"].indexOf(b.role) || a.name.localeCompare(b.name, "ko"));
    };
    if (b.op === "myTodo") {
      if (asMode || b.as || !mine.tr.size) return json({ ok: true, qs: [] });
      const { data: c0 } = await sb.from("records").select("id,apt_id,user_id,data").eq("col", "complaints").eq("data->>kind", "coach");
      const { data: c1 } = await sb.from("records").select("id,apt_id,user_id,data").eq("col", "complaints").contains("data", { fwdTo: [u.id] });
      const { data: aps3 } = await sb.from("records").select("id,data").eq("col", "apartments");
      const an3 = new Map((aps3 || []).map((a: any) => [a.id, clean(a.data?.name, 40)]));
      const old = new Date(Date.now() - 90 * 864e5).toISOString(), seen = new Set<string>(), qs: any[] = [];
      for (const r of [...(c0 || []), ...(c1 || [])] as any[]) {
        if (seen.has(r.id)) continue; seen.add(r.id);
        const D = r.data || {}, ap = String(r.apt_id || D.aptId || "");
        const toMe = (D.kind === "coach" && (D.toTrainer || []).includes(u.id)) || (D.fwdTo || []).includes(u.id);
        if (!toMe || (D.trDone || {})[u.id] || (D.passOn || {})[u.id] || String(D.createdAt || "") < old) continue;
        const lu = String(D.lastUserAt || D.createdAt || "");
        if ((Array.isArray(D.upLog) ? D.upLog : []).some((l: any) => l.by === u.id && String(l.at || "") >= lu)) continue;
        const T = threadOf(D), lb = T.length ? T[T.length - 1].by : (D.reply ? "op" : "user");
        if (lb !== "user") continue;
        if (D.status === "완료" && !(String(D.lastUserAt || "") > String(D.doneAt || ""))) continue;
        const w = all.find((y) => y.id === r.user_id)?.data || {};
        qs.push({ id: r.id, aptId: ap, apt: an3.get(ap) || "", who: clean(w.name, 20), prog: clean(D.progName, 60), title: clean(D.title || D.body, 80), at: D.lastUserAt || D.createdAt || "", fwd: (D.fwdTo || []).includes(u.id) && !(D.kind === "coach" && (D.toTrainer || []).includes(u.id)) });
      }
      qs.sort((x, y) => String(x.at).localeCompare(String(y.at)));
      return json({ ok: true, qs: qs.slice(0, 50) });
    }
    if (b.op === "todoPeople") {
      const ap = clean(b.apt, 60);
      if (ap ? !(isAdmin || mine.st.has(ap) || mine.tr.has(ap)) : !(isAdmin || mine.st.size)) return json({ error: "이 단지 담당자만 볼 수 있어요" }, 403);
      return json({ ok: true, people: peopleFor(ap, !!b.tr) });
    }
    if (b.op === "todoPass") {
      if (asMode || b.as) return json({ error: "미리보기 화면에서는 할 수 없어요" }, 400);
      const want = (Array.isArray(b.to) ? b.to : []).map((x: unknown) => clean(x, 60)).filter(Boolean).slice(0, 10);
      const note = clean(b.note, 100), now = new Date().toISOString(), myName = clean(U.name, 20);
      if (!want.length) return json({ error: "넘겨받을 사람을 골라 주세요" }, 400);
      // 문의(질문) 넘기기: 강사는 질문함으로, 관리자는 관리자 답장 창으로 가요
      const passQ = async (cid: string, myNid = "") => {
        const { data: cr } = await sb.from("records").select("id,apt_id,data").eq("col", "complaints").eq("id", clean(cid, 80)).maybeSingle();
        if (!cr) return { error: "문의를 찾지 못했어요", st: 404 };
        const D = cr.data || {}, ap = String(cr.apt_id || D.aptId || "");
        const mineQ = (D.kind === "coach" && (D.toTrainer || []).includes(u.id)) || (D.fwdTo || []).includes(u.id) || canManage(ap);
        if (!mineQ) return { error: "내게 온 문의만 넘길 수 있어요", st: 403 };
        const T = all.filter((x) => want.includes(x.id) && x.id !== u.id && x.data?.status !== "blocked" && (isOpOf(x, ap) || isTrainerOf(x, ap)));
        if (!T.length) return { error: "넘겨받을 사람을 골라 주세요", st: 400 };
        const trIds = T.filter((x) => !isOpOf(x, ap)).map((x) => x.id), opIds = T.filter((x) => isOpOf(x, ap)).map((x) => x.id);
        const nd = { ...D, fwdTo: [...new Set([...(Array.isArray(D.fwdTo) ? D.fwdTo : []), ...trIds])], fwdLog: [...(Array.isArray(D.fwdLog) ? D.fwdLog : []), { to: T.map((x) => x.id), by: u.id, name: myName, at: now, note, pass: true }].slice(-20), fwdAt: now, passOn: { ...(D.passOn || {}), [u.id]: { at: now, to: T.map((x) => x.id) } } };
        const { error } = await sb.from("records").update({ data: nd }).eq("col", "complaints").eq("id", cr.id);
        if (error) return { error: "저장하지 못했어요. 잠시 뒤 다시 해 주세요", st: 500 };
        const tt = clean(D.title || D.body, 50);
        if (trIds.length) await addNotis(trIds, `${myName}님이 넘긴 문의예요. 답해 주세요: ${tt}${note ? ` (메모: ${note})` : ""}`, `/class?q=${cr.id}#q`);
        if (opIds.length) {
          const rows = opIds.map((id) => { const nid = crypto.randomUUID(); return { col: "notifications", id: nid, apt_id: null, user_id: id, extra: u.id, data: { id: nid, userId: id, from: D.userId || cr.id, cid: cr.id, text: clean(`넘겨받은 문의(${myName}): ${tt}${note ? ` · 메모: ${note}` : ""}`, 200), link: "admin/complaints", passBy: myName, read: false, createdAt: now } }; });
          await sb.from("records").insert(rows);
        }
        return { ok: true, to: T.map((x) => ({ name: clean(x.data?.name, 20), role: RLN(x, ap) })) };
      };
      if (b.kind === "q") {
        const r: any = await passQ(String(b.id));
        if (r.error) return json({ error: r.error }, r.st);
        return json(r);
      }
      if (b.kind === "n") {
        if (!isAdmin && !mine.st.size) return json({ error: "관리자만 넘길 수 있어요" }, 403);
        const { data: nr } = await sb.from("records").select("id,data").eq("col", "notifications").eq("id", clean(b.nid, 80)).eq("user_id", u.id).maybeSingle();
        if (!nr) return json({ error: "알림을 찾지 못했어요. 새로고침해 주세요" }, 404);
        const N = nr.data || {};
        let res: any;
        if (N.cid) res = await passQ(String(N.cid));
        else {
          const ap = clean(b.apt, 60);
          if (ap && !canManage(ap)) return json({ error: "이 단지 담당자만 넘길 수 있어요" }, 403);
          const T = all.filter((x) => want.includes(x.id) && x.id !== u.id && x.data?.status !== "blocked" && isOpOf(x, ap));
          if (!T.length) return json({ error: "넘겨받을 사람을 골라 주세요" }, 400);
          const rows = T.map((x) => { const nid = crypto.randomUUID(); const { passed, opened, ...rest } = N; void passed; void opened; return { col: "notifications", id: nid, apt_id: null, user_id: x.id, extra: u.id, data: { ...rest, id: nid, userId: x.id, text: clean(`${N.text || ""} (← ${myName}님이 넘김${note ? ` · 메모: ${note}` : ""})`, 240), passBy: myName, read: false, createdAt: now } }; });
          const { error } = await sb.from("records").insert(rows);
          if (error) return json({ error: "넘기지 못했어요. 잠시 뒤 다시 해 주세요" }, 500);
          res = { ok: true, to: T.map((x) => ({ name: clean(x.data?.name, 20), role: RLN(x, ap) })) };
        }
        if (res.error) return json({ error: res.error }, res.st);
        await sb.from("records").update({ data: { ...N, read: true, opened: N.opened || now, passed: { at: now, to: (res.to || []).map((t: any) => t.name) } } }).eq("col", "notifications").eq("id", nr.id);
        return json(res);
      }
      return json({ error: "잘못된 요청이에요" }, 400);
    }

    if (b.op === "trDone") {
      if (asMode || b.as) return json({ error: "미리보기 화면에서는 할 수 없어요" }, 400);
      const { data: cr } = await sb.from("records").select("id,apt_id,data").eq("col", "complaints").eq("id", clean(b.id, 80)).maybeSingle();
      if (!cr) return json({ error: "질문을 찾지 못했어요" }, 404);
      const D = cr.data || {};
      if (!((D.kind === "coach" && (D.toTrainer || []).includes(u.id)) || (D.fwdTo || []).includes(u.id))) return json({ error: "내게 온 질문만 표시할 수 있어요" }, 403);
      const now = new Date().toISOString();
      const nd: any = { ...D, trDone: { ...(D.trDone || {}), [u.id]: now }, status: "완료", doneAt: now, doneBy: clean(U.name, 20) + " 강사", doneById: u.id };
      const { error } = await sb.from("records").update({ data: nd }).eq("col", "complaints").eq("id", cr.id);
      if (error) return json({ error: "저장하지 못했어요" }, 500);
      return json({ ok: true });
    }
    // 강사 → 운영사 문의 (휴강·대강, 시간·장소, 수강생, 급여·정산, 앱 사용)
    if (b.op === "trAsk") {
      if (asMode || b.as) return json({ error: "미리보기 화면에서는 보낼 수 없어요" }, 400);
      const CATS = ["휴강·대강", "시간·장소 변경", "수강생 관련", "급여·정산", "앱 사용", "기타"];
      const cat = CATS.includes(String(b.category)) ? String(b.category) : "기타";
      const body = String(b.body ?? "").replace(/[<>]/g, "").trim().slice(0, 1500); if (body.length < 2) return json({ error: "내용을 적어 주세요" }, 400);
      let P: any = {}, ap = "", pid = clean(b.prog, 80);
      if (pid) { const { data: pr } = await sb.from("records").select("id,apt_id,data").eq("col", "liteProgs").eq("id", pid).maybeSingle(); if (!pr) return json({ error: "수업을 찾지 못했어요" }, 404); P = pr.data || {}; ap = String(pr.apt_id || P.aptId || ""); if (!canProg(P, ap)) return json({ error: "내가 맡은 수업만 고를 수 있어요" }, 403); }
      else { ap = [...mine.tr, ...mine.st][0] || String(U.aptId || ""); }
      if (!ap) return json({ error: "수업을 골라 주세요" }, 400);
      const off = /^\d{4}-\d{2}-\d{2}$/.test(String(b.offDate || "")) ? String(b.offDate) : "";
      if (cat === "휴강·대강" && !off) return json({ error: "쉬는 날짜를 골라 주세요" }, 400);
      const pn = clean(P.name, 40), md = off ? `${Number(off.slice(5, 7))}월 ${Number(off.slice(8, 10))}일` : "";
      const title = `${pn ? "[" + pn + "] " : ""}${cat}${md ? " " + md : ""}`;
      const id = "cp" + crypto.randomUUID().replace(/-/g, "").slice(0, 10), now = new Date().toISOString();
      const rec = { id, kind: "trainer", category: cat, aptId: ap, userId: u.id, title, body, status: "접수", reply: "", createdAt: now, lastUserAt: now, progId: pid, progName: pn, offDate: off };
      const { error } = await sb.from("records").insert({ col: "complaints", id, apt_id: ap, user_id: u.id, data: rec });
      if (error) return json({ error: "보내지 못했어요. 잠시 뒤 다시 해 주세요" }, 500);
      await notifyOps(ap, `새 강사 문의: ${title} (${clean(U.name, 20)} 강사)`);
      return json({ ok: true, id });
    }
    // 휴강·대강 확인 뒤 수강생에게 알림 (관리자가 눌러야만 나가요)
    if (b.op === "offNotice") {
      const { data: cr } = await sb.from("records").select("id,apt_id,data").eq("col", "complaints").eq("id", clean(b.id, 80)).maybeSingle();
      if (!cr) return json({ error: "문의를 찾지 못했어요" }, 404);
      const D = cr.data || {}, ap = String(cr.apt_id || D.aptId || "");
      if (!canManage(ap) || asMode) return json({ error: "관리자만 보낼 수 있어요" }, 403);
      if (!D.progId) return json({ error: "수업이 정해지지 않은 문의예요" }, 400);
      const text = String(b.text ?? "").replace(/[<>]/g, "").trim().slice(0, 140); if (text.length < 4) return json({ error: "보낼 내용을 적어 주세요" }, 400);
      const { data: as2 } = await sb.from("records").select("data").eq("col", "liteApps").eq("extra", D.progId);
      const live = (as2 || []).map((r: any) => r.data || {}).filter((a: any) => ["applied", "confirmed", "paid", ""].includes(String(a.status || "")));
      const to: string[] = [], miss: string[] = [];
      live.forEach((a: any) => { const ph = digits(a.phone); const w = ph.length >= 10 ? all.find((x) => digits(x.data?.phone) === ph) : null; if (w) to.push(w.id); else miss.push(clean(a.name, 20)); });
      if (b.dry) return json({ n: new Set(to).size, miss });
      await addNotis(to, `수업 안내: ${text}`, "home");
      const sent = { at: new Date().toISOString(), n: new Set(to).size, miss: miss.length, by: clean(U.name, 20), text };
      await sb.from("records").update({ data: { ...D, offSent: sent } }).eq("col", "complaints").eq("id", cr.id);
      return json({ ok: true, ...sent, missNames: miss });
    }

    const nz = (v: unknown) => String(v || "").replace(/\s|강사|선생님?|트레이너|코치/g, "").toLowerCase();
    const keys = [nz(V.name), nz(V.affiliation), ...(V.memberships || []).map((m: any) => nz(m.affiliation))].filter((k) => k.length >= 2);
    const myApts = [...new Set([...vs.tr, ...vs.st])];
    let q = sb.from("records").select("id,apt_id,data").eq("col", "liteProgs");
    if (!vAdmin) q = q.in("apt_id", myApts.length ? myApts : ["-"]);
    const { data: ps0 } = await q;
    // 신청자 한 명씩 배정받은 것
    const { data: mineApps } = vAdmin ? { data: [] as any[] } : await sb.from("records").select("data").eq("col", "liteApps").eq("data->>trainerId", vid);
    const partial = new Set((mineApps || []).map((x: any) => x.data?.progId));
    const full = new Set<string>();
    const progs = (ps0 || []).filter((r: any) => {
      const p = r.data || {}, ap = String(r.apt_id || p.aptId || "");
      if (vAdmin || vs.st.has(ap)) { if (!p.hidden && p.status !== "closed") { full.add(r.id); return true; } return false; }
      if (vs.tr.has(ap)) {
        const hit = tidsOfP(p).length ? tidsOfP(p).includes(vid) : (!!nz(p.instructor) && keys.some((k) => nz(p.instructor).includes(k) || k.includes(nz(p.instructor))));
        if (hit) { full.add(r.id); return true; }
      }
      return partial.has(r.id);
    });
    const manageMode = !asMode && (isAdmin || mine.st.size > 0);
    const role = vAdmin ? "admin" : vs.st.size ? "staff" : "trainer";
    if (!progs.length) return json({ name: clean(V.name, 20), role, as: asMode ? vid : "", progs: [], trainers: [], telOpen: !!V.telOpen });
    const ids = progs.map((r: any) => r.id);
    let apps0: any[] = [];
    for (let i = 0; i < ids.length; i += 100) { const { data: as } = await sb.from("records").select("id,data").eq("col", "liteApps").in("extra", ids.slice(i, i + 100)); apps0 = apps0.concat(as || []); }
    // 수업 출석: 이번 달 횟수, 최근 날짜, 오늘 출석했는지
    const month = kday().slice(0, 7), todayK = kday().slice(0, 10);
    const att = new Map<string, { n: number; last: string; today: boolean; tot: number; ds: string[] }>();
    for (let i = 0; i < ids.length; i += 100) {
      const { data: at } = await sb.from("records").select("extra,data").eq("col", "attendance").eq("data->>kind", "class").in("data->>progId", ids.slice(i, i + 100));
      (at || []).forEach((r: any) => { const d = String(r.data?.date || ""); const o = att.get(r.extra) || { n: 0, last: "", today: false, tot: 0, ds: [] as string[] }; if (!/^\d{4}-\d{2}-\d{2}$/.test(d) || o.ds.includes(d)) return; o.tot++; o.ds.push(d); if (d.slice(0, 7) === month) o.n++; if (d > o.last) o.last = d; if (d === todayK) o.today = true; att.set(r.extra, o); });
    }
    att.forEach((o) => { o.ds.sort(); if (o.ds.length > 40) o.ds = o.ds.slice(-40); });
    const { data: aps } = await sb.from("records").select("id,data").eq("col", "apartments");
    const an = new Map((aps || []).map((a: any) => [a.id, a.data?.name || ""]));
    const rank = (s: string) => ["confirmed", "paid", "applied"].includes(s) ? 0 : s === "waiting" ? 1 : 2;
    const tName = new Map(all.map((x) => [x.id, clean(x.data?.name, 20)]));
    const progApts = new Set(progs.map((r: any) => String(r.apt_id || r.data?.aptId || "")));
    const trainers = manageMode ? all.filter((x) => [...progApts].some((ap) => isTrainerOf(x, ap) && canManage(ap)))
      .map((x) => ({ id: x.id, name: clean(x.data.name, 20), aff: clean(x.data.affiliation, 30), apts: [...progApts].filter((ap) => isTrainerOf(x, ap)) }))
      .sort((x, y) => x.name.localeCompare(y.name, "ko")) : [];
    return json({
      name: clean(V.name, 20), role, as: asMode ? vid : "", manage: manageMode, telOpen: !!V.telOpen,
      progs: progs.map((r: any) => {
        const p = r.data || {}, ap = String(r.apt_id || p.aptId || "");
        const apps = apps0.filter((x: any) => x.data?.progId === r.id && (full.has(r.id) || x.data?.trainerId === vid))
          .map((x: any) => ({ ...x.data, _id: x.id }))
          .sort((x: any, y: any) => rank(x.status) - rank(y.status) || (Number(x.waitingOrder) || 0) - (Number(y.waitingOrder) || 0) || String(x.createdAt).localeCompare(String(y.createdAt)))
          .map((x: any) => ({ id: x._id, name: clean(x.name, 20), phone: vAdmin ? telFmt(digits(x.phone)) : maskTel(x.phone), pk: pkey(x.phone), att: att.get(x._id) || { n: 0, last: "", today: false, tot: 0, ds: [] }, dong: clean(x.dong, 10), ho: clean(x.ho, 10), status: x.status || "", wait: x.waitingOrder ?? null, memo: clean(x.memo, 80), at: x.createdAt || "", tid: manageMode ? (x.trainerId || "") : "", tname: manageMode && x.trainerId ? tName.get(x.trainerId) || "" : "" }));
        return { id: r.id, aptId: ap, group: String(p.group || "").trim(), name: p.name || "", apt: an.get(ap) || "", schedule: p.schedule || "", instructor: p.instructor || "", tid: manageMode ? (p.trainerId || "") : "", max: Number(p.max) || 0, hidden: !!p.hidden, end: p.applyEnd || "", part: !full.has(r.id), manage: manageMode && canManage(ap), apps };
      }).sort((a: any, b2: any) => Number(a.hidden) - Number(b2.hidden) || a.apt.localeCompare(b2.apt, "ko") || a.name.localeCompare(b2.name, "ko")),
      trainers,
      admin: vAdmin,
    });
  }

  // 방금 들어간 신청에 메모 남기기(누가 대신 신청했는지, 가입 확인 중인 회원인지)
  const mark = async (prog: string, phone: string, memo: string) => {
    const { data: rows } = await sb.from("records").select("id,data").eq("col", "liteApps").eq("extra", prog).eq("data->>phone", phone);
    const last = (rows || []).sort((x: any, y: any) => String(y.data.createdAt).localeCompare(String(x.data.createdAt)))[0];
    if (last) await sb.from("records").update({ data: { ...last.data, memo: [last.data.memo, memo].filter(Boolean).join(" · ") } }).eq("col", "liteApps").eq("id", last.id);
  };

  // 관리자가 카카오·네이버가 없는 입주민을 대신 신청
  if (b.op === "proxyApply") {
    if (!isAdmin) return json({ error: "관리자만 대신 신청할 수 있어요" }, 403);
    const pName = clean(b.name, 20), pPhone = telFmt(digits(b.phone)), pDong = clean(b.dong, 10), pHo = clean(b.ho, 10), prog = clean(b.prog, 80);
    if (pName.length < 2 || digits(pPhone).length < 10) return json({ error: "이름과 휴대폰 번호를 확인해 주세요" }, 400);
    if (!b.agree) return json({ error: "신청하는 분께 개인정보 수집·이용 동의를 받았는지 확인해 주세요" }, 400);
    const { data: pr } = await sb.from("records").select("data").eq("col", "liteProgs").eq("id", prog).maybeSingle();
    const { data, error } = await sb.rpc("lite_apply", { p_apt: apt, p_prog: prog, p_name: pName, p_phone: pPhone, p_dong: pDong, p_ho: pHo, p_code: String(pr?.data?.code || "") });
    if (error) return json({ error: "신청을 저장하지 못했어요. 잠시 뒤 다시 해 주세요" }, 500);
    if (data?.error) return json({ error: data.error }, 400);
    await mark(prog, pPhone, `관리자 대신 신청(${prof.name || "관리자"})`);
    return json(data);
  }
  if (!member) return json({ error: "이 단지 회원이 아니에요. 아파트홈에서 이 단지를 추가 가입해 주세요", code: "notmember", me }, 403);
  if (missing.length) return json({ error: `${missing.join(", ")}을(를) 먼저 등록해 주세요`, code: "profile", me }, 403);

  // 가입 확인 중인 회원도 신청은 받아 두고, 운영사가 확인한 뒤 확정해요
  const pendingMember = !isAdmin && prof.status === "pending";

  // 입주민: 내 문의에 이어서 보내기 (대화처럼 쌓이고, 받는 운영자에게 알림)
  if (b.op === "askMore") {
    const { data: cr } = await sb.from("records").select("id,apt_id,user_id,data").eq("col", "complaints").eq("id", clean(b.id, 80)).maybeSingle();
    if (!cr || cr.user_id !== u.id) return json({ error: "내 문의만 이어서 보낼 수 있어요" }, 403);
    const text = clean(b.text, 500); if (!text) return json({ error: "보낼 내용을 적어 주세요" }, 400);
    const D = cr.data || {}, now = new Date().toISOString();
    const th = Array.isArray(D.thread) && D.thread.length ? D.thread.slice() : (D.reply ? [{ by: "op", name: D.repliedByName || "", text: D.reply, at: D.repliedAt || D.createdAt }] : []);
    th.push({ by: "user", name: clean(U.name, 20), text, at: now });
    const { error } = await sb.from("records").update({ data: { ...D, thread: th.slice(-60), status: "접수", lastUserAt: now } }).eq("col", "complaints").eq("id", cr.id);
    if (error) return json({ error: "보내지 못했어요. 잠시 뒤 다시 해 주세요" }, 500);
    const apx = String(cr.apt_id || D.aptId || "");
    if (D.kind === "coach") {
      const tt = (D.toTrainer || []) as string[];
      if (tt.length) { await addNotis(tt, `강사님께 새 질문: ${clean(D.title, 50)} (이어서 보냄)`, "/class#q"); await notifyOps(apx, `강사님께 온 질문(확인용): ${clean(D.title, 60)}`); }
      else await notifyOps(apx, `새 커뮤니티 문의: ${clean(D.title, 60)} (이어서 보냄)`);
    } else await notifyOps(apx, `${KIND_T[D.kind] || "새 커뮤니티 문의"}: ${clean(D.title, 60)} (이어서 보냄)`);
    return json({ ok: true });
  }

  // 신청 카드에서 바로 문의 (커뮤니티 관리자 문의로 들어가요)
  if (b.op === "ask") {
    const CATS = ["반 변경·취소", "프로그램 신청", "수업·예약", "이용권·입금", "강사", "기타"];
    const cat = CATS.includes(String(b.category)) ? String(b.category) : "기타";
    const body = String(b.body ?? "").replace(/[<>]/g, "").trim().slice(0, 1500); if (body.length < 2) return json({ error: "문의할 내용을 적어 주세요" }, 400);
    // 반 변경·취소 문의: 신청한 수업이 모두 취소·변경 마감이 지났으면 받지 않아요
    if (cat === "반 변경·취소") {
      const { data: myA } = await sb.from("records").select("data").eq("col", "liteApps").eq("apt_id", apt).eq("data->>phone", prof.phone);
      const liveA = (myA || []).map((r: any) => r.data || {}).filter((x: any) => ["applied", "confirmed", "paid", "waiting", ""].includes(String(x.status || "")));
      if (liveA.length) {
        const pids = [...new Set(liveA.map((x: any) => String(x.progId || "")))];
        const { data: pp } = await sb.from("records").select("data").eq("col", "liteProgs").in("id", pids);
        const PP = (pp || []).map((r: any) => r.data || {});
        if (PP.length && PP.every((q: any) => lateOf(q))) return json({ error: `신청하신 수업의 취소·변경 마감(${md16(cutOf(PP[0]))})이 지나서 취소·변경을 받을 수 없어요`, code: "late" }, 400);
      }
    }
    // 버튼으로 고른 문의: 무엇을 원하는지(intent)와 어느 신청인지 같이 저장해서 관리자가 버튼으로 처리해요
    const INT = ["cancel", "move", "when", "pay", "wait", "coach", "etc"];
    const intent = INT.includes(String(b.intent || "")) ? String(b.intent) : "";
    let aRef: any = null;
    if (b.app) {
      const { data: ar0 } = await sb.from("records").select("id,data").eq("col", "liteApps").eq("id", clean(b.app, 80)).maybeSingle();
      const A0 = ar0?.data || {};
      if (ar0 && digits(A0.phone) === digits(prof.phone)) {
        const { data: fp0 } = await sb.from("records").select("data").eq("col", "liteProgs").eq("id", String(A0.progId || "")).maybeSingle();
        if ((intent === "cancel" || intent === "move") && lateOf(fp0?.data)) return json({ error: `취소·변경 마감(${md16(cutOf(fp0?.data))})이 지나서 취소·변경 신청을 받을 수 없어요`, code: "late" }, 400);
        aRef = { appId: ar0.id, progId: String(A0.progId || ""), progName: clean(fp0?.data?.name || "", 50), appStatus: String(A0.status || ""), waitingOrder: A0.waitingOrder ?? null };
      }
    }
    const since = new Date(Date.now() - 3600e3).toISOString();
    const { count } = await sb.from("records").select("id", { count: "exact", head: true }).eq("col", "complaints").eq("user_id", u.id).gte("data->>createdAt", since);
    if ((count || 0) >= 6) return json({ error: "문의를 너무 많이 보냈어요. 잠시 뒤 다시 보내 주세요" }, 429);
    const snip = body.replace(/\s+/g, " ").slice(0, 28);
    const title = `${snip}${body.length > 28 ? "…" : ""}`;
    const id = "cp" + crypto.randomUUID().replace(/-/g, "").slice(0, 10), now = new Date().toISOString();
    const rec = { id, kind: "community", category: cat, aptId: apt, userId: u.id, title, body, status: "접수", reply: "", createdAt: now, lastUserAt: now, from: "card", ...(intent ? { intent } : {}), ...(aRef || {}) };
    const { error } = await sb.from("records").insert({ col: "complaints", id, apt_id: apt, user_id: u.id, data: rec });
    if (error) return json({ error: "보내지 못했어요. 잠시 뒤 다시 보내 주세요" }, 500);
    await notifyOps(apt, `새 커뮤니티 문의: [${cat}] ${title}`);
    return json({ ok: true, id });
  }

  if (b.op === "moveReq") {
    const { data: ar } = await sb.from("records").select("id,apt_id,data").eq("col", "liteApps").eq("id", clean(b.app, 80)).maybeSingle();
    const { data: tp } = await sb.from("records").select("id,apt_id,data").eq("col", "liteProgs").eq("id", clean(b.to, 80)).maybeSingle();
    if (!ar || !tp) return json({ error: "신청 내역을 찾지 못했어요" }, 404);
    const A = ar.data || {}, nk2 = (v: unknown) => String(v || "").replace(/\s/g, "").toLowerCase();
    if (digits(A.phone) !== digits(prof.phone) || nk2(A.name) !== nk2(prof.name)) return json({ error: "본인 신청만 바꿀 수 있어요" }, 403);
    if (String(tp.apt_id) !== String(ar.apt_id)) return json({ error: "같은 단지 수업으로만 바꿀 수 있어요" }, 400);
    const { data: fp } = await sb.from("records").select("data").eq("col", "liteProgs").eq("id", String(A.progId || "")).maybeSingle();
    if (fp && lateOf(fp.data)) return json({ error: `취소·변경 마감(${md16(cutOf(fp.data))})이 지나서 요청할 수 없어요`, code: "late" }, 400);
    const fromName = clean(fp?.data?.opt || fp?.data?.name, 40), toName = clean(tp.data?.opt || tp.data?.name, 40);
    const { data: old } = await sb.from("records").select("id,data").eq("col", "complaints").eq("data->move->>app", ar.id).neq("data->>status", "완료");
    if ((old || []).length) return json({ ok: true, already: true });
    const id = "cp" + crypto.randomUUID().replace(/-/g, "").slice(0, 10);
    const grp = clean(tp.data?.group || fp?.data?.group, 30);
    const rec = { id, kind: "community", category: "반 변경", aptId: String(ar.apt_id), userId: u.id,
      title: `반 변경 요청: ${grp ? grp + " " : ""}${fromName} → ${toName}`,
      body: clean(b.memo, 300) || `${prof.dong ? prof.dong + "동 " + prof.ho + "호 " : ""}${prof.name}님이 반을 바꿔 달라고 요청했어요`,
      status: "접수", reply: "", createdAt: new Date().toISOString(), move: { app: ar.id, from: String(A.progId || ""), to: tp.id, fromName, toName } };
    const { error } = await sb.from("records").insert({ col: "complaints", id, apt_id: String(ar.apt_id), user_id: u.id, data: rec });
    if (error) return json({ error: "요청을 보내지 못했어요. 잠시 뒤 다시 해 주세요" }, 500);
    await notifyOps(String(ar.apt_id), `새 커뮤니티 문의: ${rec.title}`);
    return json({ ok: true });
  }

  // 입주민 직접 취소: 마감 전에만
  if (b.op === "selfCancel" || b.op === "selfMove") {
    const { data: ar } = await sb.from("records").select("id,apt_id,data").eq("col", "liteApps").eq("id", clean(b.app, 80)).maybeSingle();
    if (!ar) return json({ error: "신청 내역을 찾지 못했어요" }, 404);
    const A = ar.data || {}, nk3 = (v: unknown) => String(v || "").replace(/\s/g, "").toLowerCase();
    if (digits(A.phone) !== digits(prof.phone) || nk3(A.name) !== nk3(prof.name)) return json({ error: "본인 신청만 바꿀 수 있어요" }, 403);
    if (!["applied", "confirmed", "paid", "waiting", ""].includes(String(A.status || ""))) return json({ error: "이미 취소된 신청이에요" }, 400);
    const { data: fp } = await sb.from("records").select("id,apt_id,data").eq("col", "liteProgs").eq("id", String(A.progId || "")).maybeSingle();
    const F = fp?.data || {};
    if (lateOf(F)) return json({ error: `취소·변경 마감(${md16(cutOf(F))})이 지나서 취소·변경 신청을 받을 수 없어요`, code: "late" }, 400);
    if (!selfOk(F)) return json({ error: "지금은 직접 취소·변경 기간이 아니에요. 문의로 요청을 남겨 주세요", code: "noself" }, 400);
    const now = new Date().toISOString(), fromN = clean(F.opt || F.name, 40);
    if (b.op === "selfCancel") {
      const wasLive = ["applied", "confirmed", "paid"].includes(String(A.status || ""));
      const { error } = await sb.from("records").update({ data: { ...A, status: "cancelled", cancelledAt: now, cancelledBy: "self", cancelFrom: A.status || "applied" } }).eq("col", "liteApps").eq("id", ar.id);
      if (error) return json({ error: "취소하지 못했어요. 잠시 뒤 다시 해 주세요" }, 500);
      const { data: wl } = await sb.from("records").select("data").eq("col", "liteApps").eq("extra", String(A.progId || ""));
      const waiters = (wl || []).map((x: any) => x.data || {}).filter((x: any) => x.status === "waiting").sort((x: any, y: any) => (Number(x.waitingOrder) || 0) - (Number(y.waitingOrder) || 0));
      await notifyOps(String(ar.apt_id), `직접 취소: ${clean(A.name, 20)}님 · ${clean(F.name, 40)}` + (wasLive && waiters.length ? ` → 자리 1개 생김. 대기 1번 ${clean(waiters[0].name, 20)}님을 신청자로 올려 주세요` : wasLive ? " → 자리 1개 생김" : " (대기 취소)"), { link: "admin/lite", prog: String(A.progId || ""), kind: "selfCancel", seat: wasLive ? 1 : 0, waitN: waiters.length, aptId: String(ar.apt_id) });
      return json({ ok: true });
    }
    // 반 바꾸기: 같은 묶음 안에서만. 바꾸면 접수 시각이 지금으로 바뀌어 순서가 뒤로 가고, 자리가 없으면 대기 번호를 받아요
    const { data: tp } = await sb.from("records").select("id,apt_id,data").eq("col", "liteProgs").eq("id", clean(b.to, 80)).maybeSingle();
    if (!tp || tp.data?.hidden) return json({ error: "바꿀 반을 찾지 못했어요" }, 404);
    const T = tp.data || {};
    if (String(tp.apt_id) !== String(ar.apt_id) || !String(F.group || "").trim() || String(T.group || "").trim() !== String(F.group || "").trim()) return json({ error: "같은 프로그램의 다른 반으로만 바꿀 수 있어요" }, 400);
    if (tp.id === String(A.progId)) return json({ error: "이미 그 반이에요" }, 400);
    if (stateOf(T) === "closed" || stateOf(T) === "soon") return json({ error: "그 반은 지금 신청을 받지 않아요" }, 400);
    const { data: tl } = await sb.from("records").select("data").eq("col", "liteApps").eq("extra", tp.id);
    const live = (tl || []).map((x: any) => x.data || {});
    const max = Number(T.max) || 0, used = live.filter((x: any) => ["applied", "confirmed", "paid"].includes(x.status)).length;
    const full = max > 0 && used >= max;
    if (full && !b.wait) { const wn = Math.max(0, ...live.filter((x: any) => x.status === "waiting").map((x: any) => Number(x.waitingOrder) || 0)) + 1; return json({ error: "자리가 없어요", full: true, waitNo: wn }, 409); }
    const wo = full ? Math.max(0, ...live.filter((x: any) => x.status === "waiting").map((x: any) => Number(x.waitingOrder) || 0)) + 1 : null;
    const st = full ? "waiting" : "applied";
    if (["applied", "confirmed", "paid"].includes(String(A.status || ""))) { const { error: e1 } = await sb.from("records").update({ data: { ...A, status: "moving" } }).eq("col", "liteApps").eq("id", ar.id); if (e1) return json({ error: "바꾸지 못했어요" }, 500); }
    const nd = { ...A, progId: tp.id, status: st, waitingOrder: wo, movedFrom: String(A.progId || ""), movedFromName: clean(F.name, 50), movedAt: now, movedBy: "self", firstCreatedAt: A.firstCreatedAt || A.createdAt, createdAt: now };
    const { error: e2 } = await sb.from("records").update({ extra: tp.id, data: nd }).eq("col", "liteApps").eq("id", ar.id);
    if (e2) { await sb.from("records").update({ data: A }).eq("col", "liteApps").eq("id", ar.id); return json({ error: "바꾸지 못했어요" }, 500); }
    const toN = clean(T.opt || T.name, 40);
    const wasLive2 = ["applied", "confirmed", "paid"].includes(String(A.status || ""));
    const { data: fw } = await sb.from("records").select("data").eq("col", "liteApps").eq("extra", String(A.progId || ""));
    const fW = (fw || []).map((x: any) => x.data || {}).filter((x: any) => x.status === "waiting").sort((x: any, y: any) => (Number(x.waitingOrder) || 0) - (Number(y.waitingOrder) || 0));
    await notifyOps(String(ar.apt_id), `직접 반 변경: ${clean(A.name, 20)}님 ${fromN} → ${toN}${st === "waiting" ? ` (대기 ${wo}번)` : ""}` + (wasLive2 && fW.length ? ` · ${fromN}에 자리 1개 생김. 대기 1번 ${clean(fW[0].name, 20)}님을 올려 주세요` : ""), { link: "admin/lite", prog: String(A.progId || ""), to: tp.id, kind: "selfMove", seat: wasLive2 ? 1 : 0, waitN: fW.length, aptId: String(ar.apt_id) });
    return json({ ok: true, status: st, waitingOrder: wo, toName: toN });
  }

  if (b.op === "apply") {
    // 총괄관리자 계정으로는 프로그램을 신청할 수 없어요 (입주민 대신 신청은 관리자 화면 "대신 신청하기"로)
    if (isAdmin) return json({ error: "총괄관리자 계정으로는 신청할 수 없어요. 입주민 대신 신청은 관리자 화면 신청자 목록의 \"대신 신청하기\"를 써 주세요", code: "admin" }, 403);
    if (!b.agree) return json({ error: "개인정보 수집·이용에 동의해 주세요" }, 400);
    const progId = clean(b.prog, 80);
    const { data: prRow } = await sb.from("records").select("data").eq("col", "liteProgs").eq("id", progId).maybeSingle();
    let sv: any = null;
    if (prRow?.data?.survey) {
      const c = checkSurvey(b.survey);
      if (!c.ok) return json({ error: c.error, code: "survey" }, 400);
      sv = c.data;
    }
    // 같은 묶음(예: 원데이 특강 나이별 반)에 같은 이름·번호로 이미 신청했으면 막아요. 이름이나 번호가 다르면 같은 세대라도 따로 신청할 수 있어요
    const grp = String(prRow?.data?.group || "").trim();
    if (grp) {
      const { data: sib } = await sb.from("records").select("id,data").eq("col", "liteProgs").eq("apt_id", apt);
      const sibs = (sib || []).filter((r: any) => r.id !== progId && String(r.data?.group || "").trim() === grp);
      if (sibs.length) {
        const nk = (v: unknown) => String(v || "").replace(/\s/g, "").toLowerCase();
        const { data: mineA } = await sb.from("records").select("data").eq("col", "liteApps").in("extra", sibs.map((r: any) => r.id));
        const dup = (mineA || []).map((r: any) => r.data).find((x: any) => !/cancel/.test(String(x.status || "")) && digits(x.phone) === digits(prof.phone) && nk(x.name) === nk(prof.name));
        if (dup) {
          const p2 = sibs.find((r: any) => r.id === dup.progId)?.data || {};
          const toP = prRow?.data || {};
          return json({ error: `같은 '${grp}'의 다른 반(${p2.opt || p2.name || "다른 반"})에 이미 ${dup.status === "waiting" ? "대기 신청" : "신청"}하셨어요. 반을 바꾸시려면 아래 '반 바꾸기 요청'을 눌러 주세요. 앱의 문의 메뉴로 요청하셔도 돼요`, code: "dup",
            move: { app: dup.id, from: dup.progId, to: progId, fromName: clean(p2.opt || p2.name, 40), toName: clean(toP.opt || toP.name, 40) } }, 400);
        }
      }
    }
    // 재등록 기간: 마감 전까지는 지금 수업(renewFrom)을 듣고 있는 분만 신청해요. 마감이 지나면 누구나 신청해요
    const RP = prRow?.data || {};
    const rFrom: string[] = RP.reapply && Array.isArray(RP.renewFrom) ? RP.renewFrom.map((x: unknown) => clean(x, 80)).filter(Boolean).slice(0, 10) : [];
    let isRenew: boolean | null = null;
    if (rFrom.length) {
      const { data: prevA } = await sb.from("records").select("data").eq("col", "liteApps").in("extra", rFrom);
      const me8 = digits(prof.phone).slice(-8);
      isRenew = !!me8 && (prevA || []).some((r: any) => digits(r.data?.phone).slice(-8) === me8 && ["applied", "confirmed", "paid", "done", ""].includes(String(r.data?.status || "")));
      const rs = String(RP.renewEnd || ""), rEnd = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(rs) ? Date.parse(rs + ":00+09:00") : 0;
      const rTxt = rEnd ? `${Number(rs.slice(5, 7))}월 ${Number(rs.slice(8, 10))}일 ${rs.slice(11, 16)}` : "";
      if (!isRenew && rEnd && Date.now() < rEnd) return json({ error: `지금은 재등록 기간이에요(${rTxt}까지). 이 기간에는 지금 이 수업을 듣고 계신 분만 먼저 신청할 수 있어요. ${rTxt} 이후에는 누구나 신청할 수 있어요.`, code: "renew" }, 400);
    }
    const { data, error } = await sb.rpc("lite_apply", {
      p_apt: apt, p_prog: clean(b.prog, 80), p_name: prof.name, p_phone: prof.phone,
      p_dong: prof.dong, p_ho: prof.ho, p_code: clean(b.code, 30),
    });
    if (error) return json({ error: "신청을 저장하지 못했어요. 잠시 뒤 다시 해 주세요" }, 500);
    if (data?.error) return json({ error: data.error }, 400);
    if (pendingMember) await mark(progId, prof.phone, "가입 확인 중 회원(운영사 확인 후 확정)");
    // 재등록·신규 구분을 신청 기록에 남겨요(관리자 신청자 명단에 표시)
    if (isRenew !== null) {
      const { data: rowsR } = await sb.from("records").select("id,data").eq("col", "liteApps").eq("extra", progId).eq("data->>phone", prof.phone);
      const lastR = (rowsR || []).sort((x: any, y: any) => String(y.data.createdAt).localeCompare(String(x.data.createdAt)))[0];
      if (lastR) await sb.from("records").update({ data: { ...lastR.data, renew: isRenew } }).eq("col", "liteApps").eq("id", lastR.id);
    }
    // 외부 회원 신청은 신청 기록에도 표시해 둬요(관리자 화면·통계용)
    // 원하는 강사(강사가 여러 명인 수업에서 고른 경우): 지정 강사 중에서만
    const wantId = clean(b.want, 60);
    const wantT = wantId && tidsOfP(prRow?.data || {}).includes(wantId) ? all.find((x) => x.id === wantId) : null;
    if (prof.outsider || wantT) {
      const { data: rowsO } = await sb.from("records").select("id,data").eq("col", "liteApps").eq("extra", progId).eq("data->>phone", prof.phone);
      const lastO = (rowsO || []).sort((x: any, y: any) => String(y.data.createdAt).localeCompare(String(x.data.createdAt)))[0];
      const add: any = {}; if (prof.outsider) Object.assign(add, { outsider: true, region: prof.region }); if (wantT) Object.assign(add, { wantTrainer: wantT.id, wantTrainerName: clean(wantT.data.name, 20) });
      if (lastO) await sb.from("records").update({ data: { ...lastO.data, ...add } }).eq("col", "liteApps").eq("id", lastO.id);
    }
    if (sv) {
      const { data: rows } = await sb.from("records").select("id,data").eq("col", "liteApps").eq("extra", progId).eq("data->>phone", prof.phone);
      const last = (rows || []).sort((x: any, y: any) => String(y.data.createdAt).localeCompare(String(x.data.createdAt)))[0];
      if (last) await sb.from("records").update({ data: { ...last.data, survey: sv } }).eq("col", "liteApps").eq("id", last.id);
      // 회원 정보에도 최신 운동 설문을 정리해 둬요(관리자 회원 화면에서 보임)
      const { data: ur } = await sb.from("records").select("id,data").eq("col", "users").eq("id", u.id).maybeSingle();
      if (ur) await sb.from("records").update({ data: { ...ur.data, fitSurvey: { ...sv, apt, prog: progId } } }).eq("col", "users").eq("id", u.id);
    }
    // (선택) 새 수업 소식 받기 동의: 체크한 경우에만 회원 정보에 남겨요
    if (b.mkt === true && U.mktConsent !== true) {
      const { data: ur2 } = await sb.from("records").select("id,data").eq("col", "users").eq("id", u.id).maybeSingle();
      if (ur2) await sb.from("records").update({ data: { ...ur2.data, mktConsent: true, mktAt: new Date().toISOString(), mktAsked: true, mktFrom: "apply" }, updated_at: new Date().toISOString() }).eq("col", "users").eq("id", u.id);
    }
    return json({ ...data, pendingMember, survey: !!sv });
  }

  // 내 신청 내역 + 수업 강사 연락처 (수강·대기 중인 분에게만 강사 번호를 보여 줘요)
  if (b.op === "lookup") {
    const { data: rows } = await sb.from("records").select("id,data").eq("col", "liteApps").eq("apt_id", apt).eq("data->>phone", prof.phone);
    const ids = [...new Set((rows || []).map((r: any) => r.data.progId))];
    const { data: ps } = ids.length ? await sb.from("records").select("id,apt_id,data").eq("col", "liteProgs").in("id", ids) : { data: [] };
    const pm = new Map((ps || []).map((p: any) => [p.id, p]));
    const grps = [...new Set((ps || []).map((p: any) => String(p.data?.group || "").trim()).filter(Boolean))];
    const { data: sibAll } = grps.length ? await sb.from("records").select("id,apt_id,data").eq("col", "liteProgs").eq("apt_id", apt) : { data: [] as any[] };
    const liveSt = (st: string) => ["applied", "confirmed", "paid", "waiting", ""].includes(String(st || ""));
    return json({ list: (rows || []).map((r: any) => ({ ...r.data, _id: r.id })).sort((x: any, y: any) => String(y.createdAt).localeCompare(String(x.createdAt)))
      .map((x: any) => {
        const pr: any = pm.get(x.progId), P = pr?.data || {};
        const T = liveSt(x.status) && pr ? teachersOf(P, String(pr.apt_id || P.aptId || "")) : [];
        const t0 = T[0]?.data || {};
        const grpN = String(P.group || "").trim();
        const sibs = liveSt(x.status) && grpN ? (sibAll || []).filter((q: any) => q.id !== x.progId && String(q.data?.group || "").trim() === grpN && !q.data?.hidden && String(q.apt_id) === String(pr?.apt_id)).map((q: any) => ({ id: q.id, opt: clean(q.data.opt || q.data.name, 40), schedule: clean(q.data.schedule, 60), state: stateOf(q.data), max: Number(q.data.max) || 0, current: Number(q.data.current) || 0 })) : [];
        const chg = liveSt(x.status) && pr ? { ok: selfOk(P), until: cutOf(P), untilTxt: md16(cutOf(P)), no: !selfOk(P) && !lateOf(P), late: lateOf(P), sibs } : null;
        return { chg, app: x._id, progId: x.progId, prog: P.name || "프로그램", opt: clean(P.opt, 40), group: grpN, schedule: P.schedule || "", status: x.status, waitingOrder: x.waitingOrder ?? null, createdAt: x.createdAt, hidden: !!P.hidden,
          teacher: liveSt(x.status) ? { name: clean(t0.name || P.instructor, 20), phone: T.length && t0.telOpen && realTel(t0.phone) ? telFmt(digits(t0.phone)) : "", can: T.length > 0 } : null };
      }) });
  }

  // 입주민 → 수업 강사에게 질문 (운영사도 함께 보고, 운영사가 답하면 "운영사 답변"으로 나가요)
  if (b.op === "askCoach") {
    const { data: ar } = await sb.from("records").select("id,apt_id,data").eq("col", "liteApps").eq("id", clean(b.app, 80)).maybeSingle();
    if (!ar) return json({ error: "신청 내역을 찾지 못했어요" }, 404);
    const A = ar.data || {}, nk3 = (v: unknown) => String(v || "").replace(/\s/g, "").toLowerCase();
    if (digits(A.phone) !== digits(prof.phone) || nk3(A.name) !== nk3(prof.name)) return json({ error: "내가 신청한 수업만 물어볼 수 있어요" }, 403);
    if (!["applied", "confirmed", "paid", "waiting", ""].includes(String(A.status || ""))) return json({ error: "취소된 수업이에요" }, 400);
    const { data: pr } = await sb.from("records").select("id,apt_id,data").eq("col", "liteProgs").eq("id", String(A.progId || "")).maybeSingle();
    const P = pr?.data || {}, ap = String(ar.apt_id || A.aptId || "");
    const CATS = ["수업 내용", "운동 방법", "준비물·복장", "결석·지각", "기타"];
    const cat = CATS.includes(String(b.category)) ? String(b.category) : "기타";
    const body = String(b.body ?? "").replace(/[<>]/g, "").trim().slice(0, 1500); if (body.length < 2) return json({ error: "물어볼 내용을 적어 주세요" }, 400);
    const T = teachersOf(P, ap), tn = clean((T[0]?.data?.name) || P.instructor, 20);
    const pn = clean(P.name, 40), snip = body.replace(/\s+/g, " ").slice(0, 24);
    const title = `[${pn || "수업"}] ${cat}: ${snip}${body.length > 24 ? "…" : ""}`;
    const id = "cp" + crypto.randomUUID().replace(/-/g, "").slice(0, 10), now = new Date().toISOString();
    const rec = { id, kind: "coach", category: cat, aptId: ap, userId: u.id, title, body, status: "접수", reply: "", createdAt: now, lastUserAt: now, progId: String(A.progId || ""), progName: pn, appId: ar.id, toTrainer: T.map((x) => x.id), trainerName: tn };
    const { error } = await sb.from("records").insert({ col: "complaints", id, apt_id: ap, user_id: u.id, data: rec });
    if (error) return json({ error: "보내지 못했어요. 잠시 뒤 다시 해 주세요" }, 500);
    if (T.length) { await addNotis(T.map((x) => x.id), `강사님께 새 질문: ${title}`, "/class#q"); await notifyOps(ap, `강사님께 온 질문(확인용): ${title}`); }
    else await notifyOps(ap, `새 커뮤니티 문의: ${title} (강사 계정이 연결되지 않아 운영사로 왔어요)`);
    return json({ ok: true, id, teacher: tn, direct: T.length > 0 });
  }
  return json({ error: "잘못된 요청이에요" }, 400);
});
