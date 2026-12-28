# Confluence 하위 페이지 목록
- 화면이 Confluence 페이지 하나의 하위 페이지를 알려 주는 [화면 행동](README.md)
- 행동 이름은 `Confluence 하위 페이지 목록`이고 값은 `페이지 id. 비우면 이 페이지`
- 도구 이름은 `list_confluence_children`이고 인자는 생략할 수 있는 `page_id`
- 풀이는 `하위 페이지의 id와 제목을 받는다`
- [Confluence HTML Macro 파일](../../문답_빌더_HTML_빌드_산출물/Confluence_HTML_Macro_파일/README.md)의 화면이 매크로가 놓인 페이지를 알 때만 제공
- 화면이 결과를 한 줄에 하나씩 `id | 제목`의 모양으로 200개까지 전달
- 하위 페이지가 없으면 화면이 결과 `(하위 페이지 없음)`을 전달
