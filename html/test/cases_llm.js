// 문답 진행, LLM과 주고받는 글, 화면의 도구, LLM 답 읽기, 화면 행동, LLM 연결, MCP, 오류 알림, 자료 붙이기, 점검, Claude 안 화면
const fs = require('fs');
const path = require('path');
const { execFileSync } = require('child_process');
const ROOT = path.resolve(__dirname, '..', '..');
const SECTIONS = ['사용자의 자료', '문답', '정의 트리', '고유어 후보', '지금의 빌드 산출물', '정의 트리 점검 도구의 제안', '사용자의 말'];
// 프롬프트: 문답 빌더 프롬프트 뒤에 LLM과 주고받는 글과 그 아래 정의를 그대로 붙인 글. Claude 밖 화면과 Claude 안 화면이 같은 글을 쓴다
function prompt() {
  return execFileSync('python3', ['-c', 'import sys\nsys.path.insert(0, "definition-tree")\nimport tree\nsys.stdout.write(tree.attach(tree.read("qna-builder"), tree.subtree(tree.read("qna-builder-html"), "LLM과 주고받는 글")))'], { cwd: ROOT, encoding: 'utf8' });
}
// LLM 입력에서 프롬프트 뒤의 구역들
function tail(input, promptText) { return input.slice(promptText.replace(/\s+$/, '').length); }

module.exports = {
  async '보내기와 LLM 입력과 LLM 답 읽기'(browser, T) {
    const p = await T.open(browser);
    const P = prompt();
    await p.fill('#qb .qb-say', '  빵집 예약을 정리하고 싶어  ');
    await p.press('#qb .qb-say', 'Enter');
    T.eq('보내면 말 적는 칸을 비움', await p.inputValue('#qb .qb-say'), '');
    await T.idle(p);
    let input = T.lastInput();
    T.ok('LLM 입력은 문답 빌더 프롬프트와 LLM과 주고받는 글로 시작', input.startsWith(P.replace(/\s+$/, '') + '\n\n===사용자의 자료===\n'), input.slice(0, 80));
    T.ok('프롬프트는 문답 빌더의 정의 트리로 시작', P.startsWith(execFileSync('python3', ['-c', 'import sys\nsys.path.insert(0, "definition-tree")\nimport tree\nsys.stdout.write(tree.read(sys.argv[1]) + "\\n")', 'qna-builder'], { cwd: ROOT, encoding: 'utf8' }).replace(/\s+$/, '')));
    T.has('프롬프트 뒤에 LLM과 주고받는 글', P, 'LLM과 주고받는 글\n');
    T.ok('프롬프트의 LLM 답은 도구 호출 하나의 방식: 구역으로 내는 답과 그 아래 정의는 없음', P.includes('### LLM 답\n') && P.includes('write_definitions') && !/# (구역으로 내는 답|도구로 내는 답|말 구역|정의 구역|고유어 후보 답 구역|행동 구역|빌드 산출물 구역|할 수 있는 행동 구역|행동의 결과 구역)\n/.test(P) && !P.includes('===말===') && !P.includes('===정의==='));
    input = String(T.reqs('빵집 예약을 정리하고 싶어')[0].body.messages[0].content);
    let t = tail(input, P);
    T.eq('일곱 구역의 차례', t.match(/^===[^=\n]+===$/gm), SECTIONS.map((s) => '===' + s + '==='));
    T.eq('빈 구역은 (없음), 구역 사이에 빈 줄 하나, 이번 말도 문답의 끝에', t, '\n\n===사용자의 자료===\n(없음)\n\n===문답===\n사용자: 빵집 예약을 정리하고 싶어\n\n===정의 트리===\n(없음)\n\n===고유어 후보===\n(없음)\n\n===지금의 빌드 산출물===\n(없음)\n\n===정의 트리 점검 도구의 제안===\n(없음)\n\n===사용자의 말===\n빵집 예약을 정리하고 싶어\n');
    // 화면의 도구와 도구 호출 수행
    const first = T.reqs('빵집 예약을 정리하고 싶어');
    // 수행한 도구 호출이 있는 보내기의 빈 답은 차례의 끝이어서 다시 보내지 않는다
    T.eq('도구를 부른 답 뒤에 다시 질문, 그 뒤의 빈 답에는 다시 보내지 않음', first.length, 2);
    T.eq('tools의 차례: 정의 쓰기, 고유어 후보, 빌드 산출물, 지금 수행할 수 있는 화면 행동', T.toolNames(first[0]), ['write_definitions', 'suggest_terms', 'write_build_output', 'read_url', 'check_definition_tree']);
    T.eq('tool_choice를 적지 않음', 'tool_choice' in first[0].body, false);
    T.eq('도구 하나의 모양', first[0].body.tools.map((x) => [x.type, Object.keys(x), Object.keys(x.function), x.function.parameters.type]), Array(5).fill(['function', ['type', 'function'], ['name', 'description', 'parameters'], 'object']));
    T.eq('정의 쓰기 도구', T.tool('write_definitions', first[0]), { name: 'write_definitions', description: '이번에 작성하거나 수정한 정의를 정의 트리에 반영한다. 정의를 추가, 수정, 이동, 삭제할 때마다 부른다. 답의 글에만 적은 정의는 반영되지 않는다. 고치지 않은 정의는 넣지 않는다.', parameters: { type: 'object', properties: { definitions: { type: 'array', description: '반영할 정의의 목록. 위 정의를 아래 정의보다 먼저 적는다', items: { type: 'object', properties: {
      name: { type: 'string', description: '정의 이름. 앞에 #을 붙이지 않는다' },
      parent: { type: 'string', description: '바로 위 정의의 정의 이름. 새 정의에는 꼭 적는다. 이미 있는 정의를 다른 정의 아래로 옮길 때도 적는다. 최상위 정의에는 적지 않는다' },
      sentences: { type: 'array', items: { type: 'string' }, description: '이 정의의 정의 문장 전체. 한 항목에 정의 문장 하나. 정의 문장은 명사로 끝낸다. "~다"로 끝내지 않는다. 보기 「손님이 찾아갈 날짜를 선택」. 다른 정의의 정의 이름은 [정의 이름](#정의-이름) 모양의 링크로 적는다. 앞에 - 를 붙이지 않는다. 적으면 이 정의의 정의 문장이 모두 이 목록으로 바뀐다. 생략하면 정의 문장이 그대로 남는다' },
      delete: { type: 'boolean', description: 'true이면 이 정의 하나를 삭제한다' } }, required: ['name'] } } }, required: ['definitions'] } });
    T.eq('고유어 후보 도구', T.tool('suggest_terms', first[0]), { name: 'suggest_terms', description: '정의 문장에서 뽑은 고유어를 고유어 후보로 넘긴다. 사용자가 고유어를 뽑으라고 할 때 부른다. 정의 문장에 쓰인 글자 그대로 적는다.', parameters: { type: 'object', properties: { terms: { type: 'array', description: '고유어 후보의 목록', items: { type: 'object', properties: {
      term: { type: 'string', description: '정의 문장에 쓰인 글자 그대로의 고유어' }, definition: { type: 'string', description: '그 고유어가 쓰인 정의 문장이 속한 정의의 정의 이름' } }, required: ['term'] } } }, required: ['terms'] } });
    T.eq('빌드 산출물 도구', T.tool('write_build_output', first[0]), { name: 'write_build_output', description: '제작하거나 수정한 빌드 산출물 파일 하나를 넘긴다. 파일이 여럿이면 파일마다 한 번씩 부른다. 같은 파일 이름이 이미 있으면 내용이 바뀐다.', parameters: { type: 'object', properties: { filename: { type: 'string', description: '파일 이름' }, content: { type: 'string', description: '파일의 내용 전체' } }, required: ['filename', 'content'] } });
    T.eq('화면 행동의 도구: 설명은 풀이, 인자의 뜻은 값', T.tool('read_url', first[0]), { name: 'read_url', description: '이 화면이 읽을 수 있는 주소를 읽는다. 막힌 주소가 많다', parameters: { type: 'object', properties: { url: { type: 'string', description: '주소' } }, required: ['url'] } });
    T.eq('인자가 없는 도구의 parameters', T.tool('check_definition_tree', first[0]), { name: 'check_definition_tree', description: '정의 트리 점검 도구의 제안을 받는다', parameters: { type: 'object', properties: {} } });
    const m2 = first[1].body.messages;
    T.eq('도구를 부른 답과 결과를 messages의 끝에 추가', m2.map((x) => x.role), ['user', 'assistant', 'tool']);
    T.eq('assistant 글에 content와 tool_calls', [m2[1].content, m2[1].tool_calls.length, m2[1].tool_calls[0].type, m2[1].tool_calls[0].function.name, typeof m2[1].tool_calls[0].function.arguments], ['**빵집 예약**을 최상위 정의로 세웠습니다. 예약은 누가 받나요?', 1, 'function', 'write_definitions', 'string']);
    T.eq('결과는 tool_call_id가 그 호출의 id인 글', m2[2].tool_call_id, m2[1].tool_calls[0].id);
    T.eq('정의 쓰기 도구의 결과: 반영한 수, 항목마다 한 일, 이번에 반영한 정의의 점검 제안', m2[2].content, '정의 3개를 반영했습니다.\n- 빵집 예약 | 추가\n- 예약 주문 | 추가\n- 예약 접수 | 추가\n\n정의 트리 점검 도구의 제안\n- 빵집 예약: 가리키는 정의가 없는 링크 (없는-정의)\n- 빵집 예약: 링크가 빠진 정의 이름 (예약 접수)\n- 예약 주문: 링크가 빠진 정의 이름 (빵집 예약)\n- 예약 접수: 링크가 빠진 정의 이름 (예약 주문)');
    T.ok('다시 물을 때 messages의 첫 글을 새 LLM 입력으로 교체', T.section(String(first[0].body.messages[0].content), '정의 트리') === '(없음)' && T.section(String(m2[0].content), '정의 트리').startsWith('# 빵집 예약\n- 손님이'), T.section(String(m2[0].content), '정의 트리'));
    T.eq('다시 묻는 LLM 입력도 일곱 구역', tail(String(m2[0].content), P).match(/^===[^=\n]+===$/gm).length, 7);
    let w = await T.work(p);
    T.eq('정의 반영: 빈 정의 트리의 첫 정의는 최상위 정의, 새 정의는 parent의 아래에', w.defs, [[1, '빵집 예약', ['- 손님이 [예약 주문](#예약-주문)을 미리 넣는 일', '- 점원이 예약 접수로 주문을 확인', '- 손님이 없는 정의로 가는 [죽은 말](#없는-정의)을 확인']], [2, '예약 주문', ['- 손님이 받을 날과 빵을 적은 주문', '- 빵집 예약의 시작']], [2, '예약 접수', ['- 점원이 예약 주문을 확인하는 일']]]);
    T.eq('문답에 기록', w.turns, [{ who: 'user', text: '빵집 예약을 정리하고 싶어' }, { who: 'builder', text: '**빵집 예약**을 최상위 정의로 세웠습니다. 예약은 누가 받나요?' }]);
    T.eq('사용자의 말은 오른쪽 상자', await p.$eval('#qb .qb-user', (e) => [e.textContent, getComputedStyle(e).alignSelf.replace(/^.*-/, '')]), ['빵집 예약을 정리하고 싶어', 'end']);
    T.eq('문답 빌더의 말은 이름 아래', await T.texts(p, '#qb .qb-builder > *'), ['문답 빌더', '빵집 예약을 최상위 정의로 세웠습니다. 예약은 누가 받나요?']);
    T.eq('**로 감싼 글만 굵게', await T.texts(p, '#qb .qb-builder b'), ['빵집 예약']);
    T.eq('보기만에서는 방금 수정한 정의의 강조 색을 숨김', await p.$eval('#qb [data-k=name-1]', (e) => getComputedStyle(e).color), await p.$eval('#qb .qb-sent', (e) => getComputedStyle(e).color));
    await p.click(T.btn('고치기'));
    T.eq('방금 수정한 정의로 표시', await T.count(p, '#qb .qb-def.qb-recent'), 3);
    T.ok('방금 수정한 정의의 정의 이름은 강조 색', await p.$eval('#qb [data-k=name-1]', (e) => getComputedStyle(e).color === 'rgb(122, 167, 247)'));
    await T.shot(p, 'llm_01_first');

    // 고유어 후보 받기와 생각 걸러 내기
    await p.click(T.btn('고유어를 뽑아봐')); await T.idle(p);
    T.eq('빠른 말은 그대로 보냄', T.said(), '고유어를 뽑아봐');
    input = String(T.reqs('고유어를 뽑아봐')[0].body.messages[0].content);
    T.eq('고유어 후보 도구의 결과', T.results(), ['고유어 후보 3개를 받았습니다. 받지 않은 말은 음 사용자가 고유어를 뽑으라고 했으니 생각해 보면 이 정의 문장에는 여러 낱말이 있다, 없는 낱말, 예약 주문입니다. 정의 문장에 글자 그대로 쓰인 서른 글자 이하의 새 말만 받습니다.']);
    T.eq('다시 묻는 LLM 입력의 고유어 후보 구역', T.section(T.lastInput(), '고유어 후보'), '받을 날 | 예약 주문\n점원 | 예약 접수\n손님 |');
    T.eq('정의 트리 구역', T.section(input, '정의 트리'), '# 빵집 예약\n- 손님이 [예약 주문](#예약-주문)을 미리 넣는 일\n- 점원이 예약 접수로 주문을 확인\n- 손님이 없는 정의로 가는 [죽은 말](#없는-정의)을 확인\n\n## 예약 주문\n- 손님이 받을 날과 빵을 적은 주문\n- 빵집 예약의 시작\n\n## 예약 접수\n- 점원이 예약 주문을 확인하는 일');
    T.eq('문답 구역', T.section(input, '문답'), '사용자: 빵집 예약을 정리하고 싶어\n\n문답 빌더: **빵집 예약**을 최상위 정의로 세웠습니다. 예약은 누가 받나요?\n\n사용자: 고유어를 뽑아봐');
    w = await T.work(p);
    T.eq('고유어 후보: 정의 문장에 글자 그대로 쓰인 것만, 서른 글자까지, 정의 이름 제외, 없는 정의 이름은 비움', w.cands, [['받을 날', '예약 주문'], ['점원', '예약 접수'], ['손님', '']]);
    T.eq('생각은 문답에 넣지 않음', w.turns[3].text, '고유어 후보를 뽑았습니다.');
    T.eq('고유어 후보가 늘면 고유어 후보 탭', await p.getAttribute('#qb [data-k=btab-cands]', 'aria-selected'), 'true');
    T.eq('고유어 후보 탭의 이름', await T.text(p, '#qb [data-k=btab-cands]'), '고유어 후보 3');
    T.eq('고유어 후보의 줄', await p.$eval('#qb .qb-blist .qb-brow', (r) => Array.from(r.children).map((c) => c.textContent)), ['', '받을 날', '예약 주문의 정의 문장에 쓰임', '정의로 세우기', '버리기']);
    T.eq('정의 이름이 없는 고유어 후보의 줄', await T.text(p, '#qb .qb-blist .qb-brow >> nth=2 >> .qb-bextra'), '');
    T.eq('방금 수정한 정의의 표시는 다음 보내기에서 지움', await T.count(p, '#qb .qb-def.qb-recent'), 0);
    await T.shot(p, 'llm_02_cands');
    await p.click('#qb [data-k=cdrop-2]');
    T.eq('버리기', (await T.work(p)).cands.length, 2);
    T.srv.state.llm.length = 0;
    await p.click(T.btn('고유어를 뽑아봐')); await T.idle(p);
    T.eq('고유어 후보 구역', T.section(String(T.srv.state.llm[0].body.messages[0].content), '고유어 후보'), '받을 날 | 예약 주문\n점원 | 예약 접수');
    T.has('이미 고유어 후보인 말은 받지 않은 말로', T.results()[0], '고유어 후보 1개를 받았습니다. 받지 않은 말은 받을 날, 점원, ');
    T.eq('이미 고유어 후보인 고유어는 제외', (await T.work(p)).cands, [['받을 날', '예약 주문'], ['점원', '예약 접수'], ['손님', '']]);

    // 따로 온 생각과 답에 섞인 생각, 진행 표시
    await p.fill('#qb .qb-say', '생각을 섞어 답해 줘'); await p.press('#qb .qb-say', 'Enter');
    T.eq('기다리는 동안 멈추기 단추', await T.text(p, '#qb .qb-send'), '멈추기');
    const seen = await p.evaluate(() => new Promise((res) => { const got = new Set(); window.__full = new Set(); const t = setInterval(() => { const e = document.querySelector('#qb .qb-prog, #qb .qb-wait'); if (e) { window.__full.add(e.textContent); got.add(e.textContent.replace(/\d+초/, 'N초').replace(/ · .*/, ' · ')); } if (document.querySelector('#qb .qb-send').textContent === '보내기') { clearInterval(t); res(Array.from(got)); } }, 3); }));
    T.ok('진행 표시: 생각하고 있습니다', seen.includes('생각하고 있습니다 · '), seen);
    T.ok('진행 표시: 정의를 작성하고 있습니다 · 정의 이름 (N개째)', seen.includes('정의를 작성하고 있습니다 · '), seen);
    T.ok('진행 표시: 첫 name이 다 오기 전', seen.includes('정의를 작성하고 있습니다'), seen);
    T.ok('진행 표시: 답을 받고 있습니다', seen.includes('답을 받고 있습니다'), seen);
    const full = await p.evaluate(() => Array.from(window.__full));
    T.ok('정의 이름은 마지막으로 다 온 name, N은 다 온 name의 수', full.includes('정의를 작성하고 있습니다 · 예약 접수 (1개째)'), full);
    T.ok('도구 호출이 여럿이면 앞선 호출에서 센 수를 합산', full.includes('정의를 작성하고 있습니다 · 예약 주문 (2개째)') && full.includes('정의를 작성하고 있습니다 · 빵집 예약 (3개째)'), full);
    T.eq('정의 문장 없이 온 정의는 그대로', T.results(), ['정의 1개를 반영했습니다.\n- 예약 접수 | 정의 문장 교체', '바뀐 내용이 없습니다. 넘긴 정의 2개가 모두 지금의 정의 트리와 같습니다. 고칠 정의는 sentences에 고친 정의 문장 전체를 적어 다시 불러 주세요.\n- 예약 주문 | 그대로\n- 빵집 예약 | 그대로\n\n정의 트리 점검 도구의 제안\n- 빵집 예약: 가리키는 정의가 없는 링크 (없는-정의)\n- 빵집 예약: 링크가 빠진 정의 이름 (예약 접수)\n- 예약 주문: 링크가 빠진 정의 이름 (빵집 예약)']);
    w = await T.work(p);
    T.eq('생각을 뺀 답', w.turns[w.turns.length - 1].text, '생각을 걸러 낸 답입니다.');
    T.eq('이미 있는 정의에 정의 문장이 함께 오면 정의 문장 전체를 교체', w.defs[2], [2, '예약 접수', ['- 점원이 [예약 주문](#예약-주문)을 확인하는 일', '- 점원이 받을 날을 장부에 기록']]);
    T.eq('내지 않은 정의는 그대로', w.defs.length, 3);
    T.eq('고친 정의만 방금 수정한 정의로 표시', await p.$$eval('#qb .qb-def.qb-recent', (a) => a.map((d) => d.getAttribute('data-def'))), ['2']);
    T.eq('답을 다 받으면 진행 표시를 제거', await T.count(p, '#qb .qb-prog, #qb .qb-wait'), 0);

    // 화면 행동
    await T.say(p, '주소를 읽어 줘');
    T.eq('보내기 한 번에 두 번 질문', T.reqs('주소를 읽어 줘').length, 2);
    input = T.lastInput();
    const n = (await T.work(p)).mats[0][1].length;
    T.eq('화면 행동의 결과를 도구 호출 수행의 결과로', T.results(), ['읽어서 사용자의 자료 「http://localhost:8820/doc.html」에 넣었습니다 (' + n + '자).', 'http와 https 주소만 읽습니다.', '그런 이름의 도구가 없습니다.', '정의 3, 정의 문장 7, 제안 3\n- 빵집 예약: 가리키는 정의가 없는 링크 (없는-정의)\n- 빵집 예약: 링크가 빠진 정의 이름 (예약 접수)\n- 예약 주문: 링크가 빠진 정의 이름 (빵집 예약)']);
    T.eq('Claude 밖 화면의 LLM 입력에는 행동의 구역이 없음', [T.section(input, '할 수 있는 행동'), T.section(input, '행동의 결과')], [null, null]);
    w = await T.work(p);
    T.eq('읽은 글을 사용자의 자료에: 스크립트와 꾸밈 규칙을 뺀 글', w.mats[0][0], 'http://localhost:8820/doc.html');
    T.ok('읽은 글', w.mats[0][1].includes('예약은 전날 오후 6시까지 받는다.') && !/숨긴글|color/.test(w.mats[0][1]), w.mats[0][1]);
    T.eq('사용자의 자료 구역', T.section(input, '사용자의 자료'), '자료 이름: http://localhost:8820/doc.html\n' + w.mats[0][1].replace(/\s+$/, ''));
    T.eq('LLM의 말들을 빈 줄로 이어 말 하나로', w.turns[w.turns.length - 1].text, '주소를 읽어 보겠습니다.\n\n읽은 글에 따르면 예약은 전날 오후 6시까지 받습니다.');
    T.eq('행동의 알림 글', (await T.notes(p)).slice(-3), ['행동: URL 읽기 http://localhost:8820/doc.html', '행동: URL 읽기 ftp://x/y', '행동: 정의 트리 점검']);
    T.ok('알림 글은 가운데의 작고 흐린 글씨', await p.$eval('#qb .qb-note', (e) => { const c = getComputedStyle(e); return c.textAlign === 'center' && parseFloat(c.fontSize) < 13; }));
    T.eq('사용자의 자료 수와 이름', [await T.text(p, '#qb .qb-matn'), await p.$eval('#qb .qb-chip', (e) => e.title)], ['사용자의 자료 1', 'http://localhost:8820/doc.html (' + n + '자)']);
    T.ok('알림 글은 문답과 LLM 입력에 넣지 않음', !input.includes('행동: URL 읽기 http') && !w.turns.some((x) => x.text.startsWith('행동:')));
    await p.click('#qb .qb-chip button');
    T.eq('×로 자료를 제외', (await T.work(p)).mats.length, 0);

    T.srv.state.llm.length = 0;
    let notes0 = (await T.notes(p)).length;
    await T.say(p, '행동을 되풀이해 줘');
    T.eq('보내기 한 번에 여덟 번까지 질문', T.srv.state.llm.length, 8);
    T.eq('여덟 번째 답의 도구 호출까지 수행한 뒤 다시 묻지 않고 알림 글', (await T.notes(p)).slice(notes0), Array(8).fill('행동: 정의 트리 점검').concat(['행동을 여덟 번 되풀이해 멈췄습니다.']));
    w = await T.work(p);
    T.eq('받은 LLM의 말이 없으면', w.turns[w.turns.length - 1].text, '정의 트리를 고쳤습니다.');
    T.eq('결과를 모두 차례대로 유지', T.srv.state.llm[7].body.messages.map((x) => x.role).join(' '), 'user' + ' assistant tool'.repeat(7));
    // 화면 행동은 LLM 답 하나에서 여덟 개까지, 꼭 있어야 하는 인자, JSON이 아닌 인자
    notes0 = (await T.notes(p)).length;
    await T.say(p, '도구로: ' + Array(9).fill('check_definition_tree {}').join(' ;; ') + ' ;; read_url {} ;; read_url {틀린 ;; write_build_output {"filename":"a.txt"} ;; check_definition_tree ;; read_folder_file {"path":"x"}');
    let r = T.results();
    T.eq('아홉째부터의 화면 행동 도구 호출', [r.slice(0, 8).every((x) => x.startsWith('정의 3, 정의 문장 7, 제안 3')), r[8], (await T.notes(p)).slice(notes0).length], [true, '한 번에 여덟 개까지만 수행합니다.', 8]);
    T.eq('꼭 있어야 하는 인자가 빠짐, 인자가 JSON이 아님, 인자의 글이 비면 빈 객체, 지금 수행할 수 없는 화면 행동의 도구', r.slice(9), ['url 값이 없습니다.', '인자가 JSON으로 읽히지 않아 수행하지 않았습니다. 인자 전체를 JSON 객체 하나로 고쳐 같은 도구를 다시 불러 주세요.', 'content 값이 없습니다.', '한 번에 여덟 개까지만 수행합니다.', '그런 이름의 도구가 없습니다.']);
    T.eq('tool_calls와 함께 온 답의 글도 LLM의 말', (await T.work(p)).turns.pop().text, '도구를 부릅니다.\n\n도구를 마쳤습니다.');

    // 빌드 산출물 받기
    await T.say(p, '빌드 산출물을 제작해 줘');
    T.eq('빌드 산출물 도구의 결과', T.results(), ['빌드 산출물 「예약_안내.md」을 받았습니다 (27자).', '빌드 산출물 「규칙.txt」을 받았습니다 (11자).', '파일 이름이나 내용이 비어 받지 못했습니다.']);
    w = await T.work(p);
    T.eq('빌드 산출물: 파일 이름의 앞뒤 표시를 떼고, 감싼 백틱 줄을 떼고, 끝에 줄바꿈 하나만', w.outs, [['예약_안내.md', '# 예약 안내\n\n===말===\n이 줄도 내용이다\n'], ['규칙.txt', '전날 오후 6시까지\n']]);
    T.eq('빌드 산출물을 받으면 빌드 산출물 탭', [await p.getAttribute('#qb [data-k=tab-outs]', 'aria-selected'), await T.text(p, '#qb [data-k=tab-outs]')], ['true', '빌드 산출물 2']);
    T.eq('빌드 산출물마다 파일 이름, 내보내기, 삭제, 내용', await p.$$eval('#qb .qb-out', (a) => Array.from(a[1].querySelectorAll('.qb-outname, button, .qb-pre')).map((c) => c.textContent)), ['규칙.txt', '내보내기', '삭제', '전날 오후 6시까지\n']);
    T.ok('내용은 폭이 같은 글씨로 화면 높이의 60%까지', await p.$eval('#qb .qb-pre', (e) => { const c = getComputedStyle(e); return /mono/i.test(c.fontFamily) && Math.abs(parseFloat(c.maxHeight) - 0.6 * 820) < 1; }));
    T.eq('빌드 산출물 탭을 연 동안 내보내기와 복사를 숨김', await T.texts(p, '#qb .qb-files button'), ['저장 ●', '가져오기', '새로 시작']);
    await T.shot(p, 'llm_03_outs');
    const dl = p.waitForEvent('download');
    await p.click('#qb [data-k=oexp-0]');
    const d = await dl;
    T.eq('빌드 산출물 내보내기', [await T.dlName(p), fs.readFileSync(await d.path(), 'utf8')], ['예약_안내.md', '# 예약 안내\n\n===말===\n이 줄도 내용이다\n']);
    T.srv.state.llm.length = 0;
    await T.say(p, '빌드 산출물을 제작해 줘');
    T.has('지금의 빌드 산출물 구역', String(T.srv.state.llm[0].body.messages[0].content), '\n\n===지금의 빌드 산출물===\n파일 이름: 예약_안내.md\n# 예약 안내\n\n===말===\n이 줄도 내용이다\n\n파일 이름: 규칙.txt\n전날 오후 6시까지\n\n===정의 트리 점검 도구의 제안===\n');
    T.eq('같은 파일 이름은 내용을 교체', (await T.work(p)).outs.length, 2);
    await p.click('#qb [data-k=odel-0]');
    T.eq('삭제', (await T.work(p)).outs.map((o) => o[0]), ['규칙.txt']);
    await p.click('#qb [data-k=odel-0]');
    T.eq('빌드 산출물이 없을 때의 글', await T.text(p, '#qb .qb-outs .qb-none'), '아직 빌드 산출물이 없습니다. 문답에서 만들 것을 말하거나 명령 창에서 빌드 산출물 제작을 고르세요. 가져오기로 파일을 넣을 수도 있습니다.');
    await p.click('#qb [data-k=tab-tree]');

    // 도구 호출 없이 글만 온 답, 옮기기, 정의로 세우기, 삭제
    T.srv.state.llm.length = 0;
    await T.say(p, '구역 없이 답해 줘');
    w = await T.work(p);
    T.eq('tool_calls가 없으면 답의 글을 LLM의 말로 받고 다시 묻지 않음', [w.turns[w.turns.length - 1].text, T.srv.state.llm.length], ['구역 줄 없이 답합니다. [정의 트리](#정의-트리)를 보세요.', 1]);
    T.eq('문답 빌더의 말에 든 링크는 가리키는 말만', (await T.texts(p, '#qb .qb-builder .qb-msgtext')).pop(), '구역 줄 없이 답합니다. 정의 트리를 보세요.');
    await p.click('#qb [data-k=btab-cands]');
    await p.click('#qb [data-k=cup-0]'); await T.idle(p);
    T.eq('정의로 세우기', T.said(), '고유어 후보 「받을 날」를 정의로 세워 줘.');
    w = await T.work(p);
    T.eq('새 정의는 낸 바로 위 정의의 아래 정의들 맨 뒤에, 다음 정의 트리 레벨로', w.defs.map((x) => [x[0], x[1]]), [[1, '빵집 예약'], [2, '예약 주문'], [3, '받을 날'], [2, '예약 접수']]);
    T.eq('정의로 선 고유어를 고유어 후보에서 제외', w.cands.map((c) => c[0]), ['점원', '손님']);
    await T.say(p, '예약 주문을 옮겨 줘');
    w = await T.work(p);
    T.eq('이미 있는 정의를 다른 정의의 아래에 내면 아래 정의와 함께 이동', w.defs.map((x) => [x[0], x[1]]), [[1, '빵집 예약'], [2, '예약 접수'], [3, '예약 주문'], [4, '받을 날']]);
    T.eq('옮긴 정의의 정의 문장은 그대로, 결과는 이동', [w.defs[2][2].length, T.results()[0].split('\n').slice(0, 2)], [2, ['정의 1개를 반영했습니다.', '- 예약 주문 | 이동']]);
    await T.say(p, '지워 줘');
    w = await T.work(p);
    T.eq('delete: 그 정의 하나만 삭제하고 최상위 정의는 유지', w.defs.map((x) => [x[0], x[1]]), [[1, '빵집 예약'], [2, '예약 주문'], [3, '받을 날']]);
    T.eq('삭제의 결과', T.results(), ['정의 2개를 반영했습니다.\n- 예약 접수 | 삭제\n- 빵집 예약 | 그대로']);
    await p.click(T.btn('되돌리기'));
    T.eq('되돌리기의 까닭은 사용자가 보낸 말의 앞부분', [(await T.notes(p)).pop(), (await T.work(p)).defs.length], ['되돌렸습니다: 지워 줘', 4]);
    await T.done(p, '보내기');
  },

  async '정의 쓰기 도구와 약한 모델의 실수 받아 주기'(browser, T) {
    for (const stream of [true, false]) {
      const tag = stream ? '조금씩 받기' : '한 번에 받기';
      const p = await T.open(browser, { cfg: { stream }, work: T.TREE });
      const defs = async () => (await T.work(p)).defs;
      const write = async (list) => { await T.say(p, '도구로: write_definitions ' + JSON.stringify({ definitions: list })); return T.results()[0]; };
      // 추가
      let r = await write([{ name: '예약 확정', parent: '예약 접수', sentences: ['점원이 손님에게 예약을 알리는 일', '예약 접수의 끝'] }, { name: '확정 문자', parent: '예약 확정', sentences: ['점원이 보내는 문자'] }]);
      T.eq(tag + ' 추가: parent의 정의를 앞선 항목까지 반영한 정의 트리에서 탐색', [(await defs()).map((d) => [d[0], d[1]]), r.split('\n').slice(0, 3)], [[[1, '빵집 예약'], [2, '예약 주문'], [2, '예약 접수'], [3, '예약 확정'], [4, '확정 문자']], ['정의 2개를 반영했습니다.', '- 예약 확정 | 추가', '- 확정 문자 | 추가']]);
      T.has(tag + ' 이번에 반영한 정의의 점검 제안만', r, '\n\n정의 트리 점검 도구의 제안\n- 예약 확정: 어느 정의 문장에도 쓰이지 않은 정의 이름\n- 예약 확정: 링크가 빠진 정의 이름 (예약 접수)\n- 확정 문자: 어느 정의 문장에도 쓰이지 않은 정의 이름');
      T.ok(tag + ' 반영하지 않은 정의의 점검 제안은 제외', !r.includes('- 빵집 예약:'), r);
      // 정의 문장 교체
      r = await write([{ name: '확정 문자', sentences: ['점원이 예약 확정에 보내는 문자', '손님이 받는 문자'] }]);
      T.eq(tag + ' 정의 문장 교체', [(await defs())[4][2], r.split('\n')[1]], [['- 점원이 예약 확정에 보내는 문자', '- 손님이 받는 문자'], '- 확정 문자 | 정의 문장 교체']);
      r = await write([{ name: '확정 문자', sentences: ['점원이 예약 확정에 보내는 문자', '손님이 받는 문자'] }, { name: '예약 주문', sentences: [] }]);
      T.eq(tag + ' 같은 정의 문장과 빈 sentences는 그대로', r.split('\n').slice(0, 3), ['바뀐 내용이 없습니다. 넘긴 정의 2개가 모두 지금의 정의 트리와 같습니다. 고칠 정의는 sentences에 고친 정의 문장 전체를 적어 다시 불러 주세요.', '- 확정 문자 | 그대로', '- 예약 주문 | 그대로']);
      // 이동
      r = await write([{ name: '예약 확정', parent: '예약 주문', sentences: ['점원이 손님에게 예약을 알리는 일'] }]);
      T.eq(tag + ' 이동: 아래 정의와 함께 새 바로 위 정의의 아래 정의들 맨 뒤로, 한 일을 , 로 이음', [(await defs()).map((d) => [d[0], d[1]]), r.split('\n')[1]], [[[1, '빵집 예약'], [2, '예약 주문'], [3, '예약 확정'], [4, '확정 문자'], [2, '예약 접수']], '- 예약 확정 | 정의 문장 교체, 이동']);
      r = await write([{ name: '예약 주문', parent: '확정 문자' }, { name: '빵집 예약', parent: '예약 접수' }, { name: '예약 확정', parent: '예약 주문' }]);
      T.eq(tag + ' 자기 아래 정의의 밑으로 가라는 정의와 최상위 정의와 이미 그 아래에 있는 정의는 제자리', [(await defs()).map((d) => d[1]), r.split('\n').slice(1, 4)], [['빵집 예약', '예약 주문', '예약 확정', '확정 문자', '예약 접수'], ['- 예약 주문 | 그대로', '- 빵집 예약 | 그대로', '- 예약 확정 | 그대로']]);
      // 못 찾는 parent
      r = await write([{ name: '예약 장부', parent: '없는 정의', sentences: ['점원이 적는 장부'] }, { name: '받을 날', parent: '어디', sentences: ['손님이 빵을 받는 날'] }, { name: '예약 접수', parent: '없는 위' }, { name: '빵집 예약', parent: '없는 위' }]);
      T.eq(tag + ' 못 찾는 parent: 바로 위 정의 없이 온 정의로 처리하고 줄 끝에 놓은 자리를 알림', r.split('\n').slice(0, 5), ['정의 4개를 반영했습니다.', '- 예약 장부 | 추가 | 바로 위 정의 「없는 정의」이 없어 「빵집 예약」 아래에 둠', '- 받을 날 | 추가 | 바로 위 정의 「어디」이 없어 「예약 주문」 아래에 둠', '- 예약 접수 | 그대로 | 바로 위 정의 「없는 위」이 없어 「빵집 예약」 아래에 둠', '- 빵집 예약 | 그대로']);
      T.eq(tag + ' 바로 위 정의 없이 온 새 정의: 그 정의 이름을 쓴 첫 정의의 아래, 없으면 최상위 정의의 아래', (await defs()).map((d) => [d[0], d[1]]), [[1, '빵집 예약'], [2, '예약 주문'], [3, '예약 확정'], [4, '확정 문자'], [3, '받을 날'], [2, '예약 접수'], [2, '예약 장부']]);
      // 삭제
      r = await write([{ name: '예약 확정', delete: true }, { name: '빵집 예약', delete: true }, { name: '없는 것', delete: true }]);
      T.eq(tag + ' 삭제: 그 정의 하나만 삭제하고 아래 정의는 한 레벨 위로, 최상위 정의는 유지', [(await defs()).map((d) => [d[0], d[1]]), r], [[[1, '빵집 예약'], [2, '예약 주문'], [3, '확정 문자'], [3, '받을 날'], [2, '예약 접수'], [2, '예약 장부']], '정의 3개를 반영했습니다.\n- 예약 확정 | 삭제\n- 빵집 예약 | 그대로\n- 없는 것 | 그대로']);
      // 약한 모델의 흔한 실수
      await T.say(p, '도구로: write_definitions ' + JSON.stringify({ definitions: { name: '## 실수 하나 ', parent: ' # 예약 접수', sentences: '- 첫 줄\n* 둘째 줄\n\n셋째 줄\n-\n' } }) +
        ' ;; write_definitions ' + JSON.stringify({ definitions: [{ name: '', sentences: ['이름 없음'] }, { sentences: ['이름 없음'] }, '글', { name: '#실수 둘', parent: '#실수 하나', sentences: ['- 넷째 줄', '', '   ', '* 다섯째 줄'] }] }) +
        ' ;; write_definitions {틀린 ;; write_definitions {} ;; write_definitions {"definitions":[]} ;; write_definitions {"definitions":[{"name":"  "}]}' +
        ' ;; write_definitions ' + JSON.stringify({ definitions: JSON.stringify([{ name: '실수 셋', parent: '실수 둘', sentences: ['글로 온 목록'] }]) }) +
        ' ;; write_definitions ' + JSON.stringify([{ name: '실수 넷', parent: '실수 셋', delete: 'true' }, { name: '실수 다섯', parent: '실수 셋' }]));
      r = T.results();
      const d = await defs();
      T.eq(tag + ' definitions가 object 하나, sentences가 글 하나, #와 앞뒤 빈칸, - 와 * , 빈 정의 문장', [d.filter((x) => x[1] === '실수 하나')[0], r[0].split('\n').slice(0, 2)], [[3, '실수 하나', ['- 첫 줄', '- 둘째 줄', '- 셋째 줄']], ['정의 1개를 반영했습니다.', '- 실수 하나 | 추가']]);
      T.eq(tag + ' name이 빈 항목은 건너뜀', [d.filter((x) => x[1] === '실수 둘')[0], r[1].split('\n').slice(0, 5)], [[4, '실수 둘', ['- 넷째 줄', '- 다섯째 줄']], ['정의 1개를 반영했습니다.', '- (정의 이름 없음) | 건너뜀', '- (정의 이름 없음) | 건너뜀', '- (정의 이름 없음) | 건너뜀', '- 실수 둘 | 추가']]);
      T.eq(tag + ' JSON이 아닌 인자, 빠진 definitions, 반영한 항목이 없음', r.slice(2, 6), ['인자가 JSON으로 읽히지 않아 수행하지 않았습니다. 인자 전체를 JSON 객체 하나로 고쳐 같은 도구를 다시 불러 주세요.', 'definitions 값이 없습니다.', '바뀐 내용이 없습니다. name이 있는 항목이 없어 반영한 정의가 없습니다. definitions의 항목마다 name을 적어 다시 불러 주세요.', '바뀐 내용이 없습니다. name이 있는 항목이 없어 반영한 정의가 없습니다. definitions의 항목마다 name을 적어 다시 불러 주세요.']);
      T.eq(tag + ' (스스로 정함) JSON 글로 온 목록과 목록만 온 인자도 수신', [d.filter((x) => /실수 (셋|넷|다섯)/.test(x[1])).map((x) => [x[0], x[1]]), r[7].split('\n').slice(0, 3)], [[[5, '실수 셋'], [6, '실수 다섯']], ['정의 2개를 반영했습니다.', '- 실수 넷 | 그대로', '- 실수 다섯 | 추가']]);
      // 정의 트리 레벨 6을 넘는 정의, 6만 자
      await T.say(p, '긴 결과를 내 줘'); r = T.results()[0];
      T.eq(tag + ' 정의 트리 레벨 6까지, 결과는 6만 자까지', [(await defs()).filter((x) => x[1] === '일곱째')[0][0], r.length], [6, 60000]);
      await T.done(p, '정의 쓰기 도구 (' + tag + ')');
    }
    // 빈 정의 트리, 고유어로 선 정의, 방금 수정한 정의
    const p = await T.open(browser, { edit: true });
    await T.say(p, '도구로: write_definitions ' + JSON.stringify({ definitions: [{ name: '없는 것', delete: true }, { name: '첫 정의', parent: '없는 위', sentences: ['손님이 낱말 하나를 확인'] }, { name: '둘째 정의', sentences: ['첫 정의의 한 부분'] }] }) + ' ;; suggest_terms ' + JSON.stringify({ terms: { term: '낱말 하나' } }) + ' ;; suggest_terms ' + JSON.stringify({ terms: ['손님', { definition: '첫 정의' }] }) + ' ;; suggest_terms {}');
    T.eq('빈 정의 트리의 처음 온 정의는 최상위 정의, 고유어 후보 도구의 실수 받아 주기', T.results(), ['정의 3개를 반영했습니다.\n- 없는 것 | 그대로\n- 첫 정의 | 추가\n- 둘째 정의 | 추가\n\n정의 트리 점검 도구의 제안\n- 둘째 정의: 어느 정의 문장에도 쓰이지 않은 정의 이름\n- 둘째 정의: 링크가 빠진 정의 이름 (첫 정의)', '고유어 후보 1개를 받았습니다.', '고유어 후보 1개를 받았습니다.', 'terms 값이 없습니다.']);
    let w = await T.work(p);
    T.eq('정의와 고유어 후보', [w.defs.map((x) => [x[0], x[1]]), w.cands], [[[1, '첫 정의'], [2, '둘째 정의']], [['낱말 하나', ''], ['손님', '']]]);
    T.eq('추가하거나 고친 정의를 방금 수정한 정의로 표시', await T.count(p, '#qb .qb-def.qb-recent'), 2);
    T.eq('고유어 후보가 늘면 고유어 후보 탭', await p.getAttribute('#qb [data-k=btab-cands]', 'aria-selected'), 'true');
    await T.say(p, '도구로: write_definitions ' + JSON.stringify({ definitions: [{ name: '낱말 하나', parent: '첫 정의', sentences: ['손님이 확인하는 낱말'] }] }));
    T.eq('정의로 선 고유어를 고유어 후보에서 제외', (await T.work(p)).cands, [['손님', '']]);

    // 도구 호출 없이 글에 구역 줄이 든 답: 정의 트리에 반영하지 않고 말로만 보인다
    T.srv.state.llm.length = 0;
    const notes0 = (await T.notes(p)).length;
    const before = await T.work(p);
    await T.say(p, '구역으로 답해 줘');
    w = await T.work(p);
    const SAID = '===말===\n구역으로 답합니다.\n=== 정의 ===\n## 구역 정의\n* 구역으로 온 정의 문장\n- 손님이 구역 낱말을 확인\n===고유어 후보===\n구역 낱말 | 구역 정의\n===행동===\n정의 트리 점검\nURL 읽기 | http://localhost:8820/doc.txt\n===말===\n둘째 말입니다.\n===빌드 산출물===\n구역.txt\n구역으로 온 내용';
    T.eq('답의 글에 적힌 정의, 고유어 후보, 빌드 산출물은 반영하지 않고 LLM의 말로만', [w.turns.pop().text, w.defs, w.cands, w.outs], [SAID, before.defs, before.cands, before.outs]);
    T.eq('문답 칸에도 그 글을 말로만 표시', (await T.texts(p, '#qb .qb-builder .qb-msgtext')).pop(), SAID);
    T.eq('답의 글에 든 행동을 수행하지 않고 다시 묻지도 않음', [T.srv.state.llm.length, (await T.notes(p)).length - notes0, w.mats.length], [1, 0, 0]);
    await T.done(p, '글에 구역 줄이 든 답');
  },

  async '조금씩 받기와 멈추기와 문답 새로 시작'(browser, T) {
    // 조금씩 받기를 끔
    let p = await T.open(browser, { cfg: { stream: false }, work: T.TREE });
    await T.say(p, '생각을 섞어 답해 줘');
    T.eq('끄면 stream을 보내지 않음', 'stream' in T.lastReq().body, false);
    let w = await T.work(p);
    T.eq('한 번에 받은 답', [w.turns[w.turns.length - 1].text, w.defs[2][2].length], ['생각을 걸러 낸 답입니다.', 2]);
    await p.context().close();
    // 켰는데도 LLM이 한 번에 답함. 답의 글이 조각의 목록
    p = await T.open(browser, { cfg: { url: T.LLM + '/chat/completions?whole=1' }, work: T.TREE });
    await T.say(p, '생각을 섞어 답해 줘');
    T.eq('켜면 stream: true', T.lastReq().body.stream, true);
    T.eq('/chat/completions로 끝나지 않는 주소에 연결', T.lastReq().url, '/v1/chat/completions?whole=1/chat/completions');
    w = await T.work(p);
    T.eq('한 번에 온 답과 조각의 목록을 해석', [w.turns[w.turns.length - 1].text, w.defs[2][2].length], ['생각을 걸러 낸 답입니다.', 2]);

    // 멈추기
    await p.click(T.btn('고치기'));
    await p.fill('#qb .qb-say', '느리게 답해 줘'); await p.press('#qb .qb-say', 'Enter');
    await p.context().close();
    p = await T.open(browser, { work: T.TREE, edit: true });
    await p.fill('#qb .qb-say', '느리게 답해 줘'); await p.press('#qb .qb-say', 'Enter');
    T.eq('보낸 말을 곧바로 브라우저 보관에 기록', (await T.work(p)).turns.pop(), { who: 'user', text: '느리게 답해 줘' });
    T.ok('첫 글이 오기 전의 진행 표시', /^… \d+초$/.test(await T.text(p, '#qb .qb-wait') || await T.text(p, '#qb .qb-prog') || ''), await T.text(p, '#qb .qb-builder:last-child'));
    await p.waitForFunction(() => { const e = document.querySelector('#qb .qb-log .qb-builder:last-child .qb-msgtext'); return e && e.textContent.includes('천천히'); });
    T.ok('생각을 뺀 답의 글을 받는 대로 표시', true);
    T.ok('흐리고 기울인 글씨 한 줄', await p.$eval('#qb .qb-prog', (e) => getComputedStyle(e).fontStyle === 'italic'));
    T.ok('멈추기 단추는 경고 색 테두리', await p.$eval('#qb .qb-send', (e) => getComputedStyle(e).borderTopColor) === await T.warn(p));
    await T.shot(p, 'llm_04_stream');
    // 기다리는 동안
    T.eq('기다리는 동안 빠른 말과 자료 붙이기는 누를 수 없음', await p.$$eval('#qb .qb-quick button, #qb [data-k=attach]', (a) => a.every((b) => b.disabled)), true);
    await p.click('#qb .qb-chathead button', { force: true });
    T.eq('기다리는 동안 문답 새로 시작을 무시', await T.text(p, '#qb .qb-chathead button'), '문답 새로 시작');
    await p.dblclick('#qb [data-k=sent-0-1]');
    T.eq('기다리는 동안 직접 고치기를 하지 않음', await T.count(p, '#qb .qb-ed'), 0);
    await p.click('#qb [data-k=name-1]');
    await p.click('#qb [data-k=a-miss]');
    T.eq('기다리는 동안 시키는 말은 알림 글', (await T.notes(p)).pop(), '문답 빌더가 작성하는 중입니다. 답이 온 뒤에 다시 눌러 주세요.');
    await p.click('#qb .qb-send');
    await T.idle(p);
    T.eq('멈췄습니다.', (await T.notes(p)).pop(), '멈췄습니다.');
    w = await T.work(p);
    T.ok('그때까지 받은 말을 문답 빌더의 말로 기록', w.turns[w.turns.length - 1].who === 'builder' && w.turns[w.turns.length - 1].text.startsWith('천천히 답하는 중'), w.turns[w.turns.length - 1]);
    T.eq('멈춘 답의 도구 호출은 수행하지 않음', w.defs.length, 3);
    const count = T.srv.state.llm.length;
    await p.waitForTimeout(300);
    T.eq('요청을 끊은 뒤 다시 묻지 않음', T.srv.state.llm.length, count);

    // 문답 새로 시작
    T.eq('뜨는 글', await p.getAttribute('#qb .qb-chathead button', 'title'), '문답에 오간 말을 비우고 처음부터 다시 문답합니다. 정의 트리와 사용자의 자료는 그대로 둡니다.');
    await p.click('#qb .qb-chathead button');
    T.eq('한 번 누르면', await T.text(p, '#qb .qb-chathead button'), '한 번 더 누르면 비웁니다');
    await p.click('#qb .qb-chathead button');
    w = await T.work(p);
    T.eq('문답만 비움', [w.turns.length, w.defs.length], [0, 3]);
    T.eq('비운 뒤의 알림 글', await T.notes(p), ['문답을 비웠습니다. 정의 트리는 그대로 있습니다.']);
    T.has('문답 빌더의 첫 말을 표시', await T.text(p, '#qb .qb-builder .qb-msgtext'), '무엇을 정리하고 싶으신가요?');
    await T.say(p, '안녕');
    T.eq('비운 뒤의 LLM 입력에 비우기 전의 말을 제외', T.section(T.lastInput(), '문답'), '사용자: 안녕');
    await p.click('#qb .qb-chathead button');
    await p.waitForTimeout(3200);
    T.eq('3초가 지나면 처음 글', await T.text(p, '#qb .qb-chathead button'), '문답 새로 시작');

    // 말 적는 칸
    const h0 = await p.$eval('#qb .qb-say', (e) => e.offsetHeight);
    await p.focus('#qb .qb-say');
    for (let i = 0; i < 4; i++) { await p.keyboard.type('줄'); await p.keyboard.press('Shift+Enter'); }
    const h1 = await p.$eval('#qb .qb-say', (e) => e.offsetHeight);
    T.eq('Shift+Enter로 줄을 바꿈', await p.inputValue('#qb .qb-say'), '줄\n줄\n줄\n줄\n');
    for (let i = 0; i < 12; i++) await p.keyboard.press('Shift+Enter');
    const h2 = await p.$eval('#qb .qb-say', (e) => e.offsetHeight);
    T.ok('두 줄 높이로 시작해 190px까지 확대', h0 >= 40 && h0 <= 70 && h1 > h0 && h2 === 190, [h0, h1, h2]);
    await p.$eval('#qb .qb-say', (e) => e.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', isComposing: true, bubbles: true, cancelable: true })));
    T.eq('한글 조합 중의 Enter는 보내지 않음', await T.text(p, '#qb .qb-send'), '보내기');
    await p.fill('#qb .qb-say', '   ');
    const before = T.srv.state.llm.length;
    await p.click('#qb .qb-send');
    T.eq('빈 말은 보내지 않고 유지', [T.srv.state.llm.length, await p.inputValue('#qb .qb-say')], [before, '   ']);
    await p.fill('#qb .qb-say', '');

    // 위로 올려 보는 동안에는 보던 자리를 유지
    for (let i = 0; i < 12; i++) await T.say(p, '안녕 ' + i);
    await p.$eval('#qb .qb-log', (e) => { e.scrollTop = 0; });
    await p.click(T.btn('되돌리기'));
    T.eq('위로 올려 보는 동안 보던 자리를 유지', await p.$eval('#qb .qb-log', (e) => e.scrollTop), 0);
    await T.say(p, '안녕');
    T.ok('보내기를 하면 맨 아래로', await p.$eval('#qb .qb-log', (e) => e.scrollHeight - e.scrollTop - e.clientHeight < 30));
    await T.done(p, '조금씩 받기');
  },

  async 'LLM에 함께 보내는 값과 LLM 오류 알림'(browser, T) {
    let p = await T.open(browser, { cfg: { key: 'k1', remember: true, effort: 'high', temperature: '0.2', top_p: '0.9', max_tokens: '4096', extra: '{"chat_template_kwargs": {"enable_thinking": false}, "temperature": 0.7}' } });
    await T.say(p, '안녕');
    const b = T.lastReq().body;
    T.eq('함께 보내는 값을 맨 뒤에 합침, 같은 이름은 그 밖의 값으로', [Object.keys(b), b.reasoning_effort, b.temperature, b.top_p, b.max_tokens, b.chat_template_kwargs], [['messages', 'model', 'tools', 'stream', 'reasoning_effort', 'temperature', 'top_p', 'max_tokens', 'chat_template_kwargs'], 'high', 0.7, 0.9, 4096, { enable_thinking: false }]);
    T.eq('키', T.lastReq().auth, 'Bearer k1');
    // 그 밖의 값이 JSON 객체가 아님
    await p.click('#qb .qb-rail button[title="LLM과 MCP 설정"]');
    await p.fill('#qb .qb-setwin textarea >> nth=0', '[1, 2]');
    await p.click(T.btn('닫기'));
    const n = T.srv.state.llm.length;
    await p.fill('#qb .qb-say', '안녕'); await p.press('#qb .qb-say', 'Enter');
    await p.waitForTimeout(200);
    T.eq('그 밖의 값이 JSON 객체가 아니면 묻지 않고 오류 알림', [T.srv.state.llm.length - n, (await T.errs(p)).pop()], [0, '설정의 그 밖의 값이 JSON 객체가 아닙니다. { }로 감싼 JSON으로 적어 주세요.']);
    T.ok('오류 알림은 경고 색 테두리의 상자', await p.$eval('#qb .qb-err', (e) => getComputedStyle(e).borderTopColor) === await T.warn(p));
    await p.click('#qb .qb-rail button[title="LLM과 MCP 설정"]');
    await p.fill('#qb .qb-setwin textarea >> nth=0', '');
    await p.click(T.btn('닫기'));
    // 상태 번호
    T.srv.state.llmFail = 500;
    await T.say(p, '안녕');
    T.eq('LLM이 200번대가 아닌 상태 번호로 답함', (await T.errs(p)).pop(), 'LLM이 500로 답했습니다. LLM이 보낸 글: 모델을 찾지 못했습니다 주소, 모델, 키와 함께 보내는 값을 확인해 주세요.');
    T.srv.state.llmFail = 0;
    // tools를 받지 못하는 서버
    T.srv.state.llmNoTools = true;
    await T.say(p, '안녕');
    const noTools = (await T.errs(p)).pop();
    T.eq('tools를 받지 못하는 서버: LLM이 보낸 글에 tool이 있으면 (대소문자를 가리지 않고, 앞의 300자까지)', noTools, 'LLM이 도구 호출(tools)을 받지 못했습니다 (400). 이 화면은 도구 호출로 정의를 받습니다. 도구 호출을 받는 모델이나 서버로 바꿔 주세요. LLM이 보낸 글: ' + ('{"error":{"message":"This model does not support Tools. ' + '가'.repeat(400)).slice(0, 300));
    T.srv.state.llmNoTools = false;
    // 그 밖의 값으로 tool_choice
    await p.click('#qb .qb-rail button[title="LLM과 MCP 설정"]');
    await p.fill('#qb .qb-setwin textarea >> nth=0', '{"tool_choice": "required"}');
    await p.click(T.btn('닫기'));
    await T.say(p, '안녕');
    T.eq('그 밖의 값 칸에 tool_choice를 적어 변경', T.lastReq().body.tool_choice, 'required');
    await p.click('#qb .qb-rail button[title="LLM과 MCP 설정"]');
    await p.fill('#qb .qb-setwin textarea >> nth=0', '');
    await p.click(T.btn('닫기'));
    let w = await T.work(p);
    T.eq('오류 알림은 문답에 넣지 않음', w.turns.filter((t) => t.who === 'builder').length, 2);
    await T.shot(p, 'llm_05_error');
    await p.context().close();
    // 닿지 못함
    p = await T.open(browser, { cfg: { url: 'http://localhost:8829/v1' } });
    await T.say(p, '안녕');
    T.eq('주소에 닿지 못함', await T.errs(p), ['LLM 주소에 닿지 못했습니다. 주소가 맞는지, 이 페이지에서 그 주소로 보내는 것이 막혀 있지 않은지 확인해 주세요.']);
    await p.context().close();
    p = await T.open(browser, { cfg: { url: 'http://localhost:' + T.srv.P.closed + '/v1' } });
    await T.say(p, '안녕');
    T.eq('LLM이 화면에서 오는 요청을 허락하지 않음', await T.errs(p), ['LLM 주소에 닿지 못했습니다. 주소가 맞는지, 이 페이지에서 그 주소로 보내는 것이 막혀 있지 않은지 확인해 주세요.']);
    T.eq('보낸 말은 문답에 남음', (await T.work(p)).turns, [{ who: 'user', text: '안녕' }]);
    await T.done(p, 'LLM 오류 알림');
  },

  async 'MCP 설정과 MCP 연결과 MCP 도구 부르기'(browser, T) {
    let p = await T.open(browser);
    await p.click('#qb .qb-rail button[title="LLM과 MCP 설정"]');
    await p.click(T.btn('MCP 추가'));
    T.eq('겹치지 않는 이름의 빈 줄', await p.$$eval('#qb .qb-mrow input', (a) => a.map((i) => [i.value, i.placeholder, i.type])), [['mcp1', '', 'text'], ['', 'http://mcp.example/mcp', 'text'], ['', '토큰', 'password']]);
    await p.fill('#qb .qb-murl', T.MCP);
    await p.fill('#qb .qb-mtok', 'tok-1');
    const json = '#qb .qb-setwin textarea >> nth=1';
    T.eq('목록을 고치면 mcp.json 형식의 칸도 변경, 두 칸씩 들임', await p.inputValue(json), JSON.stringify({ servers: { mcp1: { type: 'http', url: T.MCP, headers: { Authorization: 'Bearer tok-1' } } } }, null, 2));
    await p.fill('#qb .qb-mtok', '');
    T.eq('토큰을 비우면 Authorization을 제거하고 headers를 생략', await p.inputValue(json), JSON.stringify({ servers: { mcp1: { type: 'http', url: T.MCP } } }, null, 2));
    await p.click(T.btn('MCP 추가'));
    T.eq('둘째 이름', await p.$$eval('#qb .qb-mname', (a) => a.map((i) => i.value)), ['mcp1', 'mcp2']);
    await p.click('#qb [data-k=mdel-1]');
    T.eq('삭제', await T.count(p, '#qb .qb-mrow'), 1);
    // mcp.json 적용
    await p.fill(json, '{ // 주석\n "servers": { "글": { "type": "http", "url": "' + T.MCP + '", "headers": { "Authorization": "Bearer tok-2", "X-Extra": "더", "X-Empty": "" }, }, /* 여러 줄\n 주석 */ "명령": { "command": "npx", "args": ["x"] }, "둘": { "serverUrl": "' + T.MCP + '2", "headers": { "Authorization": "Basic abc" } }, },\n}');
    await p.click(T.btn('mcp.json 적용'));
    T.eq('읽은 뒤의 글', await T.text(p, '#qb .qb-msgline'), 'MCP 2개를 읽었습니다. 명령으로 띄우는 MCP 1개는 브라우저에서 쓸 수 없어 뺐습니다.');
    T.eq('MCP 목록을 칸의 내용으로 교체', await p.$$eval('#qb .qb-mrow input', (a) => a.map((i) => i.value)), ['글', T.MCP, 'tok-2', '둘', T.MCP + '2', 'Basic abc']);
    await p.fill(json, '{ "mcpServers": { "a": { "url": "' + T.MCP + '", "headers": { "Authorization": "Bearer ${input:token}" } } } }');
    await p.click(T.btn('mcp.json 적용'));
    T.eq('${가 남아 있으면', await T.text(p, '#qb .qb-msgline'), 'MCP 1개를 읽었습니다. headers에 ${input:…}이 있으면 토큰으로 바꿔 적어 주세요.');
    await p.fill(json, '{ "x": { "url": "' + T.MCP + '" } }');
    await p.click(T.btn('mcp.json 적용'));
    T.eq('servers도 mcpServers도 없으면 맨 위의 객체', await p.$$eval('#qb .qb-mname', (a) => a.map((i) => i.value)), ['x']);
    await p.fill(json, '{ 틀린 글');
    await p.click(T.btn('mcp.json 적용'));
    T.eq('읽지 못하면', await T.text(p, '#qb .qb-msgline'), 'mcp.json을 읽지 못했습니다. JSON인지 확인해 주세요.');
    // mcp.json 파일 열기
    const fc = p.waitForEvent('filechooser');
    await p.click(T.btn('mcp.json 파일 열기'));
    await (await fc).setFiles({ name: 'mcp.json', mimeType: 'application/json', buffer: Buffer.from('{ "servers": { "글": { "type": "http", "url": "' + T.MCP + '", "headers": { "Authorization": "Bearer tok-2", "X-Extra": "more", "X-Empty": "" } }, "둘": { "serverUrl": "' + T.MCP + '2" } } }') });
    await p.waitForFunction(() => document.querySelector('#qb .qb-msgline').textContent === 'MCP 2개를 읽었습니다.');
    T.eq('파일의 내용을 칸에 넣고 적용', await p.$$eval('#qb .qb-mname', (a) => a.map((i) => i.value)), ['글', '둘']);
    await T.shot(p, 'llm_06_mcp_settings');
    await p.click(T.btn('닫기'));
    let cfg = await T.work(p, 'qna-builder-llm');
    T.eq('기억을 고르지 않으면 헤더 이름만 남기고 값은 빈 글', cfg.mcp, [{ name: '글', url: T.MCP, headers: { Authorization: '', 'X-Extra': '', 'X-Empty': '' } }, { name: '둘', url: T.MCP + '2', headers: {} }]);
    T.ok('붙기 전에는 상태 줄에 MCP 수가 없음', !(await T.text(p, '#qb .qb-status')).includes('MCP'));

    // 연결과 도구 부르기
    await T.say(p, '도구를 써 줘');
    const m = T.srv.state.mcp;
    T.has('상태 줄: 붙은 MCP의 수', await T.text(p, '#qb .qb-status'), 'MCP 2');
    T.eq('MCP 요청의 차례', m.map((x) => x.path + ' ' + x.method), ['/mcp initialize', '/mcp notifications/initialized', '/mcp tools/list', '/mcp2 initialize', '/mcp2 notifications/initialized', '/mcp2 tools/list', '/mcp tools/call']);
    T.eq('initialize', [m[0].params.protocolVersion, m[0].params.capabilities, m[0].params.clientInfo.name, m[0].headers.version, m[0].headers.session], ['2025-03-26', {}, 'qna-builder', '', '']);
    T.eq('헤더: 값이 있는 헤더만, Accept, Mcp-Session-Id, MCP-Protocol-Version', m[2].headers, { auth: 'Bearer tok-2', session: 'sess-1', version: '2025-06-18', accept: 'application/json, text/event-stream', x: 'more' });
    T.eq('알림은 id 없이', [m[1].id, m[4].headers.session], [undefined, 'sess-2']);
    T.eq('tools/call', m[6].params, { name: 'echo', arguments: { text: '안녕' } });
    const reqs = T.srv.state.llm;
    T.eq('MCP 도구는 tools의 화면의 도구 뒤에', T.toolNames(reqs[0]).slice(0, 5), ['write_definitions', 'suggest_terms', 'write_build_output', 'read_url', 'check_definition_tree']);
    T.eq('도구를 LLM 요청의 tools에: 이름을 바꾸고 MCP의 차례를 앞에', reqs[0].body.tools.slice(5), [{ type: 'function', function: { name: 'm1_echo', description: '받은 글을 돌려준다', parameters: { type: 'object', properties: { text: { type: 'string' } } } } }, { type: 'function', function: { name: 'm1______', description: '한글 이름의 도구', parameters: { type: 'object', properties: {} } } }, { type: 'function', function: { name: 'm2_time_now', description: '지금 시각', parameters: { type: 'object', properties: {} } } }]);
    const msgs = reqs[1].body.messages;
    T.eq('도구를 부른 답과 결과를 더해 다시 요청', msgs.map((x) => x.role), ['user', 'assistant', 'tool', 'tool', 'tool']);
    T.eq('assistant 글에 tool_calls', msgs[1].tool_calls.slice(0, 2).map((c) => [c.id, c.type, c.function.name, c.function.arguments]), [['call_1', 'function', 'm1_echo', '{"text":"안녕"}'], ['call_2', 'function', '없는_도구', '{}']]);
    T.eq('도구의 결과', msgs.slice(2, 4), [{ role: 'tool', tool_call_id: 'call_1', content: '메아리: 안녕\n둘째 줄' }, { role: 'tool', tool_call_id: 'call_2', content: '그런 이름의 도구가 없습니다.' }]);
    T.eq('MCP 도구와 화면의 도구를 함께: 적힌 차례대로 수행', [msgs[4].content, (await T.work(p)).defs], ['정의 1개를 반영했습니다.\n- 도구와 함께 | 추가', [[1, '도구와 함께', ['- MCP 도구와 함께 온 정의 문장']]]]);
    T.eq('알림 글', (await T.notes(p)).filter((x) => x.startsWith('MCP')), ['MCP 도구 echo를 불렀습니다.']);
    T.eq('문답 빌더의 말', (await T.work(p)).turns.pop().text, '도구가 돌려준 글: 메아리: 안녕\n둘째 줄 / 그런 이름의 도구가 없습니다. / 정의 1개를 반영했습니다.\n- 도구와 함께 | 추가');
    await p.click('#qb .qb-rail button[title="LLM과 MCP 설정"]');
    T.eq('붙은 뒤 설정 창의 글', await T.text(p, '#qb .qb-setwin .qb-sub'), 'MCP 2곳에 붙었습니다. 도구 3개.');
    await p.keyboard.press('Escape');
    const before = m.length;
    await T.say(p, '안녕');
    T.eq('설정이 같으면 다시 붙지 않음', m.length, before);
    await T.say(p, '도구에 틀린 값을 넘겨 줘');
    T.eq('인자가 JSON이 아닌 경우와 MCP에 요청하다 실패한 경우', (await T.work(p)).turns.pop().text, '인자가 JSON으로 읽히지 않아 수행하지 않았습니다. 인자 전체를 JSON 객체 하나로 고쳐 같은 도구를 다시 불러 주세요. / 도구를 부르지 못했습니다. MCP ' + T.MCP + '가 tools/call 요청에 500로 답했습니다. MCP가 보낸 글: boom 주소와 키를 확인해 주세요.');
    // 여덟 번
    T.srv.state.llm.length = 0; T.srv.state.mcp.length = 0;
    await T.say(p, '도구를 끝없이 불러 줘');
    T.eq('MCP 도구도 여덟 번까지만 다시 질문, 여덟 번째 답의 도구 호출까지 수행', [T.srv.state.llm.length, T.srv.state.mcp.filter((x) => x.method === 'tools/call').length, (await T.notes(p)).pop(), (await T.errs(p)).length], [8, 8, '행동을 여덟 번 되풀이해 멈췄습니다.', 0]);
    await p.context().close();

    // 조금씩 받기를 끈 채 도구 부르기, isError
    T.srv.state.llm.length = 0;
    p = await T.open(browser, { cfg: { stream: false, remember: true, mcp: [{ name: 'b', url: T.MCP + '2', headers: {} }] } });
    await T.say(p, '도구를 끝없이 불러 줘');
    T.eq('MCP가 하나면 도구 이름 앞에 차례를 붙이지 않음', T.toolNames(T.srv.state.llm[0]).pop(), 'time_now');
    T.eq('isError와 글이 없는 답', T.srv.state.llm[1].body.messages[2].content, '도구가 실패했습니다. (글이 없는 답)');
    await p.context().close();

    // MCP 오류 알림
    const cases = [
      [[{ name: 'a', url: 'http://localhost:8829/mcp', headers: {} }], 'MCP 주소 http://localhost:8829/mcp에 닿지 못했습니다. 주소가 맞는지, 그 MCP가 이 페이지에서 오는 요청을 받아 주는지 확인해 주세요. 다른 도메인의 MCP가 받아 주지 않으면 중계 프로그램(mcp_relay)을 켜고 그 주소를 적어 주세요.'],
      [[{ name: 'a', url: 'http://localhost:8822/denied', headers: {} }], 'MCP http://localhost:8822/denied가 initialize 요청에 401로 답했습니다. MCP가 보낸 글: 토큰이 틀렸습니다 주소와 키를 확인해 주세요.'],
      [[{ name: 'a', url: 'http://localhost:8822/rpcerror', headers: {} }], 'MCP http://localhost:8822/rpcerror가 요청을 받아들이지 않았습니다. 받을 수 없는 요청'],
      [[{ name: 'a', url: 'http://localhost:8822/empty', headers: {} }], 'MCP http://localhost:8822/empty가 initialize 요청에 빈 답로 답했습니다. 주소와 키를 확인해 주세요.'],
      [[{ name: 'a', url: 'http://localhost:8822/nosession', headers: {} }], 'MCP http://localhost:8822/nosession가 notifications/initialized 요청에 400로 답했습니다. MCP가 보낸 글: session required 첫 요청의 답에서 Mcp-Session-Id를 읽지 못했습니다. 다른 도메인의 MCP이면 그 MCP가 Access-Control-Expose-Headers에 Mcp-Session-Id를 넣어 주어야 합니다.'],
      [[{ name: 'a', url: T.MCP, headers: { Authorization: 'Bearer ${input:t}' } }], 'MCP ' + T.MCP + '의 headers에 ${input:…}이 남아 있습니다. 설정에서 토큰으로 바꿔 적어 주세요.']
    ];
    for (const [mcp, want] of cases) {
      p = await T.open(browser, { cfg: { remember: true, mcp } });
      await T.say(p, '안녕');
      T.eq('MCP 오류 알림: ' + want.slice(0, 40), (await T.errs(p))[0], want);
      await p.context().close();
    }
    // 브라우저가 MCP-Protocol-Version 헤더가 든 요청을 막음
    T.srv.state.mcp.length = 0; T.srv.state.llm.length = 0;
    p = await T.open(browser, { cfg: { remember: true, mcp: [{ name: 'a', url: 'http://localhost:8822/noversion', headers: {} }] } });
    await T.say(p, '안녕');
    T.eq('MCP-Protocol-Version 헤더를 빼고 한 번 더 요청', [await T.errs(p), T.srv.state.mcp.map((x) => x.method + ':' + x.headers.version), (T.srv.state.llm[0].body.tools || []).length], [[], ['initialize:', 'notifications/initialized:', 'tools/list:'], 7]);
    await p.context().close();
    // 이름이 화면의 도구와 같은 MCP 도구, 꼭 있어야 하는 인자
    T.srv.state.llm.length = 0; T.srv.state.mcp.length = 0;
    p = await T.open(browser, { cfg: { remember: true, mcp: [{ name: 'a', url: 'http://localhost:8822/mcp3', headers: {} }] } });
    await T.say(p, '도구로: m1_read_url {"url":"http://localhost:8820/doc.txt"} ;; read_url {"url":"http://localhost:8820/doc.txt"} ;; need {} ;; need {"text":"값"}');
    T.eq('이름이 화면의 도구와 같은 MCP 도구에는 MCP가 하나여도 m1_', T.toolNames(T.srv.state.llm[0]).slice(-2), ['m1_read_url', 'need']);
    T.eq('MCP 도구와 화면의 도구를 가려 수행', [T.results(), T.srv.state.mcp.filter((x) => x.method === 'tools/call').map((x) => x.params)], [['MCP가 읽음: http://localhost:8820/doc.txt', '읽어서 사용자의 자료 「http://localhost:8820/doc.txt」에 넣었습니다 (15자).', 'text 값이 없습니다.', '받음: 값'], [{ name: 'read_url', arguments: { url: 'http://localhost:8820/doc.txt' } }, { name: 'need', arguments: { text: '값' } }]]);
    await p.context().close();
    // MCP에 붙지 못해도 LLM에게는 묻는다 (정의 트리에 없어 스스로 정한 동작)
    // 옛 설정
    p = await T.open(browser, { cfg: { remember: true, mcp: T.MCP + ' tok-9\n' + T.MCP + '2' } });
    await p.click('#qb .qb-rail button[title="LLM과 MCP 설정"]');
    T.eq('옛 설정의 한 줄에 하나씩 적힌 MCP 주소와 토큰', await p.$$eval('#qb .qb-mrow input', (a) => a.map((i) => i.value)), ['mcp1', T.MCP, 'tok-9', 'mcp2', T.MCP + '2', '']);
    await T.done(p, 'MCP');
  },

  async '자료 붙이기'(browser, T) {
    const p = await T.open(browser);
    T.eq('뜨는 글', await p.getAttribute('#qb [data-k=attach]', 'title'), '글로 된 파일을 사용자의 자료로 건넵니다. 문답 칸에 끌어다 놓아도 됩니다.');
    let fc = p.waitForEvent('filechooser');
    await p.click('#qb [data-k=attach]');
    const chooser = await fc;
    T.eq('파일을 여럿 선택', chooser.isMultiple(), true);
    await chooser.setFiles([{ name: '메모.txt', mimeType: 'text/plain', buffer: Buffer.from('예약은 전화로 받는다\n') }, { name: '규칙.md', mimeType: 'text/markdown', buffer: Buffer.from('# 규칙\n- 하나\n') }, { name: '그림.png', mimeType: 'image/png', buffer: Buffer.from([0x89, 0x50, 0x4e, 0x47, 0, 1, 2, 0xff, 0xfe]) }]);
    await p.waitForFunction(() => document.querySelectorAll('#qb .qb-chip').length === 2);
    await T.idle(p);
    T.eq('글이 아닌 파일', await T.errs(p), ['글로 된 파일만 받습니다. 그림.png은 넣지 않았습니다.']);
    T.eq('받은 뒤 사용자의 말로 보냄', T.said(), '사용자의 자료 「메모.txt」, 「규칙.md」를 건넵니다.');
    T.eq('사용자의 자료 구역', T.section(T.lastInput(), '사용자의 자료'), '자료 이름: 메모.txt\n예약은 전화로 받는다\n\n자료 이름: 규칙.md\n# 규칙\n- 하나');
    T.eq('수와 자료 이름들', [await T.text(p, '#qb .qb-matn'), await p.$$eval('#qb .qb-chip', (a) => a.map((c) => [c.firstChild.textContent, c.title]))], ['사용자의 자료 2', [['메모.txt', '메모.txt (12자)'], ['규칙.md', '규칙.md (10자)']]]);
    // 끌어다 놓기
    const drop = (type, files) => p.evaluate(([type, files]) => { const dt = new DataTransfer(); files.forEach((f) => dt.items.add(new File([f[1]], f[0], { type: 'text/plain' }))); document.querySelector('#qb .qb-chat').dispatchEvent(new DragEvent(type, { dataTransfer: dt, bubbles: true, cancelable: true })); }, [type, files]);
    await drop('dragenter', [['메모.txt', '']]);
    T.eq('끄는 동안 문답 칸에 점선 테두리', await p.$eval('#qb .qb-chat', (e) => getComputedStyle(e, '::after').borderTopStyle), 'dashed');
    await T.shot(p, 'llm_07_drag');
    await drop('drop', [['메모.txt', '예약은 문자로 받는다']]);
    await p.waitForFunction(() => document.querySelector('#qb .qb-chip').title === '메모.txt (11자)');
    await T.idle(p);
    T.eq('놓으면 점선 테두리를 지움', await p.$eval('#qb .qb-chat', (e) => e.classList.contains('qb-drop')), false);
    T.eq('같은 자료 이름은 새 내용으로 교체', (await T.work(p)).mats, [['메모.txt', '예약은 문자로 받는다'], ['규칙.md', '# 규칙\n- 하나\n']]);
    T.eq('자료 하나를 건네는 말', T.said(), '사용자의 자료 「메모.txt」를 건넵니다.');
    await p.click('#qb [data-k=mat-0]');
    T.eq('×로 제외', (await T.work(p)).mats.map((x) => x[0]), ['규칙.md']);
    // 기다리는 동안에는 받지 않음
    await p.fill('#qb .qb-say', '느리게 답해 줘'); await p.press('#qb .qb-say', 'Enter');
    await drop('drop', [['늦은.txt', '늦게 온 글']]);
    await p.waitForTimeout(150);
    await p.click('#qb .qb-send'); await T.idle(p);
    T.eq('기다리는 동안에는 파일을 받지 않음', (await T.work(p)).mats.map((x) => x[0]), ['규칙.md']);
    // 20만 자
    await T.say(p, '주소를 읽어 줘');
    await T.done(p, '자료 붙이기');
  },

  async '화면의 정의 트리 점검과 링크 걸기'(browser, T) {
    const tree = JSON.parse(JSON.stringify(T.TREE));
    tree.defs.push([3, '접수 장부', ['- 점원이 적는 장부']], [2, '묶음', ['- [예약 접수](#예약-접수)와 예약 주문과 접수 장부의 묶음']]);
    const p = await T.open(browser, { work: tree, edit: true });
    const rows = () => p.$$eval('#qb .qb-blist .qb-brow', (a) => a.map((r) => Array.from(r.querySelectorAll('span')).slice(1).map((s) => s.textContent)));
    T.eq('점검 제안', await rows(), [
      ['빵집 예약', '가리키는 정의가 없는 링크', '없는-정의'], ['빵집 예약', '링크가 빠진 정의 이름', '예약 접수'],
      ['예약 주문', '링크가 빠진 정의 이름', '빵집 예약'], ['예약 접수', '링크가 빠진 정의 이름', '예약 주문'],
      ['접수 장부', '바로 위 정의의 정의 문장에 쓰이지 않은 정의 이름', '예약 접수'],
      ['묶음', '어느 정의 문장에도 쓰이지 않은 정의 이름', ''], ['묶음', '링크가 빠진 정의 이름', '예약 주문, 접수 장부']]);
    T.eq('탭의 이름과 단추', [await T.text(p, '#qb [data-k=btab-check]'), await T.texts(p, '#qb .qb-bottom .qb-tools button')], ['정의 트리 점검 7', ['문답 빌더에게 넘기기', '링크 걸기 5', '다시 점검']]);
    T.eq('링크 걸기에 뜨는 글', await p.getAttribute('#qb [data-k=link]', 'title'), '정의 문장에 글자 그대로 쓰인 다른 정의 이름에 링크를 겁니다. 이미 걸린 링크는 그대로 둡니다.');
    await T.shot(p, 'check_01');
    // 줄을 누르면 그 정의를 고르고 이동
    await p.click('#qb [data-k=sg-4]');
    T.eq('줄을 누르면 그 정의를 고름', await T.text(p, '#qb .qb-list .qb-row.qb-cur .qb-rowname'), '접수 장부');
    T.eq('정의 트리 본문에서도 그 정의를 고름', await T.text(p, '#qb .qb-def.qb-sel .qb-nameb'), '2.1접수 장부');
    // 넘기기
    await p.click(T.btn('문답 빌더에게 넘기기')); await T.idle(p);
    T.eq('넘기는 말', T.said(), '정의 트리 점검 도구의 제안을 보고 수정하거나 질문해 줘.');
    T.eq('정의 트리 점검 도구의 제안 구역', T.section(T.lastInput(), '정의 트리 점검 도구의 제안'), '정의 5, 정의 문장 8, 제안 7\n- 빵집 예약: 가리키는 정의가 없는 링크 (없는-정의)\n- 빵집 예약: 링크가 빠진 정의 이름 (예약 접수)\n- 예약 주문: 링크가 빠진 정의 이름 (빵집 예약)\n- 예약 접수: 링크가 빠진 정의 이름 (예약 주문)\n- 접수 장부: 바로 위 정의의 정의 문장에 쓰이지 않은 정의 이름 (예약 접수)\n- 묶음: 어느 정의 문장에도 쓰이지 않은 정의 이름\n- 묶음: 링크가 빠진 정의 이름 (예약 주문, 접수 장부)');
    await p.click(T.btn('점검해봐')); await T.idle(p);
    T.eq('빠른 말 점검해봐', T.said(), '점검해봐');
    T.has('점검해봐도 제안을 함께 전달', T.section(T.lastInput(), '정의 트리 점검 도구의 제안'), '정의 5, 정의 문장 8, 제안 7');
    await T.say(p, '안녕');
    T.eq('넘기지 않을 때는 내용을 적지 않음', T.section(T.lastInput(), '정의 트리 점검 도구의 제안'), '(없음)');
    // 링크 걸기
    await p.click('#qb [data-k=link]');
    T.eq('채운 뒤의 알림 글', (await T.notes(p)).pop(), '링크 5개를 걸었습니다.');
    const w = await T.work(p);
    T.eq('긴 정의 이름부터, 이미 걸린 링크는 그대로, 자기 정의 이름은 제외', [w.defs[0][2][1], w.defs[1][2][1], w.defs[2][2][0], w.defs[4][2][0]], ['- 점원이 [예약 접수](#예약-접수)로 주문을 확인', '- [빵집 예약](#빵집-예약)의 시작', '- 점원이 [예약 주문](#예약-주문)을 확인하는 일', '- [예약 접수](#예약-접수)와 [예약 주문](#예약-주문)과 [접수 장부](#접수-장부)의 묶음']);
    T.eq('빠진 링크가 없으면 단추를 숨김', await T.texts(p, '#qb .qb-bottom .qb-tools button'), ['문답 빌더에게 넘기기', '다시 점검']);
    T.eq('정의 트리가 바뀌면 다시 점검', await rows(), [['빵집 예약', '가리키는 정의가 없는 링크', '없는-정의'], ['접수 장부', '바로 위 정의의 정의 문장에 쓰이지 않은 정의 이름', '예약 접수'], ['묶음', '어느 정의 문장에도 쓰이지 않은 정의 이름', '']]);
    await p.click(T.btn('되돌리기'));
    T.eq('되돌렸습니다: 링크 걸기', (await T.notes(p)).pop(), '되돌렸습니다: 링크 걸기');
    // 제안이 없을 때
    await p.click(T.btn('새로 시작')); await p.click('#qb [data-k=reset]');
    await p.click(T.btn('+ 최상위 정의')); await p.keyboard.type('하나'); await p.keyboard.press('Enter');
    T.eq('제안이 없으면', [await T.text(p, '#qb .qb-blist .qb-empty'), await p.$eval('#qb [data-k=hand]', (b) => b.disabled)], ['제안이 없습니다. 이 화면의 점검은 정의 이름이 쓰인 자리와 링크만 봅니다.', true]);
    await p.click('#qb [data-k=btab-cands]');
    T.ok('고유어 후보가 없을 때의 안내 글', (await T.text(p, '#qb .qb-blist .qb-empty')).includes('고유어'));
    await p.click('#qb [data-k=btab-check]'); await p.click(T.btn('다시 점검'));
    T.eq('다시 점검', await p.getAttribute('#qb [data-k=btab-check]', 'aria-selected'), 'true');
    await T.done(p, '점검');
  },

  async 'Claude 안 화면'(browser, T) {
    // 흉내 window.claude: 사용자의 말에 따라 정해진 차례로 onText를 부르고 tools의 execute를 실제로 부른다
    const init = () => {
      window.__calls = []; window.__saves = []; window.__mode = 'ok'; window.__results = []; window.__prog = [];
      const sec = (input, name) => { const mark = '===' + name + '===\n', at = input.lastIndexOf(mark); if (at < 0) return null; const rest = input.slice(at + mark.length), end = rest.search(/\n===[^=\n]+===\n/); return (end < 0 ? rest : rest.slice(0, end)).trim(); };
      const snap = (at) => { const e = document.querySelector('#qb .qb-prog'), m = document.querySelector('#qb .qb-log > :last-child .qb-msgtext'); window.__prog.push([at, e ? e.textContent : null, m ? m.textContent : null]); };
      const D = (name, sentences, more) => Object.assign({ name: name, sentences: sentences }, more || {});
      const W = (defs) => ['write_definitions', { definitions: defs }];
      const steps = (said) => {
        if (said.includes('도구를 모두')) return [
          { text: '<think>도구를 부르자</think>주소를 읽어 보겠습니다.' },
          { call: W([D('아래 정의', ['손님이 도구 낱말을 확인'], { parent: '클로드 정의' }), D('더 아래 정의', ['가장 아래'], { parent: '아래 정의' }), { sentences: ['이름 없음'] }]) },
          { call: ['suggest_terms', { terms: [{ term: '도구 낱말', definition: '아래 정의' }, { term: '없는 말', definition: '아래 정의' }] }] },
          { call: ['read_url', { url: 'http://localhost:8820/doc.txt' }] },
          { call: ['read_url', {}] },
          { call: ['check_definition_tree', {}] },
          { call: ['write_build_output', { filename: '`도구.txt`', content: '```\n도구로 온 내용\n```\n' }] },
          { call: W([D('더 아래 정의', undefined, { parent: '클로드 정의' }), { name: '아래 정의', delete: true }]) },
          { text: '<think>도구를 부르자</think>주소를 읽어 보겠습니다.\n\n읽었습니다.' }];
        if (said.includes('큰 글')) return [{ call: ['read_url', { url: 'http://localhost:8820/big.txt' }] }, { text: '큰 글을 읽었습니다.' }];
        if (said.includes('되풀이')) return [1, 2, 3].map((i) => ({ call: ['check_definition_tree', {}] })).concat([4, 5, 6, 7, 8, 9].map((i) => ({ call: W([D('되풀이 ' + i, ['되풀이한 정의 문장 ' + i], { parent: '클로드 정의' })]) })), [{ call: ['read_url', { url: 'http://localhost:8820/doc.html' }] }, { call: ['check_definition_tree', {}] }]);
        if (said.includes('진행을 보여')) return [
          { think: true }, { text: '답의 첫 글' },
          { call: W([D('진행 하나', ['진행 정의 문장 하나'], { parent: '클로드 정의' }), { sentences: ['이름 없음'] }, D('진행 둘', ['진행 정의 문장 둘'], { parent: '클로드 정의' })]) },
          { think: true },
          { call: W([{ sentences: ['이름 없음'] }]) },
          { call: W([D('진행 셋', ['진행 정의 문장 셋'], { parent: '클로드 정의' })]) },
          { call: ['check_definition_tree', {}] },
          { text: '답의 첫 글\n===정의===\n# 글로만 온 정의\n- 글에 적힌 정의 문장\n===빌드 산출물===\n글.txt\n내용' }];
        if (said.includes('멈출 말')) return [{ text: '받던 말입니다.' }, { think: true }, { hang: true }];
        if (said.includes('잘린 답')) return [{ text: '끝이 잘린 답' }, { truncated: true }];
        if (said.includes('말 없이')) return [];
        return [{ think: true }, { text: 'Claude가 ' }, { call: W([D('클로드 정의', ['Claude 안 화면에서 온 정의 문장'])]) }, { text: 'Claude가 답합니다.' }];
      };
      window.claude = {
        use: async (name) => {
          if (name === 'sample') return window.__noSample ? null : async (input, opt) => {
            opt = opt || {};
            const tools = opt.tools || [];
            window.__calls.push({ input: input, keys: Object.keys(opt).sort(), tools: tools.map((t) => ({ keys: Object.keys(t).sort(), name: t.name, description: t.description, inputSchema: t.inputSchema, execute: typeof t.execute })), onText: typeof opt.onText, signal: !!(opt.signal && typeof opt.signal.aborted === 'boolean') });
            if (window.__mode !== 'ok') { if (opt.onText && window.__modeText) opt.onText({ text: window.__modeText, delta: window.__modeText }); throw window.__modeText ? { code: window.__mode, message: 'x', text: window.__modeText } : { code: window.__mode, message: 'x' }; }
            const aborted = () => { const e = new Error('aborted'); e.name = 'AbortError'; return e; };
            let text = '', truncated = false;
            const list = steps(sec(input, '사용자의 말'));
            for (let i = 0; i < list.length; i++) {
              const s = list[i];
              if (opt.signal && opt.signal.aborted) throw aborted();
              if (s.think) { opt.onText({ text: 'Thinking...', delta: '' }); snap('생각'); }
              else if (s.text != null) { const d = s.text.slice(text.length); text = s.text; opt.onText({ text: text, delta: d }); snap('글'); }
              else if (s.truncated) truncated = true;
              else if (s.hang) {
                await new Promise((r) => opt.signal.addEventListener('abort', r));
                // 멈춘 뒤에도 도구를 불러 본다
                try { window.__afterStop = await tools[0].execute({ definitions: [{ name: '멈춘 뒤의 정의', sentences: ['반영되면 안 되는 정의 문장'] }] }); } catch (e) { window.__afterStop = 'throw ' + e.name; }
                throw aborted();
              } else {
                const t = tools.find((x) => x.name === s.call[0]);
                const pr = t.execute(s.call[1]);
                snap('수행 중 ' + s.call[0]);
                let r; try { r = await pr; } catch (e) { r = 'throw ' + e.name; }
                window.__results.push(r);
                snap('수행 뒤 ' + s.call[0]);
              }
              await new Promise((r) => setTimeout(r, 5));
            }
            return { text: text, truncated: truncated };
          };
          if (name === 'downloads') return window.__noDown ? null : { save: async (o) => { window.__saves.push(o); if (window.__down) { const e = new Error('x'); e.code = window.__down; throw e; } return {}; } };
          return null;
        }
      };
    };
    const reset = (p) => p.evaluate(() => { window.__calls.length = 0; window.__results.length = 0; window.__prog.length = 0; });
    let p = await T.open(browser, { init, noLlm: true });
    T.eq('LLM과 MCP 설정을 숨김', [await T.count(p, '#qb .qb-setwin'), await T.count(p, '#qb .qb-rail button[title="LLM과 MCP 설정"]')], [0, 0]);
    T.eq('정의 트리 저장을 숨김', await T.texts(p, '#qb .qb-files button'), ['가져오기', '내보내기', '복사', '새로 시작']);
    T.ok('상태 줄에 저장과 LLM의 글이 없음', !/저장|LLM/.test(await T.text(p, '#qb .qb-status')), await T.text(p, '#qb .qb-status'));
    await T.say(p, '정리해 줘');
    const calls = await p.evaluate(() => window.__calls);
    T.eq('Claude에게 묻기: 보내기 한 번에 묻는 자리를 한 번, 첫째 값은 LLM 입력 전체인 글 하나', [calls.length, typeof calls[0].input, T.section(calls[0].input, '사용자의 말')], [1, 'string', '정리해 줘']);
    T.eq('둘째 값에 tools, onText, signal만 적고 cache는 생략', [calls[0].keys, calls[0].onText, calls[0].signal], [['onText', 'signal', 'tools'], 'function', true]);
    T.eq('tools는 도구마다 {name, description, inputSchema, execute}', [calls[0].tools.map((t) => t.keys.join()), calls[0].tools.map((t) => t.execute)], [Array(5).fill('description,execute,inputSchema,name'), Array(5).fill('function')]);
    T.eq('화면의 도구의 차례, MCP 도구는 없음', calls[0].tools.map((t) => t.name), ['write_definitions', 'suggest_terms', 'write_build_output', 'read_url', 'check_definition_tree']);
    T.eq('인자가 없는 도구의 인자의 JSON Schema', calls[0].tools[4].inputSchema, { type: 'object', properties: {} });
    T.eq('LLM 서버에는 묻지 않음', T.srv.state.llm.length, 0);
    let w = await T.work(p);
    T.eq('Claude의 도구 실행으로 정의를 반영하고 돌려준 값의 text를 답의 글로', [w.turns[1].text, w.defs, w.turns.length], ['Claude가 답합니다.', [[1, '클로드 정의', ['- Claude 안 화면에서 온 정의 문장']]], 2]);
    T.eq('execute가 돌려준 결과 글', await p.evaluate(() => window.__results), ['정의 1개를 반영했습니다.\n- 클로드 정의 | 추가']);
    // 프롬프트와 LLM 입력은 Claude 밖 화면과 같다
    const P = prompt();
    T.ok('Claude 안 화면의 프롬프트는 Claude 밖 화면과 같은 글', calls[0].input.startsWith(P.replace(/\s+$/, '') + '\n\n===사용자의 자료===\n'), calls[0].input.slice(0, 60));
    T.eq('Claude 안 화면의 LLM 입력: 같은 일곱 구역', tail(calls[0].input, P), '\n\n===사용자의 자료===\n(없음)\n\n===문답===\n사용자: 정리해 줘\n\n===정의 트리===\n(없음)\n\n===고유어 후보===\n(없음)\n\n===지금의 빌드 산출물===\n(없음)\n\n===정의 트리 점검 도구의 제안===\n(없음)\n\n===사용자의 말===\n정리해 줘\n');
    await T.shot(p, 'claude_01');
    // Claude의 도구 실행: 도구마다
    await reset(p);
    await T.say(p, '도구를 모두 써 줘');
    let cs = await p.evaluate(() => window.__calls);
    let rs = await p.evaluate(() => window.__results);
    w = await T.work(p);
    T.eq('도구를 여러 번 불러도 묻는 자리는 한 번', cs.length, 1);
    T.eq('정의 쓰기 도구의 결과는 Claude 밖 화면과 같은 글', [rs[0], rs[6]], ['정의 2개를 반영했습니다.\n- 아래 정의 | 추가\n- 더 아래 정의 | 추가\n- (정의 이름 없음) | 건너뜀\n\n정의 트리 점검 도구의 제안\n- 아래 정의: 어느 정의 문장에도 쓰이지 않은 정의 이름\n- 더 아래 정의: 어느 정의 문장에도 쓰이지 않은 정의 이름', '정의 2개를 반영했습니다.\n- 더 아래 정의 | 이동\n- 아래 정의 | 삭제\n\n정의 트리 점검 도구의 제안\n- 더 아래 정의: 어느 정의 문장에도 쓰이지 않은 정의 이름']);
    T.eq('고유어 후보 도구와 빌드 산출물 도구의 결과', [rs[1], rs[5], w.cands, w.outs], ['고유어 후보 1개를 받았습니다. 받지 않은 말은 없는 말입니다. 정의 문장에 글자 그대로 쓰인 서른 글자 이하의 새 말만 받습니다.', '빌드 산출물 「도구.txt」을 받았습니다 (9자).', [['도구 낱말', '아래 정의']], [['도구.txt', '도구로 온 내용\n']]]);
    T.eq('읽은 글을 사용자의 자료에 넣는 화면 행동의 결과: 첫 줄의 아래 줄부터 읽은 글', [rs[2], w.mats], ['읽어서 사용자의 자료 「http://localhost:8820/doc.txt」에 넣었습니다 (15자).\n빵집은 아침 7시에 연다.\n', [['http://localhost:8820/doc.txt', '빵집은 아침 7시에 연다.\n']]]);
    T.eq('인자가 틀린 호출에도 오류를 던지지 않고 결과 글', rs[3], 'url 값이 없습니다.');
    T.eq('정의 트리 점검 행동의 결과', rs[4], '정의 3, 정의 문장 3, 제안 2\n- 아래 정의: 어느 정의 문장에도 쓰이지 않은 정의 이름\n- 더 아래 정의: 어느 정의 문장에도 쓰이지 않은 정의 이름');
    T.eq('행동의 알림 글', (await T.notes(p)).slice(-2), ['행동: URL 읽기 http://localhost:8820/doc.txt', '행동: 정의 트리 점검']);
    T.eq('답의 글은 생각을 걸러 낸 text', w.turns.pop().text, '주소를 읽어 보겠습니다.\n\n읽었습니다.');
    T.eq('정의 반영: 추가, 이동, 삭제', w.defs, [[1, '클로드 정의', ['- Claude 안 화면에서 온 정의 문장']], [2, '더 아래 정의', ['- 가장 아래']]]);
    // 읽은 글이 6만 자를 넘으면
    await reset(p);
    await T.say(p, '큰 글을 읽어 줘');
    rs = await p.evaluate(() => window.__results);
    const head = '읽어서 사용자의 자료 「http://localhost:8820/big.txt」에 넣었습니다 (200010자, 결과에는 앞의 60000자만).\n';
    T.eq('읽은 글이 6만 자를 넘으면 첫 줄을 빼고 앞 6만 자까지', [rs[0].slice(0, head.length), rs[0].length - head.length, rs[0].slice(head.length) === '가'.repeat(60000), (await T.work(p)).mats[1][1].length], [head, 60000, true, 200000]);
    // 상한: execute가 불린 횟수를 도구의 종류를 가리지 않고 센다
    await reset(p);
    let nn = (await T.notes(p)).length;
    await T.say(p, '되풀이해 줘');
    rs = await p.evaluate(() => window.__results);
    w = await T.work(p);
    const LIMIT = '도구를 여덟 번 불러 더 수행하지 않습니다. 사용자에게 할 말을 적어 주세요.';
    T.eq('여덟 번째 호출까지 수행하고 아홉째부터는 수행하지 않고 결과만', [rs.length, rs.slice(0, 3).every((r) => r.startsWith('정의 2, ')), rs.slice(3, 8).map((r) => r.split('\n')[0]), rs.slice(8)], [11, true, Array(5).fill('정의 1개를 반영했습니다.'), [LIMIT, LIMIT, LIMIT]]);
    T.eq('아홉째부터의 도구는 수행하지 않음', [w.defs.map((d) => d[1]).filter((n) => /^되풀이/.test(n)), w.mats.length], [['되풀이 4', '되풀이 5', '되풀이 6', '되풀이 7', '되풀이 8'], 2]);
    T.eq('아홉째 호출을 받을 때 알림 글을 한 번, 화면 행동의 한 번에 여덟 개 상한은 쓰지 않음', [(await T.notes(p)).slice(nn), rs.includes('한 번에 여덟 개까지만 수행합니다.')], [Array(3).fill('행동: 정의 트리 점검').concat(['행동을 여덟 번 되풀이해 멈췄습니다.']), false]);
    T.eq('받은 LLM의 말이 없으면', w.turns.pop().text, '정의 트리를 고쳤습니다.');
    // Claude 답 받기: 진행 표시
    await reset(p);
    await T.say(p, '진행을 보여 줘');
    const pg = await p.evaluate(() => window.__prog);
    const line = (i) => pg[i][1] + (pg[i][2] ? ' | ' + pg[i][2] : '');
    T.eq('text가 Thinking...인 동안은 답의 글로 받지 않고 생각하고 있습니다', [pg[0][0], line(0)], ['생각', '생각하고 있습니다']);
    T.eq('그 밖의 text가 오면 문답 칸에 표시하고 답을 받고 있습니다', line(1), '답을 받고 있습니다 | 답의 첫 글');
    T.eq('정의 쓰기 도구의 execute를 마친 때부터: name이 있는 마지막 항목과 그때까지의 수', [pg[3][0], line(2), line(3)], ['수행 뒤 write_definitions', '답을 받고 있습니다 | 답의 첫 글', '정의를 작성하고 있습니다 · 진행 둘 (2개째) | 답의 첫 글']);
    T.eq('글이 온 뒤의 Thinking...은 받은 글을 그대로 둠', line(4), '생각하고 있습니다 | 답의 첫 글');
    T.eq('name이 있는 항목이 없는 호출에는 앞선 진행 표시를 유지', [line(5), line(6)], ['생각하고 있습니다 | 답의 첫 글', '생각하고 있습니다 | 답의 첫 글']);
    T.eq('다음 정의 쓰기 도구: 이 보내기에서 받은 수를 이어 셈', line(8), '정의를 작성하고 있습니다 · 진행 셋 (3개째) | 답의 첫 글');
    T.eq('그 밖의 도구의 execute를 수행하는 동안과 그 뒤', [pg[9][0], line(9), line(10)], ['수행 중 check_definition_tree', '답을 받고 있습니다 | 답의 첫 글', '답을 받고 있습니다 | 답의 첫 글']);
    w = await T.work(p);
    T.eq('답의 글에 ===정의=== 줄이 와도 말로만 표시', [w.turns.pop().text, w.defs.some((d) => d[1] === '글로만 온 정의'), w.outs.length, (await T.texts(p, '#qb .qb-builder .qb-msgtext')).pop()], ['답의 첫 글\n===정의===\n# 글로만 온 정의\n- 글에 적힌 정의 문장\n===빌드 산출물===\n글.txt\n내용', false, 1, '답의 첫 글\n===정의===\n# 글로만 온 정의\n- 글에 적힌 정의 문장\n===빌드 산출물===\n글.txt\n내용']);
    T.eq('답을 다 받으면 진행 표시를 제거', await T.count(p, '#qb .qb-prog'), 0);
    // truncated
    nn = (await T.notes(p)).length;
    await T.say(p, '잘린 답을 줘');
    T.eq('truncated가 참이면 알림 글', [(await T.notes(p)).slice(nn), (await T.work(p)).turns.pop().text], [['답이 길어 끝이 잘렸습니다.'], '끝이 잘린 답']);
    // 멈추기
    nn = (await T.notes(p)).length;
    await p.fill('#qb .qb-say', '멈출 말을 해 줘'); await p.press('#qb .qb-say', 'Enter');
    await p.waitForFunction(() => { const e = document.querySelector('#qb .qb-prog'); const m = document.querySelector('#qb .qb-log > :last-child .qb-msgtext'); return e && m && e.textContent === '생각하고 있습니다' && m.textContent === '받던 말입니다.'; });
    T.eq('기다리는 동안 멈추기 단추', await T.text(p, '#qb .qb-send'), '멈추기');
    await p.click('#qb .qb-send');
    await T.idle(p);
    w = await T.work(p);
    T.eq('멈추기: signal로 알리고 마지막 onText의 text를 그때까지 받은 LLM의 말로', [(await T.notes(p)).slice(nn), w.turns.pop().text], [['멈췄습니다.'], '받던 말입니다.']);
    T.eq('멈춘 뒤에 불린 execute는 도구를 수행하지 않고 오류를 던짐', [await p.evaluate(() => window.__afterStop), w.defs.some((d) => d[1] === '멈춘 뒤의 정의')], ['throw AbortError', false]);
    T.eq('멈춘 뒤에는 오류 알림이 없음', (await T.errs(p)).length, 0);
    T.eq('LLM 서버에는 끝까지 묻지 않음', T.srv.state.llm.length, 0);
    await p.click('#qb [data-k=tab-tree]');
    await p.click(T.btn('내보내기'));
    await p.waitForFunction(() => window.__saves.length === 1);
    T.has('내려받는 자리의 save에 filename과 data', await p.evaluate(() => window.__saves[0].filename + '|' + window.__saves[0].data), '정의_트리.md|# 클로드 정의\n- Claude 안 화면에서 온 정의 문장\n\n## 더 아래 정의\n- 가장 아래\n');
    const errs = async () => (await T.errs(p)).pop();
    await p.evaluate(() => { window.__down = 'declined'; });
    await p.click(T.btn('내보내기')); await p.waitForFunction(() => window.__saves.length === 2);
    T.eq('declined면 아무 글 없이', (await T.errs(p)).length, 0);
    await p.evaluate(() => { window.__down = 'rejected_extension'; });
    await p.click(T.btn('내보내기')); await p.waitForFunction(() => window.__saves.length === 3); await p.waitForTimeout(50);
    T.eq('rejected_extension', await errs(), 'Claude 화면에서는 이 파일 이름(정의_트리.md)으로 내려받을 수 없습니다. 내용을 복사해 쓰세요.');
    await p.evaluate(() => { window.__down = 'other'; });
    await p.click(T.btn('내보내기')); await p.waitForFunction(() => window.__saves.length === 4); await p.waitForTimeout(50);
    T.eq('그 밖의 실패', await errs(), '파일을 내려받지 못했습니다. 잠시 뒤 다시 눌러 주세요.');
    // 묻는 자리의 거절: {code, message, text}
    const turns = async () => (await T.work(p)).turns;
    let n0 = (await turns()).length;
    await p.evaluate(() => { window.__mode = 'rate_limited'; window.__modeText = '<think>생각</think>거절 앞에 받던 말'; });
    await T.say(p, '또');
    T.eq('rate_limited, 거절의 text는 그때까지 받은 LLM의 말로 문답에 기록', [await errs(), (await turns()).slice(n0).map((t) => t.who + ': ' + t.text)], ['잠시 뒤에 다시 보내 주세요. 지금은 너무 자주 물었습니다.', ['user: 또', 'builder: 거절 앞에 받던 말']]);
    n0 = (await turns()).length;
    await p.evaluate(() => { window.__mode = 'not_granted'; window.__modeText = ''; });
    await T.say(p, '또');
    T.eq('not_granted, text가 없으면 LLM의 말을 적지 않음', [await errs(), (await turns()).length - n0], ['Claude에게 묻는 일을 허락해야 문답을 진행할 수 있습니다.', 1]);
    await p.evaluate(() => { window.__mode = 'boom'; });
    await T.say(p, '또');
    T.eq('그 밖의 code', await errs(), '답을 받지 못했습니다. 다시 보내 주세요.');
    await T.done(p, 'Claude 안 화면');
    p = await T.open(browser, { init: () => { window.claude = { use: async (n) => n === 'sample' ? async (input, opt) => { await opt.tools[0].execute({ definitions: [{ name: '가', sentences: ['나'] }] }); return { text: '', truncated: false }; } : null }; }, noLlm: true });
    await T.say(p, '정리');
    await p.click(T.btn('내보내기')); await p.waitForTimeout(150);
    T.eq('내려받는 자리가 없으면', await T.errs(p), ['이 화면에서는 파일을 내려받을 수 없습니다. 내용을 복사해 쓰세요.']);
    await p.context().close();
    // 앞선 문답 빌더 작업 (window.claude.hot의 모양은 정의 트리에 없어 짐작한 모양으로 확인한다)
    p = await T.open(browser, { noLlm: true, init: () => { window.claude = { use: async (n) => n === 'sample' ? async () => ({ text: '네', truncated: false }) : null, hot: { ready: Promise.resolve({ kind: 'qna-builder', turns: [{ who: 'user', text: '앞선 말' }], defs: [[1, '앞선 정의', ['- 앞선 정의 문장']]], mats: [], cands: [], outs: [] }) } }; } });
    await p.waitForFunction(() => document.querySelector('#qb .qb-rootname').textContent === '앞선 정의');
    T.eq('hot.ready: 앞선 문답 빌더 작업으로 시작', await T.texts(p, '#qb .qb-nameb'), ['앞선 정의']);
    T.eq('hot.snapshot: 지금의 문답 빌더 작업을 돌려주는 자리', await p.evaluate(() => { const s = window.claude.hot.snapshot(); return [s.kind, s.defs.length, s.turns.length]; }), ['qna-builder', 1, 1]);
    await p.context().close();
    // 묻는 자리를 주지 않으면 Claude 밖 화면
    p = await T.open(browser, { init: () => { window.claude = { use: async () => null }; }, noLlm: true });
    await p.waitForSelector('#qb .qb-setwin');
    T.eq('묻는 자리를 주지 않으면 Claude 밖 화면으로 동작', await T.count(p, '#qb .qb-rail button[title="LLM과 MCP 설정"]'), 1);
    await p.fill('#qb .qb-setwin input >> nth=0', T.LLM);
    await p.click(T.btn('닫기'));
    await T.say(p, '빵집 예약을 정리하고 싶어');
    T.eq('Claude 밖 화면으로 동작할 때는 LLM 요청의 tools', [T.toolNames(T.srv.state.llm[0]).slice(0, 3), (await T.work(p)).defs.length], [['write_definitions', 'suggest_terms', 'write_build_output'], 3]);
    T.eq('Claude 밖 화면과 Claude 안 화면이 같은 도구 이름, 도구의 설명, 인자의 JSON Schema와 같은 프롬프트', [T.srv.state.llm[0].body.tools.map((t) => ({ name: t.function.name, description: t.function.description, inputSchema: t.function.parameters })), T.lastInput().startsWith(P.replace(/\s+$/, '') + '\n\n===사용자의 자료===\n')], [calls[0].tools.map((t) => ({ name: t.name, description: t.description, inputSchema: t.inputSchema })), true]);
    await T.done(p, 'Claude 밖 화면으로');
  }
};
