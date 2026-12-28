// 여러 파일 저장, 정의 트리 나누기, 정의 트리 합치기, 여러 파일 내보내기
// 화면이 나눈 파일을 skill/src/scripts/여러_파일_정의_트리.py가 나눈 파일과 글자까지 견준다.
const fs = require('fs');
const os = require('os');
const path = require('path');
const { execFileSync } = require('child_process');

const ROOT = path.join(__dirname, '..', '..');
const PY = path.join(ROOT, 'skill', 'src', 'scripts', '여러_파일_정의_트리.py');
const TREES = ['qna-builder', 'qna-builder-skill', 'qna-builder-experiment', 'qna-builder-html'];

// 도구 자신의 정의 트리를 md 파일 하나로 합친 글
function treeOf(name) {
  return execFileSync('python3', ['-c', 'import sys\nsys.path.insert(0, "definition-tree")\nimport tree\nsys.stdout.write(tree.read(sys.argv[1]) + "\\n")', name], { cwd: ROOT, encoding: 'utf8' });
}
function fakePicker() {
  window.showDirectoryPicker = async () => (await navigator.storage.getDirectory()).getDirectoryHandle('여러', { create: true });
}
async function files(p) {
  return p.evaluate(async () => {
    const out = {};
    async function walk(dir, pre) { for await (const e of dir.values()) { if (e.kind === 'file') out[pre + e.name] = await (await e.getFile()).text(); else { out[pre + e.name + '/'] = ''; await walk(e, pre + e.name + '/'); } } }
    await walk(await (await navigator.storage.getDirectory()).getDirectoryHandle('여러', { create: true }), '');
    return out;
  });
}
async function put(p, pathName, text) {
  await p.evaluate(async ([pathName, text]) => {
    const parts = pathName.split('/'); let dir = await (await navigator.storage.getDirectory()).getDirectoryHandle('여러', { create: true });
    for (const d of parts.slice(0, -1)) dir = await dir.getDirectoryHandle(d, { create: true });
    const w = await (await dir.getFileHandle(parts[parts.length - 1], { create: true })).createWritable();
    await w.write(text); await w.close();
  }, [pathName, text]);
}
// 파이썬 프로그램으로 나눈 { 경로: 글 }. 정의 트리 글이 <임시>/단위/정의_트리.md에 놓였다고 본다
function pySplit(text) {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'qb-mf-')), unit = path.join(tmp, '단위');
  fs.mkdirSync(unit);
  fs.writeFileSync(path.join(unit, '정의_트리.md'), text);
  execFileSync('python3', [PY, '나누기', path.join(unit, '정의_트리.md'), path.join(unit, '정의_트리')]);
  const out = {};
  (function walk(dir, pre) { for (const n of fs.readdirSync(dir)) { const f = path.join(dir, n); if (fs.statSync(f).isDirectory()) walk(f, pre + n + '/'); else out[pre + n] = fs.readFileSync(f, 'utf8'); } })(path.join(unit, '정의_트리'), '');
  fs.rmSync(tmp, { recursive: true, force: true });
  return out;
}
function only(f, prefix) { const out = {}; Object.keys(f).sort().forEach((k) => { if (k.startsWith(prefix) && !k.endsWith('/')) out[k.slice(prefix.length)] = f[k]; }); return out; }
async function saved(p) { await p.waitForFunction(() => document.querySelector('#qb [data-k=save]').textContent === '저장'); }
async function exported(p, T) {
  const dl = p.waitForEvent('download');
  await T.cmd(p, '내보내기: 정의 트리 (정의_트리.md)');
  return fs.readFileSync(await (await dl).path(), 'utf8');
}
async function importTree(p, T, name, text) {
  const tmp = path.join(os.tmpdir(), 'qb-mf-in-' + process.pid + '.md');
  fs.writeFileSync(tmp, text);
  const fc = p.waitForEvent('filechooser');
  await p.click('#qb [data-k=imp]');
  if ((await T.text(p, '#qb [data-k=imp]')) !== '가져오기') await p.click('#qb [data-k=imp]');
  await (await fc).setFiles({ name, mimeType: 'text/markdown', buffer: Buffer.from(text) });
  await p.waitForTimeout(150);
  fs.unlinkSync(tmp);
}

const SMALL = { kind: 'qna-builder', turns: [],
  defs: [[1, '빵집 예약', ['- 손님이 [예약 주문](#예약-주문)을 미리 넣는 일', '- 점원이 [예약 접수](#예약-접수)로 주문을 확인', '- 밖의 글은 [안내](../안내.md#처음)와 `[예약 주문](#예약-주문)`']],
    [2, '예약 주문', ['- 손님이 받을 날과 빵을 적은 주문']], [3, '받을 날', ['- [예약 주문](#예약-주문)에 적는 날']],
    [2, '예약 접수', ['- 점원이 [예약 주문](#예약-주문)을 확인하는 일']]],
  mats: [], cands: [], outs: [] };

module.exports = {
  async '여러 파일 저장'(browser, T) {
    const p = await T.open(browser, { work: SMALL, init: fakePicker, edit: true });
    const text = await exported(p, T);
    // 앞선 판이 정의_트리.md로 저장한 하위 폴더를 열어 저장
    await put(p, '빵집_예약/정의_트리.md', text);
    await p.click('#qb [data-k=folder]');
    await p.waitForSelector('#qb .qb-savelist');
    T.eq('저장 모양 단추가 없음', await p.$$eval('#qb [data-k=shape]', (a) => a.length), 0);
    await p.click('#qb [data-k="unit-빵집_예약"]');
    await p.waitForFunction(() => /빵집_예약을 열었습니다/.test(document.querySelector('#qb').textContent));
    await p.click('#qb [data-k=save]');
    await p.waitForFunction(() => /한 번 더/.test(document.querySelector('#qb [data-k=save]').textContent));
    T.eq('앞선 판의 정의_트리.md를 없앨 파일로 알림', [await T.text(p, '#qb [data-k=save]'), (await T.notes(p)).pop()], ['한 번 더 누르면 파일 1개를 지우고 저장', '정의 트리에 없는 파일 1개를 지우고 저장합니다.\n정의_트리.md']);
    T.ok('한 번 더 누르기 전에는 지우지 않음', '정의_트리.md' in only(await files(p), '빵집_예약/'));
    await T.shot(p, 'multi_01_armed');
    await p.keyboard.press('Escape');
    T.eq('Esc를 누르면 처음 글', await T.text(p, '#qb [data-k=save]'), '저장');
    await p.keyboard.press('Control+s');
    await p.waitForFunction(() => /한 번 더/.test(document.querySelector('#qb [data-k=save]').textContent));
    await p.keyboard.press('Control+s'); await saved(p);
    let f = only(await files(p), '빵집_예약/');
    const want = pySplit(text);
    T.eq('나눈 파일의 경로', Object.keys(only(f, '정의_트리/')), Object.keys(want).sort());
    T.eq('나눈 파일의 글은 나누기 명령의 결과와 글자까지 같음', only(f, '정의_트리/'), Object.keys(want).sort().reduce((o, k) => (o[k] = want[k], o), {}));
    T.eq('아래 정의 목록과 상대 경로 링크', f['정의_트리/README.md'], '# 빵집 예약\n- 손님이 [예약 주문](예약_주문/README.md)을 미리 넣는 일\n- 점원이 [예약 접수](예약_접수.md)로 주문을 확인\n- 밖의 글은 [안내](../../안내.md#처음)와 `[예약 주문](#예약-주문)`\n\n1. [예약 주문](예약_주문/README.md)\n2. [예약 접수](예약_접수.md)\n');
    T.ok('정의_트리.md를 지움', !('정의_트리.md' in f));
    T.eq('저장한 뒤의 알림 글과 저장 목록', [(await T.notes(p)).pop(), await T.texts(p, '#qb .qb-savelist button')], ['하위 폴더 빵집_예약에 저장했습니다.', ['빵집_예약']]);
    await T.shot(p, 'multi_02_saved');
    // 정의를 지우면 그 파일을 없앨 파일로 알림, md가 아닌 파일은 유지, 빈 디렉토리는 삭제
    await put(p, '빵집_예약/정의_트리/그림.png', 'png');
    await put(p, '빵집_예약/정의_트리/예약_주문/메모.txt', 'txt');
    await T.pick(p, 2); await p.click(T.btn('정의 삭제')); await p.click('#qb [data-k=d-del]');
    await T.pick(p, 2); await p.click(T.btn('정의 삭제')); await p.click('#qb [data-k=d-del]');
    await p.click('#qb [data-k=save]');
    await p.waitForFunction(() => /한 번 더/.test(document.querySelector('#qb [data-k=save]').textContent));
    T.eq('정의 트리에 없는 md 파일', [await T.text(p, '#qb [data-k=save]'), (await T.notes(p)).pop()], ['한 번 더 누르면 파일 3개를 지우고 저장', '정의 트리에 없는 파일 3개를 지우고 저장합니다.\n정의_트리/예약_접수.md\n정의_트리/예약_주문/README.md\n정의_트리/예약_주문/받을_날.md']);
    await p.click('#qb [data-k=save]'); await saved(p);
    f = only(await files(p), '빵집_예약/정의_트리/');
    T.eq('없앨 파일을 지우고 md가 아닌 파일은 유지', Object.keys(f), ['README.md', '그림.png', '예약_주문.md', '예약_주문/메모.txt']);
    await p.evaluate(async () => { const d = await (await (await (await navigator.storage.getDirectory()).getDirectoryHandle('여러')).getDirectoryHandle('빵집_예약')).getDirectoryHandle('정의_트리'); await (await d.getDirectoryHandle('예약_주문')).removeEntry('메모.txt'); });
    // 다시 열기: 합쳐서 읽음
    await p.click('#qb [data-k=newtree]');
    await p.click('#qb [data-k="unit-빵집_예약"]');
    await p.waitForFunction(() => (document.querySelector('#qb .qb-rootname') || {}).textContent === '빵집 예약');
    T.eq('여러 파일로 읽음', [(await T.work(p)).defs], [[[1, '빵집 예약', ['- 손님이 [예약 주문](#예약-주문)을 미리 넣는 일', '- 점원이 [예약 접수](#예약-접수)로 주문을 확인', '- 밖의 글은 [안내](../안내.md#처음)와 `[예약 주문](#예약-주문)`']], [2, '예약 주문', ['- 손님이 받을 날과 빵을 적은 주문']]]]);
    // 아래 정의 목록에 없는 파일과 README.md가 없는 디렉토리
    await put(p, '빵집_예약/정의_트리/덧붙인_정의.md', '# 덧붙인 정의\n- 목록에 없는 [예약 주문](예약_주문.md)\n');
    await put(p, '빵집_예약/정의_트리/빈곳/글.md', '# 글\n- 문장\n');
    await p.click('#qb [data-k=newtree]');
    await p.click('#qb [data-k="unit-빵집_예약"]');
    await p.waitForFunction(() => document.querySelectorAll('#qb .qb-def').length === 3);
    T.eq('합치며 알릴 일을 알림 글로', (await T.notes(p)).slice(-2), ['여러 파일을 읽으며 알릴 일 3가지\n덧붙인_정의.md: 아래 정의 목록에 없어 뒤에 붙임\n빈곳: 아래 정의 목록에 없어 뒤에 붙임\n빈곳: README.md가 없어 건너뜀', '하위 폴더 빵집_예약을 열었습니다.']);
    T.eq('목록에 없는 파일은 뒤에 붙임', (await T.work(p)).defs[2], [2, '덧붙인 정의', ['- 목록에 없는 [예약 주문](#예약-주문)']]);
    // 나누지 못함: 파일 이름이 같은 정의
    await T.pick(p, 0); await p.click(T.btn('아래에 정의 추가')); await p.keyboard.type('덧붙인_정의'); await p.keyboard.press('Enter');
    const before = (await T.errs(p)).length;
    await p.click('#qb [data-k=save]');
    await p.waitForFunction((n) => document.querySelectorAll('#qb .qb-err').length > n, before);
    T.eq('나누지 못하면 저장하지 않고 까닭을 알림', [(await T.errs(p)).pop(), await T.text(p, '#qb [data-k=save]')], ['여러 파일로 나누지 못했습니다. 같은 디렉토리에 파일 이름이 같은 정의가 둘 있습니다: 덧붙인_정의', '저장 ●']);
    await p.click(T.btn('되돌리기'));
    // 명령
    await p.keyboard.press('Control+Shift+P');
    const names = await T.texts(p, '#qb .qb-cmd > span:first-child');
    T.ok('명령 목록에 여러 파일 내보내기', !names.includes('저장 모양 바꾸기: 파일 하나와 여러 파일') && names.includes('내보내기: 여러 파일 정의 트리 (정의_트리.zip)'), names);
    await p.keyboard.press('Escape');
    // 여러 파일 내보내기
    const now = await exported(p, T);
    const dl = p.waitForEvent('download');
    await p.click(T.btn('내보내기'));
    const zip = await (await dl).path();
    const listed = JSON.parse(execFileSync('python3', ['-c', 'import zipfile,sys,json; z=zipfile.ZipFile(sys.argv[1]); assert z.testzip() is None; print(json.dumps({n: z.read(n).decode("utf-8") for n in z.namelist()}))', zip], { encoding: 'utf8' }));
    const wantNow = pySplit(now);
    T.eq('정의_트리.zip에 나눈 파일을 정의_트리 디렉토리 아래로', [await T.dlName(p), listed], ['정의_트리.zip', Object.keys(wantNow).sort().reduce((o, k) => (o['정의_트리/' + k] = wantNow[k], o), {})]);
    await T.done(p, '여러 파일 저장');
  },
  async '정의 트리 나누기와 합치기를 프로그램과 견주기'(browser, T) {
    const p = await T.open(browser, { init: fakePicker });
    await p.click('#qb [data-k=folder]');
    await p.waitForSelector('#qb .qb-savelist');
    for (const name of TREES) {
      await p.click('#qb [data-k=newtree]');
      if ((await T.text(p, '#qb [data-k=newtree]')) !== '새 정의 트리') await p.click('#qb [data-k=newtree]');
      await importTree(p, T, '정의_트리.md', treeOf(name));
      const text = await exported(p, T);
      await p.click('#qb [data-k=save]'); await saved(p);
      const unit = (await T.text(p, '#qb .qb-savelist button.qb-cur'));
      const got = only(await files(p), unit + '/정의_트리/'), want = pySplit(text);
      const keys = Object.keys(want).sort();
      T.eq(name + ': 나눈 파일의 경로', Object.keys(got), keys);
      const diff = keys.filter((k) => got[k] !== want[k]);
      T.ok(name + ': 나눈 파일 ' + keys.length + '개의 글이 나누기 명령의 결과와 글자까지 같음', diff.length === 0, diff.slice(0, 3).map((k) => k + '\n' + got[k] + '\n---\n' + want[k]).join('\n'));
      // 다시 열어 합친 글이 나누기 전의 글과 같음
      await p.click('#qb [data-k=newtree]');
      await p.click('#qb [data-k="unit-' + unit + '"]');
      await p.waitForFunction(() => document.querySelectorAll('#qb .qb-def').length > 0);
      T.ok(name + ': 다시 열어 합친 정의 트리 글이 나누기 전과 글자까지 같음', (await exported(p, T)) === text);
    }
    await T.done(p, '정의 트리 나누기와 합치기를 프로그램과 견주기');
  },
  async '좁은 화면의 여러 파일 저장'(browser, T) {
    const p = await T.open(browser, { work: SMALL, init: fakePicker, viewport: { width: 390, height: 780 }, touch: true });
    await put(p, '빵집_예약/정의_트리.md', '# 빵집 예약\n- 손님이 예약 주문을 미리 넣는 일\n');
    await p.click('#qb [data-k=nav-목록]');
    await p.click('#qb [data-k=folder]');
    await p.waitForSelector('#qb .qb-savelist');
    await p.click('#qb [data-k="unit-빵집_예약"]');
    await p.waitForFunction(() => /빵집_예약을 열었습니다/.test(document.querySelector('#qb').textContent));
    if (!(await p.$('#qb [data-k=save]')) || !(await p.isVisible('#qb [data-k=save]'))) await p.click('#qb [data-k=nav-목록]');
    await p.click('#qb [data-k=save]');
    await p.waitForFunction(() => /한 번 더/.test(document.querySelector('#qb [data-k=save]').textContent));
    const box = await p.$eval('#qb .qb-files', (e) => { const r = e.getBoundingClientRect(); return Array.from(e.querySelectorAll('button')).every((b) => { const x = b.getBoundingClientRect(); return x.left >= r.left - 1 && x.right <= window.innerWidth + 1; }); });
    T.ok('좁은 화면에서 한 번 더 누르라는 저장 단추와 파일 단추가 화면 안에 놓임', box);
    const foot = await p.$$eval('#qb .qb-savefoot button', (a) => a.map((b) => { const r = b.getBoundingClientRect(); return [Math.round(r.left), Math.round(r.right), Math.round(r.top)]; }));
    T.ok('새 정의 트리 단추가 화면 안에 놓임', foot.length === 1 && foot[0][1] <= 391, foot);
    await T.shot(p, 'multi_03_narrow');
    await T.done(p, '좁은 화면의 여러 파일 저장');
  },
  async '정의 골라 건네기와 정의 읽기'(browser, T) {
    // 2만 자를 넘는 정의 트리: 가지 40개에 잎이 둘씩
    const long = '긴 정의 문장을 채우는 글 '.repeat(12).trim();
    const defs = [[1, '큰 가게', ['- [가지 1](#가지-1)부터 가지 40까지 있는 가게']]];
    for (let i = 1; i <= 40; i++) {
      defs.push([2, '가지 ' + i, ['- [큰 가게](#큰-가게)의 가지', '- ' + long, '- 이웃은 [가지 ' + (i % 40 + 1) + '](#가지-' + (i % 40 + 1) + ')']]);
      defs.push([3, '잎 ' + i + '-1', ['- ' + long]], [3, '잎 ' + i + '-2', ['- ' + long]]);
    }
    const p = await T.open(browser, { work: { kind: 'qna-builder', turns: [], defs, mats: [], cands: [], outs: [] } });
    await T.say(p, '가지 7을 살펴봐 줘');
    const input = String(T.reqs('가지 7을 살펴봐 줘')[0].body.messages[0].content);
    const sec = input.split('\n===정의 트리===\n')[1].split('\n\n===고유어 후보===')[0];
    const lines = sec.split('\n');
    T.eq('2만 자를 넘으면 첫 줄에 알리는 글', lines[0], '정의 트리가 길어 정의 이름 목록과 고른 정의만 적습니다. 다른 정의는 read_definitions 도구로 읽습니다.');
    T.eq('정의 이름 목록은 모든 정의의 정의 이름 줄', [lines[2], lines.slice(3, 124).filter((l) => /^#{1,3} /.test(l)).length, lines[3], lines[4], lines[5]], ['정의 이름 목록 (정의 121개)', 121, '# 큰 가게', '## 가지 1', '### 잎 1-1']);
    const picked = sec.split('\n고른 정의 (정의 ')[1];
    T.eq('고른 정의: 최상위 정의, 말에 든 정의와 그 위, 아래, 링크',
      [picked.split('\n')[0], picked.split('\n').filter((l) => /^#{1,3} /.test(l))],
      ['5개)', ['# 큰 가게', '## 가지 7', '### 잎 7-1', '### 잎 7-2', '## 가지 8']]);
    T.ok('고른 정의는 정의 문장까지, 고르지 않은 정의의 정의 문장은 없음', picked.includes('## 가지 7\n- [큰 가게](#큰-가게)의 가지\n- ' + long) && !picked.includes('### 잎 9-1'));
    await p.click('#qb [data-k=row-20]');
    T.eq('고른 정의의 이름 아래와 목록 줄의 풀이에 정의 모양 파일의 경로', [await T.text(p, '#qb [data-k=path]'), await p.getAttribute('#qb [data-k=row-20]', 'title'), await p.getAttribute('#qb [data-k=row-19]', 'title'), await p.getAttribute('#qb [data-k=row-0]', 'title')],
      ['정의_트리/가지_7/잎_7-1.md', '잎 7-1\n정의_트리/가지_7/잎_7-1.md', '가지 7\n정의_트리/가지_7/README.md', '큰 가게\n정의_트리/README.md']);
    T.ok('LLM 입력의 정의 트리 구역이 정의 트리 글보다 짧음', sec.length < 4000, sec.length);
    T.ok('정의 읽기 행동의 도구를 전달', T.toolNames(T.reqs('가지 7을 살펴봐 줘')[0]).includes('read_definitions'));
    T.eq('정의 읽기 행동의 도구', T.tool('read_definitions', T.reqs('가지 7을 살펴봐 줘')[0]), { name: 'read_definitions', description: '정의 트리에서 그 이름의 정의를 정의 문장까지 읽는다', parameters: { type: 'object', properties: { names: { type: 'string', description: '읽을 정의 이름. 여럿이면 쉼표로 나눔' } }, required: ['names'] } });
    await T.say(p, '도구로: read_definitions {"names":"잎 9-1, 없는 정의\\n## 큰 가게"} ;; read_definitions {"names":" , "}');
    T.eq('정의 읽기의 결과', T.results(), ['### 잎 9-1\n- ' + long + '\n\n「없는 정의」이라는 정의가 없습니다.\n\n# 큰 가게\n- [가지 1](#가지-1)부터 가지 40까지 있는 가게', '정의 이름이 없습니다. names에 읽을 정의 이름을 쉼표로 나누어 적어 주세요.']);
    T.eq('읽은 글을 사용자의 자료에 넣지 않음', (await T.work(p)).mats, []);
    await T.done(p, '정의 골라 건네기와 정의 읽기');
  }
};
