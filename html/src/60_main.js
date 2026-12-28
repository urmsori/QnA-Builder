// ---------- 명령, 명령 창, LLM과 MCP 설정, 글쇠, 시작 ----------
function selDef() { var i = U.sel == null ? -1 : indexOfDef(W.defs, U.sel); return i < 0 ? null : W.defs[i]; }
function selSent() { var d = selDef(); return d && U.selSent >= 0 && U.selSent < d.sents.length ? plain(sentBody(d.sents[U.selSent])) : null; }
function q(s) { return '「' + s + '」'; }
function onSent(fn) { var d = selDef(), s = selSent(); if (d && s != null) fn('정의 ' + q(d.name) + '의 정의 문장 ' + q(s), d); }

var CMD = {
  candLevel: function () { var d = selDef(); if (d) say('정의 트리 레벨 ' + d.level + '의 정의 문장 전체에서 고유어를 뽑아봐.' + SUF); },
  candDef: function () { var d = selDef(); if (d) say('정의 ' + q(d.name) + '의 정의 문장에서 고유어를 뽑아봐.' + SUF); },
  candSent: function () { onSent(function (p) { say(p + '에서 고유어를 뽑아봐.' + SUF); }); },
  recheck: function () { afterTree(); U.panes.bottom = true; U.btab = 'check'; renderAll(); },
  handOver: function () { if (U.sugg.length) say('정의 트리 점검 도구의 제안을 보고 수정하거나 질문해 줘.', { sugg: true }); },
  link: function (fromCmd) {
    if (!U.missing) { if (fromCmd) showNote('빠진 링크가 없습니다.'); return; }
    if (U.busy) { showNote(BUSY_NOTE); return; }
    cancelEdit(); pushUndo('링크 걸기');
    var n = linkAll(W.defs);
    changed(); showNote('링크 ' + n + '개를 걸었습니다.'); renderAll();
  },
  restartNow: function () {
    if (U.busy) return;
    disarm('restart');
    var had = W.turns.length > 0;
    W.turns = []; U.log = [];
    if (had) changed(false);
    if (W.defs.length) U.log.push({ k: 'note', text: '문답을 비웠습니다. 정의 트리는 그대로 있습니다.' });
    renderAll();
  },
  askMissing: function () { var d = selDef(); if (d) say('정의 ' + q(d.name) + '에 빠진 내용이 있는지 질문해 줘.'); },
  suggest: function () { var d = selDef(); if (d) say('정의 ' + q(d.name) + '에 적을 내용을 제안해 줘.'); },
  renameAsk: function () { var d = selDef(); if (d) { var t = '정의 ' + q(d.name) + '의 정의 이름을 「」로 바꿔 줘.'; fillSay(t, t.lastIndexOf('「」') + 1); } },
  rewrite: function () { onSent(function (p) { say(p + '을 다시 작성해 줘.'); }); },
  split: function () { onSent(function (p) { say(p + '을 한 가지씩 둘로 나눠 줘.'); }); },
  moveAsk: function () { onSent(function (p) { var t = p + '을 정의 「」 아래로 옮겨 줘.'; fillSay(t, t.lastIndexOf('「」') + 1); }); },
  addLink: function () { onSent(function (p) { say(p + '에서 다른 정의를 가리키는 말에 링크를 추가해 줘.'); }); },
  delSent: function () {
    if (U.busy) { showNote(BUSY_NOTE); return; }
    onSent(function (p, d) {
      cancelEdit(); pushUndo('정의 문장 삭제');
      d.sents.splice(U.selSent, 1); U.selSent = -1; U.menu = false;
      addUserTurn(p + '을 삭제했습니다.');
      changed(); renderAll(); scrollLog(true);
    });
  }
};
// 명령 목록 (적은 차례대로 보인다)
var COMMANDS = [
  { n: '고유어 뽑기: 고른 정의의 정의 트리 레벨', need: 'def', run: CMD.candLevel },
  { n: '고유어 뽑기: 고른 정의', need: 'def', run: CMD.candDef },
  { n: '고유어 뽑기: 고른 정의 문장', need: 'sent', run: CMD.candSent },
  { n: '정의 트리 점검', run: CMD.recheck },
  { n: '정의 트리 점검: 제안을 문답 빌더에게 넘기기', run: CMD.handOver },
  { n: '링크 걸기: 빠진 링크를 모두 채우기', run: function () { CMD.link(true); } },
  { n: '되돌리기: 정의 트리를 바로 앞으로', run: function () { undo(); } },
  { n: '다시 받기: 마지막 답을 버리고 같은 말로 다시', off: function () { return U.last ? '' : '다시 받을 답이 없습니다'; }, run: function () { redo(); } },
  { n: '문답 새로 시작: 정의 트리는 그대로 두고 문답만 비우기', run: CMD.restartNow },
  { n: '빠진 내용 질문: 고른 정의', need: 'def', run: CMD.askMissing },
  { n: '제안 받기: 고른 정의', need: 'def', run: CMD.suggest },
  { n: '제안 요청', run: function () { say('제안해 줘'); } },
  { n: '정의 이름 변경: 고른 정의', need: 'def', run: CMD.renameAsk },
  { n: '정의 문장 재작성: 고른 정의 문장', need: 'sent', run: CMD.rewrite },
  { n: '정의 문장을 한 가지씩 둘로 나누기: 고른 정의 문장', need: 'sent', run: CMD.split },
  { n: '정의 문장을 다른 정의 아래로 이동: 고른 정의 문장', need: 'sent', run: CMD.moveAsk },
  { n: '정의 문장 삭제: 고른 정의 문장', need: 'sent', run: CMD.delSent },
  { n: '다음 정의 트리 레벨로 이동', run: function () { say('다음 정의 트리 레벨로 이동해 줘.'); } },
  { n: '겹치는 정의 문장 찾기', run: function () { say('겹치는 정의 문장을 찾아 줘.'); } },
  { n: '정의 문장을 한 가지씩 나누기: 정의 트리 전체', run: function () { say('한 가지보다 많이 적은 정의 문장을 찾아 한 가지씩 나눠 줘.'); } },
  { n: '최상위 정의의 첫 정의 문장부터 재작성', run: function () { say('최상위 정의의 첫 정의 문장부터 다시 작성해 줘.'); } },
  { n: '빌드 산출물 제작', run: function () { say('빌드 산출물을 제작해 줘.'); } },
  { n: '저장 (Ctrl+S)', show: function () { return saveFeature(); }, run: function () { saveUnit(); } },
  { n: '새 정의 트리', show: function () { return saveFeature() && listOpen(); }, run: function () { newTree(); } },
  { n: '폴더 열기', show: function () { return FS.can && !CL.inside; }, run: function () { dirPick(!FS.dir && !!FS.stored); } },
  { n: '저장 모양 바꾸기: 파일 하나와 여러 파일', show: function () { return saveFeature() && listOpen() && !CONF; }, run: function () { toggleMany(); } },
  { n: '내보내기: 정의 트리 (정의_트리.md)', run: function () { exportTree(); } },
  { n: '내보내기: 여러 파일 정의 트리 (정의_트리.zip)', show: function () { return !CL.inside; }, run: function () { exportMany(); } },
  { n: '내보내기: 작업 전체 (문답, 정의 트리, 사용자의 자료, 빌드 산출물)', run: function () { exportWork(); } },
  { n: '가져오기: 정의 트리 파일 또는 작업 파일', run: function () { importPick('tree'); } },
  { n: '가져오기: 빌드 산출물 파일', run: function () { importPick('out'); } },
  { n: '프로젝트 파일 보기: zip 파일 열기', run: function () { pvPickZip(); } },
  { n: '프로젝트 파일 보기: 폴더 열기', run: function () { pvPickFolder(); } },
  { n: '프로젝트 파일 보기: 닫기', show: function () { return !!PV.files; }, run: function () { pvClose(); } },
  { n: 'LLM과 MCP 설정', show: function () { return !CL.inside; }, run: function () { openSettings(); } }
];

// ---------- 창 ----------
function closeWin(noFocus) {
  if (!E.veil) return;
  var v = E.veil, onClose = v._onClose, back = v._back;
  E.veil = null;
  if (v.parentNode) v.parentNode.removeChild(v);
  if (onClose) onClose();
  if (!noFocus && back && back.isConnected) { try { back.focus(); } catch (e) {} }
}
function openWin(win, onClose) {
  closeWin(true);
  var v = el('div', { cls: 'qb-veil' }, win);
  v._onClose = onClose; v._back = doc.activeElement && BOX.contains(doc.activeElement) ? doc.activeElement : null;
  v.addEventListener('mousedown', function (e) { if (e.target === v) { e.preventDefault(); closeWin(); } });
  BOX.appendChild(v); E.veil = v;
  return v;
}
// 명령 창
function openCmd() {
  var inp = el('input', { cls: 'qb-cmdin', type: 'text', placeholder: '명령 이름을 적으세요', 'aria-label': '명령 이름', role: 'combobox', 'aria-expanded': 'true', autocomplete: 'off', spellcheck: 'false' });
  var list = el('div', { cls: 'qb-cmds', role: 'listbox' }), shown = [], at = 0;
  function why(c) {
    if (c.need === 'def' && !selDef()) return '정의를 먼저 고르세요';
    if (c.need === 'sent' && selSent() == null) return '정의 문장을 먼저 고르세요';
    if (c.off) return c.off();
    return '';
  }
  function run(c) { if (why(c)) return; closeWin(true); c.run(); }
  function draw() {
    var f = inp.value.trim().toLowerCase();
    shown = COMMANDS.filter(function (c) { return (!c.show || c.show()) && c.n.toLowerCase().indexOf(f) >= 0; });
    if (at >= shown.length) at = Math.max(0, shown.length - 1);
    clear(list);
    shown.forEach(function (c, i) {
      var w = why(c), row = el('div', { cls: 'qb-cmd' + (i === at ? ' qb-cur' : '') + (w ? ' qb-off' : ''), role: 'option', 'aria-selected': String(i === at), 'aria-disabled': w ? 'true' : null },
        el('span', { text: c.n }), w ? el('span', { cls: 'qb-why', text: w }) : null);
      row.addEventListener('mousedown', function (e) { e.preventDefault(); });
      row.addEventListener('click', function () { run(c); });
      row.addEventListener('mousemove', function () { if (at !== i) { at = i; draw(); } });
      list.appendChild(row);
    });
    if (!shown.length) list.appendChild(el('div', { cls: 'qb-empty', text: '맞는 명령이 없습니다' }));
    var cur = shown.length ? list.children[at] : null;
    if (cur && cur.scrollIntoView) cur.scrollIntoView({ block: 'nearest' });
  }
  inp.addEventListener('input', function () { at = 0; draw(); });
  inp.addEventListener('keydown', function (e) {
    if (e.key === 'ArrowDown') { e.preventDefault(); if (shown.length) { at = (at + 1) % shown.length; draw(); } }
    else if (e.key === 'ArrowUp') { e.preventDefault(); if (shown.length) { at = (at - 1 + shown.length) % shown.length; draw(); } }
    else if (e.key === 'Enter' && !composing(e)) { e.preventDefault(); if (shown[at]) run(shown[at]); }
  });
  openWin(el('div', { cls: 'qb-win', role: 'dialog', 'aria-label': '명령 찾기' }, inp, list));
  draw(); inp.focus();
}

// LLM과 MCP 설정
function field(label, input) { return el('label', { cls: 'qb-f' }, el('span', { text: label }), input); }
function bind(input, key) {
  input.value = CFG[key];
  input.addEventListener('input', function () { CFG[key] = input.value; renderStatus(); });
  return input;
}
function check(label, key) {
  var c = el('input', { type: 'checkbox' });
  c.checked = !!CFG[key];
  c.addEventListener('change', function () { CFG[key] = c.checked; });
  return el('label', { cls: 'qb-chk' }, c, el('span', { text: label }));
}
function renderSettingsStatus() { if (E.mcpStatus && E.mcpStatus.isConnected) E.mcpStatus.textContent = MCP.status; }
function openSettings() {
  if (CL.inside) return;
  if (E.veil && E.veil._settings) return;
  var url = bind(el('input', { type: 'text', placeholder: 'http://llm.example/v1', autocomplete: 'off', spellcheck: 'false', inputmode: 'url' }), 'url');
  var effort = bind(el('input', { type: 'text', placeholder: '보내지 않음', list: 'qb-effort', autocomplete: 'off' }), 'effort');
  var dl = el('datalist', { id: 'qb-effort' });
  ['none', 'minimal', 'low', 'medium', 'high', 'xhigh', 'max'].forEach(function (v) { dl.appendChild(el('option', { value: v })); });
  var rows = el('div'), json = el('textarea', { cls: 'qb-json', rows: '7', spellcheck: 'false' }), msg = el('div', { cls: 'qb-msgline', 'aria-live': 'polite' });
  E.mcpStatus = el('div', { cls: 'qb-sub', text: MCP.status });
  function syncJson() { json.value = mcpJsonText(); }
  function drawRows() {
    clear(rows);
    CFG.mcp.forEach(function (m, i) {
      var auth = m.headers.Authorization, raw = !!auth && !/^Bearer /.test(auth);
      var name = el('input', { cls: 'qb-mname', type: 'text', 'aria-label': 'MCP 이름', autocomplete: 'off' }); name.value = m.name;
      var u = el('input', { cls: 'qb-murl', type: 'text', placeholder: 'http://mcp.example/mcp', 'aria-label': 'MCP 주소', autocomplete: 'off', spellcheck: 'false' }); u.value = m.url;
      var tok = el('input', { cls: 'qb-mtok', type: 'password', placeholder: '토큰', 'aria-label': 'MCP 토큰', autocomplete: 'off' });
      tok.value = auth == null ? '' : raw ? auth : auth.replace(/^Bearer /, '');
      name.addEventListener('input', function () { m.name = name.value; syncJson(); });
      u.addEventListener('input', function () { m.url = u.value; syncJson(); });
      tok.addEventListener('input', function () {
        if (!tok.value) delete m.headers.Authorization; else m.headers.Authorization = raw ? tok.value : 'Bearer ' + tok.value;
        syncJson();
      });
      rows.appendChild(el('div', { cls: 'qb-mrow' }, name, u, tok, B('삭제', function () { CFG.mcp.splice(i, 1); drawRows(); syncJson(); }, { cls: 'qb-mdel', k: 'mdel-' + i })));
    });
  }
  function apply() {
    var r;
    try { r = readMcpJson(json.value); } catch (e) { msg.textContent = 'mcp.json을 읽지 못했습니다. JSON인지 확인해 주세요.'; return; }
    CFG.mcp = r.list; drawRows();
    msg.textContent = 'MCP ' + r.list.length + '개를 읽었습니다.' + (r.skipped ? ' 명령으로 띄우는 MCP ' + r.skipped + '개는 브라우저에서 쓸 수 없어 뺐습니다.' : '') + (r.hasVar ? ' headers에 ${input:…}이 있으면 토큰으로 바꿔 적어 주세요.' : '');
  }
  drawRows(); syncJson();
  var win = el('div', { cls: 'qb-win qb-setwin', role: 'dialog', 'aria-label': 'LLM과 MCP 설정' },
    el('div', { cls: 'qb-winhead' }, el('span', { text: 'LLM과 MCP 설정' }), B('닫기', function () { closeWin(); }, { k: 'setclose' })),
    el('div', { cls: 'qb-winbody' },
      field('주소 (OpenAI 호환 형식)', url),
      field('모델', bind(el('input', { type: 'text', autocomplete: 'off', spellcheck: 'false' }), 'model')),
      field('키 (없으면 비움)', bind(el('input', { type: 'password', autocomplete: 'off' }), 'key')),
      check('키와 MCP 토큰을 이 브라우저에 기억', 'remember'),
      check('답을 조금씩 받기 (stream)', 'stream'),
      el('div', { cls: 'qb-sec', text: 'LLM에 함께 보내는 값 (비우면 보내지 않음)' }),
      el('div', { cls: 'qb-grid' },
        field('추론 (reasoning_effort)', effort),
        field('temperature', bind(el('input', { type: 'text', placeholder: '보내지 않음', inputmode: 'decimal', autocomplete: 'off' }), 'temperature')),
        field('top_p', bind(el('input', { type: 'text', placeholder: '보내지 않음', inputmode: 'decimal', autocomplete: 'off' }), 'top_p')),
        field('max_tokens', bind(el('input', { type: 'text', placeholder: '보내지 않음', inputmode: 'numeric', autocomplete: 'off' }), 'max_tokens'))),
      dl,
      field('그 밖의 값 (JSON. 요청에 그대로 합침)', bind(el('textarea', { cls: 'qb-json', rows: '2', style: 'min-height:52px', spellcheck: 'false', placeholder: '{"chat_template_kwargs": {"enable_thinking": false}}' }), 'extra')),
      el('div', { cls: 'qb-sec', text: 'MCP' }),
      E.mcpStatus,
      rows,
      el('div', { cls: 'qb-btnrow' },
        B('MCP 추가', function () {
          var n = 1; while (CFG.mcp.some(function (m) { return m.name === 'mcp' + n; })) n++;
          CFG.mcp.push({ name: 'mcp' + n, url: '', headers: {} }); drawRows(); syncJson();
          var last = rows.lastChild && rows.lastChild.querySelector('.qb-murl'); if (last) last.focus();
        }, { k: 'madd' }),
        B('mcp.json 파일 열기', function () { pickFiles(false, function (fs) { fs[0].text().then(function (t) { json.value = t.replace(/^\uFEFF/, ''); apply(); }); }); }, { k: 'mopen' })),
      field('mcp.json (VSCode 형식. 붙여 넣고 적용을 누르면 위 목록이 바뀜)', json),
      el('div', { cls: 'qb-btnrow' }, B('mcp.json 적용', apply, { k: 'mapply' })),
      msg),
    el('div', { cls: 'qb-winfoot', text: '설정은 이 브라우저에만 남고 페이지에는 적히지 않습니다.' }));
  win.addEventListener('keydown', function (e) {
    if (e.key === 'Enter' && !composing(e) && e.target.tagName === 'INPUT' && e.target.type !== 'checkbox') { e.preventDefault(); closeWin(true); E.say.focus(); }
  });
  var v = openWin(win, function () { saveCfg(); E.mcpStatus = null; renderAll(); });
  v._settings = true;
  url.focus();
}

// ---------- 글쇠 ----------
function onKey(e) {
  var a = doc.activeElement;
  if (a && a !== doc.body && a !== doc.documentElement && !BOX.contains(a)) return;
  var mod = e.ctrlKey || e.metaKey;
  if (mod && e.shiftKey && !e.altKey && (e.key === 'P' || e.key === 'p')) { e.preventDefault(); e.stopPropagation(); openCmd(); return; }
  if (mod && !e.shiftKey && !e.altKey && (e.key === 's' || e.key === 'S')) { if (saveFeature()) { e.preventDefault(); e.stopPropagation(); saveUnit(); } return; }
  if (e.key === 'Escape') {
    if (E.veil) { e.preventDefault(); e.stopPropagation(); closeWin(); }
    else if (U.menu) { e.preventDefault(); U.menu = false; renderBody(); var b = E.body.querySelector('.qb-bulb'); if (b) b.focus(); }
    else if (U.editing || composing(e)) return;
    else if (disarmAll()) renderAll();
    else if (U.busy) { e.preventDefault(); stopSend(); }
  }
}

// ---------- 시작 ----------
function becomeOutside() {
  dirInit();
  renderAll();
  if (!CFG.url.trim()) openSettings();
}
function initClaude() {
  CL.ready = Promise.resolve().then(function () { return window.claude.use('sample'); }).catch(function () { return null; }).then(function (s) {
    if (typeof s === 'function') { CL.sample = s; return s; }
    CL.inside = false; becomeOutside(); return null;
  });
  CL.dlReady = Promise.resolve().then(function () { return window.claude.use('downloads'); }).catch(function () { return null; }).then(function (d) { CL.downloads = d || null; return CL.downloads; });
  var hot = window.claude.hot;
  if (!hot) return;
  try {
    if (hot.ready) Promise.resolve(typeof hot.ready === 'function' ? hot.ready() : hot.ready).then(function (prev) {
      if (!prev || typeof prev !== 'object' || !(Array.isArray(prev.defs) || Array.isArray(prev.turns))) return;
      var w = readWork(prev, emptyWork());
      W.turns = w.turns; W.defs = w.defs; W.mats = w.mats; W.cands = w.cands; W.outs = w.outs;
      U.log = W.turns.map(function (t) { return { k: 'turn', t: t }; });
      U.last = null;
      afterTree(); saveWork(); renderAll();
    }).catch(function () {});
    var snap = function () { return workFile(); };
    if (typeof hot.snapshot === 'function') hot.snapshot(snap); else hot.snapshot = snap;
  } catch (e) {}
}
function init() {
  loadWork(); loadCfg();
  try { var sz = JSON.parse(lsGet(KEY_LAYOUT) || 'null'); if (sz) ['left', 'chat', 'bottom'].forEach(function (k) { if (typeof sz[k] === 'number' && sz[k] > 0) U.size[k] = sz[k]; }); } catch (e) {}
  U.edit = lsGet(KEY_VIEW) === 'edit';
  U.log = W.turns.map(function (t) { return { k: 'turn', t: t }; });
  afterTree();
  if (!CL.inside) dirInit();
  mount();
  pvInit();
  renderAll(); sizeSay(); scrollLog(true);
  if (CL.inside) initClaude();
  else {
    if (CONF && CF.pageId) cfList();
    if (!CFG.url.trim()) openSettings();
  }
  // 웹 페이지 파일의 화면은 처음 열릴 때 초점을 말 적는 칸에 둔다
  if (!CONF) focusSay();
}
init();
