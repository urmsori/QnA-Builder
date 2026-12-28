# 문답 빌더 HTML

`definition-tree/qna-builder-html/정의_트리.md`를 보고 만든 웹 페이지 파일과 Confluence HTML Macro 파일입니다.
빌드 산출물의 사용법과 동작은 그 정의 트리에 있습니다. 이 글은 이 폴더를 다루는 방법만 적습니다.

## 다시 만들기

```
python3 html/build.py
```

- `dist/qna-builder-web-page.html`: 웹 페이지 파일입니다.
- `dist/qna-builder-confluence/`와 `dist/qna-builder-confluence.zip`: 로더 `confluence_macro.html`과 본체 `qna_builder.js`입니다.
- `dist/qna-builder-relay/`와 `dist/qna-builder-relay.zip`: `html/relay`에 있는 중계 프로그램의 파일을 복사한 것입니다. 파일이 없으면 건너뜁니다.

문답 빌더 프롬프트, LLM과 주고받는 글, 파일 이름, 로더의 글은 돌릴 때마다 `definition-tree/tree.py`로 정의 트리에서 읽습니다.
프롬프트는 하나(`QB_PROMPT`)입니다. 문답 빌더 프롬프트 뒤에 `LLM과 주고받는 글`과 그 아래 정의를 그대로 붙인 글이고, Claude 밖 화면과 Claude 안 화면이 같은 글을 씁니다. LLM의 답은 두 화면 모두 도구 호출로만 받습니다.
정의 트리를 고친 뒤에는 이 명령을 다시 돌립니다.

## 폴더

- `build.py`: HTML 제작 프로그램입니다.
- `src/`: 문답 빌더 화면의 모양과 동작입니다. 두 빌드 산출물이 같은 파일을 씁니다.
  - `10_core.js` 문답 빌더 작업과 브라우저 보관, `20_tree.js` 정의 트리와 LLM과 주고받는 글, `30_llm.js` LLM과 MCP와 화면의 도구와 화면 행동, `35_multi.js` 여러 파일 정의 트리의 나누기와 합치기와 파일 묶기, `37_project.js` 프로젝트 파일 보기(묶음 파일 풀기, 프로젝트 파일 목록, 프로젝트 파일 본문, 파일 링크), `40_save.js` 파일과 폴더와 Confluence, `50_view.js` 화면, `60_main.js` 명령과 설정과 시작
  - `style.css` 꾸밈 규칙, `page.html` 웹 페이지 파일의 틀, `loader.html` 로더의 틀
- `test/`: 확인 프로그램입니다.
- `relay/`: 중계 프로그램입니다. 이 폴더의 다른 파일과 따로 만듭니다.

## 확인하기

```
python3 html/build.py
node html/test/run.js
node html/test/run.js 폴더 MCP
```

- `dist`의 파일을 실제 브라우저(Chromium, Playwright)로 열어 마우스와 글쇠로 써 봅니다.
- 이름의 한 부분을 적으면 그 묶음만 돌립니다.
- 묶음은 `test/cases_page.js`(화면), `cases_llm.js`(LLM과 도구), `cases_again.js`(틀린 호출의 결과 글, 요청 다시 보내기, 다시 받기), `cases_save.js`(저장), `cases_conf.js`(Confluence), `cases_ux.js`(화면을 써 보며 찾아 고친 곳), `cases_multi.js`(여러 파일 저장, 나누기와 합치기를 프로그램과 견주기)에 있습니다.
- `cases_project.js`는 프로젝트 파일 보기입니다. zip 파일과 폴더로 받은 프로젝트 모양 파일을 목록과 본문과 파일 링크로 읽는 일을 확인합니다.
- LLM, MCP, Confluence는 `test/servers.js`의 흉내 서버가 대신합니다. 흉내 LLM은 `state.script`에 적어 둔 차례대로 상태 번호, 닿지 않는 답, JSON이 아닌 답, 받다가 끊기는 답, `finish_reason`이 든 답을 냅니다. Claude 안 화면은 `tools`의 `execute`를 실제로 부르는 흉내 `window.claude`(`test/cases_llm.js`)로 확인합니다. 포트 8820부터 8824까지 씁니다.
- 화면 그림은 `QB_SHOTS`에 적은 폴더에 남깁니다. 적지 않으면 임시 폴더 아래 `qb-shots`에 남깁니다.
- `test/정의_확인.md`에 정의마다 만들었는지와 확인했는지를 적었습니다.
