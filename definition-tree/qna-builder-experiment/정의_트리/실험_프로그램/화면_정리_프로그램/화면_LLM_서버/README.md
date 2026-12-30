# 화면 LLM 서버
- [화면 정리 프로그램](../README.md)이 `claude` 명령을 OpenAI 호환 형식의 주소로 내놓으려고 실험 동안 실행하는 HTTP 서버
- [웹 페이지 파일](../../../../../qna-builder-html/정의_트리/문답_빌더_HTML_빌드_산출물/웹_페이지_파일.md)의 화면이 실제 LLM을 [문답 빌더](../../../../../qna-builder-detail/정의_트리/README.md)로 쓰게 하는 용도
- [화면 정리 프로그램](../README.md)이 `127.0.0.1`의 비어 있는 포트 하나를 골라 실행
- 화면 LLM 서버가 `GET /` 요청에 [웹 페이지 파일](../../../../../qna-builder-html/정의_트리/문답_빌더_HTML_빌드_산출물/웹_페이지_파일.md)의 내용을 `Content-Type: text/html; charset=utf-8`로 응답
- 화면과 LLM의 주소를 같은 주소 아래에 두어 브라우저가 화면의 요청을 허락하게 하려는 방식
- 화면 LLM 서버가 `POST /v1/chat/completions` 요청을 화면의 [LLM 요청](../../../../../qna-builder-html/정의_트리/LLM_연결/LLM_요청.md)으로 처리
- 요청의 `tools`가 항목이 하나 이상인 목록이면 화면 LLM 서버가 그 요청을 [화면 도구 중계](화면_도구_중계/README.md)로 처리
- 요청에 `tools`가 없거나 `tools`가 빈 목록이면 화면 LLM 서버가 그 요청을 아래의 글만 주고받는 방식으로 처리
- [화면의 도구](../../../../../qna-builder-html/정의_트리/문답_빌더_화면/화면의_도구/README.md)가 없는 옛 [웹 페이지 파일](../../../../../qna-builder-html/정의_트리/문답_빌더_HTML_빌드_산출물/웹_페이지_파일.md)도 계속 실험하려고 남긴 방식
- 화면 LLM 서버가 요청의 `messages`에서 `content`가 글인 항목의 `content`를 순서대로 빈 줄 하나를 사이에 두고 이은 글을 [실험 입력 글](../../../실험_LLM_호출/실험_프롬프트/실험_입력_글.md)로 사용
- 화면 LLM 서버가 그 글 전체를 고치지 않고 [문답 빌더 역할](../../../실험_LLM_호출/실험_역할/문답_빌더_역할.md)의 [실험 LLM 호출](../../../실험_LLM_호출/README.md)에 전달
- 호출의 명령과 환경 변수는 [실험 LLM 호출](../../../실험_LLM_호출/README.md)에 적힌 값과 동일
- 요청의 `model`과 `stream`과 그 밖의 값은 화면 LLM 서버가 무시
- 화면 LLM 서버가 [실험 LLM 답](../../../실험_LLM_호출/실험_LLM_답/README.md)을 한 번에 `{"choices": [{"message": {"role": "assistant", "content": "<실험 LLM 답>"}}]}` 모양의 JSON으로 응답
- 응답의 상태 번호는 `200`이고 `Content-Type`은 `application/json; charset=utf-8`
- [스트리밍](../../../../../qna-builder-html/정의_트리/문답_빌더_화면/문답_진행/스트리밍.md)을 켠 화면도 한 번에 온 답을 그대로 해석
- [실험 LLM 호출](../../../실험_LLM_호출/README.md)이 다섯 번 모두 실패하면 화면 LLM 서버가 상태 번호 `500`과 실패한 까닭을 적은 글로 응답
- 화면 LLM 서버가 `POST /v1/chat/completions` 요청마다 받은 글과 돌려준 답을 `화면_LLM.jsonl`의 끝에 추가
- 화면 LLM 서버가 처리한 `POST /v1/chat/completions` 요청의 수를 계산
- [화면 MCP 서버](화면_도구_중계/화면_MCP_서버.md)가 받는 `POST` 요청은 화면 LLM 서버가 `화면_LLM.jsonl`과 요청의 수에서 제외

1. [화면 도구 중계](화면_도구_중계/README.md)
