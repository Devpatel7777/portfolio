(function () {
  try {
    var p = new URLSearchParams(location.search).get('theme') || localStorage.getItem('dev-mode');
    if (p !== 'light') document.documentElement.dataset.mode = 'dark';
    else delete document.documentElement.dataset.mode;
    if (sessionStorage.getItem('dev-seen') || ['#works', '#projects', '#about', '#credentials', '#contact'].includes(location.hash)) {
      document.documentElement.dataset.seen = '1';
    }
  } catch (e) {}
})();
