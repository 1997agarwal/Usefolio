// Runs before the page is drawn, so a dark page never flashes white. Used by the app and the website.
// Follows the device until the person picks a theme with the sun or moon button (src/lib/theme.ts).
(function () {
  var saved = null;
  try {
    saved = JSON.parse(localStorage.getItem("usefolio.theme"));
  } catch (e) {
    // Storage is blocked or damaged, so follow the device.
  }
  var device = window.matchMedia("(prefers-color-scheme: dark)");
  function apply() {
    var theme = saved === "dark" || saved === "light" ? saved : device.matches ? "dark" : "light";
    document.documentElement.dataset.theme = theme;
  }
  apply();
  device.addEventListener("change", apply);
  window.addEventListener("usefolio-theme", function (e) {
    saved = e.detail;
    apply();
  });
})();
