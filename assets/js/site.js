/* Visitare Acquaviva Picena: menu, search, filters, dates. No cookies of our own, no tracking, nothing is sent anywhere. */
(() => {
  const d = document, $ = (s, r = d) => r.querySelector(s), $$ = (s, r = d) => [...r.querySelectorAll(s)];
  const html = d.documentElement, L = html.lang, U = window.UI || {}, root = html.dataset.root, lroot = html.dataset.lroot;
  const fold = s => s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[’']/g, ' ');
  const today = new Date(); let now = new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Rome', year: 'numeric', month: '2-digit', day: '2-digit' }).format(today);      /* the day in Rome, wherever the visitor is */

  const fd = location.hostname === 'localhost' && new URLSearchParams(location.search).get('d'); if (fd) now = fd.slice(0, 10);      /* ?d= sets the day, only on this computer, for the tests */

  /* the full menu: one dialog, all pages in two groups */
  const M = $('#menu'), shut = x => { if (x.open) x.close(); };
  $$('[data-menu]').forEach(b => b.addEventListener('click', () => { M.showModal(); M.scrollTop = 0; }));
  $$('dialog').forEach(x => { $$('[data-close]', x).forEach(b => b.addEventListener('click', () => shut(x))); x.addEventListener('click', e => { if (e.target === x || e.target.closest('a')) shut(x); }); });

  /* search over the whole site */
  const dlg = $('#search'), inp = $('#q'), res = $('.res', dlg), cnt = $('.count', dlg); let data = null;
  const load = () => new Promise(r => { if (window.SEARCH) return r(window.SEARCH); const s = d.createElement('script'); s.src = `${root}assets/data/search-${L}.js?v=${html.dataset.v}`; s.onload = () => r(window.SEARCH); s.onerror = () => r([]); d.head.append(s); });
  const esc = s => s.replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const find = q => { const w = fold(q).split(/\s+/).filter(Boolean); if (!w.length) return []; return data.map(p => { let s = 0; for (const x of w) { const t = p.ft.indexOf(x), b = p.fx.indexOf(x); const g = p.fg.indexOf(x); if (t < 0 && b < 0 && g < 0) return null; if (g >= 0 && (g === 0 || p.fg[g - 1] === ' ')) s += 8; if (t >= 0) s += (t === 0 || p.ft[t - 1] === ' ') ? 12 : 5; if (b >= 0) s += (b === 0 || p.fx[b - 1] === ' ') ? 3 : 1; } return [s + (p.w || 0), p]; }).filter(Boolean).sort((a, b) => b[0] - a[0]).map(x => x[1]); };
  const mark = (t, q) => { const w = fold(q).split(/\s+/).filter(x => x.length > 1); let out = esc(t); if (fold(t).length !== t.length) return out; const f = fold(t); let i = -1, k = ''; for (const x of w) { i = f.indexOf(x); if (i >= 0) { k = x; break; } } return i < 0 ? out : esc(t.slice(0, i)) + '<mark>' + esc(t.slice(i, i + k.length)) + '</mark>' + esc(t.slice(i + k.length)); };
  const show = () => { const q = inp.value.trim(); if (q.length < 2) { res.innerHTML = ''; cnt.textContent = U.typeMore; return; } const r = find(q); cnt.textContent = r.length ? (r.length === 1 ? U.oneResult : U.results.replace('%', r.length)) : U.noResult; res.innerHTML = r.slice(0, 30).map(p => { let i = Math.max(0, fold(p.x).indexOf(fold(q).split(/\s+/)[0]) - 50); if (i) i = p.x.indexOf(' ', i) + 1; const s = (i ? '… ' : '') + p.x.slice(i, i + 150) + (p.x.length > i + 150 ? ' …' : ''); return `<li><a href="${lroot}${p.u}"><b>${mark(p.t, q)}</b><small>${esc(p.k)}</small><span>${mark(s, q)}</span></a></li>`; }).join(''); };
  const ready = async () => { if (!data) data = (await load()).map(p => ({ ...p, ft: fold(p.t), fx: fold(p.x), fg: fold(p.g || '') })); return data; };
  const openS = async q => { shut(M); dlg.showModal(); if (typeof q === 'string') inp.value = q; inp.focus(); inp.select(); await ready(); if (inp.value) show(); };
  $$('[data-search]').forEach(b => b.addEventListener('click', () => openS()));
  inp.addEventListener('input', () => data && show());
  inp.addEventListener('keydown', e => { if (e.key === 'ArrowDown') { const a = $('a', res); if (a) { e.preventDefault(); a.focus(); } } else if (e.key === 'Enter') { const a = $('a', res); if (a) location.href = a.href; } });
  res.addEventListener('keydown', e => { const a = $$('a', res), i = a.indexOf(d.activeElement); if (e.key === 'ArrowDown' && a[i + 1]) { e.preventDefault(); a[i + 1].focus(); } if (e.key === 'ArrowUp') { e.preventDefault(); (a[i - 1] || inp).focus(); } });
  d.addEventListener('keydown', e => { if (e.key === '/' && !/INPUT|TEXTAREA|SELECT/.test(d.activeElement.tagName) && !$('dialog[open]')) { e.preventDefault(); openS(); } });

  /* dates: what is over, which fortress timetable applies today */
  $$('[data-end]').forEach(e => { if (e.dataset.end < now) { e.dataset.over = '1'; const t = $('[data-state]', e); if (t) { t.textContent = U.over; t.className = 'tag old'; } if (e.hasAttribute('data-hide')) e.hidden = true; if (e.hasAttribute('data-over')) e.hidden = false; } });
  const md = now.slice(5), inR = (a, b) => a <= b ? md >= a && md <= b : md >= a || md <= b;
  $$('tr[data-a]').forEach(r => { if (inR(r.dataset.a, r.dataset.b)) r.classList.add('now'); });
  /* the straw line draws itself once */
  const dr = $$('.draw'); if ('IntersectionObserver' in window) { const o = new IntersectionObserver(x => x.forEach(e => { if (e.isIntersecting) { e.target.classList.add('in'); o.unobserve(e.target); } }), { threshold: .35 }); dr.forEach(e => o.observe(e)); } else dr.forEach(e => e.classList.add('in'));

  /* lists with filters: events, news, services */
  $$('[data-filter]').forEach(box => {
    const items = $$('[data-item]', box), txt = $('input[type=search]', box), count = $('[data-count]', box), none = $('[data-none]', box), st = {};
    items.forEach(i => i._t = fold(i.textContent + ' ' + (i.dataset.words || '')));
    const run = () => {
      const q = txt ? fold(txt.value).split(/\s+/).filter(Boolean) : []; let n = 0;
      items.forEach(i => { const ok = Object.entries(st).every(([k, v]) => !v || (' ' + (i.dataset[k] || '') + ' ').includes(' ' + v + ' ')) && q.every(w => i._t.includes(w)); i.hidden = !ok; n += ok; });
      $$('[data-group]', box).forEach(g => g.hidden = !$$('[data-item]', g).some(i => !i.hidden));
      count.textContent = n === 1 ? U.oneItem : U.items.replace('%', n); if (none) none.hidden = n > 0;
      const h = new URLSearchParams(Object.entries(st).filter(x => x[1])); if (txt && txt.value) h.set('q', txt.value); history.replaceState(null, '', h.toString() ? '#' + h : location.pathname + location.search);
    };
    const set = (k, v) => { st[k] = v; $$(`[data-set="${k}"]`, box).forEach(b => b.setAttribute('aria-pressed', String((b.dataset.val || '') === (v || '')))); };
    $$('[data-set]', box).forEach(b => b.addEventListener('click', () => { const on = b.getAttribute('aria-pressed') === 'true' && b.dataset.val; set(b.dataset.set, on ? '' : b.dataset.val); run(); }));
    $$('[data-reset]', box).forEach(b => b.addEventListener('click', () => { Object.keys(st).forEach(k => set(k, '')); if (txt) txt.value = ''; run(); (txt || $('[data-set]', box)).focus(); }));
    if (txt) txt.addEventListener('input', run);
    const fromHash = () => { let any = 0; new URLSearchParams(location.hash.slice(1)).forEach((v, k) => { if (k === 'q' && txt) { txt.value = v; any = 1; } else if ($(`[data-set="${k}"][data-val="${CSS.escape(v)}"]`, box)) { set(k, v); any = 1; } }); if (any) run(); return any; };
    if (!fromHash()) count.textContent = U.items.replace('%', items.length); addEventListener('hashchange', () => { Object.keys(st).forEach(k => set(k, '')); if (txt) txt.value = ''; if (fromHash()) box.scrollIntoView(); });
  });

  /* films: the official YouTube player, loaded only after a tap */
  $$('[data-film]').forEach(b => b.addEventListener('click', () => { const x = d.createElement('div'), f = d.createElement('iframe'); x.className = 'fr'; f.title = b.getAttribute('aria-label'); f.allow = 'autoplay; encrypted-media; picture-in-picture; fullscreen'; f.allowFullscreen = true; f.referrerPolicy = 'strict-origin-when-cross-origin'; f.src = `https://www.youtube-nocookie.com/embed/${b.dataset.film}?autoplay=1&rel=0&hl=${L}`; x.append(f); b.replaceWith(x); f.focus(); }));

  /* print one sheet only: the map, or the waste calendar */
  $$('[data-print]').forEach(b => b.addEventListener('click', () => { const s = $('#sheet-' + b.dataset.print); if (!s) return; d.body.classList.add('pr'); s.classList.add('go'); window.__printed = b.dataset.print; print(); }));
  addEventListener('afterprint', () => { d.body.classList.remove('pr'); $$('.sheet.go').forEach(s => s.classList.remove('go')); });

  /* language links keep the place on the page (filters, step) */
  $$('.lang a').forEach(a => a.addEventListener('click', () => { if (location.hash) a.hash = location.hash; }));
})();
