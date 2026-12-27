import importlib.util
from pathlib import Path
import tempfile
import unittest
from unittest.mock import patch

PROJECT = Path(__file__).resolve().parents[1]
spec = importlib.util.spec_from_file_location("server", PROJECT / "tools/serve.py")
server = importlib.util.module_from_spec(spec)
spec.loader.exec_module(server)


class DistributionTests(unittest.TestCase):
    def test_byte_ranges_allow_resuming_and_suffix_requests(self):
        self.assertEqual(server.byte_range("bytes=5-9", 20), (5, 9))
        self.assertEqual(server.byte_range("bytes=15-", 20), (15, 19))
        self.assertEqual(server.byte_range("bytes=-4", 20), (16, 19))
        self.assertEqual(server.byte_range("bytes=0-100", 20), (0, 19))
        for value in ("bytes=20-", "bytes=5-2", "bytes=-0", "bytes=-", "bytes=0-1,4-5", "nonsense"):
            with self.subTest(value=value), self.assertRaises(ValueError):
                server.byte_range(value, 20)

    def test_server_never_exposes_private_project_files(self):
        for value in ("/../android/signing.properties", "/%2e%2e/android/signing.properties", "/packages/../../android/signing.properties", "/.git/config", "/tools/manage.py", "/android/signing.properties", "/%00", "/packages\\..\\secret"):
            with self.subTest(value=value):
                self.assertIsNone(server.resolve_file(value))

    def test_symlink_cannot_escape_public_roots(self):
        with tempfile.TemporaryDirectory(dir=PROJECT / "artifacts") as directory:
            root = Path(directory)
            (root / "site").mkdir()
            (root / "private.txt").write_text("private")
            (root / "site/escape.txt").symlink_to(root / "private.txt")
            with patch.object(server, "ROOT", root):
                self.assertIsNone(server.resolve_file("/escape.txt"))

    def test_catalog_matches_actual_packages(self):
        import hashlib
        import json
        from urllib.parse import urlparse
        catalog = json.loads((PROJECT / "data/catalog.json").read_text())
        for app in catalog["apps"]:
            self.assertTrue(app["repo"].startswith("moercat/"))
            for release in app["releases"]:
                apk = PROJECT / "data/packages" / f"{release['id']}.apk"
                if not apk.is_file():
                    url = urlparse(release["downloadUrl"])
                    name = Path(url.path if url.scheme else release["downloadUrl"]).name
                    apk = PROJECT / "data/packages" / name
                self.assertEqual(apk.stat().st_size, release["size"])
                self.assertEqual(hashlib.sha256(apk.read_bytes()).hexdigest(), release["sha256"])
                self.assertIn(release["packageName"], app["packageNames"])


if __name__ == "__main__":
    unittest.main()
