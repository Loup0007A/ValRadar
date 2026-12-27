/** Dessine les bannières du site en pixel art : `npm run art`. */
import { writeFileSync } from 'node:fs';
import { paint } from './paint.mjs';
import { encodePng } from './png.mjs';
import { SCENES } from './scenes.mjs';

const SNOW = { count: 420, color: [240, 248, 250] };

function save(name, scene, snow) {
  const particles = snow ? SNOW : scene.particles;
  const pixels = paint({ ...scene, particles }, scene.build({ snow }));
  const file = new URL(`../../public/art/${name}.png`, import.meta.url);
  writeFileSync(file, encodePng(scene.width, scene.height, pixels));
}

for (const [name, scene] of Object.entries(SCENES)) {
  save(name, scene, false);
  if (scene.snowy) save(`${name}-christmas`, scene, true);
}
