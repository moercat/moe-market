# 喵仓 · moercat 独立应用仓库

这是一个面向 Android 的个人软件管理市场。它把自己的二开应用集中展示在手机上，并负责下载、校验和交给系统安装器安装 APK。

当前目录内已经接入：

- **阅读 Legado**：已导入本地正式 APK `v3.26122401`（版本代码 `38535`），带 SHA-256、签名证书校验和对应源码提交归档。
- **无名杀 Noname**：已导入 Android 预览包 `v1.11.8-hexrogue-tavern.1`（版本代码 `1110801`，含「海克斯试炼」「酒馆战棋」单机玩法），APK 与源码归档来自 `moercat/noname` 的 GitHub Release。
- **喵仓 Android**：应用市场客户端，当前版本 `1.0.6`（版本代码 `7`），APK 位于 `artifacts/miaocang-1.0.6.apk`，支持自身更新。

客户端包含常见应用市场的配套能力：更新中心、已安装版本识别、更新数量提示、全部更新、下载队列、断点友好的系统下载、安装前完整性校验、收藏、分类搜索、版本历史、应用源切换、离线目录缓存，以及喵仓自身更新。

更新中心分别检查每个已安装包名的版本；正式版与测试版可以独立识别和更新。“全部更新”会跳过正在下载或等待安装的包，单个下载失败不会中断其余项目。首次未安装应用、已安装版本尚无可用包、已安装更高版本均有对应提示。喵仓自身通过应用源的 `market.json` 检查新版本，下载与校验后复用同一套系统安装器完成覆盖安装。

## 运行手机下载站

```bash
python3 tools/manage.py export
python3 tools/serve.py --host 0.0.0.0 --port 8787
```

正式客户端默认使用 GitHub Pages 应用源：`https://moercat.github.io/moe-market/`。本地调试时才使用电脑局域网地址 `http://电脑局域网 IP:8787`；客户端不会把这个地址写入发布 APK。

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
```

Web 端测试覆盖桌面与手机布局、搜索、分类、详情、收藏、真实 APK 下载、应用源失败恢复；Android 测试覆盖下载、进程重启恢复、篡改拒装、重试校验和系统安装器跳转。

更新中心回归使用模拟原生桥覆盖多包名、多版本、批量部分失败、已下载去重、喵仓自更新检测/触发和 320px 导航；Android 集成测试另使用模拟器的实际安装状态验证。模拟原生桥的结果不代表已对所有手机品牌执行真机测试。
