# Tool Tree Edit
도구 정의 트리 수정

Claude에 등록한 문답 빌더 Skill로 도구의 정의 트리를 고친다. 도구의 정의 트리는 문답 빌더 Skill의 `definition-tree/qna-builder-skill/정의_트리.md`와 문답 빌더 HTML의 `definition-tree/qna-builder-html/정의_트리.md`다. 웹 페이지, Confluence HTML Macro, 중계 프로그램은 문답 빌더 HTML의 정의 트리에 있다.

## 입력

- 고칠 내용

## 재입력

- 걸리는 곳

## 출력

- 도구 정의 트리

## 작업 스텝

1. 고칠 도구의 정의 트리를 고른다.
2. 정의 문장을 쓰거나 고친다.
3. `python3 skill/src/scripts/정의_이름_쓰임_점검.py <정의 트리 파일>`로 점검한다.
