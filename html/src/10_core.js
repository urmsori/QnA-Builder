// ---------- 바탕: 도우미, 문답 빌더 작업, 브라우저 보관 ----------
// QB_MODE('page' 또는 'confluence'), QB_PROMPT(프롬프트), QB_CSS는 build.py가 이 파일들 앞에 적어 준다.
var CONF = QB_MODE === 'confluence';
var BOX = document.getElementById('qb');
var doc = document;

function el(tag, attrs) {
  var e = doc.createElement(tag), i, k, c;
  if (attrs) for (k in attrs) {
    if (attrs[k] == null || attrs[k] === false) continue;
    if (k === 'cls') e.className = attrs[k];
    else if (k === 'text') e.textContent = attrs[k];
    else if (k.slice(0, 2) === 'on') e.addEventListener(k.slice(2), attrs[k]);
    else if (k === 'disabled' || k === 'checked' || k === 'hidden') e[k] = !!attrs[k];
    else e.setAttribute(k, attrs[k] === true ? '' : attrs[k]);
  }
  for (i = 2; i < arguments.length; i++) {
    c = arguments[i];
    if (c == null || c === false) continue;
    if (Array.isArray(c)) c.forEach(function (x) { if (x != null && x !== false) e.appendChild(typeof x === 'string' ? doc.createTextNode(x) : x); });
    else e.appendChild(typeof c === 'string' ? doc.createTextNode(c) : c);
  }
  return e;
}
function svg(paths) {
  var s = doc.createElementNS('http://www.w3.org/2000/svg', 'svg');
  s.setAttribute('viewBox', '0 0 24 24'); s.setAttribute('aria-hidden', 'true');
  paths.forEach(function (d) { var p = doc.createElementNS('http://www.w3.org/2000/svg', 'path'); p.setAttribute('d', d); s.appendChild(p); });
  return s;
}
function clear(e) { while (e.firstChild) e.removeChild(e.firstChild); }
function clone(x) { return JSON.parse(JSON.stringify(x)); }
function now() { return Date.now(); }
function composing(e) { return e.isComposing || e.keyCode === 229; }
var TOUCH = !!(window.matchMedia && window.matchMedia('(pointer: coarse)').matches);
var MAC = /Mac|iPhone|iPad/.test(navigator.platform || '');

// 문답 빌더 작업: 문답에 오간 말, 정의 트리, 사용자의 자료, 고유어 후보, 빌드 산출물
var W = { turns: [], defs: [], mats: [], cands: [], outs: [] };
// 화면이 함께 지니는 것
var U = {
  undo: [],            // 되돌리기의 기록 [{why, defs, cands}]
  unit: null,          // 정의 트리 저장에서 연 저장 단위
  dirty: false,        // 저장하지 않은 변경
  wrap: null,          // 새 하위 페이지에 쓸 감싼 모양
  sel: null, selSent: -1,
  edit: false, recent: {}, closed: {},
  tab: 'tree', btab: 'check',
  panes: { left: true, chat: true, bottom: true },
  size: { left: 264, chat: 360, bottom: 168 },
  narrow: false, npane: 'chat', treeDot: false,
  busy: false, io: false,
  log: [],             // 문답 칸에 차례로 보이는 것 {k:'turn'|'note'|'err'}
  armed: {}, menu: false, editing: null,
  sugg: [], missing: 0,
  last: null,          // 다시 받기에 쓸 마지막 차례의 기록 (브라우저 보관에는 남기지 않는다)
  full: false
};
var SIZE0 = { left: 264, chat: 360, bottom: 168 };
var MAXMAT = 200000;

// Claude 안 화면인지
var CL = { inside: !CONF && !!(window.claude && typeof window.claude.use === 'function'), sample: null, downloads: null };

// ---------- 브라우저 보관 ----------
function lsGet(k) { try { return window.localStorage.getItem(k); } catch (e) { return null; } }
function lsSet(k, v) { try { window.localStorage.setItem(k, v); } catch (e) { /* 브라우저가 막아도 그대로 동작 */ } }

function metaOf(name) { var m = doc.querySelector('meta[name="' + name + '"]'); return m ? m.getAttribute('content') || '' : ''; }
function findPageId() {
  try { if (window.AJS && AJS.params && AJS.params.pageId) return String(AJS.params.pageId); } catch (e) {}
  var m = metaOf('ajs-page-id'); if (m) return m;
  var q = /[?&]pageId=(\d+)/.exec(location.search); return q ? q[1] : '';
}
function findContext() {
  try { if (window.AJS && typeof AJS.contextPath === 'function') { var c = AJS.contextPath(); if (typeof c === 'string') return c; } } catch (e) {}
  return metaOf('ajs-context-path') || '';
}
var CF = { pageId: CONF ? findPageId() : '', ctx: CONF ? findContext().replace(/\/$/, '') : '', list: [], space: '' };
var KEY_WORK = CONF ? 'qna-builder-v1:' + CF.pageId : 'qna-builder-v1';
var KEY_LLM = 'qna-builder-llm', KEY_LAYOUT = 'qna-builder-layout', KEY_VIEW = 'qna-builder-view';

function packDefs(defs) { return defs.map(function (d) { return [d.level, d.name, d.sents.slice()]; }); }
function unpackDefs(a) {
  var out = [];
  (Array.isArray(a) ? a : []).forEach(function (x) {
    if (Array.isArray(x) && typeof x[1] === 'string') out.push({ level: Math.max(1, Math.min(6, x[0] | 0 || 1)), name: x[1], sents: (Array.isArray(x[2]) ? x[2] : []).map(function (s) { s = String(s); return /^- /.test(s) ? s : '- ' + s; }) });
  });
  return out;
}
// 작업 파일의 모양
function workFile(skip) {
  var o = { kind: 'qna-builder', turns: W.turns.map(function (t) { return { who: t.who, text: t.text }; }) };
  if (!skip || skip.indexOf('defs') < 0) o.defs = packDefs(W.defs);
  o.mats = clone(W.mats); o.cands = clone(W.cands);
  if (!skip || skip.indexOf('outs') < 0) o.outs = clone(W.outs);
  return o;
}
function pairs(a) { return (Array.isArray(a) ? a : []).filter(function (x) { return Array.isArray(x) && x.length >= 2; }).map(function (x) { return [String(x[0]), String(x[1])]; }); }
function readWork(o, into) {
  into = into || W;
  if (Array.isArray(o.turns)) into.turns = o.turns.filter(function (t) { return t && typeof t.text === 'string'; }).map(function (t) { return { who: t.who === 'user' ? 'user' : 'builder', text: t.text }; });
  if (Array.isArray(o.defs)) into.defs = unpackDefs(o.defs);
  if (Array.isArray(o.mats)) into.mats = pairs(o.mats);
  else if (typeof o.material === 'string' && o.material) into.mats = [['붙여 넣은 글', o.material]];
  if (Array.isArray(o.cands)) into.cands = pairs(o.cands);
  if (Array.isArray(o.outs)) into.outs = pairs(o.outs);
  return into;
}
function emptyWork() { return { turns: [], defs: [], mats: [], cands: [], outs: [] }; }

function saveWork() {
  var o = workFile();
  o.undo = U.undo.map(function (u) { return { why: u.why, defs: packDefs(u.defs), cands: u.cands }; });
  o.unit = U.unit; o.dirty = U.dirty; o.wrap = U.wrap; o.many = !!U.many;
  lsSet(KEY_WORK, JSON.stringify(o));
}
function loadWork() {
  var raw = lsGet(KEY_WORK), o;
  if (!raw) return;
  try { o = JSON.parse(raw); } catch (e) { return; }
  if (!o || typeof o !== 'object') return;
  readWork(o);
  if (Array.isArray(o.undo)) U.undo = o.undo.filter(function (u) { return u && Array.isArray(u.defs); }).map(function (u) { return { why: String(u.why || ''), defs: unpackDefs(u.defs), cands: pairs(u.cands) }; }).slice(-20);
  if (o.unit && typeof o.unit === 'object' && typeof o.unit.name === 'string') U.unit = o.unit;
  U.dirty = !!o.dirty; U.many = !!o.many;
  if (o.wrap && typeof o.wrap.pre === 'string' && typeof o.wrap.post === 'string') U.wrap = o.wrap;
}
// 문답 빌더 작업이 바뀔 때마다 부른다
// 보내기와 다시 받기 밖의 일로 문답 빌더 작업이 바뀌는 것이므로 마지막 차례의 기록을 지운다
function changed(treeChanged) {
  U.dirty = true;
  if (U.last) { U.last = null; if (E.log) renderLog(); }
  if (treeChanged !== false) afterTree();
  saveWork();
}

// 되돌리기에 쓸 기록
function pushUndo(why) {
  U.undo.push({ why: why, defs: clone(W.defs), cands: clone(W.cands) });
  if (U.undo.length > 20) U.undo.splice(0, U.undo.length - 20);
}

// IndexedDB: 폴더 저장에서 고른 폴더
function idb(mode, fn) {
  return new Promise(function (res) {
    try {
      var rq = window.indexedDB.open('qna-builder', 1);
      rq.onupgradeneeded = function () { rq.result.createObjectStore('kv'); };
      rq.onerror = function () { res(null); };
      rq.onsuccess = function () {
        try {
          var tx = rq.result.transaction('kv', mode), r = fn(tx.objectStore('kv'));
          tx.oncomplete = function () { res(r && r.result); };
          tx.onerror = tx.onabort = function () { res(null); };
        } catch (e) { res(null); }
      };
    } catch (e) { res(null); }
  });
}
function idbGet(k) { return idb('readonly', function (s) { return s.get(k); }); }
function idbSet(k, v) { return idb('readwrite', function (s) { return s.put(v, k); }); }
