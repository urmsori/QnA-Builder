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

- `분할 규칙`은 고전 논리학의 분할 규칙을 근거로 합니다. 분할은 기준 하나로 하고, 나뉜 경우를 모으면 전체가 되고, 경우끼리 겹치지 않아야 합니다. H. W. B. Joseph, "An Introduction to Logic", 2판, Oxford, 1916, 5장. 원문은 다시 열어 확인하지 못했습니다.
- `정의 트리 작성`에 있는, 같은 내용이 바로 아래 두 정의에 모두 들어가는지 확인하는 문장은 모듈 사이의 결합도와 모듈 안의 응집도를 근거로 합니다. W. P. Stevens, G. J. Myers, L. L. Constantine, "Structured design", IBM Systems Journal 13(2), 1974, doi 10.1147/sj.132.0115.
- `시험 제작`은 관점 기반 읽기를 근거로 합니다. V. R. Basili 외, "The empirical investigation of perspective-based reading", Empirical Software Engineering 1, 1996, doi 10.1007/BF00368702.
- `분할 규칙`에 있는, 한 정의가 다른 정의의 결과를 사용하는 관계를 겹침으로 보지 않는 문장은 한 프로그램이 다른 프로그램의 결과에 기대는 uses 관계를 근거로 합니다. D. L. Parnas, "Designing software for ease of extension and contraction", IEEE Transactions on Software Engineering SE-5(2), 1979, doi 10.1109/TSE.1979.234169.
- 한 정의가 다른 정의에 주는 대상을 주는 정의와 받는 정의 모두에 쓰는 문장은 SysML의 item flow를 근거로 합니다. item flow는 흐르는 대상 하나와 그 대상을 내는 쪽과 받는 쪽을 함께 적습니다. 주고받는 대상이 양쪽 정의에 같은 정의 이름으로 있으면 정의 트리에서 정의 사이의 인터페이스 표를 뽑을 수 있습니다. OMG Systems Modeling Language (OMG SysML), version 1.6, 2019.
- `필요 트리`는 목표를 왜와 어떻게로 잇는 목표 모델을 근거로 합니다. 위로는 왜 있어야 하는지를 묻고 아래로는 어떻게 이루는지를 묻습니다. A. van Lamsweerde, "Goal-oriented requirements engineering: a guided tour", RE 2001. 수단이 되는 목적과 근본이 되는 목적을 "왜 중요한가"로 가르는 방식은 R. L. Keeney, "Value-Focused Thinking", Harvard University Press, 1992. 필요를 먼저 세운 뒤 요구사항으로 옮기는 순서는 INCOSE Needs and Requirements Manual, 2022. 세 문헌 모두 검색 결과의 요약으로 확인했고 원문 전체는 읽지 못했습니다. 질문 항목, 조건 항목, 충돌 관계, 필요 상태는 사용자가 만든 아이디어 협업 보드의 구조를 따랐습니다.
- 문답 빌더 자신의 필요 트리는 [qna-builder/필요_트리](qna-builder/필요_트리/README.md) 디렉토리에 필요 항목 하나에 md 파일 하나로 있습니다. 본체 정의 트리의 정의마다 `담당은 `으로 시작하는 줄이 자신이 담당하는 필요 항목을 링크로 가리킵니다. 이 줄은 문답 빌더 프롬프트에는 넣지 않습니다. `python3 skill/src/scripts/여러_파일_정의_트리.py 담당 definition-tree/qna-builder/정의_트리 definition-tree/qna-builder/필요_트리`가 담당이 빈 자리를 셉니다.
