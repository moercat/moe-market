# 安全区（刘海 / 挖孔 / 状态栏）处理约定

## 通用做法（Web + WebView）

1. **viewport**：页面必须有 `<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">`，否则浏览器不会把刘海/圆角区域暴露给 `env()`。
2. **CSS 环境变量**：用 `env(safe-area-inset-top, 0px)` 给顶部 HUD / 标题栏加内边距，底部同理用 `env(safe-area-inset-bottom, 0px)`；不要把安全区写成固定像素，也不要用 `position: fixed; top: 0` 直接贴边而不加内边距。
3. **可覆盖的 CSS 变量**：统一写 `:root { --safe-top: env(safe-area-inset-top, 0px); --safe-bottom: env(safe-area-inset-bottom, 0px); }`，顶部容器用 `calc(原内边距 + var(--safe-top))`。这样：
   - 浏览器（iOS Safari / Chrome PWA）自动拿到真实安全区；
   - 原生 WebView 可在需要时注入 `--safe-top` 覆盖；
   - 自动验收可以用 `document.documentElement.style.setProperty('--safe-top', '44px')` 模拟刘海/状态栏，不依赖真机。
4. **Canvas 游戏**：固定设计坐标的 Canvas 由 JS 读取 `getComputedStyle(document.documentElement).getPropertyValue('--safe-top')`（或探针元素），把顶部 HUD/按钮整体下移 `safeTop`，舞台其余部分不变；DOM HUD 直接走 CSS。
5. **Android WebView 注意**：
   - Android 15（targetSdk 35+）强制 edge-to-edge；`setDecorFitsSystemWindows(false)` 后页面会绘制到状态栏/刘海下面。
   - Android WebView 只有在 **M136+ 全屏** / **M144+ 任意状态** 才会把 `displayCutout()` / `systemBars()` 正确转发给 CSS `env()`；更旧的 WebView 里 `env()` 可能是 0。因此 APK 内不能只依赖 `env()`。
   - 稳妥做法二选一：
     a) **原生留白**：根容器按 `WindowInsets.Type.systemBars() | displayCutout()` 加 padding，WebView 不再接触系统栏；同时把已消费的 inset 清零后再传给 WebView（zeroing 法，避免双重 padding 与 `CONSUMED` 引起的“幽灵 padding”）。本仓库的 11 个游戏 APK 外壳与喵仓 `MainActivity` / `GameActivity` 采用此法；
     b) **全屏 WebView + CSS 变量**：原生把 `insets.getInsets(...).top` 通过 `evaluateJavascript` 写入 `--safe-top`，页面 CSS 负责留白。
   - 不要既在原生加 padding、又让 WebView 收到同一份 inset 后 `env()` 再留一次。
6. **喵仓站点**：`site/index.html`、`site/player.html` 已带 `viewport-fit=cover`；`site/app.css` 的 `.topbar` / `.sidebar` / `.workspace` 行高使用 `var(--safe-top)`，底部导航使用 `var(--safe-bottom)`；`site/player.css` 的 `header` 同样处理。
7. **验收**：`tests/web-e2e.cjs`、`tests/mini-games-e2e.cjs` 覆盖七种视口（含 320×640、667×360、844×390 与桌面）；安全区可另用 `--safe-top: 44px` 覆盖验证顶部 HUD 不遮挡关键按钮（见各项目 `VERIFICATION.md`）。


## 本仓库落地（2026-12-30，喵仓 1.0.20）

- 11 款游戏统一 `:root { --safe-top: env(safe-area-inset-top, 0px); }`，顶部 HUD/顶栏使用 `padding-top: calc(... + var(--safe-top))` 或 `height: calc(... + var(--safe-top))`（Canvas 游戏同样通过 DOM HUD 承载顶部信息）。实测把 `--safe-top` 设为 44px 后，8 款新增 + 3 款原有（模拟地铁、边陲镇长、符文决斗）顶部栏均下移 ≥44px 且无报错。
- `9 个旧 APK` 外壳沿用原生 padding + `WindowInsets`（APK 内不依赖 `env()`）；WebView 140 以下的 `env()` 限制不影响 APK，浏览器/iOS/PWA 走 `env()`。
- 喵仓站点与网页播放器：`site/app.css` 的 `.workspace` 行高、`.topbar` / `.sidebar` padding、底部导航与 `site/player.css` 的 `header` 均使用 `--safe-top` / `--safe-bottom`。
- 合成音效/BGM：全部用 WebAudio 振荡器实时合成，零音频文件；首次手势后初始化，静音键持久化；AudioContext 不可用或 headless 时 try/catch 静默降级。

## 1.0.35 容器安全区分层（2026-12-31）

- **小游戏 opt-in**：游戏 HTML 声明 `<meta name="moe-safe-area" content="content">` 时，`GameActivity` 不再按 displayCutout 给整个根视图加左右 padding，根视图铺满窗口（API 28+ 设置 `LAYOUT_IN_DISPLAY_CUTOUT_MODE_SHORT_EDGES`）；`onApplyWindowInsetsListener` 读取四边 displayCutout inset，`applySafeArea()` 按 `window.devicePixelRatio` 换算为 CSS 像素写入 `--safe-top/right/bottom/left` 并派发 `moe-safe-area-change` 事件，由游戏自己的 HUD/战斗几何消费。未 opt-in 的游戏保持旧行为。`tools/sync-mini-games.py` 会把该 meta 同步成 manifest `safeArea: "content"`（单文件上限 8 MiB）。
- **喵仓普通页面**：`MainActivity` 的根 `FrameLayout` 继续按 `systemBars() | displayCutout()` 与 IME 做 padding 并消费 inset；`site/app.js` 在原生环境把 `--safe-*` 内联设为 `0px`，`site/app.css` 的所有安全区 padding 改用 `var(--safe-*)`，避免 WebView 再消费一次同一份 inset。网页版仍默认 `env(safe-area-inset-*)`，可用 `--safe-*` 覆盖验收。
- **网页播放器**：`site/player.css` 顶栏与暂停卡片消费 `--safe-top/right/bottom/left`，`site/game-host.js` 不注入安全区变量，避免与游戏自身或容器重复。独立复刻 APK 的外壳仍需各自核对，喵仓宿主改动不会自动修复它们。

## 1.0.36 安全区复核（2026-12-31）

- **宿主**：`GameActivity.applyInsets()` 明确两条分支——opt-in（`safeArea: "content"`）根视图 padding 0、铺满窗口，四边 `--safe-*` 由 `applySafeArea()` 按 `devicePixelRatio` 换算后写入并派发 `moe-safe-area-change`；legacy 根视图保留 displayCutout 左右 padding，仅注入顶/底变量；API 28–29 也按同一规则保留 legacy 左右 padding。游戏加载仍走独立 HTTPS 虚拟域名 `<id>.games.appassets.androidplatform.net`，不走 `file://`/`content://`。
- **协议链路**：`tools/sync-mini-games.py` 的 `safe_area_policy()` 检测 `<meta name="moe-safe-area" content="content">`（属性顺序无关）并写入 manifest `safeArea: "content"`；当前内置 `site/games` 中全部 11 款已声明 `moe-safe-area=content` 并通过清单/HTML 哈希与 `--safe-top/right/bottom/left` 存在性断言（legacy 0 款）。
- **普通页面与网页播放器**：`MainActivity` 根 `FrameLayout` 继续统一消费 `systemBars() | displayCutout()` 与 IME；`site/app.js` 在原生环境清零 `--safe-*`；`site/player.html` 改为全屏 iframe + 右上角紧凑悬浮暂停，`player.css` 仅由悬浮暂停按钮与暂停卡片单层消费四边安全区；`game-host.js` 不注入安全区变量。`tests/test_safe_area.py` 固化上述契约；真机挖孔/手势条/横竖屏/旋转复核仍待设备。

