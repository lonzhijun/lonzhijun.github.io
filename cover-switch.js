const root = document.documentElement;
const picker = document.querySelector('.cover-picker');
const reduce = matchMedia('(prefers-reduced-motion: reduce)');

function updatePicker() {
  for (const button of picker.querySelectorAll('button')) {
    button.setAttribute('aria-pressed', button.dataset.choice === root.dataset.cover);
  }
}

updatePicker();
picker.hidden = false;
picker.addEventListener('click', event => {
  const choice = event.target.closest('button')?.dataset.choice;
  if (!choice || choice === root.dataset.cover) return;
  const change = () => {
    root.dataset.cover = choice;
    updatePicker();
    try { localStorage.setItem('portfolio-cover', choice); } catch {}
    const url = new URL(location.href);
    url.searchParams.set('cover', choice);
    history.replaceState(history.state, '', url);
  };
  if (reduce.matches || !document.startViewTransition) {
    change();
    return;
  }
  document.startViewTransition(change);
});
