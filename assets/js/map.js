/* Maps. Leaflet is stored here. Small maps and the walk use our own drawing of the town (local file).
   The two large maps ask OpenStreetMap for the background tiles; when they do not answer, our own drawing takes their place. */
(() => {
  if (!window.L) return;
  const d = document, $ = (s, r = d) => r.querySelector(s), $$ = (s, r = d) => [...r.querySelectorAll(s)], H = d.documentElement, root = H.dataset.root, lroot = H.dataset.lroot, U = window.UI;
  const calm = matchMedia('(prefers-reduced-motion:reduce)').matches, touch = matchMedia('(pointer:coarse)').matches, small = () => innerWidth < 1081, T = window.TOWNMAP, B = L.latLngBounds(T.b), OSM = '© <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>';
  const esc = s => String(s == null ? '' : s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c])), svg = p => `<svg class="i" viewBox="0 0 24 24" aria-hidden="true"><path d="${p}"/></svg>`;
  window.__maps = {};
  const base = (box, o = {}) => { const m = L.map(box, { attributionControl: false, zoomControl: false, scrollWheelZoom: false, dragging: !touch || !!o.drag, zoomSnap: .25, zoomDelta: .75, zoomAnimation: !calm, fadeAnimation: !calm, markerZoomAnimation: !calm, ...o }); L.control.zoom({ position: o.zoomAt || 'topright', zoomInTitle: U.zoomIn, zoomOutTitle: U.zoomOut }).addTo(m); L.control.attribution({ prefix: false }).addAttribution(OSM).addTo(m); return m; };
  const drawn = box => { const m = base(box, { maxZoom: 20, maxBounds: B, maxBoundsViscosity: 1 }); L.imageOverlay(root + T.img, B, { alt: U.mapAlt, interactive: false }).addTo(m); const fit = () => m.setMinZoom(Math.max(14, m.getBoundsZoom(B, true) - .01)); m.fitBounds(B, { animate: false }); fit(); addEventListener('resize', () => { m.invalidateSize(); fit(); }); return m; };
  const icon = (t, c = '', s = 34) => L.divIcon({ className: 'mk ' + c, html: t, iconSize: [s, s], iconAnchor: [s / 2, s / 2] });
  const soon = (box, f) => { let done = 0; const go = () => { if (!done) { done = 1; f(); } }; if (!('IntersectionObserver' in window)) return go(); const o = new IntersectionObserver(x => { if (x.some(e => e.isIntersecting)) { o.disconnect(); go(); } }, { rootMargin: '500px' }); o.observe(box); };

  /* small maps on our own drawing */
  $$('[data-mini]').forEach((box, k) => soon(box, () => {
    const D = JSON.parse(box.dataset.mini), m = drawn(box);
    if (D.parks) D.parks.forEach(p => L.marker(p, { icon: icon('P', 'park', 30), alt: U.park, title: U.park, keyboard: false }).bindPopup(`<b>${U.park}</b>${U.parkNote}`).addTo(m));
    const ms = D.pts.map((p, i) => L.marker(p.ll, { icon: icon(p.n || i + 1, p.on ? 'on' : '', p.on ? 42 : 34), title: p.name, alt: p.name, zIndexOffset: p.on ? 500 : 0 }).bindPopup(`<b>${esc(p.name)}</b>${p.text ? esc(p.text) + '<br>' : ''}${p.url ? `<a href="${p.url}">${U.open}</a>` : ''}`).addTo(m));
    if (D.center) m.setView(D.center, D.z || 17.25, { animate: false }); else if (D.pts.length === 1) m.setView(D.pts[0].ll, 17.75, { animate: false }); else m.fitBounds(L.latLngBounds(D.pts.map(p => p.ll)).pad(.12), { animate: false });
    window.__maps['mini' + k] = { map: m, markers: ms }; if (!window.__map) { window.__map = m; window.__markers = ms; }
  }));

  /* the walk: one line, the part you are on in yellow */
  const W = $('[data-walk]'); if (W) {
    const D = JSON.parse($('#walk-data').textContent), m = drawn(W), all = D.legs.flat();
    L.polyline(all, { color: '#fff', weight: 11, lineCap: 'round', lineJoin: 'round', interactive: false }).addTo(m); L.polyline(all, { color: '#0B6490', weight: 6, lineCap: 'round', lineJoin: 'round', interactive: false }).addTo(m);
    const hot0 = L.polyline([], { color: '#0A4566', weight: 11, lineCap: 'round', lineJoin: 'round', interactive: false }).addTo(m), hot = L.polyline([], { color: '#F9BE1B', weight: 6, lineCap: 'round', lineJoin: 'round', interactive: false }).addTo(m);
    const steps = $$('.step'), [prev, next] = $$('.ctrl button'), lab = $('.ctrl p'), num = i => i ? i : 'P';
    const mk = D.steps.map((s, i) => L.marker(s.ll, { icon: icon(num(i)), title: s.name, alt: `${num(i)}. ${s.name}`, zIndexOffset: 100 }).on('click', () => go(i, true)).addTo(m)); let cur = -1;
    const go = (i, scroll, first) => {
      cur = i; steps.forEach((s, k) => { const on = k === i; s.classList.toggle('on', on); $('.h', s).setAttribute('aria-expanded', on); $('.b', s).hidden = !on; });
      mk.forEach((x, k) => { x.setIcon(icon(num(k), k === i ? 'on' : '', k === i ? 44 : 34)); x.setZIndexOffset(k === i ? 900 : 100); });
      const leg = D.legs[i] || []; hot0.setLatLngs(leg); hot.setLatLngs(leg); prev.disabled = i === 0; next.disabled = i === steps.length - 1;
      lab.textContent = (i ? U.step.replace('%', i).replace('#', steps.length - 1) + ': ' : U.start + ': ') + D.steps[i].name; if (first) return;
      const z = small() ? 17.25 : 18.25; calm ? m.setView(D.steps[i].ll, z, { animate: false }) : m.flyTo(D.steps[i].ll, z, { duration: .8 });
      if (scroll) steps[i].scrollIntoView({ behavior: calm ? 'auto' : 'smooth', block: 'start' }); history.replaceState(null, '', '#s' + i);
    };
    steps.forEach((s, i) => $('.h', s).addEventListener('click', () => go(i, true))); prev.addEventListener('click', () => cur > 0 && go(cur - 1, true)); next.addEventListener('click', () => cur < steps.length - 1 && go(cur + 1, true));
    m.fitBounds(L.latLngBounds(all), { paddingTopLeft: [40, 50], paddingBottomRight: [40, 50], animate: false }); go(0, false, true);
    const fromHash = () => { const h = location.hash.match(/^#s(\d+)$/); if (h && +h[1] < steps.length) go(+h[1], true); }; fromHash(); addEventListener('hashchange', fromHash); window.__maps.walk = { map: m, markers: mk }; window.__map = m; window.__markers = mk; window.__go = go;
  }

  /* large maps: categories, list, card */
  const script = u => new Promise(r => { const s = d.createElement('script'); s.src = u; s.onload = r; s.onerror = r; d.head.append(s); });
  const explorer = async box => {
    const key = box.dataset.mx; if (!window.MAPS || !MAPS[key]) await script(`${root}assets/data/map-${key}-${H.lang}.js?v=${H.dataset.v}`); const D = window.MAPS && MAPS[key]; if (!D) return;
    const el = $('.mx-map', box), card = $('.mx-card', box), rows = $$('[data-p]', box), chips = $$('[data-c]', box), cnt = $('.mx-count', box), hash = box.hasAttribute('data-hash'), cat = Object.fromEntries(D.cats.map(c => [c.id, c])), byId = Object.fromEntries(D.pts.map(p => [p.id, p]));
    const m = base(el, { maxZoom: 19, minZoom: key === 'town' ? 13 : 9, drag: hash, zoomAt: 'bottomright', zoomSnap: .5, zoomDelta: 1 }); let loaded = 0, fell = 0, own = null;
    const tiles = L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', { maxZoom: 19 }).addTo(m);
    const ownOn = on => { if (!own) own = L.imageOverlay(root + D.img, D.ib, { alt: U.mapAlt, interactive: false }); on ? own.addTo(m) : own.remove(); on && !fell ? tiles.remove() : tiles.addTo(m); };
    tiles.on('tileload', () => loaded++); tiles.on('tileerror', () => { if (!loaded && !fell) { fell = 1; ownOn(true); box.dataset.own = '1'; } });
    const mk = {}, kind = p => p.c.split(' ').includes(c0) ? c0 : p.c.split(' ')[0];
    D.pts.forEach(p => { mk[p.id] = L.marker(p.ll, { icon: icon('', 'q', 34), title: p.name, alt: p.name, riseOnHover: true }).on('click', () => select(p.id)); });
    let sel = null, c0 = '', ready = 0;
    const visible = () => D.pts.filter(p => !c0 || (' ' + p.c + ' ').includes(' ' + c0 + ' '));
    /* signs that would cover each other become one round sign with a number; a tap on it opens the group. Very close up they stand side by side: the card and the links keep the true point. */
    const far = key === 'town' ? 18 : 15; let groups = [];
    const dress = p => { const on = p.id === sel, c = kind(p); mk[p.id].setIcon(icon(svg(cat[c].p), `q c-${c} ${on ? 'on' : ''}`, on ? 46 : 34)); mk[p.id].setZIndexOffset(on ? 1000 : p.main ? 100 : 0); };
    const layout = () => {
      groups.forEach(g => g.remove()); groups = []; const v = visible(), z = m.getZoom(), at = v.map(p => m.project(p.ll, z)), S = 36, G = [];
      v.forEach((p, i) => { const g = p.id === sel || z >= far ? null : G.find(g => !g.solo && Math.hypot(g.x - at[i].x, g.y - at[i].y) < S); if (g) { g.i.push(i); g.x = g.i.reduce((a, k) => a + at[k].x, 0) / g.i.length; g.y = g.i.reduce((a, k) => a + at[k].y, 0) / g.i.length; } else G.push({ x: at[i].x, y: at[i].y, i: [i], solo: p.id === sel || z >= far }); });
      const q = G.map(g => L.point(g.x, g.y)), o = q.map(a => a.clone());
      for (let n = 0; n < 40; n++) { let mv = 0; for (let i = 0; i < q.length; i++) for (let j = i + 1; j < q.length; j++) { let dx = q[j].x - q[i].x, dy = q[j].y - q[i].y, r = Math.hypot(dx, dy); if (r >= S - 1) continue; if (r < .5) { dx = Math.cos(i * 2.4); dy = Math.sin(i * 2.4); r = 1; } const k = (S - r) / r / 2; q[i].x -= dx * k; q[i].y -= dy * k; q[j].x += dx * k; q[j].y += dy * k; mv = 1; } if (!mv) break; }
      const on = new Set();
      G.forEach((g, n) => { const a = q[n].subtract(o[n]), r = Math.hypot(a.x, a.y), lim = 70, e = r > lim ? a.multiplyBy(lim / r) : a, ll = m.unproject(o[n].add(e), z); if (g.i.length === 1) { const p = v[g.i[0]]; on.add(p.id); mk[p.id].setLatLng(ll); dress(p); mk[p.id].addTo(m); return; }
        const ps = g.i.map(k => v[k]), names = ps.map(p => p.name), lab = U.items.replace('%', ps.length) + ': ' + names.slice(0, 4).join(', ') + (names.length > 4 ? ' …' : ''); groups.push(L.marker(ll, { icon: icon(String(ps.length), 'grp', 44), title: lab, alt: lab, zIndexOffset: 200 }).on('click', () => { const b = L.latLngBounds(ps.map(p => p.ll)), z1 = Math.min(far, Math.max(z + 1, m.getBoundsZoom(b.pad(.25)))); m.setView(b.getCenter(), z1, { animate: !calm }); }).addTo(m)); });
      D.pts.forEach(p => { if (!on.has(p.id)) mk[p.id].remove(); });
    };
    const show = () => { const v = new Set(visible().map(p => p.id)); rows.forEach(r => { r.closest('li').hidden = !v.has(r.dataset.p); }); if (cnt) cnt.textContent = v.size === 1 ? U.oneItem : U.items.replace('%', v.size); layout(); };
    const setHash = () => { if (hash && ready) history.replaceState(null, '', sel ? '#p=' + sel : c0 ? '#c=' + c0 : location.pathname + location.search); };
    const choose = (c, fit) => { c0 = c; chips.forEach(b => b.setAttribute('aria-pressed', String(b.dataset.c === c))); if (sel && !visible().some(p => p.id === sel)) close(); show(); if (fit !== 0) { const v = visible(); if (!c) home(); else if (v.length === 1) m.setView(v[0].ll, key === 'town' ? 17 : 13, { animate: !calm }); else if (v.length) m.fitBounds(L.latLngBounds(v.map(p => p.ll)).pad(.18), { animate: !calm, maxZoom: key === 'town' ? 17.5 : 13 }); } setHash(); };
    const home = () => small() && D.center1 ? m.setView(D.center1[0], D.center1[1], { animate: false }) : m.setView(D.center[0], D.center[1], { animate: false });
    const row = (p, i, t) => t ? `<p class="l">${svg(i)}<span>${t}</span></p>` : '';
    const select = (id, o = {}) => {
      const p = byId[id]; if (!p) return; if (c0 && !visible().includes(p)) choose(p.c.split(' ')[0], 0); sel = id; layout(); rows.forEach(r => r.setAttribute('aria-current', String(r.dataset.p === id)));
      const c = cat[kind(p)], I = D.ic;
      card.innerHTML = `<button type="button" class="ic cl" aria-label="${esc(U.close)}">${svg(I.x)}</button>${p.ph ? `<picture><source type="image/avif" srcset="${root}${p.ph.a}"><img src="${root}${p.ph.w}" width="${p.ph.x}" height="${p.ph.y}" alt="${esc(p.ph.t)}"></picture>${p.ph.cr ? `<p class="cr">${p.ph.cr}</p>` : ''}` : ''}<div class="tx"><p class="k">${svg(c.p)}${esc(c.one || c.label)}</p><h3 tabindex="-1">${esc(p.name)}</h3>${p.km ? `<p class="km">${esc(p.km)}</p>` : ''}${p.text ? `<p>${esc(p.text)}</p>` : ''}${p.tip ? `<p class="tip">${svg(I.camera)}<span>${esc(p.tip)}</span></p>` : ''}${row(p, I.map, esc(p.addr))}${row(p, I.clock, esc(p.hours))}${row(p, I.phone, p.tel ? `<a href="tel:${p.tel[0]}">${esc(p.tel[1])}</a>` : '')}
<div class="b"><a class="btn y" href="${esc(p.dir)}">${svg(key === 'town' ? I.walk : I.car)}${esc(key === 'town' ? U.walkTo : U.driveTo)}</a><a class="btn" href="${esc(p.gm)}">${esc(U.openG)}</a></div>${p.url ? `<a class="more" href="${lroot}${p.url}">${esc(U.open)}</a>` : ''}${p.web ? `<a class="more" href="${esc(p.web)}">${esc(U.web)}</a>` : ''}${p.src ? `<p class="sr2">${esc(U.source)}: ${p.src.map(s => s[1] ? `<a href="${esc(s[1])}">${esc(s[0])}</a>` : esc(s[0])).join(', ')}</p>` : ''}</div>`;
      card.hidden = false; card.scrollTop = 0; $('.cl', card).addEventListener('click', () => { const r = rows.find(x => x.dataset.p === id); close(); (r && r.offsetParent ? r : el).focus({ preventScroll: true }); });
      const z = Math.max(m.getZoom(), key === 'town' ? 17 : 12); if (o.pan !== 0) { const w = !small() && card.offsetWidth ? (card.offsetWidth + 16) / 2 : 0, pt = m.project(p.ll, z).add([w, 0]); m.setView(m.unproject(pt, z), z, { animate: !calm }); }
      if (small() && o.scroll !== 0) card.scrollIntoView({ behavior: calm ? 'auto' : 'smooth', block: 'nearest' }); setHash(); if (o.focus) $('h3', card).focus({ preventScroll: true });
    };
    const close = () => { const p = byId[sel]; sel = null; card.hidden = true; card.innerHTML = ''; if (p) layout(); rows.forEach(r => r.setAttribute('aria-current', 'false')); setHash(); };
    rows.forEach(r => r.addEventListener('click', () => select(r.dataset.p, { focus: 1 }))); chips.forEach(b => b.addEventListener('click', () => choose(b.dataset.c !== c0 ? b.dataset.c : '')));
    box.addEventListener('keydown', e => { if (e.key === 'Escape' && sel) { const r = rows.find(x => x.dataset.p === sel); close(); if (r) r.focus(); } });
    const bOwn = $('[data-own-map]', box); if (bOwn) bOwn.addEventListener('click', () => { const on = bOwn.getAttribute('aria-pressed') !== 'true'; bOwn.setAttribute('aria-pressed', on); ownOn(on || !!fell); if (on) home(); });
    /* position of the visitor: only after a tap, only in this browser */
    const bMe = $('[data-me]', box), say = $('.mx-say', box); let me = null; if (bMe) bMe.addEventListener('click', () => { const no = () => { say.textContent = U.meNo; say.hidden = false; }; say.textContent = U.meWait; say.hidden = false; if (!navigator.geolocation) return no(); navigator.geolocation.getCurrentPosition(g => { const ll = [g.coords.latitude, g.coords.longitude], km = m.distance(ll, [42.9444, 13.8130]) / 1000; if (me) me.remove(); me = L.circleMarker(ll, { radius: 9, color: '#fff', weight: 3, fillColor: '#0B6490', fillOpacity: 1 }).addTo(m); say.textContent = km > 2.5 ? U.meFar.replace('%', km.toLocaleString(H.lang, { maximumFractionDigits: km < 10 ? 1 : 0 })) : U.meHere; if (km < 30) m.setView(ll, key === 'town' ? 17 : 12); }, no, { timeout: 9000, maximumAge: 60000 }); });
    m.on('zoomend', () => { if (!line.length) layout(); }); addEventListener('resize', () => m.invalidateSize());
    /* the route on the same map */
    const tabs = $$('[data-mode]', box); let line = []; const mode = v => { tabs.forEach(b => b.setAttribute('aria-selected', String(b.dataset.mode === v))); $$('[data-only]', box).forEach(x => x.hidden = x.dataset.only !== v); line.forEach(x => x.remove()); line = []; if (v === 'walk') { close(); groups.forEach(g => g.remove()); groups = []; D.pts.forEach(p => mk[p.id].remove()); const all = D.route.legs.flat(); line = [L.polyline(all, { color: '#fff', weight: 11, interactive: false }), L.polyline(all, { color: '#0B6490', weight: 6, interactive: false }), ...D.route.steps.map((s, i) => L.marker(s.ll, { icon: icon(i || 'P', 'main', 34), title: s.name, alt: s.name }).on('click', () => { location.href = `${lroot}visita/passeggiata.html#s${i}`; }))]; line.forEach(x => x.addTo(m)); m.fitBounds(L.latLngBounds(all).pad(.15), { animate: false }); } else choose(c0); if (hash && v === 'walk') history.replaceState(null, '', '#walk'); };
    tabs.forEach(b => b.addEventListener('click', () => mode(b.dataset.mode)));
    const fromHash = () => { const q = new URLSearchParams(location.hash.slice(1)); if (location.hash === '#walk' && tabs.length) return mode('walk'); const p = q.get('p'), c = q.get('c'); if (p && byId[p]) { if (tabs.length) mode('pts'); select(p, { scroll: 0 }); if (box.getBoundingClientRect().top > 10 || box.getBoundingClientRect().bottom < 200) box.scrollIntoView(); } else if (c && cat[c]) { choose(c); } };
    home(); choose(box.dataset.first || '', 0); ready = 1; if (hash) { fromHash(); addEventListener('hashchange', fromHash); } window.__maps[key] = { map: m, markers: mk, select, choose, close, groups: () => groups };
  };
  $$('[data-mx]').forEach(box => { if (box.closest('[hidden]')) box._late = 1; else soon(box, () => explorer(box)); });
  /* tabs: town / around */
  $$('[data-tabs]').forEach(w => { const t = $$('[role=tab]', w), p = $$('[role=tabpanel]', w), set = (i, f) => { t.forEach((b, k) => { b.setAttribute('aria-selected', String(k === i)); b.tabIndex = k === i ? 0 : -1; }); p.forEach((x, k) => x.hidden = k !== i); const b = $('[data-mx]', p[i]); if (b && b._late) { b._late = 0; explorer(b); } if (f) t[i].focus(); }; t.forEach((b, i) => { b.addEventListener('click', () => set(i)); b.addEventListener('keydown', e => { const n = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0; if (n) set((i + n + t.length) % t.length, 1); }); }); });
})();
