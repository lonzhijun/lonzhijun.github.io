"""Refresh the static homepage chapters after editing a standalone case page."""
from pathlib import Path
import re
from textwrap import indent

root = Path(__file__).resolve().parents[1]
home = root / "index.html"
html = home.read_text()
for project, page, default in [
    ("kuplo", "creator-ops", 3),
    ("inventory", "inventory", 4),
    ("talkwtf", "talkwtf", 4),
]:
    source = (root / (page + ".html")).read_text()
    start = source.index('    <section class="live-switcher"')
    block = source[start:source.index('  </main>', start)].rstrip()
    block = block.replace('data-case-switcher', f'id="{project}-chapters" data-case-switcher data-snap-node data-nav-target="#work"', 1)
    block = block.replace('fetchpriority="high"', 'loading="lazy"')
    block = re.sub(r'^ +<h2 class="live-dir-heading">.*?</h2>\n', '', block, flags=re.M)
    tabs = re.findall(r'role="tab" id="(.*?)" aria-selected="\w+" aria-controls="(.*?)"', block)
    assert len(tabs) == 4
    for i, (tab, panel) in enumerate(tabs, 1):
        selected = str(i == default).lower()
        block = re.sub(f'id="{tab}" aria-selected="(true|false)"', f'id="{tab}" aria-selected="{selected}"', block)
        key = f'id="{panel}" aria-labelledby="{tab}"'
        block = re.sub(key + '( hidden)?>', key + ('>' if i == default else ' hidden>'), block)
    block = re.sub(r'\n\n +<div class="stage-nav grid">.*?</div>', '', block, flags=re.S)
    marker = f'<!-- chapters:{project} -->'
    start = html.index(marker) + len(marker)
    end = html.index('<!-- /chapters -->', start)
    html = html[:start] + '\n' + indent(block, '  ') + '\n      ' + html[end:]
home.write_text(html)
