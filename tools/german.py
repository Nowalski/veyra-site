#!/usr/bin/env python3
"""Writes the German pages (de/) from the English ones and the texts in tools/de.txt.

Run it after every change to index.html, help/index.html, site.js or help/help.js:

    python3 tools/german.py

It writes nothing while a German text is missing, and lists what is missing instead.
"""
import argparse
import json
import pathlib
import re
import sys

ROOT = pathlib.Path(__file__).resolve().parent.parent
PAGES = {'index.html': 'de/index.html', 'help/index.html': 'de/help/index.html'}
SCRIPTS = {'site.js': 'de/words.js', 'help/help.js': 'de/help/words.js'}
INLINE = {'a', 'b', 'code', 'em', 'i', 's', 'u', 'kbd', 'span', 'br'}
ATTRIBUTES = {'alt', 'aria-label', 'placeholder', 'data-keys', 'value', 'content'}
KEYS = {'Ctrl': 'Strg', 'Shift': 'Umschalt', 'Enter': 'Eingabe', 'Up': '↑', 'Down': '↓', 'Left': '←', 'PageUp': 'Bild ↑'}
KEYCAPS = re.compile(r'<span class="keys">(.*?)</span>')


def read_texts():
    """de.txt holds an English text on one line and the German one, after "= ", on the next."""
    texts, english = {}, None
    for number, line in enumerate((ROOT / 'tools/de.txt').read_text('utf-8').splitlines(), 1):
        if line.startswith('= '):
            if english is None:
                sys.exit(f'de.txt, line {number}: a German text without an English one above it')
            if texts.get(english, line[2:]) != line[2:]:
                sys.exit(f'de.txt, line {number}: this text has two different translations: {english}')
            texts[english], english = line[2:], None
        elif line.strip() and not line.startswith('## '):
            if english is not None:
                sys.exit(f'de.txt, line {number - 1}: no German text for: {english}')
            english = line
    return texts


class Translator:
    def __init__(self, texts):
        self.texts, self.used, self.missing = texts, set(), []

    def text(self, english):
        english = english.replace('\n', ' ⏎ ')
        self.used.add(english)
        if english in self.texts:
            return self.texts[english].replace(' ⏎ ', '\n')
        if english not in self.missing:
            self.missing.append(english)
        return english

    def run(self, html):
        """Translates one run of text with the inline tags in it, such as a paragraph."""
        before = after = ''
        while True:
            space = re.match(r'(\s*)(.*?)(\s*)$', html, re.S)
            before, html, after = before + space[1], space[2], space[3] + after
            outer = re.match(r'(<(\w+)[^>]*>)(.*)(</\2>)$', html, re.S)
            if not outer or f'</{outer[2]}>' in outer[3] or 'class="keys"' in outer[1]:
                break
            before, html, after = before + outer[1], outer[3], outer[4] + after
        short = KEYCAPS.sub(lambda m: '[[' + '+'.join(re.findall(r'<kbd>(.*?)</kbd>', m[1])) + ']]', html)
        if re.search(r'[^\W\d_]', re.sub(r'<[^>]*>|&\w+;|\[\[.*?\]\]', '', short)):
            short = self.text(short)
        return before + re.sub(r'\[\[(.*?)\]\]', self.keys, short) + after

    @staticmethod
    def keys(match):
        caps = [f'<kbd>{KEYS.get(key, key)}</kbd>' for key in match[1].split('+')]
        return '<span class="keys">' + '<i>+</i>'.join(caps) + '</span>'

    def attributes(self, tag):
        def change(m):
            wanted = m[1] in ATTRIBUTES and re.search(r'[^\W\d_]', m[2])
            if m[1] == 'content' and not re.search(r'(name|property)="(description|og:title|og:description|og:image:alt)"', tag):
                wanted = False
            return f' {m[1]}="{self.text(m[2])}"' if wanted else m[0]
        return re.sub(r' ([\w-]+)="([^"]*)"', change, tag)

    def page(self, html):
        out, run = [], ''
        for part in re.split(r'(<!--.*?-->|<(?:script|style)\b.*?</(?:script|style)>|<[^>]+>)', html, flags=re.S):
            name = re.match(r'</?(\w+)', part)
            if part.startswith('<') and not (name and name[1] in INLINE):
                out += [self.run(run), self.attributes(part)]
                run = ''
            else:
                run += part
        return ''.join(out) + self.run(run)


def in_order(html):
    """Sorts the glossary by its German words."""
    def words(m):
        entries = re.findall(r'<div id="word-.*?</div>', m[2])
        return m[1] + ''.join(sorted(entries, key=lambda e: re.search('<dt>(.*?)</dt>', e)[1].lower())) + m[3]
    return re.sub(r'(<dl class="words">)(.*?)(</dl>)', words, html, flags=re.S)


def move(html, path):
    """The German page lies one folder deeper and links back to the English one."""
    help_page = path.startswith('help')
    html = html.replace('<html lang="en">', '<html lang="de">')
    html = re.sub(r'((?:href|src|srcset)=")(\.\./)?assets/', r'\1../\2assets/', html)
    html = html.replace('veyra-site/assets/share.png', 'veyra-site/assets/share-de.png')
    if help_page:
        html = html.replace('href="help.css"', 'href="../../help/help.css"')
        html = html.replace('<script src="help.js">', '<script src="words.js"></script>\n<script src="../../help/help.js">')
        html = html.replace('veyra-site/help/">', 'veyra-site/de/help/">', 1)
    else:
        for name in ('style.css', 'chapters.css', 'twilight.css', 'atmosphere.js', 'showcase.js', 'twilight.js'):
            html = html.replace(f'"{name}"', f'"../{name}"')
        html = html.replace('<script src="site.js">', '<script src="words.js"></script>\n<script src="../site.js">')
        html = html.replace('property="og:url" content="https://nowalski.github.io/veyra-site/"', 'property="og:url" content="https://nowalski.github.io/veyra-site/de/"')
    english = '../../help/' if help_page else '../'
    switch = f'<a href="{english}" lang="en" hreflang="en" aria-label="English">EN</a><b aria-label="Deutsch, ausgewählt">DE</b>'
    html, count = re.subn(r'(<div class="tongue"[^>]*>).*?(</div>)', lambda m: m[1] + switch + m[2], html, flags=re.S)
    if count != 1:
        sys.exit(f'{path}: expected one language switch')
    return '<!-- Written by tools/german.py. Change the English page and tools/de.txt instead. -->\n'.join(html.split('\n', 1)).replace('<!DOCTYPE html>', '<!DOCTYPE html>\n', 1)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--check', action='store_true', help='Check generated files without writing them')
    args = parser.parse_args()
    translator, files = Translator(read_texts()), {}
    for source, target in PAGES.items():
        html = (ROOT / source).read_text('utf-8')
        # The switch is written by move(), so its names aren't texts to translate.
        marked = re.sub(r'(<div class="tongue"[^>]*>).*?(</div>)', r'\1\2', html, flags=re.S)
        files[target] = in_order(move(translator.page(marked), source))
    for source, target in SCRIPTS.items():
        script = (ROOT / source).read_text('utf-8')
        if source == 'site.js':
            script += '\n' + (ROOT / 'showcase.js').read_text('utf-8')
        found = [re.sub(r'\\(.)', r'\1', m) for m in re.findall(r"\bt\('((?:[^'\\]|\\.)*)'", script)]
        words = {english: translator.text(english) for english in dict.fromkeys(found)}
        files[target] = '// Written by tools/german.py.\nwindow.words = ' + json.dumps(words, ensure_ascii=False, indent=1) + ';\n'
    if translator.missing:
        print('\n\n'.join(translator.missing))
        sys.exit(f'\n{len(translator.missing)} texts have no German version in tools/de.txt. Nothing was written.')
    for unused in translator.texts.keys() - translator.used:
        print('No longer used, please remove from de.txt:', unused)
    if args.check:
        stale = [name for name, contents in files.items()
                 if not (ROOT / name).is_file() or (ROOT / name).read_text('utf-8') != contents]
        if stale:
            sys.exit('Run python3 tools/german.py to refresh ' + ', '.join(stale))
        print('German pages and script translations are current.')
        return
    for target, content in files.items():
        (ROOT / target).parent.mkdir(parents=True, exist_ok=True)
        (ROOT / target).write_text(content, 'utf-8')
    print('Wrote', ', '.join(files))


if __name__ == "__main__":
    main()
