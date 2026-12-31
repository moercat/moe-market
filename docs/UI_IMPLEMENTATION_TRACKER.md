# 喵仓：实现与验收记录

设计基线：2026-12-31-hierarchy-v2。对应 [PAGE_FLOW_PLAN.md](PAGE_FLOW_PLAN.md)。

本表由实现者维护，生成器不会覆盖已有内容。初始状态均为待对照，不表示功能缺失或已经完成。

建议现状：待对照／已有／部分已有／待实现／阻塞。建议验收：未验／自测通过／待真机／已验收。

证据记录截图或录像路径、视口／设备、输入步骤、返回与计时结果。设计目标与实际实现分别记录。

| 页号 | 页面／状态 | 优先级 | 现状 | 负责人 | 本版验收 | 证据／阻塞 |
| --- | --- | --- | --- | --- | --- | --- |
| [moe-market/01](PAGE_FLOW_PLAN.md#page-01) | 应用库 | P1 | 已有（本版核对补强） | moe-market 实现子代理 | 自测通过（真机待验） | `tests/web-e2e.cjs`：长按 1.4s 松手不触发点击、下一次独立点击正常；筛选/滚动返回保持；搜索/清除/排序不推动控件、警告横幅不 reflow、管理面板打开/关闭底层 boundingBox ≤1px（曾修复已移除列表迟到 scroll 事件覆盖保存位置）；`tests/mini-games-e2e.cjs` 多视口；`tests/layout-e2e.cjs` 4 视口。证据：`artifacts/web-desktop.png`、`artifacts/web-mobile.png`、`artifacts/no-reflow-web-sheet.png`、`artifacts/no-reflow-banner.png`、`artifacts/layout-*.png` |
| [moe-market/02](PAGE_FLOW_PLAN.md#page-02) | 小游戏库 | P2 | 已有（本版核对补强） | moe-market 实现子代理 | 自测通过（真机待验） | `tests/mini-games-e2e.cjs`：最近游玩在启动/退出后更新、长按介绍只读、长按后下一次点击直接启动、搜索/计数/清除同步、最近游玩保留；`artifacts/flow-*.png`、`artifacts/mini-games-mobile.png` |
| [moe-market/03](PAGE_FLOW_PLAN.md#page-03) | 应用详情 | P1 | 部分已有→本版补强 | moe-market 实现子代理 | 自测通过（真机待验） | 唯一主操作 + 版本历史分层；本版将变更说明与安装包/来源技术信息改为 `<details>` 按需展开。证据：`tests/web-e2e.cjs`（`#detail-notes` / `#detail-package-info` 默认关闭、可展开）、`tests/updates-e2e.cjs`（打开/更新/未安装状态）、`tests/layout-e2e.cjs`、`artifacts/web-detail.png` |
| [moe-market/04](PAGE_FLOW_PLAN.md#page-04) | 版本历史 | P2 | 已有（本版补强验证） | moe-market 实现子代理 | 自测通过（真机待验） | 上下文抽屉单层滚动、当前版本/通道/大小/日期、说明按需展开；`tests/updates-e2e.cjs` 新增“选择版本精确下发该 releaseId、关闭层不发起下载”；`tests/layout-e2e.cjs` 抽屉头尾固定/按钮高度；打开/关闭前后详情底层 boundingBox ≤1px。证据：`artifacts/no-reflow-releases-*.png`、`artifacts/no-reflow-web-releases.png`、`artifacts/layout-*.png` |
| [moe-market/05](PAGE_FLOW_PLAN.md#page-05) | 已安装 | P2 | 部分已有→本版补强 | moe-market 实现子代理 | 自测通过；原生卸载待真机 | 显示实际安装版本/状态，点条目看详情、打开入口独立；长按管理新增“卸载”调用原生系统卸载确认（`MainActivity` `ACTION_DELETE`）。证据：`tests/updates-e2e.cjs` 已安装状态/打开/详情/通道；`tests/mini-games-e2e.cjs` 长按管理面板与 `uninstall` 桥调用；`artifacts/layout-*.png` |
| [moe-market/06](PAGE_FLOW_PLAN.md#page-06) | 更新中心 | P2 | 已有（本版补强） | moe-market 实现子代理 | 自测通过（真机待验） | 待更新条目与更新动作绑定、版本变化按需展开、批量更新去重/部分失败继续/进行中跳过；任务状态可直达下载管理；自身更新独立区块与弹窗。证据：`tests/updates-e2e.cjs` 21 项、`artifacts/updates-test-result.json` |
| [moe-market/07](PAGE_FLOW_PLAN.md#page-07) | 下载管理 | P2 | 已有（本版核对） | moe-market 实现子代理 | 自测通过（真机待验） | 每行绑定名称/进度/速度/剩余/错误/当前操作；点按展开详情，长按批量选取（长按不触发本次点按）、确认清理保留活跃任务；刷新/返回保持列表位置。证据：`tests/mini-games-e2e.cjs`、`tests/layout-e2e.cjs`、`artifacts/downloads-fixed-mobile.png` |
| [moe-market/08](PAGE_FLOW_PLAN.md#page-08) | 设置 | P2 | 部分已有→本版补强 | moe-market 实现子代理 | 自测通过；键盘/IME 待真机 | 下载/存储/外观/更新与应用源/关于五组，当前值直接可读；Wi-Fi 偏好写原生、缓存清理确认窗、检查更新；来源弹窗头尾固定、正文滚动；确认窗打开/关闭底层设置控件 boundingBox 不变。证据：`tests/updates-e2e.cjs` 分组/缓存确认/检查更新、`artifacts/no-reflow-confirm.png`、`tests/mini-games-e2e.cjs` 偏好桥 |
| [moe-market/09](PAGE_FLOW_PLAN.md#page-09) | 应用源 | P2 | 已有（本版补强） | moe-market 实现子代理 | 自测通过（真机待验） | 上下文弹窗先显示当前源/地址/同步结果；内置源选择与自定义编辑分开；本版补“取消”按钮；失败保留旧源与输入、错误折叠按需展开、可重试恢复；打开/取消前后底层“我的”页控件 boundingBox ≤1px。证据：`tests/web-e2e.cjs`、`tests/updates-e2e.cjs` 来源失败/恢复/取消、`artifacts/no-reflow-source-*.png`、`artifacts/no-reflow-web-source.png`、`artifacts/source-error-desktop.png` |
| [moe-market/10](PAGE_FLOW_PLAN.md#page-10) | 自身更新 | P2 | 部分已有→本版补强 | moe-market 实现子代理 | 自测通过（真机待验） | 决策弹窗显示当前/目标版本、版本代码、大小、系统要求、关键变更；超过 3 条折叠完整日志；已有下载任务时显示进度并变为“查看下载任务”不重复发起；短窗按内容收缩；取消不阻断使用；打开/关闭前后更新中心底层 boundingBox ≤1px。证据：`tests/updates-e2e.cjs` 自身更新/任务复用/短窗不滚动、`artifacts/no-reflow-self-update.png`、`artifacts/self-update-dialog.png` |
| [moe-market/11](PAGE_FLOW_PLAN.md#page-11) | 小游戏运行 | P0 | 部分已有→本版关键补强 | moe-market 实现子代理 | 自测通过（真机/独立 APK 待验） | `GameActivity` 安全区 opt-in/legacy 分支核对并修复 API 28–29；`sync-mini-games.py` meta→manifest；`site/games` 全部 11 款均为 content 并经 `tests/test_safe_area.py` 清单/哈希/变量/事件断言；WebView 用 HTTPS 虚拟域名、非 `file://`；`game-host.js` 不注入安全区；网页播放器全屏 iframe + 紧凑悬浮暂停、模拟 `--safe-*` 单层避让；`tests/test_safe_area.py` + `tests/mini-games-e2e.cjs`。真机挖孔/手势条/横竖屏/旋转待验 |
| [moe-market/12](PAGE_FLOW_PLAN.md#page-12) | 小游戏暂停/退出 | P2 | 已有（本版核对补强） | moe-market 实现子代理 | 自测通过；原生菜单待真机 | 网页暂停卡片显示游戏名/存档规则，继续突出、重载/退出次级，重载/退出二次确认，Escape 先关确认层再关暂停层，退出回小游戏库保留最近游玩；原生 `GameActivity` 返回菜单与确认同步显示游戏名/存档提示。证据：`tests/mini-games-e2e.cjs`、`artifacts/mini-games-pause-confirm.png`、`artifacts/flow-*.png` |
| [moe-market/13](PAGE_FLOW_PLAN.md#page-13) | 空/错误/离线 | P2 | 已有（本版补强验证） | moe-market 实现子代理 | 自测通过（真机待验） | 错误/空态留在原页并给恢复路径；离线冷启动使用缓存目录保留小游戏列表，同步失败重试保留搜索输入与缓存内容；播放器错误页提供重试与返回小游戏库；缓存清理只删可清理任务。证据：`tests/web-e2e.cjs` 离线缓存/重试、`tests/mini-games-e2e.cjs` 非法路径、`tests/updates-e2e.cjs` 空状态 |

## 本项目实现说明

- 实际修改范围：
  - `android/app/src/main/java/cat/moercat/market/GameActivity.java`：安全区 inset 处理抽为 `applyInsets()`，opt-in 根视图 0 padding + 四边 `--safe-*` + 事件，legacy 保持左右 padding + 顶底变量，补齐 API 28–29 分支。
  - `android/app/src/main/java/cat/moercat/market/MainActivity.java`：新增受白名单校验的 `uninstall` 桥方法（打开系统 `ACTION_DELETE` 确认）；普通页面根视图 inset 消费保持不变。
  - `tools/sync-mini-games.py`：新增 `safe_area_policy()`（属性顺序无关 meta 检测）并写入 manifest `safeArea`。
  - `tools/check-release-consistency.py`：新增只读发布一致性脚本；`tests/test_safe_area.py`、`tests/test_release_consistency.py` 新增断言。
  - `site/app.js`、`site/app.css`、`site/index.html`：详情按需折叠、设置五分组、自身更新摘要/任务复用/日志折叠、应用源取消按钮、长按手势防吞下一次点击与防长按后误触发、弹窗关闭恢复焦点、任务链接、卸载管理入口。浮层稳定与反馈：所有 dialog 固定头尾 + 单层 `.dialog-body` 滚动（移动端为底部抽屉），打开/关闭不移动底层；移除按压/hover 的 scale 与位移，按压改颜色/亮度，选中分类与当前应用源保留 1px/150ms 的 `translateY(-1px)` 轻微上浮；警告/自身更新横幅改固定浮层，toast 固定层，搜索结果计数常驻预留高度，小游戏搜索不再隐藏最近游玩，修复已移除列表迟到 scroll 事件覆盖保存位置。
  - `site/player.html`、`site/player.css`、`site/player.js`：网页播放器全屏内容区 + 紧凑悬浮暂停，移除常驻顶栏与独立返回链接，失败页返回路径，Esc 逐层关闭。
  - `tests/web-e2e.cjs`、`tests/updates-e2e.cjs`、`tests/mini-games-e2e.cjs`、`tests/layout-e2e.cjs` 补充断言；`version.json`、`README.md`、`CHANGELOG.md`、`docs/MINI_GAMES.md`、`docs/SAFE_AREA.md`、`docs/UI_IMPLEMENTATION_TRACKER.md`、`artifacts/miaocang-1.0.36-release-notes.md` 更新。
  - 未修改 `site/games/**`、`data/catalog.json`、`data/catalog.seed.json`、`data/market.json`（待主代理统一同步/重打发布）。
- 逻辑与存档兼容：未改游戏规则、存档 schema/key 或版本身份；未改应用源同步/下载/校验/安装流程；`data/market.json` 已随正式重打更新为 1.0.36/37；卸载走系统确认，不直接静默卸载。小游戏 `safeArea` 仅对显式 meta opt-in 生效，11 款小游戏已全部声明 content。
- 已跑验证及覆盖边界：
  - `python3 -m unittest discover -s tests -p 'test_*.py' -v`：12 项通过（分发 4、安全区契约 5、发布一致性 3）。
  - `MOE_TEST_URL=http://127.0.0.1:8790 node tests/web-e2e.cjs`：通过（长按 1.4s/下一次点击、按需详情折叠、筛选/滚动恢复、版本抽屉、真实 APK 下载、应用源失败保留/恢复、离线缓存与重试保留搜索）。
  - `MOE_TEST_URL=http://127.0.0.1:8790 node tests/updates-e2e.cjs`：21 项通过（含自身更新任务复用、版本精确选择/关闭无副作用、设置五分组、短窗收缩）。
  - `MOE_TEST_URL=http://127.0.0.1:8790 node tests/mini-games-e2e.cjs`：27 项通过（含全屏播放器/安全区模拟/Escape 逐层/长按后下一次点击/卸载桥调用）。
  - `MOE_TEST_URL=http://127.0.0.1:8790 node tests/layout-e2e.cjs`：4 项通过。
  - 无抖动/浮层稳定断言（1.0.36 追加）：`layout-e2e` 在每个视口断言管理面板、版本历史、应用源弹层打开/关闭前后底层控件 boundingBox 四边差 ≤1px，hover 无位移、过渡不含布局属性、仅允许 1px 选中上浮；`web-e2e` 断言管理面板/版本历史/应用源浮层与搜索/排序/警告横幅/清除搜索不推动控件，并保存 `artifacts/no-reflow-web-*.png`、`no-reflow-banner.png`；`updates-e2e` 断言自身更新、版本历史、应用源取消、确认窗打开/关闭底层不动，保存 `artifacts/no-reflow-self-update.png`、`no-reflow-confirm.png`；`layout-e2e` 四视口截图 `artifacts/no-reflow-{sheet,source,releases}-{width}x{height}.png`。
  - `python3 tools/check-release-consistency.py`：0 严重问题，2 个已知待发布项（阅读 Legado、无名杀）；`site/games safeArea` 11 content / 0 legacy。
  - `MOE_UPDATE_MARKET=1 bash tools/build-android.sh`：正式重打 `artifacts/miaocang-1.0.36.apk`（6,271,299 B，SHA-256 `a0ef0f01…3c8`）并更新 `data/market.json`。
- 设备与宿主待验：Android 真机的挖孔/手势条/三键导航、横竖屏旋转、系统栏临时唤出、IME 键盘、后台恢复；`GameActivity` 新安全区在 11 款 opt-in 小游戏与 legacy 分支（代码保留）上的实际表现；原生卸载系统确认；独立 APK 与喵仓内嵌运行分别核对。测试中的原生桥接多为模拟/静态契约，不代表实体设备验收。
- 遗留与后续任务：
  1. ✅ 已完成：15 款游戏子代理产物同步到 `site/games`/catalog/Release，`sync-mini-games.py` 更新 manifest（11 款 content），`tests/test_safe_area.py` 断言通过。
  2. 主代理重打 1.0.36（versionCode 37）APK、更新 `data/market.json`（当前仍 1.0.35/36）并完成双源发布；之后 `python3 tools/check-release-consistency.py --strict` 可作为发布门禁。
  3. 阅读 Legado 安全区/菜单/目录/搜索改动需重打并导入；无名杀本地 `.3 / 1110803` APK 待导入目录/Release；两项已由脚本记录为待发布项，本轮未改目录。
  4. 真机复核见上项；无设备证据前不将宿主安全区、键盘/IME 与原生卸载标为“已验收”。
