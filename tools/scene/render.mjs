/** Dessine la bannière du site en pixel art : `node tools/scene/render.mjs`. */
import { writeFileSync } from 'node:fs';
import { encodePng } from './png.mjs';
import { buildWorld } from './world.mjs';

const WIDTH = 960;
const HEIGHT = 340;
const HALF_W = 6;
const HALF_H = 3;
const CUBE_H = 7;
const ORIGIN = { x: 690, y: 168 };

/** Couleur du dessus, puis des côtés. */
const COLORS = {
  grass: ['#5da84f', '#7a5a3a'],
  snow: ['#e6f0f2', '#8a7360'],
  dirt: ['#7a5a3a', '#7a5a3a'],
  stone: ['#7d8584', '#6c7574'],
  path: ['#a58a5c', '#7a5a3a'],
  log: ['#a07c4c', '#5d4428'],
  leaves: ['#3f8a4c', '#33753f'],
  snowLeaves: ['#dfecee', '#3a7a48'],
  planks: ['#b98d55', '#a87d49'],
  post: ['#7a5934', '#6a4c2b'],
  barrel: ['#8d6538', '#78532c'],
  roof: ['#99503d', '#82412f'],
  snowRoof: ['#e6f0f2', '#82412f'],
  white: ['#eee9db', '#d9d2c1'],
  red: ['#c9443c', '#ad352f'],
  green: ['#3f9d62', '#33844f'],
  blue: ['#3d7fae', '#316a93'],
  gold: ['#f0c244', '#d9a62e'],
  emerald: ['#4fd28a', '#33b06d'],
  diamond: ['#7fe0e2', '#58bfc6'],
  wheat: ['#e0bd5a', '#c49c3c'],
  lantern: ['#ffe9a3', '#ffc95a'],
  window: ['#ffd877', '#ffbe55'],
};
const EMISSIVE = new Set(['lantern', 'window']);

const rgb = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
const PALETTE = Object.fromEntries(
  Object.entries(COLORS).map(([type, colors]) => [type, colors.map(rgb)]),
);
const FACE_LIGHT = { top: 0.74, left: 0.42, right: 0.56 };
const MOONLIGHT = [0.72, 0.88, 1.0];
const LAMPLIGHT = [1.0, 0.68, 0.32];

const hash = (a, b, c = 0) => {
  let h = Math.imul(a | 0, 374761393) ^ Math.imul(b | 0, 668265263) ^ Math.imul(c | 0, 2147483647);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
};
const mix = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);
const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map((v) => v / 16 - 0.47);
const dither = (x, y) => BAYER[(y & 3) * 4 + (x & 3)];

function drawSky(image) {
  const stops = [
    [0, rgb('#0a1526')],
    [0.45, rgb('#123447')],
    [0.78, rgb('#23605c')],
    [1, rgb('#4d8f74')],
  ];
  const BANDS = 26;
  for (let y = 0; y < HEIGHT; y++) {
    for (let x = 0; x < WIDTH; x++) {
      const t = Math.min(1, Math.max(0, Math.round((y / HEIGHT) * BANDS + dither(x, y)) / BANDS));
      const i = Math.max(
        1,
        stops.findIndex(([at]) => at >= t),
      );
      const [from, a] = stops[i - 1];
      const [to, b] = stops[i];
      let color = mix(a, b, (t - from) / (to - from));

      // Aurores : deux rideaux ondulants, plus denses vers le bas.
      for (const [base, amplitude, speed, strength] of [
        [62, 20, 0.011, 0.5],
        [104, 15, 0.017, 0.32],
      ]) {
        const edge = base + Math.sin(x * speed + base) * amplitude + Math.sin(x * speed * 2.7) * 6;
        const above = edge - y;
        if (above > 0 && above < 58) {
          const curtain = 0.62 + 0.38 * Math.sin(x * 0.09 + Math.sin(x * 0.023) * 4);
          const level = Math.round((1 - above / 58) * curtain * strength * 9 + dither(x, y)) / 9;
          color = mix(color, [92, 226, 160], Math.max(0, level));
        }
      }
      if (y < 200 && hash(x, y, 9) > 0.9982)
        color = mix(color, [235, 245, 240], 0.45 + hash(y, x) * 0.5);
      image.set(color, (y * WIDTH + x) * 3);
    }
  }
}

function drawBlocks(image, { blocks, has, lights }) {
  const visible = blocks
    .filter(({ x, y, z }) => !(has(x + 1, y, z) && has(x, y + 1, z) && has(x, y, z + 1)))
    .sort((a, b) => a.x + a.y - (b.x + b.y) || a.z - b.z);

  for (const { x, y, z, type } of visible) {
    const left = ORIGIN.x + (x - y) * HALF_W - HALF_W;
    const top = ORIGIN.y + (x + y) * HALF_H - z * CUBE_H - HALF_H;
    const lamp = { top: 0, left: 0, right: 0 };
    const faces = { top: [0, 0, 0.6], left: [0, 0.6, 0], right: [0.6, 0, 0] };
    for (const light of lights) {
      for (const [face, [nx, ny, nz]] of Object.entries(faces)) {
        const d = Math.hypot(light.x - x - nx, light.y - y - ny, light.z - z - nz);
        const facing =
          (light.x - x) * nx + (light.y - y) * ny + (light.z - z) * nz > -0.4 ? 1 : 0.25;
        lamp[face] += (facing * 1.5) / (1 + d * d * 0.16);
      }
    }
    const covered = has(x, y, z + 1);
    const shade = {
      top: has(x - 1, y, z + 1) || has(x, y - 1, z + 1) ? 0.8 : 1,
      left: has(x, y + 1, z - 1) ? 0.86 : 1,
      right: has(x + 1, y, z - 1) ? 0.86 : 1,
    };

    for (let px = 0; px < HALF_W * 2; px++) {
      const slope = Math.floor((px < HALF_W ? px : HALF_W * 2 - 1 - px) / 2) + 1;
      const topStart = HALF_H - slope;
      const topEnd = HALF_H + slope;
      for (let py = topStart; py < topEnd + CUBE_H; py++) {
        const face = py < topEnd ? 'top' : px < HALF_W ? 'left' : 'right';
        const sx = left + px;
        const sy = top + py;
        if (sx < 0 || sy < 0 || sx >= WIDTH || sy >= HEIGHT) continue;

        const depth = py - topEnd;
        const capped = ['grass', 'snow', 'snowRoof', 'snowLeaves'].includes(type);
        const overhang = 1 + (hash(x * 7 + (px >> 1), y, z) > 0.5 ? 1 : 0);
        const useTop = face === 'top' || (capped && !covered && depth <= overhang);
        let color = PALETTE[type][useTop ? 0 : 1];

        const grain = hash((px >> 1) + x * 13 + z * 5, (py >> 1) + y * 17, z + 3);
        let light = 0.88 + Math.floor(grain * 3) * 0.1;
        if (face !== 'top' && (type === 'planks' || type === 'barrel') && depth % 3 === 2)
          light *= 0.72;
        if (face !== 'top' && type === 'log' && (px >> 1) % 2 === 0) light *= 0.8;

        if (EMISSIVE.has(type)) {
          color = color.map((v) => v * (0.92 + grain * 0.12));
        } else {
          color = color.map((v, c) => {
            const lit =
              FACE_LIGHT[face] * MOONLIGHT[c] * shade[face] +
              Math.min(1.1, lamp[face]) * LAMPLIGHT[c] * 0.62;
            return Math.min(255, v * light * lit);
          });
        }
        // Les îles se fondent dans la brume vers le bas.
        const mist = Math.min(0.55, Math.max(0, (-z - 4) * 0.045));
        image.set(mix(color, [44, 104, 94], mist), (sy * WIDTH + sx) * 3);
      }
    }
  }
}

function drawGlow(image, lights) {
  const RADIUS = 26;
  for (const { x, y, z } of lights) {
    const cx = ORIGIN.x + (x - y) * HALF_W;
    const cy = ORIGIN.y + (x + y) * HALF_H - z * CUBE_H + 3;
    for (let dy = -RADIUS; dy <= RADIUS; dy++) {
      for (let dx = -RADIUS; dx <= RADIUS; dx++) {
        const px = cx + dx;
        const py = cy + dy;
        if (px < 0 || py < 0 || px >= WIDTH || py >= HEIGHT) continue;
        const falloff = Math.max(0, 1 - Math.hypot(dx, dy) / RADIUS) ** 2;
        const level = Math.max(0, Math.round(falloff * 6 + dither(px, py))) / 6;
        const at = (py * WIDTH + px) * 3;
        [255, 176, 82].forEach((v, c) => {
          image[at + c] = Math.min(255, image[at + c] + v * level * 0.32);
        });
      }
    }
  }
}

function drawSnowfall(image) {
  for (let i = 0; i < 420; i++) {
    const x = Math.floor(hash(i, 1) * WIDTH);
    const y = Math.floor(hash(i, 2) * HEIGHT);
    const size = hash(i, 3) > 0.75 ? 2 : 1;
    for (let dy = 0; dy < size; dy++) {
      for (let dx = 0; dx < size; dx++) {
        if (x + dx >= WIDTH || y + dy >= HEIGHT) continue;
        const at = ((y + dy) * WIDTH + x + dx) * 3;
        image.set(mix([...image.subarray(at, at + 3)], [240, 248, 250], 0.7), at);
      }
    }
  }
}

for (const [name, snow] of [
  ['market', false],
  ['market-christmas', true],
]) {
  const image = new Float32Array(WIDTH * HEIGHT * 3);
  const world = buildWorld({ snow });
  drawSky(image);
  drawBlocks(image, world);
  drawGlow(image, world.lights);
  if (snow) drawSnowfall(image);
  const file = new URL(`../../public/art/${name}.png`, import.meta.url);
  writeFileSync(file, encodePng(WIDTH, HEIGHT, Uint8Array.from(image)));
}
