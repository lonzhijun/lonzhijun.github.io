// Resolve before paint; without a saved choice, continue following the system.
(() => {
  const key = "portfolio-theme";
  const root = document.documentElement;
  const system = window.matchMedia("(prefers-color-scheme: dark)");
  let preference = null;
  try { preference = localStorage.getItem(key); } catch {}
  if (preference !== "light" && preference !== "dark") preference = null;

  function apply() {
    const dark = preference ? preference === "dark" : system.matches;
    root.dataset.theme = dark ? "dark" : "light";
    const toggle = document.querySelector("[data-theme-toggle]");
    toggle?.setAttribute("aria-checked", String(dark));
    const source = document.querySelector(".folio-intro picture source");
    if (source) source.media = dark ? "all" : "not all";
    const color = document.querySelector('meta[name="theme-color"]');
    color?.setAttribute("content", dark ? "#171717" : "#ffffff");
    window.dispatchEvent(new Event("portfolio-theme-change"));
  }

  apply();
  document.addEventListener("DOMContentLoaded", () => {
    apply();
    document.querySelector("[data-theme-toggle]")?.addEventListener("click", () => {
      preference = root.dataset.theme === "dark" ? "light" : "dark";
      try { localStorage.setItem(key, preference); } catch {}
      apply();
    });
  });
  system.addEventListener("change", () => { if (!preference) apply(); });
  window.addEventListener("storage", (event) => {
    if (event.key !== key && event.key !== null) return;
    preference = event.newValue === "dark" || event.newValue === "light" ? event.newValue : null;
    apply();
  });
})();
