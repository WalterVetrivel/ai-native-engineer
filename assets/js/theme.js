(function () {
  var root = document.documentElement;
  try {
    var savedTheme = localStorage.getItem("ane_theme");
    if (savedTheme === "dark" || savedTheme === "light") {
      root.setAttribute("data-theme", savedTheme);
    } else if (window.matchMedia && window.matchMedia("(prefers-color-scheme: dark)").matches) {
      root.setAttribute("data-theme", "dark");
    }
    if (localStorage.getItem("ane_sidebar") === "collapsed") {
      root.setAttribute("data-sidebar", "collapsed");
    }
    var savedMotion = localStorage.getItem("ane_reduce_motion");
    if (savedMotion === "true") {
      root.setAttribute("data-reduce-motion", "true");
    }
  } catch (e) {
    /* localStorage blocked; keep default light theme */
  }
})();
