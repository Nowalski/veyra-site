#!/usr/bin/env python3
"""Check local links, translated anchors and help navigation without a browser."""

from html.parser import HTMLParser
from pathlib import Path
from urllib.parse import unquote, urlsplit

ROOT = Path(__file__).resolve().parent.parent


class Page(HTMLParser):
    def __init__(self, path):
        super().__init__()
        self.path = path
        self.ids = set()
        self.links = []
        self.preview = None
        self.articles = []
        self.topics = []
        self.in_topics = False
        self.in_article = False
        self.front_links = set()
        self.feed(path.read_text(encoding='utf-8'))
        self.close()

    def error(self, message):
        raise SystemExit(f'{self.path.relative_to(ROOT)}: {message}')

    def handle_starttag(self, tag, attrs):
        fields = dict(attrs)
        if fields.get('property') == 'og:image':
            self.preview = fields.get('content')
        anchor = fields.get('id')
        if anchor:
            if anchor in self.ids:
                self.error(f'duplicate id "{anchor}"')
            self.ids.add(anchor)
        if anchor == 'topics':
            self.in_topics = True
        if tag == 'article' and self.path.parent.name == 'help':
            if not anchor:
                self.error('help article has no id')
            self.articles.append('#' + anchor)
            self.in_article = True
        if self.in_article and tag in ('h2', 'details') and not anchor:
            self.error(f'untargetable {tag} in {self.articles[-1]}')
        if tag == 'a' and not self.in_topics and not self.articles:
            self.front_links.add(fields.get('href'))
        if tag == 'a' and self.in_topics:
            self.topics.append(fields.get('href'))
        for key in ('href', 'src', 'srcset'):
            if fields.get(key):
                self.links.append(fields[key])

    def handle_endtag(self, tag):
        if tag == 'article':
            self.in_article = False
        if tag == 'nav':
            self.in_topics = False

    def check(self, pages):
        # Social cards need an absolute URL, so the local link checks skip them.
        card = 'share-de.png' if 'de' in self.path.relative_to(ROOT).parts else 'share.png'
        if self.preview != f'https://nowalski.github.io/veyra-site/assets/{card}' or not (ROOT / 'assets' / card).is_file():
            self.error(f'expected a localised link preview using {card}')
        if self.topics != self.articles:
            self.error('check the article order and links in #topics')
        missing = set(self.articles) - self.front_links
        if missing:
            self.error(f'help home is missing links to {sorted(missing)}')
        for link in self.links:
            url = urlsplit(link)
            if url.scheme or url.netloc:
                continue
            path = (self.path.parent / unquote(url.path)).resolve() if url.path else self.path
            if path.is_dir():
                path /= 'index.html'
            if not path.is_relative_to(ROOT) or not path.is_file():
                self.error(f'missing target for "{link}"')
            if path in pages and url.fragment and unquote(url.fragment) not in pages[path].ids:
                self.error(f'missing anchor for "{link}"')


def main():
    pages = {}
    for name in ('index.html', 'help/index.html'):
        english, german = ROOT / name, ROOT / 'de' / name
        pages[english], pages[german] = Page(english), Page(german)
        diff = pages[english].ids ^ pages[german].ids
        if diff:
            pages[german].error(f'anchors differ from English: {sorted(diff)}')
    for page in pages.values():
        page.check(pages)
        print(f'{page.path.relative_to(ROOT)} — {len(page.links)} links, {len(page.ids)} IDs')


if __name__ == '__main__':
    main()
