# Skill Export
Claude Skill 내보내기

빌드 산출물의 Skill을 Claude에 저장할 수 있는 파일로 묶어 사용자에게 보낸다.

## 입력

- 빌드 산출물

## 출력

- 스킬 플러그인 파일

## 작업 스텝

1. `dist/skill/qna-builder` 폴더를 플러그인 폴더의 skills 아래에 넣는다.
2. plugin.json에 이름과 버전을 적는다.
3. qna-builder.plugin 파일로 묶어 대화창에 보낸다.
4. 사용자가 파일 카드의 Save plugin을 누른다.
5. 저장소의 .claude/skills/qna-builder도 같은 Skill로 바꾼다.
