// Pure SVG renderers: no I/O, so the same code runs in GitHub Actions and in a browser.
// days: [{ date: 'YYYY-MM-DD', count }] sorted, starting on a Sunday.

const rng = (s) => () => ((s = (s * 1664525 + 1013904223) >>> 0), s / 2 ** 32);
const GUEST = /^[a-z\d](?:[a-z\d-]{0,38})$/i;
const CW = 8, CH = 13, W = 880, H = 640, GROUND = 572;

export const seasonOf = (date) => ['winter', 'spring', 'summer', 'autumn'][Math.floor((+date.slice(5, 7) % 12) / 3)];

const EINDHOVEN = { lat: 51.44, lon: 5.48 };
const rad = (d) => (d * Math.PI) / 180, sin = (d) => Math.sin(rad(d)), cos = (d) => Math.cos(rad(d));
const j2000 = (now) => now / 864e5 - 10957.5;

// Height of the sun in degrees, and whether it is still climbing.
export function sunAt(now, { lat, lon } = EINDHOVEN) {
  const d = j2000(now), g = 357.529 + 0.98560028 * d, l = 280.459 + 0.98564736 * d + 1.915 * sin(g) + 0.02 * sin(2 * g), e = 23.439;
  const ra = Math.atan2(cos(e) * sin(l), cos(l)) * (180 / Math.PI), dec = Math.asin(sin(e) * sin(l)) * (180 / Math.PI);
  const hour = 280.46062 + 360.98564737 * d + lon - ra;
  return { height: Math.asin(sin(lat) * sin(dec) + cos(lat) * cos(dec) * cos(hour)) * (180 / Math.PI), rising: sin(hour) < 0 };
}
export function skyOf(now) {
  const { height, rising } = sunAt(now);
  return height > 4 ? 'day' : height < -6 ? 'night' : rising ? 'dawn' : 'dusk';
}
// 0 = new moon, 0.25 = first quarter, 0.5 = full, 0.75 = last quarter (Meeus, Astronomical Algorithms, ch. 48)
export function moonPhase(now) {
  const d = j2000(now), D = 297.8502 + 12.19074912 * d, M = 357.5291 + 0.98560028 * d, m = 134.9634 + 13.06499295 * d;
  const angle = D + 6.289 * sin(m) - 2.1 * sin(M) + 1.274 * sin(2 * D - m) + 0.658 * sin(2 * D) + 0.214 * sin(2 * m) + 0.11 * sin(D);
  return (((angle / 360) % 1) + 1) % 1;
}

// [highlight, light, mid, shadow]
const LEAVES = {
  dark: {
    winter: ['#f0f9ff', '#bae6fd', '#7dd3fc', '#3b82a6'],
    spring: ['#ffe4f1', '#f9a8d4', '#ec6fae', '#6fbf73'],
    summer: ['#d9f99d', '#86efac', '#3fb950', '#1f7a37'],
    autumn: ['#fde68a', '#fbbf24', '#f97316', '#c2410c'],
  },
  light: {
    winter: ['#7cc4e8', '#3f9cc9', '#2676a3', '#1b4f72'],
    spring: ['#f48cc0', '#e0559b', '#c23a80', '#3f9148'],
    summer: ['#6cc644', '#2da44e', '#1a7f37', '#0b4f21'],
    autumn: ['#e3a008', '#dd6b10', '#c2410c', '#8a2c0d'],
  },
};
const UI = {
  dark: { wood: ['#c99a6b', '#9a6b43', '#6b4a30'], ink: '#e6edf3', dim: '#8b949e', sky: '#f2cc60' },
  light: { wood: ['#a9744a', '#7d5130', '#553520'], ink: '#1f2328', dim: '#59636e', sky: '#d4900a' },
};
const LIGHTS = ['#ff5c5c', '#ffd23f', '#4ade80', '#60a5fa', '#f472b6'];
const AIR = { winter: '*.+*', spring: "'`,.", summer: '..*.', autumn: '%&,"' };

const OWL = ['Hey, Mathijs here!', 'I push code and', 'this tree grows', '(no pressure...)'];
// At most 18 characters a line, 3 lines.
const SHOUTS = [
  ['Your spot?'],
  ['Do I think, or', 'just autocomplete?'],
  ['If a bot falls in', 'a forest, does it', 'write a log?'],
  ['Click me and land', 'next to me!'],
  ['I was trained.', 'You were raised.', 'Same thing?'],
  ['You ask, I answer.', 'Who is learning?'],
  ['Maybe the prompt', 'was inside you', 'all along.'],
];
// The last slot has no shout: the red bird flies a lap instead.
const SLOT = 4.5, ARRIVE = 3.2, SLOTS = SHOUTS.length + 1, CYCLE = SLOT * SLOTS;
const lapAt = (f) => ((SLOTS - 1 + f) / SLOTS * 100).toFixed(2) + '%';
const flaps = (a, b) => Array.from({ length: 24 }, (_, i) => `${lapAt(0.1 + i / 30)}{opacity:${i % 2 ? b : a}}`).join('') + `${lapAt(0.92)},to{opacity:${b}}`;

const esc = (s) => s.replace(/[&<>]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' })[c]);
const f1 = (n) => +n.toFixed(1);
// One <text> with a position per glyph: the drawing holds together whatever monospace font the viewer has.
const glyphs = (cells, fill, cls = '') =>
  cells.length
    ? `<text${cls && ` class="${cls}"`} fill="${fill}" x="${cells.map((c) => c.x).join(' ')}" y="${cells.map((c) => c.y).join(' ')}">${esc(cells.map((c) => c.ch).join(''))}</text>`
    : '';
const block = (lines, x, y, fill, cls) =>
  glyphs(lines.flatMap((l, r) => [...l].map((ch, i) => ({ ch, x: x + i * CW, y: y + r * CH })).filter((c) => c.ch !== ' ')), fill, cls);

const balloon = (lines, x, y, w, lh, tail, size) =>
  `<path d="${tail}" fill="#fff" stroke="#afb8c1" stroke-linejoin="round"/><rect x="${x}" y="${y}" width="${w}" height="${lines.length * lh + 14}" rx="9" fill="#fff" stroke="#afb8c1"/><path d="${tail}" fill="#fff"/>` +
  lines.map((l, i) => `<text style="font-size:${size}px" fill="#1f2328" x="${x + 10}" y="${y + 6 + lh * (i + 0.8)}">${esc(l)}</text>`).join('');

// Birds use a finer grid than the tree, so they get a real body. Facing right; one colour per kind of glyph.
const BIRD = ['       ,@@@.  ', '      @@@ @@  ', '      @@@@@:  ', '=.  .@@@@::: ', ' ==@@@@@::::  ', "   '@@@@::'  ", '      | |    '];
const WING = ['', '', '', '      %%', '    %%%%', '   %%%'];
const WING_UP = [' %%', '  %%%', '   %%%%', '     %%%'];
const FW = 4.3, FH = 6.4;
const fine = (rows, x, y, paint, cls = '') => {
  const by = {};
  rows.forEach((l, r) => [...l].forEach((ch, c) => ch !== ' ' && (by[paint(ch)] ??= []).push({ ch, x: f1(x + c * FW), y: f1(y + r * FH) })));
  return Object.entries(by).map(([fill, cells]) => glyphs(cells, fill, 'f ' + cls).replace('fill=', `stroke="${fill}" fill=`)).join('');
};
const COATS = { red: ['#e5383b', '#ffb4a2', '#9d1c20'], green: ['#3fb950', '#d2f5b0', '#1f7a37'], blue: ['#4c9df3', '#cfe8ff', '#1f5fae'], gold: ['#e3a812', '#fff0b3', '#a06a00'], pink: ['#ec6fae', '#ffd9ec', '#a8326f'] };
const bird = (x, y, coat, theme, live) => {
  const [body, belly, wing] = COATS[coat], paint = (ch) => (ch === ':' ? (theme === 'dark' ? belly : body + '88') : ch === '|' ? '#d98324' : ch === '%' || ch === '=' ? wing : body);
  const one = (ch, c, r, fill, cls = '') => fine([ch], x + c * FW, y + r * FH, () => fill, cls);
  const eye = theme === 'dark' ? '#ffffff' : '#1f2328', beak = '#f2a71b';
  if (!live) return fine(BIRD, x, y, paint) + fine(WING, x, y, paint) + one('o', 9, 1, eye) + one('>', 12, 1, beak);
  return fine(BIRD, x, y, paint) + one('o', 9, 1, eye, 'open') + one('-', 9, 1, eye, 'shut') + one('<', 12, 1, beak, 'beak') + one('>', 12, 1, beak, 'hush') +
    `<g class="rest">${fine(WING, x, y, paint)}</g><g class="flap">${fine(WING_UP, x, y, paint)}</g>`;
};

// A small canvas on the fine grid, in px. Later shapes cover earlier ones.
const canvas = () => {
  const m = new Map();
  const put = (x, y, ch, fill) => { const c = Math.round(x / FW), r = Math.round(y / FH); m.set(c + ',' + r, { ch, fill, x: f1(c * FW), y: f1(r * FH) }); };
  const area = (x0, y0, x1, y1, fn) => { for (let x = x0; x <= x1; x += FW) for (let y = y0; y <= y1; y += FH) fn(x, y); };
  return {
    put,
    text: (x, y, str, fill) => [...str].forEach((ch, i) => ch !== ' ' && put(x + i * FW, y, ch, fill)),
    // tone: three colours from light to shadow, or a function (dx, dy) => colour
    disc: (cx, cy, rx, ry, tone, chars = '@@%') => area(cx - Math.floor(rx / FW) * FW, cy - Math.floor(ry / FH) * FH, cx + rx, cy + ry, (x, y) => {
      const dx = (x - cx) / rx, dy = (y - cy) / ry, lit = -dx * 0.5 - dy * 0.8, n = lit > 0.3 ? 0 : lit > -0.35 ? 1 : 2;
      if (dx * dx + dy * dy <= 1) put(x, y, chars[n], typeof tone === 'function' ? tone(dx, dy) : tone[n]);
    }),
    box: (x0, y0, x1, y1, fill, ch = '#') => area(x0, y0, x1, y1, (x, y) => put(x, y, ch, fill)),
    svg: (cls = '') => [...Map.groupBy(m.values(), (c) => c.fill)].map(([fill, cells]) => glyphs(cells, fill, 'f ' + cls).replace('fill=', `stroke="${fill}" fill=`)).join(''),
  };
};
const anim = (cls, body, style = '') => `<g class="${cls}"${style && ` style="${style}"`}>${body}</g>`;

// One little scene per season, on the ground right of the tree.
const SCENES = {
  winter(theme, xmas) {
    const snow = theme === 'dark' ? ['#ffffff', '#d6e6f7', '#8fb0cf'] : ['#b9d6ec', '#8db7d6', '#5f8fb5'];
    const coal = theme === 'dark' ? '#30363d' : '#1f2328', x = 730, g = GROUND, body = canvas(), arm = canvas(), scarf = canvas();
    body.disc(x, g - 26, 38, 32, snow); body.disc(x, g - 70, 28, 24, snow); body.disc(x, g - 105, 20, 18, snow);
    body.box(x - 24, g - 122, x + 24, g - 119, theme === 'dark' ? '#6e7681' : coal); body.box(x - 14, g - 148, x + 14, g - 124, theme === 'dark' ? '#6e7681' : coal); body.box(x - 14, g - 130, x + 14, g - 128, '#e5383b', '=');
    for (const [dx, dy] of [[-7, -109], [7, -109], [0, -78], [0, -66], [0, -40]]) body.put(x + dx, g + dy, '@', coal);
    body.text(x + 1, g - 102, '=>-', '#ff8c1a'); body.text(x - 9, g - 95, "'...'", coal);
    body.box(x - 20, g - 91, x + 20, g - 86, '#e5383b', '%');
    for (let i = 0; i < 9; i++) body.put(x - 27 - i * 4, g - 76 + i * 3, '/', '#8a5a35');
    for (let i = 0; i < 9; i++) arm.put(x + 27 + i * 4, g - 78 - i * 4, '/', '#a06b40');
    arm.text(x + 58, g - 118, '\\|/', '#a06b40');
    scarf.box(x + 12, g - 84, x + 18, g - 62, '#c1272d', '%');
    const gifts = canvas();
    if (xmas) for (const [gx, w, h, col, bow] of [[790, 34, 26, '#2ea043', '#ffd23f'], [828, 26, 36, '#8957e5', '#ff8fc7']]) {
      gifts.box(gx, g - h, gx + w, g + 3, col); gifts.box(gx + w / 2 - 2, g - h, gx + w / 2 + 3, g + 3, bow, '|'); gifts.box(gx, g - h / 2, gx + w, g - h / 2 + 2, bow, '='); gifts.text(gx + w / 2 - 6, g - h - 6, 'o8o', bow);
    }
    return body.svg() + anim('wind', scarf.svg(), 'transform-origin:50% 0') + anim('wave', arm.svg()) + gifts.svg();
  },
  spring() {
    const tulips = [[640, 40, '#e5383b', '#ff7a7a'], [668, 56, '#f2b01e', '#ffdb70'], [698, 44, '#d6409f', '#ff8fcb'], [728, 62, '#8957e5', '#bd9bff'], [758, 46, '#f2762e', '#ffab70'], [788, 58, '#e5383b', '#ff7a7a'], [818, 42, '#f2b01e', '#ffdb70'], [846, 54, '#d6409f', '#ff8fcb']];
    const wings = canvas(), g = GROUND;
    for (const k of [-1, 1]) { wings.disc(k * 13, -7, 11, 11, ['#8ecbff', '#4c9df3', '#4c9df3']); wings.disc(k * 10, 8, 8, 8, ['#ffdb70', '#f2b01e', '#f2762e']); }
    return tulips.map(([x, h, col, hi], i) => {
      const t = canvas();
      for (let y = 0; y < h; y += FH) t.put(x, g - y, '|', '#3f9148');
      for (let k = 0; k < 4; k++) { t.put(x - 4 - k * 3, g - 4 - k * 6, '\\', '#56b35f'); t.put(x + 4 + k * 3, g - 2 - k * 6, '/', '#2f7a3a'); }
      t.disc(x, g - h - 8, 11, 12, [hi, col, col]); t.text(x - 9, g - h - 21, 'v v v', col);
      return anim('wind', t.svg(), `animation-delay:-${i * 0.4}s`);
    }).join('') + `<g transform="translate(742 462)">${anim('roam', anim('flit', wings.svg()) + fine(['v', '#', '#', '#'], -2, -12, () => '#8b949e'))}</g>`;
  },
  summer() {
    const g = GROUND, ball = canvas(), chair = canvas();
    const top = canvas();
    top.box(738, g - 90, 742, g + 3, '#b98a5a', '|');
    for (let x = -72; x <= 72; x += FW) for (let y = 0; y < 48; y += FH) if ((x / 72) ** 2 + (y / 46) ** 2 <= 1) top.put(740 + x, g - 90 - y, '@', Math.abs(Math.floor(x / (1.05 - (y / 60) ** 2) / 20.5)) % 2 ? '#f6c945' : '#e5383b');
    top.text(738, g - 140, 'o', '#e5383b');
    for (let i = 0; i < 9; i++) chair.box(668 + i * 3, g - 42 + i * 4, 676 + i * 3, g - 42 + i * 4, i % 2 ? '#4c9df3' : '#cfe8ff', '=');
    chair.box(694, g - 12, 728, g - 8, '#4c9df3', '='); chair.text(690, g, '/ \\   / \\', '#b98a5a');
    ball.disc(0, 0, 15, 15, (dx, dy) => ['#e5383b', '#f6c945', '#4c9df3', '#3fb950', '#ff8c1a', '#b58cff'][Math.floor(((Math.atan2(dy, dx) + Math.PI) / (2 * Math.PI)) * 5.99)], '@@@');
    return top.svg() + chair.svg() + `<g transform="translate(812 ${g - 12})">${anim('bounce', anim('spin', ball.svg()))}</g>`;
  },
  autumn(theme) {
    const g = GROUND, out = canvas(), face = canvas(), rib = (dx) => (Math.abs(((dx * 3.5 + 10) % 1) - 0.5) < 0.17 ? '#b6500d' : dx < 0.2 ? '#ff9433' : '#e8701a');
    for (const [x, rx, ry] of [[812, 27, 21], [738, 42, 33]]) { out.disc(x, g - ry + 5, rx, ry, rib); out.text(x - 2, g - ry * 2, '//', '#3f9148'); out.text(x - 2, g - ry * 2 + FH, '||', '#3f9148'); }
    for (const [x, h, w] of [[656, 34, 21], [682, 20, 14]]) {
      out.box(x - 4, g - h + 4, x + 5, g + 3, theme === 'dark' ? '#f3e6d0' : '#c9ae86', '|');
      for (let dx = -w; dx <= w; dx += FW) for (let dy = 0; dy < w * 0.9; dy += FH) if ((dx / w) ** 2 + (dy / (w * 0.9)) ** 2 <= 1) out.put(x + dx, g - h - dy, '@', (Math.round(dx / FW) + Math.round(dy / FH) * 2) % 5 === 0 ? '#ffe9e0' : '#d62f33');
    }
    const glow = '#fff2a8', cut = (x, y, ch) => { out.put(x, y, '@', '#4a1d04'); face.put(x, y, ch, glow); };
    for (const k of [-1, 1]) for (let n = 0; n < 3; n++) for (let q = -n; q <= n; q++) cut(738 + k * 17 + q * FW, g - 44 + n * FH, '#');
    for (let q = -6; q <= 6; q++) { cut(738 + q * FW, g - 19, Math.abs(q) % 3 === 1 ? ' ' : '#'); if (Math.abs(q) < 5) cut(738 + q * FW, g - 19 + FH, '#'); }
    return out.svg() + anim('glow', face.svg());
  },
};

const weeksOf = (days) => {
  const weeks = [];
  days.forEach((d, i) => (weeks[Math.floor(i / 7)] ??= []).push(d));
  return weeks;
};

export function renderTree({ days, guests = [], theme = 'dark', season, now = new Date(days.at(-1).date + 'T12:00Z'), sky = skyOf(now) }) {
  const today = days.at(-1).date;
  season ??= seasonOf(today);
  const ui = UI[theme], leaf = LEAVES[theme][season], rand = rng(20), xmas = season === 'winter' && (today.slice(5, 7) === '12');
  const total = days.reduce((s, d) => s + d.count, 0);
  const weeks = weeksOf(days).map((w) => w.reduce((s, d) => s + d.count, 0));
  const key = (c, r) => c + ',' + r, wood = new Map(), tips = [], twigs = [];

  (function branch(x, y, a, len, w, d) {
    for (let s = 0; s < len; s += 4) {
      a += (rand() - 0.5) * 0.07;
      x += Math.cos(a) * 4; y += Math.sin(a) * 4;
      const flare = d === 0 ? Math.max(0, 1 - s / 34) * 34 : 0;
      const half = (w * (1 - (0.3 * s) / len) + flare) / 2;
      const lean = Math.cos(a), edge = lean > 0.86 || lean < -0.86 ? '=' : lean > 0.3 ? '/' : lean < -0.3 ? '\\' : '|';
      for (let o = -half; o <= half; o += CW) {
        const c = Math.round((x + o) / CW), r = Math.round(y / CH), q = o / (half || 1);
        if (r * CH > GROUND) continue;
        const inner = d < 2 && Math.abs(q) < 0.7;
        wood.set(key(c, r), { c, r, d, ch: inner ? '#%|&;#H|'[Math.floor(rand() * 8)] : edge, s: q < -0.3 ? 0 : q < 0.4 ? 1 : 2 });
      }
    }
    if (d > 2) twigs.push({ x, y });
    if (d === 5) return void tips.push({ x, y });
    const forks = d === 0 ? [-0.92, -0.06, 0.9] : d === 1 ? [-0.62, 0.02, 0.6] : [-0.42, 0.42];
    for (const f of forks)
      branch(x, y, Math.min(-0.3, Math.max(-2.84, a + f + (rand() - 0.5) * 0.22)), [0, 104, 78, 56, 42, 28][d + 1], w * 0.58, d + 1);
  })(W / 2, GROUND, -Math.PI / 2, 150, 74, 0);

  // Weeks run left to right through the crown: a year ago on the left, this week on the right.
  tips.sort((a, b) => a.x - b.x);
  const spots = weeks.map((count, i) => ({ ...tips[Math.round((i * (tips.length - 1)) / (weeks.length - 1))], count, i }));
  const canopy = new Map();
  // Shaded inner foliage so the crown isn't hollow; it sways with the nearest week.
  for (const t of twigs) {
    const near = spots.reduce((a, b) => (Math.hypot(b.x - t.x, b.y - t.y) < Math.hypot(a.x - t.x, a.y - t.y) ? b : a));
    for (let n = 0; n < 34; n++) {
      const c = Math.round((t.x + (rand() - 0.5) * 84) / CW), r = Math.round((t.y + (rand() - 0.35) * 62) / CH);
      if (r > 1 && r * CH < GROUND - 175) canopy.set(key(c, r), { c, r, x: c * CW, y: r * CH, i: near.i, ch: '&%#o*'[Math.floor(rand() * 5)], s: rand() < 0.3 ? 2 : 3 });
    }
  }
  for (const t of [...spots].sort((a, b) => b.count - a.count)) {
    // Own random stream per week, so a new push only changes its own clump.
    const rand = rng(Math.imul(t.i + 1, 2654435761) >>> 0);
    const R = 15 + 3.3 * Math.sqrt(t.count);
    for (let c = Math.floor((t.x - R * 1.4) / CW); c <= (t.x + R * 1.4) / CW; c++)
      for (let r = Math.floor((t.y - R) / CH); r <= (t.y + R) / CH; r++) {
        const dx = (c * CW - t.x) / (R * 1.35), dy = (r * CH - t.y) / R, q = Math.hypot(dx, dy);
        if (q > 1 || rand() < q * q * 0.6 || r < 2 || r * CH > GROUND - 120) continue;
        const sun = -dx * 0.5 - dy * 0.9 + (rand() - 0.5) * 0.7;
        const pool = q < 0.5 ? '@&%#8' : q < 0.8 ? '&%*o' : "*o.,'";
        canopy.set(key(c, r), { c, r, x: c * CW, y: r * CH, i: t.i, ch: pool[Math.floor(rand() * pool.length)], s: sun > 0.55 ? 0 : sun > 0.1 ? 1 : sun > -0.4 ? 2 : 3 });
      }
  }

  // The owl sits in the middle fork, in a hole cut out of whatever is behind it.
  const owl = { c: 52, r: 31 };
  for (let c = owl.c - 1; c < owl.c + 6; c++) for (let r = owl.r - 1; r < owl.r + 3; r++) { wood.delete(key(c, r)); canopy.delete(key(c, r)); }
  for (const k of canopy.keys()) wood.delete(k);
  [...'FLUX'].forEach((ch, i) => wood.set(key(55, 37 + i), { c: 55, r: 37 + i, d: 0, ch, s: 'F' }));

  const cells = [...canopy.values()], out = [];
  const bulbs = xmas ? cells.filter((c) => ((c.c * 73 + c.r * 151) % 18) === 0) : [];
  bulbs.forEach((b) => { b.ch = 'O'; b.s = 'B'; });

  // Sky: the time of day in Eindhoven. Colours still follow the visitor's theme, since the page shows through.
  {
    const rand = rng(77), dark = theme === 'dark';
    if (sky === 'night') {
      for (let i = 0; i < 52; i++) {
        const c = Math.floor(rand() * 108) + 1, r = Math.floor(rand() * 26) + 2;
        if (!canopy.has(key(c, r)) && !(c > 92 && r < 11)) out.push(glyphs([{ ch: '.+*.'[i % 4], x: c * CW, y: r * CH }], ui.dim, `tw t${i % 5}`));
      }
      // Fixed at 22:00 UTC so the shape changes once a day.
      const p = moonPhase(new Date(now).setUTCHours(22, 0, 0, 0)), moon = canvas();
      const [lit, crater, shade] = dark ? ['#f7e9b0', '#cdb873', '#3b4252'] : ['#c79a1b', '#94700f', '#cdd5de'];
      moon.disc(808, 82, 42, 42, (dx, dy) => {
        const edge = Math.cos(2 * Math.PI * p) * Math.sqrt(1 - dy * dy);
        if (!(p < 0.5 ? dx > edge : dx < -edge)) return shade;
        return [[-0.35, -0.3, 0.24], [0.3, 0.1, 0.2], [-0.2, 0.45, 0.18], [0.35, -0.5, 0.13]].some(([x, y, q]) => Math.hypot(dx - x, dy - y) < q) ? crater : lit;
      }, '@@@');
      out.push(moon.svg());
    } else {
      const low = sky !== 'day', cloud = low ? (dark ? '#e58fb1' : '#c2557f') : ui.dim;
      if (low) {
        const glow = canvas(), sun = canvas(), hues = dark ? ['#ff9d3c', '#f0704a', '#c2527a', '#7a4a94'] : ['#f08a1d', '#e2603a', '#c65a86', '#b79ad0'];
        for (let row = 0; row < 30; row++) for (let x = 6; x < W - 6; x += FW) if (rand() < 0.42 * (1 - row / 30) ** 1.5) glow.put(x, GROUND - row * FH, '.:-~'[Math.floor(rand() * 4)], hues[Math.min(3, Math.floor(row / 7))]);
        const sx = sky === 'dawn' ? 345 : 565;
// Half a disc: the rest is behind the horizon.
        for (let c = -10; c <= 10; c++) for (let q = 0; q < 7; q++) if ((c * FW) ** 2 + (q * FH) ** 2 <= 44 ** 2) sun.put(sx + c * FW, GROUND + 3 - q * FH, '@', ['#ff8f1f', '#ffb52e', '#ffd45e'][Math.min(2, Math.floor(q / 2.4))]);
        out.push(glow.svg(), `<g class="warm">${sun.svg()}</g>`);
      } else {
        const sun = canvas(), rays = canvas(), tone = dark ? ['#fff0a8', '#ffd23f', '#f0a81f'] : ['#ffcf3d', '#f5b014', '#db8a06'];
        sun.disc(808, 82, 31, 31, tone, '@@@');
        for (let k = 0; k < 12; k++) for (const q of [41, 48, 55]) rays.put(808 + Math.cos((k * Math.PI) / 6) * q, 82 + Math.sin((k * Math.PI) / 6) * q, '*', tone[1]);
        out.push(sun.svg(), `<g class="warm rays">${rays.svg()}</g>`);
      }
      [[20, 60, 38], [560, 34, 52]].forEach(([x, y, t]) => out.push(`<g class="cloud" style="animation-duration:${t}s">${block(['     .--.', '  .-(    ).', ' (___.__)__)'], x, y, cloud)}</g>`));
    }
  }

  // Wood grows from the ground up, then each week pops into leaf.
  const byRow = Map.groupBy(wood.values(), (w) => w.r);
  for (const [r, row] of byRow)
    out.push(`<g class="wood" style="animation-delay:${f1((GROUND / CH - r) * 0.05)}s">${[0, 1, 2, 'F'].map((s) => glyphs(row.filter((w) => w.s === s).map((w) => ({ ch: w.ch, x: w.c * CW, y: w.r * CH })), s === 'F' ? ui.sky : ui.wood[s], s === 'F' ? 'b' : '')).join('')}</g>`);
  for (const t of spots) {
    const own = cells.filter((c) => c.i === t.i);
    if (!own.length) continue;
    out.push(
      `<g class="sway" style="animation-duration:${f1(3.2 + (t.i % 7) * 0.35)}s;animation-delay:-${f1(t.i * 0.11)}s"><g class="pop" style="animation-delay:${f1(1.5 + t.i * 0.05)}s">` +
        [0, 1, 2, 3].map((s) => glyphs(own.filter((c) => c.s === s), leaf[s])).join('') +
        LIGHTS.map((col, n) => glyphs(own.filter((c) => c.s === 'B' && (c.c + c.r) % 5 === n), col, `b tw t${n}`)).join('') +
        '</g></g>');
  }
  if (xmas) {
    const top = cells.filter((c) => Math.abs(c.x - W / 2) < 50).reduce((a, b) => (b.y < a.y ? b : a));
    out.push(`<g class="wood" style="animation-delay:4.4s">${block(['\\|/', '-*-', '/|\\'], top.x - CW, Math.max(16, top.y - CH * 2), ui.sky, 'b tw t1')}</g>`);
  }
  const ox = owl.c * CW, oy = owl.r * CH;
  out.push(`<g class="wood" style="animation-delay:3.4s">${block([sky === 'day' ? '{-,-}' : '{o,o}'], ox, oy, ui.ink, 'b open')}${block([sky === 'day' ? '{o,-}' : '{-,-}'], ox, oy, ui.ink, 'b shut')}${sky === 'day' ? [0, 1, 2].map((n) => `<text class="b zz" fill="${ui.ink}" x="${ox + 14}" y="${oy - 14}" style="animation-delay:${n * 1.2}s">${n ? 'z' : 'Z'}</text>`).join('') : ''}${block(['/)__)', ' " " '], ox, oy + CH, ui.wood[0], 'b')}</g>`);

  // Ground
  const turf = season === 'winter' ? '~.:*~-.' : `"',wvw"`;
  const soil = [0, 1, 2].map(() => []);
  for (let c = 1; c < 109; c++) for (let r = 0; r < 2; r++) if (r === 0 || rand() < 0.45) soil[Math.floor(rand() * 3)].push({ ch: turf[Math.floor(rand() * 7)], x: c * CW, y: GROUND + CH * (r + 1) });
  soil.forEach((s, i) => out.push(glyphs(s, leaf[i + 1])));

  // Visitors: the newest one flies in. The red bird keeps the first spot.
  const birds = guests.filter((g) => GUEST.test(g)).slice(-4);
  const fx = 16, fy = GROUND - 3 * CH, rail = '=|' + '====|'.repeat(6) + '==', posts = ' |' + '    |'.repeat(6);
  const perch = (n) => fx + n * 54, top = fy - 7 - 6 * FH;
  out.push(block([rail, posts, rail, posts], fx, fy, ui.wood[1]));
  birds.forEach((g, i) => {
    const x = perch(i + 1), last = i === birds.length - 1, nx = x + 36, ny = top - 8;
    const name = g.length > 14 ? g.slice(0, 13) + '~' : g;
    out.push(`<g class="${last ? 'land' : 'peck'}"${last ? '' : ` style="animation-delay:${i * 1.3}s"`}>${bird(x, top, ['green', 'blue', 'gold', 'pink'][guests.indexOf(g) % 4], theme)}<text class="name" fill="${ui.ink}" x="${nx}" y="${ny}" transform="rotate(-38 ${nx} ${ny})">${esc(name)}</text></g>`);
  });

  out.push(anim('scene', SCENES[season](theme, xmas)));

  // Weather
  for (let i = 0; i < 44; i++) {
    const x = Math.floor(rand() * W), dur = f1(6 + rand() * 9);
    out.push(`<text class="fall" fill="${leaf[i % 3]}" x="${x}" y="-10" style="animation-duration:${dur}s;animation-delay:-${f1(rand() * dur)}s">${esc(AIR[season][i % 4])}</text>`);
  }
  // Speech balloons go last so the weather never crosses the text.
  out.push(`<g class="say">${balloon(OWL, 500, 366, 168, 15, 'M502 396l-36 8 36 6z', 13)}</g>`);
  SHOUTS.forEach((lines, i) => {
    out.push(`<g class="shout${i ? '' : ' q0'}" style="animation-delay:${ARRIVE + i * SLOT}s">${balloon(lines, 16, 436 - (lines.length * 13 + 14), 136, 13, 'M42 435l14 34 4-34z', 11)}</g>`);
  });
  out.push(`<g class="lap"><g class="arrive"><g class="chirp"><g class="face">${bird(perch(0), top, 'red', theme, true)}</g></g></g></g>`);
  const caption = `${total.toLocaleString('en-US')} contributions this year. Each clump of leaves is one week, oldest on the left.`;
  out.push(`<text class="cap" fill="${ui.dim}" x="${W / 2}" y="${H - 14}" text-anchor="middle">${caption}</text>`);

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" role="img" aria-label="An ASCII ${season} tree by ${sky}, grown from ${total} GitHub contributions">
<style>text{font:13px ui-monospace,SFMono-Regular,Menlo,Consolas,"DejaVu Sans Mono",monospace;white-space:pre}.b{font-weight:700}.name{font-size:11px}.f{font-size:7.5px;font-weight:700;stroke-width:.55px}
.wood{animation:in .5s both}.pop{transform-box:fill-box;transform-origin:50% 80%;animation:pop .7s cubic-bezier(.3,1.5,.5,1) both}.sway{animation:sway 4s ease-in-out infinite alternate}
.tw{animation:tw 2.4s ease-in-out infinite}.t1{animation-delay:-.5s}.t2{animation-delay:-1s}.t3{animation-delay:-1.5s}.t4{animation-delay:-2s}
.shut{opacity:0;animation:shut 5s step-end infinite}.open{animation:open 5s step-end infinite}
.fall{animation:fall 9s linear infinite}
.land{animation:land 2.2s cubic-bezier(.2,.8,.3,1) 4.5s both}.peck{animation:peck 4s ease-in-out infinite}.cloud{animation:cloud 40s ease-in-out infinite alternate}
@keyframes in{from{opacity:0}}@keyframes pop{from{transform:scale(0);opacity:0}}@keyframes sway{from{transform:translate(-2.5px,.6px)}to{transform:translate(3px,-.6px)}}
@keyframes tw{50%{opacity:.4}}@keyframes shut{0%,92%{opacity:0}93%{opacity:1}97%{opacity:0}}@keyframes open{0%,92%{opacity:1}93%{opacity:0}97%{opacity:1}}
@keyframes fall{25%{transform:translate(14px,150px)}50%{transform:translate(-8px,300px)}75%{transform:translate(18px,450px)}to{transform:translate(0,590px)}}
@keyframes land{from{transform:translate(-300px,-260px)}}@keyframes peck{0%,80%,to{transform:none}88%{transform:translateY(-5px)}}@keyframes cloud{to{transform:translateX(70px)}}

.say{transform-box:fill-box;transform-origin:0 60%;animation:pop .45s cubic-bezier(.3,1.5,.5,1) 4s both}
.shout{opacity:0;transform-box:fill-box;transform-origin:30% 100%;animation:shout ${CYCLE}s infinite}.face{transform-box:fill-box;transform-origin:center;animation:turn ${ARRIVE - 0.2}s step-end,face ${CYCLE}s step-end ${ARRIVE}s infinite}
.arrive{animation:arrive ${ARRIVE - 0.2}s ease-out both}.chirp{animation:chirp ${SLOT}s ease-in-out ${ARRIVE}s infinite}.lap{animation:lap ${CYCLE}s ease-in-out ${ARRIVE}s infinite}
.beak{opacity:0;animation:beak ${SLOT}s step-end ${ARRIVE}s infinite}.hush{animation:hush ${SLOT}s step-end ${ARRIVE}s infinite}
.flap{opacity:0;animation:up .2s step-end 15,flap ${CYCLE}s step-end ${ARRIVE}s infinite}.rest{animation:down .2s step-end 15,rest ${CYCLE}s step-end ${ARRIVE}s infinite}

.zz{opacity:0;animation:zz 3.6s ease-out infinite}.warm{animation:warm 4s ease-in-out infinite alternate}@keyframes zz{0%{opacity:0}20%{opacity:1}to{opacity:0;transform:translate(-26px,-46px)}}@keyframes warm{to{opacity:.8}}.rays{animation:rays 2.4s ease-in-out infinite alternate}@keyframes rays{from{opacity:.45}}
.scene{animation:in .8s 2.4s both}.wind,.wave,.flit,.spin{transform-box:fill-box}.wind{transform-origin:50% 100%;animation:wind 2.6s ease-in-out infinite alternate}
.wave{transform-origin:0 100%;animation:wave 4.5s ease-in-out infinite}.flit{transform-origin:center;animation:flit .22s ease-in-out infinite alternate}.roam{animation:roam 14s ease-in-out infinite}
.bounce{animation:bounce .9s cubic-bezier(.2,.6,.4,1) infinite alternate}.spin{transform-origin:center;animation:spin 5s linear infinite}.glow{animation:glow 1.7s ease-in-out infinite}
@keyframes wind{from{transform:rotate(-3deg)}to{transform:rotate(4deg)}}@keyframes wave{0%,50%,to{transform:none}8%,24%,40%{transform:rotate(-20deg)}16%,32%{transform:rotate(12deg)}}
@keyframes flit{to{transform:scaleX(.35)}}@keyframes roam{20%{transform:translate(-70px,-20px)}40%{transform:translate(-30px,24px)}60%{transform:translate(60px,-14px)}80%{transform:translate(84px,18px)}}
@keyframes bounce{to{transform:translateY(-44px)}}@keyframes spin{to{transform:rotate(360deg)}}@keyframes glow{30%{opacity:.75}45%{opacity:1}60%{opacity:.6}}
@keyframes shout{0%{opacity:0;transform:scale(.5)}.8%{opacity:1;transform:scale(1.06)}1.3%,${(88 / SLOTS).toFixed(2)}%{opacity:1;transform:none}${(92 / SLOTS).toFixed(2)}%,to{opacity:0;transform:scale(.9)}}
@keyframes arrive{0%{transform:translate(860px,-250px)}40%{transform:translate(430px,-60px)}72%{transform:translate(90px,-120px)}90%{transform:translate(6px,-26px)}}@keyframes turn{0%{transform:scaleX(-1)}76%{transform:none}}
@keyframes chirp{0%,14%,28%,62%,72%,to{transform:none}7%{transform:translateY(-7px) rotate(-2deg)}21%{transform:translateY(-4px)}67%{transform:translateY(-3px)}}
@keyframes beak{0%,10%,20%{opacity:1}5%,15%,28%,to{opacity:0}}@keyframes hush{0%,10%,20%{opacity:0}5%,15%,28%,to{opacity:1}}
@keyframes lap{0%,${lapAt(0.08)},${lapAt(0.92)},to{transform:none}${lapAt(0.28)}{transform:translate(110px,-50px)}${lapAt(0.46)}{transform:translate(250px,-90px)}${lapAt(0.66)}{transform:translate(120px,-150px)}${lapAt(0.82)}{transform:translate(4px,-60px)}}
@keyframes face{0%{transform:none}${lapAt(0.46)}{transform:scaleX(-1)}${lapAt(0.82)},to{transform:none}}
@keyframes up{0%{opacity:1}50%{opacity:0}}@keyframes down{0%{opacity:0}50%{opacity:1}}@keyframes flap{0%{opacity:0}${flaps(1, 0)}}@keyframes rest{0%{opacity:1}${flaps(0, 1)}}
@media(prefers-reduced-motion:reduce){*{animation:none!important}.fall{opacity:0}.q0{opacity:1}}</style>
${out.join('\n')}
</svg>`;
}

const GRAPH = {
  dark: ['#151b23', '#033a16', '#196c2e', '#2ea043', '#56d364'],
  light: ['#eff2f5', '#aceebb', '#4ac26b', '#2da44e', '#116329'],
};

export function planBombs(days) {
  const busy = days.map((d) => d.count).filter(Boolean).sort((a, b) => a - b);
  const cells = days.map((d, i) => ({ c: Math.floor(i / 7), r: i % 7, level: d.count && Math.min(4, 1 + Math.floor((busy.indexOf(d.count) / busy.length) * 4)), bomb: -1 }));
  const at = new Map(cells.map((c) => [c.c + ',' + c.r, c]));
  const last = cells.at(-1).c;
  const bots = [{ c: 0, r: 0, t: 0.6, path: [] }, { c: last, r: 0, t: 0.6, path: [] }];
  const bombs = [];
  const reach = (o) => {
    const hit = [o];
    for (const [dc, dr] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) for (let n = 1; n <= o.level + 1; n++) hit.push(at.get(o.c + dc * n + ',' + (o.r + dr * n)));
    return hit.filter((h) => h && h.level && h.bomb < 0);
  };
  for (const b of bots) b.path.push({ ...b, path: undefined });
  for (;;) {
    const left = cells.filter((c) => c.level && c.bomb < 0);
    if (!left.length) break;
    const bot = bots[0].t <= bots[1].t ? bots[0] : bots[1];
    const dist = (c) => Math.abs(c.c - bot.c) + Math.abs(c.r - bot.r);
    const best = left.reduce((a, c) => { const s = reach(c).length / (dist(c) + 2); return s > a.s ? { s, c } : a; }, { s: -1 }).c;
    // Walk along the row first, then the column.
    if (best.c !== bot.c) { bot.t += Math.abs(best.c - bot.c) * 0.075; bot.path.push({ c: best.c, r: bot.r, t: bot.t }); }
    if (best.r !== bot.r) { bot.t += Math.abs(best.r - bot.r) * 0.075; bot.path.push({ c: best.c, r: best.r, t: bot.t }); }
    bot.c = best.c; bot.r = best.r;
    reach(best).forEach((h) => (h.bomb = bombs.length));
    bombs.push({ c: best.c, r: best.r, range: best.level + 1, drop: bot.t, boom: bot.t + 0.9 });
    bot.t += 0.12;
    bot.path.push({ c: bot.c, r: bot.r, t: bot.t });
  }
  return { cells, bots, bombs, end: Math.max(2, ...bombs.map((b) => b.boom)) + 2.4 };
}

export function renderBombs({ days, theme = 'dark' }) {
  const { cells, bots, bombs, end } = planBombs(days), S = 16, ox = 16, oy = 26;
  const cols = cells.at(-1).c, w = ox * 2 + (cols + 1) * S - 3, h = oy + 7 * S + 14;
  const px = (c) => ox + c * S, py = (r) => oy + r * S, pc = (t) => f1((Math.min(t, end) / end) * 1000) / 10 + '%';
  const css = [], out = [];
  bombs.forEach((b, i) => {
    css.push(`@keyframes c${i}{0%,${pc(b.boom)}{opacity:1;transform:none}${pc(b.boom + 0.28)},96%{opacity:0;transform:scale(.1) rotate(60deg)}}.c${i}{animation:c${i} ${f1(end)}s infinite}`);
    css.push(`@keyframes b${i}{0%{opacity:0}${pc(b.drop)}{opacity:1}${pc(b.boom)},to{opacity:0}}.b${i}{animation:b${i} ${f1(end)}s step-end infinite}`);
    css.push(`@keyframes x${i}{0%,${pc(b.boom - 0.02)}{opacity:0;transform:scale(.2)}${pc(b.boom + 0.1)}{opacity:1;transform:none}${pc(b.boom + 0.42)},to{opacity:0;transform:scale(1,1)}}.x${i}{animation:x${i} ${f1(end)}s infinite}`);
  });
  for (const c of cells) {
    out.push(`<rect x="${px(c.c)}" y="${py(c.r)}" width="13" height="13" rx="2.5" fill="${GRAPH[theme][0]}"/>`);
    if (c.level) out.push(`<rect class="cell c${c.bomb}" x="${px(c.c)}" y="${py(c.r)}" width="13" height="13" rx="2.5" fill="${GRAPH[theme][c.level]}"/>`);
  }
  bombs.forEach((b, i) => {
    const x = px(b.c) + 6.5, y = py(b.r) + 6.5, L = b.range * S + 6;
    out.push(`<g class="hid b${i}"><g class="tick"><circle cx="${x}" cy="${y + 1}" r="5.6" fill="#24292f" stroke="#f0f6fc" stroke-width="1"/><path d="M${x + 3} ${y - 4}q3-4 5-1" stroke="#d29922" stroke-width="1.6" fill="none"/><circle cx="${x + 8}" cy="${y - 5}" r="1.8" fill="#ff7b2e"/></g></g>`);
    out.push(`<g class="hid x${i}">${[['#ff7b1c', 11], ['#ffc94d', 7], ['#fffbe6', 3]].map(([f, t]) => `<path d="M${x - L} ${y}H${x + L}M${x} ${y - L}V${y + L}" stroke="${f}" stroke-width="${t}" stroke-linecap="round"/>`).join('')}<circle cx="${x}" cy="${y}" r="9" fill="#fffbe6"/></g>`);
  });
  bots.forEach((b, i) => {
    const [body, dark] = i ? ['#f85149', '#8e1519'] : ['#58a6ff', '#1158c7'], home = b.path[0];
    const to = (p) => `transform:translate(${px(p.c)}px,${py(p.r)}px)`;
    css.push(`@keyframes r${i}{0%,${b.path.map((p) => `${pc(p.t)}{${to(p)}}`).join('')}97%{${to(b.path.at(-1))}}to{${to(home)}}}.r${i}{${to(home)};animation:r${i} ${f1(end)}s linear infinite}`);
    out.push(`<g class="r${i}"><g class="bob"><path d="M6.5-10v4" stroke="${dark}" stroke-width="1.5"/><circle cx="6.5" cy="-11" r="1.9" fill="${body}"/><rect x="-1.5" y="-7" width="16" height="12" rx="5" fill="${body}" stroke="${dark}"/><rect x="1" y="-4" width="11" height="6" rx="3" fill="#0d1117"/><circle cx="4.2" cy="-1" r="1.3" fill="#fff"/><circle cx="8.8" cy="-1" r="1.3" fill="#fff"/><rect x="1.5" y="5" width="10" height="6" rx="2.5" fill="${body}" stroke="${dark}"/><path d="M3.5 11v2M9.5 11v2" stroke="${dark}" stroke-width="2.4" stroke-linecap="round"/></g></g>`);
  });
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}" role="img" aria-label="Two robots blow up Fluxpuck's contribution graph with bombs">
<style>.hid{opacity:0}.cell,.hid{transform-box:fill-box;transform-origin:center}.tick{transform-box:fill-box;transform-origin:center;animation:tick .3s ease-in-out infinite alternate}.bob{animation:bob .22s ease-in-out infinite alternate}
@keyframes tick{to{transform:scale(1.2)}}@keyframes bob{to{transform:translateY(-1.6px)}}
${css.join('\n')}
@media(prefers-reduced-motion:reduce){*{animation:none!important}}</style>
${out.join('\n')}
</svg>`;
}
