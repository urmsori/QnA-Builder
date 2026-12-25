// Confluence HTML Macro 파일: 로더, 본체, 크게 보기, 하위 페이지 저장, Confluence 화면 행동, HTML 제작 프로그램
const fs = require('fs');
const path = require('path');
const ROOT = path.resolve(__dirname, '..', '..');
const DIST = path.join(ROOT, 'dist');
const BASE = 'http://localhost:8823';
const WRAP_PRE = '<ac:structured-macro ac:name="numberedheadings"><ac:parameter ac:name="start-numbering-at">h2</ac:parameter><ac:rich-text-body><ac:structured-macro ac:name="markdown"><ac:plain-text-body><![CDATA[';
const WRAP_POST = ']]></ac:plain-text-body></ac:structured-macro></ac:rich-text-body></ac:structured-macro>';

module.exports = {
  async 'HTML 제작 프로그램과 파일의 모양'(browser, T) {
    const page = fs.readFileSync(path.join(DIST, 'qna-builder-web-page.html'), 'utf8');
    const loader = fs.readFileSync(path.join(DIST, 'qna-builder-confluence', 'confluence_macro.html'), 'utf8');
    const body = fs.readFileSync(path.join(DIST, 'qna-builder-confluence', 'qna_builder.js'), 'utf8');
    T.ok('빌드 산출물 파일', ['qna-builder-web-page.html', 'qna-builder-confluence/confluence_macro.html', 'qna-builder-confluence/qna_builder.js', 'qna-builder-confluence.zip'].every((f) => fs.existsSync(path.join(DIST, f))));
    T.eq('로더의 첫 줄', loader.split('\n')[0], '<!-- QnA Builder loader -->');
    T.has('로더: id가 qb인 상자와 Q00의 글', loader, '<div id="qb">Q00 QnA Builder: script did not run.</div>');
    T.ok('로더가 상자에 적는 글은 모두 영문', !/[가-힣]/.test(loader.replace(/<!--[\s\S]*?-->/g, '').replace(/\/\/[^\n]*/g, '')), loader.match(/[가-힣][^\n]*/));
    T.ok('본체는 바깥 글꼴과 바깥 스크립트와 바깥 주소를 쓰지 않음', !/fonts\.googleapis|fonts\.gstatic|<script src|@import|url\(\s*["']?https?:/.test(body) && !body.includes('IBM Plex'));
    const urls = (body.match(/https?:\/\/[^\s"'`\\)<>]+/g) || []).filter((u) => !/^http:\/\/(llm|mcp)\.example|^https?:\/\/mcp\.example|^http:\/\/localhost:8765|^http:\/\/www\.w3\.org\/2000\/svg$/.test(u));
    T.eq('본체에 든 주소는 보기 글과 정의 트리의 글뿐', urls, []);
    T.ok('본체 안의 </script는 풀어 기록', !/<\/script/i.test(body) && !/<\/script/i.test(page.slice(page.indexOf('<script>') + 8, page.lastIndexOf('</script>'))));
    const css = body.match(/var QB_CSS = "((?:[^"\\]|\\.)*)"/);
    T.ok('본체에 꾸밈 규칙이 있음', !!css);
    const rules = JSON.parse('"' + css[1] + '"').replace(/\/\*[\s\S]*?\*\//g, '').replace(/@media[^{]*\{/g, '').replace(/@keyframes[^{]*\{(?:[^{}]*\{[^{}]*\})*[^{}]*\}/g, '');
    const sels = rules.split('}').map((r) => r.split('{')[0].trim()).filter(Boolean).join(',').split(',').map((s) => s.trim()).filter(Boolean);
    T.eq('꾸밈 규칙은 모두 #qb 아래', sels.filter((s) => !s.startsWith('#qb')), []);
    T.ok('html, body, :root에 거는 꾸밈 규칙이 없음', !sels.some((s) => /(^|[\s,>])(html|body|:root)\b/.test(s)));
    T.ok('웹 페이지 파일과 본체에 문답 빌더 프롬프트', [page, body].every((t) => t.includes('var QB_PROMPT = "# 문답 빌더')));
    const pr = (t, name) => JSON.parse((t.split('\n').find((l) => l.startsWith('var ' + name + ' = ')) || '').slice(('var ' + name + ' = ').length, -1).replace(/<\\\//g, '</') || '""');
    T.ok('Claude 밖 화면의 프롬프트는 구역으로 내는 답과 그 아래 정의를 뺀 글', [page, body].every((t) => pr(t, 'QB_PROMPT').includes('#### 도구로 내는 답\n') && !pr(t, 'QB_PROMPT').includes('구역으로 내는 답\n') && !pr(t, 'QB_PROMPT').includes('# 말 구역\n')));
    T.ok('Claude 안 화면의 프롬프트는 도구로 내는 답을 뺀 글이고 웹 페이지 파일에만', pr(page, 'QB_PROMPT_IN').includes('#### 구역으로 내는 답\n') && pr(page, 'QB_PROMPT_IN').includes('##### 행동의 결과 구역\n') && !pr(page, 'QB_PROMPT_IN').includes('도구로 내는 답\n') && pr(body, 'QB_PROMPT_IN') === '');
    console.log('    프롬프트 글자 수: Claude 밖 화면 ' + pr(page, 'QB_PROMPT').length + '자, Claude 안 화면 ' + pr(page, 'QB_PROMPT_IN').length + '자');
    T.has('프롬프트 뒤에 LLM과 주고받는 글', body, 'LLM과 주고받는 글');
    T.ok('프롬프트 안의 링크는 같은 글 안의 링크', !/QB_PROMPT = "[^\n]*정의_트리\.md#/.test(body.split('\n').find((l) => l.startsWith('var QB_PROMPT')) || ''));
    T.ok('build.py와 html/src에 프롬프트를 글자로 적지 않음', ['build.py', 'src/10_core.js', 'src/20_tree.js', 'src/30_llm.js', 'src/40_save.js', 'src/50_view.js', 'src/60_main.js'].every((f) => !fs.readFileSync(path.join(ROOT, 'html', f), 'utf8').includes('사용자의 생각을 문답으로')));
    // 파일을 브라우저로 곧바로 엶
    const ctx = await browser.newContext({ viewport: { width: 1300, height: 820 } });
    const p = await ctx.newPage(); const errs = []; p.on('pageerror', (e) => errs.push(e.message));
    await p.goto('file://' + path.join(DIST, 'qna-builder-web-page.html'));
    await p.waitForSelector('#qb .qb-setwin');
    T.eq('파일을 브라우저로 곧바로 열어도 동작', [errs, await T.text(p, '#qb .qb-brand')], [[], '문답 빌더']);
    await ctx.close();
    // zip
    const zip = fs.readFileSync(path.join(DIST, 'qna-builder-confluence.zip'));
    T.ok('zip에 두 파일', zip.includes(Buffer.from('confluence_macro.html')) && zip.includes(Buffer.from('qna_builder.js')));
  },

  async '로더와 로더 오류 번호'(browser, T) {
    const ctx = await browser.newContext({ viewport: { width: 1300, height: 820 } });
    const p = await ctx.newPage(); p.problems = []; p.on('pageerror', (e) => p.problems.push(e.message));
    // Q00: 스크립트를 실행하지 않음
    await p.goto(T.CONF + '&noscript=1');
    T.eq('Q00', await T.text(p, '#qb'), 'Q00 QnA Builder: script did not run.');
    // Q0A: 첫 스크립트만 실행 (둘째 스크립트를 막음)
    await p.route('**/pages/viewpage.action?pageId=100&q0a=1', async (route) => {
      const r = await route.fetch(); let t = await r.text();
      const at = t.indexOf('<script>', t.indexOf('<script>', t.indexOf('id="qb"')) + 8);
      const end = t.indexOf('</script>', at);
      t = t.slice(0, at) + '<script>/* 바뀐 로더 */' + t.slice(end);
      await route.fulfill({ response: r, body: t });
    });
    await p.goto(T.CONF + '&q0a=1');
    T.eq('Q0A', await T.text(p, '#qb'), 'Q0A QnA Builder: loader did not run.');
    // 받는 동안
    let release;
    await p.route('**/download/attachments/100/qna_builder.js', async (route) => { await new Promise((r) => { release = r; }); await route.continue(); });
    await p.goto(T.CONF, { waitUntil: 'domcontentloaded' });
    await p.waitForFunction(() => document.querySelector('#qb').textContent === 'QnA Builder: loading...');
    T.ok('받는 동안의 글', true);
    release();
    await p.waitForSelector('#qb .qb-say');
    await p.unroute('**/download/attachments/100/qna_builder.js');
    const req = T.srv.state.conf.find((r) => r.p === '/download/attachments/100/qna_builder.js');
    T.ok('로더가 받는 주소와 새 본체를 확인하여 수신', !!req && /no-cache/.test(req.cache), req);
    // Q01
    T.srv.state.bodyMissing = true;
    await p.goto(T.CONF);
    await p.waitForFunction(() => /Q01/.test(document.querySelector('#qb').textContent));
    T.eq('Q01', await T.text(p, '#qb'), 'QnA Builder: Q01 attachment qna_builder.js not found (404)');
    T.srv.state.bodyMissing = false;
    // Q02
    T.srv.state.bodyBroken = true;
    await p.goto(T.CONF);
    await p.waitForFunction(() => /Q02/.test(document.querySelector('#qb').textContent));
    T.eq('Q02', await T.text(p, '#qb'), 'QnA Builder: Q02 broken body');
    T.srv.state.bodyBroken = false;
    // 페이지 id와 앞 주소를 찾는 차례
    for (const how of ['ajs', 'meta', 'url']) {
      await p.goto(T.CONF + '&how=' + how);
      await p.waitForSelector('#qb .qb-say');
      T.eq('페이지 id를 찾음: ' + how, await T.text(p, '#qb .qb-savetitle'), '하위 페이지');
    }
    await ctx.close();
  },

  async 'Confluence 페이지 안의 화면과 크게 보기'(browser, T) {
    const p = await T.open(browser, { url: T.CONF, workKey: 'qna-builder-v1:100', work: T.TREE });
    T.eq('높이는 브라우저 창 높이의 85%, 둘레에 테두리', await p.$eval('#qb', (e) => [Math.round(e.getBoundingClientRect().height), getComputedStyle(e).borderTopStyle, getComputedStyle(e).minHeight]), [697, 'solid', '560px']);
    T.eq('페이지마다 따로 기록', await p.evaluate(() => Object.keys(localStorage).filter((k) => k.startsWith('qna-builder-v1')).sort()), ['qna-builder-v1:100']);
    T.has('본체의 글꼴은 사용자의 PC에 있는 글꼴', await p.$eval('#qb', (e) => getComputedStyle(e).fontFamily), '"Apple SD Gothic Neo", "Malgun Gothic"');
    T.ok('IBM Plex를 쓰지 않음', !(await p.$eval('#qb', (e) => getComputedStyle(e).fontFamily)).includes('IBM'));
    // Confluence의 꾸밈 규칙에서 독립
    const btn = await p.$eval('#qb [data-k=imp]', (e) => { const c = getComputedStyle(e); return [c.borderTopWidth, c.fontSize, e.offsetHeight < 34]; });
    T.eq('단추의 모양은 Confluence의 꾸밈 규칙에서 독립', btn, ['1px', '12.5px', true]);
    T.ok('입력 칸의 모양도 독립', await p.$eval('#qb .qb-say', (e) => getComputedStyle(e).borderTopWidth === '1px' && e.offsetHeight < 60));
    T.ok('줄 높이도 독립', await p.$eval('#qb .qb-sent', (e) => parseFloat(getComputedStyle(e).lineHeight) < 30));
    T.eq('Confluence 페이지의 다른 부분을 건드리지 않음', await p.evaluate(() => [document.title, document.querySelector('#title-text').textContent, document.querySelector('#after').textContent, getComputedStyle(document.body).backgroundColor, getComputedStyle(document.querySelector('#title-text')).color, document.querySelectorAll('h1,h2,h3,h4,h5,h6,form').length, document.head.querySelectorAll('link').length]), ['문답 빌더 페이지 - Confluence', '문답 빌더 페이지', '매크로 아래의 글', 'rgb(255, 255, 255)', 'rgb(23, 43, 77)', 1, 0]);
    T.eq('본체가 만드는 id는 모두 qb-로 시작', await p.evaluate(() => Array.from(document.querySelectorAll('#qb [id], style[id]')).map((e) => e.id).filter((i) => !i.startsWith('qb-'))), []);
    T.ok('꾸밈 규칙을 담은 요소가 밖의 요소를 바꾸지 않음', await p.evaluate(() => Array.from(document.styleSheets).every((s) => { try { return !s.ownerNode.id.startsWith('qb-') || Array.from(s.cssRules).every((r) => !r.selectorText || r.selectorText.split(',').every((x) => x.trim().startsWith('#qb'))); } catch (e) { return true; } })));
    await T.shot(p, 'conf_01_page');
    // 글쇠: 초점이 화면 밖에 있으면 받지 않음
    await p.focus('#quick-search');
    await p.keyboard.press('Control+Shift+P');
    T.eq('초점이 화면 밖에 있으면 Ctrl+Shift+P를 받지 않음', await T.count(p, '#qb .qb-cmdin'), 0);
    await p.evaluate(() => document.activeElement.blur());
    await p.keyboard.press('Control+Shift+P');
    T.eq('초점이 아무 데도 없으면 받음', await T.count(p, '#qb .qb-cmdin'), 1);
    await p.keyboard.press('Escape');
    await p.click('#qb .qb-rail button[title="LLM과 MCP 설정"]');
    await p.focus('#quick-search');
    await p.keyboard.press('Escape');
    T.eq('초점이 화면 밖에 있으면 Esc를 받지 않음', await T.count(p, '#qb .qb-setwin'), 1);
    await p.click('#qb .qb-setwin input');
    await p.keyboard.press('Escape');
    T.eq('초점이 화면 안에 있으면 Esc를 받음', await T.count(p, '#qb .qb-setwin'), 0);
    // 크게 보기
    T.eq('크게 보기 단추', await T.text(p, '#qb [data-k=full]'), '크게 보기');
    await p.click('#qb [data-k=full]');
    T.eq('브라우저 창 전체를 덮음', await p.$eval('#qb', (e) => { const r = e.getBoundingClientRect(); return [r.left, r.top, r.width, r.height, getComputedStyle(e).position]; }), [0, 0, 1300, 820, 'fixed']);
    T.eq('단추의 글', await T.text(p, '#qb [data-k=full]'), '작게 보기');
    T.ok('Confluence의 머리 줄 위에 표시', await p.evaluate(() => document.elementFromPoint(100, 10).closest('#qb') !== null));
    await T.shot(p, 'conf_02_full');
    await p.click('#qb [data-k=full]');
    T.eq('처음 크기로 복구', await p.$eval('#qb', (e) => [Math.round(e.getBoundingClientRect().height), getComputedStyle(e).position]), [697, 'relative']);
    // 좁은 화면
    await p.setViewportSize({ width: 390, height: 780 }); await p.waitForTimeout(200);
    T.eq('좁은 화면', [await p.$eval('#qb', (e) => e.classList.contains('qb-narrow')), await T.texts(p, '#qb .qb-nav button')], [true, ['문답', '정의 트리', '목록', '설정']]);
    await T.shot(p, 'conf_03_narrow');
    await p.setViewportSize({ width: 1300, height: 420 }); await p.waitForTimeout(200);
    T.eq('560px보다 낮아지지 않음', await p.$eval('#qb', (e) => Math.round(e.getBoundingClientRect().height)), 560);
    await T.done(p, 'Confluence 페이지 안의 화면');
    // 웹 페이지 파일에는 크게 보기가 없음
    const q = await T.open(browser);
    T.eq('웹 페이지 파일에는 크게 보기가 없음', await T.count(q, '#qb [data-k=full]'), 0);
    await q.context().close();
  },

  async '하위 페이지 저장'(browser, T) {
    const p = await T.open(browser, { url: T.CONF + '&how=meta', workKey: 'qna-builder-v1:100', work: T.TREE, edit: true });
    await p.waitForSelector('#qb .qb-savelist button');
    T.eq('저장 목록', [await T.text(p, '#qb .qb-savetitle'), await T.count(p, '#qb [data-k=folder]'), await T.texts(p, '#qb .qb-savelist button'), await T.text(p, '#qb [data-k=newtree]')], ['하위 페이지', 0, ['회의록', '손으로 감싼 트리'], '새 정의 트리']);
    T.has('하위 페이지를 200개까지 요청', T.srv.state.conf.find((r) => /child\/page/.test(r.p)).p, 'limit=200');
    // 처음 저장
    const tree = '# 빵집 예약\n- 손님이 [예약 주문](#예약-주문)을 미리 넣는 일\n- 점원이 예약 접수로 주문을 확인\n- 손님이 없는 정의로 가는 [죽은 말](#없는-정의)을 확인\n\n## 예약 주문\n- 손님이 받을 날과 빵을 적은 주문\n- 빵집 예약의 시작\n\n## 예약 접수\n- 점원이 예약 주문을 확인하는 일\n';
    await T.pick(p, 0); await p.click(T.btn('아래에 정의 추가')); await p.keyboard.type('끝 ]]> 표시'); await p.keyboard.press('Enter');
    T.eq('저장 ●', await T.text(p, '#qb [data-k=save]'), '저장 ●');
    T.srv.state.conf.length = 0;
    await p.click('#qb [data-k=save]');
    await p.waitForFunction(() => document.querySelector('#qb [data-k=save]').textContent === '저장');
    T.eq('저장한 뒤의 알림 글', (await T.notes(p)).pop(), '하위 페이지 빵집 예약에 저장했습니다.');
    let log = T.srv.state.conf;
    const post = log.find((r) => r.m === 'POST' && r.p === '/rest/api/content');
    const sent = JSON.parse(post.body);
    T.eq('하위 페이지를 만드는 요청', [post.token, /application\/json/.test(post.type), sent.type, sent.title, sent.space, sent.ancestors, sent.body.storage.representation], ['no-check', true, 'page', '빵집 예약', { key: 'DOC' }, [{ id: '100' }], 'storage']);
    T.eq('하위 페이지 본문: ]]>에서 CDATA를 둘로 나눔', sent.body.storage.value, WRAP_PRE + (tree + '\n## 끝 ]]> 표시\n').split(']]>').join(']]]]><![CDATA[>') + WRAP_POST);
    const att = log.find((r) => r.m === 'POST' && /child\/attachment/.test(r.p));
    T.eq('첨부 파일을 올리는 요청', [att.p, att.token, /multipart\/form-data/.test(att.type)], ['/rest/api/content/200/child/attachment', 'nocheck', true]);
    let pages = await (await fetch(BASE + '/_pages')).json();
    T.eq('첨부 파일 qna_builder_work.json은 defs를 뺀 작업 파일, minorEdit는 true', [pages.att['200'].name, pages.att['200'].minor, JSON.parse(pages.att['200'].data)], ['qna_builder_work.json', 'true', { kind: 'qna-builder', turns: T.TREE.turns, mats: [], cands: [], outs: [] }]);
    T.eq('저장 목록에 추가하고 지금 연 저장 단위로 표시', [await T.texts(p, '#qb .qb-savelist button'), await T.text(p, '#qb .qb-savelist button.qb-cur')], [['회의록', '손으로 감싼 트리', '빵집 예약'], '빵집 예약']);
    T.has('상태 줄', await T.text(p, '#qb .qb-status'), '빵집 예약 · 저장함');
    await T.shot(p, 'conf_04_saved');
    // 다시 저장: 판 번호를 하나 올림, 첨부 파일의 새 판
    await p.click(T.btn('정의 삭제')); await p.click('#qb [data-k=d-del]');
    T.srv.state.conf.length = 0;
    await p.keyboard.press('Control+s');
    await p.waitForFunction(() => document.querySelector('#qb [data-k=save]').textContent === '저장');
    const put = T.srv.state.conf.find((r) => r.m === 'PUT');
    T.eq('다시 저장할 때 판 번호를 하나 올림', [put.p, put.token, JSON.parse(put.body).version, JSON.parse(put.body).body.storage.value], ['/rest/api/content/200', 'no-check', { number: 2 }, WRAP_PRE + tree + WRAP_POST]);
    T.ok('같은 이름의 첨부 파일은 새 판으로', T.srv.state.conf.some((r) => r.m === 'POST' && r.p === '/rest/api/content/200/child/attachment/att200/data'), T.srv.state.conf.map((r) => r.m + ' ' + r.p));
    pages = await (await fetch(BASE + '/_pages')).json();
    T.eq('첨부 파일의 판', pages.att['200'].version, 2);
    // 409, 403, 400, 500, 닿지 못함
    const fails = [[409, '다른 사람이 이 하위 페이지를 먼저 저장했습니다. 왼쪽 목록에서 하위 페이지를 다시 연 뒤 고쳐 주세요.'], [403, 'Confluence가 막았습니다. 이 페이지 아래에 페이지를 만들고 고칠 권한이 있는지 확인해 주세요.'], [401, 'Confluence가 막았습니다. 이 페이지 아래에 페이지를 만들고 고칠 권한이 있는지 확인해 주세요.'], [400, 'Confluence가 받지 않았습니다. 같은 제목의 페이지가 이미 있으면 최상위 정의의 정의 이름을 바꾼 뒤 저장해 주세요.'], [500, 'Confluence에서 읽거나 쓰지 못했습니다 (500).']];
    for (const [status, want] of fails) {
      await T.pick(p, 1); await p.click(T.btn('+ 정의 문장')); await p.keyboard.type('더 적은 글 ' + status); await p.keyboard.press('Enter');
      await fetch(BASE + '/_fail?status=' + status);
      await p.click('#qb [data-k=save]');
      await p.waitForFunction((n) => document.querySelectorAll('#qb .qb-err').length > n, (await T.errs(p)).length);
      T.eq('Confluence가 ' + status + '로 답함', (await T.errs(p)).pop(), want);
      T.eq('저장하지 못하면 저장 ●', await T.text(p, '#qb [data-k=save]'), '저장 ●');
    }
    await fetch(BASE + '/_fail?status=0');
    // 다른 사람이 먼저 저장 (판 번호가 맞지 않음)
    await fetch(BASE + '/_pages').then((r) => r.json());
    T.srv.state.confPages['200'].version = 7;
    await p.click('#qb [data-k=save]');
    await p.waitForFunction((n) => document.querySelectorAll('#qb .qb-err').length > n, (await T.errs(p)).length);
    T.eq('판 번호가 맞지 않으면 409', (await T.errs(p)).pop(), fails[0][1]);
    // 하위 페이지 열기: 저장 안 한 변경
    await p.click('#qb [data-k=unit-200]');
    T.eq('저장 안 한 변경이 있으면', await T.text(p, '#qb [data-k=unit-200]'), '저장 안 한 변경을 버리려면 한 번 더');
    await p.click('#qb [data-k=unit-200]');
    await p.waitForFunction(() => /열었습니다/.test((Array.from(document.querySelectorAll('#qb .qb-note')).pop() || {}).textContent || ''));
    let w = await T.work(p, 'qna-builder-v1:100');
    T.eq('하위 페이지를 엶: 본문의 정의 트리와 첨부 파일의 작업', [(await T.notes(p)).pop(), w.defs.length, w.turns, w.unit.id, w.unit.version], ['하위 페이지 빵집 예약을 열었습니다.', 3, T.TREE.turns, '200', 7]);
    await T.pick(p, 1); await p.click(T.btn('+ 정의 문장')); await p.keyboard.type('다시 연 뒤 적은 글'); await p.keyboard.press('Enter');
    await p.click('#qb [data-k=save]');
    await p.waitForFunction(() => document.querySelector('#qb [data-k=save]').textContent === '저장');
    T.eq('다시 연 뒤에는 저장', T.srv.state.confPages['200'].version, 8);
    // 손으로 감싼 하위 페이지: 감싼 모양을 그대로 두고 정의 트리 글만 교체, 새 하위 페이지에도 같은 감싼 모양
    await p.click('#qb [data-k=unit-102]');
    await p.waitForFunction(() => document.querySelector('#qb .qb-rootname').textContent === '손 트리');
    w = await T.work(p, 'qna-builder-v1:100');
    T.eq('ac:plain-text-body 가운데 정의 이름 줄로 시작하는 글을 정의 트리 글로', w.defs, [[1, '손 트리', ['- 손으로 만든 [정의 문장](#없는)']], [2, '아래 정의', ['- 둘째 정의 문장']]]);
    await T.pick(p, 1); await p.click(T.btn('+ 정의 문장')); await p.keyboard.type('셋째'); await p.keyboard.press('Enter');
    await p.click('#qb [data-k=save]');
    await p.waitForFunction(() => document.querySelector('#qb [data-k=save]').textContent === '저장');
    const HAND_PRE = '<ac:structured-macro ac:name="numbered-headings-x"><ac:parameter ac:name="number-format">decimal</ac:parameter><ac:rich-text-body><ac:structured-macro ac:name="md" ac:schema-version="1"><ac:plain-text-body><![CDATA[';
    T.eq('감싼 모양을 그대로 두고 정의 트리 글만 교체', T.srv.state.confPages['102'].body, HAND_PRE + '# 손 트리\n- 손으로 만든 [정의 문장](#없는)\n\n## 아래 정의\n- 둘째 정의 문장\n- 셋째\n' + WRAP_POST);
    await p.click('#qb [data-k=newtree]');
    T.eq('새 정의 트리', (await T.work(p, 'qna-builder-v1:100')).defs.length, 0);
    await p.click(T.btn('+ 최상위 정의')); await p.keyboard.type('새 트리'); await p.keyboard.press('Enter');
    await p.click('#qb [data-k=save]');
    await p.waitForFunction(() => document.querySelector('#qb [data-k=save]').textContent === '저장');
    const made = Object.values(T.srv.state.confPages).find((x) => x.title === '새 트리');
    T.eq('그 뒤에 만드는 새 하위 페이지에도 같은 감싼 모양', made.body, HAND_PRE + '# 새 트리\n' + WRAP_POST);
    // 같은 제목
    await p.click('#qb [data-k=newtree]');
    await p.click(T.btn('+ 최상위 정의')); await p.keyboard.type('회의록'); await p.keyboard.press('Enter');
    await p.click('#qb [data-k=save]');
    await p.waitForFunction((n) => document.querySelectorAll('#qb .qb-err').length > n, (await T.errs(p)).length);
    T.eq('같은 제목의 페이지가 이미 있으면', (await T.errs(p)).pop(), fails[3][1]);
    // 매크로 없이 제목과 목록으로 적힌 하위 페이지
    await p.click('#qb [data-k=unit-101]'); await p.click('#qb [data-k=unit-101]');
    await p.waitForFunction(() => document.querySelector('#qb .qb-rootname').textContent === '회의 결과');
    w = await T.work(p, 'qna-builder-v1:100');
    T.eq('본문의 제목을 정의 이름으로, 목록의 항목을 정의 문장으로, 제목의 단계를 정의 트리 레벨로', w.defs, [[1, '회의 결과', ['- 예약은 전화로 받는다', '- 빵은 아침에 굽는다']], [2, '다음 회의', ['- 다음 달 첫 주']]]);
    await T.pick(p, 0); await p.click(T.btn('+ 정의 문장')); await p.keyboard.type('더한 글'); await p.keyboard.press('Enter');
    await p.click('#qb [data-k=save]');
    await p.waitForFunction(() => document.querySelector('#qb [data-k=save]').textContent === '저장');
    T.ok('감싸지 않은 하위 페이지를 저장하면 기억한 감싼 모양으로', T.srv.state.confPages['101'].body.startsWith(HAND_PRE + '# 회의 결과\n'), T.srv.state.confPages['101'].body);
    await T.done(p, '하위 페이지 저장');

    // 공간의 키를 매크로가 놓인 페이지에서 확인 (meta가 없는 페이지), 기억한 감싼 모양이 없으면 새로 적는 글
    T.srv.seedConf();
    const q = await T.open(browser, { url: T.CONF + '&how=ajs', workKey: 'qna-builder-v1:100', work: T.TREE });
    await q.waitForSelector('#qb .qb-savelist button');
    await q.click('#qb [data-k=save]').catch(() => {});
    await q.click(T.btn('고치기')); await T.pick(q, 0); await q.click(T.btn('+ 정의 문장')); await q.keyboard.type('글'); await q.keyboard.press('Enter');
    await q.click('#qb [data-k=save]');
    await q.waitForFunction(() => /저장했습니다/.test((Array.from(document.querySelectorAll('#qb .qb-note')).pop() || {}).textContent || ''));
    T.ok('공간의 키를 매크로가 놓인 페이지에서 확인', T.srv.state.conf.some((r) => r.m === 'GET' && r.p === '/rest/api/content/100?expand=space'), T.srv.state.conf.map((r) => r.m + ' ' + r.p));
    T.eq('공간의 키', Object.values(T.srv.state.confPages).find((x) => x.title === '빵집 예약').space, 'DOC');
    // Confluence에 닿지 못함
    await q.waitForFunction(() => document.querySelector('#qb [data-k=save]').textContent === '저장');
    await q.route('**/rest/api/content/**', (route) => route.abort());
    await T.pick(q, 0); await q.click(T.btn('+ 정의 문장')); await q.keyboard.type('글 둘'); await q.keyboard.press('Enter');
    await q.click('#qb [data-k=save]');
    await q.waitForFunction(() => document.querySelectorAll('#qb .qb-err').length > 0);
    T.eq('Confluence에 닿지 못하면', await T.errs(q), ['Confluence에 닿지 못했습니다.']);
    await T.done(q, '하위 페이지 저장 (meta 없음)');
  },

  async 'Confluence 화면 행동'(browser, T) {
    const p = await T.open(browser, { url: T.CONF, workKey: 'qna-builder-v1:100' });
    await T.say(p, '행동해: Confluence 페이지 읽기 | 101 ;; Confluence 페이지 읽기 | 다른 공간의 글 ;; Confluence 페이지 읽기 | 999 ;; Confluence 페이지 읽기 | 없는 제목 ;; Confluence 하위 페이지 목록 ;; Confluence 하위 페이지 목록 | 101 ;; Confluence 검색 | 빵집 ;; Confluence 검색 | 어디에도없는말');
    T.eq('지금 수행할 수 있는 화면 행동의 도구', T.lastReq().body.tools.slice(3).map((x) => x.function), [
      { name: 'read_url', description: '이 Confluence의 페이지와 이 화면이 읽을 수 있는 주소를 읽는다', parameters: { type: 'object', properties: { url: { type: 'string', description: '주소' } }, required: ['url'] } },
      { name: 'read_confluence_page', description: '이 Confluence의 페이지 본문을 읽는다', parameters: { type: 'object', properties: { page: { type: 'string', description: '페이지 id 또는 제목' } }, required: ['page'] } },
      { name: 'list_confluence_children', description: '하위 페이지의 id와 제목을 받는다', parameters: { type: 'object', properties: { page_id: { type: 'string', description: '페이지 id. 비우면 이 페이지' } } } },
      { name: 'search_confluence', description: '이 Confluence에서 그 말이 든 페이지의 id와 제목을 받는다', parameters: { type: 'object', properties: { query: { type: 'string', description: '찾을 말' } }, required: ['query'] } },
      { name: 'check_definition_tree', description: '정의 트리 점검 도구의 제안을 받는다', parameters: { type: 'object', properties: {} } }]);
    T.ok('본체의 프롬프트는 도구로 내는 답', T.lastInput().includes('#### 도구로 내는 답\n') && !T.lastInput().includes('구역으로 내는 답\n'));
    const res = T.results();
    const w = await T.work(p, 'qna-builder-v1:100');
    T.eq('Confluence 페이지 읽기: 자료 이름', w.mats.map((m) => m[0]), ['Confluence 페이지 회의록', 'Confluence 페이지 다른 공간의 글']);
    T.ok('본문에서 글만', /회의 결과/.test(w.mats[0][1]) && /예약은 전화로 받는다/.test(w.mats[0][1]) && !/<h1|<li/.test(w.mats[0][1]), w.mats[0][1]);
    T.ok('Markdown 매크로 안의 글은 그대로', w.mats[1][1].includes('# 마크다운 <제목>\n- 항목 > 하나') && w.mats[1][1].includes('검색에 걸리는 빵집 글'), w.mats[1][1]);
    T.eq('결과', [res[0], res[2], res[3], res[4], res[5], res[6], res[7]], ['읽어서 사용자의 자료 「Confluence 페이지 회의록」에 넣었습니다 (' + w.mats[0][1].length + '자).', '그런 Confluence 페이지를 찾지 못했습니다.', '그런 Confluence 페이지를 찾지 못했습니다.', '101 | 회의록\n102 | 손으로 감싼 트리', '(하위 페이지 없음)', '150 | 다른 공간의 글', '(찾은 페이지 없음)']);
    // URL 읽기: 같은 Confluence의 페이지 주소
    await T.say(p, '행동해: URL 읽기 | http://localhost:8823/wiki/pages/viewpage.action?pageId=101 ;; URL 읽기 | http://localhost:8823/wiki/display/DOC/회의록 ;; URL 읽기 | http://localhost:8820/doc.txt ;; URL 읽기 | http://localhost:8824/x ;; URL 읽기 | http://localhost:8820/missing ;; URL 읽기 | 주소가 아닌 글');
    const r2 = T.results();
    T.ok('같은 Confluence의 페이지 주소는 Confluence 페이지 읽기로', /「Confluence 페이지 회의록」/.test(r2[0]) && /「Confluence 페이지 회의록」/.test(r2[1]), r2.slice(0, 2));
    T.eq('URL 읽기의 결과', r2.slice(2), ['읽어서 사용자의 자료 「http://localhost:8820/doc.txt」에 넣었습니다 (15자).', '이 화면에서는 읽을 수 없는 주소입니다. 읽어 주는 MCP 도구가 있으면 그 도구를 쓰고, 없으면 사용자에게 내용을 붙여 달라고 하세요.', '주소가 404로 답했습니다.', '주소가 아닙니다.']);
    // 읽지 못함
    await p.route('**/rest/api/content/**', (route) => route.fulfill({ status: 500, body: 'x' }));
    await T.say(p, '행동해: Confluence 페이지 읽기 | 101');
    T.eq('읽지 못하면', T.results()[0], 'Confluence에서 읽지 못했습니다 (500).');
    await T.done(p, 'Confluence 화면 행동');
    // 20만 자
    const q = await T.open(browser);
    await T.say(q, '행동해: URL 읽기 | http://localhost:8820/big.txt');
    T.eq('20만 자를 넘으면', T.results()[0], '읽어서 사용자의 자료 「http://localhost:8820/big.txt」에 넣었습니다 (200010자, 앞의 200000자만).');
    T.eq('자료 하나에 20만 자까지', (await T.work(q)).mats[0][1].length, 200000);
    await T.say(q, '행동해: 정의 트리 점검');
    T.eq('정의가 없으면', T.results()[0], '정의가 없습니다.');
    T.eq('웹 페이지 파일에서는 Confluence 행동의 도구를 주지 않음', T.toolNames().slice(3), ['read_url', 'check_definition_tree']);
    await q.context().close();
  }
};
