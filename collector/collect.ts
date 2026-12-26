/**
 * Relève ce que l'API n'archive pas, pour les graphiques du site.
 *
 *   npm run collect -- <dossier>
 *
 * Les prix sont ajoutés et les classements remplacés à chaque passage. L'activité, qui demande plusieurs centaines de requêtes,
 * n'est recalculée qu'une fois par jour.
 */
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import type { z } from 'zod';
import { activityArchiveSchema, marketArchiveSchema } from '@/api/archive';
import { fetchAuctions, fetchShopPrices, fetchShops } from '@/api/client';
import { summarizeActivity } from '@/domain/activity';
import { buildCatalog } from '@/domain/catalog';
import { appendPrices } from '@/domain/priceArchive';
import { collectBoards, collectVisits } from './players';

const ACTIVITY_INTERVAL_MS = 20 * 3_600_000;

const directory = process.argv[2];
if (!directory) throw new Error('Usage : npm run collect -- <dossier>');
const pathTo = (file: string) => join(directory, file);
await mkdir(directory, { recursive: true });

/** Un fichier absent donne null ; un fichier illisible arrête tout plutôt que d'effacer l'historique. */
async function load<T>(file: string, schema: z.ZodType<T>): Promise<T | null> {
  try {
    return schema.parse(JSON.parse(await readFile(pathTo(file), 'utf8')));
  } catch (error) {
    if (error instanceof Error && 'code' in error && error.code === 'ENOENT') return null;
    throw error;
  }
}

const save = (file: string, data: unknown) => writeFile(pathTo(file), JSON.stringify(data));

const shops = await fetchShops();
const catalog = buildCatalog(shops, await fetchShopPrices(), await fetchAuctions());
const market = (await load('market.json', marketArchiveSchema)) ?? { times: [], prices: {} };
await save('market.json', appendPrices(market, catalog.items, Date.now()));
console.log(`Prix : ${catalog.items.length} objets`);

const { boards, names } = await collectBoards();
await save('boards.json', { updatedAt: new Date().toISOString(), boards });
console.log(`Classements : ${Object.keys(boards).length}`);

const activity = await load('activity.json', activityArchiveSchema);
if (!activity || Date.now() - Date.parse(activity.updatedAt) > ACTIVITY_INTERVAL_MS) {
  for (const { ownerName } of shops) names.add(ownerName);
  const visits = await collectVisits(names);
  await save('activity.json', summarizeActivity(visits, Date.now(), activity?.daily ?? []));
  console.log(`Activité : ${visits.length} joueurs`);
}
