#!/usr/bin/env python3
"""Assemble an explicit, verified Tencent mirror; never uploads or changes a server."""
import argparse
import hashlib
import json
import os
from pathlib import Path
import shutil
import sys
from urllib.parse import urlparse

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / 'tools'))
import manage


def link(source, target):
    target.parent.mkdir(parents=True, exist_ok=True)
    if target.exists() and os.path.samefile(source, target):
        return
    target.unlink(missing_ok=True)
    os.link(source, target)


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument('--base', default='https://124.220.71.133/moe-market')
    parser.add_argument('--noname-packs', type=Path, required=True)
    args = parser.parse_args()
    if args.base != 'https://124.220.71.133/moe-market':
        parser.error('Confirm deployment ownership before adding another mirror host.')
    base = args.base
    output = ROOT / 'dist/tencent-site'
    output.mkdir(parents=True, exist_ok=True)
    shutil.copytree(ROOT / 'site', output, dirs_exist_ok=True)
    shutil.copytree(ROOT / 'data/licenses', output / 'licenses', dirs_exist_ok=True)
    catalog = manage.read_catalog()
    for app in catalog['apps']:
        selected = {}
        for release in app['releases']:
            if release['versionCode'] > selected.get(release['packageName'], {}).get('versionCode', 0):
                selected[release['packageName']] = release
        for release in selected.values():
            source = ROOT / 'data/packages' / (release['id'] + '.apk')
            assert source.stat().st_size == release['size'] and manage.sha256(source) == release['sha256']
            link(source, output / 'packages' / source.name)
            release['downloadUrl'] = base + '/packages/' + source.name
    manage.atomic_json(output / 'catalog.json', catalog)
    market = json.loads((ROOT / 'data/market.json').read_text())
    market_apk = ROOT / 'artifacts' / Path(urlparse(market['downloadUrl']).path).name
    assert market_apk.stat().st_size == market['size'] and manage.sha256(market_apk) == market['sha256']
    link(market_apk, output / 'packages' / market_apk.name)
    market['downloadUrl'] = base + '/packages/' + market_apk.name
    manage.atomic_json(output / 'market.json', market)
    packs = args.noname_packs.resolve(strict=True)
    manifest = json.loads((packs / 'resource-packs.json').read_text())
    version = packs.name
    assert version == 'v1.11.8-hexrogue-tavern.2'
    target = output / 'noname' / version
    target.mkdir(parents=True, exist_ok=True)
    link(packs / 'resource-packs.json', target / 'resource-packs.json')
    count = 0
    total = 0
    for pack in manifest['packs']:
        if not pack.get('archive'):
            continue
        name = pack['archive']
        assert Path(name).name == name and name.endswith('.zip')
        source = packs / name
        assert source.stat().st_size == pack['downloadSize'] and manage.sha256(source) == pack['sha256'], name
        link(source, target / name)
        count += 1
        total += source.stat().st_size
    (target / 'index.html').write_text('<!doctype html><html lang="zh-CN"><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>无名杀腾讯云资源源</title><h1>无名杀按需下载资源</h1><p>在游戏资源中心的下载设置中，将资源源设为当前页面地址。支持原图、原音质、暂停续传和校验。</p><p>' + base + '/noname/' + version + '/</p></html>')
    print(json.dumps({'output': str(output), 'packs': count, 'zipBytes': total, 'nonameSource': base + '/noname/' + version + '/'}, ensure_ascii=False))


if __name__ == '__main__':
    main()
