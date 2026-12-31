import contextlib
import hashlib
import importlib.util
import io
import json
from pathlib import Path
import tempfile
import unittest

PROJECT = Path(__file__).resolve().parents[1]
spec = importlib.util.spec_from_file_location("release_check", PROJECT / "tools/check-release-consistency.py")
release_check = importlib.util.module_from_spec(spec)
spec.loader.exec_module(release_check)


def write_json(path, value):
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_text(json.dumps(value, ensure_ascii=False, indent=2) + "\n")


def make_fixture(root):
    apk = b"fixture-mini-apk-2"
    self_apk = b"fixture-moe-market-apk"
    html = b'<html><head><meta name="moe-safe-area" content="content"></head><body>game</body></html>'
    (root / "data/packages").mkdir(parents=True)
    (root / "artifacts").mkdir(parents=True)
    (root / "site/assets").mkdir(parents=True)
    (root / "site/games/mini").mkdir(parents=True)
    (root / "data/packages/mini-2-abcdef123456.apk").write_bytes(apk)
    (root / "data/packages/miaocang-1.0.0.apk").write_bytes(self_apk)
    (root / "artifacts/miaocang-1.0.0.apk").write_bytes(self_apk)
    (root / "site/assets/mini.png").write_bytes(b"icon")
    (root / "site/assets/brand.svg").write_text("<svg/>")
    (root / "site/games/mini/index.html").write_bytes(html)
    write_json(root / "version.json", {"versionCode": 1, "versionName": "1.0.0"})
    write_json(root / "data/catalog.json", {
        "schemaVersion": 1,
        "name": "fixture",
        "updatedAt": "2026-12-31T00:00:00+00:00",
        "apps": [{
            "id": "mini",
            "name": "Mini",
            "shortName": "Mini",
            "repo": "moercat/mini",
            "icon": "assets/mini.png",
            "category": "游戏",
            "description": "fixture",
            "features": [],
            "packageNames": ["cat.moercat.mini"],
            "releases": [{
                "id": "mini-2-abcdef123456",
                "packageName": "cat.moercat.mini",
                "version": "2.0.0",
                "versionCode": 2,
                "size": len(apk),
                "sha256": hashlib.sha256(apk).hexdigest(),
                "signerSha256": "a" * 64,
                "minSdk": 26,
                "downloadUrl": "packages/mini-2-abcdef123456.apk",
                "channel": "stable",
            }],
        }],
    })
    write_json(root / "site/games/manifest.json", {
        "schemaVersion": 1,
        "games": [{
            "id": "mini",
            "name": "Mini",
            "version": "2.0.0",
            "orientation": "portrait",
            "entry": "games/mini/index.html",
            "size": len(html),
            "sha256": hashlib.sha256(html).hexdigest(),
            "sourceSha256": "b" * 64,
            "saveMode": "scores",
            "license": "MIT",
            "icon": "assets/mini.png",
            "safeArea": "content",
        }],
    })
    write_json(root / "data/market.json", {
        "packageName": "cat.moercat.market",
        "versionCode": 1,
        "version": "1.0.0",
        "minSdk": 26,
        "abis": [],
        "signerSha256": "c" * 64,
        "sha256": hashlib.sha256(self_apk).hexdigest(),
        "size": len(self_apk),
        "downloadUrl": "packages/miaocang-1.0.0.apk",
    })


class ReleaseConsistencyTests(unittest.TestCase):
    def test_project_has_no_fatal_errors_and_records_known_pending_items(self):
        result = release_check.check(PROJECT, inspect_siblings=True)
        self.assertEqual(result["errors"], [], result["errors"])
        pending = "\n".join(result["pending"])
        self.assertIn("legado:", pending)
        self.assertIn("noname:", pending)
        self.assertIn("落后", pending)
        info = "\n".join(result["info"])
        self.assertIn("minimetro", info)
        self.assertIn("townmayor", info)
        self.assertIn("spiritpets", info)

    def test_clean_fixture_and_mismatch_detection(self):
        with tempfile.TemporaryDirectory() as directory:
            root = Path(directory)
            make_fixture(root)
            clean = release_check.check(root, inspect_siblings=False)
            self.assertEqual(clean["errors"], [], clean["errors"])
            # The recorded legado/noname debt stays visible even in minimal fixtures.
            self.assertEqual(len(clean["pending"]), 2)

            # Tamper size in catalog.
            catalog_path = root / "data/catalog.json"
            original = json.loads(catalog_path.read_text())
            tampered = json.loads(json.dumps(original))
            tampered["apps"][0]["releases"][0]["size"] += 1
            write_json(catalog_path, tampered)
            result = release_check.check(root, inspect_siblings=False)
            self.assertTrue(any("大小不一致" in item for item in result["errors"]), result["errors"])
            write_json(catalog_path, original)

            # Tamper local package hash.
            apk_path = root / "data/packages/mini-2-abcdef123456.apk"
            apk_original = apk_path.read_bytes()
            apk_path.write_bytes(apk_original + b"x")
            result = release_check.check(root, inspect_siblings=False)
            self.assertTrue(any("大小不一致" in item for item in result["errors"]), result["errors"])
            self.assertTrue(any("SHA-256 不一致" in item for item in result["errors"]), result["errors"])
            apk_path.write_bytes(apk_original)

            # Tamper game HTML / manifest safeArea.
            html_path = root / "site/games/mini/index.html"
            html_original = html_path.read_bytes()
            html_path.write_bytes(html_original.replace(b'<meta name="moe-safe-area" content="content">', b""))
            result = release_check.check(root, inspect_siblings=False)
            self.assertTrue(any("size 不一致" in item for item in result["errors"]), result["errors"])
            self.assertTrue(any("safeArea 与游戏 HTML meta 不一致" in item for item in result["errors"]), result["errors"])
            html_path.write_bytes(html_original)

            # Tamper market hash.
            market_path = root / "data/market.json"
            market_original = json.loads(market_path.read_text())
            market = json.loads(json.dumps(market_original))
            market["sha256"] = "d" * 64
            write_json(market_path, market)
            result = release_check.check(root, inspect_siblings=False)
            self.assertTrue(any("data/market.json sha256" in item for item in result["errors"]), result["errors"])
            write_json(market_path, market_original)

            # Unexpected release link host.
            tampered = json.loads(json.dumps(original))
            tampered["apps"][0]["releases"][0]["downloadUrl"] = "https://example.invalid/mini.apk"
            write_json(catalog_path, tampered)
            result = release_check.check(root, inspect_siblings=False)
            self.assertTrue(any("不支持的下载地址" in item for item in result["errors"]), result["errors"])
            write_json(catalog_path, original)

    def test_cli_default_warns_on_pending_while_strict_fails(self):
        with tempfile.TemporaryDirectory() as directory:
            root = Path(directory)
            make_fixture(root)
            output = io.StringIO()
            with contextlib.redirect_stdout(output):
                self.assertEqual(release_check.main(["--root", str(root), "--no-sibling", "--json"]), 0)
            payload = json.loads(output.getvalue())
            self.assertTrue(payload["ok"])
            self.assertFalse(payload["strict_ok"])
            with contextlib.redirect_stdout(io.StringIO()):
                self.assertEqual(release_check.main(["--root", str(root), "--no-sibling", "--strict"]), 1)


if __name__ == "__main__":
    unittest.main()
