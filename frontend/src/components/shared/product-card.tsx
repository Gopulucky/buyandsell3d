"use client";

import Link from "next/link";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { WishlistButton } from "@/components/shared/wishlist-button";
import { useCountry } from "@/stores/region-store";
import { availableFormats, fileFormat, productImage, productThumb, purchasePrice, type ProductCardData, type PurchaseType } from "@/lib/marketplace";
import { displayPrice } from "@/lib/region";
import { ProductImage } from "@/components/shared/product-image";

export type { ProductCardData } from "@/lib/marketplace";

const BADGES: Record<PurchaseType, string> = { digital: "Digital model", physical: "Printed product" };
/** Shorter words when a card carries both tags. */
const SHORT_BADGES: Record<PurchaseType, string> = { digital: "Digital", physical: "Printed" };

export function ProductCard({
  p,
  className,
  format,
  showType = false,
}: {
  p: ProductCardData;
  className?: string;
  /** The product type the shopper is filtering by, if any. */
  format?: string;
  /** Tag Digital/Printed; grids set it with showsFormatTags. Otherwise a download shows its file type. */
  showType?: boolean;
}) {
  const country = useCountry();
  const href = `/marketplace/${p.id}`;

  // One price: the format being filtered, or else everything on offer.
  const offered = availableFormats(p).filter((value) => !format || value === format);
  const words = offered.length > 1 ? SHORT_BADGES : BADGES;
  const file = offered.includes("digital") ? fileFormat(p) : undefined;
  const tags = showType
    ? offered.map((value) => ({ kind: value, label: words[value] }))
    : file ? [{ kind: "file", label: file }] : [];
  const lowest = offered
    .map((value) => ({ value, amount: purchasePrice(p, value) }))
    .filter((entry): entry is { value: PurchaseType; amount: number } => entry.amount !== undefined)
    .sort((a, b) => a.amount - b.amount);
  const price = lowest[0] ? displayPrice(lowest[0].amount, p.currency, country) : null;

  return (
    <article className={cn("market-product market-product--card", className)}>
      <div className="market-product-media">
        <Link href={href} className="market-product-image" aria-label={`View ${p.title}`}>
          <ProductImage src={productThumb(p)} fallbackSrc={productImage(p)} title={p.title} />
        </Link>
        {p.is_featured && <span className="market-product-featured">Featured</span>}
        {tags.length > 0 && <span className="market-product-badges">
          {tags.map((tag) => <span key={tag.kind} className={`market-product-badge market-product-badge--${tag.kind}`}>{tag.label}</span>)}
        </span>}
        <WishlistButton productId={p.id} label={`Save ${p.title} to wishlist`} className="market-product-save" />
      </div>
      <div className="market-product-info">
        {p.category && <p className="market-product-category">{p.category}</p>}
        <h3><Link href={href}>{p.title}</Link></h3>
        {p.creator_name && <p className="market-product-creator">
          By {p.creator_id ? <Link href={`/creators/${p.creator_id}`}>{p.creator_name}</Link> : p.creator_name}
        </p>}
        <div className="market-product-buy">
          <p className="market-product-price">
            {price ? <>
              <span>{lowest.length > 1 && <small>From </small>}{price.main}</span>
              {price.charged && <small>Charged {price.charged}</small>}
              {lowest[0].value === "physical" && <small>plus shipping</small>}
            </> : <small>Price unavailable</small>}
          </p>
          <Button asChild variant="outline" className="market-product-view">
            <Link href={href}>View product</Link>
          </Button>
        </div>
      </div>
    </article>
  );
}
