# 문답 빌더 v2.0.0

v0, v1로 나누던 구조를 버리고 새로 시작한 버전입니다. 도구마다 정의 트리를 먼저 쓰고, 그 정의 트리만 보고 도구를 처음부터 다시 만들었습니다.

- `qna-builder-skill-v2.0.0.zip`: 문답 빌더 Skill. Claude에 올려 설치합니다.
- `qna-builder-web-page-v2.0.0.html`: 문답 빌더 웹 페이지. 브라우저로 엽니다.
- `qna-builder-confluence-v2.0.0.zip`: Confluence HTML Macro. `confluence_macro.html`을 HTML 매크로에 붙여 넣고 `qna_builder.js`를 그 페이지에 첨부합니다.
- `qna-builder-relay-v2.0.0.zip`: 중계 프로그램. Windows에서 `mcp_relay.cmd`를 켭니다.

달라진 점
- 기능은 v1.9.2와 비슷하게 맞췄습니다. 코드는 모두 새로 썼으므로 세부 동작이 다를 수 있습니다.
- 웹 페이지와 Confluence HTML Macro가 LLM에게 주는 프롬프트 뒤의 글이 정의 트리의 `LLM과 주고받는 글`로 바뀌어 길어졌습니다.
- 중계 프로그램이 조금씩 오는 답을 조금씩 넘깁니다.

확인하지 못한 것
- 실제 내부망 LLM, 실제 MCP 서버, 실제 Confluence Server, Windows PowerShell 5.1, 실제 휴대폰에서는 확인하지 못했습니다. 흉내 서버와 Linux의 PowerShell 7로 확인했습니다.
- 문제가 있으면 v1.9.2 릴리스를 그대로 쓸 수 있습니다.
