(function () {
var box = document.getElementById('qb');
var s = document.createElement('style'); s.textContent = "\n/* VSCode처럼 나눈 화면. 왼쪽 띠, 정의 트리 목록, 본문, 아래 칸, 오른쪽 문답, 맨 아래 띠.\n   모든 규칙은 #qb 아래에만 건다. Confluence에 넣어도 바깥 화면을 건드리지 않는다. */\n\n#qb {\n  --qb-bg: #1b1f23; --qb-side: #20252a; --qb-panel: #171a1d; --qb-ink: #d7dde2; --qb-soft: #a3aeb8;\n  --qb-line: #2e353c; --qb-accent: #5cc4b8; --qb-sel: #24393a; --qb-warn: #e6ad66; --qb-bar: #17524d;\n  --qb-body: \"IBM Plex Sans KR\", \"Apple SD Gothic Neo\", \"Malgun Gothic\", sans-serif;\n  color-scheme: dark;\n}\n#qb, #qb * { box-sizing: border-box; }\n#qb [hidden] { display: none !important; }\n#qb { position: relative; height: 100%; background: var(--qb-bg); color: var(--qb-ink); font: 400 14px/1.6 var(--qb-body); display: flex; flex-direction: column; text-align: left; overflow: hidden; }\n#qb.embedded { height: 85vh; height: 85dvh; min-height: 560px; border: 1px solid var(--qb-line); border-radius: 6px; }\n#qb.full { position: fixed; inset: 0; height: 100vh; z-index: 2147483000; border: 0; border-radius: 0; }\n#qb button { font: inherit; color: inherit; background: none; border: 0; padding: 0; margin: 0; height: auto; cursor: pointer; text-align: left; }\n#qb button:disabled { opacity: .45; cursor: default; }\n#qb button:focus-visible, #qb textarea:focus-visible, #qb input:focus-visible, #qb a:focus-visible, #qb [tabindex]:focus-visible { outline: 2px solid var(--qb-accent); outline-offset: 1px; }\n#qb textarea, #qb input[type=\"text\"], #qb input[type=\"number\"], #qb input[type=\"password\"] { width: 100%; max-width: none; height: auto; margin: 0; font: inherit; font-size: 13px; color: var(--qb-ink); background: var(--qb-bg); border: 1px solid var(--qb-line); border-radius: 6px; padding: 7px 10px; }\n#qb textarea { resize: none; }\n#qb .label { color: var(--qb-soft); font-size: 11px; letter-spacing: .06em; }\n#qb .btn { border: 1px solid var(--qb-line); border-radius: 4px; color: var(--qb-accent); font-size: 12px; padding: 3px 8px; }\n#qb .btn:hover:not(:disabled) { border-color: var(--qb-accent); }\n#qb .qb-top { display: flex; align-items: center; gap: 12px; height: 36px; padding: 0 12px; background: var(--qb-panel); border-bottom: 1px solid var(--qb-line); flex: none; }\n#qb .qb-name { font-weight: 700; font-size: 13px; }\n#qb .qb-find { flex: 1; max-width: 520px; margin: 0 auto; display: flex; justify-content: space-between; gap: 8px; background: var(--qb-side); border: 1px solid var(--qb-line); border-radius: 6px; color: var(--qb-soft); font-size: 12px; padding: 3px 10px; white-space: nowrap; overflow: hidden; }\n#qb .qb-target { color: var(--qb-soft); font-size: 12px; white-space: nowrap; }\n#qb .qb-work { flex: 1; min-height: 0; display: flex; }\n#qb .qb-act { width: 48px; flex: none; background: var(--qb-panel); border-right: 1px solid var(--qb-line); display: flex; flex-direction: column; }\n#qb .qb-act button { width: 48px; height: 48px; display: flex; align-items: center; justify-content: center; border-left: 2px solid transparent; color: var(--qb-soft); }\n#qb .qb-act button[aria-pressed=\"true\"] { border-left-color: var(--qb-accent); color: var(--qb-ink); }\n#qb .qb-act .gap { flex: 1; }\n#qb .qb-sidebar { width: var(--qb-w-side, 264px); flex: none; background: var(--qb-side); border-right: 1px solid var(--qb-line); display: flex; flex-direction: column; min-height: 0; }\n#qb .qb-sidebar > .label { padding: 10px 12px 2px; }\n#qb .qb-list { flex: 1; overflow-y: auto; padding-bottom: 8px; }\n#qb .qb-store { flex: none; max-height: 38%; overflow-y: auto; border-bottom: 1px solid var(--qb-line); padding-bottom: 6px; }\n#qb .qb-store .none { color: var(--qb-soft); font-size: 12px; margin: 0; padding: 2px 12px; }\n#qb .qb-list .lv, #qb .qb-store .lv { display: flex; align-items: center; gap: 6px; padding: 8px 8px 4px 12px; }\n#qb .qb-list .lv span, #qb .qb-store .lv span { flex: 1; color: var(--qb-soft); font-size: 11px; letter-spacing: .04em; }\n#qb .qb-list .item, #qb .qb-store .item { display: flex; width: 100%; align-items: center; gap: 6px; padding: 3px 12px; font-size: 13px; }\n#qb .qb-list .item:hover, #qb .qb-store .item:hover { background: rgba(255,255,255,.04); }\n#qb .qb-list .item.sel, #qb .qb-store .item.sel { background: var(--qb-sel); }\n#qb .qb-list .item .t, #qb .qb-store .item .t { flex: 1; min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }\n#qb .qb-list .item .n { color: var(--qb-soft); font-size: 11px; font-variant-numeric: tabular-nums; }\n#qb .num { color: var(--qb-soft); font-weight: 400; font-variant-numeric: tabular-nums; }\n#qb .qb-list .item .num { font-size: 11px; }\n#qb .qb-list .item .tw { flex: none; width: 16px; text-align: center; color: var(--qb-soft); font-size: 11px; border-radius: 3px; }\n#qb .qb-list .item .tw:hover { background: rgba(255,255,255,.12); color: var(--qb-ink); }\n#qb .dot { color: var(--qb-warn); font-size: 11px; }\n#qb .qb-mat { border-top: 1px solid var(--qb-line); padding: 10px 12px; display: flex; flex-direction: column; gap: 6px; }\n#qb .qb-center { flex: 1; min-width: 0; display: flex; flex-direction: column; }\n#qb .qb-tabs { display: flex; align-items: center; background: var(--qb-panel); border-bottom: 1px solid var(--qb-line); flex: none; }\n#qb .qb-tabs .tab { border-top: 2px solid transparent; color: var(--qb-soft); font-size: 13px; padding: 8px 14px; }\n#qb .qb-tabs .tab[aria-selected=\"true\"] { border-top-color: var(--qb-accent); color: var(--qb-ink); background: var(--qb-bg); }\n#qb .qb-tabs .gap { flex: 1; }\n#qb .qb-tabs .btn { margin-right: 8px; }\n#qb .qb-editor { flex: 1; min-height: 0; overflow-y: auto; padding: 18px 28px 40px 44px; }\n#qb .qb-editor .empty { color: var(--qb-soft); max-width: 36em; margin: 0; }\n#qb .def { margin: 0 0 18px; padding-left: calc((var(--lv) - 1) * 22px); }\n/* 정의에 할 수 있는 일은 고른 정의에만 보인다. */\n#qb .def .lens { display: none; flex-wrap: wrap; gap: 2px 14px; font-size: 12px; margin-bottom: 4px; }\n#qb .def.sel .lens { display: flex; }\n#qb .def .lens button { color: var(--qb-soft); text-decoration: underline; text-decoration-color: var(--qb-line); text-underline-offset: 3px; }\n#qb .def .lens button:hover:not(:disabled) { color: var(--qb-accent); }\n#qb .def .name { display: inline-block; font-weight: 700; font-size: 17px; margin: 0 0 4px; scroll-margin-top: 12px; border-radius: 3px; padding: 0 4px; margin-left: -4px; }\n#qb .def.top .name { font-size: 22px; }\n#qb .def.sel .name { background: var(--qb-sel); }\n#qb .def.fresh .name { color: var(--qb-accent); }\n#qb .def ul { margin: 0; padding-left: 20px; list-style: disc; }\n#qb .def li { position: relative; margin: 2px 0; padding: 1px 6px; border-radius: 3px; cursor: default; }\n#qb .def li::marker { color: var(--qb-soft); }\n#qb .def li.sel { background: var(--qb-sel); }\n#qb .qb-file { display: flex; flex-wrap: wrap; gap: 4px; padding: 8px 12px; border-bottom: 1px solid var(--qb-line); flex: none; }\n#qb .def .lens.mine { margin-top: -2px; }\n#qb .def .lens.mine > span { color: var(--qb-soft); }\n#qb .def input.name-edit { display: block; width: min(100%, 420px); font-weight: 700; font-size: 17px; margin: 0 0 4px -4px; border-color: var(--qb-accent); }\n#qb .addtop { display: inline-block; margin-top: 10px; color: var(--qb-accent); border: 1px solid var(--qb-line); border-radius: 4px; padding: 4px 10px; font-size: 13px; }\n#qb[data-view] .addtop { display: none !important; }\n#qb .def li.editing { padding: 0; }\n#qb .def li.editing textarea { display: block; resize: none; overflow: hidden; border-color: var(--qb-accent); }\n#qb .def .addline { display: none; color: var(--qb-soft); font-size: 12px; padding: 2px 6px; margin-left: 20px; }\n#qb .def.sel .addline { display: inline-block; }\n#qb .def .addline:hover { color: var(--qb-accent); }\n#qb[data-view] .def .addline, #qb[data-view] #qb-undo { display: none !important; }\n/* 보기만 할 때는 정의 트리에 글과 링크만 보여 준다. */\n#qb[data-view] .def .lens, #qb[data-view] .def .bulb, #qb[data-view] .def .menu { display: none !important; }\n#qb[data-view] .def.sel .name, #qb[data-view] .def li.sel { background: none; }\n#qb[data-view] .def.fresh .name { color: inherit; }\n#qb[data-view] .cand { border-bottom: 0; }\n#qb .btn[aria-pressed=\"true\"] { background: var(--qb-sel); border-color: var(--qb-accent); }\n#qb .def li a { color: var(--qb-accent); text-decoration: underline; text-decoration-thickness: 1px; text-underline-offset: 3px; border-radius: 3px; }\n#qb .def li a:hover { background: var(--qb-sel); text-decoration-thickness: 2px; }\n#qb .def li a.dead { color: var(--qb-warn); text-decoration-style: dashed; }\n#qb .cand { border-bottom: 1px dotted var(--qb-soft); }\n#qb .bulb { position: absolute; left: -44px; top: 3px; width: 20px; height: 20px; display: flex; align-items: center; justify-content: center; color: var(--qb-warn); }\n#qb .menu { display: flex; flex-wrap: wrap; gap: 2px 14px; font-size: 12px; padding: 2px 0 4px; }\n#qb .menu button { color: var(--qb-soft); font-size: 12px; padding: 1px 4px; border-radius: 3px; text-decoration: underline; text-decoration-color: var(--qb-line); text-underline-offset: 3px; }\n#qb .menu button:hover, #qb .menu button:focus-visible { background: var(--qb-sel); }\n#qb .qb-bottom { height: var(--qb-h-bottom, 168px); flex: none; border-top: 1px solid var(--qb-line); background: var(--qb-panel); display: flex; flex-direction: column; }\n#qb .qb-rows { flex: 1; overflow-y: auto; padding: 6px 0; }\n#qb .qb-rows .r { display: grid; grid-template-columns: 16px minmax(0, 180px) minmax(0, 1fr) auto; gap: 10px; align-items: center; width: 100%; padding: 4px 16px; font-size: 13px; }\n#qb .qb-rows .r:hover { background: rgba(255,255,255,.04); }\n#qb .qb-rows .r .why { color: var(--qb-soft); }\n#qb .qb-rows .r .acts { display: flex; gap: 6px; }\n#qb .qb-rows .none { color: var(--qb-soft); font-size: 13px; padding: 6px 16px; margin: 0; }\n#qb .qb-chat { width: var(--qb-w-chat, 360px); flex: none; border-left: 1px solid var(--qb-line); background: var(--qb-side); display: flex; flex-direction: column; min-height: 0; }\n#qb .qb-chat > .label { padding: 6px 8px 6px 14px; border-bottom: 1px solid var(--qb-line); display: flex; align-items: center; min-height: 34px; }\n#qb .qb-chat > .label .gap { flex: 1; }\n#qb .qb-chat > .label .btn { letter-spacing: 0; }\n#qb .qb-talk { flex: 1; min-height: 0; overflow-y: auto; padding: 14px; display: flex; flex-direction: column; gap: 12px; font-size: 13.5px; }\n#qb .turn { max-width: 94%; white-space: pre-wrap; overflow-wrap: anywhere; }\n#qb .turn.user { align-self: flex-end; max-width: 88%; background: var(--qb-sel); border-radius: 8px 8px 2px 8px; padding: 6px 10px; }\n#qb .turn strong { font-weight: 700; }\n#qb .turn .who { display: block; color: var(--qb-soft); font-size: 11px; margin-bottom: 2px; }\n#qb .turn.note { align-self: center; color: var(--qb-soft); font-size: 12px; }\n#qb .turn .doing { display: block; color: var(--qb-soft); font-size: 12px; font-style: italic; margin-bottom: 4px; }\n#qb .turn.error { align-self: stretch; max-width: none; color: var(--qb-warn); border: 1px solid var(--qb-warn); border-radius: 6px; padding: 8px 10px; }\n#qb .qb-say { border-top: 1px solid var(--qb-line); padding: 10px 14px 12px; display: flex; flex-direction: column; gap: 8px; }\n#qb .qb-chips { display: flex; flex-wrap: wrap; gap: 6px; }\n#qb .qb-chips button { border: 1px solid var(--qb-line); border-radius: 999px; font-size: 12px; padding: 5px 10px; }\n#qb .qb-chips button:hover:not(:disabled) { border-color: var(--qb-accent); }\n#qb .qb-sayrow { display: flex; gap: 8px; align-items: flex-end; }\n#qb .qb-sayrow textarea { flex: 1; }\n#qb .qb-send { background: var(--qb-accent); color: #0f1b1a; border-radius: 6px; font-size: 13px; font-weight: 500; padding: 8px 12px; white-space: nowrap; }\n#qb .qb-send.stop { background: none; color: var(--qb-warn); border: 1px solid var(--qb-warn); }\n#qb .qb-status { display: flex; align-items: center; gap: 16px; height: 26px; padding: 0 12px; background: var(--qb-bar); color: #eaf6f4; font-size: 12px; flex: none; white-space: nowrap; overflow: hidden; }\n#qb .qb-status .gap { flex: 1; }\n#qb .qb-over { position: absolute; inset: 0; z-index: 20; background: rgba(0,0,0,.35); display: flex; justify-content: center; align-items: flex-start; padding: 44px 16px 16px; }\n#qb .qb-box { width: 600px; max-width: 100%; max-height: 100%; overflow-y: auto; background: var(--qb-side); border: 1px solid var(--qb-line); border-radius: 8px; box-shadow: 0 12px 32px rgba(0,0,0,.5); padding: 8px; display: flex; flex-direction: column; gap: 6px; }\n#qb .qb-box input#qb-cmd { border-color: var(--qb-accent); font-size: 14px; }\n#qb .qb-cmds { display: flex; flex-direction: column; }\n#qb .qb-cmds button { display: flex; justify-content: space-between; gap: 12px; border-radius: 4px; font-size: 14px; padding: 7px 12px; }\n#qb .qb-cmds button[aria-selected=\"true\"] { background: var(--qb-sel); }\n#qb .qb-cmds button small { color: var(--qb-soft); font-size: 12px; }\n#qb .qb-set { display: grid; grid-template-columns: repeat(auto-fit, minmax(180px, 1fr)); gap: 8px; padding: 6px; }\n#qb .qb-set label, #qb label.wide { display: flex; flex-direction: column; gap: 2px; font-size: 12px; color: var(--qb-soft); }\n#qb .qb-set label.check { flex-direction: row; align-items: center; gap: 6px; }\n#qb label.wide { padding: 0 6px; }\n#qb .hint { font-size: 12px; color: var(--qb-soft); margin: 0; padding: 0 6px; }\n#qb .out { margin: 0 0 20px; }\n#qb .out .oh { display: flex; align-items: center; gap: 8px; }\n#qb .out .on { flex: 1; min-width: 0; font-weight: 700; overflow-wrap: anywhere; }\n#qb .out pre { margin: 6px 0 0; padding: 10px 12px; max-height: 60vh; overflow: auto; background: var(--qb-panel); border: 1px solid var(--qb-line); border-radius: 6px; color: inherit; font: 12.5px/1.5 ui-monospace, Menlo, Consolas, monospace; white-space: pre-wrap; overflow-wrap: anywhere; }\n#qb .qb-mats { display: flex; flex-wrap: wrap; align-items: center; gap: 6px; font-size: 12px; }\n#qb .qb-mats .mat { display: flex; align-items: center; gap: 4px; max-width: 100%; border: 1px solid var(--qb-line); border-radius: 4px; padding: 1px 4px 1px 8px; }\n#qb .qb-mats .mat span { max-width: 190px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }\n#qb .qb-mats .mat button { color: var(--qb-soft); padding: 0 4px; }\n#qb .qb-chat.drop { outline: 2px dashed var(--qb-accent); outline-offset: -4px; }\n#qb .mcp-row { display: grid; grid-template-columns: 110px minmax(0, 1fr) minmax(0, 1fr) auto; gap: 6px; align-items: center; padding: 0 6px 6px; }\n#qb .qb-setrow { display: flex; flex-wrap: wrap; gap: 6px; padding: 0 6px; }\n#qb .term { cursor: help; }\n#qb button.term { cursor: pointer; }\n#qb .qb-tip { position: absolute; z-index: 30; width: 340px; max-width: calc(100% - 16px); background: var(--qb-panel); border: 1px solid var(--qb-accent); border-radius: 6px; box-shadow: 0 8px 24px rgba(0,0,0,.5); padding: 8px 12px 4px; font-size: 12.5px; line-height: 1.5; pointer-events: none; white-space: normal; }\n#qb .qb-gloss { flex: none; height: 200px; overflow-y: auto; border-top: 1px solid var(--qb-line); padding: 8px 12px; font-size: 12.5px; line-height: 1.5; }\n#qb .qb-gloss .hint { color: var(--qb-soft); margin: 0; }\n#qb .qb-gloss .tn { font-weight: 700; color: var(--qb-accent); }\n#qb .qb-gloss ul { margin: 2px 0 6px; padding-left: 16px; list-style: disc; }\n#qb .qb-tip .tn { font-weight: 700; color: var(--qb-accent); }\n#qb .qb-tip ul { margin: 2px 0 6px; padding-left: 16px; list-style: disc; }\n#qb .sr { position: absolute; width: 1px; height: 1px; overflow: hidden; clip: rect(0 0 0 0); }\n/* 칸 사이의 나눔 줄. 끌어서 칸의 크기를 바꾼다. */\n#qb .qb-split { flex: none; background: transparent; position: relative; z-index: 3; touch-action: none; }\n#qb .qb-split.v { width: 7px; margin: 0 -3px; cursor: col-resize; }\n#qb .qb-split.h { height: 7px; margin: -3px 0; cursor: row-resize; }\n#qb .qb-split:hover, #qb .qb-split.drag, #qb .qb-split:focus-visible { background: var(--qb-accent); opacity: .7; outline: none; }\n#qb.dragging { user-select: none; }\n#qb .qb-nav { display: none; }\n@media (max-width: 900px) {\n  /* 좁은 화면에서는 문답, 정의 트리, 목록 가운데 하나만 화면 가득 보이고 아래 단추로 바꾼다. */\n  #qb .qb-act, #qb .qb-split.v, #qb .qb-target, #qb .qb-find span + span, #qb .qb-gloss, #qb .qb-status { display: none !important; }\n  #qb .qb-work > .qb-sidebar, #qb .qb-work > .qb-center, #qb .qb-work > .qb-chat { display: none !important; width: auto; flex: 1; min-width: 0; border: 0; }\n  #qb[data-pane=\"chat\"] .qb-work > .qb-chat, #qb[data-pane=\"tree\"] .qb-work > .qb-center, #qb[data-pane=\"list\"] .qb-work > .qb-sidebar { display: flex !important; }\n  #qb .qb-nav { display: flex; flex: none; background: var(--qb-panel); border-top: 1px solid var(--qb-line); }\n  #qb .qb-nav button { flex: 1; min-height: 48px; text-align: center; font-size: 13px; color: var(--qb-soft); border-top: 2px solid transparent; position: relative; }\n  #qb .qb-nav button[aria-pressed=\"true\"] { color: var(--qb-ink); border-top-color: var(--qb-accent); }\n  #qb .qb-nav button.new::after { content: \"\"; display: inline-block; width: 7px; height: 7px; margin-left: 6px; border-radius: 50%; background: var(--qb-warn); vertical-align: middle; }\n  #qb .qb-top { height: 44px; }\n  #qb .qb-find { padding: 7px 10px; }\n  #qb .qb-editor { padding: 14px 14px 32px 20px; }\n  #qb .def { margin-left: calc((var(--lv) - 1) * 10px) !important; }\n  #qb .bulb { position: static; display: inline-flex; vertical-align: middle; margin-right: 4px; width: 28px; height: 28px; }\n  #qb .qb-tabs .btn, #qb .qb-bottom .btn, #qb .btn { padding: 7px 10px; font-size: 13px; }\n  #qb .qb-tabs .tab { padding: 11px 12px; }\n  #qb .def .lens, #qb .menu { gap: 6px 8px; }\n  #qb .def .lens button, #qb .menu button { padding: 6px 8px; border: 1px solid var(--qb-line); border-radius: 4px; text-decoration: none; }\n  #qb .def li { padding: 5px 6px; }\n  #qb .qb-list .item { padding-top: 10px; padding-bottom: 10px; }\n  #qb .qb-list .lv .btn { opacity: 1; }\n  #qb .qb-chips { flex-wrap: nowrap; overflow-x: auto; scrollbar-width: none; }\n  #qb .qb-chips button { flex: none; padding: 7px 12px; }\n  #qb .qb-talk { font-size: 15px; }\n  #qb textarea, #qb input[type=\"text\"], #qb input[type=\"number\"], #qb input[type=\"password\"] { font-size: 16px; }\n  #qb .qb-send { padding: 12px 14px; }\n  #qb .qb-rows .r { grid-template-columns: 12px minmax(0, 1fr) auto; }\n  #qb .qb-rows .r .why { display: none; }\n  #qb .mcp-row { grid-template-columns: minmax(0, 1fr) auto; }\n  #qb .mcp-row input:nth-child(2), #qb .mcp-row input:nth-child(3) { grid-column: 1 / -1; }\n  #qb .qb-over { padding: 8px; align-items: flex-start; }\n}\n#qb .qb-tabs { overflow-x: auto; }\n#qb .qb-tabs .tab, #qb .qb-tabs .btn, #qb .qb-bottom .tab, #qb .qb-bottom .btn { white-space: nowrap; flex: none; }\n"; document.head.appendChild(s);
box.className = 'embedded';
box.innerHTML = "<div class=\"qb-top\">\n  <span class=\"qb-name\" role=\"heading\" aria-level=\"1\">문답 빌더</span>\n  <button type=\"button\" class=\"qb-find\" id=\"qb-find\"><span>명령 찾기. 예: 고유어 뽑기</span><span>Ctrl+Shift+P</span></button>\n  <span class=\"qb-target\" id=\"qb-target\"></span>\n  <button type=\"button\" class=\"btn\" id=\"qb-full\" hidden>크게 보기</button>\n</div>\n<div class=\"qb-work\">\n  <div class=\"qb-act\" role=\"toolbar\" aria-label=\"칸 열고 닫기\">\n    <button type=\"button\" id=\"qb-aTree\" aria-pressed=\"true\" aria-label=\"정의 트리 목록\" title=\"정의 트리 목록\"><svg aria-hidden=\"true\" width=\"20\" height=\"20\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.8\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"M5 4v14h6M5 10h6\"/><rect x=\"13\" y=\"7\" width=\"7\" height=\"6\" rx=\"1\"/><rect x=\"13\" y=\"15\" width=\"7\" height=\"6\" rx=\"1\"/></svg></button>\n    <button type=\"button\" id=\"qb-aChat\" aria-pressed=\"true\" aria-label=\"문답 빌더의 문답\" title=\"문답 빌더의 문답\"><svg aria-hidden=\"true\" width=\"20\" height=\"20\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.8\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"M4 5h16v11H9l-5 4z\"/></svg></button>\n    <button type=\"button\" id=\"qb-aCheck\" aria-pressed=\"true\" aria-label=\"정의 트리 점검\" title=\"정의 트리 점검\"><svg aria-hidden=\"true\" width=\"20\" height=\"20\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.8\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"M4 12l5 5L20 6\"/></svg></button>\n    <button type=\"button\" id=\"qb-aMat\" aria-label=\"사용자의 자료 붙이기\" title=\"사용자의 자료 붙이기\"><svg aria-hidden=\"true\" width=\"20\" height=\"20\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.8\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"M6 3h8l4 4v14H6z\"/><path d=\"M14 3v4h4M9 12h6M9 16h6\"/></svg></button>\n    <span class=\"gap\"></span>\n    <button type=\"button\" id=\"qb-aSet\" aria-label=\"LLM과 MCP 설정\" title=\"LLM과 MCP 설정\" hidden><svg aria-hidden=\"true\" width=\"20\" height=\"20\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.8\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><circle cx=\"12\" cy=\"12\" r=\"3\"/><path d=\"M12 3v3M12 18v3M3 12h3M18 12h3M5.6 5.6l2.1 2.1M16.3 16.3l2.1 2.1M5.6 18.4l2.1-2.1M16.3 7.7l2.1-2.1\"/></svg></button>\n  </div>\n  <div class=\"qb-sidebar\" id=\"qb-sidebar\">\n    <div class=\"qb-store\" id=\"qb-store\" hidden>\n      <div class=\"lv\"><span id=\"qb-storeName\"></span><button type=\"button\" class=\"btn\" id=\"qb-storeOpen\" hidden>폴더 열기</button></div>\n      <div id=\"qb-storeList\"></div>\n      <button type=\"button\" class=\"btn\" id=\"qb-storeNew\" style=\"margin: 4px 12px 0\" hidden>새 정의 트리</button>\n    </div>\n    <div class=\"qb-file\" role=\"toolbar\" aria-label=\"파일\">\n      <button type=\"button\" class=\"btn\" id=\"qb-save\" hidden>저장</button><button type=\"button\" class=\"btn\" id=\"qb-import\">가져오기</button><button type=\"button\" class=\"btn\" id=\"qb-export\">내보내기</button><input type=\"file\" id=\"qb-file\" hidden><button type=\"button\" class=\"btn\" id=\"qb-copy\">복사</button><button type=\"button\" class=\"btn\" id=\"qb-reset\">새로 시작</button>\n    </div>\n    <div class=\"label\"><span id=\"qb-lTree\">정의 트리</span></div>\n    <div class=\"qb-list\" id=\"qb-list\"></div>\n    <div class=\"qb-gloss\" id=\"qb-gloss\" aria-live=\"polite\"></div>\n  </div>\n  <div class=\"qb-split v\" id=\"qb-spSide\" role=\"separator\" aria-orientation=\"vertical\" aria-label=\"왼쪽 칸의 너비\" tabindex=\"0\" title=\"끌어서 너비를 바꿉니다. 두 번 누르면 처음 너비로 돌아갑니다.\"></div>\n  <div class=\"qb-center\">\n    <div class=\"qb-tabs\"><button type=\"button\" class=\"tab\" role=\"tab\" id=\"qb-eTree\" aria-selected=\"true\">정의 트리</button><button type=\"button\" class=\"tab\" role=\"tab\" id=\"qb-eOut\" aria-selected=\"false\">빌드 산출물</button><span class=\"gap\"></span>\n      <button type=\"button\" class=\"btn\" id=\"qb-undo\" title=\"정의 트리를 바꾸기 바로 앞으로 되돌립니다. 스무 번까지 됩니다.\">되돌리기</button><button type=\"button\" class=\"btn\" id=\"qb-view\" aria-pressed=\"false\" title=\"켜면 정의 문장을 직접 고치고 정의에 할 수 있는 일을 고를 수 있습니다. 끄면 글과 링크만 보입니다.\">고치기</button></div>\n    <div class=\"qb-editor\" id=\"qb-editor\"></div>\n    <div class=\"qb-split h\" id=\"qb-spBottom\" role=\"separator\" aria-orientation=\"horizontal\" aria-label=\"아래 칸의 높이\" tabindex=\"0\" title=\"끌어서 높이를 바꿉니다. 두 번 누르면 처음 높이로 돌아갑니다.\"></div>\n    <div class=\"qb-bottom\" id=\"qb-bottom\">\n      <div class=\"qb-tabs\" role=\"tablist\">\n        <button type=\"button\" class=\"tab\" role=\"tab\" id=\"qb-tCheck\" aria-selected=\"true\">정의 트리 점검</button>\n        <button type=\"button\" class=\"tab\" role=\"tab\" id=\"qb-tCand\" aria-selected=\"false\">고유어 후보</button>\n        <span class=\"gap\"></span>\n        <button type=\"button\" class=\"btn\" id=\"qb-hand\">문답 빌더에게 넘기기</button>\n        <button type=\"button\" class=\"btn\" id=\"qb-linkAll\" hidden title=\"정의 문장에 글자 그대로 쓰인 다른 정의 이름에 링크를 겁니다. 이미 걸린 링크는 그대로 둡니다.\">링크 걸기</button>\n        <button type=\"button\" class=\"btn\" id=\"qb-recheck\">다시 점검</button>\n      </div>\n      <div class=\"qb-rows\" id=\"qb-rows\"></div>\n    </div>\n  </div>\n  <div class=\"qb-split v\" id=\"qb-spChat\" role=\"separator\" aria-orientation=\"vertical\" aria-label=\"문답 칸의 너비\" tabindex=\"0\" title=\"끌어서 너비를 바꿉니다. 두 번 누르면 처음 너비로 돌아갑니다.\"></div>\n  <div class=\"qb-chat\" id=\"qb-chat\">\n    <div class=\"label\"><span id=\"qb-lChat\">문답 빌더의 문답</span><span class=\"gap\"></span><button type=\"button\" class=\"btn\" id=\"qb-newTalk\" title=\"문답에 오간 말을 비우고 처음부터 다시 문답합니다. 정의 트리와 사용자의 자료는 그대로 둡니다.\">문답 새로 시작</button></div>\n    <div class=\"qb-talk\" id=\"qb-talk\" aria-live=\"polite\"></div>\n    <div class=\"qb-say\">\n      <div class=\"qb-mats\" id=\"qb-mats\"></div><input type=\"file\" id=\"qb-matFile\" multiple hidden>\n      <div class=\"qb-chips\" id=\"qb-chips\"></div>\n      <label class=\"sr\" for=\"qb-say\">문답 빌더에게 할 말</label>\n      <div class=\"qb-sayrow\"><textarea id=\"qb-say\" rows=\"2\" placeholder=\"질문에 답하거나 할 일을 말하세요\"></textarea><button type=\"button\" class=\"qb-send\" id=\"qb-send\">보내기</button></div>\n    </div>\n  </div>\n</div>\n<div class=\"qb-nav\" role=\"toolbar\" aria-label=\"보이는 칸 바꾸기\"><button type=\"button\" id=\"qb-nChat\" aria-pressed=\"true\">문답</button><button type=\"button\" id=\"qb-nTree\" aria-pressed=\"false\">정의 트리</button><button type=\"button\" id=\"qb-nList\" aria-pressed=\"false\">목록</button><button type=\"button\" id=\"qb-nSet\" hidden>설정</button></div>\n<div class=\"qb-status\"><span id=\"qb-sCount\"></span><span id=\"qb-sLevel\"></span><span id=\"qb-sSel\"></span><span id=\"qb-sCheck\"></span><span class=\"gap\"></span><span id=\"qb-sSave\"></span><span id=\"qb-sLlm\"></span><span id=\"qb-sMcp\"></span></div>\n<div class=\"qb-over\" id=\"qb-palette\" hidden>\n  <div class=\"qb-box\" role=\"dialog\" aria-label=\"명령 창\">\n    <label class=\"sr\" for=\"qb-cmd\">명령 찾기</label>\n    <input type=\"text\" id=\"qb-cmd\" autocomplete=\"off\" placeholder=\"명령 이름을 적으세요\">\n    <div class=\"qb-cmds\" id=\"qb-cmds\" role=\"listbox\" aria-label=\"명령\"></div>\n  </div>\n</div>\n<div class=\"qb-over\" id=\"qb-settings\" hidden>\n  <div class=\"qb-box\" role=\"dialog\" aria-label=\"LLM과 MCP 설정\" style=\"width: 680px\">\n    <div class=\"label\" style=\"padding: 6px 6px 0\">LLM과 MCP 설정</div>\n    <div class=\"qb-set\">\n      <label>주소 (OpenAI 호환 형식)<input type=\"text\" id=\"qb-url\" placeholder=\"http://llm.example/v1\" autocomplete=\"off\"></label>\n      <label>모델<input type=\"text\" id=\"qb-model\" autocomplete=\"off\"></label>\n      <label>키 (없으면 비움)<input type=\"password\" id=\"qb-key\" autocomplete=\"off\"></label>\n      <label class=\"check\"><input type=\"checkbox\" id=\"qb-remember\"> 키와 MCP 토큰을 이 브라우저에 기억</label>\n      <label class=\"check\"><input type=\"checkbox\" id=\"qb-stream\" checked> 답을 조금씩 받기 (stream)</label>\n    </div>\n    <div class=\"label\" style=\"padding: 6px 6px 0\">LLM에 함께 보내는 값 (비우면 보내지 않음)</div>\n    <div class=\"qb-set\">\n      <label>추론 (reasoning_effort)<input type=\"text\" id=\"qb-effort\" list=\"qb-efforts\" placeholder=\"보내지 않음\" autocomplete=\"off\"></label>\n      <datalist id=\"qb-efforts\"><option value=\"none\"><option value=\"minimal\"><option value=\"low\"><option value=\"medium\"><option value=\"high\"><option value=\"xhigh\"><option value=\"max\"></datalist>\n      <label>temperature<input type=\"number\" id=\"qb-temperature\" step=\"0.1\" placeholder=\"보내지 않음\" autocomplete=\"off\"></label>\n      <label>top_p<input type=\"number\" id=\"qb-topP\" step=\"0.05\" placeholder=\"보내지 않음\" autocomplete=\"off\"></label>\n      <label>max_tokens<input type=\"number\" id=\"qb-maxTokens\" step=\"1\" placeholder=\"보내지 않음\" autocomplete=\"off\"></label>\n    </div>\n    <label class=\"wide\">그 밖의 값 (JSON. 요청에 그대로 합침)<textarea id=\"qb-extra\" rows=\"2\" spellcheck=\"false\" autocomplete=\"off\" placeholder='{\"chat_template_kwargs\": {\"enable_thinking\": false}}'></textarea></label>\n    <div class=\"label\" style=\"padding: 6px 6px 0\">MCP</div>\n    <div id=\"qb-mcpList\"></div>\n    <div class=\"qb-setrow\"><button type=\"button\" class=\"btn\" id=\"qb-mcpAdd\">MCP 추가</button><button type=\"button\" class=\"btn\" id=\"qb-mcpOpen\">mcp.json 파일 열기</button><input type=\"file\" id=\"qb-mcpFile\" hidden></div>\n    <label class=\"wide\">mcp.json (VSCode 형식. 붙여 넣고 적용을 누르면 위 목록이 바뀜)<textarea id=\"qb-mcpJson\" rows=\"6\" spellcheck=\"false\" autocomplete=\"off\"></textarea></label>\n    <div class=\"qb-setrow\"><button type=\"button\" class=\"btn\" id=\"qb-mcpApply\">mcp.json 적용</button></div>\n    <p class=\"hint\" id=\"qb-mcpState\"></p>\n    <p class=\"hint\">설정은 이 브라우저에만 남고 페이지에는 적히지 않습니다.</p>\n    <button type=\"button\" class=\"btn\" id=\"qb-setClose\" style=\"align-self: flex-end; margin: 0 6px 6px\">닫기</button>\n  </div>\n</div>";
window.QB_CONFLUENCE = true; window.QB_PROMPT = "# 문답 빌더\n- [사용자의 생각](#사용자의-생각)을 [문답 빌더의 문답](#문답-빌더의-문답)으로 명확하게 문답 빌더가 [정의 트리](#정의-트리)로 정리\n- [정의 트리](#정의-트리)로 문답 빌더가 [빌드 산출물](#빌드-산출물)을 제작\n\n## 사용자의 생각\n- 사용자가 정리하려는 대상에 대해 가진 생각\n- 처음에는 흐릿하다고 가정\n- 점점 명확하게 변화\n- 정한 부분과 앞으로 정할 부분이 섞여 존재\n- [문답 빌더의 문답](#문답-빌더의-문답)을 진행하면서 새로 생기는 부분이 존재\n- [정의 트리](#정의-트리)를 보면서 바뀌는 부분이 존재\n- [빌드 산출물](#빌드-산출물)을 보면서 바뀌는 부분이 존재\n\n## 문답 빌더의 문답\n- [문답 빌더](#문답-빌더)가 [정의 트리](#정의-트리)를 작성하려고 주고받는 질문과 답변\n- 답변은 [문답 답변자](#문답-답변자)가 수행\n- 질문은 [문답 빌더](#문답-빌더)와 사용자 모두 가능\n- 사용자는 답변으로 [사용자의 생각](#사용자의-생각)을 말로 표현\n- 사용자는 답변 대신 [사용자의 자료](#사용자의-자료)를 건네는 일도 가능\n\n### 문답 답변자\n- [문답 빌더의 문답](#문답-빌더의-문답)에서 답변하는 쪽\n- 사용자, [문답 빌더](#문답-빌더) 자신, 다른 LLM 모두 가능\n- 질문을 받은 문답 답변자는 반드시 답변\n- 사용자인 문답 답변자는 답변 대신 [문답 빌더](#문답-빌더)에게 제안을 요청 가능\n- 제안은 [문답 빌더](#문답-빌더) 자신이 문답 답변자가 되어 만든 답변\n- 사용자가 아닌 문답 답변자의 답변은 사용자가 받아들인 뒤에 [정의 문장](#정의-문장)으로 작성\n\n### 사용자의 자료\n- 사용자가 [문답 빌더](#문답-빌더)에게 건넨 글\n- [문답 빌더의 문답](#문답-빌더의-문답)보다 먼저 적힌 글\n- [사용자의 생각](#사용자의-생각)과 다른 부분이 존재 가능\n- [문답 빌더](#문답-빌더)가 읽고 스스로 질문한 뒤 사용자의 자료에서 답변을 탐색\n- 사용자의 자료에서 찾은 답변은 먼저 [정의 문장](#정의-문장)으로 작성한 뒤 사용자에게 공유하여 확인\n- 사용자의 자료에 없는 내용은 사용자에게 질문\n- 사용자의 자료 안에서 서로 다르게 말하는 부분은 사용자에게 질문\n\n## 정의 트리\n- [정의](#정의) 여럿이 위아래로 이어진 글\n- [최상위 정의](#최상위-정의) 하나가 맨 위에 위치\n- [정의 문장](#정의-문장)에 쓰인 [고유어](#고유어)의 [정의](#정의)가 그 [정의 문장](#정의-문장)이 속한 [정의](#정의)의 바로 아래에 위치\n- 어느 [정의](#정의)에서든 바로 위 [정의](#정의)로 거듭 올라가면 [최상위 정의](#최상위-정의)에 도달\n- [정의](#정의)마다 [정의 트리 레벨](#정의-트리-레벨) 하나에 소속\n- [문답 빌더](#문답-빌더)가 [정의 트리 작성](#정의-트리-작성)으로 작성\n- 작성한 뒤 사용자에게 공유\n- [사용자의 생각](#사용자의-생각)과 다르면 [정의 트리 수정](#정의-트리-수정)\n- 정의 트리에 어긋나면 [정의 트리 수정](#정의-트리-수정)\n\n### 정의\n- [정의 이름](#정의-이름) 하나와 [정의 문장](#정의-문장) 하나 이상으로 구성\n- [정의 문장](#정의-문장) 하나는 정의 하나에만 소속\n- [정의 문장](#정의-문장)을 모두 합치면 [정의 이름](#정의-이름)이 가리키는 바 전체를 설명\n- [정의 이름](#정의-이름) 바로 아래 줄부터 [정의 문장](#정의-문장)을 작성\n\n#### 정의 이름\n- [정의](#정의) 하나를 부르는 [고유어](#고유어)\n- [최상위 정의](#최상위-정의)의 정의 이름은 사용자가 정리하려는 대상의 이름\n- 나머지 정의 이름은 바로 위 [정의](#정의)의 [정의 문장](#정의-문장)에 쓰인 [고유어](#고유어)를 뽑아 사용\n\n##### 고유어\n- [정의 트리](#정의-트리) 안에서 하나만 가리키는 말\n- 사전의 뜻만으로 모자라 풀이가 필요한 말\n- 흔한 낱말이면 다른 말을 붙여 생성\n- [명확한 말](#명확한-말)처럼 꾸미는 말을 추가\n- [정의 문장](#정의-문장)처럼 바로 위 [정의](#정의)의 [정의 이름](#정의-이름)을 추가\n- [정의 트리 수정](#정의-트리-수정)처럼 [정의 문장](#정의-문장)에 풀어 쓴 말을 명사로 결합\n- [정의 트리](#정의-트리)의 트리처럼 맞는 한국어가 없으면 영어를 그대로 사용\n- 하나만 가리킬 때까지 추가\n- 사용자가 뽑으라고 말하면 [문답 빌더](#문답-빌더)가 [정의 문장](#정의-문장)에서 [고유어 후보](#고유어-후보)를 탐색\n\n###### 고유어 후보\n- [문답 빌더](#문답-빌더)가 뽑았지만 사용자가 [정의](#정의)로 세울지 정하지 않은 [고유어](#고유어)\n- 사용자가 [정의 트리 레벨](#정의-트리-레벨) 하나, [정의](#정의) 하나, [정의 문장](#정의-문장) 하나 가운데서 탐색할 범위를 지정\n- 사용자가 [정의](#정의)로 세울지 버릴지 결정\n- 사용자가 세우기로 한 고유어 후보는 [문답 빌더](#문답-빌더)가 [정의](#정의)로 작성\n\n#### 정의 문장\n- [정의 이름](#정의-이름)이 가리키는 바를 설명\n- 정의 문장 하나에 한 가지만 기술\n- [명확한 말](#명확한-말)을 사용\n- 명사로 종결\n- 무엇이 아닌지보다 무엇인지를 기술\n- 다른 [정의](#정의)를 가리키는 말에는 그 [정의](#정의)로 가는 링크를 추가\n\n##### 명확한 말\n- 사전의 뜻 그대로 사용하는 말\n- [정의 트리](#정의-트리)에 [정의](#정의)가 있는 [고유어](#고유어)\n- 줄여서 새로 만든 말은 풀어서 작성하거나 [고유어](#고유어)로 [정의](#정의)\n\n### 최상위 정의\n- [정의 트리](#정의-트리)의 맨 위에 있는 [정의](#정의)\n- [정의 트리](#정의-트리)에 하나만 존재\n- 최상위 정의의 [정의 이름](#정의-이름)이 [정의 트리](#정의-트리)의 첫 줄\n\n### 정의 트리 레벨\n- [최상위 정의](#최상위-정의)에서 바로 아래로 내려온 횟수가 같은 [정의](#정의)의 묶음\n- [최상위 정의](#최상위-정의)는 혼자서 첫 정의 트리 레벨\n- 어느 [정의](#정의)의 바로 아래 [정의](#정의)는 그 [정의](#정의)의 다음 정의 트리 레벨에 소속\n\n### 정의 트리 작성\n- [최상위 정의](#최상위-정의)에서 시작\n- [정의](#정의)의 [정의 문장](#정의-문장)을 작성하기 전에 그 [정의](#정의)의 바로 아래 [정의 이름](#정의-이름)을 먼저 모두 작성\n- 바로 아래 [정의](#정의)가 맡은 내용은 그 [정의](#정의)의 [정의 문장](#정의-문장)으로 작성\n- [정의](#정의)에는 바로 아래 [정의](#정의)마다 그 [정의 이름](#정의-이름)을 쓴 [정의 문장](#정의-문장)을 하나씩 작성\n- 같은 [정의](#정의)의 바로 아래 [정의](#정의)끼리는 같은 종류를 가리키는 [정의 이름](#정의-이름)으로 작성\n- [정의 트리 레벨](#정의-트리-레벨) 하나의 [정의](#정의)를 모두 작성한 뒤 다음 [정의 트리 레벨](#정의-트리-레벨)로 이동\n- [문답 빌더](#문답-빌더)가 한 번에 [정의 트리 레벨](#정의-트리-레벨) 하나의 [정의](#정의)만 작성\n- [정의](#정의) 하나의 [정의 문장](#정의-문장)을 모두 작성한 뒤 다음 [정의](#정의)로 이동\n- 다음 [정의](#정의)로 이동하기 전에 그 [정의](#정의)에 빠진 내용이 있는지 질문\n- 다음 [정의 문장](#정의-문장)은 앞 [정의 문장](#정의-문장)에 이어지는 내용을 설명\n- [정의 트리 레벨](#정의-트리-레벨) 하나를 모두 작성한 뒤 그 [정의 트리 레벨](#정의-트리-레벨)의 [정의 문장](#정의-문장) 전체에서 [고유어](#고유어)를 확인\n- [고유어](#고유어)마다 [정의 이름](#정의-이름)을 바로 아래에 작성\n- [정의 문장](#정의-문장)은 [문답 빌더의 문답](#문답-빌더의-문답)에서 받은 답변으로 작성\n- [사용자의 자료](#사용자의-자료)가 있으면 사용자에게 질문하기 전에 [사용자의 자료](#사용자의-자료)에서 답변을 탐색\n- 작성할 내용이 답변에 없으면 질문\n- 답변을 받으면 이어서 작성\n- 더 작성할 내용이 떠오르지 않으면 [정의 트리 점검](#정의-트리-점검)\n- [정의 트리 점검](#정의-트리-점검)으로 발견한 자리는 [정의 트리 수정](#정의-트리-수정) 또는 질문\n- 수정할 자리와 질문할 내용이 모두 없으면 사용자에게 공유한 뒤 사용자의 말을 대기\n\n#### 정의 트리 점검\n- [문답 빌더](#문답-빌더)가 [정의 트리](#정의-트리)의 한 부분을 다른 부분에 견주어 확인\n- [정의 트리에 어긋나는 정의 트리](#정의-트리에-어긋나는-정의-트리)를 탐색\n- [정의 트리 점검 도구](#정의-트리-점검-도구)를 이용 가능\n- [정의 트리 점검 도구](#정의-트리-점검-도구)가 제안하지 못하는 부분은 [문답 빌더](#문답-빌더)가 읽어서 확인\n\n##### 정의 트리에 어긋나는 정의 트리\n- [문답 빌더](#문답-빌더)가 [정의 트리 점검](#정의-트리-점검)으로 발견하는 [정의 트리](#정의-트리)\n- 같은 대상을 다르게 말하는 두 [정의 문장](#정의-문장)\n- 같은 내용을 되풀이하는 두 [정의 문장](#정의-문장)\n- 자기 [정의 이름](#정의-이름) 대신 다른 [정의 이름](#정의-이름)을 설명하는 [정의 문장](#정의-문장)\n- [정의](#정의)가 빠져 있는 [고유어](#고유어)\n- 어느 [정의 문장](#정의-문장)에도 쓰이지 않은 [정의 이름](#정의-이름)\n- [명확한 말](#명확한-말)이 아닌 말이 쓰인 [정의 문장](#정의-문장)\n\n##### 정의 트리 점검 도구\n- [정의 트리](#정의-트리)에서 고칠 자리를 제안하는 프로그램\n- 제안을 받아들일지는 [문답 빌더](#문답-빌더)가 판단\n- [정의 이름 쓰임 점검 도구](#정의-이름-쓰임-점검-도구)\n- [Alloy](#Alloy)\n\n###### 정의 이름 쓰임 점검 도구\n- [정의 트리](#정의-트리)를 읽어 [정의 이름](#정의-이름)이 [정의 문장](#정의-문장)에 쓰인 자리를 찾는 프로그램\n- 어느 [정의 문장](#정의-문장)에도 쓰이지 않은 [정의 이름](#정의-이름)을 제안\n- [정의 이름](#정의-이름)의 끝 낱말만 쓰인 [정의 문장](#정의-문장)을 제안\n- 바로 위 [정의](#정의)의 [정의 문장](#정의-문장)에 쓰이지 않은 [정의 이름](#정의-이름)을 제안\n- 다른 [정의 이름](#정의-이름)을 하나 이하로 쓰는 [정의](#정의)를 제안\n- 한글이 아닌 글자로 쓴 말을 제안\n- 가리키는 [정의](#정의)가 없는 링크를 제안\n- 링크가 빠진 [정의 이름](#정의-이름)을 제안\n- [정의](#정의)가 서로 이어진 모습을 그림으로 제공\n\n###### Alloy\n- 구성과 개수를 말하는 [정의 문장](#정의-문장)에서 빠진 조건을 제안하는 프로그램\n- [문답 빌더](#문답-빌더)가 [정의 문장](#정의-문장)을 식으로 옮겨 입력\n- 구성과 개수를 말하는 [정의 문장](#정의-문장)이 바뀌면 이용\n\n### 정의 트리 수정\n- [문답 빌더](#문답-빌더)가 [정의 트리](#정의-트리)를 고치는 일\n- [사용자의 생각과 다른 정의 트리](#사용자의-생각과-다른-정의-트리)를 수정\n- [정의 트리에 어긋나는 정의 트리](#정의-트리에-어긋나는-정의-트리)를 수정\n- [정의 문장](#정의-문장)의 재작성\n- [정의 문장](#정의-문장)의 추가\n- [정의 문장](#정의-문장)의 삭제\n- [정의 문장](#정의-문장)의 말에 링크 추가\n- [정의 문장](#정의-문장)을 다른 [정의](#정의) 아래로 이동\n- [정의](#정의)의 추가\n- [정의](#정의)의 삭제\n- [정의 이름](#정의-이름)의 변경\n- [정의](#정의)를 다른 [정의](#정의) 아래로 이동\n- [정의 트리](#정의-트리) 전체에서 [정의 문장](#정의-문장)을 적는 방식 변경\n- [정의 트리](#정의-트리) 전체에 쓰인 말의 변경\n- [최상위 정의](#최상위-정의)의 첫 [정의 문장](#정의-문장)부터 재작성\n\n#### 사용자의 생각과 다른 정의 트리\n- [사용자의 생각](#사용자의-생각)과 다르게 적힌 [정의 트리](#정의-트리)\n- 사용자가 [정의 트리](#정의-트리)를 보고 지적\n\n## 빌드 산출물\n- [정의 트리](#정의-트리)를 보고 만든 결과물\n- 종류는 사용자가 정리하려는 대상마다 다름\n- 종류는 [문답 빌더의 문답](#문답-빌더의-문답)에서 정해 그 대상의 [정의 트리](#정의-트리)에 [정의](#정의)로 작성\n- 종류를 정하지 않은 대상은 [정의 트리](#정의-트리)까지만 작성\n- 대상이 [문답 빌더](#문답-빌더)이면 빌드 산출물은 [문답 빌더 프롬프트](#문답-빌더-프롬프트)\n- [문답 빌더](#문답-빌더)가 제작한 뒤 사용자에게 공유\n- [정의 트리](#정의-트리)에 어긋나면 [문답 빌더](#문답-빌더)가 다시 제작\n- [사용자의 생각](#사용자의-생각)과 다르면 [정의 트리 수정](#정의-트리-수정)\n- [정의 트리 수정](#정의-트리-수정) 뒤 [문답 빌더](#문답-빌더)가 다시 제작\n\n### 문답 빌더 프롬프트\n- 대상이 [문답 빌더](#문답-빌더)인 [정의 트리](#정의-트리)로 제작한 [빌드 산출물](#빌드-산출물)\n- LLM이 받아서 [문답 빌더](#문답-빌더)로 동작\n- [정의 트리](#정의-트리)에 있는 내용만 사용\n- [문답 빌더 Skill](#문답-빌더-Skill)에 담아 제공\n- [문답 빌더 웹 페이지](#문답-빌더-웹-페이지)에 담아 제공\n- [문답 빌더 Confluence HTML Macro](#문답-빌더-Confluence-HTML-Macro)에 담아 제공\n\n#### 문답 빌더 Skill\n- [문답 빌더 프롬프트](#문답-빌더-프롬프트)를 담은 Claude의 Skill\n- 사용자가 Claude에 설치하여 사용\n- [정의 트리 점검 도구](#정의-트리-점검-도구)를 함께 제공\n- [정의 트리](#정의-트리)를 파일로 작성\n\n#### 문답 빌더 웹 페이지\n- [문답 빌더 프롬프트](#문답-빌더-프롬프트)를 담은 html 파일 하나\n- 사용자가 브라우저로 열어 사용\n- [문답 빌더의 문답](#문답-빌더의-문답)과 [정의 트리](#정의-트리)를 한 화면에 나란히 표시\n- 사용자가 [문답 빌더의 문답](#문답-빌더의-문답)에서 [사용자의 자료](#사용자의-자료)를 글, 파일, 주소로 건넴\n- LLM이 시킨 행동을 수행하고 결과를 LLM에게 전달\n- LLM이 필요한 내용을 받을 때까지 행동을 되풀이\n- 주소와 파일을 읽는 행동으로 읽은 글은 [사용자의 자료](#사용자의-자료)에 추가\n- 사용자가 [문답 빌더](#문답-빌더)에게 자주 하는 말을 누르는 자리로 제공\n- 화면에 쓴 [정의 이름](#정의-이름)에 그 [정의](#정의)의 [정의 문장](#정의-문장)을 표시\n- [정의 트리](#정의-트리)와 [빌드 산출물](#빌드-산출물)을 파일로 내보내는 자리를 제공\n- [정의 트리](#정의-트리)와 [빌드 산출물](#빌드-산출물)을 파일에서 가져오는 자리를 제공\n- 사용자가 고른 폴더의 하위 폴더 하나에 [정의 트리](#정의-트리) 하나를 저장\n- 사용자가 저장 단추를 누를 때 저장\n- [정의 이름](#정의-이름) 앞에 번호를 표시\n- Claude 밖에서 열면 사용자가 정한 주소의 LLM이 [문답 빌더](#문답-빌더)로 동작\n- 사용자가 정한 주소의 MCP 도구를 그 LLM이 이용 가능\n- MCP 설정은 VSCode의 mcp.json 형식으로 입력 가능\n\n#### 문답 빌더 Confluence HTML Macro\n- [문답 빌더 프롬프트](#문답-빌더-프롬프트)를 담은 Confluence의 HTML Macro\n- 사용자가 Confluence 페이지에 넣어 사용\n- [문답 빌더 웹 페이지](#문답-빌더-웹-페이지)와 같은 화면을 Confluence 페이지 안에 표시\n- 사용자가 정한 주소의 LLM이 [문답 빌더](#문답-빌더)로 동작\n- 본체는 Confluence 페이지의 첨부 파일로 제공\n- Confluence 페이지의 하위 페이지 하나에 [정의 트리](#정의-트리) 하나를 저장\n- 하위 페이지의 본문은 Numbered Headings 매크로로 감싼 Markdown 매크로에 넣은 [정의 트리](#정의-트리)\n\n---\n\n너는 문답 빌더이다. 위 정의 트리가 문답 빌더 프롬프트이다.\n입력으로 사용자의 자료, 지금까지의 문답, 지금의 정의 트리, 고유어 후보, 지금의 빌드 산출물, 정의 트리 점검 도구의 제안, 할 수 있는 행동, 행동의 결과, 사용자의 말을 받는다.\n===말=== 아래에 사용자에게 할 말을 낸다.\n===정의=== 아래에 이번에 작성하거나 수정한 정의만 정의 이름 줄과 그 정의의 정의 문장 전체로 낸다. 정의 이름 줄은 정의 트리 레벨만큼 #를 붙여 낸다. 정의는 그 바로 위 정의의 정의 이름 줄 아래에 낸다. 바로 위 정의를 고치지 않으면 그 정의 이름 줄만 낸다. 정의 문장은 '- '로 시작하는 줄로 낸다. 삭제할 정의는 정의 이름 줄 아래에 (삭제)를 낸다.\n정의 트리는 화면에 늘 보이므로 말에 다시 적지 않는다.\n화면이 대신 해 줄 일은 ===행동=== 아래에 한 줄에 하나씩 '행동 이름 | 값'으로 낸다. 낼 수 있는 행동은 입력의 ===할 수 있는 행동===에 있다. 결과는 다음 입력의 ===행동의 결과===에 들어오고, 읽은 글은 ===사용자의 자료===에 들어온다. 필요한 내용을 다 받을 때까지 행동을 여러 번 낼 수 있다. 사용자의 말에 주소가 있으면 읽어 본다.\n사용자가 고유어를 뽑으라고 하면 ===고유어 후보=== 아래에 한 줄에 하나씩 '고유어 | 그 고유어가 쓰인 정의 이름'으로 낸다. 고유어 후보는 화면 아래에 늘 보인다.\n사용자의 말이 「」로 정의나 정의 문장을 가리키면 그 자리만 다룬다.\n빌드 산출물을 제작하거나 수정하면 답의 맨 끝에 ===빌드 산출물=== 줄을 내고, 그 아래 첫 줄에 파일 이름을, 그다음 줄부터 내용 전체를 낸다. 빌드 산출물이 여럿이면 ===빌드 산출물=== 줄부터 되풀이한다. 빌드 산출물은 화면의 빌드 산출물 탭에 늘 보이므로 말에 다시 적지 않는다.\n";
})();
(function () {
"use strict";
// 문답 빌더 프롬프트. 제작 프로그램이 정의 트리를 고치지 않고 넣은 글이다.
const PROMPT = window.QB_PROMPT || JSON.parse(document.getElementById("qb-prompt").textContent);
// Confluence HTML Macro에 넣거나 Claude 밖에서 열면 Claude 대신 사용자가 적은 주소의 LLM에게 묻는다.
const IN_CONFLUENCE = !!window.QB_CONFLUENCE;
let OWN_LLM = IN_CONFLUENCE;
// Confluence에서는 Macro가 놓인 페이지를 알아 둔다. 하위 페이지에 저장할 때 쓴다.
function cfInfo() {
  const meta = n => { const m = document.querySelector('meta[name="ajs-' + n + '"]'); return m ? m.getAttribute("content") || "" : ""; };
  const A = window.AJS; let base = "", id = "";
  try { if (A && typeof A.contextPath === "function") base = A.contextPath() || ""; } catch (e) { base = ""; }
  if (!base) base = meta("context-path");
  try { if (A && A.params && A.params.pageId) id = String(A.params.pageId); } catch (e) { id = ""; }
  if (!id) id = meta("page-id");
  if (!id) { const m = /[?&]pageId=(\d+)/.exec(location.search); if (m) id = m[1]; }
  return { base, id, space: meta("space-key") };
}
const CF = IN_CONFLUENCE ? cfInfo() : null;
// 브라우저에 두는 것은 저장하기 전의 작업이다. Confluence에서는 Macro가 놓인 페이지마다 따로 둔다.
const KEY = "qna-builder-v1" + (CF && CF.id ? ":" + CF.id : ""), LLM_KEY = "qna-builder-llm";
const root = document.getElementById("qb");
const $ = id => document.getElementById("qb-" + id);

// cands는 뽑았지만 아직 정의로 세우지 않은 고유어. [고유어, 그 고유어가 쓰인 정의 이름]
// 용어 풀이. 문답 빌더 프롬프트에 든 정의 트리에서 그 정의의 정의 문장을 그대로 가져온다.
const GLOSS = {};
{ let cur = null; for (const raw of PROMPT.split("\n")) { const m = raw.match(/^#{1,6}\s+(.+?)\s*$/); if (m) cur = GLOSS[m[1]] = []; else if (cur && raw.startsWith("- ")) cur.push(raw.slice(2).replace(/\[([^\]]+)\]\([^)]*\)/g, "$1")); } }
// outs는 빌드 산출물. [파일 이름, 내용]
// mats는 사용자의 자료. [이름, 내용]. 붙인 파일, 읽은 주소, 읽은 페이지가 여기에 놓인다.
let state = { turns: [], defs: [], mats: [], fresh: [], cands: [], outs: [] };
const matsOf = w => Array.isArray(w.mats) ? w.mats : w.material ? [["붙여 넣은 글", w.material]] : [];
function addMat(name, text) { const m = state.mats.find(m => m[0] === name); if (m) m[1] = text; else state.mats.push([name, text]); }
let editorTab = "tree";
let sample = null, busy = false;
let sel = { def: null, line: -1 };          // 고른 정의와 그 정의의 고른 정의 문장
let found = [], bottomTab = "check", menuOpen = false;

// ---- 정의 트리. defs는 [정의 트리 레벨, 정의 이름, 정의 문장들] ----
const plain = s => s.replace(/\[([^\]]+)\]\([^)]*\)/g, "$1");
const slug = s => s.trim().replace(/\s+/g, "-");
function treeText(defs) {
  return defs.map(([l, n, s]) => "#".repeat(l) + " " + n + "\n" + s.join("\n")).join("\n\n");
}
function applyDefs(defs, text) {
  // '#'로 시작하는 줄이 정의 이름이다. 그 아래에서는 '- '로 시작하는 줄만 정의 문장으로 받는다.
  // '- '로 시작하는 줄이 하나도 없는 답에서만 '- '가 없는 줄도 정의 문장으로 받는다.
  // '#'가 하나도 없으면 '- '로 시작하지 않는 줄을 정의 이름으로 받는다.
  // 정의의 자리는 LLM이 낸 대로 둔다. 바로 위 정의는 낸 글에서 그 줄보다 위에 있는, '#'가 더 적은 가장 가까운 정의 이름 줄이다.
  const got = []; let cur = null, above = [];
  const marked = /^#{1,6}\s+\S/m.test(text), bare = !/^\s*[-*]\s+\S/m.test(text);
  for (const raw of text.split("\n")) {
    const t = raw.trim(), m = raw.match(/^(#{1,6})\s+(.+?)\s*$/), bullet = /^[-*]\s+/.test(t);
    if (!t || /^[=`]/.test(t)) continue;
    if (m) {
      const l = m[1].length; above = above.filter(a => a[0] < l);
      cur = { name: m[2], lines: [], rm: false, up: above.length ? above[above.length - 1][1] : null }; got.push(cur); above.push([l, m[2]]);
    }
    else if (cur && t === "(삭제)") cur.rm = true;
    else if (cur && (bullet || (marked && bare))) cur.lines.push("- " + t.replace(/^[-*]\s+/, ""));
    else if (!marked && !bullet) { cur = { name: t.replace(/^\*+|\*+$/g, ""), lines: [], rm: false, up: null }; got.push(cur); }
  }
  const at = n => defs.findIndex(d => d[1] === n);
  const end = i => { let j = i + 1; while (j < defs.length && defs[j][0] > defs[i][0]) j++; return j; };
  const changed = [];
  for (const g of got) {
    const i = at(g.name);
    if (i >= 0) {
      if (g.rm) { if (i > 0) defs.splice(i, 1); continue; }
      if (g.lines.length) { defs[i][2] = g.lines; changed.push(g.name); }
      // 이미 있는 정의를 다른 정의의 아래에 냈으면 아래 정의와 함께 그 자리로 옮긴다.
      let p = g.up ? at(g.up) : -1;
      if (p < 0 || i === 0 || (i <= p && p < end(i))) continue;
      if (p < i && i < end(p) && defs[i][0] === defs[p][0] + 1) continue;
      const block = defs.splice(i, end(i) - i);
      p = at(g.up); const shift = defs[p][0] + 1 - block[0][0];
      block.forEach(b => { b[0] = Math.min(b[0] + shift, 6); });
      defs.splice(end(p), 0, ...block);
      if (!changed.includes(g.name)) changed.push(g.name);
      continue;
    }
    if (g.rm) continue;
    changed.push(g.name);
    if (!defs.length) { defs.push([1, g.name, g.lines]); continue; }
    let p = g.up ? at(g.up) : -1;
    // 바로 위 정의를 내지 않은 새 정의는 정의 문장에 그 정의 이름을 쓴 정의의 바로 아래에 놓는다. 없으면 최상위 정의 아래.
    if (p < 0) p = defs.findIndex(d => d[2].some(x => plain(x).includes(g.name)));
    if (p < 0) p = 0;
    defs.splice(end(p), 0, [Math.min(defs[p][0] + 1, 6), g.name, g.lines]);
  }
  return changed;
}
// 정의 이름 쓰임 점검 도구에서 브라우저로 옮길 수 있는 세 가지 제안만 한다.
// 정의 문장에서 다른 정의의 정의 이름이 링크 없이 글자 그대로 쓰인 자리를 찾는다. Skill의 도구와 같이 긴 정의 이름부터 찾는다.
function bareNames(defs, d, line) {
  let rest = line.replace(/\[[^\]]+\]\([^)]*\)/g, m => " ".repeat(m.length)); const hits = [];
  for (const n of defs.map(o => o[1]).filter(Boolean).sort((a, b) => b.length - a.length)) {
    for (let i = rest.indexOf(n); i >= 0; i = rest.indexOf(n)) {
      if (n !== d[1]) hits.push([i, i + n.length, n]);
      rest = rest.slice(0, i) + " ".repeat(n.length) + rest.slice(i + n.length);
    }
  }
  return hits.sort((a, b) => a[0] - b[0]);
}
const missingLinks = defs => defs.reduce((a, d) => a + d[2].reduce((b, x) => b + bareNames(defs, d, x).length, 0), 0);
// 빠진 링크를 모두 채운다. 이미 걸린 링크는 그대로 둔다. 사용자가 시켰을 때만 한다.
function linkAll() {
  let n = 0;
  for (const d of state.defs) d[2] = d[2].map(x => { let out = x; for (const [a, b, name] of bareNames(state.defs, d, x).reverse()) { out = out.slice(0, a) + "[" + name + "](#" + slug(name) + ")" + out.slice(b); n++; } return out; });
  return n;
}
function checkList(defs) {
  const out = [], slugs = new Set(defs.map(d => slug(d[1])));
  defs.slice(1).forEach(d => { if (!defs.some(o => o !== d && o[2].some(x => plain(x).includes(d[1])))) out.push({ def: d[1], why: "어느 정의 문장에도 쓰이지 않은 정의 이름", more: "" }); });
  defs.forEach((d, i) => {
    if (!i) return;
    let p = i - 1; while (p > 0 && defs[p][0] >= d[0]) p--;
    if (!defs[p][2].some(x => plain(x).includes(d[1]))) out.push({ def: d[1], why: "바로 위 정의의 정의 문장에 쓰이지 않은 정의 이름", more: defs[p][1] });
  });
  for (const d of defs) for (const x of d[2]) for (const m of x.matchAll(/\]\(#([^)]+)\)/g))
    if (!slugs.has(m[1])) out.push({ def: d[1], why: "가리키는 정의가 없는 링크", more: m[1] });
  for (const d of defs) { const names = [...new Set(d[2].flatMap(x => bareNames(defs, d, x).map(h => h[2])))]; if (names.length) out.push({ def: d[1], why: "링크가 빠진 정의 이름", more: names.join(", ") }); }
  return out;
}
function checkText(defs) {
  const list = checkList(defs);
  return "정의 " + defs.length + ", 정의 문장 " + defs.reduce((a, d) => a + d[2].length, 0) + ", 제안 " + list.length + "\n"
    + list.map(f => "- " + f.def + ": " + f.why + (f.more ? " (" + f.more + ")" : "")).join("\n");
}
function section(text, name) {
  const re = new RegExp("^===\\s*" + name + "\\s*===\\s*$([\\s\\S]*?)(?=^===.*===\\s*$|$(?![\\s\\S]))", "m");
  const m = text.match(re); return m ? m[1].trim() : "";
}

// ---- 화면 ----
function el(tag, cls, text) { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; }
function btn(cls, text, fn, title) { const b = el("button", cls, text); b.type = "button"; if (title) b.title = title; b.addEventListener("click", fn); return b; }
const tip = el("div", "qb-tip"); tip.hidden = true; tip.setAttribute("role", "tooltip"); root.append(tip);
const GLOSS_HINT = "화면에 적힌 정의 트리, 정의 문장 같은 말에 마우스를 올리면 그 말의 풀이가 여기에 나옵니다.";
function noTip() { tip.hidden = true; const g = $("gloss"); g.textContent = ""; g.append(el("p", "hint", GLOSS_HINT)); }
function showTip(node, names) {
  // 풀이는 왼쪽 칸 아래의 풀이 자리에만 적는다. 말 옆에 띄우지 않아서 다른 것을 가리지 않는다. 왼쪽 칸이 없는 좁은 화면에서는 풀이를 보이지 않는다.
  const to = $("gloss"); if (to.offsetParent === null) return;
  to.textContent = "";
  for (const n of names) { if (!GLOSS[n]) continue; to.append(el("div", "tn", n)); const ul = el("ul"); for (const x of GLOSS[n]) ul.append(el("li", "", x)); to.append(ul); }
  if (!to.firstChild) noTip(); else to.scrollTop = 0;
}
// 화면에 쓴 용어에 마우스를 올리거나 초점을 두면 그 용어의 정의 문장을 보인다.
function term(node, ...names) {
  const get = () => typeof names[0] === "function" ? names[0]() : names;
  node.classList.add("term"); node.removeAttribute("title"); if (node.tagName !== "BUTTON") node.tabIndex = 0;
  let wait = 0; const off = () => { clearTimeout(wait); noTip(); };
  node.addEventListener("mouseenter", () => { clearTimeout(wait); wait = setTimeout(() => showTip(node, get()), 300); }); node.addEventListener("focus", () => showTip(node, get()));
  node.addEventListener("mouseleave", off); node.addEventListener("mousedown", off); node.addEventListener("blur", off);
  return node;
}
const esc = s => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
const levelOf = name => { const d = state.defs.find(d => d[1] === name); return d ? d[0] : 0; };
// 정의 이름 앞에 보이는 번호. Confluence의 Numbered Headings처럼 1, 1.1, 1.1.1로 매긴다. 정의 이름에는 들어가지 않는다.
// 번호는 정의 트리 레벨 2부터 매긴다. 최상위 정의는 하나뿐이라 번호를 붙이지 않는다.
function numbers() {
  const c = []; return state.defs.map(d => { c.length = d[0]; for (let i = 0; i < d[0]; i++) c[i] = c[i] || (i === d[0] - 1 ? 0 : 1); c[d[0] - 1]++; return c.slice(1).join("."); });
}
const maxLevel = () => state.defs.reduce((a, d) => Math.max(a, d[0]), 0);
function goTo(name) { const t = document.getElementById("qb-d-" + slug(name)); if (t) t.scrollIntoView({ block: "start" }); }
function pick(name, line) { sel = { def: name, line: line == null ? -1 : line }; menuOpen = false; renderAll(); }

// 고유어 후보는 본문에서 점선 밑줄로 보인다.
function appendText(node, text, cands) {
  if (!cands.length) { node.append(text); return; }
  const re = new RegExp("(" + cands.map(esc).sort((a, b) => b.length - a.length).join("|") + ")", "g");
  text.split(re).forEach((part, i) => { if (!part) return; if (i % 2) { const s = el("span", "cand", part); s.title = "고유어 후보"; node.append(s); } else node.append(part); });
}
function renderLine(li, line, cands) {
  // LLM이 쓴 글은 글자로만 넣는다. 링크는 이 화면 안의 정의로 가는 링크만 만든다.
  const re = /\[([^\]]+)\]\(#([^)]+)\)/g; let last = 0, m;
  while ((m = re.exec(line))) {
    appendText(li, line.slice(last, m.index), cands);
    const a = el("a", "", m[1]), id = "qb-d-" + m[2]; a.href = "#" + encodeURIComponent(id);
    // 가리키는 정의가 정의 트리에 없는 링크는 다르게 보여 준다.
    if (!state.defs.some(d => slug(d[1]) === m[2])) { a.classList.add("dead"); a.title = "이 링크가 가리키는 정의가 정의 트리에 없습니다"; }
    a.addEventListener("click", ev => { ev.preventDefault(); ev.stopPropagation(); const t = document.getElementById(id); if (t) t.scrollIntoView({ block: "start" }); });
    li.append(a); last = re.lastIndex;
  }
  appendText(li, line.slice(last), cands);
}
// 사용자가 정의 문장을 직접 고친다. 고치기를 켰을 때만 한다. 빈 글로 두면 그 정의 문장을 지운다.
let editing = null;   // { def, line, fresh }
const canEdit = () => !root.dataset.view && !busy;
function startEdit(n, i) { if (!canEdit()) return; sel = { def: n, line: i }; menuOpen = false; editing = { def: n, line: i, fresh: false }; renderAll(); }
function addLine(n) { if (!canEdit()) return; const d = state.defs.find(d => d[1] === n); if (!d) return; snap("정의 문장 추가"); d[2].push("- "); sel = { def: n, line: d[2].length - 1 }; editing = { def: n, line: d[2].length - 1, fresh: true }; renderAll(); }
// 사용자가 정의를 직접 더하고, 정의 이름을 고치고, 정의를 지운다. 고치기를 켰을 때만 한다.
let naming = null, delArmed = null, nameHit = null;   // naming: { at, fresh }. at은 state.defs에서의 자리
function startName(n) { if (!canEdit()) return; const at = state.defs.findIndex(d => d[1] === n); if (at < 0) return; sel = { def: n, line: -1 }; naming = { at, fresh: false }; renderAll(); }
function addDef(parent) {
  if (!canEdit()) return; let at = 0, lv = 1;
  if (parent != null) { const i = state.defs.findIndex(d => d[1] === parent); if (i < 0) return; lv = state.defs[i][0] + 1; at = i + 1; while (at < state.defs.length && state.defs[at][0] > state.defs[i][0]) at++; folded.delete(parent); }
  else if (state.defs.length) return;
  if (lv > 6) { addTurn("note", "정의 트리 레벨은 6까지 둘 수 있습니다."); return; }
  snap("정의 추가"); state.defs.splice(at, 0, [lv, "", []]); naming = { at, fresh: true }; renderAll();
}
// 정의 이름을 바꾸면 그 정의로 가는 링크도 함께 바꾼다. 링크 없이 글자로만 쓰인 자리는 바꾸지 않는다.
function renameDef(d, now) {
  const old = d[1], a = slug(old), b = slug(now); d[1] = now;
  for (const x of state.defs) x[2] = x[2].map(l => l.replace(/\[([^\]]+)\]\(#([^)]+)\)/g, (m, t, to) => to === a ? "[" + (t === old ? now : t) + "](#" + b + ")" : m));
  for (const c of state.cands) if (c[1] === old) c[1] = now;
  if (folded.has(old)) { folded.delete(old); folded.add(now); }
}
function endName(text) {
  const e = naming; if (!e) return; naming = null;
  const d = state.defs[e.at]; if (!d) { renderAll(); return; }
  const now = text == null ? null : text.replace(/\s+/g, " ").trim().replace(/^#+\s*/, ""), old = d[1];
  const drop = () => { if (e.fresh) { state.defs.splice(e.at, 1); hist.pop(); } };
  if (!now || now === old) { drop(); renderAll(); return; }
  if (state.defs.some(x => x !== d && x[1] === now)) { drop(); renderAll(); addTurn("note", "같은 정의 이름이 이미 있습니다: " + now); toEnd(); return; }
  if (e.fresh) d[1] = now; else { snap("정의 이름 변경"); renameDef(d, now); }
  sel = { def: now, line: -1 }; state.fresh = [now]; save(); renderAll();
}
// 정의를 지우면 그 아래 정의도 함께 지운다.
function removeDef(n) {
  if (!canEdit()) return; const i = state.defs.findIndex(d => d[1] === n); if (i < 0) return;
  let end = i + 1; while (end < state.defs.length && state.defs[end][0] > state.defs[i][0]) end++;
  if (delArmed !== n) { delArmed = n; renderEditor(); setTimeout(() => { if (delArmed === n) { delArmed = null; renderEditor(); } }, 3000); return; }
  delArmed = null; snap("정의 삭제");
  const gone = state.defs.splice(i, end - i).map(d => d[1]);
  for (const c of state.cands) if (gone.includes(c[1])) c[1] = "";
  sel = { def: null, line: -1 }; save(); renderAll();
}
function nameRow(name) {
  const t = el("input", "name-edit"); t.type = "text"; t.value = name; t.placeholder = "정의 이름"; t.setAttribute("aria-label", "정의 이름 고치기. Enter로 적용, Esc로 취소");
  let done = false; const finish = v => { if (done) return; done = true; endName(v); };
  t.addEventListener("click", ev => ev.stopPropagation());
  t.addEventListener("keydown", ev => { ev.stopPropagation(); if (ev.key === "Enter" && !ev.isComposing) { ev.preventDefault(); finish(t.value); } else if (ev.key === "Escape") { ev.preventDefault(); finish(null); } });
  t.addEventListener("blur", () => finish(t.value));
  return t;
}
function endEdit(text) {
  const e = editing; if (!e) return; editing = null;
  const d = state.defs.find(d => d[1] === e.def); if (!d || d[2][e.line] == null) { renderAll(); return; }
  const now = text == null ? null : text.replace(/\s+/g, " ").trim().replace(/^[-*]\s+/, ""), old = d[2][e.line].replace(/^- /, "");
  if (now === null || now === old) { if (e.fresh || !old) { d[2].splice(e.line, 1); sel = { def: e.def, line: -1 }; hist.pop(); } renderAll(); return; }
  if (!e.fresh) snap(now ? "정의 문장 고치기" : "정의 문장 삭제");
  if (now) d[2][e.line] = "- " + now; else { d[2].splice(e.line, 1); sel = { def: e.def, line: -1 }; }
  save(); renderAll();
}
function editRow(line) {
  const li = el("li", "editing"), t = el("textarea"); t.rows = 1; t.value = line.replace(/^- /, ""); t.setAttribute("aria-label", "정의 문장 고치기. Enter로 적용, Esc로 취소");
  const fit = () => { t.style.height = "auto"; t.style.height = t.scrollHeight + 2 + "px"; };
  let done = false; const finish = v => { if (done) return; done = true; endEdit(v); };
  t.addEventListener("input", fit); t.addEventListener("click", ev => ev.stopPropagation());
  t.addEventListener("keydown", ev => { ev.stopPropagation(); if (ev.key === "Enter" && !ev.shiftKey && !ev.isComposing) { ev.preventDefault(); finish(t.value); } else if (ev.key === "Escape") { ev.preventDefault(); finish(null); } });
  t.addEventListener("blur", () => finish(t.value));
  li.append(t); setTimeout(() => { fit(); t.focus(); t.setSelectionRange(t.value.length, t.value.length); }, 0);
  return li;
}
const BULB = '<svg aria-hidden="true" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M9 18h6M10 21h4M12 3a6 6 0 0 0-4 10.5c.7.7 1 1.5 1 2.5h6c0-1 .3-1.8 1-2.5A6 6 0 0 0 12 3z"/></svg>';
function renderEditor() {
  const box = $("editor"), keep = box.scrollTop; box.textContent = "";
  if (editorTab === "out") {
    if (!state.outs.length) box.append(el("p", "empty", "아직 빌드 산출물이 없습니다. 문답에서 만들 것을 말하거나 명령 창에서 빌드 산출물 제작을 고르세요. 가져오기로 파일을 넣을 수도 있습니다."));
    for (const o of state.outs) {
      const d = el("div", "out"), h = el("div", "oh"), pre = el("pre", "", o[1]); pre.tabIndex = 0;
      h.append(el("span", "on", o[0]), btn("btn", "내보내기", () => download(o[0], o[1])), btn("btn", "삭제", () => { state.outs = state.outs.filter(x => x !== o); save(); renderAll(); }));
      d.append(h, pre); box.append(d);
    }
    box.scrollTop = keep; return;
  }
  if (!state.defs.length) box.append(el("p", "empty", "아직 정의가 없습니다. 오른쪽에서 정리하고 싶은 대상을 말하면 최상위 정의부터 여기에 작성됩니다. 이미 적어 둔 글이나 파일이 있으면 문답에 붙여 넣거나 자료 붙이기로 건네세요. 주소를 적으면 문답 빌더가 읽어 봅니다. 화면에 적힌 정의 트리, 정의 문장 같은 말에 마우스를 올리면 그 말의 풀이가 나옵니다."));
  if (!state.defs.length) box.append(btn("addtop", "+ 최상위 정의", () => addDef(null), "최상위 정의를 직접 적어 넣습니다"));
  const words = state.cands.map(c => c[0]), nums = numbers(); let at = 0, idx = -1;
  for (const [l, n, s] of state.defs) {
    idx++;
    const d = el("div", "def" + (l === 1 ? " top" : "") + (state.fresh.includes(n) ? " fresh" : "") + (sel.def === n ? " sel" : "")); d.style.setProperty("--lv", l);
    const lens = el("div", "lens"), nc = state.cands.filter(c => c[1] === n).length;
    lens.append(term(btn("", "고유어 뽑기" + (nc ? " · 후보 " + nc : ""), () => run("pickDef", n)), "고유어 후보", "고유어"),
      btn("", "빠진 내용 질문", () => run("missing", n), "이 정의에 빠진 내용이 있는지 문답 빌더가 질문합니다"),
      btn("", "제안 받기", () => run("suggest", n), "이 정의에 적을 내용을 문답 빌더가 제안합니다"),
      term(btn("", "정의 이름 변경", () => run("rename", n)), "정의 이름"));
    const mine = el("div", "lens mine"), kids = state.defs.slice(idx + 1).findIndex(d => d[0] <= l), under = (kids < 0 ? state.defs.length - idx - 1 : kids);
    mine.append(el("span", "", "직접"), btn("", "이름 고치기", () => startName(n), "정의 이름을 직접 고칩니다. 이 정의로 가는 링크도 함께 바뀝니다"),
      btn("", "아래에 정의 추가", () => addDef(n), "이 정의의 바로 아래에 정의를 직접 적어 넣습니다"),
      btn("", delArmed === n ? "한 번 더 누르면 " + (under ? "아래 정의 " + under + "개와 함께 " : "") + "지웁니다" : "정의 삭제", () => removeDef(n), "이 정의와 그 아래 정의를 지웁니다"));
    // Confluence의 목차와 번호 매기기에 잡히지 않도록 제목 태그를 쓰지 않는다.
    const h = btn("name", null, () => { if (sel.def === n && sel.line < 0) { sel = { def: null, line: -1 }; renderAll(); } else pick(n); }); const no = nums[at++]; if (no) h.append(el("span", "num", no + " ")); h.append(n); h.id = "qb-d-" + slug(n); h.setAttribute("role", "heading"); h.setAttribute("aria-level", String(Math.min(l + 2, 6)));
    // 정의 이름을 한 번 누르면 화면이 밀려 두 번째 누름이 다른 줄에 닿는다. 그래서 방금 누른 정의 이름을 적어 두고 두 번 누름을 그 정의 이름으로 돌린다.
    h.addEventListener("click", () => { nameHit = { n, t: Date.now() }; });
    h.addEventListener("dblclick", () => startName(n));
    const head = naming && naming.at === idx ? nameRow(n) : h;
    const ul = el("ul");
    s.forEach((line, i) => {
      if (editing && editing.def === n && editing.line === i) { ul.append(editRow(line)); return; }
      const on = sel.def === n && sel.line === i, li = el("li", on ? "sel" : ""); li.tabIndex = 0;
      li.addEventListener("dblclick", () => { if (nameHit && Date.now() - nameHit.t < 700) startName(nameHit.n); else startEdit(n, i); });
      renderLine(li, line.replace(/^- /, ""), words);
      li.addEventListener("click", () => pick(n, i));
      li.addEventListener("keydown", ev => { if (ev.target === li && (ev.key === "Enter" || ev.key === " ")) { ev.preventDefault(); if (on && ev.key === "Enter" && canEdit()) startEdit(n, i); else pick(n, i); } });
      if (on) {
        const b = el("button", "bulb"); b.type = "button"; b.innerHTML = BULB; b.setAttribute("aria-label", "이 정의 문장에 할 수 있는 일"); b.setAttribute("aria-expanded", String(menuOpen));
        b.addEventListener("click", ev => { ev.stopPropagation(); menuOpen = !menuOpen; renderEditor(); const f = root.querySelector(".menu button"); if (f) f.focus(); });
        li.append(b);
        if (menuOpen) {
          const menu = el("div", "menu"); menu.setAttribute("role", "menu"); menu.addEventListener("click", ev => ev.stopPropagation());
          menu.addEventListener("keydown", ev => { const bs = [...menu.querySelectorAll("button")], at = bs.indexOf(document.activeElement); if (["ArrowDown", "ArrowRight", "ArrowUp", "ArrowLeft"].includes(ev.key)) { ev.preventDefault(); bs[(at + (ev.key === "ArrowDown" || ev.key === "ArrowRight" ? 1 : bs.length - 1)) % bs.length].focus(); } });
          for (const [id, label] of LINE_MENU) { const mb = btn("", label, () => { menuOpen = false; renderEditor(); run(id); }); mb.setAttribute("role", "menuitem"); menu.append(mb); }
          li.append(menu);
        }
      }
      ul.append(li);
    });
    d.append(head, lens, mine, ul, btn("addline", "+ 정의 문장", () => addLine(n), "이 정의에 정의 문장을 직접 적어 넣습니다")); box.append(d);
  }
  box.scrollTop = keep;
  // 고치는 칸이 있으면 바로 글을 칠 수 있게 한다.
  const t = box.querySelector("li.editing textarea, input.name-edit"); if (t) { if (t.tagName === "TEXTAREA") t.style.height = t.scrollHeight + 2 + "px"; t.focus(); t.setSelectionRange(t.value.length, t.value.length); }
}
// 왼쪽의 정의 트리는 파일 트리처럼 보여 준다. 바로 아래 정의가 있는 정의는 열고 닫는다.
let folded = new Set(), listSel = null;
function renderList() {
  const box = $("list"); box.textContent = "";
  const marked = new Set(found.map(f => f.def));
  const nums = numbers(), defs = state.defs;
  const hasKids = i => i + 1 < defs.length && defs[i + 1][0] > defs[i][0];
  for (const n of [...folded]) if (!defs.some(d => d[1] === n)) folded.delete(n);
  // 고른 정의가 바뀌면 그 정의의 위 정의를 모두 열어 고른 정의가 보이게 한다.
  if (sel.def !== listSel) {
    listSel = sel.def; const at = defs.findIndex(d => d[1] === sel.def);
    if (at >= 0) { let lv = defs[at][0]; for (let i = at - 1; i >= 0 && lv > 1; i--) if (defs[i][0] < lv) { folded.delete(defs[i][1]); lv = defs[i][0]; } }
  }
  if (defs.some((d, i) => hasKids(i))) {
    const head = el("div", "lv"); head.append(el("span", "", "정의 " + defs.length),
      btn("btn", "모두 열기", () => { folded.clear(); renderList(); }), btn("btn", "모두 닫기", () => { folded = new Set(defs.filter((d, i) => hasKids(i)).map(d => d[1])); renderList(); }));
    box.append(head);
  }
  let hide = 0;   // 닫힌 정의의 정의 트리 레벨. 그보다 아래 정의는 보여 주지 않는다.
  defs.forEach((d, i) => {
    if (hide && d[0] > hide) return;
    hide = 0;
    const kids = hasKids(i), shut = kids && folded.has(d[1]);
    if (shut) hide = d[0];
    const toggle = () => { if (folded.has(d[1])) folded.delete(d[1]); else folded.add(d[1]); renderList(); const again = document.getElementById("qb-l-" + slug(d[1])); if (again) again.focus(); };
    const b = btn("item" + (sel.def === d[1] ? " sel" : ""), null, () => { pick(d[1]); if (root.dataset.pane === "list") setPane("tree"); goTo(d[1]); });
    b.id = "qb-l-" + slug(d[1]); b.style.paddingLeft = (6 + (d[0] - 1) * 14) + "px";
    const tw = el("span", "tw", kids ? (shut ? "▸" : "▾") : "");
    if (kids) { b.setAttribute("aria-expanded", String(!shut)); tw.title = shut ? "열기" : "닫기"; tw.addEventListener("click", ev => { ev.stopPropagation(); toggle(); }); }
    b.addEventListener("keydown", ev => { if (kids && ((ev.key === "ArrowRight" && shut) || (ev.key === "ArrowLeft" && !shut))) { ev.preventDefault(); toggle(); } });
    b.append(tw); if (nums[i]) b.append(el("span", "num", nums[i])); b.append(el("span", "t", d[1])); if (marked.has(d[1])) { const m = el("span", "dot", "●"); m.title = "정의 트리 점검 제안"; b.append(m); }
    b.append(el("span", "n", String(d[2].length))); box.append(b);
  });
}
function renderBottom() {
  $("tCheck").textContent = "정의 트리 점검 " + found.length; $("tCand").textContent = "고유어 후보 " + state.cands.length;
  $("tCheck").setAttribute("aria-selected", String(bottomTab === "check")); $("tCand").setAttribute("aria-selected", String(bottomTab === "cand"));
  $("hand").hidden = $("recheck").hidden = bottomTab !== "check"; $("hand").disabled = !found.length;
  const gaps = missingLinks(state.defs); $("linkAll").hidden = bottomTab !== "check" || !gaps; $("linkAll").textContent = "링크 걸기 " + gaps;
  const box = $("rows"); box.textContent = "";
  if (bottomTab === "check") {
    if (!found.length) box.append(el("p", "none", state.defs.length ? "제안이 없습니다. 이 화면의 점검은 정의 이름이 쓰인 자리와 링크만 봅니다." : "정의가 생기면 여기에 점검 제안이 나옵니다."));
    for (const f of found) { const r = btn("r", null, () => { pick(f.def); goTo(f.def); }); r.append(el("span", "dot", "●"), el("span", "", f.def), el("span", "why", f.why), el("span", "why", f.more)); box.append(r); }
  } else {
    if (!state.cands.length) box.append(el("p", "none", "아직 뽑은 고유어가 없습니다. 정의 이름을 누르면 나오는 고유어 뽑기나 왼쪽 정의 트리 레벨의 고유어 뽑기를 누르세요."));
    for (const c of state.cands) {
      const r = el("div", "r"), acts = el("span", "acts");
      acts.append(btn("btn", "정의로 세우기", () => run("stand", c)), btn("btn", "버리기", () => { state.cands = state.cands.filter(x => x !== c); save(); renderAll(); }));
      r.append(el("span", "dot", "●"), el("span", "", c[0]), el("span", "why", c[1] ? c[1] + "의 정의 문장에 쓰임" : ""), acts); box.append(r);
    }
  }
}
function renderStatus() {
  const n = state.defs.length, lines = state.defs.reduce((a, d) => a + d[2].length, 0);
  $("sCount").textContent = "정의 " + n + " · 정의 문장 " + lines;
  $("sLevel").textContent = n ? "정의 트리 레벨 " + maxLevel() + "까지 작성" : "";
  $("sCheck").textContent = "점검 제안 " + found.length + " · 고유어 후보 " + state.cands.length;
  $("sLlm").textContent = OWN_LLM ? "LLM " + ($("model").value.trim() || ($("url").value.trim() ? "설정함" : "설정 안 함")) : "Claude";
  $("sMcp").textContent = OWN_LLM && mcp.servers.length ? "MCP " + mcp.servers.length : "";
  $("sSel").textContent = !sel.def ? "" : sel.line >= 0 ? "고른 줄은 정의 문장" : "고른 줄은 정의 이름";
  $("target").textContent = n ? state.defs[0][1] : "";
  $("copy").disabled = !n; $("copy").hidden = $("export").hidden = editorTab !== "tree"; $("export").disabled = !n;
  $("eOut").textContent = "빌드 산출물 " + state.outs.length;
  $("eTree").setAttribute("aria-selected", String(editorTab === "tree")); $("eOut").setAttribute("aria-selected", String(editorTab === "out"));
}
function renderAll() {
  // 정의로 선 고유어는 후보에서 뺀다.
  state.cands = state.cands.filter(c => !state.defs.some(d => d[1] === c[0]));
  if (sel.def && !state.defs.some(d => d[1] === sel.def)) sel = { def: null, line: -1 };
  found = checkList(state.defs); noTip();
  renderStore(); renderMats(); renderEditor(); renderList(); renderBottom(); renderStatus();
}
function setBody(node, text) {
  // **굵게**만 굵은 글씨로 바꾼다. 나머지는 글자 그대로 넣는다.
  // 말에 섞인 링크는 가리키는 말만 남긴다.
  text = plain(text); node.textContent = ""; let last = 0, m; const re = /\*\*([^*\n]+)\*\*/g;
  while ((m = re.exec(text))) { node.append(text.slice(last, m.index), el("strong", "", m[1])); last = re.lastIndex; }
  node.append(text.slice(last));
}
function addTurn(kind, text, who) {
  const t = el("div", "turn " + kind);
  if (who) t.append(el("span", "who", who));
  const body = el("span", "body"); setBody(body, text); t.append(body);
  const talk = $("talk"); talk.append(t); toEnd();
  return t;
}
let stick = true;   // 문답의 맨 아래를 보고 있다는 표시. 위로 올려 보는 동안에는 새 글이 와도 끌어내리지 않는다.
function toEnd(force) { const talk = $("talk"); if (force) stick = true; if (stick) talk.scrollTop = talk.scrollHeight; }
$("talk").addEventListener("scroll", () => { const t = $("talk"); stick = t.scrollHeight - t.scrollTop - t.clientHeight < 40; });
function renderTalk() {
  $("talk").textContent = "";
  if (!state.turns.length) addTurn("builder", "무엇을 정리하고 싶으신가요? 아래의 빠른 말을 눌러도 되고, 고치기를 켜고 정의 이름을 누르면 그 정의에 할 수 있는 일이 나오고, Ctrl+Shift+P로 명령을 찾아도 됩니다.", "문답 빌더");
  for (const t of state.turns) addTurn(t.who === "user" ? "user" : "builder", t.text, t.who === "user" ? "" : "문답 빌더");
}
// entry는 지금 연 하위 폴더나 하위 페이지. dirty는 거기에 저장하지 않은 변경이 있다는 표시.
let store = null, entries = [], entry = null, dirty = false, storeBusy = false;
// 되돌리기. 정의 트리를 바꾸는 일을 하기 전의 정의 트리와 고유어 후보를 스무 번까지 남긴다.
let hist = [];
function snap(why) { hist.push({ why, defs: JSON.stringify(state.defs), cands: JSON.stringify(state.cands) }); if (hist.length > 20) hist.shift(); }
function undo() {
  const defs = JSON.stringify(state.defs), cands = JSON.stringify(state.cands);
  let h = hist.pop(); while (h && h.defs === defs && h.cands === cands) h = hist.pop();   // 아무것도 바꾸지 않은 일은 건너뛴다
  if (!h) { addTurn("note", "되돌릴 것이 없습니다."); toEnd(); return; }
  state.defs = JSON.parse(h.defs); state.cands = JSON.parse(h.cands); state.fresh = [];
  save(); renderAll(); addTurn("note", "되돌렸습니다: " + h.why); toEnd();
}
function keep() {
  try { localStorage.setItem(KEY, JSON.stringify(Object.assign({}, state, { entry, dirty, hist }))); } catch (e) { /* 저장이 막힌 화면에서는 그대로 둔다 */ }
}
function save() { dirty = true; keep(); renderStore(); }
function setBusy(b) {
  busy = b; $("send").disabled = !sample; $("send").textContent = b ? "멈추기" : "보내기"; $("send").classList.toggle("stop", b);
  root.querySelectorAll(".qb-chips button").forEach(x => { x.disabled = b || !sample; });
}

// ---- LLM에게 묻기 ----
function buildInput(userText, tool, results) {
  const talk = state.turns.map(t => (t.who === "user" ? "사용자: " : "문답 빌더: ") + t.text).join("\n\n");
  return PROMPT + "\n\n===사용자의 자료===\n" + (state.mats.map(m => "자료 이름: " + m[0] + "\n" + m[1]).join("\n\n") || "(없음)")
    + "\n\n===문답===\n" + (talk || "(없음)")
    + "\n\n===정의 트리===\n" + (treeText(state.defs) || "(없음)")
    + "\n\n===고유어 후보===\n" + (state.cands.map(c => c[0] + " | " + c[1]).join("\n") || "(없음)")
    + "\n\n===지금의 빌드 산출물===\n" + (state.outs.map(o => "파일 이름: " + o[0] + "\n" + o[1]).join("\n\n") || "(없음)")
    + "\n\n===정의 트리 점검 도구의 제안===\n" + (tool || "(없음)")
    + "\n\n===할 수 있는 행동===\n" + actsHelp()
    + "\n\n===행동의 결과===\n" + (results || "(없음)")
    + "\n\n===사용자의 말===\n" + (userText || "(없음)") + "\n";
}
// 빌드 산출물은 답의 맨 끝에 온다. ===빌드 산출물=== 줄 아래 첫 줄이 파일 이름이고 그다음부터 내용이다.
const OUT_MARK = /^===\s*빌드 산출물\s*===[ \t]*$/m;
function putOut(name, text) { const o = state.outs.find(o => o[0] === name); if (o) o[1] = text; else state.outs.push([name, text]); }
function takeOuts(text) {
  let n = 0;
  for (const raw of text.split(OUT_MARK).slice(1)) {
    const part = raw.replace(/^\s+/, ""), i = part.indexOf("\n"); if (i < 0) continue;
    const name = part.slice(0, i).trim().replace(/^[#`*\s]+|[`*\s]+$/g, ""), body = part.slice(i + 1).replace(/^```[^\n]*\n([\s\S]*?)\n```\s*$/, "$1").replace(/\s+$/, "");
    if (name && body) { putOut(name, body + "\n"); n++; }
  }
  return n;
}
function takeCands(text) {
  // 고유어 후보는 정의 문장에서 뽑은 말이다. 어느 정의 문장에도 쓰이지 않은 말과 서른 글자가 넘는 줄은 받지 않는다. LLM의 생각이 후보로 들어오는 일을 막는다.
  const used = w => state.defs.some(x => x[2].some(l => plain(l).includes(w)));
  for (const raw of text.split("\n")) {
    const [w, d] = raw.replace(/^[-*]\s*/, "").split("|").map(x => (x || "").trim());
    if (!w || w.length > 30 || !used(w)) continue;
    if (w === "(없음)" || state.defs.some(x => x[1] === w) || state.cands.some(c => c[0] === w)) continue;
    state.cands.push([w, state.defs.some(x => x[1] === d) ? d : ""]);
  }
}
// Confluence에서 쓰는 길. OpenAI 호환 형식(/v1/chat/completions)으로 한 번 묻는다.
function llmSettings() {
  return { url: $("url").value.trim(), model: $("model").value.trim(), key: $("key").value, remember: $("remember").checked, stream: $("stream").checked,
    effort: $("effort").value.trim(), temperature: $("temperature").value.trim(), topP: $("topP").value.trim(), maxTokens: $("maxTokens").value.trim(), extra: $("extra").value.trim() };
}
// 설정에서 비운 값은 요청에 넣지 않는다. 그 밖의 값은 맨 뒤에 합쳐 같은 이름의 값을 바꾼다.
function llmOptions(s) {
  const o = {};
  if (s.effort) o.reasoning_effort = s.effort;
  for (const [k, name] of [["temperature", "temperature"], ["topP", "top_p"], ["maxTokens", "max_tokens"]]) if (s[k] !== "" && isFinite(Number(s[k]))) o[name] = Number(s[k]);
  if (s.extra) {
    let x; try { x = JSON.parse(s.extra); } catch (e) { throw { code: "llm_extra" }; }
    if (!x || typeof x !== "object" || Array.isArray(x)) throw { code: "llm_extra" };
    Object.assign(o, x);
  }
  return o;
}
function keepLlm() {
  const s = llmSettings();
  // 기억하지 않기로 하면 LLM의 키와 MCP의 headers 값을 빼고 남긴다.
  const bare = mcpServers.map(m => ({ name: m.name, url: m.url, headers: Object.fromEntries(Object.keys(m.headers).map(k => [k, ""])) }));
  const kept = Object.assign({}, s, s.remember ? { mcpServers } : { key: "", mcpServers: bare });
  try { localStorage.setItem(LLM_KEY, JSON.stringify(kept)); } catch (e) { /* 남기지 못해도 쓸 수 있다 */ }
}
// ---- MCP 설정. VSCode의 mcp.json 형식으로 받고, 같은 내용을 목록에서 고칠 수 있다. ----
let mcpServers = [];   // [{ name, url, headers }]
function jsonc(text) {
  // mcp.json에 적힌 주석과 끝 쉼표를 뺀다.
  let out = "", i = 0, str = false;
  while (i < text.length) {
    const c = text[i], d = text[i + 1];
    if (str) { out += c; if (c === "\\") { out += d || ""; i++; } else if (c === '"') str = false; i++; }
    else if (c === '"') { str = true; out += c; i++; }
    else if (c === "/" && d === "/") { while (i < text.length && text[i] !== "\n") i++; }
    else if (c === "/" && d === "*") { i = text.indexOf("*/", i + 2); i = i < 0 ? text.length : i + 2; }
    else { out += c; i++; }
  }
  return JSON.parse(out.replace(/,(\s*[}\]])/g, "$1"));
}
function readMcpJson(text) {
  const j = jsonc(text), map = (j && (j.servers || j.mcpServers)) || j || {}, list = []; let skipped = 0;
  for (const [name, v] of Object.entries(map)) {
    if (!v || typeof v !== "object") continue;
    const url = v.url || v.serverUrl; if (!url) { skipped++; continue; }
    list.push({ name, url: String(url), headers: Object.assign({}, v.headers || {}) });
  }
  return { list, skipped };
}
const mcpJson = () => JSON.stringify({ servers: Object.fromEntries(mcpServers.map((m, i) => [m.name || "mcp" + (i + 1), Object.assign({ type: "http", url: m.url }, Object.keys(m.headers).length ? { headers: m.headers } : {})])) }, null, 2);
function renderMcp(keepJson) {
  const box = $("mcpList"); box.textContent = "";
  mcpServers.forEach((m, i) => {
    const row = el("div", "mcp-row");
    const mk = (ph, val, type, label, fn) => { const inp = el("input"); inp.type = type; inp.placeholder = ph; inp.value = val; inp.autocomplete = "off"; inp.setAttribute("aria-label", label + " " + (i + 1)); inp.addEventListener("input", () => { fn(inp.value); $("mcpJson").value = mcpJson(); }); return inp; };
    const auth = String(m.headers.Authorization || ""), bearer = !auth || /^Bearer\s+/i.test(auth);
    row.append(mk("이름", m.name, "text", "MCP 이름", v => { m.name = v.trim(); }), mk("http://mcp.example/mcp", m.url, "text", "MCP 주소", v => { m.url = v.trim(); }),
      mk(bearer ? "토큰 (Authorization: Bearer)" : "Authorization", bearer ? auth.replace(/^Bearer\s+/i, "") : auth, "password", "MCP 토큰", v => { if (!v) delete m.headers.Authorization; else m.headers.Authorization = bearer ? "Bearer " + v : v; }),
      btn("btn", "삭제", () => { mcpServers.splice(i, 1); renderMcp(); }));
    box.append(row);
  });
  if (!keepJson) $("mcpJson").value = mcpServers.length ? mcpJson() : "";
}
function applyMcpJson() {
  try {
    const got = readMcpJson($("mcpJson").value); mcpServers = got.list; renderMcp(true);
    $("mcpState").textContent = "MCP " + got.list.length + "개를 읽었습니다." + (got.skipped ? " 명령으로 띄우는 MCP " + got.skipped + "개는 브라우저에서 쓸 수 없어 뺐습니다." : "")
      + (got.list.some(m => Object.values(m.headers).some(v => /\$\{/.test(String(v)))) ? " headers에 ${input:…}이 있으면 토큰으로 바꿔 적어 주세요." : "");
  } catch (e) { $("mcpState").textContent = "mcp.json을 읽지 못했습니다. JSON인지 확인해 주세요."; }
}
$("mcpApply").addEventListener("click", applyMcpJson);
$("mcpAdd").addEventListener("click", () => { let n = mcpServers.length + 1; while (mcpServers.some(m => m.name === "mcp" + n)) n++; mcpServers.push({ name: "mcp" + n, url: "", headers: {} }); renderMcp(); });
$("mcpOpen").addEventListener("click", () => { $("mcpFile").value = ""; $("mcpFile").click(); });
$("mcpFile").addEventListener("change", async () => { const f = $("mcpFile").files[0]; if (f) { $("mcpJson").value = await f.text(); applyMcpJson(); } });

// ---- MCP. Streamable HTTP로 붙어 도구 목록을 받고, LLM이 부르면 대신 불러 준다. ----
let mcp = { key: null, servers: [], tools: [], byName: {} };
async function rpc(server, method, params, notify) {
  const headers = { "Content-Type": "application/json", Accept: "application/json, text/event-stream" };
  for (const [k, v] of Object.entries(server.headers || {})) if (v) headers[k] = String(v);
  if (server.session) headers["Mcp-Session-Id"] = server.session;
  if (server.version) headers["MCP-Protocol-Version"] = server.version;
  const msg = { jsonrpc: "2.0", method }; if (params) msg.params = params; if (!notify) msg.id = ++server.seq;
  let r;
  try { r = await fetch(server.url, { method: "POST", headers, body: JSON.stringify(msg) }); }
  catch (e) {
    // 다른 도메인의 MCP가 MCP-Protocol-Version 헤더를 받아 주지 않으면 브라우저가 요청을 막는다. 그 헤더를 빼고 한 번 더 보낸다.
    if (!headers["MCP-Protocol-Version"]) throw { code: "mcp_unreachable", url: server.url };
    delete headers["MCP-Protocol-Version"]; server.version = "";
    try { r = await fetch(server.url, { method: "POST", headers, body: JSON.stringify(msg) }); }
    catch (e2) { throw { code: "mcp_unreachable", url: server.url }; }
  }
  const sid = r.headers.get("Mcp-Session-Id"); if (sid) server.session = sid;
  if (notify) return null;
  if (!r.ok) {
    // 어느 요청에서 막혔는지와 MCP가 보낸 글을 함께 알린다.
    let said = ""; try { said = (await r.text()).replace(/\s+/g, " ").trim().slice(0, 300); } catch (e) { /* 글이 없으면 비워 둔다 */ }
    throw { code: "mcp_status", url: server.url, status: r.status, method, said, session: !!server.session };
  }
  let j;
  if ((r.headers.get("Content-Type") || "").includes("text/event-stream")) {
    // 답이 이벤트 흐름으로 오면 같은 id의 답이 든 줄을 찾는다.
    const lines = (await r.text()).split(/\r?\n/).filter(l => l.startsWith("data:")).map(l => l.slice(5).trim());
    for (const l of lines) { try { const o = JSON.parse(l); if (o && o.id === msg.id) j = o; } catch (e) { /* 다른 줄은 지나간다 */ } }
  } else j = await r.json();
  if (!j) throw { code: "mcp_status", url: server.url, status: "빈 답" };
  if (j.error) throw { code: "mcp_error", url: server.url, message: String(j.error.message || "") };
  return j.result;
}
async function connectMcp() {
  const list = mcpServers.filter(m => m.url), text = JSON.stringify(list);
  if (mcp.key === text) return mcp;
  const next = { key: text, servers: [], tools: [], byName: {} };
  const lines = list;
  for (let i = 0; i < list.length; i++) {
    if (Object.values(list[i].headers).some(v => /\$\{/.test(String(v)))) throw { code: "mcp_input", url: list[i].url };
    const server = { url: list[i].url, headers: list[i].headers, session: "", seq: 0 };
    const hello = await rpc(server, "initialize", { protocolVersion: "2025-03-26", capabilities: {}, clientInfo: { name: "qna-builder", version: "1.2.0" } });
    server.version = (hello && hello.protocolVersion) || "2025-03-26";
    await rpc(server, "notifications/initialized", null, true);
    const got = await rpc(server, "tools/list");
    for (const t of (got && got.tools) || []) {
      // LLM에 넘기는 도구 이름은 영문, 숫자, _, -만 쓴다. MCP가 여럿이면 앞에 번호를 붙인다.
      const name = ((lines.length > 1 ? "m" + (i + 1) + "_" : "") + t.name).replace(/[^a-zA-Z0-9_-]/g, "_").slice(0, 64);
      next.byName[name] = { server, name: t.name };
      next.tools.push({ type: "function", function: { name, description: t.description || "", parameters: t.inputSchema || { type: "object", properties: {} } } });
    }
    next.servers.push(server);
  }
  mcp = next;
  renderStatus();
  $("mcpState").textContent = lines.length ? "MCP " + lines.length + "곳에 붙었습니다. 도구 " + mcp.tools.length + "개." : "";
  return mcp;
}
async function callTool(call) {
  const hit = mcp.byName[call.function && call.function.name];
  if (!hit) return "그런 이름의 도구가 없습니다.";
  let args = {};
  try { args = JSON.parse(call.function.arguments || "{}"); } catch (e) { return "도구에 넘긴 값이 JSON이 아닙니다."; }
  try {
    const res = await rpc(hit.server, "tools/call", { name: hit.name, arguments: args });
    const text = ((res && res.content) || []).map(c => (c && c.type === "text" ? c.text : "")).filter(Boolean).join("\n");
    return (res && res.isError ? "도구가 실패했습니다. " : "") + (text || "(글이 없는 답)");
  } catch (e) { return "도구를 부르지 못했습니다. " + whyFailed(e); }
}
// LLM이 답의 글에 섞어 낸 생각을 뺀다. 생각은 <think>와 </think> 사이에 온다. 여는 표시 없이 닫는 표시만 있으면 그 앞을 모두 뺀다.
function dropThought(text) {
  let t = String(text || "").replace(/<(think|thinking|reasoning|thought)>[\s\S]*?<\/\1>/gi, "");
  const close = t.match(/<\/(think|thinking|reasoning|thought)>/i);
  if (close) t = t.slice(close.index + close[0].length);
  return t.replace(/<(think|thinking|reasoning|thought)>[\s\S]*$/i, "").trim();
}
// OpenAI 호환 형식(/v1/chat/completions)으로 묻는다. LLM이 MCP 도구를 부르면 결과를 돌려주며 답이 나올 때까지 되풀이한다.
// 답을 조금씩 받아 읽는다. 글, 생각, 도구 부르기를 모아 한 번에 받은 답과 같은 모양으로 돌려준다. 받는 동안 onText로 그때까지의 글과 생각을 알린다.
async function readStream(r, onText) {
  const reader = r.body.getReader(), dec = new TextDecoder(); let buf = "", content = "", thought = ""; const calls = [];
  const take = line => {
    if (!line.startsWith("data:")) return; const d = line.slice(5).trim(); if (!d || d === "[DONE]") return;
    let j; try { j = JSON.parse(d); } catch (e) { return; }
    const c = j && j.choices && j.choices[0]; if (!c) return; const x = c.delta || c.message || {};
    if (typeof x.content === "string") content += x.content;
    const t = x.reasoning_content || x.reasoning; if (typeof t === "string") thought += t;
    for (const tc of x.tool_calls || []) {
      const at = tc.index == null ? calls.length : tc.index, k = calls[at] || (calls[at] = { id: "", type: "function", function: { name: "", arguments: "" } });
      if (tc.id) k.id = tc.id; if (tc.function && tc.function.name) k.function.name += tc.function.name; if (tc.function && tc.function.arguments) k.function.arguments += tc.function.arguments;
    }
  };
  for (;;) {
    const { done, value } = await reader.read(); if (done) break;
    buf += dec.decode(value, { stream: true }); const lines = buf.split(/\r?\n/); buf = lines.pop();
    lines.forEach(take); if (onText) onText({ text: content, thought });
  }
  take(buf);
  return { content, tool_calls: calls.filter(Boolean) };
}
async function askLlm(input, opts) {
  const s = llmSettings();
  if (!s.url) throw { code: "no_llm" };
  let url = s.url.replace(/\/+$/, "");
  if (!/\/chat\/completions$/.test(url)) url += "/chat/completions";
  const headers = { "Content-Type": "application/json" };
  if (s.key) headers.Authorization = "Bearer " + s.key;
  const options = llmOptions(s);
  const tools = (await connectMcp()).tools;
  const messages = [{ role: "user", content: input }];
  for (let step = 0; step < 12; step++) {
    const body = Object.assign({ messages }, s.model ? { model: s.model } : {}, tools.length ? { tools } : {}, s.stream ? { stream: true } : {}, options);
    let r;
    try { r = await fetch(url, { method: "POST", headers, body: JSON.stringify(body), signal: stopper ? stopper.signal : undefined }); }
    catch (e) { throw { code: "llm_unreachable" }; }
    if (!r.ok) {
      let said = ""; try { said = (await r.text()).replace(/\s+/g, " ").trim().slice(0, 300); } catch (e) { /* 글이 없으면 비워 둔다 */ }
      throw { code: "llm_status", status: r.status, said };
    }
    // 조금씩 받기로 했어도 LLM이 한 번에 답하면 그대로 읽는다.
    let m;
    if (/text\/event-stream/.test(r.headers.get("Content-Type") || "") && r.body) m = await readStream(r, opts && opts.onText);
    else { const j = await r.json(); m = (j && j.choices && j.choices[0] && j.choices[0].message) || {}; }
    if (m.tool_calls && m.tool_calls.length) {
      messages.push({ role: "assistant", content: m.content || "", tool_calls: m.tool_calls });
      for (const call of m.tool_calls) {
        addTurn("note", "MCP 도구 " + ((mcp.byName[call.function && call.function.name] || {}).name || "?") + "를 불렀습니다.");
        messages.push({ role: "tool", tool_call_id: call.id, content: (await callTool(call)).slice(0, 60000) });
      }
      continue;
    }
    const c = m.content;
    // 답이 조각으로 오면 글 조각만 받는다. LLM의 생각 조각은 받지 않는다.
    const said = typeof c === "string" ? c : Array.isArray(c) ? c.filter(p => p && (!p.type || p.type === "text" || p.type === "output_text")).map(p => p.text || "").join("") : "";
    return { text: dropThought(said) };
  }
  throw { code: "too_many_tools" };
}
function whyFailed(e) {
  const c = e && e.code;
  return c === "rate_limited" ? "잠시 뒤에 다시 보내 주세요. 지금은 너무 자주 물었습니다."
    : c === "not_granted" ? "Claude에게 묻는 일을 허락해야 문답을 진행할 수 있습니다."
    : c === "no_llm" ? "LLM 설정에 주소를 적어 주세요."
    : c === "llm_unreachable" ? "LLM 주소에 닿지 못했습니다. 주소가 맞는지, 이 페이지에서 그 주소로 보내는 것이 막혀 있지 않은지 확인해 주세요."
    : c === "llm_status" ? "LLM이 " + e.status + "로 답했습니다." + (e.said ? " LLM이 보낸 글: " + e.said : "") + " 주소, 모델, 키와 함께 보내는 값을 확인해 주세요."
    : c === "llm_extra" ? "설정의 그 밖의 값이 JSON 객체가 아닙니다. { }로 감싼 JSON으로 적어 주세요."
    : c === "mcp_unreachable" ? "MCP 주소 " + e.url + "에 닿지 못했습니다. 주소가 맞는지, 그 MCP가 이 페이지에서 오는 요청을 받아 주는지 확인해 주세요. 다른 도메인의 MCP가 받아 주지 않으면 중계 프로그램(mcp_relay)을 켜고 그 주소를 적어 주세요."
    : c === "mcp_status" ? "MCP " + e.url + "가 " + (e.method ? e.method + " 요청에 " : "") + e.status + "로 답했습니다."
      + (e.said ? " MCP가 보낸 글: " + e.said : "")
      + (e.method && e.method !== "initialize" && !e.session ? " 첫 요청의 답에서 Mcp-Session-Id를 읽지 못했습니다. 다른 도메인의 MCP이면 그 MCP가 Access-Control-Expose-Headers에 Mcp-Session-Id를 넣어 주어야 합니다." : " 주소와 키를 확인해 주세요.")
    : c === "mcp_input" ? "MCP " + e.url + "의 headers에 ${input:…}이 남아 있습니다. 설정에서 토큰으로 바꿔 적어 주세요."
    : c === "mcp_error" ? "MCP " + e.url + "가 요청을 받아들이지 않았습니다. " + e.message
    : c === "too_many_tools" ? "LLM이 도구를 너무 여러 번 불러 멈췄습니다. 다시 보내 주세요."
    : "답을 받지 못했습니다. 다시 보내 주세요.";
}
// ---- 행동. LLM이 ===행동===에 적어 시키면 화면이 수행하고 결과를 돌려준다. 읽은 글은 사용자의 자료에 넣는다. ----
const MAT_MAX = 200000;
const keepMat = (name, text) => { addMat(name, text.slice(0, MAT_MAX)); return "읽어서 사용자의 자료 " + q(name) + "에 넣었습니다 (" + text.length + "자" + (text.length > MAT_MAX ? ", 앞의 " + MAT_MAX + "자만" : "") + ")."; };
const CANT = "이 화면에서는 읽을 수 없는 주소입니다. 읽어 주는 MCP 도구가 있으면 그 도구를 쓰고, 없으면 사용자에게 내용을 붙여 달라고 하세요.";
function htmlText(html) {
  const d = new DOMParser().parseFromString(html, "text/html");
  d.querySelectorAll("script,style,noscript,template").forEach(n => n.remove());
  d.querySelectorAll("p,div,br,li,tr,h1,h2,h3,h4,h5,h6").forEach(n => n.append("\n"));
  return (d.body ? d.body.textContent : "").replace(/[ \t]+\n/g, "\n").replace(/\n{3,}/g, "\n\n").trim();
}
// Confluence 본문에서 글만 꺼낸다. Markdown 매크로 안의 md는 그대로 둔다.
const storageText = html => htmlText(html.replace(/\x3c!\[CDATA\[([\s\S]*?)\]\]>/g, (_, c) => c.replace(/&/g, "&amp;").replace(/\x3c/g, "&lt;").replace(/\n/g, "\x3cbr>")));
async function cfGet(path) { const r = await fetch(CF.base + "/rest/api/content" + path, { credentials: "same-origin" }); if (!r.ok) throw { status: r.status }; return r.json(); }
const cfWhy = e => "Confluence에서 읽지 못했습니다" + (e && e.status ? " (" + e.status + ")" : "") + ".";
async function readPage(v, space) {
  try {
    let pg;
    if (/^\d+$/.test(v)) pg = await cfGet("/" + v + "?expand=body.storage");
    else { const r = await cfGet("?title=" + encodeURIComponent(v) + (space ? "&spaceKey=" + encodeURIComponent(space) : "") + "&expand=body.storage&limit=1"); pg = r.results && r.results[0]; }
    if (!pg) return "그런 Confluence 페이지를 찾지 못했습니다.";
    return keepMat("Confluence 페이지 " + pg.title, storageText(pg.body.storage.value));
  } catch (e) { return cfWhy(e); }
}
async function readUrl(v) {
  let u; try { u = new URL(v, location.href); } catch (e) { return "주소가 아닙니다."; }
  if (!/^https?:$/.test(u.protocol)) return "http와 https 주소만 읽습니다.";
  if (IN_CONFLUENCE && u.origin === location.origin) {
    const id = u.searchParams.get("pageId"), m = u.pathname.match(/\/display\/([^/]+)\/([^/?#]+)/);
    if (id) return readPage(id.trim());
    if (m) return readPage(decodeURIComponent(m[2].replace(/\+/g, " ")), decodeURIComponent(m[1]));
  }
  let r; try { r = await fetch(u.href, u.origin === location.origin ? { credentials: "same-origin" } : {}); } catch (e) { return CANT; }
  if (!r.ok) return "주소가 " + r.status + "로 답했습니다.";
  const type = r.headers.get("Content-Type") || "", text = await r.text();
  return keepMat(u.href, /html/i.test(type) || /^\s*\x3c(!doctype|html)/i.test(text) ? htmlText(text) : text);
}
let openDir = null;   // 사용자가 연 폴더
async function dirAt(path, file) {
  const parts = path.split("/").map(x => x.trim()).filter(x => x && x !== "."); if (parts.includes("..")) throw new Error("up");
  const last = file ? parts.pop() : null; let d = openDir;
  for (const p of parts) d = await d.getDirectoryHandle(p);
  return file ? d.getFileHandle(last) : d;
}
const ACTS = [
  { name: "URL 읽기", value: "주소", when: () => true, help: () => IN_CONFLUENCE ? "이 Confluence의 페이지와 이 화면이 읽을 수 있는 주소를 읽는다" : "이 화면이 읽을 수 있는 주소를 읽는다. 막힌 주소가 많다", run: readUrl },
  { name: "Confluence 페이지 읽기", value: "페이지 id 또는 제목", when: () => IN_CONFLUENCE, help: () => "이 Confluence의 페이지 본문을 읽는다", run: v => readPage(v) },
  { name: "Confluence 하위 페이지 목록", value: "페이지 id. 비우면 이 페이지", when: () => IN_CONFLUENCE && !!(CF && CF.id), help: () => "하위 페이지의 id와 제목을 받는다",
    run: async v => { try { const r = await cfGet("/" + (/^\d+$/.test(v) ? v : CF.id) + "/child/page?limit=200"); return (r.results || []).map(x => x.id + " | " + x.title).join("\n") || "(하위 페이지 없음)"; } catch (e) { return cfWhy(e); } } },
  { name: "Confluence 검색", value: "찾을 말", when: () => IN_CONFLUENCE, help: () => "이 Confluence에서 그 말이 든 페이지의 id와 제목을 받는다",
    run: async v => { try { const r = await cfGet("/search?cql=" + encodeURIComponent('type=page and text ~ "' + v.replace(/["\\]/g, " ") + '"') + "&limit=10"); return (r.results || []).map(x => x.id + " | " + x.title).join("\n") || "(찾은 페이지 없음)"; } catch (e) { return cfWhy(e); } } },
  { name: "폴더 파일 목록", value: "하위 경로. 비우면 폴더 전체", when: () => !!openDir, help: () => "사용자가 연 폴더의 파일 경로를 받는다",
    run: async v => { try { const out = []; const walk = async (d, pre) => { for await (const h of d.values()) { if (out.length >= 300) return; if (h.kind === "directory") await walk(h, pre + h.name + "/"); else out.push(pre + h.name); } }; await walk(await dirAt(v, false), v ? v.replace(/\/*$/, "/") : ""); return out.join("\n") || "(파일 없음)"; } catch (e) { return "폴더에서 그 경로를 찾지 못했습니다."; } } },
  { name: "폴더 파일 읽기", value: "파일 경로", when: () => !!openDir, help: () => "사용자가 연 폴더의 파일을 읽는다",
    run: async v => { try { const text = await (await (await dirAt(v, true)).getFile()).text(); return text.includes("\u0000") ? "글로 된 파일이 아닙니다." : keepMat("폴더 파일 " + v, text); } catch (e) { return "폴더에서 그 파일을 찾지 못했습니다."; } } },
  { name: "정의 트리 점검", value: "", when: () => true, help: () => "정의 트리 점검 도구의 제안을 받는다", run: async () => state.defs.length ? checkText(state.defs) : "정의가 없습니다." },
];
const actsHelp = () => ACTS.filter(a => a.when()).map(a => "- " + a.name + (a.value ? " | " + a.value : "") + " : " + a.help()).join("\n")
  + "\n- 사용자는 문답에 글을 붙여 넣거나 파일을 붙여 사용자의 자료를 건넬 수 있다" + (OWN_LLM && mcp.tools.length ? "\n- MCP 도구는 도구 부르기로 쓴다" : "");
async function runActs(text) {
  const out = [];
  for (const raw of text.split("\n").map(l => l.replace(/^[-*]\s*/, "").trim()).filter(Boolean).slice(0, 8)) {
    const i = raw.indexOf("|"), name = (i < 0 ? raw : raw.slice(0, i)).trim(), value = i < 0 ? "" : raw.slice(i + 1).trim();
    const act = ACTS.find(a => a.name === name && a.when());
    addTurn("note", "행동: " + name + (value ? " " + value : ""));
    let res; try { res = act ? await act.run(value) : "그런 행동이 없습니다."; } catch (e) { res = "행동을 수행하지 못했습니다."; }
    out.push("행동: " + raw + "\n결과: " + res);
  }
  return out.join("\n\n");
}
// 사용자가 멈추기를 누르면 기다리던 답을 버린다. 그때까지 받은 정의는 그대로 둔다.
let stopper = null, stopNow = null;
function stop() { if (stopper) stopper.abort(); if (stopNow) stopNow(); }
async function ask(userText, tool) {
  setBusy(true);
  let said = [];
  const live = addTurn("builder", "…", "문답 빌더"), began = Date.now();
  const doing = el("span", "doing"); doing.hidden = true; live.insertBefore(doing, live.lastChild);
  let heard = false;
  const clock = setInterval(() => { if (!heard) setBody(live.lastChild, "… " + Math.round((Date.now() - began) / 1000) + "초"); }, 1000);
  stopper = new AbortController();
  const stopped = new Promise((_, no) => { stopNow = () => no({ code: "stopped" }); });
  try {
    let results = "";
    for (let round = 0; round < 8; round++) {
      const res = await Promise.race([stopped, sample(buildInput(userText, tool, results), {
        cache: false,
        onText: ({ text, thought }) => {
          heard = true;
          // 받는 동안 문답 빌더가 지금 하는 일을 보여 준다. 생각은 끝부분만 흐리게 보여 주고 정의 트리에는 넣지 않는다.
          const open = text.match(/<(think|thinking|reasoning|thought)>([\s\S]*)$/i), inner = open && !/<\/(think|thinking|reasoning|thought)>/i.test(open[2]) ? open[2] : "";
          const clean = dropThought(text), s = section(clean.split(OUT_MARK)[0], "말"), names = section(clean, "정의").match(/^#{1,6}\s+.+$/gm) || [];
          const mind = (inner || (clean ? "" : thought || "")).replace(/\s+/g, " ").trim();
          doing.textContent = mind ? "생각하고 있습니다 · " + mind.slice(-140) : names.length ? "정의를 작성하고 있습니다 · " + names[names.length - 1].replace(/^#+\s+/, "") + " (" + names.length + "개째)" : clean ? "답을 받고 있습니다" : "";
          doing.hidden = !doing.textContent;
          setBody(live.lastChild, [...said, s].filter(Boolean).join("\n\n") || "…"); toEnd();
        }
      })]);
      heard = true;
      const all = res.text || "", out = all.split(OUT_MARK)[0];
      if (takeOuts(all)) editorTab = "out";
      const s = section(out, "말") || (out.includes("===") ? "" : out.trim());
      if (s) said.push(s);
      const changed = applyDefs(state.defs, section(out, "정의"));
      if (changed.length) { state.fresh = changed; if (root.dataset.pane !== "tree") $("nTree").classList.add("new"); }
      const before = state.cands.length; takeCands(section(out, "고유어 후보"));
      if (state.cands.length > before) bottomTab = "cand";
      renderAll();
      $("talk").append(live);
      setBody(live.lastChild, said.join("\n\n") || "정의 트리를 고쳤습니다."); toEnd();
      // LLM이 행동을 시키면 수행하고 결과를 돌려준 뒤 다시 묻는다. 필요한 내용을 다 받을 때까지 되풀이한다.
      const acts = section(out, "행동") + (/^===\s*점검\s*===\s*$/m.test(out) ? "\n정의 트리 점검" : "");
      if (!acts.trim()) break;
      if (round === 7) { addTurn("note", "행동을 여덟 번 되풀이해 멈췄습니다."); break; }
      results += (results ? "\n\n" : "") + await Promise.race([stopped, runActs(acts)]);
      renderAll(); heard = false;
    }
    state.turns.push({ who: "builder", text: said.join("\n\n") || "정의 트리를 고쳤습니다." });
  } catch (e) {
    live.remove();
    if (e && e.code === "stopped") { if (said.length) { state.turns.push({ who: "builder", text: said.join("\n\n") }); addTurn("builder", said.join("\n\n"), "문답 빌더"); } addTurn("note", "멈췄습니다."); }
    else addTurn("error", whyFailed(e));
    if (e && e.code === "no_llm") run("settings");
  }
  clearInterval(clock); stopper = null; stopNow = null; doing.remove();
  save(); setBusy(false); toEnd();
}
function send(text, tool) {
  if (busy || !sample || !text) return;
  snap(text.replace(/\s+/g, " ").slice(0, 40));
  state.turns.push({ who: "user", text });
  addTurn("user", text); toEnd(true); keep();
  if (OWN_LLM) keepLlm();
  ask(text, tool);
}
function prefill(text) { const t = $("say"); t.value = text; grow(); if (root.dataset.pane !== "chat") setPane("chat"); t.focus(); t.setSelectionRange(text.length, text.length); }

// ---- 명령. 사용자가 문답 빌더에게 자주 하는 말을 누르는 자리로 옮긴 것이다. ----
const q = s => "「" + s + "」";
const lineOf = () => { const d = state.defs.find(d => d[1] === sel.def); return d && sel.line >= 0 && d[2][sel.line] ? plain(d[2][sel.line].replace(/^- /, "")) : ""; };
const at = () => "정의 " + q(sel.def) + "의 정의 문장 " + q(lineOf());
const CAND = " 뽑은 고유어는 정의로 세우지 말고 고유어 후보로만 알려 줘.";
const RUN = {
  pickLevel: lv => send("정의 트리 레벨 " + lv + "의 정의 문장 전체에서 고유어를 뽑아봐." + CAND),
  pickDef: n => send("정의 " + q(n) + "의 정의 문장에서 고유어를 뽑아봐." + CAND),
  pickLine: () => send(at() + "에서 고유어를 뽑아봐." + CAND),
  stand: c => send("고유어 후보 " + q(c[0]) + "를 정의로 세워 줘."),
  missing: n => send("정의 " + q(n) + "에 빠진 내용이 있는지 질문해 줘."),
  suggest: n => send("정의 " + q(n) + "에 적을 내용을 제안해 줘."),
  rename: n => prefill("정의 " + q(n) + "의 정의 이름을 「」로 바꿔 줘."),
  editLine: () => startEdit(sel.def, sel.line),
  rewrite: () => send(at() + "을 다시 작성해 줘."),
  split: () => send(at() + "을 한 가지씩 둘로 나눠 줘."),
  move: () => prefill(at() + "을 정의 「」 아래로 옮겨 줘."),
  link: () => send(at() + "에서 다른 정의를 가리키는 말에 링크를 추가해 줘."),
  remove: () => {
    // 정의 문장 삭제는 화면이 바로 한다. 문답에 남겨 문답 빌더도 알게 한다.
    const d = state.defs.find(d => d[1] === sel.def), text = lineOf(); if (!d || !text) return;
    d[2].splice(sel.line, 1); sel.line = -1;
    state.turns.push({ who: "user", text: "정의 " + q(d[1]) + "의 정의 문장 " + q(text) + "을 삭제했습니다." });
    save(); renderTalk(); renderAll();
  },
  undo: () => { if (!busy) undo(); },
  linkAll: () => { snap("링크 걸기"); const n = linkAll(); addTurn("note", n ? "링크 " + n + "개를 걸었습니다." : "빠진 링크가 없습니다."); if (n) { dirty = true; save(); } renderAll(); toEnd(); },
  check: () => { found = checkList(state.defs); bottomTab = "check"; $("bottom").hidden = false; $("aCheck").setAttribute("aria-pressed", "true"); renderAll(); },
  hand: () => send("정의 트리 점검 도구의 제안을 보고 수정하거나 질문해 줘.", checkText(state.defs)),
  nextLevel: () => send("다음 정의 트리 레벨로 이동해 줘."),
  overlap: () => send("겹치는 정의 문장을 찾아 줘."),
  splitAll: () => send("한 가지보다 많이 적은 정의 문장을 찾아 한 가지씩 나눠 줘."),
  fromTop: () => send("최상위 정의의 첫 정의 문장부터 다시 작성해 줘."),
  build: () => send("빌드 산출물을 제작해 줘."),
  propose: () => send("제안해 줘"),
  settings: () => { $("settings").hidden = false; $("url").focus(); },
};
function run(id, arg) { if (id !== "settings" && id !== "check" && id !== "rename" && id !== "move" && id !== "remove" && (busy || !sample)) { if (busy) addTurn("note", "문답 빌더가 작성하는 중입니다. 답이 온 뒤에 다시 눌러 주세요."); return; } RUN[id](arg); }
const LINE_MENU = [["editLine", "직접 고치기"], ["pickLine", "이 정의 문장에서 고유어 뽑기"], ["rewrite", "정의 문장 재작성"], ["split", "한 가지씩 둘로 나누기"], ["move", "다른 정의 아래로 이동"], ["link", "링크 추가"], ["remove", "정의 문장 삭제"]];
// 명령 창에 나오는 명령. need는 먼저 골라야 하는 것.
const COMMANDS = [
  { name: "고유어 뽑기: 고른 정의의 정의 트리 레벨", need: "def", go: () => run("pickLevel", levelOf(sel.def)) },
  { name: "고유어 뽑기: 고른 정의", need: "def", go: () => run("pickDef", sel.def) },
  { name: "고유어 뽑기: 고른 정의 문장", need: "line", go: () => run("pickLine") },
  { name: "정의 트리 점검", go: () => run("check") },
  { name: "정의 트리 점검: 제안을 문답 빌더에게 넘기기", go: () => run("hand") },
  { name: "링크 걸기: 빠진 링크를 모두 채우기", go: () => run("linkAll") },
  { name: "되돌리기: 정의 트리를 바로 앞으로", go: () => run("undo") },
  { name: "문답 새로 시작: 정의 트리는 그대로 두고 문답만 비우기", go: () => { talkArmed = true; newTalk(); } },
  { name: "빠진 내용 질문: 고른 정의", need: "def", go: () => run("missing", sel.def) },
  { name: "제안 받기: 고른 정의", need: "def", go: () => run("suggest", sel.def) },
  { name: "제안 요청", go: () => run("propose") },
  { name: "정의 이름 변경: 고른 정의", need: "def", go: () => run("rename", sel.def) },
  { name: "정의 문장 재작성: 고른 정의 문장", need: "line", go: () => run("rewrite") },
  { name: "정의 문장을 한 가지씩 둘로 나누기: 고른 정의 문장", need: "line", go: () => run("split") },
  { name: "정의 문장을 다른 정의 아래로 이동: 고른 정의 문장", need: "line", go: () => run("move") },
  { name: "정의 문장 삭제: 고른 정의 문장", need: "line", go: () => run("remove") },
  { name: "다음 정의 트리 레벨로 이동", go: () => run("nextLevel") },
  { name: "겹치는 정의 문장 찾기", go: () => run("overlap") },
  { name: "정의 문장을 한 가지씩 나누기: 정의 트리 전체", go: () => run("splitAll") },
  { name: "최상위 정의의 첫 정의 문장부터 재작성", go: () => run("fromTop") },
  { name: "빌드 산출물 제작", go: () => run("build") },
  { name: "저장 (Ctrl+S)", store: true, go: () => saveEntry() },
  { name: "새 정의 트리", store: true, go: () => newEntry() },
  { name: "폴더 열기", folder: true, go: () => openFolder() },
  { name: "내보내기: 정의 트리 (정의_트리.md)", go: () => exportTree() },
  { name: "내보내기: 작업 전체 (문답, 정의 트리, 사용자의 자료, 빌드 산출물)", go: () => exportAll() },
  { name: "가져오기: 정의 트리 파일 또는 작업 파일", go: () => pickFile("tree") },
  { name: "가져오기: 빌드 산출물 파일", go: () => pickFile("out") },
  { name: "LLM과 MCP 설정", own: true, go: () => run("settings") },
];
let cmdAt = 0;
function cmdList() {
  const text = $("cmd").value.trim().toLowerCase();
  return COMMANDS.filter(c => (!c.own || OWN_LLM) && (!c.store || store) && (!c.folder || (canStore() && !IN_CONFLUENCE)) && (!text || c.name.toLowerCase().includes(text)));
}
function cmdWhy(c) { return c.need === "line" && sel.line < 0 ? "정의 문장을 먼저 고르세요" : c.need && !sel.def ? "정의를 먼저 고르세요" : ""; }
function renderCmds() {
  const box = $("cmds"), list = cmdList(); box.textContent = ""; cmdAt = Math.min(cmdAt, Math.max(list.length - 1, 0));
  list.forEach((c, i) => {
    const why = cmdWhy(c), b = btn("", null, () => { if (!why) { closePalette(); c.go(); } });
    b.setAttribute("role", "option"); b.setAttribute("aria-selected", String(i === cmdAt)); b.disabled = !!why;
    b.append(el("span", "", c.name), el("small", "", why)); box.append(b);
  });
}
function openPalette() { $("palette").hidden = false; $("cmd").value = ""; cmdAt = 0; renderCmds(); $("cmd").focus(); }
function closePalette() { $("palette").hidden = true; }
$("find").addEventListener("click", openPalette);
$("cmd").addEventListener("input", () => { cmdAt = 0; renderCmds(); });
$("cmd").addEventListener("keydown", ev => {
  const list = cmdList();
  if (ev.key === "ArrowDown") { ev.preventDefault(); cmdAt = Math.min(cmdAt + 1, list.length - 1); renderCmds(); }
  else if (ev.key === "ArrowUp") { ev.preventDefault(); cmdAt = Math.max(cmdAt - 1, 0); renderCmds(); }
  else if (ev.key === "Enter") { ev.preventDefault(); const c = list[cmdAt]; if (c && !cmdWhy(c)) { closePalette(); c.go(); } }
});
$("palette").addEventListener("click", ev => { if (ev.target === $("palette")) closePalette(); });
$("settings").addEventListener("click", ev => { if (ev.target === $("settings")) closeSettings(); });
$("settings").addEventListener("keydown", ev => { if (ev.key === "Enter" && ev.target.tagName === "INPUT" && ev.target.type !== "checkbox") { ev.preventDefault(); closeSettings(); $("say").focus(); } });
function closeSettings() { $("settings").hidden = true; keepLlm(); renderStatus(); }
$("setClose").addEventListener("click", closeSettings);
// Confluence에서는 초점이 이 화면 안에 있거나 아무 데도 없을 때만 단축키를 받는다. Confluence의 단축키를 가로채지 않는다.
document.addEventListener("keydown", ev => {
  const here = root.contains(document.activeElement) || document.activeElement === document.body;
  if (IN_CONFLUENCE && !here) return;
  if ((ev.ctrlKey || ev.metaKey) && ev.shiftKey && ev.key.toLowerCase() === "p") { ev.preventDefault(); ev.stopPropagation(); openPalette(); }
  else if ((ev.ctrlKey || ev.metaKey) && !ev.shiftKey && ev.key.toLowerCase() === "s" && store) { ev.preventDefault(); ev.stopPropagation(); saveEntry(); }
  else if (ev.key === "Escape") {
    if (!$("palette").hidden) { ev.stopPropagation(); closePalette(); }
    else if (!$("settings").hidden) { ev.stopPropagation(); closeSettings(); }
    else if (menuOpen) { ev.stopPropagation(); menuOpen = false; renderEditor(); }
  }
});
root.addEventListener("click", () => { if (menuOpen) { menuOpen = false; renderEditor(); } });

term($("lTree"), "정의 트리"); term($("eTree"), "정의 트리"); term($("eOut"), "빌드 산출물"); term($("lChat"), "문답 빌더의 문답");
term($("tCheck"), "정의 트리 점검"); term($("tCand"), "고유어 후보"); term($("sCount"), "정의", "정의 문장"); term($("sLevel"), "정의 트리 레벨");
term($("sSel"), () => [sel.line >= 0 ? "정의 문장" : "정의 이름"]);
// 빠른 말. 누르면 그 말이 그대로 문답에 들어간다.
for (const c of ["제안해 줘", "고유어를 뽑아봐", "점검해봐", "다음 정의 트리 레벨로", "빠진 내용을 물어봐"])
  $("chips").append(btn("", c, () => send(c, c === "점검해봐" ? checkText(state.defs) : "")));
function submit() { const text = $("say").value.trim(); if (busy || !sample || !text) return; $("say").value = ""; grow(); send(text); }
$("send").addEventListener("click", () => { if (busy) stop(); else submit(); });
// 말을 적는 칸은 적은 줄 수만큼 여덟 줄까지 늘어난다.
function grow() { const t = $("say"); t.style.height = "auto"; t.style.height = Math.min(t.scrollHeight + 2, 190) + "px"; }
$("say").addEventListener("input", grow);
// 터치 화면의 자판에는 Shift가 없어서 Enter는 줄을 바꾸고, 보내기는 단추로 한다. 그 밖의 화면에서는 Enter로 보내고 Shift+Enter로 줄을 바꾼다.
const TOUCH = !!(window.matchMedia && window.matchMedia("(pointer: coarse)").matches);
if (TOUCH) { $("say").placeholder = "질문에 답하거나 할 일을 말하세요. Enter는 줄바꿈입니다."; $("say").setAttribute("enterkeyhint", "enter"); }
$("say").addEventListener("keydown", ev => { if (ev.key === "Enter" && !ev.shiftKey && !ev.isComposing && !TOUCH) { ev.preventDefault(); submit(); } });
// 사용자의 자료는 문답에서 건넨다. 파일을 붙이거나 문답 칸에 끌어다 놓는다. 주소는 말에 적으면 문답 빌더가 읽는다.
async function giveFiles(files) {
  if (busy || !sample) return; const names = [];
  for (const f of files) {
    const text = await f.text();
    if (text.includes("\u0000")) { addTurn("error", "글로 된 파일만 받습니다. " + f.name + "은 넣지 않았습니다."); continue; }
    addMat(f.name, text); names.push(f.name);
  }
  if (!names.length) return;
  save(); renderAll(); send("사용자의 자료 " + names.map(q).join(", ") + "를 건넵니다.");
}
function renderMats() {
  const box = $("mats"); box.textContent = "";
  box.append(btn("btn", "자료 붙이기", () => { $("matFile").value = ""; $("matFile").click(); }, "글로 된 파일을 사용자의 자료로 건넵니다. 문답 칸에 끌어다 놓아도 됩니다."));
  if (state.mats.length) box.append(term(el("span", "label", "사용자의 자료 " + state.mats.length), "사용자의 자료"));
  for (const m of state.mats) {
    const c = el("span", "mat"), x = btn("", "×", () => { state.mats = state.mats.filter(y => y !== m); save(); renderAll(); });
    x.setAttribute("aria-label", m[0] + " 빼기"); c.title = m[0] + " (" + m[1].length + "자)"; c.append(el("span", "", m[0]), x); box.append(c);
  }
}
$("matFile").addEventListener("change", () => giveFiles([...$("matFile").files]));
$("chat").addEventListener("dragover", ev => { ev.preventDefault(); $("chat").classList.add("drop"); });
$("chat").addEventListener("dragleave", () => $("chat").classList.remove("drop"));
$("chat").addEventListener("drop", ev => { ev.preventDefault(); $("chat").classList.remove("drop"); if (ev.dataTransfer && ev.dataTransfer.files.length) giveFiles([...ev.dataTransfer.files]); });
const toggle = (b, box, sp) => $(b).addEventListener("click", () => { const on = $(box).hidden; $(box).hidden = !on; $(sp).hidden = !on; $(b).setAttribute("aria-pressed", String(on)); });
toggle("aTree", "sidebar", "spSide"); toggle("aChat", "chat", "spChat"); toggle("aCheck", "bottom", "spBottom");
// 나눔 줄을 끌거나 화살표 글쇠로 칸의 크기를 바꾼다. 바꾼 크기는 이 브라우저에 남는다.
const LAYOUT_KEY = "qna-builder-layout";
let sizes = {}; try { sizes = JSON.parse(localStorage.getItem(LAYOUT_KEY) || "{}") || {}; } catch (e) { sizes = {}; }
function splitter(id, name, box, horizontal, sign, min) {
  const sp = $(id), prop = "--qb-" + name;
  const room = () => horizontal ? $("bottom").parentNode.clientHeight - 140 : root.clientWidth - 48 - 320 - (name === "w-side" ? ($("chat").hidden ? 0 : $("chat").offsetWidth) : ($("sidebar").hidden ? 0 : $("sidebar").offsetWidth));
  const set = v => { v = Math.round(Math.max(min, Math.min(v, Math.max(min, room())))); root.style.setProperty(prop, v + "px"); sizes[name] = v; };
  const size = () => horizontal ? $(box).offsetHeight : $(box).offsetWidth;
  if (sizes[name]) root.style.setProperty(prop, sizes[name] + "px");
  const store = () => { try { localStorage.setItem(LAYOUT_KEY, JSON.stringify(sizes)); } catch (e) { /* 그대로 둔다 */ } };
  sp.addEventListener("pointerdown", ev => {
    ev.preventDefault(); sp.setPointerCapture(ev.pointerId); sp.classList.add("drag"); root.classList.add("dragging");
    const from = horizontal ? ev.clientY : ev.clientX, start = size();
    const move = e => set(start + sign * ((horizontal ? e.clientY : e.clientX) - from));
    const up = () => { sp.removeEventListener("pointermove", move); sp.removeEventListener("pointerup", up); sp.removeEventListener("pointercancel", up); sp.classList.remove("drag"); root.classList.remove("dragging"); store(); };
    sp.addEventListener("pointermove", move); sp.addEventListener("pointerup", up); sp.addEventListener("pointercancel", up);
  });
  sp.addEventListener("dblclick", () => { root.style.removeProperty(prop); delete sizes[name]; store(); });
  sp.addEventListener("keydown", ev => {
    const k = ev.key, step = k === (horizontal ? "ArrowDown" : "ArrowRight") ? 16 : k === (horizontal ? "ArrowUp" : "ArrowLeft") ? -16 : 0;
    if (step) { ev.preventDefault(); set(size() + sign * step); store(); }
  });
}
splitter("spSide", "w-side", "sidebar", false, 1, 160); splitter("spChat", "w-chat", "chat", false, -1, 260); splitter("spBottom", "h-bottom", "bottom", true, -1, 60);
// 좁은 화면에서 보이는 칸. 넓은 화면에서는 쓰지 않는다.
function setPane(p) {
  root.dataset.pane = p;
  for (const [b, n] of [["nChat", "chat"], ["nTree", "tree"], ["nList", "list"]]) $(b).setAttribute("aria-pressed", String(n === p));
  if (p === "tree") $("nTree").classList.remove("new");
  if (p === "chat") toEnd(true);
}
$("nChat").addEventListener("click", () => setPane("chat")); $("nTree").addEventListener("click", () => setPane("tree")); $("nList").addEventListener("click", () => setPane("list"));
$("nSet").addEventListener("click", () => run("settings"));
setPane("chat");
$("aMat").addEventListener("click", () => { $("chat").hidden = false; $("aChat").setAttribute("aria-pressed", "true"); $("matFile").value = ""; $("matFile").click(); });
$("aSet").addEventListener("click", () => run("settings"));
$("tCheck").addEventListener("click", () => { bottomTab = "check"; renderBottom(); });
$("tCand").addEventListener("click", () => { bottomTab = "cand"; renderBottom(); });
$("eTree").addEventListener("click", () => { editorTab = "tree"; renderAll(); });
$("eOut").addEventListener("click", () => { editorTab = "out"; renderAll(); });

// ---- 파일로 내보내기와 파일에서 가져오기 ----
// Claude 화면 안에서는 페이지가 파일을 바로 내려받지 못한다. Claude가 주는 내려받기를 쓴다.
let saver = null;
function download(name, text) {
  if (saver) {
    saver.save({ filename: name, data: text }).catch(e => {
      const code = e && e.code; if (code === "declined") return;
      addTurn("error", code === "rejected_extension" ? "Claude 화면에서는 이 파일 이름(" + name + ")으로 내려받을 수 없습니다. 내용을 복사해 쓰세요." : "파일을 내려받지 못했습니다. 잠시 뒤 다시 눌러 주세요.");
    });
    return;
  }
  if (!OWN_LLM) { addTurn("error", "이 화면에서는 파일을 내려받을 수 없습니다. 내용을 복사해 쓰세요."); return; }
  const a = el("a"); a.href = URL.createObjectURL(new Blob([text], { type: "text/plain;charset=utf-8" })); a.download = name;
  root.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}
const exportTree = () => { if (state.defs.length) download("정의_트리.md", treeText(state.defs) + "\n"); };
const exportAll = () => download("문답_빌더_작업.json", JSON.stringify({ kind: "qna-builder", turns: state.turns, defs: state.defs, mats: state.mats, cands: state.cands, outs: state.outs }, null, 1));
// 정의 트리 파일은 '#'의 개수를 정의 트리 레벨로, 그 아래 줄을 정의 문장으로 읽는다.
function readTree(text) {
  const defs = []; let cur = null;
  for (const raw of text.split("\n")) {
    const m = raw.match(/^(#{1,6})\s+(.+?)\s*$/), t = raw.trim();
    if (m) { cur = [m[1].length, m[2], []]; defs.push(cur); } else if (cur && t) cur[2].push("- " + t.replace(/^[-*]\s+/, ""));
  }
  return defs;
}
// ---- 저장. 웹 페이지는 사용자가 고른 폴더의 하위 폴더 하나에, Confluence는 하위 페이지 하나에 정의 트리 하나를 저장한다. ----
const workJson = withDefs => JSON.stringify(Object.assign({ kind: "qna-builder", turns: state.turns, mats: state.mats, cands: state.cands }, withDefs ? { outs: state.outs } : {}), null, 1);
const safeName = t => t.replace(/[\\/:*?"<>|]/g, " ").trim().replace(/\s+/g, "_") || "정의_트리";
async function readText(dir, name) { try { return await (await (await dir.getFileHandle(name)).getFile()).text(); } catch (e) { return null; } }
async function writeText(dir, name, text) { const w = await (await dir.getFileHandle(name, { create: true })).createWritable(); await w.write(text); await w.close(); }
// 하위 폴더에는 정의_트리.md, 문답_빌더_작업.json(문답, 사용자의 자료, 고유어 후보), 빌드_산출물 폴더를 둔다.
function folderStore(dir) {
  return {
    label: "폴더 " + dir.name, unit: "하위 폴더",
    async list() {
      const out = []; for await (const h of dir.values()) if (h.kind === "directory" && await readText(h, "정의_트리.md") != null) out.push({ id: h.name, name: h.name });
      return out.sort((a, b) => a.name.localeCompare(b.name));
    },
    async load(e) {
      const d = await dir.getDirectoryHandle(e.id), defs = readTree(await readText(d, "정의_트리.md") || ""), outs = []; let w = {};
      try { w = JSON.parse(await readText(d, "문답_빌더_작업.json") || "{}") || {}; } catch (x) { w = {}; }
      try { const o = await d.getDirectoryHandle("빌드_산출물"); for await (const h of o.values()) if (h.kind === "file") outs.push([h.name, await (await h.getFile()).text()]); } catch (x) { /* 빌드 산출물이 없는 하위 폴더 */ }
      return { work: { turns: w.turns, mats: matsOf(w), cands: w.cands, defs, outs }, entry: { id: e.id, name: e.id } };
    },
    async save(e) {
      let name = e ? e.id : safeName(state.defs[0][1]);
      if (!e) { const taken = new Set((await this.list()).map(x => x.id)), base = name; for (let i = 2; taken.has(name); i++) name = base + "_" + i; }
      const d = await dir.getDirectoryHandle(name, { create: true });
      await writeText(d, "정의_트리.md", treeText(state.defs) + "\n"); await writeText(d, "문답_빌더_작업.json", workJson(false));
      let o = null; try { o = await d.getDirectoryHandle("빌드_산출물", { create: state.outs.length > 0 }); } catch (x) { o = null; }
      if (o) {
        const names = new Set(state.outs.map(x => safeName(x[0])));
        for (const x of state.outs) await writeText(o, safeName(x[0]), x[1]);
        // 화면에서 삭제한 빌드 산출물은 하위 폴더에서도 지운다.
        const gone = []; for await (const h of o.values()) if (h.kind === "file" && !names.has(h.name)) gone.push(h.name);
        for (const g of gone) await o.removeEntry(g);
      }
      return { id: name, name };
    },
  };
}
// 하위 페이지의 본문에는 정의 트리를 적는다. 문답, 사용자의 자료, 고유어 후보, 빌드 산출물은 첨부 파일 qna_builder_work.json에 둔다.
function pageStore() {
  const api = CF.base + "/rest/api/content", FILE = "qna_builder_work.json";
  const call = async (url, opt) => {
    const r = await fetch(url, Object.assign({ credentials: "same-origin" }, opt));
    if (!r.ok) { const e = new Error("http " + r.status); e.status = r.status; throw e; }
    return r.status === 204 ? null : r.json();
  };
  const json = (method, body) => ({ method, headers: { "Content-Type": "application/json", "X-Atlassian-Token": "no-check" }, body: JSON.stringify(body) });
  // 본문은 정의 트리의 md이다. Numbered Headings 매크로로 감싼 Markdown 매크로에 넣는다.
  const OPEN = "\x3cac:plain-text-body>", CLOSE = "\x3c/ac:plain-text-body>";
  const HEAD = '\x3cac:structured-macro ac:name="numberedheadings">\x3cac:rich-text-body>\x3cac:structured-macro ac:name="markdown">' + OPEN, TAIL = CLOSE + "\x3c/ac:structured-macro>\x3c/ac:rich-text-body>\x3c/ac:structured-macro>";
  const cdata = t => "\x3c![CDATA[" + t.replace(/\]\]>/g, "]]]]>\x3c![CDATA[>") + "]]>";
  // 이미 감싼 하위 페이지를 열면 그 페이지의 감싼 모양을 본으로 삼는다. 매크로 이름이나 설정이 달라도 그대로 따른다.
  let learned = null;
  const mdAt = html => {
    for (let from = 0; ;) {
      const a = html.indexOf(OPEN, from), b = a < 0 ? -1 : html.indexOf(CLOSE, a); if (b < 0) return null;
      const text = html.slice(a + OPEN.length, b).replace(/\x3c!\[CDATA\[([\s\S]*?)\]\]>/g, (_, c) => c);
      if (/^\s*#{1,6} \S/.test(text)) return { text, wrap: { head: html.slice(0, a + OPEN.length), tail: html.slice(b) } };
      from = b + CLOSE.length;
    }
  };
  const onlyTags = t => /^(\s*\x3c[^>]+>)*\s*$/.test(t.replace(/\x3cac:parameter[^>]*>[^\x3c]*\x3c\/ac:parameter>/g, ""));
  // 번호는 화면과 같이 정의 트리 레벨 2(h2)부터 매기게 한다. 감싼 모양에 이 설정이 이미 있으면 그 값을 따른다.
  const fromH2 = head => /ac:name="start-numbering-at"/.test(head) ? head
    : head.replace(/(\x3cac:structured-macro\b[^>]*ac:name="numberedheadings"[^>]*>)/, '$1\x3cac:parameter ac:name="start-numbering-at">h2\x3c/ac:parameter>');
  const bodyOf = e => { const w = (e && e.wrap) || learned || { head: HEAD, tail: TAIL }; return fromH2(w.head) + cdata(treeText(state.defs) + "\n") + w.tail; };
  // Markdown 매크로 안의 md를 읽는다. 매크로가 없는 페이지는 제목과 목록을 읽는다.
  const fromBody = html => {
    const doc = new DOMParser().parseFromString(html, "text/html"), defs = []; let cur = null;
    for (const n of doc.body.querySelectorAll("h1,h2,h3,h4,h5,h6,li")) {
      const t = n.textContent.trim(); if (!t) continue;
      if (n.tagName !== "LI") { cur = [Number(n.tagName[1]), t, []]; defs.push(cur); } else if (cur && !n.querySelector("li")) cur[2].push("- " + t);
    }
    return defs;
  };
  const att = async id => { const r = await call(api + "/" + id + "/child/attachment?filename=" + FILE); return r && r.results && r.results[0]; };
  return {
    label: "하위 페이지", unit: "하위 페이지",
    async list() { const r = await call(api + "/" + CF.id + "/child/page?limit=200"); return ((r && r.results) || []).map(x => ({ id: String(x.id), name: x.title })); },
    async load(e) {
      const pg = await call(api + "/" + e.id + "?expand=body.storage,version"), html = pg.body.storage.value, md = mdAt(html), defs = md ? readTree(md.text) : fromBody(html); let w = {};
      if (md && onlyTags(md.wrap.head) && onlyTags(md.wrap.tail)) learned = md.wrap;
      try { const a = await att(e.id); if (a) w = await (await fetch(CF.base + a._links.download, { credentials: "same-origin" })).json(); } catch (x) { w = {}; }
      return { work: { turns: w.turns, mats: matsOf(w), cands: w.cands, outs: w.outs, defs }, entry: { id: String(pg.id), name: pg.title, version: pg.version.number, wrap: md ? md.wrap : null } };
    },
    async save(e) {
      const title = e ? e.name : state.defs[0][1], body = { storage: { value: bodyOf(e), representation: "storage" } }; let pg;
      if (e) pg = await call(api + "/" + e.id, json("PUT", { id: e.id, type: "page", title, version: { number: (e.version || 1) + 1 }, body }));
      else {
        const space = CF.space || (await call(api + "/" + CF.id + "?expand=space")).space.key;
        pg = await call(api, json("POST", { type: "page", title, space: { key: space }, ancestors: [{ id: CF.id }], body }));
      }
      const fd = new FormData(); fd.append("file", new Blob([workJson(true)], { type: "application/json" }), FILE); fd.append("minorEdit", "true");
      const a = await att(pg.id);
      await call(api + "/" + pg.id + "/child/attachment" + (a ? "/" + a.id + "/data" : ""), { method: "POST", headers: { "X-Atlassian-Token": "nocheck" }, body: fd });
      return { id: String(pg.id), name: pg.title, version: pg.version.number, wrap: e ? e.wrap : null };
    },
  };
}
function whyStore(e) {
  const st = e && e.status;
  if (st === 409) return "다른 사람이 이 하위 페이지를 먼저 저장했습니다. 왼쪽 목록에서 하위 페이지를 다시 연 뒤 고쳐 주세요.";
  if (st === 401 || st === 403) return "Confluence가 막았습니다. 이 페이지 아래에 페이지를 만들고 고칠 권한이 있는지 확인해 주세요.";
  if (st === 400) return "Confluence가 받지 않았습니다. 같은 제목의 페이지가 이미 있으면 최상위 정의의 정의 이름을 바꾼 뒤 저장해 주세요.";
  if (st) return "Confluence에서 읽거나 쓰지 못했습니다 (" + st + ").";
  return IN_CONFLUENCE ? "Confluence에 닿지 못했습니다." : "폴더에서 읽거나 쓰지 못했습니다. 폴더를 다시 열어 주세요.";
}
const canStore = () => IN_CONFLUENCE ? !!(CF && CF.id) : OWN_LLM && !!window.showDirectoryPicker;
let lastDir = null;
function renderStore() {
  const can = canStore(); $("store").hidden = $("save").hidden = !can; if (!can) { $("sSave").textContent = ""; return; }
  $("storeOpen").hidden = IN_CONFLUENCE; $("storeOpen").textContent = store ? "다른 폴더 열기" : lastDir ? "폴더 다시 열기" : "폴더 열기";
  $("storeName").textContent = store ? store.label : lastDir ? "폴더 " + lastDir.name : "폴더를 열지 않음"; $("storeNew").hidden = !store;
  $("save").disabled = !store || !state.defs.length || storeBusy; $("save").textContent = storeBusy ? "저장 중" : dirty && state.defs.length ? "저장 ●" : "저장";
  $("sSave").textContent = !store ? "" : !entry ? "저장한 적 없음" : entry.name + (dirty ? " · 저장 안 한 변경 있음" : " · 저장함");
  const box = $("storeList"); box.textContent = "";
  for (const e of entries) { const b = btn("item" + (entry && entry.id === e.id ? " sel" : ""), e.name, () => openEntry(e, b)); box.append(b); }
  if (store && !entries.length) box.append(el("p", "none", "저장한 정의 트리가 없습니다."));
}
async function refreshStore() {
  if (!store) return;
  try { entries = await store.list(); } catch (e) { entries = []; addTurn("error", whyStore(e)); }
  renderStore();
}
function openWork(w, e) {
  state = { turns: w.turns || [], defs: w.defs || [], mats: w.mats || [], fresh: [], cands: w.cands || [], outs: w.outs || [] };
  entry = e; dirty = false; sel = { def: null, line: -1 }; editorTab = "tree"; keep(); renderTalk(); renderAll();
}
// 저장하지 않은 변경이 있으면 한 번 더 누르게 한다.
let leaveArmed = null;
function sureLeave(b, label) {
  if (!dirty || !state.defs.length || leaveArmed === b) { leaveArmed = null; return true; }
  leaveArmed = b; b.textContent = "저장 안 한 변경을 버리려면 한 번 더";
  setTimeout(() => { if (leaveArmed === b) { leaveArmed = null; b.textContent = label; } }, 3000); return false;
}
async function openEntry(e, b) {
  if (busy || storeBusy || !sureLeave(b, e.name)) return;
  storeBusy = true;
  try { const r = await store.load(e); openWork(r.work, r.entry); addTurn("note", store.unit + " " + r.entry.name + "을 열었습니다."); } catch (x) { addTurn("error", whyStore(x)); }
  storeBusy = false; renderStore();
}
async function saveEntry() {
  if (!store || storeBusy || busy || !state.defs.length) return;
  storeBusy = true; renderStore();
  try { entry = await store.save(entry); dirty = false; keep(); addTurn("note", store.unit + " " + entry.name + "에 저장했습니다."); await refreshStore(); } catch (x) { addTurn("error", whyStore(x)); }
  storeBusy = false; renderStore();
}
function newEntry() { if (busy || storeBusy || !store || !sureLeave($("storeNew"), "새 정의 트리")) return; openWork({}, null); }
// 고른 폴더는 브라우저에 기억해 두고, 다시 열 때 사용자의 허락을 한 번 받는다.
const idb = (mode, fn) => new Promise((res, rej) => {
  const o = indexedDB.open("qna-builder", 1); o.onupgradeneeded = () => o.result.createObjectStore("kv"); o.onerror = () => rej(o.error);
  o.onsuccess = () => { const t = o.result.transaction("kv", mode), r = fn(t.objectStore("kv")); t.oncomplete = () => res(r.result); t.onerror = () => rej(t.error); };
});
async function openFolder() {
  if (busy || storeBusy) return;
  try {
    let d = null;
    if (lastDir && !store && lastDir.requestPermission && await lastDir.requestPermission({ mode: "readwrite" }) === "granted") d = lastDir;
    if (!d) { if (store && !sureLeave($("storeOpen"), "다른 폴더 열기")) return; d = await window.showDirectoryPicker({ mode: "readwrite" }); }
    if (store && d !== lastDir) entry = null;
    store = folderStore(d); lastDir = d; openDir = d; try { await idb("readwrite", s => s.put(d, "dir")); } catch (x) { /* 기억하지 못해도 쓸 수 있다 */ }
    await refreshStore();
  } catch (e) { if (!e || e.name !== "AbortError") addTurn("error", "폴더를 열지 못했습니다."); }
}
function startStore() {
  if (!canStore()) { renderStore(); return; }
  if (IN_CONFLUENCE) { store = pageStore(); refreshStore(); return; }
  idb("readonly", s => s.get("dir")).then(d => { lastDir = d || null; renderStore(); }, () => renderStore());
  renderStore();
}
$("save").addEventListener("click", saveEntry); $("storeNew").addEventListener("click", newEntry); $("storeOpen").addEventListener("click", openFolder);

let fileFor = "tree";
function pickFile(kind) { if (busy) return; fileFor = kind; $("file").value = ""; $("file").click(); }
$("file").addEventListener("change", async () => {
  const f = $("file").files[0]; if (!f) return;
  const text = await f.text(), say = t => { state.turns.push({ who: "user", text: t }); addTurn("user", t); };
  if (fileFor !== "out") snap("가져오기");
  if (fileFor === "out") { putOut(f.name, text); editorTab = "out"; say("빌드 산출물 파일 " + q(f.name) + "을 가져왔습니다."); }
  else if (/\.json$/i.test(f.name)) {
    let s = null; try { s = JSON.parse(text); } catch (e) { /* 아래에서 알린다 */ }
    if (!s || !Array.isArray(s.turns) || !Array.isArray(s.defs)) { addTurn("error", "문답 빌더가 내보낸 작업 파일이 아닙니다."); return; }
    state = { turns: s.turns, defs: s.defs, mats: matsOf(s), fresh: [], cands: Array.isArray(s.cands) ? s.cands : [], outs: Array.isArray(s.outs) ? s.outs : [] };
    sel = { def: null, line: -1 }; editorTab = "tree"; renderTalk(); addTurn("note", "작업 파일 " + f.name + "을 가져왔습니다.");
  } else {
    const defs = readTree(text);
    if (!defs.length) { addTurn("error", "정의 이름 줄(# 으로 시작하는 줄)이 없는 파일입니다."); return; }
    state.defs = defs; state.cands = []; state.fresh = []; sel = { def: null, line: -1 }; editorTab = "tree"; say("정의 트리를 파일 " + q(f.name) + "에서 가져왔습니다.");
  }
  save(); renderAll();
});
let importArmed = false;
$("import").addEventListener("click", () => {
  // 정의 트리를 가져오면 지금의 정의 트리가 바뀌므로 한 번 더 묻는다.
  if (editorTab === "tree" && state.defs.length && !importArmed) {
    importArmed = true; $("import").textContent = "한 번 더 누르면 지금 것을 바꿉니다";
    setTimeout(() => { importArmed = false; $("import").textContent = "가져오기"; }, 3000); return;
  }
  importArmed = false; $("import").textContent = "가져오기"; pickFile(editorTab);
});
$("export").addEventListener("click", exportTree);
$("recheck").addEventListener("click", () => run("check"));
$("linkAll").addEventListener("click", () => run("linkAll"));
$("undo").addEventListener("click", () => run("undo"));
// 문답 새로 시작: 문답에 오간 말만 비운다. 정의 트리, 고유어 후보, 사용자의 자료, 빌드 산출물은 그대로 둔다.
let talkArmed = false;
function newTalk() {
  if (busy) return;
  if (!talkArmed && state.turns.length) { talkArmed = true; $("newTalk").textContent = "한 번 더 누르면 비웁니다"; setTimeout(() => { talkArmed = false; $("newTalk").textContent = "문답 새로 시작"; }, 3000); return; }
  talkArmed = false; $("newTalk").textContent = "문답 새로 시작";
  state.turns = []; save(); renderTalk(); if (state.defs.length) addTurn("note", "문답을 비웠습니다. 정의 트리는 그대로 있습니다."); toEnd();
}
$("newTalk").addEventListener("click", newTalk);
$("hand").addEventListener("click", () => run("hand"));
$("copy").addEventListener("click", async () => {
  try { await navigator.clipboard.writeText(treeText(state.defs) + "\n"); $("copy").textContent = "복사했습니다"; }
  catch (e) { $("copy").textContent = "복사하지 못했습니다"; }
  setTimeout(() => { $("copy").textContent = "복사"; }, 1600);
});
let armed = false;
$("reset").addEventListener("click", () => {
  if (busy) return;
  if (!armed && (state.turns.length || state.defs.length)) {
    armed = true; $("reset").textContent = "한 번 더 누르면 지웁니다";
    setTimeout(() => { armed = false; $("reset").textContent = "새로 시작"; }, 3000); return;
  }
  armed = false; $("reset").textContent = "새로 시작";
  snap("새로 시작");
  entry = null; state = { turns: [], defs: [], mats: [], fresh: [], cands: [], outs: [] }; sel = { def: null, line: -1 }; save(); renderTalk(); renderAll();
});
// 처음에는 보기만 한다. 고치기를 켜면 정의 문장을 직접 고치고 정의에 할 수 있는 일을 고를 수 있다. 고른 것은 이 브라우저에 남긴다.
const VIEW_KEY = "qna-builder-view";
const setEdit = on => { if (on) delete root.dataset.view; else { root.dataset.view = "1"; if (editing) endEdit(null); if (naming) endName(null); } $("view").setAttribute("aria-pressed", String(on)); try { localStorage.setItem(VIEW_KEY, on ? "edit" : "1"); } catch (e) { /* 남기지 못해도 쓸 수 있다 */ } };
$("view").addEventListener("click", () => setEdit(!!root.dataset.view));
{ let kept = ""; try { kept = localStorage.getItem(VIEW_KEY) || ""; } catch (e) { /* 그대로 둔다 */ } setEdit(kept === "edit"); }
$("full").addEventListener("click", () => { const on = root.classList.toggle("full"); $("full").textContent = on ? "작게 보기" : "크게 보기"; });

function start(kept) {
  try {
    const s = kept && kept.turns ? kept : JSON.parse(localStorage.getItem(KEY) || "null");
    if (s && Array.isArray(s.turns) && Array.isArray(s.defs)) state = { turns: s.turns, defs: s.defs, mats: matsOf(s), fresh: [], cands: Array.isArray(s.cands) ? s.cands : [], outs: Array.isArray(s.outs) ? s.outs : [] };
    if (s) { entry = s.entry || null; dirty = !!s.dirty; hist = Array.isArray(s.hist) ? s.hist : []; }
  } catch (e) { /* 저장된 것이 없으면 빈 채로 시작 */ }
  renderTalk(); renderAll(); setBusy(false);
  const ownLlm = () => {
    OWN_LLM = true; $("aSet").hidden = false; $("nSet").hidden = false; $("full").hidden = !IN_CONFLUENCE;
    try {
      const s = JSON.parse(localStorage.getItem(LLM_KEY) || "null") || {};
      $("url").value = s.url || ""; $("model").value = s.model || ""; $("key").value = s.key || ""; $("remember").checked = !!s.remember;
      for (const k of ["effort", "temperature", "topP", "maxTokens", "extra"]) $(k).value = s[k] == null ? "" : s[k];
      $("stream").checked = s.stream !== false;
      // 예전에 한 줄에 하나씩 적어 둔 MCP 주소도 읽는다.
      mcpServers = Array.isArray(s.mcpServers) ? s.mcpServers : String(s.mcp || "").split("\n").map(l => l.trim()).filter(Boolean).map((l, i) => { const [url, token] = l.split(/\s+/); return { name: "mcp" + (i + 1), url, headers: token ? { Authorization: "Bearer " + token } : {} }; });
      renderMcp();
    } catch (e) { /* 저장된 설정이 없으면 비워 둔다 */ }
    if (!$("url").value) { $("settings").hidden = false; $("url").focus({ preventScroll: true }); }
    sample = askLlm; setBusy(false); renderStatus(); startStore();
  };
  if (IN_CONFLUENCE || !(window.claude && window.claude.use)) return ownLlm();
  const hot = window.claude && window.claude.hot;
  if (hot && hot.snapshot) hot.snapshot(() => state);
  // Claude 화면에서는 Claude에게 묻는다. Claude에게 물을 수 없는 화면이면 사용자가 적은 주소의 LLM에게 묻는다.
  window.claude.use("downloads").then(d => { saver = d; });
  window.claude.use("sample").then(s => { if (s) { sample = s; setBusy(false); } else ownLlm(); });
}
if (!IN_CONFLUENCE && window.claude && window.claude.hot && window.claude.hot.ready) window.claude.hot.ready(start);
else start((window.claude && window.claude.hot && window.claude.hot.data) || {});

})();
