// ---------- LLM 연결: 설정, LLM 요청, 조금씩 받기, MCP 연결, 화면 행동, 보내기 ----------
var CFG = { url: '', model: '', key: '', remember: false, stream: true, effort: '', temperature: '', top_p: '', max_tokens: '', extra: '', mcp: [] };
var MCP = { sig: null, servers: [], status: '' };
var RUN = { ctl: null, says: [], partial: '' };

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
        if (list.length >= 2) nm = 'm' + sv.n + '_' + nm;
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
// MCP 도구 부르기
async function callTool(tc, signal) {
  var fn = tc.function || {}, found = null, svOf = null;
  MCP.servers.forEach(function (sv) { sv.tools.forEach(function (t) { if (!found && t.llm === fn.name) { found = t; svOf = sv; } }); });
  if (!found) return '그런 이름의 도구가 없습니다.';
  var args = fn.arguments;
  if (args == null || args === '') args = {};
  else if (typeof args === 'string') { try { args = JSON.parse(args); } catch (e) { return '도구에 넘긴 값이 JSON이 아닙니다.'; } }
  showNote('MCP 도구 ' + found.name + '를 불렀습니다.');
  var r;
  try { r = await rpc(svOf, 'tools/call', { name: found.name, arguments: args }, signal); }
  catch (e2) { if (isAbort(e2)) throw e2; return '도구를 부르지 못했습니다. ' + (e2.qb || ''); }
  var text = (Array.isArray(r.content) ? r.content : []).filter(function (c) { return c && c.type === 'text' && typeof c.text === 'string'; }).map(function (c) { return c.text; }).join('\n');
  if (!text) text = '(글이 없는 답)';
  if (r.isError) text = '도구가 실패했습니다. ' + text;
  return text.slice(0, 60000);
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
async function llmOnce(messages, signal, onDelta) {
  var body = { messages: messages }, tools = mcpTools(), ex = extraValues(), k;
  if (CFG.model.trim()) body.model = CFG.model.trim();
  if (tools.length) body.tools = tools;
  if (CFG.stream) body.stream = true;
  for (k in ex) body[k] = ex[k];
  var h = { 'Content-Type': 'application/json' };
  if (CFG.key) h.Authorization = 'Bearer ' + CFG.key;
  var res;
  try { res = await fetch(llmUrl(), { method: 'POST', headers: h, body: JSON.stringify(body), signal: signal }); }
  catch (e) { if (isAbort(e)) throw e; throw fail(LLM_UNREACH); }
  if (!res.ok) {
    var t = ''; try { t = (await res.text()).trim(); } catch (e2) { if (isAbort(e2)) throw e2; }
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
      (Array.isArray(d.tool_calls) ? d.tool_calls : []).forEach(function (tc, n) {
        var idx = typeof tc.index === 'number' ? tc.index : n, c = out.calls[idx];
        if (!c) c = out.calls[idx] = { id: '', type: 'function', function: { name: '', arguments: '' } };
        if (tc.id) c.id = tc.id;
        if (tc.function) {
          if (typeof tc.function.name === 'string') c.function.name += tc.function.name;
          if (typeof tc.function.arguments === 'string') c.function.arguments += tc.function.arguments;
          else if (tc.function.arguments && typeof tc.function.arguments === 'object') c.function.arguments = JSON.stringify(tc.function.arguments);
        }
      });
      if (onDelta) onDelta(out.content, out.reasoning);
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
    out.calls = out.calls.filter(function (c) { return c; });
    out.calls.forEach(function (c, n) { if (!c.id) c.id = 'call_' + n; });
  } else {
    var j2; try { j2 = await res.json(); } catch (e5) { if (isAbort(e5)) throw e5; throw fail(NO_ANSWER); }
    var msg = j2 && j2.choices && j2.choices[0] && j2.choices[0].message;
    if (!msg) throw fail(NO_ANSWER);
    out.content = contentText(msg.content);
    out.calls = Array.isArray(msg.tool_calls) ? msg.tool_calls : [];
    if (onDelta) onDelta(out.content, '');
  }
  return out;
}
// LLM 입력 하나를 LLM에게 묻고 LLM 답을 받는다
async function askLLM(input, signal, onDelta) {
  if (CL.inside) {
    var sample = await CL.ready;
    if (sample) {
      try {
        var r = await sample(input, { cache: false, signal: signal, onText: function (o) { if (onDelta && o && typeof o.text === 'string') onDelta(o.text, ''); } });
        return r && typeof r.text === 'string' ? r.text : typeof r === 'string' ? r : '';
      } catch (e) {
        if (isAbort(e)) throw e;
        if (e && e.code === 'rate_limited') throw fail('잠시 뒤에 다시 보내 주세요. 지금은 너무 자주 물었습니다.');
        if (e && e.code === 'not_granted') throw fail('Claude에게 묻는 일을 허락해야 문답을 진행할 수 있습니다.');
        throw fail(NO_ANSWER);
      }
    }
    if (!CFG.url.trim()) { var er = fail('LLM 설정에 주소를 적어 주세요.'); er.settings = true; throw er; }
    await mcpConnect(signal);
  }
  var messages = [{ role: 'user', content: input }], rounds = 0;
  for (;;) {
    var a = await llmOnce(messages, signal, onDelta);
    if (!a.calls.length) return a.content;
    if (++rounds > 12) throw fail('LLM이 도구를 너무 여러 번 불러 멈췄습니다. 다시 보내 주세요.');
    messages.push({ role: 'assistant', content: a.content || '', tool_calls: a.calls });
    for (var i = 0; i < a.calls.length; i++) {
      var result = await callTool(a.calls[i], signal);
      messages.push({ role: 'tool', tool_call_id: a.calls[i].id, content: result });
    }
    if (onDelta) onDelta('', '');
  }
}

// ---------- 화면 행동 ----------
function actionList() {
  var a = [{ name: 'URL 읽기', value: '주소', desc: CONF ? '이 Confluence의 페이지와 이 화면이 읽을 수 있는 주소를 읽는다' : '이 화면이 읽을 수 있는 주소를 읽는다. 막힌 주소가 많다', run: actUrl }];
  if (CONF) a.push({ name: 'Confluence 페이지 읽기', value: '페이지 id 또는 제목', desc: '이 Confluence의 페이지 본문을 읽는다', run: actCfPage });
  if (CONF && CF.pageId) a.push({ name: 'Confluence 하위 페이지 목록', value: '페이지 id. 비우면 이 페이지', desc: '하위 페이지의 id와 제목을 받는다', run: actCfChildren });
  if (CONF) a.push({ name: 'Confluence 검색', value: '찾을 말', desc: '이 Confluence에서 그 말이 든 페이지의 id와 제목을 받는다', run: actCfSearch });
  if (FS.dir) {
    a.push({ name: '폴더 파일 목록', value: '하위 경로. 비우면 폴더 전체', desc: '사용자가 연 폴더의 파일 경로를 받는다', run: actDirList });
    a.push({ name: '폴더 파일 읽기', value: '파일 경로', desc: '사용자가 연 폴더의 파일을 읽는다', run: actDirRead });
  }
  a.push({ name: '정의 트리 점검', value: '', desc: '정의 트리 점검 도구의 제안을 받는다', run: actCheck });
  return a;
}
function actionsText() {
  var lines = actionList().map(function (a) { return '- ' + a.name + (a.value ? ' | ' + a.value : '') + ' : ' + a.desc; });
  lines.push('- 사용자는 문답에 글을 붙여 넣거나 파일을 붙여 사용자의 자료를 건넬 수 있다');
  if (!CL.inside && mcpTools().length) lines.push('- MCP 도구는 도구 부르기로 쓴다');
  return lines.join('\n');
}
async function doAction(line, signal) {
  var bar = line.indexOf('|'), name = (bar < 0 ? line : line.slice(0, bar)).trim(), value = bar < 0 ? '' : line.slice(bar + 1).trim();
  showNote('행동: ' + name + (value ? ' ' + value : ''));
  var act = actionList().filter(function (a) { return a.name === name; })[0];
  if (!act) return '그런 행동이 없습니다.';
  try { return await act.run(value, signal); }
  catch (e) { if (isAbort(e)) throw e; return '행동을 수행하지 못했습니다.'; }
}
// 읽은 글을 사용자의 자료에 넣고 결과 글을 돌려준다
function putMat(name, text) {
  var n = text.length, kept = n > MAXMAT ? text.slice(0, MAXMAT) : text, at = -1;
  W.mats.forEach(function (m, i) { if (m[0] === name) at = i; });
  if (at >= 0) W.mats[at][1] = kept; else W.mats.push([name, kept]);
  changed(false); renderMats(); renderStatus();
  return '읽어서 사용자의 자료 「' + name + '」에 넣었습니다 (' + n + '자' + (n > MAXMAT ? ', 앞의 ' + MAXMAT + '자만' : '') + ').';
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
  var signal = RUN.ctl.signal, results = [], sugg = opt && opt.sugg ? suggText() : '';
  renderAll(); scrollLog(true);
  progStart();
  function endTurn() { if (RUN.says.length) { W.turns.push({ who: 'builder', text: RUN.says.join('\n\n') }); U.log.push({ k: 'turn', t: W.turns[W.turns.length - 1] }); } }
  try {
    if (!CL.inside) await mcpConnect(signal);
    for (var round = 1; round <= 8; round++) {
      var input = buildInput({ sugg: sugg, actions: actionsText(), results: results, said: text });
      progStart();
      var raw = await askLLM(input, signal, function (c, r) { var p = progressOf(c, r); RUN.partial = p.say; progShow(p); });
      RUN.partial = '';
      var a = readAnswer(raw);
      applyAnswer(a);
      a.says.forEach(function (s) { RUN.says.push(s); });
      var acts = a.acts.slice(0, 8);
      if (a.check && acts.length < 8 && !acts.some(function (l) { return l.split('|')[0].trim() === '정의 트리 점검'; })) acts.push('정의 트리 점검');
      if (!acts.length) break;
      if (round === 8) { showNote('행동을 여덟 번 되풀이해 멈췄습니다.'); break; }
      progStart();
      for (var i = 0; i < acts.length; i++) results.push([acts[i], await doAction(acts[i], signal)]);
    }
    if (!RUN.says.length) RUN.says.push('정의 트리를 고쳤습니다.');
    endTurn();
  } catch (e) {
    if (isAbort(e)) {
      if (RUN.partial) RUN.says.push(RUN.partial);
      endTurn();
      showNote('멈췄습니다.');
    } else {
      endTurn();
      showErr(e && e.qb ? e.qb : NO_ANSWER);
      if (e && e.settings) openSettings();
    }
  }
  U.busy = false; RUN.ctl = null; RUN.partial = '';
  progEnd();
  U.dirty = true; saveWork();
  renderAll();
  return true;
}
function stopSend() { if (RUN.ctl) RUN.ctl.abort(); }

// LLM 답 읽기의 결과를 문답 빌더 작업에 반영한다
function applyAnswer(a) {
  var before = treeText(W.defs), nCand = 0;
  a.defs.forEach(function (sec) { applyItems(W.defs, parseDefSection(sec), U.recent); });
  dropCandsThatAreDefs();
  a.cands.forEach(function (sec) { nCand += takeCands(sec); });
  if (nCand) U.btab = 'cands';
  if (a.outLines && takeOuts(a.outLines)) U.tab = 'outs';
  if (treeText(W.defs) !== before) {
    if (U.narrow && U.npane !== 'center') U.treeDot = true;
    afterTree();
  }
  U.dirty = true; saveWork();
  renderAll();
}
