# Confluence 검색
- 화면이 Confluence에서 찾을 말이 든 페이지를 알려 주는 [화면 행동](README.md)
- 행동 이름은 `Confluence 검색`이고 값은 `찾을 말`
- 도구 이름은 `search_confluence`이고 인자는 꼭 있어야 하는 `query`
- 풀이는 `이 Confluence에서 그 말이 든 페이지의 id와 제목을 받는다`
- [Confluence HTML Macro 파일](../../문답_빌더_HTML_빌드_산출물/Confluence_HTML_Macro_파일/README.md)의 화면만 제공
- 화면이 결과를 한 줄에 하나씩 `id | 제목`의 모양으로 10개까지 전달
- 찾은 페이지가 없으면 화면이 결과 `(찾은 페이지 없음)`을 전달
