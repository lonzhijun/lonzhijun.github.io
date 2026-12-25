#!/usr/bin/env python3
"""Rebuild the display & body font subsets from all text across the site.

Run after changing any copy / heading / nav / tab / SVG exhibit text:
    python3 scripts/subset-fonts.py
Needs fonttools + brotli, and the full fonts installed in ~/Library/Fonts.
"""
import os, re, string, subprocess, sys
from html.parser import HTMLParser
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
PAGES = ['index.html', 'resume.html', 'creator-ops.html', 'talkwtf.html', 'inventory.html']
BASE = (
    string.ascii_letters
    + string.digits
    + string.punctuation
    + ' ·—–、，。：；！？「」（）《》“”‘’…×≤≥±°↗↘←→↑↓'
)


class AllTextCollector(HTMLParser):
    SKIP = {'script', 'style'}

    def __init__(self):
        super().__init__()
        self.depth = 0
        self.chars = set()

    def handle_starttag(self, tag, attrs):
        if tag in self.SKIP:
            self.depth += 1

    def handle_endtag(self, tag):
        if tag in self.SKIP and self.depth > 0:
            self.depth -= 1

    def handle_data(self, data):
        if self.depth == 0:
            self.chars.update(data)


def collect_all_chars():
    chars = set(BASE)
    for page in PAGES:
        p = ROOT / page
        if not p.exists():
            continue
        c = AllTextCollector()
        c.feed(p.read_text('utf-8'))
        chars |= c.chars
    # Include dynamic CJK strings from site.js (e.g., interactive blueprint outputs & toast notices)
    js_path = ROOT / 'site.js'
    if js_path.exists():
        for m in re.findall(r'[\u3400-\u9fff]+', js_path.read_text('utf-8')):
            chars.update(m)
    return ''.join(sorted(ch for ch in chars if not ch.isspace() or ch == ' '))


def subset(src, out_rel, chars, flavor='woff2'):
    src = os.path.expanduser(src)
    out = ROOT / out_rel
    cmd = [
        sys.executable, '-m', 'fontTools.subset', src,
        f'--text={chars}',
        f'--flavor={flavor}',
        '--layout-features=*',
        '--no-hinting',
        f'--output-file={out}',
    ]
    if src.endswith('.ttc'):
        cmd.append('--font-number=0')
    subprocess.run(cmd, check=True)
    print(f'{out_rel}: {len(chars)} chars, {out.stat().st_size // 1024} KB')


if __name__ == '__main__':
    all_chars = collect_all_chars()
    genryu = os.environ.get('GENRYU_SRC', '~/Library/Fonts/GenRyuMin2-M.ttc')
    misans = os.environ.get('MISANS_SRC', '~/Library/Fonts/MiSans-Medium.ttf')
    huiwen = os.environ.get('HUIWEN_SRC', '~/Library/Fonts/Huiwenmincho-improved.otf')

    subset(genryu, 'assets/fonts/genryu-moon-site.woff2', all_chars, 'woff2')
    subset(genryu, 'assets/fonts/genryu-moon-site.woff', all_chars, 'woff')
    subset(misans, 'assets/fonts/misans-medium.woff2', all_chars, 'woff2')
