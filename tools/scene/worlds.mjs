/** Les îles des bannières, une fonction par décor. */
import { createBuilder, noise } from './builder.mjs';

export function buildMarket({ snow }) {
  const { put, has, lantern, island, tree, stall, house, finish } = createBuilder({ snow });
  island(0, 0, 0, 15, 13, 9, 1);
  for (let i = -13; i <= 13; i++) {
    for (const j of [0, 1]) {
      if (has(i, j, 0)) put(i, j, 0, 'path');
      if (has(j, i, 0)) put(j, i, 0, 'path');
    }
  }
  house(-10, -9, 0);
  stall(3, -8, 0, 'red', ['gold', 'emerald', 'gold']);
  stall(5, 4, 0, 'green', ['emerald', 'diamond', 'red']);
  stall(-9, 4, 0, 'blue', ['wheat', 'red', 'wheat']);
  tree(12, 1, 0, 5);
  tree(-12, -1, 0, 5);
  tree(1, -11, 0, 6);
  tree(-1, 11, 0, 4);
  for (const [x, y] of [
    [3, 2],
    [-2, -2],
    [2, 10],
    [10, -1],
  ]) {
    put(x, y, 1, 'post');
    put(x, y, 2, 'post');
    lantern(x, y, 3);
  }

  island(-25, 5, -6, 4, 4, 5, 7);
  tree(-25, 5, -6, 4);
  island(-15, 28, -12, 3, 3, 4, 9);
  lantern(-15, 28, -11);
  island(24, -10, 4, 5, 4, 5, 12);
  tree(25, -11, 4, 5);
  put(22, -8, 5, 'post');
  lantern(22, -8, 6);
  // Le tout premier bloc, celui par lequel commence chaque partie.
  put(-34, 23, -3, snow ? 'snow' : 'grass');

  return finish();
}

/** Caillou truffé de minerais, éclairé par ses cristaux. */
export function buildMine() {
  const { put, has, island, column, glowing, post, box, finish } = createBuilder();
  const ROCK = ['slab', 'stone', 'stone'];
  const VEINS = ['coal', 'gold', 'diamond', 'emerald', 'red', 'coal'];
  island(0, 0, 0, 13, 11, 8, 3, ROCK);
  for (let x = -11; x <= 6; x++) {
    for (let y = -10; y <= 4; y++) {
      const height = Math.round(9 - Math.hypot(x + 5, y + 5) * 1.25 + noise(x, y, 8) * 2);
      if (!has(x, y, 0)) continue;
      for (let h = 1; h <= height; h++) {
        const vein = noise(x + h * 3, y - h, 21);
        put(x, y, h, vein > 0.8 ? VEINS[Math.floor(noise(x, y + h, 4) * 6)] : 'stone');
      }
    }
  }
  // Entrée de la galerie.
  box([-6, -4], [1, 2], [1, 3], 'coal');
  for (const x of [-7, -3]) column(x, 3, 0, 4, 'log');
  box([-7, -3], [3, 3], [5, 5], 'log');
  post(-1, 5, 0, 2);
  for (const [x, y, height] of [
    [7, -5, 6],
    [8, -4, 4],
    [6, -4, 3],
    [5, 6, 3],
    [6, 7, 2],
  ]) {
    column(x, y, 0, height - 1, 'crystal');
    glowing(x, y, height, 'crystal', [90, 220, 225]);
  }
  for (const [x, y, height] of [
    [10, 1, 4],
    [9, 2, 2],
    [1, 8, 2],
  ]) {
    column(x, y, 0, height, 'amethyst');
  }
  box([3, 4], [2, 3], [1, 1], 'gold');
  put(3, 2, 2, 'gold');
  box([1, 2], [-1, 0], [1, 1], 'diamond');
  island(-21, 8, -4, 3, 3, 4, 5, ROCK);
  glowing(-21, 8, -3, 'crystal', [90, 220, 225]);
  island(21, -8, 5, 3, 3, 4, 6, ROCK);
  column(21, -8, 5, 3, 'amethyst');
  return finish();
}

/** Marché du désert, au soleil couchant. */
export function buildBazaar() {
  const { put, island, stall, palm, box, column, post, finish } = createBuilder();
  const DUNE = ['sand', 'sand', 'stone'];
  island(0, 0, 0, 14, 12, 8, 2, DUNE);
  stall(-9, -8, 0, 'red', ['gold', 'emerald', 'gold']);
  stall(2, -7, 0, 'gold', ['diamond', 'red', 'emerald']);
  stall(-8, 4, 0, 'blue', ['wheat', 'gold', 'wheat']);
  // Le trésor du marchand.
  box([4, 7], [3, 6], [1, 1], 'gold');
  box([5, 6], [4, 5], [2, 2], 'gold');
  put(5, 4, 3, 'gold');
  put(2, 7, 1, 'barrel');
  put(3, 8, 1, 'barrel');
  put(2, 8, 1, 'barrel');
  palm(10, 0, 0, 7);
  palm(-1, -10, 0, 8);
  palm(-12, 1, 0, 6);
  column(10, -5, 0, 3, 'cactus');
  put(9, -5, 2, 'cactus');
  post(0, 1, 0, 2);
  post(8, 8, 0, 2);
  island(-22, 9, -4, 4, 3, 4, 7, DUNE);
  column(-22, 9, -4, 3, 'cactus');
  island(21, -9, 4, 3, 3, 4, 9, DUNE);
  palm(21, -9, 4, 5);
  return finish();
}

/** Quai où les marchandises s'empilent comme les barres d'un graphique. */
export function buildHarbor({ snow }) {
  const { island, box, column, post, lantern, tree, put, finish } = createBuilder({ snow });
  island(0, 0, 0, 14, 11, 8, 4);
  box([-10, 10], [-2, 5], [0, 0], 'planks');
  [
    ['red', 3],
    ['gold', 5],
    ['emerald', 4],
    ['diamond', 8],
    ['blue', 11],
  ].forEach(([type, height], rank) => {
    const x = -9 + rank * 4;
    box([x, x + 1], [0, 1], [1, height], type);
  });
  lantern(8, 1, 12);
  for (const [x, y] of [
    [-10, 5],
    [0, 5],
    [10, 5],
  ]) {
    post(x, y, 0, 2);
  }
  for (const [x, y] of [
    [-5, 4],
    [-4, 4],
    [5, 4],
  ]) {
    put(x, y, 1, 'barrel');
  }
  tree(-6, -7, 0, 5);
  tree(3, -8, 0, 4);
  // Barque amarrée.
  box([-3, 1], [15, 16], [-3, -3], 'planks');
  column(-1, 15, -3, 5, 'post');
  box([-1, 1], [15, 15], [-1, 1], 'white');
  island(-22, 6, -4, 3, 3, 4, 6);
  tree(-22, 6, -4, 3);
  island(22, -8, 5, 3, 3, 4, 8);
  post(22, -8, 5, 1);
  return finish();
}

/** Une île par climat, éparpillées sur la mer. */
export function buildArchipelago({ snow }) {
  const { island, palm, house, tree, post, column, box, finish } = createBuilder({ snow });
  const DUNE = ['sand', 'sand', 'stone'];
  island(0, 0, 0, 8, 8, 6, 1);
  house(-5, -5, 0);
  post(3, 4, 0, 2);
  tree(4, -4, 0, 4);
  island(17, -3, 1, 5, 5, 5, 3, DUNE);
  palm(17, -4, 1, 6);
  post(19, 0, 1, 1);
  island(-14, 11, -2, 5, 4, 5, 6, DUNE);
  palm(-15, 10, -2, 5);
  island(2, 17, -4, 4, 4, 4, 8);
  tree(2, 16, -4, 3);
  island(-15, -8, 3, 4, 4, 5, 9, ['snow', 'dirt', 'stone']);
  column(-15, -8, 3, 3, 'crystal');
  box([12, 15], [11, 12], [-5, -5], 'planks');
  column(13, 11, -5, 5, 'post');
  box([13, 15], [11, 11], [-3, -1], 'red');
  return finish();
}

/** Podium au milieu du village. */
export function buildVillage({ snow }) {
  const { island, house, tree, figure, box, post, column, finish } = createBuilder({ snow });
  island(0, 0, 0, 15, 12, 9, 1);
  house(-12, -7, 0);
  house(4, -10, 0);
  tree(-3, -9, 0, 5);
  tree(12, 0, 0, 5);
  box([-7, -4], [3, 5], [1, 2], 'iron');
  box([-2, 1], [3, 5], [1, 4], 'gold');
  box([3, 6], [3, 5], [1, 1], 'roof');
  figure(-6, 4, 2, 'emerald');
  figure(-1, 4, 4, 'violet');
  figure(4, 4, 1, 'red');
  post(-10, 5, 0, 2);
  post(9, 5, 0, 2);
  for (const x of [-9, 8]) {
    column(x, 1, 0, 7, 'post');
    box([x + 1, x + 2], [1, 1], [4, 7], 'violet');
  }
  island(-23, 8, -4, 3, 3, 4, 7);
  tree(-23, 8, -4, 3);
  island(22, -8, 4, 4, 3, 4, 12);
  figure(21, -8, 4, 'gold');
  return finish();
}

/** Forge du Nether et sa coulée de lave. */
export function buildForge() {
  const { put, island, box, column, glowing, lantern, post, finish } = createBuilder();
  const NETHER = ['netherrack', 'netherrack', 'blackstone'];
  const LAVA = [255, 140, 50];
  island(0, 0, 0, 14, 11, 9, 5, NETHER);
  // Le fourneau, ouvert vers nous.
  box([-9, -2], [-7, -1], [1, 6], 'blackstone');
  box([-8, -3], [-6, -2], [7, 8], 'blackstone');
  box([-7, -5], [-5, -3], [9, 13], 'blackstone');
  box([-7, -4], [-1, -1], [2, 4], 'lava');
  glowing(-6, 0, 1, 'lava', LAVA);
  glowing(-5, 0, 1, 'lava', LAVA);
  // La coulée descend jusqu'au bord de l'île.
  for (let y = 1; y <= 9; y++) {
    for (const x of [-6, -5]) {
      if (y % 3 === 0) glowing(x, y, 0, 'lava', LAVA);
      else put(x, y, 0, 'lava');
    }
  }
  box([-6, -5], [10, 10], [-7, 0], 'lava');
  // Enclume.
  box([1, 4], [1, 2], [1, 1], 'blackstone');
  box([2, 3], [1, 2], [2, 2], 'iron');
  box([0, 5], [1, 2], [3, 3], 'iron');
  // Râtelier et réserves.
  box([5, 10], [-6, -6], [1, 4], 'planks');
  [
    [6, 'diamond'],
    [8, 'gold'],
    [10, 'iron'],
  ].forEach(([x, type]) => {
    column(x, -5, 0, 4, 'post');
    box([x - 1, x], [-5, -5], [4, 5], type);
  });
  box([8, 9], [3, 4], [1, 1], 'gold');
  put(8, 3, 2, 'gold');
  put(6, 6, 1, 'barrel');
  put(7, 6, 1, 'barrel');
  post(10, 0, 0, 2);
  post(2, 7, 0, 2);
  lantern(-6, -4, 14);
  island(-23, 7, -4, 3, 3, 4, 7, NETHER);
  glowing(-23, 7, -3, 'lava', LAVA);
  island(21, -8, 5, 3, 3, 4, 9, NETHER);
  column(21, -8, 5, 4, 'blackstone');
  return finish();
}

/** Tour de guet et sa parabole au-dessus des arbres. */
export function buildForest({ snow }) {
  const { put, island, tree, column, box, lantern, post, finish } = createBuilder({ snow });
  island(0, 0, 0, 14, 12, 9, 6);
  for (const [x, y, height] of [
    [-10, -4, 5],
    [-5, -9, 6],
    [3, -10, 5],
    [10, -4, 6],
    [-9, 5, 4],
    [9, 5, 4],
  ]) {
    tree(x, y, 0, height);
  }
  for (const x of [-3, 2]) {
    for (const y of [-3, 2]) column(x, y, 0, 7, 'log');
  }
  box([-3, 2], [-3, 2], [4, 4], 'post');
  box([-4, 3], [-4, 3], [8, 8], 'planks');
  for (const x of [-4, 3]) {
    for (const y of [-4, 3]) put(x, y, 9, 'post');
  }
  column(-1, -1, 8, 2, 'iron');
  for (let dx = -3; dx <= 3; dx++) {
    for (let dz = -3; dz <= 3; dz++) {
      const reach = Math.hypot(dx, dz);
      if (reach <= 3.2) put(-1 + dx, reach > 2 ? 0 : -1, 13 + dz, reach > 2 ? 'iron' : 'white');
    }
  }
  put(-1, 1, 13, 'red');
  lantern(3, 3, 10);
  post(4, 8, 0, 2);
  post(-3, 8, 0, 2);
  island(-23, 7, -4, 4, 3, 4, 7);
  tree(-23, 7, -4, 4);
  island(22, -8, 4, 3, 3, 4, 9);
  tree(22, -8, 4, 3);
  return finish();
}
