# 문답 빌더 v2.1.0

웹 페이지와 Confluence HTML Macro가 LLM의 답을 도구 호출로 받습니다. 약한 모델에서도 정의 트리가 작성되게 하려는 변경입니다.

- `qna-builder-skill-v2.1.0.zip`: 문답 빌더 Skill. Claude에 올려 설치합니다. v2.0.0과 같습니다.
- `qna-builder-web-page-v2.1.0.html`: 문답 빌더 웹 페이지. 브라우저로 엽니다.
- `qna-builder-confluence-v2.1.0.zip`: Confluence HTML Macro. `confluence_macro.html`을 HTML 매크로에 붙여 넣고 `qna_builder.js`를 그 페이지에 붙입니다.
- `qna-builder-relay-v2.1.0.zip`: 중계 프로그램. Windows에서 `mcp_relay.cmd`를 켭니다. v2.0.0과 같습니다.

달라진 점
- LLM이 정의, 고유어 후보, 빌드 산출물을 `===` 줄 대신 도구 호출(`write_definitions`, `suggest_terms`, `write_build_output`)로 넘깁니다. 화면 행동(URL 읽기, 정의 트리 점검 등)도 도구입니다. LLM 서버가 OpenAI 호환 도구 호출(`tools`)을 받아야 합니다. 받지 못하는 서버에서는 오류 알림이 나옵니다.
- Claude 안에서 여는 웹 페이지도 같은 도구를 씁니다.
- 문답의 마지막 말 아래에 `다시 받기` 버튼이 생겼습니다. 그 답으로 바뀐 것을 답을 받기 전으로 돌리고 같은 말을 다시 보냅니다.
- 빈 답, 닿지 못한 주소, 상태 번호 408·500·502·503·504, 받다가 끊긴 답에는 화면이 한 번 다시 보냅니다.
- 깨진 인자, 길이 한도에서 끊긴 호출, 바뀐 것이 없는 호출에는 화면이 틀린 점을 도구 결과로 돌려주어 LLM이 다시 냅니다.
- 사용자의 자료를 받은 LLM이 질문하기 전에 자료에 있는 내용부터 작성합니다.

확인한 것
- 추론을 끈 haiku가 v2.0.0에서는 여섯 번 모두 정의를 하나도 작성하지 못했고, 이 버전에서는 열두 번 모두 정의 트리를 작성했습니다 (바른 것 평균 20.6, sonnet은 27). 결과는 `definition-tree/experiment/결과_v2.0.0.md`에 있습니다.

확인하지 못한 것
- 실제 내부망 LLM, 실제 MCP 서버, 실제 Confluence Server, Windows PowerShell 5.1, 실제 휴대폰, Claude 안의 웹 페이지에서는 확인하지 못했습니다. 흉내 서버로 확인했습니다.
- 깨진 JSON과 서버 오류는 흉내로만 확인했습니다.
- 문제가 있으면 v2.0.0이나 v1.9.2 릴리스를 그대로 쓸 수 있습니다.
