// Applies the theme before first paint to avoid a flash of the wrong colours.
(function () {
  var saved = null;
  try {
    saved = localStorage.getItem('theme');
  } catch (error) {
    saved = null;
  }
  var dark = saved ? saved === 'dark' : window.matchMedia('(prefers-color-scheme: dark)').matches;
  document.documentElement.classList.toggle('dark', dark);
})();
