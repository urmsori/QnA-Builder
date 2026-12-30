# 화면의 도구
- 화면이 LLM에게 주어 LLM이 부르게 하는 도구의 묶음
- LLM이 이미 배워서 아는 도구 호출로 [정의 트리](../../../../qna-builder-detail/정의_트리/정의_트리/README.md)에 반영할 내용을 받아 답의 글을 잘못 읽는 오류를 줄이려는 도구
- LLM이 사용자에게 할 말을 답의 글에 적고 [정의 트리](../../../../qna-builder-detail/정의_트리/정의_트리/README.md)에 반영할 내용과 화면에 시킬 일을 도구 호출로 전달
- 도구마다 도구 이름, 도구의 설명, 인자의 JSON Schema가 존재
- 인자의 JSON Schema는 `type`이 `object`이고 `properties`에 인자를 이름마다 적은 글
- 화면이 인자마다 종류를 `type`에, 뜻을 `description`에 기록
- 화면이 꼭 있어야 하는 인자의 이름을 인자의 JSON Schema의 `required`에 기록
- 인자가 없는 도구의 인자의 JSON Schema는 `{"type": "object", "properties": {}}`
- 화면이 [정의 쓰기 도구](정의_쓰기_도구.md), [고유어 후보 도구](고유어_후보_도구.md), [빌드 산출물 도구](빌드_산출물_도구.md), 지금 수행할 수 있는 [화면 행동](../화면_행동/README.md)의 도구, [MCP 연결](../../LLM_연결/MCP_연결/README.md)로 받은 도구의 차례로 LLM에게 전달
- LLM이 [정의 쓰기 도구](정의_쓰기_도구.md)로 작성하거나 수정한 [정의](../../../../qna-builder-detail/정의_트리/정의_트리/정의/README.md)를 전달
- LLM이 [고유어 후보 도구](고유어_후보_도구.md)로 뽑은 [고유어](../../../../qna-builder-detail/정의_트리/정의_트리/정의/정의_이름/고유어/README.md)를 전달
- LLM이 [빌드 산출물 도구](빌드_산출물_도구.md)로 [빌드 산출물](../../../../qna-builder-detail/정의_트리/빌드_산출물/README.md)을 전달
- 화면이 [도구 호출 수행](도구_호출_수행.md)으로 LLM이 부른 도구를 수행하고 결과를 LLM에게 전달
- [Claude 밖 화면](../../LLM_연결/Claude_밖_화면.md)과 [Claude 안 화면](../../LLM_연결/Claude_안_화면/README.md)이 같은 도구 이름, 도구의 설명, 인자의 JSON Schema를 사용
- [Claude 밖 화면](../../LLM_연결/Claude_밖_화면.md)이 화면의 도구를 [LLM 요청](../../LLM_연결/LLM_요청.md)의 `tools`에 기록
- [Claude 밖 화면](../../LLM_연결/Claude_밖_화면.md)과 LLM이 OpenAI 호환 형식의 `tools`, `tool_calls`, `role`이 `tool`인 글을 그대로 사용
- [Claude 밖 화면](../../LLM_연결/Claude_밖_화면.md)이 도구 하나를 `{"type": "function", "function": {"name": "도구 이름", "description": "도구의 설명", "parameters": {…}}}`의 모양으로 기록
- `parameters`의 값은 인자의 JSON Schema
- [Claude 밖 화면](../../LLM_연결/Claude_밖_화면.md)이 `tool_choice`를 적지 않고 서버가 스스로 고르는 기본값을 사용
- 사용자가 [LLM에 함께 보내는 값](../../LLM_연결/LLM과_MCP_설정/LLM_설정/LLM에_함께_보내는_값.md)의 그 밖의 값 칸에 `tool_choice`를 적어 변경 가능
- 서버가 `tools`를 받지 못하면 [Claude 밖 화면](../../LLM_연결/Claude_밖_화면.md)이 [LLM 오류 알림](../../LLM_연결/오류_알림/LLM_오류_알림.md)을 표시
- [Claude 안 화면](../../LLM_연결/Claude_안_화면/README.md)이 화면의 도구를 [Claude에게 묻기](../../LLM_연결/Claude_안_화면/Claude에게_묻기.md)의 `tools`에 기록

1. [도구 호출 수행](도구_호출_수행.md)
2. [정의 쓰기 도구](정의_쓰기_도구.md)
3. [고유어 후보 도구](고유어_후보_도구.md)
4. [빌드 산출물 도구](빌드_산출물_도구.md)
