if ('serviceWorker' in navigator) {
  navigator.serviceWorker.register('/sw.js').catch(() => {});
  // The first visit loads its fonts before the worker is in charge, so save the ones this page used.
  Promise.all([navigator.serviceWorker.ready, document.fonts.ready])
    .then(() => caches.open('furrow-media'))
    .then((c) => c.addAll(performance.getEntriesByType('resource').map((r) => r.name).filter((u) => u.endsWith('.woff2'))))
    .catch(() => {});
}
