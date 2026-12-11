import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';

const read = (name) => readFileSync(name, 'utf8');
const home = read('index.html');
const projects = [
  { id: 'project-kuplo', legacy: 'creator-ops.html', chapters: 4 },
  { id: 'project-inventory', legacy: 'inventory.html', chapters: 4 },
  { id: 'project-talk', legacy: 'talkwtf.html', chapters: 4 },
];

for (const { id, legacy, chapters } of projects) {
  const start = home.indexOf(`id="${id}"`);
  const end = home.indexOf('</section>', home.indexOf('</section>', start) + 1);
  assert.ok(start >= 0, `${id} appears on the homepage`);
  const content = home.slice(start, end);
  assert.equal([...content.matchAll(/role="tab"/g)].length, chapters, `${id} has all its chapter controls on the homepage`);
  assert.equal([...content.matchAll(/role="tabpanel"/g)].length, chapters, `${id} includes all its chapter content`);
  assert.equal([...content.matchAll(/aria-selected="true"/g)].length, 1, `${id} has one default chapter`);
  assert.ok(content.includes('>产品速览</button>'), `${id} has a product overview tab`);
  assert.ok(content.includes('assets/case-studies/'), `${id} uses the new case images`);
  assert.ok(home.includes(`href="#${id}"`), `${id} is reachable from the project index`);
  assert.ok(!home.includes(`href="${legacy}"`), `Homepage browsing does not leave for ${legacy}`);
  assert.ok(read(legacy).includes(`url=index.html#${id}`), `Old ${legacy} links open the homepage project`);
}

const ids = [...home.matchAll(/\bid="([^"]+)"/g)].map((match) => match[1]);
assert.equal(new Set(ids).size, ids.length, 'The merged homepage has unique IDs');
for (const [, panel] of home.matchAll(/aria-controls="([^"]+)"/g)) {
  assert.ok(ids.includes(panel), `Missing controlled element ${panel}`);
}
for (const [, asset] of home.matchAll(/\b(?:src|data-zoom(?:-dark)?-src)="([^"?]+)(?:\?[^"]*)?"/g)) {
  assert.ok(existsSync(asset), `Missing homepage asset ${asset}`);
}
for (const [, sources] of home.matchAll(/srcset="([^"]+)"/g)) {
  for (const source of sources.split(',')) {
    const asset = source.trim().split(/[?\s]/)[0];
    assert.ok(existsSync(asset), `Missing responsive asset ${asset}`);
  }
}

assert.ok(home.includes('id="wechat-modal"') && home.includes('assets/wechat-qr.jpg'));
assert.ok(home.includes('assets/resume.pdf'));
assert.ok(home.includes('https://github.com/lonzhijun/TalkWTF'));
assert.ok(home.includes('href="site.css'));
assert.ok(home.includes('id="img-lightbox"'));
assert.ok(existsSync('.nojekyll'));
for (const serverFeature of ['max-age=86400', 'immutable', 'createBrotliCompress']) {
  assert.ok(read('server.js').includes(serverFeature));
}
console.log('PASS: All 12 chapters, project links, legacy redirects, unique IDs, and responsive resources.');
