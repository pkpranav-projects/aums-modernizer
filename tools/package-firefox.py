"""Build an unsigned Firefox package from a Chrome release ZIP."""

import argparse
import json
from pathlib import Path
import re
from zipfile import ZIP_DEFLATED, ZipFile, ZipInfo


def package(source, output):
    with ZipFile(source) as archive:
        files = {name: archive.read(name) for name in archive.namelist()
                 if not name.endswith('/')}
    manifest = json.loads(files['manifest.json'])
    if manifest['name'] != 'AUMS Modernizer' or manifest['manifest_version'] != 3:
        raise ValueError('Expected an AUMS Modernizer Manifest V3 release ZIP')

    manifest['browser_specific_settings'] = {
        'gecko': {
            'id': 'aums-modernizer@pkpranav-projects.github.io',
            'strict_min_version': '121.0',
            'data_collection_permissions': {'required': ['none']},
        }
    }
    scripts = {name for entry in manifest['content_scripts'] for name in entry.get('js', [])}
    scripts.add('popup.js')
    background = manifest.get('background')
    if background:
        worker = background['service_worker']
        manifest['background'] = {'scripts': ['download-links.js', worker]}
        worker_source = files[worker].decode('utf-8')
        import_line = "importScripts('download-links.js');"
        sender_check = (
            r'  if (sender.origin !== origin || !sender.url || '
            r'!/^\/portal(?:\/|$)/.test(new URL(sender.url).pathname)) return;'
        )
        firefox_sender_check = (
            '  if (!sender.url || (sender.origin && sender.origin !== origin)) return;\n'
            '  const senderURL = new URL(sender.url);\n'
            r'  if (senderURL.origin !== origin || !/^\/portal(?:\/|$)/.test(senderURL.pathname)) return;'
        )
        if import_line not in worker_source or sender_check not in worker_source:
            raise ValueError('Unexpected downloads worker format')
        worker_source = worker_source.replace(import_line, '', 1)
        files[worker] = worker_source.replace(sender_check, firefox_sender_check, 1).encode('utf-8')
        scripts.add(worker)

    for name in scripts:
        files[name] = re.sub(rb'\bchrome\.(storage|runtime|downloads)\b', rb'browser.\1', files[name])
    files['manifest.json'] = (json.dumps(manifest, indent=2) + '\n').encode('utf-8')

    output.mkdir(parents=True, exist_ok=True)
    destination = output / f'AUMS_Modernizer_Firefox_v{manifest["version"]}.zip'
    with ZipFile(destination, 'w') as archive:
        for name, contents in sorted(files.items()):
            archive.writestr(ZipInfo(name), contents, ZIP_DEFLATED, compresslevel=9)
    return destination


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('source', type=Path, help='Chrome release ZIP')
    parser.add_argument('--output', type=Path, default=Path('.'))
    args = parser.parse_args()
    print(package(args.source, args.output))
