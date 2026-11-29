import type { ProductCardData } from "@/lib/marketplace";

export interface DiscoveryRow { title: string; products: ProductCardData[] }

/**
 * The row that ends a product page: similar designs, else the creator's other
 * designs, else the same category. Never the product being looked at.
 */
export function discoveryRow({ productId, similar, byCreator, byCategory, creatorName, category }: {
  productId: number;
  similar: ProductCardData[];
  byCreator: ProductCardData[];
  byCategory: ProductCardData[];
  creatorName?: string | null;
  category?: string | null;
}): DiscoveryRow | null {
  const sources: [string, ProductCardData[]][] = [
    ["Similar designs", similar],
    [`More from ${creatorName || "this creator"}`, byCreator],
    [category ? `More ${category} designs` : "More designs", byCategory],
  ];
  for (const [title, list] of sources) {
    const products = list.filter((product) => product.id !== productId).slice(0, 4);
    if (products.length) return { title, products };
  }
  return null;
}
