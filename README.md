# 喵仓 · moercat 独立应用仓库

这是一个面向 Android 的个人软件管理市场。它把自己的二开应用集中展示在手机上，并负责下载、校验和交给系统安装器安装 APK。

当前目录内已经接入：

- **阅读 Legado**：已导入本地正式 APK `v3.26122401`（版本代码 `38535`），带 SHA-256、签名证书校验和对应源码提交归档。
- **灰烬尖塔**：横屏卡牌肉鸽爬塔 `v1.0.0`（`cat.moercat.emberspire`，约 125 KB，MIT）。
- **模拟电梯**：竖屏电梯调度模拟 `v1.0.0`（`cat.moercat.elevatorsim`，约 95 KB，MIT）。
- **边陲镇长**：西幻小镇经营 + 概率招募冒险者 + 秘境远征 `v1.0.0`（`cat.moercat.townmayor`，约 89 KB，MIT，横屏）。
- **模拟地铁**：离线单文件网页内核的几何线条地铁运营游戏 `v1.0.1`（`cat.moercat.minimetro`，约 95 KB，MIT，横屏），拖拽连线、每周升级与拥挤计时，Android 端为无权限 WebView 封装。
- **决斗肉鸽**：8 场 1v1 卡牌决斗的竖屏肉鸽 `v1.0.0`（`cat.moercat.duelrogue`，约 105 KB，MIT），三流派、24 张卡牌、9 种遗物、8 位 AI 对手，无权限 WebView 封装。
- **无名杀 Noname**：默认下载 Android 按需下载预览版 `v1.11.8-hexrogue-tavern.2`（版本代码 `1110802`，基础 APK 87.5 MiB），内置身份、海克斯试炼、酒馆战棋；原图、语音和其他内容在游戏资源中心自行下载。旧版保留在版本历史，APK 与源码归档来自 `moercat/noname` 的 GitHub Release。
- **喵仓 Android**：应用市场客户端，当前版本 `1.0.14`（版本代码 `15`），APK 位于 `artifacts/miaocang-1.0.14.apk`，支持自身更新；内置目录已包含「模拟地铁」（1.2.0）、「决斗肉鸽」（1.0.0）、「边陲镇长」（1.0.0）、「模拟电梯」（1.0.0）与「灰烬尖塔」（1.0.0）。

客户端包含常见应用市场的配套能力：更新中心、已安装版本识别、更新数量提示、全部更新、下载队列、断点友好的系统下载、安装前完整性校验、收藏、分类搜索、版本历史、应用源切换、离线目录缓存，以及喵仓自身更新。

应用源联网同步和 APK 校验在后台执行，不占用下载、取消和状态查询队列。慢速应用源同步期间仍可从已有目录发起下载；大文件下载完成和点击安装后的校验会显示“校验中”，校验成功后才允许安装。被删除或重试的旧任务不会由迟到的校验结果覆盖。

覆盖升级时，默认应用源会在内置目录与本地缓存之间使用更新时间较新的目录；即使离线也能看到新 APK 附带的版本。官方同步绕过 HTTP 缓存，旧的 CDN 响应不会覆盖较新的目录。自定义应用源保留自己的目录，不混入官方内容。

更新中心分别检查每个已安装包名的版本；正式版与测试版可以独立识别和更新。“全部更新”会跳过正在下载或等待安装的包，单个下载失败不会中断其余项目。首次未安装应用、已安装版本尚无可用包、已安装更高版本均有对应提示。喵仓自身通过应用源的 `market.json` 检查新版本，下载与校验后复用同一套系统安装器完成覆盖安装。

## 运行手机下载站

```bash
python3 tools/manage.py export
python3 tools/serve.py --host 0.0.0.0 --port 8787
```

正式客户端默认使用腾讯云应用源：`https://124.220.71.133/moe-market/`，保留 GitHub Pages `https://moercat.github.io/moe-market/` 备用。可在应用源设置中一键切换；官方目录同步失败会尝试另一源，自定义源不参与自动切换。本地调试时才使用电脑局域网地址 `http://电脑局域网 IP:8787`；客户端不会把这个地址写入发布 APK。

## 导入二开 APK

先在 `data/catalog.seed.json` 里添加应用定义，再导入 APK：

```bash
python3 tools/manage.py import-apk legado \
  --apk /path/to/legado.apk \
  --source-repo /Users/linhongyi/Developer/legado \
  --notes-file /path/to/release-notes.txt
```

工具会读取包名、版本号、最低 Android 版本、CPU 架构、SHA-256 和签名证书指纹；它只接受 `origin` 实际属于 `moercat/*` 的本地仓库来生成源码归档，不会推送、创建 Release 或修改 GitHub。已发布到 `moercat/*` 的 GitHub Release 也可以只读同步：

```bash
python3 tools/manage.py sync-github --app noname
```

## 构建喵仓 APK

```bash
bash tools/build-android.sh http://192.168.1.8:8787
```

默认使用本机 Android SDK 的 `aapt2`、`javac`、`d8`、`zipalign` 和 `apksigner` 完成本地构建，避免下载缺失的 Gradle/Kotlin 依赖。首次构建会在 `android/keystore/` 生成本地签名密钥，密码写入权限为 `600` 的 `android/signing.properties`；这两个路径已被 `.gitignore` 忽略，必须妥善备份，否则后续无法覆盖更新已安装的喵仓。

APK 版本号和版本代码统一读取根目录 `version.json`。发布新版本时递增 `versionCode` 并同步更新界面的版本文字，保持签名密钥不变。

## 发布喵仓自更新

1. 修改 `version.json`（`versionCode` 递增、`versionName` 更新）；
2. 执行 `bash tools/build-android.sh https://moercat.github.io/moe-market`，得到 `artifacts/miaocang-<版本名>.apk`；
3. 在 `moercat/moe-market` 创建对应 GitHub Release（例如 `v1.0.6`）并上传该 APK；
4. 把 `data/market.json` 的 `downloadUrl` 改为 Release 资产地址，补充 `notes`、`publishedAt` 等展示字段；
5. 提交并推送 `main` 触发 Pages 部署。

客户端启动同步、手动“检查新版本”或切换应用源时会拉取 `market.json`。只要 `versionCode` 高于当前安装版本，更新中心就会显示“喵仓”更新卡片；下载、SHA-256/签名校验和系统安装器覆盖安装沿用普通应用的同一套流程。签名密钥必须保持不变，否则无法覆盖安装。

## 验证

```bash
python3 -m unittest discover -s tests -p 'test_*.py' -v
node tests/web-e2e.cjs
node tests/updates-e2e.cjs
node tests/android-e2e.cjs
node tests/android-download-concurrency.cjs
node tests/android-catalog-upgrade.cjs
node tests/android-source-switch.cjs
```

Web 端测试覆盖桌面与手机布局、搜索、分类、详情、收藏、真实 APK 下载、应用源失败恢复；Android 测试覆盖下载、进程重启恢复、篡改拒装、重试校验和系统安装器跳转。

并发下载回归在安卓模拟器中运行调试包，使用本地应用源模拟 16 秒同步延迟，通过真实“无名杀下载”按钮发起任务（模拟器已安装同版或新版时直接调用原生下载桥，保留游戏和存档），检查状态查询与大包校验期间的响应，并下载、校验本地保存的完整 Noname APK。测试服务仅监听本机 8790 端口；模拟器通过 `10.0.2.2` 访问，不依赖 GitHub 的即时连接情况。

更新中心回归使用模拟原生桥覆盖多包名、多版本、批量部分失败、已下载去重、喵仓自更新检测/触发和 320px 导航；Android 集成测试另使用模拟器的实际安装状态验证。模拟原生桥的结果不代表已对所有手机品牌执行真机测试。

目录升级回归仅在安卓模拟器运行，会写入旧版目录缓存并切换模拟器网络，验证断网覆盖升级、背景目录刷新和自定义应用源隔离。默认测试使用官方源构建的调试 APK；用 `--source http://10.0.2.2:8790 --debug` 构建调试 APK 后，传入 `--fixture-default` 可模拟旧 CDN 目录及更新目录。测试结束会恢复模拟器网络。

腾讯云镜像的导出、IP 证书续期和发布步骤见 `deploy/tencent/README.md`。无名杀 `.2` 版可在资源中心下载设置中填写 `https://124.220.71.133/moe-market/noname/v1.11.8-hexrogue-tavern.2/` 使用镜像，资源 ZIP 与 GitHub 版逐字节一致。
