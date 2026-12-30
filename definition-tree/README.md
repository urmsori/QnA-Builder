# 정의 트리

정의 트리를 만드는 디렉토리입니다. 이 폴더는 문답 빌더 웹 페이지의 "폴더 열기"로 열 수 있습니다.

정의 트리는 모두 여러 파일 정의 트리입니다. 폴더마다 `정의_트리` 디렉토리가 있고 정의 하나가 md 파일 하나입니다. 아래 정의가 있는 정의는 디렉토리이고 그 정의의 글은 `README.md`입니다.

| 폴더 | 정리한 대상 |
|---|---|
| `qna-builder/` | 문답 빌더. 이 글 전체가 문답 빌더 프롬프트입니다. `정의.als`는 Alloy로 옮긴 식입니다. |
| `qna-builder-skill/` | 문답 빌더 Skill과 정의 이름 쓰임 점검 도구 |
| `qna-builder-html/` | 문답 빌더 웹 페이지, Confluence HTML Macro, 중계 프로그램 |
| `qna-builder-experiment/` | 문답 빌더 정의 트리를 견주는 실험 프로그램 |

- `tree.py`: 제작 프로그램이 정의 트리 디렉토리를 읽을 때 쓰는 모듈입니다. 디렉토리를 md 파일 하나로 합친 글을 돌려줍니다.
- `experiment/`: 실험 프로그램과 시나리오입니다. `qna-builder-experiment/정의_트리`의 빌드 산출물입니다.

## 다른 정의 트리를 가리키는 링크

문답 빌더 정의 트리에 정의가 있는 말은 다른 정의 트리에서 다시 정의하지 않습니다. `[정의 트리](../../qna-builder/정의_트리/정의_트리/README.md)`처럼 그 정의의 정의 모양 파일로 가는 상대 경로 링크를 겁니다. 제작 프로그램이 읽는 `tree.py`는 디렉토리를 md 파일 하나로 합치면서 이 링크를 `../qna-builder/정의_트리.md#정의-트리` 모양으로 바꿉니다.

## 점검

```bash
pip install kiwipiepy
```

```bash
python3 skill/src/scripts/정의_이름_쓰임_점검.py definition-tree/qna-builder/정의_트리
```

## 정의 트리 문장의 근거

- `시험 제작`은 관점 기반 읽기를 근거로 합니다. V. R. Basili 외, "The empirical investigation of perspective-based reading", Empirical Software Engineering 1, 1996, doi 10.1007/BF00368702.
- `필요 트리`는 목표를 왜와 어떻게로 잇는 목표 모델을 근거로 합니다. 위로는 왜 있어야 하는지를 묻고 아래로는 어떻게 이루는지를 묻습니다. A. van Lamsweerde, "Goal-oriented requirements engineering: a guided tour", RE 2001. 수단이 되는 목적과 근본이 되는 목적을 "왜 중요한가"로 가르는 방식은 R. L. Keeney, "Value-Focused Thinking", Harvard University Press, 1992. 필요를 먼저 세운 뒤 요구사항으로 옮기는 순서는 INCOSE Needs and Requirements Manual, 2022. 세 문헌 모두 검색 결과의 요약으로 확인했고 원문 전체는 읽지 못했습니다. 질문 항목, 조건 항목, 충돌 관계, 필요 상태는 사용자가 만든 아이디어 협업 보드의 구조를 따랐습니다.
- `필요 트리 작성`에 있는, 방법 항목을 모두 모으면 목적 항목이 이루어지는지 확인하는 문장은 KAOS의 완전한 분해 조건을 근거로 합니다. 아래 목표를 모두 모으면 위 목표가 충족되어야 한다는 조건입니다. A. van Lamsweerde, "Requirements Engineering: From System Goals to UML Models to Software Specifications", Wiley, 2009. 원문은 확인하지 못했습니다.
- `필요 트리 작성`에 있는, 목적 항목이 이루어져야 하는 경우를 모두 탐색하고 방법 항목을 모든 경우에 같은 내용으로 쓰이도록 작성하는 문장은 사용자의 말을 근거로 합니다. 추상화는 모든 경우를 탐색하여 한 경우만을 위한 내용이 따로 생기지 않게 하는 일이라는 말입니다. 근거 문헌은 찾지 않았습니다.
- 빠진 내용을 찾는 일은 필요 트리가 맡습니다. 정의 트리에는 나누는 기준을 적는 줄이 없습니다. 같은 내용을 한 자리에만 적는 일은 `정의 트리에 어긋나는 정의 트리`가 맡습니다.
- 문답 빌더 자신의 필요 트리는 [qna-builder/필요_트리](qna-builder/필요_트리/README.md) 디렉토리에 필요 항목 하나에 md 파일 하나로 있습니다. 필요 항목의 파일마다 `담당은 `으로 시작하는 줄이 그 필요 항목을 담당하는 정의를 링크로 가리킵니다. 정의의 파일에는 담당을 적지 않습니다. `python3 skill/src/scripts/여러_파일_정의_트리.py 담당 definition-tree/qna-builder/정의_트리 definition-tree/qna-builder/필요_트리`가 담당이 빈 자리를 셉니다.
