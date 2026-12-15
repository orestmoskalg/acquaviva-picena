/* Dates and opening hours of Acquaviva: pure functions, no page, no clock of their own. Used by town.js in the browser and by tools/logic_test.mjs in node.
   A moment is {d: '2026-12-14', m: 960}: the day and the minutes after midnight, always in Rome. */
(function (root, make) { if (typeof module === 'object' && module.exports) module.exports = make(); else root.LOGIC = make(); })(typeof self !== 'undefined' ? self : this, function () {
  'use strict';
  const D = s => new Date(s + 'T12:00:00Z'), iso = t => t.toISOString().slice(0, 10), pad = n => String(n).padStart(2, '0');
  const add = (s, n) => { const t = D(s); t.setUTCDate(t.getUTCDate() + n); return iso(t); };
  const wd = s => D(s).getUTCDay(), min = x => +x.slice(0, 2) * 60 + +x.slice(3, 5);
  const days = (a, b) => Math.round((D(b) - D(a)) / 864e5);
  /* the clock of Rome, wherever the visitor is */
  const rome = t => { const p = Object.fromEntries(new Intl.DateTimeFormat('en-GB', { timeZone: 'Europe/Rome', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).formatToParts(t || new Date()).map(x => [x.type, x.value])); return { d: `${p.year}-${p.month}-${p.day}`, m: +p.hour * 60 + +p.minute }; };
  const easter = y => { const a = y % 19, b = Math.floor(y / 100), c = y % 100, e = Math.floor(b / 4), f = b % 4, g = Math.floor((8 * b + 13) / 25), h = (19 * a + b - e - g + 15) % 30, i = Math.floor(c / 4), k = c % 4, l = (32 + 2 * f + 2 * i - h - k) % 7, m = Math.floor((a + 11 * h + 22 * l) / 451), q = h + l - 7 * m + 114; return `${y}-${pad(Math.floor(q / 31))}-${pad(q % 31 + 1)}`; };
  const FIX = ['01-01', '01-06', '04-25', '05-01', '06-02', '08-15', '10-04', '11-01', '12-08', '12-25', '12-26'];      /* 4 October: holiday again since 2026 (law 151/2025) */
  const holiday = s => FIX.includes(s.slice(5)) || s === add(easter(+s.slice(0, 4)), 1);

  /* ---------- weekly hours: {"1": ["10:00-13:00"], ...}, 0 = Sunday */
  const slots = (week, s) => holiday(s) ? [] : (week[wd(s)] || []).map(x => x.split('-'));
  const openNow = (week, n) => slots(week, n.d).find(x => n.m >= min(x[0]) && n.m < min(x[1])) || null;
  const nextOpen = (week, n) => { for (let k = 0; k < 21; k++) { const s = add(n.d, k), x = slots(week, s).find(x => k || min(x[0]) > n.m); if (x) return { d: s, k, t: x[0], to: x[1] }; } return null; };
  /* all the desks together: off = [{id, w}] */
  const hall = (off, n) => {
    const open = off.map(o => [o, openNow(o.w, n)]).filter(x => x[1]);
    if (open.length) {
      const ends = open.map(x => x[1][1]), end = ends.slice().sort((a, b) => ends.filter(x => x === b).length - ends.filter(x => x === a).length)[0];
      return { open: true, most: open.length >= off.length - 2, who: open.map(x => x[0].id), until: end, away: off.filter(o => !slots(o.w, n.d).length).map(o => o.id) };
    }
    for (let k = 0; k < 21; k++) {
      const s = add(n.d, k), next = off.map(o => [o, slots(o.w, s).find(x => k || min(x[0]) > n.m)]).filter(x => x[1]); if (!next.length) continue;
      const at = next.map(x => x[1][0]).sort()[0], who = next.filter(x => x[1][0] === at).map(x => x[0].id);
      return { open: false, holiday: holiday(n.d), d: s, k, t: at, who, most: who.length >= off.length - 2 };
    }
    return { open: false, holiday: holiday(n.d) };
  };

  /* ---------- waste: W = {y: 2027, d: {plastica: "01010104...", no: "..."}} -> map day -> kind. The day is the EVENING when the bin goes out. */
  const wasteDays = W => { const o = {}; Object.entries(W.d).forEach(([k, s]) => (s.match(/.{4}/g) || []).forEach(x => { o[`${W.y}-${x.slice(0, 2)}-${x.slice(2)}`] = k; })); return o; };
  const wasteNext = (days, s) => { const x = Object.keys(days).sort().find(x => x > s && days[x] !== 'no'); return x ? { d: x, k: days[x] } : null; };
  /* state: before (calendar not started) | after (calendar over) | put (a bin tonight) | no (marked: nothing goes out) | none */
  const waste = (W, days, n) => {
    const y = +n.d.slice(0, 4), all = Object.keys(days).sort();
    if (y < W.y) return { state: 'before', d: all[0], k: days[all[0]] };
    if (y > W.y) return { state: 'after' };
    const k = days[n.d], next = wasteNext(days, n.d);
    return { state: !k ? 'none' : k === 'no' ? 'no' : 'put', d: n.d, k: k || '', next, last: !next };
  };
  const month = (y, m) => { const a = `${y}-${pad(m)}-01`, last = new Date(Date.UTC(y, m, 0)).getUTCDate(); return { lead: (wd(a) + 6) % 7, days: Array.from({ length: last }, (_, i) => `${y}-${pad(m)}-${pad(i + 1)}`) }; };

  /* ---------- fortress: S = [{a:"12-20", b:"01-06", k:"daily|weekend|tuesun|none", t:"10:00–12:30 · 14:30–17:00"}] */
  const inSeason = (x, s) => { const q = s.slice(5); return x.a <= x.b ? q >= x.a && q <= x.b : q >= x.a || q <= x.b; };
  const season = (S, s) => S.findIndex(x => inSeason(x, s));
  const fortDay = (S, s) => {
    const x = S[season(S, s)]; if (!x || x.k === 'none') return null;      /* null: the fortress gives no hours for this day */
    const w = wd(s), ok = x.k === 'daily' || (x.k === 'tuesun' ? w !== 1 : w === 0 || w === 6 || holiday(s) || holiday(add(s, 1)));
    if (!ok) return []; const r = x.t.split(' · ').map(v => v.split('–'));
    if (w === 3 && (s.slice(5, 7) === '07' || s.slice(5, 7) === '08')) r[r.length - 1] = [r[r.length - 1][0], '23:00'];      /* Wednesdays of July and August */
    return r;
  };
  const fort = (S, n) => {
    const t = fortDay(S, n.d), now = t && t.find(x => n.m >= min(x[0]) && n.m < min(x[1])), later = t && t.find(x => min(x[0]) > n.m); let next = null;
    if (later) next = { d: n.d, k: 0, t: later[0] }; else for (let k = 1; k < 40 && !next; k++) { const s = add(n.d, k), v = fortDay(S, s); if (v && v.length) next = { d: s, k, t: v[0][0] }; }
    return { state: t === null ? 'unknown' : now ? 'open' : t.length ? (later ? 'later' : 'over') : 'closed', until: now && now[1], today: t || [], next };
  };

  /* ---------- bus 09: B = {go: {lav, est, fest}, back: {...}} */
  const busKind = s => { const su = ['07', '08'].includes(s.slice(5, 7)), h = wd(s) === 0 || holiday(s); return h ? (su ? 'fest' : '') : su ? 'est' : 'lav'; };
  const bus = (B, n, dir) => { const k = busKind(n.d), L = k ? B[dir][k] : []; return { k, list: L, next: L.find(t => min(t) > n.m) || null }; };

  /* ---------- events: {id, kind, start, end, months, next_day} */
  const evState = (e, n) => e.kind !== 'confirmed' ? e.kind : n.d < e.start ? 'ahead' : n.d <= e.end ? 'now' : 'past';
  const evNext = (E, n) => E.filter(e => e.kind === 'confirmed' && n.d <= e.end).sort((a, b) => (a.start <= n.d && b.start <= n.d) ? (a.end < b.end ? -1 : 1) : a.start < b.start ? -1 : 1);
  return { D, iso, add, wd, min, days, rome, easter, holiday, slots, openNow, nextOpen, hall, wasteDays, wasteNext, waste, month, season, fortDay, fort, busKind, bus, evState, evNext };
});
