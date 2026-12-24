# GitHub Release
릴리스

`release.json`을 바꿔 올리면 GitHub Actions가 `dist/`의 파일로 릴리스를 만든다.

## 입력

- 올린 커밋

## 출력

- 릴리스

## 작업 스텝

1. `release.json`의 tag, name, notes를 고쳐 올린다.
2. Actions가 끝났는지 본다.
3. 릴리스의 파일을 확인한다.
