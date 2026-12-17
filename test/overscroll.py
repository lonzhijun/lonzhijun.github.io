"""Run with python3 test/overscroll.py [local site URL]. Requires Playwright and Pillow."""
from io import BytesIO
import sys

from PIL import Image
from playwright.sync_api import sync_playwright

url = sys.argv[1] if len(sys.argv) > 1 else 'http://127.0.0.1:8272'
white, black = (255, 255, 255), (17, 17, 19)


def check(page, name):
    page.goto(f'{url}/{name}.html', wait_until='domcontentloaded')
    page.evaluate('document.fonts.ready')
    page.evaluate("""() => {
      window.pull = dy => document.body.dispatchEvent(new WheelEvent('wheel', {
        deltaY:dy, bubbles:true, cancelable:true
      }));
      window.touch = (type,y) => {
        const e = new Event(type,{bubbles:true,cancelable:true});
        e.touches = y == null ? [] : [{clientY:y,clientX:100}];
        document.body.dispatchEvent(e);
      };
      window.offset = () => document.querySelector('.case-hero,main').getBoundingClientRect().top + scrollY;
    }""")
    page.evaluate("touch('touchstart',100); touch('touchmove',280)")
    page.wait_for_timeout(65)
    assert 0 < page.evaluate('offset()') < 72
    image = Image.open(BytesIO(page.screenshot()))
    assert image.getpixel((5, 710))[:3] == white, f'{name}: paper changed during pull'
    assert image.getpixel((5, 3))[:3] == (white if name == 'index' else black)
    held = page.evaluate('offset()')
    page.evaluate("touch('touchmove',279)")
    assert abs(page.evaluate('offset()') - held) < 1, 'small finger movement reset the entire pull'
    page.evaluate("touch('touchend')")
    page.wait_for_timeout(230)
    assert abs(page.evaluate('offset()')) < .1, 'slow touch release'
    # Inertia often ends with identical rounded deltas. They must not
    # trigger a second pull after the initial gesture has fully settled.
    tail = page.evaluate('''async () => {
      const offsets = [];
      for (const dy of [80,60,40,20,10,6,4,4,3,3,2,2,2,1,1,1]) {
        pull(-dy);
        offsets.push(offset());
        await new Promise(r => setTimeout(r, 20));
      }
      return offsets.slice(-4);
    }''')
    assert max(map(abs, tail)) < .1, ('inertia restarted pull', tail)
    for edge, dy in [('top', -140), ('bottom', 140)]:
        if edge == 'bottom':
            page.evaluate("scrollTo({top:document.body.scrollHeight,behavior:'instant'})")
            page.wait_for_timeout(100)
        # Real trackpad tails can rise for a sample even while slowing down.
        # One continuous gesture should have a single peak, including the
        # animation frames between wheel events.
        samples = page.evaluate('''async sign => {
          const values = [];
          for (const delta of [12,24,36,32,38,29,23,24,17,12,9,6,7,4,2,3,1,0,0,0]) {
            if (delta) pull(sign * delta);
            await new Promise(requestAnimationFrame);
            values.push(Math.round(-sign * offset() * 10) / 10);
          }
          return values;
        }''', 1 if dy > 0 else -1)
        peak = samples.index(max(samples))
        assert max(samples) > 0 and min(samples) >= 0
        assert samples[:peak] == sorted(samples[:peak]), (name, edge, samples)
        assert samples[peak:] == sorted(samples[peak:], reverse=True), (name, edge, samples)
        page.wait_for_timeout(230)
        page.evaluate('dy=>pull(dy)', dy)
        page.wait_for_timeout(45)
        assert page.evaluate('offset()') * dy < 0, (name, edge)
        page.evaluate('dy=>pull(-dy)', dy)
        assert abs(page.evaluate('offset()')) < .1, 'reverse scroll trapped'
        page.evaluate('dy=>pull(dy)', dy)
        page.wait_for_timeout(230)
        assert abs(page.evaluate('offset()')) < .1, 'slow wheel release'
    page.emulate_media(reduced_motion='reduce')
    page.evaluate('pull(140)')
    page.wait_for_timeout(45)
    assert abs(page.evaluate('offset()')) < .1
    page.emulate_media(reduced_motion='no-preference')
    print(name, 'OK')


with sync_playwright() as pw:
    browser = pw.chromium.launch()
    page = browser.new_page(viewport={'width': 1280, 'height': 800}, color_scheme='light')
    page.route('https://**', lambda route: route.abort())
    for name in ('creator-ops', 'inventory', 'talkwtf', 'index'):
        check(page, name)
    browser.close()
