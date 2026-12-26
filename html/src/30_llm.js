// ---------- LLM 연결: 설정, LLM 요청, 조금씩 받기, MCP 연결, 화면의 도구, 화면 행동, 보내기 ----------
var CFG = { url: '', model: '', key: '', remember: false, stream: true, effort: '', temperature: '', top_p: '', max_tokens: '', extra: '', mcp: [] };
var MCP = { sig: null, servers: [], status: '' };
// inside: Claude 안 화면의 보내기인지, calls: 이 보내기에서 execute가 불린 횟수, defs: 이 보내기에서 정의 쓰기 도구로 받은 name이 있는 항목의 수
var RUN = { ctl: null, says: [], partial: '', inside: false, calls: 0, defs: 0, names: [], read: null, capped: false };

function fail(msg) { var e = new Error(msg); e.qb = msg; return e; }
function isAbort(e) { return !!e && (e.name === 'AbortError' || (RUN.ctl && RUN.ctl.signal.aborted)); }

// ---------- 설정 기억 ----------
function loadCfg() {
  var o; try { o = JSON.parse(lsGet(KEY_LLM) || 'null'); } catch (e) { o = null; }
  if (!o || typeof o !== 'object') return;
  ['url', 'model', 'key', 'effort', 'temperature', 'top_p', 'max_tokens', 'extra'].forEach(function (k) { if (o[k] != null) CFG[k] = String(o[k]); });
  CFG.remember = !!o.remember;
  if (o.stream === false) CFG.stream = false;
  var list = [];
  if (Array.isArray(o.mcp)) o.mcp.forEach(function (m, i) {
    if (!m || typeof m !== 'object') return;
    var h = {}, k; if (m.headers && typeof m.headers === 'object') for (k in m.headers) h[k] = String(m.headers[k] == null ? '' : m.headers[k]);
    list.push({ name: String(m.name || 'mcp' + (i + 1)), url: String(m.url || ''), headers: h });
  });
  else {
    // 옛 설정: 한 줄에 하나씩 적힌 MCP 주소와 그 뒤의 토큰
    var old = typeof o.mcp === 'string' ? o.mcp : typeof o.mcpUrls === 'string' ? o.mcpUrls : typeof o.mcps === 'string' ? o.mcps : '';
    old.split('\n').forEach(function (line) {
      var p = line.trim().split(/\s+/);
      if (!p[0]) return;
      var m = { name: 'mcp' + (list.length + 1), url: p[0], headers: {} };
      if (p[1]) m.headers.Authorization = 'Bearer ' + p.slice(1).join(' ').replace(/^Bearer\s+/i, '');
      list.push(m);
    });
  }
  CFG.mcp = list;
}
function saveCfg() {
  var o = { url: CFG.url, model: CFG.model, key: CFG.remember ? CFG.key : '', remember: CFG.remember, stream: CFG.stream,
    effort: CFG.effort, temperature: CFG.temperature, top_p: CFG.top_p, max_tokens: CFG.max_tokens, extra: CFG.extra,
    mcp: CFG.mcp.map(function (m) {
      var h = {}, k; for (k in m.headers) h[k] = CFG.remember ? m.headers[k] : '';
      return { name: m.name, url: m.url, headers: h };
    }) };
  lsSet(KEY_LLM, JSON.stringify(o));
}

// ---------- mcp.json 형식 ----------
function stripJsonc(text) {
  var out = '', i = 0, n = text.length, c, d;
  while (i < n) {
    c = text[i]; d = text[i + 1];
    if (c === '"') {
      var j = i + 1;
      while (j < n && text[j] !== '"') j += text[j] === '\\' ? 2 : 1;
      out += text.slice(i, j + 1); i = j + 1;
    } else if (c === '/' && d === '/') { while (i < n && text[i] !== '\n') i++; }
    else if (c === '/' && d === '*') { i += 2; while (i < n && !(text[i] === '*' && text[i + 1] === '/')) i++; i += 2; }
    else { out += c; i++; }
  }
  // 끝 쉼표
  var res = '', k = 0, inStr = false;
  for (k = 0; k < out.length; k++) {
    c = out[k];
    if (inStr) { res += c; if (c === '\\') { res += out[++k] || ''; } else if (c === '"') inStr = false; continue; }
    if (c === '"') { inStr = true; res += c; continue; }
    if (c === ',') { var m = /^\s*[}\]]/.exec(out.slice(k + 1)); if (m) continue; }
    res += c;
  }
  return res;
}
function readMcpJson(text) {
  var o = JSON.parse(stripJsonc(String(text).replace(/^\uFEFF/, '')));
  if (!o || typeof o !== 'object' || Array.isArray(o)) throw new Error('mcp.json');
  var servers = o.servers && typeof o.servers === 'object' ? o.servers : o.mcpServers && typeof o.mcpServers === 'object' ? o.mcpServers : o;
  var list = [], skipped = 0, hasVar = false, name;
  for (name in servers) {
    var s = servers[name];
    if (!s || typeof s !== 'object') continue;
    var url = typeof s.url === 'string' && s.url ? s.url : typeof s.serverUrl === 'string' ? s.serverUrl : '';
    if (!url) { skipped++; continue; }
    var h = {}, k;
    if (s.headers && typeof s.headers === 'object') for (k in s.headers) { h[k] = String(s.headers[k]); if (h[k].indexOf('${') >= 0) hasVar = true; }
    list.push({ name: name, url: url, headers: h });
  }
  return { list: list, skipped: skipped, hasVar: hasVar };
}
function mcpJsonText() {
  var servers = {};
  CFG.mcp.forEach(function (m) {
    var s = { type: 'http', url: m.url };
    if (Object.keys(m.headers).length) s.headers = m.headers;
    servers[m.name] = s;
  });
  return JSON.stringify({ servers: servers }, null, 2);
}

// ---------- MCP 연결 ----------
function mcpUnreach(url) { return 'MCP 주소 ' + url + '에 닿지 못했습니다. 주소가 맞는지, 그 MCP가 이 페이지에서 오는 요청을 받아 주는지 확인해 주세요. 다른 도메인의 MCP가 받아 주지 않으면 중계 프로그램(mcp_relay)을 켜고 그 주소를 적어 주세요.'; }
async function rpc(sv, method, params, signal, isNote) {
  var url = sv.cfg.url, body = { jsonrpc: '2.0', method: method }, id = null;
  if (!isNote) { id = ++sv.id; body.id = id; }
  if (params !== undefined) body.params = params;
  function post(withVer) {
    var h = { 'Content-Type': 'application/json', 'Accept': 'application/json, text/event-stream' }, k;
    for (k in sv.cfg.headers) if (sv.cfg.headers[k]) h[k] = sv.cfg.headers[k];
    if (sv.session) h['Mcp-Session-Id'] = sv.session;
    if (withVer) h['MCP-Protocol-Version'] = sv.ver;
    return fetch(url, { method: 'POST', headers: h, body: JSON.stringify(body), signal: signal });
  }
  var res, withVer = sv.inited && !sv.noVer;
  try { res = await post(withVer); }
  catch (e) {
    if (isAbort(e)) throw e;
    if (!withVer) throw fail(mcpUnreach(url));
    // 브라우저가 MCP-Protocol-Version 헤더가 든 요청을 막으면 그 헤더를 빼고 한 번 더
    try { res = await post(false); sv.noVer = true; }
    catch (e2) { if (isAbort(e2)) throw e2; throw fail(mcpUnreach(url)); }
  }
  if (method === 'initialize') { try { sv.session = res.headers.get('Mcp-Session-Id') || ''; } catch (e3) { sv.session = ''; } }
  var text = ''; try { text = await res.text(); } catch (e4) { if (isAbort(e4)) throw e4; }
  function statusErr(st) {
    var t = st === '빈 답' ? '' : text.trim();
    return fail('MCP ' + url + '가 ' + method + ' 요청에 ' + st + '로 답했습니다.' + (t ? ' MCP가 보낸 글: ' + t.slice(0, 300) : '') +
      (sv.inited && !sv.session ? ' 첫 요청의 답에서 Mcp-Session-Id를 읽지 못했습니다. 다른 도메인의 MCP이면 그 MCP가 Access-Control-Expose-Headers에 Mcp-Session-Id를 넣어 주어야 합니다.' : ' 주소와 키를 확인해 주세요.'));
  }
  if (!res.ok) throw statusErr(res.status);
  if (isNote) return null;
  if (!text.trim()) throw statusErr('빈 답');
  var msg = null;
  if (/text\/event-stream/i.test(res.headers.get('Content-Type') || '')) {
    text.replace(/\r\n?/g, '\n').split('\n\n').forEach(function (ev) {
      var data = ev.split('\n').filter(function (l) { return /^data:/.test(l); }).map(function (l) { return l.slice(5).replace(/^ /, ''); }).join('\n');
      if (!data) return;
      try { var j = JSON.parse(data); if (j && j.id === id) msg = j; } catch (e5) {}
    });
  } else { try { msg = JSON.parse(text); } catch (e6) { msg = null; } }
  if (!msg || typeof msg !== 'object') throw statusErr('빈 답');
  if (msg.error) throw fail('MCP ' + url + '가 요청을 받아들이지 않았습니다. ' + (msg.error.message != null ? String(msg.error.message) : ''));
  return msg.result || {};
}
function mcpSig() { return JSON.stringify(CFG.mcp.filter(function (m) { return m.url.trim(); }).map(function (m) { return [m.name, m.url, m.headers]; })); }
async function mcpConnect(signal) {
  var sig = mcpSig();
  if (sig === MCP.sig) return;
  var list = CFG.mcp.filter(function (m) { return m.url.trim(); }), servers = [], failed = false, i;
  for (i = 0; i < list.length; i++) {
    var m = list[i], sv = { cfg: { url: m.url.trim(), headers: m.headers }, n: i + 1, session: '', ver: '2025-03-26', inited: false, noVer: false, id: 0, tools: [] };
    try {
      if (Object.keys(m.headers).some(function (k) { return m.headers[k].indexOf('${') >= 0; }))
        throw fail('MCP ' + sv.cfg.url + '의 headers에 ${input:…}이 남아 있습니다. 설정에서 토큰으로 바꿔 적어 주세요.');
      var init = await rpc(sv, 'initialize', { protocolVersion: '2025-03-26', capabilities: {}, clientInfo: { name: 'qna-builder', version: '1' } }, signal);
      if (init && typeof init.protocolVersion === 'string' && init.protocolVersion) sv.ver = init.protocolVersion;
      sv.inited = true;
      await rpc(sv, 'notifications/initialized', undefined, signal, true);
      var tl = await rpc(sv, 'tools/list', {}, signal);
      sv.tools = (Array.isArray(tl.tools) ? tl.tools : []).filter(function (t) { return t && typeof t.name === 'string'; }).map(function (t) {
        var nm = t.name.replace(/[^A-Za-z0-9_-]/g, '_');
        if (list.length >= 2 || SCREEN_TOOL_NAMES[nm] === 1) nm = 'm' + sv.n + '_' + nm;
        return { name: t.name, llm: nm.slice(0, 64), description: t.description || '', schema: t.inputSchema || { type: 'object', properties: {} } };
      });
      servers.push(sv);
    } catch (e) {
      if (isAbort(e)) throw e;
      failed = true;
      showErr(e.qb || '답을 받지 못했습니다. 다시 보내 주세요.');
    }
  }
  MCP.servers = servers;
  MCP.sig = failed ? null : sig;
  var n = 0; servers.forEach(function (s) { n += s.tools.length; });
  MCP.status = list.length ? 'MCP ' + servers.length + '곳에 붙었습니다. 도구 ' + n + '개.' : '';
  renderStatus(); renderSettingsStatus();
}
function mcpTools() {
  var out = [];
  MCP.servers.forEach(function (sv) { sv.tools.forEach(function (t) { out.push({ type: 'function', function: { name: t.llm, description: t.description, parameters: t.schema } }); }); });
  return out;
}
function mcpFind(name) {
  var found = null;
  MCP.servers.forEach(function (sv) { sv.tools.forEach(function (t) { if (!found && t.llm === name) found = { tool: t, sv: sv }; }); });
  return found;
}
// MCP 도구 부르기
async function callMcp(found, args, signal) {
  showNote('MCP 도구 ' + found.tool.name + '를 불렀습니다.');
  var r;
  try { r = await rpc(found.sv, 'tools/call', { name: found.tool.name, arguments: args }, signal); }
  catch (e2) { if (isAbort(e2)) throw e2; return '도구를 부르지 못했습니다. ' + (e2.qb || ''); }
  var text = (Array.isArray(r.content) ? r.content : []).filter(function (c) { return c && c.type === 'text' && typeof c.text === 'string'; }).map(function (c) { return c.text; }).join('\n');
  if (!text) text = '(글이 없는 답)';
  if (r.isError) text = '도구가 실패했습니다. ' + text;
  return text;
}

// ---------- 화면의 도구 ----------
function toolOf(name, desc, props, required) {
  var params = { type: 'object', properties: props };
  if (required && required.length) params.required = required;
  return { type: 'function', function: { name: name, description: desc, parameters: params } };
}
var TOOL_DEFS = toolOf('write_definitions', '이번에 작성하거나 수정한 정의를 정의 트리에 반영한다. 정의를 추가, 수정, 이동, 삭제할 때마다 부른다. 답의 글에만 적은 정의는 반영되지 않는다. 고치지 않은 정의는 넣지 않는다.', {
  definitions: { type: 'array', description: '반영할 정의의 목록. 위 정의를 아래 정의보다 먼저 적는다', items: { type: 'object', properties: {
    name: { type: 'string', description: '정의 이름. 앞에 #을 붙이지 않는다' },
    parent: { type: 'string', description: '바로 위 정의의 정의 이름. 새 정의에는 꼭 적는다. 이미 있는 정의를 다른 정의 아래로 옮길 때도 적는다. 최상위 정의에는 적지 않는다' },
    sentences: { type: 'array', items: { type: 'string' }, description: '이 정의의 정의 문장 전체. 한 항목에 정의 문장 하나. 정의 문장은 명사로 끝낸다. "~다"로 끝내지 않는다. 보기 「손님이 찾아갈 날짜를 선택」. 다른 정의의 정의 이름은 [정의 이름](#정의-이름) 모양의 링크로 적는다. 앞에 - 를 붙이지 않는다. 적으면 이 정의의 정의 문장이 모두 이 목록으로 바뀐다. 생략하면 정의 문장이 그대로 남는다' },
    delete: { type: 'boolean', description: 'true이면 이 정의 하나를 삭제한다' }
  }, required: ['name'] } }
}, ['definitions']);
var TOOL_TERMS = toolOf('suggest_terms', '정의 문장에서 뽑은 고유어를 고유어 후보로 넘긴다. 사용자가 고유어를 뽑으라고 할 때 부른다. 정의 문장에 쓰인 글자 그대로 적는다.', {
  terms: { type: 'array', description: '고유어 후보의 목록', items: { type: 'object', properties: {
    term: { type: 'string', description: '정의 문장에 쓰인 글자 그대로의 고유어' },
    definition: { type: 'string', description: '그 고유어가 쓰인 정의 문장이 속한 정의의 정의 이름' }
  }, required: ['term'] } }
}, ['terms']);
var TOOL_OUT = toolOf('write_build_output', '제작하거나 수정한 빌드 산출물 파일 하나를 넘긴다. 파일이 여럿이면 파일마다 한 번씩 부른다. 같은 파일 이름이 이미 있으면 내용이 바뀐다.', {
  filename: { type: 'string', description: '파일 이름' },
  content: { type: 'string', description: '파일의 내용 전체' }
}, ['filename', 'content']);
// MCP 도구의 이름과 겹치는지 볼 화면의 도구 이름
var SCREEN_TOOL_NAMES = { write_definitions: 1, suggest_terms: 1, write_build_output: 1, read_url: 1, read_confluence_page: 1, list_confluence_children: 1, search_confluence: 1, list_folder_files: 1, read_folder_file: 1, check_definition_tree: 1 };
// 화면 행동의 도구: 설명은 풀이, 인자의 뜻은 값
function actionTool(a) {
  var props = {};
  if (a.arg) props[a.arg] = { type: 'string', description: a.value };
  return toolOf(a.tool, a.desc, props, a.arg && a.need ? [a.arg] : null);
}
// 화면의 도구: 정의 쓰기, 고유어 후보, 빌드 산출물, 지금 수행할 수 있는 화면 행동, MCP로 받은 도구의 차례
function screenTools() {
  return [TOOL_DEFS, TOOL_TERMS, TOOL_OUT].concat(actionList().map(actionTool)).concat(mcpTools());
}
// Claude에게 묻기의 tools: 같은 도구 이름, 도구의 설명, 인자의 JSON Schema를 {name, description, inputSchema, execute}의 모양으로
function claudeTools(signal) {
  return screenTools().map(function (t) {
    var name = t.function.name;
    return { name: name, description: t.function.description, inputSchema: t.function.parameters, execute: function (input) { return claudeExecute(name, input, signal); } };
  });
}
// Claude의 도구 실행: Claude가 부른 execute 안에서 도구 호출 수행을 하고 결과 글을 돌려준다
async function claudeExecute(name, input, signal) {
  if (signal.aborted) { var ab = new Error('멈췄습니다.'); ab.name = 'AbortError'; throw ab; }
  RUN.calls++;
  if (RUN.calls > 8) {
    if (!RUN.capped) { RUN.capped = true; showNote('행동을 여덟 번 되풀이해 멈췄습니다.'); }
    return '도구를 여덟 번 불러 더 수행하지 않습니다. 사용자에게 할 말을 적어 주세요.';
  }
  var isDefs = name === 'write_definitions';
  if (!isDefs) progShow({ state: 'text', say: RUN.partial });
  RUN.names = []; RUN.read = null;
  var result = String(await runCall(name, input, signal, null));
  if (isDefs && RUN.names.length) {
    RUN.defs += RUN.names.length;
    progShow({ state: 'def', name: RUN.names[RUN.names.length - 1], count: RUN.defs, say: RUN.partial });
  }
  // 읽은 글을 사용자의 자료에 넣은 결과에는 읽은 글을 잇는다
  if (RUN.read && RUN.read.head === result) return RUN.read.full;
  return result.slice(0, 60000);
}
function asList(v) { return Array.isArray(v) ? v : v && typeof v === 'object' ? [v] : []; }
function bareName(v) { return typeof v === 'string' || typeof v === 'number' ? String(v).replace(/^[#\s]+/, '').replace(/\s+/g, ' ').trim() : ''; }
// 정의 쓰기 도구
function runWriteDefs(args) {
  var list = args.definitions, before = treeText(W.defs), lines = [], done = [], n = 0;
  RUN.names = [];
  // 목록이 JSON 글로 온 것도 받는다
  if (typeof list === 'string') { try { list = JSON.parse(list); } catch (e) { list = []; } }
  asList(list).forEach(function (d) {
    var name = d && typeof d === 'object' ? bareName(d.name) : '';
    if (!name) { lines.push('- (정의 이름 없음) | 건너뜀'); return; }
    var sents = d.sentences;
    if (typeof sents === 'string') sents = sents.split('\n');
    sents = (Array.isArray(sents) ? sents : []).map(function (x) { return String(x == null ? '' : x).replace(/\s+/g, ' ').trim().replace(/^[-*] /, '').replace(/^[-*]$/, '').trim(); })
      .filter(function (x) { return x; }).map(function (x) { return '- ' + x; });
    var del = d.delete === true || d.delete === 'true';
    var r = applyDef(W.defs, { name: name, parent: bareName(d.parent), sents: sents, del: del }, U.recent);
    n++; RUN.names.push(name);
    if (!del) done.push(name);
    lines.push('- ' + name + ' | ' + (r.did.length ? r.did.join(', ') : '그대로') + (r.lost !== null && r.under ? ' | 바로 위 정의 「' + r.lost + '」이 없어 「' + r.under + '」 아래에 둠' : ''));
  });
  dropCandsThatAreDefs();
  afterDefs(before);
  if (!n) return '반영한 정의가 없습니다. definitions의 항목마다 name을 적어 주세요.';
  var out = ['정의 ' + n + '개를 반영했습니다.'].concat(lines);
  var sugg = U.sugg.filter(function (s) { return done.indexOf(s.name) >= 0; });
  if (sugg.length) out = out.concat(['', '정의 트리 점검 도구의 제안'], sugg.map(suggLine));
  return out.join('\n');
}
// 고유어 후보 도구
function runTerms(args) {
  var list = args.terms, n = 0, no = [], all = sentText();
  if (typeof list === 'string') { try { list = JSON.parse(list); } catch (e) { list = [list]; } }
  (Array.isArray(list) ? list : asList(list)).forEach(function (t) {
    var word = typeof t === 'string' ? t.trim() : t && typeof t === 'object' && t.term != null ? String(t.term).trim() : '';
    if (!word) return;
    if (takeCand(word, t && typeof t === 'object' ? bareName(t.definition) : '', all)) n++; else no.push(word);
  });
  if (n) U.btab = 'cands';
  U.dirty = true; saveWork(); renderAll();
  return '고유어 후보 ' + n + '개를 받았습니다.' + (no.length ? ' 받지 않은 말은 ' + no.join(', ') + '입니다. 정의 문장에 글자 그대로 쓰인 서른 글자 이하의 새 말만 받습니다.' : '');
}
// 빌드 산출물 도구
function runOut(args) {
  var o = takeOut(args.filename, args.content);
  if (!o) return '파일 이름이나 내용이 비어 받지 못했습니다.';
  U.tab = 'outs';
  U.dirty = true; saveWork(); renderAll();
  return '빌드 산출물 「' + o[0] + '」을 받았습니다 (' + o[1].length + '자).';
}
// 정의 트리가 바뀌었으면 점검을 다시 하고 화면에 그린다
function afterDefs(before) {
  if (treeText(W.defs) !== before) {
    if (U.narrow && U.npane !== 'center') U.treeDot = true;
    afterTree();
  }
  U.dirty = true; saveWork();
  renderAll();
}
// 도구 호출 수행: 도구 이름과 인자로 호출 하나를 수행하고 결과 글을 돌려준다.
// count.acts는 이 답에서 수행한 화면 행동의 수 (Claude 안 화면은 count 없이 불러 이 상한을 쓰지 않는다)
async function runCall(name, args, signal, count) {
  var need, act, found, i;
  var builtin = name === 'write_definitions' ? TOOL_DEFS : name === 'suggest_terms' ? TOOL_TERMS : name === 'write_build_output' ? TOOL_OUT : null;
  if (!builtin) {
    act = actionList().filter(function (a) { return a.tool === name; })[0];
    if (!act) found = mcpFind(name);
    if (!act && !found) return '그런 이름의 도구가 없습니다.';
  }
  if (args == null || (typeof args === 'string' && !args.trim())) args = {};
  else if (typeof args === 'string') { try { args = JSON.parse(args); } catch (e) { return '도구에 넘긴 값이 JSON이 아닙니다.'; } }
  // 정의의 목록만 온 것도 받는다
  if (builtin === TOOL_DEFS && Array.isArray(args)) args = { definitions: args };
  if (!args || typeof args !== 'object' || Array.isArray(args)) args = {};
  need = builtin ? builtin.function.parameters.required : act ? (act.arg && act.need ? [act.arg] : []) : found.tool.schema && Array.isArray(found.tool.schema.required) ? found.tool.schema.required : [];
  for (i = 0; i < need.length; i++) if (args[need[i]] == null) return need[i] + ' 값이 없습니다.';
  if (builtin === TOOL_DEFS) return runWriteDefs(args);
  if (builtin === TOOL_TERMS) return runTerms(args);
  if (builtin === TOOL_OUT) return runOut(args);
  if (act) {
    if (count) {
      if (count.acts >= 8) return '한 번에 여덟 개까지만 수행합니다.';
      count.acts++;
    }
    return runAction(act, act.arg && args[act.arg] != null ? String(args[act.arg]).trim() : '', signal);
  }
  return callMcp(found, args, signal);
}

// ---------- LLM 요청 ----------
function extraValues() {
  var o = {}, t;
  if (CFG.effort.trim()) o.reasoning_effort = CFG.effort.trim();
  ['temperature', 'top_p', 'max_tokens'].forEach(function (k) {
    t = CFG[k].trim();
    if (t && !isNaN(Number(t))) o[k] = Number(t);
  });
  t = CFG.extra.trim();
  if (t) {
    var j; try { j = JSON.parse(t); } catch (e) { j = null; }
    if (!j || typeof j !== 'object' || Array.isArray(j)) throw fail('설정의 그 밖의 값이 JSON 객체가 아닙니다. { }로 감싼 JSON으로 적어 주세요.');
    for (var k in j) o[k] = j[k];
  }
  return o;
}
function llmUrl() {
  var u = CFG.url.trim().replace(/\/+$/, '');
  return /\/chat\/completions$/.test(u) ? u : u + '/chat/completions';
}
var LLM_UNREACH = 'LLM 주소에 닿지 못했습니다. 주소가 맞는지, 이 페이지에서 그 주소로 보내는 것이 막혀 있지 않은지 확인해 주세요.';
var NO_ANSWER = '답을 받지 못했습니다. 다시 보내 주세요.';
function normCalls(list) {
  return (Array.isArray(list) ? list : []).filter(function (c) { return c && typeof c === 'object'; }).map(function (c, n) {
    var f = c.function && typeof c.function === 'object' ? c.function : {}, a = f.arguments;
    return { id: c.id ? String(c.id) : 'call_' + n, type: 'function', function: { name: typeof f.name === 'string' ? f.name : '', arguments: typeof a === 'string' ? a : a == null ? '' : JSON.stringify(a) } };
  });
}
// LLM 요청 한 번. onDelta(답의 글, 생각, 모은 tool_calls, 방금 온 조각이 도구 호출이면 그 차례 아니면 -1)
async function llmOnce(messages, signal, onDelta) {
  var body = { messages: messages }, ex = extraValues(), k;
  if (CFG.model.trim()) body.model = CFG.model.trim();
  body.tools = screenTools();
  if (CFG.stream) body.stream = true;
  for (k in ex) body[k] = ex[k];
  var h = { 'Content-Type': 'application/json' };
  if (CFG.key) h.Authorization = 'Bearer ' + CFG.key;
  var res;
  try { res = await fetch(llmUrl(), { method: 'POST', headers: h, body: JSON.stringify(body), signal: signal }); }
  catch (e) { if (isAbort(e)) throw e; throw fail(LLM_UNREACH); }
  if (!res.ok) {
    var t = ''; try { t = (await res.text()).trim(); } catch (e2) { if (isAbort(e2)) throw e2; }
    if (/tool/i.test(t)) throw fail('LLM이 도구 호출(tools)을 받지 못했습니다 (' + res.status + '). 이 화면은 도구 호출로 정의를 받습니다. 도구 호출을 받는 모델이나 서버로 바꿔 주세요. LLM이 보낸 글: ' + t.slice(0, 300));
    throw fail('LLM이 ' + res.status + '로 답했습니다.' + (t ? ' LLM이 보낸 글: ' + t.slice(0, 300) : '') + ' 주소, 모델, 키와 함께 보내는 값을 확인해 주세요.');
  }
  var out = { content: '', reasoning: '', calls: [] };
  if (/text\/event-stream/i.test(res.headers.get('Content-Type') || '')) {
    // 조금씩 오는 답
    var reader = res.body.getReader(), dec = new TextDecoder('utf-8'), buf = '', done = false, any = false;
    var take = function (line) {
      if (!/^data:/.test(line)) return;
      var data = line.slice(5).trim();
      if (!data) return;
      if (data === '[DONE]') { done = true; return; }
      var j; try { j = JSON.parse(data); } catch (e3) { return; }
      var ch = j && j.choices && j.choices[0];
      if (!ch) return;
      var d = ch.delta || ch.message;
      if (!d) return;
      any = true;
      out.content += contentText(d.content);
      var r = d.reasoning_content != null ? d.reasoning_content : d.reasoning;
      if (typeof r === 'string') out.reasoning += r;
      var last = -1;
      (Array.isArray(d.tool_calls) ? d.tool_calls : []).forEach(function (tc, n) {
        if (!tc || typeof tc !== 'object') return;
        var idx = typeof tc.index === 'number' ? tc.index : n, c = out.calls[idx];
        last = idx;
        if (!c) c = out.calls[idx] = { id: '', type: 'function', function: { name: '', arguments: '' } };
        if (tc.id) c.id = tc.id;
        if (tc.function) {
          if (typeof tc.function.name === 'string') c.function.name += tc.function.name;
          if (typeof tc.function.arguments === 'string') c.function.arguments += tc.function.arguments;
          else if (tc.function.arguments && typeof tc.function.arguments === 'object') c.function.arguments = JSON.stringify(tc.function.arguments);
        }
      });
      if (onDelta) onDelta(out.content, out.reasoning, out.calls, last);
    };
    while (!done) {
      var chunk = await reader.read();
      if (chunk.done) break;
      buf += dec.decode(chunk.value, { stream: true });
      var lines = buf.split(/\r?\n/);
      buf = lines.pop();
      lines.forEach(take);
    }
    if (!done && buf) take(buf);
    try { reader.cancel(); } catch (e4) {}
    if (!any) throw fail(NO_ANSWER);
    out.calls = normCalls(out.calls);
  } else {
    var j2; try { j2 = await res.json(); } catch (e5) { if (isAbort(e5)) throw e5; throw fail(NO_ANSWER); }
    var msg = j2 && j2.choices && j2.choices[0] && j2.choices[0].message;
    if (!msg) throw fail(NO_ANSWER);
    out.content = contentText(msg.content);
    out.calls = normCalls(msg.tool_calls);
    if (onDelta) onDelta(out.content, '', out.calls, -1);
  }
  return out;
}
// Claude에게 묻기: 묻는 자리에 LLM 입력 전체를 글 하나로 넘기고 tools, onText, signal을 함께 준다. 돌려주는 것은 {text, truncated}
async function askClaude(sample, input, signal) {
  try {
    var r = await sample(input, { tools: claudeTools(signal), onText: claudeText, signal: signal });
    return { text: r && typeof r.text === 'string' ? r.text : typeof r === 'string' ? r : '', truncated: !!(r && r.truncated) };
  } catch (e) {
    if (isAbort(e)) throw e;
    var er = fail(e && e.code === 'rate_limited' ? '잠시 뒤에 다시 보내 주세요. 지금은 너무 자주 물었습니다.' :
      e && e.code === 'not_granted' ? 'Claude에게 묻는 일을 허락해야 문답을 진행할 수 있습니다.' : NO_ANSWER);
    // 거절에 든 글은 그때까지 받은 LLM의 말
    if (e && typeof e.text === 'string') er.said = stripThink(e.text).trim();
    throw er;
  }
}
// Claude 답 받기: onText의 text는 지금까지의 답의 글 전체. Thinking...인 동안은 답의 글로 받지 않는다
function claudeText(o) {
  if (!o || typeof o.text !== 'string' || !RUN.ctl || RUN.ctl.signal.aborted) return;
  if (o.text === 'Thinking...') { progShow({ state: 'think', text: '', say: RUN.partial }); return; }
  RUN.partial = stripThink(o.text).trim();
  progShow({ state: 'text', say: RUN.partial });
}

// ---------- 화면 행동 ----------
// 화면 행동마다 행동 이름, 값, 풀이, 도구 이름, 인자 (need: 꼭 있어야 하는 인자인지)
function actionList() {
  var a = [{ name: 'URL 읽기', value: '주소', tool: 'read_url', arg: 'url', need: true, desc: CONF ? '이 Confluence의 페이지와 이 화면이 읽을 수 있는 주소를 읽는다' : '이 화면이 읽을 수 있는 주소를 읽는다. 막힌 주소가 많다', run: actUrl }];
  if (CONF) a.push({ name: 'Confluence 페이지 읽기', value: '페이지 id 또는 제목', tool: 'read_confluence_page', arg: 'page', need: true, desc: '이 Confluence의 페이지 본문을 읽는다', run: actCfPage });
  if (CONF && CF.pageId) a.push({ name: 'Confluence 하위 페이지 목록', value: '페이지 id. 비우면 이 페이지', tool: 'list_confluence_children', arg: 'page_id', need: false, desc: '하위 페이지의 id와 제목을 받는다', run: actCfChildren });
  if (CONF) a.push({ name: 'Confluence 검색', value: '찾을 말', tool: 'search_confluence', arg: 'query', need: true, desc: '이 Confluence에서 그 말이 든 페이지의 id와 제목을 받는다', run: actCfSearch });
  if (FS.dir) {
    a.push({ name: '폴더 파일 목록', value: '하위 경로. 비우면 폴더 전체', tool: 'list_folder_files', arg: 'path', need: false, desc: '사용자가 연 폴더의 파일 경로를 받는다', run: actDirList });
    a.push({ name: '폴더 파일 읽기', value: '파일 경로', tool: 'read_folder_file', arg: 'path', need: true, desc: '사용자가 연 폴더의 파일을 읽는다', run: actDirRead });
  }
  a.push({ name: '정의 트리 점검', value: '', tool: 'check_definition_tree', arg: '', need: false, desc: '정의 트리 점검 도구의 제안을 받는다', run: actCheck });
  return a;
}
async function runAction(act, value, signal) {
  showNote('행동: ' + act.name + (value ? ' ' + value : ''));
  try { return await act.run(value, signal); }
  catch (e) { if (isAbort(e)) throw e; return '행동을 수행하지 못했습니다.'; }
}
// 읽은 글을 사용자의 자료에 넣고 결과 글을 돌려준다
function putMat(name, text) {
  var n = text.length, kept = n > MAXMAT ? text.slice(0, MAXMAT) : text, at = -1;
  W.mats.forEach(function (m, i) { if (m[0] === name) at = i; });
  if (at >= 0) W.mats[at][1] = kept; else W.mats.push([name, kept]);
  changed(false); renderMats(); renderStatus();
  var head = '읽어서 사용자의 자료 「' + name + '」에 넣었습니다 (' + n + '자' + (n > MAXMAT ? ', 앞의 ' + MAXMAT + '자만' : '') + ').';
  // Claude 안 화면은 새로 만든 LLM 입력을 주지 못하므로 결과의 아래 줄부터 읽은 글을 앞 6만 자까지 잇는다
  if (RUN.inside) RUN.read = { head: head, full: '읽어서 사용자의 자료 「' + name + '」에 넣었습니다 (' + n + '자' + (n > 60000 ? ', 결과에는 앞의 60000자만' : '') + ').\n' + kept.slice(0, 60000) };
  return head;
}
// html로 온 글에서 스크립트와 꾸밈 규칙을 빼고 글만 남긴다
var BLOCKS = { P: 1, DIV: 1, LI: 1, TR: 1, H1: 1, H2: 1, H3: 1, H4: 1, H5: 1, H6: 1, UL: 1, OL: 1, TABLE: 1, SECTION: 1, ARTICLE: 1, HEADER: 1, FOOTER: 1, PRE: 1, BLOCKQUOTE: 1, DT: 1, DD: 1, TITLE: 1 };
function nodeText(node, keepRaw) {
  var out = '';
  (function walk(n) {
    var c;
    for (c = n.firstChild; c; c = c.nextSibling) {
      if (c.nodeType === 3) { out += c.nodeValue; continue; }
      if (c.nodeType !== 1) continue;
      var tag = c.tagName.toUpperCase();
      if (tag === 'SCRIPT' || tag === 'STYLE' || tag === 'NOSCRIPT' || tag === 'TEMPLATE') continue;
      if (tag === 'BR') { out += '\n'; continue; }
      if (keepRaw && tag === keepRaw) { out += '\n' + c.textContent + '\n'; continue; }
      var block = BLOCKS[tag] || tag === 'TD' || tag === 'TH';
      if (BLOCKS[tag]) out += '\n';
      walk(c);
      if (tag === 'TD' || tag === 'TH') out += '\t';
      else if (block) out += '\n';
    }
  })(node);
  return out.replace(/[ \t]+\n/g, '\n').replace(/\n{3,}/g, '\n\n').trim();
}
function htmlToText(html) {
  var d = new DOMParser().parseFromString(html, 'text/html');
  return nodeText(d.documentElement || d);
}
async function actUrl(value, signal) {
  var u;
  try { u = new URL(value); } catch (e) { return '주소가 아닙니다.'; }
  if (u.protocol !== 'http:' && u.protocol !== 'https:') return 'http와 https 주소만 읽습니다.';
  var same = u.origin === location.origin;
  if (CONF && same) {
    var pid = u.searchParams.get('pageId');
    if (pid && /^\d+$/.test(pid)) return actCfPage(pid, signal);
    var rel = u.pathname.indexOf(CF.ctx) === 0 ? u.pathname.slice(CF.ctx.length) : u.pathname;
    var m = /^\/display\/([^\/]+)\/([^\/]+)\/?$/.exec(rel);
    if (m) return cfReadByTitle(decodeURIComponent(m[2].replace(/\+/g, ' ')), decodeURIComponent(m[1]), signal);
  }
  var res;
  try { res = await fetch(u.href, { credentials: same ? 'same-origin' : 'omit', signal: signal }); }
  catch (e2) {
    if (isAbort(e2)) throw e2;
    return '이 화면에서는 읽을 수 없는 주소입니다. 읽어 주는 MCP 도구가 있으면 그 도구를 쓰고, 없으면 사용자에게 내용을 붙여 달라고 하세요.';
  }
  if (!res.ok) return '주소가 ' + res.status + '로 답했습니다.';
  var text = await res.text();
  if (/html/i.test(res.headers.get('Content-Type') || '') || /^\s*<(!doctype|html)/i.test(text)) text = htmlToText(text);
  return putMat(value, text);
}
function actCheck() {
  if (!W.defs.length) return '정의가 없습니다.';
  return suggText();
}

// ---------- 보내기 ----------
async function send(text, opt) {
  text = String(text == null ? '' : text).trim();
  if (!text || U.busy) return false;
  if (!CL.inside) {
    saveCfg();
    if (!CFG.url.trim()) { showErr('LLM 설정에 주소를 적어 주세요.'); openSettings(); return false; }
    try { extraValues(); } catch (e0) { showErr(e0.qb); return false; }
  }
  cancelEdit();
  pushUndo(text.slice(0, 40));
  W.turns.push({ who: 'user', text: text });
  U.log.push({ k: 'turn', t: W.turns[W.turns.length - 1] });
  if (opt && opt.box) { E.say.value = ''; sizeSay(); }
  U.dirty = true; saveWork();
  U.busy = true; U.recent = {}; U.menu = false;
  RUN.ctl = new AbortController(); RUN.says = []; RUN.partial = '';
  RUN.inside = false; RUN.calls = 0; RUN.defs = 0; RUN.names = []; RUN.read = null; RUN.capped = false;
  var signal = RUN.ctl.signal, sugg = opt && opt.sugg ? suggText() : '';
  renderAll(); scrollLog(true);
  progStart();
  function endTurn() { if (RUN.says.length) { W.turns.push({ who: 'builder', text: RUN.says.join('\n\n') }); U.log.push({ k: 'turn', t: W.turns[W.turns.length - 1] }); } }
  try {
    var sample = CL.inside ? await CL.ready : null, round, i;
    if (!sample) {
      if (!CFG.url.trim()) { var er = fail('LLM 설정에 주소를 적어 주세요.'); er.settings = true; throw er; }
      await mcpConnect(signal);
    }
    if (sample) {
      // Claude 안 화면: 한 번만 묻고 도구의 되풀이는 Claude에게 맡긴다
      RUN.inside = true;
      var got = await askClaude(sample, buildInput({ sugg: sugg, said: text }), signal);
      RUN.partial = '';
      var said = stripThink(got.text).replace(/\r\n?/g, '\n').trim();
      if (said) RUN.says.push(said);
      if (got.truncated) showNote('답이 길어 끝이 잘렸습니다.');
    } else {
      // Claude 밖 화면: 답의 tool_calls를 수행하고 다시 묻는다
      var messages = [{ role: 'user', content: '' }];
      for (round = 1; round <= 8; round++) {
        messages[0].content = buildInput({ sugg: sugg, said: text });
        progStart();
        var ans = await llmOnce(messages, signal, function (c, r, calls, last) { var p = progressOf(c, r, calls, last); RUN.partial = p.say; progShow(p); });
        RUN.partial = '';
        var vis = stripThink(ans.content).replace(/\r\n?/g, '\n');
        if (vis.trim()) RUN.says.push(vis.trim());
        if (!ans.calls.length) break;
        progStart();
        messages.push({ role: 'assistant', content: ans.content || '', tool_calls: ans.calls });
        var count = { acts: 0 };
        for (i = 0; i < ans.calls.length; i++) {
          var result = await runCall(ans.calls[i].function.name, ans.calls[i].function.arguments, signal, count);
          messages.push({ role: 'tool', tool_call_id: ans.calls[i].id, content: String(result).slice(0, 60000) });
        }
        if (round === 8) { showNote('행동을 여덟 번 되풀이해 멈췄습니다.'); break; }
      }
    }
    if (!RUN.says.length) RUN.says.push('정의 트리를 고쳤습니다.');
    endTurn();
  } catch (e) {
    if (isAbort(e)) {
      if (RUN.partial) RUN.says.push(RUN.partial);
      endTurn();
      showNote('멈췄습니다.');
    } else {
      if (e && e.said) RUN.says.push(e.said);
      endTurn();
      showErr(e && e.qb ? e.qb : NO_ANSWER);
      if (e && e.settings) openSettings();
    }
  }
  U.busy = false; RUN.ctl = null; RUN.partial = ''; RUN.inside = false;
  progEnd();
  U.dirty = true; saveWork();
  renderAll();
  return true;
}
function stopSend() { if (RUN.ctl) RUN.ctl.abort(); }
