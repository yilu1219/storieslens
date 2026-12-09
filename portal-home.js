(() => {
  document.querySelectorAll('[data-audience]').forEach((link) => {
    link.addEventListener('click', () => {
      window.StoriesLensAnalytics?.track('homepage_audience_selected', {
        audience: link.dataset.audience
      });
    });
  });
})();
