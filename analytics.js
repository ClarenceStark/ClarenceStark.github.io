// Count only the deployed site. Local previews and embedded copies stay private.
(() => {
  if (location.origin !== 'https://clarencestark.github.io' || window !== window.top) return;

  const path = location.pathname.replace(/\/index\.html$/, '/');
  const post = '/blog/why-i-built-freehand/';
  const article = path === post ? document.querySelector('.prose') : null;
  const page = article ? 'freehand' : 'home';
  const gc = window.goatcounter = {
    endpoint: 'https://clarencestark.goatcounter.com/count',
    no_onload: true,
    path,
    referrer: document.referrer ? new URL(document.referrer).origin : '',
  };

  // Do not forward arbitrary query strings, platform IDs or referral paths.
  const query = new URLSearchParams(location.search);
  const tags = new URLSearchParams();
  for (const key of ['utm_source', 'utm_medium', 'utm_campaign']) {
    const value = query.get(key);
    if (value && /^[a-z0-9_-]{1,64}$/i.test(value)) tags.set(key, value);
  }

  function event(name) {
    gc.count({event: true, path: `${page}/${name}`, title: name});
  }

  function click(e) {
    if (e.button > 1) return;
    const link = e.target.closest('a[href]');
    if (!link || link.protocol !== 'https:') return;
    if (link.origin === location.origin) {
      if (article && link.pathname === '/') event('back-to-home');
      if (!article && link.pathname === post) event('open-article');
    } else if (link.hostname === 'arxiv.org') {
      event('paper');
    } else if (link.hostname === 'github.com') {
      event(/^\/microsoft\/freehand(?:\/|$)/i.test(link.pathname) ? 'freehand-repo' : 'github');
    } else if (link.hostname === 'scholar.google.com') {
      event('scholar');
    } else if (link.hostname === 'x.com' && link.pathname === '/zezizeng') {
      event('x-profile');
    } else if (link.hostname === 'www.linkedin.com' && link.pathname === '/in/zezizeng/') {
      event('linkedin-profile');
    }
  }

  function trackArticle() {
    const steps = [50, 90];
    function progress() {
      if (document.hidden) return;
      const rect = article.getBoundingClientRect();
      const percent = 100 * (innerHeight - rect.top) / rect.height;
      while (steps.length && percent >= steps[0]) event(`scroll-${steps.shift()}`);
      if (!steps.length) window.removeEventListener('scroll', progress);
    }
    window.addEventListener('scroll', progress, {passive: true});
    progress();

    // Count cumulative foreground time only, once per document.
    let remaining = 60000, since, timer;
    function visibility() {
      if (document.hidden) {
        clearTimeout(timer);
        remaining -= performance.now() - since;
      } else {
        progress();
        since = performance.now();
        timer = setTimeout(() => {
          document.removeEventListener('visibilitychange', visibility);
          event('visible-60s');
        }, remaining);
      }
    }
    document.addEventListener('visibilitychange', visibility);
    visibility();
  }

  function start() {
    if (document.hidden) return;
    document.removeEventListener('visibilitychange', start);
    if (gc.filter()) return;
    gc.count();
    document.addEventListener('click', click);
    document.addEventListener('auxclick', click);
    if (article) trackArticle();
  }

  const script = document.createElement('script');
  script.src = 'https://gc.zgo.at/count.js';
  script.referrerPolicy = 'no-referrer';
  script.onload = () => {
    const getData = gc.get_data;
    gc.get_data = vars => ({...getData(vars), q: tags.size ? `?${tags}` : ''});
    document.addEventListener('visibilitychange', start);
    start();
  };
  document.head.appendChild(script);
})();
