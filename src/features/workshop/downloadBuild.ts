import type { Build } from '@/domain/workshop';
import { renderBuild, SCENE, type View } from './scene';

const SCALE = 4;

/** Enregistre l'île en PNG agrandi sans flou, sur son ciel. */
export function downloadBuild(build: Build, view: View) {
  const source = document.createElement('canvas');
  const target = document.createElement('canvas');
  [source.width, source.height] = [SCENE.width, SCENE.height];
  [target.width, target.height] = [SCENE.width * SCALE, SCENE.height * SCALE];
  const [from, to] = [source.getContext('2d'), target.getContext('2d')];
  if (!from || !to) return;

  from.putImageData(renderBuild(build, view).image, 0, 0);
  const sky = to.createLinearGradient(0, 0, 0, target.height);
  sky.addColorStop(0, view.night ? '#081226' : '#5aa9dd');
  sky.addColorStop(1, view.night ? '#173a56' : '#cfe9f3');
  to.fillStyle = sky;
  to.fillRect(0, 0, target.width, target.height);
  to.imageSmoothingEnabled = false;
  to.drawImage(source, 0, 0, target.width, target.height);

  const link = document.createElement('a');
  link.href = target.toDataURL('image/png');
  link.download = 'mon-ile.png';
  link.click();
}
