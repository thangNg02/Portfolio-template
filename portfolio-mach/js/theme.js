(() => {
  const storageKey = "mach-portfolio-theme";
  const root = document.documentElement;
  const themeColor = document.querySelector('meta[name="theme-color"]');
  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
  let toggle;
  let selectedTheme;

  function syncToggle() {
    if (!toggle) return;

    const dark = root.dataset.theme === "dark";
    toggle.setAttribute("aria-pressed", String(dark));
    toggle.title = dark ? "Chuyển sang giao diện sáng" : "Chuyển sang giao diện tối";
  }

  function applyTheme(theme) {
    const dark = theme === "dark";
    selectedTheme = dark ? "dark" : "light";
    root.dataset.theme = selectedTheme;
    themeColor?.setAttribute("content", dark ? "#151515" : "#f9f7f1");
    syncToggle();
  }

  let savedTheme;
  try {
    savedTheme = localStorage.getItem(storageKey);
  } catch {
    // The toggle remains usable this session when browser storage is unavailable.
  }
  applyTheme(savedTheme);

  function bindToggle() {
    toggle = document.querySelector("[data-theme-toggle]");
    if (!toggle) return;
    syncToggle();

    toggle.addEventListener("click", () => {
      selectedTheme = selectedTheme === "dark" ? "light" : "dark";
      if (!reducedMotion.matches && typeof document.startViewTransition === "function") {
        const transition = document.startViewTransition(() => applyTheme(selectedTheme));
        // A quick second toggle can replace the current transition.
        transition.ready.catch(() => {});
      } else {
        applyTheme(selectedTheme);
      }
      try {
        localStorage.setItem(storageKey, selectedTheme);
      } catch {
        // The selected appearance still applies when it cannot be saved.
      }
    });
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", bindToggle, { once: true });
  else bindToggle();

  window.addEventListener("storage", (event) => {
    if (event.key === storageKey || event.key === null) applyTheme(event.newValue);
  });
})();
