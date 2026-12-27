/** Le cadre, la lumière et le ciel de chaque bannière. */
import { dither, hash, mix, rgb } from './paint.mjs';
import {
  buildArchipelago,
  buildBazaar,
  buildForest,
  buildForge,
  buildHarbor,
  buildMarket,
  buildMine,
  buildVillage,
} from './worlds.mjs';

const MOONLIGHT = [0.72, 0.88, 1.0];

/** Bandeau des pages : l'île est à droite du centre, à côté du titre. */
const BANNER = { width: 1280, height: 240, origin: { x: 868, y: 104 }, stars: 0 };

/** Soleil ou lune : un disque en gros pixels et son halo. */
const disc = (cx, cy, radius, color, halo) => (x, y, sky) => {
  const [bx, by] = [Math.floor(x / 3) * 3 + 1, Math.floor(y / 3) * 3 + 1];
  const distance = Math.hypot(bx - cx, by - cy);
  if (distance <= radius) return color;
  const level = Math.round(Math.max(0, 1 - (distance - radius) / halo) ** 2 * 7 + dither(x, y)) / 7;
  return mix(sky, color, Math.max(0, level) * 0.45);
};

/** Dunes, collines ou falaises en ombre chinoise, posées sur le bas du ciel. */
const ridge = (base, relief, step, color) => (x, y, sky) => {
  const column = Math.floor(x / step);
  const height =
    Math.sin(column * step * 0.012 + base) * relief +
    Math.sin(column * step * 0.031) * relief * 0.4 +
    hash(column, base) * 5;
  return y > base - Math.round(height / 3) * 3 ? color : sky;
};

/** Stalactites accrochées en haut de l'image. */
const stalactites = (depth, step, color, seed) => (x, y, sky) => {
  const column = Math.floor(x / step);
  const length = hash(column, seed) ** 2 * depth + Math.sin(column * 0.4 + seed) * 10 + 14;
  return y < Math.round(length / 4) * 4 ? color : sky;
};

const waves = (from, color) => (x, y, sky) => {
  if (y < from) return sky;
  const row = Math.floor(y / 4);
  const dash = hash(Math.floor((x + row * 23) / 14), row) > 0.86 && y % 4 < 2;
  return dash ? mix(sky, color, 0.5) : sky;
};

const layers =
  (...paints) =>
  (x, y, sky) =>
    paints.reduce((color, draw) => draw(x, y, color), sky);

export const SCENES = {
  market: {
    width: 960,
    height: 340,
    origin: { x: 690, y: 168 },
    stars: 200,
    build: buildMarket,
    snowy: true,
    light: MOONLIGHT,
    mist: [44, 104, 94],
    sky: [
      [0, '#0a1526'],
      [0.45, '#123447'],
      [0.78, '#23605c'],
      [1, '#4d8f74'],
    ],
    aurora: {
      color: [92, 226, 160],
      curtains: [
        [62, 20, 0.011, 0.5],
        [104, 15, 0.017, 0.32],
      ],
    },
  },
  mine: {
    ...BANNER,
    origin: { ...BANNER.origin, y: 120 },
    build: buildMine,
    light: [0.7, 0.95, 1.05],
    mist: rgb('#12464f'),
    sky: [
      [0, '#071a22'],
      [0.5, '#0e3a44'],
      [1, '#1d6468'],
    ],
    backdrop: layers(
      ridge(200, 26, 9, rgb('#0f3f48')),
      stalactites(64, 12, rgb('#0a2a33'), 3),
      stalactites(36, 9, rgb('#06161d'), 8),
    ),
  },
  bazar: {
    ...BANNER,
    origin: { ...BANNER.origin, y: 112 },
    build: buildBazaar,
    light: [1.12, 0.9, 0.78],
    mist: rgb('#8a4a3c'),
    sky: [
      [0, '#3b1d3f'],
      [0.35, '#8a3a48'],
      [0.65, '#d8743f'],
      [1, '#f0b257'],
    ],
    backdrop: layers(
      disc(1085, 122, 27, rgb('#ffe2a0'), 90),
      ridge(196, 18, 6, rgb('#a4523f')),
      ridge(222, 14, 6, rgb('#7c3b36')),
    ),
  },
  port: {
    ...BANNER,
    build: buildHarbor,
    snowy: true,
    stars: 130,
    light: [0.78, 0.9, 1.12],
    mist: rgb('#2a5a94'),
    sky: [
      [0, '#0b1535'],
      [0.45, '#1b3a72'],
      [0.8, '#3a72ac'],
      [1, '#6aa6cf'],
    ],
    backdrop: layers(disc(1120, 52, 18, rgb('#e9f1ff'), 60), waves(178, rgb('#bfe0f5'))),
  },
  archipel: {
    ...BANNER,
    origin: { ...BANNER.origin, y: 122 },
    build: buildArchipelago,
    snowy: true,
    light: [1.0, 1.08, 1.02],
    mist: rgb('#1f7f84'),
    sky: [
      [0, '#125a72'],
      [0.4, '#2f9aa0'],
      [0.62, '#8fd6bd'],
      [0.66, '#2b8f96'],
      [1, '#17696f'],
    ],
    backdrop: layers(disc(1090, 60, 20, rgb('#fff3c4'), 80), waves(160, rgb('#c9f5ea'))),
  },
  village: {
    ...BANNER,
    origin: { ...BANNER.origin, y: 130 },
    build: buildVillage,
    snowy: true,
    stars: 150,
    light: [0.88, 0.82, 1.1],
    mist: rgb('#5a3f86'),
    sky: [
      [0, '#170f33'],
      [0.45, '#3d2668'],
      [0.8, '#7d4a90'],
      [1, '#c9789a'],
    ],
    backdrop: layers(
      disc(1105, 56, 20, rgb('#f6e6ff'), 70),
      ridge(206, 22, 9, rgb('#4c2f72')),
      ridge(228, 14, 9, rgb('#38215a')),
    ),
  },
  forge: {
    ...BANNER,
    origin: { ...BANNER.origin, y: 132 },
    build: buildForge,
    light: [1.05, 0.8, 0.78],
    mist: rgb('#7a2a1e'),
    sky: [
      [0, '#1c0a10'],
      [0.5, '#4d1519'],
      [0.82, '#96331d'],
      [1, '#e0702c'],
    ],
    backdrop: layers(ridge(204, 30, 12, rgb('#5a1a1a')), stalactites(52, 14, rgb('#2c0d13'), 5)),
    particles: { count: 170, color: [255, 176, 84] },
  },
  foret: {
    ...BANNER,
    origin: { ...BANNER.origin, y: 140 },
    build: buildForest,
    snowy: true,
    stars: 130,
    light: MOONLIGHT,
    mist: rgb('#235c46'),
    sky: [
      [0, '#071c1e'],
      [0.45, '#0f4038'],
      [0.8, '#237056'],
      [1, '#56a56f'],
    ],
    aurora: {
      color: [130, 240, 150],
      curtains: [
        [52, 14, 0.012, 0.45],
        [88, 11, 0.018, 0.3],
      ],
    },
    backdrop: layers(ridge(204, 20, 6, rgb('#12483b')), ridge(226, 14, 6, rgb('#0c342d'))),
  },
};
