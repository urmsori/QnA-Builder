# Build
제작

제작 프로그램이 정의 트리와 도구 파일을 묶어 `dist/`에 Skill, 웹 페이지, Confluence HTML Macro, 중계 프로그램을 낸다. 프롬프트는 돌릴 때마다 문답 빌더 정의 트리에서 읽는다.

## 입력

- 정의 트리
- 변형을 넣은 정의 트리
- 도구 정의 트리
- 도구 파일

## 출력

- 빌드 산출물

## 작업 스텝

1. `python3 skill/build.py`를 돌린다.
2. `python3 html/build.py`를 돌린다.
3. `dist/`에 나온 파일의 수와 크기를 본다.
