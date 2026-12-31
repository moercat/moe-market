import hashlib
import importlib.util
import json
from pathlib import Path
import re
import unittest

PROJECT = Path(__file__).resolve().parents[1]
spec = importlib.util.spec_from_file_location("sync_mini_games", PROJECT / "tools/sync-mini-games.py")
sync_mini_games = importlib.util.module_from_spec(spec)
spec.loader.exec_module(sync_mini_games)


class SafeAreaContractTests(unittest.TestCase):
    def test_sync_script_detects_explicit_content_meta_only(self):
        cases = {
            '<head><meta name="moe-safe-area" content="content"></head>': "content",
            "<meta name='moe-safe-area' content='content'>": "content",
            '<meta content="content" name="moe-safe-area">': "content",
            '<meta name="moe-safe-area" content="legacy">': None,
            "<meta name='viewport' content='width=device-width'>": None,
            "": None,
        }
        for html, expected in cases.items():
            with self.subTest(html=html):
                self.assertEqual(sync_mini_games.safe_area_policy(html), expected)

    def test_manifest_safe_area_matches_each_bundled_game_html(self):
        manifest = json.loads((PROJECT / "site/games/manifest.json").read_text())
        games = manifest["games"]
        self.assertEqual(len(games), 11)
        declared = []
        for game in games:
            html_path = PROJECT / "site" / game["entry"]
            payload = html_path.read_bytes()
            html = payload.decode("utf-8")
            with self.subTest(game=game["id"]):
                self.assertEqual(len(payload), game["size"])
                self.assertEqual(hashlib.sha256(payload).hexdigest(), game["sha256"])
                expected = sync_mini_games.safe_area_policy(html)
                self.assertEqual(game.get("safeArea"), expected)
                self.assertIn('src="../../game-host.js"', html)
                self.assertNotIn("file://", html)
            if game.get("safeArea") == "content":
                declared.append(game["id"])
                for token in ("--safe-top", "--safe-right", "--safe-bottom", "--safe-left"):
                    self.assertIn(token, html, f"{game['id']} must consume {token}")
        self.assertEqual(len(declared), 11, "all bundled mini games opt in to moe-safe-area=content")
        for gid in ("spiritpets", "townmayor"):
            self.assertIn(gid, declared)
        listeners = [gid for gid in declared if "moe-safe-area-change" in (PROJECT / f"site/games/{gid}/index.html").read_text()]
        self.assertGreaterEqual(len(listeners), 5, "games with JS-computed safe area listen for moe-safe-area-change")

    def test_game_activity_opt_in_contract(self):
        source = (PROJECT / "android/app/src/main/java/cat/moercat/market/GameActivity.java").read_text()
        self.assertIn('contentSafeArea = "content".equals(game.optString("safeArea"))', source)
        self.assertIn('host = game.getString("id") + ".games.appassets.androidplatform.net"', source)
        self.assertIn('web.loadUrl("https://" + host + "/index.html")', source)
        self.assertNotIn("file://", source)
        self.assertNotIn("loadDataWithBaseURL", source)
        # Opt-in games fill the window and consume all four insets through --safe-*.
        self.assertIn("if (contentSafeArea) {", source)
        self.assertIn("view.setPadding(0, 0, 0, 0);", source)
        self.assertIn("safeLeft = left; safeRight = right; safeTop = top; safeBottom = bottom;", source)
        # Legacy games keep native left/right padding and only top/bottom variables.
        self.assertIn("view.setPadding(left, 0, right, 0);", source)
        self.assertIn("safeLeft = 0; safeRight = 0; safeTop = top; safeBottom = bottom;", source)
        # Host writes device-pixel-ratio converted variables and notifies the game.
        self.assertIn("window.devicePixelRatio||1", source)
        self.assertIn("['top','right','bottom','left'].forEach(function(k,i){s.setProperty('--safe-'+k,(a[i]/d)+'px');})", source)
        self.assertIn("window.dispatchEvent(new Event('moe-safe-area-change'))", source)
        self.assertIn("WindowInsets.Type.displayCutout()", source)
        self.assertIn("LAYOUT_IN_DISPLAY_CUTOUT_MODE_SHORT_EDGES", source)

    def test_main_activity_owns_system_insets_once_for_normal_pages(self):
        source = (PROJECT / "android/app/src/main/java/cat/moercat/market/MainActivity.java").read_text()
        self.assertIn("WindowInsets.Type.systemBars() | WindowInsets.Type.displayCutout()", source)
        self.assertIn("WindowInsets.Type.ime()", source)
        self.assertIn("view.setPadding(bars.left, bars.top, bars.right, Math.max(bars.bottom, keyboard.bottom));", source)
        app_js = (PROJECT / "site/app.js").read_text()
        self.assertIn("MainActivity pads the WebView itself", app_js)
        self.assertIn("document.documentElement.style.setProperty(`--safe-${edge}`, '0px')", app_js)
        app_css = (PROJECT / "site/app.css").read_text()
        for token in ("--safe-top", "--safe-right", "--safe-bottom", "--safe-left"):
            self.assertIn(f"var({token})", app_css)

    def test_web_player_consumes_safe_area_without_host_stacking(self):
        host = (PROJECT / "site/game-host.js").read_text()
        self.assertNotRegex(host, r"setProperty\(\s*['\"]--safe-")
        self.assertNotIn("moe-safe-area-change", host)
        self.assertNotIn("safe-area-inset", host)
        player_css = (PROJECT / "site/player.css").read_text()
        for token in ("--safe-top", "--safe-right", "--safe-bottom", "--safe-left"):
            self.assertIn(f"var({token})", player_css)
        player_html = (PROJECT / "site/player.html").read_text()
        self.assertIn("viewport-fit=cover", player_html)
        # Player shell is full-bleed; the game frame owns the whole content area.
        self.assertNotIn("<header>", player_html)
        self.assertRegex(player_css, r"iframe\{[^}]*width:100%;height:100%")


if __name__ == "__main__":
    unittest.main()
