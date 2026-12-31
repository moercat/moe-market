#!/usr/bin/env python3
"""Generate documentation only, within the 18 explicitly listed project docs directories."""
import hashlib
import html
import json
import os
import shutil
import zipfile
from pathlib import Path

from layouts import svg, wireframe

HERE = Path(__file__).resolve().parent
MARKET = HERE.parents[1]
DEVELOPER = MARKET.parent
PROFILES = json.loads((HERE / "project-profiles.json").read_text())
DATA_PATH = MARKET / "docs/ui-flow-plan.json"
OUT = MARKET / "artifacts/ui-design-handoff-20261231"
REVISION = PROFILES["revision"]
GAME_IDS = {
    "mini-metro", "town-mayor", "elevator-sim", "ember-spire", "rune-duel",
    "element-td", "auto-chess", "spirit-pets", "survivors", "dungeon-lord",
    "mercenary-dungeon", "pet-kingdom", "pocket-beasts", "ninja-senki", "pvz-goty",
}
ALLOWED = {
    **{pid: (DEVELOPER / "GameWorkspace/workspaces/code-lab/projects" / pid).resolve()
       for pid in GAME_IDS},
    **{pid: (DEVELOPER / pid).resolve() for pid in ("moe-market", "legado", "noname")},
}
GENERATED = []
SCENES = {
    "transit", "town", "building", "route", "cardbattle", "rpgbattle", "boardprep",
    "shopstrip", "shopboard", "boardbattle", "tower", "dungeonprep", "dungeonbattle",
    "formation", "squad", "cardtable", "swarm", "action", "explore", "lawn", "grid",
    "aquarium", "garden", "duel", "hostgame",
}
COMPOSITES = {
    "mini-metro/15", "town-mayor/11", "town-mayor/14", "elevator-sim/13",
    "ember-spire/16", "ember-spire/17", "rune-duel/14", "rune-duel/17",
    "element-td/15", "element-td/17", "auto-chess/15", "spirit-pets/17",
    "spirit-pets/19", "survivors/10", "survivors/12", "dungeon-lord/13",
    "dungeon-lord/15", "dungeon-lord/16", "mercenary-dungeon/14",
    "mercenary-dungeon/15", "pet-kingdom/01", "pet-kingdom/08",
    "pet-kingdom/18", "pocket-beasts/01", "pocket-beasts/16",
    "pvz-goty/16", "pvz-goty/19",
}
P0 = {
    "moe-market/11", "legado/06", "noname/11", "auto-chess/07",
    "spirit-pets/06", "spirit-pets/11", "pet-kingdom/01", "pet-kingdom/06",
    "ninja-senki/02", "ninja-senki/10",
}
NAMES = {
    "页": "独立页面", "窗": "决策／操作弹窗", "层": "上下文操作层",
    "详": "对象详情", "态": "反馈／模式状态", "组": "组合项：按任务拆载体",
}


def write(path, content):
    path = Path(path)
    assert any(path.is_relative_to(root / "docs") for root in ALLOWED.values()), path
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_text(content, encoding="utf-8")
    GENERATED.append(path)


def link(path, base):
    return Path(os.path.relpath(path, base)).as_posix()


def historical(path, filename):
    if not path.exists():
        return
    old = path.parent / "archive" / filename
    if not old.exists():
        write(old, "> 历史记录：本文件早于 hierarchy-v2。文中的实施／验收描述只对应当时范围，当前目标以新的 PAGE_FLOW_PLAN.md 和 UI_DESIGN_HANDOFF.md 为准。\n\n" + path.read_text())
    else:
        GENERATED.append(old)


def load_notes():
    result, pid = {}, None
    for line in (HERE / "page-notes.txt").read_text().splitlines():
        if not line or line.startswith("#"):
            continue
        if line.startswith("["):
            pid = line[1:-1]
            continue
        fields = line.split("|")
        assert len(fields) == 5, line
        num, kind, composition, on_demand, check = fields
        key = pid + "/" + num
        assert key not in result, key
        result[key] = (kind, composition, on_demand, check)
    return result


def sizing(kind):
    if kind in {"detail", "choice", "reward", "pause"}:
        return "短内容按内容收缩；只设可用区域内的最大高度；标题／关闭和必要动作可达，正文超长才滚动。候选多或需多步管理时切功能页。"
    if kind in {"context", "listlayer", "cardlistlayer", "readmenu"}:
        return "局部层位置服从当前对象与操作路径；默认不铺满整个屏幕，所需场景可见。长列表只滚内容；空间不足时切专门内容页。"
    if kind in SCENES:
        return "场景铺到可用画面；HUD 与控件避让遮挡；不把整张桌面画布等比缩成细小手机控件，按方向与宽度重排。"
    if kind in {"feedback", "guide", "dialogue"}:
        return "提示／对白随当前文本收缩，必要时分段；不设撑满屏幕的最小高度，不挡关键对象和下一步操作。"
    return "页面框架稳定，列表／正文承担滚动。窄屏双栏改为列表到详情，主操作保持可达；保留合理内容边距。"


def surface(row, kind):
    if row["id"] in COMPOSITES:
        return "组"
    if kind in {"context", "listlayer", "cardlistlayer", "readmenu", "shopstrip"}:
        return "层"
    if kind == "detail":
        return "详"
    if kind in {"choice", "reward", "pause"}:
        return "窗"
    if kind in {"feedback", "guide", "dialogue", "empty"}:
        return "态"
    return row.get("original_carrier", row["carrier"])


def gestures(kind, original):
    if kind == "action":
        return "点按／按住服从攻击、瞄准、蓄力与多指输入；完整说明放选人、暂停或图鉴。不能将战斗按住抢成详情。"
    if kind in {"reader", "readmenu"}:
        return original + "。阅读正文保留选词标注；帮助正文的选择和滚动不触发业务动作。"
    if kind == "detail":
        return "只读；本体点按或长按进入，关闭返回原对象。长按成功只抑制本次点击，下一次独立点击正常。"
    return original.rstrip("。") + "。长按若提供说明则只读；拖动／滚动后取消长按；长按生效后，松手不再执行该次点击，下一次独立点按正常。"


def timing(p):
    text = p["clock"].rstrip("。")
    if p["id"] == "moe-market":
        return text + "。开关弹层不重启任务，离开下载列表不取消后台下载。"
    if p["id"] == "legado":
        return text + "。目录、字号与菜单切换保持文字锚点，离开任务页不取消后台下载。"
    return text + "。局外未开局时无战斗时钟；从局内进入则按该规则保持并恢复上下文。"


def acceptance(row, kind, check):
    checks = [
        check,
        "打开、关闭和返回按层进行；原选择、页签、筛选、滚动或场景视角保持。",
        "核对长名称、大字体、短内容、超长内容、空／错／禁用状态；控件可读可点，无裁切和横向越界。",
    ]
    if kind in SCENES:
        checks.append("实际点按／拖动／多指与屏幕坐标一致；关键对象、目标路径和演出区不被常驻面板遮住。")
    elif kind in {"choice", "reward", "shop", "summon", "selection", "manage", "listlayer"}:
        checks.append("查看与取消无副作用；资源消耗、奖励领取、候选刷新和阶段推进均遵守现有规则，单次生效。")
    else:
        checks.append("不残留透明输入层、焦点或触点；后台恢复不白屏、不误触发主动作。")
    return checks


def enrich(data):
    notes = load_notes()
    ids = {r["id"] for p in data["projects"] for r in p["rows"]}
    assert ids == set(notes), (ids - notes.keys(), notes.keys() - ids)
    assert len(ids) == 279
    data.update({
        "schema_version": 2, "date": PROFILES["date"], "revision": REVISION,
        "status": "design-handoff-unverified",
        "scope": "本轮仅文档与线框，不修改业务代码；设计状态与现有实现分开。",
        "reference_document": "ui-design/REFERENCE_REVIEW.md",
        "master_document": "UI_DESIGN_HANDOFF.md",
    })
    for p in data["projects"]:
        root = Path(p["root"]).resolve()
        assert root == ALLOWED[p["id"]] and root.is_dir(), root
        p["root"] = str(root)
        p["handoff"] = PROFILES["projects"][p["id"]]
        p["documentation_href"] = link(root / "docs/PAGE_FLOW_PLAN.md", MARKET / "docs")
        for row in p["rows"]:
            kind, composition, on_demand, check = notes[row["id"]]
            row.setdefault("original_carrier", row["carrier"])
            row["carrier"] = surface(row, kind)
            row["design"] = {
                "status": "待对照当前实现；未按本版验收",
                "priority": "P0" if row["id"] in P0 else "P1" if kind in SCENES or row["id"].split("/")[1] in p["handoff"]["key_pages"] else "P2",
                "layout_type": kind,
                "composition": composition,
                "on_demand": on_demand,
                "reserved_space": p["handoff"]["scene"] if kind in SCENES else "主视觉、对象比较和当前操作保留空间，低频内容按需进入；空处不强行填资料，短窗口随内容收缩。",
                "sizing_scroll": sizing(kind),
                "gestures": gestures(kind, row["gesture"]),
                "timing": timing(p),
                "acceptance": acceptance(row, kind, check),
                "shared_contracts": ["返回与状态保持", "输入不穿透", "安全区单层消费", "素材身份与可见性", "证据与实现状态分开"],
                "wireframe_file": "ui-design/wireframes/" + row["id"].split("/")[1] + ".svg",
                "wireframe": wireframe(kind, p, row),
            }
    return data


def source_files(p):
    root = Path(p["root"])
    if p["id"] == "moe-market":
        names = ["site/app.js", "site/app.css", "site/player.js", "site/player.css", "site/game-host.js"]
    elif p["id"] == "noname":
        names = ["apps/core/mode/identity.js", "apps/core/mode/hexrogue.js", "apps/core/mode/tavern.js", "apps/core/noname/ui"]
    elif p["id"] == "legado":
        names = ["app/src/main"]
    else:
        names = ["index.html", "src/main.js", "src/style.css", "src/art.js"]
    return [name for name in names if (root / name).exists()]


def project_document(p):
    root, h = Path(p["root"]), p["handoff"]
    docs = root / "docs"
    master = link(MARKET / "docs/UI_DESIGN_HANDOFF.md", docs)
    browser = link(MARKET / "docs/ui-flow-plan.html", docs)
    refs = link(HERE / "REFERENCE_REVIEW.md", docs)
    old = "archive/PAGE_FLOW_PLAN.before-hierarchy-v2.md"
    text = [
        "# " + p["name"] + "：页面设计与实现交接",
        "",
        "版本：" + REVISION + "。状态：**目标设计，待实现／待本版验收**。本轮没有修改业务代码。",
        "",
        "旧实现与旧检查记录保留在[历史方案](" + old + ")。其中“已实施／已验收”不代表满足本版的层级、留白、载体和操作要求。",
        "",
        "## 1. 接手入口",
        "",
        "- 具体工程：" + str(root),
        "- [共性契约与验收要求](" + master + ")",
        "- [可筛选方案与线框](" + browser + "#" + p["id"] + ")",
        "- [截图参考及本地采用点](" + refs + ")",
        "- [实现状态、负责人和证据记录](UI_IMPLEMENTATION_TRACKER.md)",
        "- 已核实存在的实现入口：" + "、".join("[" + s + "](../" + s + ")" for s in source_files(p)),
        "",
        "## 2. 本作方向与核心流程",
        "",
        "**视觉方向**：" + h["direction"],
        "",
        "**场景空间**：" + h["scene"],
        "",
        "**关键关系**：" + "；".join(h["signature"]) + "。",
        "",
        "**核心路径**：" + p["flow"],
        "",
        "**对象与状态**：" + p["anchor"],
        "",
        "**时钟**：" + p["clock"],
        "",
        "**接手注意**：" + h["handoff"],
        "",
        "**截图依据**：" + ("、".join("[" + key + "](" + refs + "#" + key.lower() + ")" for key in h["references"]) if h["references"] else "以本地流程、用户目标与共性布局契约为依据，不套商业首页模板。"),
        "",
        "## 3. 页面清单与任务优先级",
        "",
        "P0 先复现并修可靠性；P1 核心流程与构图；P2 次级管理与信息完善。优先级是施工顺序，不代表当前实现完成度。",
        "",
        "| 页号 | 页面／状态 | 目标载体 | 优先级 |",
        "| --- | --- | --- | --- |",
    ]
    for row in p["rows"]:
        num = row["id"].split("/")[1]
        text.append("| [" + num + "](#page-" + num + ") | " + row["name"] + " | " + NAMES[row["carrier"]] + " | " + row["design"]["priority"] + " |")
    text += [
        "", "## 4. 核心状态线框", "",
        "线框表达区域关系，虚线和底色是标注，不要求做成成品边框；比例是起点，实际尺寸按手机方向、可读性与触控调整。",
        "",
    ]
    for num in h["key_pages"]:
        row = next(x for x in p["rows"] if x["id"].endswith("/" + num))
        text += ["**" + num + " · " + row["name"] + "**", "", "![" + row["name"] + "布局线框](" + row["design"]["wireframe_file"] + ")", "", row["design"]["composition"], ""]
    text += ["## 5. 逐页设计", "", "组合项中的不同任务应分别选择载体，不要求合成一张窗口。对象／数据清单说明功能范围，首层取舍以本页“布局与信息层级”为准。", ""]
    for row in p["rows"]:
        num = row["id"].split("/")[1]
        d = row["design"]
        text += [
            '<a id="page-' + num + '"></a>',
            "",
            "### " + num + ". " + row["name"],
            "",
            "- **稳定页号**：" + row["id"],
            "- **状态／优先级**：" + d["status"] + "；" + d["priority"],
            "- **目标载体**：" + NAMES[row["carrier"]],
            "- **进入／完成动线**：" + row["flow"],
            "- **对象与数据范围**：" + row["display"],
            "- **布局与信息层级**：" + d["composition"],
            "- **按需出现**：" + d["on_demand"],
            "- **操作区**：" + row["actions"],
            "- **留给场景／任务的空间**：" + d["reserved_space"],
            "- **尺寸与滚动**：" + d["sizing_scroll"],
            "- **点按／长按／拖动**：" + d["gestures"],
            "- **时间与输入**：" + d["timing"],
            "- **关闭／返回／状态保持**：" + row["back"] + "。关闭上层不跳过中间层；取消不执行当前动作。",
            "",
            "![" + row["name"] + "布局示意](" + d["wireframe_file"] + ")",
            "",
            "**本页验收**",
            "",
        ]
        text += [str(i) + ". " + c for i, c in enumerate(d["acceptance"], 1)]
        text += [""]
        target = docs / d["wireframe_file"]
        write(target, svg(d["wireframe"], p["name"] + " · " + row["name"], d["composition"]) + "\n")
    text += [
        "## 6. 实现交付要求", "",
        "1. 先按页号对照现有实现，记录已有、部分已有、待做与阻塞；不要回滚已有用户改动。",
        "2. 先交付 P0 与核心三态的实际截图，再补齐其余页面；没有画面和输入证据不能只凭边界测试宣称完成。",
        "3. 每项记录默认、展开、返回、长内容、空错禁用、阶段变化，以及资源／奖励是否单次生效。",
        "4. 验证舞台缩放后的实际触控范围、安全区、横屏、系统栏和后台恢复；无设备明确待真机。",
        "5. 业务逻辑、存档与版本身份沿用现有规则；设计和验收状态分别更新。本次交接不授权自动发布。",
        "",
    ]
    historical(docs / "PAGE_FLOW_PLAN.md", "PAGE_FLOW_PLAN.before-hierarchy-v2.md")
    write(docs / "PAGE_FLOW_PLAN.md", "\n".join(text))


def tracker_document(p):
    path = Path(p["root"]) / "docs/UI_IMPLEMENTATION_TRACKER.md"
    if path.exists():
        # Implementation evidence is maintained by the implementer, never regenerated.
        GENERATED.append(path)
        return
    out = [
        "# " + p["name"] + "：实现与验收记录", "",
        "设计基线：" + REVISION + "。对应 [PAGE_FLOW_PLAN.md](PAGE_FLOW_PLAN.md)。",
        "",
        "本表由实现者维护，生成器不会覆盖已有内容。初始状态均为待对照，不表示功能缺失或已经完成。",
        "",
        "建议现状：待对照／已有／部分已有／待实现／阻塞。建议验收：未验／自测通过／待真机／已验收。",
        "",
        "证据记录截图或录像路径、视口／设备、输入步骤、返回与计时结果。设计目标与实际实现分别记录。",
        "",
        "| 页号 | 页面／状态 | 优先级 | 现状 | 负责人 | 本版验收 | 证据／阻塞 |",
        "| --- | --- | --- | --- | --- | --- | --- |",
    ]
    for row in p["rows"]:
        num = row["id"].split("/")[1]
        out.append("| [" + row["id"] + "](PAGE_FLOW_PLAN.md#page-" + num + ") | " + row["name"] + " | " + row["design"]["priority"] + " | 待对照 | — | 未验 | — |")
    out += ["", "## 本项目实现说明", "", "- 实际修改范围：待填写。", "- 逻辑与存档兼容：待填写。", "- 已跑验证及覆盖边界：待填写。", "- 设备与宿主待验：待填写。", "- 遗留与后续任务：待填写。", ""]
    write(path, "\n".join(out))


def index_document(data):
    path = MARKET / "docs/PRODUCT_PAGE_FLOWS.md"
    historical(path, "PRODUCT_PAGE_FLOWS.before-hierarchy-v2.md")
    out = [
        "# 喵仓产品群：页面设计与实施索引", "",
        "版本：" + REVISION + "。**目标设计／待实现与本版验收**。本轮仅文档、结构化方案与线框。",
        "",
        "共 18 个项目、279 项页面／交互状态。同类内容共享模板，组合项按不同任务拆载体；数量不代表完成度。",
        "",
        "- [总交接：层级、载体、手势、时钟、安全区、素材、验收](UI_DESIGN_HANDOFF.md)",
        "- [打开可筛选的逐页设计浏览器](ui-flow-plan.html)",
        "- [实际截图观察与采用点](ui-design/REFERENCE_REVIEW.md)",
        "- [结构化页面方案](ui-flow-plan.json)",
        "- [前版方案与历史实施记录](archive/PRODUCT_PAGE_FLOWS.before-hierarchy-v2.md)",
        "",
        "## 项目与核心流程", "",
        "| 项目 | 页面项 | 核心流程 |", "| --- | --- | --- |",
    ]
    for p in data["projects"]:
        out.append("| [" + p["name"] + "](" + p["documentation_href"] + ") | " + str(len(p["rows"])) + " | " + p["flow"] + " |")
    out += [
        "", "## 交给实现者的任务拆分", "",
        "每个项目独立一组任务，使用本项目 docs/PAGE_FLOW_PLAN.md 的稳定页号，不把 18 个项目合成一个全局 UI 改造提交。",
        "",
        "| 批次 | 目标 | 完成证据 |", "| --- | --- | --- |",
        "| A：现状与可靠性 | 复现 P0，核对角色可见性、裁切、对比、触控、缺数据、安全区 | 问题页号、复现步骤、改前改后画面与正常输入 |",
        "| B：核心循环 | 大厅、准备／探索、采购或决策、战斗、返回 | 连续走完本作主路径，阶段工具变化正确 |",
        "| C：次级页面 | 养成、图鉴、研究、长期商店、设置、战报 | 按页核对，返回状态与滚动位置保持 |",
        "| D：视觉与设备 | 素材筛选、边界主次、演出空间、横屏和宿主 | 实际视口截图、触控数据、设备未验项 |",
        "",
        "喵仓宿主与各游戏先约定安全区消费和返回协作；其他项目可独立推进。短弹窗、对象详情、采购层、功能页分别实现其职责。",
        "",
        "当前没有项目因本轮文档更新而被标为已实现。之前小小棋阵、符文决斗的局部试作需继续对照本版验收；旧测试通过仅代表其覆盖范围。",
        "",
    ]
    write(path, "\n".join(out))


def build():
    data = enrich(json.loads(DATA_PATH.read_text()))
    for p in data["projects"]:
        project_document(p)
        tracker_document(p)
    write(DATA_PATH, json.dumps(data, ensure_ascii=False, indent=2) + "\n")
    index_document(data)
    template = (HERE / "browser.template.html").read_text()
    encoded = json.dumps(data, ensure_ascii=False, separators=(",", ":")).replace("<", "\\u003c")
    assert template.count("__HANDOFF_DATA__") == 1
    write(MARKET / "docs/ui-flow-plan.html", template.replace("__HANDOFF_DATA__", encoded))
    # Include hand-authored documentation sources in the portable documentation bundle.
    for p in [MARKET / "docs/UI_DESIGN_HANDOFF.md", HERE / "REFERENCE_REVIEW.md",
              HERE / "page-notes.txt", HERE / "project-profiles.json",
              HERE / "layouts.py", HERE / "build_handoff.py", HERE / "browser.template.html",
              HERE / "README.md"]:
        if p.exists():
            GENERATED.append(p)
    GENERATED.extend(sorted((HERE / "references").glob("*.png")))
    OUT.mkdir(parents=True, exist_ok=True)
    manifest = {
        "revision": REVISION, "status": "documentation-only", "projects": len(data["projects"]),
        "pages": sum(len(p["rows"]) for p in data["projects"]),
        "files": [
            {"path": str(p), "sha256": hashlib.sha256(p.read_bytes()).hexdigest()}
            for p in sorted(set(GENERATED))
        ],
    }
    (OUT / "documentation-manifest.json").write_text(json.dumps(manifest, ensure_ascii=False, indent=2) + "\n")
    with zipfile.ZipFile(OUT / "ui-design-handoff.zip", "w", zipfile.ZIP_DEFLATED) as bundle:
        bundle.writestr("START_HERE.md", "# UI 设计交接\n\n先打开 moe-market/docs/UI_DESIGN_HANDOFF.md 或 moe-market/docs/ui-flow-plan.html。\n\n各项目 docs/PAGE_FLOW_PLAN.md 可直接交给实现者。所有线框为目标设计，不代表已有代码通过验收。源码需使用对应项目工作区；本包只含文档。\n")
        for p in sorted(set(GENERATED)):
            bundle.write(p, p.relative_to(DEVELOPER).as_posix())
    print(json.dumps({"projects": manifest["projects"], "pages": manifest["pages"],
                      "documentation_files": len(manifest["files"]),
                      "bundle": str(OUT / "ui-design-handoff.zip")}, ensure_ascii=False))


if __name__ == "__main__":
    build()
