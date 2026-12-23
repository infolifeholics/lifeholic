'use client';

import { useMetaTracking } from '@/components/providers/meta-tracking-provider';
import { useState, useEffect } from 'react';
import Link from 'next/link';
import { Minus, Plus, Check, Loader2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useCart } from '@/components/providers/cart-provider';
import { useAuth } from '@/components/providers/auth-provider';
import { useRouter } from 'next/navigation';
import { toast } from 'sonner';
import { formatPrice } from '@/lib/format';
import { cn } from '@/lib/utils';
import { showAppleCartNotification } from '@/components/shop/cart-notification';
import { convertInrToCurrency, getEffectivePriceInr } from '@/lib/currency';
import { useCurrency } from '@/components/providers/currency-provider';
import { db } from '@/lib/firebase';
import { doc, getDoc } from 'firebase/firestore';

export function AddToCart({
  product,
}: {
  product: {
    id: string;
    slug: string;
    name: string;
    price_inr: number;
    compare_at_inr?: number | null;
    image: string;
    type: 'digital' | 'physical';
    stock: number | null;
    bundleCrystals?: { id: string; slug: string; name: string; image: string }[];
    bundlePriceInr?: number;
  };
}) {
  const { items, add, setQuantity, remove, setGift } = useCart();
  const { user } = useAuth();
  const { currentCurrency, exchangeRate, isLoading, rates } = useCurrency();
  const router = useRouter();
    const { track } = useMetaTracking();
  const [qty, setQty] = useState(1);
  const [adding, setAdding] = useState(false);
  const [success, setSuccess] = useState(false);
  const [isGift, setIsGift] = useState(false);
  const [selectedOption, setSelectedOption] = useState<'digital' | 'bundle'>('digital');

  const hasBundleOption = Boolean(product.bundleCrystals && product.bundleCrystals.length > 0);
  const isBundleSelected = hasBundleOption && selectedOption === 'bundle';
  const activeCartId = isBundleSelected ? `${product.id}__bundle` : product.id;

  const cartItem = items.find((item) => item.id === activeCartId);

  useEffect(() => {
    if (cartItem) {
      setIsGift(Boolean(cartItem.is_gift));
    }
  }, [cartItem]);

  const isInternational = currentCurrency !== 'INR';
  const hasError = isInternational && Object.keys(rates).length === 0;

  const { actualPrice, discountedPrice, effectivePrice, isOnSale } = getEffectivePriceInr(product);
  const activeEffectivePrice = isBundleSelected ? (product.bundlePriceInr || 1500) : effectivePrice;

  const displayPrimaryPrice = isInternational
    ? convertInrToCurrency(activeEffectivePrice, exchangeRate || 0, currentCurrency)
    : activeEffectivePrice;

  const displayBundlePrice = isInternational
    ? convertInrToCurrency(product.bundlePriceInr || 1500, exchangeRate || 0, currentCurrency)
    : (product.bundlePriceInr || 1500);

  const displayDigitalPrice = isInternational
    ? convertInrToCurrency(effectivePrice, exchangeRate || 0, currentCurrency)
    : effectivePrice;

  const displayActualPrice = isOnSale
    ? (isInternational ? convertInrToCurrency(actualPrice, exchangeRate || 0, currentCurrency) : actualPrice)
    : null;

  const outOfStock = product.stock !== null && product.stock <= 0;
  const handleIncrement = () => {
    if (!cartItem) return;
    setQuantity(product.id, cartItem.quantity + 1);
    track('AddToCart', {
      content_ids: [product.id],
      content_name: product.name,
      content_type: 'product',
      value: displayPrimaryPrice,
      currency: currentCurrency,
      num_items: 1,
    });
  };

  const handleAdd = () => {
    if (!user) {
      toast.error('Please sign in to add items to your cart.', {
        description: 'You will be redirected to the sign in page.',
      });
      router.push(`/auth/login?redirect=/shop/${product.slug}`);
      return;
    }

    setAdding(true);
    // Simulate a fast premium addition transition
    setTimeout(() => {
      add(
        {
          id: activeCartId,
          slug: product.slug,
          name: isBundleSelected ? `${product.name} (Complete Kit + Both Crystals)` : product.name,
          price: activeEffectivePrice, // Effective INR price for local cart
          price_inr: isBundleSelected ? (product.bundlePriceInr || 1500) : product.price_inr,
          compare_at_inr: isBundleSelected ? null : product.compare_at_inr,
          image: product.image,
          type: isBundleSelected ? 'physical' : product.type,
          is_gift: isGift,
        },
        qty
      );
      track('AddToCart', {
        content_ids: [product.id],
        content_name: product.name,
        content_type: 'product',
        value: displayPrimaryPrice * qty,
        currency: currentCurrency,
        num_items: qty,
      });
      setAdding(false);
      setSuccess(true);
      showAppleCartNotification(product.name, product.image, qty);
      setTimeout(() => setSuccess(false), 2000);
    }, 450);
  };

  const renderGiftingOption = () => (
    <div
      className="rounded-2xl border border-gold/40 p-4 text-xs leading-relaxed space-y-2 shadow-xl"
      style={{ backgroundColor: 'rgba(10, 8, 6, 0.95)' }}
    >
      <label className="flex items-center gap-2.5 cursor-pointer select-none">
        <input
          type="checkbox"
          checked={isGift}
          onChange={(e) => {
            const checked = e.target.checked;
            setIsGift(checked);
            if (cartItem) {
              setGift(product.id, checked);
              toast.success(checked ? 'Gifting added for this item!' : 'Gifting option removed.');
            }
          }}
          className="h-4 w-4 rounded border-gold/50 bg-black text-gold focus:ring-gold accent-[#d4af37] cursor-pointer"
        />
        <span className="font-semibold text-[#D4AF37] flex items-center gap-1.5 text-sm">
          <span>🎁</span> Gifting
        </span>
        {isGift && (
          <span className="ml-auto text-[10px] bg-gold/20 text-[#D4AF37] px-2.5 py-0.5 rounded-full font-semibold border border-gold/30">
            Complimentary Bag Included
          </span>
        )}
      </label>
      <p className="text-[12px] font-medium text-[#D4AF37] pl-6 leading-relaxed">
        ✨ Note: If you’re purchasing this as a gift, please tick the “Gifting” box at checkout. We’ll include one complimentary gifting bag with every complete order. 🎁
      </p>
    </div>
  );

  const renderBundleOptions = () => {
    if (!hasBundleOption) return null;
    return (
      <div className="space-y-3 rounded-2xl border border-white/15 bg-white/5 p-4">
        <p className="text-xs font-semibold uppercase tracking-wider text-gold">Choose Your Kit Option</p>
        <div className="grid gap-3">
          <button
            type="button"
            onClick={() => setSelectedOption('digital')}
            className={cn(
              'w-full rounded-xl border p-3.5 text-left transition-all',
              selectedOption === 'digital'
                ? 'border-gold bg-gold/15 text-white'
                : 'border-white/10 bg-black/30 text-white/75 hover:border-white/30'
            )}
          >
            <div className="flex items-center justify-between gap-2">
              <span className="text-sm font-semibold">Option 1: Online Vision Board Kit</span>
              <span className="font-display text-base font-semibold text-gold">
                {formatPrice(displayDigitalPrice, currentCurrency)}
              </span>
            </div>
            <p className="mt-1 text-xs text-white/60">
              Complete Digital Vision Board Kit + Digital PDF Guide + Vision Board Templates (Instant Email Delivery)
            </p>
          </button>

          <button
            type="button"
            onClick={() => setSelectedOption('bundle')}
            className={cn(
              'w-full rounded-xl border p-3.5 text-left transition-all',
              selectedOption === 'bundle'
                ? 'border-gold bg-gold/15 text-white'
                : 'border-white/10 bg-black/30 text-white/75 hover:border-white/30'
            )}
          >
            <div className="flex items-center justify-between gap-2">
              <span className="text-sm font-semibold">Option 2: Complete Kit + Both Crystals</span>
              <span className="font-display text-base font-semibold text-gold">
                {formatPrice(displayBundlePrice, currentCurrency)}
              </span>
            </div>
            <p className="mt-1 text-xs text-white/60">
              Includes Digital PDF Kit + Both Energised Crystals (Shipped to your address)
            </p>
            <div className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-2">
              {product.bundleCrystals?.map((crystal) => (
                <Link
                  key={crystal.id}
                  href={`/shop/${crystal.slug}`}
                  onClick={(e) => e.stopPropagation()}
                  className="flex items-center gap-2.5 rounded-lg border border-white/10 bg-black/40 p-2 transition-colors hover:border-gold/60 hover:bg-black/60"
                >
                  {crystal.image ? (
                    <img
                      src={crystal.image}
                      alt={crystal.name}
                      className="h-10 w-10 rounded-md object-cover shrink-0"
                    />
                  ) : null}
                  <span className="text-xs font-medium text-white/90 hover:text-gold line-clamp-2 underline-offset-2 hover:underline">
                    {crystal.name}
                  </span>
                </Link>
              ))}
            </div>
          </button>
        </div>
      </div>
    );
  };

  // If already in cart, show quantity edit controls + Go to Cart button
  if (cartItem) {
    return (
      <div className="space-y-6">
        {renderBundleOptions()}
        <div className="flex items-center gap-3 flex-wrap">
          {isOnSale && (
            <span className="text-lg text-white/50 line-through">{formatPrice(displayActualPrice as number, currentCurrency)}</span>
          )}
          <span className="font-display text-3xl font-medium text-gold">{formatPrice(displayPrimaryPrice, currentCurrency)}</span>
          {isOnSale && (
            <span className="rounded bg-gold/20 px-2 py-0.5 text-xs font-semibold uppercase tracking-wider text-gold">Discounted</span>
          )}
          <span className="text-xs text-white/50 font-normal self-end mb-1">(incl. GST)</span>
        </div>
        {/* Gifting option removed from individual product page as it is handled in Cart Order Summary */}
        {/* {renderGiftingOption()} */}
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center w-full">
          <div className="inline-flex items-center rounded-full border border-border bg-card">
            <button
              onClick={() => {
                if (cartItem.quantity <= 1) {
                  remove(product.id);
                  toast.success('Item removed from cart.');
                } else {
                  setQuantity(product.id, cartItem.quantity - 1);
                }
              }}
              className="inline-flex h-11 w-11 items-center justify-center rounded-l-full text-foreground hover:bg-secondary"
              aria-label="Decrease quantity"
            >
              <Minus className="h-4 w-4" />
            </button>
            <span className="w-10 text-center text-sm font-semibold text-neutral-900">{cartItem.quantity}</span>
            <button
              onClick={handleIncrement}
              className="inline-flex h-11 w-11 items-center justify-center rounded-r-full text-foreground hover:bg-secondary"
              aria-label="Increase quantity"
            >
              <Plus className="h-4 w-4" />
            </button>
          </div>
          <Button
            onClick={() => router.push('/shop/cart')}
            size="lg"
            className="flex-1 rounded-full bg-emerald-600 hover:bg-emerald-700 text-white shadow-emerald-500/20 font-semibold"
          >
            Go to Cart
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {renderBundleOptions()}
      <div className="flex items-center gap-3 flex-wrap">
        {isLoading ? (
          <span className="text-sm text-white/50 animate-pulse">Loading regional price...</span>
        ) : hasError ? (
          <span className="text-sm text-rose-400">Pricing unavailable in your region</span>
        ) : (
          <>
            {isOnSale && (
              <span className="text-lg text-white/50 line-through">{formatPrice(displayActualPrice as number, currentCurrency)}</span>
            )}
            <span className="font-display text-3xl font-medium text-gold">{formatPrice(displayPrimaryPrice, currentCurrency)}</span>
            {isOnSale && (
              <span className="rounded bg-gold/20 px-2 py-0.5 text-xs font-semibold uppercase tracking-wider text-gold">Discounted</span>
            )}
            <span className="text-xs text-white/50 font-normal self-end mb-1">(incl. GST)</span>
          </>
        )}
      </div>
      {/* Gifting option removed from individual product page as it is handled in Cart Order Summary */}
      {/* {renderGiftingOption()} */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center">
        {product.type === 'physical' && (
          <div className="inline-flex items-center rounded-full border border-border bg-card">
            <button
              onClick={() => setQty((q) => Math.max(1, q - 1))}
              className="inline-flex h-11 w-11 items-center justify-center rounded-l-full text-foreground hover:bg-secondary"
              aria-label="Decrease quantity"
              disabled={adding || success}
            >
              <Minus className="h-4 w-4" />
            </button>
            <span className="w-10 text-center text-sm font-medium text-neutral-900">{qty}</span>
            <button
              onClick={() => setQty((q) => q + 1)}
              className="inline-flex h-11 w-11 items-center justify-center rounded-r-full text-foreground hover:bg-secondary"
              aria-label="Increase quantity"
              disabled={adding || success}
            >
              <Plus className="h-4 w-4" />
            </button>
          </div>
        )}
        <Button
          onClick={handleAdd}
          disabled={outOfStock || adding || isLoading || hasError}
          size="lg"
          className={cn(
            'flex-1 rounded-full transition-all duration-300',
            success && 'bg-emerald-600 hover:bg-emerald-700 text-white scale-[1.02] shadow-emerald-500/20',
            (outOfStock || isLoading || hasError) && 'cursor-not-allowed opacity-60'
          )}
        >
          {adding ? (
            <span className="flex items-center gap-1.5"><Loader2 className="h-4 w-4 animate-spin" /> Adding...</span>
          ) : success ? (
            <span className="flex items-center gap-1.5 justify-center"><Check className="h-5 w-5 animate-scaleUp" /> Added successfully!</span>
          ) : outOfStock ? (
            'Sold out'
          ) : isLoading ? (
            'Loading pricing...'
          ) : hasError ? (
            'Pricing temporarily unavailable'
          ) : (
            `Add to bag (${qty}) · ${formatPrice(displayPrimaryPrice * qty, currentCurrency)}`
          )}
        </Button>
      </div>
    </div>
  );
}
