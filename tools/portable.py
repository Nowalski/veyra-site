"""Bundle the static site for opening directly from disk after extraction."""
import argparse
import base64
from pathlib import Path
import re
from zipfile import ZipFile, ZIP_DEFLATED

ROOT = Path(__file__).resolve().parents[1]


def encoded(path):
    return base64.b64encode(path.read_bytes()).decode('ascii')


def portable(path):
    if path.suffix == '.css':
        # File origin policies in some browsers also block local font requests.
        return re.sub(r'url\(([^()]+\.woff2)\)',
                      lambda m: 'url(data:font/woff2;base64,' + encoded(path.parent / m[1]) + ')',
                      path.read_text(encoding='utf-8'))
    if path.suffix != '.html':
        return path.read_bytes()
    page = path.read_text(encoding='utf-8')
    # Leave absolute URLs, fragments and local asset paths alone.
    page = re.sub(r'href="((?:[.\w-]+/)+)(?=["#])', r'href="\1index.html', page)
    page = re.sub(r'<link rel="preload" [^>]*as="font"[^>]*>\n?', '', page)
    if path.parent.name != 'help':
        # Fetching a separate Wasm file is blocked on file://. Keep the exact same module.
        module = encoded(ROOT / 'assets/sky.wasm')
        tag = '<script id="sky-module" type="application/octet-stream">' + module + '</script>'
        page = re.sub(
            r'(?=<script src="(?:\.\./)?twilight\.js">)', tag + '\n', page, count=1)
        assert 'id="sky-module"' in page
    return page


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('archive', type=Path, help='Output .zip path')
    args = parser.parse_args()
    files = set()
    for pattern in ('*.html', '*.css', '*.js', 'assets/*', 'help/*', 'de/*', 'de/help/*'):
        files.update(path for path in ROOT.glob(pattern) if path.is_file())
    with ZipFile(args.archive, 'w', compression=ZIP_DEFLATED) as archive:
        for path in sorted(files):
            if path.suffix not in {'.woff2', '.wasm'}:
                archive.writestr(path.relative_to(ROOT).as_posix(), portable(path))


if __name__ == '__main__':
    main()
