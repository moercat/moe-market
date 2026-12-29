# 腾讯云下载镜像

目标为已核实的 SSH `tx`（`124.220.71.133`）。不使用 filedown 上传接口，不更换其服务或文件。

- 网站：`https://124.220.71.133/moe-market/`
- 目录与自更新：上面地址下的 `catalog.json`、`market.json`。
- 无名杀 `.2` 资源：`https://124.220.71.133/moe-market/noname/v1.11.8-hexrogue-tavern.2/`。
- 网站版本目录：`/var/www/moe-market/releases/<发布标识>/`；`current` 是原子切换的符号链接。
- TLS 配置：`/etc/nginx/conf.d/moe-market-https.conf`。

`tools/export-tencent.py` 从本项目 APK 和明确传入的 Noname 资源目录创建 `dist/tencent-site`。它核对 APK/ZIP 的尺寸和 SHA-256，仅镜像每个包名的最新 APK；旧版留在版本历史并继续指向原 GitHub 地址。它不会上传文件、修改服务或运行 Git 写操作。站点目录不包含签名密钥、凭据或本机资源打包记录。

```bash
python3 tools/export-tencent.py --noname-packs /Users/linhongyi/Developer/noname/apps/mobile/build/resource-packs/v1.11.8-hexrogue-tavern.2
MOE_BUNDLED_CATALOG="$PWD/dist/tencent-site/catalog.json" bash tools/build-android.sh https://124.220.71.133/moe-market
```

构建后按 README 的发布流程确认 `data/market.json` 的 APK 元数据、发布 URL、更新说明，再次导出镜像。构建用的内置目录必须是同一版镜像目录，不能将包含本机绝对路径的打包记录上传。上传到新的版本目录，将公开文件设为 `0644`、目录设为 `0755`（JSON 的本地原子写入可能产生 `0600`），核对所有文件和 nginx 读取权限后再切换 `current`。GitHub 发布、推送和服务器部署均遵循用户的授权范围。

原有 GitHub Pages 目录保留。客户端内置两个源按钮；默认腾讯云。只有两个官方目录互相失败回退，自定义源保持独立。每个源的 APK 下载地址随其目录提供；切换源后，新发起的下载使用对应地址。下载管理显示每个任务实际使用的源。失败任务重试按当前源重新解析同一 SHA-256 的安装包；尚在等待、下载或暂停的旧源任务可点“换源重下”，取消原任务并从当前源重新下载。完整安装包继续沿用，不重复下载。

## HTTPS IP 证书

使用独立 Python venv 中的 Certbot 5.12.1 和 Let's Encrypt `shortlived` profile。私钥与账户数据仅在服务器 `/opt/moe-market/acme/config`，不进入本仓库。

80 端口的现有 IP 虚拟主机只增加一个 `/.well-known/acme-challenge/` 路由 include，文件在 `/etc/nginx/moe-market/acme-location.conf`；变更前的配置备份在 `/opt/moe-market/backups`。现有 Lin Pilot 网页内容不变。443 使用本项目独立的虚拟主机。

`moe-market-cert-renew.timer` 每天两次检查证书，Certbot 成功更新后先检查 nginx 配置再 reload。续期服务显式使用本项目配置目录，不依赖系统旧版 Certbot。已执行 `renew --dry-run --run-deploy-hooks` 验证签发与 reload 流程。

```bash
ssh tx 'sudo systemctl list-timers moe-market-cert-renew.timer --no-pager'
ssh tx 'sudo journalctl -u moe-market-cert-renew.service --since yesterday --no-pager'
```

回退网站仅需将 `current` 指回原版本目录。首次部署回退可移除本项目 HTTPS 虚拟主机并恢复备份的 80 端口配置，经 `nginx -t` 后 reload；不动其他应用目录或 filedown 服务。
