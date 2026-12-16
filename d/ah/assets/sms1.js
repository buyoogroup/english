/* 문자 발송용 명단 받기 (총괄관리자만)
   관리자 '전체 단지 한눈에' 화면에 칸을 하나 넣어요. 누르면 단지와 대상(미가입만·전체)을 골라
   한 분당 한 줄짜리 엑셀(.xlsx)로 바로 받아요. 받을 때마다 서버에 누가 언제 받았는지 남아요. */
(function () {
  if (window.AHSms) return; window.AHSms = true;
  var esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
  var st = document.createElement('style');
  st.textContent = '.sms1{margin:0 0 14px}.sms1 .sms1-r{display:flex;align-items:center;justify-content:space-between;gap:12px;flex-wrap:wrap}.sms1 p{margin:2px 0 0;color:#5b6475;font-size:14.5px;line-height:1.5;word-break:keep-all}.sms1 .btn{white-space:nowrap}' +
    '.sms1-f label.sl{display:block;font-weight:800;margin:12px 0 6px}.sms1-f select{width:100%;min-height:48px;font:inherit;font-size:16px;border:1.5px solid #d0d5dd;border-radius:12px;padding:0 12px;background:#fff}' +
    '.sms1-f .ch{display:flex;gap:8px;flex-wrap:wrap}.sms1-f .ch label{flex:1;min-width:140px;display:flex;align-items:center;gap:8px;padding:12px 14px;border:1.5px solid #d0d5dd;border-radius:12px;font-weight:700;cursor:pointer}.sms1-f .ch label.on{border-color:#1677d2;background:#eef5fd;color:#175cd3}' +
    '.sms1-f .cnt{margin:12px 0 0;padding:12px 14px;border-radius:12px;background:#f6f8fb;font-size:16px;font-weight:800}.sms1-f .cnt small{display:block;font-weight:600;color:#5b6475;font-size:13.5px;margin-top:2px}' +
    '.sms1-f .agree{display:flex;gap:10px;align-items:flex-start;margin:14px 0 0;padding:12px 14px;border-radius:12px;background:#fff8e6;color:#7a4a00;font-size:14.5px;line-height:1.55;cursor:pointer}.sms1-f .agree input{width:20px;height:20px;margin-top:2px;flex:none}' +
    '.sms1-f .warn{margin:10px 0 0;padding:10px 12px;border-radius:12px;background:#fee4e2;color:#b42318;font-weight:800;font-size:14.5px}' +
    '.sms1-f .go{width:100%;min-height:54px;margin-top:14px;border:0;border-radius:14px;background:#1677d2;color:#fff;font:inherit;font-size:17px;font-weight:800;cursor:pointer}.sms1-f .go:disabled{background:#c5cbd3;cursor:not-allowed}';
  document.head.appendChild(st);

  function me() { try { return (window.Session && Session.get && Session.get()) || (window.App && App.me) || null; } catch (e) { return null; } }
  function boss() { var u = me(); return !!(u && u.role === 'admin' && !u._preview); }
  function tst(m) { try { (window.toast || (window.App && App.toast) || alert)(m); } catch (e) {} }
  function call(b) { if (window.AH && AH.fn) return AH.fn('lite', b); return Promise.reject(new Error('잠시 뒤 다시 해 주세요')); }

  // 화면에 칸 넣기: '전체 단지 한눈에'에서만, 총괄관리자만
  function place() {
    if (!/^#\/admin\/all(\/|$|\?)/.test(location.hash) || !boss()) return;
    var c = document.querySelector('.a-content'); if (!c || c.querySelector('.sms1')) return;
    var after = c.querySelector('section.a6s-todo') || c.querySelector('.a-title-row'); if (!after) return;
    var s = document.createElement('section'); s.className = 'a6s sms1';
    s.innerHTML = '<div class="sms1-r"><div><h2 class="a6s-h" style="margin:0">문자 발송용 명단</h2><p>가입 회원과 프로그램 신청 기록(커뮤니티웰 포함)을 한 분당 한 줄로 받아요.</p></div><button type="button" class="btn primary" data-sms1="open">명단 받기</button></div>';
    after.insertAdjacentElement('afterend', s);
  }
  new MutationObserver(function () { place(); }).observe(document.documentElement, { childList: true, subtree: true });
  window.addEventListener('hashchange', function () { setTimeout(place, 300); });
  document.addEventListener('click', function (e) { var b = e.target && e.target.closest && e.target.closest('[data-sms1="open"]'); if (b) open(b); });

  var S = null;
  function open(btn) {
    if (!boss()) return tst('총괄관리자만 받을 수 있어요');
    btn.disabled = true;
    call({ op: 'smsList' }).then(function (j) {
      btn.disabled = false; S = j; form();
    }).catch(function (e) { btn.disabled = false; tst(e.message || '명단 정보를 불러오지 못했어요'); });
  }
  function form() {
    var opts = '<option value="all">전체 단지 · ' + S.people + '명 (미가입 ' + S.unPeople + '명)</option>' +
      S.summary.map(function (a) { return '<option value="' + esc(a.id) + '">' + esc(a.name) + ' · ' + a.total + '명 (미가입 ' + a.unjoined + '명)</option>'; }).join('');
    var html = '<div class="sms1-f">' +
      '<label class="sl" for="sms1Apt">단지</label><select id="sms1Apt">' + opts + '</select>' +
      '<label class="sl">대상</label><div class="ch"><label class="on"><input type="radio" name="sms1Who" value="unjoined" checked> 아직 가입 안 한 분만</label><label><input type="radio" name="sms1Who" value="all"> 전체</label></div>' +
      '<div class="cnt" id="sms1Cnt"></div>' +
      (S.prev > 0 ? '<div class="warn">이번이 ' + (S.prev + 1) + '번째 받기예요. 받은 기록이 모두 남아요.</div>' : '') +
      '<label class="agree"><input type="checkbox" id="sms1Ok"><span>문자 발송에만 쓰고, 파일을 다른 사람에게 넘기거나 단체방에 올리지 않겠습니다. 유출되면 받은 사람이 책임지며, 누가 언제 받았는지 기록이 남습니다.</span></label>' +
      '<button type="button" class="go" id="sms1Go" disabled>엑셀로 받기</button></div>';
    openModal('문자 발송용 명단 받기', html);
    var box = document.querySelector('.sms1-f'); if (!box) return;
    var sel = box.querySelector('#sms1Apt'), ok = box.querySelector('#sms1Ok'), go = box.querySelector('#sms1Go');
    function who() { var r = box.querySelector('input[name="sms1Who"]:checked'); return r ? r.value : 'unjoined'; }
    function cnt() {
      var a = sel.value, w = who(), n;
      if (a === 'all') n = w === 'unjoined' ? S.summary.reduce(function (t, x) { return t + x.unjoined; }, 0) : S.summary.reduce(function (t, x) { return t + x.total; }, 0);
      else { var x = S.summary.find(function (y) { return y.id === a; }) || { total: 0, unjoined: 0 }; n = w === 'unjoined' ? x.unjoined : x.total; }
      box.querySelector('#sms1Cnt').innerHTML = n + '줄 받기' + (a === 'all' ? '<small>두 단지에 신청한 분은 단지마다 한 줄씩 나와요</small>' : '');
      go.disabled = !ok.checked || !n;
    }
    box.addEventListener('change', function (e) {
      if (e.target.name === 'sms1Who') box.querySelectorAll('.ch label').forEach(function (l) { l.classList.toggle('on', l.querySelector('input').checked); });
      cnt();
    });
    cnt();
    go.addEventListener('click', function () {
      go.disabled = true; go.textContent = '만드는 중…';
      var a = sel.value, w = who();
      call({ op: 'smsList', mode: 'get', apt: a, only: w }).then(function (j) {
        var aname = a === 'all' ? '전체단지' : ((S.summary.find(function (y) { return y.id === a; }) || {}).name || '단지').replace(/\s+/g, '');
        var d = (j.at || new Date().toISOString()).slice(0, 10).replace(/-/g, '');
        save(xlsx(j, a === 'all' ? '전체 단지' : (S.summary.find(function (y) { return y.id === a; }) || {}).name, w), '아파트홈_문자명단_' + aname + '_' + (w === 'unjoined' ? '미가입' : '전체') + '_' + d + '.xlsx');
        try { closeModal(); } catch (e) {}
        tst(j.rows.length + '줄을 엑셀로 받았어요' + (j.nth > 1 ? ' (' + j.nth + '번째 받기)' : ''));
      }).catch(function (e) { go.disabled = false; go.textContent = '엑셀로 받기'; tst(e.message || '받지 못했어요. 잠시 뒤 다시 해 주세요'); });
    });
  }

  function save(blob, name) {
    var a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name;
    document.body.appendChild(a); a.click();
    setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 4000);
  }

  // ── 엑셀(.xlsx) 만들기: 압축 없이 묶어요(외부 프로그램 없이 휴대폰·PC 모두 열려요) ──
  function xlsx(j, aptLabel, w) {
    var X = function (s) { return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); };
    var col = function (i) { var s = ''; i++; while (i) { var m = (i - 1) % 26; s = String.fromCharCode(65 + m) + s; i = Math.floor((i - 1) / 26); } return s; };
    function sheet(head, data, widths) {
      var all = [head].concat(data);
      var xml = all.map(function (r, ri) { return '<row r="' + (ri + 1) + '">' + r.map(function (v, ci) { var ref = col(ci) + (ri + 1), s = ri === 0 ? ' s="1"' : ''; return typeof v === 'number' ? '<c r="' + ref + '"' + s + '><v>' + v + '</v></c>' : '<c r="' + ref + '" t="inlineStr"' + s + '><is><t>' + X(v) + '</t></is></c>'; }).join('') + '</row>'; }).join('');
      return '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><sheetViews><sheetView workbookViewId="0"><pane ySplit="1" topLeftCell="A2" activePane="bottomLeft" state="frozen"/></sheetView></sheetViews><cols>' +
        widths.map(function (v, i) { return '<col min="' + (i + 1) + '" max="' + (i + 1) + '" width="' + v + '" customWidth="1"/>'; }).join('') + '</cols><sheetData>' + xml + '</sheetData>' +
        (data.length ? '<autoFilter ref="A1:' + col(head.length - 1) + all.length + '"/>' : '') + '</worksheet>';
    }
    var H = ['단지', '이름', '전화번호', '동', '호', '구분', '아파트홈 가입', '신청 횟수', '최근 신청일', '기록 출처'];
    var rows = j.rows.map(function (r) { return [r.apt, r.name, r.phone, r.dong, r.ho, r.kind, r.joined ? '가입' : '미가입', Number(r.n) || 0, r.last, r.src]; });
    var by = {}; j.rows.forEach(function (r) { var b = by[r.apt] || (by[r.apt] = [0, 0, 0]); b[0]++; r.joined ? b[1]++ : b[2]++; });
    var sum = Object.keys(by).map(function (k) { return [k, by[k][0], by[k][1], by[k][2]]; });
    sum.push(['합계', j.rows.length, j.rows.filter(function (r) { return r.joined; }).length, j.rows.filter(function (r) { return !r.joined; }).length]);
    sum.push(['', '', '', '']);
    sum.push(['범위: ' + (aptLabel || '') + ' · ' + (w === 'unjoined' ? '아직 가입 안 한 분만' : '전체'), '', '', '']);
    var kst = ''; try { kst = new Date(j.at).toLocaleString('ko-KR', { timeZone: 'Asia/Seoul', hour12: false }); } catch (e) { kst = String(j.at || ''); }
    sum.push(['받은 사람: ' + (j.by || '') + ' · ' + kst + ' · ' + j.nth + '번째 받기', '', '', '']);
    sum.push(['문자 발송에만 쓰고 다른 곳에 넘기지 마세요. 받은 기록이 남습니다.', '', '', '']);
    var sheets = [['요약', sheet(['단지', '줄 수', '아파트홈 가입', '미가입'], sum, [48, 9, 14, 10])], ['명단', sheet(H, rows, [24, 10, 15, 7, 7, 7, 12, 9, 12, 18])]];
    var F = {};
    F['[Content_Types].xml'] = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/>' + sheets.map(function (s, i) { return '<Override PartName="/xl/worksheets/sheet' + (i + 1) + '.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>'; }).join('') + '</Types>';
    F['_rels/.rels'] = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/></Relationships>';
    F['xl/workbook.xml'] = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><sheets>' + sheets.map(function (s, i) { return '<sheet name="' + s[0] + '" sheetId="' + (i + 1) + '" r:id="rId' + (i + 1) + '"/>'; }).join('') + '</sheets></workbook>';
    F['xl/_rels/workbook.xml.rels'] = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">' + sheets.map(function (s, i) { return '<Relationship Id="rId' + (i + 1) + '" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet' + (i + 1) + '.xml"/>'; }).join('') + '<Relationship Id="rId' + (sheets.length + 1) + '" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/></Relationships>';
    F['xl/styles.xml'] = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><fonts count="2"><font><sz val="11"/><name val="맑은 고딕"/></font><font><b/><sz val="11"/><name val="맑은 고딕"/></font></fonts><fills count="3"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill><fill><patternFill patternType="solid"><fgColor rgb="FFE8F1FB"/></patternFill></fill></fills><borders count="1"><border/></borders><cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs><cellXfs count="2"><xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/><xf numFmtId="0" fontId="1" fillId="2" borderId="0" xfId="0" applyFont="1" applyFill="1"/></cellXfs><cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles></styleSheet>';
    sheets.forEach(function (s, i) { F['xl/worksheets/sheet' + (i + 1) + '.xml'] = s[1]; });
    var enc = new TextEncoder(), T = new Uint32Array(256);
    for (var n = 0; n < 256; n++) { var c = n; for (var k = 0; k < 8; k++) c = c & 1 ? 0xEDB88320 ^ (c >>> 1) : c >>> 1; T[n] = c >>> 0; }
    var crc = function (b) { var c = 0xFFFFFFFF; for (var i = 0; i < b.length; i++) c = T[(c ^ b[i]) & 255] ^ (c >>> 8); return (c ^ 0xFFFFFFFF) >>> 0; };
    var parts = [], cent = [], off = 0, names = Object.keys(F);
    names.forEach(function (name) {
      var nb = enc.encode(name), db = enc.encode(F[name]), cr = crc(db);
      var h = new DataView(new ArrayBuffer(30)); h.setUint32(0, 0x04034b50, true); h.setUint16(4, 20, true); h.setUint16(6, 0x0800, true); h.setUint32(14, cr, true); h.setUint32(18, db.length, true); h.setUint32(22, db.length, true); h.setUint16(26, nb.length, true);
      parts.push(new Uint8Array(h.buffer), nb, db);
      var cd = new DataView(new ArrayBuffer(46)); cd.setUint32(0, 0x02014b50, true); cd.setUint16(4, 20, true); cd.setUint16(6, 20, true); cd.setUint16(8, 0x0800, true); cd.setUint32(16, cr, true); cd.setUint32(20, db.length, true); cd.setUint32(24, db.length, true); cd.setUint16(28, nb.length, true); cd.setUint32(42, off, true);
      cent.push(new Uint8Array(cd.buffer), nb); off += 30 + nb.length + db.length;
    });
    var cs = cent.reduce(function (t, x) { return t + x.length; }, 0), e = new DataView(new ArrayBuffer(22));
    e.setUint32(0, 0x06054b50, true); e.setUint16(8, names.length, true); e.setUint16(10, names.length, true); e.setUint32(12, cs, true); e.setUint32(16, off, true);
    return new Blob(parts.concat(cent, [new Uint8Array(e.buffer)]), { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
  }
  window.AHSmsXlsx = xlsx;
})();
