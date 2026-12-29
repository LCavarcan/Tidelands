import { expect, test } from 'vitest';
import { clampCamera, MAP, minScale, panBy, toMap, zoomAt } from '../../src/world/camera';

const phone = { width: 390, height: 844 };

test('ampliar mantém o ponto sob o dedo', () => {
  const camera = { x: 700, y: 500, scale: 0.6 };
  const finger = { x: 120, y: 500 };
  const after = toMap(zoomAt(camera, phone, finger, 1.5), phone, finger);
  const before = toMap(camera, phone, finger);
  expect(after.x).toBeCloseTo(before.x);
  expect(after.y).toBeCloseTo(before.y);
});

test('a ilha inteira cabe na largura do celular', () => {
  expect(minScale(phone) * MAP.width).toBeLessThanOrEqual(phone.width * 1.2);
});

test('arrastar nunca perde a ilha de vista', () => {
  let camera = clampCamera({ x: 700, y: 500, scale: 1 }, phone);
  for (let i = 0; i < 100; i++) camera = panBy(camera, phone, 300, -300);
  expect(camera.x).toBeGreaterThan(0);
  expect(camera.y).toBeLessThan(MAP.height);
});
