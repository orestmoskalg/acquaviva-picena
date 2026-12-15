/* On a phone the site works like an app: a short first screen, one topic per screen, a back button, an icon for the home screen.
   Runs before the other scripts, so whatever it takes away never loads. */
(() => {
  const d = document, $ = (s, e = d) => e.querySelector(s), $$ = (s, e = d) => [...e.querySelectorAll(s)], A = window.APP || {}, ph = matchMedia('(max-width:760px)').matches, main = $('#main'), root = d.documentElement.dataset.root;
  $$('[data-back]').forEach(a => a.addEventListener('click', e => { try { const r = new URL(d.referrer); if (r.origin === location.origin && r.pathname !== location.pathname && history.length > 1) { e.preventDefault(); history.back(); } } catch (x) { /* opened directly: follow the link */ } }));
  if (ph) {
    $$('[data-wide]').forEach(x => x.remove());      /* long parts of the home page: each has a screen of its own */
    const kids = [...main.children].filter(x => x.tagName !== 'SCRIPT' && !x.classList.contains('sheet')), head = kids.shift(); (window.SEG || []).forEach((t, i) => { if (t && kids[i]) kids[i].dataset.seg = t; });
    const S = $$('[data-seg]', main), N = [...new Set(S.map(x => x.dataset.seg))];
    if (N.length > 1) {
      const bar = d.createElement('div'); bar.className = 'sgb'; bar.setAttribute('role', 'tablist'); bar.innerHTML = N.map(n => `<button type="button" role="tab">${n}</button>`).join(''); head.after(bar); const B = $$('button', bar);
      const go = (n, top) => { S.forEach(x => x.classList.toggle('seg-off', x.dataset.seg !== n)); B.forEach((b, i) => { b.setAttribute('aria-selected', String(N[i] === n)); if (N[i] === n) bar.scrollLeft = b.offsetLeft - 60; }); dispatchEvent(new Event('resize')); if (top) scrollTo(0, Math.max(0, bar.offsetTop - 62)); };
      B.forEach((b, i) => b.addEventListener('click', () => go(N[i], 1))); go(N[0]);
      const to = el => { const s = el && el.closest('[data-seg]'); if (s) go(s.dataset.seg); }, hash = () => { const id = location.hash.slice(1), el = id && !id.includes('=') && d.getElementById(decodeURIComponent(id)); if (/(^|&)[pc]=/.test(id)) go(N[0]); else if (el) { to(el); setTimeout(() => el.scrollIntoView(), 60); } };
      hash(); addEventListener('hashchange', hash); addEventListener('segto', e => to(e.detail));
    }
    /* long lists: groups behind their titles, the rest behind one button; a search or a filter shows everything that matches */
    const free = box => { const t = $('input[type=search]', box); return (t && t.value.trim()) || $$('[data-set][aria-pressed=true]', box).some(b => b.dataset.val); };
    $$('[data-filter]').forEach(box => {
      const G = $$('[data-group]', box); if (G.length > 3) G.forEach(g => { const h = $('h2', g), n = $$('[data-item]', g).length; g.classList.add('cl'); h.innerHTML = `<button type="button" aria-expanded="false"><span>${h.innerHTML}</span><small>${n}</small></button>`; $('button', h).addEventListener('click', e => { const o = g.classList.toggle('op'); e.currentTarget.setAttribute('aria-expanded', String(o)); }); });
      const upd = () => setTimeout(() => box.classList.toggle('flt', !!free(box))); box.addEventListener('input', upd); box.addEventListener('click', upd); addEventListener('hashchange', upd); setTimeout(upd, 400);
    });
    [['#attivita .biz', 12], ['[data-filter] .nl', 6], ['.mx-list>ul', 12], ['.stay', 10], ['.films', 4]].forEach(([s, n]) => $$(s).forEach(u => { const L = [...u.children]; if (L.length < n + 4) return; L.slice(n).forEach(x => x.classList.add('xm')); u.classList.add('cut'); const b = d.createElement('button'); b.type = 'button'; b.className = 'btn all'; b.textContent = `${A.all} (${L.length})`; b.addEventListener('click', () => { u.classList.remove('cut'); b.remove(); }); u.after(b); }));
  }
  /* icon on the home screen: Android asks by itself, on an iPhone it is two taps */
  const I = $('.inst'); let ask = null;
  if (I && !matchMedia('(display-mode:standalone)').matches && !navigator.standalone) {
    addEventListener('beforeinstallprompt', e => { e.preventDefault(); ask = e; I.hidden = false; $('button', I).hidden = false; $('.ios', I).hidden = true; });
    if (/iPhone|iPad|iPod/.test(navigator.userAgent)) { I.hidden = false; $('button', I).hidden = true; $('.ios', I).hidden = false; }
    $('button', I).addEventListener('click', async () => { if (!ask) return; ask.prompt(); await ask.userChoice; I.hidden = true; }); addEventListener('appinstalled', () => I.hidden = true);
  }
  if ('serviceWorker' in navigator && (location.protocol === 'https:' || location.hostname === 'localhost') && !/[?&](nofilm|nosw)/.test(location.search)) addEventListener('load', () => navigator.serviceWorker.register(root + 'sw.js').catch(() => 0));
})();
