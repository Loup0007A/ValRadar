/**
 * Met à jour la copie de secours des relevés livrée avec le site. En cas d'échec, l'ancienne copie
 * reste en place : un déploiement ne doit jamais dépendre du réseau.
 */
import { writeFile } from 'node:fs/promises';

const SOURCE = 'https://raw.githubusercontent.com/Loup0007A/ValRadar/data';

for (const file of ['market.json', 'activity.json', 'boards.json']) {
  try {
    const response = await fetch(`${SOURCE}/${file}`, { signal: AbortSignal.timeout(10_000) });
    if (!response.ok) throw new Error(`réponse ${response.status}`);
    const content = JSON.stringify(await response.json());
    await writeFile(new URL(`../public/archive/${file}`, import.meta.url), content);
    console.log(`${file} : à jour`);
  } catch (error) {
    console.warn(`${file} : copie précédente gardée (${error})`);
  }
}
