// 프로젝트 파일 보기, 압축 파일 풀기, 프로젝트 파일 목록, 프로젝트 파일 본문, 파일 링크
const fs = require('fs');
const os = require('os');
const path = require('path');
const zlib = require('zlib');

function crc32(buf) {
  let c, crc = 0xFFFFFFFF;
  for (let i = 0; i < buf.length; i++) { c = (crc ^ buf[i]) & 0xFF; for (let k = 0; k < 8; k++) c = c & 1 ? 0xEDB88320 ^ (c >>> 1) : c >>> 1; crc = c ^ (crc >>> 8); }
  return (crc ^ 0xFFFFFFFF) >>> 0;
}
// entries: [[경로, 글 또는 Buffer, 방식]]. 방식 0은 줄이지 않음, 8은 deflate, 그 밖의 수는 그 수만 적고 그대로 담음
function zipOf(entries) {
  const parts = [], central = [];
  let offset = 0;
  for (const [name, body, method] of entries) {
    const n = Buffer.from(name), raw = Buffer.isBuffer(body) ? body : Buffer.from(body), data = method === 8 ? zlib.deflateRawSync(raw) : raw;
    const common = Buffer.alloc(26);
    common.writeUInt16LE(20, 0); common.writeUInt16LE(0x0800, 2); common.writeUInt16LE(method, 4); common.writeUInt16LE(0, 6); common.writeUInt16LE(0x21, 8);
    common.writeUInt32LE(crc32(raw), 10); common.writeUInt32LE(data.length, 14); common.writeUInt32LE(raw.length, 18); common.writeUInt16LE(n.length, 22); common.writeUInt16LE(0, 24);
    const tail = Buffer.alloc(14); tail.writeUInt32LE(offset, 10);
    central.push(Buffer.concat([Buffer.from([0x50, 0x4B, 0x01, 0x02, 20, 0]), common, tail, n]));
    parts.push(Buffer.from([0x50, 0x4B, 0x03, 0x04]), common, n, data);
    offset += 30 + n.length + data.length;
  }
  const cd = Buffer.concat(central), end = Buffer.alloc(22);
  end.writeUInt32LE(0x06054b50, 0); end.writeUInt16LE(entries.length, 8); end.writeUInt16LE(entries.length, 10); end.writeUInt32LE(cd.length, 12); end.writeUInt32LE(offset, 16);
  return Buffer.concat(parts.concat([cd, end]));
}
const LONG = Array.from({ length: 60 }, (_, i) => '- 줄 ' + (i + 1)).join('\n');
const FILES = [
  ['proj/', '', 0],
  ['proj/top.md', '# top\n\n처음 문단의 첫 줄\n둘째 줄과 **굵은 말**과 `코드 말`\n\n## 표 섹션\n\n| 이름 | 값 |\n|---|---|\n| `a|b` | 1 |\n| [can](m0/can/can_m0.md#frame-size) | 2 |\n\n## link\n\n- [can](m0/can/can_m0.md)\n  - 안쪽 줄 [frame](m0/can/can_m0.md#frame-size)\n- [같은 파일](#표-섹션)\n- [없는 파일](m0/none.md)\n- [밖](https://example.com/a)\n1. 첫째\n2. 둘째\n\n```c\n#define A (1)\n[x](y.md) **그대로**\n```\n', 8],
  ['proj/m0/can/can_m0.md', '# can\n\n## purpose\n\n' + LONG + '\n\n## Frame Size!\n\n- 여덟 바이트\n- [위로](../../top.md)\n\n## purpose\n\n- 둘째 purpose\n' + LONG + '\n', 8],
  ['proj/m0/uart/uart_m0.md', '# uart\n\n- [can의 둘째 purpose](../can/can_m0.md#purpose-1)\n', 0],
  ['proj/m0/그림.png', Buffer.from([0x89, 0x50, 0, 0, 1]), 0],
  ['proj/읽기.txt', '글이지만 md가 아님', 0]
];
async function give(p, T, name, buffer) {
  const fc = p.waitForEvent('filechooser');
  await p.click('#qb [data-k=imp]');
  if ((await T.text(p, '#qb [data-k=imp]')) !== '가져오기') await p.click('#qb [data-k=imp]');
  await (await fc).setFiles({ name, mimeType: 'application/zip', buffer });
  await p.waitForTimeout(200);
}
const rows = (p) => p.$$eval('#qb .qb-list .qb-row', (a) => a.map((r) => (r.classList.contains('qb-dir') ? (r.getAttribute('aria-expanded') === 'true' ? '▼' : '▶') : '') + r.textContent.replace(/[▼▶]/g, '') + '@' + r.getAttribute('aria-level')));
const top = (p) => p.$eval('#qb .qb-pfile', (e) => e.scrollTop);
const cur = (p) => p.textContent('#qb .qb-pfpath');

module.exports = {
  async '프로젝트 파일 보기: zip 파일과 목록과 본문과 파일 링크'(browser, T) {
    const p = await T.open(browser, { work: T.TREE });
    await give(p, T, 'proj.zip', zipOf(FILES));
    await p.waitForSelector('#qb [data-k=tab-files]');
    T.eq('연 뒤의 알림 글', (await T.notes(p)).pop(), '프로젝트 모양 파일 3개를 열었습니다. 이 화면에서는 읽기만 가능합니다.');
    T.eq('가운데 칸의 탭', await T.texts(p, '#qb .qb-center > .qb-tabs .qb-tab'), ['정의 트리', '빌드 산출물 0', '프로젝트 파일 3']);
    T.eq('프로젝트 파일 탭이 열림', await p.getAttribute('#qb [data-k=tab-files]', 'aria-selected'), 'true');
    T.eq('목록 위의 제목과 수와 버튼', await T.texts(p, '#qb .qb-listhead > *'), ['프로젝트 파일', '파일 3', '모두 열기', '모두 닫기']);
    T.eq('파일 먼저, 디렉토리 다음, 처음에는 모두 열림', await rows(p), ['▼proj@1', 'top.md@2', '▼m0@2', '▼can@3', 'can_m0.md@4', '▼uart@3', 'uart_m0.md@4']);
    T.eq('처음 고르는 파일은 경로가 가장 얕은 파일', [await cur(p), await T.text(p, '#qb .qb-list .qb-cur')], ['proj/top.md', 'top.md']);
    T.eq('보기만 알림과 닫기 버튼', [await T.text(p, '#qb .qb-pfonly'), await T.text(p, '#qb [data-k=pfclose]')], ['프로젝트 모양 파일은 이 화면에서 읽기만 가능합니다.', '프로젝트 파일 닫기']);
    T.eq('마우스를 올리면 경로 전체', await p.getAttribute('#qb [data-k="pf-proj/m0/can/can_m0.md"]', 'title'), 'proj/m0/can/can_m0.md');
    // 본문
    T.eq('제목', await p.$$eval('#qb .qb-pfdoc .qb-h', (a) => a.map((h) => h.getAttribute('aria-level') + ' ' + h.textContent + ' #' + h.getAttribute('data-slug'))), ['1 top #top', '2 표 섹션 #표-섹션', '2 link #link']);
    T.eq('문단은 이어진 줄을 하나로, 굵은 글씨와 코드 글씨', [await T.text(p, '#qb .qb-pfdoc .qb-p'), await T.text(p, '#qb .qb-pfdoc .qb-p b'), await T.text(p, '#qb .qb-pfdoc .qb-p .qb-code')], ['처음 문단의 첫 줄 둘째 줄과 굵은 말과 코드 말', '굵은 말', '코드 말']);
    T.eq('표', [await T.texts(p, '#qb .qb-table th'), await T.texts(p, '#qb .qb-table td')], [['이름', '값'], ['a|b', '1', 'can', '2']]);
    T.eq('목록은 들여 쓴 깊이대로', await p.$$eval('#qb .qb-pfdoc .qb-li', (a) => a.map((l) => l.style.marginLeft + ' ' + l.textContent)), ['0px can', '18px 안쪽 줄 frame', '0px 같은 파일', '0px 없는 파일', '0px 밖', '0px 1.첫째', '0px 2.둘째']);
    T.eq('코드 블록은 글자 그대로', await T.text(p, '#qb .qb-pfdoc .qb-fence'), '#define A (1)\n[x](y.md) **그대로**');
    T.eq('코드 블록 안에는 링크가 없음', await T.count(p, '#qb .qb-fence .qb-link'), 0);
    // 파일 링크
    T.eq('받은 파일에 없는 경로의 링크', [await T.text(p, '#qb .qb-pfdoc .qb-dead'), await p.getAttribute('#qb .qb-pfdoc .qb-dead', 'title')], ['없는 파일', '이 링크가 가리키는 파일이 받은 파일에 없습니다']);
    T.eq('http 주소는 새 창으로 여는 링크', await p.$eval('#qb .qb-pfdoc a.qb-link', (a) => [a.textContent, a.getAttribute('href'), a.target]), ['밖', 'https://example.com/a', '_blank']);
    await T.shot(p, 'project_01_top');
    await p.click('#qb .qb-pfdoc .qb-li .qb-link:text-is("frame")');
    T.eq('파일 링크를 누르면 그 파일', await cur(p), 'proj/m0/can/can_m0.md');
    const y = await p.$eval('#qb .qb-pfile', (e) => { const h = e.querySelector('[data-slug="frame-size"]'); return [e.scrollTop, h.offsetTop]; });
    T.ok('제목 주소의 자리로 이동', y[0] > 300 && Math.abs(y[0] - (y[1] - 10)) < 3, y);
    T.eq('제목 주소는 소문자와 -, 되풀이되면 -1', await p.$$eval('#qb .qb-pfdoc .qb-h', (a) => a.map((h) => h.getAttribute('data-slug'))), ['can', 'purpose', 'frame-size', 'purpose-1']);
    T.eq('목록에서 가리키는 파일의 줄을 고름', await T.text(p, '#qb .qb-list .qb-cur'), 'can_m0.md');
    await p.click('#qb .qb-pfdoc .qb-link:text-is("위로")');
    T.eq('상대 경로 ..', [await cur(p), await top(p)], ['proj/top.md', 0]);
    await p.click('#qb .qb-pfdoc .qb-link:text-is("같은 파일")');
    T.eq('같은 파일의 제목 주소', await cur(p), 'proj/top.md');
    await p.click('#qb .qb-table .qb-link');
    T.eq('표 안의 파일 링크', await cur(p), 'proj/m0/can/can_m0.md');
    // 목록: 접고 펴기, 글쇠
    await p.click('#qb [data-k="pf-proj/m0"]');
    T.eq('디렉토리를 닫음', await rows(p), ['▼proj@1', 'top.md@2', '▶m0@2']);
    await p.focus('#qb [data-k="pf-proj/m0"]');
    await p.keyboard.press('ArrowRight');
    T.eq('→ 글쇠로 열기', (await rows(p)).length, 7);
    await p.keyboard.press('ArrowDown'); await p.keyboard.press('ArrowDown'); await p.keyboard.press('Enter');
    T.eq('↓ 글쇠와 Enter로 파일 고르기', await cur(p), 'proj/m0/can/can_m0.md');
    T.eq('Tab 글쇠가 멈추는 줄은 하나', await T.count(p, '#qb .qb-list .qb-row[tabindex="0"]'), 1);
    await p.click(T.btn('모두 닫기'));
    T.eq('모두 닫기', await rows(p), ['▶proj@1']);
    await p.click(T.btn('모두 열기'));
    await p.click('#qb [data-k="pf-proj/m0/uart"]');
    await p.click('#qb [data-k="pf-proj/top.md"]');
    await p.click('#qb [data-k="pf-proj/m0/can/can_m0.md"]');
    await p.click('#qb [data-k="pf-proj/top.md"]');
    T.eq('다른 파일을 고르면 맨 위', await top(p), 0);
    // 정의 트리 탭과 오가기
    await p.click('#qb [data-k=tab-tree]');
    T.eq('정의 트리 탭에서는 정의 트리 목록', [await T.text(p, '#qb .qb-listhead .qb-hd'), await T.count(p, '#qb .qb-list .qb-row')], ['정의 트리', 3]);
    T.ok('정의 트리 탭에서는 프로젝트 파일 본문을 숨김', await p.$eval('#qb .qb-pfile', (e) => e.hidden));
    await p.click('#qb [data-k=tab-files]');
    T.eq('프로젝트 파일 탭으로 돌아오면 닫은 디렉토리와 고른 파일이 그대로', [await rows(p), await cur(p)], [['▼proj@1', 'top.md@2', '▼m0@2', '▼can@3', 'can_m0.md@4', '▶uart@3'], 'proj/top.md']);
    // 고치는 방법이 없음, LLM에게 전달하지 않음
    await p.click(T.btn('고치기'));
    T.eq('고치기를 켜도 본문에 고치는 자리가 없음', await T.count(p, '#qb .qb-pfile textarea, #qb .qb-pfile input, #qb .qb-pfile .qb-acts'), 0);
    await p.click(T.btn('고치기'));
    T.srv.state.script.push({ text: '알겠습니다.' });
    await T.say(p, '안녕');
    T.ok('LLM에게 전달하는 글에 받은 파일이 없음', !T.lastInput().includes('여덟 바이트') && !JSON.stringify(T.lastReq().body).includes('can_m0'));
    T.ok('문답 빌더 작업에 받은 파일이 없음', !JSON.stringify(await T.work(p)).includes('can_m0'));
    // 브라우저 보관: 다시 열어도 표시
    await p.click('#qb [data-k="pf-proj/m0/can/can_m0.md"]');
    await p.waitForTimeout(150);
    await p.reload(); await p.waitForSelector('#qb [data-k=tab-files]');
    T.eq('다시 열면 탭이 있고 정의 트리 탭이 열림', [await T.text(p, '#qb [data-k=tab-files]'), await p.getAttribute('#qb [data-k=tab-tree]', 'aria-selected')], ['프로젝트 파일 3', 'true']);
    await p.click('#qb [data-k=tab-files]');
    T.eq('다시 열어도 고른 파일이 그대로', await cur(p), 'proj/m0/can/can_m0.md');
    // 새 파일을 받으면 교체
    await give(p, T, 'one.zip', zipOf([['a/x.md', '# x\n- [y](y.md)\n', 0], ['a/y.md', '# y\n', 8]]));
    T.eq('새 파일을 받으면 앞서 받은 파일을 교체', [await T.text(p, '#qb [data-k=tab-files]'), await rows(p)], ['프로젝트 파일 2', ['▼a@1', 'x.md@2', 'y.md@2']]);
    // 닫기
    await T.cmd(p, '프로젝트 파일 보기: 닫기');
    T.eq('닫으면 탭이 사라지고 정의 트리 탭', [await T.count(p, '#qb [data-k=tab-files]'), await p.getAttribute('#qb [data-k=tab-tree]', 'aria-selected'), await T.text(p, '#qb .qb-listhead .qb-hd')], [0, 'true', '정의 트리']);
    await p.waitForTimeout(150);
    await p.reload(); await p.waitForSelector('#qb .qb-say'); await p.waitForTimeout(200);
    T.eq('닫은 뒤 다시 열면 받은 파일이 없음', await T.count(p, '#qb [data-k=tab-files]'), 0);
    await T.done(p, '프로젝트 파일 보기');
  },

  async '압축 파일 풀기의 오류와 정의 모양 디렉토리와 끌어다 놓기와 폴더'(browser, T) {
    const p = await T.open(browser);
    await give(p, T, 'bad.zip', Buffer.from('zip이 아닌 글'));
    T.eq('zip 파일의 모양이 아님', (await T.errs(p)).pop(), 'zip 파일을 읽지 못했습니다. zip 파일의 모양이 아닙니다.');
    await give(p, T, 'm.zip', zipOf([['a.md', '# a\n', 12]]));
    T.eq('풀지 못하는 방식', (await T.errs(p)).pop(), 'zip 파일을 읽지 못했습니다. 풀지 못하는 방식으로 담은 파일이 있습니다.');
    await give(p, T, 'n.zip', zipOf([['a.txt', '글', 0], ['b.png', Buffer.from([0, 1, 2]), 0], ['c.md', Buffer.from([0x23, 0, 0x61]), 0]]));
    T.eq('md 파일이 없음 (글이 아닌 md는 생략)', [(await T.errs(p)).pop(), await T.count(p, '#qb [data-k=tab-files]')], ['md 파일이 없습니다.', 0]);
    // 명령 찾기의 명령
    await p.keyboard.press('Control+Shift+P');
    await p.fill('#qb .qb-cmdin', '프로젝트 파일 보기');
    T.eq('받은 파일이 없는 동안의 명령', await T.texts(p, '#qb .qb-cmd'), ['프로젝트 파일 보기: zip 파일 열기', '프로젝트 파일 보기: 폴더 열기']);
    let fc = p.waitForEvent('filechooser');
    await p.click('#qb .qb-cmd');
    await (await fc).setFiles({ name: 'p.zip', mimeType: 'application/zip', buffer: zipOf(FILES) });
    await p.waitForSelector('#qb [data-k=tab-files]');
    T.eq('명령으로 zip 파일 열기', await T.text(p, '#qb [data-k=tab-files]'), '프로젝트 파일 3');
    await p.keyboard.press('Control+Shift+P');
    await p.fill('#qb .qb-cmdin', '프로젝트 파일 보기');
    T.eq('받은 파일이 있는 동안의 명령', (await T.texts(p, '#qb .qb-cmd')).pop(), '프로젝트 파일 보기: 닫기');
    await p.keyboard.press('Escape');
    await p.click('#qb [data-k=pfclose]');
    T.eq('닫기 버튼', await T.count(p, '#qb [data-k=tab-files]'), 0);
    // 가운데 칸에 끌어다 놓기
    await p.evaluate((bytes) => {
      const dt = new DataTransfer();
      dt.items.add(new File([new Uint8Array(bytes)], 'drop.zip', { type: 'application/zip' }));
      document.querySelector('#qb .qb-center').dispatchEvent(new DragEvent('drop', { bubbles: true, cancelable: true, dataTransfer: dt }));
    }, Array.from(zipOf(FILES)));
    await p.waitForSelector('#qb [data-k=tab-files]');
    T.eq('zip 파일을 가운데 칸에 끌어다 놓기', [await T.text(p, '#qb [data-k=tab-files]'), await cur(p)], ['프로젝트 파일 3', 'proj/top.md']);
    await p.click('#qb [data-k=pfclose]');
    // 폴더 열기
    const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'qb-pv-')), dir = path.join(tmp, 'folder');
    fs.mkdirSync(path.join(dir, 'sub'), { recursive: true });
    fs.writeFileSync(path.join(dir, 'main.md'), '# main\n- [sub](sub/part.md)\n');
    fs.writeFileSync(path.join(dir, 'sub', 'part.md'), '# part\n');
    fs.writeFileSync(path.join(dir, 'note.txt'), 'txt');
    fc = p.waitForEvent('filechooser');
    await T.cmd(p, '프로젝트 파일 보기: 폴더 열기');
    const chooser = await fc;
    T.ok('폴더를 고르는 창', await chooser.element().evaluate((e) => e.hasAttribute('webkitdirectory')));
    await chooser.setFiles(dir);
    await p.waitForSelector('#qb [data-k=tab-files]');
    T.eq('폴더 하나를 받아 열기', [await T.text(p, '#qb [data-k=tab-files]'), await rows(p), await cur(p)], ['프로젝트 파일 2', ['▼folder@1', 'main.md@2', '▼sub@2', 'part.md@3'], 'folder/main.md']);
    await p.click('#qb .qb-pfdoc .qb-link');
    T.eq('폴더로 받은 파일의 파일 링크', await cur(p), 'folder/sub/part.md');
    fs.rmSync(tmp, { recursive: true, force: true });
    await p.click('#qb [data-k=pfclose]');
    // 정의 모양 디렉토리: 정의 트리 글로 가져오기
    const shaped = [['정의_트리/README.md', '# 빵집 예약\n- 손님이 [예약 주문](예약_주문.md)을 미리 넣는 일\n\n1. [예약 주문](예약_주문.md)\n', 8], ['정의_트리/예약_주문.md', '# 예약 주문\n- 손님이 받을 날과 빵을 적은 주문\n', 0]];
    await give(p, T, '정의_트리.zip', zipOf(shaped));
    T.eq('정의 모양 디렉토리는 정의 트리로 가져옴', [await T.texts(p, '#qb .qb-nameb'), await T.count(p, '#qb [data-k=tab-files]'), await p.getAttribute('#qb [data-k=tab-tree]', 'aria-selected')], [['빵집 예약', '1예약 주문'], 0, 'true']);
    T.eq('합친 정의 트리 글', (await T.work(p)).defs, [[1, '빵집 예약', ['- 손님이 [예약 주문](#예약-주문)을 미리 넣는 일']], [2, '예약 주문', ['- 손님이 받을 날과 빵을 적은 주문']]]);
    T.has('가져왔다는 말을 문답에 기록', (await T.work(p)).turns.pop().text, '정의 트리를 파일 「정의_트리.zip」에서 가져왔습니다.');
    // README.md가 아래 정의 목록으로 끝나지 않으면 프로젝트 모양 파일
    await give(p, T, 'r.zip', zipOf([['r/README.md', '# 읽기\n- 그냥 글\n', 0], ['r/a.md', '# a\n', 0]]));
    await p.waitForSelector('#qb [data-k=tab-files]');
    T.eq('README.md가 아래 정의 목록으로 끝나지 않으면 프로젝트 모양 파일', [await T.text(p, '#qb [data-k=tab-files]'), await cur(p), (await T.work(p)).defs.length], ['프로젝트 파일 2', 'r/README.md', 2]);
    await T.done(p, '압축 파일 풀기');
  },

  async 'Confluence HTML Macro 파일과 좁은 화면의 프로젝트 파일 보기'(browser, T) {
    const p = await T.open(browser, { url: T.CONF, workKey: 'qna-builder-v1:100', work: T.TREE });
    await give(p, T, 'proj.zip', zipOf(FILES));
    await p.waitForSelector('#qb [data-k=tab-files]');
    T.eq('Confluence HTML Macro 파일의 화면에서도 열기', [await T.text(p, '#qb [data-k=tab-files]'), await cur(p)], ['프로젝트 파일 3', 'proj/top.md']);
    await p.click('#qb .qb-pfdoc .qb-li .qb-link');
    T.eq('Confluence HTML Macro 파일의 화면의 파일 링크', await cur(p), 'proj/m0/can/can_m0.md');
    await T.done(p, 'Confluence의 프로젝트 파일 보기');
    const q = await T.open(browser, { viewport: { width: 390, height: 780 }, touch: true });
    await q.click('#qb [data-k="nav-목록"]');
    await give(q, T, 'proj.zip', zipOf(FILES));
    await q.waitForSelector('#qb [data-k=tab-files]');
    T.ok('좁은 화면에서는 연 뒤 가운데 칸을 표시', await q.$eval('#qb .qb-center', (e) => !e.hidden));
    const wide = await q.$eval('#qb .qb-pfile', (e) => [e.scrollWidth, e.clientWidth]);
    T.ok('좁은 화면에서 본문이 옆으로 넘치지 않음', wide[0] <= wide[1] + 1, wide);
    await q.click('#qb [data-k="nav-목록"]');
    T.eq('좁은 화면의 목록', (await rows(q)).length, 7);
    await q.click('#qb [data-k="pf-proj/m0/uart/uart_m0.md"]');
    T.eq('좁은 화면에서 파일을 고르면 본문', [await q.$eval('#qb .qb-center', (e) => !e.hidden), await cur(q)], [true, 'proj/m0/uart/uart_m0.md']);
    await T.shot(q, 'project_02_narrow');
    await T.done(q, '좁은 화면의 프로젝트 파일 보기');
  }
};
