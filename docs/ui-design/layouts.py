"""Documentation-only wireframe library. Coordinates describe proposals, not runtime layout."""
import html
import textwrap


def r(x, y, w, h, label, role="content"):
    return {"x": x, "y": y, "w": w, "h": h, "label": label, "role": role}


LANDSCAPE = {
    "home": [
        r(24, 20, 350, 42, "作品名称 · 当前进度", "hud"),
        r(46, 82, 500, 270, "主视觉 / 场景预览\n保留连续空间", "reserved"),
        r(606, 142, 172, 54, "继续 / 开始", "primary"),
        r(606, 220, 172, 45, "选择模式", "control"),
        r(580, 322, 230, 36, "图鉴 · 成长 · 菜单", "hud"),
    ],
    "selection": [
        r(18, 12, 808, 34, "返回 · 选择对象", "hud"),
        r(28, 64, 210, 254, "候选列表\n仅列表区滚动", "content"),
        r(276, 66, 326, 254, "当前对象主视觉\n简短特点 / 条件", "reserved"),
        r(640, 70, 176, 190, "当前必要摘要\n完整机制按需查看", "content"),
        r(646, 320, 160, 46, "确认 / 进入", "primary"),
    ],
    "setup": [
        r(20, 14, 804, 32, "返回 · 本次配置", "hud"),
        r(38, 70, 390, 250, "当前角色 / 地图 / 挑战\n保留预览空间", "reserved"),
        r(466, 68, 334, 214, "核心配置\n高级规则默认收起", "content"),
        r(622, 316, 176, 48, "开始 / 继续", "primary"),
    ],
    "library": [
        r(20, 12, 804, 32, "返回 · 分类 · 搜索", "hud"),
        r(28, 62, 788, 254, "对象列表 / 卡片\n摘要适量 · 内容区滚动", "content"),
        r(32, 334, 450, 30, "本体点按 / 长按查看", "hud"),
    ],
    "manage": [
        r(20, 12, 804, 32, "返回 · 当前管理任务", "hud"),
        r(28, 64, 278, 290, "对象列表 / 当前队伍\n内容区独立滚动", "content"),
        r(334, 64, 482, 220, "所选对象 · 分类标签\n当前数据 / 变化预览", "content"),
        r(620, 314, 182, 46, "本次有效操作", "primary"),
    ],
    "detailpage": [
        r(20, 12, 804, 32, "返回 · 对象名称", "hud"),
        r(32, 66, 334, 240, "身份 / 形象 / 截图", "reserved"),
        r(398, 66, 402, 216, "简介与必要数据\n长说明按需展开", "content"),
        r(612, 320, 188, 46, "当前主操作", "primary"),
    ],
    "reader": [
        r(24, 14, 796, 30, "返回 · 当前主题 / 章节", "hud"),
        r(52, 70, 740, 276, "正文 / 示意\n单一内容区滚动 · 适当边距", "content"),
    ],
    "preview": [
        r(20, 12, 804, 32, "返回 · 当前角色", "hud"),
        r(44, 72, 430, 264, "角色与动作预览\n一次聚焦一个技能", "reserved"),
        r(514, 70, 286, 230, "技能分类 / 当前说明\n长数值按需查看", "content"),
        r(530, 322, 258, 32, "切换技能 · 返回", "control"),
    ],
    "transit": [
        r(18, 10, 808, 28, "时间 · 运量 · 必要资源 · 暂停", "hud"),
        r(82, 50, 680, 310, "线路 / 车站 / 客流\n画线与平移空间", "reserved"),
        r(12, 126, 52, 150, "线路\n工具", "control"),
        r(784, 110, 46, 182, "颜色\n资源", "control"),
    ],
    "town": [
        r(18, 10, 808, 28, "日期 · 资源 · 当前目标 · 菜单", "hud"),
        r(24, 54, 796, 300, "城镇 / 设施 / 人物\n观察与点选场景", "reserved"),
        r(640, 322, 170, 40, "管理入口", "control"),
    ],
    "building": [
        r(18, 10, 808, 28, "目标 · 资源 · 投诉 · 运行控制", "hud"),
        r(90, 52, 666, 312, "楼层 / 井道 / 乘客\n平移缩放与调度空间", "reserved"),
        r(12, 126, 58, 122, "楼层\n摘要", "hud"),
    ],
    "route": [
        r(18, 10, 808, 30, "返回 · 当前位置 · 生命 / 资源", "hud"),
        r(42, 62, 586, 296, "可达路线 / 地区 / 节点\n选择与浏览空间", "reserved"),
        r(658, 82, 158, 194, "选中后\n风险 / 收益摘要", "content"),
        r(662, 312, 150, 42, "进入所选节点", "primary"),
    ],
    "cardbattle": [
        r(18, 10, 808, 28, "关卡 · 回合 · 资源 · 菜单", "hud"),
        r(72, 110, 122, 122, "我方角色", "unit"),
        r(62, 244, 146, 30, "我方生命 / 状态", "hud"),
        r(548, 58, 250, 32, "对应敌人的意图", "hud"),
        r(554, 106, 234, 130, "敌方单位\n生命 / 异常就近", "unit"),
        r(244, 72, 278, 196, "选目标 / 出牌演出\n保持通畅", "reserved"),
        r(32, 290, 628, 84, "能量 · 手牌 / 牌堆入口", "control"),
        r(696, 322, 128, 46, "结束回合", "primary"),
    ],
    "rpgbattle": [
        r(18, 10, 808, 28, "地区 · 回合 · 自动 / 速度 / 菜单", "hud"),
        r(558, 52, 246, 34, "敌方名称 · 生命 · 异常", "hud"),
        r(612, 108, 140, 86, "敌方角色", "unit"),
        r(110, 226, 140, 76, "我方角色", "unit"),
        r(58, 320, 246, 34, "我方名称 · 生命 · 异常", "hud"),
        r(284, 126, 264, 154, "战斗与技能演出\n保留空间", "reserved"),
        r(566, 282, 80, 36, "招式①", "control"),
        r(654, 282, 80, 36, "招式②", "control"),
        r(742, 282, 80, 36, "换宠", "control"),
        r(566, 330, 80, 36, "招式③", "control"),
        r(654, 330, 80, 36, "招式④", "control"),
        r(742, 330, 80, 36, "道具", "control"),
    ],
    "boardprep": [
        r(18, 10, 808, 28, "回合 · 金币 · 人口 · 菜单", "hud"),
        r(10, 80, 94, 206, "羁绊摘要\n名称 / 人数", "hud"),
        r(138, 56, 552, 250, "棋盘\n直接布阵 · 选中后操作", "reserved"),
        r(746, 64, 84, 236, "玩家\n生命排名", "hud"),
        r(144, 324, 540, 46, "备战席", "control"),
        r(718, 326, 112, 42, "展开商店", "control"),
    ],
    "shopstrip": [
        r(18, 8, 808, 26, "回合 · 金币 · 人口 · 收起商店", "hud"),
        *[r(108 + i * 122, 44, 112, 98, "商品" + str(i + 1) + "\n形象 / 名称\n羁绊 · 价格", "control") for i in range(5)],
        r(734, 46, 96, 96, "刷新\n锁定 / 经验", "control"),
        r(10, 164, 94, 158, "羁绊\n窄摘要", "hud"),
        r(142, 158, 548, 170, "棋盘持续可见\n边买边对照阵容", "reserved"),
        r(748, 160, 82, 168, "玩家\n生命", "hud"),
        r(146, 342, 540, 34, "备战席持续可见", "control"),
    ],
    "boardbattle": [
        r(18, 10, 808, 28, "回合 · 阶段短播报 · 菜单", "hud"),
        r(10, 84, 94, 214, "羁绊\n轻量摘要", "hud"),
        r(130, 56, 584, 282, "棋盘 / 棋子交战\n弱化常规格线 · 保留演出", "reserved"),
        r(752, 64, 78, 260, "玩家\n头像 / 生命", "hud"),
        r(652, 348, 172, 30, "速度 · 跳过", "control"),
    ],
    "tower": [
        r(18, 10, 808, 28, "生命 · 金币 · 波次 · 速度 / 暂停", "hud"),
        r(34, 56, 776, 278, "路线 / 塔位 / 敌人\n点击与战斗空间", "reserved"),
        r(26, 344, 170, 30, "下一波短摘要", "hud"),
        r(630, 336, 186, 40, "当前有效技能 / 开波", "control"),
    ],
    "dungeonprep": [
        r(18, 10, 808, 28, "资源 · 当前波次 · 菜单", "hud"),
        r(40, 58, 760, 264, "地牢房间 / 路径 / 驻守\n点格后出现建设操作", "reserved"),
        r(40, 340, 310, 30, "当前选择摘要", "hud"),
        r(668, 330, 144, 46, "开门入侵", "primary"),
    ],
    "dungeonbattle": [
        r(18, 10, 808, 28, "核心风险 · 波次 · 资源 · 暂停", "hud"),
        r(40, 58, 760, 272, "地牢路径交战\n关键路口和核心保持可见", "reserved"),
        r(596, 340, 216, 34, "主动技能 · 速度", "control"),
    ],
    "formation": [
        r(18, 10, 808, 28, "返回 · 当前关卡摘要", "hud"),
        r(40, 64, 470, 282, "前后排阵型\n直接调整位置", "reserved"),
        r(550, 66, 260, 214, "候选兵团\n局部选择", "content"),
        r(644, 316, 164, 46, "出征", "primary"),
    ],
    "squad": [
        r(18, 10, 808, 28, "阶段 · 回合 · 菜单", "hud"),
        r(50, 106, 220, 188, "我方兵团\n数量 / 生命就近", "unit"),
        r(574, 106, 220, 188, "敌方兵团\n数量 / 生命就近", "unit"),
        r(298, 70, 248, 242, "交战 / 集火路径\n保留演出空间", "reserved"),
        r(580, 342, 232, 30, "有效指挥 · 速度 / 暂停", "control"),
    ],
    "squadvertical": [
        r(18, 10, 808, 28, "阶段 · 回合 · 菜单", "hud"),
        r(170, 56, 504, 96, "敌方阵容 · 各单位生命就近", "unit"),
        r(168, 164, 508, 64, "交战路径 / 演出空间", "reserved"),
        r(170, 240, 504, 96, "我方阵容 · 各单位生命就近", "unit"),
        r(694, 342, 132, 30, "观战控制", "control"),
    ],
    "cardtable": [
        r(18, 10, 808, 28, "阶段 · 当前行动 · 菜单", "hud"),
        r(92, 54, 650, 70, "对手座位 · 武将生命 / 身份 / 异常", "unit"),
        r(130, 140, 582, 102, "出牌 / 目标 / 结算演出", "reserved"),
        r(22, 278, 122, 90, "己方武将", "unit"),
        r(166, 272, 484, 100, "己方手牌", "control"),
        r(684, 290, 138, 70, "确认 / 取消\n响应动作", "control"),
    ],
    "swarm": [
        r(18, 10, 808, 28, "时间 · 经验 · 必要状态 · 暂停", "hud"),
        r(42, 60, 758, 266, "角色 / 敌人 / 危险\n移动与闪避空间", "reserved"),
        r(28, 264, 122, 108, "移动区", "control"),
        r(708, 300, 108, 70, "有效主动技", "control"),
    ],
    "action": [
        r(18, 10, 808, 28, "比分 / 时间 / 必要资源 · 菜单", "hud"),
        r(20, 50, 116, 92, "小地图", "hud"),
        r(172, 58, 496, 244, "角色追击 / 目标 / 技能演出\n保持通畅", "reserved"),
        r(22, 254, 134, 120, "移动摇杆", "control"),
        r(632, 234, 190, 140, "普攻 / 技能\n拇指操作区", "control"),
    ],
    "explore": [
        r(18, 10, 808, 28, "地点 · 当前目标 · 菜单", "hud"),
        r(40, 56, 764, 254, "地图 / 主角 / NPC\n探索与互动空间", "reserved"),
        r(22, 264, 132, 108, "方向操作", "control"),
        r(668, 288, 152, 82, "互动 / 探索", "control"),
    ],
    "seed": [
        r(20, 10, 804, 30, "返回 · 已选数量 · 条件", "hud"),
        r(32, 58, 780, 74, "已选植物栏", "control"),
        r(32, 156, 780, 144, "候选植物\n可滚动 / 分类", "content"),
        r(36, 326, 530, 40, "选中对象短说明 / 长按详情", "hud"),
        r(656, 326, 152, 42, "开始战斗", "primary"),
    ],
    "lawn": [
        r(18, 10, 680, 46, "阳光 · 种子 / 当前模式卡列 · 铲子", "control"),
        r(714, 12, 110, 34, "波次 · 菜单", "hud"),
        r(50, 86, 744, 246, "完整草坪 / 玩法对象\n种植与交战空间", "reserved"),
        r(50, 348, 744, 28, "仅当前模式有效操作 / 短提示", "hud"),
    ],
    "grid": [
        r(18, 10, 808, 28, "目标 · 资源 · 菜单", "hud"),
        r(126, 56, 592, 264, "完整棋盘\n交换 / 旋转操作空间", "reserved"),
        r(182, 342, 480, 30, "仅当前模式有效工具", "control"),
    ],
    "aquarium": [
        r(18, 10, 808, 28, "资源 · 目标 · 菜单", "hud"),
        r(50, 60, 744, 258, "水族馆 / 拉霸场景\n对象与反馈", "reserved"),
        r(216, 340, 412, 32, "喂食 / 拉杆 · 本次费用", "control"),
    ],
    "garden": [
        r(18, 10, 808, 28, "返回 · 当前苗圃 · 库存", "hud"),
        r(54, 60, 736, 254, "盆栽 / 当前需求\n就近护理", "reserved"),
        r(134, 340, 576, 30, "工具栏 · 出售入口", "control"),
    ],
}

PORTRAIT = {
    "home": [
        r(20, 22, 350, 42, "作品名称 · 当前进度", "hud"),
        r(34, 112, 322, 408, "角色 / 主视觉\n保留场景空间", "reserved"),
        r(48, 580, 294, 54, "继续 / 开始", "primary"),
        r(48, 662, 294, 42, "职业 / 模式配置", "control"),
        r(32, 772, 326, 38, "图鉴 · 成长 · 菜单", "hud"),
    ],
    "setup": [
        r(18, 16, 354, 34, "返回 · 本次配置", "hud"),
        r(34, 86, 322, 250, "当前角色 / 挑战预览", "reserved"),
        r(28, 370, 334, 306, "必要配置\n高级规则按需展开", "content"),
        r(44, 760, 302, 54, "开始 / 继续", "primary"),
    ],
    "selection": [
        r(18, 16, 354, 34, "返回 · 选择对象", "hud"),
        r(38, 82, 314, 278, "当前对象主视觉", "reserved"),
        r(26, 394, 338, 260, "候选 / 必要摘要\n仅候选区滚动", "content"),
        r(44, 758, 302, 54, "确认 / 进入", "primary"),
    ],
    "route": [
        r(18, 16, 354, 34, "当前位置 · 生命 / 资源", "hud"),
        r(32, 92, 326, 490, "可达路线 / 节点\n浏览和选择空间", "reserved"),
        r(30, 626, 330, 76, "选中节点的风险 / 收益", "content"),
        r(44, 760, 302, 54, "进入所选节点", "primary"),
    ],
    "readmenu": [
        r(10, 10, 370, 824, "当前正文\n仍可辨认", "reserved"),
        r(18, 18, 354, 50, "返回 · 当前书籍", "control"),
        r(18, 628, 354, 190, "章节与进度\n目录 · 显示设置\n仅本层有效操作", "control"),
    ],
    "duel": [
        r(14, 12, 362, 30, "关卡 · 回合 · 菜单", "hud"),
        r(78, 66, 234, 34, "敌方生命 / 状态", "hud"),
        r(145, 120, 100, 76, "敌方角色", "unit"),
        r(98, 205, 194, 26, "盾墙朝下 · 面向我方", "hud"),
        r(26, 260, 338, 250, "交锋 / 弹道 / 技能演出\n保留连续空间", "reserved"),
        r(98, 542, 194, 26, "盾墙朝上 · 面向敌方", "hud"),
        r(145, 586, 100, 76, "我方角色", "unit"),
        r(78, 684, 234, 34, "我方生命 / 状态", "hud"),
        r(24, 758, 342, 62, "主动技能 · 当前有效操作", "control"),
    ],
    "hostgame": [
        r(10, 10, 370, 824, "游戏画面铺满\n按游戏声明方向运行\n宿主控制按需唤出", "reserved"),
    ],
    "reader": [
        r(20, 16, 350, 28, "必要页码 / 主题", "hud"),
        r(28, 82, 334, 662, "正文 / 阅读空间\n适当页边距\n工具按需唤出", "reserved"),
        r(20, 790, 350, 28, "轻量进度", "hud"),
    ],
    "library": [
        r(16, 16, 358, 38, "标题 · 搜索 / 分类", "hud"),
        r(16, 80, 358, 666, "对象列表 / 书架 / 游戏库\n状态跟随条目\n仅内容区滚动", "content"),
        r(16, 790, 358, 38, "必要导航", "control"),
    ],
    "search": [
        r(16, 16, 358, 40, "返回 · 关键词 · 搜索", "control"),
        r(20, 84, 350, 350, "历史 / 范围 / 建议\n按需展开", "content"),
        r(10, 536, 370, 298, "系统键盘预留\n由系统实际高度决定", "reserved"),
    ],
    "detailpage": [
        r(16, 16, 358, 34, "返回 · 对象名称", "hud"),
        r(20, 78, 350, 210, "身份 / 截图 / 预览", "reserved"),
        r(20, 320, 350, 394, "简介 / 必要信息\n长说明按需展开", "content"),
        r(24, 774, 342, 48, "当前主操作", "primary"),
    ],
    "manage": [
        r(16, 16, 358, 34, "返回 · 管理任务", "hud"),
        r(20, 78, 350, 588, "列表 → 选中 → 详情\n窄屏按任务切换内容", "content"),
        r(24, 758, 342, 56, "当前有效操作", "primary"),
    ],
}


def sheet(kind, name, actions, portrait=False):
    w, h = (390, 844) if portrait else (844, 390)
    if kind in {"feedback", "guide"}:
        return w, h, [
            r(12, 12, w - 24, h - 24, "原场景持续可见\n反馈按时退场", "reserved"),
            r(w * .2, h * .12, w * .6, h * .16, name + "\n短反馈 / 当前一步", "hud"),
        ]
    if kind == "dialogue":
        return w, h, [
            r(12, 12, w - 24, h - 24, "原场景 / 人物\n保留视觉联系", "reserved"),
            r(w * .1, h * .64, w * .8, h * .30, "当前对白与选项\n短文收缩 · 长文分段", "content"),
        ]
    if kind in {"context", "listlayer", "cardlistlayer", "readmenu"}:
        return w, h, [
            r(12, 12, w - 24, h - 24, "原棋盘 / 地图 / 正文\n当前对象仍可辨认", "reserved"),
            r(w * .52, h * .25, w * .44, h * .68, name + "\n" + actions, "content"),
        ]
    if kind == "detail":
        return w, h, [
            r(12, 12, w - 24, h - 24, "保留原对象与操作上下文", "reserved"),
            r(w * .22, h * .18, w * .56, h * .60, name + "\n当前效果优先\n关闭可达 · 正文超长才滚动", "content"),
        ]
    if kind == "pause":
        return w, h, [
            r(12, 12, w - 24, h - 24, "原场景冻结 / 保留", "reserved"),
            r(w * .30, h * .18, w * .40, h * .64, "继续\n当前进度短摘要\n设置 / 规则入口\n重开 / 退出另确认", "content"),
        ]
    return w, h, [
        r(12, 12, w - 24, h - 24, "当前阶段背景\n尺寸随内容 · 非固定满屏", "reserved"),
        r(w * .16, h * .18, w * .68, h * .64, name + "\n候选 / 当前结果\n" + actions, "content"),
    ]


def wireframe(kind, project, row):
    pid = project["id"]
    portrait = pid in {"rune-duel", "moe-market", "legado"}
    if kind == "squad" and pid == "noname":
        kind = "squadvertical"
    if kind in PORTRAIT and portrait:
        return {"width": 390, "height": 844, "type": kind, "regions": PORTRAIT[kind]}
    if kind in LANDSCAPE:
        return {"width": 844, "height": 390, "type": kind, "regions": LANDSCAPE[kind]}
    aliases = {
        "shopboard": "shopstrip", "tasklist": "library", "settings": "manage",
        "cardlist": "library", "report": "manage", "eventpage": "detailpage",
        "summon": "detailpage", "shop": "manage", "result": "detailpage",
        "empty": "detailpage",
    }
    if kind in aliases:
        base = aliases[kind]
        regions = PORTRAIT[base] if portrait and base in PORTRAIT else LANDSCAPE[base]
        # The page-specific task is visible in addition to its shared region grammar.
        regions = [dict(x) for x in regions]
        regions[0]["label"] = "返回 · " + row["name"]
        if kind in {"result", "empty"}:
            regions[-1]["label"] = " / ".join(row["actions"].split("、")[:2])
        return {"width": 390 if portrait and base in PORTRAIT else 844,
                "height": 844 if portrait and base in PORTRAIT else 390,
                "type": kind, "regions": regions}
    w, h, regions = sheet(kind, row["name"], row["actions"], portrait)
    return {"width": w, "height": h, "type": kind, "regions": regions}


COLORS = {
    "reserved": ("#f1f5f0", "#b7c7b7", "#526852"),
    "content": ("#ffffff", "#cbd2d3", "#35454b"),
    "hud": ("#edf1f5", "#c4cfd8", "#455d6a"),
    "unit": ("#e6ede7", "#9db49d", "#36543b"),
    "control": ("#f6eedf", "#c9b995", "#705b36"),
    "primary": ("#e6ede2", "#7c9671", "#35502d"),
}


def svg(wire, title, description):
    w, h = wire["width"], wire["height"]
    esc = html.escape
    out = [
        f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {w} {h}" role="img" aria-label="{esc(title)}">',
        f'<title>{esc(title)}</title><desc>{esc(description)}</desc>',
        f'<rect width="{w}" height="{h}" fill="#fafbf8"/>',
    ]
    for region in wire["regions"]:
        x, y, rw, rh = [region[k] for k in ("x", "y", "w", "h")]
        fill, stroke, text = COLORS[region["role"]]
        dash = ' stroke-dasharray="5 5"' if region["role"] == "reserved" else ""
        out.append(f'<rect x="{x}" y="{y}" width="{rw}" height="{rh}" rx="5" fill="{fill}" stroke="{stroke}" stroke-width="1"{dash}/>')
        fs = 12 if rw < 100 or rh < 38 else 14
        max_chars = max(3, int((rw - 12) / fs))
        lines = []
        for part in region["label"].splitlines():
            lines.extend(textwrap.wrap(part, max_chars) or [""])
        max_lines = max(1, int((rh - 8) / (fs + 5)))
        lines = lines[:max_lines]
        for i, line in enumerate(lines):
            ty = y + rh / 2 + (i - (len(lines) - 1) / 2) * (fs + 5) + fs * .34
            out.append(f'<text x="{x + rw/2}" y="{ty}" text-anchor="middle" fill="{text}" font-size="{fs}" font-family="PingFang SC,Microsoft YaHei,sans-serif">{esc(line)}</text>')
    out.append("</svg>")
    return "\n".join(out)
