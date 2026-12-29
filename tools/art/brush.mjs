// Pincéis do estilo Tidelands. Luz do alto à esquerda, contorno no tom escuro da própria cor.
// Sem filtros de SVG: o Safari os desenha borrados ao converter em textura.

export const C = {
  wall: '#fff3d9', wallShade: '#ecd3a4', wallLine: '#b98f5f',
  wood: '#c9935f', woodLight: '#dcae7c', woodDark: '#9a663f', woodLine: '#74492f',
  coral: '#e8745a', coralLight: '#f39a80', coralDark: '#c9553f', coralLine: '#94392b',
  sea: '#3f93a0', seaLight: '#69b3ba', seaDark: '#2c7482', seaLine: '#1f5662',
  stone: '#d9cbb2', stoneLight: '#efe4cd', stoneDark: '#b7a68b', stoneLine: '#85755f',
  leaf: '#5e9c59', leafLight: '#86bb70', leafDark: '#437a49',
  straw: '#dcb45c', strawLight: '#efd08a', strawDark: '#bd9142', strawLine: '#85622b',
  slate: '#7d8c99', slateLight: '#a1aeb7', slateDark: '#5f6f7d', slateLine: '#434f5b',
  earth: '#d8bd85', water: '#7fd1c7', foam: '#e9fbf4', ink: '#3a3f45', cream: '#fff8e7', light: '#ffd873',
};

export function random(seed) {
  let a = seed;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const n = (v) => Math.round(v * 10) / 10;
const p = ([x, y]) => `${n(x)} ${n(y)}`;
export const add = (a, b, k = 1) => [a[0] + b[0] * k, a[1] + b[1] * k];
export const sub = (a, b) => [a[0] - b[0], a[1] - b[1]];
export const mix = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
/** Ponto em uma face [cima-esq, cima-dir, baixo-dir, baixo-esq]: u vai para a direita, v para baixo. */
export const at = (q, u, v) => mix(mix(q[0], q[1], u), mix(q[3], q[2], u), v);
export const patch = (q, u0, v0, u1, v1) => [at(q, u0, v0), at(q, u1, v0), at(q, u1, v1), at(q, u0, v1)];

export const path = (d, fill, line, w = 2.5, extra = '') =>
  `<path d="${d}" fill="${fill}"${line ? ` stroke="${line}" stroke-width="${w}" stroke-linejoin="round" stroke-linecap="round"` : ''}${extra}/>`;
export const poly = (pts, fill, line, w) => path(`M${pts.map(p).join('L')}z`, fill, line, w);
export const line = (pts, color, w = 2.5, opacity = 1) =>
  `<path d="M${pts.map(p).join('L')}" fill="none" stroke="${color}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"${opacity < 1 ? ` opacity="${opacity}"` : ''}/>`;
export const curve = (a, c, b, color, w = 2.5, opacity = 1) =>
  `<path d="M${p(a)}Q${p(c)} ${p(b)}" fill="none" stroke="${color}" stroke-width="${w}" stroke-linecap="round"${opacity < 1 ? ` opacity="${opacity}"` : ''}/>`;
export const oval = (x, y, rx, ry, fill, line, w = 2.5, extra = '') =>
  `<ellipse cx="${n(x)}" cy="${n(y)}" rx="${rx}" ry="${ry}" fill="${fill}"${line ? ` stroke="${line}" stroke-width="${w}"` : ''}${extra}/>`;
export const part = (name, body, extra = '') => `<g data-part="${name}"${extra}>${body}</g>`;
/** Luz das janelas: invisível de dia, o jogo aumenta a opacidade à noite. */
export const lit = (body) => part('light', body, ' opacity="0"');

/** Pinceladas translúcidas de guache dentro de uma face. */
export function wash(q, color, count, rnd, w = 5, opacity = 0.22) {
  let out = '';
  for (let i = 0; i < count; i++) {
    const v = 0.1 + rnd() * 0.8;
    const u = 0.08 + rnd() * 0.5;
    out += line([at(q, u, v), at(q, Math.min(0.93, u + 0.15 + rnd() * 0.3), v + (rnd() - 0.5) * 0.03)], color, w, opacity);
  }
  return out;
}

/** Telhas arredondadas; as de cima cobrem as de baixo. */
export function tiles(q, rows, cols, tones, edge, rnd) {
  let out = poly(q, tones[0], edge, 3);
  for (let r = rows - 1; r >= 0; r--) {
    const shift = r % 2 ? 0.5 : 0;
    for (let c = -1; c < cols + 1; c++) {
      const u0 = Math.max(0, (c + shift) / cols);
      const u1 = Math.min(1, (c + 1 + shift) / cols);
      if (u1 - u0 < 0.02) continue;
      const v0 = r / rows, v1 = (r + 1) / rows, over = v1 + 0.35 / rows * (r < rows - 1 ? 1 : 0.25);
      const [a, b, m1, m2] = [at(q, u0, v0), at(q, u1, v0), at(q, u1, v1 - 0.25 / rows), at(q, u0, v1 - 0.25 / rows)];
      const tone = tones[Math.floor(rnd() * tones.length)];
      out += path(`M${p(a)}L${p(b)}L${p(m1)}Q${p(at(q, (u0 + u1) / 2, over + 0.2 / rows))} ${p(m2)}z`, tone, edge, 1.1, ' stroke-opacity=".45"');
    }
  }
  return out;
}

export function planks(q, count, tones, edge, rnd, across = false) {
  let out = poly(q, tones[0], edge, 2.5);
  for (let i = 0; i < count; i++) {
    const a = i / count, b = (i + 1) / count;
    const face = across ? patch(q, 0, a, 1, b) : patch(q, a, 0, b, 1);
    out += poly(face, tones[Math.floor(rnd() * tones.length)]);
    if (i) out += line(across ? [at(q, 0, a), at(q, 1, a)] : [at(q, a, 0), at(q, a, 1)], edge, 1.4, 0.55);
  }
  return out + `<path d="M${q.map(p).join('L')}z" fill="none" stroke="${edge}" stroke-width="2.5" stroke-linejoin="round"/>`;
}

/** Casa em vista 3/4: frente com empena de `a` a `b`, lateral de `b` a `c`. */
export const plaster = { face: C.wall, shade: C.wallShade, line: C.wallLine };
export const timber = { face: C.woodLight, shade: C.wood, line: C.woodLine };
export const brick = { face: C.stoneLight, shade: C.stone, line: C.stoneLine };

export function house({ a, b, c, h, g, roof, rnd, rows = 5, cols = 7, wall = plaster }) {
  const up = [0, -h], depth = sub(c, b);
  const [a1, b1, c1] = [a, b, c].map((q) => add(q, up));
  const apex = add(mix(a1, b1, 0.5), [0, -g]);
  const front = [a1, b1, b, a], side = [b1, c1, c, b];
  // beiral: desce além da parede e avança à frente e atrás
  const slope = sub(b1, apex), slopeL = sub(a1, apex), ahead = 0.1, drop = 1.2;
  const ridgeF = add(apex, depth, -ahead), ridgeB = add(apex, depth, 1 + ahead);
  const eave = (o, s) => add(o, s, drop);
  const plane = [ridgeF, ridgeB, eave(ridgeB, slope), eave(ridgeF, slope)];
  const walls =
    poly([a1, apex, b1, b, a], wall.face, wall.line) + wash(front, '#ffffff', 5, rnd, 6, wall === plaster ? 0.55 : 0.2) + wash(front, wall.shade, 5, rnd, 5, 0.35) +
    poly(side, wall.shade, wall.line) + wash(side, wall.line, 6, rnd, 5, 0.16) + wash(side, wall.face, 4, rnd, 5, 0.3) +
    // sombra do beiral sobre a parede
    poly(patch(side, 0, 0, 1, 0.24), wall.line) .replace('/>', ' opacity=".35"/>');
  const top =
    tiles(plane, rows, cols, [roof.mid, roof.mid, roof.light, roof.dark], roof.line, rnd) +
    line([eave(ridgeF, slopeL), ridgeF, eave(ridgeF, slope)], roof.line, 11) +
    line([eave(ridgeF, slopeL), ridgeF, eave(ridgeF, slope)], roof.light, 6.5) +
    line([ridgeF, ridgeB], roof.line, 9.5) + line([ridgeF, ridgeB], roof.light, 5.5);
  return { front, side, apex, ridgeF, ridgeB, plane, walls, top };
}

export function door(q, rnd) {
  const [tl, tr, br, bl] = q;
  const crown = add(mix(tl, tr, 0.5), [0, -Math.abs(tr[0] - tl[0]) * 0.62]);
  const d = `M${p(bl)}L${p(tl)}Q${p(crown)} ${p(tr)}L${p(br)}z`;
  return path(d, C.woodDark, C.woodLine, 3) +
    line([at(q, 0.33, -0.12), at(q, 0.33, 0.97)], C.woodLine, 1.4, 0.6) + line([at(q, 0.66, -0.12), at(q, 0.66, 0.97)], C.woodLine, 1.4, 0.6) +
    wash(q, C.woodLight, 3, rnd, 2.5, 0.35) + oval(...at(q, 0.8, 0.55), 1.8, 1.8, C.light);
}

export function windowOn(q) {
  const cross = line([at(q, 0.5, 0), at(q, 0.5, 1)], C.woodLine, 2) + line([at(q, 0, 0.5), at(q, 1, 0.5)], C.woodLine, 2);
  return poly(q, '#5d8d98', C.woodLine, 3) + line([at(q, 0.15, 0.75), at(q, 0.4, 0.2)], '#cfeae6', 2.5, 0.7) + lit(poly(q, C.light)) + cross +
    line([add(q[3], [-2, 2]), add(q[2], [2, 2])], C.woodLight, 4);
}

export const barrel = (x, y, s = 1) => `<g transform="translate(${x} ${y}) scale(${s})">` +
  path('M-9 -22Q-13 -11 -9 0Q0 4 9 0Q13 -11 9 -22z', C.wood, C.woodLine, 2.2) + path('M2 -21L9 -22Q13 -11 9 0L3 2z', C.woodDark) .replace('/>', ' opacity=".6"/>') +
  oval(0, -22, 9, 3.4, C.woodLight, C.woodLine, 2) + curve([-11, -14], [0, -10], [11, -14], C.ink, 2, 0.7) + curve([-10.5, -5], [0, -1], [10.5, -5], C.ink, 2, 0.7) + '</g>';

export const sack = (x, y, s = 1) => `<g transform="translate(${x} ${y}) scale(${s})">` +
  path('M-4 -19Q-15 -12 -12 -2Q0 4 12 -2Q15 -12 4 -19Q8 -25 4 -26L-4 -26Q-8 -25 -4 -19z', C.cream, C.wallLine, 2.2) +
  path('M4 -18Q12 -10 9 -1L12 -2Q15 -12 4 -19z', C.wallShade) + line([[-5, -19], [5, -19]], C.coral, 2.6) + '</g>';

export function bush(x, y, s, rnd) {
  let out = '';
  for (const [dx, dy, r, tone] of [[-9, -5, 9, C.leafDark], [9, -5, 9, C.leafDark], [0, -11, 11, C.leaf], [-7, -6, 7, C.leaf], [7, -3, 7, C.leaf]]) out += oval(x + dx * s, y + dy * s, n(r * s), n(r * s * 0.92), tone);
  for (let i = 0; i < 6; i++) out += oval(x + (rnd() - 0.6) * 18 * s, y - (4 + rnd() * 13) * s, 2.2 * s, 1.7 * s, C.leafLight);
  return out;
}

export function grass(points) {
  return points.map(([x, y]) => curve([x, y], [x - 1, y - 5], [x - 5, y - 8], C.leafDark, 2) + curve([x, y], [x + 1, y - 7], [x + 1, y - 10], C.leaf, 2) + curve([x, y], [x + 2, y - 4], [x + 6, y - 7], C.leafDark, 2)).join('');
}

/** Tora deitada, com o corte virado para a esquerda. */
export const log = (x, y, len, r = 6) => line([[x, y], [x + len, y - len * 0.33]], C.woodLine, r * 2 + 3) + line([[x, y], [x + len, y - len * 0.33]], C.wood, r * 2 - 1.5) +
  line([[x + 6, y - 4], [x + len - 2, y - len * 0.33 - 2]], C.woodLight, 2.2, 0.6) + oval(x, y, r * 0.95, r * 1.1, C.woodLight, C.woodLine, 2) + oval(x, y, r * 0.4, r * 0.48, C.wood);

export function rock(x, y, s, rnd) {
  const j = () => (rnd() - 0.5) * 5 * s;
  const top = [[-16 * s + j(), -14 * s + j()], [-4 * s + j(), -24 * s + j()], [11 * s + j(), -20 * s + j()], [19 * s + j(), -8 * s]].map((q) => add(q, [x, y]));
  const [a, b, c, d] = top, l = [x - 21 * s, y - 1 * s], m = [x - 2 * s, y + 4 * s], r = [x + 21 * s, y];
  const mid = [x + 1 * s, y - 13 * s];
  return poly([l, a, b, c, d, r, m], C.stone, C.stoneLine, 2.6) + poly([a, b, c, mid], C.stoneLight) + poly([mid, c, d, r, m], C.stoneDark) +
    `<path d="M${[l, a, b, c, d, r, m].map(p).join('L')}z" fill="none" stroke="${C.stoneLine}" stroke-width="2.6" stroke-linejoin="round"/>`;
}

export const block = (x, y, s = 1) => `<g transform="translate(${x} ${y}) scale(${s})">` + poly([[-14, -16], [4, -11], [4, 6], [-14, 0]], C.stoneLight, C.stoneLine, 2) +
  poly([[4, -11], [16, -16], [16, 0], [4, 6]], C.stoneDark, C.stoneLine, 2) + poly([[-14, -16], [-2, -21], [16, -16], [4, -11]], C.cream, C.stoneLine, 2) + '</g>';

export const crate = (x, y, s = 1) => `<g transform="translate(${x} ${y}) scale(${s})">` + poly([[-14, -18], [4, -12], [4, 7], [-14, 1]], C.wood, C.woodLine, 2.2) +
  poly([[4, -12], [16, -18], [16, 1], [4, 7]], C.woodDark, C.woodLine, 2.2) + poly([[-14, -18], [-2, -23], [16, -18], [4, -12]], C.woodLight, C.woodLine, 2.2) +
  line([[-12, -15], [2, 4]], C.woodLine, 1.8, 0.7) + line([[6, 3], [14, -14]], C.woodLine, 1.8, 0.7) + '</g>';

export const SIZE = 260;
export const svg = (title, body, w = SIZE, h = w) =>
  `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}"><title>${title}</title>${body}</svg>\n`;
