# 실험 브라우저
- [화면 정리 프로그램](../README.md)이 [웹 페이지 파일](../../../../../qna-builder-html/정의_트리/문답_빌더_HTML_빌드_산출물/웹_페이지_파일.md)의 화면을 열어 사용자 대신 다루는 Chromium
- [화면 정리 프로그램](../README.md)이 Playwright로 창을 띄우지 않고 실행
- 실험마다 새로 실행하여 [브라우저 보관](../../../../../qna-builder-html/정의_트리/문답_빌더_작업/브라우저_보관.md)이 빈 상태로 시작
- 화면의 크기는 너비 1300px와 높이 820px
- [화면 정리 프로그램](../README.md)이 `http://127.0.0.1:<포트>/`를 열어 [Claude 밖 화면](../../../../../qna-builder-html/정의_트리/LLM_연결/Claude_밖_화면.md)을 획득
- `<포트>`는 [화면 LLM 서버](../화면_LLM_서버/README.md)의 포트
- LLM의 주소가 빈 화면은 열리자마자 [LLM과 MCP 설정](../../../../../qna-builder-html/정의_트리/LLM_연결/LLM과_MCP_설정/README.md)을 표시
- [화면 정리 프로그램](../README.md)이 [LLM 설정](../../../../../qna-builder-html/정의_트리/LLM_연결/LLM과_MCP_설정/LLM_설정/README.md)에서 보기 글이 `http://llm.example/v1`인 입력 칸에 `http://127.0.0.1:<포트>/v1`을 기록
- [화면 정리 프로그램](../README.md)이 `Esc`를 눌러 [LLM과 MCP 설정](../../../../../qna-builder-html/정의_트리/LLM_연결/LLM과_MCP_설정/README.md)을 종료
- 화면이 [LLM과 MCP 설정](../../../../../qna-builder-html/정의_트리/LLM_연결/LLM과_MCP_설정/README.md)을 닫을 때 적힌 주소를 [브라우저 보관](../../../../../qna-builder-html/정의_트리/문답_빌더_작업/브라우저_보관.md)에 기록
- [LLM 설정](../../../../../qna-builder-html/정의_트리/LLM_연결/LLM과_MCP_설정/LLM_설정/README.md)의 나머지 값은 화면이 처음 정한 값 그대로 유지
- [화면 정리 프로그램](../README.md)이 화면을 연 뒤 30초까지 입력 칸과 버튼을 탐색
- [화면 정리 프로그램](../README.md)이 [화면 답 대기](화면_답_대기.md)로 화면이 답을 다 받은 때를 확인
- [화면 정리 프로그램](../README.md)이 [화면 작업 읽기](화면_작업_읽기.md)로 화면의 문답과 [정의 트리](../../../../../qna-builder-detail/정의_트리/정의_트리/README.md)를 획득
- [화면 정리 프로그램](../README.md)이 화면에서 난 JavaScript 오류의 글을 실험 동안 수집

1. [화면 답 대기](화면_답_대기.md)
2. [화면 작업 읽기](화면_작업_읽기.md)
