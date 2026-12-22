// Runs inside the opaque-origin sandbox, where clicks and key events don't bubble to Space.
(() => {
  const send = (type, value) => parent.postMessage({ type, value }, '*');
  const base = document.querySelector('base');
  const position = base.dataset.position;

  addEventListener('pointerdown', () => send('focus'), true);
  addEventListener('keydown', event => {
    if (event.key === 'Escape' && !event.repeat) send('escape');
  });
  function follow(event) {
    const link = event.target.closest('a[href], area[href]');
    if (!link || event.button > 1) return;
    event.preventDefault();
    event.stopPropagation();
    send('link', new URL(link.getAttribute('href'), base.href).href);
  }
  addEventListener('click', follow, true);
  addEventListener('auxclick', follow, true);
  addEventListener('load', () => requestAnimationFrame(() => {
    if (position) {
      scrollTo({ top: Number(position), behavior: 'instant' });
    } else {
      const hash = new URL(base.href).hash.slice(1);
      if (hash) document.getElementById(decodeURIComponent(hash))?.scrollIntoView();
    }
  }));
  addEventListener('scroll', () => send('scroll', scrollY));
})();
