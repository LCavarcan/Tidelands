import { existsSync } from 'node:fs';
import { expect, test } from 'vitest';
import { BUILDING_TYPE_IDS } from '../../src/content/buildings';
import { RESOURCE_IDS } from '../../src/content/resources';

test.each(BUILDING_TYPE_IDS)('prédio %s tem ilustração', (id) => {
  expect(existsSync(`src/assets/buildings/${id}.svg`)).toBe(true);
});
test.each(RESOURCE_IDS)('recurso %s tem ícone', (id) => {
  expect(existsSync(`src/assets/icons/${id}.svg`)).toBe(true);
});
