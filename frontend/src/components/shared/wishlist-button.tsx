"use client";

import { Heart } from "@/components/icons/figma-icons";
import { Button } from "@/components/ui/button";
import { useWishlist } from "@/lib/use-wishlist";
import { cn } from "@/lib/utils";

/** The heart: outline until saved, then filled red. `label` stays the same; the state is aria-pressed. */
export function WishlistButton({ productId, label, className }: { productId: number; label: string; className?: string }) {
  const { saved, toggle } = useWishlist(productId);
  return (
    <Button type="button" variant="outline" size="icon" className={cn("wishlist-button", className)}
      aria-label={label} aria-pressed={saved} title={saved ? "Saved to wishlist" : "Save to wishlist"} onClick={() => void toggle()}>
      <Heart size={18} aria-hidden="true" />
    </Button>
  );
}
