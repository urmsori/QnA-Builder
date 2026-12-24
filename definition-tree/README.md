# 정의 트리

정의 트리를 만드는 디렉토리입니다. 이 폴더는 문답 빌더 웹 페이지의 "폴더 열기"로 열 수 있습니다.

| 폴더 | 정리한 대상 |
|---|---|
| `qna-builder/` | 문답 빌더. 이 글 전체가 문답 빌더 프롬프트입니다. `정의.als`는 Alloy로 옮긴 식입니다. |
| `qna-builder-skill/` | 문답 빌더 Skill과 정의 이름 쓰임 점검 도구 |
| `qna-builder-html/` | 문답 빌더 웹 페이지, Confluence HTML Macro, 중계 프로그램 |
| `qna-builder-experiment/` | 문답 빌더 정의 트리를 견주는 실험 프로그램 |

- `tree.py`: 제작 프로그램이 정의 트리 파일을 읽을 때 쓰는 모듈입니다.
- `experiment/`: 실험 프로그램과 시나리오입니다. `qna-builder-experiment/정의_트리.md`의 빌드 산출물입니다.

## 다른 정의 트리를 가리키는 링크

문답 빌더 정의 트리에 정의가 있는 말은 다른 정의 트리에서 다시 정의하지 않습니다. `[정의 트리](../qna-builder/정의_트리.md#정의-트리)`처럼 그 파일로 가는 링크를 겁니다.

## 점검

```bash
pip install kiwipiepy
```

```bash
python3 skill/src/scripts/정의_이름_쓰임_점검.py definition-tree/qna-builder/정의_트리.md
```
