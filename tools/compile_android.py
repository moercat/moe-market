#!/usr/bin/env python3
"""Build the dependency-free Java application with the installed Android SDK."""
import argparse
import json
import os
from pathlib import Path
import re
import shutil
import subprocess
import sys
import zipfile

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / "tools"))
import manage


def run(*args, cwd=ROOT):
    subprocess.run([str(arg) for arg in args], cwd=cwd, check=True)


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--source", default="https://124.220.71.133/moe-market")
    parser.add_argument("--debug", action="store_true")
    parser.add_argument("--build-dir", type=Path, help="Isolated build directory under this project's Android build directory")
    parser.add_argument("--output", type=Path, help="Optional APK output under this project")
    args = parser.parse_args()
    version = json.loads((ROOT / "version.json").read_text())
    sdk = Path(os.environ.get("ANDROID_HOME", Path.home() / "Library/Android/sdk")).resolve()
    android_jar = sdk / "platforms/android-36/android.jar"
    build = args.build_dir.resolve() if args.build_dir else ROOT / "android/app/build/sdk"
    if not build.is_relative_to(ROOT / "android/app/build") or build == ROOT / "android/app/build":
        raise ValueError("Build directory must be a subdirectory of this project's Android build directory")
    if build.exists():
        shutil.rmtree(build)
    for directory in ("assets/web", "assets/bootstrap", "generated/cat/moercat/market", "classes", "dex"):
        (build / directory).mkdir(parents=True)
    shutil.copytree(ROOT / "site", build / "assets/web", dirs_exist_ok=True)
    shutil.copy2(manage.CATALOG if manage.CATALOG.exists() else ROOT / "data/catalog.seed.json", build / "assets/bootstrap/catalog.json")
    catalog_override = os.environ.get("MOE_BUNDLED_CATALOG")
    if catalog_override:
        catalog_path = Path(catalog_override).resolve(strict=True)
        if not catalog_path.is_relative_to(ROOT):
            raise ValueError("Bundled catalog must belong to this project")
        shutil.copy2(catalog_path, build / "assets/bootstrap/catalog.json")
    generated = build / "generated/cat/moercat/market/BuildConfig.java"
    generated.write_text('package cat.moercat.market; public final class BuildConfig { '
        f'public static final boolean DEBUG={str(args.debug).lower()}; '
        f'public static final String DEFAULT_SOURCE={json.dumps(args.source)}; }}\n')
    manifest = (ROOT / "android/app/src/main/AndroidManifest.xml").read_text().replace("${applicationId}", "cat.moercat.market")
    manifest = manifest.replace('<manifest xmlns:android=', '<manifest package="cat.moercat.market" xmlns:android=')
    if args.debug:
        manifest = manifest.replace('<application ', '<application android:debuggable="true" ', 1)
    (build / "AndroidManifest.xml").write_text(manifest)
    run(manage.tool("aapt2"), "compile", "--dir", ROOT / "android/app/src/main/res", "-o", build / "resources.zip")
    run(manage.tool("aapt2"), "link", "-o", build / "base.apk", "-I", android_jar,
        "--manifest", build / "AndroidManifest.xml", "--min-sdk-version", "26", "--target-sdk-version", "36",
        "--version-code", str(version["versionCode"]), "--version-name", version["versionName"], "--java", build / "generated",
        "-A", build / "assets", build / "resources.zip")
    sources = sorted((ROOT / "android/app/src/main/java").rglob("*.java")) + sorted((build / "generated").rglob("*.java"))
    run("javac", "-source", "17", "-target", "17", "-encoding", "UTF-8", "-classpath", android_jar, "-d", build / "classes", *sources)
    with zipfile.ZipFile(build / "classes.jar", "w") as archive:
        for path in sorted((build / "classes").rglob("*.class")):
            archive.write(path, path.relative_to(build / "classes"))
    run(manage.tool("d8"), "--min-api", "26", "--lib", android_jar, "--output", build / "dex", build / "classes.jar")
    shutil.copy2(build / "base.apk", build / "unsigned.apk")
    with zipfile.ZipFile(build / "unsigned.apk", "a", compression=zipfile.ZIP_DEFLATED) as archive:
        for path in sorted((build / "dex").glob("*.dex")):
            archive.write(path, path.name)
    run(manage.tool("zipalign"), "-f", "-p", "4", build / "unsigned.apk", build / "aligned.apk")
    properties = {}
    for line in (ROOT / "android/signing.properties").read_text().splitlines():
        if "=" in line and not line.startswith("#"):
            key, value = line.split("=", 1)
            properties[key] = value
    output = args.output.resolve() if args.output else ROOT / ("android/app/build/outputs/apk/debug/app-debug.apk" if args.debug else "android/app/build/outputs/apk/release/app-release.apk")
    if not output.is_relative_to(ROOT) or output.suffix != ".apk":
        raise ValueError("APK output must belong to this project")
    output.parent.mkdir(parents=True, exist_ok=True)
    environment = dict(os.environ, MOE_STORE_PASSWORD=properties["storePassword"], MOE_KEY_PASSWORD=properties["keyPassword"])
    subprocess.run([manage.tool("apksigner"), "sign", "--ks", str(ROOT / "android" / properties["storeFile"]),
        "--ks-key-alias", properties["keyAlias"], "--ks-pass", "env:MOE_STORE_PASSWORD", "--key-pass", "env:MOE_KEY_PASSWORD",
        "--out", str(output), str(build / "aligned.apk")], env=environment, check=True)
    run(manage.tool("apksigner"), "verify", output)
    print(f"Android SDK 构建成功：{output}")


if __name__ == "__main__":
    main()
