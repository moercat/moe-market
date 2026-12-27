# GitHub Pages 应用源

喵仓通过 GitHub Pages 提供只读应用目录。`main` 分支推送后，`.github/workflows/pages.yml` 会把 `site/`、`data/catalog.json`、`data/market.json` 和许可文件部署到 Pages；APK 与源码归档从同版本 GitHub Release 下载。

默认应用源是：

```text
https://moercat.github.io/moe-market/
```

本地预览仍可运行：

```bash
python3 tools/serve.py --host 127.0.0.1 --port 8787
```
