// Gera a ilha inicial, a madeira à deriva e os ícones de recursos. Rode com: npm run art
// As posições dos lotes estão em src/content/islands.ts; o relevo abaixo foi desenhado ao redor delas.
import { writeFile } from 'node:fs/promises';
import { C, bush, curve, grass, line, log, oval, path, poly, random, rock, svg } from './brush.mjs';

const rnd = random(97);
const tree = (x, y, s) => oval(x + 4 * s, y + 1, 17 * s, 6 * s, '#3c6e44', null, 0, ' opacity=".35"') + line([[x, y], [x, y - 16 * s]], C.woodLine, 7 * s) + line([[x, y], [x, y - 16 * s]], C.wood, 3.6 * s) +
  oval(x, y - 32 * s, 19 * s, 21 * s, C.leafDark) + oval(x - 3 * s, y - 36 * s, 15 * s, 16 * s, C.leaf) + oval(x - 7 * s, y - 42 * s, 6 * s, 5 * s, C.leafLight) + oval(x + 4 * s, y - 34 * s, 3.4 * s, 2.6 * s, C.leafLight);
const pine = (x, y, s) => oval(x + 4 * s, y + 1, 16 * s, 5 * s, '#3c6e44', null, 0, ' opacity=".35"') + line([[x, y], [x, y - 12 * s]], C.woodLine, 7 * s) +
  [[0, 20, 24], [14, 16, 22], [27, 11.5, 20]].map(([dy, w, h], i) => path(`M${x - w * s} ${y - (8 + dy) * s}Q${x} ${y - (3 + dy) * s} ${x + w * s} ${y - (8 + dy) * s}L${x} ${y - (8 + dy + h) * s}z`, i === 1 ? C.leaf : C.leafDark, '#33633c', 1.4)).join('');
const palm = (x, y, s, dir = 1) => curve([x, y], [x + 2 * dir * s, y - 26 * s], [x + 13 * dir * s, y - 46 * s], C.woodLine, 7 * s) + curve([x, y], [x + 2 * dir * s, y - 26 * s], [x + 13 * dir * s, y - 46 * s], C.wood, 3.8 * s) +
  [[-26, -2], [-18, -18], [2, -26], [22, -16], [27, 2], [8, 12]].map(([dx, dy], i) => curve([x + 13 * dir * s, y - 46 * s], [x + (13 * dir + dx * 0.6) * s, y + (-52 + dy * 0.9) * s], [x + (13 * dir + dx) * s, y + (-44 + dy) * s], i % 2 ? C.leaf : C.leafDark, 6.5 * s)).join('');

const shore = 'M205 600Q170 400 320 265Q470 165 700 190Q960 150 1130 290Q1270 420 1235 600Q1200 740 1070 775Q960 850 850 868Q740 905 640 895Q500 890 400 822Q240 760 205 600z';
const scale = (k, fill, extra = '') => `<g transform="translate(720 530) scale(${k}) translate(-720 -530)">${path(shore, fill, null, 0, extra)}</g>`;
const trees = [[262, 392, 1.1, 1], [300, 330, 1, 0], [340, 292, 1.15, 1], [468, 262, 1.1, 1], [505, 232, 1, 0], [440, 236, 0.95, 0], [660, 240, 1, 1], [480, 415, 1, 1], [500, 372, 0.9, 0], [310, 452, 0.95, 0], [222, 480, 1, 1], [212, 560, 0.9, 0], [376, 582, 0.95, 1], [690, 268, 0.9, 0], [275, 612, 0.9, 1], [745, 330, 0.95, 1], [715, 372, 0.85, 0]];
const rocks = [[950, 238, 1.5], [1010, 262, 1.9], [1070, 300, 1.5], [900, 222, 1], [1150, 398, 1.4], [1172, 462, 1], [950, 392, 0.8], [1195, 500, 0.6], [985, 480, 0.6]];
const props = [
  ...trees.map(([x, y, s, kind]) => [y, kind ? pine(x, y, s) : tree(x, y, s)]),
  ...rocks.map(([x, y, s]) => [y, rock(x, y, s, rnd)]),
  ...[[755, 548, 0.7], [655, 552, 0.6], [470, 640, 0.7], [850, 560, 0.6], [1010, 720, 0.8], [760, 750, 0.8], [540, 735, 0.7], [845, 720, 0.6], [1040, 480, 0.6]].map(([x, y, s]) => [y, bush(x, y, s, rnd)]),
  ...[[262, 742, 1.15, -1], [318, 792, 1, 1], [930, 800, 1.1, 1], [545, 862, 1, -1], [1205, 650, 1.1, 1], [742, 852, 0.95, 1]].map(([x, y, s, d]) => [y, palm(x, y, s, d)]),
].sort((a, b) => a[0] - b[0]).map(([, body]) => body).join('');
let patches = '';
for (let i = 0; i < 60; i++) {
  const x = 330 + rnd() * 760, y = 290 + rnd() * 470;
  patches += line([[x, y], [x + 14 + rnd() * 30, y - 2 + rnd() * 4]], rnd() > 0.5 ? C.leafLight : '#64a35c', 7, 0.35);
}
const flowers = [[720, 555], [600, 560], [880, 575], [520, 700], [820, 770], [1000, 545], [700, 700]].map(([x, y]) => [[0, 0, C.coral], [9, 4, C.light], [-7, 6, C.cream]].map(([dx, dy, tone]) => oval(x + dx, y + dy, 3.2, 3, tone)).join('')).join('');

const island = svg('Ilha inicial',
  scale(1.25, '#3a94a0', ' opacity=".55"') + scale(1.17, C.water) + scale(1.012, C.foam, ' opacity=".8"') + scale(1, '#f4e1b5') +
  path('M205 600Q240 760 400 822Q500 890 640 895Q740 905 850 868Q960 850 1070 775Q1200 740 1235 600Q1180 715 1050 748Q950 815 845 836Q740 868 640 862Q510 856 415 795Q260 735 205 600z', C.wallShade, null, 0, ' opacity=".7"') +
  `<g transform="translate(0 -14)">${`<g transform="translate(720 520) scale(.915) translate(-720 -520)">${path(shore, C.leafDark, null, 0, ' transform="translate(0 10)"')}${path(shore, '#74b06b')}</g>`}</g>` +
  path('M250 560Q220 400 350 305Q470 215 640 235Q720 260 700 330Q620 420 540 520Q440 600 330 610Q265 610 250 560z', C.leaf, null, 0, ' opacity=".6"') +
  path('M800 260Q900 200 1040 235Q1170 300 1180 430Q1200 560 1130 620Q1050 610 1030 520Q960 420 850 390Q770 340 800 260z', '#b9b58d', null, 0, ' opacity=".75"') +
  patches + curve([640, 860], [600, 760], [700, 690], C.earth, 16, 0.75) + curve([700, 690], [780, 600], [740, 540], C.earth, 14, 0.75) + curve([700, 690], [560, 700], [480, 580], C.earth, 13, 0.7) + curve([770, 580], [900, 560], [960, 450], C.earth, 13, 0.7) +
  flowers + props + grass([[610, 700], [900, 720], [440, 740], [820, 590], [1080, 690], [560, 440]]), 1440, 1080);

const driftwood = svg('Madeira à deriva', curve([6, 44], [40, 60], [82, 42], C.foam, 3, 0.9) + log(18, 42, 48, 8) + line([[44, 32], [52, 18]], C.woodLine, 6) + line([[44, 32], [52, 18]], C.woodLight, 3) + oval(54, 17, 5, 3.4, C.leaf), 88, 60);

const icons = {
  fish: path('M8 25Q20 9 34 22L43 13Q41 25 43 36L34 28Q20 41 8 25z', C.seaLight, C.seaLine, 2.6) + path('M12 28Q22 38 33 28Q22 31 12 28z', C.sea) + oval(16, 22, 2, 2, C.ink) + curve([23, 18], [27, 24], [23, 31], C.seaLine, 2),
  wood: log(12, 34, 26, 7.5) + log(14, 22, 24, 7),
  stone: rock(24, 36, 1.02, random(4)),
  planks: [0, 1, 2].map((i) => poly([[5, 32 - i * 8], [18, 38 - i * 8], [43, 28 - i * 8], [30, 22 - i * 8]], i === 1 ? C.wood : C.woodLight, C.woodLine, 2.2) + poly([[5, 32 - i * 8], [18, 38 - i * 8], [18, 43 - i * 8], [5, 37 - i * 8]], C.wood, C.woodLine, 2) + poly([[18, 38 - i * 8], [43, 28 - i * 8], [43, 33 - i * 8], [18, 43 - i * 8]], C.woodDark, C.woodLine, 2)).join(''),
  wheat: curve([24, 45], [24, 30], [27, 12], C.strawDark, 3) + [[25, 32], [26, 24], [27, 16]].map(([x, y]) => path(`M${x} ${y}q-12 -1 -13 -11q11 0 13 11z`, C.straw, C.strawLine, 1.8) + path(`M${x} ${y}q11 -3 11 -13q-10 2 -11 13z`, C.strawLight, C.strawLine, 1.8)).join('') + path('M27 13q-5 -6 1 -11q6 5 -1 11z', C.straw, C.strawLine, 1.8),
  flour: path('M17 14Q4 24 8 40Q24 47 40 40Q44 24 31 14Q36 6 30 5L18 5Q12 6 17 14z', C.cream, C.wallLine, 2.6) + path('M31 15Q40 26 37 41L40 40Q44 24 31 14z', C.wallShade) + line([[16, 14], [32, 14]], C.coral, 3.6) + path('M24 24q-5 6 0 11q5 -5 0 -11z', C.straw, C.strawLine, 1.6),
  bread: path('M6 30Q6 14 24 13Q42 14 42 30Q41 38 24 38Q7 38 6 30z', '#d99a4e', C.strawLine, 2.6) + path('M8 32Q24 38 40 31Q40 37 24 37Q9 37 8 32z', '#b87637') + [[15, 18], [23, 16], [31, 18]].map(([x, y]) => curve([x, y], [x + 4, y + 5], [x + 2, y + 11], C.strawLight, 3.4)).join(''),
};
await Promise.all([
  writeFile('src/assets/map/home.svg', island), writeFile('src/assets/map/driftwood.svg', driftwood),
  ...Object.entries(icons).map(([id, body]) => writeFile(`src/assets/icons/${id}.svg`, svg(id, body, 48))),
]);
