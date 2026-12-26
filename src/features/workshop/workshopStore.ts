import { z } from 'zod';
import { encodeBuild } from '@/domain/workshop';
import { createPersistentStore } from '@/lib/persistentStore';
import { TEMPLATES } from './templates';

const starter = TEMPLATES[2]?.build() ?? new Map<number, string>();

/** La construction du visiteur, dans le même format que les liens de partage. */
export const [workshopStore, useSavedBuild] = createPersistentStore(
  'valradar:ile',
  z.string(),
  encodeBuild(starter),
);
