# LLM과 주고받는 글
- 화면과 LLM이 한 번 묻고 답할 때 주고받는 글의 모양
- 제작할 때 이 [정의](../../../qna-builder-detail/정의_트리/정의_트리/정의/README.md)와 그 아래 [정의](../../../qna-builder-detail/정의_트리/정의_트리/정의/README.md)를 [문답 빌더 프롬프트](../../../qna-builder-detail/정의_트리/빌드_산출물/문답_빌더_프롬프트/README.md) 뒤에 그대로 붙여 LLM에게 전달
- [Claude 밖 화면](../LLM_연결/Claude_밖_화면.md)과 [Claude 안 화면](../LLM_연결/Claude_안_화면/README.md)이 같은 글을 사용
- 이 글을 읽는 LLM이 [문답 빌더](../../../qna-builder-detail/정의_트리/README.md)로 동작
- 이 글보다 위에 놓인 [정의 트리](../../../qna-builder-detail/정의_트리/정의_트리/README.md)가 [문답 빌더 프롬프트](../../../qna-builder-detail/정의_트리/빌드_산출물/문답_빌더_프롬프트/README.md)
- 이 글에서 화면은 사용자가 [문답 빌더](../../../qna-builder-detail/정의_트리/README.md)를 쓰는 화면을 가리키는 말
- 화면이 [문답 빌더의 문답](../../../qna-builder-detail/정의_트리/문답_빌더의_문답/README.md), [정의 트리](../../../qna-builder-detail/정의_트리/정의_트리/README.md), [고유어 후보](../../../qna-builder-detail/정의_트리/정의_트리/정의/정의_이름/고유어/고유어_후보.md), [빌드 산출물](../../../qna-builder-detail/정의_트리/빌드_산출물/README.md)을 사용자에게 늘 표시
- 화면이 [LLM 입력](LLM_입력/README.md)을 LLM에게 전달
- LLM이 [LLM 입력](LLM_입력/README.md)을 읽고 [LLM 답](LLM_답.md)을 작성
- 화면이 [섹션 줄](섹션_줄.md)로 [LLM 입력](LLM_입력/README.md)을 섹션으로 구분
- 화면이 물을 때마다 [LLM 입력](LLM_입력/README.md)을 새로 만들므로 LLM이 [LLM 입력](LLM_입력/README.md)과 도구의 결과에 든 내용만 보고 답변

1. [섹션 줄](섹션_줄.md)
2. [LLM 입력](LLM_입력/README.md)
3. [LLM 답](LLM_답.md)
