#!/usr/bin/env python3
"""Local-only catalog maintenance. Never creates releases or writes to GitHub."""
import argparse
import hashlib
import json
import os
from pathlib import Path
import re
import shutil
import subprocess
import sys
import tempfile
import zipfile
from datetime import datetime, timezone
from urllib.request import Request, urlopen
from urllib.parse import urlparse

ROOT = Path(__file__).resolve().parents[1]
DATA = ROOT / "data"
CATALOG = DATA / "catalog.json"
PACKAGES = DATA / "packages"


def now():
    return datetime.now(timezone.utc).isoformat()


def read_catalog():
    return json.loads((CATALOG if CATALOG.exists() else DATA / "catalog.seed.json").read_text())


def atomic_json(path, value):
    path.parent.mkdir(parents=True, exist_ok=True)
    fd, temporary = tempfile.mkstemp(dir=path.parent, suffix=".tmp")
    try:
        with os.fdopen(fd, "w") as stream:
            json.dump(value, stream, ensure_ascii=False, indent=2)
            stream.write("\n")
        os.replace(temporary, path)
    finally:
        Path(temporary).unlink(missing_ok=True)


def save_catalog(catalog):
    catalog["updatedAt"] = now()
    atomic_json(CATALOG, catalog)


def tool(name):
    sdk = Path(os.environ.get("ANDROID_HOME", Path.home() / "Library/Android/sdk"))
    builds = sorted((sdk / "build-tools").glob("*"), key=lambda p: [int(n) for n in re.findall(r"\d+", p.name)], reverse=True)
    for build in builds:
        if (build / name).is_file():
            return str(build / name)
    found = shutil.which(name)
    if found:
        return found
    raise ValueError(f"找不到 {name}，请设置 ANDROID_HOME 指向 Android SDK。")


def run(*args, cwd=ROOT):
    result = subprocess.run(args, cwd=cwd, text=True, capture_output=True, check=True)
    return result.stdout


def sha256(path):
    digest = hashlib.sha256()
    with path.open("rb") as stream:
        for block in iter(lambda: stream.read(1024 * 1024), b""):
            digest.update(block)
    return digest.hexdigest()


def inspect_apk(apk):
    info = run(tool("aapt"), "dump", "badging", str(apk))
    package = re.search(r"package: name='([^']+)' versionCode='(\d+)' versionName='([^']*)'", info)
    minimum = re.search(r"sdkVersion:'(\d+)'", info)
    abis = re.search(r"native-code: (.+)", info)
    if not package or not minimum:
        raise ValueError("无法识别 APK 元信息。")
    signed = run(tool("apksigner"), "verify", "--print-certs", str(apk))
    cert = re.search(r"Signer #1 certificate SHA-256 digest: ([a-fA-F0-9]{64})", signed)
    if not cert:
        raise ValueError("APK 没有可验证的签名证书。")
    return {
        "packageName": package[1], "versionCode": int(package[2]), "version": package[3],
        "minSdk": int(minimum[1]), "abis": re.findall(r"'([^']+)'", abis[1]) if abis else [],
        "signerSha256": cert[1].lower(), "sha256": sha256(apk), "size": apk.stat().st_size,
    }


def matching_source(apk, repo_path, app_id):
    """Archive the exact commit embedded in the APK, never label current HEAD as its source."""
    if not repo_path:
        return {}
    repo = Path(repo_path).expanduser().resolve(strict=True)
    remote = run("git", "remote", "get-url", "origin", cwd=repo).strip()
    if not re.fullmatch(r"(?:https://github\.com/|git@github\.com:)moercat/[\w.-]+(?:\.git)?", remote):
        raise ValueError("源码归档仅接受已核实 origin 为 moercat/* 的本地仓库。")
    with zipfile.ZipFile(apk) as archive:
        name = "META-INF/version-control-info.textproto"
        text = archive.read(name).decode() if name in archive.namelist() else ""
    revision = re.search(r'revision:\s*"([a-f0-9]{40})"', text)
    if not revision:
        raise ValueError("APK 未包含完整源码提交号；请用 --source-archive 提供对应源码，不能用当前 HEAD 代替。")
    commit = run("git", "rev-parse", "--verify", f"{revision[1]}^{{commit}}", cwd=repo).strip()
    name = f"{app_id}-source-{commit}.tar.gz"
    target = PACKAGES / name
    run("git", "archive", "--format=tar.gz", f"--prefix={app_id}-{commit}/", f"--output={target}", commit, cwd=repo)
    return {"sourceCommit": commit, "sourceArchive": f"packages/{name}"}


def import_apk(args):
    apk = Path(args.apk).expanduser().resolve(strict=True)
    catalog = read_catalog()
    app = next((a for a in catalog["apps"] if a["id"] == args.app), None)
    if not app:
        raise ValueError("应用不存在。先在 data/catalog.seed.json 或 data/catalog.json 添加应用定义。")
    info = inspect_apk(apk)
    if info["packageName"] not in app["packageNames"]:
        raise ValueError(f"包名 {info['packageName']} 与 {args.app} 允许的包名不符。")
    for release in app["releases"]:
        if release["packageName"] == info["packageName"] and release["versionCode"] == info["versionCode"] and release["sha256"] != info["sha256"]:
            raise ValueError("相同包名和版本代码已存在不同内容，请增加 versionCode 后再导入。")
    PACKAGES.mkdir(parents=True, exist_ok=True)
    source = matching_source(apk, args.source_repo, args.app)
    if args.source_archive:
        archive = Path(args.source_archive).expanduser().resolve(strict=True)
        if not archive.name.endswith((".tar.gz", ".zip", ".tar.xz")):
            raise ValueError("源码归档应为 .tar.gz / .tar.xz / .zip。")
        source_name = f"{args.app}-source-{sha256(archive)[:16]}{''.join(archive.suffixes)}"
        shutil.copy2(archive, PACKAGES / source_name)
        source = {"sourceArchive": f"packages/{source_name}"}
    notes = Path(args.notes_file).expanduser().resolve(strict=True).read_text().splitlines() if args.notes_file else []
    notes = [line.strip().removeprefix("- ") for line in notes if line.strip()]
    digest = info["sha256"]
    identifier = f"{args.app}-{info['versionCode']}-{digest[:12]}"
    filename = f"{identifier}.apk"
    shutil.copy2(apk, PACKAGES / filename)
    release = dict(info, id=identifier, channel=args.channel, source="local", downloadUrl=f"packages/{filename}",
                   publishedAt=datetime.fromtimestamp(apk.stat().st_mtime, timezone.utc).isoformat(),
                   importedAt=now(), notes=notes or ["从本地构建导入，未附此构建的更新说明。"], **source)
    app["releases"] = [r for r in app["releases"] if r["id"] != identifier] + [release]
    app["releases"].sort(key=lambda r: r["versionCode"], reverse=True)
    save_catalog(catalog)
    print(f"已导入 {app['name']} v{info['version']} ({info['versionCode']}) · {info['size']/1048576:.1f} MB")
    print(f"SHA-256 {digest}")
    if not source:
        print("此版本尚未附源码归档；公开分发前请补充对应源码与许可。")


def sync_github(args):
    """Read moercat releases and import their APKs locally; no GitHub mutation."""
    catalog = read_catalog()
    apps = [a for a in catalog["apps"] if not args.app or a["id"] == args.app]
    for app in apps:
        repo = app["repo"]
        if not re.fullmatch(r"moercat/[\w.-]+", repo):
            raise ValueError(f"不支持的仓库 owner: {repo}")
        request = Request(f"https://api.github.com/repos/{repo}/releases?per_page=20", headers={"Accept": "application/vnd.github+json", "User-Agent": "MoeMarket/1.0"})
        with urlopen(request, timeout=30) as response:
            releases = json.load(response)
        imported = 0
        for release in releases:
            if release["draft"] or (release["prerelease"] and not args.include_preview):
                continue
            for asset in release["assets"]:
                if not asset["name"].lower().endswith(".apk"):
                    continue
                address = asset["browser_download_url"]
                parsed = urlparse(address)
                if parsed.scheme != "https" or parsed.netloc != "github.com" or not parsed.path.startswith(f"/{repo}/releases/download/"):
                    raise ValueError("GitHub 安装包地址不属于已配置的 moercat 仓库。")
                if any(r.get("upstreamAssetId") == asset["id"] and r.get("upstreamAssetUpdatedAt") == asset["updated_at"] for r in app["releases"]):
                    continue
                with tempfile.TemporaryDirectory(dir=DATA) as temp:
                    apk = Path(temp) / "release.apk"
                    with urlopen(Request(address, headers={"User-Agent": "MoeMarket/1.0"}), timeout=60) as source, apk.open("wb") as output:
                        shutil.copyfileobj(source, output)
                    info = inspect_apk(apk)
                    if info["packageName"] not in app["packageNames"]:
                        print(f"跳过其他包名 {info['packageName']}: {asset['name']}")
                        continue
                    expected = asset.get("digest")
                    if expected and expected != "sha256:" + info["sha256"]:
                        raise ValueError("下载文件与 GitHub 提供的 SHA-256 不一致。")
                    if any(r["packageName"] == info["packageName"] and r["versionCode"] == info["versionCode"] and r["sha256"] != info["sha256"] for r in app["releases"]):
                        raise ValueError("Release 重用了现有 versionCode，安装包内容不同，请检查发布配置。")
                    filename = f"{app['id']}-{info['versionCode']}-{info['sha256'][:12]}.apk"
                    shutil.copy2(apk, PACKAGES / filename)
                entry = dict(info, id=filename[:-4], source="github", channel="preview" if release["prerelease"] else "stable",
                             downloadUrl=f"packages/{filename}", publishedAt=release["published_at"], notes=[release.get("body") or "此版本未提供更新说明。"],
                             upstreamAssetId=asset["id"], upstreamAssetUpdatedAt=asset["updated_at"], releaseUrl=release["html_url"])
                app["releases"] = [r for r in app["releases"] if r["id"] != entry["id"]] + [entry]
                imported += 1
        save_catalog(catalog)
        print(f"{repo}: 导入 {imported} 个安装包；查询到 {len(releases)} 个 Release。")


def export_site(args):
    destination = ROOT / "dist/site"
    destination.mkdir(parents=True, exist_ok=True)
    shutil.copytree(ROOT / "site", destination, dirs_exist_ok=True)
    atomic_json(destination / "catalog.json", read_catalog())
    if (DATA / "market.json").exists():
        shutil.copy2(DATA / "market.json", destination / "market.json")
    shutil.copytree(PACKAGES, destination / "packages", dirs_exist_ok=True)
    shutil.copytree(DATA / "licenses", destination / "licenses", dirs_exist_ok=True)
    print(f"静态下载站已导出：{destination}")


def main():
    parser = argparse.ArgumentParser(description="喵仓的本地安装包管理工具（无线上写操作）")
    commands = parser.add_subparsers(dest="command", required=True)
    commands.add_parser("init").set_defaults(func=lambda args: save_catalog(read_catalog()))
    sub = commands.add_parser("import-apk")
    sub.add_argument("app")
    sub.add_argument("--apk", required=True)
    sub.add_argument("--channel", choices=["stable", "preview"], default="stable")
    sub.add_argument("--notes-file")
    source = sub.add_mutually_exclusive_group()
    source.add_argument("--source-repo")
    source.add_argument("--source-archive")
    sub.set_defaults(func=import_apk)
    sub = commands.add_parser("sync-github")
    sub.add_argument("--app")
    sub.add_argument("--include-preview", action="store_true")
    sub.set_defaults(func=sync_github)
    commands.add_parser("export").set_defaults(func=export_site)
    args = parser.parse_args()
    try:
        args.func(args)
    except (ValueError, OSError, subprocess.CalledProcessError) as error:
        print(f"错误：{error}", file=sys.stderr)
        if isinstance(error, subprocess.CalledProcessError):
            print(error.stderr[-1500:], file=sys.stderr)
        sys.exit(1)


if __name__ == "__main__":
    main()
