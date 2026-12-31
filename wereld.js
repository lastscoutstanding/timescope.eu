// wereld.js: the world map above the time line. Drawing, input and data of the map.
// Everything about time, items and texts comes from app.js through `host`; colours from theme.css.
// Data: kaart/ (generated, see _kaart/mkkaart.py and _kandidaten/plaatsen.py) and plaatsen.txt (by hand).
(() => {
    'use strict';
    const T = window.Tijd;
    const rad = Math.PI / 180;
    // Miller projection in radians; y points down.
    const proj = (lat, lon) => [lon * rad, -1.25 * Math.log(Math.tan(Math.PI / 4 + 0.4 * lat * rad))];
    const unproj = (x, y) => [(Math.atan(Math.exp(-y / 1.25)) - Math.PI / 4) / 0.4 / rad, x / rad];

    const REGIOS = [['wereld'], ['europa', 35, -12, 61, 42], ['middellandse', 29, -8, 47, 38], ['oosten', 12, 25, 43, 66],
        ['azie', -5, 60, 55, 146], ['afrika', -36, -20, 38, 53], ['amerika', -56, -130, 60, -32], ['nederland', 50.6, 2.8, 53.7, 7.5]];
    const DEEP = 3e6;        // years ago: from here the past coastlines
    const DEEPEST = 545e6;   // no map before this
    const STAND_NAAST = 0.4; // default share of the map in the width, beside the time line
    const TWEE_KOLOMMEN = 616; // px: from this width the list below the map has two columns (2 x 270 + gaps, see .w-rijen)
    const STAND = 0.46;      // default share of the map in the height
    const ZIJ_MIN = 900;     // px: from this width there is a side panel
    const LIST_MAX = 80;     // items listed at most
    const NAAST_LIJST = 230, NAAST_PANEEL = 300; // px: least width of the list and of each panel beside it
    const LIST_TOP = 10;     // items listed before "more"
    const BAND = 0.03;       // "around the line": this fraction of the time line on either side
    const NO_PLACE = new Set(['familie']);
    const FONT = '"Instrument Sans", "Helvetica Neue", Arial, sans-serif';

    // Circle on the globe (lat, lon, km) as a projected ring
    function circle([lat, lon, km]) {
        const d = km / 6371, la = lat * rad, out = [];
        for (let i = 0; i < 48; i++) {
            const h = i / 48 * 2 * Math.PI;
            const la2 = Math.asin(Math.sin(la) * Math.cos(d) + Math.cos(la) * Math.sin(d) * Math.cos(h));
            const dl = Math.atan2(Math.sin(h) * Math.sin(d) * Math.cos(la), Math.cos(d) - Math.sin(la) * Math.sin(la2));
            out.push(proj(la2 / rad, lon + dl / rad));
        }
        return out;
    }
    // "x y dx dy ...;..." in 1/q degree -> Path2D, plus the middle and width of the largest ring (for a name)
    function shape(d, q) {
        const p = new Path2D();
        let main = null, max = 0;
        for (const ring of d.split(';')) {
            const n = ring.split(' ').map(Number);
            let x = 0, y = 0, x0 = 9, x1 = -9, area = 0, sx = 0, sy = 0, vx = 0, vy = 0;
            for (let i = 0; i < n.length; i += 2) {
                x += n[i]; y += n[i + 1];
                const [px, py] = proj(Math.max(-89, Math.min(89, y / q)), x / q);
                if (i) {
                    p.lineTo(px, py);
                    const c = vx * py - px * vy;
                    area += c; sx += (vx + px) * c; sy += (vy + py) * c;
                } else p.moveTo(px, py);
                vx = px; vy = py; x0 = Math.min(x0, px); x1 = Math.max(x1, px);
            }
            p.closePath();
            if (Math.abs(area) > max) { max = Math.abs(area); main = { x: sx / (3 * area), y: sy / (3 * area), w: x1 - x0 }; }
        }
        return { p, main };
    }
    const rows = (text) => text.split(/\r?\n/).filter((l) => l.trim() && !l.startsWith('#'));

    // plaatsen.txt: name | lat,lon  or  lat,lon,km; ...  or  route lat,lon; ... / ...  or  gebied Q1 Q2
    function parsePlaces(text) {
        const map = new Map(), errors = [];
        text.split(/\r?\n/).forEach((line, i) => {
            if (!line.trim() || line.trim().startsWith('#')) return;
            const [name, spec] = line.split('|').map((s) => s.trim());
            const pts = (s) => s.split(';').map((p) => {
                const n = p.split(',').map((x) => (x.trim() ? Number(x) : NaN));
                if (n.length < 2 || n.length > 3 || n.some((x) => !Number.isFinite(x)) || Math.abs(n[0]) > 85 || Math.abs(n[1]) > 180) throw new Error(`onbekende plek "${p.trim()}"`);
                return n;
            });
            try {
                if (!name || !spec) throw new Error('verwacht: naam | plek');
                const e = map.get(name) || {};
                if (/^gebied\s/i.test(spec)) e.realms = spec.match(/Q\d+/g) || [];
                else if (/^geen$/i.test(spec)) e.none = true;
                else if (/^route\s/i.test(spec)) {
                    e.route = spec.slice(5).split('/').map((s) => pts(s).map(([la, lo]) => proj(la, lo)));
                    e.xy = e.route[0][0];
                } else {
                    const ps = pts(spec);
                    e.xy = proj(ps[0][0], ps[0][1]);
                    if (ps[0].length > 2) e.area = ps.map((c) => circle(c.length > 2 ? c : [...c, 100]));
                }
                map.set(name, e);
            } catch (err) { errors.push(`regel ${i + 1}: ${err.message}`); }
        });
        return { map, errors };
    }

    function create(host) {
        const $ = (s) => document.querySelector(s);
        const werk = $('#werk'), box = $('#wereld'), side = $('#w-zij'), listBox = $('#w-lijst'), divider = $('#deler'), card = $('#w-paneel');
        const css = getComputedStyle(document.documentElement), seen = {};
        const c = (n) => (seen[n] ??= css.getPropertyValue(n).trim());
        const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text) e.textContent = text; return e; };
        const button = (cls, text, act) => { const b = el('button', cls, text); b.type = 'button'; b.addEventListener('click', act); return b; };

        const main = { c: $('#w-kaart'), x: 0, y: 0, k: 0, whole: true };
        const saved = host.load('tk.kaart', null) || {};
        let open = !!saved.open, share = saved.deel > 0.1 && saved.deel < 0.95 ? saved.deel : STAND, right = saved.kant === 'rechts';
        // Upright: the map beside the time line (wide screens). Otherwise above it. Each has its own share.
        let tall = saved.staand !== false, shareTall = saved.deelStaand > 0.1 && saved.deelStaand < 0.95 && saved.deelStaand !== STAND_NAAST ? saved.deelStaand : null;   // null: the default
        let borders = saved.grenzen !== false, showItems = saved.items !== false, over = null, follow = saved.volg !== false, listOpen = saved.lijst !== false, whole = !!saved.alles;
        let ref = 0.5;             // reference moment: a fixed place on the time line, as a fraction of its width
        const TEMPOS = [0.5, 1, 2, 4], bar = $('#w-speler');
        let head = null, headS = 0;          // headline while playing: { it, at }, and the place it belongs to
        let player = null, tempo = TEMPOS.includes(saved.tempo) ? saved.tempo : 1;     // player: null, or { from, wasOpen }
        const loose = new Set(Array.isArray(saved.zweef) ? saved.zweef : []);   // ids of the panels that float over the time line
        let steady = false;        // choosing from the list: the line, and so the list, stays where it is
        let data = null, loading = null, playing = false, dirty = false, now = null, groups = [], realm = null, cardFill = null;
        const store = () => host.save('tk.kaart', { open, deel: share, staand: tall, deelStaand: shareTall, kant: right ? 'rechts' : 'links', grenzen: borders, items: showItems, volg: follow, lijst: listOpen, alles: whole, tempo, zweef: [...loose] });

        // ------------------------------------------------------------ data
        const get = async (f, fresh) => {
            const ask = () => fetch(f, fresh ? { cache: 'no-cache' } : undefined);
            const r = await ask().catch(() => new Promise((ok) => setTimeout(ok, 800)).then(ask));   // a dropped connection: once more
            if (!r.ok) throw new Error(`${f}: HTTP ${r.status}`);
            return r.text();
        };
        async function loadData() {
            const opt = (f, fresh) => get(f, fresh).catch((e) => { console.warn(`Tijdkaart: ${e.message}`); return ''; });
            const [coast, eras, past, wd, own, moved, names] = await Promise.all([get('kaart/kust.txt'), opt('kaart/grenzen.txt'), opt('kaart/oer.txt'),
                opt('kaart/plekken.txt'), opt('plaatsen.txt', true), opt('kaart/oer-plekken.txt'), opt('kaart/namen-nl.txt')]);
            const places = parsePlaces(own);
            if (places.errors.length) console.warn('Tijdkaart: fouten in plaatsen.txt\n' + places.errors.join('\n'));
            data = {
                coast: shape(coast, 50).p,
                eras: rows(eras).map((l) => { const [a, b] = l.split('|').map(Number); return { a, b, list: null }; }),
                past: rows(past).map((l) => ({ ma: Number(l), p: null })),
                wd: new Map(rows(wd).map((l) => { const [q, p, kind, nl, en] = l.split('|').map((s) => s.trim()); return [q, { xy: proj(...p.split(',').map(Number)), kind, nl, en }]; })),
                own: places.map,
                moved: new Map(rows(moved).map((l) => { const [n, s] = l.split(' | '); return [n, s.trim().split(' ').map((p) => (p === '-' ? null : proj(...p.split(',').map(Number))))]; })),
                names: new Map(rows(names).map((l) => l.split('|').map((s) => s.trim()))),
            };
            index();
        }
        // Items with their place, most important first. Again whenever the items change.
        let placed = [], byRealm = new Map(), hasPlace = new Map();
        function index() {
            if (!data) return;
            placed = []; byRealm = new Map(); hasPlace = new Map();
            const all = host.items(), names = new Set();
            for (const it of all) {
                if (it.eigen) continue;          // own data: no places, nothing is looked up
                names.add(it.naam);
                const own = data.own.get(it.naam) || null, wd = it.qid ? data.wd.get(it.qid) : null;
                for (const q of [it.qid, ...((own && own.realms) || [])]) if (q && !byRealm.has(q)) byRealm.set(q, it);
                if (own && own.none) continue;
                const xy = (own && own.xy) || (wd && wd.xy);
                if (!xy) continue;
                const e = { it, xy, route: own && own.route, area: own && own.area, wd: own && own.xy ? null : wd, moved: data.moved.get(it.naam) || null };
                placed.push(e); hasPlace.set(it, e);
            }
            placed.sort((p, q) => q.it.belang - p.it.belang);
            const stale = [...data.own.keys()].filter((n) => !names.has(n));
            if (stale.length) console.warn('Tijdkaart: plaatsen.txt noemt items die niet (meer) bestaan:\n' + stale.join('\n'));
            regionKey = '';
        }
        function era(year) {
            const i = data.eras.findIndex((e) => year >= e.a && year <= e.b);
            if (i < 0) return null;
            for (const e of [data.eras[i], ...(playing && data.eras[i + 1] ? [data.eras[i + 1]] : [])]) {
                if (e.list || e.busy) continue;
                e.busy = get(`kaart/grenzen/${e.a}.txt`).then((text) => {
                    e.list = rows(text).map((l) => {
                        const [n, q, w, area, spans, d] = l.split('|');
                        return { n, q, w, area: Number(area), spans: spans.split(',').map((s) => s.split(':').map(Number)), d };
                    }).sort((p, q) => q.area - p.area);
                    update();
                }).catch((err) => {
                    console.warn(`Tijdkaart: ${err.message}`);
                    e.missed = (e.missed || 0) + 1;
                    if (e.missed > 4) e.list = [];       // give up; before that: again after a while
                    else setTimeout(() => { e.busy = null; update(); }, 2000 * e.missed);
                });
            }
            return data.eras[i];
        }
        function pastCoast(s) {
            if (!s.p && !s.busy) s.busy = get(`kaart/oer/${s.ma}.txt`).then((t) => { s.p = shape(t, 5).p; update(); }).catch((err) => console.warn(`Tijdkaart: ${err.message}`));
            return s.p;
        }
        const realmPath = (s) => (s.shape ??= shape(s.d, 10));
        const realmItem = (s) => (s.q && byRealm.get(s.q)) || null;
        const realmName = (s) => { const it = realmItem(s); return it ? host.name(it) : (host.lang() === 'nl' && data.names.get(s.q)) || s.n; };

        // ------------------------------------------------------------ the reference moment
        let lastRealms = [], lastPast = null;
        // In deep time the numbers race by while playing: a new one a few times per second is enough to read.
        const REST = 220;      // milliseconds
        let ago = { at: 0, s: '' };
        function agoLabel(t) {
            if (!player) return T.formatAgo(t);
            const clock = performance.now();
            if (!playing || ago.run !== playing || clock - ago.at >= REST) ago = { run: playing, at: clock, s: T.formatRunning(t) };
            return ago.s;
        }
        function moment() {
            const v = host.view(), t = Math.pow(10, T.axis(v.a, v.b).uAt(ref));
            const h = Math.floor(T.NOW - t), year = h < 1 ? h - 1 : h, x = host.t();
            const m = { t, year, label: t > 12000 ? agoLabel(t) : T.formatYear(year), deep: t > DEEP, realms: [], note: '' };
            if (!data) return m;
            if (t > DEEPEST) m.note = x.wTeVer;
            else if (m.deep) {
                m.step = data.past.reduce((b, s, i) => (Math.abs(s.ma - t / 1e6) < Math.abs(data.past[b].ma - t / 1e6) ? i : b), 0);
                m.note = x.wKust(data.past[m.step].ma);
                // While the next coastline loads the last one stays, so playing does not flicker.
                m.coast = pastCoast(data.past[m.step]) || lastPast;
                lastPast = m.coast;
            } else if (borders && data.eras.length) {
                const first = data.eras[0].a, last = data.eras[data.eras.length - 1].b;
                if (year < first) m.note = x.wGeenGrens(T.formatYear(first));
                else {
                    const y = Math.min(year, last), e = era(y);
                    if (year > last) m.note = x.wGrens(last);
                    if (e && e.list) lastRealms = e.list.filter((s) => s.spans.some(([a, b]) => a <= y && b >= y));
                    m.realms = lastRealms;
                }
            }
            return m;
        }
        const spot = (e, m) => (m.deep ? (m.step !== undefined && e.moved ? e.moved[m.step] : null) : e.xy);
        // Bring the reference moment into the life of an item, so the map shows its time.
        function refTo(it, v = host.view()) {
            const ax = T.axis(v.a, v.b), a = ax.frac(it.uS), b = ax.frac(it.uE);
            if (steady || b < 0 || a > 1 || (ref >= a && ref <= b)) return;
            ref = Math.max(0.01, Math.min(0.99, it.end ? (Math.max(0, a) + Math.min(1, b)) / 2 : a));
        }

        // ------------------------------------------------------------ map view
        const size = (m) => ({ w: m.c.clientWidth || 1, h: m.c.clientHeight || 1 });
        const NOW_EDGE = [proj(80, 0)[1], proj(-57, 0)[1]], DEEP_EDGE = [proj(86, 0)[1], proj(-86, 0)[1]];
        const edge = (m) => (m === main && now && now.deep ? DEEP_EDGE : NOW_EDGE);
        const kMin = (m) => { const { w, h } = size(m), [t, b] = edge(m); return Math.min(w / (2 * Math.PI), h / (b - t)); };
        const zoomed = () => open && !!data && main.k > kMin(main) * 1.3;
        function clamp(m) {
            const { w, h } = size(m), min = kMin(m), [t, b] = edge(m);
            m.k = Math.min(Math.max(m.k, min), min * 80);
            const hx = w / 2 / m.k, hy = h / 2 / m.k;
            m.x = hx >= Math.PI ? 0 : Math.min(Math.max(m.x, -Math.PI + hx), Math.PI - hx);
            m.y = 2 * hy >= b - t ? (t + b) / 2 : Math.min(Math.max(m.y, t + hy), b - hy);
        }
        const toPx = (m, [x, y]) => { const { w, h } = size(m); return [w / 2 + (x - m.x) * m.k, h / 2 + (y - m.y) * m.k]; };
        const fromPx = (m, x, y) => { const { w, h } = size(m); return [m.x + (x - w / 2) / m.k, m.y + (y - h / 2) / m.k]; };
        function regionView(m, [, la0, lo0, la1, lo1]) {
            if (la0 === undefined) return { x: 0, y: 0, k: kMin(m) };
            const { w, h } = size(m), [x0, y1] = proj(la0, lo0), [x1, y0] = proj(la1, lo1);
            return { x: (x0 + x1) / 2, y: (y0 + y1) / 2, k: Math.min(w / (x1 - x0), h / (y1 - y0)) };
        }
        let flight = 0;
        function fly(to) {
            if (!main.k) return;     // the map is still loading: there is no view to leave from
            const from = { x: main.x, y: main.y, k: main.k }, t0 = performance.now(), mine = ++flight;
            const ms = matchMedia('(prefers-reduced-motion: reduce)').matches ? 1 : 500;
            const step = () => {
                if (mine !== flight) return;
                const f = Math.min(1, (performance.now() - t0) / ms), e = 1 - (1 - f) ** 3;
                main.k = from.k * (to.k / from.k) ** e; main.x = from.x + (to.x - from.x) * e; main.y = from.y + (to.y - from.y) * e;
                moved(); if (f < 1) requestAnimationFrame(step);
            };
            step();
        }
        // The map view changed: the time line may show other items, and the link changes.
        function moved() { host.changed(); }

        // What the map and the list show: the items around the reference line, or the whole period in view.
        // Most important first; something that lasts much longer than the band counts for less.
        function current() {
            const v = host.view(), ax = T.axis(v.a, v.b), old = ax.uAt(ref - BAND), young = ax.uAt(ref + BAND), out = [];
            const far = !zoomed(), picks = host.picks(), focus = host.selected(), all = whole && !player;
            for (const it of host.items()) {
                if (it.eigen || !host.shown(it)) continue;
                const keep = it === focus || picks.includes(it);
                if (!keep && !all && !(it.uS >= young && it.uE <= old)) continue;
                if (!keep && all && far && it.laag === 'personen' && it.belang < 4) continue;
                const near = all || (it.uS >= young && it.uE <= old);      // not only here because it is chosen
                const wide = all ? 1 : Math.max(1, (ax.frac(it.uE) - ax.frac(it.uS)) / (2 * BAND));
                out.push({ it, e: hasPlace.get(it) || null, near, score: it.belang - 0.3 * Math.log2(wide) });
            }
            return out.sort((p, q) => q.score - p.score);
        }
        // A historical period counts wherever its rough area touches the map view, not just at its point.
        const isPeriod = (it) => it.laag === 'tijdvak';
        function areaInView(e) {
            if (!e.area) return false;
            const { w, h } = size(main);
            return e.area.some((ring) => {
                const pts = ring.map((p) => toPx(main, p));
                let around = false;     // the middle of the view lies within the ring
                for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
                    const [x, y] = pts[i], [x2, y2] = pts[j];
                    if (x > 0 && x < w && y > 0 && y < h) return true;
                    if ((y > h / 2) !== (y2 > h / 2) && w / 2 < (x2 - x) * (h / 2 - y) / (y2 - y) + x) around = !around;
                }
                return around;
            });
        }
        // The list follows the map: zoomed in, only what lies in view.
        function inView(o, m) {
            if (!zoomed()) return true;
            if (o.e && isPeriod(o.it) && areaInView(o.e)) return true;
            const { w, h } = size(main), inside = (p) => { const [x, y] = toPx(main, p); return x > 0 && x < w && y > 0 && y < h; };
            const p = o.e && spot(o.e, m);
            return !!(p && inside(p));
        }

        // Items in the map's area, for "the time line follows the map". null = everything.
        let regionKey = '', region = null;
        function refreshRegion() {
            const on = zoomed() && follow;
            const key = on ? [main.x.toFixed(4), main.y.toFixed(4), main.k.toFixed(1), size(main).w, size(main).h, now && now.deep ? now.step : ''].join() : 'all';
            if (key === regionKey) return;
            regionKey = key;
            if (!on || !now) { region = null; return; }
            const { w, h } = size(main), inside = (p) => { const [x, y] = toPx(main, p); return x > 0 && x < w && y > 0 && y < h; };
            region = new Set();
            for (const e of placed) {
                const p = spot(e, now);
                if ((p && inside(p)) || (!now.deep && e.route && e.route.some((d) => d.some(inside))) || (isPeriod(e.it) && areaInView(e))) region.add(e.it);
            }
            // Periods without a place hold everywhere.
            for (const it of host.items()) if (isPeriod(it) && !hasPlace.has(it)) region.add(it);
        }

        // ------------------------------------------------------------ drawing
        const tint = (s) => { let n = 0; for (const ch of s) n = (n * 31 + ch.charCodeAt(0)) >>> 0; return c(`--rijk-${(n % 6) + 1}`); };
        // Without the items: the names of the realms, larger for larger ones. A name on the map keeps its place
        // before new ones, fades in and out and glides along, so playing stays calm.
        const shownNames = new Map();
        let namesAt = 0;
        const still = matchMedia('(prefers-reduced-motion: reduce)');
        function realmNames(g, m, mo, free, taken, text, quiet) {
            const wide = size(m).w, t = performance.now(), dt = Math.min(100, t - namesAt), ease = still.matches ? 1 : 1 - Math.exp(-dt / 110);
            namesAt = t;
            const big = new Map();      // largest part per name
            for (const s of mo.realms) { const n = realmName(s); if (realmPath(s).main && !big.has(n)) big.set(n, s); }
            const all = [...big].map(([n, s]) => ({ n, s, w: realmPath(s).main.w * m.k, old: (shownNames.get(n) || {}).on, me: s === over || s === realm }));
            all.sort((p, q) => q.me - p.me || q.w * (q.old ? 1.6 : 1) - p.w * (p.old ? 1.6 : 1));
            const want = new Set();
            for (const o of all) {
                const { x, y } = realmPath(o.s).main, l = shownNames.get(o.n) || { x, y, a: 0 };
                const fs = Math.round(Math.max(10, Math.min(15, 8 + Math.sqrt(o.w) * 0.5))), font = `${o.me ? 600 : 500} ${o.me ? Math.max(12, fs) : fs}px ${FONT}`;
                g.font = font;
                // Too wide for its land: two lines, split at the space nearest to the middle.
                let lines = [o.n], tw = g.measureText(o.n).width;
                if (tw > o.w * 0.9 && o.n.includes(' ')) {
                    const cut = [...o.n].map((ch, i) => (ch === ' ' ? i : -1)).filter((i) => i > 0).sort((p, q) => Math.abs(p - o.n.length / 2) - Math.abs(q - o.n.length / 2))[0];
                    lines = [o.n.slice(0, cut), o.n.slice(cut + 1)];
                    tw = Math.max(...lines.map((q) => g.measureText(q).width));
                }
                let [px, py] = toPx(m, [x, y]);
                const half = fs * 0.58 * lines.length;
                if (o.me) px = Math.max(tw / 2 + 6, Math.min(wide - tw / 2 - 6, px));
                const b = { x0: px - tw / 2 - 3, x1: px + tw / 2 + 3, y0: py - half, y1: py + half };
                if (!o.me && (tw > o.w * (o.old ? 1.6 : 1.3) + 18 || !free(b))) continue;
                taken.push(b); want.add(o.n);
                Object.assign(l, { tx: x, ty: y, font, on: true, me: o.me, tw, lines, size: fs }); shownNames.set(o.n, l);
            }
            let busy = false;
            for (const [n, l] of shownNames) {
                l.on = want.has(n);
                const goal = l.on ? 1 : 0;
                l.a += (goal - l.a) * ease; l.x += (l.tx - l.x) * ease; l.y += (l.ty - l.y) * ease;
                if (Math.abs(goal - l.a) < 0.02) l.a = goal;
                if (Math.hypot(l.tx - l.x, l.ty - l.y) * m.k < 0.3) { l.x = l.tx; l.y = l.ty; }
                if (!l.a && !goal) { shownNames.delete(n); continue; }
                if (l.a !== goal || l.x !== l.tx || l.y !== l.ty) busy = true;
                const [px, py] = toPx(m, [l.x, l.y]), x = l.me ? Math.max(l.tw / 2 + 6, Math.min(wide - l.tw / 2 - 6, px)) : px;
                g.globalAlpha = l.a * (quiet && !l.me ? 0.45 : 1); g.textAlign = 'center';
                l.lines.forEach((q, i) => text(x, py + (i - (l.lines.length - 1) / 2) * l.size * 1.12, q, l.font, c(l.me ? '--selectie' : '--tekst')));
            }
            g.globalAlpha = 1; g.textAlign = 'left';
            if (busy) update();
        }

        function draw(m, list, mo, framed) {
            const { w, h } = size(m), r = window.devicePixelRatio || 1, k = m.k;
            if (m.c.width !== Math.round(w * r) || m.c.height !== Math.round(h * r)) { m.c.width = Math.round(w * r); m.c.height = Math.round(h * r); }
            const g = m.c.getContext('2d');
            g.setTransform(r, 0, 0, r, 0, 0);
            g.fillStyle = c('--zee'); g.fillRect(0, 0, w, h);
            const news = head && !mo.bare && head.it, focus = host.hover() || host.selected() || news, picks = host.picks(), fe = focus && hasPlace.get(focus);
            const mine = new Set();     // realms of the item in focus
            if (focus) for (const s of mo.realms) if (realmItem(s) === focus) mine.add(s);
            if (realm && mo.realms.includes(realm)) mine.add(realm);
            if (mo.bare && over && mo.realms.includes(over)) mine.add(over);
            const quiet = (!!host.selected() && focus === host.selected() && !!fe) || (!!realm && mine.has(realm));   // only pointing at something dims nothing

            g.setTransform(k * r, 0, 0, k * r, (w / 2 - m.x * k) * r, (h / 2 - m.y * k) * r);
            g.save(); g.beginPath(); g.rect(-Math.PI, -9, 2 * Math.PI, 18); g.clip();
            const coast = mo.deep ? mo.coast : data.coast;
            if (coast) {
                g.fillStyle = c(mo.deep ? '--oerland' : '--land'); g.fill(coast, mo.deep ? 'nonzero' : 'evenodd');
                g.strokeStyle = c(mo.deep ? '--oerland-rand' : '--land-rand'); g.lineWidth = 0.7 / k; g.stroke(coast);
            }
            for (const s of mo.realms) {
                const on = mine.has(s), it = realmItem(s), { p } = realmPath(s);
                g.globalAlpha = on ? 0.6 : quiet ? 0.16 : mo.bare ? 0.5 : 0.34;
                g.fillStyle = on && it ? host.colour(it.laag) : tint(s.n); g.fill(p, 'evenodd');
                g.globalAlpha = on ? 0.9 : 0.5; g.strokeStyle = c(on ? '--selectie' : '--tekst-zacht'); g.lineWidth = (on ? 1.2 : 0.5) / k; g.stroke(p);
            }
            g.restore(); g.globalAlpha = 1;
            g.setTransform(r, 0, 0, r, 0, 0);

            const line = (pts, close) => { pts.forEach((p, i) => { const [x, y] = toPx(m, p); if (i) g.lineTo(x, y); else g.moveTo(x, y); }); if (close) g.closePath(); };
            if (!mo.deep) for (const e of list) {
                const on = e === fe;
                // A rough circle only for the item in focus, and only without a real territory.
                if (e.area && on && !mine.size) {
                    g.beginPath(); e.area.forEach((a) => line(a, true));
                    g.globalAlpha = 0.3; g.fillStyle = host.colour(e.it.laag); g.fill('nonzero');
                }
                if (e.route && on) {
                    g.beginPath(); e.route.forEach((d) => line(d));
                    g.globalAlpha = on ? 1 : quiet ? 0.15 : 0.4; g.strokeStyle = host.colour(e.it.laag); g.lineWidth = on ? 2.2 : 1.3; g.lineJoin = 'round';
                    g.setLineDash([5, 5]); g.stroke(); g.setLineDash([]);
                }
                g.globalAlpha = 1;
            }

            // The most important items: a dot with a name. The rest: small faint dots, so the land stays visible.
            const dots = [], top = [], max = w < 500 ? 12 : 25;
            for (const e of list) {
                const p = spot(e, mo);
                if (!p) continue;
                const [x, y] = toPx(m, p);
                if (x < 0 || x > w || y < 0 || y > h) continue;
                const d = { x, y, it: e.it, r: 1.8 };
                dots.push(d);
                if (picks.includes(e.it) || (top.length < max && !top.some((q) => Math.hypot(q.x - x, q.y - y) < 14))) { d.r = 2.6 + e.it.belang * 0.45; top.push(d); }
            }
            const taken = [];
            g.textBaseline = 'middle';
            for (const d of dots) {
                if (d.r > 1.8) continue;
                g.globalAlpha = quiet ? 0.2 : 0.4; g.fillStyle = host.colour(d.it.laag);
                g.beginPath(); g.arc(d.x, d.y, d.r, 0, 7); g.fill();
            }
            for (const d of top) {
                taken.push({ x0: d.x - d.r, x1: d.x + d.r, y0: d.y - d.r, y1: d.y + d.r, q: d });
                g.globalAlpha = quiet && d.it !== focus ? 0.45 : 1;
                g.beginPath(); g.arc(d.x, d.y, d.r, 0, 7);
                g.fillStyle = host.colour(d.it.laag); g.fill(); g.strokeStyle = c('--zee'); g.lineWidth = 1.5; g.stroke();
                if (picks.includes(d.it)) { g.beginPath(); g.arc(d.x, d.y, d.r + 3.5, 0, 7); g.strokeStyle = c('--selectie'); g.lineWidth = 1.2; g.stroke(); }
            }
            g.globalAlpha = 1; g.textAlign = 'left';
            const text = (x, y, s, font, colour) => {
                g.font = font; g.lineWidth = 3; g.strokeStyle = c('--kaart-schaduw'); g.lineJoin = 'round'; g.strokeText(s, x, y);
                g.fillStyle = colour; g.fillText(s, x, y);
            };
            if (framed) taken.push({ x0: 0, x1: 250, y0: 0, y1: 42 }, { x0: w - 50, x1: w, y0: 0, y1: 42 }, { x0: 0, x1: mo.note ? 230 : 0, y0: h - 30, y1: h });
            if (framed && player && !$('#w-titel').hidden) { const b = $('#w-titel'); taken.push({ x0: 0, x1: b.offsetLeft + $('#sp-jaar').offsetWidth + 8, y0: b.offsetTop, y1: h }); }
            const free = (b, q) => b.x0 > 2 && b.x1 < w - 4 && b.y0 > 2 && b.y1 < h - 2 && !taken.some((o) => (!q || o.q !== q) && o.x0 < b.x1 && o.x1 > b.x0 && o.y0 < b.y1 && o.y1 > b.y0);
            // Names get their place first, whatever has the focus: pointing at a dot never moves a name.
            const labels = [], names = new Set();
            for (const d of top) {
                const s = host.name(d.it), font = `500 12px ${FONT}`;
                g.font = font;
                const tw = g.measureText(s).width;
                for (const left of [false, true]) {
                    const x0 = left ? d.x - d.r - 5 - tw : d.x + d.r + 5, b = { x0, x1: x0 + tw, y0: d.y - 8, y1: d.y + 8 };
                    if (!free(b, d)) continue;
                    taken.push(b); names.add(s); labels.push({ b, y: d.y, s, font, it: d.it, left, colour: '--tekst', alpha: quiet ? 0.45 : 1 }); break;
                }
            }
            if (mo.bare) realmNames(g, m, mo, free, taken, text, quiet);
            else for (const s of mo.realms) {
                const { main: big } = realmPath(s);
                if (!big || big.w * k < 40) continue;
                const n = realmName(s), [x, y] = toPx(m, [big.x, big.y]), font = `italic 11px ${FONT}`;
                if (names.has(n)) continue;
                g.font = font;
                const tw = g.measureText(n).width, b = { x0: x - tw / 2, x1: x + tw / 2, y0: y - 7, y1: y + 7 };
                if (tw > big.w * k * 1.1 || !free(b)) continue;
                names.add(n); taken.push(b); labels.push({ b, y, s: n, font, colour: '--tekst-zacht', alpha: 1 });
            }
            // The item in focus gets a bolder name on the side where it already was; names under it step aside.
            const fp = fe && host.shown(focus) && spot(fe, mo);
            const focusFont = `600 ${focus === news ? 15 : 12}px ${FONT}`;
            let fb = null;
            if (fp) {
                const [x, y] = toPx(m, fp), s = host.name(focus), own = labels.find((l) => l.it === focus);
                g.font = focusFont;
                const tw = g.measureText(s).width, box = (left) => { const x0 = left ? x - 15 - tw : x + 15; return { x0, x1: x0 + tw, y0: y - 8, y1: y + 8 }; };
                const dot = dots.find((d) => d.it === focus);
                const left = own ? own.left : free(box(false), dot) ? false : free(box(true), dot) ? true : x + 15 + tw > w;
                fb = { x, y, s, x0: box(left).x0, x1: box(left).x1 };
            }
            for (const l of labels) {
                if (fb && (l.it === focus || (l.b.x0 < Math.max(fb.x1, fb.x + 10) && l.b.x1 > Math.min(fb.x0, fb.x - 10) && l.b.y0 < fb.y + 10 && l.b.y1 > fb.y - 10))) continue;
                g.globalAlpha = l.alpha; text(l.b.x0, l.y, l.s, l.font, c(l.colour));
            }
            g.globalAlpha = 1;
            if (fb) {
                const { x, y } = fb;
                g.beginPath(); g.arc(x, y, 5, 0, 7); g.fillStyle = host.colour(focus.laag); g.fill();
                g.beginPath(); g.arc(x, y, 9.5, 0, 7); g.strokeStyle = c('--selectie'); g.lineWidth = 1.3; g.stroke();
                // A headline comes in with a ring that spreads out once.
                const f = focus === news && playing && !still.matches ? (performance.now() - head.at) / 900 : 1;
                if (f < 1) { g.globalAlpha = 1 - Math.max(0, f); g.beginPath(); g.arc(x, y, 9.5 + 34 * Math.max(0, f), 0, 7); g.strokeStyle = host.colour(focus.laag); g.lineWidth = 2.5; g.stroke(); g.globalAlpha = 1; }
                text(fb.x0, y, fb.s, focusFont, c('--tekst'));
            }
            return dots;
        }

        // ------------------------------------------------------------ layout
        // The map keeps the shape of the world; the width that is left is the side panel, for the list
        // or, in the same place, the info and comparison panels. Too narrow: no side panel, the panels float as before.
        let shapeKey = '';
        // "Hele tijdvak" belongs to the list; without a list it sits on the map.
        function placeWhole(withList) {
            const b = $('#w-alles'), next = $(withList ? '#w-lijst-dicht' : '#w-lijstknop');
            if (b.nextElementSibling !== next) next.before(b);
        }
        const floats = (p) => loose.has(p.id) && !player;
        const docked = () => host.panels.concat(card).filter((p) => !p.hidden && !floats(p)).length;
        const besideList = (n, room) => n === 0 || room >= NAAST_LIJST + n * NAAST_PANEEL + 20 + n * 10;
        // Where the panels are: with the map, or over the time line. The button in their head switches.
        function housePanels(home, side) {
            for (const p of [...host.panels, card]) {
                const to = side && floats(p) ? host.home : home, b = p.querySelector('.zweef');
                if (p.parentElement !== to) to.append(p);
                if (!b) continue;
                b.hidden = !side || !!player;
                b.classList.toggle('los', floats(p));
                b.title = floats(p) ? host.t().wVast : host.t().wZweef; b.setAttribute('aria-label', b.title);
            }
        }
        const isTall = () => tall && !player && werk.clientWidth >= ZIJ_MIN;
        // By default wide enough for two columns in the list, as long as the time line keeps half the width.
        const tallShare = (W) => shareTall ?? (TWEE_KOLOMMEN <= W / 2 ? Math.max(STAND_NAAST, TWEE_KOLOMMEN / W) : STAND_NAAST);
        const columnWidth = (W) => Math.round(Math.max(340, Math.min(W - 380, tallShare(W) * W)));
        // Map on top in its own shape, the list or the panels below it, over the full height beside the time line.
        function layoutTall() {
            const W = werk.clientWidth - 13, H = werk.clientHeight, col = columnWidth(W);
            const panels = open ? docked() : 0, withList = besideList(panels, col);
            const height = Math.round(Math.min(H - 170, col / (2 * Math.PI) * (NOW_EDGE[1] - NOW_EDGE[0])));
            const key = ['staand', open, col, height, H, panels, right, withList, [...loose], host.lang()].join();
            if (key === shapeKey) return open;
            shapeKey = key;
            placeWhole(true);
            box.hidden = !open; divider.hidden = !open;
            werk.classList.toggle('met-kaart', open);
            box.style.height = ''; box.style.width = `${col}px`;
            box.classList.remove('rechts');
            $('#w-vak').style.width = `${col}px`; $('#w-vak').style.height = `${height}px`;
            side.hidden = !open;
            listBox.hidden = !withList;      // cannot be folded: that would free no useful room
            side.classList.toggle('naast', panels > 0 && withList);
            $('#w-lijstknop').hidden = true;
            side.classList.toggle('stapel', panels > 1 && col < panels * 270);
            housePanels(open ? side : host.home, open);
            host.layoutChanged();
            return open;
        }
        function layout() {
            const beside = isTall();
            werk.classList.toggle('staand', open && beside); werk.classList.toggle('rechts', right);
            divider.setAttribute('aria-orientation', beside ? 'vertical' : 'horizontal');
            if (beside) return layoutTall();
            box.style.width = '';
            const W = werk.clientWidth, H = werk.clientHeight - (player && !bar.hidden ? bar.offsetHeight : 13), shape = (NOW_EDGE[1] - NOW_EDGE[0]) / (2 * Math.PI);
            const height = Math.round(Math.max(120, !player ? Math.min(H - 130, share * H) : Math.min(H - 130, 0.68 * H, W < ZIJ_MIN ? W * shape : H)));
            const list = listOpen || !!player;
            const panels = open && W >= ZIJ_MIN ? docked() : 0;
            const withSide = open && W >= ZIJ_MIN && (list || panels > 0);
            const width = withSide ? Math.round(Math.min(W - (player ? 280 : 330), Math.max(420, height / shape))) : W;
            const room = W - width, withList = list && besideList(panels, room);
            const key = [open, height, width, withSide, panels, right, room, list, !!player, withList, [...loose], host.lang()].join();
            if (key === shapeKey) return withSide;
            shapeKey = key;
            box.hidden = !open; divider.hidden = !open || !!player;
            werk.classList.toggle('met-kaart', open);
            box.style.height = `${height}px`; $('#w-vak').style.height = '';
            box.classList.toggle('rechts', right);
            $('#w-vak').style.width = `${width}px`;
            side.hidden = !withSide;
            listBox.hidden = !withList;
            side.classList.toggle('naast', panels > 0 && withList);
            $('#w-lijstknop').hidden = list || W < ZIJ_MIN;
            placeWhole(list && W >= ZIJ_MIN);
            side.classList.toggle('stapel', panels > 1 && room < panels * 270);
            housePanels(withSide ? side : open ? werk : host.home, open && W >= ZIJ_MIN);
            host.layoutChanged();
            return withSide;
        }

        function render() {
            const withSide = layout();
            if (!open || !data) return;
            now = moment();
            if (player && !bar.hidden) fillBar();
            const { w, h } = size(main), key = `${w},${h},${now.deep}`;
            // A map that showed the whole world keeps doing so after a resize or a jump to deep time.
            if (key !== main.key) { if (main.whole) main.k = 0; main.key = key; }
            if (main.pending) { const p = main.pending; main.pending = null; main.x = p.x; main.y = p.y; main.k = p.span ? w / p.span : 0; }
            clamp(main); main.whole = main.k <= kMin(main) * 1.02;
            const before = region;
            refreshRegion();
            if (region !== before) host.regionChanged();
            const cur = current();
            now.bare = !showItems;       // without the items of the time line: room for the names of the realms
            const focus = host.hover() || (head && !now.bare && head.it), list = now.bare ? [] : cur.map((o) => o.e).filter(Boolean);
            if (focus && hasPlace.has(focus) && !list.includes(hasPlace.get(focus))) list.push(hasPlace.get(focus));
            groups = draw(main, list, now, true);
            if (withSide && !listBox.hidden) fillList(cur.filter((o) => o.near && !NO_PLACE.has(o.it.laag) && (o.e || !isPeriod(o.it)) && inView(o, now)).map((o) => o.it));
            $('#w-bron').textContent = now.note;
            $('#w-regioknop').hidden = now.deep; if (now.deep) $('#w-regios').hidden = true;
            $('#w-heel').hidden = main.whole;
            $('#w-volg').hidden = !zoomed();
            // Beside the time line, or above it with the list next to the map.
            $('#w-kant').textContent = isTall() ? host.t().wKant : host.t().wKantLijst;
        }
        function update() { if (!dirty) { dirty = true; requestAnimationFrame(() => { dirty = false; render(); }); } }

        // ------------------------------------------------------------ list: what happens around the line
        let listKey = '', listLast = 0, listTimer = 0, listMore = false;
        // "233 miljoen jaar geleden–66 miljoen jaar geleden" -> "233–66 miljoen jaar geleden"
        const short = (d) => d.replace(/^(.*?)( (?:miljoen |miljard |million |billion )?(?:jaar geleden|years ago))–(.*)\2$/, '$1–$3$2');
        const itemRow = (it, act) => {
            const b = button('w-item', '', act), dot = el('span', 'stip');
            dot.style.setProperty('--stip', host.colour(it.laag));
            b.append(dot, el('span', 'w-item-naam', host.name(it)), el('span', 'r-datum', short(host.date(it))));
            b.addEventListener('pointerenter', () => host.setHover(it)); b.addEventListener('pointerleave', () => host.setHover(null));
            b.item = it;
            return b;
        };
        const rough = (n) => n < 100 ? String(n) : `${Math.floor(n / 100) * 100}+`;   // 37, 100+, 200+
        // Under a list of n items: "Show more", or "Show less" with a note when even the long list is cut off.
        const moreButton = (n, on, act) => [
            ...(on && n > LIST_MAX ? [el('p', 'w-zacht', host.t().wRest(LIST_MAX, rough(n - LIST_MAX)))] : []),
            button('w-meer', on ? host.t().wMinder : host.t().wMeer(rough(n - LIST_TOP)), act)];
        function fillList(items) {
            // Calm while sliding or playing: at most a few refreshes per second.
            const wait = listLast + (playing ? 800 : 350) - performance.now();
            if (wait > 0) { clearTimeout(listTimer); listTimer = setTimeout(update, wait); mark(); return; }
            const show = items.slice(0, listMore ? LIST_MAX : LIST_TOP), all = whole && !player, title = all ? host.t().wAlles : host.t().wRond(now.label);
            const key = [host.lang(), title, listMore, items.length, ...show.map((it) => it.id)].join();
            if (key !== listKey) {
                listKey = key; listLast = performance.now();
                $('#w-lijst-kop').textContent = title;
                $('#w-lijst-boven').textContent = all ? host.t().wBelangrijk : host.t().wInDezeTijd;
                const m = listBox.querySelector('.w-rijen');
                m.replaceChildren(...show.map((it) => itemRow(it, () => { host.setHover(null); steady = true; host.select(it); steady = false; })));
                if (!show.length) m.append(el('p', 'w-zacht', host.t().wLeeg));
                const more = listBox.querySelector('.w-meervak');
                more.replaceChildren(...(items.length > LIST_TOP ? moreButton(items.length, listMore, () => { listMore = !listMore; listLast = 0; update(); }) : []));
            }
            mark();
        }
        // Pointing at a dot on the map lights up its line in the list.
        function mark() { const h = host.hover(), s = host.selected(); for (const b of listBox.querySelectorAll('.w-item')) { b.classList.toggle('aan', b.item === h); b.classList.toggle('gekozen', b.item === s); if (b.item === s) b.setAttribute('aria-current', 'true'); else b.removeAttribute('aria-current'); } }
        // ------------------------------------------------------------ card: a full ring, a realm, the sources
        function showCard(fill) {
            cardFill = fill;
            card.hidden = !fill;
            if (fill) { const m = card.querySelector('.paneel-midden'); m.replaceChildren(); m.scrollTop = 0; $('#w-paneel-kop').textContent = fill(m); }
            update();
        }
        function showRing(list) {
            realm = null;
            if (list.length === 1) { showCard(null); host.select(list[0]); return; }
            let more = false;
            const fill = (m) => {
                for (const it of list.slice(0, more ? LIST_MAX : LIST_TOP)) m.append(itemRow(it, () => { host.setHover(null); host.select(it); showCard(null); }));
                if (list.length > LIST_TOP) m.append(...moreButton(list.length, more, () => { more = !more; showCard(fill); }));
                return host.t().wPlek(list.length);
            };
            showCard(fill);
        }
        function showRealm(s) {
            const it = realmItem(s);
            if (it && host.shown(it)) { showCard(null); host.select(it); return; }
            host.select(null); realm = s;
            showCard((m) => {
                const x = host.t(), span = s.spans.find(([a, b]) => a <= now.year && b >= now.year) || s.spans[0];
                m.append(el('p', 'w-zacht', x.wRijk(T.formatYear(span[0]), T.formatYear(span[1]), (s.area * 1000).toLocaleString(host.lang() === 'nl' ? 'nl-NL' : 'en-GB'))));
                if (it) m.append(button('w-knop', x.wOpTijdlijn, () => { showCard(null); realm = null; host.choose(it); }));
                const a = el('a', '', x.wWiki);
                a.href = `https://en.wikipedia.org/wiki/${encodeURIComponent((s.w || s.n).replace(/ /g, '_'))}`; a.target = '_blank'; a.rel = 'noopener';
                const p = el('p'); p.append(a); m.append(p);
                return realmName(s);
            });
        }
        function showSources() {
            realm = null;
            showCard((m) => {
                const x = host.t(), link = (t, u) => { const a = el('a', '', t); a.href = u; a.target = '_blank'; a.rel = 'noopener'; return a; };
                const row = (label, ...parts) => { const p = el('p'); p.append(`${label}: `, ...parts); m.append(p); };
                const by = () => link('CC BY 4.0', 'https://creativecommons.org/licenses/by/4.0/');
                row(x.wBronGrens, link('Cliopatria', 'https://github.com/Seshat-Global-History-Databank/cliopatria'), ' (Seshat), ', by(), `, ${x.wVereenvoudigd}`);
                row(x.wBronOer, link('PaleoMAP PaleoCoastlines', 'https://zenodo.org/records/7994000'), ' (Kocsis & Scotese), ', by(), `, ${x.wVereenvoudigd}`);
                row(x.wBronKust, link('Natural Earth', 'https://www.naturalearthdata.com/'));
                row(x.wBronPlek, link('Wikidata', 'https://www.wikidata.org/'), ' · ', link('GPlates', 'https://www.gplates.org/'));
                m.append(el('p', 'w-zacht', x.wBronNoot));
                return x.wBronnen;
            });
        }

        // ------------------------------------------------------------ input
        const at = (e, cv) => { const b = cv.getBoundingClientRect(); return [e.clientX - b.left, e.clientY - b.top]; };
        // Dots under the pointer. A clear hit on a named dot is that item; between faint ones all that are near.
        const ringAt = (list, x, y) => {
            const near = list.map((q) => ({ q, d: Math.hypot(q.x - x, q.y - y) })).filter((o) => o.d < Math.max(8, o.q.r + 4));
            const hit = near.filter((o) => o.q.r > 1.8).sort((p, q) => p.d - q.d)[0];
            return hit && near.filter((o) => o.d < 5).length < 2 ? [hit.q.it] : near.map((o) => o.q.it);
        };
        const probe = document.createElement('canvas').getContext('2d');
        function realmAt(x, y) {
            const p = fromPx(main, x, y);
            return now ? now.realms.filter((s) => probe.isPointInPath(realmPath(s).p, p[0], p[1], 'evenodd')).pop() || null : null;   // smallest: sorted by size
        }
        function zoom(x, y, f) {
            flight++;
            const p = fromPx(main, x, y);
            main.k /= f; clamp(main);
            const q = fromPx(main, x, y);
            main.x += p[0] - q[0]; main.y += p[1] - q[1];
            moved();
        }
        const fingers = new Map();
        let start = null, spread = 0, pinch = null;
        const begin = ([x, y], click) => { start = { x, y, click, mx: main.x, my: main.y }; };
        main.c.addEventListener('pointerdown', (e) => {
            main.c.setPointerCapture(e.pointerId);
            const p = at(e, main.c);
            fingers.set(e.pointerId, p); spread = 0; flight++; stop();
            if (fingers.size === 1) begin(p, true);
        });
        main.c.addEventListener('pointermove', (e) => {
            const p = at(e, main.c);
            if (!fingers.has(e.pointerId)) {
                const r = ringAt(groups, ...p), s = now && now.bare && e.pointerType === 'mouse' ? realmAt(...p) : null;
                main.c.style.cursor = r.length || s ? 'pointer' : 'grab';
                if (s !== over) { over = s; update(); }
                host.setHover(r[0] || null);
                return;
            }
            fingers.set(e.pointerId, p);
            if (fingers.size === 2) {
                const [a, b] = [...fingers.values()], d = Math.hypot(a[0] - b[0], a[1] - b[1]) || 1;
                if (spread) zoom((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, spread / d);
                spread = d; start.click = false;
                return;
            }
            const dx = p[0] - start.x, dy = p[1] - start.y;
            if (start.click && Math.hypot(dx, dy) < 5) return;
            start.click = false; main.c.style.cursor = 'grabbing';
            main.x = start.mx - dx / main.k; main.y = start.my - dy / main.k;
            clamp(main); moved();
        });
        const release = (e) => {
            if (!fingers.delete(e.pointerId)) return;
            main.c.style.cursor = 'grab';
            if (fingers.size) { begin([...fingers.values()][0], false); return; }
            if (e.type !== 'pointerup' || !start.click) return;
            const p = at(e, main.c), r = ringAt(groups, ...p), s = r.length ? null : realmAt(...p);
            if (r.length) showRing(r);
            else if (s) showRealm(s);
            else { realm = null; showCard(null); host.select(null); }
        };
        main.c.addEventListener('pointerup', release);
        main.c.addEventListener('pointercancel', release);
        main.c.addEventListener('pointerleave', () => { if (!fingers.size) { if (over) { over = null; update(); } host.setHover(null); } });
        main.c.addEventListener('wheel', (e) => {
            e.preventDefault(); stop();
            if (pinch) return;           // Safari sends gesture events as well
            const d = e.deltaY * (e.deltaMode === 1 ? 16 : 1);
            zoom(...at(e, main.c), Math.exp(Math.max(-60, Math.min(60, d)) * (e.ctrlKey ? 0.01 : 0.003)));
        }, { passive: false });
        // Safari on a Mac: pinching on the trackpad comes as gesture events.
        main.c.addEventListener('gesturestart', (e) => { e.preventDefault(); if (!fingers.size) pinch = { s: 1 }; });
        main.c.addEventListener('gesturechange', (e) => { e.preventDefault(); if (pinch && !fingers.size) { zoom(...at(e, main.c), pinch.s / (e.scale || 1)); pinch.s = e.scale || 1; } });
        main.c.addEventListener('gestureend', (e) => { e.preventDefault(); pinch = null; });
        // Divider: drag, arrow keys, double-click for the default; dragged to the edge the map closes.
        let drag = null;
        divider.addEventListener('pointerdown', (e) => { drag = { share, shareTall, y: e.clientY, x: e.clientX }; divider.setPointerCapture(e.pointerId); divider.classList.add('sleept'); });
        divider.addEventListener('pointermove', (e) => {
            if (!drag || Math.abs(isTall() ? e.clientX - drag.x : e.clientY - drag.y) < 3 && !drag.on) return;
            drag.on = true;
            const b = werk.getBoundingClientRect(), y = e.clientY - b.top;
            if (isTall()) {
                const x = (right ? b.right - e.clientX : e.clientX - b.left) - 6;
                drag.close = x < 150;
                divider.classList.toggle('dicht', drag.close);
                shareTall = Math.max(340, Math.min(b.width - 393, x)) / (b.width - 13);
                update(); return;
            }
            drag.close = y < 70;
            divider.classList.toggle('dicht', drag.close);
            share = Math.max(120, Math.min(b.height - 143, y)) / (b.height - 13);
            update();
        });
        const dropped = () => {
            if (!drag) return;
            const { close, share: was, shareTall: wasTall } = drag;
            drag = null; divider.classList.remove('sleept', 'dicht');
            if (close) { share = was; shareTall = wasTall; setOpen(false); } else store();
        };
        divider.addEventListener('pointerup', dropped); divider.addEventListener('pointercancel', dropped);
        divider.addEventListener('dblclick', () => { if (isTall()) shareTall = null; else share = STAND; store(); update(); });
        divider.addEventListener('keydown', (e) => {
            const s = isTall() && { ArrowLeft: -0.04, ArrowRight: 0.04 }[e.key];
            if (s) { e.preventDefault(); e.stopPropagation(); shareTall = Math.max(0.25, Math.min(0.75, tallShare(werk.clientWidth - 13) + (right ? -s : s))); store(); update(); return; }
            if (isTall()) return;
            const d = { ArrowUp: -0.04, ArrowDown: 0.04 }[e.key];
            if (!d) return;
            e.preventDefault(); e.stopPropagation();
            share = Math.max(0.2, Math.min(0.85, share + d)); store(); update();
        });

        // ------------------------------------------------------------ buttons
        function setOpen(on) {
            open = on; store(); stop();
            $('#kaartknop').setAttribute('aria-pressed', String(open));
            if (!open) { realm = null; showCard(null); }
            render(); host.regionChanged(); host.changed();
            if (open && !data) {
                $('#w-melding').hidden = true;
                loading ??= loadData().catch((e) => {
                    console.warn(`Tijdkaart: ${e.message}`); loading = null;
                    $('#w-melding').textContent = host.t().wNiet; $('#w-melding').hidden = false;
                }).then(() => { if (data) { host.changed(); host.refreshInfo(); } });
            }
        }
        const toggle = (id, on) => $(id).setAttribute('aria-pressed', String(on));
        $('#kaartknop').addEventListener('click', () => { if (player) { player.wasOpen = true; closePlayer(); } setOpen(!open); });
        $('#w-grens').addEventListener('click', () => { borders = !borders; realm = null; toggle('#w-grens', borders); store(); update(); });
        $('#w-items').addEventListener('click', () => { showItems = !showItems; over = null; shownNames.clear(); toggle('#w-items', showItems); store(); update(); });
        $('#w-volg').addEventListener('click', () => { follow = !follow; toggle('#w-volg', follow); store(); moved(); });
        $('#w-kant').addEventListener('click', () => { right = !right; toggle('#w-kant', !right); store(); update(); });
        $('#w-heel').addEventListener('click', () => fly({ ...regionView(main, REGIOS[0]), y: main.y }));
        $('#w-naast').addEventListener('click', () => { tall = !tall; toggle('#w-naast', tall); store(); update(); });
        $('#w-bronnen').addEventListener('click', showSources);
        // Two small menus instead of rows of buttons.
        const MENUS = { '#w-regios': '#w-regioknop', '#w-opties': '#w-optieknop', '#sp-starts': '#sp-van' };
        const menu = (id, on) => { $(id).hidden = !on; $(MENUS[id]).setAttribute('aria-expanded', String(on)); };
        for (const [id, knob] of Object.entries(MENUS)) $(knob).addEventListener('click', () => { const on = $(id).hidden; Object.keys(MENUS).forEach((m) => menu(m, false)); menu(id, on); });
        // Every choice closes the menu; chosen with the keyboard (no detail), the focus goes back to its button.
        $('#w-opties').addEventListener('click', (e) => { if (!e.target.closest('button')) return; menu('#w-opties', false); if (!e.detail) $('#w-optieknop').focus(); });
        document.addEventListener('pointerdown', (e) => { for (const [id, knob] of Object.entries(MENUS)) if (!$(id).contains(e.target) && !$(knob).contains(e.target)) menu(id, false); });
        document.addEventListener('keydown', (e) => { if (e.key === 'Escape') Object.keys(MENUS).forEach((m) => menu(m, false)); });
        const setList = (on) => { listOpen = on; listLast = 0; store(); update(); };
        $('#w-lijst-dicht').addEventListener('click', () => { host.setHover(null); setList(false); });
        $('#w-lijstknop').addEventListener('click', () => setList(true));
        $('#w-alles').addEventListener('click', () => { whole = !whole; toggle('#w-alles', whole); listLast = 0; listMore = false; store(); update(); });
        for (const p of host.panels) p.querySelector('.zweef').addEventListener('click', () => { if (!loose.delete(p.id)) loose.add(p.id); store(); update(); });
        $('#w-paneel-sluit').addEventListener('click', () => { realm = null; host.setHover(null); showCard(null); });
        $('#w-speel').addEventListener('click', () => (playing ? stop() : player ? play() : openPlayer()));

        // ------------------------------------------------------------ player
        // Its own stage: map on top and large, the time line low below it, a bar in between. Time slides
        // past the reference line at the pace of tijd.js; the view follows that pace, so what passes moves at
        // the same speed over the screen in every age. Near the present the line itself goes on to the right.
        const IN_BEELD = 18;       // seconds of playing that fit in the time line
        const EINDE = 3;           // less than this many seconds left: ask where to begin
        let put = null;            // what the player last set: { a, b, ref, t }
        function playT() {
            const v = host.view();
            if (put && put.a === v.a && put.b === v.b && put.ref === ref) return put.t;
            return Math.pow(10, T.axis(v.a, v.b).uAt(ref));
        }
        const viewWidth = (t) => Math.min(T.pace(t) * IN_BEELD, Math.max(1.3 * t, 60));
        // Moment t under the line, in a view of this many years with the line at fraction f of them.
        function putAt(t, wide = viewWidth(t), f = 0.5) {
            const young = Math.max(T.T_MIN, t - wide * (1 - f));
            host.setView({ a: Math.log10(young + wide), b: Math.log10(young) });
            const v = host.view();
            ref = Math.max(0.005, Math.min(0.995, T.axis(v.a, v.b).frac(Math.log10(t))));
            put = { a: v.a, b: v.b, ref, t };
        }
        // Headlines: what begins while playing lights up on the map and stands under the large year (only there
        // when the items are off the map), one at a time. The weightiest beginnings choose their moment first;
        // the others fill the gaps between them.
        const KOP_RUIMTE = 2.4, KOP_MAX = 3.6;       // seconds between two headlines; seconds on show at most
        const NO_NEWS = new Set(['personen', 'tijdvak']);
        let plan = [], planned = 0;
        function planNews() {
            const all = [], room = KOP_RUIMTE * tempo;
            for (const it of host.items()) {
                if (it.eigen || NO_NEWS.has(it.laag) || it.belang < 2 || !host.known(it)) continue;
                const e = hasPlace.get(it);
                if (!zoomed() || inView({ it, e }, now)) all.push({ it, s: T.playSeconds(Math.pow(10, it.uS)), score: it.belang + (e ? 0.5 : 0) });
            }
            plan = [];
            for (const n of all.sort((p, q) => q.score - p.score)) if (!plan.some((o) => Math.abs(o.s - n.s) < room)) plan.push(n);
        }
        // The moment went from s0 to s (seconds of playing still to go).
        function news(s0, s, clock) {
            if (!planned || clock - planned > 1000) { planned = clock; planNews(); }      // layers, theme, map or pace may have changed
            const n = plan.find((o) => o.s < s0 && o.s >= s);
            if (n) head = { it: n.it, at: clock };
            else if (head && clock - head.at > KOP_MAX * 1000) head = null;
        }
        function play() {
            if (!player || !data) return;
            let t = playT(), last = performance.now();
            if (T.playSeconds(t) < 0.05) t = player.from;          // at the end: once more
            if (T.playSeconds(player.from) < EINDE) { menu('#sp-starts', true); return; }
            // From the view as it is, gliding to the one that goes with the pace.
            const v = host.view();
            let wide = Math.pow(10, v.a) - Math.pow(10, v.b), f = Math.max(0, Math.min(1, (Math.pow(10, v.a) - t) / wide)), s = T.playSeconds(t);
            menu('#sp-starts', false); head = null; planned = 0;
            const run = playing = {};      // truthy; a next run replaces it
            label(); host.select(null); showCard(null);
            const step = (clock) => {
                if (playing !== run) return;
                const dt = Math.min(0.1, Math.max(0, clock - last) / 1000), ease = 1 - Math.exp(-dt / 0.5); last = clock;
                const s0 = s;
                s = Math.max(0, s - dt * tempo); t = T.playMoment(s);
                wide *= Math.pow(viewWidth(t) / wide, ease); f += (0.5 - f) * ease;
                putAt(t, wide, f); headS = s;
                news(s0, s, clock);
                if (!s) { stop(); return; }
                requestAnimationFrame(step);
            };
            requestAnimationFrame(step);
        }
        function stop() { if (playing) { playing = false; label(); update(); } }
        // Begin at t: the bar runs from there to now.
        function begins(t) { stop(); player.from = t; putAt(t); play(); }
        // To the next or previous round year; how round depends on the pace.
        function hop(dir) {
            stop();
            const t = playT(), by = T.niceStep(Math.max(1, T.pace(t) * 0.8)), y = T.NOW - t;
            const to = (dir > 0 ? Math.floor(y / by) + 1 : Math.ceil((y - 0.4) / by) - 1) * by;
            putAt(Math.max(T.T_MIN, Math.min(1.38e10, T.NOW - to - 0.01)));
        }
        async function openPlayer() {
            if (player) return;
            const mine = player = { wasOpen: open, from: 0 };
            if (!open) setOpen(true);
            if (!data) await loading;
            if (player !== mine) return;
            if (!data) { player = null; return; }
            const t = playT();
            player.from = T.playSeconds(t) < EINDE ? T.T_MIN : t;
            bar.hidden = false; $('#w-titel').hidden = false; werk.classList.add('speelt'); document.body.classList.add('speelstand'); listLast = 0;
            render(); play();
        }
        function closePlayer() {
            const { wasOpen } = player;
            stop(); player = head = null; bar.hidden = true; $('#w-titel').hidden = true; werk.classList.remove('speelt'); document.body.classList.remove('speelstand'); menu('#sp-starts', false);
            if (ref > 0.9) ref = 0.5;      // the line went on to the present: back to the middle
            listLast = 0;
            if (wasOpen) host.changed(); else setOpen(false);
        }
        function fillBar() {
            const t = playT(), s = T.playSeconds(t), x = host.t();
            let all = T.playSeconds(player.from);
            if (s > all) { player.from = t; all = s; }           // moved to before the beginning
            const slider = $('#sp-schuif'), done = all ? 1 - s / all : 1;
            // Paused, the headline stays to be read and clicked, until the line moves.
            if (head && !playing && Math.abs(s - headS) > 0.05) head = null;
            const kop = $('#sp-kop');
            $('#sp-jaar').textContent = now.label;
            if (head) { kop.querySelector('span').textContent = host.name(head.it); kop.style.setProperty('--stip', host.colour(head.it.laag)); }
            kop.classList.toggle('aan', !!head); kop.disabled = !head;
            $('#sp-van').textContent = `${all < EINDE ? x.spKies : x.spVan(yearLabel(player.from))} ▾`;
            slider.value = String(Math.round(done * 1000)); slider.disabled = all < EINDE;
            slider.setAttribute('aria-valuetext', now.label);
        }
        const STARTS = ['oerknal', -3400, 1, 1000, 1500, 1800, 1900];
        function yearLabel(t) { const h = Math.floor(T.NOW - t); return t > 1.37e10 ? host.t().spOerknal : t > 12000 ? T.formatAgo(t) : T.formatYear(h < 1 ? h - 1 : h); }
        const startT = (y) => (y === 'oerknal' ? 1.38e10 : T.NOW - (y < 0 ? y + 1 : y) - 0.01);
        $('#sp-speel').addEventListener('click', () => (playing ? stop() : play()));
        $('#sp-kop').addEventListener('click', () => { if (head) { const { it } = head; stop(); host.select(it); } });
        $('#sp-sluit').addEventListener('click', closePlayer);
        $('#sp-tempo').addEventListener('click', () => { tempo = TEMPOS[(TEMPOS.indexOf(tempo) + 1) % TEMPOS.length]; label(); store(); });
        $('#sp-schuif').addEventListener('input', (e) => { stop(); putAt(T.playMoment(T.playSeconds(player.from) * (1 - e.target.value / 1000))); });
        // Moved with the mouse or a finger, the slider gives up the focus: otherwise the space bar or an arrow
        // draws a focus ring around it. Reached with Tab it keeps it.
        $('#sp-schuif').addEventListener('pointerdown', (e) => {
            const slider = e.currentTarget, done = () => { removeEventListener('pointerup', done); removeEventListener('pointercancel', done); setTimeout(() => slider.blur()); };
            addEventListener('pointerup', done); addEventListener('pointercancel', done);
        });
        function label() {
            for (const id of ['#w-speel', '#sp-speel']) { $(id).textContent = playing ? '❚❚' : '▶'; $(id).setAttribute('aria-label', playing ? host.t().wPauze : host.t().wSpeel); }
            $('#sp-tempo').textContent = tempo === 0.5 ? '½×' : `${tempo}×`;
        }
        function texts() {
            const x = host.t();
            $('#w-regios').replaceChildren(...REGIOS.map((r, i) => button('', x.wRegios[i], () => { menu('#w-regios', false); fly(regionView(main, r)); })));
            $('#w-regioknop').textContent = `${x.wRegio} ▾`;
            $('#sp-starts').replaceChildren(button('', x.spHier, () => begins(playT())), ...STARTS.map((y) => button('', yearLabel(startT(y)), () => begins(startT(y)))));
            label();
            if (cardFill) showCard(cardFill);
            update();
        }

        new ResizeObserver(update).observe(main.c);
        new ResizeObserver(update).observe(werk);
        toggle('#w-grens', borders); toggle('#w-items', showItems); toggle('#w-volg', follow); toggle('#w-naast', tall); toggle('#w-kant', !right); toggle('#w-alles', whole);

        return {
            start() { texts(); if (open) setOpen(true); else { toggle('#kaartknop', false); layout(); } },
            update, texts, stop,
            itemsChanged() { index(); update(); },
            isOpen: () => open && !!data,
            // Shortcut keys: space plays and pauses, the arrows hop, Escape leaves the player. False: not for the player.
            space() { if (playing) stop(); else if (player) play(); else openPlayer(); },
            playerOpen: () => !!player,
            hop(dir) { if (!player || bar.hidden) return false; hop(dir); return true; },
            escape() { if (!player) return false; if (Object.keys(MENUS).every((m) => $(m).hidden)) closePlayer(); return true; },
            // The play button sits inside the year label on the time line; app.js knows where that is.
            placePlay(x) { const b = $('#w-speel'); b.hidden = x === null; if (x !== null) b.style.left = `${Math.round(x)}px`; },
            // Reference line for the time line: null when the map is closed.
            line: () => (open && data ? { f: ref, label: moment().label } : null),
            setLine(f) { ref = Math.max(0.005, Math.min(0.995, f)); host.changed(); },
            // Filter for the lanes: null = all items
            region: () => (open ? region : null),
            placeOf: (it) => hasPlace.get(it) || null,
            selected(it) { if (it) { realm = null; if (open) refTo(it); if (!card.hidden) showCard(null); } update(); },
            // The time line is on its way to view v: put the line where the item will be.
            aim(it, v) { if (open) refTo(it, v); update(); },
            // An item asked for by search or a link lies outside the map: go there, or show the whole world.
            reveal(it) {
                if (!open || !data || !zoomed() || !region || region.has(it)) return;
                const e = hasPlace.get(it), p = e && now && spot(e, now);
                fly(p ? { x: p[0], y: p[1], k: main.k } : regionView(main, REGIOS[0]));
            },
            zoomTo(it) {
                const e = hasPlace.get(it), p = e && now && spot(e, now);
                if (p) fly({ x: p[0], y: p[1], k: Math.max(main.k, kMin(main) * (e.route || e.area || now.deep ? 2.5 : 7)) });
            },
            // Link: k=w (whole world) or k=lat,lon,width in degrees; p = place of the reference line in %
            hash() {
                if (!open) return [];
                let k = 'w';
                if (!main.whole) { const [la, lo] = unproj(main.x, main.y); k = `${la.toFixed(2)},${lo.toFixed(2)},${Number((size(main).w / main.k / rad).toPrecision(3))}`; }
                return [`k=${k}`, `p=${Math.round(ref * 1000) / 10}`];
            },
            fromHash(hash) {
                const p = hash.match(/[#&]p=([\d.]+)/), k = hash.match(/[#&]k=(w|(-?[\d.]+),(-?[\d.]+),([\d.]+))/);
                if (p) ref = Math.max(0.005, Math.min(0.995, Number(p[1]) / 100));
                if (!k) return;
                if (k[1] === 'w') main.pending = { x: 0, y: 0, span: 0 };
                else { const [x, y] = proj(Math.max(-80, Math.min(80, Number(k[2]))), Number(k[3])); main.pending = { x, y, span: Math.max(1, Number(k[4])) * rad }; }
                if (!open) { open = true; if (started) setOpen(true); }
            },
        };
    }
    let started = false;
    window.Wereld = { create: (host) => { const w = create(host), s = w.start; w.start = () => { started = true; s(); }; return w; }, parsePlaces };
})();
