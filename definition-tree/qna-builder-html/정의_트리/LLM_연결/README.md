# LLM 연결
- 화면이 [문답 빌더](../../../qna-builder-detail/정의_트리/README.md)로 동작할 LLM에 닿는 방법
- Claude가 연 화면은 [Claude 안 화면](Claude_안_화면/README.md)으로 동작
- 그 밖의 화면은 [Claude 밖 화면](Claude_밖_화면.md)으로 동작
- 두 화면이 같은 [LLM 입력](../LLM과_주고받는_글/LLM_입력/README.md)과 같은 [화면의 도구](../문답_빌더_화면/화면의_도구/README.md)로 LLM과 도구 호출만으로 [정의](../../../qna-builder-detail/정의_트리/정의_트리/정의/README.md)를 주고받음
- 사용자가 [LLM과 MCP 설정](LLM과_MCP_설정/README.md)에서 [Claude 밖 화면](Claude_밖_화면.md)이 닿을 LLM과 MCP를 결정
- [Claude 밖 화면](Claude_밖_화면.md)이 [LLM 요청](LLM_요청.md)으로 LLM에게 질문
- 화면이 [요청 다시 보내기](요청_다시_보내기.md)로 빈 답과 서버 오류에 같은 요청을 한 번 더 전달
- [Claude 밖 화면](Claude_밖_화면.md)이 [MCP 연결](MCP_연결/README.md)로 MCP 도구를 LLM에게 제공
- 화면이 닿지 못하거나 거절당한 까닭을 [오류 알림](오류_알림/README.md)으로 표시

1. [Claude 안 화면](Claude_안_화면/README.md)
2. [Claude 밖 화면](Claude_밖_화면.md)
3. [LLM과 MCP 설정](LLM과_MCP_설정/README.md)
4. [LLM 요청](LLM_요청.md)
5. [요청 다시 보내기](요청_다시_보내기.md)
6. [MCP 연결](MCP_연결/README.md)
7. [오류 알림](오류_알림/README.md)
