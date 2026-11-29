#!/usr/bin/env python3
"""Rebuild the two display-font subsets from the text that actually uses them.

Run after changing any heading / nav / tab text:
    python3 scripts/subset-fonts.py
Needs fonttools + brotli, and the full fonts installed in ~/Library/Fonts
(or pass paths via HUIWEN_SRC / GENRYU_SRC).
"""
import os, string, subprocess, sys
from html.parser import HTMLParser
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
PAGES = ['index.html', 'inventory.html', 'creator-ops.html', 'talkwtf.html']
FONTS = {
    # output file: (source font, classes whose text is set in it)
    'assets/fonts/huiwen-site.woff2': (
        os.environ.get('HUIWEN_SRC', '~/Library/Fonts/Huiwenmincho-improved.otf'),
        {'hero-title', 'footer-mark', 'case-link'}),
    'assets/fonts/genryu-moon-site.woff2': (
        os.environ.get('GENRYU_SRC', '~/Library/Fonts/GenRyuMin2-M.ttc'),
        {'hero-statement', 'hero-index', 'cover-nav', 'live-dir-head', 'live-dir-list',
         'stage-nav', 'proj-eyebrow'}),
}
BASE = string.ascii_letters + string.digits + string.punctuation + ' ·—–、，。：；！？「」（）《》↗↘←→↑↓'


class Collector(HTMLParser):
    VOID = {'br', 'img', 'input', 'meta', 'link', 'source', 'hr'}

    def __init__(self, classes):
        super().__init__()
        self.classes, self.stack, self.text = classes, [], set()

    def handle_starttag(self, tag, attrs):
        if tag in self.VOID:
            return
        cls = set((dict(attrs).get('class') or '').split())
        self.stack.append(bool(cls & self.classes))

    def handle_endtag(self, tag):
        if tag not in self.VOID and self.stack:
            self.stack.pop()

    def handle_data(self, data):
        if any(self.stack):
            self.text.update(data)


for out, (src, classes) in FONTS.items():
    chars = set(BASE)
    for page in PAGES:
        c = Collector(classes)
        c.feed((ROOT / page).read_text('utf-8'))
        chars |= c.text
    chars = ''.join(sorted(ch for ch in chars if not ch.isspace() or ch == ' '))
    src = os.path.expanduser(src)
    cmd = [sys.executable, '-m', 'fontTools.subset', src, f'--text={chars}',
           '--flavor=woff2', '--layout-features=*', '--no-hinting', f'--output-file={ROOT / out}']
    if src.endswith('.ttc'):
        cmd.append('--font-number=0')
    subprocess.run(cmd, check=True)
    print(f'{out}: {len(chars)} chars, {(ROOT / out).stat().st_size // 1024} KB')
