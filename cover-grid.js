// Zero-height inline blocks mark the alphabetic baseline across typefaces.
const cover = document.querySelector('.intro');
const fields = ['line-1','line-2','line-3','sig','note > span','note p','p1','p2'];
function markBaseline(el) {
  const probe = document.createElement('i');
  probe.className = 'baseline-probe';
  probe.setAttribute('aria-hidden','true');
  el.prepend(probe);
  el.dataset.baseline = '';
  return {el,probe};
}
const lines = fields.map(field => markBaseline(cover.querySelector('.intro-' + field)));
const preview = new URLSearchParams(location.search).get('grid') === '1';
cover.classList.toggle('show-grid',preview);

function snapCover() {
  const style = getComputedStyle(cover);
  const beat = parseFloat(style.getPropertyValue('--beat'));
  const leading = parseFloat(style.getPropertyValue('--leading'));
  const phone = matchMedia('(max-width:720px)').matches;
  const sideBySide = !phone && matchMedia('(min-aspect-ratio:1/1)').matches;
  const origin = cover.getBoundingClientRect().top;
  // Exclude the heading's entrance animation and the previous adjustment.
  const title = cover.querySelector('.intro-title');
  const transform = getComputedStyle(title).transform;
  const reveal = transform === 'none' ? 0 : new DOMMatrix(transform).m42;
  const measured = lines.map(({el,probe}) => {
    const previous = parseFloat(el.style.getPropertyValue('--adjust')) || 0;
    return probe.getBoundingClientRect().top - origin - previous - (title.contains(el) ? reveal : 0);
  });
  const target = measured.map(y => Math.round(y / beat) * beat);
  if (sideBySide) target[3] = target[2];
  // The final line of the note meets the title on wide screens. On phones
  // its first line shares the signature baseline instead.
  if (phone) target[4] = target[3];
  else if (target[1]-target[0] >= 72) target[4] = target[0] - 56;
  target[5] = target[4] + 32;
  if (!phone) target[7] = target[6] + 2 * leading;
  alignLines(cover, lines, measured, target, [target[5]+24]);
}

function alignLines(section, items, measured, target, extra = []) {
  items.forEach(({el},i) => el.style.setProperty('--adjust',(target[i]-measured[i])+'px'));
  if (!preview) return;
  section.querySelectorAll('.baseline-guide').forEach(line=>line.remove());
  for (const y of new Set([...target,...extra])) {
    const rule = document.createElement('div');
    rule.className = 'baseline-guide';
    rule.style.top = y+'px';
    rule.setAttribute('aria-hidden','true');
    section.append(rule);
  }
}

const spreads = Array.from(document.querySelectorAll('.proj, .about, .closing'), section => {
  section.classList.toggle('show-grid',preview);
  const items = Array.from(section.querySelectorAll(
    '.proj-num, .proj-role, h3, .proj-sub, .proj-proof, .proj-actions a, ' +
    '.verse, .about-kicker, .about-focus > span, .about p, .method-num, .method-proof, ' +
    '.experience-kicker, .experience article > span, .contact-kicker, .contact-lede, ' +
    '.channel > .mono, .channel-main, .channel-btn, .channel-note, .footer li, .footer p, .back-top-btn'
  ), markBaseline);
  return {section,items};
});

function snapAll() {
  snapCover();
  for (const {section,items} of spreads) {
    const origin = section.getBoundingClientRect().top;
    const beat = parseFloat(getComputedStyle(section).getPropertyValue('--beat'));
    const measured = items.map(({el,probe}) => {
      const previous = parseFloat(el.style.getPropertyValue('--adjust')) || 0;
      return probe.getBoundingClientRect().top - origin - previous;
    });
    // CSS already aligns each headline row by its first baseline.
    const target = measured.map(y => Math.round(y / beat) * beat);
    alignLines(section, items, measured, target);
  }
}
function scheduleSnap() {
  requestAnimationFrame(snapAll);
}
document.fonts.ready.then(scheduleSnap);
document.fonts.addEventListener('loadingdone',scheduleSnap);
window.addEventListener('load',scheduleSnap);
const observer = new ResizeObserver(snapAll);
observer.observe(cover);
spreads.forEach(({section}) => observer.observe(section));
lines.forEach(({el}) => observer.observe(el));
window.addEventListener('resize',snapAll);
