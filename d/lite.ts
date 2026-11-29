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
const digits = (v: unknown) => String(v ?? "").replace(/\D/g, "").slice(0, 11);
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

function stateOf(p: any) {
  const now = kstNow();
  if (p.status === "closed") return "closed";
  if (p.applyStart && now < p.applyStart) return "soon";
  if (p.applyEnd && now > p.applyEnd) return "closed";
  if (p.max > 0 && (p.current || 0) >= p.max) return "full";
  return "open";
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: CORS });
  const sb = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, { auth: { persistSession: false } });
  const url = new URL(req.url);

  if (req.method === "GET") {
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
    const progs = (ps || []).map((r: any) => r.data).filter((p: any) => !p.hidden).map((p: any) => ({
      id: p.id, name: p.name, group: p.group || "", opt: p.opt || "", instructor: p.instructor || "", info: p.instructorInfo || "", schedule: p.schedule || "",
      max: p.max || 0, current: p.current || 0, price: p.price || 0, image: p.image || "", images: p.images || [],
      applyStart: p.applyStart || "", applyEnd: p.applyEnd || "", type: p.type || "GX", needCode: !!p.code,
      reapply: !!p.reapply, category: p.category || "", state: stateOf(p), sort: p.sort ?? 0, createdAt: p.createdAt || "", survey: p.survey || "",
    })).sort((x: any, y: any) => (x.sort - y.sort) || String(y.createdAt).localeCompare(String(x.createdAt)));
    return json({
      apt: { id: apt, name: A.name, image: A.image || "", notice: A.liteNotice?.text || "", noticeImages: A.liteNotice?.images || [],
        openChat: A.openChatEnabled && A.openChatUrl ? A.openChatUrl : "", pay },
      programs: progs, now: kstNow(),
    });
  }

  let b: any; try { b = await req.json(); } catch { return json({ error: "잘못된 요청이에요" }, 400); }

  // 로그인 확인과 이 단지 회원 정보
  const low = (s: unknown) => String(s || "").trim().toLowerCase();
  const token = (req.headers.get("authorization") || "").replace(/^Bearer\s+/i, "");
  const { data: au } = token ? await sb.auth.getUser(token) : { data: null as any };
  const email = low(au?.user?.email);
  if (!email) return json({ error: "로그인이 필요해요", code: "login" }, 401);
  const apt = clean(b.apt, 60);
  const { data: us } = await sb.from("records").select("id,data").eq("col", "users");
  const all = (us || []) as any[];
  const u = all.find((x) => low(x.data.email) === email) || all.find((x) => (x.data.emails || []).map(low).includes(email));
  if (!u) return json({ error: "가입을 먼저 마쳐 주세요", code: "nouser" }, 403);
  const U = u.data;
  if (["blocked", "rejected"].includes(U.status)) return json({ error: "이용이 제한된 계정이에요. 관리사무소에 문의해 주세요", code: "blocked" }, 403);
  const isAdmin = U.role === "admin";
  // 묶음 단지(예: 같은 아파트의 유아 프로그램)는 본 단지 회원도 회원으로 봐요
  const { data: apRow } = await sb.from("records").select("data").eq("col", "apartments").eq("id", apt).maybeSingle();
  const parent = String(apRow?.data?.parentApt || "");
  const same = (id: string) => id === apt || (!!parent && id === parent);
  const mem = same(U.aptId) ? { dong: U.dong, ho: U.ho, role: U.role, status: U.status }
    : (U.memberships || []).find((m: any) => same(m.aptId) && m.status !== "rejected");
  const prof = { name: clean(U.name, 20), phone: telFmt(digits(U.phone)), dong: clean(mem?.dong, 10), ho: clean(mem?.ho, 10), status: mem?.status || U.status || "", role: mem?.role || U.role || "resident" };
  const missing: string[] = [];
  if (prof.name.length < 2) missing.push("이름");
  if (digits(prof.phone).length < 10) missing.push("휴대폰 번호");
  if (!isAdmin && prof.role === "resident" && (!prof.dong || !prof.ho)) missing.push("동·호수");
  const member = !!mem || isAdmin;
  const me = { ...prof, member, missing, admin: isAdmin };

  if (b.op === "me") return json({ me });

  // 강사 이상: 내가 맡은 수업(총괄관리자는 열린 수업 전체)의 신청자 명단
  if (b.op === "myClass") {
    const ok = new Set<string>();
    if (U.status === "approved" && U.role === "trainer" && U.aptId) ok.add(U.aptId);
    (U.memberships || []).forEach((m: any) => { if (m.status === "approved" && m.role === "trainer" && m.aptId) ok.add(m.aptId); });
    if (!isAdmin && !ok.size) return json({ error: "강사로 승인된 계정만 볼 수 있어요", code: "notrainer" }, 403);
    const nz = (v: unknown) => String(v || "").replace(/\s|강사|선생님?|트레이너|코치/g, "").toLowerCase();
    const myKeys = [nz(U.name), nz(U.affiliation), ...(U.memberships || []).map((m: any) => nz(m.affiliation))].filter((k) => k.length >= 2);
    let q = sb.from("records").select("id,apt_id,data").eq("col", "liteProgs");
    if (!isAdmin) q = q.in("apt_id", [...ok]);
    const { data: ps0 } = await q;
    const progs = (ps0 || []).filter((r: any) => {
      const p = r.data || {};
      if (isAdmin) return !p.hidden && p.status !== "closed";
      if (p.trainerId) return p.trainerId === u.id;
      const ins = nz(p.instructor);
      return !!ins && myKeys.some((k) => ins.includes(k) || k.includes(ins));
    });
    if (!progs.length) return json({ name: prof.name, progs: [] });
    const ids = progs.map((r: any) => r.id);
    const { data: as } = await sb.from("records").select("data").eq("col", "liteApps").in("extra", ids);
    const { data: aps } = await sb.from("records").select("id,data").eq("col", "apartments");
    const an = new Map((aps || []).map((a: any) => [a.id, a.data?.name || ""]));
    const rank = (s: string) => ["confirmed", "paid", "applied"].includes(s) ? 0 : s === "waiting" ? 1 : 2;
    return json({
      name: prof.name,
      progs: progs.map((r: any) => {
        const p = r.data || {};
        const apps = (as || []).map((x: any) => x.data).filter((x: any) => x.progId === r.id)
          .sort((x: any, y: any) => rank(x.status) - rank(y.status) || (Number(x.waitingOrder) || 0) - (Number(y.waitingOrder) || 0) || String(x.createdAt).localeCompare(String(y.createdAt)))
          .map((x: any) => ({ name: clean(x.name, 20), phone: telFmt(digits(x.phone)), dong: clean(x.dong, 10), ho: clean(x.ho, 10), status: x.status || "", wait: x.waitingOrder ?? null, memo: clean(x.memo, 80), at: x.createdAt || "" }));
        return { id: r.id, name: p.name || "", apt: an.get(r.apt_id || p.aptId) || "", schedule: p.schedule || "", instructor: p.instructor || "", max: Number(p.max) || 0, hidden: !!p.hidden, end: p.applyEnd || "", apps };
      }).sort((a: any, b2: any) => Number(a.hidden) - Number(b2.hidden) || a.apt.localeCompare(b2.apt, "ko") || a.name.localeCompare(b2.name, "ko")),
      admin: isAdmin,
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

  // 가입 확인 중인 회원도 신청은 받아 두고, 관리사무소가 확인한 뒤 확정해요
  const pendingMember = !isAdmin && prof.status === "pending";

  if (b.op === "apply") {
    if (!b.agree) return json({ error: "개인정보 수집·이용에 동의해 주세요" }, 400);
    const progId = clean(b.prog, 80);
    const { data: prRow } = await sb.from("records").select("data").eq("col", "liteProgs").eq("id", progId).maybeSingle();
    let sv: any = null;
    if (prRow?.data?.survey) {
      const c = checkSurvey(b.survey);
      if (!c.ok) return json({ error: c.error, code: "survey" }, 400);
      sv = c.data;
    }
    const { data, error } = await sb.rpc("lite_apply", {
      p_apt: apt, p_prog: clean(b.prog, 80), p_name: prof.name, p_phone: prof.phone,
      p_dong: prof.dong, p_ho: prof.ho, p_code: clean(b.code, 30),
    });
    if (error) return json({ error: "신청을 저장하지 못했어요. 잠시 뒤 다시 해 주세요" }, 500);
    if (data?.error) return json({ error: data.error }, 400);
    if (pendingMember) await mark(progId, prof.phone, "가입 확인 중 회원(관리사무소 확인 후 확정)");
    if (sv) {
      const { data: rows } = await sb.from("records").select("id,data").eq("col", "liteApps").eq("extra", progId).eq("data->>phone", prof.phone);
      const last = (rows || []).sort((x: any, y: any) => String(y.data.createdAt).localeCompare(String(x.data.createdAt)))[0];
      if (last) await sb.from("records").update({ data: { ...last.data, survey: sv } }).eq("col", "liteApps").eq("id", last.id);
      // 회원 정보에도 최신 운동 설문을 정리해 둬요(관리자 회원 화면에서 보임)
      const { data: ur } = await sb.from("records").select("id,data").eq("col", "users").eq("id", u.id).maybeSingle();
      if (ur) await sb.from("records").update({ data: { ...ur.data, fitSurvey: { ...sv, apt, prog: progId } } }).eq("col", "users").eq("id", u.id);
    }
    return json({ ...data, pendingMember, survey: !!sv });
  }

  if (b.op === "lookup") {
    const { data: rows } = await sb.from("records").select("data").eq("col", "liteApps").eq("apt_id", apt).eq("data->>phone", prof.phone);
    const ids = [...new Set((rows || []).map((r: any) => r.data.progId))];
    const { data: ps } = ids.length ? await sb.from("records").select("id,data").eq("col", "liteProgs").in("id", ids) : { data: [] };
    const pn = new Map((ps || []).map((p: any) => [p.id, p.data.name]));
    return json({ list: (rows || []).map((r: any) => r.data).sort((x: any, y: any) => String(y.createdAt).localeCompare(String(x.createdAt)))
      .map((x: any) => ({ prog: pn.get(x.progId) || "프로그램", status: x.status, waitingOrder: x.waitingOrder ?? null, createdAt: x.createdAt })) });
  }
  return json({ error: "잘못된 요청이에요" }, 400);
});
