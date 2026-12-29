// Gera src/assets/buildings/*.svg. Rode com: npm run art
import { writeFile } from 'node:fs/promises';
import {
  C, add, at, barrel, block, brick, bush, crate, curve, door, grass, house, line, lit, log, mix, oval, part, patch, path, planks, plaster, poly, random, rock, sack, svg, timber, wash, windowOn,
} from './brush.mjs';

const roofs = {
  coral: { mid: C.coral, light: C.coralLight, dark: C.coralDark, line: C.coralLine },
  straw: { mid: C.straw, light: C.strawLight, dark: C.strawDark, line: C.strawLine },
  slate: { mid: C.slate, light: C.slateLight, dark: C.slateDark, line: C.slateLine },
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
    h.top + chimney + `<g data-smoke="${(cx + 1).toFixed(0)} ${(cy - 28).toFixed(0)}"/>` +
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
    `<g transform="translate(${hub})">${part('sails', sails, ` data-hub="${hub.join(' ')}"`)}${oval(0, 0, 7, 7, C.wood, C.woodLine, 2.6)}${oval(-1, -1, 2.6, 2.6, C.woodLight)}</g>`);
}

const lotWith = (d) => part('ground', lot + shadow(d));

function lumberCamp() {
  const rnd = random(11);
  const h = house({ a: [66, 170], b: [110, 186], c: [166, 168], h: 34, g: 34, roof: roofs.straw, rnd, rows: 4, cols: 6, wall: timber });
  const stump = oval(196, 214, 14, 7, C.woodDark, C.woodLine, 2.4) + path('M182 200L182 214Q196 224 210 214L210 200z', C.woodDark, C.woodLine, 2.4) + oval(196, 200, 14, 6.5, C.woodLight, C.woodLine, 2.4) + oval(196, 200, 7, 3, C.wood);
  const axe = line([[187, 187], [230, 168]], C.woodLine, 6.5) + line([[187, 187], [230, 168]], C.woodLight, 3.4) + path('M184 183L196 178L203 197Q193 205 183 201z', C.slateLight, C.slateLine, 2.4);
  return svg('Lenhador', lotWith('M64 176L112 196L186 174L172 160z') + bush(206, 172, 0.8, rnd) + h.walls + door(patch(h.front, 0.28, 0.42, 0.72, 1), rnd) + windowOn(patch(h.side, 0.4, 0.38, 0.66, 0.76)) + h.top +
    log(98, 218, 60, 8) + log(114, 225, 60, 8) + log(107, 208, 58, 8) + stump + axe + bush(48, 192, 0.7, rnd) + grass([[70, 214], [84, 222], [218, 220]]));
}

function quarry() {
  const rnd = random(41);
  const mast = [[92, 206], [120, 82]];
  const beam = [[84, 112], [186, 88]];
  const wood = (pts, w) => line(pts, C.woodLine, w + 4) + line(pts, C.wood, w) + line(pts, C.woodLight, w * 0.35, 0.8);
  return svg('Pedreira', lotWith('M80 206L150 222L224 200L210 176L120 176z') + rock(178, 178, 2.1, rnd) + rock(212, 192, 1.15, rnd) + rock(132, 172, 1.2, rnd) +
    wood([[128, 200], [118, 92]], 5) + wood(mast, 6) + wood(beam, 6) + line([[84, 112], [92, 204]], C.ink, 1.8, 0.8) + line([[180, 90], [180, 122]], C.ink, 2.2) +
    line([[180, 122], [166, 134]], C.ink, 1.8) + line([[180, 122], [194, 134]], C.ink, 1.8) + block(179, 150, 1.05) + oval(119, 103, 6, 6, C.slateLight, C.slateLine, 2.2) +
    block(118, 216, 1) + block(150, 222, 1) + block(136, 204, 0.95) + line([[60, 214], [80, 182]], C.woodLine, 6) + line([[60, 214], [80, 182]], C.woodLight, 3) +
    path('M62 184Q80 170 98 190Q80 180 62 184z', C.slateLight, C.slateLine, 2.4) + grass([[52, 204], [200, 216]]));
}

function wheatField() {
  const rnd = random(5);
  const soil = [[34, 178], [132, 140], [230, 180], [130, 226]];
  let rows = '';
  const stalks = [];
  for (let i = 0; i < 6; i++) for (let k = 0; k < 9; k++) stalks.push(at(soil, 0.09 + i * 0.165, 0.09 + k * 0.103));
  stalks.sort((a, b) => a[1] - b[1]);
  for (const [x, y] of stalks) {
    const lean = (rnd() - 0.3) * 6, top = y - 27 - rnd() * 6, tone = [C.straw, C.strawLight, C.straw, C.strawDark][Math.floor(rnd() * 4)];
    rows += curve([x, y], [x, y - 14], [x + lean, top + 8], C.strawDark, 2.4) + path(`M${(x + lean).toFixed(1)} ${(top - 5).toFixed(1)}q5 7 1 16q-7 -4 -1 -16z`, tone, C.strawLine, 1.3) +
      path(`M${(x - 3).toFixed(1)} ${(y - 3).toFixed(1)}q-5 -8 -7 -10`, 'none', C.strawDark, 1.8);
  }
  let furrows = '';
  for (let i = 1; i < 6; i++) furrows += line([at(soil, i / 6, 0.03), at(soil, i / 6, 0.97)], C.woodDark, 3, 0.45);
  const fence = (a, b, count) => {
    let out = '';
    for (const lift of [7, 14]) out += line([add(a, [0, -lift]), add(b, [0, -lift])], C.woodLine, 5) + line([add(a, [0, -lift]), add(b, [0, -lift])], C.woodLight, 2.4);
    for (let i = 0; i <= count; i++) { const q = mix(a, b, i / count); out += line([q, add(q, [0, -20])], C.woodLine, 6.5) + line([q, add(q, [0, -20])], C.wood, 3.4); }
    return out;
  };
  const scarecrow = line([[150, 176], [150, 108]], C.woodLine, 6) + line([[150, 176], [150, 108]], C.woodLight, 3) + line([[122, 128], [178, 124]], C.woodLine, 6) +
    path('M130 122L170 119L168 156Q150 164 134 157z', C.coral, C.coralLine, 2.6) + path('M124 124L136 120L138 134L126 137z', C.coralDark, C.coralLine, 2.2) + path('M164 118L177 119L176 132L166 132z', C.coralDark, C.coralLine, 2.2) +
    oval(150, 105, 11, 12, C.wallShade, C.wallLine, 2.4) + oval(146, 105, 1.6, 1.8, C.ink) + oval(154, 105, 1.6, 1.8, C.ink) + curve([146, 110], [150, 113], [154, 110], C.ink, 1.6) +
    path('M130 98Q150 106 170 97Q160 94 158 92Q154 76 149 77Q142 78 141 93Q138 96 130 98z', C.straw, C.strawLine, 2.4);
  return svg('Campo de Trigo', part('ground', path('M22 180Q80 138 132 130Q190 144 240 180Q190 222 130 238Q70 222 22 180z', C.earth)) +
    poly(soil, '#a9774a', C.woodLine, 2.4) + furrows + fence([34, 178], [132, 140], 4) + fence([132, 140], [230, 180], 4) + scarecrow + rows + fence([34, 180], [130, 228], 4) + grass([[196, 214], [208, 206]]));
}

function sawmill() {
  const rnd = random(17);
  const h = house({ a: [48, 178], b: [92, 196], c: [186, 166], h: 42, g: 38, roof: roofs.straw, rnd, rows: 5, cols: 9, wall: timber });
  const open = patch(h.side, 0.1, 0.22, 0.94, 1);
  const [x, y] = at(open, 0.52, 0.6);
  let teeth = '';
  for (let i = 0; i < 16; i++) { const a = (i / 16) * Math.PI * 2; teeth += `${i ? 'L' : 'M'}${(x + Math.cos(a) * 19).toFixed(1)} ${(y + Math.sin(a) * 19).toFixed(1)}L${(x + Math.cos(a + 0.26) * 15).toFixed(1)} ${(y + Math.sin(a + 0.26) * 15).toFixed(1)}`; }
  const stack = [0, 1, 2, 3].map((i) => poly([[164, 214 - i * 7], [186, 221 - i * 7], [232, 205 - i * 7], [210, 198 - i * 7]], i % 2 ? C.woodLight : C.wood, C.woodLine, 2) + poly([[164, 214 - i * 7], [186, 221 - i * 7], [186, 226 - i * 7], [164, 219 - i * 7]], C.wood, C.woodLine, 2) + poly([[186, 221 - i * 7], [232, 205 - i * 7], [232, 210 - i * 7], [186, 226 - i * 7]], C.woodDark, C.woodLine, 2)).join('');
  return svg('Serraria', lotWith('M48 184L94 206L214 170L196 158z') + bush(210, 172, 0.8, rnd) + h.walls + door(patch(h.front, 0.26, 0.4, 0.72, 1), rnd) +
    poly(open, '#6a4a34', C.woodLine, 2.6) + lit(poly(patch(h.side, 0.1, 0.22, 0.94, 0.6), C.light).replace('/>', ' opacity=".55"/>')) + path(teeth + 'z', C.slateLight, C.slateLine, 2.2) + oval(x, y, 9, 9, '#c6d0d6') + oval(x, y, 4, 4, C.slateDark) +
    planks([at(open, -0.06, 0.76), at(open, 1, 0.76), add(at(open, 1, 1), [0, 3]), add(at(open, -0.06, 1), [0, 3])], 6, [C.wood, C.woodLight, C.woodDark], C.woodLine, rnd) + h.top +
    log(76, 222, 58, 8) + log(94, 230, 56, 8) + stack + grass([[52, 208], [150, 228]]));
}

function bakery() {
  const rnd = random(29);
  const h = house({ a: [40, 180], b: [96, 200], c: [166, 178], h: 52, g: 44, roof: roofs.coral, rnd, rows: 5, cols: 7 });
  const win = patch(h.side, 0.2, 0.42, 0.74, 0.82);
  const awn = [at(h.side, 0.12, 0.26), at(h.side, 0.84, 0.26), add(at(h.side, 0.84, 0.46), [6, 9]), add(at(h.side, 0.12, 0.46), [6, 9])];
  let stripes = '';
  for (let i = 0; i < 6; i++) { const q = patch(awn, i / 6, 0, (i + 1) / 6, 1), m = mix(q[3], q[2], 0.5); stripes += path(`M${q[0].map((v) => v.toFixed(1)).join(' ')}L${q[1].map((v) => v.toFixed(1)).join(' ')}L${q[2].map((v) => v.toFixed(1)).join(' ')}Q${m[0].toFixed(1)} ${(m[1] + 8).toFixed(1)} ${q[3].map((v) => v.toFixed(1)).join(' ')}z`, i % 2 ? C.cream : C.coral, C.coralLine, 2); }
  const loaf = (x, y, s = 1) => oval(x, y, 9 * s, 5.4 * s, '#d99a4e', C.strawLine, 2) + line([[x - 3 * s, y - 3 * s], [x - 1 * s, y + 1 * s]], C.strawLight, 2) + line([[x + 2 * s, y - 3 * s], [x + 4 * s, y + 1 * s]], C.strawLight, 2);
  const oven = poly([[188, 126], [204, 122], [204, 92], [188, 95]], C.stoneDark, C.stoneLine, 2.4) + poly([[184, 95], [198, 99], [208, 92], [194, 88]], C.stoneLight, C.stoneLine, 2.4) +
    path('M158 206Q152 132 196 126Q240 132 236 194Q200 216 158 206z', '#d98d68', C.coralLine, 2.8) + path('M200 126Q240 132 236 194Q222 203 206 206Q222 160 200 126z', C.coralDark, null, 0, ' opacity=".55"') +
    [[172, 158], [186, 146], [206, 150], [216, 168], [168, 180], [224, 184], [198, 138]].map(([x, y]) => line([[x, y], [x + 9, y - 1.5]], C.coralLine, 3, 0.4)).join('') +
    path('M176 206L176 184Q190 164 206 182L206 205Q190 210 176 206z', '#4a332b', C.coralLine, 2.6) + path('M182 205Q180 194 186 190Q188 196 192 184Q200 192 199 204Q190 208 182 205z', C.light) + path('M187 206Q187 198 192 194Q196 200 194 206z', C.coral) +
    lit(path('M178 205L178 186Q190 168 204 184L204 204Q190 208 178 205z', C.light).replace('/>', ' opacity=".7"/>'));
  return svg('Padaria', lotWith('M40 186L98 210L190 184L174 168z') + h.walls + door(patch(h.front, 0.3, 0.44, 0.7, 1), rnd) + windowOn(win) + stripes + h.top + oven + '<g data-smoke="196 88"/>' +
    poly([[104, 214], [128, 221], [158, 211], [134, 204]], C.woodLight, C.woodLine, 2.2) + poly([[104, 214], [128, 221], [128, 230], [104, 222]], C.wood, C.woodLine, 2.2) + poly([[128, 221], [158, 211], [158, 220], [128, 230]], C.woodDark, C.woodLine, 2.2) +
    loaf(122, 212) + loaf(138, 212) + loaf(131, 206) + bush(38, 194, 0.75, rnd) + grass([[70, 214], [178, 222]]));
}

function warehouse() {
  const rnd = random(53);
  const h = house({ a: [40, 176], b: [118, 202], c: [204, 174], h: 56, g: 42, roof: roofs.slate, rnd, rows: 5, cols: 7, wall: brick });
  const gate = patch(h.front, 0.18, 0.2, 0.84, 1);
  const leaf = (u0, u1) => planks(patch(gate, u0, 0, u1, 1), 4, [C.wood, C.woodLight, C.wood], C.woodLine, rnd) + line([at(gate, u0 + 0.03, 0.95), at(gate, u1 - 0.03, 0.08)], C.woodLine, 5) + line([at(gate, u0 + 0.03, 0.95), at(gate, u1 - 0.03, 0.08)], C.woodLight, 2.6);
  const [cx, cy] = add(h.apex, [2, 34]);
  return svg('Armazém', lotWith('M42 184L120 214L232 178L214 162z') + h.walls + leaf(0, 0.5) + leaf(0.5, 1) + oval(cx, cy, 8, 8.5, '#5d8d98', C.woodLine, 2.8) + lit(oval(cx, cy, 7, 7.5, C.light)) +
    windowOn(patch(h.side, 0.2, 0.36, 0.38, 0.66)) + windowOn(patch(h.side, 0.6, 0.36, 0.78, 0.66)) + h.top +
    crate(172, 214, 1.05) + crate(202, 206, 1.05) + crate(187, 190, 0.95) + barrel(222, 214, 0.9) + sack(146, 226, 0.95) + grass([[52, 200], [74, 212]]));
}

/** Plataforma sobre estacas, para os prédios que ficam na água. */
function quay(rnd) {
  const deck = [[42, 172], [128, 142], [226, 176], [136, 212]];
  const [tl, , br, bl] = deck, down = [0, 9];
  const post = (x, y) => line([[x, y], [x, y + 24]], C.woodLine, 9.5) + line([[x, y], [x, y + 24]], C.wood, 5.5) + curve([x - 9, y + 24], [x, y + 29], [x + 9, y + 24], C.foam, 2.4, 0.9);
  return part('ground', path('M18 186Q22 148 74 140Q150 122 214 146Q254 166 244 206Q222 246 130 246Q36 244 18 186z', C.water) + path('M50 186L138 226L232 188L214 214L140 236z', C.seaDark, null, 0, ' opacity=".25"')) +
    curve([26, 222], [38, 216], [50, 222], C.foam, 2.6, 0.8) + curve([190, 226], [204, 220], [218, 226], C.foam, 2.6, 0.8) + post(90, 196) + post(182, 196) + post(...tl) +
    planks(deck, 12, [C.wood, C.woodLight, C.wood, C.woodDark], C.woodLine, rnd, true) + poly([tl, bl, add(bl, down), add(tl, down)], C.woodDark, C.woodLine, 2.4) + poly([bl, br, add(br, down), add(bl, down)], C.wood, C.woodLine, 2.4) + post(...bl) + post(...br);
}

function smokehouse() {
  const rnd = random(83);
  const h = house({ a: [68, 176], b: [118, 196], c: [178, 174], h: 50, g: 40, roof: roofs.sea, rnd, rows: 5, cols: 6, wall: timber });
  const [cx, cy] = mix(h.ridgeF, h.ridgeB, 0.5);
  const vent = poly([[cx - 11, cy - 16], [cx + 3, cy - 11], [cx + 3, cy + 9], [cx - 11, cy + 4]], C.wood, C.woodLine, 2.2) + poly([[cx + 3, cy - 11], [cx + 14, cy - 15], [cx + 14, cy + 4], [cx + 3, cy + 9]], C.woodDark, C.woodLine, 2.2) +
    poly([[cx - 15, cy - 16], [cx + 1, cy - 27], [cx + 18, cy - 17], [cx + 3, cy - 9]], C.sea, C.seaLine, 2.4);
  const fish = (x, y) => path(`M${x} ${y}q-6 8 0 16q6 -8 0 -16z`, '#c98a4b', C.strawLine, 1.8) + path(`M${x} ${y + 14}l-4 7l8 0z`, '#c98a4b', C.strawLine, 1.8);
  return svg('Defumadouro', quay(rnd) + h.walls + door(patch(h.front, 0.28, 0.42, 0.72, 1), rnd) + [0.2, 0.42, 0.64].map((u) => poly(patch(h.side, u, 0.42, u + 0.12, 0.8), '#6a4a34', C.woodLine, 2) + lit(poly(patch(h.side, u, 0.42, u + 0.12, 0.8), '#ff9d4d'))).join('') + h.top + vent +
    `<g data-smoke="${cx.toFixed(0)} ${(cy - 28).toFixed(0)}"/>` + line([[172, 206], [172, 172]], C.woodLine, 5.5) + line([[172, 206], [172, 172]], C.woodLight, 2.8) + line([[214, 190], [214, 156]], C.woodLine, 5.5) + line([[214, 190], [214, 156]], C.woodLight, 2.8) + line([[172, 174], [214, 158]], C.ink, 1.8) + fish(182, 171) + fish(193, 167) + fish(204, 163) +
    log(88, 206, 28, 5.5) + log(96, 211, 28, 5.5) + barrel(150, 208, 0.8));
}

function ropery() {
  const rnd = random(89);
  const h = house({ a: [48, 176], b: [92, 194], c: [196, 160], h: 36, g: 32, roof: roofs.sea, rnd, rows: 4, cols: 10, wall: plaster });
  const coil = (x, y, s) => [0, 1, 2, 3].map((i) => oval(x, y - i * 5 * s, 17 * s, 7.5 * s, i % 2 ? C.strawLight : C.straw, C.strawLine, 2)).join('') + oval(x, y - 16 * s, 7 * s, 3 * s, C.strawDark, C.strawLine, 1.6);
  const wheel = oval(203, 170, 17, 18, 'none', C.woodLine, 6.5) + oval(203, 170, 17, 18, 'none', C.woodLight, 3) + [0, 1, 2].map((i) => { const a = (i * Math.PI) / 3 + 0.3; return line([[203 - Math.cos(a) * 16, 170 - Math.sin(a) * 17], [203 + Math.cos(a) * 16, 170 + Math.sin(a) * 17]], C.woodLine, 2.6); }).join('') + oval(203, 170, 4, 4, C.wood, C.woodLine, 2);
  return svg('Cordoaria', quay(rnd) + h.walls + door(patch(h.front, 0.26, 0.4, 0.74, 1), rnd) + windowOn(patch(h.side, 0.16, 0.4, 0.3, 0.76)) + windowOn(patch(h.side, 0.42, 0.4, 0.56, 0.76)) + windowOn(patch(h.side, 0.68, 0.4, 0.82, 0.76)) + h.top +
    line([[203, 188], [203, 170]], C.woodLine, 6) + wheel + curve([190, 176], [170, 196], [150, 196], C.strawDark, 4.5) + curve([190, 176], [170, 196], [150, 196], C.strawLight, 2) + coil(142, 206, 0.95) + coil(106, 206, 0.8));
}

function flaxField() {
  const rnd = random(8);
  const soil = [[34, 178], [132, 140], [230, 180], [130, 226]];
  let furrows = '', plants = '';
  for (let i = 1; i < 6; i++) furrows += line([at(soil, i / 6, 0.03), at(soil, i / 6, 0.97)], C.woodDark, 3, 0.45);
  const spots = [];
  for (let i = 0; i < 6; i++) for (let k = 0; k < 8; k++) spots.push(at(soil, 0.09 + i * 0.165, 0.1 + k * 0.115));
  spots.sort((a, b) => a[1] - b[1]);
  for (const [x, y] of spots) for (const dx of [-5, 0, 5]) {
    const tx = x + dx + (rnd() - 0.5) * 4, ty = y - 19 - rnd() * 8;
    plants += curve([x + dx * 0.4, y], [x + dx * 0.6, y - 10], [tx, ty], dx ? C.leaf : C.leafDark, 2) + (rnd() > 0.25 ? oval(tx, ty, 3.6, 3.2, '#8fb8e8', '#4f78b4', 1.2) + oval(tx, ty, 1.1, 1.1, C.light) : oval(tx, ty, 2.2, 2.4, C.leafLight));
  }
  const sheaf = (x, y) => path(`M${x - 9} ${y}Q${x - 3} ${y - 14} ${x - 11} ${y - 30}L${x + 11} ${y - 30}Q${x + 3} ${y - 14} ${x + 9} ${y}z`, C.strawLight, C.strawLine, 2.2) + line([[x - 5, y - 14], [x + 5, y - 14]], C.coral, 3.4) + line([[x, y - 18], [x - 4, y - 28]], C.strawDark, 1.6) + line([[x + 1, y - 18], [x + 5, y - 28]], C.strawDark, 1.6);
  return svg('Campo de Linho', part('ground', path('M22 180Q80 138 132 130Q190 144 240 180Q190 222 130 238Q70 222 22 180z', C.earth)) + poly(soil, '#a9774a', C.woodLine, 2.4) + furrows + plants + sheaf(196, 214) + sheaf(214, 207) + sheaf(206, 221) + grass([[62, 206], [76, 214]]));
}

function market() {
  const rnd = random(101);
  const stall = (x, y, tone, dark) => {
    const pole = (px, py, top) => line([[px, py], [px, top]], C.woodLine, 6) + line([[px, py], [px, top]], C.woodLight, 3);
    const awn = [[x - 6, y - 78], [x + 44, y - 94], [x + 66, y - 66], [x + 12, y - 48]];
    let cloth = '';
    for (let i = 0; i < 6; i++) { const q = patch(awn, i / 6, 0, (i + 1) / 6, 1), m = mix(q[2], q[3], 0.5); cloth += path(`M${q[0].join(' ')}L${q[1].join(' ')}L${q[2].join(' ')}Q${m[0]} ${m[1] + 9} ${q[3].join(' ')}z`.replace(/(\d+\.\d)\d+/g, '$1'), i % 2 ? C.cream : tone, dark, 2); }
    return pole(x, y - 14, y - 76) + pole(x + 46, y - 28, y - 90) + poly([[x, y - 24], [x + 46, y - 38], [x + 62, y - 26], [x + 14, y - 10]], C.woodLight, C.woodLine, 2.4) + poly([[x + 14, y - 10], [x + 62, y - 26], [x + 62, y - 4], [x + 14, y + 12]], C.wood, C.woodLine, 2.4) + poly([[x, y - 24], [x + 14, y - 10], [x + 14, y + 12], [x, y - 2]], C.woodDark, C.woodLine, 2.4) +
      pole(x + 14, y + 12, y - 50) + pole(x + 62, y - 4, y - 66) + cloth;
  };
  const goods = (x, y, tones) => tones.map((t, i) => oval(x + (i % 4) * 9, y - (i % 4) * 2.8 + (i > 3 ? 6 : 0), 5, 4.6, t, C.woodLine, 1.4)).join('');
  const flag = line([[128, 150], [128, 62]], C.woodLine, 6) + line([[128, 150], [128, 62]], C.woodLight, 3) + path('M130 64Q148 58 160 68Q150 76 162 86Q146 92 130 86z', C.coral, C.coralLine, 2.4) + oval(144, 75, 5.5, 5.5, C.light, C.strawLine, 1.8);
  return svg('Mercado', lotWith('M52 200L120 222L222 190L200 166z') + flag + stall(130, 184, C.sea, C.seaLine) + goods(152, 158, [C.coral, '#d99a4e', C.coral, '#d99a4e', C.leafLight, C.coral, C.leafLight]) + stall(48, 206, C.coral, C.coralLine) + goods(70, 180, [C.seaLight, C.light, C.seaLight, C.light, C.seaLight, C.light, C.seaLight]) +
    lit(oval(84, 152, 5, 6, C.light) + oval(166, 130, 5, 6, C.light)) + crate(136, 218, 0.85) + sack(166, 222, 0.95) + sack(182, 216, 0.85) + barrel(212, 202, 0.85) + grass([[52, 218], [202, 220]]));
}

/** Andaime mostrado enquanto qualquer prédio está em obra. */
function scaffold() {
  const rnd = random(61);
  const pole = (a, b, w = 4) => line([a, b], C.woodLine, w + 3.5) + line([a, b], C.woodLight, w);
  const deck = (y) => planks([[66, y], [128, y + 18], [198, y - 6], [138, y - 22]], 6, [C.wood, C.woodLight, C.woodDark], C.woodLine, rnd);
  return svg('Obra', lotWith('M66 194L128 214L206 190L194 172z') + pole([138, 172], [138, 92]) + deck(150) + pole([66, 194], [66, 110]) + pole([198, 188], [198, 106]) + pole([66, 188], [128, 156], 3) + pole([128, 206], [198, 150], 3) +
    pole([66, 116], [128, 134], 3) + pole([128, 134], [198, 112], 3) + pole([128, 212], [128, 122]) + pole([98, 216], [108, 140], 3) + pole([110, 219], [120, 143], 3) + [152, 168, 184, 200].map((y) => line([[100 + (216 - y) * 0.13, y], [112 + (216 - y) * 0.13, y + 3]], C.woodLight, 3)).join('') +
    block(160, 144, 0.85) + block(172, 218, 0.95) + log(188, 222, 34, 6) + line([[84, 150], [84, 134]], C.woodLine, 3.5) + path('M74 128L96 134L95 142L73 136z', C.slateLight, C.slateLine, 2.2));
}

/** Mato e pedras sobre um lote que ainda precisa ser limpo. */
function overgrown() {
  const rnd = random(71);
  return svg('Lote com mato', part('ground', path('M34 200Q30 172 82 164Q150 150 206 170Q242 184 226 208Q200 232 124 231Q46 230 34 200z', C.leafDark, null, 0, ' opacity=".55"')) +
    bush(74, 186, 1.2, rnd) + rock(178, 186, 1.05, rnd) + bush(126, 184, 1.5, rnd) + bush(212, 204, 1.1, rnd) + path('M92 206L92 220Q104 228 116 220L116 206z', C.woodDark, C.woodLine, 2.4) + oval(104, 206, 12, 5.5, C.woodLight, C.woodLine, 2.4) + oval(104, 206, 5, 2.4, C.wood) +
    bush(150, 218, 1.1, rnd) + bush(62, 212, 0.9, rnd) + rock(84, 224, 0.45, rnd) + grass([[176, 224], [120, 232], [46, 206], [196, 190], [100, 192]]));
}

const art = { hut, pier, mill, lumberCamp, quarry, wheatField, flaxField, sawmill, bakery, warehouse, market, smokehouse, ropery, scaffold, overgrown };
await Promise.all(Object.entries(art).map(([id, draw]) => writeFile(`src/assets/buildings/${id}.svg`, draw())));
