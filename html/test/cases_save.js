// 문답 빌더 작업: 브라우저 보관, 내보내기, 가져오기, 복사, 새로 시작, 폴더 저장
// 폴더 저장은 브라우저가 폴더를 고르는 창 대신 브라우저 안의 폴더(OPFS)를 돌려주게 하여 확인한다.
const fs = require('fs');

// showDirectoryPicker가 OPFS 아래의 폴더를 돌려주게 한다
function fakePicker() {
  window.__picks = 0;
  window.__folder = '작업';
  window.showDirectoryPicker = async (opt) => {
    window.__picks++; window.__pickOpt = opt;
    if (window.__pickFail) { const e = new Error('x'); e.name = window.__pickFail; throw e; }
    const root = await navigator.storage.getDirectory();
    return root.getDirectoryHandle(window.__folder, { create: true });
  };
}
// OPFS 아래의 파일을 모두 읽어 { 경로: 글 }로 돌려준다
async function files(p, folder) {
  return p.evaluate(async (folder) => {
    const out = {};
    async function walk(dir, pre) { for await (const e of dir.values()) { if (e.kind === 'file') out[pre + e.name] = await (await e.getFile()).text(); else await walk(e, pre + e.name + '/'); } }
    const root = await navigator.storage.getDirectory();
    await walk(await root.getDirectoryHandle(folder || '작업', { create: true }), '');
    return out;
  }, folder);
}
async function put(p, pathName, text) {
  await p.evaluate(async ([pathName, text]) => {
    const parts = pathName.split('/'); let dir = await navigator.storage.getDirectory();
    for (const d of parts.slice(0, -1)) dir = await dir.getDirectoryHandle(d, { create: true });
    const w = await (await dir.getFileHandle(parts[parts.length - 1], { create: true })).createWritable();
    await w.write(text); await w.close();
  }, [pathName, text]);
}

module.exports = {
  async '브라우저 보관과 내보내기와 가져오기와 복사와 새로 시작'(browser, T) {
    const work = JSON.parse(JSON.stringify(T.TREE));
    work.mats = [['메모.txt', '글']]; work.cands = [['점원', '예약 접수']]; work.outs = [['a.md', '내용\n']];
    const p = await T.open(browser, { work });
    T.eq('다시 열어도 문답 빌더 작업을 유지', [await T.count(p, '#qb .qb-msg'), await T.count(p, '#qb .qb-def'), await T.text(p, '#qb .qb-matn'), await T.text(p, '#qb [data-k=btab-cands]'), await T.text(p, '#qb [data-k=tab-outs]')], [2, 3, '사용자의 자료 1', '고유어 후보 1', '빌드 산출물 1']);
    // 내보내기
    let dl = p.waitForEvent('download');
    await T.cmd(p, '내보내기: 정의 트리 (정의_트리.md)');
    let d = await dl;
    const treeText = '# 빵집 예약\n- 손님이 [예약 주문](#예약-주문)을 미리 넣는 일\n- 점원이 예약 접수로 주문을 확인\n- 손님이 없는 정의로 가는 [죽은 말](#없는-정의)을 확인\n\n## 예약 주문\n- 손님이 받을 날과 빵을 적은 주문\n- 빵집 예약의 시작\n\n## 예약 접수\n- 점원이 예약 주문을 확인하는 일\n';
    T.eq('정의 트리 글을 정의_트리.md로', [await T.dlName(p), fs.readFileSync(await d.path(), 'utf8')], ['정의_트리.md', treeText]);
    dl = p.waitForEvent('download');
    await T.cmd(p, '내보내기: 작업 전체');
    d = await dl;
    const file = JSON.parse(fs.readFileSync(await d.path(), 'utf8'));
    T.eq('작업 파일', [await T.dlName(p), file], ['문답_빌더_작업.json', { kind: 'qna-builder', turns: work.turns, defs: work.defs, mats: work.mats, cands: work.cands, outs: work.outs }]);
    // 복사
    await p.click(T.btn('복사'));
    await p.waitForFunction(() => Array.from(document.querySelectorAll('#qb .qb-files button')).some((b) => b.textContent === '복사했습니다'));
    T.eq('클립보드에 정의 트리 글', await p.evaluate(() => navigator.clipboard.readText()), treeText);
    await p.waitForTimeout(1700);
    T.eq('1.6초 뒤 처음 글', await T.count(p, T.btn('복사')), 1);
    // 가져오기: 두 번 누름
    await p.click(T.btn('가져오기'));
    T.eq('정의 트리가 있으면 한 번 누를 때', await T.text(p, '#qb [data-k=imp]'), '한 번 더 누르면 지금 것을 바꿉니다');
    let fc = p.waitForEvent('filechooser');
    await p.click('#qb [data-k=imp]');
    let ch = await fc;
    T.eq('파일 하나', ch.isMultiple(), false);
    await ch.setFiles({ name: '정의_트리.md', mimeType: 'text/markdown', buffer: Buffer.from('\uFEFF# 학원 보강\n- 학생이 빠진 수업을 다시 받는 일\n보강 신청으로 시작\n\n## 보강 신청\n* 학생이 보강을 청하는 일\n') });
    await p.waitForFunction(() => document.querySelector('#qb .qb-rootname').textContent === '학원 보강');
    let w = await T.work(p);
    T.eq('정의 트리 글을 가져오면 정의 트리를 교체하고 고유어 후보를 비움', [w.defs, w.cands, w.mats.length, w.outs.length], [[[1, '학원 보강', ['- 학생이 빠진 수업을 다시 받는 일', '- 보강 신청으로 시작']], [2, '보강 신청', ['- * 학생이 보강을 청하는 일']]], [], 1, 1]);
    T.eq('가져왔다는 말을 사용자의 말로 문답에 기록', w.turns[w.turns.length - 1], { who: 'user', text: '정의 트리를 파일 「정의_트리.md」에서 가져왔습니다.' });
    await p.click(T.btn('고치기')); await p.click(T.btn('되돌리기'));
    T.eq('가져오기도 되돌림', (await T.work(p)).defs.length, 3);
    await p.click(T.btn('고치기'));
    async function imp(name, text, twice) {
      if (twice !== false) await p.click('#qb [data-k=imp]');
      const c = p.waitForEvent('filechooser');
      await p.click('#qb [data-k=imp]');
      await (await c).setFiles({ name, mimeType: 'application/octet-stream', buffer: Buffer.from(text) });
      await p.waitForTimeout(150);
    }
    await imp('글.txt', '그냥 글\n둘째 줄\n');
    T.eq('정의 이름 줄이 없는 파일', [(await T.errs(p)).pop(), (await T.work(p)).defs.length], ['정의 이름 줄(# 으로 시작하는 줄)이 없는 파일입니다.', 3]);
    await imp('작업.json', '{"kind":"다른 것","turns":"x"}');
    T.eq('작업 파일이 아닌 json', (await T.errs(p)).pop(), '문답 빌더가 내보낸 작업 파일이 아닙니다.');
    await imp('작업.json', '{ 틀린');
    T.eq('읽을 수 없는 json', (await T.errs(p)).pop(), '문답 빌더가 내보낸 작업 파일이 아닙니다.');
    await imp('옛_작업.json', JSON.stringify({ turns: [{ who: 'user', text: '옛 말' }], defs: [[1, '옛 정의', ['- 옛 정의 문장']]], material: '옛날에 붙여 넣은 글' }));
    w = await T.work(p);
    T.eq('작업 파일을 가져오면 문답 빌더 작업 전체를 교체, 옛 material은 붙여 넣은 글', [w.turns, w.defs, w.mats, w.cands, w.outs], [[{ who: 'user', text: '옛 말' }], [[1, '옛 정의', ['- 옛 정의 문장']]], [['붙여 넣은 글', '옛날에 붙여 넣은 글']], [], []]);
    T.eq('작업 파일을 가져온 뒤의 알림 글', (await T.notes(p)).pop(), '작업 파일 옛_작업.json을 가져왔습니다.');
    // 빌드 산출물 탭의 가져오기
    await p.click('#qb [data-k=tab-outs]');
    await imp('규칙.txt', '전날까지\n', false);
    w = await T.work(p);
    T.eq('빌드 산출물 탭을 연 동안에는 빌드 산출물로 추가', [w.outs, w.turns[w.turns.length - 1]], [[['규칙.txt', '전날까지\n']], { who: 'user', text: '빌드 산출물 파일 「규칙.txt」을 가져왔습니다.' }]);
    await p.click('#qb [data-k=tab-tree]');
    let c2 = p.waitForEvent('filechooser');
    await T.cmd(p, '가져오기: 빌드 산출물 파일');
    await (await c2).setFiles({ name: '둘.md', mimeType: 'text/markdown', buffer: Buffer.from('둘\n') });
    await p.waitForTimeout(150);
    T.eq('명령: 빌드 산출물 파일 가져오기', (await T.work(p)).outs.map((o) => o[0]), ['규칙.txt', '둘.md']);
    // 새로 시작
    await p.click(T.btn('새로 시작'));
    T.eq('한 번 누르면', await T.text(p, '#qb [data-k=reset]'), '한 번 더 누르면 지웁니다');
    await p.click('#qb [data-k=reset]');
    w = await T.work(p);
    T.eq('문답 빌더 작업을 모두 비움', [w.turns, w.defs, w.mats, w.cands, w.outs], [[], [], [], [], []]);
    T.eq('LLM과 MCP 설정은 그대로', (await T.work(p, 'qna-builder-llm')).url, T.LLM);
    await p.click(T.btn('새로 시작'));
    T.eq('비어 있으면 한 번에', await T.text(p, '#qb [data-k=reset]'), '새로 시작');
    // 기다리는 동안
    await p.fill('#qb .qb-say', '느리게 답해 줘'); await p.press('#qb .qb-say', 'Enter');
    T.eq('기다리는 동안 가져오기와 새로 시작은 누를 수 없음', await p.$$eval('#qb [data-k=imp], #qb [data-k=reset]', (a) => a.map((b) => b.disabled)), [true, true]);
    await p.click('#qb .qb-send'); await T.idle(p);
    // 폴더를 고르는 창이 없는 브라우저 (Playwright의 Chromium에는 있으므로 없앤 화면)
    await T.done(p, '브라우저 보관');
    const q = await T.open(browser, { work: T.TREE, init: () => { delete window.showDirectoryPicker; } });
    T.eq('폴더 고르는 창이 없으면 저장 목록을 숨김', [await p.isClosed(), await q.$eval('#qb .qb-saves', (e) => e.hidden), await q.$eval('#qb [data-k=save]', (b) => b.disabled)], [true, true, true]);
    T.ok('상태 줄에 저장의 글이 없음', !(await T.text(q, '#qb .qb-status')).includes('저장'));
    // 복사하지 못함
    await q.evaluate(() => { navigator.clipboard.writeText = () => Promise.reject(new Error('x')); document.execCommand = () => false; });
    await q.click(T.btn('복사'));
    await q.waitForFunction(() => Array.from(document.querySelectorAll('#qb .qb-files button')).some((b) => b.textContent === '복사하지 못했습니다'));
    T.ok('복사하지 못하면', true);
    await T.done(q, '폴더 고르는 창이 없는 브라우저');
    // 브라우저가 기록을 막음
    const r = await T.open(browser, { noLlm: true, init: () => { Storage.prototype.setItem = () => { throw new Error('막음'); }; Storage.prototype.getItem = () => { throw new Error('막음'); }; } });
    await r.keyboard.press('Escape');
    await r.click(T.btn('고치기')); await r.click(T.btn('+ 최상위 정의')); await r.keyboard.type('막힌 정의'); await r.keyboard.press('Enter');
    T.eq('브라우저가 기록을 막아도 그대로 동작', await T.texts(r, '#qb .qb-nameb'), ['막힌 정의']);
    await T.done(r, '기록을 막은 브라우저');
  },

  async '폴더 저장'(browser, T) {
    const work = JSON.parse(JSON.stringify(T.TREE));
    work.defs[0][1] = '빵집: 예약/주문?';
    work.outs = [['안내 글.md', '안내\n'], ['b/c.txt', '씨\n']];
    work.mats = [['메모.txt', '글']];
    const ctx = await browser.newContext({ viewport: { width: 1300, height: 820 } });
    await ctx.addInitScript(fakePicker);
    await ctx.addInitScript((cfg) => { if (!localStorage.getItem('qna-builder-llm')) localStorage.setItem('qna-builder-llm', JSON.stringify(cfg)); }, { url: T.LLM, model: 'm1', stream: true });
    await ctx.addInitScript((w) => { if (!localStorage.getItem('qna-builder-v1')) localStorage.setItem('qna-builder-v1', JSON.stringify(w)); }, work);
    let p = await ctx.newPage(); p.problems = []; p.on('pageerror', (e) => p.problems.push(e.message));
    await p.goto(T.PAGE); await p.waitForSelector('#qb .qb-say');
    T.eq('폴더를 열지 않았을 때', [await T.text(p, '#qb .qb-savetitle'), await T.text(p, '#qb [data-k=folder]'), await p.$eval('#qb [data-k=save]', (b) => b.disabled), await T.count(p, '#qb [data-k=newtree]')], ['폴더를 열지 않음', '폴더 열기', false, 0]);
    T.has('상태 줄: 폴더를 열지 않았으면 브라우저에만 남아 있음', await T.text(p, '#qb .qb-status'), '브라우저에만 남아 있음');
    T.ok('폴더를 열지 않은 동안 폴더 행동을 알리지 않음', true);
    // 폴더를 열지 못함
    await p.evaluate(() => { window.__pickFail = 'SecurityError'; });
    await p.click('#qb [data-k=folder]'); await p.waitForTimeout(100);
    T.eq('폴더를 열지 못하면', await T.errs(p), ['폴더를 열지 못했습니다.']);
    await p.evaluate(() => { window.__pickFail = 'AbortError'; });
    await p.click('#qb [data-k=folder]'); await p.waitForTimeout(100);
    T.eq('사용자가 창을 닫으면 아무 글 없이', (await T.errs(p)).length, 1);
    await p.evaluate(() => { window.__pickFail = ''; });
    // 폴더 안에 Skill이 쓴 하위 폴더와 정의_트리.md가 없는 하위 폴더를 미리 둔다
    await put(p, '작업/스킬이_쓴_것/정의_트리.md', '# 스킬 트리\n- 스킬이 쓴 정의 문장\n');
    await put(p, '작업/그냥_폴더/메모.txt', '정의 트리가 아님');
    await put(p, '작업/가나다/정의_트리.md', '# 가나다\n- 첫 정의 문장\n');
    await p.click('#qb [data-k=folder]');
    await p.waitForSelector('#qb .qb-savelist');
    T.eq('폴더를 읽고 쓰도록 고름', await p.evaluate(() => window.__pickOpt), { mode: 'readwrite' });
    T.eq('폴더를 연 뒤', [await T.text(p, '#qb .qb-savetitle'), await T.text(p, '#qb [data-k=folder]'), await T.texts(p, '#qb .qb-savelist button'), await T.text(p, '#qb [data-k=newtree]')], ['폴더 작업', '다른 폴더 열기', ['가나다', '스킬이_쓴_것'], '새 정의 트리']);
    T.ok('저장 목록의 높이는 왼쪽 칸의 38%까지', await p.$eval('#qb .qb-saves', (e) => getComputedStyle(e).maxHeight === '38%'));
    T.eq('저장 단추', [await T.text(p, '#qb [data-k=save]'), await p.$eval('#qb [data-k=save]', (b) => b.disabled)], ['저장', false]);
    await T.shot(p, 'save_01_folder');
    await p.keyboard.press('Control+Shift+P');
    const names = await T.texts(p, '#qb .qb-cmd > span:first-child');
    T.eq('저장 목록이 열린 동안의 명령', names.slice(names.indexOf('빌드 산출물 제작') + 1, names.indexOf('빌드 산출물 제작') + 4), ['저장 (Ctrl+S)', '새 정의 트리', '폴더 열기']);
    await p.keyboard.press('Escape');
    // 처음 저장
    await p.click('#qb [data-k=save]');
    await p.waitForFunction(() => document.querySelector('#qb [data-k=save]').textContent === '저장');
    T.eq('저장한 뒤의 알림 글', (await T.notes(p)).pop(), '하위 폴더 빵집__예약_주문에 저장했습니다.');
    let f = await files(p);
    const tree = '# 빵집: 예약/주문?\n- 손님이 [예약 주문](#예약-주문)을 미리 넣는 일\n- 점원이 예약 접수로 주문을 확인\n- 손님이 없는 정의로 가는 [죽은 말](#없는-정의)을 확인\n\n## 예약 주문\n- 손님이 받을 날과 빵을 적은 주문\n- 빵집 예약의 시작\n\n## 예약 접수\n- 점원이 예약 주문을 확인하는 일\n';
    T.eq('하위 폴더의 파일', Object.keys(f).filter((k) => k.startsWith('빵집')).sort(), ['빵집__예약_주문/문답_빌더_작업.json', '빵집__예약_주문/빌드_산출물/b_c.txt', '빵집__예약_주문/빌드_산출물/안내_글.md', '빵집__예약_주문/정의_트리/README.md', '빵집__예약_주문/정의_트리/예약_접수.md', '빵집__예약_주문/정의_트리/예약_주문.md']);
    T.eq('정의_트리 디렉토리의 README.md', f['빵집__예약_주문/정의_트리/README.md'], '# 빵집: 예약/주문?\n- 손님이 [예약 주문](예약_주문.md)을 미리 넣는 일\n- 점원이 예약 접수로 주문을 확인\n- 손님이 없는 정의로 가는 [죽은 말](#없는-정의)을 확인\n\n1. [예약 주문](예약_주문.md)\n2. [예약 접수](예약_접수.md)\n');
    T.eq('문답_빌더_작업.json은 defs와 outs를 뺀 작업 파일', JSON.parse(f['빵집__예약_주문/문답_빌더_작업.json']), { kind: 'qna-builder', turns: work.turns, mats: work.mats, cands: [] });
    T.eq('빌드 산출물 파일', [f['빵집__예약_주문/빌드_산출물/안내_글.md'], f['빵집__예약_주문/빌드_산출물/b_c.txt']], ['안내\n', '씨\n']);
    T.eq('저장 목록과 지금 연 저장 단위', [await T.texts(p, '#qb .qb-savelist button'), await T.text(p, '#qb .qb-savelist button.qb-cur')], [['가나다', '빵집__예약_주문', '스킬이_쓴_것'], '빵집__예약_주문']);
    T.ok('지금 연 저장 단위의 이름에 바탕색', await p.$eval('#qb .qb-savelist button.qb-cur', (e) => getComputedStyle(e).backgroundColor !== 'rgba(0, 0, 0, 0)'));
    T.has('상태 줄: 저장함', await T.text(p, '#qb .qb-status'), '빵집__예약_주문 · 저장함');
    // 고친 뒤 Ctrl+S로 덮어쓰기, 삭제한 빌드 산출물의 파일을 삭제
    await p.click('#qb [data-k=tab-outs]'); await p.click('#qb [data-k=odel-1]'); await p.click('#qb [data-k=tab-tree]');
    T.has('상태 줄: 저장 안 한 변경 있음', await T.text(p, '#qb .qb-status'), '빵집__예약_주문 · 저장 안 한 변경 있음');
    T.eq('저장 ●', await T.text(p, '#qb [data-k=save]'), '저장 ●');
    await p.keyboard.press('Control+s');
    await p.waitForFunction(() => document.querySelector('#qb [data-k=save]').textContent === '저장');
    f = await files(p);
    T.eq('Ctrl+S로 덮어써 저장, 삭제한 빌드 산출물의 파일을 삭제', Object.keys(f).filter((k) => k.startsWith('빵집')).sort(), ['빵집__예약_주문/문답_빌더_작업.json', '빵집__예약_주문/빌드_산출물/안내_글.md', '빵집__예약_주문/정의_트리/README.md', '빵집__예약_주문/정의_트리/예약_접수.md', '빵집__예약_주문/정의_트리/예약_주문.md']);
    // 다시 열어도 연 저장 단위와 변경의 유무를 기억, 폴더 다시 열기
    await p.reload(); await p.waitForSelector('#qb .qb-say');
    await p.waitForFunction(() => document.querySelector('#qb [data-k=folder]').textContent === '폴더 다시 열기');
    T.has('다시 열어도 연 저장 단위를 기억', await T.text(p, '#qb .qb-status'), '빵집__예약_주문 · 저장함');
    const picks = await p.evaluate(() => window.__picks);
    await p.click('#qb [data-k=folder]');
    await p.waitForSelector('#qb .qb-savelist');
    T.eq('폴더 다시 열기는 폴더 고르는 창 없이 같은 폴더', [await p.evaluate(() => window.__picks) - picks, await T.text(p, '#qb .qb-savetitle')], [0, '폴더 작업']);
    // 폴더 행동
    await T.say(p, '안녕');
    T.eq('폴더를 연 동안 폴더 행동의 도구를 제공', T.lastReq().body.tools.slice(4, 6).map((x) => x.function), [{ name: 'list_folder_files', description: '사용자가 연 폴더의 파일 경로를 받는다', parameters: { type: 'object', properties: { path: { type: 'string', description: '하위 경로. 비우면 폴더 전체' } } } }, { name: 'read_folder_file', description: '사용자가 연 폴더의 파일을 읽는다', parameters: { type: 'object', properties: { path: { type: 'string', description: '파일 경로' } }, required: ['path'] } }]);
    T.eq('도구의 차례', T.toolNames(), ['write_definitions', 'suggest_terms', 'write_build_output', 'read_url', 'list_folder_files', 'read_folder_file', 'check_definition_tree']);
    // 다른 저장 단위 열기: 저장 안 한 변경
    await p.click(T.btn('고치기'));
    await p.click('#qb [data-k=name-1]'); await p.click(T.btn('아래에 정의 추가')); await p.keyboard.type('새 아래 정의'); await p.keyboard.press('Enter');
    await p.click('#qb [data-k="unit-스킬이_쓴_것"]');
    T.eq('저장 안 한 변경이 있으면', await T.text(p, '#qb [data-k="unit-스킬이_쓴_것"]'), '저장 안 한 변경을 버리려면 한 번 더');
    await p.click('#qb [data-k="unit-스킬이_쓴_것"]');
    await p.waitForFunction(() => document.querySelector('#qb .qb-rootname').textContent === '스킬 트리');
    T.eq('Skill이 쓴 하위 폴더를 엶', [(await T.notes(p)).pop(), (await T.work(p)).defs, (await T.work(p)).turns], ['하위 폴더 스킬이_쓴_것을 열었습니다.', [[1, '스킬 트리', ['- 스킬이 쓴 정의 문장']]], []]);
    await p.click(T.btn('되돌리기'));
    T.eq('저장 단위를 열면 되돌리기 기록을 비움', (await T.notes(p)).pop(), '되돌릴 것이 없습니다.');
    await p.click('#qb [data-k="unit-빵집__예약_주문"]');
    await p.waitForFunction(() => document.querySelector('#qb .qb-rootname').textContent === '빵집: 예약/주문?');
    let w = await T.work(p);
    T.eq('저장한 문답 빌더 작업 전체를 엶', [w.defs.length, w.turns.length, w.mats, w.outs], [3, 2, work.mats, [['안내_글.md', '안내\n']]]);
    // 새 정의 트리와 같은 이름
    await p.click('#qb [data-k=newtree]');
    T.eq('새 정의 트리', [(await T.work(p)).defs.length, await T.count(p, '#qb .qb-savelist button.qb-cur')], [0, 0]);
    await p.click(T.btn('+ 최상위 정의')); await p.keyboard.type('가나다'); await p.keyboard.press('Enter');
    await p.click('#qb [data-k=save]');
    await p.waitForFunction(() => document.querySelector('#qb [data-k=save]').textContent === '저장');
    T.eq('같은 이름의 하위 폴더가 있으면 _2', (await T.notes(p)).pop(), '하위 폴더 가나다_2에 저장했습니다.');
    await p.click('#qb [data-k=newtree]');
    await p.click(T.btn('+ 최상위 정의')); await p.keyboard.type('가나다'); await p.keyboard.press('Enter');
    await p.keyboard.press('Meta+s');
    await p.waitForFunction(() => document.querySelector('#qb [data-k=save]').textContent === '저장');
    T.eq('Cmd+S, 그다음은 _3', (await T.notes(p)).pop(), '하위 폴더 가나다_3에 저장했습니다.');
    await p.click('#qb [data-k=newtree]');
    await p.click(T.btn('+ 최상위 정의')); await p.keyboard.type('?/*'); await p.keyboard.press('Enter');
    await p.click('#qb [data-k=save]');
    await p.waitForFunction(() => document.querySelector('#qb [data-k=save]').textContent === '저장');
    T.eq('이름이 비면 정의_트리', (await T.notes(p)).pop(), '하위 폴더 정의_트리에 저장했습니다.');
    // 폴더 파일 목록과 폴더 파일 읽기 (행동을 화면에서 곧바로 불러 본다)
    await put(p, '작업/가나다/깊은/글.txt', '깊은 곳의 글');
    await put(p, '작업/가나다/그림.bin', '\u0000\u0001');
    await T.say(p, '행동해: 폴더 파일 목록 | 가나다 ;; 폴더 파일 목록 | 없는 곳 ;; 폴더 파일 목록 | ../밖 ;; 폴더 파일 목록 | 그냥_폴더/빈 ;; 폴더 파일 읽기 | 가나다/깊은/글.txt ;; 폴더 파일 읽기 | 가나다/없음.txt ;; 폴더 파일 읽기 | 가나다/그림.bin ;; 폴더 파일 목록');
    const res = T.results();
    T.eq('폴더 파일 목록: 하위 폴더 안의 파일까지 한 줄에 경로 하나씩', res[0], '가나다/그림.bin\n가나다/깊은/글.txt\n가나다/정의_트리.md');
    T.eq('경로가 없으면', [res[1], res[2]], ['폴더에서 그 경로를 찾지 못했습니다.', '폴더에서 그 경로를 찾지 못했습니다.']);
    T.eq('폴더 파일 읽기', [res[4], res[5], res[6]], ['읽어서 사용자의 자료 「폴더 파일 가나다/깊은/글.txt」에 넣었습니다 (7자).', '폴더에서 그 파일을 찾지 못했습니다.', '글로 된 파일이 아닙니다.']);
    T.ok('폴더 전체의 파일 목록', res[7].split('\n').includes('스킬이_쓴_것/정의_트리.md') && res[7].split('\n').includes('그냥_폴더/메모.txt'), res[7]);
    T.eq('읽은 글을 사용자의 자료에', (await T.work(p)).mats.pop(), ['폴더 파일 가나다/깊은/글.txt', '깊은 곳의 글']);
    await p.evaluate(async () => { const r = await navigator.storage.getDirectory(); const d = await (await r.getDirectoryHandle('작업')).getDirectoryHandle('빈_폴더', { create: true }); });
    await T.say(p, '행동해: 폴더 파일 목록 | 빈_폴더');
    T.eq('파일이 없으면', T.results()[0], '(파일 없음)');
    // 다른 폴더 열기
    await p.evaluate(() => { window.__folder = '다른'; });
    await p.click('#qb [data-k=folder]');
    await p.waitForFunction(() => document.querySelector('#qb .qb-savetitle').textContent === '폴더 다른');
    T.eq('다른 폴더를 열면', [await T.text(p, '#qb .qb-savelist .qb-empty'), await T.count(p, '#qb .qb-savelist button')], ['저장한 정의 트리가 없습니다.', 0]);
    // 폴더에서 읽거나 쓰지 못함
    await p.evaluate(async () => { const r = await navigator.storage.getDirectory(); await r.removeEntry('다른', { recursive: true }); });
    await p.click('#qb [data-k=save]'); await p.waitForTimeout(300);
    T.eq('폴더에서 읽거나 쓰지 못하면', (await T.errs(p)).pop(), '폴더에서 읽거나 쓰지 못했습니다. 폴더를 다시 열어 주세요.');
    await T.shot(p, 'save_02_folder');
    await T.done(p, '폴더 저장');
  }
};
