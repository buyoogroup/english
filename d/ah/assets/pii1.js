// 관리자 화면 휴대폰 번호 가리기: 화면에는 010-****-1234로 보여 주고, 누르면 그 번호만 보여요.
// 여러 명 번호를 한꺼번에 복사할 때는 한 번 더 확인하고, 누가 언제 몇 명을 보고 복사했는지 남겨요.
(function () {
  if (!window.App || window.AHPii) return; window.AHPii = 1;
  const st = document.createElement('style');
  st.textContent = `.ph-m{display:inline;border:0;background:none;padding:0;margin:0;font:inherit;color:inherit;cursor:pointer;border-bottom:1px dashed #98a2b3;white-space:nowrap}.ph-m.on{border-bottom-color:transparent}`;
  document.head.appendChild(st);
  const RX = /01[016789]-?\d{3,4}-?\d{4}/g, RT = /01[016789]-?\d{3,4}-?\d{4}/;
  // 이메일도 같은 방식으로 가려요(예: pa***@kakao.com)
  const AX = /01[016789]-?\d{3,4}-?\d{4}|[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/g, AT = /01[016789]-?\d{3,4}-?\d{4}|[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/;
  const isMail = (v) => v.includes('@');
  const maskMail = (v) => { const [a, d] = v.split('@'); return a.slice(0, 2) + '***@' + d; };
  const mask = (p) => { const d = p.replace(/\D/g, ''); return d.slice(0, 3) + '-****-' + d.slice(-4); };
  const fmt = (p) => { const d = p.replace(/\D/g, ''); return d.length === 11 ? d.replace(/(\d{3})(\d{4})(\d{4})/, '$1-$2-$3') : d.replace(/(\d{3})(\d{3})(\d{4})/, '$1-$2-$3'); };
  const on = () => /^#\/admin/.test(location.hash || '');
  const meU = () => (window.Session && Session.get && Session.get()) || {};
  const isBoss = () => { const m = meU(); return m.role === 'admin' && (!window.isAdmin || isAdmin(m)); };
  const isOpU = () => { const m = meU(); return m.role === 'admin' || m.role === 'staff' || (m.memberships || []).some((x) => x.role === 'staff' && x.status === 'approved'); };
  // 기록은 모아서 한 번에 보내요
  let Q = [], t = 0;
  const log = (act, n, what) => { Q.push({ act, n, what: String(what || '').slice(0, 60), page: (location.hash || '').slice(0, 40), at: new Date().toISOString() }); clearTimeout(t); t = setTimeout(flush, 1500); };
  const flush = () => { if (!Q.length || !window.AH || !AH.fn) return; const L = Q.splice(0, 50); AH.fn('lite', { op: 'piiLog', list: L }).catch(() => {}); };
  window.addEventListener('pagehide', flush);
  const SKIP = 'input,textarea,select,script,style,.ph-m,.no-mask,code';
  function scan(root) {
    if (!on() || !root) return;
    const w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, { acceptNode: (n) => (AT.test(n.nodeValue) && !(n.parentElement && n.parentElement.closest(SKIP)) ? NodeFilter.FILTER_ACCEPT : NodeFilter.FILTER_REJECT) });
    const nodes = []; let n; while ((n = w.nextNode())) nodes.push(n);
    nodes.forEach((node) => {
      const s = node.nodeValue; AX.lastIndex = 0; const frag = document.createDocumentFragment(); let i = 0, m;
      while ((m = AX.exec(s))) { if (m.index > i) frag.appendChild(document.createTextNode(s.slice(i, m.index))); const b = document.createElement('span'); b.className = 'ph-m'; const ml = isMail(m[0]); b.dataset.ph = ml ? m[0] : fmt(m[0]); b.textContent = ml ? maskMail(m[0]) : mask(m[0]); b.title = ml ? '눌러서 이메일 보기' : '눌러서 번호 보기'; frag.appendChild(b); i = m.index + m[0].length; }
      if (i < s.length) frag.appendChild(document.createTextNode(s.slice(i)));
      node.parentNode.replaceChild(frag, node);
    });
    AX.lastIndex = 0;
  }
  let busy = 0;
  const run = () => { busy = 0; try { document.querySelectorAll('.a-content, #modal .modal-body, #modal .sheet-body, #modal').forEach((r) => scan(r)); } catch (e) {} };
  new MutationObserver(() => { if (!busy && on()) { busy = 1; requestAnimationFrame(run); } }).observe(document.body, { childList: true, subtree: true, characterData: true });
  // 가린 번호를 누르면 그 번호만 보여 줘요(전화 걸기 링크 안에 있으면 그대로 전화가 걸려요)
  document.addEventListener('click', (e) => {
    const b = e.target && e.target.closest && e.target.closest('.ph-m'); if (!b || b.classList.contains('on')) return;
    if (b.closest('a[href^="tel:"]')) { log('call', 1, b.dataset.ph.slice(-4)); return; }
    e.preventDefault(); e.stopPropagation(); b.textContent = b.dataset.ph; b.classList.add('on'); log('view', 1, b.dataset.ph.slice(-4));
  }, true);
  // 번호를 여러 개 한꺼번에 복사할 때: 관리자만, 한 번 더 확인하고 기록을 남겨요
  const wrap = () => {
    const ACT = App.ACT || {}; if (!ACT.copyText || ACT.copyText.__pii) return;
    const orig = ACT.copyText;
    ACT.copyText = function (el) {
      const txt = (el && el.dataset && el.dataset.text) || ''; const nums = txt.match(RX) || [];
      if (nums.length >= 2) {
        if (!isOpU()) { if (window.toast) toast('여러 명 연락처 복사는 관리자만 할 수 있어요'); return; }
        if (!confirm(`연락처 ${nums.length}명을 복사해요.\n수업 안내 말고 다른 곳에 쓰거나 다른 사람에게 넘기면 안 돼요.\n누가 언제 복사했는지 기록이 남아요. 복사할까요?`)) return;
        log('copy', nums.length, (el.textContent || '').trim().slice(0, 40));
      }
      return orig.apply(this, arguments);
    };
    ACT.copyText.__pii = 1;
  };
  wrap(); setTimeout(wrap, 1500); setTimeout(wrap, 5000);
  window.AHPiiBoss = isBoss;
})();
