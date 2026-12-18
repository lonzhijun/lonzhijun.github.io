const printPlate = document.getElementById('overprint');
const setOpen = open => printPlate.setAttribute('aria-pressed', String(open));
printPlate.addEventListener('pointerenter', e => {
  if (e.pointerType === 'mouse') setOpen(true);
});
printPlate.addEventListener('pointerleave', e => {
  if (e.pointerType === 'mouse') setOpen(false);
});
printPlate.addEventListener('click', e => {
  if (e.pointerType !== 'mouse') setOpen(printPlate.getAttribute('aria-pressed') !== 'true');
});
printPlate.addEventListener('blur', () => { if (!printPlate.matches(':hover')) setOpen(false); });
printPlate.addEventListener('keydown', e => {
  if (e.key === 'Escape') setOpen(false);
});
