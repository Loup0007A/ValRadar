import { expect, it, vi } from 'vitest';
import { shop } from '@/test/builders';
import { ApiError, fetchPlayer, fetchShops } from './client';

it('suit la taille de page imposée par le serveur et ignore les lignes invalides', async () => {
  const rows: unknown[] = [shop(), { id: 'cassé' }, shop()];
  const fetchMock = vi.fn((url: string) => {
    const offset = Number(new URL(url).searchParams.get('offset'));
    return Promise.resolve(
      Response.json({ data: { limit: 2, shops: rows.slice(offset, offset + 2) } }),
    );
  });
  vi.stubGlobal('fetch', fetchMock);

  await expect(fetchShops()).resolves.toHaveLength(2);
  expect(fetchMock).toHaveBeenCalledTimes(2);
});

it('transmet le code des erreurs HTTP', async () => {
  vi.stubGlobal('fetch', () => Promise.resolve(new Response(null, { status: 404 })));
  await expect(fetchPlayer('Personne')).rejects.toEqual(new ApiError(404));
});
