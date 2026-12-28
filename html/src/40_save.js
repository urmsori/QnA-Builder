// ---------- 파일 내보내기와 가져오기, 정의 트리 저장 (폴더 저장, 하위 페이지 저장) ----------
var FS = { can: false, dir: null, stored: null, list: [] };
var ERR_DIR = '폴더에서 읽거나 쓰지 못했습니다. 폴더를 다시 열어 주세요.';

// 파일을 사용자에게 전달
async function deliver(filename, data) {
  if (CL.inside || CL.downloads) {
    var d = CL.downloads;
    if (CL.inside && !d && CL.dlReady) d = await CL.dlReady;
    if (!d || typeof d.save !== 'function') { showErr('이 화면에서는 파일을 내려받을 수 없습니다. 내용을 복사해 쓰세요.'); return; }
    var code = '';
    try { var r = await d.save({ filename: filename, data: data }); if (r && typeof r === 'object') code = r.code || r.error || (r.ok === false ? 'failed' : ''); }
    catch (e) { code = (e && (e.code || e.name)) || 'failed'; }
    if (!code || code === 'declined') return;
    if (code === 'rejected_extension') showErr('Claude 화면에서는 이 파일 이름(' + filename + ')으로 내려받을 수 없습니다. 내용을 복사해 쓰세요.');
    else showErr('파일을 내려받지 못했습니다. 잠시 뒤 다시 눌러 주세요.');
    return;
  }
  var url = URL.createObjectURL(new Blob([data], { type: typeof data === 'string' ? 'text/plain;charset=utf-8' : 'application/zip' }));
  var a = el('a', { href: url, download: filename, style: 'display:none' });
  BOX.appendChild(a); a.click();
  setTimeout(function () { BOX.removeChild(a); URL.revokeObjectURL(url); }, 500);
}
function exportTree() { if (W.defs.length) deliver('정의_트리.md', treeText(W.defs)); }
// 여러 파일 내보내기: 정의 트리 나누기로 나눈 파일을 정의_트리.zip 하나에 묶는다
function exportMany() {
  if (!W.defs.length || CL.inside) return;
  var files;
  try { files = mfSplit(treeText(W.defs)); } catch (e) { showErr('여러 파일로 나누지 못했습니다. ' + (e && e.mf ? e.mf : '')); return; }
  deliver('정의_트리.zip', zipOf(Object.keys(files).sort().map(function (p) { return [MF_DIR + '/' + p, files[p]]; })));
}
function exportWork() { deliver('문답_빌더_작업.json', JSON.stringify(workFile(), null, 2) + '\n'); }

// 글로 된 파일인지 보고 읽는다. 글이 아니면 null.
async function readTextFile(file) {
  var buf = new Uint8Array(await file.arrayBuffer()), i, n = Math.min(buf.length, 65536);
  for (i = 0; i < n; i++) if (buf[i] === 0) return null;
  try { return new TextDecoder('utf-8', { fatal: true }).decode(buf).replace(/^\uFEFF/, ''); } catch (e) { return null; }
}
function pickFiles(multiple, fn) {
  var inp = el('input', { type: 'file', style: 'display:none', multiple: multiple ? true : null });
  inp.addEventListener('change', function () { var fs = Array.prototype.slice.call(inp.files || []); BOX.removeChild(inp); if (fs.length) fn(fs); });
  inp.addEventListener('cancel', function () { if (inp.parentNode) BOX.removeChild(inp); });
  BOX.appendChild(inp); inp.click();
}
// 가져오기: as는 'tree'(정의 트리 파일 또는 작업 파일) 또는 'out'(빌드 산출물 파일)
function importPick(as) {
  if (U.busy) return;
  pickFiles(false, function (files) { importFile(files[0], as); });
}
async function importFile(file, as) {
  if (U.busy) return;
  if (/\.zip$/i.test(file.name)) { pvOpenZip(file); return; }
  var text = await readTextFile(file), name = file.name;
  if (text == null) { showErr('글로 된 파일만 받습니다. ' + name + '은 넣지 않았습니다.'); return; }
  if (as === 'out') {
    var at = -1; W.outs.forEach(function (o, i) { if (o[0] === name) at = i; });
    if (at >= 0) W.outs[at][1] = text; else W.outs.push([name, text]);
    addUserTurn('빌드 산출물 파일 「' + name + '」을 가져왔습니다.');
    U.tab = 'outs';
    changed(false); renderAll(); return;
  }
  if (/\.json$/i.test(name)) {
    var o = null; try { o = JSON.parse(text); } catch (e) { o = null; }
    if (!o || !Array.isArray(o.turns) || !Array.isArray(o.defs)) { showErr('문답 빌더가 내보낸 작업 파일이 아닙니다.'); return; }
    cancelEdit(); pushUndo('가져오기');
    var w = readWork(o, emptyWork());
    W.turns = w.turns; W.defs = w.defs; W.mats = w.mats; W.cands = w.cands; W.outs = w.outs;
    U.log = W.turns.map(function (t) { return { k: 'turn', t: t }; });
    U.sel = null; U.selSent = -1; U.recent = {};
    showNote('작업 파일 ' + name + '을 가져왔습니다.');
    changed(); renderAll(); return;
  }
  importTreeText(text, name);
}
// 정의 트리 글을 가져와 정의 트리를 바꾼다
function importTreeText(text, name) {
  var defs = parseTree(text);
  if (!defs.length) { showErr('정의 이름 줄(# 으로 시작하는 줄)이 없는 파일입니다.'); return; }
  cancelEdit(); pushUndo('가져오기');
  W.defs = defs; W.cands = [];
  U.sel = null; U.selSent = -1; U.recent = {};
  U.tab = 'tree';
  addUserTurn('정의 트리를 파일 「' + name + '」에서 가져왔습니다.');
  changed(); renderAll();
}
function addUserTurn(text) {
  W.turns.push({ who: 'user', text: text });
  U.log.push({ k: 'turn', t: W.turns[W.turns.length - 1] });
}

// 저장 목록이 열렸는지
function listOpen() { return CONF ? !!CF.pageId : !!FS.dir; }
function saveKind() { return CONF ? '하위 페이지' : '하위 폴더'; }
function replaceWork(w, unit) {
  cancelEdit();
  W.turns = w.turns; W.defs = w.defs; W.mats = w.mats; W.cands = w.cands; W.outs = w.outs;
  U.log = W.turns.map(function (t) { return { k: 'turn', t: t }; });
  U.undo = []; U.sel = null; U.selSent = -1; U.recent = {}; U.closed = {};
  U.unit = unit; U.dirty = false; U.last = null; U.many = !!(unit && unit.many);
  afterTree(); saveWork();
}
function newTree() {
  if (U.busy || U.io) return;
  replaceWork(emptyWork(), null);
  U.tab = 'tree';
  renderAll();
}
async function openUnit(item) {
  if (U.busy || U.io) return;
  U.io = true; renderLeft();
  try {
    if (CONF) await cfOpen(item); else await dirOpen(item);
    showNote(saveKind() + ' ' + U.unit.name + '을 열었습니다.');
  } catch (e) { showErr(e && e.qb ? e.qb : (CONF ? 'Confluence에 닿지 못했습니다.' : ERR_DIR)); }
  U.io = false; renderAll();
}
// 저장 모양 단추: 파일 하나와 여러 파일을 오간다
function toggleMany() {
  if (CONF || !listOpen() || U.busy || U.io) return;
  U.many = !U.many;
  if (W.defs.length) U.dirty = true;
  saveWork(); renderAll();
}
async function saveUnit() {
  if (U.busy || U.io || !W.defs.length || !saveFeature()) return;
  // 폴더 저장에서 폴더를 열지 않았으면 폴더를 고르는 창을 먼저 띄우고, 고르면 이어서 저장한다
  if (!listOpen()) { if (CONF) return; await dirPick(!!FS.stored); if (!listOpen() || U.busy || U.io || !W.defs.length) return; }
  cancelEdit();
  var go = !!U.armed.savedel, files = null;
  disarm('savedel');
  U.io = true; U.saving = true; renderLeft();
  try {
    if (!CONF) {
      // 여러 파일 저장: 나누지 못하면 저장하지 않고, 없앨 파일이 있으면 한 번 더 누르게 한다
      if (U.many) {
        try { files = mfSplit(treeText(W.defs)); }
        catch (e0) { showErr('여러 파일로 나누지 못했습니다. ' + (e0 && e0.mf ? e0.mf : '')); U.io = false; U.saving = false; renderAll(); return; }
      }
      var stale = await dirStale(files);
      if (stale.length && !go) {
        U.staleN = stale.length;
        showNote('정의 트리에 없는 파일 ' + stale.length + '개를 지우고 저장합니다.\n' + stale.join('\n'));
        U.io = false; U.saving = false;
        arm('savedel', function () {}); ARM_NOW = false;
        return;
      }
    }
    if (CONF) await cfSave(); else await dirSave(files);
    U.dirty = false; saveWork();
    showNote(saveKind() + ' ' + U.unit.name + '에 저장했습니다.');
  } catch (e) { showErr(e && e.qb ? e.qb : (CONF ? 'Confluence에 닿지 못했습니다.' : ERR_DIR)); }
  U.io = false; U.saving = false; renderAll();
}

// ---------- 폴더 저장 ----------
function safeName(s) {
  var t = String(s).replace(/[\\\/:*?"<>|]/g, ' ').trim().replace(/ /g, '_');
  return t || '정의_트리';
}
async function dirInit() {
  FS.can = !CONF && !CL.inside && typeof window.showDirectoryPicker === 'function';
  if (!FS.can) return;
  var h = await idbGet('folder');
  if (h && h.kind === 'directory') { FS.stored = h; renderLeft(); }
}
async function dirPick(again) {
  if (U.busy || U.io) return;
  var h;
  try {
    if (again && FS.stored) {
      h = FS.stored;
      var p = await h.requestPermission({ mode: 'readwrite' });
      if (p !== 'granted') return;
    } else {
      h = await window.showDirectoryPicker({ mode: 'readwrite' });
      if (FS.dir && U.unit) { U.unit = null; saveWork(); }
    }
  } catch (e) {
    if (e && e.name === 'AbortError') return;
    showErr('폴더를 열지 못했습니다.'); renderAll(); return;
  }
  FS.dir = h; FS.stored = h;
  idbSet('folder', h);
  await dirList();
  renderAll();
}
async function dirList() {
  var names = [];
  try {
    for await (var ent of FS.dir.values()) {
      if (ent.kind !== 'directory') continue;
      if (await dirShape(ent)) names.push(ent.name);
    }
  } catch (e2) { showErr(ERR_DIR); }
  names.sort(function (a, b) { return a < b ? -1 : a > b ? 1 : 0; });
  FS.list = names.map(function (n) { return { id: n, name: n }; });
}
// 하위 폴더에 든 정의 트리의 모양: 'one'(정의_트리.md), 'many'(정의_트리/README.md), ''(없음)
async function dirShape(sub) {
  try { await sub.getFileHandle('정의_트리.md'); return 'one'; } catch (e) {}
  try { await (await sub.getDirectoryHandle(MF_DIR)).getFileHandle(MF_README); return 'many'; } catch (e2) {}
  return '';
}
// 정의_트리 디렉토리의 md 파일을 { 경로: 글 }로 읽는다. 글을 읽지 않으려면 names만 받는다
async function dirMdFiles(dir, withText) {
  var out = {};
  async function walk(d, pre) {
    var ents = [];
    for await (var ent of d.values()) ents.push(ent);
    for (var i = 0; i < ents.length; i++) {
      var e = ents[i];
      if (e.name.charAt(0) === '.') continue;
      if (e.kind === 'directory') await walk(e, pre + e.name + '/');
      else if (/\.md$/i.test(e.name)) out[pre + e.name] = withText ? (await (await e.getFile()).text()) : '';
    }
  }
  await walk(dir, '');
  return out;
}
// 저장할 때 없앨 파일: 하위 폴더에서 본 경로의 목록
async function dirStale(files) {
  var out = [];
  if (!U.unit || !U.unit.name) return out;
  try {
    var sub = await FS.dir.getDirectoryHandle(U.unit.name), was = !!U.unit.many, md = null;
    try { md = await dirMdFiles(await sub.getDirectoryHandle(MF_DIR), false); } catch (e) {}
    if (U.many) {
      if (!was) { try { await sub.getFileHandle('정의_트리.md'); out.push('정의_트리.md'); } catch (e2) {} }
      if (md) Object.keys(md).sort().forEach(function (p) { if (!Object.prototype.hasOwnProperty.call(files, p)) out.push(MF_DIR + '/' + p); });
    } else if (was && md) Object.keys(md).sort().forEach(function (p) { out.push(MF_DIR + '/' + p); });
  } catch (e3) {}
  return out;
}
// 하위 폴더에서 본 경로의 파일을 지우고, 비게 된 디렉토리를 지운다
async function dirRemove(sub, paths) {
  for (var i = 0; i < paths.length; i++) {
    var parts = paths[i].split('/'), chain = [sub];
    try {
      for (var j = 0; j < parts.length - 1; j++) chain.push(await chain[j].getDirectoryHandle(parts[j]));
      await chain[chain.length - 1].removeEntry(parts[parts.length - 1]);
      for (var k = chain.length - 1; k > 0; k--) {
        var empty = true;
        for await (var ent of chain[k].values()) { empty = false; break; }
        if (!empty) break;
        await chain[k - 1].removeEntry(parts[k - 1]);
      }
    } catch (e) {}
  }
}
async function writePath(dir, path, text) {
  var parts = path.split('/'), d = dir;
  for (var i = 0; i < parts.length - 1; i++) d = await d.getDirectoryHandle(parts[i], { create: true });
  await writeFile(d, parts[parts.length - 1], text);
}
async function fileText(dir, name) { var f = await (await dir.getFileHandle(name)).getFile(); return (await f.text()).replace(/^\uFEFF/, ''); }
async function writeFile(dir, name, text) {
  var w = await (await dir.getFileHandle(name, { create: true })).createWritable();
  await w.write(text); await w.close();
}
async function dirOpen(item) {
  try {
    var sub = await FS.dir.getDirectoryHandle(item.name);
    var w = emptyWork();
    try { readWork(JSON.parse(await fileText(sub, '문답_빌더_작업.json')), w); } catch (e) {}
    var many = (await dirShape(sub)) === 'many', notes = [];
    if (many) {
      var r;
      try { r = mfMerge(await dirMdFiles(await sub.getDirectoryHandle(MF_DIR), true)); }
      catch (em) { throw fail('여러 파일 정의 트리를 읽지 못했습니다. ' + (em && em.mf ? em.mf : '')); }
      w.defs = parseTree(r.text); notes = r.notes;
    } else w.defs = parseTree(await fileText(sub, '정의_트리.md'));
    w.outs = [];
    var files = [];
    try {
      var od = await sub.getDirectoryHandle('빌드_산출물');
      for await (var ent of od.values()) if (ent.kind === 'file') files.push(ent.name);
      files.sort();
      for (var i = 0; i < files.length; i++) w.outs.push([files[i], await fileText(od, files[i])]);
    } catch (e2) {}
    replaceWork(w, { name: item.name, files: files, many: many });
    if (notes.length) showNote('여러 파일을 읽으며 알릴 일 ' + notes.length + '가지\n' + notes.join('\n'));
  } catch (e3) { throw e3 && e3.qb ? e3 : fail(ERR_DIR); }
}
async function dirSave(mfFiles) {
  try {
    var name = U.unit ? U.unit.name : '';
    var stale = await dirStale(mfFiles);
    if (!name) {
      var base = safeName(rootName()), n = 1, taken = {};
      for await (var ent of FS.dir.values()) taken[ent.name] = 1;
      name = base;
      while (taken[name]) name = base + '_' + (++n);
    }
    var sub = await FS.dir.getDirectoryHandle(name, { create: true });
    if (stale.length) await dirRemove(sub, stale);
    if (mfFiles) { var mdir = await sub.getDirectoryHandle(MF_DIR, { create: true }), mps = Object.keys(mfFiles).sort(); for (var q = 0; q < mps.length; q++) await writePath(mdir, mps[q], mfFiles[mps[q]]); }
    else await writeFile(sub, '정의_트리.md', treeText(W.defs));
    await writeFile(sub, '문답_빌더_작업.json', JSON.stringify(workFile(['defs', 'outs']), null, 2) + '\n');
    var old = (U.unit && U.unit.files) || [], files = [];
    if (W.outs.length || old.length) {
      var od = await sub.getDirectoryHandle('빌드_산출물', { create: true });
      for (var i = 0; i < W.outs.length; i++) { var fn = safeName(W.outs[i][0]); files.push(fn); await writeFile(od, fn, W.outs[i][1]); }
      for (var j = 0; j < old.length; j++) if (files.indexOf(old[j]) < 0) { try { await od.removeEntry(old[j]); } catch (e) {} }
    }
    U.unit = { name: name, files: files, many: !!mfFiles };
    await dirList();
  } catch (e2) { throw fail(ERR_DIR); }
}
// 사용자가 연 폴더의 밖으로 나가는 경로는 받지 않는다
async function dirWalk(path, wantFile) {
  var parts = String(path || '').replace(/\\/g, '/').split('/').filter(function (p) { return p && p !== '.'; });
  if (parts.indexOf('..') >= 0) return null;
  var d = FS.dir, i;
  try {
    for (i = 0; i < parts.length - (wantFile ? 1 : 0); i++) d = await d.getDirectoryHandle(parts[i]);
    if (wantFile) return parts.length ? await d.getFileHandle(parts[parts.length - 1]) : null;
    return d;
  } catch (e) { return null; }
}
async function actDirList(value) {
  var d = await dirWalk(value, false);
  if (!d) return '폴더에서 그 경로를 찾지 못했습니다.';
  var out = [], base = String(value || '').replace(/\\/g, '/').split('/').filter(function (p) { return p && p !== '.'; }).join('/');
  async function walk(dir, prefix) {
    var ents = [];
    for await (var ent of dir.values()) ents.push(ent);
    ents.sort(function (a, b) { return a.name < b.name ? -1 : 1; });
    for (var i = 0; i < ents.length && out.length < 300; i++) {
      var p = prefix ? prefix + '/' + ents[i].name : ents[i].name;
      if (ents[i].kind === 'file') out.push(p); else await walk(ents[i], p);
    }
  }
  await walk(d, base);
  return out.length ? out.join('\n') : '(파일 없음)';
}
async function actDirRead(value) {
  var fh = await dirWalk(value, true);
  if (!fh) return '폴더에서 그 파일을 찾지 못했습니다.';
  var text = await readTextFile(await fh.getFile());
  if (text == null) return '글로 된 파일이 아닙니다.';
  return putMat('폴더 파일 ' + String(value).trim(), text);
}

// ---------- Confluence ----------
function cfErr(status) {
  if (status === 409) return fail('다른 사람이 이 하위 페이지를 먼저 저장했습니다. 왼쪽 목록에서 하위 페이지를 다시 연 뒤 고쳐 주세요.');
  if (status === 401 || status === 403) return fail('Confluence가 막았습니다. 이 페이지 아래에 페이지를 만들고 고칠 권한이 있는지 확인해 주세요.');
  if (status === 400) return fail('Confluence가 받지 않았습니다. 같은 제목의 페이지가 이미 있으면 최상위 정의의 정의 이름을 바꾼 뒤 저장해 주세요.');
  return fail('Confluence에서 읽거나 쓰지 못했습니다 (' + status + ').');
}
async function cf(path, opt, signal) {
  opt = opt || {};
  var res;
  try { res = await fetch(CF.ctx + path, { method: opt.method || 'GET', headers: opt.headers || {}, body: opt.body, credentials: 'same-origin', signal: signal }); }
  catch (e) { if (isAbort(e)) throw e; throw fail('Confluence에 닿지 못했습니다.'); }
  return res;
}
async function cfJson(path, opt) {
  var res = await cf(path, opt);
  if (!res.ok) throw cfErr(res.status);
  try { return await res.json(); } catch (e) { throw cfErr(res.status); }
}
async function cfList() {
  if (!CF.pageId) return;
  try {
    var j = await cfJson('/rest/api/content/' + CF.pageId + '/child/page?limit=200');
    CF.list = (j.results || []).map(function (p) { return { id: String(p.id), name: String(p.title) }; });
  } catch (e) { showErr(e.qb || 'Confluence에 닿지 못했습니다.'); }
  renderLeft();
}
var CDATA_BODY = /<ac:plain-text-body>((?:\s*<!\[CDATA\[[\s\S]*?\]\]>)+)\s*<\/ac:plain-text-body>/g;
function cdataText(s) { var out = '', re = /<!\[CDATA\[([\s\S]*?)\]\]>/g, m; while ((m = re.exec(s))) out += m[1]; return out; }
function cdataOf(text) { return '<![CDATA[' + text.split(']]>').join(']]]]><![CDATA[>') + ']]>'; }
function escHtml(s) { return s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;'); }
// 저장 형식의 글을 html로 읽을 수 있게 CDATA를 글로 바꾼다
function storageDoc(value) {
  return new DOMParser().parseFromString('<div>' + value.replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, function (m, t) { return escHtml(t); }) + '</div>', 'text/html');
}
// 하위 페이지 본문 → {defs, wrap}
function readPageBody(value) {
  var m, re = new RegExp(CDATA_BODY.source, 'g');
  while ((m = re.exec(value))) {
    var text = cdataText(m[1]);
    if (/^\s*#{1,6}\s+\S/.test(text)) {
      var start = m.index + '<ac:plain-text-body>'.length, end = m.index + m[0].length - '</ac:plain-text-body>'.length;
      return { defs: parseTree(text), wrap: { pre: value.slice(0, start), post: value.slice(end) } };
    }
  }
  var defs = [], cur = null, d = storageDoc(value);
  Array.prototype.forEach.call(d.querySelectorAll('h1,h2,h3,h4,h5,h6,li'), function (n) {
    var t = n.tagName.toUpperCase();
    if (t === 'LI') {
      var own = ''; Array.prototype.forEach.call(n.childNodes, function (c) { if (!(c.nodeType === 1 && /^(UL|OL)$/i.test(c.tagName))) own += c.textContent; });
      own = own.replace(/\s+/g, ' ').trim();
      if (cur && own) cur.sents.push('- ' + own);
    } else {
      var name = cleanName(n.textContent);
      if (name) { cur = { level: +t.charAt(1), name: name, sents: [] }; defs.push(cur); }
    }
  });
  return { defs: defs, wrap: null };
}
function wrapIsMacroOnly(w) {
  var s = w.pre + w.post;
  s = s.replace(/<ac:parameter\b[^>]*>[^<]*<\/ac:parameter>/g, '').replace(/<\/?ac:(structured-macro|rich-text-body|plain-text-body)\b[^>]*>/g, '');
  return !s.trim();
}
var WRAP0 = { pre: '<ac:structured-macro ac:name="numberedheadings"><ac:parameter ac:name="start-numbering-at">h2</ac:parameter><ac:rich-text-body><ac:structured-macro ac:name="markdown"><ac:plain-text-body>', post: '</ac:plain-text-body></ac:structured-macro></ac:rich-text-body></ac:structured-macro>' };
function pageBody(wrap) {
  var w = wrap || U.wrap || WRAP0, pre = w.pre;
  if (pre.indexOf('start-numbering-at') < 0)
    pre = pre.replace(/<ac:structured-macro\b[^>]*ac:name="numberedheadings"[^>]*>/, function (t) { return t + '<ac:parameter ac:name="start-numbering-at">h2</ac:parameter>'; });
  return pre + cdataOf(treeText(W.defs)) + w.post;
}
async function cfOpen(item) {
  var j = await cfJson('/rest/api/content/' + item.id + '?expand=body.storage,version');
  var value = (j.body && j.body.storage && j.body.storage.value) || '';
  var r = readPageBody(value), w = emptyWork(), att = null;
  try {
    var a = await cfJson('/rest/api/content/' + item.id + '/child/attachment?filename=qna_builder_work.json');
    att = a.results && a.results[0];
    if (att && att._links && att._links.download) {
      var res = await cf(att._links.download);
      if (res.ok) readWork(JSON.parse((await res.text()).replace(/^\uFEFF/, '')), w);
    }
  } catch (e) {}
  w.defs = r.defs;
  replaceWork(w, { id: String(j.id || item.id), name: String(j.title || item.name), version: (j.version && j.version.number) || 1, wrap: r.wrap });
  if (r.wrap && wrapIsMacroOnly(r.wrap)) { U.wrap = r.wrap; saveWork(); }
}
async function cfSpace() {
  if (CF.space) return CF.space;
  CF.space = metaOf('ajs-space-key');
  if (!CF.space) { var j = await cfJson('/rest/api/content/' + CF.pageId + '?expand=space'); CF.space = (j.space && j.space.key) || ''; }
  return CF.space;
}
async function cfSave() {
  var unit = U.unit, j;
  if (!unit) {
    var space = await cfSpace(), title = rootName();
    j = await cfJson('/rest/api/content', { method: 'POST', headers: { 'Content-Type': 'application/json', 'X-Atlassian-Token': 'no-check' },
      body: JSON.stringify({ type: 'page', title: title, ancestors: [{ id: CF.pageId }], space: { key: space }, body: { storage: { value: pageBody(null), representation: 'storage' } } }) });
    unit = { id: String(j.id), name: String(j.title || title), version: (j.version && j.version.number) || 1, wrap: null };
  } else {
    j = await cfJson('/rest/api/content/' + unit.id, { method: 'PUT', headers: { 'Content-Type': 'application/json', 'X-Atlassian-Token': 'no-check' },
      body: JSON.stringify({ id: unit.id, type: 'page', title: unit.name, version: { number: (unit.version || 1) + 1 }, body: { storage: { value: pageBody(unit.wrap), representation: 'storage' } } }) });
    unit = { id: unit.id, name: unit.name, version: (j.version && j.version.number) || (unit.version || 1) + 1, wrap: unit.wrap };
  }
  U.unit = unit; saveWork();
  // 첨부 파일 qna_builder_work.json
  var a = await cfJson('/rest/api/content/' + unit.id + '/child/attachment?filename=qna_builder_work.json');
  var att = a.results && a.results[0], fd = new FormData();
  fd.append('file', new Blob([JSON.stringify(workFile(['defs']), null, 2) + '\n'], { type: 'application/json' }), 'qna_builder_work.json');
  fd.append('minorEdit', 'true');
  var res = await cf('/rest/api/content/' + unit.id + '/child/attachment' + (att ? '/' + att.id + '/data' : ''), { method: 'POST', headers: { 'X-Atlassian-Token': 'nocheck' }, body: fd });
  if (!res.ok) throw cfErr(res.status);
  await cfList();
}
// Confluence 페이지 읽기
function storageText(value) { return nodeText(storageDoc(value).body, 'AC:PLAIN-TEXT-BODY'); }
async function cfReadPage(path, signal, pick) {
  var res = await cf(path, null, signal);
  if (res.status === 404) return '그런 Confluence 페이지를 찾지 못했습니다.';
  if (!res.ok) return 'Confluence에서 읽지 못했습니다 (' + res.status + ').';
  var j = await res.json(), p = pick ? (j.results && j.results[0]) : j;
  if (!p) return '그런 Confluence 페이지를 찾지 못했습니다.';
  return putMat('Confluence 페이지 ' + p.title, storageText((p.body && p.body.storage && p.body.storage.value) || ''));
}
async function cfTry(fn) {
  try { return await fn(); }
  catch (e) { if (isAbort(e)) throw e; if (e && e.qb === 'Confluence에 닿지 못했습니다.') return 'Confluence에서 읽지 못했습니다 (0).'; throw e; }
}
function actCfPage(value, signal) {
  value = String(value).trim();
  if (/^\d+$/.test(value)) return cfTry(function () { return cfReadPage('/rest/api/content/' + value + '?expand=body.storage', signal, false); });
  return cfReadByTitle(value, '', signal);
}
function cfReadByTitle(title, space, signal) {
  return cfTry(async function () {
    if (!space) { try { space = metaOf('ajs-space-key') || CF.space; } catch (e) {} }
    return cfReadPage('/rest/api/content?title=' + encodeURIComponent(title) + (space ? '&spaceKey=' + encodeURIComponent(space) : '') + '&expand=body.storage', signal, true);
  });
}
function cfLines(path, signal, max, none) {
  return cfTry(async function () {
    var res = await cf(path, null, signal);
    if (res.status === 404) return '그런 Confluence 페이지를 찾지 못했습니다.';
    if (!res.ok) return 'Confluence에서 읽지 못했습니다 (' + res.status + ').';
    var j = await res.json(), rs = (j.results || []).slice(0, max);
    return rs.length ? rs.map(function (p) { return p.id + ' | ' + p.title; }).join('\n') : none;
  });
}
function actCfChildren(value, signal) {
  var id = String(value).trim();
  if (!/^\d+$/.test(id)) id = CF.pageId;
  return cfLines('/rest/api/content/' + id + '/child/page?limit=200', signal, 200, '(하위 페이지 없음)');
}
function actCfSearch(value, signal) {
  var q = String(value).trim().replace(/["\\]/g, ' ');
  return cfLines('/rest/api/content/search?cql=' + encodeURIComponent('type=page and text ~ "' + q + '"') + '&limit=10', signal, 10, '(찾은 페이지 없음)');
}
