// 틀린 호출의 결과 글, 요청 다시 보내기, 다시 받기
const fs = require('fs');
const path = require('path');
const ROOT = path.resolve(__dirname, '..', '..');
const TREE = require('child_process').execFileSync('python3', ['-c', 'import sys\nsys.path.insert(0, "definition-tree")\nimport tree\nsys.stdout.write(tree.read(sys.argv[1]) + "\\n")', 'qna-builder-html'], { cwd: ROOT, encoding: 'utf8' });

const UNREACH = 'LLM 주소에 닿지 못했습니다. 주소가 맞는지, 이 페이지에서 그 주소로 보내는 것이 막혀 있지 않은지 확인해 주세요.';
const statusErr = (st, text) => 'LLM이 ' + st + '로 답했습니다.' + (text ? ' LLM이 보낸 글: ' + text : '') + ' 주소, 모델, 키와 함께 보내는 값을 확인해 주세요.';

function tools(T) {
  const S = T.srv.state, call = T.srv.call;
  // 정의 트리에 `…`로 적힌 값과 글자 그대로 같은 글인지 보고 그 글을 돌려준다
  const lit = (s) => { T.ok('정의 트리에 글자 그대로 있는 값: ' + s.slice(0, 24), TREE.includes('`' + s + '`'), s); return s; };
  const play = (...a) => { S.script.length = 0; a.forEach((x) => S.script.push(x)); };
  const A = (content, tool_calls, more) => ({ answer: Object.assign({ content: content || '' }, tool_calls ? { tool_calls } : {}, more || {}) });
  const turns = async (p) => (await T.work(p)).turns.map((t) => t.who + ': ' + t.text);
  const send = async (p, text) => { await p.fill('#qb .qb-say', text); await p.press('#qb .qb-say', 'Enter'); };
  return { S, call, lit, play, A, turns, send };
}

module.exports = {
  async '틀린 호출의 결과 글'(browser, T) {
    const { S, call, lit, play, A, turns } = tools(T);
    const BAD = lit('인자가 JSON으로 읽히지 않아 수행하지 않았습니다. 인자 전체를 JSON 객체 하나로 고쳐 같은 도구를 다시 불러 주세요.');
    const CUT = lit('답이 길이 한도에서 끊겨 인자가 끝까지 오지 않았습니다. 수행하지 않았습니다. 한 번에 넘기는 내용을 줄여 다시 불러 주세요. write_definitions는 정의를 더 적게 나눠 여러 번 부르면 됩니다.');
    const SAME = lit('바뀐 내용이 없습니다. 넘긴 정의 N개가 모두 지금의 정의 트리와 같습니다. 고칠 정의는 sentences에 고친 정의 문장 전체를 적어 다시 불러 주세요.');
    const NONAME = lit('바뀐 내용이 없습니다. name이 있는 항목이 없어 반영한 정의가 없습니다. definitions의 항목마다 name을 적어 다시 불러 주세요.');
    const NOTERM = lit('바뀐 내용이 없습니다. 받은 고유어 후보가 없습니다.');
    const SAMEOUT = lit('바뀐 내용이 없습니다. 빌드 산출물 「파일 이름」이 지금 내용과 같습니다.');
    const EMPTY = lit('빈 답을 받았습니다. 다시 보내 주세요.');
    const LONG = lit('답이 길어 끝이 잘렸습니다.');
    const names = async (p) => (await T.work(p)).defs.map((d) => d[1]);
    const half = '{"definitions":[{"name":"읽히다 만 정의","sentences":["반영되면 안 되는 정의 문장"]}';
    const good = (name) => call('write_definitions', { definitions: [{ name: name, parent: '빵집 예약', sentences: ['끝까지 온 정의 문장'] }] });

    let p = await T.open(browser, { work: T.TREE });
    // JSON으로 읽히지 않는 인자
    play(A('', [call('write_definitions', half)]), A('고쳐서 다시 불렀습니다.'));
    let n = S.llm.length;
    await T.say(p, '틀린 인자');
    T.eq('JSON으로 읽히지 않는 인자: 수행하지 않고 결과 글을 돌려주어 같은 차례 안에서 다시 묻기', [S.llm.length - n, T.results(), (await turns(p)).pop(), (await T.errs(p)).length], [2, [BAD], 'builder: 고쳐서 다시 불렀습니다.', 0]);
    T.eq('읽히는 부분까지 통째로 버림', await names(p), ['빵집 예약', '예약 주문', '예약 접수']);
    // 틀린 호출만 있고 말이 없으면 수행한 도구 호출이 없는 빈 답
    play(A('', [call('write_definitions', half)]), A(''), A(''));
    n = S.llm.length;
    await T.say(p, '틀린 인자뿐');
    T.eq('틀린 호출은 수행한 도구 호출이 아님: 말도 없으면 문답 빌더의 말을 적지 않고 오류 알림', [S.llm.length - n, (await turns(p)).pop(), (await T.errs(p)).pop()], [3, 'user: 틀린 인자뿐', EMPTY]);

    // 길이 한도에서 끊긴 도구 호출: 읽히는 호출은 수행하고 마지막 호출에만 끊긴 결과 글
    play(A('', [good('끊김 하나'), call('write_definitions', '{"definitions":[{"name":"끊김 둘","sentences":["끝까지 오지')], { finish: 'length' }), A('나눠서 다시 불렀습니다.'));
    await T.say(p, '끊긴 호출');
    let r = T.results();
    T.eq('finish_reason이 length인 답: 읽히는 호출은 그대로 수행, 마지막 호출의 인자가 읽히지 않으면 끊긴 결과 글', [r[0].split('\n').slice(0, 2), r[1], (await names(p)).filter((x) => /끊김/.test(x)), (await turns(p)).pop()],
      [['정의 1개를 반영했습니다.', '- 끊김 하나 | 추가'], CUT, ['끊김 하나'], 'builder: 나눠서 다시 불렀습니다.']);
    play(A('', [call('suggest_terms', '{"terms":[{"term":"받을'), good('끊김 셋')], { finish: 'length' }), A('끝.'));
    await T.say(p, '끊긴 호출 둘');
    r = T.results();
    T.eq('끊긴 답에서 마지막이 아닌 호출의 인자가 읽히지 않으면 JSON 결과 글, 읽히는 마지막 호출은 수행', [r[0], r[1].split('\n')[1]], [BAD, '- 끊김 셋 | 추가']);
    play(A('', [call('write_definitions', half)], { finish: 'tool_calls' }), A('끝.'));
    await T.say(p, '끊기지 않은 호출');
    T.eq('finish_reason이 length가 아니면 마지막 호출에도 JSON 결과 글', T.results(), [BAD]);
    // 글만 끊긴 답
    play(A('길게 이어지다 끊긴 말', null, { finish: 'length' }));
    n = S.llm.length;
    await T.say(p, '끊긴 글');
    T.eq('도구 호출 없이 글만 온 끊긴 답: 그 글을 LLM의 말로 받고 알림 글', [S.llm.length - n, (await turns(p)).pop(), (await T.notes(p)).pop()], [1, 'builder: 길게 이어지다 끊긴 말', LONG]);
    play(A('끝까지 온 말', null, { finish: 'stop', noDone: true }));
    n = S.llm.length;
    await T.say(p, '끝까지 온 글');
    T.eq('finish_reason이 stop이면 알림 글이 없고, [DONE] 줄이 없어도 finish_reason이 든 조각을 받았으면 끊긴 것이 아님', [S.llm.length - n, (await turns(p)).pop(), (await T.notes(p)).filter((x) => x === LONG).length, (await T.errs(p)).length], [1, 'builder: 끝까지 온 말', 1, 1]);

    // 바뀐 것이 없는 호출
    play(A('', [call('write_definitions', { definitions: [{ name: '예약 주문' }, { name: '예약 접수', sentences: ['점원이 예약 주문을 확인하는 일'] }, { sentences: ['이름 없음'] }] })]), A('그대로입니다.'));
    await T.say(p, '모두 그대로');
    T.eq('name이 있는 항목이 모두 그대로이면 결과의 첫 줄', T.results()[0].split('\n').slice(0, 4), [SAME.replace('N개', '2개'), '- 예약 주문 | 그대로', '- 예약 접수 | 그대로', '- (정의 이름 없음) | 건너뜀']);
    play(A('', [call('write_definitions', { definitions: [{ sentences: ['이름 없음'] }, { parent: '빵집 예약' }] })]), A('이름을 적겠습니다.'));
    await T.say(p, '이름 없는 항목만');
    T.eq('name이 있는 항목이 하나도 없으면', T.results(), [NONAME]);
    play(A('', [call('suggest_terms', { terms: [{ term: '없는 낱말' }, { term: '예약 주문' }] }), call('suggest_terms', { terms: [] })]), A('후보가 없습니다.'));
    await T.say(p, '후보 0개');
    T.eq('받은 고유어 후보가 없으면', T.results(), [NOTERM + ' 받지 않은 말은 없는 낱말, 예약 주문입니다. 정의 문장에 글자 그대로 쓰인 서른 글자 이하의 새 말만 받습니다.', NOTERM]);
    play(A('', [call('write_build_output', { filename: '같은.txt', content: '같은 내용\n' }), call('write_build_output', { filename: '`같은.txt`', content: '```\n같은 내용\n```\n' }), call('write_build_output', { filename: '같은.txt', content: '다른 내용' })]), A('파일을 넘겼습니다.'));
    await T.say(p, '같은 산출물');
    T.eq('같은 파일 이름의 빌드 산출물이 이미 같은 내용이면', [T.results(), (await T.work(p)).outs], [['빌드 산출물 「같은.txt」을 받았습니다 (6자).', SAMEOUT.replace('파일 이름', '같은.txt'), '빌드 산출물 「같은.txt」을 받았습니다 (6자).'], [['같은.txt', '다른 내용\n']]]);
    await T.done(p, '틀린 호출의 결과 글');

    // 조금씩 받기를 끈 화면: 답의 choices[0].finish_reason
    p = await T.open(browser, { work: T.TREE, cfg: { stream: false } });
    play(A('', [good('한 번에 하나'), call('write_definitions', '{"definitions":[{"name":"한 번에 둘"')], { finish: 'length' }), A('긴 말이 끊김', null, { finish: 'length' }));
    await T.say(p, '한 번에 받은 끊긴 호출');
    T.eq('한 번에 받은 답의 finish_reason', [T.results()[1], (await turns(p)).pop(), (await T.notes(p)).pop()], [CUT, 'builder: 긴 말이 끊김', LONG]);
    await T.done(p, '한 번에 받은 끊긴 답');
  },

  async '요청 다시 보내기'(browser, T) {
    const { S, call, lit, play, A, turns, send } = tools(T);
    const EMPTY = lit('빈 답을 받았습니다. 다시 보내 주세요.');
    const CUTERR = lit('답을 받다가 연결이 끊겼습니다. 다시 보내 주세요.');
    const UNREAD = lit('LLM의 답을 읽지 못했습니다. 주소가 OpenAI 호환 형식의 LLM인지 확인해 주세요.');
    T.ok('다시 보낼 상태 번호의 목록', TREE.includes('- 다시 보낼 상태 번호는 `408`, `500`, `502`, `503`, `504`'));
    T.ok('진행 표시 글', TREE.includes('`다시 보내고 있습니다 … N초`'));
    let p = await T.open(browser, { work: T.TREE });
    const sameCall = () => call('write_definitions', { definitions: [{ name: '예약 주문' }] });

    // 다시 보내는 경우 하나하나
    const kinds = [['주소에 닿지 못함', { drop: true }], ['상태 번호 408', { status: 408, text: '늦음' }], ['상태 번호 500', { status: 500, text: '고장' }], ['상태 번호 502', { status: 502 }], ['상태 번호 503', { status: 503, text: '바쁨' }], ['상태 번호 504', { status: 504 }],
      ['JSON으로 읽히지 않는 200번대 답', { raw: '<html>문지기의 글</html>' }], ['받다가 끊김', { cut: '끊기기 전에 보이던 글' }], ['받다가 끊긴 도구 호출', { cut: '', calls: [call('write_definitions', { definitions: [{ name: '끊긴 정의', sentences: ['수행되면 안 됨'] }] })] }],
      ['빈 답', A('')], ['LLM의 생각만 온 답', A('<think>답에 섞인 생각뿐</think>', null, { reasoning: '따로 온 생각뿐' })]];
    for (const [name, first] of kinds) {
      play(first, A('다시 받은 답'));
      const n = S.llm.length, e0 = (await T.errs(p)).length;
      await T.say(p, '다시 보내기: ' + name);
      const rq = S.llm.slice(n);
      T.eq('다시 보냄 (' + name + '): 한 번 더, 같은 messages와 그 밖의 값, 1초 뒤, 사용자에게 알리지 않음', [rq.length, rq.length === 2 && JSON.stringify(rq[0].body) === JSON.stringify(rq[1].body), rq.length === 2 && rq[1].at - rq[0].at >= 1000, (await turns(p)).slice(-2), (await T.errs(p)).length - e0],
        [2, true, true, ['user: 다시 보내기: ' + name, 'builder: 다시 받은 답'], 0]);
    }
    T.eq('끊긴 답의 도구 호출은 수행하지 않음', (await T.work(p)).defs.map((d) => d[1]), ['빵집 예약', '예약 주문', '예약 접수']);

    // 다시 보내지 않는 상태 번호
    for (const st of [400, 401, 403, 404, 422, 429, 501]) {
      play({ status: st, text: '거절' });
      const n = S.llm.length;
      await T.say(p, '다시 보내지 않기 ' + st);
      T.eq('다시 보내지 않음 (상태 번호 ' + st + '): 곧바로 LLM 오류 알림', [S.llm.length - n, (await T.errs(p)).pop()], [1, statusErr(st, '거절')]);
    }
    // 한 번까지만, 두 번째도 실패할 때의 알림 글
    const twice = async (name, a, b, err, last) => {
      play(a, b, A('오면 안 되는 답'));
      const n = S.llm.length;
      await T.say(p, '두 번 실패: ' + name);
      T.eq('두 번째도 실패 (' + name + '): 한 번만 다시 보내고 그 실패의 알림', [S.llm.length - n, S.script.length, (await T.errs(p)).pop(), (await turns(p)).pop()], [2, 1, err, last || 'user: 두 번 실패: ' + name]);
    };
    await twice('상태 번호', { status: 500, text: '고장' }, { status: 503, text: '또 고장' }, statusErr(503, '또 고장'));
    await twice('닿지 못함', { drop: true }, { drop: true }, UNREACH);
    await twice('읽히지 않는 답', { raw: 'x' }, { raw: '{"choices":' }, UNREAD);
    await twice('빈 답 뒤의 상태 번호', A(''), { status: 502 }, statusErr(502, ''));
    await twice('빈 답', A(''), A('  '), EMPTY);
    await twice('받다가 끊김', { cut: '첫째로 끊긴 글' }, { cut: '<think>생각</think>둘째로 끊긴 글' }, CUTERR, 'builder: 둘째로 끊긴 글');
    // 수행한 도구 호출이 있는 보내기의 빈 답은 차례의 끝: 다시 보내지 않는다
    T.ok('수행한 도구 호출이 있으면 다시 보내지 않는다는 정의 문장', TREE.includes('수행한 도구 호출이 있으면 화면이 글과 도구 호출이 모두 없는 답을 차례의 끝으로 보고 다시 보내지 않고 종료'));
    play(A('', [sameCall()]), A(''), A('오면 안 되는 답'));
    let n = S.llm.length, e0 = (await T.errs(p)).length, t0 = Date.now();
    await T.say(p, '도구 뒤의 빈 답');
    T.eq('수행한 도구 호출이 있는 차례의 빈 답: 다시 보내지 않고 정의 트리를 고쳤습니다.로 종료', [S.llm.length - n, S.script.length, (await turns(p)).pop(), T.lastReq().body.messages.filter((m) => m.role === 'tool').length, (await T.errs(p)).length - e0, Date.now() - t0 < 1000], [2, 1, 'builder: 정의 트리를 고쳤습니다.', 1, 0, true]);
    play(A('먼저 한 말', [sameCall()]), A('<think>생각뿐</think>'), A('오면 안 되는 답'));
    n = S.llm.length;
    await T.say(p, '말과 도구 뒤의 빈 답');
    T.eq('수행한 도구 호출이 있는 차례의 생각만 온 답: 다시 보내지 않고 앞서 받은 말로 종료', [S.llm.length - n, (await turns(p)).pop()], [2, 'builder: 먼저 한 말']);
    // 수행한 도구 호출이 없는 차례 (틀린 호출뿐)의 빈 답은 한 번 다시 보낸다
    play(A('', [call('write_definitions', '{"definitions":[')]), A(''), A('다시 받은 답'), A('오면 안 되는 답'));
    n = S.llm.length;
    await T.say(p, '틀린 호출 뒤의 빈 답');
    T.eq('수행한 도구 호출이 없는 차례의 빈 답: 한 번 다시 보냄', [S.llm.length - n, S.script.length, (await turns(p)).pop()], [3, 1, 'builder: 다시 받은 답']);
    // 수행한 도구 호출이 있어도 서버 오류에는 다시 보낸다
    play(A('', [sameCall()]), { status: 503 }, A('오류 뒤에 받은 답'));
    n = S.llm.length;
    await T.say(p, '도구 뒤의 서버 오류');
    T.eq('수행한 도구 호출이 있는 차례의 서버 오류: 한 번 다시 보냄', [S.llm.length - n, (await turns(p)).pop()], [3, 'builder: 오류 뒤에 받은 답']);

    // 진행 표시
    play({ status: 502 }, { wait: 900, answer: { content: '늦게 온 답' } });
    await send(p, '진행 표시');
    await p.waitForFunction(() => { const e = document.querySelector('#qb .qb-wait'); return e && /다시 보내고/.test(e.textContent); }, null, { timeout: 5000 });
    T.ok('다시 보내는 동안의 진행 표시', /^다시 보내고 있습니다 … \d+초$/.test(await T.text(p, '#qb .qb-wait')), await T.text(p, '#qb .qb-wait'));
    T.eq('다시 보내는 동안 다시 받기 단추는 숨김', await T.count(p, '#qb [data-k=redo]'), 0);
    await T.idle(p);
    T.eq('답을 다 받으면 진행 표시를 제거', [await T.count(p, '#qb .qb-wait'), (await turns(p)).pop()], [0, 'builder: 늦게 온 답']);
    play({ wait: 700, answer: { content: '처음 보낸 요청의 답' } });
    await send(p, '처음 보내는 요청');
    await p.waitForSelector('#qb .qb-wait');
    T.ok('처음 보낸 요청의 진행 표시에는 다시 보내는 글이 없음', /^… \d+초$/.test(await T.text(p, '#qb .qb-wait')), await T.text(p, '#qb .qb-wait'));
    await T.idle(p);
    // 받다가 끊긴 답의 글은 문답 칸에서 제거
    play({ cut: '끊기기 전에 보이던 글', hold: 500 }, { wait: 600, answer: { content: '새 답' } });
    await send(p, '끊긴 글 지우기');
    await p.waitForFunction(() => /끊기기 전에 보이던 글/.test(document.querySelector('#qb .qb-log').textContent), null, { timeout: 5000 });
    await p.waitForFunction(() => { const e = document.querySelector('#qb .qb-wait'); return e && /다시 보내고/.test(e.textContent); }, null, { timeout: 5000 });
    T.ok('다시 보내는 동안 문답 칸에 보이던 끊긴 답의 글을 제거', !/끊기기 전에 보이던 글/.test(await T.text(p, '#qb .qb-log')));
    await T.idle(p);

    // 멈추기
    play({ wait: 2500, answer: { content: '늦은 답' } }, A('오면 안 되는 답'));
    n = S.llm.length;
    await send(p, '멈출 요청');
    await p.waitForSelector('#qb .qb-send.qb-stop'); await p.waitForTimeout(300);
    await p.click('#qb .qb-send'); await T.idle(p);
    await p.waitForTimeout(1400);
    T.eq('멈추기를 누른 요청은 다시 보내지 않음', [S.llm.length - n, (await T.notes(p)).pop(), (await turns(p)).pop()], [1, '멈췄습니다.', 'user: 멈출 요청']);
    await p.waitForTimeout(1200);
    play({ status: 500 }, A('오면 안 되는 답'));
    n = S.llm.length;
    await send(p, '기다리다 멈춤');
    await p.waitForFunction(() => { const e = document.querySelector('#qb .qb-wait'); return e && /다시 보내고/.test(e.textContent); }, null, { timeout: 5000 });
    await p.click('#qb .qb-send'); await T.idle(p);
    await p.waitForTimeout(1400);
    T.eq('1초를 기다리는 동안 멈추기를 누르면 다시 보내는 일을 취소', [S.llm.length - n, S.script.length, (await T.notes(p)).pop()], [1, 1, '멈췄습니다.']);

    // 여덟 번 상한: 다시 보낸 요청은 세지 않는다
    play(null, { status: 503 });
    n = S.llm.length;
    await T.say(p, '행동을 되풀이해 줘');
    T.eq('다시 보낸 요청은 여덟 번에 세지 않음: 요청은 아홉 번, 묻기는 여덟 번', [S.llm.length - n, (await T.notes(p)).pop(), S.llm[S.llm.length - 1].body.messages.filter((m) => m.role === 'assistant').length], [9, '행동을 여덟 번 되풀이해 멈췄습니다.', 7]);
    // 틀린 호출의 결과를 돌려준 때에도 여덟 번까지만
    play(...Array.from({ length: 9 }, () => A('', [call('write_definitions', '{"definitions":[')])));
    n = S.llm.length;
    await T.say(p, '틀린 호출을 되풀이');
    T.eq('틀린 호출의 결과를 돌려준 때에도 여덟 번까지만 다시 질문', [S.llm.length - n, (await T.notes(p)).pop(), (await T.errs(p)).pop()], [8, '행동을 여덟 번 되풀이해 멈췄습니다.', EMPTY]);
    await T.done(p, '요청 다시 보내기');

    // 조금씩 받기를 끈 화면
    p = await T.open(browser, { work: T.TREE, cfg: { stream: false } });
    play({ raw: '' }, A('한 번에 다시 받은 답'));
    n = S.llm.length;
    await T.say(p, '한 번에 받기');
    T.eq('조금씩 받기를 끈 화면도 다시 보냄', [S.llm.length - n, (await turns(p)).pop()], [2, 'builder: 한 번에 다시 받은 답']);
    await T.done(p, '한 번에 받는 화면의 요청 다시 보내기');

    // Claude 안 화면: 묻는 자리의 호출 하나를 같은 LLM 입력으로 통째로 다시
    const init = () => {
      window.__plan = []; window.__calls = []; window.__res = [];
      window.claude = { use: async (name) => name !== 'sample' ? null : async (input, opt) => {
        window.__calls.push({ input: input, at: Date.now() });
        const s = window.__plan.shift() || { text: '기본 답' };
        if (s.wait) await new Promise((r) => setTimeout(r, s.wait));
        if (s.say) opt.onText({ text: s.say, delta: s.say });
        for (const c of s.exec || []) window.__res.push(await opt.tools.find((t) => t.name === c[0]).execute(c[1]));
        if (s.code) throw Object.assign({ code: s.code, message: 'x' }, s.errText ? { text: s.errText } : {});
        if (s.boom) throw new Error('boom');
        return { text: s.text || '', truncated: false };
      } };
    };
    p = await T.open(browser, { init, noLlm: true });
    const inside = async (name, plan, want) => {
      await p.evaluate((pl) => { window.__plan = pl; window.__calls = []; }, plan);
      const e0 = (await T.errs(p)).length;
      await T.say(p, 'Claude: ' + name);
      const c = await p.evaluate(() => window.__calls), w = await T.work(p);
      const left = await p.evaluate(() => window.__plan.length);
      T.eq('Claude 안 화면 (' + name + ')', [c.length, c.length < 2 || c[0].input === c[1].input, c.length < 2 || c[1].at - c[0].at >= 1000, left, (await T.errs(p)).slice(e0), w.turns[w.turns.length - 1].who + ': ' + w.turns[w.turns.length - 1].text],
        [want.calls, true, true, want.left || 0, want.errs || [], want.last || 'user: Claude: ' + name]);
    };
    const NOANS = lit('답을 받지 못했습니다. 다시 보내 주세요.');
    const W1 = ['write_definitions', { definitions: [{ name: '클로드 정의', sentences: ['Claude 안 화면에서 온 정의 문장'] }] }];
    await inside('그 밖의 code로 거절하면 다시 호출', [{ code: 'overloaded', say: '거절 앞의 말', errText: '거절 앞의 말' }, { text: '다시 받은 답' }], { calls: 2, last: 'builder: 다시 받은 답' });
    await inside('code 없이 거절해도 다시 호출', [{ boom: true }, { text: '다시 받은 답' }], { calls: 2, last: 'builder: 다시 받은 답' });
    await inside('빈 답이면 다시 호출', [{ text: '' }, { text: '다시 받은 답' }], { calls: 2, last: 'builder: 다시 받은 답' });
    await inside('생각만 온 답도 빈 답', [{ text: '<think>생각뿐</think>' }, { text: '다시 받은 답' }], { calls: 2, last: 'builder: 다시 받은 답' });
    await inside('rate_limited에는 다시 호출하지 않음', [{ code: 'rate_limited' }, { text: '오면 안 되는 답' }], { calls: 1, left: 1, errs: ['잠시 뒤에 다시 보내 주세요. 지금은 너무 자주 물었습니다.'] });
    await inside('not_granted에는 다시 호출하지 않음', [{ code: 'not_granted' }, { text: '오면 안 되는 답' }], { calls: 1, left: 1, errs: ['Claude에게 묻는 일을 허락해야 문답을 진행할 수 있습니다.'] });
    await inside('execute가 불린 뒤의 거절에는 다시 호출하지 않음', [{ exec: [W1], code: 'overloaded' }, { text: '오면 안 되는 답' }], { calls: 1, left: 1, errs: [NOANS] });
    await inside('execute가 불린 뒤의 빈 답에는 다시 호출하지 않음', [{ exec: [W1], text: '' }, { text: '오면 안 되는 답' }], { calls: 1, left: 1, last: 'builder: 정의 트리를 고쳤습니다.' });
    await inside('한 번까지만: 다시 호출해도 거절이면 오류 알림', [{ code: 'overloaded' }, { code: 'overloaded', errText: '<think>x</think>둘째 거절 앞의 말' }, { text: '오면 안 되는 답' }], { calls: 2, left: 1, errs: [NOANS], last: 'builder: 둘째 거절 앞의 말' });
    await inside('다시 받은 답도 빈 답', [{ text: '' }, { text: ' ' }, { text: '오면 안 되는 답' }], { calls: 2, left: 1, errs: [EMPTY] });
    await p.evaluate(() => { window.__plan = [{ code: 'overloaded' }, { wait: 700, text: '늦게 온 답' }]; });
    await send(p, 'Claude: 진행 표시');
    await p.waitForFunction(() => { const e = document.querySelector('#qb .qb-wait'); return e && /다시 보내고/.test(e.textContent); }, null, { timeout: 5000 });
    T.ok('Claude 안 화면의 다시 보내는 동안의 진행 표시', /^다시 보내고 있습니다 … \d+초$/.test(await T.text(p, '#qb .qb-wait')), await T.text(p, '#qb .qb-wait'));
    await T.idle(p);
    await p.evaluate(() => { window.__plan = [{ boom: true }, { text: '오면 안 되는 답' }]; window.__calls = []; });
    await send(p, 'Claude: 기다리다 멈춤');
    await p.waitForFunction(() => { const e = document.querySelector('#qb .qb-wait'); return e && /다시 보내고/.test(e.textContent); }, null, { timeout: 5000 });
    await p.click('#qb .qb-send'); await T.idle(p); await p.waitForTimeout(1300);
    T.eq('Claude 안 화면: 1초를 기다리는 동안 멈추면 다시 호출하지 않음', [await p.evaluate(() => window.__calls.length), (await T.notes(p)).pop()], [1, '멈췄습니다.']);
    // Claude 안 화면의 다시 받기
    await p.evaluate(() => { window.__plan = [{ exec: [['write_definitions', { definitions: [{ name: '버릴 정의', sentences: ['버릴 정의 문장'] }] }]], text: '버릴 답' }, { text: '새로 받은 답' }]; window.__calls = []; });
    const before = (await T.work(p)).defs;
    await T.say(p, 'Claude: 다시 받기');
    T.eq('Claude 안 화면: 차례가 끝나면 다시 받기 단추', [await T.count(p, '#qb [data-k=redo]'), (await T.work(p)).defs.length - before.length], [1, 1]);
    await p.click('#qb [data-k=redo]'); await T.idle(p);
    const cw = await T.work(p), cc = await p.evaluate(() => window.__calls);
    T.eq('Claude 안 화면의 다시 받기: 정의 트리를 답을 받기 전으로, 같은 말을 한 번만 남겨 다시', [cw.defs, cw.turns.slice(-2).map((t) => t.text), cw.turns.filter((t) => t.text === 'Claude: 다시 받기').length, cc.length, T.section(cc[1].input, '사용자의 말')],
      [before, ['Claude: 다시 받기', '새로 받은 답'], 1, 2, 'Claude: 다시 받기']);
    await T.done(p, 'Claude 안 화면의 요청 다시 보내기');
  },

  async '다시 받기'(browser, T) {
    const { S, call, lit, play, A, turns } = tools(T);
    const CMD = '다시 받기: 마지막 답을 버리고 같은 말로 다시';
    T.ok('명령 이름', TREE.includes('- 명령 `' + CMD + '`는'));
    const TIP = lit('이 답을 버리고 같은 말로 다시 받습니다. 이 답으로 바뀐 정의 트리, 고유어 후보, 빌드 산출물, 사용자의 자료도 답을 받기 전으로 돌아갑니다.');
    const NOTE = lit('답을 버리고 다시 받습니다.');
    const WHY = lit('다시 받을 답이 없습니다');
    const redo = '#qb [data-k=redo]';
    const has = (p) => T.count(p, redo);
    const cmdRow = async (p) => {
      await p.keyboard.press('Control+Shift+P');
      await p.fill('#qb .qb-cmdin', '다시 받기');
      const r = await p.$eval('#qb .qb-cmd', (e) => [e.querySelector('span').textContent, e.classList.contains('qb-off'), e.getAttribute('aria-disabled'), e.querySelector('.qb-why') ? e.querySelector('.qb-why').textContent : null]);
      await p.keyboard.press('Escape');
      return r;
    };
    // 단추가 다른 것과 겹치지 않는지: 문답 칸 안에 있고 문답 칸의 다른 줄, 말 적는 칸과 겹치지 않는다
    const place = (p) => p.evaluate(() => {
      const b = document.querySelector('#qb [data-k=redo]'), log = document.querySelector('#qb .qb-log');
      if (!b) return null;
      const r = b.getBoundingClientRect(), L = log.getBoundingClientRect(), C = document.querySelector('#qb .qb-compose').getBoundingClientRect();
      const hit = (a) => !(a.right <= r.left || a.left >= r.right || a.bottom <= r.top || a.top >= r.bottom);
      const kids = Array.from(log.children), others = kids.filter((k) => k !== b);
      return { last: kids[kids.length - 1] === b, left: Math.round(r.left - L.left) <= 16, inside: r.left >= L.left && r.right <= L.right && r.top >= L.top && r.bottom <= L.bottom + 0.5, overlap: others.filter((k) => hit(k.getBoundingClientRect())).length + (hit(C) ? 1 : 0), below: others.length ? r.top >= others[others.length - 1].getBoundingClientRect().bottom : true, size: r.width > 30 && r.height > 12 };
    });
    const GOOD = { last: true, left: true, inside: true, overlap: 0, below: true, size: true };

    let p = await T.open(browser, { work: T.TREE, edit: true });
    T.eq('마지막 차례의 기록이 없으면 단추를 숨김', await has(p), 0);
    T.eq('명령 찾기: 기록이 없으면 누를 수 없는 모습과 까닭', await cmdRow(p), [CMD, true, 'true', WHY]);
    let n = S.llm.length;
    await T.cmd(p, CMD);
    T.eq('누를 수 없는 명령은 실행하지 않음', [S.llm.length - n, await T.count(p, '#qb .qb-cmdin')], [0, 1]);
    await p.keyboard.press('Escape');

    // 정의 트리, 고유어 후보, 빌드 산출물, 사용자의 자료를 모두 바꾸는 차례
    const all = () => A('버릴 답', [call('write_definitions', { definitions: [{ name: '버릴 정의', parent: '빵집 예약', sentences: ['손님이 받을 날을 확인'] }, { name: '예약 접수', delete: true }] }),
      call('suggest_terms', { terms: [{ term: '받을 날', definition: '예약 주문' }] }), call('write_build_output', { filename: '버릴.txt', content: '버릴 내용' }), call('read_url', { url: 'http://localhost:8820/doc.txt' })]);
    const before = await T.work(p);
    play(all(), { wait: 500, answer: { content: '버릴 답의 뒷말' } });
    await p.fill('#qb .qb-say', '모두 바꿔 줘'); await p.press('#qb .qb-say', 'Enter');
    await p.waitForSelector('#qb .qb-send.qb-stop');
    T.eq('LLM의 답을 기다리는 동안 단추를 숨김', await has(p), 0);
    await T.idle(p);
    let w = await T.work(p);
    T.eq('그 차례에 바뀐 것', [w.defs.map((d) => d[1]), w.cands, w.outs, w.mats.map((m) => m[0]), w.turns.slice(-2).map((t) => t.text)], [['빵집 예약', '예약 주문', '버릴 정의'], [['받을 날', '예약 주문']], [['버릴.txt', '버릴 내용\n']], ['http://localhost:8820/doc.txt'], ['모두 바꿔 줘', '버릴 답\n\n버릴 답의 뒷말']]);
    T.eq('차례가 끝나면 문답의 마지막 말 아래에 왼쪽에 붙은 단추, 다른 것과 겹치지 않음', [await T.texts(p, redo), await place(p)], [['다시 받기'], GOOD]);
    T.eq('마우스를 올리면 뜨는 글', await p.getAttribute(redo, 'title'), TIP);
    T.eq('명령 찾기: 기록이 있으면 누를 수 있는 모습', await cmdRow(p), [CMD, false, null, null]);
    T.eq('마지막 차례의 기록은 브라우저 보관에서 제외', [Object.keys(w).sort(), JSON.stringify(w).includes('"last"')], [['cands', 'defs', 'dirty', 'kind', 'mats', 'outs', 'turns', 'undo', 'unit', 'wrap'], false]);
    await T.shot(p, '다시받기-넓은-화면');
    // 누른다
    play({ wait: 500, answer: { content: '새로 받은 답' } });
    n = S.llm.length;
    await p.click(redo);
    await p.waitForSelector('#qb .qb-send.qb-stop');
    T.eq('누르면 곧바로 복구하고 알림 글, 기다리는 동안 단추를 숨김', [(await T.notes(p)).pop(), await has(p), await T.texts(p, '#qb .qb-msg.qb-user').then((a) => a.filter((x) => x === '모두 바꿔 줘').length)], [NOTE, 0, 1]);
    await T.idle(p);
    w = await T.work(p);
    T.eq('문답 빌더 작업 전체가 답을 받기 전으로: 정의 트리, 고유어 후보, 빌드 산출물, 화면 행동으로 읽어 넣은 사용자의 자료', [w.defs, w.cands, w.outs, w.mats], [before.defs, before.cands, before.outs, before.mats]);
    T.eq('버린 답은 문답에서 빠지고 같은 말은 한 번만 남음', [w.turns.map((t) => t.text), S.llm.length - n, T.said()], [before.turns.map((t) => t.text).concat(['모두 바꿔 줘', '새로 받은 답']), 1, '모두 바꿔 줘']);
    T.eq('다시 보낸 LLM 입력의 문답과 정의 트리도 답을 받기 전의 모습', [T.section(T.lastInput(), '문답').split('모두 바꿔 줘').length - 1, /버릴/.test(T.lastInput().slice(T.lastInput().lastIndexOf('===사용자의 자료===')))], [1, false]);
    T.eq('문답 칸에서도 버린 답과 그 차례의 알림 글이 빠짐', [/버릴 답/.test(await T.text(p, '#qb .qb-log')), (await T.notes(p)).filter((x) => /^행동: /.test(x)).length], [false, 0]);
    T.eq('다시 보낸 말의 답이 새 마지막 차례', [await has(p), await place(p)], [1, GOOD]);
    // 거듭 다시 받기 (명령으로)
    play(all(), A('둘째로 버릴 답'), A('셋째 답'));
    await T.cmd(p, CMD); await T.idle(p);
    w = await T.work(p);
    T.eq('명령으로 거듭 다시 받기', [w.turns.slice(-2).map((t) => t.text), w.defs.map((d) => d[1]).includes('버릴 정의'), w.turns.filter((t) => t.text === '모두 바꿔 줘').length], [['모두 바꿔 줘', '버릴 답\n\n둘째로 버릴 답'], true, 1]);
    await p.click(redo); await T.idle(p);
    w = await T.work(p);
    T.eq('거듭 다시 받아도 답을 받기 전으로', [w.defs, w.cands, w.outs, w.mats, w.turns.slice(-2).map((t) => t.text), w.turns.length], [before.defs, before.cands, before.outs, before.mats, ['모두 바꿔 줘', '셋째 답'], before.turns.length + 2]);

    // 되돌리기와의 이음: 다시 받기가 버린 정의 트리와 고유어 후보는 되돌리기로 돌아오고 빌드 산출물, 사용자의 자료, 문답은 그대로
    T.ok('되돌리기의 까닭에 다시 받기', TREE.includes('`정의 삭제`, `다시 받기` 가운데 하나'));
    await p.click(T.btn('되돌리기'));
    w = await T.work(p);
    T.eq('되돌리기: 까닭 다시 받기로 복구하기 전의 정의 트리와 고유어 후보를 복구', [(await T.notes(p)).pop(), w.defs.map((d) => d[1]), w.cands, w.outs, w.mats, w.turns.slice(-2).map((t) => t.text)], ['되돌렸습니다: 다시 받기', ['빵집 예약', '예약 주문', '버릴 정의'], [['받을 날', '예약 주문']], [], [], ['모두 바꿔 줘', '셋째 답']]);
    T.eq('되돌리기가 마지막 차례의 기록을 삭제', [await has(p), (await cmdRow(p))[3]], [0, WHY]);
    await p.click(T.btn('되돌리기'));
    T.eq('한 번 더 되돌리면 그 차례를 보내기 전', [(await T.notes(p)).pop(), (await T.work(p)).defs], ['되돌렸습니다: 모두 바꿔 줘', before.defs]);

    // 기록이 사라지는 때
    const turn = async (name) => { await T.say(p, '기록을 남길 말 (' + name + ')'); T.eq(name + ' 앞: 단추가 있음', await has(p), 1); };
    const gone = async (name) => T.eq(name + ': 마지막 차례의 기록을 삭제', [await has(p), (await cmdRow(p))[3]], [0, WHY]);
    await turn('직접 고치기');
    await p.click('#qb [data-k=tab-tree]');
    await p.dblclick('#qb [data-k=sent-1-1]');
    await p.fill('#qb .qb-ed', '손으로 고친 정의 문장');
    await p.keyboard.press('Enter');
    await gone('직접 고치기');
    T.eq('손으로 고친 내용은 남음', (await T.work(p)).defs[1][2][1], '- 손으로 고친 정의 문장');
    await turn('링크 걸기');
    await p.click('#qb [data-k=btab-check]');
    await p.click('#qb [data-k=link]');
    await gone('링크 걸기');
    await turn('되돌릴 것이 없는 되돌리기');
    const u0 = (await T.work(p)).undo.length;
    await p.click(T.btn('되돌리기'));
    T.eq('되돌리기', [(await T.notes(p)).pop(), (await T.work(p)).undo.length < u0], ['되돌렸습니다: 링크 걸기', true]);
    await gone('되돌리기');
    await turn('사용자의 자료 빼기');
    play(A('', [call('read_url', { url: 'http://localhost:8820/doc.txt' })]), A('읽었습니다.'));
    await T.say(p, '주소 읽기');
    await p.click('#qb [data-k=mat-0]');
    await gone('(스스로 정함) 사용자의 자료 빼기');
    await turn('가져오기');
    await p.click(T.btn('가져오기'));
    let fc = p.waitForEvent('filechooser');
    await p.click('#qb [data-k=imp]');
    await (await fc).setFiles({ name: '정의_트리.md', mimeType: 'text/markdown', buffer: Buffer.from('# 학원 보강\n- 학생이 빠진 수업을 다시 받는 일\n') });
    await p.waitForFunction(() => document.querySelector('#qb .qb-rootname').textContent === '학원 보강');
    await gone('가져오기');
    await turn('문답 새로 시작');
    await p.click('#qb [data-k=restart]'); await p.click('#qb [data-k=restart]');
    T.eq('문답을 비움', (await T.work(p)).turns.length, 0);
    await gone('문답 새로 시작');
    await turn('새로 시작');
    await p.click('#qb [data-k=reset]'); await p.click('#qb [data-k=reset]');
    await gone('새로 시작');
    await turn('화면 다시 열기');
    await p.reload(); await p.waitForSelector('#qb .qb-say');
    T.eq('화면을 다시 연 뒤에는 문답은 남고 마지막 차례의 기록은 없음', [(await T.work(p)).turns.length, await has(p), (await cmdRow(p))[3]], [2, 0, WHY]);
    await T.done(p, '다시 받기');

    // 오류로 끝난 차례, 멈추기로 끝난 차례
    p = await T.open(browser, { work: T.TREE });
    play({ status: 400, text: '거절' });
    await T.say(p, '오류로 끝날 말');
    T.eq('오류 알림으로 끝난 차례에도 단추', [await has(p), (await T.errs(p)).length, await place(p)], [1, 1, GOOD]);
    await p.click(redo); await T.idle(p);
    w = await T.work(p);
    T.eq('오류로 끝난 차례를 다시 받기: 같은 말은 한 번, 그 차례의 오류 알림도 빠짐', [w.turns.slice(2).map((t) => t.who + ': ' + t.text), (await T.errs(p)).length, (await T.notes(p)).pop()], [['user: 오류로 끝날 말', 'builder: 알겠습니다. 말씀하신 것은 「오류로 끝날 말」입니다.'], 0, NOTE]);
    play({ wait: 2500, answer: { content: '늦은 답' } });
    await p.fill('#qb .qb-say', '멈출 말'); await p.press('#qb .qb-say', 'Enter');
    await p.waitForSelector('#qb .qb-send.qb-stop'); await p.waitForTimeout(200);
    await p.click('#qb .qb-send'); await T.idle(p);
    T.eq('멈추기로 끝난 차례에도 단추', [await has(p), (await T.notes(p)).pop()], [1, '멈췄습니다.']);
    await p.click(redo); await T.idle(p);
    T.eq('멈춘 차례를 다시 받기', (await turns(p)).slice(-2), ['user: 멈출 말', 'builder: 알겠습니다. 말씀하신 것은 「멈출 말」입니다.']);

    // 문답 빌더에게 시키는 말이 보낸 말의 차례: 정의 트리 점검 도구의 제안 구역
    play(A('고쳤습니다.', [call('write_definitions', { definitions: [{ name: '빵집 예약', sentences: ['손님이 [예약 주문](#예약-주문)을 미리 넣는 일'] }] })]), A(''), A(''));
    const tab0 = await T.text(p, '#qb [data-k=btab-check]');
    await p.click('#qb [data-k=hand]'); await T.idle(p);
    const tab1 = await T.text(p, '#qb [data-k=btab-check]');
    const handed = '정의 트리 점검 도구의 제안을 보고 수정하거나 질문해 줘.';
    const sugg0 = T.section(String(T.reqs(handed)[0].body.messages[0].content), '정의 트리 점검 도구의 제안');
    n = S.llm.length;
    await p.click(redo); await T.idle(p);
    T.eq('단추가 보낸 말의 차례: 복구한 정의 트리의 점검 제안을 제안 구역에 다시 기록', [sugg0 !== '(없음)' && tab0 !== tab1 && await T.text(p, '#qb [data-k=btab-check]') === tab0, T.section(String(S.llm[n].body.messages[0].content), '정의 트리 점검 도구의 제안') === sugg0, T.said(), (await T.work(p)).turns.filter((t) => t.text === handed).length, (await T.work(p)).defs[0][2].length], [true, true, handed, 1, 3]);
    // 명령 찾기의 명령이 보낸 말의 차례
    await T.cmd(p, '제안 요청'); await T.idle(p);
    T.eq('명령이 보낸 말의 차례에도 단추', [await has(p), T.said()], [1, '제안해 줘']);
    n = S.llm.length;
    await p.click(redo); await T.idle(p);
    T.eq('명령이 보낸 말의 차례를 다시 받기', [S.llm.length - n, T.said(), (await T.work(p)).turns.filter((t) => t.text === '제안해 줘').length], [1, '제안해 줘', 1]);

    // 자료 붙이기가 보낸 말의 차례: 붙인 파일은 보내기보다 먼저 들어가므로 남는다
    play(A('자료를 정의로 적었습니다.', [call('write_definitions', { definitions: [{ name: '자료에서 온 정의', parent: '빵집 예약', sentences: ['예약은 전화로 받는 일'] }] })]), A(''), A(''));
    fc = p.waitForEvent('filechooser');
    await p.click('#qb [data-k=attach]');
    await (await fc).setFiles([{ name: '메모.txt', mimeType: 'text/plain', buffer: Buffer.from('예약은 전화로 받는다\n') }]);
    await p.waitForFunction(() => document.querySelectorAll('#qb .qb-chip').length === 1);
    await T.idle(p);
    const attached = '사용자의 자료 「메모.txt」를 건넵니다.';
    T.eq('자료 붙이기가 보낸 말의 차례에도 단추', [await has(p), (await T.work(p)).defs.map((d) => d[1]).includes('자료에서 온 정의')], [1, true]);
    await p.click(redo); await T.idle(p);
    w = await T.work(p);
    T.eq('자료 붙이기의 차례를 다시 받기: 붙인 파일은 남고 그 차례에 바뀐 정의 트리는 돌아감, 같은 말은 한 번', [w.mats, w.defs.map((d) => d[1]).includes('자료에서 온 정의'), w.turns.filter((t) => t.text === attached).length, T.said(), T.section(T.lastInput(), '사용자의 자료').includes('예약은 전화로 받는다')], [[['메모.txt', '예약은 전화로 받는다\n']], false, 1, attached, true]);
    await T.done(p, '다시 받기의 차례');

    // 좁은 화면
    p = await T.open(browser, { work: T.TREE, viewport: { width: 390, height: 780 }, touch: true });
    await p.fill('#qb .qb-say', '좁은 화면에서 정리해 줘'); await p.click('#qb .qb-send'); await T.idle(p);
    T.eq('좁은 화면: 단추가 문답 칸 안에서 다른 것과 겹치지 않음', [await has(p), await place(p)], [1, GOOD]);
    await T.shot(p, '다시받기-좁은-화면');
    play(A('긴 답입니다. '.repeat(60)));
    await p.click(redo); await T.idle(p);
    T.eq('좁은 화면: 긴 답 아래에서도 겹치지 않음', [await has(p), await place(p), (await T.work(p)).turns.length], [1, GOOD, 4]);
    await T.shot(p, '다시받기-좁은-화면-긴-답');
    await T.done(p, '좁은 화면의 다시 받기');
  }
};
