import type { Item } from '@/domain/types';
import { plural } from '@/lib/format';

export function describeOffers({ sellers, buyers, auctions }: Item): string {
  const parts = [
    sellers.length > 0 && plural(sellers.length, 'shop vendeur', 'shops vendeurs'),
    buyers.length > 0 && plural(buyers.length, 'shop acheteur', 'shops acheteurs'),
    auctions.length > 0 && `${plural(auctions.length, 'annonce')} à l'HDV`,
  ].filter((part) => part !== false);
  return parts.length > 0 ? parts.join(', ') : 'En rupture partout';
}
