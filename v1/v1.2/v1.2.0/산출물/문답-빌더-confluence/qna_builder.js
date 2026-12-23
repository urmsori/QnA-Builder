(function () {
var box = document.getElementById('qb');
var s = document.createElement('style'); s.textContent = "\n/* 두 칸. 왼쪽은 문답, 오른쪽은 정의 트리. 좁은 화면에서는 위아래로 쌓는다.\n   모든 규칙은 #qb 아래에만 건다. Confluence에 넣어도 바깥 화면을 건드리지 않는다. */\n#qb {\n  --qb-paper: #f3f4f1;\n  --qb-sheet: #fbfbf9;\n  --qb-ink: #1d2422;\n  --qb-soft: #5d6965;\n  --qb-line: #d5d9d3;\n  --qb-accent: #0f5c58;\n  --qb-accent-soft: #dcebe7;\n  --qb-warn: #8a3b12;\n  --qb-display: \"Noto Serif KR\", \"Apple SD Gothic Neo\", \"Malgun Gothic\", serif;\n  --qb-body: \"IBM Plex Sans KR\", \"Apple SD Gothic Neo\", \"Malgun Gothic\", sans-serif;\n}\n@media (prefers-color-scheme: dark) {\n  #qb:not([data-theme=\"light\"]) {\n    --qb-paper: #151918; --qb-sheet: #1c2221; --qb-ink: #e6ebe8; --qb-soft: #9aa7a2; --qb-line: #303936;\n    --qb-accent: #6fc7bd; --qb-accent-soft: #1f3532; --qb-warn: #e5a27c; color-scheme: dark;\n  }\n}\n#qb[data-theme=\"dark\"] {\n  --qb-paper: #151918; --qb-sheet: #1c2221; --qb-ink: #e6ebe8; --qb-soft: #9aa7a2; --qb-line: #303936;\n  --qb-accent: #6fc7bd; --qb-accent-soft: #1f3532; --qb-warn: #e5a27c; color-scheme: dark;\n}\n\n#qb, #qb * { box-sizing: border-box; }\n#qb [hidden] { display: none !important; }\n#qb { height: 100%; background: var(--qb-paper); color: var(--qb-ink); font: 400 15px/1.65 var(--qb-body); display: flex; flex-direction: column; text-align: left; }\n#qb.embedded { height: 80vh; min-height: 480px; border: 1px solid var(--qb-line); border-radius: 6px; overflow: hidden; }\n#qb.full { position: fixed; inset: 0; height: 100vh; z-index: 2147483000; border: 0; border-radius: 0; }\n#qb .qb-head { display: flex; align-items: baseline; gap: 12px; padding: 12px 20px; border-bottom: 1px solid var(--qb-line); flex-wrap: wrap; }\n#qb .qb-title { font: 700 19px/1.2 var(--qb-display); margin: 0; }\n#qb .qb-sub { margin: 0; color: var(--qb-soft); font-size: 13px; flex: 1; min-width: 200px; }\n#qb button { font: 500 13px/1 var(--qb-body); color: var(--qb-ink); background: var(--qb-sheet); border: 1px solid var(--qb-line); border-radius: 6px; padding: 8px 12px; margin: 0; cursor: pointer; height: auto; }\n#qb button:hover { border-color: var(--qb-accent); }\n#qb button:focus-visible, #qb textarea:focus-visible, #qb input:focus-visible, #qb a:focus-visible, #qb summary:focus-visible { outline: 2px solid var(--qb-accent); outline-offset: 2px; }\n#qb button.main { background: var(--qb-accent); border-color: var(--qb-accent); color: var(--qb-sheet); }\n#qb button:disabled { opacity: .5; cursor: default; }\n#qb .qb-main { flex: 1; min-height: 0; display: grid; grid-template-columns: minmax(0, 5fr) minmax(0, 6fr); }\n#qb .qb-pane { min-width: 0; min-height: 0; display: flex; flex-direction: column; }\n#qb .qb-pane + .qb-pane { border-left: 1px solid var(--qb-line); background: var(--qb-sheet); }\n#qb .qb-bar { display: flex; align-items: center; gap: 8px; padding: 10px 20px; border-bottom: 1px solid var(--qb-line); }\n#qb .qb-bar-title { font: 600 13px/1 var(--qb-body); margin: 0; flex: 1; color: var(--qb-soft); letter-spacing: .02em; }\n#qb .qb-count { font-size: 12px; color: var(--qb-soft); font-variant-numeric: tabular-nums; }\n#qb .qb-talk, #qb .qb-tree { flex: 1; overflow-y: auto; padding: 16px 20px; }\n#qb .qb-talk { display: flex; flex-direction: column; gap: 12px; }\n#qb .turn { max-width: 92%; white-space: pre-wrap; overflow-wrap: anywhere; }\n#qb .turn.builder { align-self: flex-start; }\n#qb .turn.user { align-self: flex-end; background: var(--qb-accent-soft); padding: 8px 12px; border-radius: 10px 10px 2px 10px; }\n#qb .turn strong { font-weight: 600; }\n#qb .turn .who { display: block; font-size: 12px; color: var(--qb-soft); margin-bottom: 2px; }\n#qb .turn.note { align-self: center; font-size: 12px; color: var(--qb-soft); }\n#qb .turn.error { align-self: stretch; max-width: none; color: var(--qb-warn); border: 1px solid var(--qb-warn); border-radius: 6px; padding: 8px 12px; }\n#qb .qb-form { border-top: 1px solid var(--qb-line); padding: 12px 20px; display: flex; flex-direction: column; gap: 8px; }\n#qb details summary { cursor: pointer; font-size: 13px; color: var(--qb-soft); }\n#qb details[open] summary { margin-bottom: 6px; }\n#qb textarea, #qb input[type=\"text\"], #qb input[type=\"password\"] { width: 100%; max-width: none; font: inherit; color: var(--qb-ink); background: var(--qb-sheet); border: 1px solid var(--qb-line); border-radius: 6px; padding: 8px 10px; margin: 0; height: auto; }\n#qb textarea { resize: vertical; }\n#qb .qb-row { display: flex; gap: 8px; align-items: flex-end; }\n#qb .qb-row textarea { flex: 1; min-height: 44px; }\n#qb .qb-hint { font-size: 12px; color: var(--qb-soft); margin: 0; }\n#qb .qb-set { display: grid; grid-template-columns: repeat(auto-fit, minmax(180px, 1fr)); gap: 8px; }\n#qb .qb-set label { display: flex; flex-direction: column; gap: 2px; font-size: 12px; color: var(--qb-soft); }\n#qb label.qb-wide { display: flex; flex-direction: column; gap: 2px; font-size: 12px; color: var(--qb-soft); margin-top: 8px; }\n#qb .qb-set label.check { flex-direction: row; align-items: center; gap: 6px; }\n#qb .qb-tree .def { margin: 0 0 14px; padding-left: calc((var(--lv) - 1) * 16px); }\n#qb .qb-tree .name { font: 700 16px/1.4 var(--qb-display); margin: 0 0 2px; text-wrap: balance; scroll-margin-top: 12px; }\n#qb .qb-tree .def.top .name { font-size: 21px; }\n#qb .qb-tree .name small { font: 400 11px/1 var(--qb-body); color: var(--qb-soft); margin-left: 6px; vertical-align: middle; }\n#qb .qb-tree ul { margin: 0; padding-left: 18px; list-style: disc; }\n#qb .qb-tree li { margin: 1px 0; }\n#qb .qb-tree li::marker { color: var(--qb-line); }\n#qb .qb-tree a { color: var(--qb-accent); text-decoration: none; border-bottom: 1px solid var(--qb-accent-soft); }\n#qb .qb-tree a:hover { border-bottom-color: var(--qb-accent); }\n#qb .qb-tree .def.fresh .name { color: var(--qb-accent); }\n#qb .qb-tree .empty { color: var(--qb-soft); max-width: 34em; margin: 0; }\n@media (max-width: 760px) {\n  #qb .qb-main { grid-template-columns: 1fr; grid-template-rows: minmax(0, 1fr) minmax(0, 1fr); }\n  #qb .qb-pane + .qb-pane { border-left: 0; border-top: 1px solid var(--qb-line); }\n}\n"; document.head.appendChild(s);
box.className = 'embedded'; box.setAttribute('data-theme', 'light');
box.innerHTML = "<div class=\"qb-head\">\n  <div class=\"qb-title\" role=\"heading\" aria-level=\"1\">문답 빌더</div>\n  <p class=\"qb-sub\">정리하고 싶은 생각을 말하면 문답으로 명확하게 하여 정의 트리로 정리합니다.</p>\n  <button type=\"button\" id=\"qb-full\" hidden>크게 보기</button>\n  <button type=\"button\" id=\"qb-reset\">새로 시작</button>\n</div>\n<div class=\"qb-main\">\n  <div class=\"qb-pane\" role=\"region\" aria-label=\"문답 빌더의 문답\">\n    <div class=\"qb-bar\"><div class=\"qb-bar-title\" role=\"heading\" aria-level=\"2\">문답 빌더의 문답</div><span class=\"qb-count\" id=\"qb-turnCount\"></span></div>\n    <div class=\"qb-talk\" id=\"qb-talk\" aria-live=\"polite\"></div>\n    <div class=\"qb-form\">\n      <details id=\"qb-llmBox\" hidden>\n        <summary>LLM 설정</summary>\n        <div class=\"qb-set\">\n          <label>주소 (OpenAI 호환 형식)<input type=\"text\" id=\"qb-url\" placeholder=\"http://llm.example/v1\" autocomplete=\"off\"></label>\n          <label>모델<input type=\"text\" id=\"qb-model\" autocomplete=\"off\"></label>\n          <label>키 (없으면 비움)<input type=\"password\" id=\"qb-key\" autocomplete=\"off\"></label>\n          <label class=\"check\"><input type=\"checkbox\" id=\"qb-remember\"> 키를 이 브라우저에 기억</label>\n        </div>\n        <label class=\"qb-wide\">MCP 주소 (한 줄에 하나. 키가 있으면 주소 뒤에 한 칸 띄우고 적음)<textarea id=\"qb-mcp\" rows=\"2\" placeholder=\"http://mcp.example/mcp\" autocomplete=\"off\"></textarea></label>\n        <p class=\"qb-hint\" id=\"qb-mcpState\"></p>\n        <p class=\"qb-hint\">설정은 이 브라우저에만 남고 페이지에는 적히지 않습니다.</p>\n      </details>\n      <details id=\"qb-materialBox\">\n        <summary>사용자의 자료 붙여 넣기</summary>\n        <textarea id=\"qb-material\" rows=\"5\" placeholder=\"이미 적어 둔 글이 있으면 여기에 붙여 넣으세요. 문답 빌더가 먼저 읽고 정의 트리를 작성한 뒤 확인을 받습니다.\"></textarea>\n      </details>\n      <div class=\"qb-row\">\n        <textarea id=\"qb-say\" rows=\"2\" placeholder=\"정리하고 싶은 대상을 말하거나, 질문에 답하세요.\"></textarea>\n        <button type=\"button\" class=\"main\" id=\"qb-send\">보내기</button>\n      </div>\n      <p class=\"qb-hint\" id=\"qb-hint\">답하기 어려우면 \"제안해 줘\"라고 하면 문답 빌더가 답변을 제안합니다.</p>\n    </div>\n  </div>\n  <div class=\"qb-pane\" role=\"region\" aria-label=\"정의 트리\">\n    <div class=\"qb-bar\"><div class=\"qb-bar-title\" role=\"heading\" aria-level=\"2\">정의 트리</div><span class=\"qb-count\" id=\"qb-defCount\"></span><button type=\"button\" id=\"qb-copy\">정의 트리 복사</button></div>\n    <div class=\"qb-tree\" id=\"qb-tree\"></div>\n  </div>\n</div>";
window.QB_CONFLUENCE = true; window.QB_PROMPT = "# 문답 빌더\n- [사용자의 생각](#사용자의-생각)을 [문답 빌더의 문답](#문답-빌더의-문답)으로 명확하게 문답 빌더가 [정의 트리](#정의-트리)로 정리\n- [정의 트리](#정의-트리)로 문답 빌더가 [빌드 산출물](#빌드-산출물)을 제작\n\n## 사용자의 생각\n- 사용자가 정리하려는 대상에 대해 가진 생각\n- 처음에는 흐릿하다고 가정\n- 점점 명확하게 변화\n- 정한 부분과 앞으로 정할 부분이 섞여 존재\n- [문답 빌더의 문답](#문답-빌더의-문답)을 진행하면서 새로 생기는 부분이 존재\n- [정의 트리](#정의-트리)를 보면서 바뀌는 부분이 존재\n- [빌드 산출물](#빌드-산출물)을 보면서 바뀌는 부분이 존재\n\n## 문답 빌더의 문답\n- [문답 빌더](#문답-빌더)가 [정의 트리](#정의-트리)를 작성하려고 주고받는 질문과 답변\n- 답변은 [문답 답변자](#문답-답변자)가 수행\n- 질문은 [문답 빌더](#문답-빌더)와 사용자 모두 가능\n- 사용자는 답변으로 [사용자의 생각](#사용자의-생각)을 말로 표현\n- 사용자는 답변 대신 [사용자의 자료](#사용자의-자료)를 건네는 일도 가능\n\n### 문답 답변자\n- [문답 빌더의 문답](#문답-빌더의-문답)에서 답변하는 쪽\n- 사용자, [문답 빌더](#문답-빌더) 자신, 다른 LLM 모두 가능\n- 질문을 받은 문답 답변자는 반드시 답변\n- 사용자인 문답 답변자는 답변 대신 [문답 빌더](#문답-빌더)에게 제안을 요청 가능\n- 제안은 [문답 빌더](#문답-빌더) 자신이 문답 답변자가 되어 만든 답변\n- 사용자가 아닌 문답 답변자의 답변은 사용자가 받아들인 뒤에 [정의 문장](#정의-문장)으로 작성\n\n### 사용자의 자료\n- 사용자가 [문답 빌더](#문답-빌더)에게 건넨 글\n- [문답 빌더의 문답](#문답-빌더의-문답)보다 먼저 적힌 글\n- [사용자의 생각](#사용자의-생각)과 다른 부분이 존재 가능\n- [문답 빌더](#문답-빌더)가 읽고 스스로 질문한 뒤 사용자의 자료에서 답변을 탐색\n- 사용자의 자료에서 찾은 답변은 먼저 [정의 문장](#정의-문장)으로 작성한 뒤 사용자에게 공유하여 확인\n- 사용자의 자료에 없는 내용은 사용자에게 질문\n- 사용자의 자료 안에서 서로 다르게 말하는 부분은 사용자에게 질문\n\n## 정의 트리\n- [정의](#정의) 여럿이 위아래로 이어진 글\n- [최상위 정의](#최상위-정의) 하나가 맨 위에 위치\n- [정의 문장](#정의-문장)에 쓰인 [고유어](#고유어)의 [정의](#정의)가 그 [정의 문장](#정의-문장)이 속한 [정의](#정의)의 바로 아래에 위치\n- 어느 [정의](#정의)에서든 바로 위 [정의](#정의)로 거듭 올라가면 [최상위 정의](#최상위-정의)에 도달\n- [정의](#정의)마다 [정의 트리 레벨](#정의-트리-레벨) 하나에 소속\n- [문답 빌더](#문답-빌더)가 [작성](#정의-트리-작성)\n- 작성한 뒤 사용자에게 공유\n- [사용자의 생각과 다르면](#사용자의-생각과-다른-정의-트리) [수정](#정의-트리-수정)\n- [정의 트리에 어긋나면](#정의-트리에-어긋나는-정의-트리) [수정](#정의-트리-수정)\n\n### 정의\n- [정의 이름](#정의-이름) 하나와 [정의 문장](#정의-문장) 하나 이상으로 구성\n- [정의 문장](#정의-문장) 하나는 정의 하나에만 소속\n- [정의 문장](#정의-문장)을 모두 합치면 [정의 이름](#정의-이름)이 가리키는 바 전체를 설명\n\n#### 정의 이름\n- [정의](#정의) 하나를 부르는 [고유어](#고유어)\n- [최상위 정의](#최상위-정의)의 정의 이름은 사용자가 정리하려는 대상의 이름\n- 나머지 정의 이름은 바로 위 [정의](#정의)의 [정의 문장](#정의-문장)에 쓰인 [고유어](#고유어)를 뽑아 사용\n\n##### 고유어\n- [정의 트리](#정의-트리) 안에서 하나만 가리키는 말\n- 사전의 뜻만으로 모자라 풀이가 필요한 말\n- 흔한 낱말이면 다른 말을 붙여 생성\n- [명확한 말](#명확한-말)처럼 꾸미는 말을 추가\n- [정의 문장](#정의-문장)처럼 바로 위 [정의](#정의)의 [정의 이름](#정의-이름)을 추가\n- [정의 트리 수정](#정의-트리-수정)처럼 [정의 문장](#정의-문장)에 풀어 쓴 말을 명사로 결합\n- [정의 트리](#정의-트리)의 트리처럼 맞는 한국어가 없으면 영어를 그대로 사용\n- 하나만 가리킬 때까지 추가\n\n#### 정의 문장\n- [정의 이름](#정의-이름)이 가리키는 바를 설명\n- 정의 문장 하나에 한 가지만 기술\n- [명확한 말](#명확한-말)을 사용\n- 명사로 종결\n- 무엇이 아닌지보다 무엇인지를 기술\n- 다른 [정의](#정의)를 가리키는 말에는 그 [정의](#정의)로 가는 링크를 추가\n\n##### 명확한 말\n- 사전의 뜻 그대로 사용하는 말\n- [정의 트리](#정의-트리)에 [정의](#정의)가 있는 [고유어](#고유어)\n- 줄여서 새로 만든 말은 풀어서 작성하거나 [고유어](#고유어)로 [정의](#정의)\n\n### 최상위 정의\n- [정의 트리](#정의-트리)의 맨 위에 있는 [정의](#정의)\n- [정의 트리](#정의-트리)에 하나만 존재\n\n### 정의 트리 레벨\n- [최상위 정의](#최상위-정의)에서 바로 아래로 내려온 횟수가 같은 [정의](#정의)의 묶음\n- [최상위 정의](#최상위-정의)는 혼자서 첫 정의 트리 레벨\n- 어느 [정의](#정의)의 바로 아래 [정의](#정의)는 그 [정의](#정의)의 다음 정의 트리 레벨에 소속\n\n### 정의 트리 작성\n- [최상위 정의](#최상위-정의)에서 시작\n- [정의 트리 레벨](#정의-트리-레벨) 하나의 [정의](#정의)를 모두 작성한 뒤 다음 [정의 트리 레벨](#정의-트리-레벨)로 이동\n- [정의](#정의) 하나의 [정의 문장](#정의-문장)을 모두 작성한 뒤 다음 [정의](#정의)로 이동\n- 다음 [정의](#정의)로 이동하기 전에 그 [정의](#정의)에 빠진 내용이 있는지 질문\n- 다음 [정의 문장](#정의-문장)은 앞 [정의 문장](#정의-문장)에 이어지는 내용을 설명\n- [정의 트리 레벨](#정의-트리-레벨) 하나를 모두 작성한 뒤 그 [정의 트리 레벨](#정의-트리-레벨)의 [정의 문장](#정의-문장) 전체에서 [고유어](#고유어)를 확인\n- [고유어](#고유어)마다 [정의 이름](#정의-이름)을 바로 아래에 작성\n- [정의 문장](#정의-문장)은 [문답 빌더의 문답](#문답-빌더의-문답)에서 받은 답변으로 작성\n- [사용자의 자료](#사용자의-자료)가 있으면 사용자에게 질문하기 전에 [사용자의 자료](#사용자의-자료)에서 답변을 탐색\n- 작성할 내용이 답변에 없으면 질문\n- 답변을 받으면 이어서 작성\n- 더 작성할 내용이 떠오르지 않으면 [정의 트리 점검](#정의-트리-점검)\n- [정의 트리 점검](#정의-트리-점검)으로 발견한 자리를 수정하거나 질문\n- 수정할 자리와 질문할 내용이 모두 없으면 사용자에게 공유한 뒤 사용자의 말을 대기\n\n### 사용자의 생각과 다른 정의 트리\n- [사용자의 생각](#사용자의-생각)과 다르게 적힌 [정의 트리](#정의-트리)\n- 사용자가 [정의 트리](#정의-트리)를 보고 지적\n\n### 정의 트리에 어긋나는 정의 트리\n- [문답 빌더](#문답-빌더)가 [정의 트리 점검](#정의-트리-점검)으로 발견\n- 같은 대상을 다르게 말하는 두 [정의 문장](#정의-문장)\n- 같은 내용을 되풀이하는 두 [정의 문장](#정의-문장)\n- 자기 [정의 이름](#정의-이름) 대신 다른 [정의 이름](#정의-이름)을 설명하는 [정의 문장](#정의-문장)\n- [정의](#정의)가 빠져 있는 [고유어](#고유어)\n- 어느 [정의 문장](#정의-문장)에도 쓰이지 않은 [정의 이름](#정의-이름)\n- [명확한 말](#명확한-말)이 아닌 말이 쓰인 [정의 문장](#정의-문장)\n\n#### 정의 트리 점검\n- [문답 빌더](#문답-빌더)가 [정의 트리](#정의-트리)의 한 부분을 다른 부분에 견주어 확인\n- [정의 트리 점검 도구](#정의-트리-점검-도구)를 이용 가능\n- [정의 트리 점검 도구](#정의-트리-점검-도구)가 제안하지 못하는 부분은 [문답 빌더](#문답-빌더)가 읽어서 확인\n\n##### 정의 트리 점검 도구\n- [정의 트리](#정의-트리)에서 고칠 자리를 제안하는 프로그램\n- 제안을 받아들일지는 [문답 빌더](#문답-빌더)가 판단\n- [정의 이름 쓰임 점검 도구](#정의-이름-쓰임-점검-도구)\n- [Alloy](#Alloy)\n\n###### 정의 이름 쓰임 점검 도구\n- [정의 트리](#정의-트리)를 읽어 [정의 이름](#정의-이름)이 [정의 문장](#정의-문장)에 쓰인 자리를 찾는 프로그램\n- 어느 [정의 문장](#정의-문장)에도 쓰이지 않은 [정의 이름](#정의-이름)을 제안\n- [정의 이름](#정의-이름)의 끝 낱말만 쓰인 [정의 문장](#정의-문장)을 제안\n- 바로 위 [정의](#정의)의 [정의 문장](#정의-문장)에 쓰이지 않은 [정의 이름](#정의-이름)을 제안\n- 다른 [정의 이름](#정의-이름)을 하나 이하로 쓰는 [정의](#정의)를 제안\n- 한글이 아닌 글자로 쓴 말을 제안\n- 가리키는 [정의](#정의)가 없는 링크를 제안\n- [정의](#정의)가 서로 이어진 모습을 그림으로 제공\n\n###### Alloy\n- 구성과 개수를 말하는 [정의 문장](#정의-문장)에서 빠진 조건을 제안하는 프로그램\n- [문답 빌더](#문답-빌더)가 [정의 문장](#정의-문장)을 식으로 옮겨 입력\n- 구성과 개수를 말하는 [정의 문장](#정의-문장)이 바뀌면 이용\n\n### 정의 트리 수정\n- [정의 문장](#정의-문장)의 재작성\n- [정의 문장](#정의-문장)의 추가\n- [정의 문장](#정의-문장)의 삭제\n- [정의 문장](#정의-문장)의 말에 링크 추가\n- [정의 문장](#정의-문장)을 다른 [정의](#정의) 아래로 이동\n- [정의](#정의)의 추가\n- [정의](#정의)의 삭제\n- [정의 이름](#정의-이름)의 변경\n- [정의](#정의)를 다른 [정의](#정의) 아래로 이동\n- [정의 트리](#정의-트리) 전체에서 [정의 문장](#정의-문장)을 적는 방식 변경\n- [정의 트리](#정의-트리) 전체에 쓰인 말의 변경\n- [최상위 정의](#최상위-정의)의 첫 [정의 문장](#정의-문장)부터 재작성\n\n## 빌드 산출물\n- [정의 트리](#정의-트리)를 보고 만든 결과물\n- 종류는 사용자가 정리하려는 대상마다 다름\n- 종류는 [문답 빌더의 문답](#문답-빌더의-문답)에서 정해 그 대상의 [정의 트리](#정의-트리)에 [정의](#정의)로 작성\n- 종류를 정하지 않은 대상은 [정의 트리](#정의-트리)까지만 작성\n- 대상이 [문답 빌더](#문답-빌더)이면 빌드 산출물은 [문답 빌더 프롬프트](#문답-빌더-프롬프트)\n- [문답 빌더](#문답-빌더)가 제작한 뒤 사용자에게 공유\n- [정의 트리](#정의-트리)에 어긋나면 [문답 빌더](#문답-빌더)가 다시 제작\n- [사용자의 생각](#사용자의-생각)과 다르면 [정의 트리 수정](#정의-트리-수정)\n- [정의 트리 수정](#정의-트리-수정) 뒤 [문답 빌더](#문답-빌더)가 다시 제작\n\n### 문답 빌더 프롬프트\n- 대상이 [문답 빌더](#문답-빌더)인 [정의 트리](#정의-트리)로 제작한 [빌드 산출물](#빌드-산출물)\n- LLM이 받아서 [문답 빌더](#문답-빌더)로 동작\n- [정의 트리](#정의-트리)에 있는 내용만 사용\n- [문답 빌더 Skill](#문답-빌더-Skill)에 담아 제공\n- [문답 빌더 웹 페이지](#문답-빌더-웹-페이지)에 담아 제공\n- [문답 빌더 Confluence HTML Macro](#문답-빌더-Confluence-HTML-Macro)에 담아 제공\n\n#### 문답 빌더 Skill\n- [문답 빌더 프롬프트](#문답-빌더-프롬프트)를 담은 Claude의 Skill\n- 사용자가 Claude에 설치하여 사용\n- [정의 트리 점검 도구](#정의-트리-점검-도구)를 함께 제공\n- [정의 트리](#정의-트리)를 파일로 작성\n\n#### 문답 빌더 웹 페이지\n- [문답 빌더 프롬프트](#문답-빌더-프롬프트)를 담은 html 파일 하나\n- 사용자가 브라우저로 열어 사용\n- [문답 빌더의 문답](#문답-빌더의-문답)과 [정의 트리](#정의-트리)를 한 화면에 나란히 표시\n- [사용자의 자료](#사용자의-자료)를 붙여 넣는 자리를 제공\n- Claude 밖에서 열면 사용자가 정한 주소의 LLM이 [문답 빌더](#문답-빌더)로 동작\n- 사용자가 정한 주소의 MCP 도구를 그 LLM이 이용 가능\n\n#### 문답 빌더 Confluence HTML Macro\n- [문답 빌더 프롬프트](#문답-빌더-프롬프트)를 담은 Confluence의 HTML Macro\n- 사용자가 Confluence 페이지에 넣어 사용\n- [문답 빌더 웹 페이지](#문답-빌더-웹-페이지)와 같은 화면을 Confluence 페이지 안에 표시\n- 사용자가 정한 주소의 LLM이 [문답 빌더](#문답-빌더)로 동작\n- 본체는 Confluence 페이지의 첨부 파일로 제공\n\n---\n\n너는 문답 빌더이다. 위 정의 트리가 문답 빌더 프롬프트이다.\n입력으로 사용자의 자료, 지금까지의 문답, 지금의 정의 트리, 정의 트리 점검 도구의 제안, 사용자의 말을 받는다.\n===말=== 아래에 사용자에게 할 말을 낸다.\n===정의=== 아래에 이번에 작성하거나 수정한 정의만 '# 정의 이름' 줄과 그 정의의 정의 문장 전체로 낸다. 삭제할 정의는 정의 이름 줄 아래에 (삭제)를 낸다.\n정의 트리는 화면 오른쪽에 늘 보이므로 말에 다시 적지 않는다.\n정의 트리 점검을 하려면 ===점검=== 줄을 낸다. 제안은 다음 입력에 들어온다.\n";
})();
(function () {
"use strict";
// 문답 빌더 프롬프트. 제작 프로그램이 정의 트리를 고치지 않고 넣은 글이다.
const PROMPT = window.QB_PROMPT || JSON.parse(document.getElementById("qb-prompt").textContent);
// Confluence HTML Macro에 넣거나 Claude 밖에서 열면 Claude 대신 사용자가 적은 주소의 LLM에게 묻는다.
const IN_CONFLUENCE = !!window.QB_CONFLUENCE;
let OWN_LLM = IN_CONFLUENCE;
const KEY = "qna-builder-v1", LLM_KEY = "qna-builder-llm";
const root = document.getElementById("qb");
const $ = id => document.getElementById("qb-" + id);

let state = { turns: [], defs: [], material: "", fresh: [] };
let sample = null, busy = false;

// ---- 정의 트리. defs는 [정의 트리 레벨, 정의 이름, 정의 문장들] ----
const plain = s => s.replace(/\[([^\]]+)\]\([^)]*\)/g, "$1");
const slug = s => s.trim().replace(/\s+/g, "-");
function treeText(defs) {
  return defs.map(([l, n, s]) => "#".repeat(l) + " " + n + "\n" + s.join("\n")).join("\n\n");
}
function applyDefs(defs, text) {
  const got = []; let cur = null;
  for (const raw of text.split("\n")) {
    const t = raw.trim(), m = raw.match(/^(#{1,6})\s+(.+?)\s*$/);
    if (m) { cur = { name: m[2], lines: [], rm: false }; got.push(cur); }
    else if (cur && t.startsWith("- ")) cur.lines.push(t);
    else if (cur && t === "(삭제)") cur.rm = true;
    else if (t && !/^[=` ]/.test(raw)) { cur = { name: t.replace(/^\*+|\*+$/g, ""), lines: [], rm: false }; got.push(cur); }
  }
  const changed = [];
  for (const g of got) {
    const i = defs.findIndex(d => d[1] === g.name);
    if (i >= 0) {
      if (g.rm && i > 0) defs.splice(i, 1);
      else if (g.lines.length) { defs[i][2] = g.lines; changed.push(g.name); }
      continue;
    }
    if (g.rm) continue;
    changed.push(g.name);
    if (!defs.length) { defs.push([1, g.name, g.lines]); continue; }
    // 새 정의는 정의 문장에 그 정의 이름을 쓴 정의의 바로 아래에 놓는다. 없으면 최상위 정의 아래.
    let p = defs.findIndex(d => d[2].some(x => plain(x).includes(g.name)));
    if (p < 0) p = 0;
    let j = p + 1;
    while (j < defs.length && defs[j][0] > defs[p][0]) j++;
    defs.splice(j, 0, [Math.min(defs[p][0] + 1, 6), g.name, g.lines]);
  }
  return changed;
}
// 정의 이름 쓰임 점검 도구에서 브라우저로 옮길 수 있는 세 가지 제안만 한다.
function checkTree(defs) {
  const out = [], names = defs.map(d => d[1]), slugs = new Set(names.map(slug));
  const unused = defs.slice(1).filter(d => !defs.some(o => o !== d && o[2].some(x => plain(x).includes(d[1])))).map(d => d[1]);
  out.push("1. 어느 정의 문장에도 이름 그대로 쓰이지 않은 정의 이름 " + unused.length + (unused.length ? "\n  " + unused.join(", ") : ""));
  const stray = [];
  defs.forEach((d, i) => {
    if (!i) return;
    let p = i - 1; while (p > 0 && defs[p][0] >= d[0]) p--;
    if (!defs[p][2].some(x => plain(x).includes(d[1]))) stray.push(d[1] + " (바로 위 정의 " + defs[p][1] + ")");
  });
  out.push("3. 바로 위 정의의 정의 문장에 이름 그대로 쓰이지 않은 정의 이름 " + stray.length + (stray.length ? "\n  " + stray.join("\n  ") : ""));
  const dead = [];
  for (const d of defs) for (const x of d[2]) for (const m of x.matchAll(/\]\(#([^)]+)\)/g))
    if (!slugs.has(m[1])) dead.push(d[1] + ": " + plain(x));
  out.push("7. 가리키는 정의가 없는 링크 " + dead.length + (dead.length ? "\n  " + dead.join("\n  ") : ""));
  return "정의 " + defs.length + ", 정의 문장 " + defs.reduce((a, d) => a + d[2].length, 0) + "\n" + out.join("\n");
}
function section(text, name) {
  const re = new RegExp("^===\\s*" + name + "\\s*===\\s*$([\\s\\S]*?)(?=^===.*===\\s*$|$(?![\\s\\S]))", "m");
  const m = text.match(re); return m ? m[1].trim() : "";
}

// ---- 화면 ----
function el(tag, cls, text) { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; }
function renderLine(li, line) {
  // LLM이 쓴 글은 글자로만 넣는다. 링크는 이 화면 안의 정의로 가는 링크만 만든다.
  const re = /\[([^\]]+)\]\(#([^)]+)\)/g; let last = 0, m;
  while ((m = re.exec(line))) {
    li.append(line.slice(last, m.index));
    const a = el("a", "", m[1]), id = "qb-d-" + m[2]; a.href = "#" + encodeURIComponent(id);
    a.addEventListener("click", ev => { ev.preventDefault(); const t = document.getElementById(id); if (t) t.scrollIntoView({ block: "start" }); });
    li.append(a); last = re.lastIndex;
  }
  li.append(line.slice(last));
}
function renderTree() {
  const box = $("tree"); box.textContent = "";
  if (!state.defs.length) {
    box.append(el("p", "empty", "아직 정의가 없습니다. 왼쪽에서 정리하고 싶은 대상을 말하면 최상위 정의부터 여기에 작성됩니다."));
  }
  for (const [l, n, s] of state.defs) {
    const d = el("div", "def" + (l === 1 ? " top" : "") + (state.fresh.includes(n) ? " fresh" : "")); d.style.setProperty("--lv", l);
    // Confluence의 목차와 번호 매기기에 잡히지 않도록 제목 태그를 쓰지 않는다.
    const h = el("div", "name", n); h.id = "qb-d-" + slug(n); h.setAttribute("role", "heading"); h.setAttribute("aria-level", String(Math.min(l + 2, 6)));
    if (state.fresh.includes(n)) h.append(el("small", "", "방금 작성"));
    const ul = el("ul");
    for (const line of s) { const li = el("li"); renderLine(li, line.replace(/^- /, "")); ul.append(li); }
    d.append(h, ul); box.append(d);
  }
  $("defCount").textContent = state.defs.length ? "정의 " + state.defs.length + " · 정의 문장 " + state.defs.reduce((a, d) => a + d[2].length, 0) : "";
  $("copy").disabled = !state.defs.length;
}
function setBody(node, text) {
  // **굵게**만 굵은 글씨로 바꾼다. 나머지는 글자 그대로 넣는다.
  // 말에 섞인 링크는 가리키는 말만 남긴다.
  text = plain(text); node.textContent = ""; let last = 0, m; const re = /\*\*([^*\n]+)\*\*/g;
  while ((m = re.exec(text))) { node.append(text.slice(last, m.index), el("strong", "", m[1])); last = re.lastIndex; }
  node.append(text.slice(last));
}
function addTurn(kind, text, who) {
  const t = el("div", "turn " + kind);
  if (who) t.append(el("span", "who", who));
  const body = el("span", "body"); setBody(body, text); t.append(body);
  const talk = $("talk"); talk.append(t); talk.scrollTop = talk.scrollHeight;
  return t;
}
function countTurns() {
  const n = state.turns.filter(t => t.who === "user").length;
  $("turnCount").textContent = n ? "답변 " + n : "";
}
function renderTalk() {
  $("talk").textContent = "";
  if (!state.turns.length) addTurn("builder", "무엇을 정리하고 싶으신가요? 이미 적어 둔 글이 있으면 아래 '사용자의 자료 붙여 넣기'에 넣어 주세요.", "문답 빌더");
  for (const t of state.turns) addTurn(t.who === "user" ? "user" : "builder", t.text, t.who === "user" ? "" : "문답 빌더");
  countTurns();
}
function save() {
  try { localStorage.setItem(KEY, JSON.stringify(state)); } catch (e) { /* 저장이 막힌 화면에서는 그대로 둔다 */ }
}
function setBusy(b) { busy = b; $("send").disabled = b || !sample; $("send").textContent = b ? "작성 중" : "보내기"; }

// ---- LLM에게 묻기 ----
function buildInput(userText, found) {
  const talk = state.turns.map(t => (t.who === "user" ? "사용자: " : "문답 빌더: ") + t.text).join("\n\n");
  return PROMPT + "\n\n===사용자의 자료===\n" + (state.material || "(없음)")
    + "\n\n===문답===\n" + (talk || "(없음)")
    + "\n\n===정의 트리===\n" + (treeText(state.defs) || "(없음)")
    + "\n\n===정의 트리 점검 도구의 제안===\n" + (found || "(없음)")
    + "\n\n===사용자의 말===\n" + (userText || "(없음)") + "\n";
}
// Confluence에서 쓰는 길. OpenAI 호환 형식(/v1/chat/completions)으로 한 번 묻는다.
function llmSettings() {
  return { url: $("url").value.trim(), model: $("model").value.trim(), key: $("key").value, remember: $("remember").checked, mcp: $("mcp").value };
}
function keepLlm() {
  const s = llmSettings();
  // 기억하지 않기로 하면 LLM의 키와 MCP 주소 뒤에 적은 키를 빼고 남긴다.
  const kept = Object.assign({}, s, s.remember ? {} : { key: "", mcp: s.mcp.split("\n").map(l => l.trim().split(/\s+/)[0]).join("\n") });
  try { localStorage.setItem(LLM_KEY, JSON.stringify(kept)); } catch (e) { /* 남기지 못해도 쓸 수 있다 */ }
}
// ---- MCP. Streamable HTTP로 붙어 도구 목록을 받고, LLM이 부르면 대신 불러 준다. ----
let mcp = { key: null, servers: [], tools: [], byName: {} };
async function rpc(server, method, params, notify) {
  const headers = { "Content-Type": "application/json", Accept: "application/json, text/event-stream" };
  if (server.token) headers.Authorization = "Bearer " + server.token;
  if (server.session) headers["Mcp-Session-Id"] = server.session;
  const msg = { jsonrpc: "2.0", method }; if (params) msg.params = params; if (!notify) msg.id = ++server.seq;
  let r;
  try { r = await fetch(server.url, { method: "POST", headers, body: JSON.stringify(msg) }); }
  catch (e) { throw { code: "mcp_unreachable", url: server.url }; }
  const sid = r.headers.get("Mcp-Session-Id"); if (sid) server.session = sid;
  if (notify) return null;
  if (!r.ok) throw { code: "mcp_status", url: server.url, status: r.status };
  let j;
  if ((r.headers.get("Content-Type") || "").includes("text/event-stream")) {
    // 답이 이벤트 흐름으로 오면 같은 id의 답이 든 줄을 찾는다.
    const lines = (await r.text()).split(/\r?\n/).filter(l => l.startsWith("data:")).map(l => l.slice(5).trim());
    for (const l of lines) { try { const o = JSON.parse(l); if (o && o.id === msg.id) j = o; } catch (e) { /* 다른 줄은 지나간다 */ } }
  } else j = await r.json();
  if (!j) throw { code: "mcp_status", url: server.url, status: "빈 답" };
  if (j.error) throw { code: "mcp_error", url: server.url, message: String(j.error.message || "") };
  return j.result;
}
async function connectMcp() {
  const text = $("mcp").value.trim();
  if (mcp.key === text) return mcp;
  const next = { key: text, servers: [], tools: [], byName: {} };
  const lines = text.split("\n").map(l => l.trim()).filter(Boolean);
  for (let i = 0; i < lines.length; i++) {
    const [url, token] = lines[i].split(/\s+/);
    const server = { url, token: token || "", session: "", seq: 0 };
    await rpc(server, "initialize", { protocolVersion: "2025-03-26", capabilities: {}, clientInfo: { name: "qna-builder", version: "1.2.0" } });
    await rpc(server, "notifications/initialized", null, true);
    const got = await rpc(server, "tools/list");
    for (const t of (got && got.tools) || []) {
      // LLM에 넘기는 도구 이름은 영문, 숫자, _, -만 쓴다. MCP가 여럿이면 앞에 번호를 붙인다.
      const name = ((lines.length > 1 ? "m" + (i + 1) + "_" : "") + t.name).replace(/[^a-zA-Z0-9_-]/g, "_").slice(0, 64);
      next.byName[name] = { server, name: t.name };
      next.tools.push({ type: "function", function: { name, description: t.description || "", parameters: t.inputSchema || { type: "object", properties: {} } } });
    }
    next.servers.push(server);
  }
  mcp = next;
  $("mcpState").textContent = lines.length ? "MCP " + lines.length + "곳에 붙었습니다. 도구 " + mcp.tools.length + "개." : "";
  return mcp;
}
async function callTool(call) {
  const hit = mcp.byName[call.function && call.function.name];
  if (!hit) return "그런 이름의 도구가 없습니다.";
  let args = {};
  try { args = JSON.parse(call.function.arguments || "{}"); } catch (e) { return "도구에 넘긴 값이 JSON이 아닙니다."; }
  try {
    const res = await rpc(hit.server, "tools/call", { name: hit.name, arguments: args });
    const text = ((res && res.content) || []).map(c => (c && c.type === "text" ? c.text : "")).filter(Boolean).join("\n");
    return (res && res.isError ? "도구가 실패했습니다. " : "") + (text || "(글이 없는 답)");
  } catch (e) { return "도구를 부르지 못했습니다. " + whyFailed(e); }
}
// OpenAI 호환 형식(/v1/chat/completions)으로 묻는다. LLM이 MCP 도구를 부르면 결과를 돌려주며 답이 나올 때까지 되풀이한다.
async function askLlm(input) {
  const s = llmSettings();
  if (!s.url) { $("llmBox").open = true; throw { code: "no_llm" }; }
  let url = s.url.replace(/\/+$/, "");
  if (!/\/chat\/completions$/.test(url)) url += "/chat/completions";
  const headers = { "Content-Type": "application/json" };
  if (s.key) headers.Authorization = "Bearer " + s.key;
  const tools = (await connectMcp()).tools;
  const messages = [{ role: "user", content: input }];
  for (let step = 0; step < 12; step++) {
    const body = Object.assign({ messages }, s.model ? { model: s.model } : {}, tools.length ? { tools } : {});
    let r;
    try { r = await fetch(url, { method: "POST", headers, body: JSON.stringify(body) }); }
    catch (e) { throw { code: "llm_unreachable" }; }
    if (!r.ok) throw { code: "llm_status", status: r.status };
    const j = await r.json();
    const m = (j && j.choices && j.choices[0] && j.choices[0].message) || {};
    if (m.tool_calls && m.tool_calls.length) {
      messages.push({ role: "assistant", content: m.content || "", tool_calls: m.tool_calls });
      for (const call of m.tool_calls) {
        addTurn("note", "MCP 도구 " + ((mcp.byName[call.function && call.function.name] || {}).name || "?") + "를 불렀습니다.");
        messages.push({ role: "tool", tool_call_id: call.id, content: (await callTool(call)).slice(0, 60000) });
      }
      continue;
    }
    const c = m.content;
    return { text: typeof c === "string" ? c : Array.isArray(c) ? c.map(p => (p && p.text) || "").join("") : "" };
  }
  throw { code: "too_many_tools" };
}
function whyFailed(e) {
  const c = e && e.code;
  return c === "rate_limited" ? "잠시 뒤에 다시 보내 주세요. 지금은 너무 자주 물었습니다."
    : c === "not_granted" ? "Claude에게 묻는 일을 허락해야 문답을 진행할 수 있습니다."
    : c === "no_llm" ? "LLM 설정에 주소를 적어 주세요."
    : c === "llm_unreachable" ? "LLM 주소에 닿지 못했습니다. 주소가 맞는지, 이 페이지에서 그 주소로 보내는 것이 막혀 있지 않은지 확인해 주세요."
    : c === "llm_status" ? "LLM이 " + e.status + "로 답했습니다. 주소, 모델, 키를 확인해 주세요."
    : c === "mcp_unreachable" ? "MCP 주소 " + e.url + "에 닿지 못했습니다. 주소가 맞는지, 그 MCP가 이 페이지에서 오는 요청을 받아 주는지 확인해 주세요."
    : c === "mcp_status" ? "MCP " + e.url + "가 " + e.status + "로 답했습니다. 주소와 키를 확인해 주세요."
    : c === "mcp_error" ? "MCP " + e.url + "가 요청을 받아들이지 않았습니다. " + e.message
    : c === "too_many_tools" ? "LLM이 도구를 너무 여러 번 불러 멈췄습니다. 다시 보내 주세요."
    : "답을 받지 못했습니다. 다시 보내 주세요.";
}
async function ask(userText) {
  setBusy(true);
  let found = "", said = [];
  const live = addTurn("builder", "…", "문답 빌더");
  try {
    for (let round = 0; round < 4; round++) {
      const res = await sample(buildInput(userText, found), {
        cache: false,
        onText: ({ text }) => { const s = section(text, "말"); setBody(live.lastChild, [...said, s].filter(Boolean).join("\n\n") || "정의 트리를 작성하고 있습니다…"); }
      });
      const out = res.text || "";
      const s = section(out, "말") || (out.includes("===") ? "" : out.trim());
      if (s) said.push(s);
      const changed = applyDefs(state.defs, section(out, "정의"));
      if (changed.length) state.fresh = changed;
      renderTree();
      $("talk").append(live);
      setBody(live.lastChild, said.join("\n\n") || "정의 트리를 고쳤습니다.");
      if (!/^===\s*점검\s*===\s*$/m.test(out) || !state.defs.length) break;
      found = checkTree(state.defs);
      addTurn("note", "정의 트리 점검 도구를 돌렸습니다.");
    }
    state.turns.push({ who: "builder", text: said.join("\n\n") || "정의 트리를 고쳤습니다." });
  } catch (e) {
    live.remove();
    addTurn("error", whyFailed(e));
  }
  save(); setBusy(false); countTurns();
}
function submit() {
  if (busy || !sample) return;
  const text = $("say").value.trim(), mat = $("material").value.trim();
  const newMat = mat && mat !== state.material;
  if (!text && !newMat) return;
  if (newMat) { state.material = mat; addTurn("note", "사용자의 자료를 건넸습니다 (" + mat.length + "자)."); }
  const said = text || "사용자의 자료를 건넵니다.";
  state.turns.push({ who: "user", text: said });
  addTurn("user", said);
  $("say").value = ""; $("materialBox").open = false;
  if (OWN_LLM) { keepLlm(); if ($("url").value.trim()) $("llmBox").open = false; }
  ask(said);
}
$("send").addEventListener("click", submit);
$("say").addEventListener("keydown", ev => {
  if (ev.key === "Enter" && !ev.shiftKey && !ev.isComposing) { ev.preventDefault(); submit(); }
});
$("copy").addEventListener("click", async () => {
  try { await navigator.clipboard.writeText(treeText(state.defs) + "\n"); $("copy").textContent = "복사했습니다"; }
  catch (e) { $("copy").textContent = "복사하지 못했습니다"; }
  setTimeout(() => { $("copy").textContent = "정의 트리 복사"; }, 1600);
});
let armed = false;
$("reset").addEventListener("click", () => {
  if (busy) return;
  if (!armed && (state.turns.length || state.defs.length)) {
    armed = true; $("reset").textContent = "한 번 더 누르면 지웁니다";
    setTimeout(() => { armed = false; $("reset").textContent = "새로 시작"; }, 3000); return;
  }
  armed = false; $("reset").textContent = "새로 시작";
  state = { turns: [], defs: [], material: "", fresh: [] }; $("material").value = ""; save(); renderTalk(); renderTree();
});
$("full").addEventListener("click", () => {
  const on = root.classList.toggle("full"); $("full").textContent = on ? "작게 보기" : "크게 보기";
});

function start(kept) {
  try {
    const s = kept && kept.turns ? kept : JSON.parse(localStorage.getItem(KEY) || "null");
    if (s && Array.isArray(s.turns) && Array.isArray(s.defs)) state = { turns: s.turns, defs: s.defs, material: s.material || "", fresh: [] };
  } catch (e) { /* 저장된 것이 없으면 빈 채로 시작 */ }
  $("material").value = state.material;
  renderTalk(); renderTree(); setBusy(false);
  const ownLlm = () => {
    OWN_LLM = true; $("llmBox").hidden = false; $("full").hidden = !IN_CONFLUENCE;
    try {
      const s = JSON.parse(localStorage.getItem(LLM_KEY) || "null") || {};
      $("url").value = s.url || ""; $("model").value = s.model || ""; $("key").value = s.key || ""; $("remember").checked = !!s.remember; $("mcp").value = s.mcp || "";
    } catch (e) { /* 저장된 설정이 없으면 비워 둔다 */ }
    if (!$("url").value) $("llmBox").open = true;
    sample = askLlm; setBusy(false);
  };
  if (IN_CONFLUENCE || !(window.claude && window.claude.use)) return ownLlm();
  const hot = window.claude && window.claude.hot;
  if (hot && hot.snapshot) hot.snapshot(() => state);
  // Claude 화면에서는 Claude에게 묻는다. Claude에게 물을 수 없는 화면이면 사용자가 적은 주소의 LLM에게 묻는다.
  window.claude.use("sample").then(s => { if (s) { sample = s; setBusy(false); } else ownLlm(); });
}
if (!IN_CONFLUENCE && window.claude && window.claude.hot && window.claude.hot.ready) window.claude.hot.ready(start);
else start((window.claude && window.claude.hot && window.claude.hot.data) || {});

})();
