// 계정 연결·통합·단지 추가: 카카오와 네이버를 한 계정으로 묶고, 따로 가입한 두 계정을 합치고, 다른 단지를 추가로 신청해요.
import { createClient } from "npm:@supabase/supabase-js@2";

const ALLOWED = ["https://apt-home.co.kr", "https://www.apt-home.co.kr", "https://apthome.netlify.app"];
const CORS = {
  "Access-Control-Allow-Origin": "https://apt-home.co.kr",
  "Vary": "Origin",
  "Access-Control-Allow-Headers": "authorization, content-type, apikey, x-client-info",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};
const low = (s: unknown) => String(s || "").trim().toLowerCase();
const empty = (v: unknown) => v === undefined || v === null || v === "" || (Array.isArray(v) && v.length === 0);

Deno.serve(async (req) => {
  const o = req.headers.get("origin") || "";
  const cors = { ...CORS, "Access-Control-Allow-Origin": ALLOWED.includes(o) ? o : ALLOWED[0] };
  const json = (b: unknown, s = 200) => new Response(JSON.stringify(b), { status: s, headers: { ...cors, "content-type": "application/json" } });
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  if (req.method !== "POST") return json({ error: "method" }, 405);
  const sb = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, { auth: { persistSession: false } });
  const token = (req.headers.get("authorization") || "").replace(/^Bearer\s+/i, "");
  const { data: au, error: ae } = await sb.auth.getUser(token);
  if (ae || !au?.user?.email) return json({ error: "login" }, 401);
  const me = low(au.user.email);
  const provider = String(au.user.app_metadata?.provider || au.user.user_metadata?.provider || "");
  let body: any; try { body = await req.json(); } catch { return json({ error: "bad" }, 400); }

  const users = async () => { const { data } = await sb.from("records").select("id,data").eq("col", "users"); return (data || []) as any[]; };
  const owns = (u: any, e: string) => low(u.data.email) === e || (u.data.emails || []).map(low).includes(e);
  const find = (all: any[], e: string) => all.find((u) => low(u.data.email) === e) || all.find((u) => owns(u, e));
  const apts = async () => { const { data } = await sb.from("records").select("id,data").eq("col", "apartments"); return new Map((data || []).map((a: any) => [a.id, a.data.name])); };
  const save = async (u: any) => { const { error } = await sb.from("records").upsert({ col: "users", id: u.id, apt_id: u.data.aptId || null, user_id: u.id, extra: null, data: u.data }, { onConflict: "col,id" }); if (error) throw new Error(error.message); };
  const roleKo = (r: string) => r === "trainer" ? "강사" : r === "staff" ? "관계자" : r === "admin" ? "관리자" : "입주민";
  const summary = async (u: any, names: Map<string, string>) => {
    const { count } = await sb.from("records").select("id", { count: "exact", head: true }).eq("user_id", u.id).neq("col", "users").neq("col", "notifications").neq("col", "pubprofiles");
    return { id: u.id, name: u.data.name || "", email: u.data.email, apt: names.get(u.data.aptId) || "단지 미선택", dong: u.data.dong || "", ho: u.data.ho || "",
      role: roleKo(u.data.role), status: u.data.status, affiliation: u.data.affiliation || "", records: count || 0, createdAt: u.data.createdAt || "",
      extra: (u.data.memberships || []).map((m: any) => names.get(m.aptId) || m.aptId) };
  };
  const notifyAdmins = async (all: any[], text: string, from: string) => {
    const admins = all.filter((u) => u.data.role === "admin");
    for (const a of admins) {
      const nid = crypto.randomUUID();
      await sb.from("records").insert({ col: "notifications", id: nid, user_id: a.id, extra: from, data: { id: nid, userId: a.id, from, text, link: "admin/members", read: false, createdAt: new Date().toISOString() } });
    }
  };

  try {
    if (body.op === "linkStart") {
      const all = await users(); const u = find(all, me); if (!u) return json({ error: "nouser" }, 404);
      const id = crypto.randomUUID();
      await sb.from("records").insert({ col: "linkTokens", id, user_id: u.id, data: { id, userId: u.id, exp: Date.now() + 20 * 60e3 } });
      return json({ token: id });
    }

    if (body.op === "linkFinish" || body.op === "merge") {
      const { data: t } = await sb.from("records").select("data").eq("col", "linkTokens").eq("id", String(body.token || "")).maybeSingle();
      if (!t || t.data.exp < Date.now()) return json({ error: "expired" }, 410);
      const all = await users();
      const A = all.find((u) => u.id === t.data.userId); if (!A) return json({ error: "nouser" }, 404);
      const B = find(all, me);
      if (B && B.id === A.id) { await sb.from("records").delete().eq("col", "linkTokens").eq("id", body.token); return json({ ok: "already" }); }
      if (!B) {
        A.data.emails = Array.from(new Set([...(A.data.emails || []).map(low), me])).filter((e) => e !== low(A.data.email));
        A.data.providers = Array.from(new Set([...(A.data.providers || []), provider].filter(Boolean)));
        await save(A); await sb.from("records").delete().eq("col", "linkTokens").eq("id", body.token);
        return json({ ok: "linked" });
      }
      const names = await apts();
      if (body.op === "linkFinish") {
        const sa = await summary(A, names), sbb = await summary(B, names);
        const same = A.data.aptId && A.data.aptId === B.data.aptId && low(A.data.dong) === low(B.data.dong) && low(A.data.ho) === low(B.data.ho);
        const score = (u: any, s: any) => (u.data.status === "approved" ? 1000 : 0) + s.records;
        return json({ conflict: true, a: sa, b: sbb, same, recommend: score(A, sa) >= score(B, sbb) ? "a" : "b" });
      }
      // merge
      const keep = body.keep === "b" ? B : A; const drop = keep === A ? B : A;
      const d: any = { ...keep.data };
      for (const k of Object.keys(drop.data)) { if (["id", "email", "emails", "memberships", "role", "status", "aptId", "dong", "ho"].includes(k)) continue; if (empty(d[k]) && !empty(drop.data[k])) d[k] = drop.data[k]; }
      d.emails = Array.from(new Set([...(keep.data.emails || []), drop.data.email, ...(drop.data.emails || [])].map(low))).filter((e) => e && e !== low(keep.data.email));
      d.providers = Array.from(new Set([...(keep.data.providers || []), ...(drop.data.providers || []), provider].filter(Boolean)));
      if (!d.aptId && drop.data.aptId) { d.aptId = drop.data.aptId; d.dong = drop.data.dong || ""; d.ho = drop.data.ho || ""; }
      const ms: any[] = [...(keep.data.memberships || [])];
      const addM = (m: any) => { if (!m.aptId || m.aptId === d.aptId || ms.some((x) => x.aptId === m.aptId)) return; ms.push(m); };
      if (drop.data.aptId && drop.data.aptId !== d.aptId) addM({ aptId: drop.data.aptId, role: drop.data.role === "admin" ? "staff" : (drop.data.role || "resident"), affiliation: drop.data.affiliation || "", dong: drop.data.dong || "", ho: drop.data.ho || "", status: drop.data.status === "approved" ? "approved" : "pending", requestedAt: drop.data.createdAt || new Date().toISOString(), from: "merge" });
      (drop.data.memberships || []).forEach(addM);
      d.memberships = ms;
      if (drop.data.aptId === d.aptId && drop.data.status === "approved") d.status = "approved";
      if (drop.data.role === "admin") d.role = "admin";
      if (d.role === "resident" && ["trainer", "staff"].includes(drop.data.role) && drop.data.status === "approved") d.role = drop.data.role;
      d.mergedFrom = [...(d.mergedFrom || []), drop.id]; d.mergedAt = new Date().toISOString();
      keep.data = d; await save(keep);
      const { error: me2 } = await sb.rpc("merge_users", { keep: keep.id, dropid: drop.id });
      if (me2) return json({ error: "merge", detail: me2.message }, 500);
      await sb.from("records").delete().eq("col", "linkTokens").eq("id", body.token);
      return json({ ok: "merged", keep: keep.id });
    }

    // 카카오톡·네이버 앱 안에서 로그인한 뒤 인터넷 창(크롬·사파리)으로 로그인을 넘겨줄 한 번짜리 열쇠
    if (body.op === "handoff") {
      const { data, error } = await sb.auth.admin.generateLink({ type: "magiclink", email: me });
      if (error || !data?.properties?.hashed_token) return json({ error: "handoff" }, 500);
      return json({ token: data.properties.hashed_token });
    }

    // 같은 사람(이름·휴대폰·단지·동호수가 모두 같음)의 계정이 둘 이상이면: 로그인할 때 하나를 고르게 하고 나머지는 합쳐서 지워요
    const dgt = (v: unknown) => String(v || "").replace(/\D/g, "");
    const nmz = (v: unknown) => String(v || "").replace(/\s/g, "");
    const dhz = (v: unknown) => String(v || "").replace(/\s|동|호/g, "").toLowerCase();
    const fake = (ph: string) => ph.length < 10 || /^010(0{8}|1{8}|1234\d{4})$/.test(ph);
    const sameP = (a: any, b: any) => { const x = a.data || {}, y = b.data || {}; const ph = dgt(x.phone);
      return !fake(ph) && ph === dgt(y.phone) && nmz(x.name).length >= 2 && nmz(x.name) === nmz(y.name) && !!x.aptId && x.aptId === y.aptId && dhz(x.dong) === dhz(y.dong) && dhz(x.ho) === dhz(y.ho); };
    const dupsOf = (all: any[], A: any) => all.filter((B) => B.id !== A.id && B.data?.role !== "admin" && !["blocked", "rejected"].includes(B.data?.status) && sameP(A, B));
    const provOf = (u: any) => { const ps = (u.data.providers || []).map(String); const e = low(u.data.email); if (!ps.length) ps.push(/kakao/.test(e) ? "kakao" : /naver/.test(e) ? "naver" : ""); return ps.map((x: string) => x === "kakao" ? "카카오" : /naver/.test(x) ? "네이버" : "").filter(Boolean); };
    const doMerge = async (keep: any, drop: any) => {
      const d: any = { ...keep.data };
      for (const k of Object.keys(drop.data)) { if (["id", "email", "emails", "memberships", "role", "status", "aptId", "dong", "ho"].includes(k)) continue; if (empty(d[k]) && !empty(drop.data[k])) d[k] = drop.data[k]; }
      d.emails = Array.from(new Set([...(keep.data.emails || []), drop.data.email, ...(drop.data.emails || [])].map(low))).filter((e) => e && e !== low(keep.data.email));
      d.providers = Array.from(new Set([...(keep.data.providers || []), ...(drop.data.providers || [])].filter(Boolean)));
      const ms: any[] = [...(keep.data.memberships || [])];
      const addM = (m: any) => { if (!m.aptId || m.aptId === d.aptId || ms.some((x) => x.aptId === m.aptId)) return; ms.push(m); };
      (drop.data.memberships || []).forEach(addM); d.memberships = ms;
      if (drop.data.status === "approved") d.status = "approved";
      if (d.role === "resident" && ["trainer", "staff"].includes(drop.data.role) && drop.data.status === "approved") d.role = drop.data.role;
      d.mergedFrom = [...(d.mergedFrom || []), drop.id]; d.mergedAt = new Date().toISOString(); d.mergedBy = "self-choice";
      keep.data = d; await save(keep);
      const { error } = await sb.rpc("merge_users", { keep: keep.id, dropid: drop.id });
      if (error) throw new Error(error.message);
    };
    if (body.op === "dupCheck" || body.op === "dupMerge") {
      const all = await users(); const A = find(all, me);
      if (!A || A.data.role === "admin") return json({ list: [] });
      const dups = dupsOf(all, A);
      if (!dups.length) return json({ list: [] });
      const names = await apts();
      if (body.op === "dupCheck") {
        const L = await Promise.all([A, ...dups].map(async (u) => ({ ...(await summary(u, names)), via: provOf(u), cur: u.id === A.id })));
        const score = (x: any) => (x.status === "approved" ? 1000 : 0) + x.records;
        const rec = L.slice().sort((x, y) => score(y) - score(x))[0];
        return json({ name: A.data.name || "", list: L, recommend: rec ? rec.id : A.id });
      }
      if (body.agree !== true) return json({ error: "agree" }, 400);
      const S = [A, ...dups]; const keep = S.find((u) => u.id === String(body.keep || ""));
      if (!keep) return json({ error: "keep" }, 400);
      for (const drop of S.filter((u) => u.id !== keep.id)) await doMerge(keep, drop);
      await notifyAdmins(all, `계정 정리: ${keep.data.name || ""}님이 계정 ${S.length}개 중 하나를 골라 나머지를 합쳤어요 (${names.get(keep.data.aptId) || ""} ${keep.data.dong ? keep.data.dong + "동 " + keep.data.ho + "호" : ""})`, keep.id);
      return json({ ok: true, keep: keep.id, merged: S.length - 1 });
    }

    // 새로 로그인한 카카오·네이버가 아직 계정이 없을 때: 이름·휴대폰·단지·동호수가 모두 같은 회원이 딱 한 명 있으면 그 계정에 연결해요
    if (body.op === "autoLink") {
      const all = await users();
      if (find(all, me)) return json({ ok: "already" });
      const dg = (v: unknown) => String(v || "").replace(/\D/g, "");
      const nm = (v: unknown) => String(v || "").replace(/\s/g, "");
      const dh = (v: unknown) => String(v || "").replace(/\s|동|호/g, "").toLowerCase();
      const ph = dg(body.phone), name = nm(body.name), apt = String(body.aptId || ""), dong = dh(body.dong), ho = dh(body.ho);
      if (ph.length < 10 || /^010(0{8}|1{8}|1234\d{4})$/.test(ph) || name.length < 2 || !apt) return json({ ok: "none" });
      const inApt = (d: any) => d.aptId === apt || (d.memberships || []).some((m: any) => m.aptId === apt);
      const dongOf = (d: any) => d.aptId === apt ? [dh(d.dong), dh(d.ho)] : (() => { const m = (d.memberships || []).find((x: any) => x.aptId === apt) || {}; return [dh(m.dong), dh(m.ho)]; })();
      const hits = all.filter((u) => { const d = u.data || {}; if (["blocked", "rejected"].includes(d.status)) return false; if (dg(d.phone) !== ph || nm(d.name) !== name || !inApt(d)) return false; const [a, b2] = dongOf(d); return a === dong && b2 === ho; });
      if (hits.length !== 1) return json({ ok: "none", many: hits.length > 1 });
      const A = hits[0];
      A.data.emails = Array.from(new Set([...(A.data.emails || []).map(low), me])).filter((e) => e && e !== low(A.data.email));
      A.data.providers = Array.from(new Set([...(A.data.providers || []), provider].filter(Boolean)));
      A.data.autoLinkedAt = new Date().toISOString();
      await save(A);
      const pk = provider === "kakao" ? "카카오" : /naver/.test(provider) ? "네이버" : "새";
      const nid = crypto.randomUUID();
      await sb.from("records").insert({ col: "notifications", id: nid, user_id: A.id, extra: A.id, data: { id: nid, userId: A.id, from: A.id, text: `${pk} 로그인이 내 계정에 연결됐어요. 이제 카카오·네이버 어느 쪽으로 들어와도 같은 계정이에요. 본인이 한 게 아니면 운영사(010-9465-0199)에 알려 주세요`, link: "me", read: false, createdAt: new Date().toISOString() } });
      await notifyAdmins(all, `계정 자동 연결: ${A.data.name || ""}님(같은 이름·번호·동호수)에 ${pk} 로그인을 연결했어요`, A.id);
      return json({ ok: "linked", provider: pk, name: A.data.name || "" });
    }

    // 로그인 뒤 예전 커뮤니티웰 계정 확인: 후보 하나를 가려서 보여 주고(find), 본인이 "네"를 누르면 이어받아요(yes)
    if (body.op === "cwAuto") {
      const digits = (v: unknown) => { let d = String(v || "").replace(/\D/g, ""); if (d.startsWith("82")) d = "0" + d.slice(2); return d; };
      const um: any = au.user.user_metadata || {};
      const vPhone = digits(um.phone || um.mobile || um.phone_number || au.user.phone || "");
      const all = await users();
      const owner = find(all, me);
      if (owner && (String(owner.id).startsWith("cwu") || owner.data.cwId)) return json({ ok: false, reason: "done" });
      const free = all.filter((u) => String(u.id).startsWith("cwu") && !u.data.linkedAt && u.data.status !== "blocked");
      let verified = true;
      let hits = vPhone.length >= 10 ? free.filter((u) => digits(u.data.phone) === vPhone) : [];
      if (!hits.length && owner) {
        // 휴대폰 확인이 안 된 로그인: 가입 때 적은 이름과 휴대폰이 둘 다 같을 때만
        const op = digits(owner.data.phone); const on = String(owner.data.name || "").replace(/\s/g, "");
        if (op.length >= 10 && on) { hits = free.filter((u) => digits(u.data.phone) === op && String(u.data.name || "").replace(/\s/g, "") === on); verified = false; }
      }
      if (hits.length !== 1) return json({ ok: false, reason: hits.length ? "many" : "none" });
      const target = hits[0];
      const names = await apts();
      if (!body.yes) {
        const em = low(target.data.email); const at = em.indexOf("@");
        const mEmail = at > 0 ? em.slice(0, Math.min(2, at)) + "***" + em.slice(at) : "";
        const ph = digits(target.data.phone); const mPhone = ph.length >= 10 ? ph.slice(0, 3) + "-****-" + ph.slice(-4) : "";
        const nm = String(target.data.name || ""); const mName = nm ? nm[0] + "O".repeat(Math.max(1, nm.length - 1)) : "";
        return json({ ok: true, cand: { id: target.id, name: mName, email: mEmail, phone: mPhone, apt: names.get(target.data.aptId) || "", verified } });
      }
      if (String(body.id || "") !== target.id) return json({ error: "nomatch" }, 404);
      const d: any = { ...target.data };
      if (!d.cwEmail) d.cwEmail = low(d.email);
      d.email = me; d.linkedAt = new Date().toISOString(); d.linkedVia = (provider || "social") + (verified ? "-phone" : "-typed");
      d.providers = Array.from(new Set([...(d.providers || []), provider].filter(Boolean)));
      if (!verified) { d.prevStatus = d.status; d.status = "pending"; d.claimNote = "커뮤니티웰 기존 회원 연결(이름·휴대폰 일치, 본인 확인)"; }
      if (owner) {
        // 새로 만든 계정이 있으면 빈 칸만 채우고 하나로 합쳐요(예전 기록이 기준)
        const o = owner.data;
        for (const k of Object.keys(o)) { if (["id", "email", "emails", "memberships", "role", "status", "aptId", "dong", "ho", "cwId", "prevStatus", "claimNote"].includes(k)) continue; if (empty(d[k]) && !empty(o[k])) d[k] = o[k]; }
        if (!d.dong && o.dong && o.aptId === d.aptId) { d.dong = o.dong; d.ho = o.ho || ""; }
        d.emails = Array.from(new Set([...(d.emails || []), o.email, ...(o.emails || [])].map(low))).filter((e) => e && e !== low(d.email));
        const ms: any[] = [...(d.memberships || [])];
        const addM = (m: any) => { if (!m.aptId || m.aptId === d.aptId || ms.some((x) => x.aptId === m.aptId)) return; ms.push(m); };
        if (o.aptId && o.aptId !== d.aptId) addM({ aptId: o.aptId, role: o.role === "admin" ? "staff" : (o.role || "resident"), affiliation: o.affiliation || "", dong: o.dong || "", ho: o.ho || "", status: o.status === "approved" ? "approved" : "pending", requestedAt: o.createdAt || new Date().toISOString(), from: "cwAuto" });
        (o.memberships || []).forEach(addM); d.memberships = ms;
        if (o.role === "admin") d.role = "admin";
        if (o.termsAt && !d.termsAt) { d.termsAt = o.termsAt; d.termsVer = o.termsVer; }
        d.mergedFrom = [...(d.mergedFrom || []), owner.id]; d.mergedAt = new Date().toISOString();
        target.data = d; await save(target);
        const { error: me3 } = await sb.rpc("merge_users", { keep: target.id, dropid: owner.id });
        if (me3) return json({ error: "merge", detail: me3.message }, 500);
      } else { target.data = d; await save(target); }
      if (!verified) await notifyAdmins(all, `기존 회원 연결 확인 필요: ${d.name || ""} (${names.get(d.aptId) || ""} ${d.dong ? d.dong + "동 " + d.ho + "호" : ""})`, target.id);
      return json({ ok: true, linked: true, verified, id: target.id, apt: names.get(d.aptId) || "", dong: d.dong || "", ho: d.ho || "" });
    }

    // 커뮤니티웰에서 옮겨 온 회원 기록 찾기: 카카오·네이버가 확인해 준 휴대폰이면 바로, 직접 적은 이름·휴대폰이면 관리자 확인 후 이어받기
    if (body.op === "cwFind" || body.op === "cwClaim") {
      const digits = (v: unknown) => { let d = String(v || "").replace(/\D/g, ""); if (d.startsWith("82")) d = "0" + d.slice(2); return d; };
      const um: any = au.user.user_metadata || {};
      const vPhone = digits(um.phone || um.mobile || um.phone_number || au.user.phone || "");
      const tPhone = digits(body.phone); const tName = String(body.name || "").replace(/\s/g, "");
      const all = await users(); const names = await apts();
      const free = all.filter((u) => String(u.id).startsWith("cwu") && !u.data.linkedAt && u.data.status !== "blocked");
      const byV = vPhone.length >= 10 ? free.filter((u) => digits(u.data.phone) === vPhone) : [];
      const byT = tPhone.length >= 10 && tName ? free.filter((u) => digits(u.data.phone) === tPhone && String(u.data.name || "").replace(/\s/g, "") === tName) : [];
      const verified = byV.length > 0; const cands = verified ? byV : byT;
      const mask = (n: string) => n ? n[0] + "O".repeat(Math.max(1, n.length - 1)) : "";
      if (body.op === "cwFind") {
        return json({ verified, list: cands.slice(0, 3).map((u) => ({ id: u.id, name: mask(u.data.name || ""), apt: names.get(u.data.aptId) || "", dong: u.data.dong || "", ho: u.data.ho || "" })) });
      }
      const target = cands.find((u) => u.id === String(body.id || "")); if (!target) return json({ error: "nomatch" }, 404);
      const owner = find(all, me);
      if (owner && owner.id !== target.id) {
        if (owner.data.status === "pending" && !owner.data.cwId) await sb.from("records").delete().eq("col", "users").eq("id", owner.id);
        else return json({ error: "taken" }, 409);
      }
      const d: any = { ...target.data };
      if (!d.cwEmail) d.cwEmail = low(d.email);
      d.email = me; d.linkedAt = new Date().toISOString(); d.linkedVia = provider || "social";
      d.providers = Array.from(new Set([...(d.providers || []), provider].filter(Boolean)));
      if (body.dong) d.dong = String(body.dong).trim(); if (body.ho) d.ho = String(body.ho).trim();
      if (body.terms) { d.termsAt = new Date().toISOString(); d.termsVer = String(body.terms); }
      if (!verified) { d.prevStatus = d.status; d.status = "pending"; d.claimNote = "커뮤니티웰 기존 회원 연결 요청(이름·휴대폰 직접 입력)"; }
      target.data = d; await save(target);
      if (!verified) await notifyAdmins(all, `기존 회원 연결 확인 필요: ${d.name || ""} (${names.get(d.aptId) || ""} ${d.dong ? d.dong + "동 " + d.ho + "호" : ""})`, target.id);
      return json({ ok: true, verified, id: target.id, name: d.name || "", aptId: d.aptId || "", dong: d.dong || "", ho: d.ho || "", status: d.status });
    }

    // 입주민은 가입하면 바로 승인(2026-12-11 방침). 강사·관계자·외부인은 지금처럼 관리자 승인
    if (body.op === "selfApprove") {
      const all = await users(); const u = find(all, me); if (!u) return json({ ok: false, why: "nouser" });
      const d = u.data || {};
      if (d.status !== "pending") return json({ ok: false, why: "not-pending", status: d.status });
      if (d.role !== "resident" || ["trainer", "staff"].includes(d.requestedRole) || d.outsider === true) return json({ ok: false, why: "not-resident" });
      if (!d.aptId || String(d.name || "").trim().length < 2 || String(d.phone || "").replace(/\D/g, "").length < 10) return json({ ok: false, why: "missing" });
      const now = new Date().toISOString();
      d.status = "approved"; d.autoApproved = true; d.approvedAt = now; d.approvedBy = ""; d.updatedAt = now;
      u.data = d; await save(u);
      return json({ ok: true });
    }

    if (body.op === "addApt") {
      const all = await users(); const u = find(all, me); if (!u) return json({ error: "nouser" }, 404);
      const aptId = String(body.aptId || ""); const names = await apts(); if (!names.has(aptId)) return json({ error: "apt" }, 400);
      if (u.data.aptId === aptId || (u.data.memberships || []).some((m: any) => m.aptId === aptId)) return json({ error: "exists" }, 409);
      const role = ["trainer", "staff"].includes(body.role) ? body.role : "resident";
      if (role !== "resident" && !String(body.affiliation || "").trim()) return json({ error: "affiliation" }, 400);
      if (!u.data.aptId) { u.data.aptId = aptId; u.data.dong = String(body.dong || ""); u.data.ho = String(body.ho || ""); if (u.data.status !== "approved") u.data.requestedRole = role; if (body.affiliation) u.data.affiliation = String(body.affiliation).trim(); }
      else {
        u.data.memberships = [...(u.data.memberships || []), { aptId, role, affiliation: String(body.affiliation || "").trim(), dong: String(body.dong || ""), ho: String(body.ho || ""), status: "pending", requestedAt: new Date().toISOString() }];
      }
      await save(u);
      await notifyAdmins(all, `단지 추가 신청: ${u.data.name || ""} → ${names.get(aptId)} (${roleKo(role)}${body.affiliation ? " · " + String(body.affiliation).trim() : ""})`, u.id);
      return json({ ok: true });
    }
    return json({ error: "op" }, 400);
  } catch (e) { return json({ error: "server", detail: String(e) }, 500); }
});
