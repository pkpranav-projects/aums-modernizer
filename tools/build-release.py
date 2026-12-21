"""Build the Chrome and Firefox release archives for AUMS Modernizer."""

import argparse
import json
from runpy import run_path
from pathlib import Path
from zipfile import ZIP_DEFLATED, ZipFile, ZipInfo


ROOT = Path(__file__).resolve().parents[1]


def build(output):
    manifest = json.loads((ROOT / 'manifest.json').read_text(encoding='utf-8'))
    version = manifest['version']
    assets = {'manifest.json', 'LICENSE', 'popup.css', 'popup.js', 'download-links.js'}
    assets.update(manifest['icons'].values())
    assets.add(manifest['background']['service_worker'])
    assets.add(manifest['action']['default_popup'])
    for entry in manifest['content_scripts']:
        assets.update(entry.get('css', ()))
        assets.update(entry.get('js', ()))

    output.mkdir(parents=True, exist_ok=True)
    chrome = output / f'AUMS_Modernizer_Chrome_v{version}.zip'
    with ZipFile(chrome, 'w') as archive:
        for asset in sorted(assets):
            archive.writestr(ZipInfo(asset), (ROOT / asset).read_bytes(), ZIP_DEFLATED, compresslevel=9)
    package_firefox = run_path(str(ROOT / 'tools' / 'package-firefox.py'))['package']
    return chrome, package_firefox(chrome, output)


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--output', type=Path, default=ROOT / 'dist')
    args = parser.parse_args()
    for archive in build(args.output):
        print(archive.resolve())
