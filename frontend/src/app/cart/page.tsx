"use client";

import { useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useQueryClient } from "@tanstack/react-query";
import { Lock } from "lucide-react";
import { Minus, Plus, ShoppingCart, Trash2 } from "@/components/icons/figma-icons";
import { toast } from "sonner";
import { api } from "@/lib/api";
import { productImage, productThumb } from "@/lib/marketplace";
import { ThumbImage } from "@/components/shared/thumb-image";
import { formatMoney } from "@/lib/currency";
import { lineQuantity, MAX_QUANTITY, summarizeCart, unitPrice, withQuantity, type CartLine, type Discount } from "@/lib/cart-summary";
import { CART_KEY, useCart, type Cart } from "@/lib/use-cart";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { useRequireAuth } from "@/stores/auth-store";
import { MarketplaceShell } from "@/components/layout/marketplace-shell";
import { HoldBanner } from "@/components/marketplace/hold-banner";

const ISSUE_TEXT = {
  mixed_currency: "Your cart has items in different currencies. Remove the older USD items to check out in INR.",
  non_inr: "These older USD listings need the creator to set an INR price before you can check out.",
  needs_format: "Some items have no format chosen. Remove them and pick a format on the product page.",
  unavailable: "Some items cannot be bought right now. Remove them to check out; the total above leaves them out.",
} as const;

function formatLabel(line: CartLine) {
  const type = line.selected_config?.purchase_type;
  if (type === "digital") return "Digital file · instant download";
  if (type === "physical") return "Physical print · delivered to you";
  return "Format needed · choose it on the product page";
}

function CartSkeleton() {
  return (
    <div className="space-y-3" aria-hidden="true">
      {[1, 2, 3].map((i) => <Skeleton key={i} className="h-28 w-full" />)}
    </div>
  );
}

export default function CartPage() {
  const router = useRouter();
  const queryClient = useQueryClient();
  // The sign-in page reads `next` to say why the visitor landed there, and to bring them back.
  const { ready } = useRequireAuth("/login?next=%2Fcart");
  const { data: cart, isPending, isError, refetch } = useCart(ready);
  const [couponCode, setCouponCode] = useState("");
  const [discount, setDiscount] = useState<Discount | null>(null);
  const [couponError, setCouponError] = useState("");
  const [applying, setApplying] = useState(false);
  const inFlight = useRef(0);

  const lines = cart?.items ?? [];
  const summary = summarizeCart(lines, discount);
  const money = (amount: number | null) => (amount == null ? "—" : formatMoney(amount, summary.currency));

  /** Update the screen at once, then tell the server. The server's answer only replaces the screen
   *  when no other change is still on its way, so quick taps never flicker back. */
  async function change(id: number, quantity: number, request: () => Promise<Cart>, failure: string) {
    const before = queryClient.getQueryData<Cart>(CART_KEY);
    if (!before) return;
    queryClient.setQueryData<Cart>(CART_KEY, { ...before, items: withQuantity(before.items, id, quantity) });
    inFlight.current += 1;
    try {
      const fresh = await request();
      if (inFlight.current === 1) queryClient.setQueryData(CART_KEY, fresh);
    } catch {
      toast.error(failure);
      void queryClient.invalidateQueries({ queryKey: CART_KEY });
    } finally {
      inFlight.current -= 1;
    }
  }

  const setQuantity = (line: CartLine, quantity: number) =>
    change(line.id, quantity, () => api.put<Cart>(`/api/cart/items/${line.id}`, { quantity }), "Could not update the quantity");

  const remove = (line: CartLine) =>
    change(line.id, 0, async () => {
      const fresh = await api.delete<Cart>(`/api/cart/items/${line.id}`);
      toast.success("Item removed");
      return fresh;
    }, "Could not remove the item");

  async function applyCoupon() {
    const code = couponCode.trim();
    if (!code) return;
    setApplying(true);
    setCouponError("");
    setDiscount(null);
    try {
      setDiscount(await api.post<Discount>("/api/cart/apply-coupon", { code }));
      toast.success("Coupon applied");
    } catch (e) {
      setCouponError((e as { detail?: string }).detail || "This coupon is not valid");
    } finally {
      setApplying(false);
    }
  }

  function checkout() {
    if (!summary.canCheckout) return;
    if (discount) sessionStorage.setItem("coupon", discount.code);
    else sessionStorage.removeItem("coupon");
    router.push("/checkout");
  }

  const checkoutButton = (
    <Button variant="buy" onClick={checkout} disabled={!summary.canCheckout} size="lg" className="w-full min-h-12">
      Checkout
    </Button>
  );
  const pageTitle = (
    <>
      <h1 className="editorial text-4xl font-medium sm:text-5xl">Shopping cart</h1>
      <p className="editorial-voice mt-2 text-base text-muted-foreground lg:hidden">You have {lines.length} {lines.length === 1 ? "item" : "items"} in your cart</p>
    </>
  );

  let body;
  if (!ready || isPending) {
    body = <CartSkeleton />;
  } else if (isError) {
    body = (
      <div role="alert" className="rounded-xl border border-border bg-card p-8 text-center">
        <p className="mb-4 font-display text-lg font-semibold">We could not load your cart.</p>
        <Button onClick={() => refetch()}>Try again</Button>
      </div>
    );
  } else if (lines.length === 0) {
    body = (
      <div data-flow="cart" data-state="empty" className="mx-auto flex max-w-md flex-col items-center py-16 text-center">
        <ShoppingCart size={48} className="mb-4 text-muted-foreground" aria-hidden="true" />
        <h2 className="mb-2 font-display text-2xl font-semibold">Your cart is empty</h2>
        <p className="mb-6 text-muted-foreground">Pick printed products delivered to you, or digital models for your own printer.</p>
        <div className="flex w-full flex-col gap-3 sm:flex-row">
          <Button asChild size="lg" className="min-h-12 flex-1"><Link href="/marketplace?format=physical">Printed products</Link></Button>
          <Button asChild size="lg" variant="outline" className="min-h-12 flex-1"><Link href="/marketplace?format=digital">Digital models</Link></Button>
        </div>
      </div>
    );
  } else {
    const count = lines.length;
    body = (
      <div data-flow="cart" data-state={summary.canCheckout ? "ready" : "blocked"} className="grid items-start gap-10 lg:grid-cols-[minmax(0,1fr)_25rem] lg:gap-16">
        <div className="min-w-0">
          {pageTitle}
          <ul className="mt-6 grid gap-3 sm:grid-cols-2 sm:gap-5 xl:grid-cols-3 sm:[&>li]:h-full">
            {lines.map((line) => {
              const price = unitPrice(line);
              const quantity = lineQuantity(line);
              const download = line.selected_config?.purchase_type === "digital";
              return (
                <li key={line.id} data-line={line.id} className="flex gap-3 rounded-sm bg-card p-3 sm:flex-col sm:gap-0 sm:p-0">
                  <Link href={`/marketplace/${line.product.id}`} className="h-24 w-24 shrink-0 overflow-hidden rounded-sm bg-background sm:aspect-square sm:h-auto sm:w-full sm:rounded-none sm:border-b sm:border-border sm:bg-card" aria-label={line.product.title}>
                    <ThumbImage thumb={productThumb(line.product)} original={productImage(line.product)} alt="" width={320} height={320} className="h-full w-full object-cover sm:object-contain sm:p-3" />
                  </Link>
                  <div className="flex min-w-0 flex-1 flex-col gap-2 sm:gap-3 sm:p-4">
                    <div className="flex items-start justify-between gap-3">
                      <Link href={`/marketplace/${line.product.id}`} data-line-title className="line-clamp-2 min-w-0 font-semibold leading-snug hover:underline">{line.product.title}</Link>
                      <p className={`shrink-0 font-data text-base font-semibold sm:hidden ${line.unavailable_reason ? "text-muted-foreground line-through" : ""}`}>
                        {price == null ? "—" : formatMoney(price * quantity, line.product.currency)}
                      </p>
                    </div>
                    <div className="flex items-end justify-between gap-3">
                      <div className="min-w-0">
                        <p className={price == null ? "text-sm text-warning-ink" : "text-sm text-muted-foreground"}>{formatLabel(line)}</p>
                        {line.unavailable_reason && <p data-unavailable className="mt-0.5 text-sm font-medium text-destructive">{line.unavailable_reason}</p>}
                      </div>
                      <p className={`hidden shrink-0 font-data text-lg font-semibold sm:block ${line.unavailable_reason ? "text-muted-foreground line-through" : ""}`}>
                        {price == null ? "Price unavailable" : formatMoney(price * quantity, line.product.currency)}
                      </p>
                    </div>
                    {price != null && quantity > 1 && <p className="-mt-1 text-sm text-muted-foreground">{formatMoney(price, line.product.currency)} each</p>}
                    <div data-line-controls className="mt-auto flex items-center justify-between gap-3 pt-1">
                      <button type="button" onClick={() => remove(line)} className="flex h-11 w-11 items-center justify-center rounded-full text-muted-foreground hover:bg-muted hover:text-destructive" aria-label={`Remove ${line.product.title}`}><Trash2 size={20} aria-hidden="true" /></button>
                      {download ? (
                        <p className="text-sm text-muted-foreground">1 licence</p>
                      ) : (
                        <div className="inline-flex items-center" role="group" aria-label={`Quantity for ${line.product.title}`}>
                          <button type="button" aria-label="Decrease quantity" disabled={line.quantity <= 1} onClick={() => setQuantity(line, line.quantity - 1)} className="flex h-11 w-11 items-center justify-center rounded-full hover:bg-muted disabled:opacity-40"><Minus size={18} aria-hidden="true" /></button>
                          <span className="min-w-8 text-center font-data text-sm font-medium" aria-live="polite">{line.quantity}</span>
                          <button type="button" aria-label="Increase quantity" disabled={line.quantity >= MAX_QUANTITY} onClick={() => setQuantity(line, line.quantity + 1)} className="flex h-11 w-11 items-center justify-center rounded-full hover:bg-muted disabled:opacity-40"><Plus size={18} aria-hidden="true" /></button>
                        </div>
                      )}
                    </div>
                  </div>
                </li>
              );
            })}
          </ul>
        </div>

        <aside aria-label="Order summary" className="lg:sticky lg:top-24 lg:pt-6">
          <p className="editorial-voice hidden text-lg text-muted-foreground lg:block">You have {count} {count === 1 ? "item" : "items"} in your cart</p>
          <h2 className="mb-6 font-display text-2xl font-medium tracking-tight lg:mt-6 lg:text-3xl">Order summary</h2>
          <dl className="space-y-3.5 text-sm">
            <div className="flex items-baseline justify-between gap-4"><dt className="text-muted-foreground">Subtotal ({summary.itemCount} {summary.itemCount === 1 ? "item" : "items"})</dt><dd className="font-data text-base font-semibold">{money(summary.subtotal)}</dd></div>
            {summary.discount > 0 && discount && <div className="flex items-baseline justify-between gap-4 text-success-ink"><dt>Coupon {discount.code}</dt><dd className="font-data text-base font-semibold">−{money(summary.discount)}</dd></div>}
            <div className="flex items-baseline justify-between gap-4"><dt className="text-muted-foreground">Delivery</dt><dd className="text-muted-foreground">Calculated at checkout</dd></div>
            <div className="flex items-baseline justify-between gap-4 border-t border-border pt-5"><dt className="font-semibold">Total</dt><dd className="font-data text-3xl font-medium tracking-tight" data-total>{money(summary.total)}</dd></div>
          </dl>

          <form className="mt-8" onSubmit={(event) => { event.preventDefault(); void applyCoupon(); }}>
            <label htmlFor="coupon" className="mb-2 block text-sm text-muted-foreground">Coupon code</label>
            <div className="flex items-center rounded-sm bg-card pr-1.5 focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-ring">
              <Input id="coupon" value={couponCode} onChange={(event) => setCouponCode(event.target.value)} className="min-h-12 flex-1 border-0 bg-transparent uppercase shadow-none focus-visible:ring-0 focus-visible:outline-none" autoComplete="off" />
              <Button type="submit" variant="ghost" className="min-h-11 font-semibold" disabled={applying || !couponCode.trim()}>{applying ? "Applying…" : "Apply"}</Button>
            </div>
            {couponError && <p role="alert" className="mt-2 text-sm text-destructive">{couponError}</p>}
          </form>

          {summary.issue && <p role="status" className="mt-4 rounded-sm bg-warning-surface p-3 text-sm text-warning-ink">{ISSUE_TEXT[summary.issue]}</p>}
          <div className="mt-6 hidden lg:block">{checkoutButton}</div>
          <p className="mt-4 hidden items-center justify-center gap-1.5 text-xs text-muted-foreground lg:flex"><Lock size={13} aria-hidden="true" className="text-success-ink" />Secure payment by Razorpay. Prices in INR.</p>
          <p className="mt-3 hidden text-center lg:block"><Link href="/marketplace" className="text-sm underline underline-offset-4">Continue shopping</Link></p>
        </aside>
      </div>
    );
  }

  const showBar = ready && !isPending && !isError && lines.length > 0;

  return (
    <MarketplaceShell>
      <div className={`store-container pt-4 ${showBar ? "pb-32 lg:pb-20" : "pb-16"}`}>
        <nav aria-label="Breadcrumb" className="mb-4 flex items-center gap-2 text-sm text-muted-foreground">
          <Link href="/" className="inline-flex min-h-11 items-center hover:text-foreground">Home</Link>
          <span aria-hidden="true">•</span>
          <span aria-current="page" className="text-foreground">Cart</span>
        </nav>
        {!showBar && pageTitle}
        <HoldBanner enabled={ready} />
        {body}
      </div>

      {showBar && (
        <div data-flow="cart-checkout-bar" className="fixed inset-x-0 bottom-0 z-30 flex items-center gap-4 border-t border-border bg-card px-4 py-3 lg:hidden">
          <div className="min-w-0">
            <p className="text-xs text-muted-foreground">Total</p>
            <p className="font-data text-lg font-semibold leading-tight">{money(summary.total)}</p>
          </div>
          <div className="flex-1">{checkoutButton}</div>
        </div>
      )}
    </MarketplaceShell>
  );
}
