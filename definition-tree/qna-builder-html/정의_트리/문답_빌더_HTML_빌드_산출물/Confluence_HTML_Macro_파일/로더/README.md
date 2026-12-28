# 로더
- 사용자가 HTML Macro의 본문에 그대로 붙여 넣는 짧은 글
- 파일 이름은 `confluence_macro.html`
- 로더의 첫 줄은 `<!-- QnA Builder loader -->`
- 로더가 `id`가 `qb`인 상자 하나를 페이지에 배치
- 로더가 같은 페이지의 첨부 파일 `qna_builder.js`를 받아 실행
- 로더가 받는 주소는 Confluence의 앞 주소에 `/download/attachments/`, 페이지 id, `/qna_builder.js`를 이은 주소
- 로더가 페이지 id를 `AJS.params.pageId`, 이름이 `ajs-page-id`인 `meta`, 주소의 `pageId`의 차례로 탐색
- 로더가 Confluence의 앞 주소를 `AJS.contextPath()`, 이름이 `ajs-context-path`인 `meta`의 차례로 탐색
- 로더가 사용자의 로그인으로 요청하고 브라우저에 남은 옛 [본체](../본체.md) 대신 새 [본체](../본체.md)를 확인하여 수신
- 로더가 받는 동안 상자에 `QnA Builder: loading...`을 표시
- 로더가 상자에 적는 글은 모두 영문
- 로더가 멈춘 자리를 [로더 오류 번호](로더_오류_번호.md)로 상자에 표시

1. [로더 오류 번호](로더_오류_번호.md)
