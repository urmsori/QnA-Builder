#!/usr/bin/env python3
"""문답 정리 프로그램.

문답 빌더가 된 LLM이 사용자 역할을 하는 다른 LLM과 문답하며 정의 트리를 작성하는 실험을 한 번 진행한다.

    python3 문답_정리.py <단일|멀티> <실험 시나리오> <실험 결과 폴더> [답변 상한] [모델]

환경 변수 NOTE는 실험 대상 글의 경로이다. 없으면 definition-tree/qna-builder/정의_트리를 쓴다.
환경 변수 USER_MODEL은 사용자 역할의 모델이다. 없으면 sonnet을 쓴다.
"""
import os
import sys
import time
from concurrent.futures import ThreadPoolExecutor

import 실험_공통 as 공통

USAGE = "python3 문답_정리.py <단일|멀티> <실험 시나리오> <실험 결과 폴더> [답변 상한] [모델]"
BUILDER, USER, GRADER = "opus", "sonnet", "sonnet"
SECONDS, GRADER_SECONDS = 300, 900


def main(argv):
    if not 3 <= len(argv) <= 5 or argv[0] not in ("단일", "멀티"):
        sys.exit(USAGE)
    shape, scenario_path, folder = argv[:3]
    try:
        limit = int(argv[3]) if len(argv) > 3 else 60
    except ValueError:
        sys.exit(USAGE)
    builder_model = argv[4] if len(argv) > 4 else BUILDER
    user_model = os.environ.get("USER_MODEL") or USER
    target_path = os.environ.get("NOTE") or 공통.TARGET

    scenario = 공통.read(scenario_path)
    os.makedirs(folder, exist_ok=True)

    def at(name):
        return os.path.join(folder, name)

    tree, grow = 공통.Tree(), []
    talk = ["사용자: " + 공통.first_words(scenario)]
    checks = 0

    def save():
        공통.write(at("정의_트리.md"), tree.text() + "\n")
        공통.write(at("문답.md"), "\n\n".join(talk) + "\n")
        공통.write_json(at("자람.json"), grow)

    def builder(attach, text):
        # 실험 대상 글은 호출마다 파일에서 읽는다.
        return 공통.call(공통.builder_system(공통.read(target_path), attach), text, builder_model, SECONDS)

    def keep(turn, answer, part=""):
        with open(at("출력.md"), "a", encoding="utf-8") as f:
            f.write("\n######## 답변 %d%s\n%s\n" % (turn, part, answer))

    공통.write(at("출력.md"), "")
    save()
    pool = ThreadPoolExecutor(max_workers=3)
    suggestion = ""      # 단일 모드: 바로 다음 문답 정리 차례에만 주는 실험 점검 제안
    checked = ""         # 멀티 모드: 다음에 시작하는 문답 정리 차례에 한 번만 주는 점검 섹션
    checker = None       # 멀티 모드: 일하고 있는 점검하는 LLM

    def collect():
        nonlocal checker, checked
        if checker is not None and checker.done():
            found = 공통.section(checker.result(), "점검")
            checked = (checked + "\n" + found).strip()
            checker = None

    start = time.time()
    for turn in range(1, limit + 1):
        if shape == "단일":
            answer = builder(공통.SINGLE_ATTACH, 공통.input_text([
                ("문답", "\n\n".join(talk)),
                ("정의 트리", tree.text()),
                ("정의 트리 점검 도구의 제안", suggestion),
            ]))
            suggestion = ""
            keep(turn, answer)
            written, said, asked = answer, answer, 공통.CHECK_MARK in answer
        else:
            collect()
            text = 공통.input_text([
                ("문답", "\n\n".join(talk)),
                ("정의 트리", tree.text()),
                ("정의 트리 점검의 결과", checked),
            ])
            checked = ""
            writer = pool.submit(builder, 공통.MULTI_WRITER_ATTACH, text)
            asker = pool.submit(builder, 공통.MULTI_ASKER_ATTACH, text)
            written, said = writer.result(), asker.result()
            keep(turn, written, " 작성")
            keep(turn, said, " 질문")
            asked = 공통.CHECK_MARK in written or 공통.CHECK_MARK in said

        공통.apply_definitions(tree, 공통.section(written, "정의"), solo=False)
        words = 공통.section(said, "말") or said
        save()
        talk.append("문답 빌더: " + words)
        if asked:
            checks += 1
            if tree.defs:
                if shape == "단일":
                    suggestion = 공통.check_suggestion(at("정의_트리.md"))
                else:
                    collect()
                    if checker is None:     # 점검하는 LLM이 일하는 동안 받은 요청은 횟수만 센다.
                        checker = pool.submit(builder, 공통.MULTI_CHECKER_ATTACH, 공통.input_text([
                            ("정의 트리", tree.text()),
                            ("정의 트리 점검 도구의 제안", 공통.check_suggestion(at("정의_트리.md"))),
                        ]))
        reply = 공통.call(공통.user_system(scenario), 공통.input_text([
            ("지금까지의 문답", "\n\n".join(as_answerer(said_before) for said_before in talk[:-1])),
            ("상대가 공유한 정의 트리", tree.text()),
            ("상대가 방금 한 말", words),
        ]), user_model, SECONDS)
        talk.append("사용자: " + reply)
        grow.append({
            "답변": turn,
            "초": round(time.time() - start),
            "정의": len(tree.defs),
            "문장": tree.sentence_count(),
            "점검": checks,
        })
        save()
        sys.stderr.write("답변 %d: 정의 %d, 문장 %d\n" % (turn, len(tree.defs), tree.sentence_count()))
    minutes = round((time.time() - start) / 60, 1)

    if checker is not None:
        checker.result()    # 아직 일하는 점검하는 LLM을 기다린다. 결과는 쓸 차례가 없어 버린다.
    pool.shutdown()
    save()
    graded = 공통.grade(scenario, "\n\n".join(talk), tree.text(), GRADER, GRADER_SECONDS)
    공통.write(at("채점.md"), graded + "\n")
    tool = 공통.check_suggestion(at("정의_트리.md")) if tree.defs else ""
    result = {
        "모드": shape,
        "모델": builder_model,
        "사용자 모델": user_model,
        "바른": 공통.section(graded, "바른 수"),
        "나온": 공통.section(graded, "나온 수"),
        "지어낸": 공통.section(graded, "지어낸 수"),
        "분": minutes,
        "점검": checks,
        "정의": len(tree.defs),
        "문장": tree.sentence_count(),
        "도구": tool.split("\n")[0],
    }
    공통.write_json(at("결과.json"), result)
    print(공통.to_json(result))


def as_answerer(said):
    """사용자 역할에게 주는 문답의 말. 사용자:를 답변자:로, 문답 빌더:를 상대:로 바꾼다."""
    if said.startswith("사용자:"):
        return "답변자:" + said[len("사용자:"):]
    if said.startswith("문답 빌더:"):
        return "상대:" + said[len("문답 빌더:"):]
    return said


if __name__ == "__main__":
    try:
        main(sys.argv[1:])
    except (공통.ExperimentError, OSError) as error:
        공통.fail(error)
