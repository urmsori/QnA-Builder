// 여러 파일 저장, 정의 트리 나누기, 정의 트리 합치기, 여러 파일 내보내기
// 화면이 나눈 파일을 skill/src/scripts/여러_파일_정의_트리.py가 나눈 파일과 글자까지 견준다.
const fs = require('fs');
const os = require('os');
const path = require('path');
const { execFileSync } = require('child_process');

const ROOT = path.join(__dirname, '..', '..');
const PY = path.join(ROOT, 'skill', 'src', 'scripts', '여러_파일_정의_트리.py');
const TREES = ['qna-builder', 'qna-builder-skill', 'qna-builder-experiment', 'qna-builder-html'];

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
  await p.click(T.btn('내보내기'));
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
    await p.click('#qb [data-k=folder]');
    await p.waitForSelector('#qb .qb-savelist');
    T.eq('저장 모양 단추의 처음 글', [await T.text(p, '#qb [data-k=shape]'), await T.text(p, '#qb [data-k=save]')], ['파일 하나', '저장']);
    const text = await exported(p, T);
    // 파일 하나로 저장한 뒤 여러 파일로 바꿈
    await p.click('#qb [data-k=save]'); await saved(p);
    T.eq('파일 하나로 저장', Object.keys(only(await files(p), '빵집_예약/')), ['문답_빌더_작업.json', '정의_트리.md']);
    await p.click('#qb [data-k=shape]');
    T.eq('모양을 바꾸면 저장하지 않은 변경', [await T.text(p, '#qb [data-k=shape]'), await T.text(p, '#qb [data-k=save]')], ['여러 파일', '저장 ●']);
    await p.click('#qb [data-k=save]');
    await p.waitForFunction(() => /한 번 더/.test(document.querySelector('#qb [data-k=save]').textContent));
    T.eq('앞 모양의 정의_트리.md를 없앨 파일로 알림', [await T.text(p, '#qb [data-k=save]'), (await T.notes(p)).pop()], ['한 번 더 누르면 파일 1개를 지우고 저장', '정의 트리에 없는 파일 1개를 지우고 저장합니다.\n정의_트리.md']);
    T.ok('한 번 더 누르기 전에는 지우지 않음', '정의_트리.md' in only(await files(p), '빵집_예약/'));
    await T.shot(p, 'multi_01_armed');
    await p.keyboard.press('Escape');
    T.eq('Esc를 누르면 처음 글', await T.text(p, '#qb [data-k=save]'), '저장 ●');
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
    T.eq('여러 파일로 읽고 모양을 표시', [await T.text(p, '#qb [data-k=shape]'), (await T.work(p)).defs], ['여러 파일', [[1, '빵집 예약', ['- 손님이 [예약 주문](#예약-주문)을 미리 넣는 일', '- 점원이 [예약 접수](#예약-접수)로 주문을 확인', '- 밖의 글은 [안내](../안내.md#처음)와 `[예약 주문](#예약-주문)`']], [2, '예약 주문', ['- 손님이 받을 날과 빵을 적은 주문']]]]);
    // 아래 정의 목록에 없는 파일과 README.md가 없는 디렉토리
    await put(p, '빵집_예약/정의_트리/덧붙인_정의.md', '# 덧붙인 정의\n- 목록에 없는 [예약 주문](예약_주문.md)\n');
    await put(p, '빵집_예약/정의_트리/빈곳/글.md', '# 글\n- 문장\n');
    await p.click('#qb [data-k=newtree]');
    await p.click('#qb [data-k="unit-빵집_예약"]');
    await p.waitForFunction(() => document.querySelectorAll('#qb .qb-def').length === 3);
    T.eq('합치며 알릴 일을 알림 글로', (await T.notes(p)).slice(-2), ['여러 파일을 읽으며 알릴 일 3가지\n덧붙인_정의.md: 아래 정의 목록에 없어 뒤에 붙임\n빈곳: 아래 정의 목록에 없어 뒤에 붙임\n빈곳: README.md가 없어 건너뜀', '하위 폴더 빵집_예약을 열었습니다.']);
    T.eq('목록에 없는 파일은 뒤에 붙임', (await T.work(p)).defs[2], [2, '덧붙인 정의', ['- 목록에 없는 [예약 주문](#예약-주문)']]);
    // 나누지 못함: 정의 이름에 /
    await T.pick(p, 0); await p.click(T.btn('아래에 정의 추가')); await p.keyboard.type('가/나'); await p.keyboard.press('Enter');
    const before = (await T.errs(p)).length;
    await p.click('#qb [data-k=save]');
    await p.waitForFunction((n) => document.querySelectorAll('#qb .qb-err').length > n, before);
    T.eq('나누지 못하면 저장하지 않고 까닭을 알림', [(await T.errs(p)).pop(), await T.text(p, '#qb [data-k=save]')], ['여러 파일로 나누지 못했습니다. 정의 이름에 / 또는 \\ 가 있어 파일 이름으로 쓰지 못합니다: 가/나', '저장 ●']);
    await p.click(T.btn('되돌리기'));
    // 파일 하나로 되돌림: 디렉토리의 md 파일을 모두 없앨 파일로
    await p.click('#qb [data-k=shape]');
    await p.click('#qb [data-k=save]');
    await p.waitForFunction(() => /한 번 더/.test(document.querySelector('#qb [data-k=save]').textContent));
    T.eq('파일 하나로 바꾸면', await T.text(p, '#qb [data-k=save]'), '한 번 더 누르면 파일 4개를 지우고 저장');
    await p.click('#qb [data-k=save]'); await saved(p);
    T.eq('정의_트리.md를 쓰고 디렉토리의 md 파일을 지움', Object.keys(only(await files(p), '빵집_예약/')), ['문답_빌더_작업.json', '정의_트리.md', '정의_트리/그림.png']);
    // 명령
    await p.keyboard.press('Control+Shift+P');
    const names = await T.texts(p, '#qb .qb-cmd > span:first-child');
    T.ok('명령 목록에 저장 모양 바꾸기와 여러 파일 내보내기', names.includes('저장 모양 바꾸기: 파일 하나와 여러 파일') && names.includes('내보내기: 여러 파일 정의 트리 (정의_트리.zip)'), names);
    await p.keyboard.press('Escape');
    await T.cmd(p, '저장 모양 바꾸기');
    T.eq('명령으로 모양을 바꿈', await T.text(p, '#qb [data-k=shape]'), '여러 파일');
    // 여러 파일 내보내기
    const now = await exported(p, T);
    const dl = p.waitForEvent('download');
    await T.cmd(p, '내보내기: 여러 파일');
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
      await importTree(p, T, '정의_트리.md', fs.readFileSync(path.join(ROOT, 'definition-tree', name, '정의_트리.md'), 'utf8'));
      const text = await exported(p, T);
      await p.click('#qb [data-k=shape]');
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
    await p.click('#qb [data-k=nav-목록]');
    await p.click('#qb [data-k=folder]');
    await p.waitForSelector('#qb .qb-savelist');
    await p.click('#qb [data-k=shape]');
    await p.click('#qb [data-k=save]'); await saved(p);
    await p.click('#qb [data-k=shape]');
    await p.click('#qb [data-k=save]');
    await p.waitForFunction(() => /한 번 더/.test(document.querySelector('#qb [data-k=save]').textContent));
    const box = await p.$eval('#qb .qb-files', (e) => { const r = e.getBoundingClientRect(); return Array.from(e.querySelectorAll('button')).every((b) => { const x = b.getBoundingClientRect(); return x.left >= r.left - 1 && x.right <= window.innerWidth + 1; }); });
    T.ok('좁은 화면에서 한 번 더 누르라는 저장 단추와 파일 단추가 화면 안에 놓임', box);
    const foot = await p.$$eval('#qb .qb-savefoot button', (a) => a.map((b) => { const r = b.getBoundingClientRect(); return [Math.round(r.left), Math.round(r.right), Math.round(r.top)]; }));
    T.ok('새 정의 트리 단추와 저장 모양 단추가 겹치지 않음', foot.length === 2 && (foot[0][1] <= foot[1][0] || foot[0][2] !== foot[1][2]) && foot[1][1] <= 391, foot);
    await T.shot(p, 'multi_03_narrow');
    await T.done(p, '좁은 화면의 여러 파일 저장');
  }
};
