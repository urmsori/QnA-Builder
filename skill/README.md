# skill

정의 트리를 읽어 문답 빌더 Skill의 빌드 산출물을 냅니다.

## 읽는 것

- `definition-tree/qna-builder/정의_트리.md` 문답 빌더 프롬프트가 되는 정의 트리입니다.
- `definition-tree/qna-builder-skill/정의_트리.md` 문답 빌더 Skill의 정의 트리입니다. Skill 머리글의 값, 파일과 폴더의 이름, Skill 덧붙임 글을 여기서 읽습니다.
- `skill/src/scripts/정의_이름_쓰임_점검.py` 점검 프로그램 파일입니다.
- `skill/src/scripts/한국어_학습용_어휘_목록.txt` 낱말 목록 파일입니다. 국립국어원 「한국어 학습용 어휘 목록」(2003)이며 공공누리 제1유형으로 이용합니다.
- `skill/src/scripts/여러_파일_정의_트리.py` 여러 파일 프로그램 파일입니다. 정의 트리를 디렉토리로 나누고, 디렉토리를 정의 트리 하나로 합치고, 파일 사이 링크를 점검합니다.
- `skill/src/scripts/시험_제작.py` 시험 제작 프로그램 파일입니다. 정의 하나와 그 정의가 링크로 가리키는 정의만 다른 LLM에게 건네 빌드 산출물을 제작하게 하고, 다른 LLM이 스스로 정한 내용의 목록을 모읍니다. `claude` 명령이 있어야 돕니다.

## 내는 것

- `dist/skill/qna-builder/` Skill 폴더입니다. `SKILL.md`와 `scripts` 폴더가 들어 있습니다.
- `dist/qna-builder-skill.zip` Skill 압축 파일입니다. Claude에 올려 설치합니다.

## 돌리는 법

```
python3 skill/build.py
```

`SKILL.md`의 글은 돌릴 때마다 정의 트리에서 읽습니다. 정의 트리를 고친 뒤에는 다시 돌리기만 하면 됩니다.

## 점검 프로그램

```
pip install kiwipiepy
python3 skill/src/scripts/정의_이름_쓰임_점검.py <정의 트리 파일> [--graph <그림 파일>] [--html] [--link]
```

`--graph`와 `--html`에는 Graphviz의 `dot` 명령이 필요합니다.

`<정의 트리 파일>` 자리에 정의 모양 디렉토리를 주면 합친 글을 점검하고 정의마다 든 파일의 경로를 함께 냅니다.

## 여러 파일 프로그램

```
python3 skill/src/scripts/여러_파일_정의_트리.py 나누기 <정의 트리 파일> <디렉토리>
python3 skill/src/scripts/여러_파일_정의_트리.py 합치기 <디렉토리> <정의 트리 파일>
python3 skill/src/scripts/여러_파일_정의_트리.py 점검 <디렉토리>
```

Python 3만 있으면 돕니다. 나눈 뒤 합친 글은 나누기 전의 글과 글자까지 같습니다.

## 확인

```
python3 skill/test/run.py
```

`skill/test/trees/`의 작은 정의 트리로 점검 프로그램을 돌려 `skill/test/expected/`의 글과 견주고, `build.py`가 낸 Skill 폴더와 Skill 압축 파일이 정의 트리대로인지 확인합니다.
