// 웹 페이지 파일: 화면 구성, 정의 트리 표시, 고치기, 문답 빌더에게 시키는 말, 용어 풀이, 좁은 화면
module.exports = {
  async '처음 열기와 LLM과 MCP 설정'(browser, T) {
    const p = await T.open(browser, { noLlm: true });
    T.eq('브라우저의 제목', await p.title(), '문답 빌더');
    T.ok('claude:search meta', (await p.getAttribute('meta[name="claude:search"]', 'content')).length > 10);
    T.ok('IBM Plex Sans KR을 바깥 주소에서 받음', (await p.content()).includes('family=IBM+Plex+Sans+KR'));
    T.has('글꼴의 차례', await p.$eval('#qb', (e) => getComputedStyle(e).fontFamily), '"IBM Plex Sans KR", "Apple SD Gothic Neo", "Malgun Gothic"');
    T.eq('화면이 브라우저 창 전체', await p.$eval('#qb', (e) => [e.offsetWidth, e.offsetHeight]), [1300, 820]);
    // 주소가 비어 있으면 열리자마자 설정 창
    T.eq('설정 창의 제목', await T.text(p, '#qb .qb-winhead span'), 'LLM과 MCP 설정');
    T.eq('주소 칸에 초점', await p.evaluate(() => document.activeElement.getAttribute('placeholder')), 'http://llm.example/v1');
    const labels = await T.texts(p, '#qb .qb-setwin .qb-f > span');
    T.eq('입력 칸의 이름', labels, ['주소 (OpenAI 호환 형식)', '모델', '키 (없으면 비움)', '추론 (reasoning_effort)', 'temperature', 'top_p', 'max_tokens', '그 밖의 값 (JSON. 요청에 그대로 합침)', 'mcp.json (VSCode 형식. 붙여 넣고 적용을 누르면 위 목록이 바뀜)']);
    T.eq('고르는 칸', await T.texts(p, '#qb .qb-setwin .qb-chk span'), ['키와 MCP 토큰을 이 브라우저에 기억', '답을 조금씩 받기 (stream)']);
    T.eq('조금씩 받기는 처음에 켜짐', await p.$$eval('#qb .qb-setwin input[type=checkbox]', (a) => a.map((c) => c.checked)), [false, true]);
    T.eq('묶음의 제목', await T.texts(p, '#qb .qb-setwin .qb-sec'), ['LLM에 함께 보내는 값 (비우면 보내지 않음)', 'MCP']);
    T.eq('보기 글', await p.$$eval('#qb .qb-setwin .qb-grid input', (a) => a.map((c) => c.placeholder)), ['보내지 않음', '보내지 않음', '보내지 않음', '보내지 않음']);
    T.eq('그 밖의 값의 보기 글', await p.getAttribute('#qb .qb-setwin textarea', 'placeholder'), '{"chat_template_kwargs": {"enable_thinking": false}}');
    T.eq('추론에서 고르는 값', await p.$$eval('#qb-effort option', (a) => a.map((o) => o.value)), ['none', 'minimal', 'low', 'medium', 'high', 'xhigh', 'max']);
    T.eq('키는 글자를 가림', await p.$$eval('#qb .qb-setwin .qb-f input', (a) => a[2].type), 'password');
    T.eq('창 아래의 글', await T.text(p, '#qb .qb-winfoot'), '설정은 이 브라우저에만 남고 페이지에는 적히지 않습니다.');
    await T.shot(p, 'page_01_settings');
    await p.keyboard.press('Escape');
    T.eq('Esc로 닫음', await T.count(p, '#qb .qb-veil'), 0);
    T.has('상태 줄: LLM 설정 안 함', await T.text(p, '#qb .qb-status'), 'LLM 설정 안 함');
    T.has('상태 줄: 폴더를 열지 않았으면 브라우저에만 남아 있음', await T.text(p, '#qb .qb-status'), '브라우저에만 남아 있음');
    T.has('상태 줄: 정의 수', await T.text(p, '#qb .qb-status'), '정의 0 · 정의 문장 0');
    T.has('상태 줄: 점검 제안과 고유어 후보', await T.text(p, '#qb .qb-status'), '점검 제안 0 · 고유어 후보 0');
    T.eq('문답 빌더의 첫 말', await T.text(p, '#qb .qb-builder .qb-msgtext'), '무엇을 정리하고 싶으신가요? 아래의 빠른 말을 눌러도 되고, 고치기를 켜고 정의 이름을 누르면 그 정의에 할 수 있는 일이 나오고, Ctrl+Shift+P로 명령을 찾아도 됩니다.');
    T.eq('정의가 없을 때의 글', await T.text(p, '#qb .qb-body .qb-none'), '아직 정의가 없습니다. 오른쪽에서 정리하고 싶은 대상을 말하면 최상위 정의부터 여기에 작성됩니다. 이미 적어 둔 글이나 파일이 있으면 문답에 붙여 넣거나 자료 붙이기로 건네세요. 주소를 적으면 문답 빌더가 읽어 봅니다. 화면에 적힌 정의 트리, 정의 문장 같은 말에 마우스를 올리면 그 말의 풀이가 나옵니다.');
    T.eq('풀이 자리는 용어 풀이가 없으면 숨김', [await T.text(p, '#qb .qb-gloss'), await p.$eval('#qb .qb-gloss', (e) => e.hidden)], ['', true]);
    T.eq('정의가 없을 때의 점검 글', await T.text(p, '#qb .qb-blist .qb-empty'), '정의가 생기면 여기에 점검 제안이 나옵니다.');
    T.eq('말 적는 칸의 안내', await p.getAttribute('#qb .qb-say', 'placeholder'), '질문에 답하거나 할 일을 말하세요');
    T.eq('말 적는 칸의 이름', await p.getAttribute('#qb .qb-say', 'aria-label'), '문답 빌더에게 할 말');
    T.eq('빠른 말', await T.texts(p, '#qb .qb-quick button'), ['제안해 줘', '고유어를 뽑아봐', '점검해봐', '다음 정의 트리 레벨로', '빠진 내용을 물어봐']);
    T.eq('파일 단추의 차례', await T.texts(p, '#qb .qb-files button'), ['저장', '가져오기', '내보내기', '복사', '새로 시작']);
    T.eq('정의가 없으면 누를 수 없는 단추', await p.$$eval('#qb .qb-files button', (a) => a.map((b) => b.disabled)), [true, false, true, true, false]);
    T.eq('가운데 칸의 탭', await T.texts(p, '#qb .qb-center > .qb-tabs .qb-tab'), ['정의 트리', '빌드 산출물 0']);
    T.eq('아래 칸의 탭', await T.texts(p, '#qb .qb-bottom .qb-tab'), ['정의 트리 점검 0', '고유어 후보 0']);
    T.eq('보기만에서도 되돌리기 단추', await T.texts(p, '#qb .qb-center > .qb-tabs .qb-tools button'), ['되돌리기', '고치기']);
    T.eq('맨 위 줄', [await T.text(p, '#qb .qb-brand'), await T.texts(p, '#qb .qb-find span')], ['문답 빌더', ['명령 찾기. 예: 고유어 뽑기', 'Ctrl+Shift+P']]);
    T.eq('칸 단추 띠의 이름', await p.$$eval('#qb .qb-rail button', (a) => a.map((b) => [b.title, b.getAttribute('aria-label')])), [['정의 트리 목록', '정의 트리 목록'], ['문답 빌더의 문답', '문답 빌더의 문답'], ['정의 트리 점검', '정의 트리 점검'], ['사용자의 자료 붙이기', '사용자의 자료 붙이기'], ['LLM과 MCP 설정', 'LLM과 MCP 설정']]);
    T.eq('칸의 처음 크기', await p.evaluate(() => [document.querySelector('#qb .qb-left').offsetWidth, document.querySelector('#qb .qb-chat').offsetWidth, document.querySelector('#qb .qb-bottom').offsetHeight]), [264, 360, 168]);
    T.eq('문답 칸의 제목과 단추', [await T.text(p, '#qb .qb-chathead .qb-hd'), await T.text(p, '#qb .qb-chathead button')], ['문답 빌더의 문답', '문답 새로 시작']);
    // 주소 없이 보내기
    await p.fill('#qb .qb-say', '안녕');
    await p.press('#qb .qb-say', 'Enter');
    T.eq('주소 없이 보내면 오류 알림', await T.errs(p), ['LLM 설정에 주소를 적어 주세요.']);
    T.eq('주소 없이 보내면 설정 창', await T.count(p, '#qb .qb-setwin'), 1);
    T.eq('LLM에게 묻지 않음', T.srv.state.llm.length, 0);
    // 설정을 적고 Enter
    const f = await p.$$('#qb .qb-setwin .qb-f input');
    await f[0].fill(T.LLM + '/'); await f[1].fill('모델-1'); await f[2].fill('sk-secret');
    await f[1].press('Enter');
    T.eq('Enter로 닫음', await T.count(p, '#qb .qb-veil'), 0);
    T.eq('말 적는 칸에 초점', await p.evaluate(() => document.activeElement.className), 'qb-say');
    T.has('상태 줄: LLM 모델 이름', await T.text(p, '#qb .qb-status'), 'LLM 모델-1');
    let cfg = await T.work(p, 'qna-builder-llm');
    T.eq('기억을 고르지 않으면 키를 비움', [cfg.url, cfg.model, cfg.key, cfg.stream], [T.LLM + '/', '모델-1', '', true]);
    await p.press('#qb .qb-say', 'Enter');
    await T.idle(p);
    const r = T.lastReq();
    T.eq('주소 끝의 /를 떼고 /chat/completions를 이음', r.url, '/v1/chat/completions');
    T.eq('키를 Authorization으로', r.auth, 'Bearer sk-secret');
    T.eq('요청의 값', [r.body.model, r.body.stream, r.body.messages.length, r.body.messages[0].role, Object.keys(r.body)], ['모델-1', true, 1, 'user', ['messages', 'model', 'tools', 'stream']]);
    // 기억을 고르면 키를 남김
    await p.click('#qb .qb-rail button[title="LLM과 MCP 설정"]');
    await p.click('#qb .qb-setwin .qb-chk >> nth=0');
    await p.click(T.btn('닫기'));
    cfg = await T.work(p, 'qna-builder-llm');
    T.eq('기억을 고르면 키를 기록', cfg.key, 'sk-secret');
    // 모델 이름이 비면 LLM 설정함
    await p.click('#qb .qb-rail button[title="LLM과 MCP 설정"]');
    await (await p.$$('#qb .qb-setwin .qb-f input'))[1].fill('');
    await p.mouse.click(5, 400);
    T.eq('창 밖을 누르면 닫음', await T.count(p, '#qb .qb-veil'), 0);
    T.has('상태 줄: LLM 설정함', await T.text(p, '#qb .qb-status'), 'LLM 설정함');
    await T.done(p, '처음 열기');
  },

  async '정의 트리 표시와 정의 고르기'(browser, T) {
    const tree = JSON.parse(JSON.stringify(T.TREE));
    tree.defs.push([3, '받는 사람', ['- [예약 접수](#예약-접수)를 하는 점원', '- 바깥 링크 [글](http://x.example/a)은 그대로']]);
    const p = await T.open(browser, { work: tree });
    T.eq('정의 번호: 본문', await T.texts(p, '#qb .qb-body .qb-nameb'), ['빵집 예약', '1예약 주문', '2예약 접수', '2.1받는 사람']);
    T.eq('정의 번호: 목록', await T.texts(p, '#qb .qb-list .qb-row'), ['▼빵집 예약3', '1예약 주문2', '▼2예약 접수1', '2.1받는 사람2']);
    T.eq('본문은 22px씩 들임', await p.$$eval('#qb .qb-body .qb-def', (a) => a.map((d) => d.style.paddingLeft)), ['0px', '22px', '22px', '44px']);
    T.eq('목록은 14px씩 들임', await p.$$eval('#qb .qb-list .qb-row', (a) => a.map((d) => d.style.paddingLeft)), ['4px', '18px', '18px', '32px']);
    T.ok('최상위 정의의 정의 이름은 더 큰 글씨', await p.$$eval('#qb .qb-body .qb-nameb', (a) => parseFloat(getComputedStyle(a[0]).fontSize) > parseFloat(getComputedStyle(a[1]).fontSize)));
    T.eq('정의 이름은 단추이고 제목으로 알림', await p.$$eval('#qb .qb-body .qb-name', (a) => a.map((d) => [d.getAttribute('role'), d.getAttribute('aria-level'), d.firstChild.tagName])), [['heading', '1', 'BUTTON'], ['heading', '2', 'BUTTON'], ['heading', '2', 'BUTTON'], ['heading', '3', 'BUTTON']]);
    T.eq('h1~h6와 form을 쓰지 않음', await T.count(p, '#qb h1,#qb h2,#qb h3,#qb h4,#qb h5,#qb h6,#qb form'), 0);
    T.eq('정의 링크는 말만', await T.texts(p, '#qb .qb-body .qb-link'), ['예약 주문', '예약 접수']);
    T.ok('정의 링크는 강조 색과 밑줄', await p.$eval('#qb .qb-link', (e) => { const c = getComputedStyle(e); return c.textDecorationLine === 'underline' && c.color === 'rgb(122, 167, 247)'; }));
    T.eq('죽은 링크의 글과 뜨는 글', await p.$eval('#qb .qb-dead', (e) => [e.textContent, e.title, getComputedStyle(e).textDecorationStyle]), ['죽은 말', '이 링크가 가리키는 정의가 정의 트리에 없습니다', 'dashed']);
    T.has('다른 모양의 링크 글은 글자 그대로', (await T.texts(p, '#qb .qb-sent')).join('|'), '바깥 링크 [글](http://x.example/a)은 그대로');
    T.eq('보기만에서는 고유어 후보 표시가 없음', await T.count(p, '#qb .qb-cand'), 0);
    T.eq('오른쪽 위의 최상위 정의 이름', await T.text(p, '#qb .qb-rootname'), '빵집 예약');
    T.has('상태 줄', await T.text(p, '#qb .qb-status'), '정의 4 · 정의 문장 8정의 트리 레벨 3까지 작성점검 제안');
    T.eq('목록 위의 수와 단추', [await T.text(p, '#qb .qb-listhead .qb-count'), await T.texts(p, '#qb .qb-listhead button')], ['정의 4', ['모두 열기', '모두 닫기']]);
    T.ok('점검 제안이 있는 줄에 경고 색 점', (await T.count(p, '#qb .qb-list .qb-row .qb-dot')) >= 3);
    // 보기만: 정의 고르기와 링크 이동
    await p.click('#qb [data-k=name-1]');
    await p.mouse.move(700, 700);
    T.has('고른 줄은 정의 이름', await T.text(p, '#qb .qb-status'), '고른 줄은 정의 이름');
    T.eq('보기만에서는 단추의 줄이 없음', await T.count(p, '#qb .qb-acts'), 0);
    T.eq('보기만에서는 고른 자리의 바탕색이 없음', await p.$eval('#qb [data-k=name-1]', (e) => getComputedStyle(e).backgroundColor), 'rgba(0, 0, 0, 0)');
    await p.dblclick('#qb [data-k=sent-1-0]');
    T.eq('보기만에서는 두 번 눌러도 고치는 칸이 없음', await T.count(p, '#qb .qb-ed, #qb .qb-nameed'), 0);
    T.has('고른 줄은 정의 문장', await T.text(p, '#qb .qb-status'), '고른 줄은 정의 문장');
    await p.dblclick('#qb [data-k=name-2]');
    T.eq('보기만에서는 정의 이름을 두 번 눌러도 입력 칸이 없음', await T.count(p, '#qb .qb-nameed'), 0);
    await p.waitForTimeout(600); await p.click('#qb [data-k=name-2]');
    T.ok('고른 정의 이름을 다시 누르면 선택을 해제', !(await T.text(p, '#qb .qb-status')).includes('고른 줄'));
    // 목록: 접고 펴기
    await p.click('#qb .qb-list .qb-row >> nth=2 >> .qb-tri');
    T.eq('세모를 누르면 아래 정의를 숨김', (await T.texts(p, '#qb .qb-list .qb-rowname')), ['빵집 예약', '예약 주문', '예약 접수']);
    await p.focus('#qb .qb-list .qb-row >> nth=2');
    await p.keyboard.press('ArrowRight');
    T.eq('→ 글쇠로 열기', (await T.texts(p, '#qb .qb-list .qb-rowname')).length, 4);
    await p.keyboard.press('ArrowLeft');
    T.eq('← 글쇠로 닫기', (await T.texts(p, '#qb .qb-list .qb-rowname')).length, 3);
    await p.click(T.btn('모두 닫기'));
    T.eq('모두 닫기', await T.texts(p, '#qb .qb-list .qb-rowname'), ['빵집 예약']);
    // 정의 링크를 누르면 그 정의의 자리로 (닫힌 위 정의도 열림은 고를 때)
    await p.setViewportSize({ width: 1300, height: 420 });
    await p.click('#qb .qb-body .qb-link >> nth=1');
    T.ok('정의 링크를 누르면 본문이 그 정의의 자리로', await p.evaluate(() => { const b = document.querySelector('#qb .qb-body'), d = b.querySelector('[data-def="2"]'); return b.scrollTop > 0 && Math.abs(d.getBoundingClientRect().top - b.getBoundingClientRect().top) < 40; }));
    await p.click(T.btn('모두 닫기'));
    await p.click('#qb .qb-blist .qb-brow:has-text("받는 사람")');
    T.eq('고른 정의의 위 정의를 모두 열어 표시', await T.texts(p, '#qb .qb-list .qb-rowname'), ['빵집 예약', '예약 주문', '예약 접수', '받는 사람']);
    T.eq('목록에서 고른 줄', await T.text(p, '#qb .qb-list .qb-row.qb-cur .qb-rowname'), '받는 사람');
    await p.setViewportSize({ width: 1300, height: 820 });
    await p.click('#qb .qb-list .qb-row >> nth=1');
    T.has('목록의 줄을 누르면 그 정의를 고름', await T.text(p, '#qb .qb-status'), '고른 줄은 정의 이름');
    // 정의 문장에 초점을 두고 Space
    await p.focus('#qb [data-k=sent-2-0]');
    await p.keyboard.press('Space');
    T.has('Space로 정의 문장을 고름', await T.text(p, '#qb .qb-status'), '고른 줄은 정의 문장');
    T.eq('긴 정의 이름은 줄임표', await p.$eval('#qb .qb-rowname', (e) => getComputedStyle(e).textOverflow), 'ellipsis');
    await T.shot(p, 'page_02_view');
    await T.done(p, '정의 트리 표시');
  },

  async '고치기와 직접 고치기와 되돌리기'(browser, T) {
    const p = await T.open(browser, { work: T.TREE });
    T.eq('처음에는 보기만', await p.getAttribute(T.btn('고치기'), 'aria-pressed'), 'false');
    T.eq('고치기에 뜨는 글', await p.getAttribute(T.btn('고치기'), 'title'), '켜면 정의 문장을 직접 고치고 정의에 할 수 있는 일을 고를 수 있습니다. 끄면 글과 링크만 보입니다.');
    await p.click(T.btn('고치기'));
    T.eq('고치기의 상태를 기록: edit', await p.evaluate(() => localStorage.getItem('qna-builder-view')), 'edit');
    T.eq('켠 동안 눌린 모습', await p.getAttribute(T.btn('고치기'), 'aria-pressed'), 'true');
    T.eq('되돌리기에 뜨는 글', await p.getAttribute(T.btn('되돌리기'), 'title'), '정의 트리를 바꾸기 바로 앞으로 되돌립니다. 스무 번까지 됩니다.');
    await p.click(T.btn('되돌리기'));
    T.eq('기록이 없으면', await T.notes(p), ['되돌릴 것이 없습니다.']);
    await p.click('#qb [data-k=name-1]');
    T.eq('정의에 할 수 있는 일과 직접 줄', await T.texts(p, '#qb .qb-acts button'), ['고유어 뽑기', '빠진 내용 질문', '제안 받기', '정의 이름 변경', '이름 고치기', '아래에 정의 추가', '정의 삭제']);
    T.eq('직접이라는 말로 시작', await T.text(p, '#qb .qb-acts .qb-lab'), '직접');
    T.eq('뜨는 글', await p.$$eval('#qb .qb-acts button, #qb .qb-add', (a) => a.map((b) => b.title).filter(Boolean)), ['이 정의에 빠진 내용이 있는지 문답 빌더가 질문합니다', '이 정의에 적을 내용을 문답 빌더가 제안합니다', '정의 이름을 직접 고칩니다. 이 정의로 가는 링크도 함께 바뀝니다', '이 정의의 바로 아래에 정의를 직접 적어 넣습니다', '이 정의와 그 아래 정의를 지웁니다', '이 정의에 정의 문장을 직접 적어 넣습니다']);
    T.ok('고른 정의 이름에 바탕색', await p.$eval('#qb [data-k=name-1]', (e) => getComputedStyle(e).backgroundColor !== 'rgba(0, 0, 0, 0)'));
    // 정의 문장 고치기: 두 번 누르기 (정의 이름을 누른 뒤 0.7초가 지난 다음)
    await p.waitForTimeout(750);
    await p.dblclick('#qb [data-k=sent-1-0]');
    T.eq('고치는 칸에 - 를 뺀 글', await p.inputValue('#qb .qb-ed'), '손님이 받을 날과 빵을 적은 주문');
    T.ok('글 끝에 초점', await p.$eval('#qb .qb-ed', (e) => document.activeElement === e && e.selectionStart === e.value.length));
    await p.fill('#qb .qb-ed', '-   손님이   받을 날을\n적은   주문 ');
    await p.keyboard.press('Enter');
    T.eq('적용: 빈칸 하나로, 맨 앞의 - 제거', (await T.work(p)).defs[1][2][0], '- 손님이 받을 날을 적은 주문');
    await p.click(T.btn('되돌리기'));
    T.eq('되돌렸습니다: 정의 문장 고치기', (await T.notes(p)).pop(), '되돌렸습니다: 정의 문장 고치기');
    T.eq('되돌린 글', (await T.work(p)).defs[1][2][0], '- 손님이 받을 날과 빵을 적은 주문');
    // Esc는 취소, 한글 조합 중의 Enter는 무시
    await p.click('#qb [data-k=sent-1-1]');
    await p.focus('#qb [data-k=sent-1-1]');
    await p.keyboard.press('Enter');
    T.eq('고른 정의 문장에서 Enter로 고치는 칸', await p.inputValue('#qb .qb-ed'), '빵집 예약의 시작');
    await p.fill('#qb .qb-ed', '바꾼 글');
    await p.$eval('#qb .qb-ed', (e) => e.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', isComposing: true, bubbles: true })));
    T.eq('조합 중의 Enter는 무시', await T.count(p, '#qb .qb-ed'), 1);
    await p.keyboard.press('Escape');
    T.eq('Esc로 취소', [(await T.work(p)).defs[1][2][1], await T.count(p, '#qb .qb-ed')], ['- 빵집 예약의 시작', 0]);
    // 링크의 글까지 그대로, 초점을 옮기면 적용
    await p.dblclick('#qb [data-k=sent-0-0]', { position: { x: 300, y: 8 } });
    T.eq('링크의 글까지 그대로', await p.inputValue('#qb .qb-ed'), '손님이 [예약 주문](#예약-주문)을 미리 넣는 일');
    await p.fill('#qb .qb-ed', '손님이 [예약 주문](#예약-주문)을 미리 넣는 일이다');
    await p.click('#qb .qb-log');
    T.eq('초점을 옮기면 적용', (await T.work(p)).defs[0][2][0], '- 손님이 [예약 주문](#예약-주문)을 미리 넣는 일이다');
    // 글을 모두 지우면 삭제
    await p.dblclick('#qb [data-k=sent-0-1]');
    await p.fill('#qb .qb-ed', '  ');
    await p.keyboard.press('Enter');
    T.eq('글을 모두 지우면 정의 문장을 삭제', (await T.work(p)).defs[0][2].length, 2);
    await p.click(T.btn('되돌리기'));
    T.eq('되돌렸습니다: 정의 문장 삭제', (await T.notes(p)).pop(), '되돌렸습니다: 정의 문장 삭제');
    // 정의 문장 추가
    await p.click('#qb [data-k=name-2]');
    await p.click(T.btn('+ 정의 문장'));
    T.eq('맨 끝에 빈 고치는 칸', await p.$eval('#qb [data-def="2"] .qb-sents', (e) => [e.lastChild.tagName, e.lastChild.value]), ['TEXTAREA', '']);
    await p.keyboard.press('Escape');
    T.eq('글 없이 취소하면 그대로', (await T.work(p)).defs[2][2].length, 1);
    await p.click(T.btn('+ 정의 문장'));
    await p.keyboard.type('점원이 장부에 기록');
    await p.keyboard.press('Enter');
    T.eq('새 정의 문장', (await T.work(p)).defs[2][2], ['- 점원이 예약 주문을 확인하는 일', '- 점원이 장부에 기록']);
    await p.click(T.btn('되돌리기'));
    T.eq('되돌렸습니다: 정의 문장 추가', (await T.notes(p)).pop(), '되돌렸습니다: 정의 문장 추가');
    // 이름 고치기
    await p.click('#qb [data-k=name-1]');
    await p.click(T.btn('이름 고치기'));
    T.eq('정의 이름의 자리에 입력 칸', await p.inputValue('#qb .qb-nameed'), '예약 주문');
    await p.fill('#qb .qb-nameed', '예약 접수');
    await p.keyboard.press('Enter');
    T.eq('같은 정의 이름이 이미 있으면', (await T.notes(p)).pop(), '같은 정의 이름이 이미 있습니다: 예약 접수');
    await p.dblclick('#qb [data-k=name-1]');
    await p.fill('#qb .qb-nameed', '##  미리   넣는 주문');
    await p.keyboard.press('Enter');
    let w = await T.work(p);
    T.eq('새 정의 이름: 빈칸 하나, 맨 앞의 # 제거', w.defs[1][1], '미리 넣는 주문');
    T.eq('링크 주소와 말을 함께 변경', w.defs[0][2][0], '- 손님이 [미리 넣는 주문](#미리-넣는-주문)을 미리 넣는 일이다');
    T.eq('링크 없이 쓰인 옛 정의 이름은 그대로', w.defs[2][2][0], '- 점원이 예약 주문을 확인하는 일');
    await p.click(T.btn('되돌리기'));
    T.eq('되돌렸습니다: 정의 이름 변경', (await T.notes(p)).pop(), '되돌렸습니다: 정의 이름 변경');
    await p.click('#qb [data-k=name-1]');
    await p.click(T.btn('이름 고치기'));
    await p.fill('#qb .qb-nameed', '');
    await p.keyboard.press('Enter');
    T.eq('빈 글을 적용하면 그대로', (await T.work(p)).defs[1][1], '예약 주문');
    await p.click(T.btn('이름 고치기'));
    await p.fill('#qb .qb-nameed', '안 바꿈');
    await p.keyboard.press('Escape');
    T.eq('Esc로 취소', (await T.work(p)).defs[1][1], '예약 주문');
    // 아래에 정의 추가
    await p.click(T.btn('아래에 정의 추가'));
    await p.keyboard.type('예약 접수');
    await p.keyboard.press('Enter');
    T.eq('같은 정의 이름이면 추가하지 않음', [(await T.work(p)).defs.length, (await T.notes(p)).pop()], [3, '같은 정의 이름이 이미 있습니다: 예약 접수']);
    await p.click(T.btn('아래에 정의 추가'));
    await p.keyboard.press('Enter');
    T.eq('정의 이름을 적지 않으면 추가하지 않음', (await T.work(p)).defs.length, 3);
    await p.click(T.btn('아래에 정의 추가'));
    await p.keyboard.type('받을 날');
    await p.keyboard.press('Enter');
    w = await T.work(p);
    T.eq('다음 정의 트리 레벨, 아래 정의들의 맨 뒤, 정의 문장 없이', w.defs.map((d) => [d[0], d[1], d[2].length]), [[1, '빵집 예약', 3], [2, '예약 주문', 2], [3, '받을 날', 0], [2, '예약 접수', 1]]);
    // 레벨 6
    for (const n of ['넷', '다섯', '여섯']) { await p.click(T.btn('아래에 정의 추가')); await p.keyboard.type(n); await p.keyboard.press('Enter'); }
    await p.click(T.btn('아래에 정의 추가'));
    T.eq('정의 트리 레벨 6이면', [(await T.notes(p)).pop(), await T.count(p, '#qb .qb-nameed')], ['정의 트리 레벨은 6까지 둘 수 있습니다.', 0]);
    // 정의 삭제
    await p.click('#qb [data-k=name-2]');
    await p.click(T.btn('정의 삭제'));
    T.eq('아래 정의가 있으면', await T.text(p, '#qb [data-k=d-del]'), '한 번 더 누르면 아래 정의 3개와 함께 지웁니다');
    await p.waitForTimeout(3200);
    T.eq('3초가 지나면 처음 글', await T.text(p, '#qb [data-k=d-del]'), '정의 삭제');
    await p.click('#qb [data-k=name-5]');
    await p.click(T.btn('정의 삭제'));
    T.eq('아래 정의가 없으면', await T.text(p, '#qb [data-k=d-del]'), '한 번 더 누르면 지웁니다');
    await p.click('#qb [data-k=d-del]');
    T.eq('정의를 삭제', (await T.work(p)).defs.length, 6);
    await p.click(T.btn('되돌리기'));
    T.eq('되돌렸습니다: 정의 삭제', (await T.notes(p)).pop(), '되돌렸습니다: 정의 삭제');
    await p.click(T.btn('되돌리기'));
    T.eq('되돌렸습니다: 정의 추가', (await T.notes(p)).pop(), '되돌렸습니다: 정의 추가');
    // 지운 정의로 가던 링크는 죽은 링크로, 고유어 후보는 정의 이름만 비움
    await p.evaluate(() => { const w = JSON.parse(localStorage.getItem('qna-builder-v1')); w.cands = [['받을 날', '예약 주문'], ['점원', '예약 접수']]; localStorage.setItem('qna-builder-v1', JSON.stringify(w)); });
    await p.reload(); await p.waitForSelector('#qb .qb-say');
    T.eq('다시 열어도 고치기가 켜짐', await p.getAttribute(T.btn('고치기'), 'aria-pressed'), 'true');
    T.eq('고유어 후보 표시', await p.$$eval('#qb .qb-cand', (a) => a.map((e) => [e.textContent, e.title])), [['점원', '고유어 후보'], ['받을 날', '고유어 후보'], ['점원', '고유어 후보']]);
    T.eq('고유어 후보 표시는 점선 밑줄', await p.$eval('#qb .qb-cand', (e) => getComputedStyle(e).textDecorationStyle), 'dotted');
    await p.click('#qb [data-k=name-1]');
    T.eq('후보가 걸린 정의의 단추 글', await T.text(p, '#qb [data-k=a-cand]'), '고유어 뽑기 · 후보 1');
    await p.click(T.btn('이름 고치기')); await p.fill('#qb .qb-nameed', '미리 주문'); await p.keyboard.press('Enter');
    T.eq('고유어 후보에 적힌 정의 이름도 변경', (await T.work(p)).cands[0], ['받을 날', '미리 주문']);
    await p.click(T.btn('정의 삭제')); await p.click('#qb [data-k=d-del]');
    w = await T.work(p);
    T.eq('고유어 후보는 남기고 정의 이름만 비움', w.cands, [['받을 날', ''], ['점원', '예약 접수']]);
    T.eq('지운 정의로 가던 링크는 죽은 링크', await T.texts(p, '#qb .qb-dead'), ['미리 주문', '죽은 말']);
    T.ok('고른 정의가 사라지면 선택을 해제', !(await T.text(p, '#qb .qb-status')).includes('고른 줄'));
    // 되돌린 뒤 다시 열어도 되돌리기
    await p.reload(); await p.waitForSelector('#qb .qb-say');
    T.eq('다시 연 뒤 앞서 적힌 알림 글은 없음', await T.notes(p), []);
    await p.click(T.btn('되돌리기'));
    T.eq('다시 연 뒤에도 복구', [(await T.notes(p)).pop(), (await T.work(p)).defs.length], ['되돌렸습니다: 정의 삭제', 6]);
    // 고치기를 끄면 고치는 칸을 취소로 닫음
    await p.dblclick('#qb [data-k=sent-5-0]');
    await p.fill('#qb .qb-ed', '끄면 버릴 글');
    await p.click(T.btn('고치기'));
    T.eq('고치기를 끄면 취소로 닫음', [(await T.work(p)).defs[5][2][0], await T.count(p, '#qb .qb-ed'), await p.evaluate(() => localStorage.getItem('qna-builder-view'))], ['- 점원이 예약 주문을 확인하는 일', 0, '1']);
    // 최상위 정의 추가
    await p.click(T.btn('새로 시작')); await p.click('#qb [data-k=reset]');
    T.eq('보기만에서는 + 최상위 정의가 없음', await T.count(p, T.btn('+ 최상위 정의')), 0);
    await p.click(T.btn('고치기'));
    T.eq('+ 최상위 정의에 뜨는 글', await p.getAttribute(T.btn('+ 최상위 정의'), 'title'), '최상위 정의를 직접 적어 넣습니다');
    await p.click(T.btn('+ 최상위 정의'));
    await p.keyboard.type('학원 보강'); await p.keyboard.press('Enter');
    T.eq('최상위 정의를 추가', (await T.work(p)).defs, [[1, '학원 보강', []]]);
    await p.click(T.btn('되돌리기')); await p.click(T.btn('되돌리기'));
    T.eq('새로 시작도 되돌림', [(await T.notes(p)).pop(), (await T.work(p)).defs.length], ['되돌렸습니다: 새로 시작', 6]);
    await T.shot(p, 'page_03_edit');
    await T.done(p, '고치기');
  },

  async '글자 그대로 표시와 되돌리기 기록'(browser, T) {
    const evil = '<img src=x onerror="window.__x=1"> <b>굵게</b> &amp;';
    const work = { kind: 'qna-builder', turns: [{ who: 'user', text: evil }, { who: 'builder', text: evil }], defs: [[1, '글 ' + evil, ['- ' + evil]]], mats: [[evil, '글']], cands: [], outs: [[evil, evil]] };
    const p = await T.open(browser, { work, edit: true });
    T.eq('LLM이 쓴 글과 파일에서 읽은 글을 글자 그대로만 표시', [await T.count(p, '#qb img, #qb .qb-body b, #qb .qb-user b'), await p.evaluate(() => window.__x), await T.text(p, '#qb .qb-sent'), await T.text(p, '#qb .qb-user')], [0, undefined, evil, evil]);
    await p.click('#qb [data-k=tab-outs]');
    T.eq('빌드 산출물도 글자 그대로', [await T.text(p, '#qb .qb-outname'), await T.text(p, '#qb .qb-pre'), await T.count(p, '#qb .qb-outs img')], [evil, evil, 0]);
    await p.click('#qb [data-k=tab-tree]');
    await p.hover('#qb .qb-listhead .qb-hd'); await p.waitForTimeout(380);
    T.eq('용어 풀이에도 요소를 만들지 않음', await T.count(p, '#qb .qb-gloss img, #qb .qb-gloss a'), 0);
    // 아무것도 바꾸지 않은 기록은 건너뜀
    await T.pick(p, 0);
    await p.click(T.btn('+ 정의 문장')); await p.keyboard.type('첫 글'); await p.keyboard.press('Enter');
    await T.say(p, '안녕'); await T.say(p, '안녕');
    await p.click(T.btn('되돌리기'));
    T.eq('아무것도 바꾸지 않은 기록은 건너뛰어 복구', [(await T.notes(p)).pop(), (await T.work(p)).defs[0][2].length, (await T.work(p)).turns.length], ['되돌렸습니다: 정의 문장 추가', 1, 6]);
    await p.click(T.btn('되돌리기'));
    T.eq('더 없으면', (await T.notes(p)).pop(), '되돌릴 것이 없습니다.');
    // 스무 번까지
    for (let i = 0; i < 22; i++) { await p.click(T.btn('+ 정의 문장')); await p.keyboard.type('글 ' + i); await p.keyboard.press('Enter'); }
    T.eq('스무 번까지 기록', (await T.work(p)).undo.length, 20);
    for (let i = 0; i < 20; i++) await p.click(T.btn('되돌리기'));
    T.eq('스무 번 되돌림', (await T.work(p)).defs[0][2].length, 3);
    await p.click(T.btn('되돌리기'));
    T.eq('스물한 번째는 없음', (await T.notes(p)).pop(), '되돌릴 것이 없습니다.');
    // 기다리는 동안에는 되돌리기를 받지 않음
    await p.fill('#qb .qb-say', '느리게 답해 줘'); await p.press('#qb .qb-say', 'Enter');
    const n = (await T.notes(p)).length;
    await p.click(T.btn('되돌리기'), { force: true });
    T.eq('기다리는 동안에는 되돌리기를 무시', (await T.notes(p)).length, n);
    await p.click('#qb .qb-send'); await T.idle(p);
    // 정의 트리 본문을 다시 그릴 때 보던 자리를 유지
    await p.setViewportSize({ width: 1300, height: 420 });
    for (let i = 0; i < 12; i++) { await p.click(T.btn('+ 정의 문장')); await p.keyboard.type('긴 글 ' + i); await p.keyboard.press('Enter'); }
    await p.$eval('#qb .qb-body', (e) => { e.scrollTop = 120; });
    await p.$eval('#qb [data-k=sent-0-8]', (e) => e.click());
    T.eq('정의 트리 본문을 다시 그릴 때 보던 자리를 유지', [await T.count(p, '#qb .qb-sent.qb-sel'), await p.$eval('#qb .qb-body', (e) => e.scrollTop)], [1, 120]);
    await T.done(p, '글자 그대로');
  },

  async '정의 이름을 누른 뒤의 두 번 누름'(browser, T) {
    // 위 정의의 단추 줄이 사라지며 글이 밀려 올라가, 두 번째 누름이 정의 문장에 닿는 경우
    const p = await T.open(browser, { work: T.TREE, edit: true });
    await p.click('#qb [data-k=name-0]');
    const box = await (await p.$('#qb [data-k=name-1]')).boundingBox();
    await p.mouse.click(box.x + 20, box.y + 10, { clickCount: 2, delay: 60 });
    T.eq('이름 고치기로 처리', [await T.count(p, '#qb .qb-nameed'), await T.count(p, '#qb .qb-ed')], [1, 0]);
    T.eq('누른 정의 이름의 입력 칸', await p.inputValue('#qb .qb-nameed'), '예약 주문');
    await T.done(p, '두 번 누름');
  },

  async '정의에 할 수 있는 일과 정의 문장에 할 수 있는 일'(browser, T) {
    const p = await T.open(browser, { work: T.TREE, edit: true });
    const SUF = ' 뽑은 고유어는 정의로 세우지 말고 고유어 후보로만 알려 줘.';
    await p.click('#qb [data-k=name-1]');
    await p.click(T.btn('고유어 뽑기')); await T.idle(p);
    T.eq('고유어 뽑기', T.said(), '정의 「예약 주문」의 정의 문장에서 고유어를 뽑아봐.' + SUF);
    await p.click(T.btn('빠진 내용 질문')); await T.idle(p);
    T.eq('빠진 내용 질문', T.said(), '정의 「예약 주문」에 빠진 내용이 있는지 질문해 줘.');
    await p.click(T.btn('제안 받기')); await T.idle(p);
    T.eq('제안 받기', T.said(), '정의 「예약 주문」에 적을 내용을 제안해 줘.');
    const n = T.srv.state.llm.length;
    await p.click(T.btn('정의 이름 변경'));
    T.eq('정의 이름 변경은 말 적는 칸에 채움', [await p.inputValue('#qb .qb-say'), T.srv.state.llm.length - n, await p.evaluate(() => document.activeElement.className)], ['정의 「예약 주문」의 정의 이름을 「」로 바꿔 줘.', 0, 'qb-say']);
    await p.fill('#qb .qb-say', '');
    // 전구 단추와 메뉴
    await p.click('#qb [data-k=sent-0-0]', { position: { x: 300, y: 8 } });
    T.eq('전구 단추의 이름', await p.getAttribute('#qb .qb-bulb', 'aria-label'), '이 정의 문장에 할 수 있는 일');
    T.ok('전구 단추는 정의 문장의 왼쪽', await p.evaluate(() => { const b = document.querySelector('#qb .qb-bulb').getBoundingClientRect(), s = document.querySelector('#qb .qb-sent.qb-sel').getBoundingClientRect(); return b.left - s.left < 10; }));
    await p.click('#qb .qb-bulb');
    T.eq('메뉴', await T.texts(p, '#qb .qb-menu button'), ['직접 고치기', '이 정의 문장에서 고유어 뽑기', '정의 문장 재작성', '한 가지씩 둘로 나누기', '다른 정의 아래로 이동', '링크 추가', '정의 문장 삭제']);
    T.ok('메뉴는 그 정의 문장의 아래, 다음 정의 문장의 위', await p.evaluate(() => { const m = document.querySelector('#qb .qb-menu').getBoundingClientRect(), a = document.querySelector('#qb [data-k=sent-0-0]').getBoundingClientRect(), b = document.querySelector('#qb [data-k=sent-0-1]').getBoundingClientRect(); return m.top >= a.bottom - 1 && m.bottom <= b.top + 1; }));
    await p.keyboard.press('ArrowRight'); await p.keyboard.press('ArrowRight');
    T.eq('화살표 글쇠로 이동', await p.evaluate(() => document.activeElement.textContent), '정의 문장 재작성');
    await p.keyboard.press('Escape');
    T.eq('Esc로 닫음', await T.count(p, '#qb .qb-menu'), 0);
    await p.click('#qb .qb-bulb'); await p.click('#qb .qb-log');
    T.eq('메뉴 밖을 누르면 닫음', await T.count(p, '#qb .qb-menu'), 0);
    const S = '정의 「빵집 예약」의 정의 문장 「손님이 예약 주문을 미리 넣는 일」';
    async function pick(label) { await p.click('#qb .qb-bulb'); await p.click('#qb .qb-menu button:text-is("' + label + '")'); T.eq('고르면 메뉴를 닫음: ' + label, await T.count(p, '#qb .qb-menu'), 0); await T.idle(p); }
    await pick('이 정의 문장에서 고유어 뽑기'); T.eq('이 정의 문장에서 고유어 뽑기', T.said(), S + '에서 고유어를 뽑아봐.' + SUF);
    await pick('정의 문장 재작성'); T.eq('정의 문장 재작성', T.said(), S + '을 다시 작성해 줘.');
    await pick('한 가지씩 둘로 나누기'); T.eq('한 가지씩 둘로 나누기', T.said(), S + '을 한 가지씩 둘로 나눠 줘.');
    await pick('링크 추가'); T.eq('링크 추가', T.said(), S + '에서 다른 정의를 가리키는 말에 링크를 추가해 줘.');
    await pick('다른 정의 아래로 이동');
    T.eq('다른 정의 아래로 이동은 말 적는 칸에 채움', await p.inputValue('#qb .qb-say'), S + '을 정의 「」 아래로 옮겨 줘.');
    await p.fill('#qb .qb-say', '');
    await pick('직접 고치기');
    T.eq('직접 고치기는 고치는 칸', await p.inputValue('#qb .qb-ed'), '손님이 [예약 주문](#예약-주문)을 미리 넣는 일');
    await p.keyboard.press('Escape');
    const before = T.srv.state.llm.length;
    await pick('정의 문장 삭제');
    const w = await T.work(p);
    T.eq('정의 문장 삭제는 LLM에게 묻지 않고 지움', [w.defs[0][2].length, T.srv.state.llm.length - before], [2, 0]);
    T.eq('삭제했다는 말을 사용자의 말로 문답에 남김', w.turns[w.turns.length - 1], { who: 'user', text: S + '을 삭제했습니다.' });
    await p.click(T.btn('되돌리기'));
    T.eq('되돌렸습니다: 정의 문장 삭제', [(await T.notes(p)).pop(), (await T.work(p)).defs[0][2].length, (await T.work(p)).turns.length], ['되돌렸습니다: 정의 문장 삭제', 3, w.turns.length]);
    await T.shot(p, 'page_04_actions');
    await T.done(p, '할 수 있는 일');
  },

  async '명령 찾기'(browser, T) {
    const p = await T.open(browser, { work: T.TREE });
    await p.click('#qb .qb-find');
    T.eq('명령 창의 안내', await p.getAttribute('#qb .qb-cmdin', 'placeholder'), '명령 이름을 적으세요');
    const names = await T.texts(p, '#qb .qb-cmd > span:first-child');
    T.eq('명령 목록의 차례 (폴더를 열지 않은 화면)', names, ['고유어 뽑기: 고른 정의의 정의 트리 레벨', '고유어 뽑기: 고른 정의', '고유어 뽑기: 고른 정의 문장', '정의 트리 점검', '정의 트리 점검: 제안을 문답 빌더에게 넘기기', '링크 걸기: 빠진 링크를 모두 채우기', '되돌리기: 정의 트리를 바로 앞으로', '다시 받기: 마지막 답을 버리고 같은 말로 다시', '문답 새로 시작: 정의 트리는 그대로 두고 문답만 비우기', '빠진 내용 질문: 고른 정의', '제안 받기: 고른 정의', '제안 요청', '정의 이름 변경: 고른 정의', '정의 문장 재작성: 고른 정의 문장', '정의 문장을 한 가지씩 둘로 나누기: 고른 정의 문장', '정의 문장을 다른 정의 아래로 이동: 고른 정의 문장', '정의 문장 삭제: 고른 정의 문장', '다음 정의 트리 레벨로 이동', '겹치는 정의 문장 찾기', '정의 문장을 한 가지씩 나누기: 정의 트리 전체', '최상위 정의의 첫 정의 문장부터 재작성', '빌드 산출물 제작', '저장 (Ctrl+S)', '폴더 열기', '내보내기: 정의 트리 (정의_트리.md)', '내보내기: 여러 파일 정의 트리 (정의_트리.zip)', '내보내기: 작업 전체 (문답, 정의 트리, 사용자의 자료, 빌드 산출물)', '가져오기: 정의 트리 파일 또는 작업 파일', '가져오기: 빌드 산출물 파일', '프로젝트 파일 보기: zip 파일 열기', '프로젝트 파일 보기: 폴더 열기', 'LLM과 MCP 설정']);
    T.eq('고른 정의가 없으면, 마지막 차례의 기록이 없으면', await T.texts(p, '#qb .qb-cmd.qb-off .qb-why'), ['정의를 먼저 고르세요', '정의를 먼저 고르세요', '정의 문장을 먼저 고르세요', '다시 받을 답이 없습니다', '정의를 먼저 고르세요', '정의를 먼저 고르세요', '정의를 먼저 고르세요', '정의 문장을 먼저 고르세요', '정의 문장을 먼저 고르세요', '정의 문장을 먼저 고르세요', '정의 문장을 먼저 고르세요']);
    await T.shot(p, 'page_05_cmd');
    await p.fill('#qb .qb-cmdin', 'llm');
    T.eq('영문 대소문자를 가리지 않고 찾음', await T.texts(p, '#qb .qb-cmd > span:first-child'), ['LLM과 MCP 설정']);
    await p.keyboard.press('Escape');
    T.eq('Esc로 닫음', await T.count(p, '#qb .qb-veil'), 0);
    await p.keyboard.press('Control+Shift+P');
    T.eq('Ctrl+Shift+P로 엶', await T.count(p, '#qb .qb-cmdin'), 1);
    await p.mouse.click(10, 500);
    T.eq('명령 창 밖을 누르면 닫음', await T.count(p, '#qb .qb-veil'), 0);
    await p.keyboard.press('Meta+Shift+P');
    T.eq('Cmd+Shift+P로도 엶', await T.count(p, '#qb .qb-cmdin'), 1);
    await p.fill('#qb .qb-cmdin', '정의');
    await p.keyboard.press('ArrowDown'); await p.keyboard.press('ArrowDown'); await p.keyboard.press('ArrowUp');
    T.eq('↑↓로 옮겨 고름', await T.text(p, '#qb .qb-cmd.qb-cur > span:first-child'), '고유어 뽑기: 고른 정의');
    await p.keyboard.press('Enter');
    T.eq('고른 정의가 없으면 실행하지 않음', [await T.count(p, '#qb .qb-cmdin'), T.srv.state.llm.length], [1, 0]);
    await p.keyboard.press('Escape');
    // 고른 정의와 정의 문장이 있을 때
    await p.click('#qb [data-k=sent-1-0]');
    const SUF = ' 뽑은 고유어는 정의로 세우지 말고 고유어 후보로만 알려 줘.';
    const S = '정의 「예약 주문」의 정의 문장 「손님이 받을 날과 빵을 적은 주문」';
    const sends = [['고유어 뽑기: 고른 정의의 정의 트리 레벨', '정의 트리 레벨 2의 정의 문장 전체에서 고유어를 뽑아봐.' + SUF], ['고유어 뽑기: 고른 정의 문장', S + '에서 고유어를 뽑아봐.' + SUF],
      ['빠진 내용 질문: 고른 정의', '정의 「예약 주문」에 빠진 내용이 있는지 질문해 줘.'], ['제안 받기: 고른 정의', '정의 「예약 주문」에 적을 내용을 제안해 줘.'], ['제안 요청', '제안해 줘'],
      ['정의 문장 재작성: 고른 정의 문장', S + '을 다시 작성해 줘.'], ['정의 문장을 한 가지씩 둘로 나누기: 고른 정의 문장', S + '을 한 가지씩 둘로 나눠 줘.'],
      ['다음 정의 트리 레벨로 이동', '다음 정의 트리 레벨로 이동해 줘.'], ['겹치는 정의 문장 찾기', '겹치는 정의 문장을 찾아 줘.'], ['정의 문장을 한 가지씩 나누기: 정의 트리 전체', '한 가지보다 많이 적은 정의 문장을 찾아 한 가지씩 나눠 줘.'],
      ['최상위 정의의 첫 정의 문장부터 재작성', '최상위 정의의 첫 정의 문장부터 다시 작성해 줘.'], ['정의 트리 점검: 제안을 문답 빌더에게 넘기기', '정의 트리 점검 도구의 제안을 보고 수정하거나 질문해 줘.']];
    for (const [name, want] of sends) { await T.cmd(p, name); await T.idle(p); T.eq('명령 ' + name, T.said(), want); }
    await T.cmd(p, '정의 이름 변경: 고른 정의');
    T.eq('명령 정의 이름 변경', await p.inputValue('#qb .qb-say'), '정의 「예약 주문」의 정의 이름을 「」로 바꿔 줘.');
    await T.cmd(p, '정의 문장을 다른 정의 아래로 이동');
    T.eq('명령 다른 정의 아래로 이동', await p.inputValue('#qb .qb-say'), S + '을 정의 「」 아래로 옮겨 줘.');
    await p.fill('#qb .qb-say', '');
    await T.cmd(p, '정의 문장 삭제: 고른 정의 문장');
    T.eq('명령 정의 문장 삭제', (await T.work(p)).defs[1][2], ['- 빵집 예약의 시작']);
    await T.cmd(p, '되돌리기');
    T.eq('명령 되돌리기', (await T.notes(p)).pop(), '되돌렸습니다: 정의 문장 삭제');
    await T.cmd(p, '링크 걸기');
    T.eq('명령 링크 걸기', (await T.notes(p)).pop(), '링크 3개를 걸었습니다.');
    await T.cmd(p, '링크 걸기');
    T.eq('빠진 링크가 없으면', (await T.notes(p)).pop(), '빠진 링크가 없습니다.');
    await p.click('#qb .qb-rail button[title="정의 트리 점검"]');
    T.eq('아래 칸을 닫음', await p.$eval('#qb .qb-bottom', (e) => e.hidden), true);
    await p.click('#qb .qb-bottom .qb-tab >> nth=1', { force: true }).catch(() => {});
    await T.cmd(p, '정의 트리 점검');
    T.eq('명령 정의 트리 점검: 아래 칸을 열고 정의 트리 점검 탭', [await p.$eval('#qb .qb-bottom', (e) => e.hidden), await p.getAttribute('#qb .qb-bottom .qb-tab >> nth=0', 'aria-selected')], [false, 'true']);
    await T.cmd(p, '문답 새로 시작');
    T.eq('명령 문답 새로 시작: 한 번 더 묻지 않고', [(await T.work(p)).turns.length, (await T.notes(p)).pop(), (await T.work(p)).defs.length], [0, '문답을 비웠습니다. 정의 트리는 그대로 있습니다.', 3]);
    await T.cmd(p, 'LLM과 MCP 설정');
    T.eq('명령 LLM과 MCP 설정', await T.count(p, '#qb .qb-setwin'), 1);
    await p.keyboard.press('Escape');
    await T.cmd(p, '빌드 산출물 제작'); await T.idle(p);
    T.eq('명령 빌드 산출물 제작', T.said(), '빌드 산출물을 제작해 줘.');
    await T.done(p, '명령 찾기');
  },

  async '용어 풀이'(browser, T) {
    const p = await T.open(browser, { work: T.TREE, edit: true });
    const HINT = '';
    await p.hover('#qb .qb-listhead .qb-hd');
    await p.waitForTimeout(150);
    T.eq('0.3초가 되기 전에는 풀이 자리가 빔', await T.text(p, '#qb .qb-gloss'), HINT);
    await p.waitForTimeout(300);
    T.eq('풀이의 이름', await T.texts(p, '#qb .qb-gloss .qb-gname'), ['정의 트리']);
    const fs = require('fs'), path = require('path');
    const src = require('child_process').execFileSync('python3', ['-c', 'import sys\nsys.path.insert(0, "definition-tree")\nimport tree\nsys.stdout.write(tree.read(sys.argv[1]) + "\\n")', 'qna-builder'], { cwd: path.join(__dirname, '..', '..'), encoding: 'utf8' });
    const want = src.split('\n## 정의 트리\n')[1].split('\n\n')[0].split('\n').map((l) => l.slice(2).replace(/\[([^\]]+)\]\([^)]*\)/g, '$1'));
    T.eq('풀이는 문답 빌더 프롬프트의 정의 문장, 링크는 말만', await T.texts(p, '#qb .qb-gloss .qb-gsent'), want);
    await T.shot(p, 'page_06_gloss');
    await p.mouse.move(700, 300);
    T.eq('마우스를 떼면 풀이 자리를 비움', await T.text(p, '#qb .qb-gloss'), HINT);
    const spots = [['#qb .qb-center > .qb-tabs .qb-tab >> nth=0', ['정의 트리']], ['#qb .qb-center > .qb-tabs .qb-tab >> nth=1', ['빌드 산출물']], ['#qb .qb-chathead .qb-hd', ['문답 빌더의 문답']],
      ['#qb .qb-bottom .qb-tab >> nth=0', ['정의 트리 점검']], ['#qb .qb-bottom .qb-tab >> nth=1', ['고유어 후보']], ['#qb .qb-status span >> nth=0', ['정의', '정의 문장']], ['#qb .qb-status span >> nth=1', ['정의 트리 레벨']], ['#qb .qb-matn', ['사용자의 자료']]];
    for (const [sel, names] of spots) { await p.hover(sel); await p.waitForTimeout(380); T.eq('용어 풀이를 연결: ' + names.join(', '), await T.texts(p, '#qb .qb-gloss .qb-gname'), names); await p.mouse.move(700, 300); }
    await p.click('#qb [data-k=name-1]');
    await p.hover('#qb .qb-status span >> nth=2'); await p.waitForTimeout(380);
    T.eq('고른 줄: 정의 이름', await T.texts(p, '#qb .qb-gloss .qb-gname'), ['정의 이름']);
    await p.hover('#qb [data-k=a-cand]'); await p.waitForTimeout(380);
    T.eq('고유어 뽑기: 고유어 후보와 고유어', await T.texts(p, '#qb .qb-gloss .qb-gname'), ['고유어 후보', '고유어']);
    await p.hover('#qb [data-k=a-ren]'); await p.waitForTimeout(380);
    T.eq('정의 이름 변경: 정의 이름', await T.texts(p, '#qb .qb-gloss .qb-gname'), ['정의 이름']);
    await p.mouse.down(); await p.mouse.up();
    T.eq('누르면 풀이 자리를 비움', await T.text(p, '#qb .qb-gloss'), HINT);
    await p.fill('#qb .qb-say', '');
    await p.click('#qb [data-k=sent-1-0]');
    await p.hover('#qb .qb-status span >> nth=2'); await p.waitForTimeout(380);
    T.eq('고른 줄: 정의 문장', await T.texts(p, '#qb .qb-gloss .qb-gname'), ['정의 문장']);
    // 초점
    await p.mouse.move(700, 300);
    await p.focus('#qb .qb-say');
    await p.keyboard.press('Shift+Tab'); await p.keyboard.press('Shift+Tab'); await p.keyboard.press('Shift+Tab'); await p.keyboard.press('Shift+Tab'); await p.keyboard.press('Shift+Tab'); await p.keyboard.press('Shift+Tab');
    T.eq('초점을 두면 풀이', [await p.evaluate(() => document.activeElement.textContent), await T.texts(p, '#qb .qb-gloss .qb-gname')], ['사용자의 자료 0', ['사용자의 자료']]);
    await p.keyboard.press('Tab');
    T.eq('초점을 옮기면 풀이 자리를 비움', await T.text(p, '#qb .qb-gloss'), HINT);
    T.ok('용어 풀이는 왼쪽 칸의 풀이 자리에만', (await T.count(p, '#qb .qb-gname')) === (await T.count(p, '#qb .qb-gloss .qb-gname')));
    await T.done(p, '용어 풀이');
  },

  async '칸 단추 띠와 칸 나눔 줄'(browser, T) {
    const p = await T.open(browser, { work: T.TREE });
    const size = () => p.evaluate(() => [document.querySelector('#qb .qb-left').offsetWidth, document.querySelector('#qb .qb-chat').offsetWidth, document.querySelector('#qb .qb-bottom').offsetHeight]);
    T.eq('뜨는 글', await p.$$eval('#qb .qb-split', (a) => a.map((s) => s.title)), ['끌어서 너비를 바꿉니다. 두 번 누르면 처음 너비로 돌아갑니다.', '끌어서 높이를 바꿉니다. 두 번 누르면 처음 높이로 돌아갑니다.', '끌어서 너비를 바꿉니다. 두 번 누르면 처음 너비로 돌아갑니다.']);
    async function drag(sel, dx, dy) { const b = await (await p.$(sel)).boundingBox(); await p.mouse.move(b.x + b.width / 2, b.y + b.height / 2); await p.mouse.down(); await p.mouse.move(b.x + b.width / 2 + dx, b.y + b.height / 2 + dy, { steps: 4 }); await p.mouse.up(); }
    await drag('#qb .qb-work > .qb-split >> nth=0', 60, 0);
    await drag('#qb .qb-work > .qb-split >> nth=1', -40, 0);
    await drag('#qb .qb-center > .qb-split', 0, -50);
    T.eq('끌어서 크기를 변경', await size(), [324, 400, 218]);
    T.eq('바꾼 크기를 qna-builder-layout에 기록', await T.work(p, 'qna-builder-layout'), { left: 324, chat: 400, bottom: 218 });
    await drag('#qb .qb-work > .qb-split >> nth=0', -400, 0);
    await drag('#qb .qb-work > .qb-split >> nth=1', 400, 0);
    await drag('#qb .qb-center > .qb-split', 0, 400);
    T.eq('가장 좁은 너비와 가장 낮은 높이', await size(), [160, 260, 60]);
    await drag('#qb .qb-center > .qb-split', 0, -900);
    T.eq('아래 칸의 가장 높은 높이는 가운데 칸의 높이에서 140px을 뺀 값', (await size())[2], await p.$eval('#qb .qb-center', (e) => e.clientHeight - 140));
    await drag('#qb .qb-work > .qb-split >> nth=0', 900, 0);
    T.ok('가운데 칸의 가장 좁은 너비는 320px', (await p.$eval('#qb .qb-center', (e) => e.offsetWidth)) >= 320);
    await p.dblclick('#qb .qb-work > .qb-split >> nth=0'); await p.dblclick('#qb .qb-work > .qb-split >> nth=1'); await p.dblclick('#qb .qb-center > .qb-split');
    T.eq('두 번 누르면 처음 크기', await size(), [264, 360, 168]);
    await p.focus('#qb .qb-work > .qb-split >> nth=0'); await p.keyboard.press('ArrowRight');
    await p.focus('#qb .qb-work > .qb-split >> nth=1'); await p.keyboard.press('ArrowLeft');
    await p.focus('#qb .qb-center > .qb-split'); await p.keyboard.press('ArrowUp');
    T.eq('화살표 글쇠로 16px씩', await size(), [280, 376, 184]);
    await p.reload(); await p.waitForSelector('#qb .qb-say');
    T.eq('다시 열어도 바꾼 크기', await size(), [280, 376, 184]);
    // 칸 단추 띠
    const rail = (n) => '#qb .qb-rail button >> nth=' + n;
    T.eq('열린 칸의 단추는 눌린 모습', await p.$$eval('#qb .qb-rail button', (a) => a.map((b) => b.getAttribute('aria-pressed'))), ['true', 'true', 'true', null, null]);
    await p.click(rail(0)); await p.click(rail(1)); await p.click(rail(2));
    T.eq('칸을 닫으면 칸 나눔 줄도 숨김', await p.evaluate(() => ['.qb-left', '.qb-chat', '.qb-bottom'].map((s) => document.querySelector('#qb ' + s).hidden).concat(Array.from(document.querySelectorAll('#qb .qb-split')).map((s) => s.hidden))), [true, true, true, true, true, true]);
    await T.shot(p, 'page_07_closed');
    const chooser = p.waitForEvent('filechooser');
    await p.click(rail(3));
    await chooser;
    T.eq('사용자의 자료 붙이기는 문답 칸을 열고 파일 고르는 창', await p.$eval('#qb .qb-chat', (e) => e.hidden), false);
    await p.click(rail(0)); await p.click(rail(2));
    await p.click(rail(4));
    T.eq('LLM과 MCP 설정 단추', await T.count(p, '#qb .qb-setwin'), 1);
    T.ok('LLM과 MCP 설정 단추는 띠의 맨 아래', await p.evaluate(() => { const b = document.querySelectorAll('#qb .qb-rail button'); return b[4].getBoundingClientRect().top - b[3].getBoundingClientRect().bottom > 200; }));
    await p.keyboard.press('Escape');
    // Tab 글쇠와 초점 테두리
    await p.focus('#qb .qb-find');
    await p.keyboard.press('Tab');
    T.ok('초점이 놓인 자리를 강조 색 테두리로', await p.evaluate(() => { const c = getComputedStyle(document.activeElement); return c.outlineStyle === 'solid' && c.outlineColor === 'rgb(122, 167, 247)'; }));
    const seen = new Set();
    for (let i = 0; i < 60; i++) { seen.add(await p.evaluate(() => (document.activeElement.getAttribute('data-k') || document.activeElement.className || '').slice(0, 14))); await p.keyboard.press('Tab'); }
    T.ok('Tab 글쇠로 누르는 자리를 차례로 이동', ['rail-정의 트리 목록', 'folder', 'row-0', 'tab-tree', 'edit', 'name-0', 'sent-0-0', 'qb-link', 'qb-split qb-h', 'hand', 'restart', 'attach', 'qb-say', 'send'].every((k) => seen.has(k.slice(0, 14))), Array.from(seen).join(','));
    await T.done(p, '칸');
  },

  async '좁은 화면'(browser, T) {
    const p = await T.open(browser, { work: T.TREE, viewport: { width: 390, height: 780 }, touch: true });
    T.eq('아래의 단추', await T.texts(p, '#qb .qb-nav button'), ['문답', '정의 트리', '목록', '설정']);
    const shown = () => p.evaluate(() => ['.qb-chat', '.qb-center', '.qb-left'].filter((s) => !document.querySelector('#qb ' + s).hidden));
    T.eq('처음에 문답 칸', await shown(), ['.qb-chat']);
    T.eq('화면 가득', await p.$eval('#qb .qb-chat', (e) => e.offsetWidth), 390);
    T.eq('숨기는 것', await p.evaluate(() => ['.qb-rail', '.qb-status', '.qb-gloss', '.qb-rootname', '.qb-kbd', '.qb-split.qb-v'].map((s) => getComputedStyle(document.querySelector('#qb ' + s)).display)), ['none', 'none', 'none', 'none', 'none', 'none']);
    T.eq('터치 화면의 안내', await p.getAttribute('#qb .qb-say', 'placeholder'), '질문에 답하거나 할 일을 말하세요. Enter는 줄바꿈입니다.');
    T.eq('입력 칸의 글자는 16px', await p.$eval('#qb .qb-say', (e) => getComputedStyle(e).fontSize), '16px');
    T.ok('빠른 말은 한 줄에', await p.$eval('#qb .qb-quick', (e) => getComputedStyle(e).flexWrap === 'nowrap' && e.scrollWidth > e.clientWidth && e.offsetHeight < 50));
    T.ok('누르는 자리를 손가락에 맞게', await p.$$eval('#qb .qb-quick button, #qb .qb-nav button, #qb .qb-send', (a) => a.every((b) => b.offsetHeight >= 36)));
    T.ok('말 적는 칸과 보내기 단추가 화면 안', await p.evaluate(() => { const r = document.querySelector('#qb .qb-send').getBoundingClientRect(); return r.bottom <= 780 - 50 && r.right <= 390; }));
    await T.shot(p, 'narrow_01_chat');
    // 터치 화면: Enter는 줄바꿈, 보내기 단추로 전달
    await p.fill('#qb .qb-say', '첫 줄'); await p.press('#qb .qb-say', 'Enter');
    await p.keyboard.type('둘째 줄');
    T.eq('Enter는 줄바꿈', [await p.inputValue('#qb .qb-say'), T.srv.state.llm.length], ['첫 줄\n둘째 줄', 0]);
    await p.tap('#qb .qb-send'); await T.idle(p);
    T.eq('보내기 단추로 전달', T.said(), '첫 줄\n둘째 줄');
    // LLM이 정의 트리를 고치면 점
    await p.fill('#qb .qb-say', '생각을 섞어 답해 줘'); await p.tap('#qb .qb-send'); await T.idle(p);
    T.eq('정의 트리 단추에 점', await T.count(p, '#qb .qb-nav button:has-text("정의 트리") .qb-dot'), 1);
    await T.shot(p, 'narrow_02_dot');
    await p.tap('#qb .qb-nav button:has-text("목록")');
    T.eq('목록 단추로 왼쪽 칸', await shown(), ['.qb-left']);
    T.eq('정의 트리 레벨마다 10px', await p.$$eval('#qb .qb-list .qb-row', (a) => a.map((d) => d.style.paddingLeft)), ['4px', '14px', '14px']);
    await T.shot(p, 'narrow_03_list');
    await p.tap('#qb .qb-list .qb-row >> nth=2');
    T.eq('목록에서 정의를 누르면 가운데 칸', await shown(), ['.qb-center']);
    T.eq('가운데 칸을 보면 점이 사라짐', await T.count(p, '#qb .qb-nav .qb-dot'), 0);
    T.eq('본문도 10px', await p.$$eval('#qb .qb-body .qb-def', (a) => a.map((d) => d.style.paddingLeft)), ['0px', '10px', '10px']);
    T.eq('점검 제안의 줄은 정의 이름 한 줄과 제안의 이름과 덧붙인 글 한 줄', await p.$eval('#qb .qb-brow', (r) => { const y = (c) => Math.round(r.querySelector(c).getBoundingClientRect().top); return [getComputedStyle(r.querySelector('.qb-bkind')).display, y('.qb-bkind') > y('.qb-bname'), y('.qb-bkind') === y('.qb-bextra')]; }), ['block', true, true]);
    await T.shot(p, 'narrow_04_tree');
    // 말 적는 칸을 채우는 명령
    await p.tap('#qb .qb-find');
    await p.fill('#qb .qb-cmdin', '정의 이름 변경'); await p.keyboard.press('Enter');
    T.eq('말 적는 칸을 채우는 명령은 문답 칸으로', [await shown(), await p.inputValue('#qb .qb-say')], [['.qb-chat'], '정의 「예약 접수」의 정의 이름을 「」로 바꿔 줘.']);
    await p.tap('#qb .qb-nav button:has-text("설정")');
    T.eq('설정 단추', await T.count(p, '#qb .qb-setwin'), 1);
    await p.tap(T.btn('MCP 추가'));
    T.ok('MCP 목록의 줄: 이름과 삭제 한 줄, 주소 한 줄, 토큰 한 줄', await p.evaluate(() => { const r = (s) => document.querySelector('#qb .qb-mrow ' + s).getBoundingClientRect(); const n = r('.qb-mname'), d = r('.qb-mdel'), u = r('.qb-murl'), t = r('.qb-mtok'); return Math.abs(n.top - d.top) < 6 && u.top >= n.bottom && t.top >= u.bottom && u.width > 300; }));
    await p.$eval('#qb .qb-setwin .qb-winbody', (e) => { e.scrollTop = 500; });
    await T.shot(p, 'narrow_05_settings');
    await p.tap(T.btn('닫기'));
    await p.tap('#qb .qb-nav button:has-text("정의 트리")');
    await p.tap(T.btn('고치기'));
    await p.tap('#qb [data-k=name-1]');
    T.ok('글이 화면 밖으로 넘치지 않음', await p.evaluate(() => document.querySelector('#qb .qb-body').scrollWidth <= document.querySelector('#qb .qb-body').clientWidth + 1));
    await T.shot(p, 'narrow_06_edit');
    // 너비 900px
    await p.setViewportSize({ width: 900, height: 700 }); await p.waitForTimeout(150);
    T.eq('너비 900px은 좁은 화면', await p.$eval('#qb', (e) => e.classList.contains('qb-narrow')), true);
    await p.setViewportSize({ width: 901, height: 700 }); await p.waitForTimeout(150);
    T.eq('너비 901px은 넓은 화면', await p.$eval('#qb', (e) => e.classList.contains('qb-narrow')), false);
    await T.done(p, '좁은 화면');
  }
};
