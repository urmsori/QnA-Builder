# Claude 안 화면
- Claude가 아티팩트로 연 [웹 페이지 파일](../../문답_빌더_HTML_빌드_산출물/웹_페이지_파일.md)의 화면
- 화면이 Claude가 페이지에 주는 `window.claude.use`가 있을 때 Claude 안 화면으로 판단
- Claude가 [문답 빌더](../../../../qna-builder-detail/정의_트리/README.md)로 동작
- 화면이 [Claude에게 묻기](Claude에게_묻기.md)로 [LLM 입력](../../LLM과_주고받는_글/LLM_입력/README.md)과 [화면의 도구](../../문답_빌더_화면/화면의_도구/README.md)를 Claude에게 전달
- 화면이 [Claude의 도구 실행](Claude의_도구_실행.md)으로 Claude가 부른 도구를 수행
- 화면이 [Claude 답 받기](Claude_답_받기.md)로 Claude의 답의 글을 수신
- 이 [정의](../../../../qna-builder-detail/정의_트리/정의_트리/정의/README.md)와 그 아래 [정의](../../../../qna-builder-detail/정의_트리/정의_트리/정의/README.md)는 Claude 안 화면이 [Claude 밖 화면](../Claude_밖_화면.md)과 달라지는 부분만 기술
- Claude 안 화면은 [LLM과 MCP 설정](../LLM과_MCP_설정/README.md)과 [정의 트리 저장](../../문답_빌더_작업/정의_트리_저장/README.md)을 숨김
- [MCP 연결](../MCP_연결/README.md)이 없는 Claude 안 화면은 [화면의 도구](../../문답_빌더_화면/화면의_도구/README.md)에서 MCP 도구를 제외
- 화면이 `window.claude.use("downloads")`로 받은 내려받는 자리의 `save`에 `filename`과 `data`를 넘겨 파일을 전달
- 사용자가 Claude의 확인 창에서 받아야 파일이 저장
- 사용자가 확인 창에서 거절하여 `declined`가 오면 화면이 아무 글 없이 종료
- `rejected_extension`이 오면 화면이 [오류 알림](../오류_알림/README.md) `Claude 화면에서는 이 파일 이름(파일 이름)으로 내려받을 수 없습니다. 내용을 복사해 쓰세요.`를 표시
- 그 밖의 실패에는 화면이 [오류 알림](../오류_알림/README.md) `파일을 내려받지 못했습니다. 잠시 뒤 다시 눌러 주세요.`를 표시
- 내려받는 자리가 없으면 화면이 [오류 알림](../오류_알림/README.md) `이 화면에서는 파일을 내려받을 수 없습니다. 내용을 복사해 쓰세요.`를 표시
- 화면이 `window.claude.hot.ready`가 있으면 Claude가 넘겨 준 앞선 [문답 빌더 작업](../../문답_빌더_작업/README.md)으로 시작
- 화면이 `window.claude.hot.snapshot`에 지금의 [문답 빌더 작업](../../문답_빌더_작업/README.md)을 돌려주는 자리를 등록

1. [Claude에게 묻기](Claude에게_묻기.md)
2. [Claude의 도구 실행](Claude의_도구_실행.md)
3. [Claude 답 받기](Claude_답_받기.md)
