# Skill 제작 프로그램
- [문답 빌더](../../../qna-builder-detail/정의_트리/README.md)가 [Skill 폴더](../Skill_폴더/README.md)와 [Skill 압축 파일](../Skill_압축_파일.md)을 다시 제작할 때 돌리는 Python 프로그램
- [정의 트리](../../../qna-builder-detail/정의_트리/정의_트리/README.md)가 바뀐 뒤 [Skill 본문 파일](../Skill_폴더/Skill_본문_파일/README.md)을 그 [정의 트리](../../../qna-builder-detail/정의_트리/정의_트리/README.md)에 맞추는 데 필요
- 파일은 `skill/build.py`
- 실행 명령은 `python3 skill/build.py`
- 프로그램이 돌 때마다 `definition-tree/qna-builder/정의_트리`와 `definition-tree/qna-builder-skill/정의_트리`를 읽음
- 프로그램이 [Skill 본문 파일](../Skill_폴더/Skill_본문_파일/README.md)에 넣는 글과 파일 이름을 모두 두 [정의 트리](../../../qna-builder-detail/정의_트리/정의_트리/README.md)의 [정의 문장](../../../qna-builder-detail/정의_트리/정의_트리/정의/정의_문장/README.md)에서 읽어 사용
- 프로그램이 `skill/src/scripts` 폴더의 [점검 프로그램 파일](../Skill_폴더/점검_프로그램_파일/README.md), [낱말 목록 파일](../Skill_폴더/낱말_목록_파일.md), [여러 파일 프로그램 파일](../Skill_폴더/여러_파일_프로그램_파일/README.md), [시험 제작 프로그램 파일](../Skill_폴더/시험_제작_프로그램_파일.md)을 고치지 않고 복사
- 프로그램이 [Skill 폴더](../Skill_폴더/README.md)를 `dist/skill` 폴더 아래에 제작
- 프로그램이 [Skill 압축 파일](../Skill_압축_파일.md)을 `dist` 폴더 바로 아래에 제작
- 프로그램이 [정의 트리](../../../qna-builder-detail/정의_트리/정의_트리/README.md)를 [정의 트리 읽기 모듈](정의_트리_읽기_모듈.md)로 읽음

1. [정의 트리 읽기 모듈](정의_트리_읽기_모듈.md)
