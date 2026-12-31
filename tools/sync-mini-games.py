#!/usr/bin/env python3
"""Import explicit, offline game exports into this project. Never builds other projects."""
import argparse
import hashlib
import json
from pathlib import Path
import re
import shutil

ROOT = Path(__file__).resolve().parents[1]
GAMES = (
    ('minimetro', 'mini-metro', '模拟地铁', 'landscape'),
    ('townmayor', 'town-mayor', '边陲镇长', 'landscape'),
    ('elevatorsim', 'elevator-sim', '模拟电梯', 'portrait'),
    ('emberspire', 'ember-spire', '灰烬尖塔', 'landscape'),
    ('runeduel', 'rune-duel', '符文决斗', 'portrait'),
    ('elementtd', 'element-td', '元素塔防', 'portrait'),
    ('autochess', 'auto-chess', '小小棋阵', 'landscape'),
    ('spiritpets', 'spirit-pets', '灵宠师', 'landscape'),
    ('survivors', 'survivors', '几何幸存者', 'landscape'),
    ('dungeonlord', 'dungeon-lord', '地下城领主', 'landscape'),
    ('mercenarydungeon', 'mercenary-dungeon', '佣兵地牢', 'landscape'),
)
SAFE_AREA_META_TAG = re.compile(r'<meta\b[^>]*>', re.I)
SAFE_AREA_NAME = re.compile(r'\bname=["\']moe-safe-area["\']', re.I)
SAFE_AREA_CONTENT = re.compile(r'\bcontent=["\']content["\']', re.I)


def safe_area_policy(html):
    """Return 'content' when a game explicitly opts into full-window content insets."""
    for tag in SAFE_AREA_META_TAG.findall(html):
        if SAFE_AREA_NAME.search(tag) and SAFE_AREA_CONTENT.search(tag):
            return 'content'
    return None


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--projects', type=Path, required=True)
    args = parser.parse_args()
    projects = args.projects.resolve(strict=True)
    manifest = {'schemaVersion': 1, 'games': []}
    for app_id, project, name, orientation in GAMES:
        source = (projects / project).resolve(strict=True)
        if source.parent != projects:
            raise ValueError('Game export must belong to the selected projects directory')
        exported = source / 'dist' / f'{project}.html'
        html = exported.read_text()
        if re.search(r'<(?:script|link|img)\b[^>]*(?:src|href)=["\']https?://', html, re.I):
            raise ValueError(f'{name}: export must be self-contained')
        version = json.loads((source / 'android/version.json').read_text())
        head = '<meta http-equiv="Content-Security-Policy" content="default-src \'none\'; script-src \'self\' \'unsafe-inline\'; style-src \'unsafe-inline\'; img-src data:; connect-src \'none\'; object-src \'none\'; base-uri \'none\'; form-action \'none\'"><script src="../../game-host.js"></script>'
        if '<head>' not in html:
            raise ValueError(f'{name}: missing HTML head')
        html = html.replace('<head>', '<head>' + head, 1)
        output = ROOT / 'site/games' / app_id
        output.mkdir(parents=True, exist_ok=True)
        payload = html.encode()
        (output / 'index.html').write_bytes(payload)
        shutil.copy2(source / 'LICENSE', output / 'LICENSE.txt')
        entry = dict(id=app_id, name=name, version=version['versionName'],
            orientation=orientation, entry=f'games/{app_id}/index.html', size=len(payload),
            sha256=hashlib.sha256(payload).hexdigest(), sourceSha256=hashlib.sha256(exported.read_bytes()).hexdigest(),
            saveMode='run' if app_id in ('townmayor', 'emberspire', 'dungeonlord', 'mercenarydungeon') else 'checkpoint' if app_id in ('elementtd','autochess','spiritpets') else 'scores',
            license='MIT', icon=f'assets/{app_id}.png')
        policy = safe_area_policy(html)
        if policy:
            entry['safeArea'] = policy
        manifest['games'].append(entry)
    (ROOT / 'site/games/manifest.json').write_text(json.dumps(manifest, ensure_ascii=False, indent=2) + '\n')
    print(f'Imported {len(manifest["games"])} offline mini games into {ROOT / "site/games"}')


if __name__ == '__main__':
    main()
