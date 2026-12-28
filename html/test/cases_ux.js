// 화면을 써 보며 찾은 걸리는 곳을 고친 뒤의 확인: 폴더 없이 저장, 보기만의 되돌리기, 좁은 화면과 좁은 칸의 줄, 초점, Tab 자리,
// 정의 문장 삭제 알림, 주소의 모양, 한 번 더 누르기, 명령 창의 빈 목록, Esc로 멈추기, 풀이 자리
function fakePicker() {
  window.__picks = 0;
  window.showDirectoryPicker = async () => {
    window.__picks++;
    if (window.__pickFail) { const e = new Error('x'); e.name = window.__pickFail; throw e; }
    const root = await navigator.storage.getDirectory();
    return root.getDirectoryHandle('걸리는_곳', { create: true });
  };
}
const active = (p) => p.evaluate(() => { const a = document.activeElement; return a ? a.getAttribute('data-k') || (a.className || a.tagName) : null; });
// 큰 정의 트리: 최상위 정의 아래에 정의 열둘, 그 가운데 하나는 이름이 길다
function bigTree(T) {
  const w = JSON.parse(JSON.stringify(T.TREE));
  for (let i = 1; i <= 12; i++) w.defs.push([2, i === 1 ? '이름이 아주 길어서 좁은 칸에 다 들어가지 않는 정의 ' + i : '덧붙인 정의 ' + i, ['- 빵집 예약에서 쓰는 말 ' + i]]);
  return w;
}

module.exports = {
  async '폴더를 열지 않고 저장'(browser, T) {
    const p = await T.open(browser, { work: T.TREE, init: fakePicker });
    T.eq('폴더를 열지 않아도 저장 버튼을 누를 수 있음', [await T.text(p, '#qb .qb-savetitle'), await p.$eval('#qb [data-k=save]', (b) => b.disabled)], ['폴더를 열지 않음', false]);
    // 사용자가 폴더를 고르는 창을 닫음
    await p.evaluate(() => { window.__pickFail = 'AbortError'; });
    await p.keyboard.press('Control+s'); await p.waitForTimeout(150);
    T.eq('Ctrl+S: 폴더를 고르는 창을 먼저 표시, 닫으면 그대로', [await p.evaluate(() => window.__picks), await T.text(p, '#qb .qb-savetitle'), (await T.errs(p)).length, await T.count(p, '#qb .qb-savelist')], [1, '폴더를 열지 않음', 0, 0]);
    await p.evaluate(() => { window.__pickFail = ''; });
    await p.click('#qb [data-k=save]');
    await p.waitForFunction(() => /저장했습니다/.test(document.querySelector('#qb .qb-log').textContent));
    T.eq('폴더를 고르면 이어서 저장', [await p.evaluate(() => window.__picks), await T.text(p, '#qb .qb-savetitle'), (await T.notes(p)).pop(), await T.texts(p, '#qb .qb-savelist button')], [2, '폴더 걸리는_곳', '하위 폴더 빵집_예약에 저장했습니다.', ['빵집_예약']]);
    T.has('상태 줄', await T.text(p, '#qb .qb-status'), '빵집_예약 · 저장함');
    await T.cmd(p, '새 정의 트리');
    T.has('폴더를 연 뒤 저장한 적이 없으면', await T.text(p, '#qb .qb-status'), '저장한 적 없음');
    await T.done(p, '폴더를 열지 않고 저장');
    const q = await T.open(browser, { work: T.TREE, init: () => { delete window.showDirectoryPicker; } });
    await q.keyboard.press('Control+Shift+P');
    T.eq('정의 트리 저장이 없는 화면의 저장 버튼과 명령', [await q.$eval('#qb [data-k=save]', (b) => b.disabled), (await T.texts(q, '#qb .qb-cmd > span:first-child')).includes('저장 (Ctrl+S)')], [true, false]);
    await T.done(q, '정의 트리 저장이 없는 화면');
  },

  async '보기만의 되돌리기와 정의 문장 삭제 알림과 고친 뒤의 초점'(browser, T) {
    const p = await T.open(browser, { work: T.TREE, edit: true });
    T.eq('처음 열릴 때 초점은 말 적는 칸', await active(p), 'qb-say');
    // 정의 문장을 고치고 Enter
    await p.click('#qb [data-k=sent-0-1]'); await p.keyboard.press('Enter');
    await p.keyboard.type(' 고침'); await p.keyboard.press('Enter');
    T.eq('Enter로 고치는 칸을 닫으면 초점은 고치던 정의 문장의 줄', [await active(p), (await T.work(p)).defs[0][2][1]], ['sent-0-1', '- 점원이 예약 접수로 주문을 확인 고침']);
    await p.keyboard.press('Enter'); await p.keyboard.type(' 버릴 글'); await p.keyboard.press('Escape');
    T.eq('Esc로 닫아도 그 줄', [await active(p), (await T.work(p)).defs[0][2][1]], ['sent-0-1', '- 점원이 예약 접수로 주문을 확인 고침']);
    // 글을 모두 지우고 적용
    await p.keyboard.press('Enter'); await p.keyboard.press('Control+a'); await p.keyboard.press('Delete'); await p.keyboard.press('Enter');
    T.eq('정의 문장을 지운 뒤의 알림 글과 초점', [(await T.notes(p)).pop(), await active(p), (await T.work(p)).defs[0][2].length], ['정의 문장을 지웠습니다.', 'name-0', 2]);
    // 정의 문장 추가, 이름 고치기
    await p.click(T.btn('+ 정의 문장')); await p.keyboard.type('새로 적은 정의 문장'); await p.keyboard.press('Enter');
    T.eq('추가한 정의 문장의 줄에 초점', await active(p), 'sent-0-2');
    await p.click(T.btn('이름 고치기')); await p.keyboard.press('Escape');
    T.eq('이름 고치기를 닫으면 정의 이름에 초점', await active(p), 'name-0');
    await p.click(T.btn('아래에 정의 추가')); await p.keyboard.type('새 정의'); await p.keyboard.press('Enter');
    T.eq('추가한 정의의 정의 이름에 초점', [await active(p), await p.evaluate(() => document.activeElement.textContent)], ['name-3', '3새 정의']);
    // 다른 자리를 눌러 닫으면 초점을 옮기지 않음
    await p.click('#qb [data-k=sent-0-0]'); await p.keyboard.press('Enter'); await p.click('#qb .qb-say');
    T.eq('다른 자리를 눌러 닫으면 누른 자리에 초점', await active(p), 'qb-say');
    // 정의 링크
    await p.click('#qb .qb-link');
    T.eq('정의 링크로 이동하면 가리키는 정의의 정의 이름에 초점', [await active(p), await p.evaluate(() => document.activeElement.textContent)], ['name-1', '1예약 주문']);
    // 보기만에서 되돌리기
    await p.click(T.btn('고치기'));
    T.eq('보기만', [await p.getAttribute(T.btn('고치기'), 'aria-pressed'), await T.count(p, T.btn('되돌리기'))], ['false', 1]);
    await p.click(T.btn('되돌리기'));
    T.eq('보기만에서 되돌리기', [(await T.notes(p)).pop(), (await T.work(p)).defs.length], ['되돌렸습니다: 정의 추가', 3]);
    await T.done(p, '보기만의 되돌리기');
  },

  async '문답 일 뒤의 초점과 주소의 모양과 Esc로 멈추기'(browser, T) {
    const p = await T.open(browser, { work: T.TREE });
    await T.say(p, '첫 말');
    await p.click('#qb [data-k=redo]');
    T.eq('다시 받기를 누르면 초점은 말 적는 칸', await active(p), 'qb-say');
    await T.idle(p);
    T.eq('답을 다 받은 뒤에도 말 적는 칸', await active(p), 'qb-say');
    await p.click('#qb [data-k="q-제안해 줘"]'); await T.idle(p);
    T.eq('누른 버튼이 답을 기다리는 동안 꺼져 초점을 잃으면 말 적는 칸', await active(p), 'qb-say');
    // Esc로 멈추기
    await p.fill('#qb .qb-say', '느리게 답해 줘'); await p.press('#qb .qb-say', 'Enter');
    await p.waitForFunction(() => document.querySelector('#qb .qb-send').textContent === '멈추기');
    await p.keyboard.press('Control+Shift+P');
    await p.keyboard.press('Escape');
    T.eq('열린 명령 창이 있으면 Esc로 창을 먼저 닫음', [await T.count(p, '#qb .qb-veil'), await T.text(p, '#qb .qb-send')], [0, '멈추기']);
    await p.keyboard.press('Escape');
    await T.idle(p);
    T.eq('Esc로 멈추기', (await T.notes(p)).pop(), '멈췄습니다.');
    await T.done(p, '문답 일 뒤의 초점');
    // 주소의 모양
    const q = await T.open(browser, { work: T.TREE, cfg: { url: 'localhost:1/v1' } });
    const before = T.srv.state.llm.length;
    await q.fill('#qb .qb-say', '주소가 틀린 말'); await q.press('#qb .qb-say', 'Enter');
    await q.waitForSelector('#qb .qb-setwin');
    T.eq('http로 시작하지 않는 주소', [await T.errs(q), T.srv.state.llm.length - before, (await T.work(q)).turns.length, await q.inputValue('#qb .qb-say')], [['LLM 주소는 http:// 또는 https:// 가운데 하나로 시작해야 합니다. LLM 설정에서 주소를 고쳐 주세요.'], 0, 2, '주소가 틀린 말']);
    T.eq('LLM과 MCP 설정을 열고 주소 칸에 초점', await q.evaluate(() => document.activeElement.value), 'localhost:1/v1');
    await T.done(q, '주소의 모양');
    const n = await T.open(browser, { work: T.TREE, viewport: { width: 390, height: 780 }, touch: true });
    T.eq('터치 화면은 처음 열릴 때 초점을 그대로', await n.evaluate(() => document.activeElement === document.body), true);
    await T.done(n, '터치 화면의 초점');
  },

  async '정의 트리 목록의 Tab 자리와 풀이 자리'(browser, T) {
    const p = await T.open(browser, { work: bigTree(T) });
    const stops = () => p.$$eval('#qb .qb-row', (a) => a.filter((r) => r.getAttribute('tabindex') === '0').map((r) => r.getAttribute('data-k')));
    T.eq('Tab 글쇠가 멈추는 줄은 하나, 고른 정의가 없으면 첫 줄', [await T.count(p, '#qb .qb-row'), await stops()], [15, ['row-0']]);
    await p.click('#qb [data-k=row-3]');
    T.eq('고른 정의의 줄', await stops(), ['row-3']);
    await p.keyboard.press('ArrowDown'); await p.keyboard.press('ArrowDown');
    T.eq('↓ 글쇠로 옮긴 줄', [await active(p), await stops()], ['row-5', ['row-5']]);
    await p.keyboard.press('ArrowUp');
    T.eq('↑ 글쇠', [await active(p), await stops()], ['row-4', ['row-4']]);
    await p.keyboard.press('Tab');
    T.ok('Tab을 한 번 누르면 목록 밖으로', !(await active(p)).startsWith('row-'), await active(p));
    await p.click('#qb .qb-tri');
    T.eq('고른 정의의 줄이 보이지 않으면 첫 줄', await stops(), ['row-0']);
    await p.click('#qb .qb-tri');
    // 풀이 자리
    const listH = () => p.$eval('#qb .qb-list', (e) => e.clientHeight);
    const h0 = await listH();
    T.eq('풀이가 없으면 풀이 자리를 숨김', await p.$eval('#qb .qb-gloss', (e) => [e.hidden, e.offsetHeight]), [true, 0]);
    await p.hover('#qb .qb-listhead .qb-hd'); await p.waitForTimeout(400);
    const g = await p.$eval('#qb .qb-gloss', (e) => [e.hidden, e.offsetHeight]);
    T.ok('풀이가 있는 동안에만 200px까지', g[0] === false && g[1] > 20 && g[1] <= 200 && await listH() === h0 - g[1], [g, h0, await listH()]);
    await T.shot(p, 'ux_01_gloss');
    await p.mouse.move(700, 300);
    T.eq('마우스를 떼면 숨김', [await p.$eval('#qb .qb-gloss', (e) => e.hidden), await listH()], [true, h0]);
    await T.done(p, '정의 트리 목록의 Tab 자리');
  },

  async '한 번 더 누르기와 명령 창의 빈 목록'(browser, T) {
    const p = await T.open(browser, { work: T.TREE, edit: true });
    const label = (k) => T.text(p, '#qb [data-k=' + k + ']');
    await p.click('#qb [data-k=reset]');
    T.eq('한 번 누름', await label('reset'), '한 번 더 누르면 지웁니다');
    await p.keyboard.press('Escape');
    T.eq('Esc를 누르면 처음 글', [await label('reset'), (await T.work(p)).defs.length], ['새로 시작', 3]);
    await p.click('#qb [data-k=imp]');
    T.eq('가져오기 한 번 누름', await label('imp'), '한 번 더 누르면 지금 것을 바꿉니다');
    await p.click('#qb .qb-brand');
    T.eq('다른 자리를 누르면 처음 글', await label('imp'), '가져오기');
    await p.click('#qb [data-k=imp]'); await p.click('#qb [data-k=reset]');
    T.eq('한 번에 버튼 하나만', [await label('imp'), await label('reset')], ['가져오기', '한 번 더 누르면 지웁니다']);
    await p.click('#qb [data-k=restart]');
    T.eq('문답 새로 시작으로 옮김', [await label('reset'), await label('restart')], ['새로 시작', '한 번 더 누르면 비웁니다']);
    await p.click('#qb [data-k=exp]');
    T.eq('다른 버튼을 누르면 그 버튼의 일을 하고 처음 글', [await label('restart'), await T.dlName(p)], ['문답 새로 시작', '정의_트리.zip']);
    await T.pick(p, 1); await p.click('#qb [data-k=d-del]');
    T.eq('정의 삭제 한 번 누름', await label('d-del'), '한 번 더 누르면 지웁니다');
    await p.keyboard.press('Escape');
    T.eq('정의 삭제도 Esc로 처음 글', [await label('d-del'), (await T.work(p)).defs.length], ['정의 삭제', 3]);
    await p.click('#qb [data-k=reset]'); await p.click('#qb [data-k=reset]');
    T.eq('두 번 누르면 수행', (await T.work(p)).defs.length, 0);
    // 명령 창
    await p.keyboard.press('Control+Shift+P');
    await p.fill('#qb .qb-cmdin', '없는명령');
    T.eq('맞는 명령이 없으면', [await T.count(p, '#qb .qb-cmd'), await T.text(p, '#qb .qb-cmds .qb-empty')], [0, '맞는 명령이 없습니다']);
    await T.shot(p, 'ux_02_nocmd');
    await p.keyboard.press('Enter');
    await p.fill('#qb .qb-cmdin', '점검');
    T.eq('다시 적으면 명령', [await T.count(p, '#qb .qb-cmds .qb-empty'), (await T.count(p, '#qb .qb-cmd')) > 0], [0, true]);
    await p.keyboard.press('Escape');
    await T.done(p, '한 번 더 누르기');
  },

  async '좁은 칸과 좁은 화면의 줄'(browser, T) {
    // 가운데 칸이 가장 좁은 너비일 때 (넓은 화면)
    const p = await T.open(browser, { work: bigTree(T), viewport: { width: 1000, height: 820 }, init: () => { localStorage.setItem('qna-builder-layout', JSON.stringify({ left: 160, chat: 470, bottom: 220 })); } });
    const geo = (q, long) => q.evaluate((long) => {
      const r = (e) => { const b = e.getBoundingClientRect(); return { l: Math.round(b.left), r: Math.round(b.right), t: Math.round(b.top), b: Math.round(b.bottom) }; };
      const hit = (a, b) => a.l < b.r && b.l < a.r && a.t < b.b && b.t < a.b;
      const bottom = r(document.querySelector('#qb .qb-bottom')), tabs = Array.from(document.querySelectorAll('#qb .qb-bottom .qb-tab')).map(r), tools = Array.from(document.querySelectorAll('#qb .qb-bottom .qb-tools button')).map(r);
      const all = tabs.concat(tools);
      let overlap = 0; all.forEach((a, i) => all.forEach((b, j) => { if (i < j && hit(a, b)) overlap++; }));
      const left = r(document.querySelector('#qb .qb-left')), head = Array.from(document.querySelectorAll('#qb .qb-listhead > *')).map(r);
      const rows = Array.from(document.querySelectorAll('#qb .qb-brow')), row = (long && rows.find((x) => x.textContent.includes('아주 길어서'))) || rows[0], name = row.querySelector('.qb-bname');
      return { center: Math.round(document.querySelector('#qb .qb-center').getBoundingClientRect().width), overlap, inside: all.every((x) => x.l >= bottom.l && x.r <= bottom.r), wrapped: tools[0].t >= tabs[0].b - 2,
        headInside: head.every((x) => x.l >= left.l && x.r <= left.r), nameWide: name.clientWidth >= row.clientWidth - 40, kindBelow: Math.round(row.querySelector('.qb-bkind').getBoundingClientRect().top) > Math.round(name.getBoundingClientRect().top) };
    }, long);
    await p.click('#qb [data-k=sg-0]');
    const g = await geo(p, true);
    T.eq('가운데 칸이 320px일 때 아래 칸의 탭과 버튼', [g.center, g.overlap, g.inside, g.wrapped], [320, 0, true, true]);
    T.ok('목록 위의 줄이 왼쪽 칸 안에', g.headInside, g);
    T.ok('한 줄에 들지 않는 점검 제안은 제안의 이름을 다음 줄로', g.nameWide && g.kindBelow, g);
    await T.shot(p, 'ux_03_min_center');
    await T.done(p, '좁은 칸');
    // 넓은 칸에서는 한 줄
    const w = await T.open(browser, { work: bigTree(T) });
    const gw = await geo(w);
    T.eq('넓은 칸에서는 탭과 버튼이 한 줄, 점검 제안도 한 줄', [gw.overlap, gw.wrapped, gw.kindBelow, await w.$eval('#qb .qb-bottom .qb-tabs', (e) => e.offsetHeight)], [0, false, false, 32]);
    await T.done(w, '넓은 칸');
    // 좁은 화면
    const n = await T.open(browser, { work: bigTree(T), viewport: { width: 390, height: 780 }, touch: true });
    await n.tap('#qb [data-k="nav-정의 트리"]');
    const gn = await geo(n);
    T.eq('좁은 화면: 탭 한 줄과 버튼 한 줄, 화면 안', [gn.overlap, gn.inside, gn.wrapped, gn.kindBelow], [0, true, true, true]);
    T.eq('좁은 화면: 링크 걸기 버튼이 화면 안', await n.$eval('#qb [data-k=link]', (b) => { const r = b.getBoundingClientRect(); return r.left >= 0 && r.right <= 390; }), true);
    await T.shot(n, 'ux_04_narrow_check');
    await n.tap('#qb [data-k=btab-cands]');
    T.eq('좁은 화면의 고유어 후보 탭은 버튼이 없는 한 줄', await T.count(n, '#qb .qb-bottom .qb-tools'), 0);
    await T.done(n, '좁은 화면의 줄');
  }
};
