import type { ApiAuction, ApiShop, ApiShopPrice } from '@/api/schemas';
import { estimatePrice } from './estimate';
import { itemId, normalize } from './text';
import type { History, Identity, Item, Offer } from './types';

export interface Catalog {
  /** Triés par nom. */
  items: Item[];
  byId: ReadonlyMap<string, Item>;
}

interface Group {
  id: string;
  name: string;
  material: string;
  shops: ApiShop[];
  auctions: ApiAuction[];
}

export function buildCatalog(
  shops: readonly ApiShop[],
  prices: readonly ApiShopPrice[],
  auctions: readonly ApiAuction[],
): Catalog {
  const groups = new Map<string, Group>();
  const groupFor = ({ material, name }: { material: string; name: string }): Group => {
    const id = itemId(material, name);
    let group = groups.get(id);
    if (!group) {
      group = { id, name: name.trim(), material, shops: [], auctions: [] };
      groups.set(id, group);
    }
    return group;
  };

  for (const shop of shops) groupFor(shop).shops.push(shop);
  for (const auction of auctions) {
    if (auction.status === 'LISTED') groupFor(auction).auctions.push(auction);
  }

  const pricesByMaterial = Map.groupBy(prices, (price) => price.itemKey.split(':', 1)[0] ?? '');
  const namesByMaterial = Map.groupBy(groups.values(), (group) => group.material.toLowerCase());
  const items = [...groups.values()]
    .map((group) => {
      const material = group.material.toLowerCase();
      const isOnlyName = namesByMaterial.get(material)?.length === 1;
      return toItem(group, pricesByMaterial.get(material) ?? [], isOnlyName);
    })
    .sort((a, b) => a.name.localeCompare(b.name, 'fr'));

  return { items, byId: new Map(items.map((item) => [item.id, item])) };
}

function toItem(group: Group, prices: readonly ApiShopPrice[], isOnlyName: boolean): Item {
  const active = group.shops.filter((shop) => shop.remainingStock > 0);
  const sellers = active.filter((shop) => shop.type === 'sell').map(shopToOffer);
  const buyers = active.filter((shop) => shop.type === 'buy').map(shopToOffer);
  const auctions = group.auctions.map(auctionToOffer);
  const { identity, history } = identify(active, prices, isOnlyName);

  return {
    id: group.id,
    name: group.name,
    material: group.material,
    sellers: sellers.sort((a, b) => a.unitPrice - b.unitPrice),
    buyers: buyers.sort((a, b) => b.unitPrice - a.unitPrice),
    auctions: auctions.sort((a, b) => a.unitPrice - b.unitPrice),
    idle: group.shops.filter((shop) => shop.remainingStock <= 0).map(shopToOffer),
    identity,
    history,
    estimate: estimatePrice({
      identity,
      history,
      sellers,
      auctions,
      auctionsComparable: new Set(group.auctions.map((auction) => auction.itemKey)).size === 1,
    }),
  };
}

/**
 * Les shops n'exposent pas l'`itemKey` de leur objet, contrairement aux statistiques de prix. On les
 * rapproche par leurs bornes : si tous les shops actifs d'un nom vendent le même objet, leur prix le
 * plus bas et le plus haut sont exactement ceux publiés pour une clé de ce matériau.
 */
function identify(
  active: readonly ApiShop[],
  prices: readonly ApiShopPrice[],
  isOnlyName: boolean,
): { identity: Identity; history: History | null } {
  if (active.length === 0) {
    // Tous les shops sont vides, donc aucune borne à comparer. Reste le cas sans ambiguïté : un seul
    // nom et une seule clé pour ce matériau.
    const [only, ...others] = prices;
    return only && isOnlyName && others.length === 0
      ? { identity: 'same', history: toHistory(only) }
      : { identity: 'unknown', history: null };
  }
  if (prices.length === 0) return { identity: 'unknown', history: null };

  const unitPrices = active.map(shopUnitPrice);
  const lowest = Math.min(...unitPrices);
  const highest = Math.max(...unitPrices);
  const matches = prices.filter(
    (price) => price.currentLowestPrice === lowest && price.currentHighestPrice === highest,
  );

  if (matches.length === 0) return { identity: 'mixed', history: null };
  // Un même prix unique pour plusieurs clés ne prouve rien : chaque shop peut avoir la sienne.
  if (matches.length > 1) {
    return { identity: active.length === 1 ? 'same' : 'unknown', history: null };
  }
  return { identity: 'same', history: matches[0] ? toHistory(matches[0]) : null };
}

function toHistory({
  median7d,
  average7d,
  average24h,
  sales7d,
  volume7d,
}: ApiShopPrice): History | null {
  if (median7d === null || !sales7d) return null;
  return {
    median: median7d,
    average: average7d ?? median7d,
    average24h,
    sales: sales7d,
    volume: volume7d ?? sales7d,
  };
}

const shopUnitPrice = (shop: ApiShop): number => shop.price / shop.stackAmount;

function shopToOffer(shop: ApiShop): Offer {
  return {
    id: shop.id,
    source: 'shop',
    side: shop.type,
    owner: shop.ownerName,
    unitPrice: shopUnitPrice(shop),
    quantity: shop.remainingStock,
    location: { world: shop.world, x: shop.x, y: shop.y, z: shop.z },
  };
}

function auctionToOffer(auction: ApiAuction): Offer {
  return {
    id: auction.id,
    source: 'auction',
    side: 'sell',
    owner: auction.sellerName,
    unitPrice: auction.unitPrice,
    quantity: auction.amount,
    ...(auction.expiredAt && { expiresAt: auction.expiredAt }),
  };
}

/** Tous les mots cherchés doivent apparaître ; les noms qui commencent par la recherche d'abord. */
export function searchItems(items: readonly Item[], query: string): Item[] {
  const needle = normalize(query);
  if (!needle) return [...items];
  const words = needle.split(' ');
  return items
    .map((item) => ({ item, name: normalize(item.name) }))
    .filter(({ name }) => words.every((word) => name.includes(word)))
    .sort((a, b) => Number(b.name.startsWith(needle)) - Number(a.name.startsWith(needle)))
    .map(({ item }) => item);
}
