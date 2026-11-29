import { useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { api } from "@/lib/api";
import { useAuthStore } from "@/stores/auth-store";

interface Saved { product_id: number }

/**
 * Whether one product is on the shopper's wishlist, and a toggle for it. Every
 * heart on a page shares one request; signing in or out clears the cache.
 */
export function useWishlist(productId: number) {
  const { isAuthenticated, user } = useAuthStore();
  const client = useQueryClient();
  const key = ["wishlist", user?.id];
  const { data } = useQuery({
    queryKey: key,
    queryFn: () => api.get<Saved[]>("/api/wishlist/"),
    enabled: isAuthenticated,
    staleTime: 60_000,
  });
  const saved = isAuthenticated && Array.isArray(data) && data.some((item) => item.product_id === productId);

  const toggle = async () => {
    if (!isAuthenticated) { toast.error("Sign in to save products to your wishlist."); return; }
    const write = (on: boolean) => client.setQueryData<Saved[]>(key, (list) => {
      const others = (list ?? []).filter((item) => item.product_id !== productId);
      return on ? [...others, { product_id: productId }] : others;
    });
    await client.cancelQueries({ queryKey: key });
    // Show the change at once; put it back if the server says no.
    write(!saved);
    try {
      if (saved) await api.delete(`/api/wishlist/${productId}`);
      else await api.post(`/api/wishlist/${productId}`);
      toast.success(saved ? "Removed from wishlist." : "Saved to wishlist.");
    } catch {
      write(saved);
      toast.error("Could not update your wishlist. Try again.");
    }
    void client.invalidateQueries({ queryKey: ["wishlist"] });
  };

  return { saved, toggle };
}
