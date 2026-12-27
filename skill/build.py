#!/usr/bin/env python3
"""정의 트리에서 문답 빌더 Skill의 빌드 산출물을 만든다.

    python3 skill/build.py

읽는 것
- definition-tree/qna-builder/정의_트리.md        문답 빌더 프롬프트
- definition-tree/qna-builder-skill/정의_트리.md  Skill 머리글의 값, 파일 이름, Skill 덧붙임 글
- skill/src/scripts/                              점검 프로그램 파일, 낱말 목록 파일, 여러 파일 프로그램 파일, 시험 제작 프로그램 파일

내는 것
- dist/skill/<폴더 이름>/     Skill 폴더
- dist/qna-builder-skill.zip  Skill 압축 파일

SKILL.md에 들어가는 글과 이름은 모두 돌릴 때마다 정의 트리에서 읽는다.
"""
import os
import shutil
import sys
import zipfile

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(HERE)
SRC = os.path.join(HERE, "src", "scripts")
DIST = os.path.join(ROOT, "dist")

sys.path.insert(0, os.path.join(ROOT, "definition-tree"))
import tree  # noqa: E402


def skill_md(prompt, skill):
    """Skill 머리글, 빈 줄, 문답 빌더 프롬프트, 빈 줄, --- 한 줄, 빈 줄, Skill 덧붙임 글."""
    head = tree.sentences(skill, "Skill 머리글")
    body = tree.sentences(skill, "Skill 본문 파일")
    fence = tree.value(head, "첫 줄과 넷째 줄은 ")
    header = "\n".join([
        fence,
        "name: " + tree.value(head, "`name`의 값은 "),
        "description: " + tree.value(head, "`description`의 값은 "),
        fence,
    ])
    between = tree.value(body, "문답 빌더 프롬프트 뒤에 빈 줄 하나, ")
    return header + "\n\n" + tree.attach(prompt, tree.subtree(skill, "Skill 덧붙임 글"), between)


def build():
    prompt = tree.read("qna-builder")
    skill = tree.read("qna-builder-skill")
    folder_name = tree.value(tree.sentences(skill, "Skill 폴더"), "폴더 이름은 ")
    names = {
        "SKILL": tree.value(tree.sentences(skill, "Skill 본문 파일"), "파일 이름은 "),
        "program": tree.value(tree.sentences(skill, "점검 프로그램 파일"), "파일 이름은 "),
        "words": tree.value(tree.sentences(skill, "낱말 목록 파일"), "파일 이름은 "),
        "many": tree.value(tree.sentences(skill, "여러 파일 프로그램 파일"), "파일 이름은 "),
        "trial": tree.value(tree.sentences(skill, "시험 제작 프로그램 파일"), "파일 이름은 "),
    }

    ZIP = os.path.join(DIST, tree.value(tree.sentences(skill, "Skill 압축 파일"), "파일 이름은 "))
    folder = os.path.join(DIST, "skill", folder_name)
    if os.path.isdir(folder):
        shutil.rmtree(folder)
    scripts = os.path.join(folder, "scripts")
    os.makedirs(scripts)
    with open(os.path.join(folder, names["SKILL"]), "w", encoding="utf-8", newline="\n") as f:
        f.write(skill_md(prompt, skill))
    for key in ("program", "words", "many", "trial"):
        shutil.copyfile(os.path.join(SRC, names[key]), os.path.join(scripts, names[key]))

    # Skill 압축 파일: 풀면 Skill 폴더 하나가 생긴다. 같은 입력이면 같은 zip이 나오게 시각을 고정한다.
    files = [names["SKILL"]] + ["scripts/" + names[key] for key in ("program", "words", "many", "trial")]
    with zipfile.ZipFile(ZIP, "w", zipfile.ZIP_DEFLATED) as z:
        for rel in files:
            info = zipfile.ZipInfo(folder_name + "/" + rel, date_time=(1980, 1, 1, 0, 0, 0))
            info.compress_type = zipfile.ZIP_DEFLATED
            info.external_attr = 0o644 << 16
            with open(os.path.join(folder, rel), "rb") as f:
                z.writestr(info, f.read())
    return folder, ZIP


if __name__ == "__main__":
    for made in build():
        print(os.path.relpath(made, ROOT))
