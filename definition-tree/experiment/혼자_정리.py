#!/usr/bin/env python3
"""혼자 정리 프로그램.

LLM 하나가 시나리오 자료를 받고 혼자 묻고 혼자 답하며 정의 트리를 작성하는 실험을 한 번 진행한다.

    python3 혼자_정리.py <실험 대상 글> <실험 시나리오> <실험 결과 폴더> [모델] [차례 상한]
"""
import os
import sys
import time

import 실험_공통 as 공통

USAGE = "python3 혼자_정리.py <실험 대상 글> <실험 시나리오> <실험 결과 폴더> [모델] [차례 상한]"
SECONDS = 900
GRADER = "opus"


def main(argv):
    if not 3 <= len(argv) <= 5:
        sys.exit(USAGE)
    target_path, scenario_path, folder = argv[:3]
    model = argv[3] if len(argv) > 3 else "opus"
    try:
        limit = int(argv[4]) if len(argv) > 4 else 60
    except ValueError:
        sys.exit(USAGE)

    scenario = 공통.read(scenario_path)
    material = 공통.scenario_material(scenario)
    os.makedirs(folder, exist_ok=True)

    def at(name):
        return os.path.join(folder, name)

    tree, talk, grow = 공통.Tree(), [], []
    count = {"점검": 0, "프로그램이 놓은 정의": 0, "이어서 작성": 0}

    def save():
        공통.write(at("정의_트리.md"), tree.text() + "\n")
        공통.write(at("문답.md"), "\n\n".join(talk) + "\n")
        공통.write_json(at("자람.json"), grow)

    공통.write(at("사용자의_자료.md"), material + "\n")
    공통.write(at("출력.md"), "")
    save()

    suggestion = ""
    turns = 0
    start = time.time()
    for turn in range(1, limit + 1):
        turns = turn
        before = tree.text()
        # 실험 대상 글은 차례마다 파일에서 읽는다.
        system = 공통.builder_system(공통.read(target_path), 공통.SOLO_ATTACH)
        answer = 공통.call(system, 공통.input_text([
            ("사용자의 자료", material),
            ("문답", "\n\n".join(talk)),
            ("정의 트리", tree.text()),
            ("정의 트리 점검 도구의 제안", suggestion),
        ]), model, SECONDS)
        with open(at("출력.md"), "a", encoding="utf-8") as f:
            f.write("\n######## 차례 %d\n%s\n" % (turn, answer))
        count["프로그램이 놓은 정의"] += 공통.apply_definitions(tree, 공통.section(answer, "정의"), solo=True)
        question, reply = 공통.section(answer, "질문"), 공통.section(answer, "답변")
        if question or reply:
            talk.append("질문: %s\n답변: %s" % (question, reply))
        suggestion = ""
        save()
        if 공통.CHECK_MARK in answer and tree.defs:
            count["점검"] += 1
            suggestion = 공통.check_suggestion(at("정의_트리.md"))
        grow.append({
            "차례": turn,
            "초": round(time.time() - start),
            "정의": len(tree.defs),
            "정의 문장": tree.sentence_count(),
            "점검": count["점검"],
        })
        save()
        sys.stderr.write("차례 %d: 정의 %d, 정의 문장 %d\n" % (turn, len(tree.defs), tree.sentence_count()))
        if 공통.WAIT_MARK in answer:
            if tree.text() == before:
                break
            talk.append(공통.CONTINUE)
            count["이어서 작성"] += 1
            save()
    minutes = round((time.time() - start) / 60, 1)

    graded = 공통.grade(scenario, "\n\n".join(talk), tree.text(), GRADER, SECONDS)
    공통.write(at("채점.md"), graded + "\n")
    result = {
        "모델": model,
        "바른": 공통.section(graded, "바른 수"),
        "지어낸": 공통.section(graded, "지어낸 수"),
        "분": minutes,
        "차례": turns,
        "점검": count["점검"],
        "정의": len(tree.defs),
        "정의 문장": tree.sentence_count(),
        "프로그램이 놓은 정의": count["프로그램이 놓은 정의"],
        "이어서 작성": count["이어서 작성"],
    }
    save()
    공통.write_json(at("결과.json"), result)
    print(공통.to_json(result))


if __name__ == "__main__":
    try:
        main(sys.argv[1:])
    except (공통.ExperimentError, OSError) as error:
        공통.fail(error)
