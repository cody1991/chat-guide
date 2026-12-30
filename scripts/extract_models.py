#!/usr/bin/env python3
import json
import os
import re
import subprocess
import sys
import xml.etree.ElementTree as ET
from pathlib import Path

PDF_PATH = sys.argv[1] if len(sys.argv) > 1 else os.environ.get("MODELS_PDF_PATH", "")
OUT_DIR = Path(__file__).resolve().parent.parent / "src" / "data" / "models"
CHAPTERS_DIR = OUT_DIR / "chapters"

SECTIONS = [
    {
        "id": "foreword",
        "part": "前言与导论",
        "enTitle": "Foreword to the Revised Edition",
        "zhTitle": "修订版前言",
        "priority": "normal",
        "pageStart": 5,
        "pageEnd": 10,
        "summaryZh": "马克·曼森回顾自己 2011 年在欧洲巡回演讲时写下《Models》初版的经过，以及 2016 年修订版的动机与取舍：删繁就简，让核心观念更聚焦于真诚与内在成长。"
    },
    {
        "id": "quick-note",
        "part": "前言与导论",
        "enTitle": "A Quick Note to Female and LGBT Readers",
        "zhTitle": "致女性与 LGBT 读者",
        "priority": "normal",
        "pageStart": 11,
        "pageEnd": 12,
        "summaryZh": "作者说明本书虽从异性恋男性视角切入，但核心原则——低需求感、真诚沟通、接受被拒绝——适用于任何性别与性取向的亲密关系。"
    },
    {
        "id": "intro",
        "part": "前言与导论",
        "enTitle": "Introduction: Movement",
        "zhTitle": "导论：内在的转变",
        "priority": "core",
        "pageStart": 13,
        "pageEnd": 19,
        "summaryZh": "作者坦诚交代自己从失恋沉迷夜店套路，到抽身研究心理学、最终理解“吸引力的本质是内在转变而非话术表演”的十年历程，并提出全书的两重“运动”：时代男性角色的更新与个人的内在成长。"
    },
    {
        "id": "ch01",
        "part": "第一部分：现实 (Reality)",
        "enTitle": "Chapter 1: Non-Neediness",
        "zhTitle": "第 1 章：低需求感",
        "priority": "core",
        "pageStart": 21,
        "pageEnd": 41,
        "summaryZh": "全书最核心的基石：男性的吸引力本质上与“需求感（Neediness）”成反比。当你过度把他人认可置于自我认同之上、急着讨好或害怕失去时，行为就会失真；而低需求感来自自尊与生活重心稳固在自己身上。"
    },
    {
        "id": "ch02",
        "part": "第一部分：现实 (Reality)",
        "enTitle": "Chapter 2: Power in Vulnerability",
        "zhTitle": "第 2 章：脆弱的力量",
        "priority": "core",
        "pageStart": 42,
        "pageEnd": 53,
        "summaryZh": "打破“强硬无懈可击才叫有魅力”的误区。真正的自信是敢于表达真实情绪、不完美与在意，不靠伪装来防卫——脆弱反而是建立真实连接与吸引力的前提。"
    },
    {
        "id": "ch03",
        "part": "第一部分：现实 (Reality)",
        "enTitle": "Chapter 3: The Gift of Truth",
        "zhTitle": "第 3 章：真诚的礼物",
        "priority": "core",
        "pageStart": 54,
        "pageEnd": 74,
        "summaryZh": "将低需求感与脆弱落到“诚实（Honesty）”上：为什么套路和讨好不仅累人、还破坏信任；真诚表达想法与边界不仅减少内耗，也会自然筛出真正同频的人。"
    },
    {
        "id": "ch04",
        "part": "第二部分：策略 (Strategy)",
        "enTitle": "Chapter 4: Polarization",
        "zhTitle": "第 4 章：极化筛选",
        "priority": "core",
        "pageStart": 76,
        "pageEnd": 91,
        "summaryZh": "你不需要让所有人都喜欢你，反而应该通过真实展示自己，把人自然分成“感兴趣”“没感觉”“明确不合适”三类。越早筛掉不合适的人，越能把精力留给真正契合的人。"
    },
    {
        "id": "ch05",
        "part": "第二部分：策略 (Strategy)",
        "enTitle": "Chapter 5: Rejection and Success",
        "zhTitle": "第 5 章：被拒绝与成功",
        "priority": "core",
        "pageStart": 92,
        "pageEnd": 100,
        "summaryZh": "重新定义“被拒绝”：绝大多数拒绝反映的是双方不匹配或对方的当下状态，而不是你的个人价值。接受拒绝、尽早筛选，是摆脱社恐与讨好感的关键。"
    },
    {
        "id": "ch06",
        "part": "第二部分：策略 (Strategy)",
        "enTitle": "Chapter 6: The Three Fundamentals",
        "zhTitle": "第 6 章：三大基石",
        "priority": "normal",
        "pageStart": 101,
        "pageEnd": 108,
        "summaryZh": "把全书后续行动拆成三个支柱：Honest Living（真诚生活）、Honest Action（真诚行动）、Honest Communication（真诚沟通），形成从内到外的完整框架。"
    },
    {
        "id": "ch07",
        "part": "第三部分：真诚生活 (Honest Living)",
        "enTitle": "Chapter 7: Demographics",
        "zhTitle": "第 7 章：找到同频人群",
        "priority": "practical",
        "pageStart": 110,
        "pageEnd": 127,
        "summaryZh": "讲解“人群匹配度（Demographics）”：在不同生活圈子和环境里，你的特质会得到完全不同的反馈。与其在不适合自己的场地硬卷，不如去真正欣赏你的圈层认识人。"
    },
    {
        "id": "ch08",
        "part": "第三部分：真诚生活 (Honest Living)",
        "enTitle": "Chapter 8: Lifestyle and Presentation",
        "zhTitle": "第 8 章：生活状态与外在呈现",
        "priority": "practical",
        "pageStart": 128,
        "pageEnd": 144,
        "summaryZh": "覆盖穿搭、发型、体态、健身和日常生活质量。不是要把你包装成另一个人，而是用清爽、克制、得体的外在，降低第一印象的摩擦成本。"
    },
    {
        "id": "ch09",
        "part": "第四部分：真诚行动 (Honest Action)",
        "enTitle": "Chapter 9: What Are Your Stories?",
        "zhTitle": "第 9 章：你在讲什么故事？",
        "priority": "normal",
        "pageStart": 146,
        "pageEnd": 162,
        "summaryZh": "剖析人们用来逃避行动的自我叙事（例如“我不擅长聊天”“我条件不够好”），教你识别限制性信念，用真实的行动经验替代脑海里的预设。"
    },
    {
        "id": "ch10",
        "part": "第四部分：真诚行动 (Honest Action)",
        "enTitle": "Chapter 10: How To Overcome Anxiety",
        "zhTitle": "第 10 章：如何克服焦虑",
        "priority": "practical",
        "pageStart": 163,
        "pageEnd": 175,
        "summaryZh": "针对社交与接近焦虑的实用指南：焦虑不会在原地空想时消失，只能通过循序渐进、可承受的小步暴露练习慢慢脱敏，与《当下的力量》里的觉察思路互相印证。"
    },
    {
        "id": "ch11",
        "part": "第五部分：真诚沟通 (Honest Communication)",
        "enTitle": "Chapter 11: Your Intentions",
        "zhTitle": "第 11 章：你的意图",
        "priority": "practical",
        "pageStart": 177,
        "pageEnd": 191,
        "summaryZh": "探讨沟通中最底层的东西：你说话时的真实意图（是为了获得认可，还是出于真诚的好奇与分享）。意图清晰，说话自然就少了很多拧巴和讨好。"
    },
    {
        "id": "ch12",
        "part": "第五部分：真诚沟通 (Honest Communication)",
        "enTitle": "Chapter 12: How To Flirt Better",
        "zhTitle": "第 12 章：更自然地互动与调情",
        "priority": "practical",
        "pageStart": 192,
        "pageEnd": 213,
        "summaryZh": "讲解跳出“面试官式查户口”、多用真实感受与陈述句、允许短暂停顿，以及如何用轻松自然的方式传递好感（其中偏欧美夜店的例子可酌情略过）。"
    },
    {
        "id": "ch13",
        "part": "第五部分：真诚沟通 (Honest Communication)",
        "enTitle": "Chapter 13: The Dating Process",
        "zhTitle": "第 13 章：约会推进过程",
        "priority": "practical",
        "pageStart": 214,
        "pageEnd": 225,
        "summaryZh": "梳理从线上/初识到约见面、约会中相处与后续推进的整体节奏，强调清晰、主动、低压力与彼此尊重。"
    },
    {
        "id": "ch14",
        "part": "第五部分：真诚沟通 (Honest Communication)",
        "enTitle": "Chapter 14: Physicality and Sex",
        "zhTitle": "第 14 章：肢体接触与亲密关系",
        "priority": "normal",
        "pageStart": 226,
        "pageEnd": 242,
        "summaryZh": "讨论亲密关系里的边界感、舒适度与坦诚沟通（主要面向已建立信任后的推进阶段，可根据自身节奏选择性阅读）。"
    },
    {
        "id": "conclusion",
        "part": "结语与附录",
        "enTitle": "Conclusion: Moving Ahead",
        "zhTitle": "结语：继续前行",
        "priority": "normal",
        "pageStart": 243,
        "pageEnd": 247,
        "summaryZh": "作者总结全书并给出可落地的阶段性行动清单，提醒读者把变化放进日常里一点点积累，而不是追求一夜脱胎换骨。"
    },
    {
        "id": "epilogue",
        "part": "结语与附录",
        "enTitle": "Epilogue: What If It Was a Gift?",
        "zhTitle": "后记：如果这是一份礼物呢？",
        "priority": "normal",
        "pageStart": 248,
        "pageEnd": 251,
        "summaryZh": "以温和的视角回望孤独、挫折与自我怀疑：它们往往不是人生的缺陷，而是推动你认识自己、建立真实关系的契机。"
    },
    {
        "id": "glossary",
        "part": "结语与附录",
        "enTitle": "Glossary",
        "zhTitle": "核心术语表",
        "priority": "normal",
        "pageStart": 252,
        "pageEnd": 258,
        "summaryZh": "按字母顺序整理全书出现过的核心概念（如 Anxiety、Demographics、Neediness、Polarization、Vulnerability 等），方便随时查阅。"
    },
    {
        "id": "further",
        "part": "结语与附录",
        "enTitle": "Further Reading & About the Author",
        "zhTitle": "延伸阅读与作者简介",
        "priority": "normal",
        "pageStart": 259,
        "pageEnd": 260,
        "summaryZh": "作者推荐的延伸阅读资源与个人背景介绍。"
    }
]

SENTENCE_END_RE = re.compile(r'[\.\?\!\"”’\:\)\]]$')
SKIP_TOP_RE = [
    re.compile(r'^Chapter\s+\d+\s*$', re.I),
    re.compile(r'^Part\s+[IVX]+\s*:.*$', re.I),
    re.compile(r'^Foreword to the Revised Edition\s*$', re.I),
    re.compile(r'^A Quick Note to Female and LGBT Readers\s*$', re.I),
    re.compile(r'^Introduction\s*:\s*Movement\s*$', re.I),
    re.compile(r'^Conclusion\s*:?\s*$', re.I),
    re.compile(r'^Moving Ahead\s*$', re.I),
    re.compile(r'^Epilogue\s*:?\s*$', re.I),
    re.compile(r'^What If It Was a Gift\?\s*$', re.I),
    re.compile(r'^Glossary\s*$', re.I),
    re.compile(r'^Further Reading\s*$', re.I),
    re.compile(r'^About the Author\s*$', re.I),
]


def parse_pages():
    res = subprocess.run(
        ["pdftotext", "-bbox", PDF_PATH, "-"],
        capture_output=True,
        text=True,
        check=True,
    )
    xml_text = res.stdout
    root = ET.fromstring(xml_text)
    ns = {"x": "http://www.w3.org/1999/xhtml"}
    pages = root.findall(".//x:page", ns)
    parsed_pages = {}
    for p_idx, page in enumerate(pages, 1):
        words = page.findall(".//x:word", ns)
        lines = []
        for w in words:
            text = (w.text or "").strip()
            if not text:
                continue
            y = float(w.attrib["yMin"])
            h = float(w.attrib["yMax"]) - y
            x = float(w.attrib["xMin"])
            if not lines or abs(lines[-1]["y"] - y) > 3.0:
                lines.append({"y": y, "h": h, "x": x, "words": [text]})
            else:
                lines[-1]["h"] = max(lines[-1]["h"], h)
                lines[-1]["words"].append(text)
        page_lines = []
        for ln in lines:
            text = " ".join(ln["words"]).strip()
            text = re.sub(r"\s+([,.;:?!’”\)])", r"\1", text)
            text = text.replace("“ ", "“").replace("( ", "(")
            page_lines.append({
                "y": ln["y"],
                "h": ln["h"],
                "x": ln["x"],
                "text": text,
            })
        parsed_pages[p_idx] = page_lines
    return parsed_pages


def is_heading_line(ln):
    text = ln["text"]
    if ln["h"] >= 19.0:
        return True
    if ln["x"] > 105.0 and len(text) < 70 and not SENTENCE_END_RE.search(text):
        return True
    return False


def is_skip_header(text, en_title):
    cleaned = text.strip()
    if cleaned.lower() == en_title.lower():
        return True
    if ":" in en_title:
        right = en_title.split(":", 1)[1].strip()
        if cleaned.lower() == right.lower():
            return True
    for pat in SKIP_TOP_RE:
        if pat.match(cleaned):
            return True
    return False


def extract_section(sec, parsed_pages):
    raw_blocks = []
    for p_num in range(sec["pageStart"], sec["pageEnd"] + 1):
        lines = parsed_pages.get(p_num, [])
        if not lines:
            continue
        prev_y = None
        for idx, ln in enumerate(lines):
            text = ln["text"]
            if not text:
                continue
            # Ignore pure page numbers if any
            if re.fullmatch(r"\d{1,3}", text) and ln["y"] > 760:
                continue
            heading = is_heading_line(ln)
            dy = (ln["y"] - prev_y) if prev_y is not None else 999.0
            prev_y = ln["y"]

            if idx == 0 and raw_blocks:
                prev_block = raw_blocks[-1]
                if (
                    not heading
                    and prev_block["type"] == "p"
                    and not SENTENCE_END_RE.search(prev_block["en"])
                ):
                    prev_block["en"] = prev_block["en"].rstrip() + " " + text
                    continue

            if heading:
                if raw_blocks and raw_blocks[-1]["type"] == "h" and dy < 28.0:
                    raw_blocks[-1]["en"] += " " + text
                else:
                    raw_blocks.append({"type": "h", "en": text})
            elif dy >= 22.0 or not raw_blocks or raw_blocks[-1]["type"] == "h":
                raw_blocks.append({"type": "p", "en": text})
            else:
                # Merge hyphenated line breaks cleanly
                if raw_blocks[-1]["en"].endswith("-") and len(raw_blocks[-1]["en"]) > 1 and raw_blocks[-1]["en"][-2].isalpha():
                    raw_blocks[-1]["en"] = raw_blocks[-1]["en"][:-1] + text
                else:
                    raw_blocks[-1]["en"] += " " + text

    # Strip duplicated title headers at the very start of the chapter
    while raw_blocks and raw_blocks[0]["type"] == "h" and is_skip_header(raw_blocks[0]["en"], sec["enTitle"]):
        raw_blocks.pop(0)
    # Also handle cases where title appeared as normal-height text on line 1
    while raw_blocks and len(raw_blocks[0]["en"]) < 70 and is_skip_header(raw_blocks[0]["en"], sec["enTitle"]):
        raw_blocks.pop(0)

    # Clean whitespace and assign IDs
    paragraphs = []
    word_count = 0
    for i, b in enumerate(raw_blocks, 1):
        en = re.sub(r"\s+", " ", b["en"]).strip()
        if not en:
            continue
        paragraphs.append({
            "id": f"p{i}",
            "type": b["type"],
            "en": en,
        })
        word_count += len(en.split())

    return paragraphs, word_count


def main():
    if not PDF_PATH:
        print("Usage: python3 scripts/extract_models.py <path-to-models.pdf>", file=sys.stderr)
        sys.exit(1)
    CHAPTERS_DIR.mkdir(parents=True, exist_ok=True)
    print(f"Parsing PDF: {PDF_PATH} ...")
    parsed_pages = parse_pages()
    print(f"Parsed {len(parsed_pages)} pages.")

    manifest = []
    total_words = 0
    for sec in SECTIONS:
        paragraphs, word_count = extract_section(sec, parsed_pages)
        total_words += word_count
        ch_data = {
            "id": sec["id"],
            "part": sec["part"],
            "enTitle": sec["enTitle"],
            "zhTitle": sec["zhTitle"],
            "paragraphs": paragraphs,
        }
        ch_path = CHAPTERS_DIR / f"{sec['id']}.json"
        ch_path.write_text(json.dumps(ch_data, ensure_ascii=False, indent=2), encoding="utf-8")

        manifest.append({
            "id": sec["id"],
            "part": sec["part"],
            "enTitle": sec["enTitle"],
            "zhTitle": sec["zhTitle"],
            "priority": sec["priority"],
            "summaryZh": sec["summaryZh"],
            "pageStart": sec["pageStart"],
            "pageEnd": sec["pageEnd"],
            "paragraphCount": len(paragraphs),
            "wordCount": word_count,
        })
        print(f"  {sec['id']:10s} | {len(paragraphs):3d} blocks | {word_count:5d} words | {sec['zhTitle']}")

    manifest_path = OUT_DIR / "manifest.json"
    manifest_path.write_text(json.dumps(manifest, ensure_ascii=False, indent=2), encoding="utf-8")
    print(f"\nDone! Total: {len(manifest)} sections, {total_words} words.")


if __name__ == "__main__":
    main()
