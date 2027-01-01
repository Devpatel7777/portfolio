(function () {
  var p = '';
  try { p = new URLSearchParams(location.search).get('theme') || ''; } catch (e) {}
  if (!p) {
    try { p = localStorage.getItem('dev-mode') || ''; } catch (e) {}
  }
  if (p !== 'light') document.documentElement.dataset.mode = 'dark';
  else delete document.documentElement.dataset.mode;
  try {
    if (sessionStorage.getItem('dev-seen') || ['#works', '#projects', '#about', '#credentials', '#contact', '#power-bi', '#sql-analytics', '#machine-learning', '#genai-agents'].includes(location.hash)) {
      document.documentElement.dataset.seen = '1';
    }
  } catch (e) {}
})();
