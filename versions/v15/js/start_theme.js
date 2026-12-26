/* start_theme.js -- runs before the page is drawn, so that it does not flash in the wrong colors */
try {
  document.documentElement.dataset.theme = localStorage.getItem("nanowire_theme") || "dark";
} catch (error) {
  document.documentElement.dataset.theme = "dark";
}
