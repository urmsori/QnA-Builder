# Program Edit
실험 프로그램 수정

실험 프로그램의 문제를 고친다. 문답 빌더 실험의 정의 트리를 먼저 고치고, 문답 빌더가 그 정의 트리만 보고 실험 프로그램을 수정한다. 프로그램이 정하는 것은 사용자에게 알린다.

## 입력

- 찾은 문제

## 출력

- 실험 프로그램

## 작업 스텝

1. `definition-tree/qna-builder-experiment/정의_트리.md`를 고친다.
2. `python3 skill/src/scripts/정의_이름_쓰임_점검.py <정의 트리 파일>`로 점검한다.
3. 문답 빌더가 고친 정의 트리를 보고 `definition-tree/experiment`의 파일을 제작하거나 수정한다.
4. `python3 definition-tree/experiment/test/확인.py`를 돌린다.
5. 지난 실험 출력을 넣어 확인한다.
6. 프로그램이 정하는 것을 적는다.
