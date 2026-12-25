// ---------- 정의 트리: 글의 모양, 정의 반영, 점검, LLM과 주고받는 글 ----------
var LINK_RE = /\[([^\]]*)\]\(([^)]*)\)/g;
var HEAD_RE = /^(#{1,6})\s+(.+?)\s*$/;

function plain(s) { return s.replace(LINK_RE, '$1'); }          // 링크를 가리키는 말만 남긴 글
function sentBody(s) { return s.replace(/^- /, ''); }
function addrOf(name) { return name.replace(/ /g, '-'); }
function cleanName(s) { return s.replace(/\s+/g, ' ').replace(/^#+\s*/, '').replace(/\s*#+$/, '').trim(); }
function escRe(s) { return s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'); }
function indexOfDef(defs, name) { for (var i = 0; i < defs.length; i++) if (defs[i].name === name) return i; return -1; }
function parentOf(defs, i) { for (var j = i - 1; j >= 0; j--) if (defs[j].level < defs[i].level) return j; return -1; }
function subEnd(defs, i) { var j = i + 1; while (j < defs.length && defs[j].level > defs[i].level) j++; return j; }
function hasKids(defs, i) { return i + 1 < defs.length && defs[i + 1].level > defs[i].level; }
function rootName() { return W.defs.length ? W.defs[0].name : ''; }

// 정의 번호: 정의 트리 레벨 2부터, 위 정의의 번호 뒤에 차례를 이은 번호
function numbersOf(defs) {
  var nums = [], count = [];
  defs.forEach(function (d, i) {
    var p = parentOf(defs, i);
    if (p < 0) { nums.push(''); count[i] = 0; return; }
    count[p] = (count[p] || 0) + 1; count[i] = 0;
    nums.push((nums[p] ? nums[p] + '.' : '') + count[p]);
  });
  return nums;
}

// 정의 트리 글
function treeText(defs) {
  if (!defs.length) return '';
  return defs.map(function (d) {
    return new Array(d.level + 1).join('#') + ' ' + d.name + (d.sents.length ? '\n' + d.sents.join('\n') : '');
  }).join('\n\n') + '\n';
}
function parseTree(text) {
  var defs = [], cur = null;
  String(text).replace(/^\uFEFF/, '').replace(/\r\n?/g, '\n').split('\n').forEach(function (line) {
    var m = HEAD_RE.exec(line);
    if (m) { cur = { level: m[1].length, name: cleanName(m[2]), sents: [] }; defs.push(cur); return; }
    var t = line.trim();
    if (!cur || !t) return;
    cur.sents.push(/^- /.test(t) ? '- ' + t.slice(2).trim() : '- ' + t);
  });
  return defs;
}

// 정의 문장을 링크와 그 밖의 글로 나눈다
function tokensOf(text) {
  var out = [], last = 0, m;
  LINK_RE.lastIndex = 0;
  while ((m = LINK_RE.exec(text))) {
    if (m.index > last) out.push({ t: 'text', s: text.slice(last, m.index) });
    out.push({ t: 'link', word: m[1], href: m[2], raw: m[0] });
    last = m.index + m[0].length;
  }
  if (last < text.length) out.push({ t: 'text', s: text.slice(last) });
  return out;
}
function namesRe(names) {
  var a = names.filter(function (n) { return n; }).slice().sort(function (x, y) { return y.length - x.length; });
  return a.length ? new RegExp(a.map(escRe).join('|'), 'g') : null;
}
// 링크 밖 글에서 다른 정의 이름이 글자 그대로 쓰인 자리를 찾는다. 긴 정의 이름부터, 자기 정의 이름은 빼고.
function linkMissing(sent, self, re) {
  var found = [], out = '';
  tokensOf(sent).forEach(function (tk) {
    if (tk.t === 'link') { out += tk.raw; return; }
    out += re ? tk.s.replace(re, function (n) {
      if (n === self) return n;
      found.push(n);
      return '[' + n + '](#' + addrOf(n) + ')';
    }) : tk.s;
  });
  return { text: out, found: found };
}

var K_UNUSED = '어느 정의 문장에도 쓰이지 않은 정의 이름';
var K_PARENT = '바로 위 정의의 정의 문장에 쓰이지 않은 정의 이름';
var K_DEAD = '가리키는 정의가 없는 링크';
var K_NOLINK = '링크가 빠진 정의 이름';

// 화면의 정의 트리 점검 → 점검 제안의 목록
function checkTree(defs) {
  var out = [], missing = 0;
  var re = namesRe(defs.map(function (d) { return d.name; }));
  var addrs = {}, texts = defs.map(function (d) { return d.sents.map(plain).join('\n'); });
  defs.forEach(function (d) { addrs[addrOf(d.name)] = 1; });
  defs.forEach(function (d, i) {
    if (i > 0 && d.level > 1) {
      var used = false, j;
      for (j = 0; j < defs.length && !used; j++) if (j !== i && texts[j].indexOf(d.name) >= 0) used = true;
      if (!used) out.push({ name: d.name, kind: K_UNUSED, extra: '' });
      else { j = parentOf(defs, i); if (j >= 0 && texts[j].indexOf(d.name) < 0) out.push({ name: d.name, kind: K_PARENT, extra: defs[j].name }); }
    }
    var dead = [], lack = [];
    d.sents.forEach(function (s) {
      tokensOf(s).forEach(function (tk) {
        if (tk.t === 'link' && tk.href.charAt(0) === '#' && !addrs[tk.href.slice(1)] && dead.indexOf(tk.href.slice(1)) < 0) dead.push(tk.href.slice(1));
      });
      var r = linkMissing(s, d.name, re);
      missing += r.found.length;
      r.found.forEach(function (n) { if (lack.indexOf(n) < 0) lack.push(n); });
    });
    dead.forEach(function (h) { out.push({ name: d.name, kind: K_DEAD, extra: h }); });
    if (lack.length) out.push({ name: d.name, kind: K_NOLINK, extra: lack.join(', ') });
  });
  return { list: out, missing: missing };
}
// 점검 제안을 LLM에게 주는 글
function suggText() {
  var n = 0; W.defs.forEach(function (d) { n += d.sents.length; });
  return ['정의 ' + W.defs.length + ', 정의 문장 ' + n + ', 제안 ' + U.sugg.length].concat(U.sugg.map(suggLine)).join('\n');
}
function suggLine(s) { return '- ' + s.name + ': ' + s.kind + (s.extra ? ' (' + s.extra + ')' : ''); }
// 링크 걸기
function linkAll(defs) {
  var re = namesRe(defs.map(function (d) { return d.name; })), n = 0;
  defs.forEach(function (d) {
    d.sents = d.sents.map(function (s) { var r = linkMissing(s, d.name, re); n += r.found.length; return r.text; });
  });
  return n;
}

// ---------- 정의 반영 ----------
function parseDefSection(text) {
  var lines = text.split('\n').map(function (l) { return l.trim(); }).filter(function (t) { return t && t.charAt(0) !== '=' && t.charAt(0) !== '`'; });
  function bullet(t) { return /^[-*] /.test(t) || t === '-' || t === '*'; }
  var anyHead = lines.some(function (t) { return HEAD_RE.test(t); });
  var anyBullet = lines.some(bullet);
  var items = [], cur = null;
  lines.forEach(function (t) {
    var m = HEAD_RE.exec(t);
    if (m) { cur = { h: m[1].length, name: cleanName(m[2]), sents: [], del: false }; items.push(cur); return; }
    if (t === '(삭제)') { if (cur) cur.del = true; return; }
    if (bullet(t)) { var b = t.slice(2).trim(); if (cur && b === '(삭제)') cur.del = true; else if (cur && b) cur.sents.push('- ' + b); return; }
    if (!anyHead) { cur = { h: 0, name: cleanName(t), sents: [], del: false }; items.push(cur); return; }
    if (!anyBullet && cur) cur.sents.push('- ' + t);
  });
  return items.filter(function (it) { return it.name; });
}
function sameList(a, b) { return a.length === b.length && a.every(function (x, i) { return x === b[i]; }); }
function moveDef(defs, i, pName) {
  var cut = defs.splice(i, subEnd(defs, i) - i), p = indexOfDef(defs, pName);
  var delta = Math.min(6, defs[p].level + 1) - cut[0].level;
  cut.forEach(function (d) { d.level = Math.max(1, Math.min(6, d.level + delta)); });
  Array.prototype.splice.apply(defs, [subEnd(defs, p), 0].concat(cut));
}
// LLM이 낸 정의 하나 it { name, parent, sents, del }를 지금의 정의 트리에 갈아 끼운다.
// parent는 바로 위 정의의 정의 이름 (없이 왔으면 null). 추가하거나 고친 정의 이름을 recent에 적는다.
// 돌려주는 것: did 한 일의 목록, lost 찾지 못한 parent의 값 (없으면 null), under 놓은 자리의 정의 이름
function applyDef(defs, it, recent) {
  var did = [], j, i = indexOfDef(defs, it.name), p, e;
  var pName = it.parent == null || it.parent === '' ? null : it.parent, lost = null;
  if (pName !== null && indexOfDef(defs, pName) < 0) { lost = pName; pName = null; }
  function out() { return { did: did, lost: lost, under: lost === null ? '' : underOf(defs, it.name) }; }
  if (!defs.length) {
    if (it.del) return out();
    defs.push({ level: 1, name: it.name, sents: it.sents.slice() }); recent[it.name] = 1; did.push('추가');
    return out();
  }
  if (it.del) {
    if (i > 0 && defs[i].level > 1) {
      for (j = i + 1, e = subEnd(defs, i); j < e; j++) defs[j].level--;
      defs.splice(i, 1); did.push('삭제');
    }
    lost = null;
    return out();
  }
  if (i >= 0) {
    if (it.sents.length && !sameList(defs[i].sents, it.sents)) { defs[i].sents = it.sents.slice(); recent[it.name] = 1; did.push('정의 문장 교체'); }
    if (pName !== null && i > 0 && defs[i].level > 1) {
      p = indexOfDef(defs, pName);
      if (p !== parentOf(defs, i) && !(p >= i && p < subEnd(defs, i))) { moveDef(defs, i, pName); recent[it.name] = 1; did.push('이동'); }
    }
    return out();
  }
  p = pName !== null ? indexOfDef(defs, pName) : -1;
  if (p < 0) {
    for (j = 0; j < defs.length; j++) if (defs[j].sents.some(function (s) { return plain(s).indexOf(it.name) >= 0; })) { p = j; break; }
    if (p < 0) p = 0;
  }
  defs.splice(subEnd(defs, p), 0, { level: Math.min(6, defs[p].level + 1), name: it.name, sents: it.sents.slice() });
  recent[it.name] = 1; did.push('추가');
  return out();
}
function underOf(defs, name) { var i = indexOfDef(defs, name), p = i < 0 ? -1 : parentOf(defs, i); return p < 0 ? '' : defs[p].name; }
// 정의 구역 읽기로 얻은 items를 차례로 반영한다. 바로 위 정의는 낸 글에서 그 줄보다 위에 있고 #가 더 적은 가장 가까운 정의 이름 줄의 정의.
function applyItems(defs, items, recent) {
  var any = false;
  items.forEach(function (it, k) {
    var pName = null, j;
    if (it.h > 0) for (j = k - 1; j >= 0; j--) if (items[j].h > 0 && items[j].h < it.h) { pName = items[j].name; break; }
    if (applyDef(defs, { name: it.name, parent: pName, sents: it.sents, del: it.del }, recent).did.length) any = true;
  });
  return any;
}
function dropCandsThatAreDefs() {
  W.cands = W.cands.filter(function (c) { return indexOfDef(W.defs, c[0]) < 0; });
}

// ---------- 고유어 후보 받기 ----------
function sentText() { return W.defs.map(function (d) { return d.sents.map(plain).join('\n'); }).join('\n'); }
// 고유어 하나를 받는다. 받았으면 true
function takeCand(word, at, all) {
  if (all == null) all = sentText();
  if (!word || word.length > 30) return false;
  if (all.indexOf(word) < 0) return false;
  if (indexOfDef(W.defs, word) >= 0) return false;
  if (W.cands.some(function (c) { return c[0] === word; })) return false;
  if (indexOfDef(W.defs, at) < 0) at = '';
  W.cands.push([word, at]);
  return true;
}
// 고유어 후보 답 구역의 줄들
function takeCands(text) {
  var added = 0, all = sentText();
  text.split('\n').forEach(function (line) {
    var t = line.trim().replace(/^- /, '').trim();
    if (!t || t === '(없음)') return;
    var bar = t.indexOf('|'), word = (bar < 0 ? t : t.slice(0, bar)).trim(), at = bar < 0 ? '' : t.slice(bar + 1).trim();
    if (takeCand(word, at, all)) added++;
  });
  return added;
}

// ---------- 빌드 산출물 받기 ----------
// 파일 이름과 내용 하나를 빌드 산출물로 받는다. 받았으면 [파일 이름, 내용], 아니면 null
function takeOut(name, text) {
  name = String(name == null ? '' : name).replace(/^[#`*\s]+/, '').replace(/[#`*\s]+$/, '');
  var body = String(text == null ? '' : text).replace(/\r\n?/g, '\n').split('\n');
  while (body.length && !body[0].trim()) body.shift();
  while (body.length && !body[body.length - 1].trim()) body.pop();
  if (body.length >= 2 && /^```/.test(body[0].trim()) && body[body.length - 1].trim() === '```') body = body.slice(1, -1);
  var content = body.join('\n').replace(/\s+$/, '');
  if (!name || !content.trim()) return null;
  content += '\n';
  var at = -1;
  W.outs.forEach(function (o, k) { if (o[0] === name) at = k; });
  if (at >= 0) W.outs[at][1] = content; else W.outs.push([name, content]);
  return [name, content];
}
// 빌드 산출물 구역의 줄들
function takeOuts(lines) {
  var parts = [], cur = null, n = 0;
  lines.forEach(function (l) {
    if (secName(l) === '빌드 산출물') { cur = []; parts.push(cur); return; }
    if (cur) cur.push(l);
  });
  parts.forEach(function (p) {
    var i = 0;
    while (i < p.length && !p[i].trim()) i++;
    if (i >= p.length) return;
    if (takeOut(p[i], p.slice(i + 1).join('\n'))) n++;
  });
  return n;
}

// ---------- 생각 걸러 내기 ----------
var TH_OPEN = /<(think|thinking|reasoning|thought)>/i, TH_CLOSE = /<\/(think|thinking|reasoning|thought)>/i;
function stripThink(text) {
  var o, c, rest, guard = 0;
  while (guard++ < 1000) {
    o = TH_OPEN.exec(text);
    if (!o) break;
    rest = text.slice(o.index + o[0].length);
    c = TH_CLOSE.exec(rest);
    if (!c) break;
    text = text.slice(0, o.index) + rest.slice(c.index + c[0].length);
  }
  // 닫는 표시만 남았으면 그 앞을, 여는 표시만 남았으면 그 뒤를 모두 뺀다
  var last = -1, re = new RegExp(TH_CLOSE.source, 'ig'), m;
  while ((m = re.exec(text))) last = m.index + m[0].length;
  if (last >= 0) text = text.slice(last);
  o = TH_OPEN.exec(text);
  if (o) text = text.slice(0, o.index);
  return text;
}
// 닫히지 않은 생각 표시 안의 글 (없으면 null)
function openThought(text) {
  var o, c, rest, guard = 0;
  while (guard++ < 1000) {
    o = TH_OPEN.exec(text);
    if (!o) return null;
    rest = text.slice(o.index + o[0].length);
    c = TH_CLOSE.exec(rest);
    if (!c) return rest;
    text = rest.slice(c.index + c[0].length);
  }
  return null;
}
// 답의 글이 조각의 목록으로 오면 글 조각만 잇는다
function contentText(c) {
  if (typeof c === 'string') return c;
  if (Array.isArray(c)) return c.map(function (p) {
    if (typeof p === 'string') return p;
    if (p && (p.type == null || p.type === 'text' || p.type === 'output_text') && typeof p.text === 'string') return p.text;
    return '';
  }).join('');
  return '';
}

// ---------- 구역 답 읽기 ----------
var SEC_RE = /^[ \t]*===[ \t]*(.+?)[ \t]*===[ \t]*$/;
function secName(line) { var m = SEC_RE.exec(line); return m ? m[1] : null; }
// Claude 밖 화면이 답의 글을 구역 답 읽기로 받을지: 말, 정의, 고유어 후보, 빌드 산출물 구역의 구역 줄이 있는지
var OUT_SECS = { '말': 1, '정의': 1, '고유어 후보': 1, '빌드 산출물': 1 };
function hasSecLine(text) { return text.split('\n').some(function (l) { var n = secName(l); return n !== null && OUT_SECS[n] === 1; }); }
function readAnswer(raw) {
  var lines = stripThink(String(raw || '')).replace(/\r\n?/g, '\n').split('\n');
  var res = { says: [], defs: [], cands: [], acts: [], outLines: null, check: false };
  var bo = -1, i;
  for (i = 0; i < lines.length; i++) if (secName(lines[i]) === '빌드 산출물') { bo = i; break; }
  var head = bo < 0 ? lines : lines.slice(0, bo);
  if (bo >= 0) res.outLines = lines.slice(bo);
  var cur = '말', buf = [];
  function flush() {
    var text = buf.join('\n');
    if (cur === '말') { if (text.trim()) res.says.push(text.trim()); }
    else if (cur === '정의') res.defs.push(text);
    else if (cur === '고유어 후보') res.cands.push(text);
    else if (cur === '행동') text.split('\n').forEach(function (l) { l = l.trim().replace(/^- /, '').trim(); if (l && l !== '(없음)') res.acts.push(l); });
    buf = [];
  }
  head.forEach(function (l) {
    var n = secName(l);
    if (n === null) { buf.push(l); return; }
    flush(); cur = n;
    if (n === '점검') res.check = true;
  });
  flush();
  return res;
}
// 조금씩 받는 동안의 모습: 지금 하는 일과 그때까지 받은 LLM의 말
// calls는 그때까지 모은 tool_calls, last는 방금 온 조각이 도구 호출이면 그 차례 (아니면 -1), sections는 구역으로 내는 답을 쓰는 화면인지
function progressOf(content, reasoning, calls, last, sections) {
  var vis = stripThink(content), say = sections || hasSecLine(vis) ? sayOf(vis) : vis.trim();
  if (calls && last >= 0 && calls[last]) {
    if (calls[last].function.name !== 'write_definitions') return { state: 'text', say: say };
    var before = 0, i, names = argNames(calls[last].function.arguments);
    for (i = 0; i < last; i++) if (calls[i] && calls[i].function.name === 'write_definitions') before += argNames(calls[i].function.arguments).length;
    if (!names.length) return { state: 'def', name: '', count: 0, say: say };
    return { state: 'def', name: names[names.length - 1], count: before + names.length, say: say };
  }
  var th = openThought(content);
  if (th !== null) return { state: 'think', text: th, say: say };
  if (!vis.trim()) return reasoning ? { state: 'think', text: reasoning, say: '' } : { state: 'wait', say: '' };
  return { state: 'text', say: say };
}
// 도구 호출의 인자로 모은 글에서 "name" 뒤에 :와 닫는 따옴표까지 온 글들
function argNames(text) {
  var re = /"name"\s*:\s*"((?:[^"\\]|\\.)*)"/g, out = [], m, v;
  while ((m = re.exec(String(text || '')))) {
    try { v = JSON.parse('"' + m[1] + '"'); } catch (e) { v = m[1]; }
    out.push(String(v));
  }
  return out;
}
function sayOf(vis) {
  var lines = vis.split('\n');
  // 아직 다 오지 않은 구역 줄은 보이지 않게 한다
  if (/^[ \t]*=/.test(lines[lines.length - 1]) && secName(lines[lines.length - 1]) === null) lines.pop();
  var says = [], cur = '말', buf = [], stop = false;
  lines.forEach(function (l) {
    if (stop) return;
    var n = secName(l);
    if (n === null) { if (cur === '말') buf.push(l); return; }
    if (buf.join('\n').trim()) says.push(buf.join('\n').trim());
    buf = []; cur = n;
    if (n === '빌드 산출물') stop = true;
  });
  if (!stop && buf.join('\n').trim()) says.push(buf.join('\n').trim());
  return says.join('\n\n');
}

// ---------- LLM 입력 ----------
function section(name, body) { return '===' + name + '===\n' + (body && body.trim() ? body.replace(/\s+$/, '') : '(없음)'); }
// ctx.inside이면 구역으로 내는 답을 쓰는 화면: 할 수 있는 행동 구역과 행동의 결과 구역을 더하고 그 화면의 프롬프트를 쓴다
function buildInput(ctx) {
  var parts = [
    section('사용자의 자료', W.mats.map(function (m) { return '자료 이름: ' + m[0] + '\n' + m[1].replace(/\s+$/, ''); }).join('\n\n')),
    section('문답', W.turns.map(function (t) { return (t.who === 'user' ? '사용자: ' : '문답 빌더: ') + t.text; }).join('\n\n')),
    section('정의 트리', treeText(W.defs)),
    section('고유어 후보', W.cands.map(function (c) { return c[0] + ' | ' + c[1]; }).join('\n')),
    section('지금의 빌드 산출물', W.outs.map(function (o) { return '파일 이름: ' + o[0] + '\n' + o[1].replace(/\s+$/, ''); }).join('\n\n')),
    section('정의 트리 점검 도구의 제안', ctx.sugg || '')
  ];
  if (ctx.inside) {
    parts.push(section('할 수 있는 행동', ctx.actions));
    parts.push(section('행동의 결과', ctx.results.map(function (r) { return '행동: ' + r[0] + '\n결과: ' + r[1]; }).join('\n\n')));
  }
  parts.push(section('사용자의 말', ctx.said));
  return (ctx.inside ? QB_PROMPT_IN : QB_PROMPT).replace(/\s+$/, '') + '\n\n' + parts.join('\n\n') + '\n';
}

// 용어 풀이: 문답 빌더 프롬프트에 든 정의의 정의 문장
var GLOSS = (function () {
  var g = {};
  parseTree(QB_PROMPT).concat(parseTree(QB_PROMPT_IN)).forEach(function (d) { if (!g[d.name]) g[d.name] = d.sents.map(function (s) { return plain(sentBody(s)); }); });
  return g;
})();
