# 문답 빌더 (QnA-Builder)

문답 빌더는 사용자의 생각을 문답으로 정리해 정의 트리를 쓰고, 정의 트리를 보고 빌드 산출물을 만듭니다.
이 저장소의 도구도 같은 방식으로 만듭니다. 도구마다 정의 트리가 있고, 빌드 산출물은 그 정의 트리를 보고 만듭니다.

## 구조

| 디렉토리 | 하는 일 |
|---|---|
| `definition-tree/` | 정의 트리를 만드는 디렉토리입니다. 정의 트리 넷과 실험 프로그램이 있습니다. |
| `skill/` | 문답 빌더 Skill을 만드는 디렉토리입니다. |
| `html/` | 문답 빌더 웹 페이지, Confluence HTML Macro, 중계 프로그램을 만드는 디렉토리입니다. |
| `dist/` | 빌드 산출물이 나오는 자리입니다. |
| `work_process/` | 이 저장소에서 일하는 순서를 적은 글입니다. |

## 정의 트리

| 정의 트리 | 정리한 대상 | 빌드 산출물 |
|---|---|---|
| `definition-tree/qna-builder/정의_트리` | 문답 빌더의 핵심 (정의 7개) | 문답 빌더 프롬프트 (이 글 전체) |
| `definition-tree/qna-builder-detail/정의_트리` | 줄이기 전의 문답 빌더. 도구가 기대는 세부 | 프롬프트에 들어가지 않음 |
| `definition-tree/qna-builder-skill/정의_트리` | 문답 빌더 Skill | `skill/`의 파일, `dist/skill/`, `dist/qna-builder-skill.zip` |
| `definition-tree/qna-builder-html/정의_트리` | 문답 빌더 HTML | `html/`의 파일, `dist/qna-builder-web-page.html`, `dist/qna-builder-confluence.zip`, `dist/qna-builder-relay.zip` |
| `definition-tree/qna-builder-experiment/정의_트리` | 문답 빌더 실험 | `definition-tree/experiment/`의 실험 프로그램 |

`definition-tree/` 폴더는 문답 빌더 웹 페이지의 "폴더 열기"로 열 수 있는 모양입니다.

## 빌드 산출물을 만드는 두 단계

1. 문답 빌더가 정의 트리를 보고 `skill/src`, `html/src`, `html/relay`, `definition-tree/experiment`의 파일을 제작합니다. 정의 트리가 바뀌면 바뀐 정의에 맞춰 이 파일을 다시 제작합니다.
2. 제작 프로그램이 정의 트리와 위 파일을 묶어 `dist/`에 냅니다. 프롬프트처럼 정의 트리에서 그대로 나오는 글은 돌릴 때마다 정의 트리에서 읽습니다.

```bash
python3 skill/build.py
```

```bash
python3 html/build.py
```

## 릴리스

`release.json`을 바꿔 올리면 GitHub Actions가 `dist/`의 파일로 릴리스를 만듭니다.

## 예전 구조

v0, v1로 나누던 예전 구조와 그때의 실험 결과는 `claude/gallant-noether-7gtvd7` 브랜치와 v1.9.2까지의 릴리스에 남아 있습니다.
