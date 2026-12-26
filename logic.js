// Tower defence. Salesmen walk down the lane, and the colony talks them out of it.
export const W = 16, H = 10, DT = 1 / 30, WAVES = 12;
export const MAPS = [ { name: 'Shanti Colony', path: [[-1, 2], [4, 2], [4, 7], [9, 7], [9, 3], [13, 3], [13, 8], [16, 8]] }, { name: 'Green Park, Block B', path: [[-1, 8], [2, 8], [2, 1], [7, 1], [7, 8], [12, 8], [12, 4], [16, 4]] }, { name: 'The short lane', path: [[-1, 5], [5, 5], [5, 2], [11, 2], [11, 6], [16, 6]] } ];
// hit is how much patience one word costs the salesman, every is seconds between words
export const CREW = {
  sharma: { name: 'Sharma aunty', cost: 50, range: 2.6, hit: 9, every: 0.8, say: 'Asks one question after another. Cheap and quick.' },
  verma: { name: 'Verma uncle', cost: 90, range: 2.2, hit: 7, every: 1.3, wide: 1.4, say: 'Lectures everybody nearby about 1975.' },
  chai: { name: 'Chai didi', cost: 70, range: 2.4, hit: 2, every: 1.1, slow: 0.5, say: 'Gives them hot chai. They walk at half speed.' },
  sheru: { name: 'Sheru', cost: 110, range: 1.7, hit: 34, every: 1.5, say: 'A dog with opinions about trousers.' },
  colonel: { name: 'Colonel sahab', cost: 160, range: 5.2, hit: 62, every: 2.7, say: 'One shout from the balcony, across the whole colony.' },
};
export const FOES = { kapda: { name: 'Saree seller', hp: 40, v: 1.25, pay: 6 }, card: { name: 'Credit card boy', hp: 28, v: 2.3, pay: 6 }, bima: { name: 'Insurance agent', hp: 125, v: 0.95, pay: 11 }, pump: { name: 'Vacuum cleaner man', hp: 210, v: 0.8, pay: 16, thick: 4 }, cousin: { name: 'Cousin with a business plan', hp: 1250, v: 0.6, pay: 90, bite: 5 } };
export const cells = (m) => { const s = new Set(), p = MAPS[m].path; for (let i = 1; i < p.length; i++) { let [x, y] = p[i - 1]; const [a, b] = p[i]; for (;;) { s.add(`${x},${y}`); if (x === a && y === b) break; x += Math.sign(a - x); y += Math.sign(b - y); } } return s; };
export const long = (m) => MAPS[m].path.slice(1).reduce((n, q, i) => n + Math.abs(q[0] - MAPS[m].path[i][0]) + Math.abs(q[1] - MAPS[m].path[i][1]), 0);
export function where(m, d) { const p = MAPS[m].path; for (let i = 1; i < p.length; i++) { const l = Math.abs(p[i][0] - p[i - 1][0]) + Math.abs(p[i][1] - p[i - 1][1]); if (d <= l) { const u = d / l; return [p[i - 1][0] + (p[i][0] - p[i - 1][0]) * u + 0.5, p[i - 1][1] + (p[i][1] - p[i - 1][1]) * u + 0.5]; } d -= l; } const q = p.at(-1); return [q[0] + 0.5, q[1] + 0.5]; }
export function wave(n) { const o = [], put = (k, c, gap, at = 0) => { for (let i = 0; i < c; i++) o.push({ k, at: at + i * gap }); }; put('kapda', 5 + Math.floor(n * 1.6), 1.05); if (n >= 2) put('card', n * 2, 0.6, 4); if (n >= 4) put('bima', n - 2, 1.7, 3); if (n >= 6) put('pump', n - 4, 2.2, 6); if (n === 8) put('cousin', 1, 1, 8); if (n === 12) put('cousin', 3, 5, 5); return o.sort((a, b) => a.at - b.at); }
export const newGame = (map = 0) => ({ map, road: cells(map), len: long(map), cash: 190, doors: 15, wave: 0, on: false, line: [], foes: [], crew: [], t: 0, events: [], end: null, sent: 0 });
export const free = (g, x, y) => x >= 0 && y >= 0 && x < W && y < H && !g.road.has(`${x},${y}`) && !g.crew.some((c) => c.x === x && c.y === y);
export function hire(g, k, x, y) { const c = CREW[k]; if (g.end || !c || g.cash < c.cost || !free(g, x, y)) return false; g.cash -= c.cost; g.crew.push({ k, x, y, lv: 1, wait: 0, spent: c.cost, a: 0 }); g.events.push({ k: 'hire', x, y }); return true; }
export const stats = (c) => { const q = CREW[c.k]; return { ...q, hit: q.hit * [1, 1.8, 3.1][c.lv - 1], range: q.range + (c.lv - 1) * 0.35, every: q.every * [1, 0.92, 0.84][c.lv - 1] }; };
export const price = (c) => (c.lv >= 3 ? null : Math.round(CREW[c.k].cost * [0.9, 1.6][c.lv - 1]));
export function train(g, c) { const p = price(c); if (g.end || !p || g.cash < p) return false; g.cash -= p; c.spent += p; c.lv++; g.events.push({ k: 'train', x: c.x, y: c.y }); return true; }
export function sell(g, c) { g.crew.splice(g.crew.indexOf(c), 1); g.cash += Math.floor(c.spent * 0.7); }
export function send(g) { if (g.on || g.end) return false; g.wave++; g.on = true; g.t = 0; g.line = wave(g.wave); g.events.push({ k: 'wave', n: g.wave }); return true; }
function hurt(g, f, n) { const q = FOES[f.k]; f.hp -= Math.max(1, n - (q.thick ?? 0)); f.hurt = 0.2; if (f.hp <= 0 && !f.gone) { f.gone = true; g.cash += q.pay; g.sent++; g.events.push({ k: 'gone', foe: f.k, x: f.x, y: f.y, pay: q.pay }); } }
export function step(g) {
  if (g.end || !g.on) return g; g.t += DT; const grow = 1 + (g.wave - 1) * 0.11; while (g.line.length && g.line[0].at <= g.t) { const { k } = g.line.shift(), [x, y] = where(g.map, 0); g.foes.push({ k, d: 0, x, y, hp: FOES[k].hp * grow, max: FOES[k].hp * grow, slow: 0, hurt: 0 }); }
  for (const f of g.foes) { f.slow = Math.max(0, f.slow - DT); f.hurt = Math.max(0, f.hurt - DT); f.d += FOES[f.k].v * (f.slow > 0 ? f.by : 1) * DT; [f.x, f.y] = where(g.map, f.d); if (f.d >= g.len) { f.gone = true; g.doors = Math.max(0, g.doors - (FOES[f.k].bite ?? 1)); g.events.push({ k: 'bell', foe: f.k }); } }
  for (const c of g.crew) { c.wait -= DT; if (c.wait > 0) continue; const s = stats(c), X = c.x + 0.5, Y = c.y + 0.5, near = g.foes.filter((f) => !f.gone && Math.hypot(f.x - X, f.y - Y) <= s.range); if (!near.length) continue; const f = s.slow ? near.find((q) => q.slow < 0.3) ?? near[0] : near.reduce((a, b) => (b.d > a.d ? b : a)); c.wait = s.every; c.a = Math.atan2(f.y - Y, f.x - X); g.events.push({ k: 'talk', who: c.k, x: X, y: Y, X: f.x, Y: f.y }); if (s.slow) { f.slow = 1.6 + c.lv * 0.5; f.by = s.slow; } if (s.wide) for (const q of g.foes) { if (!q.gone && Math.hypot(q.x - f.x, q.y - f.y) <= s.wide) hurt(g, q, s.hit); } else hurt(g, f, s.hit); }
  g.foes = g.foes.filter((f) => !f.gone); if (!g.doors) { g.end = 'lost'; g.on = false; } else if (!g.line.length && !g.foes.length) { g.on = false; g.cash += 24 + g.wave * 4; g.events.push({ k: 'clear', n: g.wave }); if (g.wave >= WAVES) g.end = 'won'; } return g;
}
export const stars = (g) => (g.end !== 'won' ? 0 : g.doors >= 14 ? 3 : g.doors >= 8 ? 2 : 1);
