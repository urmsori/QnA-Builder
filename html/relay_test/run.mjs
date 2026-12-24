// 중계 프로그램(html/relay) 확인.
// 돌리는 법:  node html/relay_test/run.mjs
//   PWSH            PowerShell 실행 파일 (처음 값 pwsh)
//   RELAY_TEST_DIR  중계 프로그램을 복사해 돌릴 폴더 (처음 값은 임시 폴더)
// 쓰는 포트: 8765 (중계 프로그램), 8830 (흉내 MCP), 8831 (흉내 LLM), 8838 (port 설정 확인), 8839 (아무도 없는 자리)
import http from 'node:http';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawn, spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const relayDir = path.join(here, '..', 'relay');
const pwsh = process.env.PWSH || 'pwsh';
const workRoot = process.env.RELAY_TEST_DIR || fs.mkdtempSync(path.join(os.tmpdir(), 'relay_test_'));
fs.mkdirSync(workRoot, { recursive: true });

let failed = 0;
let passed = 0;
function check(name, ok, detail) {
  if (ok) { passed++; console.log('PASS  ' + name); }
  else { failed++; console.log('FAIL  ' + name + (detail === undefined ? '' : '\n      ' + String(detail))); }
}
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const BOM = Buffer.from([0xef, 0xbb, 0xbf]);
const TIME = '\\d\\d:\\d\\d:\\d\\d';

// ------------------------------------------------------------ 흉내 서버
const seen = [];          // 흉내 서버가 받은 요청
let active = 0;
let maxActive = 0;
function readBody(req) {
  return new Promise((resolve) => {
    const parts = [];
    req.on('data', (d) => parts.push(d));
    req.on('end', () => resolve(Buffer.concat(parts)));
  });
}
function sse(res, lines, gap) {
  res.writeHead(200, { 'Content-Type': 'text/event-stream' });
  let i = 0;
  const step = () => {
    if (i >= lines.length) { res.end(); return; }
    res.write(lines[i++]);
    setTimeout(step, gap);
  };
  step();
}
// CORS 헤더를 주지 않는 MCP
const mcp = http.createServer(async (req, res) => {
  const body = await readBody(req);
  seen.push({ server: 'mcp', method: req.method, url: req.url, headers: req.headers, raw: req.rawHeaders, body });
  const u = req.url.split('?')[0];
  if (u === '/mcp/redir') { res.writeHead(302, { Location: 'http://127.0.0.1:8830/mcp/landed', 'Content-Type': 'text/plain' }); res.end('go'); return; }
  if (u === '/mcp/fail') { res.writeHead(500, { 'Content-Type': 'text/plain' }); res.end('upstream broke'); return; }
  if (u === '/mcp/empty') { res.writeHead(204); res.end(); return; }
  if (u === '/mcp/sse') { sse(res, ['data: {"n":1}\n\n', 'data: {"n":2}\n\n', 'data: {"n":3}\n\n', 'data: {"n":4}\n\n'], 300); return; }
  if (u === '/mcp/slow') {
    active++; maxActive = Math.max(maxActive, active);
    await sleep(400);
    active--;
    res.writeHead(200, { 'Content-Type': 'text/plain' }); res.end('slow'); return;
  }
  res.writeHead(200, {
    'Content-Type': 'application/json',
    'Mcp-Session-Id': 'sess-1',
    'X-Up': '1',
    'Set-Cookie': 'a=b',
  });
  res.end(JSON.stringify({ jsonrpc: '2.0', id: 1, result: { ok: true, method: req.method } }));
});
// CORS 헤더를 주지 않는 LLM
const llm = http.createServer(async (req, res) => {
  const body = await readBody(req);
  seen.push({ server: 'llm', method: req.method, url: req.url, headers: req.headers, raw: req.rawHeaders, body });
  let asked = {};
  try { asked = JSON.parse(body.toString('utf8')); } catch { }
  if (asked.stream) {
    sse(res, ['data: {"choices":[{"delta":{"content":"가"}}]}\n\n', 'data: {"choices":[{"delta":{"content":"나"}}]}\n\n', 'data: [DONE]\n\n'], 300);
    return;
  }
  res.writeHead(200, { 'Content-Type': 'application/json' });
  res.end(JSON.stringify({ choices: [{ message: { content: '답' } }] }));
});
const listen = (server, port) => new Promise((resolve, reject) => { server.on('error', reject); server.listen(port, '127.0.0.1', resolve); });

// ------------------------------------------------------------ 요청 보내기
function send(port, method, urlPath, headers, body) {
  return new Promise((resolve, reject) => {
    const started = Date.now();
    const req = http.request({ host: 'localhost', port, method, path: urlPath, headers: headers || {}, agent: false }, (res) => {
      const chunks = [];
      res.on('data', (d) => chunks.push({ at: Date.now() - started, text: d.toString('utf8') }));
      res.on('end', () => resolve({ status: res.statusCode, headers: res.headers, text: chunks.map((c) => c.text).join(''), chunks }));
      res.on('error', reject);
    });
    req.on('error', reject);
    if (body !== undefined) req.write(body);
    req.end();
  });
}

// ------------------------------------------------------------ 중계 프로그램 켜기
const children = [];
function prepare(name, mcpText, configText) {
  const dir = path.join(workRoot, name);
  fs.rmSync(dir, { recursive: true, force: true });
  fs.mkdirSync(dir, { recursive: true });
  for (const f of fs.readdirSync(relayDir)) fs.copyFileSync(path.join(relayDir, f), path.join(dir, f));
  if (mcpText === null) fs.rmSync(path.join(dir, 'mcp.json'));
  else if (mcpText !== undefined) fs.writeFileSync(path.join(dir, 'mcp.json'), mcpText);
  if (configText !== undefined) fs.writeFileSync(path.join(dir, 'mcp_relay.json'), configText);
  return dir;
}
function start(dir, args) {
  const env = { ...process.env, NO_PROXY: 'localhost,127.0.0.1', POWERSHELL_TELEMETRY_OPTOUT: '1', no_proxy: 'localhost,127.0.0.1' };
  const child = spawn(pwsh, ['-NoProfile', '-File', path.join(dir, 'mcp_relay.ps1'), ...(args || [])], { env, cwd: dir, stdio: ['pipe', 'pipe', 'pipe'] });
  const relay = { child, out: '', exit: null };
  child.stdout.on('data', (d) => { relay.out += d.toString('utf8'); });
  child.stderr.on('data', (d) => { relay.out += d.toString('utf8'); });
  relay.done = new Promise((resolve) => child.on('exit', (code) => { relay.exit = code; resolve(code); }));
  children.push(child);
  relay.wait = async (re, from, ms) => {
    const end = Date.now() + (ms || 20000);
    while (Date.now() < end) {
      if (re.test(relay.out.slice(from || 0))) return true;
      if (relay.exit !== null) break;
      await sleep(30);
    }
    return re.test(relay.out.slice(from || 0));
  };
  relay.stop = async () => { if (relay.exit === null) { process.kill(child.pid); await relay.done; } };
  return relay;
}
const lines = (text) => text.split(/\r?\n/);

// ------------------------------------------------------------ 확인
async function staticFiles() {
  const names = fs.readdirSync(relayDir).sort();
  check('배포하는 파일은 mcp_relay.cmd, mcp_relay.ps1, mcp.json, 사용법.txt', JSON.stringify(names) === JSON.stringify(['mcp.json', 'mcp_relay.cmd', 'mcp_relay.ps1', '사용법.txt'].sort()), names);
  const ps1 = fs.readFileSync(path.join(relayDir, 'mcp_relay.ps1'));
  const txt = fs.readFileSync(path.join(relayDir, '사용법.txt'));
  check('mcp_relay.ps1은 BOM이 붙은 UTF-8', ps1.subarray(0, 3).equals(BOM) && !ps1.toString('utf8').includes('\ufffd'));
  check('사용법.txt는 BOM이 붙은 UTF-8', txt.subarray(0, 3).equals(BOM) && !txt.toString('utf8').includes('\ufffd'));
  const cmd = fs.readFileSync(path.join(relayDir, 'mcp_relay.cmd'), 'utf8');
  check('mcp_relay.cmd가 같은 폴더의 mcp_relay.ps1을 정한 명령으로 실행하고 인자를 그대로 전달', cmd.includes('powershell -NoProfile -ExecutionPolicy Bypass -File "%~dp0mcp_relay.ps1" %*'), cmd);
  check('mcp_relay.cmd가 끝난 뒤 pause', /\r?\npause\r?\n?$/.test(cmd), cmd);
  const sample = JSON.parse(fs.readFileSync(path.join(relayDir, 'mcp.json'), 'utf8'));
  check('보기 mcp.json의 내용', JSON.stringify(sample) === JSON.stringify({ servers: { mcp: { type: 'http', url: 'https://mcp.example/mcp', headers: { Authorization: 'Bearer 토큰' } } } }), JSON.stringify(sample));

  const parse = spawnSync(pwsh, ['-NoProfile', '-Command',
    '$e=$null;$t=$null;[void][System.Management.Automation.Language.Parser]::ParseFile($env:RELAY_PS1,[ref]$t,[ref]$e);"errors=$($e.Count)";$e | ForEach-Object { $_.ToString() }'],
    { env: { ...process.env, RELAY_PS1: path.join(relayDir, 'mcp_relay.ps1') }, encoding: 'utf8' });
  check('mcp_relay.ps1에 문법 오류 없음 (PowerShell 파서)', /errors=0/.test(parse.stdout), parse.stdout + parse.stderr);
  const code = ps1.toString('utf8');
  check('PowerShell 7에만 있는 문법을 쓰지 않음 (??, ?., 삼항, &&, ||, -AsHashtable)', !/\?\?|\?\.|&&|\|\||-AsHashtable|\s\?\s[^{]*\s:\s/.test(code));
  check('Windows에 들어 있는 PowerShell만 사용 (바깥 프로그램과 모듈을 부르지 않음)', !/Import-Module|Install-Module|Start-Process|curl|node|python/i.test(code));
  check('https 주소에 TLS 1.2로 연결하도록 설정', /SecurityProtocolType\]::Tls12/.test(code));
  check('대상의 답을 10분까지 대기하도록 설정', /FromMinutes\(10\)/.test(code));
  check('관리자 권한이 필요 없는 localhost 주소에서만 수신하도록 설정', /Prefixes\.Add\('http:\/\/localhost:' \+ \$port \+ '\/'\)/.test(code));

  const use = txt.toString('utf8');
  const need = [
    ['첫째 mcp.json을 폴더에 넣어 보기 파일을 덮어씀', /1\..*mcp\.json.*폴더.*보기 파일.*덮어/],
    ['둘째 mcp_relay.cmd를 두 번 눌러 켜고 검은 창이 떠 있는 동안 동작', /2\..*mcp_relay\.cmd.*두 번 눌러.*검은 창이 떠 있는 동안/],
    ['셋째 폴더에 mcp_page.json을 제작', /3\..*폴더.*mcp_page\.json/],
    ['넷째 MCP 설정에서 mcp.json 파일 열기를 눌러 mcp_page.json을 선택', /4\..*MCP 설정.*mcp\.json 파일 열기.*mcp_page\.json/],
    ['다섯째 처음 요청을 보낸 뒤 검은 창의 물음에 y를 적고 Enter', /5\..*처음 요청.*검은 창의 물음.*y.*Enter/],
    ['토큰은 mcp.json에만 있고 mcp_page.json에는 없다는 안내', /토큰은 mcp\.json에만 있고 mcp_page\.json에는 없/],
    ['${input:...}이 남아 있으면 토큰으로 바꿔 적으라는 안내', /mcp\.json의 헤더에 \$\{input:\.\.\.\}이 남아 있으면.*토큰으로 바꿔/],
    ['mcp.json을 고치면 검은 창을 닫고 다시 켜라는 안내', /mcp\.json을 고치면 검은 창을 닫고 다시 켜/],
    ['허락한 페이지의 주소는 mcp_relay.json에 남고 지우면 다시 묻는다는 안내', /허락한 페이지의 주소는 mcp_relay\.json에 남.*지우면 다시 묻/],
    ['LLM 중계 안내', /mcp_relay\.json에 \{"targets": \{"llm": "http:\/\/llm\.example\/v1"\}\}/],
    ['LLM 설정의 주소 안내', /LLM 설정의 주소에 http:\/\/localhost:8765\/llm/],
  ];
  for (const [name, re] of need) check('사용법.txt: ' + name, re.test(use));
}

async function noTargets() {
  const dir = prepare('none', null);
  const relay = start(dir);
  const code = await relay.done;
  const mcpPath = path.join(dir, 'mcp.json');
  check('전할 주소가 하나도 없으면 글을 적고 종료 번호 1', code === 1 && lines(relay.out).includes('전할 주소가 없습니다. mcp.json을 이 파일 옆에 두어 주세요: ' + mcpPath), relay.out);

  const dir2 = prepare('none2', '{"servers": {"cmdonly": {"command": "npx"}}}');
  const relay2 = start(dir2);
  const code2 = await relay2.done;
  check('주소가 없는 항목뿐이면 넘어간다고 적고 종료 번호 1', code2 === 1 && lines(relay2.out).includes("'cmdonly'은 주소(url)가 없어 넘어갑니다."), relay2.out);
}

async function otherShapes() {
  // mcpServers, 맨 위의 객체, port, -Mcp / -Config 인자
  const dir = prepare('shape1', '{"mcpServers": {"a": {"url": "http://127.0.0.1:8830/mcp"}}}', '{"port": 8838}');
  const relay = start(dir);
  check('servers가 없으면 mcpServers를 사용 + port 설정대로 수신', await relay.wait(/http:\/\/localhost:8838\/a {2}-> {2}http:\/\/127\.0\.0\.1:8830\/mcp\n/), relay.out);
  await relay.wait(/mcp_page\.json/);
  const page = JSON.parse(fs.readFileSync(path.join(dir, 'mcp_page.json'), 'utf8'));
  check('mcp_page.json의 url에 port 반영', page.servers.a.url === 'http://localhost:8838/a', JSON.stringify(page));
  const r = await send(8838, 'POST', '/a', { 'Content-Type': 'application/json' }, '{}');
  check('port 8838에서 요청을 받아 전달', r.status === 200, r.status);
  await relay.stop();

  const dir2 = prepare('shape2', null);
  const other = path.join(dir2, 'sub');
  fs.mkdirSync(other);
  fs.writeFileSync(path.join(other, 'my.json'), '{"top": {"serverUrl": "http://127.0.0.1:8830/mcp/"}}');
  fs.writeFileSync(path.join(other, 'cfg.json'), '{"port": 8838, "origins": ["http://ok.example"]}');
  const relay2 = start(dir2, ['-Mcp', path.join(other, 'my.json'), '-Config', path.join(other, 'cfg.json')]);
  check('둘 다 없으면 맨 위의 객체를 이름의 목록으로 해석 + serverUrl + 끝의 / 제거', await relay2.wait(/http:\/\/localhost:8838\/top {2}-> {2}http:\/\/127\.0\.0\.1:8830\/mcp\n/), relay2.out);
  await relay2.wait(/mcp_page\.json/);
  check('-Mcp 인자: mcp_page.json을 그 mcp.json과 같은 폴더에 기록', fs.existsSync(path.join(other, 'mcp_page.json')) && !fs.existsSync(path.join(dir2, 'mcp_page.json')));
  const r2 = await send(8838, 'POST', '/top', { Origin: 'http://ok.example' }, '{}');
  check('-Config 인자: origins에 있는 페이지의 요청을 묻지 않고 수신', r2.status === 200 && r2.headers['access-control-allow-origin'] === 'http://ok.example' && !/허락할까요/.test(relay2.out), relay2.out);
  await relay2.stop();
}

async function main() {
  const mcpText = `{
  // VSCode에서 쓰던 파일
  "servers": {
    "mcp": {
      "type": "http",
      "url": "http://127.0.0.1:8830/mcp/", /* 끝의 / */
      "headers": { "Authorization": "Bearer SECRET-TOKEN", "X-Extra": "extra", },
    },
    "이름 둘": { "serverUrl": "http://127.0.0.1:8830/mcp", "headers": { "Authorization": "Bearer \${input:tok}", "X-Plain": "p" } },
    "cmdonly": { "command": "npx", "args": ["x"] },
  },
}
`;
  const configText = JSON.stringify({
    targets: {
      llm: 'http://127.0.0.1:8831/v1/',
      obj: { url: 'http://127.0.0.1:8830/mcp', headers: { 'X-Obj': 'o' } },
      dead: 'http://127.0.0.1:8839',
      bad: 'ht!tp://nope',
      nourl: { headers: {} },
    },
  });
  const dir = prepare('main', mcpText, configText);
  const relay = start(dir);
  const pagePath = path.join(dir, 'mcp_page.json');
  const cfgPath = path.join(dir, 'mcp_relay.json');
  const ready = await relay.wait(/mcp_page\.json\n/);
  check('중계 프로그램이 켜짐', ready, relay.out);
  const out0 = lines(relay.out);
  check('창: 켰습니다 글', out0.includes('문답 빌더 중계 프로그램을 켰습니다. 이 창을 닫으면 꺼집니다.'), relay.out);
  check('창: 주소가 없는 항목 (mcp.json)', out0.includes("'cmdonly'은 주소(url)가 없어 넘어갑니다."), relay.out);
  check('창: 주소가 없는 항목 (targets)', out0.includes("'nourl'은 주소(url)가 없어 넘어갑니다."), relay.out);
  for (const line of [
    'http://localhost:8765/mcp  ->  http://127.0.0.1:8830/mcp',
    'http://localhost:8765/이름 둘  ->  http://127.0.0.1:8830/mcp',
    'http://localhost:8765/llm  ->  http://127.0.0.1:8831/v1',
    'http://localhost:8765/obj  ->  http://127.0.0.1:8830/mcp',
  ]) check('창: ' + line, out0.includes(line), relay.out);
  check("창: 'mcp.json 파일 열기' 안내와 경로", out0.includes("웹 페이지의 설정에서 'mcp.json 파일 열기'를 눌러 이 파일을 열어 주세요: " + pagePath), relay.out);

  // 페이지용 MCP 파일
  const pageBytes = fs.readFileSync(pagePath);
  check('mcp_page.json은 BOM 없는 UTF-8', !pageBytes.subarray(0, 3).equals(BOM) && pageBytes.toString('utf8').includes('이름 둘'));
  const page = JSON.parse(pageBytes.toString('utf8'));
  check('mcp_page.json: mcp.json에서 읽은 MCP마다 같은 이름과 같은 차례, targets는 제외', JSON.stringify(Object.keys(page.servers)) === JSON.stringify(['mcp', '이름 둘']), JSON.stringify(page));
  check('mcp_page.json: type http, url http://localhost:포트/이름', page.servers.mcp.type === 'http' && page.servers.mcp.url === 'http://localhost:8765/mcp', JSON.stringify(page));
  check('mcp_page.json: url의 이름을 주소에 쓸 수 있는 글자로 변경', page.servers['이름 둘'].url === 'http://localhost:8765/' + encodeURIComponent('이름 둘'), page.servers['이름 둘'].url);
  check('mcp_page.json: 토큰을 넣지 않음', !pageBytes.toString('utf8').includes('SECRET-TOKEN') && page.servers.mcp.headers === undefined, pageBytes.toString('utf8'));
  check('mcp_page.json: ${가 남은 헤더만 그대로 기록', JSON.stringify(page.servers['이름 둘'].headers) === JSON.stringify({ Authorization: 'Bearer ${input:tok}' }), JSON.stringify(page));
  check('켜질 때에는 mcp_relay.json을 고쳐 쓰지 않음', fs.readFileSync(cfgPath, 'utf8') === configText);

  // Origin 없는 요청: 묻지 않고 수신, 헤더와 본문 전달
  let mark = relay.out.length;
  seen.length = 0;
  const bodyText = '{"jsonrpc":"2.0","id":1,"method":"initialize","params":{"한글":"값"}}';
  let r = await send(8765, 'POST', '/mcp/a/b?x=1&y=%ED%95%9C', {
    'Content-Type': 'application/json',
    Accept: 'application/json, text/event-stream',
    'MCP-Protocol-Version': '2025-03-26',
    'Mcp-Session-Id': 'page-sess',
    'X-Custom': 'c',
    Referer: 'http://page.example/x', 'Accept-Encoding': 'gzip', Cookie: 'k=v', 'Keep-Alive': 'timeout=5',
    TE: 'trailers', 'User-Agent': 'TestBrowser/1', Pragma: 'no-cache', 'Cache-Control': 'no-cache', DNT: '1', Priority: 'u=1',
    'Sec-Fetch-Mode': 'cors', 'Access-Control-Request-Private-Network': 'true', 'Proxy-Authorization': 'Basic zzz',
  }, bodyText);
  let got = seen[0];
  check('Origin 헤더가 없는 요청은 묻지 않고 수신', r.status === 200 && !/허락할까요/.test(relay.out.slice(mark)), relay.out.slice(mark));
  check('Origin이 없는 답에는 Access-Control-Allow-Origin 없음', r.headers['access-control-allow-origin'] === undefined);
  check('전할 주소 뒤에 나머지 마디와 물음표 뒤의 글을 연결', got && got.url === '/mcp/a/b?x=1&y=%ED%95%9C', got && got.url);
  check('요청의 본문을 그대로 전달', got && got.body.toString('utf8') === bodyText, got && got.body.toString('utf8'));
  const h = got ? got.headers : {};
  check('페이지의 헤더를 전달 (Content-Type, Accept, MCP-Protocol-Version, Mcp-Session-Id, X-Custom)',
    h['content-type'] === 'application/json' && h['accept'] === 'application/json, text/event-stream' && h['mcp-protocol-version'] === '2025-03-26' && h['mcp-session-id'] === 'page-sess' && h['x-custom'] === 'c', JSON.stringify(h));
  const dropped = ['origin', 'referer', 'accept-encoding', 'cookie', 'keep-alive', 'expect', 'te', 'upgrade', 'user-agent', 'pragma', 'cache-control', 'dnt', 'priority', 'sec-fetch-mode', 'access-control-request-private-network', 'proxy-authorization'];
  check('빼는 헤더를 전달하지 않음', dropped.every((k) => h[k] === undefined), JSON.stringify(h));
  check('host와 content-length는 대상에 맞게 새로 붙음', h['host'] === '127.0.0.1:8830' && h['content-length'] === String(Buffer.byteLength(bodyText)), JSON.stringify(h));
  check('전할 주소에 적힌 헤더를 연결 (페이지가 보내지 않았을 때)', h['authorization'] === 'Bearer SECRET-TOKEN' && h['x-extra'] === 'extra', JSON.stringify(h));
  check('대상의 상태 번호, Content-Type, Mcp-Session-Id를 반환', r.status === 200 && r.headers['content-type'] === 'application/json' && r.headers['mcp-session-id'] === 'sess-1', JSON.stringify(r.headers));
  check('대상의 그 밖의 헤더는 반환하지 않음', r.headers['x-up'] === undefined && r.headers['set-cookie'] === undefined, JSON.stringify(r.headers));
  check('대상의 본문을 반환', JSON.parse(r.text).result.ok === true, r.text);
  check('창: 시각 요청 방법 이름과 나머지 마디 -> 상태 번호', await relay.wait(new RegExp('^' + TIME + ' POST mcp/a/b -> 200$', 'm'), mark, 3000), relay.out.slice(mark));

  seen.length = 0;
  r = await send(8765, 'POST', '/mcp', { Authorization: 'Bearer PAGE', 'Content-Type': 'application/json' }, '{}');
  check('페이지가 보낸 헤더가 있으면 전할 주소의 헤더를 붙이지 않음', seen[0] && seen[0].headers['authorization'] === 'Bearer PAGE' && seen[0].headers['x-extra'] === 'extra', seen[0] && JSON.stringify(seen[0].headers));

  seen.length = 0;
  r = await send(8765, 'POST', '/obj', {}, '{}');
  check('targets의 객체 (url과 headers)', r.status === 200 && seen[0] && seen[0].url === '/mcp' && seen[0].headers['x-obj'] === 'o', seen[0] && JSON.stringify(seen[0].headers));

  seen.length = 0;
  r = await send(8765, 'POST', '/' + encodeURIComponent('이름 둘') + '/t', {}, '{}');
  check('mcp_page.json에 적은 주소(바꾼 이름)로 온 요청을 그 MCP에 전달', r.status === 200 && seen[0] && seen[0].url === '/mcp/t', r.status + ' ' + r.text);

  seen.length = 0;
  mark = relay.out.length;
  r = await send(8765, 'DELETE', '/mcp', { 'Mcp-Session-Id': 'sess-1' });
  check('DELETE 요청을 전달', r.status === 200 && seen[0] && seen[0].method === 'DELETE' && seen[0].headers['mcp-session-id'] === 'sess-1' && JSON.parse(r.text).result.method === 'DELETE', r.status + ' ' + r.text);
  check('창: DELETE 기록', await relay.wait(new RegExp('^' + TIME + ' DELETE mcp -> 200$', 'm'), mark, 3000), relay.out.slice(mark));

  // 다른 주소로 가라는 답, 오류 답
  seen.length = 0;
  r = await send(8765, 'POST', '/mcp/redir', {}, '{}');
  check('다른 주소로 가라는 답을 따라가지 않고 그대로 반환', r.status === 302 && r.text === 'go' && seen.length === 1 && seen[0].url === '/mcp/redir', r.status + ' ' + seen.map((s) => s.url));
  r = await send(8765, 'POST', '/mcp/fail', {}, '{}');
  check('오류를 뜻하는 상태 번호의 답을 그대로 반환', r.status === 500 && r.text === 'upstream broke' && r.headers['content-type'] === 'text/plain', r.status + ' ' + r.text);
  r = await send(8765, 'POST', '/mcp/empty', {}, '{}');
  check('본문이 없는 답(204)을 반환', r.status === 204 && r.text === '', r.status);

  // 받는 요청
  seen.length = 0;
  mark = relay.out.length;
  r = await send(8765, 'GET', '/mcp', { Accept: 'text/event-stream' });
  check('GET 요청을 405와 POST only로 거절', r.status === 405 && r.text === 'POST only', r.status + ' ' + r.text);
  r = await send(8765, 'PUT', '/mcp', {}, '{}');
  check('그 밖의 요청(PUT)을 405와 POST only로 거절', r.status === 405 && r.text === 'POST only' && seen.length === 0, r.status + ' ' + r.text);
  r = await send(8765, 'POST', '/nobody/x', {}, '{}');
  check('이름이 없으면 404와 no target: 이름', r.status === 404 && r.text === 'no target: nobody' && seen.length === 0, r.status + ' ' + r.text);
  check("창: 시각 없음  targets에 '이름'이 없습니다.", await relay.wait(new RegExp('^' + TIME + " 없음 {2}targets에 'nobody'이 없습니다\\.$", 'm'), mark, 3000), relay.out.slice(mark));
  r = await send(8765, 'OPTIONS', '/mcp', { 'Access-Control-Request-Method': 'POST', 'Access-Control-Request-Headers': 'content-type,mcp-protocol-version' });
  check('Origin 없는 OPTIONS에 204', r.status === 204, r.status);

  // 닿지 못함, 그 밖의 오류
  mark = relay.out.length;
  r = await send(8765, 'POST', '/dead/x', {}, '{}');
  check('대상에 닿지 못하면 502와 relay could not reach target: 이름', r.status === 502 && r.text === 'relay could not reach target: dead', r.status + ' ' + r.text);
  check('창: 시각 실패  이름 에 닿지 못했습니다. 까닭', await relay.wait(new RegExp('^' + TIME + ' 실패 {2}dead 에 닿지 못했습니다\\. \\S', 'm'), mark, 3000), relay.out.slice(mark));
  mark = relay.out.length;
  r = await send(8765, 'POST', '/bad', {}, '{}');
  check('그 밖의 오류에는 502', r.status === 502, r.status + ' ' + r.text);
  check('창: 오류  까닭', await relay.wait(/^오류 {2}\S/m, mark, 3000), relay.out.slice(mark));

  // 페이지 허락: 거절
  const origin = 'http://page.example:8080';
  mark = relay.out.length;
  seen.length = 0;
  let pending = send(8765, 'POST', '/mcp', { Origin: origin, 'Content-Type': 'application/json' }, '{}');
  const asked = await relay.wait(new RegExp(TIME + ' ' + origin.replace(/\./g, '\\.') + ' 에서 요청이 왔습니다\\. 이 페이지를 허락할까요\\? \\(y\\/n\\)$'), mark);
  check('처음 보는 페이지: 창에 허락할지 질문', asked, relay.out.slice(mark));
  relay.child.stdin.write('no\n');
  r = await pending;
  check('다른 답: 403과 origin not allowed: 페이지의 주소', r.status === 403 && r.text === 'origin not allowed: ' + origin && seen.length === 0, r.status + ' ' + r.text);
  check('거절한 페이지에 주는 답에는 Access-Control-Allow-Origin 없음', r.headers['access-control-allow-origin'] === undefined);
  check('창: 받지 않았습니다.', lines(relay.out.slice(mark)).some((l) => l.endsWith('받지 않았습니다.')), relay.out.slice(mark));
  check('거절한 뒤 mcp_relay.json을 쓰지 않음', fs.readFileSync(cfgPath, 'utf8') === configText);

  // 페이지 허락: OPTIONS에서 다시 묻고 허락
  mark = relay.out.length;
  pending = send(8765, 'OPTIONS', '/mcp', { Origin: origin, 'Access-Control-Request-Method': 'POST', 'Access-Control-Request-Headers': 'content-type,mcp-protocol-version,authorization', 'Access-Control-Request-Private-Network': 'true' });
  check('거절한 페이지가 다시 오면 다시 질문', await relay.wait(/허락할까요\? \(y\/n\)$/, mark), relay.out.slice(mark));
  relay.child.stdin.write('yes\n');
  r = await pending;
  check('y로 시작하는 답: 요청을 수신 (OPTIONS에 204)', r.status === 204, r.status);
  check('OPTIONS: Access-Control-Allow-Methods: POST, DELETE, OPTIONS', r.headers['access-control-allow-methods'] === 'POST, DELETE, OPTIONS', JSON.stringify(r.headers));
  check('OPTIONS: Access-Control-Allow-Headers에 브라우저가 물은 헤더를 그대로', r.headers['access-control-allow-headers'] === 'content-type,mcp-protocol-version,authorization', JSON.stringify(r.headers));
  check('OPTIONS: Access-Control-Allow-Private-Network: true, Access-Control-Max-Age: 600', r.headers['access-control-allow-private-network'] === 'true' && r.headers['access-control-max-age'] === '600', JSON.stringify(r.headers));
  check('허락한 페이지의 답: Access-Control-Allow-Origin, Vary: Origin, Access-Control-Expose-Headers: Mcp-Session-Id',
    r.headers['access-control-allow-origin'] === origin && r.headers['vary'] === 'Origin' && r.headers['access-control-expose-headers'] === 'Mcp-Session-Id', JSON.stringify(r.headers));
  check('창: 허락했습니다. 다음부터는 묻지 않습니다.', lines(relay.out.slice(mark)).some((l) => l.endsWith('허락했습니다. 다음부터는 묻지 않습니다.')), relay.out.slice(mark));
  const cfgBytes = fs.readFileSync(cfgPath);
  let cfg = JSON.parse(cfgBytes.toString('utf8'));
  check('허락한 뒤 mcp_relay.json에 port, origins, targets를 기록', JSON.stringify(Object.keys(cfg)) === JSON.stringify(['port', 'origins', 'targets']) && cfg.port === 8765 && JSON.stringify(cfg.origins) === JSON.stringify([origin]) && JSON.stringify(cfg.targets) === JSON.stringify(JSON.parse(configText).targets), cfgBytes.toString('utf8'));
  check('mcp_relay.json에 mcp.json의 토큰을 옮겨 적지 않음', !cfgBytes.toString('utf8').includes('SECRET-TOKEN'));

  // 허락한 페이지: 묻지 않음
  mark = relay.out.length;
  seen.length = 0;
  r = await send(8765, 'POST', '/mcp', { Origin: origin, 'Content-Type': 'application/json' }, '{}');
  check('허락한 페이지의 요청은 묻지 않고 전달', r.status === 200 && !/허락할까요/.test(relay.out.slice(mark)) && seen.length === 1, relay.out.slice(mark));
  check('전달한 답에도 CORS 헤더와 Mcp-Session-Id', r.headers['access-control-allow-origin'] === origin && r.headers['vary'] === 'Origin' && r.headers['access-control-expose-headers'] === 'Mcp-Session-Id' && r.headers['mcp-session-id'] === 'sess-1', JSON.stringify(r.headers));
  check('origin 헤더는 대상에 전달하지 않음', seen[0] && seen[0].headers['origin'] === undefined);
  r = await send(8765, 'GET', '/mcp', { Origin: origin });
  check('허락한 페이지의 거절 답(405)에도 Access-Control-Allow-Origin', r.status === 405 && r.headers['access-control-allow-origin'] === origin, JSON.stringify(r.headers));

  // LLM: CORS 헤더를 주지 않는 서버
  seen.length = 0;
  r = await send(8765, 'POST', '/llm/chat/completions', { Origin: origin, 'Content-Type': 'application/json', Authorization: 'Bearer KEY' }, JSON.stringify({ model: 'm', messages: [{ role: 'user', content: '안녕' }] }));
  check('LLM 요청을 /v1/chat/completions로 전달', r.status === 200 && seen[0] && seen[0].server === 'llm' && seen[0].url === '/v1/chat/completions' && seen[0].headers['authorization'] === 'Bearer KEY' && JSON.parse(r.text).choices[0].message.content === '답', r.status + ' ' + r.text);
  check('CORS 헤더를 주지 않는 LLM의 답에 중계 프로그램이 Access-Control-Allow-Origin을 기록', r.headers['access-control-allow-origin'] === origin);

  // 조금씩 오는 답
  r = await send(8765, 'POST', '/llm/chat/completions', { Origin: origin, 'Content-Type': 'application/json' }, JSON.stringify({ stream: true, messages: [] }));
  let spread = r.chunks.length ? r.chunks[r.chunks.length - 1].at - r.chunks[0].at : 0;
  check('LLM의 조금씩 오는 답(text/event-stream)을 받는 대로 조금씩 반환', r.status === 200 && /^text\/event-stream/.test(r.headers['content-type']) && r.chunks.length >= 3 && spread >= 400 && r.text.endsWith('data: [DONE]\n\n'), JSON.stringify(r.chunks));
  r = await send(8765, 'POST', '/mcp/sse', { Accept: 'application/json, text/event-stream', 'Content-Type': 'application/json' }, '{}');
  spread = r.chunks.length ? r.chunks[r.chunks.length - 1].at - r.chunks[0].at : 0;
  check('MCP의 조금씩 오는 답을 받는 대로 조금씩 반환', r.chunks.length >= 4 && spread >= 700 && r.chunks[0].at < 600 && r.text === 'data: {"n":1}\n\ndata: {"n":2}\n\ndata: {"n":3}\n\ndata: {"n":4}\n\n', JSON.stringify(r.chunks));

  // 한 번에 하나씩
  maxActive = 0;
  const many = await Promise.all([1, 2, 3].map(() => send(8765, 'POST', '/mcp/slow', {}, '{}')));
  check('요청을 한 번에 하나씩 처리', many.every((m) => m.status === 200) && maxActive === 1, 'maxActive=' + maxActive);

  // mcp_relay.json에서 페이지를 지우면 다시 질문
  cfg.origins = [];
  fs.writeFileSync(cfgPath, JSON.stringify(cfg));
  mark = relay.out.length;
  pending = send(8765, 'POST', '/mcp', { Origin: origin, 'Content-Type': 'application/json' }, '{}');
  check('mcp_relay.json에서 페이지를 지우면 다시 질문', await relay.wait(/허락할까요\? \(y\/n\)$/, mark), relay.out.slice(mark));
  relay.child.stdin.write('Y\n');
  r = await pending;
  check('대문자 Y로 시작하는 답도 허락', r.status === 200, r.status);
  cfg = JSON.parse(fs.readFileSync(cfgPath, 'utf8')); cfg.origins = []; fs.writeFileSync(cfgPath, JSON.stringify(cfg));
  mark = relay.out.length;
  pending = send(8765, 'POST', '/mcp', { Origin: origin, 'Content-Type': 'application/json' }, '{}');
  await relay.wait(/허락할까요\? \(y\/n\)$/, mark);
  relay.child.stdin.write('y\n');
  r = await pending;
  cfg = JSON.parse(fs.readFileSync(cfgPath, 'utf8'));
  check('y: 다시 허락하고 origins에 추가', r.status === 200 && JSON.stringify(cfg.origins) === JSON.stringify([origin]), JSON.stringify(cfg));

  await relay.stop();

  // 다시 켜면 허락한 페이지를 기억
  const again = start(dir);
  await again.wait(/mcp_page\.json\n/);
  r = await send(8765, 'POST', '/mcp', { Origin: origin, 'Content-Type': 'application/json' }, '{}');
  check('다시 켠 뒤에도 mcp_relay.json의 origins에 있는 페이지는 묻지 않음', r.status === 200 && !/허락할까요/.test(again.out), again.out);
  r = await send(8765, 'POST', '/llm/chat/completions', {}, '{}');
  check('다시 켠 뒤에도 mcp_relay.json의 targets를 사용', r.status === 200, r.status);
  await again.stop();
}

try {
  await listen(mcp, 8830);
  await listen(llm, 8831);
  await staticFiles();
  await noTargets();
  await otherShapes();
  await main();
} catch (e) {
  failed++;
  console.log('FAIL  확인하다 멈춤\n      ' + (e && e.stack ? e.stack : e));
} finally {
  for (const c of children) { if (c.exitCode === null && c.signalCode === null) { try { process.kill(c.pid); } catch { } } }
  mcp.close(); llm.close();
  mcp.closeAllConnections(); llm.closeAllConnections();
}
console.log('\n통과 ' + passed + ' / 실패 ' + failed);
process.exit(failed ? 1 : 0);
