// ---------- 여러 파일 정의 트리: 정의 트리 나누기, 정의 트리 합치기, 파일 묶기 ----------
// 나눈 결과와 합친 결과는 skill/src/scripts/여러_파일_정의_트리.py와 글자까지 같아야 한다.
var MF_DIR = '정의_트리', MF_README = 'README.md';
var MF_HEAD = /^(#{1,6}) +(.+)$/, MF_ITEM = /^\d+\. \[([^\[\]]+)\]\(([^()\s]+)\)$/, MF_SCHEME = /^[A-Za-z][A-Za-z0-9+.-]*:/;
function mfLink() { return /\[([^\[\]]+)\]\(([^()\s]*)\)/g; }
function mfStop(msg) { var e = new Error(msg); e.mf = msg; return e; }

// 경로는 `/`로 나눈 글이고 하위 폴더를 뿌리로 본다
function mfNorm(path) {
  var out = [];
  String(path).split('/').forEach(function (p) {
    if (!p || p === '.') return;
    if (p === '..' && out.length && out[out.length - 1] !== '..') out.pop(); else out.push(p);
  });
  return out;
}
function mfJoinPath(a, b) { return mfNorm((a ? a + '/' : '') + b).join('/'); }
function mfDirname(path) { var i = path.lastIndexOf('/'); return i < 0 ? '' : path.slice(0, i); }
function mfRel(target, start) {
  var t = mfNorm(target), s = mfNorm(start), i = 0;
  while (i < t.length && i < s.length && t[i] === s[i] && t[i] !== '..') i++;
  var out = [];
  for (var j = i; j < s.length; j++) out.push('..');
  out = out.concat(t.slice(i));
  return out.length ? out.join('/') : '.';
}
function mfOther(target) { return !target || target.charAt(0) === '#' || target.charAt(0) === '/' || MF_SCHEME.test(target); }
function mfAddress(name) { return name.split(' ').join('-'); }
function mfFileName(name) { return name.replace(/[ \/\\:*?"<>|]/g, '_'); }
function mfDropBlank(lines) { lines = lines.slice(); if (lines.length && !lines[lines.length - 1].trim()) lines.pop(); return lines; }
function mfOutside(line, change) { return line.split('`').map(function (p, i) { return i % 2 ? p : change(p); }).join('`'); }
function mfWalk(top, out) { out = out || []; out.push(top); top.children.forEach(function (c) { mfWalk(c, out); }); return out; }
function mfDef(level, name) { return { level: level, name: name, body: [], children: [], parent: null, path: null, inside: false }; }

// 정의 트리 나누기: 정의 트리 글 → { 정의_트리 디렉토리에서 본 경로: 글 }
function mfSplit(text) {
  var top = null, stack = [], cur = null, fence = false;
  String(text).split('\n').forEach(function (line) {
    var bar = /^\s*```/.test(line), m = fence || bar ? null : MF_HEAD.exec(line);
    if (bar) fence = !fence;
    if (!m) {
      if (!cur) { if (line.trim()) throw mfStop('첫 정의 이름 줄 앞에 글이 있습니다: ' + line); return; }
      cur.body.push(line); return;
    }
    var level = m[1].length, name = m[2].trim(), d = mfDef(level, name);
    if (!top) {
      if (level !== 1) throw mfStop('첫 정의 이름 줄은 # 한 개로 시작해야 합니다: ' + line);
      top = d;
    } else {
      if (level === 1) throw mfStop('최상위 정의가 둘 이상입니다: ' + name);
      if (level > cur.level + 1) throw mfStop('정의 트리 레벨이 한 번에 둘 이상 깊어집니다: ' + name);
      while (stack[stack.length - 1].level >= level) stack.pop();
      d.parent = stack[stack.length - 1]; d.parent.children.push(d);
    }
    stack.push(d); cur = d;
  });
  if (!top) throw mfStop('정의 이름 줄이 없습니다.');
  var every = mfWalk(top);
  every.forEach(function (d) { d.body = mfDropBlank(d.body); });
  top.path = MF_README;
  every.forEach(function (d) {
    var folder = mfDirname(d.path), seen = {};
    d.children.forEach(function (c) {
      var name = mfFileName(c.name);
      if (Object.prototype.hasOwnProperty.call(seen, name)) throw mfStop('같은 디렉토리에 파일 이름이 같은 정의가 둘 있습니다: ' + c.name);
      if (name === 'README' && !c.children.length) throw mfStop('정의 이름 README는 파일 이름 README.md와 겹칩니다.');
      seen[name] = 1;
      c.path = mfJoinPath(folder, c.children.length ? name + '/' + MF_README : name + '.md');
    });
  });
  var byAddress = {};
  every.forEach(function (d) { var a = mfAddress(d.name); if (!Object.prototype.hasOwnProperty.call(byAddress, a)) byAddress[a] = d; });
  var files = {};
  every.forEach(function (d) {
    var folder = mfDirname(d.path), fileDir = mfJoinPath(MF_DIR, folder);
    function change(part) {
      return part.replace(mfLink(), function (all, label, target) {
        if (target.charAt(0) === '#') {
          var key = target.slice(1);
          if (!Object.prototype.hasOwnProperty.call(byAddress, key)) return all;
          return '[' + label + '](' + mfRel(byAddress[key].path, folder) + ')';
        }
        if (mfOther(target)) return all;
        var i = target.indexOf('#'), path = i < 0 ? target : target.slice(0, i), rest = i < 0 ? '' : target.slice(i);
        if (!path) return all;
        // 정의 트리 글이 하위 폴더의 정의_트리.md에 놓였다고 보고 새 파일의 자리에 맞춘다
        return '[' + label + '](' + mfRel(path, fileDir) + rest + ')';
      });
    }
    var lines = ['# ' + d.name].concat(d.body.map(function (line) { return mfOutside(line, change); }));
    if (d.children.length) {
      lines.push('');
      d.children.forEach(function (c, i) { lines.push((i + 1) + '. [' + c.name + '](' + mfRel(c.path, folder) + ')'); });
    }
    files[d.path] = lines.join('\n') + '\n';
  });
  return files;
}

// 정의 트리 합치기: { 정의_트리 디렉토리에서 본 경로: 글 } → { text, notes }
function mfMerge(files) {
  var notes = [], paths = Object.keys(files).filter(function (p) { return /\.md$/i.test(p); });
  function has(p) { return Object.prototype.hasOwnProperty.call(files, p); }
  function readFile(path, level) {
    var lines = files[path].replace(/^\uFEFF/, '').replace(/\r\n/g, '\n').split('\n');
    if (lines.length && lines[lines.length - 1] === '') lines.pop();
    var first = null, base = 0, stack = [], cur = null, fence = false;
    lines.forEach(function (line) {
      var bar = /^\s*```/.test(line), m = fence || bar ? null : MF_HEAD.exec(line);
      if (bar) fence = !fence;
      if (!m) {
        if (!cur) { if (line.trim()) notes.push(path + ': 정의 이름 줄 앞의 글을 건너뜀'); return; }
        cur.body.push(line); return;
      }
      var count = m[1].length, name = m[2].trim();
      if (!first) { first = mfDef(level, name); base = count; first.path = path; stack = [first]; cur = first; return; }
      var d = mfDef(Math.min(Math.max(level + count - base, level + 1), stack[stack.length - 1].level + 1), name);
      d.path = path; d.inside = true;
      while (stack[stack.length - 1].level >= d.level) stack.pop();
      d.parent = stack[stack.length - 1]; d.parent.children.push(d);
      stack.push(d); cur = d;
    });
    if (!first) { notes.push(path + ': 정의 이름 줄이 없어 건너뜀'); return null; }
    var inside = mfWalk(first);
    inside.slice(0, -1).forEach(function (d) { d.body = mfDropBlank(d.body); });
    return first;
  }
  function readFolder(folder, level) {
    var readme = mfJoinPath(folder, MF_README);
    if (!has(readme)) { notes.push((folder || '.') + ': README.md가 없어 건너뜀'); return null; }
    var d = readFile(readme, level);
    if (!d) return null;
    var listed = [], body = d.body;
    if (!d.children.length) {
      var cut = body.length;
      while (cut > 0 && MF_ITEM.test(body[cut - 1])) cut--;
      listed = body.slice(cut).map(function (line) { return MF_ITEM.exec(line)[2]; });
      d.body = listed.length ? mfDropBlank(body.slice(0, cut)) : body;
    }
    // 이 디렉토리 바로 아래의 md 파일과 md 파일이 든 디렉토리
    var waiting = {}, names = {}, pre = folder ? folder + '/' : '';
    paths.forEach(function (p) {
      if (p.slice(0, pre.length) !== pre) return;
      var rest = p.slice(pre.length), i = rest.indexOf('/');
      if (i < 0) { if (rest !== MF_README) names[rest] = 'file'; } else names[rest.slice(0, i)] = 'folder';
    });
    Object.keys(names).sort().forEach(function (n) { if (n.charAt(0) !== '.') waiting[pre + n] = names[n]; });
    var order = [];
    listed.forEach(function (target) {
      var i = target.indexOf('#'), path = i < 0 ? target : target.slice(0, i), rel = mfJoinPath(folder, path);
      if (rel.slice(-MF_README.length - 1) === '/' + MF_README) rel = rel.slice(0, -MF_README.length - 1);
      if (Object.prototype.hasOwnProperty.call(waiting, rel)) order.push(rel);
      else notes.push(readme + ': 아래 정의 목록의 ' + target + ' 가 없어 건너뜀');
    });
    Object.keys(waiting).forEach(function (rel) {
      if (order.indexOf(rel) < 0) { notes.push(rel + ': 아래 정의 목록에 없어 뒤에 붙임'); order.push(rel); }
    });
    order.forEach(function (rel) {
      if (d.children.some(function (c) { return c.path === rel; })) return;
      var child = waiting[rel] === 'folder' ? readFolder(rel, level + 1) : readFile(rel, level + 1);
      if (child) { child.parent = d; d.children.push(child); }
    });
    return d;
  }
  var top = readFolder('', 1);
  if (!top) throw mfStop('디렉토리 바로 아래의 README.md에서 최상위 정의를 읽지 못했습니다.');
  var defs = mfWalk(top), byPath = {};
  defs.forEach(function (d) {
    if (d.inside) return;
    var full = mfJoinPath(MF_DIR, d.path);
    byPath[full] = d;
    if (full.slice(-MF_README.length) === MF_README) byPath[mfDirname(full)] = d;
  });
  var blocks = defs.map(function (d) {
    if (d.level > 6) throw mfStop('디렉토리가 여섯 단계보다 깊어 md 파일 하나로 합치지 못합니다: ' + d.path);
    var fileDir = mfDirname(mfJoinPath(MF_DIR, d.path));
    function change(part) {
      return part.replace(mfLink(), function (all, label, target) {
        if (mfOther(target)) return all;
        var i = target.indexOf('#'), path = i < 0 ? target : target.slice(0, i), mark = i < 0 ? '' : '#', rest = i < 0 ? '' : target.slice(i + 1);
        if (!path) return all;
        var full = mfJoinPath(fileDir, path);
        if (Object.prototype.hasOwnProperty.call(byPath, full) && !rest) return '[' + label + '](#' + mfAddress(byPath[full].name) + ')';
        return '[' + label + '](' + mfRel(full, '') + mark + rest + ')';
      });
    }
    return [new Array(d.level + 1).join('#') + ' ' + d.name].concat(d.body.map(function (line) { return mfOutside(line, change); })).join('\n');
  });
  return { text: blocks.join('\n\n') + '\n', notes: notes };
}

// ---------- 파일 묶기: 줄이지 않고 그대로 담는 zip ----------
var CRC_TABLE = null;
function crc32(bytes) {
  if (!CRC_TABLE) {
    CRC_TABLE = [];
    for (var n = 0; n < 256; n++) { var c = n; for (var k = 0; k < 8; k++) c = c & 1 ? 0xEDB88320 ^ (c >>> 1) : c >>> 1; CRC_TABLE.push(c >>> 0); }
  }
  var crc = 0xFFFFFFFF;
  for (var i = 0; i < bytes.length; i++) crc = CRC_TABLE[(crc ^ bytes[i]) & 0xFF] ^ (crc >>> 8);
  return (crc ^ 0xFFFFFFFF) >>> 0;
}
// entries: [[경로, 글]] → Uint8Array
function zipOf(entries) {
  var enc = new TextEncoder(), parts = [], central = [], offset = 0;
  function u16(n) { return [n & 255, (n >>> 8) & 255]; }
  function u32(n) { return [n & 255, (n >>> 8) & 255, (n >>> 16) & 255, (n >>> 24) & 255]; }
  entries.forEach(function (e) {
    var name = enc.encode(e[0]), data = enc.encode(e[1]), crc = crc32(data);
    // 날짜는 1980-01-01, 파일 이름은 UTF-8
    var common = [].concat(u16(20), u16(0x0800), u16(0), u16(0), u16(0x21), u32(crc), u32(data.length), u32(data.length), u16(name.length), u16(0));
    var local = new Uint8Array([0x50, 0x4B, 0x03, 0x04].concat(common));
    central.push({ head: new Uint8Array([0x50, 0x4B, 0x01, 0x02].concat(u16(20), common, u16(0), u16(0), u16(0), u32(0), u32(offset))), name: name });
    parts.push(local, name, data);
    offset += local.length + name.length + data.length;
  });
  var start = offset, size = 0;
  central.forEach(function (c) { parts.push(c.head, c.name); size += c.head.length + c.name.length; });
  parts.push(new Uint8Array([0x50, 0x4B, 0x05, 0x06].concat(u16(0), u16(0), u16(entries.length), u16(entries.length), u32(size), u32(start), u16(0))));
  var total = 0; parts.forEach(function (p) { total += p.length; });
  var out = new Uint8Array(total), at = 0;
  parts.forEach(function (p) { out.set(p, at); at += p.length; });
  return out;
}
