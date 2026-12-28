// Gera src/assets/buildings/*.svg. Rode com: npm run art
import { writeFile } from 'node:fs/promises';
import {
  C, add, at, barrel, bush, curve, door, grass, house, line, mix, oval, part, patch, path, planks, poly, random, sack, svg, wash, windowOn,
} from './brush.mjs';

const roofs = {
  coral: { mid: C.coral, light: C.coralLight, dark: C.coralDark, line: C.coralLine },
  sea: { mid: C.sea, light: C.seaLight, dark: C.seaDark, line: C.seaLine },
};
const lot = path('M34 200Q30 172 82 164Q150 150 206 170Q242 184 226 208Q200 232 124 231Q46 230 34 200z', C.earth) +
  path('M52 206Q90 224 150 222Q200 218 214 204Q190 226 124 226Q70 224 52 206z', C.wallLine, null, 0, ' opacity=".3"');
const shadow = (d) => path(d, '#4a5a44', null, 0, ' opacity=".28"');

function hut() {
  const rnd = random(7);
  const h = house({ a: [62, 188], b: [122, 208], c: [198, 184], h: 48, g: 44, roof: roofs.coral, rnd });
  const [cx, cy] = mix(h.ridgeF, h.ridgeB, 0.72);
  const chimney =
    poly([[cx - 8, cy - 22], [cx + 3, cy - 19], [cx + 3, cy + 16], [cx - 8, cy + 8]], C.stoneLight, C.stoneLine, 2.2) +
    poly([[cx + 3, cy - 19], [cx + 11, cy - 22], [cx + 11, cy + 14], [cx + 3, cy + 16]], C.stoneDark, C.stoneLine, 2.2) +
    poly([[cx - 11, cy - 24], [cx + 3, cy - 20], [cx + 14, cy - 24], [cx + 1, cy - 28]], C.stone, C.stoneLine, 2.2);
  const flowers = [[-10, C.coral], [-3, C.light], [4, C.coralLight], [10, C.coral]];
  const win = patch(h.side, 0.42, 0.36, 0.68, 0.72);
  const box = mix(win[3], win[2], 0.5);
  return svg('Cabana',
    part('ground', lot + shadow('M66 192L124 214L226 186L214 170L150 172z')) + bush(212, 190, 1, rnd) + h.walls +
    door(patch(h.front, 0.3, 0.42, 0.68, 1), rnd) + windowOn(win) +
    poly([add(box, [-14, 4]), add(box, [14, -4]), add(box, [14, 3]), add(box, [-14, 11])], C.wood, C.woodLine, 2) +
    flowers.map(([dx, tone]) => oval(box[0] + dx, box[1] + 1 - dx * 0.3, 3.6, 3.6, C.leaf) + oval(box[0] + dx, box[1] - 2 - dx * 0.3, 2.9, 2.9, tone)).join('') +
    h.top + chimney +
    // pedras do caminho e lenha
    oval(80, 212, 9, 4, C.stoneLight, C.stoneLine, 1.6) + oval(98, 221, 10, 4.4, C.stone, C.stoneLine, 1.6) +
    [[176, 208], [188, 205], [182, 198]].map(([x, y]) => oval(x, y, 6.4, 6, C.woodLight, C.woodLine, 2.2) + oval(x, y, 2.8, 2.6, C.wood)).join('') +
    bush(50, 200, 0.8, rnd) + grass([[142, 222], [214, 206], [60, 216]]));
}

function pier() {
  const rnd = random(21);
  const deck = [[58, 132], [130, 108], [226, 178], [146, 206]];
  const post = (x, y, top = 12, deep = 22) => line([[x, y - top], [x, y + deep]], C.woodLine, 9.5) + line([[x, y - top], [x, y + deep]], C.wood, 5.5) +
    oval(x, y - top, 4.2, 2.2, C.woodLight) + curve([x - 9, y + deep], [x, y + deep + 5], [x + 9, y + deep], C.foam, 2.4, 0.9);
  const down = [0, 9];
  const [tl, tr, br, bl] = deck;
  const h = house({ a: [66, 131], b: [104, 147], c: [148, 131], h: 32, g: 27, roof: roofs.sea, rnd, rows: 4, cols: 5 });
  const fish = (x, y, tone) => path(`M${x} ${y}Q${x - 6} ${y + 9} ${x} ${y + 18}Q${x + 6} ${y + 9} ${x} ${y}z`, tone, C.seaLine, 1.6) +
    path(`M${x} ${y + 16}L${x - 4.5} ${y + 23}L${x + 4.5} ${y + 23}z`, tone, C.seaLine, 1.6) + oval(x - 0.6, y + 5, 1, 1, C.ink);
  const boat = part('boat',
    path('M40 200Q46 224 74 230Q104 230 116 208Q78 216 40 200z', C.coral, C.coralLine, 2.8) + path('M84 229Q106 226 116 208L104 211Q98 224 84 229z', C.coralDark) +
    path('M40 200Q60 192 82 196Q104 200 116 208Q78 216 40 200z', C.woodDark, C.coralLine, 2.8) +
    line([[62, 197], [70, 207]], C.woodLight, 4.5) + line([[88, 199], [92, 210]], C.woodLight, 4.5) + line([[50, 188], [104, 214]], C.woodLine, 4.5) + line([[50, 188], [104, 214]], C.woodLight, 2.4) +
    curve([48, 217], [76, 240], [112, 224], C.foam, 2.6, 0.9));
  return svg('Cais de Pesca',
    part('ground', path('M18 176Q22 128 74 116Q150 92 214 126Q254 152 244 200Q222 244 130 246Q36 244 18 176z', C.water) +
    path('M28 142Q52 104 118 92Q160 88 172 104Q150 120 112 126Q64 140 28 142z', C.earth)) + bush(150, 104, 0.8, rnd) +
    curve([196, 214], [212, 208], [228, 214], C.foam, 2.6, 0.8) + curve([28, 172], [40, 166], [52, 172], C.foam, 2.6, 0.8) + curve([150, 232], [164, 226], [178, 232], C.foam, 2.6, 0.8) +
    path('M70 150L148 218L230 190L214 206L146 230z', C.seaDark, null, 0, ' opacity=".25"') +
    post(...at(deck, 1, 0.55), 0, 18) + post(...at(deck, 0, 0.45), 0) +
    planks(deck, 13, [C.wood, C.woodLight, C.wood, C.woodDark], C.woodLine, rnd, true) +
    poly([tl, bl, add(bl, down), add(tl, down)], C.woodDark, C.woodLine, 2.4) + poly([bl, br, add(br, down), add(bl, down)], C.wood, C.woodLine, 2.4) +
    h.walls + door(patch(h.front, 0.3, 0.42, 0.7, 1), rnd) + windowOn(patch(h.side, 0.34, 0.4, 0.66, 0.78)) + h.top +
    // varal de peixes
    line([[160, 150], [160, 108]], C.woodLine, 6) + line([[160, 150], [160, 108]], C.woodLight, 3) + line([[204, 176], [204, 134]], C.woodLine, 6) + line([[204, 176], [204, 134]], C.woodLight, 3) +
    curve([160, 111], [184, 130], [204, 137], C.ink, 1.8) + fish(170, 118, C.seaLight) + fish(182, 125, '#b8d9d6') + fish(194, 131, C.seaLight) +
    barrel(140, 184, 0.86) + barrel(157, 192, 0.86) +
    post(...bl, 10) + post(...br, 10) + boat + curve([146, 198], [130, 214], [114, 208], C.cream, 2.2));
}

function mill() {
  const rnd = random(33);
  const [L, R, T, B] = [90, 174, 94, 208];
  const tower = `M${L} ${B - 6}Q132 ${B + 14} ${R} ${B - 6}L158 ${T}L106 ${T}z`;
  const edge = (v, side) => (side < 0 ? 106 + (L - 106) * v : 158 + (R - 158) * v);
  let stones = '';
  for (let i = 0; i < 26; i++) {
    const v = 0.1 + rnd() * 0.86, l = edge(v, -1), r = edge(v, 1), u = 0.08 + rnd() * 0.78;
    const x = l + (r - l) * u, y = T + (B - T) * v + 8 * v * (1 - (2 * u - 1) ** 2);
    stones += line([[x, y], [x + 5 + rnd() * 6, y + (0.5 - u) * 2]], u > 0.6 ? C.stoneDark : C.stone, 5, 0.6);
  }
  const hub = [122, 86];
  let sails = '';
  for (let i = 0; i < 4; i++) {
    let bars = '';
    for (let k = 0; k <= 5; k++) bars += line([[1, -20 - k * 9.6], [18, -20 - k * 9.6]], C.woodLine, 1.5, 0.75);
    sails += `<g transform="rotate(${22 + i * 90})">` + poly([[1, -18], [19, -18], [19, -70], [1, -70]], C.cream, C.woodLine, 2.4) +
      poly([[11, -19], [18, -19], [18, -69], [11, -69]], C.wallShade).replace('/>', ' opacity=".7"/>') + bars + line([[0, 0], [0, -74]], C.woodLine, 6.5) + line([[0, 0], [0, -74]], C.woodLight, 3.4) + '</g>';
  }
  const lintel = [[115, 178], [137, 180], [137, 213], [115, 212]];
  return svg('Moinho',
    part('ground', lot + shadow('M92 206Q134 226 176 204L212 190Q206 180 184 180z')) + bush(196, 198, 1.05, rnd) +
    path(tower, C.wall, C.wallLine, 2.8) + path(`M140 ${T}L158 ${T}L${R} ${B - 6}Q160 ${B + 3} 150 ${B + 3}z`, C.wallShade) + stones +
    path(`M${L} ${B - 6}Q132 ${B + 14} ${R} ${B - 6}L171 186Q132 204 93 186z`, C.stone, C.stoneLine, 2.4) +
    [[100, 197], [150, 203], [163, 197], [106, 204]].map(([x, y]) => oval(x, y, 6, 4, C.stoneLight, C.stoneLine, 1.4)).join('') +
    path(`M106 ${T + 2}Q132 ${T + 14} 158 ${T + 2}L158 ${T + 8}Q132 ${T + 20} 106 ${T + 8}z`, C.wallLine, null, 0, ' opacity=".4"') +
    windowOn([[140, 136], [153, 134], [154, 152], [141, 154]]) + door(lintel, rnd) +
    // cúpula
    path('M98 96Q104 58 132 44Q160 58 166 96Q132 112 98 96z', C.coral, C.coralLine, 3) + path('M132 44Q160 58 166 96Q152 103 142 103Q152 70 132 44z', C.coralDark) +
    curve([112, 88], [116, 66], [128, 54], C.coralLight, 5, 0.8) + curve([102, 90], [132, 105], [162, 90], C.coralLine, 1.6, 0.5) + curve([108, 76], [132, 88], [156, 76], C.coralLine, 1.6, 0.5) +
    line([[132, 46], [132, 36]], C.woodLine, 4) + oval(132, 35, 3.4, 3.4, C.light, C.woodLine, 1.8) +
    sack(178, 214) + sack(196, 219, 0.92) + sack(187, 204, 0.85) + bush(76, 206, 0.8, rnd) + grass([[64, 214], [150, 226], [212, 212]]) +
    // as pás giram em torno da origem do próprio grupo
    `<g transform="translate(${hub})">${part('sails', sails)}${oval(0, 0, 7, 7, C.wood, C.woodLine, 2.6)}${oval(-1, -1, 2.6, 2.6, C.woodLight)}</g>`);
}

const art = { hut, pier, mill };
await Promise.all(Object.entries(art).map(([id, draw]) => writeFile(`src/assets/buildings/${id}.svg`, draw())));
