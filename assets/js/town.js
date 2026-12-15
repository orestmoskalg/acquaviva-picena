/* Town hall and waste: what is true now. Dates come from logic.js, words from the page. The clock is always the one of Rome. */
(() => {
  const X = window.LOGIC; if (!X) return;
  const d = document, $ = (s, r = d) => r.querySelector(s), $$ = (s, r = d) => [...r.querySelectorAll(s)], L = d.documentElement.lang, H = window.HALL, W = window.WASTE;
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  /* ?d=2027-03-31T16:00 sets the clock, only on this computer, for the tests */
  const f = location.hostname === 'localhost' && new URLSearchParams(location.search).get('d'), now = () => f ? { d: f.slice(0, 10), m: f.length > 10 ? X.min(f.slice(11, 16)) : 720 } : X.rome();
  const every = g => { g(); setInterval(g, 20000); d.addEventListener('visibilitychange', g); };
  const cap = s => s[0].toUpperCase() + s.slice(1);
  window.__now = now;

  if (H) {
    const t = H.t, nm = Object.fromEntries(H.off.map(o => [o.id, o.n])), list = a => a.map(i => nm[i]).join(', '), day = (s, k) => k === 0 ? t.today : k === 1 ? t.tom : t.on + H.wd[X.wd(s)];
    const say = n => {
      const h = X.hall(H.off, n); if (!h) return [0, '', ''];
      if (h.open) return [1, h.most ? t.all : t.some.replace('#', list(h.who)), t.till.replace('%', h.until) + (h.most && h.away.length ? ' ' + t.off.replace('#', list(h.away)) : '')];
      return [0, (h.holiday ? t.hol + ' ' : '') + t.closed.replace('@', day(h.d, h.k)).replace('%', h.t), h.most ? t.appt : t.only.replace('#', list(h.who))];
    };
    every(() => { const [on, a, b] = say(now()); if (a) $$('[data-hall]').forEach(x => { if (x._s === a + b) return; x._s = a + b; const A = $('[data-a]', x); A.textContent = a; A.classList.add('st'); A.classList.toggle('on', !!on); $('[data-b]', x).textContent = b; }); });
    /* one office at a time */
    $$('[data-offices]').forEach(P => {
      const info = $$('[data-office]', P), chart = $$('[data-ofw]', P), sel = $('select', P), ids = info.map(x => x.dataset.office);
      const show = (id, push) => { if (!ids.includes(id)) return false; info.forEach(x => { x.hidden = x.dataset.office !== id; }); chart.forEach(x => { x.hidden = x.dataset.ofw !== id; }); sel.value = id; if (push) history.replaceState(null, '', '#' + id); return true; };
      const hash = () => { if (show(location.hash.slice(1))) (P.closest('section') || P).scrollIntoView(); };
      sel.addEventListener('change', () => show(sel.value, 1)); show(ids[0]); if (location.hash) hash(); addEventListener('hashchange', hash);
      every(() => {
        const n = now(), w = X.wd(n.d), hol = X.holiday(n.d);
        $$('.wk .d', P).forEach(r => {
          const on = +r.dataset.d === w, b = $('b', r), tr = $('.tr', r), i = $('i', b), line = $('.now', tr), p = (n.m / 60 - 9) / 10 * 100; r.classList.toggle('t', on);
          if (on && !i) b.insertAdjacentHTML('afterbegin', `<i>${esc(cap(t.today))}${hol ? ', ' + esc(t.fest) : ''}</i>`); else if (!on && i) i.remove();
          if (on && p > 0 && p < 100) { if (!line) tr.insertAdjacentHTML('beforeend', '<span class="now"></span>'); $('.now', tr).style.left = p + '%'; } else if (line) line.remove();
        });
        info.forEach(x => {
          const o = H.all.find(o => o.id === x.dataset.office); if (!o) return; const op = X.openNow(o.w, n), nx = X.nextOpen(o.w, n), a = $('[data-ofst]', x), b = $('[data-ofnx]', x);
          a.classList.toggle('on', !!op); a.textContent = op ? t.open1 : t.shut1; b.textContent = [op ? t.till.replace('%', op[1]) : nx ? t.re.replace('@', day(nx.d, nx.k)).replace('%', nx.t) : '', o.lib ? '' : t.appt].filter(Boolean).join(' ');
        });
      });
    });
    /* copy the address */
    $$('[data-copy]').forEach(b => b.addEventListener('click', async () => {
      const s = $('span', b), o = s.dataset.o || (s.dataset.o = s.textContent); let ok = false;
      try { await navigator.clipboard.writeText(b.dataset.copy); ok = true; } catch { const a = d.createElement('textarea'); a.value = b.dataset.copy; a.style.cssText = 'position:fixed;opacity:0'; b.after(a); a.select(); try { ok = d.execCommand('copy'); } catch {} a.remove(); }
      b.setAttribute('aria-live', 'polite'); s.textContent = ok ? t.copied : t.nocopy; clearTimeout(b._t); b._t = setTimeout(() => { s.textContent = o; }, 2600);
    }));
  }

  if (W) {
    const days = X.wasteDays(W), all = Object.keys(days).sort(), t = W.t, link = `<a href="${W.page}">${esc(t.link)}</a>`;
    const name = s => W.wd[X.wd(s)] + (L === 'de' ? ', ' + +s.slice(8) + '. ' : ' ' + +s.slice(8) + (L === 'it' && s.slice(8) === '01' ? '° ' : ' ')) + W.mo[+s.slice(5, 7) - 1];
    const svg = p => `<svg class="i" viewBox="0 0 24 24" aria-hidden="true"><path d="${p}"/></svg>`, bin = k => `<i class="k-${k}" aria-hidden="true">${svg(W.k[k].i)}</i>`;
    const nextLine = x => x ? esc(t.next.replace('@', name(x.d)).replace('#', W.k[x.k].n)) : esc(t.last) + '<br>' + link;
    const line = s => { const k = days[s], nx = X.wasteNext(days, s); return !k ? [t.none, t.nowhy, nextLine(nx), ''] : k === 'no' ? [t.no, t.nowhy, nextLine(nx), 'no'] : [W.k[k].n, cap(W.k[k].b) + ', ' + t.when + '.', nextLine(nx), k]; };
    const box = (k, q, big, p, p2) => `<div class="wbin">${k ? bin(k) : ''}<div>${q ? `<p class="q">${esc(q)}</p>` : ''}<p class="y">${esc(big)}</p></div></div>${p ? `<p>${p}</p>` : ''}${p2 ? `<p>${p2}</p>` : ''}`;
    every(() => {
      const n = now(), w = X.waste(W, days, n); let h;
      if (w.state === 'before') h = box(w.k, t.before, W.k[w.k].n, esc(t.before2.replace('#', W.k[w.k].b)), link);
      else if (w.state === 'after') h = box('', '', t.after, esc(t.after2), link);
      else { const [a, b, c, k] = line(n.d); h = box(k, t.tonight.replace('@', name(n.d)), a, esc(b), c); }
      $$('[data-waste]').forEach(x => { if (x._h === h) return; x._h = h; x.innerHTML = h; x.dataset.state = w.state; x.dataset.kind = w.k || ''; });
    });
    every(() => { const n = now(), w = X.waste(W, days, n), z = w.k && w.k !== 'no' && W.k[w.k], h = w.state === 'before' ? [W.k[w.k].n, t.before + '.'] : w.state === 'after' ? [t.after, t.after2] : z ? [z.n, cap(z.b) + ', ' + t.when + '.'] : [w.k === 'no' ? t.no : t.none, w.next ? t.next.replace('@', name(w.next.d)).replace('#', W.k[w.next.k].n) : t.last]; $$('[data-waste-s]').forEach(x => { if (x._h === h.join()) return; x._h = h.join(); x.innerHTML = `<p class="y">${esc(h[0])}</p><p>${esc(h[1])}</p>`; }); });
    $$('[data-cal]').forEach(C => {
      const g = $('.cal-g', C), out = $('.day', C), n0 = now().d, y0 = +n0.slice(0, 4); let m = y0 === W.y ? +n0.slice(5, 7) : y0 > W.y ? 12 : 1, sel = y0 === W.y ? n0 : y0 > W.y ? all[all.length - 1] : all[0];
      const tell = () => { const [a, b, c, k] = line(sel); out.innerHTML = box(k, t.eve.replace('@', name(sel)), a, esc(b), c); };
      const draw = focus => {
        const q = X.month(W.y, m), td = now().d;
        g.innerHTML = `<div class="mh"><button type="button" data-go="-1" aria-label="${esc(t.prev)}"${m === 1 ? ' disabled' : ''}>${svg('M14.500 5l-7 7 7 7')}</button><h3 class="y" aria-live="polite">${cap(W.mo[m - 1])} ${W.y}</h3><button type="button" data-go="1" aria-label="${esc(t.nextm)}"${m === 12 ? ' disabled' : ''}>${svg('M9.500 5l7 7-7 7')}</button></div><div class="mo">${[1, 2, 3, 4, 5, 6, 0].map(x => `<span aria-hidden="true">${W.wd[x].slice(0, L === 'it' ? 3 : 2)}</span>`).join('')}${'<i></i>'.repeat(q.lead)}${q.days.map(s => { const k = days[s], tod = s === td; return `<button type="button" data-s="${s}" class="${k ? 'k-' + k : ''}${tod ? ' now' : ''}"${tod ? ` data-now="${esc(t.now)}"` : ''} aria-pressed="${s === sel}" aria-label="${esc(name(s) + ': ' + (k ? W.k[k].n : t.none))}">${+s.slice(8)}${k ? `<em aria-hidden="true">${esc(W.k[k].s)}<b>${W.k[k].l}</b></em>` : ''}</button>`; }).join('')}</div>`;
        if (focus) { const b = $(focus, g); if (b && !b.disabled) b.focus(); }
      };
      g.addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; if (b.dataset.go) { m += +b.dataset.go; draw(`[data-go="${b.dataset.go}"]`); } else { sel = b.dataset.s; draw(`[data-s="${sel}"]`); tell(); } });
      draw(); tell();
    });
  }

  /* the strip of today on the home page */
  const dl = s => new Date(s + 'T12:00:00Z').toLocaleDateString(L, { weekday: 'long', day: 'numeric', month: 'long', timeZone: 'UTC' });
  const D = $('[data-day]'), F = window.FORT, N = window.NEXTEV;
  if (D) { const w = D.textContent; every(() => { D.textContent = `${w}, ${dl(now().d)}`; }); }
  if (F) every(() => { const n = now(), r = X.fort(F.S, n), t = F.t, nx = r.next ? t.re.replace('@', r.next.k === 0 ? t.today : r.next.k === 1 ? t.tom : dl(r.next.d)).replace('%', r.next.t) : ''; $$('[data-fort]').forEach(x => { const a = $('[data-a]', x), b = $('[data-b]', x); a.classList.add('st'); a.classList.toggle('on', r.state === 'open'); a.textContent = r.state === 'open' ? t.open : r.state === 'unknown' ? t.unk : t.shut; b.innerHTML = r.state === 'open' ? esc(t.till.replace('%', r.until)) : r.state === 'unknown' ? esc(t.call) + ' ' + F.tel : esc(nx); }); });
  if (N) every(() => { const n = now().d, v = N.find(x => x.b >= n && x.a === x.b) || N.find(x => x.b >= n); if (v) $$('[data-nextev]').forEach(x => { $('.y', x).textContent = v.t; $('p:not(.y)', x).textContent = v.w; $('a', x).href = d.documentElement.dataset.lroot + v.u; }); });

  /* the film behind the title: official player, only on wide screens, only when the visitor has not asked for less motion or less data; the photo stays underneath */
  const HE = $('[data-hero]'), cf = HE && HE.dataset.hero && JSON.parse(HE.dataset.hero);
  if (cf && innerWidth > 1080 && !matchMedia('(prefers-reduced-motion:reduce)').matches && !(navigator.connection && navigator.connection.saveData) && !new URLSearchParams(location.search).has('nofilm')) {
    /* two players: one is seen, the other waits out of sight near the start of the next piece, so a piece melts into the next one; half speed.
       The waiting player is never paused, only slowed down: after a pause YouTube keeps its own marks on the picture for a while */
    const box = $('.vb', HE), bar = $('.vp', HE), btn = $('[data-pause]', HE), N = cf.parts, P = [], LEAD = 2.6; let i = 0, a = 0, run = 1, ok = 0, sw = 0, rdy = 0, hid = 0, tm;
    const nx = () => (i + 1) % N.length, from = n => Math.max(0, N[n][0] - LEAD), show = v => box.classList.toggle('on', !!(v && run)), seen = () => P.forEach((x, n) => x.getIframe().classList.toggle('on', n === a));
    const kill = () => { if (!ok) { clearInterval(tm); box.remove(); bar.remove(); } }, wait = k => { rdy = 0; P[k].seekTo(from(nx()), true); P[k].playVideo(); };
    const make = k => { const h = d.createElement('div'); box.append(h); P[k] = new YT.Player(h, { host: 'https://www.youtube-nocookie.com', videoId: cf.id, playerVars: { autoplay: 1, mute: 1, controls: 0, rel: 0, playsinline: 1, disablekb: 1, fs: 0, iv_load_policy: 3, start: Math.floor(k ? from(nx()) : N[0][0]) }, events: { onReady: () => { P[k].up = 1; P[k].mute(); const f = P[k].getIframe(); f.tabIndex = -1; f.title = 'YouTube'; if (k) wait(k); else { P[0].seekTo(N[0][0], true); P[0].playVideo(); } }, onStateChange: e => {
      if (e.data !== 1) return; P[k].setPlaybackRate(k === a || sw ? .5 : .25);
      if (!ok) { ok = 1; seen(); setTimeout(() => { show(1); bar.hidden = false; }, 1100); if (N.length > 1) setTimeout(() => make(1), 2500); tm = setInterval(tick, 150); }
    }, onError: () => { if (!k) { ok = 0; kill(); } } } }); };
    const tick = () => { if (!run || sw === 2) return; const A = P[a], B = P[1 - a], up = B && B.up, t = A.getCurrentTime(), end = N[i][1], tb = up ? B.getCurrentTime() : 0, st = up ? B.getPlayerState() : 0;
      if (up && !sw && !rdy && st === 1 && Math.abs(tb - from(nx())) < 3) { rdy = 1; B.setPlaybackRate(.25); }
      if (sw && st === 1 && tb >= N[nx()][0] - .1 && tb < N[nx()][1]) { sw = 2; const o = a; a = 1 - a; i = nx(); seen(); hid = 0; show(1); setTimeout(() => { sw = 0; wait(o); }, 1600); return; }
      if (!sw && rdy && t >= end - .8 - LEAD) { sw = 1; rdy = 0; B.setPlaybackRate(.5); B.seekTo(from(nx()), true); }
      if (t >= end && !hid) { hid = 1; show(0);      /* the next piece is not here yet: the photo shows while the film moves */
        setTimeout(() => { if (sw || !hid) return; i = nx(); A.seekTo(N[i][0], true); if (up) wait(1 - a); setTimeout(() => { hid = 0; show(1); }, 3800); }, 1400); } };
    window.onYouTubeIframeAPIReady = () => make(0);
    const s = d.createElement('script'); s.src = 'https://www.youtube.com/iframe_api'; s.onerror = kill; addEventListener('load', () => setTimeout(() => d.head.append(s), 600)); setTimeout(kill, 12000);
    const T = { it: ['Ferma il video', 'Riprendi il video'], en: ['Stop the film', 'Play the film'], de: ['Film anhalten', 'Film abspielen'] }[L] || []; btn.addEventListener('click', () => { run = run ? 0 : 1; P.forEach(x => x.up && (run ? x.playVideo() : x.pauseVideo())); $('span', btn).textContent = T[run ? 0 : 1]; if (run) setTimeout(() => show(!hid), 3600); else show(0); });
  }
})();
