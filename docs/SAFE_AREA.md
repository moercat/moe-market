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
