# 喵仓产品群：页面设计与实施索引

版本：2026-12-31-hierarchy-v2。**目标设计／待实现与本版验收**。本轮仅文档、结构化方案与线框。

共 18 个项目、279 项页面／交互状态。同类内容共享模板，组合项按不同任务拆载体；数量不代表完成度。

- [总交接：层级、载体、手势、时钟、安全区、素材、验收](UI_DESIGN_HANDOFF.md)
- [打开可筛选的逐页设计浏览器](ui-flow-plan.html)
- [实际截图观察与采用点](ui-design/REFERENCE_REVIEW.md)
- [结构化页面方案](ui-flow-plan.json)
- [前版方案与历史实施记录](archive/PRODUCT_PAGE_FLOWS.before-hierarchy-v2.md)

## 项目与核心流程

| 项目 | 页面项 | 核心流程 |
| --- | --- | --- |
| [喵仓](PAGE_FLOW_PLAN.md) | 13 | 应用/小游戏库 → 对象详情 → 下载/安装或直接启动 → 返回原列表 |
| [阅读 Legado](../../legado/docs/PAGE_FLOW_PLAN.md) | 14 | 书架/搜索 → 书籍详情 → 目录/正文 → 阅读菜单 → 返回原章节 |
| [无名杀](../../noname/docs/PAGE_FLOW_PLAN.md) | 15 | 模式入口 → 对应配置 → 身份牌局 / 海克斯战斗奖励 / 酒馆招募战斗 → 结算 |
| [模拟地铁](../../GameWorkspace/workspaces/code-lab/projects/mini-metro/docs/PAGE_FLOW_PLAN.md) | 15 | 大厅 → 城市/每日 → 运营 → 选线/升级/合同 → 结算 |
| [边陲镇长](../../GameWorkspace/workspaces/code-lab/projects/town-mayor/docs/PAGE_FLOW_PLAN.md) | 15 | 大厅 → 城镇观察 ↔ 冒险者/商店/建设 → 远征观战 → 返回经营 |
| [模拟电梯](../../GameWorkspace/workspaces/code-lab/projects/elevator-sim/docs/PAGE_FLOW_PLAN.md) | 14 | 楼宇选择 → 楼体运行 ↔ 井道调度/停靠编辑 → 升级 → 结果 |
| [灰烬尖塔](../../GameWorkspace/workspaces/code-lab/projects/ember-spire/docs/PAGE_FLOW_PLAN.md) | 18 | 职业 → 祝福 → 地图 → 战斗/事件/商店/营火 → 奖励 → 下一节点 |
| [符文决斗](../../GameWorkspace/workspaces/code-lab/projects/rune-duel/docs/PAGE_FLOW_PLAN.md) | 17 | 职业/模式 → 祝福 → 决斗 → 奖励/觉醒/节点 → 下一场 → 结算 |
| [元素塔防](../../GameWorkspace/workspaces/code-lab/projects/element-td/docs/PAGE_FLOW_PLAN.md) | 17 | 选关 → 地图建塔 ↔ 选中升级 → 波次/强化 → 结算 |
| [小小棋阵](../../GameWorkspace/workspaces/code-lab/projects/auto-chess/docs/PAGE_FLOW_PLAN.md) | 15 | 模式 → 准备棋盘 ↔ 招募商店/布阵 → 战斗 → 回合结果 → 准备 |
| [灵宠师](../../GameWorkspace/workspaces/code-lab/projects/spirit-pets/docs/PAGE_FLOW_PLAN.md) | 19 | 冒险/野外 → 关卡/遭遇 → 回合战斗 ↔ 换宠/道具 → 结果 → 原地区 |
| [几何幸存者](../../GameWorkspace/workspaces/code-lab/projects/survivors/docs/PAGE_FLOW_PLAN.md) | 12 | 作战配置 → 移动生存 ↔ 升级/事件/暂停 → 结算 → 成长 |
| [地下城领主](../../GameWorkspace/workspaces/code-lab/projects/dungeon-lord/docs/PAGE_FLOW_PLAN.md) | 16 | 战役配置 → 准备布置 → 开门入侵 → 强化/波次 → 再准备 → 结果 |
| [佣兵地牢](../../GameWorkspace/workspaces/code-lab/projects/mercenary-dungeon/docs/PAGE_FLOW_PLAN.md) | 15 | 营地 → 出征编队 → 路线/事件 → 自动战斗 → 招募 → 下一关/撤退 |
| [宠物王国6-烈火（复刻）](../../GameWorkspace/workspaces/code-lab/projects/pet-kingdom/docs/PAGE_FLOW_PLAN.md) | 18 | 探索 ↔ 对话/管理菜单 → 遭遇战 → 捕获/结算 → 原地图 |
| [口袋神兽三国志（复刻）](../../GameWorkspace/workspaces/code-lab/projects/pocket-beasts/docs/PAGE_FLOW_PLAN.md) | 17 | 探索 ↔ 队伍/合成/任务 → 回合战斗 → 奖励 → 原地点 |
| [火影战记 V2（复刻）](../../GameWorkspace/workspaces/code-lab/projects/ninja-senki/docs/PAGE_FLOW_PLAN.md) | 10 | 选人/队伍 → 地图配置 → 动作战斗 ↔ 暂停/装备 → 结算 |
| [植物大战僵尸年度版（复刻）](../../GameWorkspace/workspaces/code-lab/projects/pvz-goty/docs/PAGE_FLOW_PLAN.md) | 19 | 模式/关卡 → 选种或特殊模式配置 → 对应战场 → 奖励 → 下一关/菜单 |

## 交给实现者的任务拆分

每个项目独立一组任务，使用本项目 docs/PAGE_FLOW_PLAN.md 的稳定页号，不把 18 个项目合成一个全局 UI 改造提交。

| 批次 | 目标 | 完成证据 |
| --- | --- | --- |
| A：现状与可靠性 | 复现 P0，核对角色可见性、裁切、对比、触控、缺数据、安全区 | 问题页号、复现步骤、改前改后画面与正常输入 |
| B：核心循环 | 大厅、准备／探索、采购或决策、战斗、返回 | 连续走完本作主路径，阶段工具变化正确 |
| C：次级页面 | 养成、图鉴、研究、长期商店、设置、战报 | 按页核对，返回状态与滚动位置保持 |
| D：视觉与设备 | 素材筛选、边界主次、演出空间、横屏和宿主 | 实际视口截图、触控数据、设备未验项 |

喵仓宿主与各游戏先约定安全区消费和返回协作；其他项目可独立推进。短弹窗、对象详情、采购层、功能页分别实现其职责。

当前没有项目因本轮文档更新而被标为已实现。之前小小棋阵、符文决斗的局部试作需继续对照本版验收；旧测试通过仅代表其覆盖范围。
