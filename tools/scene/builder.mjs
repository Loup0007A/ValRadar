/** Outils pour poser des blocs. x va vers la droite, y vers la gauche, z vers le haut. */

export const noise = (x, y, seed = 0) => {
  const value = Math.sin(x * 127.1 + y * 311.7 + seed * 74.7) * 43758.5453;
  return value - Math.floor(value);
};

export function createBuilder({ snow = false } = {}) {
  const blocks = new Map();
  const lights = [];
  const put = (x, y, z, type) => blocks.set(`${x},${y},${z}`, { x, y, z, type });
  const has = (x, y, z) => blocks.has(`${x},${y},${z}`);
  const lantern = (x, y, z) => {
    put(x, y, z, 'lantern');
    lights.push({ x, y, z });
  };

  /** `skin` : dessus, sous-couche et roche de l'île. */
  const island = (cx, cy, z, rx, ry, depth, seed, skin = ['grass', 'dirt', 'stone']) => {
    const [top, soil, rock] = skin;
    for (let x = -rx - 1; x <= rx + 1; x++) {
      for (let y = -ry - 1; y <= ry + 1; y++) {
        const distance = Math.hypot(x / rx, y / ry) + (noise(x, y, seed) - 0.5) * 0.22;
        if (distance > 1) continue;
        const bottom = Math.round((1 - distance) * depth + noise(y, x, seed) * 2.2) + 1;
        put(cx + x, cy + y, z, snow && noise(x, y, seed + 5) > 0.22 ? 'snow' : top);
        for (let d = 1; d <= bottom; d++) put(cx + x, cy + y, z - d, d < 3 ? soil : rock);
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

  /** Bloc lumineux coloré, comme un cristal ou de la lave. */
  const glowing = (x, y, z, type, color) => {
    put(x, y, z, type);
    lights.push({ x, y, z, color: color.map((v) => v / 255), glow: color });
  };

  const column = (x, y, z, height, type) => {
    for (let h = 1; h <= height; h++) put(x, y, z + h, type);
  };

  const box = ([x0, x1], [y0, y1], [z0, z1], type) => {
    for (let x = x0; x <= x1; x++) {
      for (let y = y0; y <= y1; y++) {
        for (let z = z0; z <= z1; z++) put(x, y, z, type);
      }
    }
  };

  const palm = (x, y, z, height) => {
    column(x, y, z, height, 'log');
    const top = z + height + 1;
    put(x, y, top, 'palm');
    for (const [dx, dy] of [
      [1, 0],
      [-1, 0],
      [0, 1],
      [0, -1],
    ]) {
      put(x + dx, y + dy, top, 'palm');
      put(x + dx * 2, y + dy * 2, top, 'palm');
      put(x + dx * 3, y + dy * 3, top - 1, 'palm');
    }
  };

  /** Petit personnage de blocs, tourné vers nous. */
  const figure = (x, y, z, shirt) => {
    for (const dx of [0, 1]) {
      column(x + dx, y, z, 2, 'blue');
      box([x + dx, x + dx], [y, y], [z + 3, z + 5], shirt);
      box([x + dx, x + dx], [y, y], [z + 6, z + 7], 'skin');
      put(x + dx, y, z + 8, 'hair');
    }
    for (const dx of [-1, 2]) {
      put(x + dx, y, z + 5, shirt);
      put(x + dx, y, z + 4, 'skin');
    }
  };

  const post = (x, y, z, height) => {
    column(x, y, z, height, 'post');
    lantern(x, y, z + height + 1);
  };

  return {
    put,
    has,
    lantern,
    island,
    tree,
    stall,
    house,
    glowing,
    column,
    box,
    palm,
    figure,
    post,
    finish: () => ({ blocks: [...blocks.values()], has, lights }),
  };
}
