/** Construit le marché flottant, bloc par bloc. x va vers la droite, y vers la gauche, z vers le haut. */

const noise = (x, y, seed = 0) => {
  const value = Math.sin(x * 127.1 + y * 311.7 + seed * 74.7) * 43758.5453;
  return value - Math.floor(value);
};

export function buildWorld({ snow }) {
  const blocks = new Map();
  const lights = [];
  const put = (x, y, z, type) => blocks.set(`${x},${y},${z}`, { x, y, z, type });
  const has = (x, y, z) => blocks.has(`${x},${y},${z}`);
  const lantern = (x, y, z) => {
    put(x, y, z, 'lantern');
    lights.push({ x, y, z });
  };

  const island = (cx, cy, z, rx, ry, depth, seed) => {
    for (let x = -rx - 1; x <= rx + 1; x++) {
      for (let y = -ry - 1; y <= ry + 1; y++) {
        const distance = Math.hypot(x / rx, y / ry) + (noise(x, y, seed) - 0.5) * 0.22;
        if (distance > 1) continue;
        const bottom = Math.round((1 - distance) * depth + noise(y, x, seed) * 2.2) + 1;
        put(cx + x, cy + y, z, snow && noise(x, y, seed + 5) > 0.22 ? 'snow' : 'grass');
        for (let d = 1; d <= bottom; d++) put(cx + x, cy + y, z - d, d < 3 ? 'dirt' : 'stone');
      }
    }
  };

  const tree = (x, y, z, height) => {
    for (let h = 1; h <= height; h++) put(x, y, z + h, 'log');
    for (let layer = 0; layer < 5; layer++) {
      const radius = [2.3, 2.3, 1.5, 1.5, 0.6][layer];
      for (let dx = -2; dx <= 2; dx++) {
        for (let dy = -2; dy <= 2; dy++) {
          if (Math.hypot(dx, dy) > radius) continue;
          const top = z + height - 1 + layer;
          if (dx === 0 && dy === 0 && layer < 2) continue;
          put(x + dx, y + dy, top, 'leaves');
        }
      }
    }
    if (snow) capWithSnow(x - 2, x + 2, y - 2, y + 2, z + height);
  };

  const capWithSnow = (x0, x1, y0, y1, minZ) => {
    for (const block of [...blocks.values()]) {
      const inside = block.x >= x0 && block.x <= x1 && block.y >= y0 && block.y <= y1;
      if (inside && block.z >= minZ && !has(block.x, block.y, block.z + 1)) {
        if (block.type === 'leaves' && noise(block.x, block.y, 3) > 0.3) block.type = 'snowLeaves';
      }
    }
  };

  const stall = (x, y, z, cloth, goods) => {
    for (const [dx, dy] of [
      [0, 0],
      [4, 0],
      [0, 3],
      [4, 3],
    ]) {
      for (let h = 1; h <= 3; h++) put(x + dx, y + dy, z + h, 'post');
    }
    for (let dx = 1; dx < 4; dx++) {
      put(x + dx, y + 3, z + 1, 'planks');
      put(x + dx, y + 3, z + 2, goods[dx - 1]);
      put(x + dx, y, z + 1, 'barrel');
    }
    for (let dx = -1; dx <= 5; dx++) {
      for (let dy = -1; dy <= 4; dy++) put(x + dx, y + dy, z + 4, dx % 2 === 0 ? 'white' : cloth);
      for (let dy = 0; dy <= 3; dy++) put(x + dx, y + dy, z + 5, dx % 2 === 0 ? 'white' : cloth);
    }
    lantern(x + 5, y + 4, z + 3);
  };

  const house = (x, y, z) => {
    for (let dx = 0; dx <= 5; dx++) {
      for (let dy = 0; dy <= 5; dy++) {
        for (let h = 1; h <= 5; h++) {
          const wall = dx === 0 || dx === 5 || dy === 0 || dy === 5;
          if (!wall) continue;
          const corner = (dx === 0 || dx === 5) && (dy === 0 || dy === 5);
          const window = (h === 3 || h === 4) && (dx === 2 || dx === 3 || dy === 2 || dy === 3);
          put(
            x + dx,
            y + dy,
            z + h,
            corner ? 'log' : window ? 'window' : h === 1 ? 'stone' : 'planks',
          );
        }
      }
    }
    for (let level = 0; level <= 3; level++) {
      for (let dx = -1 + level; dx <= 6 - level; dx++) {
        for (let dy = -1; dy <= 6; dy++)
          put(x + dx, y + dy, z + 6 + level, snow ? 'snowRoof' : 'roof');
      }
    }
    lights.push({ x: x + 7, y: y + 3, z: z + 3 }, { x: x + 3, y: y + 7, z: z + 3 });
  };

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

  return { blocks: [...blocks.values()], has, lights };
}
