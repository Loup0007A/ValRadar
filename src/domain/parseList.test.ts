import { expect, it } from 'vitest';
import { shop } from '@/test/builders';
import { buildCatalog } from './catalog';
import { parseList } from './parseList';

const { items } = buildCatalog(
  [
    shop({ name: 'Bûche de chêne', material: 'OAK_LOG' }),
    shop({ name: 'Bûche de chêne noir', material: 'DARK_OAK_LOG' }),
    shop({ name: 'Sable', material: 'SAND' }),
    shop({ name: 'Sable rouge', material: 'RED_SAND' }),
    shop({ name: 'Potion de fly (15 minutes)', material: 'POTION' }),
  ],
  [],
  [],
);
const read = (text: string) =>
  parseList(text, items).map(({ quantity, item }) => [quantity, item?.name ?? null]);

it.each([
  ['64 bûches de chêne', 64, 'Bûche de chêne'],
  ['2 stacks de sable', 128, 'Sable'],
  ['1,5k sable rouge', 1500, 'Sable rouge'],
  ['sable x32', 32, 'Sable'],
  ['3x potion de fly 15', 3, 'Potion de fly (15 minutes)'],
  ['12sable', 12, 'Sable'],
  ['3 456 sable', 3456, 'Sable'],
  ['sable', 1, 'Sable'],
])('comprend « %s »', (text, quantity, name) => {
  expect(read(text)).toEqual([[quantity, name]]);
});

it("sépare les lignes et signale ce qu'il ne connaît pas", () => {
  expect(read('10 sable, 2 licornes\n\n5 buche chene noir')).toEqual([
    [10, 'Sable'],
    [2, null],
    [5, 'Bûche de chêne noir'],
  ]);
});
