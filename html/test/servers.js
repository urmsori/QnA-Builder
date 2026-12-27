// 확인에 쓰는 흉내 서버들. 실제 LLM, MCP, Confluence 대신 쓴다.
//   node html/test/servers.js        (따로 띄울 때. run.js는 스스로 띄운다)
// 8820 dist 폴더와 읽을거리  8821 LLM (OpenAI 호환)  8822 MCP (Streamable HTTP)  8823 Confluence  8824 CORS를 허락하지 않는 서버
const http = require('http');
const fs = require('fs');
const path = require('path');

const ROOT = path.resolve(__dirname, '..', '..');
const DIST = path.join(ROOT, 'dist');
const P = { web: 8820, llm: 8821, mcp: 8822, conf: 8823, closed: 8824 };

// script: LLM 요청마다 앞에서부터 하나씩 꺼내 쓰는 흉내의 목록. null이면 사용자의 말에 따라 정해진 답을 낸다.
//   {status, text} 상태 번호로 답함  {drop} 화면에 닿지 않는 답 (닿지 못함)  {raw} JSON이 아닌 200 답
//   {cut, calls} 조금씩 보내다 [DONE] 없이 연결을 끊음  {answer: {content, reasoning, tool_calls, finish}, wait} 정해 준 답 (finish는 finish_reason)
const state = { llm: [], mcp: [], conf: [], confPages: {}, confAtt: {}, nextId: 200, mcpMode: 'json', llmFail: 0, script: [] };

function body(req) { return new Promise((res) => { const a = []; req.on('data', (c) => a.push(c)); req.on('end', () => res(Buffer.concat(a))); }); }
function cors(req, res, extra) {
  res.setHeader('Access-Control-Allow-Origin', req.headers.origin || '*');
  res.setHeader('Access-Control-Allow-Headers', req.headers['access-control-request-headers'] || '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, DELETE, OPTIONS');
  if (extra) res.setHeader('Access-Control-Expose-Headers', extra);
}
function send(res, status, type, text) { res.writeHead(status, { 'Content-Type': type }); res.end(text); }
function json(res, status, obj) { send(res, status, 'application/json; charset=utf-8', JSON.stringify(obj)); }
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

// ---------- 8820: dist와 읽을거리 ----------
function web(req, res) {
  const u = new URL(req.url, 'http://x');
  cors(req, res);
  if (u.pathname === '/doc.html') return send(res, 200, 'text/html; charset=utf-8', '<html><head><title>빵집 안내</title><style>p{color:red}</style><script>var 숨긴글=1;</script></head><body><h1>빵집 예약 안내</h1><p>예약은 전날 오후 6시까지 받는다.</p></body></html>');
  if (u.pathname === '/doc.txt') return send(res, 200, 'text/plain; charset=utf-8', '빵집은 아침 7시에 연다.\n');
  if (u.pathname === '/big.txt') return send(res, 200, 'text/plain; charset=utf-8', '가'.repeat(200010));
  if (u.pathname === '/missing') return send(res, 404, 'text/plain', 'no');
  const file = path.join(DIST, decodeURIComponent(u.pathname));
  if (file.startsWith(DIST) && fs.existsSync(file) && fs.statSync(file).isFile()) {
    return send(res, 200, /\.html$/.test(file) ? 'text/html; charset=utf-8' : /\.js$/.test(file) ? 'text/javascript; charset=utf-8' : 'application/octet-stream', fs.readFileSync(file));
  }
  send(res, 404, 'text/plain', 'not found');
}

// ---------- 8821: LLM ----------
function sectionOf(input, name) {
  // 프롬프트에도 구역 줄의 보기가 있으므로 마지막에 나온 구역을 본다
  const mark = '===' + name + '===\n';
  const at = input.lastIndexOf(mark);
  if (at < 0) return '';
  const rest = input.slice(at + mark.length);
  const end = rest.search(/\n===[^=\n]+===\n/);
  return (end < 0 ? rest : rest.slice(0, end)).trim();
}
// 사용자의 말에 따라 정해진 답을 낸다. Claude 밖 화면에는 도구 호출(tool_calls)로 답한다.
let callSeq = 0;
function call(name, args) { return { id: 'call_' + (++callSeq), type: 'function', function: { name, arguments: typeof args === 'string' ? args : JSON.stringify(args) } }; }
const ACTION_TOOLS = { 'URL 읽기': ['read_url', 'url'], 'Confluence 페이지 읽기': ['read_confluence_page', 'page'], 'Confluence 하위 페이지 목록': ['list_confluence_children', 'page_id'], 'Confluence 검색': ['search_confluence', 'query'], '폴더 파일 목록': ['list_folder_files', 'path'], '폴더 파일 읽기': ['read_folder_file', 'path'], '정의 트리 점검': ['check_definition_tree', ''] };
function answerFor(input, messages) {
  const said = sectionOf(input, '사용자의 말');
  const hasTool = messages.some((m) => m.role === 'tool');
  const done = (text) => ({ content: text || '' });
  if (said.includes('빵집 예약을 정리')) return hasTool ? done() : { content: '**빵집 예약**을 최상위 정의로 세웠습니다. 예약은 누가 받나요?', tool_calls: [call('write_definitions', { definitions: [
    { name: '빵집 예약', sentences: ['손님이 [예약 주문](#예약-주문)을 미리 넣는 일', '점원이 예약 접수로 주문을 확인', '손님이 없는 정의로 가는 [죽은 말](#없는-정의)을 확인'] },
    { name: '예약 주문', parent: '빵집 예약', sentences: ['손님이 받을 날과 빵을 적은 주문', '빵집 예약의 시작'] },
    { name: '예약 접수', parent: '빵집 예약', sentences: ['점원이 예약 주문을 확인하는 일'] }] })] };
  if (said.includes('고유어를 뽑아')) return hasTool ? done() : { content: '<think>받을 날이 고유어일까 생각 중이다. 고유어 후보에 넣자.</think>고유어 후보를 뽑았습니다.', tool_calls: [call('suggest_terms', { terms: [
    { term: '받을 날', definition: '예약 주문' }, { term: '점원', definition: '예약 접수' },
    { term: '음 사용자가 고유어를 뽑으라고 했으니 생각해 보면 이 정의 문장에는 여러 낱말이 있다', definition: '예약 주문' },
    { term: '없는 낱말', definition: '예약 주문' }, { term: '예약 주문', definition: '빵집 예약' }, { term: '손님', definition: '없는 정의 이름' }] })] };
  if (said.includes('생각을 섞어')) return hasTool ? done() : { reasoning: '사용자가 생각을 섞으라고 했다. 따로 온 생각이다.', content: '<thinking>답에 섞은 생각이다</thinking>생각을 걸러 낸 답입니다.', tool_calls: [
    call('write_definitions', { definitions: [{ name: '예약 접수', sentences: ['점원이 [예약 주문](#예약-주문)을 확인하는 일', '점원이 받을 날을 장부에 기록'] }] }),
    call('write_definitions', { definitions: [{ name: '예약 주문' }, { name: '빵집 예약' }] })] };
  if (said.includes('주소를 읽어')) {
    if (!hasTool) return { content: '주소를 읽어 보겠습니다.', tool_calls: [call('read_url', { url: 'http://localhost:8820/doc.html' }), call('read_url', { url: 'ftp://x/y' }), call('없는_도구', {}), call('check_definition_tree', {})] };
    return done('읽은 글에 따르면 예약은 전날 오후 6시까지 받습니다.');
  }
  if (said.startsWith('행동해:')) return hasTool ? done('행동을 마쳤습니다.') : { content: '', tool_calls: said.slice(4).split(';;').map((x) => {
    const bar = x.indexOf('|'), name = (bar < 0 ? x : x.slice(0, bar)).trim(), value = bar < 0 ? null : x.slice(bar + 1).trim(), t = ACTION_TOOLS[name] || [name, 'value'];
    return call(t[0], value === null || !t[1] ? {} : { [t[1]]: value });
  }) };
  // 도구로: 도구 이름 인자의 글 ;; 도구 이름 인자의 글 …  (인자의 글은 그대로 arguments가 된다)
  if (said.startsWith('도구로:')) return hasTool ? done('도구를 마쳤습니다.') : { content: '도구를 부릅니다.', tool_calls: said.slice(4).split(';;').map((x) => {
    x = x.trim(); const sp = x.indexOf(' ');
    return call(sp < 0 ? x : x.slice(0, sp), sp < 0 ? '' : x.slice(sp + 1));
  }) };
  if (said.includes('긴 결과')) return hasTool ? done() : { content: '', tool_calls: [call('write_definitions', { definitions: [{ name: '일곱째', parent: '실수 다섯', sentences: ['레벨 6을 넘는 자리'] }].concat(Array.from({ length: 40 }, (x, i) => ({ name: '많은 정의 ' + i, parent: '없는 위의 정의 이름 '.repeat(180) + i }))) })] };
  if (said.includes('행동을 되풀이')) return { content: '', tool_calls: [call('check_definition_tree', {})] };
  if (said.includes('빌드 산출물을 제작')) return hasTool ? done() : { content: '빌드 산출물을 제작했습니다.', tool_calls: [
    call('write_build_output', { filename: '`예약_안내.md`', content: '```\n# 예약 안내\n\n===말===\n이 줄도 내용이다\n```\n' }),
    call('write_build_output', { filename: '**규칙.txt**', content: '전날 오후 6시까지\n\n\n' }),
    call('write_build_output', { filename: '빈.txt', content: '  \n' })] };
  if (said.includes('도구를 써')) {
    if (!hasTool) return { content: '', tool_calls: [{ id: 'call_1', type: 'function', function: { name: (messages.toolNames || []).find((n) => /echo/.test(n)) || 'echo', arguments: '{"text":"안녕"}' } }, { id: 'call_2', type: 'function', function: { name: '없는_도구', arguments: '{}' } },
      call('write_definitions', { definitions: [{ name: '도구와 함께', sentences: ['MCP 도구와 함께 온 정의 문장'] }] })] };
    const tool = messages.filter((m) => m.role === 'tool').map((m) => m.content).join(' / ');
    return done('도구가 돌려준 글: ' + tool);
  }
  if (said.includes('도구에 틀린 값')) {
    if (!hasTool) return { content: '', tool_calls: [{ id: 'c1', type: 'function', function: { name: 'm1_echo', arguments: '{틀린' } }, { id: 'c2', type: 'function', function: { name: 'm1______', arguments: '{}' } }] };
    return done(messages.filter((m) => m.role === 'tool').map((m) => m.content).join(' / '));
  }
  if (said.includes('도구를 끝없이')) return { content: '', tool_calls: [{ id: 'c' + messages.length, type: 'function', function: { name: (messages.toolNames || []).find((n) => !/^(write_|suggest_|read_|list_|search_|check_)/.test(n)) || 'echo', arguments: '{"text":"x"}' } }] };
  if (said.includes('옮겨')) return hasTool ? done() : { content: '', tool_calls: [call('write_definitions', { definitions: [{ name: '예약 주문', parent: '예약 접수' }] })] };
  if (said.includes('지워')) return hasTool ? done() : { content: '지웠습니다.', tool_calls: [call('write_definitions', { definitions: [{ name: '예약 접수', delete: true }, { name: '빵집 예약', delete: true }] })] };
  if (said.includes('정의로 세워')) return hasTool ? done() : { content: '정의로 세웠습니다.', tool_calls: [call('write_definitions', { definitions: [{ name: '받을 날', parent: '예약 주문', sentences: ['손님이 빵을 받으러 오는 날'] }] })] };
  if (said.includes('구역 없이')) return done('구역 줄 없이 답합니다. [정의 트리](#정의-트리)를 보세요.');
  // 도구 호출 없이 글에 구역 줄을 넣은 답
  if (said.includes('구역으로 답해')) return done('<think>구역으로 답하자</think>===말===\n구역으로 답합니다.\n=== 정의 ===\n## 구역 정의\n* 구역으로 온 정의 문장\n- 손님이 구역 낱말을 확인\n===고유어 후보===\n구역 낱말 | 구역 정의\n===행동===\n정의 트리 점검\nURL 읽기 | http://localhost:8820/doc.txt\n===말===\n둘째 말입니다.\n===빌드 산출물===\n구역.txt\n구역으로 온 내용\n');
  if (said.includes('느리게')) return { content: '천천히 답하는 중입니다. 이 말은 길게 이어집니다. 하나 둘 셋 넷 다섯 여섯 일곱 여덟 아홉 열.', tool_calls: [call('write_definitions', { definitions: [{ name: '느린 정의', parent: '빵집 예약', sentences: ['천천히 온 정의 문장'] }] })], slow: 120 };
  if (said.includes('점검')) return done('받은 제안: ' + sectionOf(input, '정의 트리 점검 도구의 제안').split('\n')[0]);
  return done('알겠습니다. 말씀하신 것은 「' + said.slice(0, 40) + '」입니다.');
}
async function llm(req, res) {
  cors(req, res);
  // 요청마다 새 연결을 쓰게 한다 (다시 쓰는 연결에서 408을 받으면 Chromium이 스스로 한 번 더 보낸다)
  res.setHeader('Connection', 'close');
  if (req.method === 'OPTIONS') { res.writeHead(204); return res.end(); }
  const u = new URL(req.url, 'http://x');
  if (u.pathname === '/_log') return json(res, 200, state.llm);
  if (u.pathname === '/_reset') { state.llm = []; state.llmFail = 0; state.llmNoTools = false; return json(res, 200, {}); }
  if (u.pathname === '/_fail') { state.llmFail = +u.searchParams.get('status') || 500; return json(res, 200, {}); }
  const raw = (await body(req)).toString('utf8');
  let j; try { j = JSON.parse(raw); } catch (e) { return send(res, 400, 'text/plain', 'bad json'); }
  state.llm.push({ url: req.url, auth: req.headers.authorization || '', body: j, at: Date.now() });
  if (!/\/chat\/completions$/.test(u.pathname)) return send(res, 404, 'text/plain', 'no such path');
  if (state.llmFail) return send(res, state.llmFail, 'text/plain', '모델을 찾지 못했습니다');
  if (state.llmNoTools && j.tools) return json(res, 400, { error: { message: 'This model does not support Tools. ' + '가'.repeat(400) } });
  const messages = j.messages || [];
  messages.toolNames = (j.tools || []).map((t) => t.function.name);
  const sc = state.script.length ? state.script.shift() : null;
  if (sc && sc.wait) await sleep(sc.wait);
  if (sc && sc.status) return send(res, sc.status, 'text/plain', sc.text || '');
  // 브라우저가 답을 화면에 넘기지 않게 CORS 머리글을 뺀다 (연결을 끊으면 Chromium이 스스로 한 번 더 보내 요청 수가 달라진다)
  if (sc && sc.drop) { res.removeHeader('Access-Control-Allow-Origin'); return send(res, 200, 'text/plain', '화면에 닿지 않는 답'); }
  if (sc && sc.raw != null) return send(res, 200, 'application/json; charset=utf-8', sc.raw);
  if (sc && sc.cut != null) {
    res.writeHead(200, { 'Content-Type': 'text/event-stream; charset=utf-8', 'Cache-Control': 'no-cache' });
    res.write('data: ' + JSON.stringify({ choices: [{ index: 0, delta: { role: 'assistant', content: sc.cut } }] }) + '\n\n');
    (sc.calls || []).forEach((tc, i) => res.write('data: ' + JSON.stringify({ choices: [{ index: 0, delta: { tool_calls: [{ index: i, id: tc.id, type: 'function', function: tc.function }] } }] }) + '\n\n'));
    await sleep(sc.hold || 150);
    return req.socket.destroy();
  }
  const a = sc && sc.answer ? sc.answer : answerFor(String(messages[0] && messages[0].content || ''), messages);
  const forceWhole = String(u.searchParams.get('whole') || '').startsWith('1');
  if (j.stream && !forceWhole) {
    res.writeHead(200, { 'Content-Type': 'text/event-stream; charset=utf-8', 'Cache-Control': 'no-cache' });
    const put = (delta) => res.write('data: ' + JSON.stringify({ choices: [{ index: 0, delta }] }) + '\n\n');
    put({ role: 'assistant', content: '' });
    if (a.slow) await sleep(1300);
    if (a.reasoning) for (const piece of a.reasoning.match(/[\s\S]{1,12}/g)) { put({ reasoning_content: piece }); await sleep(15); }
    for (const piece of (a.content || '').match(/[\s\S]{1,7}/g) || []) { if (res.destroyed) return; put({ content: piece }); await sleep(a.slow || 4); }
    let i = 0;
    for (const tc of a.tool_calls || []) {
      if (res.destroyed) return;
      put({ tool_calls: [{ index: i, id: tc.id, type: 'function', function: { name: tc.function.name, arguments: '' } }] });
      for (const piece of tc.function.arguments.match(new RegExp('[\\s\\S]{1,' + Math.max(5, Math.ceil(tc.function.arguments.length / 60)) + '}', 'g')) || []) { put({ tool_calls: [{ index: i, function: { arguments: piece } }] }); await sleep(a.slow ? 10 : 3); }
      i++;
    }
    // finish가 있으면 finish_reason이 든 조각을 보낸다. noDone이면 [DONE] 줄 없이 끝낸다
    if (a.finish) res.write('data: ' + JSON.stringify({ choices: [{ index: 0, delta: {}, finish_reason: a.finish }] }) + '\n\n');
    if (!a.noDone) res.write('data: [DONE]\n\n');
    return res.end();
  }
  if (a.slow) await sleep(600);
  const message = { role: 'assistant', content: forceWhole ? [{ type: 'text', text: a.content || '' }, { type: 'reasoning', text: '조각으로 온 생각' }] : a.content || '' };
  if (a.reasoning) message.reasoning_content = a.reasoning;
  if (a.tool_calls) message.tool_calls = a.tool_calls;
  json(res, 200, { choices: [Object.assign({ index: 0, message }, a.finish ? { finish_reason: a.finish } : {})] });
}

// ---------- 8822: MCP ----------
async function mcp(req, res) {
  const u = new URL(req.url, 'http://x');
  cors(req, res, u.pathname === '/nosession' ? '' : 'Mcp-Session-Id');
  if (u.pathname === '/noversion') res.setHeader('Access-Control-Allow-Headers', 'content-type, accept, authorization, mcp-session-id');
  if (req.method === 'OPTIONS') { res.writeHead(204); return res.end(); }
  if (u.pathname === '/_log') return json(res, 200, state.mcp);
  if (u.pathname === '/_reset') { state.mcp = []; return json(res, 200, {}); }
  if (req.method !== 'POST') return send(res, 405, 'text/plain', 'POST only');
  const j = JSON.parse((await body(req)).toString('utf8') || '{}');
  state.mcp.push({ path: u.pathname, method: j.method, params: j.params, id: j.id, headers: { auth: req.headers.authorization || '', session: req.headers['mcp-session-id'] || '', version: req.headers['mcp-protocol-version'] || '', accept: req.headers.accept || '', x: req.headers['x-extra'] || '' } });
  if (u.pathname === '/denied') return send(res, 401, 'text/plain', '토큰이 틀렸습니다');
  if (u.pathname === '/empty') return send(res, 200, 'application/json', '');
  if (u.pathname === '/nosession' && j.method !== 'initialize' && !req.headers['mcp-session-id']) return send(res, 400, 'text/plain', 'session required');
  if (u.pathname === '/rpcerror') return json(res, 200, { jsonrpc: '2.0', id: j.id, error: { code: -32000, message: '받을 수 없는 요청' } });
  const second = u.pathname === '/mcp2';
  const third = u.pathname === '/mcp3';
  let result = {};
  if (j.method === 'initialize') { res.setHeader('Mcp-Session-Id', second ? 'sess-2' : 'sess-1'); result = { protocolVersion: '2025-06-18', capabilities: { tools: {} }, serverInfo: { name: 'fake', version: '1' } }; }
  else if (j.method === 'notifications/initialized') { res.writeHead(202); return res.end(); }
  else if (j.method === 'tools/list' && third) result = { tools: [{ name: 'read_url', description: 'MCP의 주소 읽기', inputSchema: { type: 'object', properties: { url: { type: 'string' } } } }, { name: 'need', description: '꼭 있어야 하는 인자가 있는 도구', inputSchema: { type: 'object', properties: { text: { type: 'string' } }, required: ['text'] } }] };
  else if (j.method === 'tools/call' && third) result = { content: [{ type: 'text', text: j.params.name === 'read_url' ? 'MCP가 읽음: ' + j.params.arguments.url : '받음: ' + j.params.arguments.text }] };
  else if (j.method === 'tools/list') result = { tools: second ? [{ name: 'time.now', description: '지금 시각', inputSchema: { type: 'object', properties: {} } }] : [{ name: 'echo', description: '받은 글을 돌려준다', inputSchema: { type: 'object', properties: { text: { type: 'string' } } } }, { name: '글 읽기!', description: '한글 이름의 도구' }] };
  else if (j.method === 'tools/call') {
    if (j.params.name === 'echo') result = { content: [{ type: 'text', text: '메아리: ' + j.params.arguments.text }, { type: 'image', data: 'x' }, { type: 'text', text: '둘째 줄' }] };
    else if (j.params.name === 'time.now') result = { content: [], isError: true };
    else return send(res, 500, 'text/plain', 'boom');
  } else return json(res, 200, { jsonrpc: '2.0', id: j.id, error: { code: -32601, message: 'method not found' } });
  const msg = { jsonrpc: '2.0', id: j.id, result };
  if (state.mcpMode === 'sse' || second) {
    res.writeHead(200, { 'Content-Type': 'text/event-stream' });
    res.write('event: message\ndata: ' + JSON.stringify({ jsonrpc: '2.0', method: 'notifications/progress', params: {} }) + '\n\n');
    res.write('event: message\ndata: ' + JSON.stringify(msg) + '\n\n');
    return res.end();
  }
  json(res, 200, msg);
}

// ---------- 8823: Confluence ----------
const CTX = '/wiki';
function confPage(id) { return state.confPages[id]; }
function seedConf() {
  state.confPages = {
    100: { id: '100', title: '문답 빌더 페이지', space: 'DOC', parent: null, version: 1, body: '' },
    101: { id: '101', title: '회의록', space: 'DOC', parent: '100', version: 3, body: '<h1>회의 결과</h1><ul><li>예약은 전화로 받는다</li><li>빵은 아침에 굽는다</li></ul><h2>다음 회의</h2><ul><li>다음 달 첫 주</li></ul><p>그 밖의 글</p>' },
    102: { id: '102', title: '손으로 감싼 트리', space: 'DOC', parent: '100', version: 1, body: '<ac:structured-macro ac:name="numbered-headings-x"><ac:parameter ac:name="number-format">decimal</ac:parameter><ac:rich-text-body><ac:structured-macro ac:name="md" ac:schema-version="1"><ac:plain-text-body><![CDATA[# 손 트리\n- 손으로 만든 [정의 문장](#없는)\n\n## 아래 정의\n- 둘째 정의 문장\n]]></ac:plain-text-body></ac:structured-macro></ac:rich-text-body></ac:structured-macro>' },
    150: { id: '150', title: '다른 공간의 글', space: 'DOC', parent: null, version: 1, body: '<p>검색에 걸리는 빵집 글</p><ac:structured-macro ac:name="markdown"><ac:plain-text-body><![CDATA[# 마크다운 <제목>\n- 항목 > 하나]]></ac:plain-text-body></ac:structured-macro>' }
  };
  state.confAtt = {}; state.nextId = 200; state.conf = []; state.confFail = 0;
}
seedConf();
function pageJson(p, expand) {
  const o = { id: p.id, type: 'page', title: p.title, version: { number: p.version }, _links: {} };
  if (/body\.storage/.test(expand || '')) o.body = { storage: { value: p.body, representation: 'storage' } };
  if (/space/.test(expand || '')) o.space = { key: p.space };
  return o;
}
async function conf(req, res) {
  const u = new URL(req.url, 'http://x');
  const p = u.pathname;
  if (p === '/_log') return json(res, 200, state.conf);
  if (p === '/_reset') { seedConf(); return json(res, 200, {}); }
  if (p === '/_fail') { state.confFail = +u.searchParams.get('status') || 0; return json(res, 200, {}); }
  if (p === '/_pages') return json(res, 200, { pages: state.confPages, att: state.confAtt });
  if (!p.startsWith(CTX)) return send(res, 404, 'text/plain', 'not found');
  const rel = p.slice(CTX.length);
  // 매크로가 놓인 페이지
  if (rel === '/pages/viewpage.action' || rel === '/display/DOC/Builder') {
    const how = u.searchParams.get('how') || 'ajs';
    const loader = u.searchParams.get('noscript') ? '<div id="qb">Q00 QnA Builder: script did not run.</div>' : fs.readFileSync(path.join(DIST, 'qna-builder-confluence', 'confluence_macro.html'), 'utf8');
    const head = how === 'meta' ? '<meta name="ajs-page-id" content="100"><meta name="ajs-context-path" content="/wiki"><meta name="ajs-space-key" content="DOC">'
      : how === 'ajs' ? '<script>window.AJS={params:{pageId:"100"},contextPath:function(){return "/wiki";}};</script>' : '<meta name="ajs-context-path" content="/wiki">';
    return send(res, 200, 'text/html; charset=utf-8', '<!DOCTYPE html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>문답 빌더 페이지 - Confluence</title>' + head +
      '<style>body{margin:0;font-family:Arial;background:#fff;color:#172b4d}#header{background:#0747a6;color:#fff;padding:12px 20px}#main{padding:20px 40px}.wiki-content p{margin:10px 0}.wiki-content button{background:#eee;border:3px solid red;padding:20px;font-size:30px}.wiki-content input,.wiki-content textarea{border:3px solid red;height:60px}.wiki-content h1{color:red}.wiki-content ul{list-style:square;margin:20px}.wiki-content div{line-height:3}</style></head>' +
      '<body><div id="header">Confluence <input id="quick-search" placeholder="검색"></div><div id="main"><h1 id="title-text">문답 빌더 페이지</h1><div class="wiki-content"><p>이 페이지에 HTML Macro가 있습니다.</p>' + loader + '<p id="after">매크로 아래의 글</p></div></div></body></html>');
  }
  if (rel === '/download/attachments/100/qna_builder.js') {
    if (u.searchParams.get('x')) return send(res, 404, 'text/plain', 'no');
    if (state.bodyMissing) return send(res, 404, 'text/plain', 'no attachment');
    if (state.bodyBroken) return send(res, 200, 'text/javascript', 'throw new Error("broken body");');
    state.conf.push({ m: 'GET', p: rel, cache: req.headers['cache-control'] || '', cookie: req.headers.cookie || '' });
    return send(res, 200, 'text/javascript; charset=utf-8', fs.readFileSync(path.join(DIST, 'qna-builder-confluence', 'qna_builder.js')));
  }
  let m;
  if ((m = /^\/download\/attachments\/(\d+)\/qna_builder_work\.json$/.exec(rel))) {
    const a = state.confAtt[m[1]];
    return a ? send(res, 200, 'application/json', a.data) : send(res, 404, 'text/plain', 'no');
  }
  if (!rel.startsWith('/rest/api/content')) return send(res, 404, 'text/plain', 'not found');
  const raw = await body(req);
  state.conf.push({ m: req.method, p: rel + u.search, token: req.headers['x-atlassian-token'] || '', type: req.headers['content-type'] || '', body: raw.length < 20000 ? raw.toString('utf8') : '(긴 글)' });
  if (state.confFail && req.method !== 'GET') return json(res, state.confFail, { message: 'fail' });
  const api = rel.slice('/rest/api/content'.length);
  const expand = u.searchParams.get('expand') || '';
  if (api === '/search') {
    const q = /text ~ "([^"]*)"/.exec(u.searchParams.get('cql') || '');
    const rs = Object.values(state.confPages).filter((x) => q && (x.body + x.title).includes(q[1].trim()));
    return json(res, 200, { results: rs.map((x) => pageJson(x)) });
  }
  if (api === '' && req.method === 'GET') {
    const t = u.searchParams.get('title');
    const rs = Object.values(state.confPages).filter((x) => x.title === t);
    return json(res, 200, { results: rs.map((x) => pageJson(x, expand)) });
  }
  if (api === '' && req.method === 'POST') {
    const j = JSON.parse(raw.toString('utf8'));
    if (Object.values(state.confPages).some((x) => x.title === j.title)) return json(res, 400, { message: 'A page with this title already exists' });
    const id = String(state.nextId++);
    state.confPages[id] = { id, title: j.title, space: j.space && j.space.key, parent: j.ancestors[0].id, version: 1, body: j.body.storage.value };
    return json(res, 200, pageJson(state.confPages[id]));
  }
  if ((m = /^\/(\d+)$/.exec(api))) {
    const pg = confPage(m[1]);
    if (!pg) return json(res, 404, { message: 'no page' });
    if (req.method === 'GET') return json(res, 200, pageJson(pg, expand));
    if (req.method === 'PUT') {
      const j = JSON.parse(raw.toString('utf8'));
      if (j.version.number !== pg.version + 1) return json(res, 409, { message: 'version conflict' });
      pg.version = j.version.number; pg.body = j.body.storage.value; pg.title = j.title;
      return json(res, 200, pageJson(pg));
    }
  }
  if ((m = /^\/(\d+)\/child\/page$/.exec(api))) {
    if (!confPage(m[1])) return json(res, 404, { message: 'no page' });
    return json(res, 200, { results: Object.values(state.confPages).filter((x) => x.parent === m[1]).map((x) => pageJson(x)) });
  }
  if ((m = /^\/(\d+)\/child\/attachment(?:\/(\w+)\/data)?$/.exec(api))) {
    const id = m[1];
    if (req.method === 'GET') {
      const a = state.confAtt[id];
      return json(res, 200, { results: a ? [{ id: a.id, title: 'qna_builder_work.json', version: { number: a.version }, _links: { download: '/download/attachments/' + id + '/qna_builder_work.json' } }] : [] });
    }
    const text = raw.toString('utf8');
    const file = /name="file"; filename="([^"]+)"[\s\S]*?\r\n\r\n([\s\S]*?)\r\n--/.exec(text);
    const minor = /name="minorEdit"\r\n\r\n(\w+)/.exec(text);
    if (!file) return json(res, 400, { message: 'no file' });
    const old = state.confAtt[id];
    if (old && !m[2]) return json(res, 400, { message: 'same file name exists' });
    state.confAtt[id] = { id: old ? old.id : 'att' + id, version: old ? old.version + 1 : 1, data: file[2], name: file[1], minor: minor && minor[1] };
    return json(res, 200, { results: [{ id: state.confAtt[id].id }] });
  }
  json(res, 404, { message: 'no api' });
}

// ---------- 8824: 브라우저에서 오는 요청을 허락하지 않는 서버 ----------
function closed(req, res) { send(res, 200, 'text/plain', 'CORS 머리글이 없는 답'); }

function start() {
  const servers = [[P.web, web], [P.llm, llm], [P.mcp, mcp], [P.conf, conf], [P.closed, closed]].map(([port, fn]) => {
    const s = http.createServer((req, res) => { Promise.resolve(fn(req, res)).catch((e) => { try { send(res, 500, 'text/plain', String(e && e.stack || e)); } catch (e2) {} }); });
    s.listen(port, '127.0.0.1');
    return s;
  });
  return { state, close: () => servers.forEach((s) => { s.close(); s.closeAllConnections && s.closeAllConnections(); }) };
}
module.exports = { start, P, state, seedConf, call };
if (require.main === module) { start(); console.log('흉내 서버를 띄웠습니다: ' + JSON.stringify(P) + ' (pid ' + process.pid + ')'); }
