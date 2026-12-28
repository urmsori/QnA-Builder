// ---------- 프로젝트 파일 보기: 압축 파일 풀기, 프로젝트 파일 목록, 프로젝트 파일 본문, 파일 링크 ----------
var PV = { files: null, order: [], cur: '', closed: {} };
var PV_KEY = CONF ? 'project-files:' + CF.pageId : 'project-files';
var PV_ONLY = '프로젝트 모양 파일은 이 화면에서 읽기만 가능합니다.';

// 압축 파일 풀기: zip 파일의 바이트 → [[경로, Uint8Array]]. want(경로)가 참인 파일만 꺼낸다
async function unzip(buf, want) {
  var b = new Uint8Array(buf), v = new DataView(b.buffer, b.byteOffset, b.byteLength), dec = new TextDecoder('utf-8');
  function stop(msg) { var e = new Error(msg); e.zip = msg; return e; }
  var SHAPE = 'zip 파일의 모양이 아닙니다.', METHOD = '풀지 못하는 방식으로 담은 파일이 있습니다.';
  var end = -1;
  for (var i = b.length - 22; i >= 0 && i >= b.length - 65557; i--) if (v.getUint32(i, true) === 0x06054b50) { end = i; break; }
  if (end < 0) throw stop(SHAPE);
  var count = v.getUint16(end + 10, true), at = v.getUint32(end + 16, true), out = [];
  if (at === 0xFFFFFFFF || count === 0xFFFF) throw stop(METHOD);
  for (var n = 0; n < count; n++) {
    if (at + 46 > b.length || v.getUint32(at, true) !== 0x02014b50) throw stop(SHAPE);
    var flags = v.getUint16(at + 8, true), method = v.getUint16(at + 10, true), size = v.getUint32(at + 20, true);
    var nameLen = v.getUint16(at + 28, true), extraLen = v.getUint16(at + 30, true), noteLen = v.getUint16(at + 32, true), local = v.getUint32(at + 42, true);
    var name = dec.decode(b.subarray(at + 46, at + 46 + nameLen));
    at += 46 + nameLen + extraLen + noteLen;
    if (name.charAt(name.length - 1) === '/' || !want(name)) continue;
    if (flags & 1 || (method !== 0 && method !== 8)) throw stop(METHOD);
    if (local + 30 > b.length || v.getUint32(local, true) !== 0x04034b50) throw stop(SHAPE);
    var start = local + 30 + v.getUint16(local + 26, true) + v.getUint16(local + 28, true), data = b.subarray(start, start + size);
    if (method === 8) {
      if (typeof DecompressionStream !== 'function') throw stop('이 브라우저는 줄인 파일을 풀지 못합니다.');
      try { data = new Uint8Array(await new Response(new Blob([data]).stream().pipeThrough(new DecompressionStream('deflate-raw'))).arrayBuffer()); }
      catch (e) { throw stop(SHAPE); }
    }
    out.push([name, data]);
  }
  return out;
}
// 글로 된 바이트인지 보고 읽는다. 글이 아니면 null
function bytesText(buf) {
  for (var i = 0, n = Math.min(buf.length, 65536); i < n; i++) if (buf[i] === 0) return null;
  try { return new TextDecoder('utf-8', { fatal: true }).decode(buf).replace(/^\uFEFF/, ''); } catch (e) { return null; }
}
function pvIsMd(path) { return /\.md$/i.test(path); }

async function pvOpenZip(file) {
  if (U.busy) return;
  var entries;
  try { entries = await unzip(await file.arrayBuffer(), pvIsMd); }
  catch (e) { showErr('zip 파일을 읽지 못했습니다. ' + (e && e.zip ? e.zip : 'zip 파일의 모양이 아닙니다.')); return; }
  var files = {};
  entries.forEach(function (e) { var t = bytesText(e[1]); if (t != null) files[e[0]] = t; });
  pvTake(files, file.name);
}
function pvPickZip() { if (!U.busy) pickFiles(false, function (fs) { pvOpenZip(fs[0]); }); }
function pvPickFolder() {
  if (U.busy) return;
  var inp = el('input', { type: 'file', style: 'display:none', webkitdirectory: true, 'data-k': 'pvdir' });
  inp.addEventListener('change', async function () {
    var fs = Array.prototype.slice.call(inp.files || []), files = {}, name = '';
    BOX.removeChild(inp);
    for (var i = 0; i < fs.length; i++) {
      var path = fs[i].webkitRelativePath || fs[i].name;
      if (!name) name = path.split('/')[0];
      if (!pvIsMd(path)) continue;
      var t = await readTextFile(fs[i]);
      if (t != null) files[path] = t;
    }
    pvTake(files, name || '폴더');
  });
  inp.addEventListener('cancel', function () { if (inp.parentNode) BOX.removeChild(inp); });
  BOX.appendChild(inp); inp.click();
}

// 받은 파일 { 경로: 글 }을 정의 모양 디렉토리이면 정의 트리로 가져오고, 아니면 프로젝트 모양 파일로 연다
function pvTake(raw, name) {
  var files = {}, paths = [];
  Object.keys(raw).forEach(function (p) { var q = mfNorm(p.replace(/\\/g, '/')).join('/'); if (q && pvIsMd(q)) { files[q] = raw[p]; paths.push(q); } });
  if (!paths.length) { showErr('md 파일이 없습니다.'); return; }
  paths.sort();
  // md 파일이 모두 든 가장 깊은 디렉토리
  var root = mfDirname(paths[0]).split('/').filter(Boolean);
  paths.forEach(function (p) { var d = mfDirname(p).split('/').filter(Boolean), i = 0; while (i < root.length && i < d.length && root[i] === d[i]) i++; root = root.slice(0, i); });
  var pre = root.length ? root.join('/') + '/' : '', readme = pre + MF_README;
  if (Object.prototype.hasOwnProperty.call(files, readme)) {
    var lines = files[readme].replace(/\r\n/g, '\n').split('\n').filter(function (l) { return l.trim(); });
    if (paths.length === 1 || (lines.length && MF_ITEM.test(lines[lines.length - 1]))) {
      var rel = {}, r;
      paths.forEach(function (p) { rel[p.slice(pre.length)] = files[p]; });
      try { r = mfMerge(rel); } catch (e) { showErr('여러 파일 정의 트리를 읽지 못했습니다. ' + (e && e.mf ? e.mf : '')); return; }
      if (r.notes.length) showNote('여러 파일을 읽으며 알릴 일 ' + r.notes.length + '가지\n' + r.notes.join('\n'));
      importTreeText(r.text, name);
      return;
    }
  }
  PV.files = files; PV.order = paths; PV.closed = {};
  PV.cur = paths.slice().sort(function (a, b) { var x = a.split('/').length, y = b.split('/').length; return x - y || (a < b ? -1 : a > b ? 1 : 0); })[0];
  pvKeep();
  U.tab = 'files';
  if (U.narrow) U.npane = 'center';
  showNote('프로젝트 모양 파일 ' + paths.length + '개를 열었습니다. 이 화면에서는 읽기만 가능합니다.');
  renderAll();
  if (E.pfile) E.pfile.scrollTop = 0;
}
function pvKeep() { idbSet(PV_KEY, PV.files ? { files: PV.files, cur: PV.cur } : null); }
function pvClose() {
  PV.files = null; PV.order = []; PV.cur = ''; PV.closed = {};
  pvKeep();
  if (U.tab === 'files') U.tab = 'tree';
  renderAll();
}
function pvInit() {
  idbGet(PV_KEY).then(function (v) {
    if (PV.files || !v || !v.files || typeof v.files !== 'object') return;
    var paths = Object.keys(v.files).filter(function (p) { return typeof v.files[p] === 'string'; }).sort();
    if (!paths.length) return;
    PV.files = v.files; PV.order = paths; PV.cur = paths.indexOf(v.cur) >= 0 ? v.cur : paths[0];
    renderAll();
  });
}
function pvHas(p) { return !!PV.files && Object.prototype.hasOwnProperty.call(PV.files, p); }

// 파일 링크로 가거나 목록에서 고른 파일을 본문에 보인다. hash는 제목 주소
function pvShow(path, hash) {
  if (!pvHas(path)) return;
  var same = PV.cur === path;
  PV.cur = path;
  var parts = path.split('/');
  for (var i = 1; i < parts.length; i++) delete PV.closed[parts.slice(0, i).join('/')];
  pvKeep();
  U.tab = 'files';
  if (U.narrow) U.npane = 'center';
  renderAll();
  var to = null;
  if (hash) {
    var want = hash;
    try { want = decodeURIComponent(hash); } catch (e) {}
    want = want.toLowerCase();
    Array.prototype.forEach.call(E.pfile.querySelectorAll('[data-slug]'), function (h) { if (!to && h.getAttribute('data-slug') === want) to = h; });
  }
  if (to) E.pfile.scrollTop = Math.max(0, to.offsetTop - 10);
  else if (!same || !hash) E.pfile.scrollTop = 0;
  var row = E.list.querySelector('.qb-row.qb-cur');
  if (row && row.scrollIntoView) row.scrollIntoView({ block: 'nearest' });
}

// ---------- 프로젝트 파일 목록 ----------
// 보이는 줄 [{dir, path, name, depth, shut}]: 한 디렉토리 안에서 파일 먼저, 디렉토리 다음, 이름의 차례
function pvRows() {
  var top = { dirs: {}, files: [] }, rows = [];
  PV.order.forEach(function (p) {
    var parts = p.split('/'), node = top;
    parts.slice(0, -1).forEach(function (d) { node = node.dirs[d] || (node.dirs[d] = { dirs: {}, files: [] }); });
    node.files.push(p);
  });
  (function walk(node, pre, depth) {
    node.files.slice().sort().forEach(function (p) { rows.push({ dir: false, path: p, name: p.slice(pre.length), depth: depth }); });
    Object.keys(node.dirs).sort().forEach(function (d) {
      var path = pre + d, shut = !!PV.closed[path];
      rows.push({ dir: true, path: path, name: d, depth: depth, shut: shut });
      if (!shut) walk(node.dirs[d], path + '/', depth + 1);
    });
  })(top, '', 0);
  return rows;
}
function pvToggle(path) {
  if (PV.closed[path]) delete PV.closed[path]; else PV.closed[path] = 1;
  var a = doc.activeElement, key = a && a.getAttribute && a.getAttribute('data-k');
  renderLeft();
  if (key) { var r = E.list.querySelector('[data-k="' + key + '"]'); if (r) { var z = E.list.querySelector('.qb-row[tabindex="0"]'); if (z) z.setAttribute('tabindex', '-1'); r.setAttribute('tabindex', '0'); r.focus(); } }
}
function pvRenderList() {
  E.list.setAttribute('aria-label', '프로젝트 파일 목록');
  E.listhead.appendChild(el('span', { cls: 'qb-hd', text: '프로젝트 파일' }));
  E.listhead.appendChild(el('span', { cls: 'qb-count', text: '파일 ' + PV.order.length }));
  E.listhead.appendChild(B('모두 열기', function () { PV.closed = {}; renderLeft(); }, { k: 'openall' }));
  E.listhead.appendChild(B('모두 닫기', function () {
    PV.order.forEach(function (p) { var parts = p.split('/'); for (var i = 1; i < parts.length; i++) PV.closed[parts.slice(0, i).join('/')] = 1; });
    renderLeft();
  }, { k: 'closeall' }));
  pvRows().forEach(function (r, i) {
    var cur = !r.dir && r.path === PV.cur;
    var row = el('div', { cls: 'qb-row' + (cur ? ' qb-cur' : '') + (r.dir ? ' qb-dir' : ''), role: 'treeitem', tabindex: cur ? '0' : '-1', 'data-k': 'pf-' + r.path, 'aria-level': String(r.depth + 1), 'aria-expanded': r.dir ? String(!r.shut) : null, 'aria-selected': String(cur), title: r.path,
      style: 'padding-left:' + (4 + r.depth * (U.narrow ? 10 : 14)) + 'px' });
    if (r.dir) row.appendChild(el('span', { cls: 'qb-tri', 'aria-hidden': 'true', text: r.shut ? '▶' : '▼' }));
    else row.appendChild(el('span', { cls: 'qb-notri' }));
    row.appendChild(el('span', { cls: 'qb-rowname', text: r.name }));
    function act() { if (r.dir) pvToggle(r.path); else pvShow(r.path); }
    row.addEventListener('click', act);
    row.addEventListener('keydown', function (e) {
      if (e.key === 'ArrowRight' && r.dir && r.shut) { e.preventDefault(); pvToggle(r.path); }
      else if (e.key === 'ArrowLeft' && r.dir && !r.shut) { e.preventDefault(); pvToggle(r.path); }
      else if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); act(); }
      else if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
        var rows = E.list.querySelectorAll('.qb-row'), at = Array.prototype.indexOf.call(rows, row), nx = rows[at + (e.key === 'ArrowDown' ? 1 : -1)];
        if (nx) { e.preventDefault(); row.setAttribute('tabindex', '-1'); nx.setAttribute('tabindex', '0'); nx.focus(); }
      }
    });
    E.list.appendChild(row);
  });
  if (E.list.firstChild && !E.list.querySelector('.qb-row[tabindex="0"]')) E.list.firstChild.setAttribute('tabindex', '0');
}

// ---------- 프로젝트 파일 본문 ----------
// 제목 주소: GitHub가 제목에 붙이는 주소
function pvSlug(text) {
  var s = text.trim().toLowerCase();
  try { s = s.replace(new RegExp('[^\\p{L}\\p{M}\\p{N}\\p{Pc} -]', 'gu'), ''); } catch (e) { s = s.replace(/[^\w\u00A0-\uFFFF -]/g, ''); }
  return s.replace(/ /g, '-');
}
var PV_INLINE = /(`+)([\s\S]*?[^`])\1(?!`)|(!?)\[((?:[^\[\]]|\[[^\[\]]*\])*)\]\(([^()\s]*(?:\([^()\s]*\)[^()\s]*)*)\)|\*\*([^*\n]+)\*\*/g;
// 줄 안의 글을 그린다. 돌려주는 값은 꾸밈을 뺀 글
function pvInline(node, text, noLink) {
  var re = new RegExp(PV_INLINE.source, 'g'), last = 0, m, plainText = '';
  function put(s) { if (s) { node.appendChild(doc.createTextNode(s)); plainText += s; } }
  while ((m = re.exec(text))) {
    put(text.slice(last, m.index)); last = m.index + m[0].length;
    if (m[1]) { var c = m[2].replace(/^ (.*) $/, '$1'); node.appendChild(el('code', { cls: 'qb-code', text: c })); plainText += c; continue; }
    if (m[6] != null) { var bd = el('b'); plainText += pvInline(bd, m[6], noLink); node.appendChild(bd); continue; }
    if (m[3] || noLink) { var sp = el('span'); plainText += pvInline(sp, m[4], true); node.appendChild(sp); continue; }
    plainText += pvLink(node, m[4], m[5], m[0]);
  }
  put(text.slice(last));
  return plainText;
}
// 파일 링크
function pvLink(node, word, href, raw) {
  var a;
  if (/^https?:\/\//i.test(href)) {
    a = el('a', { cls: 'qb-link', href: href, target: '_blank', rel: 'noopener noreferrer' });
    var w = pvInline(a, word, true); node.appendChild(a); return w;
  }
  if (MF_SCHEME.test(href) || !href) { node.appendChild(doc.createTextNode(raw)); return raw; }
  var i = href.indexOf('#'), path = i < 0 ? href : href.slice(0, i), hash = i < 0 ? '' : href.slice(i + 1), target = PV.cur;
  if (path) {
    try { path = decodeURIComponent(path); } catch (e) {}
    target = path.charAt(0) === '/' ? mfNorm(path).join('/') : mfJoinPath(mfDirname(PV.cur), path);
    if (!pvHas(target) && pvHas(target + '/' + MF_README)) target = target + '/' + MF_README;
  }
  if (pvHas(target)) {
    a = el('span', { cls: 'qb-link', role: 'link', tabindex: '0', title: path ? target : null });
    a.addEventListener('click', function (e) { e.stopPropagation(); pvShow(target, hash); });
    a.addEventListener('keydown', function (e) { if (e.key === 'Enter') { e.preventDefault(); e.stopPropagation(); pvShow(target, hash); } });
  } else a = el('span', { cls: 'qb-dead', title: '이 링크가 가리키는 파일이 받은 파일에 없습니다' });
  var out = pvInline(a, word, true); node.appendChild(a); return out;
}
// 표의 한 줄을 칸으로 나눈다. 백틱 사이와 \| 는 나누지 않는다
function pvCells(line) {
  var s = line.trim(), cells = [], cur = '', tick = false;
  if (s.charAt(0) === '|') s = s.slice(1);
  for (var i = 0; i < s.length; i++) {
    var ch = s.charAt(i);
    if (ch === '\\' && s.charAt(i + 1) === '|') { cur += '|'; i++; continue; }
    if (ch === '`') tick = !tick;
    if (ch === '|' && !tick) { cells.push(cur.trim()); cur = ''; continue; }
    cur += ch;
  }
  if (cur.trim()) cells.push(cur.trim());
  return cells;
}
var PV_FENCE = /^(\s*)(`{3,}|~{3,})(.*)$/, PV_LI = /^(\s*)([-*+]|\d+[.)])\s+(.*)$/, PV_SEP = /^\s*\|?\s*:?-+:?\s*(\|\s*:?-+:?\s*)*\|?\s*$/;
function pvRenderDoc(box, text) {
  var lines = text.replace(/\r\n/g, '\n').split('\n'), i = 0, seen = {}, para = null, item = null, stack = [];
  function flush() { para = null; item = null; }
  function width(ws) { return ws.replace(/\t/g, '    ').length; }
  while (i < lines.length) {
    var line = lines[i], m;
    if ((m = PV_FENCE.exec(line))) {
      var code = [], mark = m[2], pad = width(m[1]);
      i++;
      while (i < lines.length && !(lines[i].trim().indexOf(mark) === 0 && !lines[i].trim().slice(mark.length).trim())) { code.push(lines[i].slice(Math.min(pad, lines[i].length - lines[i].replace(/^\s+/, '').length))); i++; }
      i++;
      var depth = 0; if (pad) stack.forEach(function (w) { if (w < pad) depth++; });
      box.appendChild(el('div', { cls: 'qb-pre qb-fence', tabindex: '0', style: depth ? 'margin-left:' + depth * 18 + 'px' : null, text: code.join('\n') }));
      flush(); continue;
    }
    if (!line.trim()) { flush(); i++; continue; }
    if ((m = HEAD_RE.exec(line))) {
      var level = m[1].length, h = el('div', { cls: 'qb-h qb-h' + level, role: 'heading', 'aria-level': String(level) });
      var slug = pvSlug(pvInline(h, m[2].replace(/\s+#+$/, '')));
      if (Object.prototype.hasOwnProperty.call(seen, slug)) { seen[slug]++; slug = slug + '-' + seen[slug]; } else seen[slug] = 0;
      h.setAttribute('data-slug', slug);
      box.appendChild(h); flush(); stack = []; i++; continue;
    }
    if (line.trim().charAt(0) === '|' && i + 1 < lines.length && PV_SEP.test(lines[i + 1]) && lines[i + 1].indexOf('-') >= 0) {
      var table = el('table', { cls: 'qb-table' }), head = el('tr'), n = 0;
      pvCells(line).forEach(function (c) { var th = el('th'); pvInline(th, c); head.appendChild(th); n++; });
      table.appendChild(el('thead', null, head));
      var tb = el('tbody');
      i += 2;
      while (i < lines.length && lines[i].trim().charAt(0) === '|') {
        var tr = el('tr'), cells = pvCells(lines[i]);
        for (var k = 0; k < Math.max(n, cells.length); k++) { var td = el('td'); pvInline(td, cells[k] || ''); tr.appendChild(td); }
        tb.appendChild(tr); i++;
      }
      table.appendChild(tb);
      box.appendChild(el('div', { cls: 'qb-tablebox', tabindex: '0' }, table));
      flush(); continue;
    }
    if (/^\s*([-*_])(\s*\1){2,}\s*$/.test(line)) { box.appendChild(el('hr', { cls: 'qb-hr' })); flush(); i++; continue; }
    if ((m = PV_LI.exec(line))) {
      var w0 = width(m[1]);
      while (stack.length && stack[stack.length - 1] >= w0) stack.pop();
      var d = stack.length; stack.push(w0);
      var num = /^\d/.test(m[2]);
      item = el('div', { cls: 'qb-li' + (num ? ' qb-num-li' : ''), role: 'listitem', style: 'margin-left:' + d * 18 + 'px' });
      if (num) item.appendChild(el('span', { cls: 'qb-limark', text: m[2].replace(')', '.') }));
      var bodyNode = el('span', { cls: 'qb-libody' });
      pvInline(bodyNode, m[3]);
      item.appendChild(bodyNode); item.body = bodyNode;
      box.appendChild(item); para = null; i++; continue;
    }
    if (/^\s*>/.test(line)) {
      var q = el('div', { cls: 'qb-quote' }); pvInline(q, line.replace(/^\s*>\s?/, ''));
      box.appendChild(q); flush(); i++; continue;
    }
    // 그 밖의 줄: 목록 아래에 들여 쓴 줄은 그 목록에 잇고, 아니면 문단
    if (item && /^\s+\S/.test(line)) { item.body.appendChild(doc.createTextNode(' ')); pvInline(item.body, line.trim()); i++; continue; }
    if (!para) { para = el('div', { cls: 'qb-p' }); box.appendChild(para); item = null; stack = []; }
    else para.appendChild(doc.createTextNode(' '));
    pvInline(para, line.trim());
    i++;
  }
}
function pvRenderFile() {
  var top = E.pfile.scrollTop;
  clear(E.pfile);
  if (!PV.files) return;
  E.pfile.appendChild(el('div', { cls: 'qb-pfhead' }, el('span', { cls: 'qb-pfonly', text: PV_ONLY }), B('프로젝트 파일 닫기', pvClose, { k: 'pfclose', title: '받은 프로젝트 파일을 화면과 브라우저 보관에서 지웁니다' })));
  E.pfile.appendChild(el('div', { cls: 'qb-pfpath', text: PV.cur }));
  var box = el('div', { cls: 'qb-pfdoc' });
  pvRenderDoc(box, PV.files[PV.cur] || '');
  E.pfile.appendChild(box);
  E.pfile.scrollTop = top;
}
