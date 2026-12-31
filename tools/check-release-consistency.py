#!/usr/bin/env python3
"""Repeatable, read-only release consistency check for local 喵仓 metadata.

Compares version.json, data/catalog.json, data/packages, site/games/manifest.json,
site/games HTML files and data/market.json. It never edits files, contacts the
network or publishes releases.

Known release debt (recorded from docs/UI_REVIEW_2026-12-31.md R8) is reported
as a pending item instead of being silently "fixed" by rewriting catalog data:

- 阅读 Legado: catalog is still on 3.26122401 / 38535 while local source changes
  (safe area, reader menu, TOC, search) still need a rebuilt APK and import.
- 无名杀 Noname: local version config is .3 / 1110803 and a .3 APK exists in
  the local project, while the catalog still publishes .2 / 1110802.

Use ``--strict`` as the final release gate after those packages are rebuilt,
imported and market.json / APK artifacts are updated by the release owner.
"""
import argparse
import hashlib
import json
from pathlib import Path
import re
import sys
from urllib.parse import urlparse

HEX64 = re.compile(r"^[a-f0-9]{64}$")
SAFE_AREA_META_TAG = re.compile(r"<meta\b[^>]*>", re.I)
SAFE_AREA_NAME = re.compile(r"\bname=[\"']moe-safe-area[\"']", re.I)
SAFE_AREA_CONTENT = re.compile(r"\bcontent=[\"']content[\"']", re.I)
LOCAL_PACKAGE = re.compile(r"^([a-z][a-z0-9-]*)-(\d+)-[0-9a-f]{12}\.apk$")


def safe_area_policy(html):
    for tag in SAFE_AREA_META_TAG.findall(html):
        if SAFE_AREA_NAME.search(tag) and SAFE_AREA_CONTENT.search(tag):
            return "content"
    return None

KNOWN_PENDING = {
    "legado": {
        "version": "3.26122401",
        "versionCode": 38535,
        "note": "阅读目录仍为 3.26122401（38535）与旧源码归档；本地阅读安全区/菜单/目录/搜索改动待重打并导入",
    },
    "noname": {
        "version": "1.11.8-hexrogue-tavern.2",
        "versionCode": 1110802,
        "note": "无名杀本地版本配置为 1.11.8-hexrogue-tavern.3（1110803）且已有 .3 APK，喵仓目录仍发布 .2",
    },
}


def sha256_file(path):
    digest = hashlib.sha256()
    with path.open("rb") as stream:
        for block in iter(lambda: stream.read(1024 * 1024), b""):
            digest.update(block)
    return digest.hexdigest()


def read_json(path):
    with path.open(encoding="utf-8") as stream:
        return json.load(stream)


def latest_release(releases):
    """Match app.js latest(): stable channel wins over preview, then versionCode."""
    if not releases:
        return None
    return sorted(
        releases,
        key=lambda r: (1 if r.get("channel") == "preview" else 0, int(r.get("versionCode") or 0)),
        reverse=True,
    )[0]


def check_release_link(release, app_id, errors):
    url = str(release.get("downloadUrl") or "")
    if not url:
        errors.append(f"catalog {app_id}/{release.get('id')}: 缺少 downloadUrl")
        return None
    if url.startswith("packages/"):
        expected = f"packages/{release.get('id')}.apk"
        if url != expected:
            errors.append(f"catalog {app_id}/{release.get('id')}: 本地下载地址应为 {expected}，实际 {url}")
        return url.split("/", 1)[1]
    parsed = urlparse(url)
    if parsed.scheme == "https" and parsed.netloc == "github.com":
        if not parsed.path.startswith(f"/moercat/{app_id}/") and not parsed.path.startswith("/moercat/moe-market/"):
            errors.append(f"catalog {app_id}/{release.get('id')}: Release 链接不属于 moercat 仓库：{url}")
        if "/releases/download/" not in parsed.path:
            errors.append(f"catalog {app_id}/{release.get('id')}: Release 链接格式异常：{url}")
        return Path(parsed.path).name or None
    errors.append(f"catalog {app_id}/{release.get('id')}: 不支持的下载地址：{url}")
    return None


def check_catalog(root, errors, pending, info):
    data = root / "data"
    catalog_path = data / "catalog.json"
    if not catalog_path.is_file():
        errors.append("缺少 data/catalog.json")
        return None
    try:
        catalog = read_json(catalog_path)
    except Exception as error:
        errors.append(f"data/catalog.json 无法解析：{error}")
        return None
    apps = catalog.get("apps")
    if not isinstance(apps, list) or not apps:
        errors.append("data/catalog.json 缺少 apps")
        return catalog
    packages = data / "packages"
    if not packages.is_dir():
        errors.append("缺少 data/packages 目录")
    app_by_id = {}
    release_ids = {}
    release_basenames = set()
    app_latest = {}
    for app in apps:
        app_id = app.get("id")
        if not isinstance(app_id, str) or not re.fullmatch(r"[a-zA-Z0-9_-]{1,80}", app_id):
            errors.append(f"catalog 应用 ID 无效：{app_id!r}")
            continue
        if app_id in app_by_id:
            errors.append(f"catalog 应用 ID 重复：{app_id}")
        app_by_id[app_id] = app
        if not str(app.get("repo", "")).startswith("moercat/"):
            errors.append(f"catalog {app_id}: repo 必须属于 moercat")
        icon = str(app.get("icon", ""))
        if not re.fullmatch(r"assets/[A-Za-z0-9_.-]+", icon):
            errors.append(f"catalog {app_id}: 图标路径无效 {icon!r}")
        elif not (root / "site" / icon).is_file():
            errors.append(f"catalog {app_id}: 图标文件不存在 site/{icon}")
        names = app.get("packageNames") or []
        if not isinstance(names, list) or not names:
            errors.append(f"catalog {app_id}: 缺少 packageNames")
            names = []
        releases = app.get("releases")
        if not isinstance(releases, list):
            errors.append(f"catalog {app_id}: releases 不是数组")
            continue
        app_latest[app_id] = latest_release(releases)
        for release in releases:
            rid = release.get("id")
            if not isinstance(rid, str) or not re.fullmatch(r"[a-zA-Z0-9_.-]{1,160}", rid):
                errors.append(f"catalog {app_id}: 版本 ID 无效 {rid!r}")
                continue
            if rid in release_ids:
                errors.append(f"catalog 版本 ID 重复：{rid}（{release_ids[rid]} 与 {app_id}）")
            release_ids[rid] = app_id
            if release.get("packageName") not in names:
                errors.append(f"catalog {app_id}/{rid}: packageName 不在应用 packageNames 中")
            try:
                if int(release.get("versionCode", 0)) <= 0:
                    errors.append(f"catalog {app_id}/{rid}: versionCode 无效")
                size = int(release.get("size", 0))
                if size <= 0:
                    errors.append(f"catalog {app_id}/{rid}: size 无效")
            except Exception:
                errors.append(f"catalog {app_id}/{rid}: versionCode/size 非整数")
                size = 0
            if not HEX64.fullmatch(str(release.get("sha256", ""))):
                errors.append(f"catalog {app_id}/{rid}: sha256 无效")
            if not HEX64.fullmatch(str(release.get("signerSha256", ""))):
                errors.append(f"catalog {app_id}/{rid}: signerSha256 无效")
            url_name = check_release_link(release, app_id, errors)
            if url_name:
                release_basenames.add(url_name)
            candidates = [packages / f"{rid}.apk"]
            if url_name and url_name.endswith(".apk") and url_name != f"{rid}.apk":
                candidates.append(packages / url_name)
            apk = next((candidate for candidate in candidates if candidate.is_file()), None)
            if apk is None:
                errors.append(f"catalog {app_id}/{rid}: 本地包不存在 data/packages/{rid}.apk")
                continue
            actual_size = apk.stat().st_size
            if actual_size != size:
                errors.append(
                    f"catalog {app_id}/{rid}: 大小不一致（catalog {size}，本地 {actual_size}，{apk.name}）"
                )
            actual_sha = sha256_file(apk)
            if actual_sha != str(release.get("sha256", "")):
                errors.append(
                    f"catalog {app_id}/{rid}: SHA-256 不一致（catalog {str(release.get('sha256'))[:12]}…，本地 {actual_sha[:12]}…）"
                )
    # Unreferenced local APKs: distinct versionCodes beyond the catalog are pending release work.
    known_ids = sorted(app_by_id, key=len, reverse=True)
    unreferenced = []
    for apk in sorted(packages.glob("*.apk")):
        name = apk.name
        if name in release_basenames:
            continue
        if any(name == f"{rid}.apk" for rid in release_ids):
            continue
        match = LOCAL_PACKAGE.match(name)
        if not match:
            continue
        app_id = next((candidate for candidate in known_ids if name.startswith(candidate + "-")), None)
        if not app_id:
            continue
        version_code = int(match.group(2))
        latest = app_latest.get(app_id)
        if latest and version_code > int(latest.get("versionCode") or 0):
            pending.append(
                f"data/packages/{name}: 版本代码 {version_code} 高于目录最新 {latest.get('versionCode')}（{app_id}），待核对发布"
            )
        else:
            unreferenced.append({"app": app_id, "package": name, "versionCode": version_code})
    if unreferenced:
        info.append(f"data/packages 中有 {len(unreferenced)} 个未被目录引用的同版/旧版构建（不影响目录一致性）")
    return {
        "catalog": catalog,
        "apps": app_by_id,
        "latest": app_latest,
        "release_basenames": release_basenames,
        "unreferenced": unreferenced,
    }


def check_manifest(root, catalog_info, errors, info):
    manifest_path = root / "site" / "games" / "manifest.json"
    if not manifest_path.is_file():
        errors.append("缺少 site/games/manifest.json")
        return None
    try:
        manifest = read_json(manifest_path)
    except Exception as error:
        errors.append(f"site/games/manifest.json 无法解析：{error}")
        return None
    if manifest.get("schemaVersion") != 1:
        errors.append("site/games/manifest.json schemaVersion 不是 1")
    games = manifest.get("games")
    if not isinstance(games, list):
        errors.append("site/games/manifest.json 缺少 games")
        return manifest
    seen = set()
    apps = (catalog_info or {}).get("apps", {})
    latest = (catalog_info or {}).get("latest", {})
    safe_area = {"content": [], "legacy": []}
    for game in games:
        gid = game.get("id")
        if not isinstance(gid, str) or not re.fullmatch(r"[a-z][a-z0-9-]{0,39}", gid):
            errors.append(f"manifest 游戏 ID 无效：{gid!r}")
            continue
        if gid in seen:
            errors.append(f"manifest 游戏 ID 重复：{gid}")
        seen.add(gid)
        entry = game.get("entry")
        if entry != f"games/{gid}/index.html":
            errors.append(f"manifest {gid}: entry 应为 games/{gid}/index.html，实际 {entry!r}")
            continue
        html_path = root / "site" / entry
        if not html_path.is_file():
            errors.append(f"manifest {gid}: 游戏文件不存在 site/{entry}")
            continue
        payload = html_path.read_bytes()
        if len(payload) != game.get("size"):
            errors.append(f"manifest {gid}: size 不一致（manifest {game.get('size')}，实际 {len(payload)}）")
        digest = hashlib.sha256(payload).hexdigest()
        if digest != game.get("sha256"):
            errors.append(f"manifest {gid}: sha256 不一致（manifest {str(game.get('sha256'))[:12]}…，实际 {digest[:12]}…）")
        if not HEX64.fullmatch(str(game.get("sourceSha256", ""))):
            errors.append(f"manifest {gid}: sourceSha256 无效")
        icon = str(game.get("icon", ""))
        if not icon.startswith("assets/") or not (root / "site" / icon).is_file():
            errors.append(f"manifest {gid}: 图标不存在 site/{icon}")
        if game.get("orientation") not in ("landscape", "portrait"):
            errors.append(f"manifest {gid}: orientation 无效")
        if game.get("saveMode") not in ("run", "checkpoint", "scores"):
            errors.append(f"manifest {gid}: saveMode 无效")
        html = payload.decode("utf-8", "replace")
        expected_policy = safe_area_policy(html)
        actual_policy = game.get("safeArea")
        if expected_policy != actual_policy:
            errors.append(
                f"manifest {gid}: safeArea 与游戏 HTML meta 不一致（manifest {actual_policy!r}，HTML {expected_policy!r}）"
            )
        safe_area["content" if actual_policy == "content" else "legacy"].append(gid)
        if catalog_info is not None:
            app = apps.get(gid)
            if not app:
                errors.append(f"manifest {gid}: 目录中找不到对应小游戏应用")
            else:
                rel = latest.get(gid)
                if not rel:
                    errors.append(f"manifest {gid}: 目录没有对应安装包版本")
                elif str(rel.get("version")) != str(game.get("version")):
                    errors.append(
                        f"manifest {gid}: 版本 {game.get('version')} 与目录最新 {rel.get('version')} 不一致"
                    )
    info.append(
        "site/games safeArea: "
        f"content={len(safe_area['content'])}（{', '.join(safe_area['content']) or '无'}），"
        f"legacy={len(safe_area['legacy'])}"
    )
    return {"manifest": manifest, "safe_area": safe_area}


def check_market(root, version, errors, pending, info):
    market_path = root / "data" / "market.json"
    if not market_path.is_file():
        errors.append("缺少 data/market.json")
        return None
    try:
        market = read_json(market_path)
    except Exception as error:
        errors.append(f"data/market.json 无法解析：{error}")
        return None
    for key in ("packageName", "version", "versionCode", "minSdk", "signerSha256", "sha256", "size", "downloadUrl"):
        if key not in market:
            errors.append(f"data/market.json 缺少 {key}")
    if market.get("packageName") != "cat.moercat.market":
        errors.append(f"data/market.json packageName 异常：{market.get('packageName')!r}")
    for key in ("signerSha256", "sha256"):
        if not HEX64.fullmatch(str(market.get(key, ""))):
            errors.append(f"data/market.json {key} 无效")
    try:
        if int(market.get("size", 0)) <= 0 or int(market.get("versionCode", 0)) <= 0 or int(market.get("minSdk", 0)) < 1:
            errors.append("data/market.json 的 size/versionCode/minSdk 无效")
    except Exception:
        errors.append("data/market.json 的 size/versionCode/minSdk 不是整数")
    url = str(market.get("downloadUrl") or "")
    expected_name = f"miaocang-{market.get('version')}.apk"
    if url.startswith("packages/"):
        if url != f"packages/{expected_name}":
            errors.append(f"data/market.json downloadUrl 应为 packages/{expected_name}，实际 {url}")
        package_path = root / "data" / "packages" / expected_name
        if not package_path.is_file():
            pending.append(f"data/packages/{expected_name}: market.json 引用的本地包尚未生成，待主代理重打发布")
        else:
            if package_path.stat().st_size != int(market.get("size") or 0):
                errors.append(f"data/market.json size 与 data/packages/{expected_name} 不一致")
            if sha256_file(package_path) != market.get("sha256"):
                errors.append(f"data/market.json sha256 与 data/packages/{expected_name} 不一致")
    else:
        parsed = urlparse(url)
        if parsed.scheme != "https" or parsed.netloc != "github.com" or not parsed.path.startswith("/moercat/"):
            errors.append(f"data/market.json downloadUrl 不支持或不属于 moercat：{url}")
        if Path(parsed.path).name != expected_name:
            errors.append(f"data/market.json downloadUrl 文件名与版本不符（应为 {expected_name}）")
    if version:
        current_code = int(version.get("versionCode") or 0)
        market_code = int(market.get("versionCode") or 0)
        if market_code < current_code:
            pending.append(
                f"data/market.json 仍为 {market.get('version')}（{market_code}），"
                f"待主代理重打 {version.get('versionName')}（{current_code}）APK 并更新 market.json / 发布"
            )
        elif market_code > current_code or market.get("version") != version.get("versionName"):
            errors.append(
                f"data/market.json（{market.get('version')}/{market_code}）与 version.json"
                f"（{version.get('versionName')}/{current_code}）不一致"
            )
        # Verify artifacts for whatever market version currently advertises.
        for candidate in (
            root / "artifacts" / expected_name,
            root / "data" / "packages" / expected_name,
        ):
            if candidate.is_file():
                if candidate.stat().st_size != int(market.get("size") or 0):
                    errors.append(f"data/market.json size 与 {candidate.relative_to(root)} 不一致")
                if sha256_file(candidate) != market.get("sha256"):
                    errors.append(f"data/market.json sha256 与 {candidate.relative_to(root)} 不一致")
        if market_code == current_code:
            current_name = f"miaocang-{version.get('versionName')}.apk"
            candidates = [root / "artifacts" / current_name, root / "data" / "packages" / current_name]
            present = [path for path in candidates if path.is_file()]
            if not present:
                pending.append(f"缺少 {current_name} 构建产物，待主代理重打发布")
            for path in present:
                if path.stat().st_size != int(market.get("size") or 0):
                    errors.append(f"data/market.json size 与 {path.relative_to(root)} 不一致")
                if sha256_file(path) != market.get("sha256"):
                    errors.append(f"data/market.json sha256 与 {path.relative_to(root)} 不一致")
    return market


def check_known_pending(root, catalog_info, pending, info, inspect_siblings=True):
    if not catalog_info:
        return
    latest = catalog_info.get("latest", {})
    for app_id, record in KNOWN_PENDING.items():
        rel = latest.get(app_id)
        if not rel:
            pending.append(f"{app_id}: 目录中没有对应应用，无法核对已知待发布项")
            continue
        if int(rel.get("versionCode") or 0) > int(record["versionCode"]):
            info.append(f"{app_id}: 目录已升级到 {rel.get('version')}（{rel.get('versionCode')}），已知待发布项已解除")
            continue
        if int(rel.get("versionCode") or 0) < int(record["versionCode"]) or rel.get("version") != record["version"]:
            info.append(
                f"{app_id}: 目录版本 {rel.get('version')}（{rel.get('versionCode')}）与记录值不同，请人工核对"
            )
        evidence = ""
        if inspect_siblings and app_id == "noname":
            gradle = root.parent / "noname" / "apps/mobile/native/android/app/build.gradle.kts"
            if gradle.is_file():
                text = gradle.read_text(encoding="utf-8", errors="replace")
                code_match = re.search(r"versionCode\s*=\s*(\d+)", text)
                name_match = re.search(r'versionName\s*=\s*"([^"]+)"', text)
                apk = root.parent / "noname" / "apps/mobile/build" / "noname-1.11.8-hexrogue-tavern.3.apk"
                if code_match and name_match:
                    evidence = f"；本地工程 {name_match.group(1)} / {code_match.group(1)}" + (
                        "，已有对应 APK" if apk.is_file() else ""
                    )
        pending.append(
            f"{app_id}: 目录 {rel.get('version')} / {rel.get('versionCode')} 落后{evidence} —— {record['note']}"
        )


def check(root, inspect_siblings=True):
    root = Path(root).resolve()
    errors, pending, info = [], [], []
    version = None
    version_path = root / "version.json"
    if not version_path.is_file():
        errors.append("缺少 version.json")
    else:
        try:
            version = read_json(version_path)
            if not re.fullmatch(r"\d+\.\d+\.\d+", str(version.get("versionName", ""))) or int(version.get("versionCode", 0)) <= 0:
                errors.append("version.json 的 versionName/versionCode 无效")
        except Exception as error:
            errors.append(f"version.json 无法解析：{error}")
    catalog_info = (
        check_catalog(root, errors, pending, info)
        if (root / "data").is_dir() and (root / "site" / "games").is_dir()
        else None
    )
    if catalog_info and (root / "site" / "games" / "manifest.json").is_file():
        check_manifest(root, catalog_info, errors, info)
    elif (root / "data").is_dir() and not (root / "site" / "games").is_dir():
        errors.append("缺少 site/games 目录")
    if (root / "data").is_dir():
        check_market(root, version, errors, pending, info)
    check_known_pending(root, catalog_info, pending, info, inspect_siblings)
    return {
        "root": str(root),
        "version": version,
        "errors": errors,
        "pending": pending,
        "info": info,
        "ok": not errors,
        "strict_ok": not errors and not pending,
    }


def main(argv=None):
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--root", type=Path, default=Path(__file__).resolve().parents[1])
    parser.add_argument("--json", action="store_true", help="输出机器可读 JSON")
    parser.add_argument("--strict", action="store_true", help="把已知待发布项也视为失败（最终发布门禁）")
    parser.add_argument("--no-sibling", action="store_true", help="不读取同级本地工程补充证据")
    args = parser.parse_args(argv)
    result = check(args.root, inspect_siblings=not args.no_sibling)
    if args.json:
        print(json.dumps(result, ensure_ascii=False, indent=2))
    else:
        print(f"喵仓发布一致性核对：{result['root']}")
        if result["version"]:
            print(f"version.json = {result['version'].get('versionName')}（{result['version'].get('versionCode')}）")
        print(f"严重问题：{len(result['errors'])} · 待发布项：{len(result['pending'])}")
        for item in result["errors"]:
            print(f"  [错误] {item}")
        for item in result["pending"]:
            print(f"  [待发布] {item}")
        for item in result["info"]:
            print(f"  [信息] {item}")
        if not result["errors"] and not result["pending"]:
            print("全部一致。")
        elif not result["errors"]:
            print("目录/清单内部一致；以上待发布项已记录，不视为构建错误。")
    if result["errors"] or (args.strict and result["pending"]):
        return 1
    return 0


if __name__ == "__main__":
    sys.exit(main())
