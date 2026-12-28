// 문답 빌더 HTML의 빌드 산출물을 실제 브라우저(Chromium)로 열어 정의 트리대로 움직이는지 확인한다.
//   python3 html/build.py && node html/test/run.js [확인 이름의 한 부분 ...]
// 화면 그림은 QB_SHOTS 폴더(없으면 운영체제의 임시 폴더 아래 qb-shots)에 남긴다.
const fs = require('fs');
const os = require('os');
const path = require('path');
const { chromium } = require('playwright');
const srv = require('./servers.js');

const SHOTS = process.env.QB_SHOTS || path.join(os.tmpdir(), 'qb-shots');
fs.mkdirSync(SHOTS, { recursive: true });
const PAGE = 'http://localhost:' + srv.P.web + '/qna-builder-web-page.html';
const CONF = 'http://localhost:' + srv.P.conf + '/wiki/pages/viewpage.action?pageId=100';
const LLM = 'http://localhost:' + srv.P.llm + '/v1';
const MCP = 'http://localhost:' + srv.P.mcp + '/mcp';

let pass = 0, failed = [];
function ok(name, cond, detail) {
  if (cond) { pass++; return; }
  failed.push(name);
  console.log('  실패: ' + name + (detail !== undefined ? '\n        ' + String(typeof detail === 'string' ? detail : JSON.stringify(detail)).slice(0, 600) : ''));
}
function eq(name, got, want) { ok(name, JSON.stringify(got) === JSON.stringify(want), '받은 값 ' + JSON.stringify(got) + ' / 바란 값 ' + JSON.stringify(want)); }
function has(name, text, part) { ok(name, typeof text === 'string' && text.includes(part), '받은 글 ' + JSON.stringify(text) + ' / 들어 있어야 할 글 ' + JSON.stringify(part)); }

// 마지막 구역을 본다 (프롬프트에도 구역 줄의 보기가 있다)
function section(input, name) {
  const mark = '===' + name + '===\n', at = input.lastIndexOf(mark);
  if (at < 0) return null;
  const rest = input.slice(at + mark.length), end = rest.search(/\n===[^=\n]+===\n/);
  return (end < 0 ? rest : rest.slice(0, end)).trim();
}
const T = {
  ok, eq, has, section, srv, PAGE, CONF, LLM, MCP,
  lastReq() { return srv.state.llm[srv.state.llm.length - 1]; },
  lastInput() { const r = T.lastReq(); return r ? String(r.body.messages[0].content) : ''; },
  said() { return section(T.lastInput(), '사용자의 말'); },
  // 사용자의 말이 said인 LLM 요청들 (보내기 한 번에 여러 번 묻는다)
  reqs(said) { return srv.state.llm.filter((r) => section(String(r.body.messages[0].content), '사용자의 말') === said); },
  // 마지막 LLM 요청에 든 도구의 결과들 (role이 tool인 글의 content)
  results() { const r = T.lastReq(); return r ? r.body.messages.filter((m) => m.role === 'tool').map((m) => m.content) : []; },
  toolNames(r) { r = r || T.lastReq(); return r && r.body.tools ? r.body.tools.map((t) => t.function.name) : []; },
  tool(name, r) { r = r || T.lastReq(); return ((r && r.body.tools) || []).map((t) => t.function).find((f) => f.name === name); },
  async idle(p) { await p.waitForFunction(() => { const b = document.querySelector('#qb .qb-send'); return b && b.textContent === '보내기'; }, null, { timeout: 15000 }); await p.waitForTimeout(30); },
  async say(p, text) { await p.fill('#qb .qb-say', text); await p.press('#qb .qb-say', 'Enter'); await T.idle(p); },
  async texts(p, sel) { return p.$$eval(sel, (a) => a.map((e) => e.textContent)); },
  async text(p, sel) { const e = await p.$(sel); return e ? e.textContent() : null; },
  async count(p, sel) { return (await p.$$(sel)).length; },
  async notes(p) { return T.texts(p, '#qb .qb-note'); },
  async errs(p) { return T.texts(p, '#qb .qb-err'); },
  async work(p, key) { return p.evaluate((k) => JSON.parse(localStorage.getItem(k || 'qna-builder-v1') || 'null'), key); },
  // 헤드리스 Chromium은 한글 파일 이름을 download로 알려 주므로 a 요소의 download 값을 본다
  async dlName(p) { return p.evaluate(() => window.__dl[window.__dl.length - 1]); },
  async warn(p) { return p.$eval('#qb', (e) => { const d = document.createElement('i'); d.style.color = 'var(--warn)'; e.appendChild(d); const c = getComputedStyle(d).color; d.remove(); return c; }); },
  async shot(p, name) { await p.screenshot({ path: path.join(SHOTS, name + '.png') }); },
  async cmd(p, name) {
    await p.keyboard.press('Control+Shift+P');
    await p.fill('#qb .qb-cmdin', name);
    await p.keyboard.press('Enter');
    await p.waitForTimeout(60);
  },
  // 정의 이름을 고른다 (이미 골랐으면 그대로 둔다)
  async pick(p, i) { const sel = '#qb [data-k=name-' + i + ']'; if (await p.getAttribute(sel, 'aria-pressed') !== 'true') await p.click(sel); },
  btn(label) { return '#qb button:text-is("' + label + '")'; },
  // LLM 주소를 적어 둔 새 화면
  async open(browser, opt) {
    opt = opt || {};
    const ctx = await browser.newContext({ viewport: opt.viewport || { width: 1300, height: 820 }, hasTouch: !!opt.touch, isMobile: !!opt.touch, acceptDownloads: true, permissions: opt.noClip ? [] : ['clipboard-read', 'clipboard-write'] });
    await ctx.addInitScript(() => { window.__dl = []; const c = HTMLAnchorElement.prototype.click; HTMLAnchorElement.prototype.click = function () { if (this.hasAttribute('download')) window.__dl.push(this.getAttribute('download')); return c.call(this); }; });
    if (opt.init) await ctx.addInitScript(opt.init);
    if (!opt.noLlm) await ctx.addInitScript((cfg) => { if (!localStorage.getItem('qna-builder-llm')) localStorage.setItem('qna-builder-llm', JSON.stringify(cfg)); }, Object.assign({ url: LLM, model: 'm1', stream: true }, opt.cfg || {}));
    if (opt.work) await ctx.addInitScript((w) => { if (!localStorage.getItem(w.key)) localStorage.setItem(w.key, JSON.stringify(w.value)); }, { key: opt.workKey || 'qna-builder-v1', value: opt.work });
    if (opt.edit) await ctx.addInitScript(() => { if (!localStorage.getItem('qna-builder-view')) localStorage.setItem('qna-builder-view', 'edit'); });
    const p = await ctx.newPage();
    p.problems = [];
    p.on('pageerror', (e) => p.problems.push('pageerror: ' + e.message));
    await p.goto(opt.url || PAGE);
    await p.waitForSelector('#qb .qb-say');
    return p;
  },
  async done(p, name) { ok(name + ': 화면에서 난 오류 없음', p.problems.length === 0, p.problems.join(' | ')); await p.context().close(); }
};
// 확인에 쓰는 작은 정의 트리
T.TREE = { kind: 'qna-builder', turns: [{ who: 'user', text: '빵집 예약을 정리하고 싶어' }, { who: 'builder', text: '**빵집 예약**을 세웠습니다.' }],
  defs: [[1, '빵집 예약', ['- 손님이 [예약 주문](#예약-주문)을 미리 넣는 일', '- 점원이 예약 접수로 주문을 확인', '- 손님이 없는 정의로 가는 [죽은 말](#없는-정의)을 확인']],
    [2, '예약 주문', ['- 손님이 받을 날과 빵을 적은 주문', '- 빵집 예약의 시작']], [2, '예약 접수', ['- 점원이 예약 주문을 확인하는 일']]],
  mats: [], cands: [], outs: [] };

(async () => {
  const filters = process.argv.slice(2);
  const servers = srv.start();
  const browser = await chromium.launch();
  const cases = Object.assign({}, require('./cases_page.js'), require('./cases_llm.js'), require('./cases_again.js'), require('./cases_save.js'), require('./cases_conf.js'), require('./cases_ux.js'), require('./cases_multi.js'), require('./cases_project.js'));
  let code = 0;
  try {
    for (const name of Object.keys(cases)) {
      if (filters.length && !filters.some((f) => name.includes(f))) continue;
      const before = failed.length, t0 = Date.now();
      srv.state.llm.length = 0; srv.state.script.length = 0; srv.state.mcp.length = 0; srv.state.llmFail = 0; srv.state.llmNoTools = false; srv.state.mcpMode = 'json'; srv.seedConf(); srv.state.bodyMissing = srv.state.bodyBroken = false;
      try { await cases[name](browser, T); }
      catch (e) { ok(name + ': 끝까지 돌기', false, String(e && e.stack || e).split('\n').slice(0, 6).join(' / ')); }
      console.log((failed.length === before ? '통과 ' : '실패 ') + name + ' (' + (Date.now() - t0) + 'ms)');
    }
  } finally {
    await browser.close(); servers.close();
  }
  console.log('\n확인 ' + (pass + failed.length) + '개 가운데 통과 ' + pass + '개, 실패 ' + failed.length + '개');
  if (failed.length) { failed.forEach((f) => console.log(' - ' + f)); code = 1; }
  console.log('화면 그림: ' + SHOTS);
  process.exit(code);
})();
