# MCP 연결
- [Claude 밖 화면](../Claude_밖_화면.md)이 사용자가 정한 주소의 MCP에 붙어 도구의 목록을 받는 일
- 화면이 Streamable HTTP 방식으로 JSON-RPC 2.0 글을 `POST`로 전달
- 화면이 [LLM 요청](../LLM_요청.md)을 하기 전에 주소가 있는 MCP에 차례로 연결
- [MCP 설정](../LLM과_MCP_설정/MCP_설정/README.md)이 앞서 붙었을 때와 같으면 화면이 다시 붙지 않고 유지
- 화면이 헤더 `Content-Type: application/json`과 `Accept: application/json, text/event-stream`을 전달
- 화면이 [MCP 설정](../LLM과_MCP_설정/MCP_설정/README.md)의 헤더 가운데 값이 있는 헤더를 전달
- 화면이 첫 요청으로 `initialize`를 전달
- 화면이 `initialize`에 `protocolVersion`을 `2025-03-26`으로, `capabilities`를 빈 객체로, `clientInfo`의 `name`을 `qna-builder`로 기록
- 화면이 답의 `Mcp-Session-Id` 헤더를 읽어 그 뒤의 요청에 같은 헤더로 전달
- 화면이 `initialize` 뒤의 요청부터 `MCP-Protocol-Version` 헤더를 전달
- `MCP-Protocol-Version`의 값은 MCP가 `initialize`의 답에 알려 준 `protocolVersion`
- MCP가 `protocolVersion`을 알려 주지 않으면 화면이 `2025-03-26`을 사용
- 화면이 둘째로 답을 기다리지 않는 알림 `notifications/initialized`를 전달
- 화면이 셋째로 `tools/list`를 요청하여 도구의 목록을 수신
- 답의 `Content-Type`이 `text/event-stream`이면 화면이 `data:` 줄 가운데 요청과 `id`가 같은 답을 사용
- 브라우저가 `MCP-Protocol-Version` 헤더가 든 요청을 막으면 화면이 그 헤더를 빼고 한 번 더 요청
- 헤더 값에 `${`가 남은 MCP에는 화면이 붙지 않고 [MCP 오류 알림](../오류_알림/MCP_오류_알림.md)을 표시
- 화면이 도구를 `type`이 `function`인 모양으로 [LLM 요청](../LLM_요청.md)의 `tools`에 기록
- 화면이 도구의 `name`, `description`, `inputSchema`를 `function`의 `name`, `description`, `parameters`로 기록
- 화면이 LLM에게 주는 도구 이름에서 영문, 숫자, `_`, `-`가 아닌 글자를 `_`로 바꾸고 64자까지 유지
- MCP가 둘 이상이면 화면이 도구 이름 앞에 `m1_`, `m2_`처럼 MCP의 차례를 연결
- 이름이 [화면의 도구](../../문답_빌더_화면/화면의_도구/README.md)의 도구 이름과 같은 MCP 도구에는 MCP가 하나여도 화면이 `m1_`을 연결
- 화면이 붙은 뒤 [LLM과 MCP 설정](../LLM과_MCP_설정/README.md)에 `MCP N곳에 붙었습니다. 도구 M개.`를 표시
- LLM이 도구를 부르면 화면이 [MCP 도구 부르기](MCP_도구_부르기.md)를 수행

1. [MCP 도구 부르기](MCP_도구_부르기.md)
