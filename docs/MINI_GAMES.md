# 喵仓小游戏与固定视口界面

版本 1.0.36（versionCode 37）。本轮完成 hierarchy-v2 逐页契约补强、安全区 P0 复核与发布一致性核对脚本，并同步 11 款小游戏与 4 款同人复刻 hierarchy-v2 新版本；正式 APK 重打、15 款游戏 Release、双源部署已完成，真机挖孔复核待实体设备。

## 用户入口

- 手机底部导航为应用、小游戏、更新、下载、我的；收藏在“我的”进入，桌面保留独立收藏导航。
- 十一款小游戏免安装、离线运行，全部带 WebAudio 合成音效与**三层 BGM（主菜单/局内/结算）+ 音乐音效独立开关与音量**，并适配顶部安全区（`viewport-fit=cover` + `env(safe-area-inset-top)`，见 [安全区约定](SAFE_AREA.md)）：模拟地铁 2.1.0、边陲镇长 3.1.0、模拟电梯 4.1.0、灰烬尖塔 2.1.0、符文决斗 2.1.0、元素塔防 2.1.0、小小棋阵 2.1.0、灵宠师 3.1.0（全量宝可梦数据 + 野外遭遇捕捉 + 8 地区图志/传说宠）、几何幸存者 2.1.0、地下城领主 2.1.0、佣兵地牢 3.1.0；全部为 白<绿<蓝<紫<金<红<彩 七阶等阶 + UI 手游化（主菜单/弹窗切屏/整页不可滚、只有内容区滚动、固定标题不被滚走/控件不重叠）并支持长按/点击/右键查看详情卡；全部含局外成长、5 位 NPC 叙事与结局卡、首局 3 步引导、减少动效开关、七阶符号与状态短标的色弱安全、存档导出/导入/重置、性能验收脚本。模拟电梯 3.0 支持拖动画井道、逐层切换停/路过、每车 4 种调度策略与地下室 B1/B2。
- 应用卡片提供“开始游戏”，详情页同时保留独立 APK 的下载/更新/打开入口。
- 小游戏数据保存在喵仓内，与独立安装的游戏分开；不会自动迁移独立 APK 的存档。边陲镇长、灰烬尖塔、地下城领主、佣兵地牢沿用游戏自己的对局存档（自动续玩）；元素塔防、小小棋阵、灵宠师按各自阶段存档恢复；模拟电梯、几何幸存者自 1.2/1.1 起也支持局内续玩快照；地铁、符文决斗目前仅保存成绩，界面已标注。小游戏入口不等于补齐各游戏尚未实现的续玩功能。
- Android 按游戏指定方向**沉浸全屏**打开（类似微信/抖音小游戏）：进入游戏即隐藏系统状态栏与导航栏（边缘上滑可临时唤出，失焦/恢复后自动重新隐藏），不叠加喵仓标题栏，整块屏幕都是游戏画面。自 1.0.35 起安全区按游戏 opt-in 分层：未声明 `<meta name="moe-safe-area" content="content">` 的游戏保持旧行为（根视图按 displayCutout 做左右 padding，并注入 `--safe-top`/`--safe-bottom`；API 28–29 旧分支同样保留左右 padding）；声明该 meta 的游戏不再整体内缩，根视图铺满窗口，宿主按 `devicePixelRatio` 把四边挖孔 inset 写入 `--safe-top/right/bottom/left` 并派发 `moe-safe-area-change` 事件，由游戏自己的 HUD/战斗布局消费。`tools/sync-mini-games.py` 在导入时按属性顺序无关的方式检测该 meta 并写入 manifest `safeArea: "content"`；当前内置清单中全部 11 款均已声明 `moe-safe-area=content` 并由 `sync-mini-games.py` 同步为 `safeArea: content`（legacy 0 款）。网页播放器 `player.html` 已改为全屏 iframe + 右上角紧凑悬浮暂停，不再有常驻顶栏；`player.css` 仅由悬浮暂停按钮与暂停卡片单层消费四边 `--safe-*`；`game-host.js` 只负责暂停时钟/音频/生命周期，不重复注入安全区变量；游戏 WebView 使用独立 HTTPS 虚拟域名，不使用 `file://`。首次进入以短提示说明“按系统返回键可暂停或退出小游戏”。系统返回键/返回手势打开暂停菜单（顶部显示游戏名与存档规则，继续游戏/重新载入/退出小游戏）；重新载入或退出前确认未保存对局可能结束。网页播放器的暂停菜单同样显示当前游戏与存档规则，重新载入/退出前二次确认，退出返回小游戏库并保留最近游玩。

## 导入与分发

`site/games/manifest.json` 是内置小游戏白名单，记录固定 ID、版本、方向、保存能力、文件尺寸、SHA-256 和原始导出文件的 SHA-256。对应 `site/games/<id>/index.html` 是本项目内可分发的离线副本，并附原 MIT 许可。

```bash
python3 tools/sync-mini-games.py --projects /Users/linhongyi/Developer/GameWorkspace/workspaces/code-lab/projects
bash tools/build-android.sh
```

导入脚本只读取明确指定项目中的现成 `dist/*.html`、版本与许可，不运行其他项目构建，也不修改源游戏。游戏规则变化后，应先在该游戏工程内完成构建和验收，再显式导入。目录 ID 保持稳定以保留小游戏自己的本地存储。

四款同人复刻（宠物王国6-烈火、口袋神兽三国志、火影战记 V2、植物大战僵尸年度版）以独立 APK 应用纳入喵仓目录与 Release 管理（`data/packages` 本地包 + `site/assets` 图标），不进入 `site/games` 免安装小游戏列表。

游戏文件随 Android APK 和 `site/` 分发。现有 Pages 工作流与腾讯云导出会一并复制，无需新增在线执行或上传脚本。新游戏仍需经过导入、验证和喵仓发版，远程应用目录不能自行引入可执行代码。Legado、Noname 仍按独立 APK 分发，不在此小游戏运行通道内。

## 原生运行边界与生命周期

`MainActivity` 通过 `playMiniGame` 接收内置 ID，先核对本地条目与 HTML 的尺寸/哈希，再打开非导出的 `GameActivity`。每个游戏使用独立 HTTPS 虚拟来源 `<id>.games.appassets.androidplatform.net`，只拦截提供本游戏 HTML 与公共 `game-host.js`。不允许文件/内容 URI、外部网络导航或远程资源，不向游戏暴露 `MoeNative` 安装桥。

公共宿主脚本先于游戏脚本运行，统一暂停动画帧、定时器与音频。动画时钟扣除宿主暂停时间，避免恢复时突然补算整段后台时间；用户自己暂停的游戏状态保持不变。宿主通知 `pagehide`，让已有存档逻辑写入数据，不另造不兼容的对局存档。后台、菜单与页面可见性各自保持暂停原因；宿主不会擅自恢复原本由游戏暂停的音频上下文。

网页通过 `player.html?id=...` 加载同一内置白名单里的游戏，提供加载错误、重试、暂停与全屏入口；同来源 iframe 内只运行本项目可信离线副本。浏览器的游戏存储使用各作既有存储键，不承诺与 Android 端共享或跨设备同步。

## 固定界面与下载功能

外层页面固定在 `100dvh`：顶部栏和底部导航不随页面滚动，列表页的标题/搜索/筛选固定，只有 `.page-scroll` 内容区滚动。详情页保留固定返回入口，正文、版本信息与历史版本在内容区内滚动。路由分别保留滚动位置，下载状态刷新不回到顶部。弹窗限制在视口内并单独滚动；长版本号、地址和哈希可换行。

搜索结果数量与清除按钮实时同步；排序实际支持最近更新、名称、包体大小，小游戏另有最近玩过。图标缺失会回退到喵仓图标。

下载管理新增速度/剩余时间、可用空间显示、可理解的常见失败原因与新任务 Wi-Fi 开关。清理操作需要确认，只移除已完成/失败/失效任务，不中断活跃下载，不删除已安装应用或小游戏数据。发起下载前检查保存目录可用空间；此检查不宣称能精确预测 Android 安装阶段的全部空间需求。

构建默认应用源为腾讯云，Gradle 与 SDK 构建一致。`tools/build-android.sh` 默认只产出 APK；只有显式设置 `MOE_UPDATE_MARKET=1` 才重建 `data/market.json`，发布前仍需核对正式 URL、说明、尺寸与签名。

## 验证入口

```bash
python3 -m unittest discover -s tests -p 'test_*.py' -v
MOE_CHROME='/Applications/Google Chrome.app/Contents/MacOS/Google Chrome' node tests/web-e2e.cjs
MOE_CHROME='/Applications/Google Chrome.app/Contents/MacOS/Google Chrome' node tests/updates-e2e.cjs
node tests/mini-games-e2e.cjs
# 以下仅允许在安卓模拟器中运行，先构建调试 APK：
python3 tools/compile_android.py --debug --build-dir android/app/build/mini-games-debug --output artifacts/miaocang-mini-games-debug.apk
MOE_TEST_APK="$PWD/artifacts/miaocang-mini-games-debug.apk" node tests/android-mini-games.cjs
node tests/android-e2e.cjs
```

本地测试站需先在本项目启动 `python3 tools/serve.py --host 127.0.0.1 --port 8787`。网页回归覆盖 320×640 到 1440×900 的七种视口和八类页面，真实离线游戏包启动、暂停、无效 ID、下载刷新保持滚动、偏好设置及批量清理。原生回归检查十一款游戏方向、独立来源、无安装桥、暂停时钟、返回与进程重启后的本地数据保留；下载回归使用本机 APK 验证下载、篡改拒装和重试，不依赖 GitHub 下载速度。

这些结果不替代实体手机的触感、耗电和长时间游戏验收。截图、报告和 APK 输出均在本项目 `artifacts/`，模拟器日志在 `logs/`；不向项目管理目录或其他游戏工程写入生成物。

## 1.0.36 本地验收记录（2026-12-31）

- Python 单测 12 项通过：分发 4 项 + 安全区宿主/网页/清单契约 5 项（`tests/test_safe_area.py`）+ 发布一致性 3 项（`tests/test_release_consistency.py`）。
- `web-e2e.cjs`：长按 1.4 秒松手不触发点击且下一次独立点击正常打开详情、详情变更说明/安装包信息按需展开、筛选与列表滚动位置返回保持、版本历史抽屉、真实 APK 下载、应用源失败保留输入与旧源并恢复、离线缓存冷启动仍可进入小游戏且重试失败保留搜索输入。
- `updates-e2e.cjs`：21 项通过（新增自身更新复用已有任务不重复发起、版本历史选择精确版本且关闭不发起下载、设置五分组、短自身更新弹窗按内容收缩）。
- `mini-games-e2e.cjs`：27 项通过（新增网页播放器无顶栏全屏、悬浮暂停视觉/触控尺寸、模拟 `--safe-*` 后暂停按钮与暂停卡片单层避让、Escape 逐层关闭、小游戏库长按后下一次点击直接启动、已安装长按管理卸载呼叫原生桥）。
- `layout-e2e.cjs`：4 项通过（四视口布局/层级/无横向越界/截图）。
- 无抖动与浮层稳定（1.0.36 追加）：设置/应用源/版本历史/自身更新/确认/管理面板固定头尾单层滚动；`layout-e2e`、`web-e2e`、`updates-e2e` 断言打开/关闭前后底层列表、图标网格、底栏与按钮 boundingBox 四边差 ≤1px；`layout-e2e` 断言 hover 无位移、过渡不含布局属性、选中态仅 1px 轻微上浮；`web-e2e` 断言警告横幅出现/消失与搜索/排序/清除不推动控件；截图 `artifacts/no-reflow-{sheet,source,releases}-*.png`、`no-reflow-web-{sheet,source,releases}.png`、`no-reflow-banner.png`、`no-reflow-self-update.png`、`no-reflow-confirm.png`。
- `python3 tools/check-release-consistency.py`：0 严重问题，2 个已知待发布项（阅读 Legado、无名杀目录落后本地包），`site/games safeArea` 11 款 content / 0 款 legacy。
- `MOE_UPDATE_MARKET=1 bash tools/build-android.sh` 正式重打 `artifacts/miaocang-1.0.36.apk` 并更新 `data/market.json`；线上双源已发布，真机挖孔/手势条/横竖屏/IME 复核待实体设备。

## 1.0.35 本地验收记录（2026-12-31）

- 分发单元测试 4 项通过（含目录与本地包尺寸/SHA 校对）。
- `web-e2e.cjs`：桌面/手机布局、筛选搜索、收藏持久化、长按管理应用、版本历史抽屉、真实 APK 下载、应用源失败保留输入与旧源并恢复、视觉层级规则通过。
- `updates-e2e.cjs`：19 项通过（按包名通道更新、已安装页状态、批量更新部分失败/去重/进行中跳过、320px 导航、内置源切换、来源弹窗失败保留与恢复、后台目录刷新、自身更新独立弹窗与取消/确认、设置页检查更新、变化说明展开、已安装页打开/详情、缓存确认清理、视觉层级规则）。
- `mini-games-e2e.cjs`：27 项通过（10 路由 × 7 视口边界、四视口截图断言、小游戏库直接启动/长按介绍/最近游玩、播放器暂停/存档提示/退出重载确认、11 款离线包真实执行与暂停时钟、非法路径拒绝、原生桥下载列表滚动/展开/长按批量选择/确认清理、设置偏好与缓存、已安装页长按管理、清理保留活跃任务、视觉层级规则）。
- `layout-e2e.cjs`：4 项通过（390×844、320×640、844×390、1440×900：图标网格、固定标题、详情主操作高度 40–44、辅助控件可见 30–36 / 触控 ≥44、顶栏图标底座 28–32、版本历史抽屉与长按介绍弹层固定头尾、提示无边框、列表非卡片、四视口截图）。
- `MOE_UPDATE_MARKET=1 bash tools/build-android.sh`：Java 编译与签名通过，产出 `artifacts/miaocang-1.0.35.apk` 并更新 `data/market.json`；真实设备挖孔/手势条/横竖屏复核与最终发布由主代理统一执行。

## 本次验收结果（2026-12-30）

- 分发测试 4 项通过；网页浏览、搜索/收藏、真实 APK 下载、源失败恢复流程通过。
- 更新中心原有 14 项通过。
- 小游戏/固定布局 24 项通过（1.0.19，11 款）：离线包实际执行、动画和定时器暂停、多视口边界、搜索、下载列表滚动保留、Wi-Fi 偏好和清理确认。
- Android 模拟器小游戏 14 项通过（1.0.19，11 款）：游戏执行与方向、独立存储、无安装桥、暂停/返回，以及进程重启后本地存储保留、偏好保存、非法 ID 拒绝。
- 原生下载回归完成 27,922,672 字节 APK 下载及校验，进程重启保留、篡改拒装、失败重试通过；安装阶段已打开系统安装流程。
- 独立签名验收包：`artifacts/miaocang-1.0.17-mini-games-preview.apk`，777,737 字节，签名证书与已有喵仓一致。APK 内九款游戏文件尺寸/哈希、宿主脚本和当前界面源码已核对；摘要见 `artifacts/mini-games-apk-info.json`。此文件与其他发布流程的同版本 APK 分开保存。

小游戏分发不是本轮对游戏规则的修复：只保存成绩的游戏在关闭对局后仍会重新开始，已有完整/阶段存档的游戏按自己的保存点恢复。相关能力在列表与详情中明确显示。

## 1.0.35 逐页动线版

- 11 款小游戏按 `docs/PAGE_FLOW_PLAN.md` 与 `docs/GAME_UI_UX_BENCHMARKS.md` 完成逐页动线、对象状态归属（血条/状态贴身）、点按/长按分工、返回状态保留与安全区改造，并落实视觉减负（去边框提示、按内容收缩、主 40–44 / 辅 30–36 / 顶栏 28–32 按钮层级）。
- 四款同人复刻（宠物王国6-烈火 1.1.0、口袋神兽三国志 1.1.0、火影战记 V2 3.7.0、植物大战僵尸年度版 1.1.0）同步完成逐页动线与素材/动画身份审计。
- 小游戏页面 `moe-safe-area=content` opt-in：容器 `GameActivity` 不再整体内缩，改为按 `--safe-*` 四边由页面单层消费（manifest `safeArea: content`）。
