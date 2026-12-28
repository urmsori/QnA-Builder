// ---------- 화면: 칸, 정의 트리 표시, 고치기, 문답 ----------
var E = {};
var PROG = { t0: 0, timer: null, p: null, again: false };
var SUF = ' 뽑은 고유어는 정의로 세우지 말고 고유어 후보로만 알려 줘.';
var BUSY_NOTE = '문답 빌더가 작성하는 중입니다. 답이 온 뒤에 다시 눌러 주세요.';
var EMPTY_TREE = '아직 정의가 없습니다. 오른쪽에서 정리하고 싶은 대상을 말하면 최상위 정의부터 여기에 작성됩니다. 이미 적어 둔 글이나 파일이 있으면 문답에 붙여 넣거나 자료 붙이기로 건네세요. 주소를 적으면 문답 빌더가 읽어 봅니다. 화면에 적힌 정의 트리, 정의 문장 같은 말에 마우스를 올리면 그 말의 풀이가 나옵니다.';
var FIRST_SAY = '무엇을 정리하고 싶으신가요? 아래의 빠른 말을 눌러도 되고, 고치기를 켜고 정의 이름을 누르면 그 정의에 할 수 있는 일이 나오고, Ctrl+Shift+P로 명령을 찾아도 됩니다.';
var REDO_TIP = '이 답을 버리고 같은 말로 다시 받습니다. 이 답으로 바뀐 정의 트리, 고유어 후보, 빌드 산출물, 사용자의 자료도 답을 받기 전으로 돌아갑니다.';
var QUICK = ['제안해 줘', '고유어를 뽑아봐', '점검해봐', '다음 정의 트리 레벨로', '빠진 내용을 물어봐'];
var ICON = {
  list: ['M4 6h3M4 12h3M4 18h3M10 6h10M10 12h10M10 18h10'],
  chat: ['M4 5h16v11H10l-5 4v-4H4z'],
  check: ['M12 3l8 3v6c0 4.4-3.3 7.7-8 9-4.7-1.3-8-4.6-8-9V6z', 'M9 12l2 2 4-4'],
  clip: ['M19.5 11.5l-8 8a5 5 0 0 1-7-7l8.5-8.5a3.4 3.4 0 0 1 4.8 4.8L9.5 17a1.8 1.8 0 0 1-2.6-2.6L14 7.5'],
  gear: ['M4 7h9M17 7h3M4 17h3M11 17h9', 'M15 5v4M9 15v4'],
  bulb: ['M9 18h6M10 21h4', 'M12 3a6 6 0 0 0-4 10.5c.7.7 1 1.5 1 2.5h6c0-1 .3-1.8 1-2.5A6 6 0 0 0 12 3z']
};

function B(label, fn, o) {
  o = o || {};
  var b = el('button', { type: 'button', cls: o.cls, title: o.title, disabled: o.disabled, 'data-k': o.k || label, 'aria-label': o.aria, 'aria-pressed': o.pressed == null ? null : String(o.pressed) }, label);
  if (fn) b.addEventListener('click', fn);
  return b;
}
function term(e, names) {
  e.setAttribute('data-qb-term', names.join('|'));
  if (!/^(BUTTON|INPUT|TEXTAREA)$/.test(e.tagName)) { e.setAttribute('tabindex', '0'); e.className += (e.className ? ' ' : '') + 'qb-term'; }
  return e;
}
function saveFeature() { return !CL.inside && (CONF ? !!CF.pageId : FS.can); }
function showNote(text) { U.log.push({ k: 'note', text: text }); renderLog(); }
function showErr(text) { U.log.push({ k: 'err', text: text }); renderLog(); if (U.narrow && U.npane !== 'chat' && !E.veil) { /* 오류 알림은 문답 칸에 남는다 */ } }

// 두 번 눌러야 하는 단추
var ARM_NOW = false;
function arm(key, fn) {
  if (U.armed[key]) { clearTimeout(U.armed[key]); delete U.armed[key]; fn(); return; }
  disarmAll();
  U.armed[key] = setTimeout(function () { delete U.armed[key]; renderAll(); }, 3000);
  ARM_NOW = true;
  renderAll();
}
function disarm(key) { if (U.armed[key]) { clearTimeout(U.armed[key]); delete U.armed[key]; } }
// 한 번 더 누르라는 글로 바뀐 단추를 처음 글로 돌린다. 돌린 것이 있었는지를 돌려준다
function disarmAll() {
  var ks = Object.keys(U.armed);
  ks.forEach(disarm);
  return ks.length > 0;
}
// 초점이 놓인 자리가 없는지
function lostFocus() { var a = doc.activeElement; return !a || a === doc.body || a === doc.documentElement || !a.isConnected; }
// 초점이 놓인 자리가 없으면 말 적는 칸에 둔다. 터치 화면에서는 자판이 올라오지 않도록 그대로 둔다
function focusSay() { if (!TOUCH && !E.veil && lostFocus() && E.say.offsetParent) E.say.focus({ preventScroll: true }); }
function focusKey(key) { var e = key ? BOX.querySelector('[data-k="' + key + '"]') : null; if (e && !e.disabled) { e.focus({ preventScroll: true }); return true; } return false; }

// 정의 트리가 바뀐 뒤: 화면의 정의 트리 점검을 다시 하고 고른 자리를 살핀다
function afterTree() {
  var r = checkTree(W.defs);
  U.sugg = r.list; U.missing = r.missing;
  var i = U.sel == null ? -1 : indexOfDef(W.defs, U.sel);
  if (i < 0) { U.sel = null; U.selSent = -1; U.menu = false; }
  else if (U.selSent >= W.defs[i].sents.length) { U.selSent = -1; U.menu = false; }
}

// ---------- 뼈대 ----------
function mount() {
  BOX.className = (BOX.className ? BOX.className + ' ' : '') + (CONF ? 'qb-conf' : 'qb-page');
  clear(BOX);
  BOX.appendChild(el('style', { text: QB_CSS }));
  E.top = el('div', { cls: 'qb-top' });
  E.rail = el('div', { cls: 'qb-rail', role: 'toolbar', 'aria-label': '칸 단추' });
  E.saves = el('div', { cls: 'qb-saves' });
  E.files = el('div', { cls: 'qb-files' });
  E.listhead = el('div', { cls: 'qb-listhead' });
  E.list = el('div', { cls: 'qb-list', role: 'tree', 'aria-label': '정의 트리 목록' });
  E.gloss = el('div', { cls: 'qb-gloss', 'aria-live': 'polite', hidden: true });
  E.left = el('div', { cls: 'qb-left' }, E.saves, E.files, E.listhead, E.list, E.gloss);
  E.s1 = splitter('left'); E.s2 = splitter('chat'); E.s3 = splitter('bottom');
  E.ctabs = el('div', { cls: 'qb-tabs' });
  E.body = el('div', { cls: 'qb-body' });
  E.body.addEventListener('click', bodyDouble, true);
  E.outs = el('div', { cls: 'qb-outs' });
  E.pfile = el('div', { cls: 'qb-pfile' });
  E.btabs = el('div', { cls: 'qb-tabs' });
  E.blist = el('div', { cls: 'qb-blist' });
  E.bottom = el('div', { cls: 'qb-bottom' }, E.btabs, E.blist);
  E.center = el('div', { cls: 'qb-center' }, E.ctabs, E.body, E.outs, E.pfile, E.s3, E.bottom);
  // 문답 칸
  E.restart = B('문답 새로 시작', restartChat, { k: 'restart', title: '문답에 오간 말을 비우고 처음부터 다시 문답합니다. 정의 트리와 사용자의 자료는 그대로 둡니다.' });
  E.log = el('div', { cls: 'qb-log', role: 'log', 'aria-label': '문답에 오간 말' });
  E.mats = el('div', { cls: 'qb-mats' });
  E.quick = el('div', { cls: 'qb-quick' });
  E.say = el('textarea', { cls: 'qb-say', rows: '2', 'aria-label': '문답 빌더에게 할 말', placeholder: TOUCH ? '질문에 답하거나 할 일을 말하세요. Enter는 줄바꿈입니다.' : '질문에 답하거나 할 일을 말하세요' });
  E.send = B('보내기', function () { if (U.busy) stopSend(); else sendBox(); }, { cls: 'qb-send', k: 'send' });
  E.chat = el('div', { cls: 'qb-chat' },
    el('div', { cls: 'qb-chathead' }, term(el('span', { cls: 'qb-hd', text: '문답 빌더의 문답' }), ['문답 빌더의 문답']), E.restart),
    E.log,
    el('div', { cls: 'qb-compose' }, E.mats, E.quick, el('div', { cls: 'qb-sendrow' }, E.say, E.send)));
  E.work = el('div', { cls: 'qb-work' }, E.rail, E.left, E.s1, E.center, E.s2, E.chat);
  E.status = el('div', { cls: 'qb-status' });
  E.nav = el('div', { cls: 'qb-nav' });
  BOX.appendChild(E.top); BOX.appendChild(E.work); BOX.appendChild(E.status); BOX.appendChild(E.nav);

  E.say.addEventListener('input', sizeSay);
  E.say.addEventListener('keydown', function (e) {
    if (e.key !== 'Enter' || composing(e)) return;
    if (TOUCH || e.shiftKey) return;
    e.preventDefault();
    if (!U.busy) sendBox();
  });
  // 파일을 문답 칸에 끌어다 놓기
  var depth = 0;
  function hasFiles(e) { var t = e.dataTransfer && e.dataTransfer.types; return !!t && Array.prototype.indexOf.call(t, 'Files') >= 0; }
  E.chat.addEventListener('dragenter', function (e) { if (!hasFiles(e)) return; e.preventDefault(); depth++; E.chat.classList.add('qb-drop'); });
  E.chat.addEventListener('dragover', function (e) { if (hasFiles(e)) e.preventDefault(); });
  E.chat.addEventListener('dragleave', function (e) { if (!hasFiles(e)) return; if (--depth <= 0) { depth = 0; E.chat.classList.remove('qb-drop'); } });
  E.chat.addEventListener('drop', function (e) {
    if (!hasFiles(e)) return;
    e.preventDefault(); depth = 0; E.chat.classList.remove('qb-drop');
    attach(Array.prototype.slice.call(e.dataTransfer.files || []));
  });
  // zip 파일 하나를 가운데 칸에 끌어다 놓기: 프로젝트 파일 보기
  E.center.addEventListener('dragover', function (e) { if (hasFiles(e)) e.preventDefault(); });
  E.center.addEventListener('drop', function (e) {
    if (!hasFiles(e)) return;
    e.preventDefault();
    var fs = Array.prototype.slice.call(e.dataTransfer.files || []).filter(function (f) { return /\.zip$/i.test(f.name); });
    if (fs.length) pvOpenZip(fs[0]);
  });
  glossInit();
  doc.addEventListener('keydown', onKey, true);
  doc.addEventListener('mousedown', function (e) {
    if (U.menu && !(e.target.closest && (e.target.closest('.qb-menu') || e.target.closest('.qb-bulb')))) { U.menu = false; renderBody(); }
  }, true);
  // 한 번 더 누르기: 다른 자리를 누르면 처음 글로 돌린다. 누른 자리가 할 일을 마친 뒤에 돌린다
  doc.addEventListener('click', function () {
    if (ARM_NOW) { ARM_NOW = false; return; }
    if (disarmAll()) renderAll();
  });
  if (window.ResizeObserver) new ResizeObserver(onResize).observe(BOX);
  window.addEventListener('resize', onResize);
  onResize();
}
function sizeSay() {
  E.say.style.height = 'auto';
  E.say.style.height = Math.min(190, Math.max(54, E.say.scrollHeight + 2)) + 'px';
}
function onResize() {
  var narrow = BOX.clientWidth <= 900;
  if (narrow !== U.narrow) { U.narrow = narrow; BOX.classList.toggle('qb-narrow', narrow); renderAll(); }
  else layout();
}

// ---------- 칸 나눔 줄 ----------
function splitter(which) {
  var horiz = which === 'bottom';
  var s = el('div', { cls: 'qb-split ' + (horiz ? 'qb-h' : 'qb-v'), role: 'separator', tabindex: '0', 'aria-orientation': horiz ? 'horizontal' : 'vertical',
    title: horiz ? '끌어서 높이를 바꿉니다. 두 번 누르면 처음 높이로 돌아갑니다.' : '끌어서 너비를 바꿉니다. 두 번 누르면 처음 너비로 돌아갑니다.' });
  function set(v) { U.size[which] = clampSize(which, v); layout(); }
  s.addEventListener('pointerdown', function (e) {
    if (e.button) return;
    e.preventDefault(); s.focus();
    var x0 = e.clientX, y0 = e.clientY, v0 = which === 'left' ? E.left.offsetWidth : which === 'chat' ? E.chat.offsetWidth : E.bottom.offsetHeight;
    s.classList.add('qb-drag'); BOX.classList.add('qb-resizing');
    try { s.setPointerCapture(e.pointerId); } catch (er) {}
    function move(ev) { set(which === 'left' ? v0 + ev.clientX - x0 : which === 'chat' ? v0 - (ev.clientX - x0) : v0 - (ev.clientY - y0)); }
    function up() {
      s.removeEventListener('pointermove', move); s.removeEventListener('pointerup', up); s.removeEventListener('pointercancel', up);
      s.classList.remove('qb-drag'); BOX.classList.remove('qb-resizing'); saveLayout();
    }
    s.addEventListener('pointermove', move); s.addEventListener('pointerup', up); s.addEventListener('pointercancel', up);
  });
  s.addEventListener('keydown', function (e) {
    var d = 0;
    if (horiz) { if (e.key === 'ArrowUp') d = 16; else if (e.key === 'ArrowDown') d = -16; }
    else if (e.key === 'ArrowLeft') d = which === 'left' ? -16 : 16;
    else if (e.key === 'ArrowRight') d = which === 'left' ? 16 : -16;
    if (!d) return;
    e.preventDefault(); set(U.size[which] + d); saveLayout();
  });
  s.addEventListener('dblclick', function () { set(SIZE0[which]); saveLayout(); });
  return s;
}
function clampSize(which, v) {
  if (which === 'bottom') return Math.round(Math.max(60, Math.min(v, Math.max(60, E.center.clientHeight - 140))));
  var total = E.work.clientWidth - (U.narrow ? 0 : 44) - 10;
  var other = which === 'left' ? (U.panes.chat ? E.chat.offsetWidth : 0) : (U.panes.left ? E.left.offsetWidth : 0);
  var min = which === 'left' ? 160 : 260;
  return Math.round(Math.max(min, Math.min(v, Math.max(min, total - other - 320))));
}
function saveLayout() { lsSet(KEY_LAYOUT, JSON.stringify(U.size)); }
function layout() {
  var n = U.narrow, p = U.panes;
  E.left.hidden = n ? U.npane !== 'left' : !p.left;
  E.center.hidden = n ? U.npane !== 'center' : false;
  E.chat.hidden = n ? U.npane !== 'chat' : !p.chat;
  E.s1.hidden = n || !p.left; E.s2.hidden = n || !p.chat;
  E.bottom.hidden = !p.bottom; E.s3.hidden = !p.bottom;
  E.left.style.flexBasis = n ? '' : U.size.left + 'px';
  E.chat.style.flexBasis = n ? '' : U.size.chat + 'px';
  E.bottom.style.flexBasis = Math.max(60, Math.min(U.size.bottom, Math.max(60, E.center.clientHeight - 140))) + 'px';
  E.body.hidden = U.tab !== 'tree'; E.outs.hidden = U.tab !== 'outs'; E.pfile.hidden = U.tab !== 'files';
}

// ---------- 다시 그리기 ----------
function renderAll() {
  var a = doc.activeElement, key = a && BOX.contains(a) && a.getAttribute ? a.getAttribute('data-k') : null;
  BOX.classList.toggle('qb-edit', U.edit);
  if (CONF) BOX.classList.toggle('qb-full', U.full);
  renderTop(); renderRail(); renderLeft(); renderCenter(); renderBottom(); renderChat(); renderStatus(); renderNav(); layout();
  if (key && !(U.editing && E.ed)) {
    var all = BOX.querySelectorAll('[data-k]'), i;
    for (i = 0; i < all.length; i++) if (all[i].getAttribute('data-k') === key) { if (all[i] !== doc.activeElement && !all[i].disabled) all[i].focus({ preventScroll: true }); break; }
  }
}
function renderTop() {
  clear(E.top);
  E.top.appendChild(el('div', { cls: 'qb-brand', text: '문답 빌더' }));
  var f = el('button', { type: 'button', cls: 'qb-find', 'data-k': 'find', 'aria-label': '명령 찾기', onclick: openCmd },
    el('span', { text: '명령 찾기. 예: 고유어 뽑기' }), el('span', { cls: 'qb-kbd', text: 'Ctrl+Shift+P' }));
  E.top.appendChild(f);
  var right = el('div', { cls: 'qb-topright' });
  if (rootName()) right.appendChild(el('span', { cls: 'qb-rootname', text: rootName(), title: rootName() }));
  if (CONF) right.appendChild(B(U.full ? '작게 보기' : '크게 보기', function () { U.full = !U.full; renderAll(); onResize(); }, { k: 'full' }));
  E.top.appendChild(right);
}
function railBtn(name, icon, on, fn) {
  var b = el('button', { type: 'button', title: name, 'aria-label': name, 'data-k': 'rail-' + name, 'aria-pressed': on == null ? null : String(on), cls: on ? 'qb-on' : null, onclick: fn });
  b.appendChild(svg(ICON[icon]));
  return b;
}
function togglePane(k) { U.panes[k] = !U.panes[k]; renderAll(); }
function renderRail() {
  clear(E.rail);
  E.rail.appendChild(railBtn('정의 트리 목록', 'list', U.panes.left, function () { togglePane('left'); }));
  E.rail.appendChild(railBtn('문답 빌더의 문답', 'chat', U.panes.chat, function () { togglePane('chat'); }));
  E.rail.appendChild(railBtn('정의 트리 점검', 'check', U.panes.bottom, function () { togglePane('bottom'); }));
  E.rail.appendChild(railBtn('사용자의 자료 붙이기', 'clip', null, function () { if (!U.panes.chat) { U.panes.chat = true; renderAll(); } attachPick(); }));
  E.rail.appendChild(el('div', { cls: 'qb-grow' }));
  if (!CL.inside) E.rail.appendChild(railBtn('LLM과 MCP 설정', 'gear', null, openSettings));
}
function renderNav() {
  clear(E.nav);
  if (!U.narrow) return;
  function nb(label, pane) {
    var b = B(label, function () { setNarrowPane(pane); }, { k: 'nav-' + label, cls: U.npane === pane ? 'qb-on' : null });
    if (pane === 'center' && U.treeDot) b.appendChild(el('span', { cls: 'qb-dot', 'aria-label': '정의 트리가 바뀜' }));
    return b;
  }
  E.nav.appendChild(nb('문답', 'chat')); E.nav.appendChild(nb('정의 트리', 'center')); E.nav.appendChild(nb('목록', 'left'));
  if (!CL.inside) E.nav.appendChild(B('설정', openSettings, { k: 'nav-설정' }));
}
function setNarrowPane(p) {
  U.npane = p;
  if (p === 'center') U.treeDot = false;
  renderAll();
  if (p === 'chat') scrollLog(true);
}

// ---------- 왼쪽 칸 ----------
function renderLeft() {
  clear(E.saves); clear(E.files); clear(E.listhead); clear(E.list);
  var defs = W.defs, open = listOpen();
  E.saves.hidden = !saveFeature();
  if (saveFeature()) {
    var head = el('div', { cls: 'qb-savehead' });
    head.appendChild(el('span', { cls: 'qb-savetitle', text: CONF ? '하위 페이지' : FS.dir ? '폴더 ' + FS.dir.name : '폴더를 열지 않음', title: !CONF && FS.dir ? FS.dir.name : null }));
    if (!CONF) head.appendChild(B(FS.dir ? '다른 폴더 열기' : FS.stored ? '폴더 다시 열기' : '폴더 열기', function () { dirPick(!FS.dir && !!FS.stored); }, { k: 'folder', disabled: U.busy || U.io }));
    E.saves.appendChild(head);
    if (open) {
      var items = CONF ? CF.list : FS.list, lst = el('div', { cls: 'qb-savelist' });
      if (!items.length) lst.appendChild(el('div', { cls: 'qb-empty', text: '저장한 정의 트리가 없습니다.' }));
      items.forEach(function (it) {
        var cur = U.unit && (CONF ? U.unit.id === it.id : U.unit.name === it.name), key = 'unit-' + it.id;
        lst.appendChild(B(U.armed[key] ? '저장 안 한 변경을 버리려면 한 번 더' : it.name, function () {
          if (U.busy || U.io) return;
          if (U.dirty) arm(key, function () { openUnit(it); }); else openUnit(it);
        }, { k: key, cls: (cur ? 'qb-cur ' : '') + (U.armed[key] ? 'qb-armed' : ''), title: it.name }));
      });
      E.saves.appendChild(lst);
      var foot = el('div', { cls: 'qb-savefoot' }, B(U.armed.newtree ? '저장 안 한 변경을 버리려면 한 번 더' : '새 정의 트리', newTreeBtn, { k: 'newtree', cls: U.armed.newtree ? 'qb-armed' : null, disabled: U.busy || U.io }));
      E.saves.appendChild(foot);
    }
  }
  // 파일 단추를 모은 줄
  if (!CL.inside) E.files.appendChild(B(U.armed.savedel ? '한 번 더 누르면 파일 ' + U.staleN + '개를 지우고 저장' : U.saving ? '저장 중' : U.dirty && defs.length ? '저장 ●' : '저장', saveUnit, { k: 'save', cls: U.armed.savedel ? 'qb-armed' : null, disabled: !defs.length || !saveFeature() || U.busy || U.io }));
  E.files.appendChild(B(U.armed.imp ? '한 번 더 누르면 지금 것을 바꿉니다' : '가져오기', importBtn, { k: 'imp', cls: U.armed.imp ? 'qb-armed' : null, disabled: U.busy }));
  if (U.tab !== 'outs') {
    E.files.appendChild(B('내보내기', CL.inside ? exportTree : exportMany, { k: 'exp', disabled: !defs.length }));
    E.files.appendChild(B(U.copyMsg || '복사', copyTree, { k: 'copy', disabled: !defs.length }));
  }
  E.files.appendChild(B(U.armed.reset ? '한 번 더 누르면 지웁니다' : '새로 시작', resetBtn, { k: 'reset', cls: U.armed.reset ? 'qb-armed' : null, disabled: U.busy }));
  // 프로젝트 파일 탭을 연 동안에는 정의 트리 목록의 자리에 프로젝트 파일 목록
  if (U.tab === 'files' && PV.files) { pvRenderList(); return; }
  E.list.setAttribute('aria-label', '정의 트리 목록');
  // 정의 트리 목록
  E.listhead.appendChild(term(el('span', { cls: 'qb-hd', text: '정의 트리' }), ['정의 트리']));
  var anyKids = defs.some(function (d, i) { return hasKids(defs, i); });
  if (anyKids) {
    E.listhead.appendChild(el('span', { cls: 'qb-count', text: '정의 ' + defs.length }));
    E.listhead.appendChild(B('모두 열기', function () { U.closed = {}; renderLeft(); }, { k: 'openall' }));
    E.listhead.appendChild(B('모두 닫기', function () { W.defs.forEach(function (d, i) { if (hasKids(W.defs, i)) U.closed[d.name] = 1; }); renderLeft(); }, { k: 'closeall' }));
  }
  var nums = numbersOf(defs), paths = defPaths(defs), warn = {}, hideBelow = 0;
  U.sugg.forEach(function (s) { warn[s.name] = 1; });
  defs.forEach(function (d, i) {
    if (hideBelow && d.level > hideBelow) return;
    hideBelow = 0;
    var kids = hasKids(defs, i), shut = kids && U.closed[d.name];
    if (shut) hideBelow = d.level;
    var row = el('div', { cls: 'qb-row' + (U.sel === d.name ? ' qb-cur' : ''), role: 'treeitem', tabindex: U.sel === d.name ? '0' : '-1', 'data-k': 'row-' + i, 'aria-level': String(d.level), 'aria-expanded': kids ? String(!shut) : null, 'aria-selected': String(U.sel === d.name), title: d.name + '\n' + MF_DIR + '/' + paths[i],
      style: 'padding-left:' + (4 + (d.level - 1) * (U.narrow ? 10 : 14)) + 'px' });
    if (kids) row.appendChild(el('button', { type: 'button', cls: 'qb-tri', tabindex: '-1', 'aria-label': shut ? '아래 정의 열기' : '아래 정의 닫기', text: shut ? '▶' : '▼', onclick: function (e) { e.stopPropagation(); toggleClosed(d.name); } }));
    else row.appendChild(el('span', { cls: 'qb-notri' }));
    if (nums[i]) row.appendChild(el('span', { cls: 'qb-num', text: nums[i] }));
    row.appendChild(el('span', { cls: 'qb-rowname', text: d.name }));
    if (warn[d.name]) row.appendChild(el('span', { cls: 'qb-dot', title: '점검 제안이 있습니다' }));
    row.appendChild(el('span', { cls: 'qb-rowcnt', text: String(d.sents.length) }));
    row.addEventListener('click', function () { gotoDef(d.name, true); });
    row.addEventListener('keydown', function (e) {
      if (e.key === 'ArrowRight' && kids && shut) { e.preventDefault(); toggleClosed(d.name); }
      else if (e.key === 'ArrowLeft' && kids && !shut) { e.preventDefault(); toggleClosed(d.name); }
      else if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); gotoDef(d.name, true); }
      else if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
        var rows = E.list.querySelectorAll('.qb-row'), at = Array.prototype.indexOf.call(rows, row), nx = rows[at + (e.key === 'ArrowDown' ? 1 : -1)];
        if (nx) { e.preventDefault(); row.setAttribute('tabindex', '-1'); nx.setAttribute('tabindex', '0'); nx.focus(); }
      }
    });
    E.list.appendChild(row);
  });
  // Tab 글쇠가 멈추는 줄은 하나: 고른 정의의 줄, 그 줄이 보이지 않으면 첫 줄
  if (E.list.firstChild && !E.list.querySelector('.qb-row[tabindex="0"]')) E.list.firstChild.setAttribute('tabindex', '0');
}
function toggleClosed(name) {
  if (U.closed[name]) delete U.closed[name]; else U.closed[name] = 1;
  var a = doc.activeElement, key = a && a.getAttribute && a.getAttribute('data-k');
  renderLeft();
  if (key) { var r = E.list.querySelector('[data-k="' + key + '"]'); if (r) { var z = E.list.querySelector('.qb-row[tabindex="0"]'); if (z) z.setAttribute('tabindex', '-1'); r.setAttribute('tabindex', '0'); r.focus(); } }
}
function openAncestors(name) {
  var i = indexOfDef(W.defs, name);
  while (i >= 0) { i = parentOf(W.defs, i); if (i >= 0) delete U.closed[W.defs[i].name]; }
}
function selectDef(name, sent) {
  if (U.sel !== name) openAncestors(name);
  U.sel = name; U.selSent = sent == null ? -1 : sent; U.menu = false;
}
// 정의 트리 본문을 그 정의의 자리로 옮긴다. pick이면 그 정의를 고른다.
function gotoDef(name, pick) {
  var i = indexOfDef(W.defs, name);
  if (i < 0) return;
  if (pick) selectDef(name); else openAncestors(name);
  U.tab = 'tree';
  if (U.narrow) { U.npane = 'center'; U.treeDot = false; }
  renderAll();
  var d = E.body.querySelector('[data-def="' + i + '"]');
  if (d) E.body.scrollTop = Math.max(0, d.offsetTop - 10);
  if (lostFocus()) focusKey('name-' + i);
}
function newTreeBtn() {
  if (U.busy || U.io) return;
  if (U.dirty) arm('newtree', newTree); else newTree();
}
function importBtn() {
  if (U.busy) return;
  if (U.tab === 'outs') { importPick('out'); return; }
  if (W.defs.length) arm('imp', function () { renderAll(); importPick('tree'); }); else importPick('tree');
}
function resetBtn() {
  if (U.busy) return;
  if (W.turns.length || W.defs.length) arm('reset', resetAll); else resetAll();
}
function resetAll() {
  cancelEdit(); pushUndo('새로 시작');
  W.turns = []; W.defs = []; W.mats = []; W.cands = []; W.outs = [];
  U.log = []; U.unit = null; U.sel = null; U.selSent = -1; U.recent = {}; U.closed = {}; U.tab = 'tree';
  afterTree(); U.dirty = false; U.last = null; saveWork();
  renderAll();
}
function copyTree() {
  var text = treeText(W.defs);
  function done(ok) {
    U.copyMsg = ok ? '복사했습니다' : '복사하지 못했습니다'; renderLeft();
    setTimeout(function () { U.copyMsg = ''; renderLeft(); }, 1600);
  }
  function old() {
    var ta = el('textarea', { style: 'position:absolute;left:-9999px;top:0;width:1px;height:1px' }); ta.value = text;
    BOX.appendChild(ta); ta.select();
    var ok = false; try { ok = doc.execCommand('copy'); } catch (e) {}
    BOX.removeChild(ta); done(ok);
  }
  try { if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(text).then(function () { done(true); }, old); else old(); }
  catch (e) { old(); }
}

// ---------- 가운데 칸 ----------
function tab(label, on, fn, terms, key) {
  var t = el('button', { type: 'button', cls: 'qb-tab', role: 'tab', 'aria-selected': String(on), 'data-k': key, onclick: fn }, label);
  return terms ? term(t, terms) : t;
}
function renderCenter() {
  clear(E.ctabs);
  E.ctabs.setAttribute('role', 'tablist');
  E.ctabs.appendChild(tab('정의 트리', U.tab === 'tree', function () { U.tab = 'tree'; renderAll(); }, ['정의 트리'], 'tab-tree'));
  E.ctabs.appendChild(tab('빌드 산출물 ' + W.outs.length, U.tab === 'outs', function () { cancelEdit(); U.tab = 'outs'; renderAll(); }, ['빌드 산출물'], 'tab-outs'));
  if (U.tab === 'files' && !PV.files) U.tab = 'tree';
  if (PV.files) E.ctabs.appendChild(tab('프로젝트 파일 ' + PV.order.length, U.tab === 'files', function () { cancelEdit(); U.tab = 'files'; renderAll(); }, null, 'tab-files'));
  E.ctabs.appendChild(el('span', { cls: 'qb-sp' }));
  var tools = el('span', { cls: 'qb-tools' });
  tools.appendChild(B('되돌리기', undo, { k: 'undo', title: '정의 트리를 바꾸기 바로 앞으로 되돌립니다. 스무 번까지 됩니다.' }));
  var eb = B('고치기', toggleEdit, { k: 'edit', pressed: U.edit, cls: U.edit ? 'qb-on' : null, title: '켜면 정의 문장을 직접 고치고 정의에 할 수 있는 일을 고를 수 있습니다. 끄면 글과 링크만 보입니다.' });
  eb.addEventListener('mousedown', function () { if (U.edit) cancelEdit(); });
  tools.appendChild(eb);
  E.ctabs.appendChild(tools);
  if (U.tab === 'tree') renderBody(); else if (U.tab === 'files') pvRenderFile(); else renderOuts();
}
function toggleEdit() {
  cancelEdit();
  U.edit = !U.edit; U.menu = false;
  lsSet(KEY_VIEW, U.edit ? 'edit' : '1');
  renderAll();
}
function undo() {
  if (U.busy) return;
  cancelEdit();
  var cur = JSON.stringify([packDefs(W.defs), W.cands]), u = null;
  while (U.undo.length) {
    var x = U.undo.pop();
    if (JSON.stringify([packDefs(x.defs), x.cands]) !== cur) { u = x; break; }
  }
  if (!u) { saveWork(); showNote('되돌릴 것이 없습니다.'); return; }
  W.defs = u.defs; W.cands = u.cands; U.recent = {};
  changed();
  showNote('되돌렸습니다: ' + u.why);
  renderAll();
}

var lastPick = null;
function renderBody(force) {
  if (U.tab !== 'tree') return;
  if (!force && U.editing && E.ed && E.ed.isConnected) return;
  var top = E.body.scrollTop, defs = W.defs, nums = numbersOf(defs), ed = U.editing;
  clear(E.body); E.ed = null;
  var candRe = U.edit && W.cands.length ? namesRe(W.cands.map(function (c) { return c[0]; })) : null;
  var addrs = {};
  defs.forEach(function (d, i) { var a = addrOf(d.name); if (!(a in addrs)) addrs[a] = d.name; });
  if (!defs.length) {
    E.body.appendChild(el('div', { cls: 'qb-none', text: EMPTY_TREE }));
    if (U.edit) {
      if (ed && ed.kind === 'root') E.body.appendChild(el('div', { cls: 'qb-def qb-root' }, nameEditor('', applyNewRoot)));
      else E.body.appendChild(B('+ 최상위 정의', function () { if (!U.busy) startEdit({ kind: 'root' }); }, { cls: 'qb-add', k: 'addroot', title: '최상위 정의를 직접 적어 넣습니다', disabled: U.busy }));
    }
  }
  var indent = U.narrow ? 10 : 22;
  defs.forEach(function (d, i) {
    var sel = U.sel === d.name;
    var box = el('div', { cls: 'qb-def' + (d.level === 1 ? ' qb-root' : '') + (U.recent[d.name] ? ' qb-recent' : '') + (sel ? ' qb-sel' : ''), 'data-def': String(i), style: 'padding-left:' + (d.level - 1) * indent + 'px' });
    if (ed && ed.kind === 'name' && ed.def === i) box.appendChild(nameEditor(d.name, function (v) { applyRename(i, v); }));
    else {
      var nb = el('button', { type: 'button', cls: 'qb-nameb', 'data-k': 'name-' + i, 'aria-pressed': String(sel && U.selSent < 0) },
        nums[i] ? el('span', { cls: 'qb-num', text: nums[i] }) : null, el('span', { text: d.name }));
      nb.addEventListener('click', function (e) { nameClick(i, e); });
      box.appendChild(el('div', { cls: 'qb-name', role: 'heading', 'aria-level': String(d.level) }, nb));
    }
    if (sel) box.appendChild(el('div', { cls: 'qb-path', 'data-k': 'path', text: MF_DIR + '/' + defPaths(defs)[i] }));
    if (U.edit && sel) {
      var nc = W.cands.filter(function (c) { return c[1] === d.name; }).length;
      box.appendChild(el('div', { cls: 'qb-acts' },
        term(B(nc ? '고유어 뽑기 · 후보 ' + nc : '고유어 뽑기', function () { CMD.candDef(); }, { k: 'a-cand' }), ['고유어 후보', '고유어']),
        B('빠진 내용 질문', function () { CMD.askMissing(); }, { k: 'a-miss', title: '이 정의에 빠진 내용이 있는지 문답 빌더가 질문합니다' }),
        B('제안 받기', function () { CMD.suggest(); }, { k: 'a-sugg', title: '이 정의에 적을 내용을 문답 빌더가 제안합니다' }),
        term(B('정의 이름 변경', function () { CMD.renameAsk(); }, { k: 'a-ren' }), ['정의 이름'])));
      var kids = subEnd(defs, i) - i - 1;
      box.appendChild(el('div', { cls: 'qb-acts' },
        el('span', { cls: 'qb-lab', text: '직접' }),
        B('이름 고치기', function () { if (!U.busy) startEdit({ kind: 'name', def: i }); }, { k: 'd-ren', disabled: U.busy, title: '정의 이름을 직접 고칩니다. 이 정의로 가는 링크도 함께 바뀝니다' }),
        B('아래에 정의 추가', function () { addBelow(i); }, { k: 'd-add', disabled: U.busy, title: '이 정의의 바로 아래에 정의를 직접 적어 넣습니다' }),
        B(U.armed.deldef ? (kids ? '한 번 더 누르면 아래 정의 ' + kids + '개와 함께 지웁니다' : '한 번 더 누르면 지웁니다') : '정의 삭제', function () { if (!U.busy) arm('deldef', function () { deleteDef(i); }); },
          { k: 'd-del', disabled: U.busy, cls: U.armed.deldef ? 'qb-armed' : null, title: '이 정의와 그 아래 정의를 지웁니다' })));
    }
    var list = el('div', { cls: 'qb-sents', role: 'list' });
    d.sents.forEach(function (s, k) {
      if (ed && ed.kind === 'sent' && ed.def === i && ed.sent === k) { list.appendChild(sentEditor(sentBody(s), function (v) { applySent(i, k, v); })); return; }
      var ssel = sel && U.selSent === k;
      var li = el('div', { cls: 'qb-sent' + (ssel ? ' qb-sel' : ''), role: 'listitem', tabindex: '0', 'data-k': 'sent-' + i + '-' + k });
      if (U.edit && ssel) {
        var bulb = el('button', { type: 'button', cls: 'qb-bulb', 'data-k': 'bulb', 'aria-label': '이 정의 문장에 할 수 있는 일', 'aria-haspopup': 'menu', 'aria-expanded': String(U.menu),
          onclick: function (e) { e.stopPropagation(); U.menu = !U.menu; renderBody(); var f = E.body.querySelector(U.menu ? '.qb-menu button' : '.qb-bulb'); if (f) f.focus(); } });
        bulb.appendChild(svg(ICON.bulb));
        li.appendChild(bulb);
      }
      fillSent(li, sentBody(s), addrs, candRe);
      li.addEventListener('click', function (e) { sentClick(i, k, e); });
      li.addEventListener('keydown', function (e) {
        if (e.target !== li) return;
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          if (e.key === 'Enter' && U.sel === d.name && U.selSent === k && U.edit && !U.busy) startEdit({ kind: 'sent', def: i, sent: k });
          else { selectDef(d.name, k); renderAll(); }
        }
      });
      list.appendChild(li);
      if (U.edit && ssel && U.menu) list.appendChild(sentMenu(i, k));
    });
    if (ed && ed.kind === 'newsent' && ed.def === i) list.appendChild(sentEditor('', function (v) { applySent(i, -1, v); }));
    box.appendChild(list);
    if (U.edit && sel && !(ed && ed.kind === 'newsent' && ed.def === i))
      box.appendChild(B('+ 정의 문장', function () { if (!U.busy) startEdit({ kind: 'newsent', def: i }); }, { cls: 'qb-add', k: 'addsent', disabled: U.busy, title: '이 정의에 정의 문장을 직접 적어 넣습니다' }));
    E.body.appendChild(box);
    if (ed && ed.kind === 'newdef' && subEnd(defs, ed.def) - 1 === i)
      E.body.appendChild(el('div', { cls: 'qb-def', style: 'padding-left:' + defs[ed.def].level * indent + 'px' }, nameEditor('', function (v) { applyNewDef(ed.def, v); })));
  });
  E.body.scrollTop = top;
  if (E.ed) {
    E.ed.focus({ preventScroll: false });
    try { E.ed.setSelectionRange(E.ed.value.length, E.ed.value.length); } catch (e) {}
    if (E.ed.tagName === 'TEXTAREA') sizeEd(E.ed);
  }
}
// 정의 문장을 글자 그대로, 정의 링크만 누르는 자리로 그린다
function fillSent(li, text, addrs, candRe) {
  tokensOf(text).forEach(function (tk) {
    if (tk.t === 'link' && tk.href.charAt(0) === '#') {
      var target = addrs[tk.href.slice(1)];
      if (target != null) {
        var a = el('span', { cls: 'qb-link', role: 'link', tabindex: '0', text: tk.word });
        a.addEventListener('click', function (e) { e.stopPropagation(); gotoDef(target, false); });
        a.addEventListener('keydown', function (e) { if (e.key === 'Enter') { e.preventDefault(); e.stopPropagation(); gotoDef(target, false); } });
        li.appendChild(a);
      } else li.appendChild(el('span', { cls: 'qb-dead', text: tk.word, title: '이 링크가 가리키는 정의가 정의 트리에 없습니다' }));
      return;
    }
    var s = tk.t === 'link' ? tk.raw : tk.s;
    if (!candRe || tk.t === 'link') { li.appendChild(doc.createTextNode(s)); return; }
    var last = 0, m; candRe.lastIndex = 0;
    while ((m = candRe.exec(s))) {
      if (m.index > last) li.appendChild(doc.createTextNode(s.slice(last, m.index)));
      li.appendChild(el('span', { cls: 'qb-cand', title: '고유어 후보', text: m[0] }));
      last = m.index + m[0].length;
    }
    if (last < s.length) li.appendChild(doc.createTextNode(s.slice(last)));
  });
}
// 한 번 누르면 단추의 줄이 생기거나 사라져 글이 밀린다. 두 번 누름의 둘째 누름이 다른 자리에 닿아도
// 0.7초 안이면 첫 누름이 닿은 정의 이름이나 정의 문장을 두 번 누른 것으로 본다.
function bodyDouble(e) {
  if (e.detail < 2 || !lastPick || now() - lastPick.at > 700) return;
  e.stopPropagation(); e.preventDefault();
  var p = lastPick; lastPick = null;
  if (!U.edit || U.busy) return;
  var i = indexOfDef(W.defs, p.name);
  if (i < 0) return;
  if (p.sent < 0) { selectDef(p.name); startEdit({ kind: 'name', def: i }); }
  else if (p.sent < W.defs[i].sents.length) { selectDef(p.name, p.sent); startEdit({ kind: 'sent', def: i, sent: p.sent }); }
}
function nameClick(i, e) {
  var d = W.defs[i];
  if (e.detail >= 2) return;
  lastPick = { name: d.name, sent: -1, at: now() };
  if (U.sel === d.name && U.selSent < 0) { U.sel = null; U.menu = false; } else selectDef(d.name);
  disarm('deldef');
  renderAll();
}
function sentClick(i, k, e) {
  var d = W.defs[i];
  if (e.detail >= 2) return;
  lastPick = { name: d.name, sent: k, at: now() };
  selectDef(d.name, k);
  disarm('deldef');
  renderAll();
}
function sentMenu(i, k) {
  var m = el('div', { cls: 'qb-menu', role: 'menu' });
  function it(label, fn) {
    m.appendChild(el('button', { type: 'button', role: 'menuitem', 'data-k': 'm-' + label, onclick: function (e) { e.stopPropagation(); U.menu = false; renderBody(); fn(); } }, label));
  }
  it('직접 고치기', function () { if (!U.busy) startEdit({ kind: 'sent', def: i, sent: k }); });
  it('이 정의 문장에서 고유어 뽑기', function () { CMD.candSent(); });
  it('정의 문장 재작성', function () { CMD.rewrite(); });
  it('한 가지씩 둘로 나누기', function () { CMD.split(); });
  it('다른 정의 아래로 이동', function () { CMD.moveAsk(); });
  it('링크 추가', function () { CMD.addLink(); });
  it('정의 문장 삭제', function () { CMD.delSent(); });
  m.addEventListener('keydown', function (e) {
    var bs = Array.prototype.slice.call(m.querySelectorAll('button')), at = bs.indexOf(doc.activeElement);
    if (e.key === 'ArrowRight' || e.key === 'ArrowDown') { e.preventDefault(); bs[(at + 1) % bs.length].focus(); }
    else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') { e.preventDefault(); bs[(at - 1 + bs.length) % bs.length].focus(); }
  });
  return m;
}

// ---------- 직접 고치기 ----------
function startEdit(ed) {
  if (!U.edit || U.busy) return;
  U.editing = ed; U.menu = false;
  renderBody(true);
  renderStatus();
}
function cancelEdit() { if (U.editing) { U.editing = null; E.ed = null; renderBody(true); } }
function sizeEd(ta) { ta.style.height = 'auto'; ta.style.height = (ta.scrollHeight + 2) + 'px'; }
function editor(node, apply) {
  var done = false;
  function finish(ok, byKey) {
    if (done) return; done = true;
    var v = node.value, ed = U.editing, d0 = ed && ed.def != null ? W.defs[ed.def] : null, n0 = d0 ? d0.sents.length : 0;
    U.editing = null; E.ed = null;
    if (ok) apply(v); else renderAll();
    if (byKey && ed) focusAfterEdit(ed, d0, n0);
  }
  node.addEventListener('keydown', function (e) {
    if (e.key === 'Enter') { if (composing(e)) return; e.preventDefault(); e.stopPropagation(); finish(true, true); }
    else if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); finish(false, true); }
  });
  node.addEventListener('blur', function () { if (U.editing && E.ed === node) finish(true); });
  E.ed = node;
  return node;
}
// 글쇠로 고치는 칸을 닫은 뒤: 고치던 정의 문장의 줄이나 정의 이름에 초점을 둔다
function focusAfterEdit(ed, d0, n0) {
  var i = d0 ? W.defs.indexOf(d0) : -1, n = i >= 0 ? d0.sents.length : 0, sel = U.sel == null ? -1 : indexOfDef(W.defs, U.sel);
  if (ed.kind === 'sent' && i >= 0 && n === n0 && focusKey('sent-' + i + '-' + ed.sent)) return;
  if (ed.kind === 'newsent' && i >= 0 && ((n > n0 && focusKey('sent-' + i + '-' + (n - 1))) || focusKey('addsent'))) return;
  if ((ed.kind === 'newdef' || ed.kind === 'root') && sel >= 0 && W.defs[sel] !== d0 && focusKey('name-' + sel)) return;
  if (ed.kind === 'root' && focusKey('addroot')) return;
  if (i >= 0) focusKey('name-' + i);
}
function sentEditor(value, apply) {
  var ta = el('textarea', { cls: 'qb-ed', rows: '1', 'aria-label': '정의 문장' });
  ta.value = value;
  ta.addEventListener('input', function () { sizeEd(ta); });
  return editor(ta, apply);
}
function nameEditor(value, apply) {
  var inp = el('input', { cls: 'qb-nameed', type: 'text', 'aria-label': '정의 이름' });
  inp.value = value;
  return editor(inp, apply);
}
function applySent(i, k, v) {
  var d = W.defs[i];
  v = v.replace(/\s+/g, ' ').trim().replace(/^-( |$)/, '').trim();
  if (!d) { renderAll(); return; }
  if (k < 0) {
    if (v) { pushUndo('정의 문장 추가'); d.sents.push('- ' + v); changed(); }
  } else if (!v) {
    pushUndo('정의 문장 삭제'); d.sents.splice(k, 1); U.selSent = -1; changed(); showNote('정의 문장을 지웠습니다.');
  } else if ('- ' + v !== d.sents[k]) {
    pushUndo('정의 문장 고치기'); d.sents[k] = '- ' + v; changed();
  }
  renderAll();
}
function fixName(v) { return v.replace(/\s+/g, ' ').trim().replace(/^#+\s*/, '').trim(); }
function applyRename(i, v) {
  var d = W.defs[i], name = fixName(v);
  if (!d || !name || name === d.name) { renderAll(); return; }
  if (indexOfDef(W.defs, name) >= 0) { showNote('같은 정의 이름이 이미 있습니다: ' + name); renderAll(); return; }
  pushUndo('정의 이름 변경');
  var old = d.name, oldHref = '#' + addrOf(old), href = '#' + addrOf(name);
  W.defs.forEach(function (x) {
    x.sents = x.sents.map(function (s) {
      return tokensOf(s).map(function (tk) {
        if (tk.t !== 'link') return tk.s;
        if (tk.href !== oldHref) return tk.raw;
        return '[' + (tk.word === old ? name : tk.word) + '](' + href + ')';
      }).join('');
    });
  });
  W.cands.forEach(function (c) { if (c[1] === old) c[1] = name; });
  d.name = name;
  if (U.sel === old) U.sel = name;
  if (U.closed[old]) { delete U.closed[old]; U.closed[name] = 1; }
  if (U.recent[old]) { delete U.recent[old]; U.recent[name] = 1; }
  changed(); renderAll();
}
function addBelow(i) {
  if (U.busy) return;
  if (W.defs[i].level >= 6) { showNote('정의 트리 레벨은 6까지 둘 수 있습니다.'); return; }
  startEdit({ kind: 'newdef', def: i });
}
function applyNewDef(p, v) {
  var name = fixName(v), par = W.defs[p];
  if (!par || !name) { renderAll(); return; }
  if (indexOfDef(W.defs, name) >= 0) { showNote('같은 정의 이름이 이미 있습니다: ' + name); renderAll(); return; }
  pushUndo('정의 추가');
  W.defs.splice(subEnd(W.defs, p), 0, { level: par.level + 1, name: name, sents: [] });
  delete U.closed[par.name];
  selectDef(name);
  changed(); renderAll();
}
function applyNewRoot(v) {
  var name = fixName(v);
  if (!name || W.defs.length) { renderAll(); return; }
  pushUndo('정의 추가');
  W.defs.push({ level: 1, name: name, sents: [] });
  selectDef(name);
  changed(); renderAll();
}
function deleteDef(i) {
  var d = W.defs[i];
  if (!d || U.busy) return;
  pushUndo('정의 삭제');
  var gone = {};
  W.defs.splice(i, subEnd(W.defs, i) - i).forEach(function (x) { gone[x.name] = 1; });
  W.cands.forEach(function (c) { if (gone[c[1]]) c[1] = ''; });
  changed(); renderAll();
}

// ---------- 빌드 산출물 탭 ----------
function renderOuts() {
  clear(E.outs);
  if (!W.outs.length) { E.outs.appendChild(el('div', { cls: 'qb-none', text: '아직 빌드 산출물이 없습니다. 문답에서 만들 것을 말하거나 명령 창에서 빌드 산출물 제작을 고르세요. 가져오기로 파일을 넣을 수도 있습니다.' })); return; }
  W.outs.forEach(function (o, i) {
    E.outs.appendChild(el('div', { cls: 'qb-out' },
      el('div', { cls: 'qb-outhead' }, el('span', { cls: 'qb-outname', text: o[0], title: o[0] }),
        B('내보내기', function () { deliver(o[0], o[1]); }, { k: 'oexp-' + i }),
        B('삭제', function () { W.outs.splice(i, 1); changed(false); renderAll(); }, { k: 'odel-' + i })),
      el('div', { cls: 'qb-pre', tabindex: '0', text: o[1] })));
  });
}

// ---------- 아래 칸 ----------
function renderBottom() {
  clear(E.btabs); clear(E.blist);
  E.btabs.setAttribute('role', 'tablist');
  E.btabs.appendChild(tab('정의 트리 점검 ' + U.sugg.length, U.btab === 'check', function () { U.btab = 'check'; renderBottom(); }, ['정의 트리 점검'], 'btab-check'));
  E.btabs.appendChild(tab('고유어 후보 ' + W.cands.length, U.btab === 'cands', function () { U.btab = 'cands'; renderBottom(); }, ['고유어 후보'], 'btab-cands'));
  E.btabs.appendChild(el('span', { cls: 'qb-sp' }));
  if (U.btab === 'check') {
    var tools = el('span', { cls: 'qb-tools' });
    tools.appendChild(B('문답 빌더에게 넘기기', function () { CMD.handOver(); }, { k: 'hand', disabled: !U.sugg.length }));
    if (U.missing) tools.appendChild(B('링크 걸기 ' + U.missing, function () { CMD.link(); }, { k: 'link', title: '정의 문장에 글자 그대로 쓰인 다른 정의 이름에 링크를 겁니다. 이미 걸린 링크는 그대로 둡니다.' }));
    tools.appendChild(B('다시 점검', function () { CMD.recheck(); }, { k: 'recheck' }));
    E.btabs.appendChild(tools);
    if (!W.defs.length) E.blist.appendChild(el('div', { cls: 'qb-empty', text: '정의가 생기면 여기에 점검 제안이 나옵니다.' }));
    else if (!U.sugg.length) E.blist.appendChild(el('div', { cls: 'qb-empty', text: '제안이 없습니다. 이 화면의 점검은 정의 이름이 쓰인 자리와 링크만 봅니다.' }));
    U.sugg.forEach(function (s, i) {
      var row = el('div', { cls: 'qb-brow qb-click', tabindex: '0', role: 'button', 'data-k': 'sg-' + i, title: s.name + ': ' + s.kind + (s.extra ? ' (' + s.extra + ')' : '') },
        el('span', { cls: 'qb-dot' }), el('span', { cls: 'qb-bname', text: s.name }), el('span', { cls: 'qb-bkind', text: s.kind }), el('span', { cls: 'qb-bextra', text: s.extra }));
      row.addEventListener('click', function () { gotoDef(s.name, true); });
      row.addEventListener('keydown', function (e) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); gotoDef(s.name, true); } });
      E.blist.appendChild(row);
    });
  } else {
    if (!W.cands.length) E.blist.appendChild(el('div', { cls: 'qb-empty', text: '아직 고유어 후보가 없습니다. 고치기를 켜고 정의 이름을 눌러 고유어 뽑기를 누르거나, 문답 칸의 빠른 말 고유어를 뽑아봐를 누르면 문답 빌더가 뽑은 고유어 후보가 여기에 모입니다.' }));
    W.cands.forEach(function (c, i) {
      E.blist.appendChild(el('div', { cls: 'qb-brow' },
        el('span', { cls: 'qb-dot qb-dim' }), el('span', { cls: 'qb-bname', text: c[0] }),
        el('span', { cls: 'qb-bextra', text: c[1] ? c[1] + '의 정의 문장에 쓰임' : '' }),
        B('정의로 세우기', function () { say('고유어 후보 「' + c[0] + '」를 정의로 세워 줘.'); }, { k: 'cup-' + i }),
        B('버리기', function () { W.cands.splice(i, 1); changed(false); renderAll(); }, { k: 'cdrop-' + i })));
    });
  }
}

// ---------- 문답 칸 ----------
function boldInto(node, text) {
  var re = /\*\*([^*\n]+?)\*\*/g, last = 0, m;
  while ((m = re.exec(text))) {
    if (m.index > last) node.appendChild(doc.createTextNode(text.slice(last, m.index)));
    node.appendChild(el('b', { text: m[1] }));
    last = m.index + m[0].length;
  }
  if (last < text.length) node.appendChild(doc.createTextNode(text.slice(last)));
}
function builderMsg(text) {
  var body = el('div', { cls: 'qb-msgtext' });
  boldInto(body, plain(text));
  return el('div', { cls: 'qb-msg qb-builder' }, el('div', { cls: 'qb-who', text: '문답 빌더' }), body);
}
function atBottom() { return E.log.scrollHeight - E.log.scrollTop - E.log.clientHeight < 24; }
function scrollLog(force) { if (force || atBottom()) E.log.scrollTop = E.log.scrollHeight; }
function renderLog() {
  var stick = atBottom(), top = E.log.scrollTop;
  clear(E.log);
  if (!W.turns.length) E.log.appendChild(builderMsg(FIRST_SAY));
  U.log.forEach(function (x) {
    if (x.k === 'note') E.log.appendChild(el('div', { cls: 'qb-note', text: x.text }));
    else if (x.k === 'err') E.log.appendChild(el('div', { cls: 'qb-err', role: 'alert', text: x.text }));
    else if (x.t.who === 'user') E.log.appendChild(el('div', { cls: 'qb-msg qb-user', text: x.t.text }));
    else E.log.appendChild(builderMsg(x.t.text));
  });
  if (U.busy) { E.prog = el('div', { cls: 'qb-msg qb-builder' }); E.log.appendChild(E.prog); progDraw(true); }
  else {
    E.prog = null;
    // 다시 받기: 차례가 끝나고 마지막 차례의 기록이 있을 때만 문답의 마지막 말 아래에
    if (U.last) E.log.appendChild(B('다시 받기', redo, { cls: 'qb-redo', k: 'redo', title: REDO_TIP }));
  }
  E.log.scrollTop = stick ? E.log.scrollHeight : top;
}
function renderMats() {
  clear(E.mats);
  E.mats.appendChild(B('자료 붙이기', attachPick, { k: 'attach', disabled: U.busy, title: '글로 된 파일을 사용자의 자료로 건넵니다. 문답 칸에 끌어다 놓아도 됩니다.' }));
  E.mats.appendChild(term(el('span', { cls: 'qb-matn', text: '사용자의 자료 ' + W.mats.length }), ['사용자의 자료']));
  W.mats.forEach(function (m, i) {
    E.mats.appendChild(el('span', { cls: 'qb-chip', title: m[0] + ' (' + m[1].length + '자)' }, el('span', { text: m[0] }),
      el('button', { type: 'button', 'aria-label': m[0] + ' 빼기', 'data-k': 'mat-' + i, text: '×', onclick: function () { W.mats.splice(i, 1); changed(false); renderMats(); renderStatus(); } })));
  });
}
function renderChat() {
  E.restart.textContent = U.armed.restart ? '한 번 더 누르면 비웁니다' : '문답 새로 시작';
  E.restart.className = U.armed.restart ? 'qb-armed' : '';
  renderLog(); renderMats();
  clear(E.quick);
  QUICK.forEach(function (q) { E.quick.appendChild(B(q, function () { say(q, q === '점검해봐' ? { sugg: true } : null); }, { k: 'q-' + q, disabled: U.busy })); });
  E.send.textContent = U.busy ? '멈추기' : '보내기';
  E.send.className = 'qb-send' + (U.busy ? ' qb-stop' : '');
}
function restartChat() {
  if (U.busy) return;
  function go() {
    var had = W.turns.length > 0;
    W.turns = []; U.log = [];
    if (had) changed(false);
    if (W.defs.length) U.log.push({ k: 'note', text: '문답을 비웠습니다. 정의 트리는 그대로 있습니다.' });
    renderAll();
  }
  if (W.turns.length) arm('restart', go); else go();
}
function sendBox() {
  var t = E.say.value;
  if (!t.trim()) return;
  send(t, { box: true });
}
// 문답 빌더에게 시키는 말을 곧바로 보낸다
function say(text, opt) {
  if (U.busy) { showNote(BUSY_NOTE); return; }
  if (U.narrow && U.npane !== 'chat') { U.npane = 'chat'; }
  send(text, opt);
}
// 사용자가 채울 내용이 있는 말을 말 적는 칸에 채운다
function fillSay(text, caret) {
  if (U.busy) { showNote(BUSY_NOTE); return; }
  if (!U.panes.chat) U.panes.chat = true;
  if (U.narrow) U.npane = 'chat';
  renderAll();
  E.say.value = text; sizeSay(); E.say.focus();
  try { E.say.setSelectionRange(caret, caret); } catch (e) {}
}
function attachPick() { if (!U.busy) pickFiles(true, attach); }
async function attach(files) {
  if (U.busy || !files.length) return;
  var good = [], bad = [];
  for (var i = 0; i < files.length; i++) {
    var text = await readTextFile(files[i]), name = files[i].name, at = -1;
    if (text == null) { bad.push(name); continue; }
    if (text.length > MAXMAT) text = text.slice(0, MAXMAT);
    W.mats.forEach(function (m, k) { if (m[0] === name) at = k; });
    if (at >= 0) W.mats[at][1] = text; else W.mats.push([name, text]);
    good.push(name);
  }
  if (bad.length) showErr('글로 된 파일만 받습니다. ' + bad.join(', ') + '은 넣지 않았습니다.');
  if (!good.length) return;
  changed(false); renderMats();
  send('사용자의 자료 ' + good.map(function (n) { return '「' + n + '」'; }).join(', ') + '를 건넵니다.');
}

// ---------- 진행 표시 ----------
// again: 요청 다시 보내기를 하는 동안인지
function progStart(again) {
  PROG.t0 = now(); PROG.p = null; PROG.again = !!again;
  if (PROG.timer) clearInterval(PROG.timer);
  PROG.timer = setInterval(function () { progDraw(); }, 1000);
  progDraw();
}
function progShow(p) { PROG.p = p; progDraw(); }
function progEnd() { if (PROG.timer) clearInterval(PROG.timer); PROG.timer = null; PROG.p = null; }
function progDraw(noScroll) {
  if (!E.prog || !E.prog.isConnected) return;
  var stick = atBottom(), p = PROG.p, line = '', said = RUN.says.slice();
  if (p && p.say) said.push(p.say);
  clear(E.prog);
  E.prog.appendChild(el('div', { cls: 'qb-who', text: '문답 빌더' }));
  if (!p || p.state === 'wait') E.prog.appendChild(el('div', { cls: 'qb-wait', text: (PROG.again ? '다시 보내고 있습니다 … ' : '… ') + Math.floor((now() - PROG.t0) / 1000) + '초' }));
  else {
    if (p.state === 'think') line = p.text ? '생각하고 있습니다 · ' + p.text.replace(/\s+/g, ' ').trim().slice(-140) : '생각하고 있습니다';
    else if (p.state === 'def') line = '정의를 작성하고 있습니다' + (p.count ? ' · ' + p.name + ' (' + p.count + '개째)' : '');
    else line = '답을 받고 있습니다';
    E.prog.appendChild(el('div', { cls: 'qb-prog', text: line }));
  }
  if (said.length) { var body = el('div', { cls: 'qb-msgtext' }); boldInto(body, plain(said.join('\n\n'))); E.prog.appendChild(body); }
  if (!noScroll && stick) E.log.scrollTop = E.log.scrollHeight;
}

// ---------- 상태 줄 ----------
function renderStatus() {
  clear(E.status);
  var n = W.defs.length, m = 0, deep = 0;
  W.defs.forEach(function (d) { m += d.sents.length; if (d.level > deep) deep = d.level; });
  function sp(text) { var s = el('span', { text: text }); E.status.appendChild(s); return s; }
  term(sp('정의 ' + n + ' · 정의 문장 ' + m), ['정의', '정의 문장']);
  if (n) term(sp('정의 트리 레벨 ' + deep + '까지 작성'), ['정의 트리 레벨']);
  if (U.sel != null) term(sp(U.selSent >= 0 ? '고른 줄은 정의 문장' : '고른 줄은 정의 이름'), [U.selSent >= 0 ? '정의 문장' : '정의 이름']);
  sp('점검 제안 ' + U.sugg.length + ' · 고유어 후보 ' + W.cands.length);
  E.status.appendChild(el('span', { cls: 'qb-sp' }));
  if (saveFeature()) sp(U.unit ? U.unit.name + ' · ' + (U.dirty ? '저장 안 한 변경 있음' : '저장함') : listOpen() ? '저장한 적 없음' : '브라우저에만 남아 있음');
  sp(CL.inside ? 'Claude' : !CFG.url.trim() ? 'LLM 설정 안 함' : CFG.model.trim() ? 'LLM ' + CFG.model.trim() : 'LLM 설정함');
  if (!CL.inside && MCP.servers.length) sp('MCP ' + MCP.servers.length);
}

// ---------- 용어 풀이 ----------
function glossInit() {
  var timer = null, cur = null;
  function reset() { if (timer) { clearTimeout(timer); timer = null; } cur = null; clear(E.gloss); E.gloss.hidden = true; }
  function show(t) {
    clear(E.gloss);
    t.getAttribute('data-qb-term').split('|').forEach(function (name) {
      E.gloss.appendChild(el('div', { cls: 'qb-gname', text: name }));
      (GLOSS[name] || []).forEach(function (s) { E.gloss.appendChild(el('div', { cls: 'qb-gsent', text: s })); });
    });
    E.gloss.hidden = false;
    E.gloss.scrollTop = 0;
  }
  function termOf(e) { return e.target && e.target.closest ? e.target.closest('[data-qb-term]') : null; }
  BOX.addEventListener('mouseover', function (e) {
    var t = termOf(e);
    if (t === cur) return;
    reset();
    if (!t) return;
    cur = t; timer = setTimeout(function () { timer = null; if (cur === t) show(t); }, 300);
  });
  BOX.addEventListener('mouseleave', reset);
  BOX.addEventListener('mousedown', reset);
  BOX.addEventListener('focusin', function (e) { var t = termOf(e); if (t && t.matches(':focus-visible')) { reset(); cur = t; show(t); } });
  BOX.addEventListener('focusout', function (e) { if (termOf(e)) reset(); });
}
