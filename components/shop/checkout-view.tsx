'use client';
import { useState, useEffect, useRef } from 'react';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Loader2, Lock, Tag, X, Package, CreditCard } from 'lucide-react';
import { useCart } from '@/components/providers/cart-provider';
import { useAuth } from '@/components/providers/auth-provider';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { toast } from 'sonner';
import { formatPrice } from '@/lib/format';
import { convertInrToCurrency, getEffectivePriceInr, toRazorpayAmount } from '@/lib/currency';
import { getCountryByName } from '@/lib/countries';
import { useCurrency } from '@/components/providers/currency-provider';
import Script from 'next/script';
import { db } from '@/lib/firebase';
import { doc, getDoc } from 'firebase/firestore';
import { useMetaTracking } from '@/components/providers/meta-tracking-provider';

export function CheckoutView() {
  const { items, subtotal, clear } = useCart();
  const { user, profile, loading } = useAuth();
  const { currentCountry, currentCurrency, exchangeRate, isLoading, rates, setOverrideCountry } = useCurrency();
  const router = useRouter();
  const { track } = useMetaTracking();
  const checkoutTracked = useRef(false);

  const [form, setForm] = useState({
    email: user?.email || '',
    full_name: user?.user_metadata?.full_name || '',
    phone: '',
    line1: '',
    city: '',
    state: '',
    postal_code: '',
    country: 'India',
  });
  const [coupon, setCoupon] = useState('');
  const [applied, setApplied] = useState<{ code: string; discount: number } | null>(null);
  const [couponLoading, setCouponLoading] = useState(false);
  const [placing, setPlacing] = useState(false);
  const [razorpayReady, setRazorpayReady] = useState(false);
  const [acceptedTerms, setAcceptedTerms] = useState(false);
  const [shippingIndia, setShippingIndia] = useState<number>(200);
  const [shippingInternational, setShippingInternational] = useState<number>(2500);
  const [orderGifting, setOrderGifting] = useState(false);
  const paymentMethod = 'razorpay';

  useEffect(() => {
    if (items.some((i) => i.is_gift)) {
      setOrderGifting(true);
    }
  }, [items]);

  useEffect(() => {
    if (user) {
      setForm((prev) => ({
        ...prev,
        email: user.email || prev.email,
        full_name: user.user_metadata?.full_name || prev.full_name,
      }));
    }
  }, [user]);

  useEffect(() => {
    if (profile) {
      setForm((prev) => ({ ...prev, country: profile.country || 'India' }));
    } else if (currentCountry) {
      let initialCountry = 'India';
      if (currentCurrency === 'USD') initialCountry = 'United States';
      else if (currentCurrency === 'GBP') initialCountry = 'United Kingdom';
      else if (currentCurrency === 'AED') initialCountry = 'United Arab Emirates';
      else if (currentCurrency === 'EUR') initialCountry = 'Germany';
      else if (currentCurrency === 'CAD') initialCountry = 'Canada';
      else if (currentCurrency === 'AUD') initialCountry = 'Australia';
      else if (currentCurrency === 'SGD') initialCountry = 'Singapore';
      else if (currentCurrency === 'JPY') initialCountry = 'Japan';
      setForm((prev) => ({ ...prev, country: initialCountry }));
    }
  }, [profile, currentCountry, currentCurrency]);

  useEffect(() => {
    if (form.country) {
      const cleanCountry = form.country.trim();
      let code = cleanCountry.length === 2 ? cleanCountry : (getCountryByName(cleanCountry)?.code || '');
      if (code) setOverrideCountry(code);
    }
  }, [form.country]);

  useEffect(() => {
    getDoc(doc(db, 'settings', 'global')).then((snap) => {
      if (snap.exists()) {
        const data = snap.data();
        if (typeof data.shipping_charge_india === 'number') setShippingIndia(data.shipping_charge_india);
        else if (typeof data.shipping_charge === 'number') setShippingIndia(data.shipping_charge);
        if (typeof data.shipping_charge_international === 'number') setShippingInternational(data.shipping_charge_international);
      }
    }).catch(console.error);
  }, []);

  const hasPhysical = items.some((i) => i.type === 'physical');
  const isInternational = currentCurrency !== 'INR';
  const hasError = isInternational && Object.keys(rates).length === 0;

  const convertedSubtotal = items.reduce((acc, item) => {
    const { effectivePrice } = getEffectivePriceInr({
      price_inr: item.price_inr || item.price,
      compare_at_inr: item.compare_at_inr,
    });
    const price = isInternational
      ? convertInrToCurrency(effectivePrice, exchangeRate || 0, currentCurrency)
      : effectivePrice;
    return acc + price * item.quantity;
  }, 0);

  const discount = applied?.discount || 0;
  const convertedDiscount = isInternational ? convertInrToCurrency(discount, exchangeRate || 0, currentCurrency) : discount;

  const isDeliveryIndia = (form.country || '').trim().toLowerCase() === 'india' || (form.country || '').trim().toUpperCase() === 'IN';
  const baseShippingInr = hasPhysical
    ? (isDeliveryIndia ? shippingIndia : shippingInternational)
    : 0;

  const convertedShipping = baseShippingInr > 0
    ? (isInternational ? convertInrToCurrency(baseShippingInr, exchangeRate || 0, currentCurrency) : baseShippingInr)
    : 0;

  const total = Math.max(0, convertedSubtotal - convertedDiscount + convertedShipping);
  const displayCurrency = currentCurrency;
  const displayTotal = total;

  useEffect(() => {
    if (loading || !user || items.length === 0 || checkoutTracked.current) return;
    const eventId = track('InitiateCheckout', {
      content_ids: items.map((item) => item.id),
      contents: items.map((item) => ({ id: item.id, quantity: item.quantity })),
      content_type: 'product',
      num_items: items.reduce((count, item) => count + item.quantity, 0),
      value: total,
      currency: currentCurrency,
    });
    if (eventId) checkoutTracked.current = true;
  }, [currentCurrency, items, loading, total, track, user]);

  const applyCoupon = async () => {
    if (!coupon) return;
    setCouponLoading(true);
    try {
      const res = await fetch('/api/shop/coupon', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ code: coupon, subtotal }),
      });
      const data = await res.json();
      if (!res.ok) { toast.error(data.error || 'Could not apply code.'); setApplied(null); return; }
      setApplied({ code: data.code, discount: data.discount });
      const displayedDiscount = convertInrToCurrency(data.discount, exchangeRate || 0, currentCurrency);
      toast.success(`Code ${data.code} applied — you saved ${formatPrice(displayedDiscount, currentCurrency)}.`);
    } catch { toast.error('Something went wrong.'); } finally { setCouponLoading(false); }
  };


  const placeRazorpayOrder = async () => {
    if (!(window as any).Razorpay) { toast.error('Razorpay SDK is loading. Please wait a moment and try again.'); return; }
    setPlacing(true);
    try {
      const address = hasPhysical
        ? { line1: form.line1, city: form.city, state: form.state, postal_code: form.postal_code, country: form.country }
        : null;
      const res = await fetch('/api/shop/checkout', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: form.email, full_name: form.full_name, phone: form.phone, address,
          is_gift: orderGifting || items.some((i) => i.is_gift),
          items: items.map((i) => {
            const { effectivePrice } = getEffectivePriceInr({
              price_inr: i.price_inr || i.price,
              compare_at_inr: i.compare_at_inr,
            });
            const unitPrice = isInternational
              ? convertInrToCurrency(effectivePrice, exchangeRate || 0, currentCurrency)
              : effectivePrice;
            return {
              id: i.id,
              slug: i.slug,
              name: i.name,
              price: unitPrice,
              price_inr: i.price_inr || i.price,
              compare_at_inr: i.compare_at_inr || null,
              quantity: i.quantity,
              image: i.image,
              type: i.type,
              is_gift: Boolean(i.is_gift) || orderGifting,
            };
          }),
          subtotal: convertedSubtotal, discount: convertedDiscount, shipping: convertedShipping,
          total, currency: currentCurrency, coupon_code: applied?.code || null, user_id: user?.id || null,
        }),
      });
      const data = await res.json();
      if (!res.ok) { toast.error(data.error || 'Could not place order.'); setPlacing(false); return; }

      const keyId = process.env.NEXT_PUBLIC_RAZORPAY_KEY_ID || 'rzp_test_mockKey123';
      if (keyId === 'rzp_test_mockKey123') {
        toast.info('Using Demo/Test Payment Mode. Processing order confirmation...');
        setTimeout(async () => {
          try {
            const verifyRes = await fetch('/api/shop/verify-payment', {
              method: 'POST', headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({ razorpay_payment_id: 'pay_mock_' + data.id, razorpay_order_id: 'order_mock_' + data.id, razorpay_signature: 'sig_mock_' + data.id, order_id: data.id }),
            });
            if (!verifyRes.ok) throw new Error('Verification failed.');
            const verifyData = await verifyRes.json();
            if (!verifyRes.ok) throw new Error('Verification failed.');
            if (verifyData.purchase) {
              const { eventId, ...purchaseParams } = verifyData.purchase;
              track('Purchase', purchaseParams, eventId);
            }
            toast.success('Test payment verified & order confirmed!');
            clear();
            router.push(`/shop/thank-you?order=${data.number}`);
          } catch { toast.error('Failed to verify test payment status.'); setPlacing(false); }
        }, 1500);
        return;
      }

      const options = {
        key: keyId,
        amount: toRazorpayAmount(Number(data.total), currentCurrency),
        currency: currentCurrency,
        name: 'TheLifeHolics',
        description: `Order ${data.number}`,
        image: '/logo.svg',
        order_id: data.pgOrderId,
        handler: async function (response: any) {
          try {
            const verifyRes = await fetch('/api/shop/verify-payment', {
              method: 'POST', headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({ razorpay_payment_id: response.razorpay_payment_id, razorpay_order_id: response.razorpay_order_id, razorpay_signature: response.razorpay_signature, order_id: data.id }),
            });
            if (!verifyRes.ok) throw new Error('Verification failed.');
            const verifyData = await verifyRes.json();
            if (!verifyRes.ok) throw new Error('Verification failed.');
            if (verifyData.purchase) {
              const { eventId, ...purchaseParams } = verifyData.purchase;
              track('Purchase', purchaseParams, eventId);
            }
            toast.success('Payment verified & order confirmed!');
            clear();
            router.push(`/shop/thank-you?order=${data.number}`);
          } catch { toast.error('Failed to verify payment status.'); setPlacing(false); }
        },
        prefill: { name: form.full_name, email: form.email, contact: form.phone || '' },
        theme: { color: '#d4af37' },
        modal: { ondismiss: function () { toast.info('Payment cancelled. You can retry placing the order.'); setPlacing(false); } },
      };
      const rzp = new (window as any).Razorpay(options);
      rzp.open();
    } catch { toast.error('Something went wrong.'); setPlacing(false); }
  };

  const placeOrder = async (e: React.FormEvent) => {
    e.preventDefault();
    if (items.length === 0) return;
    if (!acceptedTerms) { toast.error('Please accept the Terms & Conditions and Cancellation & Refund Policy to proceed.'); return; }
    await placeRazorpayOrder();
  };

  if (loading) return (
    <div className="flex min-h-[50vh] flex-col items-center justify-center text-center">
      <Loader2 className="h-8 w-8 animate-spin text-primary" />
      <p className="mt-4 text-sm text-muted-foreground">Checking authentication status...</p>
    </div>
  );

  if (!user) return (
    <div className="flex min-h-[50vh] flex-col items-center justify-center text-center">
      <h1 className="font-display text-3xl font-medium text-foreground">Sign in required</h1>
      <p className="mt-3 max-w-sm text-pretty text-muted-foreground">You must be signed in to check out and complete your order.</p>
      <Button asChild className="mt-6 rounded-full"><a href={`/auth/login?redirect=/shop/checkout`}>Sign in to continue</a></Button>
    </div>
  );

  if (items.length === 0) return (
    <div className="flex min-h-[50vh] flex-col items-center justify-center text-center">
      <h1 className="font-display text-3xl font-medium text-foreground">Your bag is empty</h1>
      <p className="mt-3 text-muted-foreground">Add something before checking out.</p>
      <Button asChild className="mt-6 rounded-full"><a href="/shop">Browse the shop</a></Button>
    </div>
  );

  return (
    <div>
      <Script src="https://checkout.razorpay.com/v1/checkout.js" onLoad={() => setRazorpayReady(true)} />
      <h1 className="font-display text-4xl font-medium tracking-tight text-foreground">Checkout</h1>
      <div className="mt-10 grid gap-10 lg:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)] overflow-x-hidden">
        <form onSubmit={placeOrder} className="space-y-6">
          {/* Contact */}
          <div className="rounded-3xl border border-border/60 bg-card/60 p-6 shadow-soft">
            <h2 className="font-display text-lg font-medium text-foreground">Contact</h2>
            <div className="mt-4 grid gap-4 sm:grid-cols-2">
              <div className="sm:col-span-2"><Label htmlFor="email">Email</Label><Input id="email" type="email" required value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} className="mt-1.5" /></div>
              <div><Label htmlFor="name">Full name</Label><Input id="name" required value={form.full_name} onChange={(e) => setForm({ ...form, full_name: e.target.value })} className="mt-1.5" /></div>
              <div><Label htmlFor="phone">Phone</Label><Input id="phone" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} className="mt-1.5" /></div>
            </div>
          </div>

          {/* Shipping address */}
          {hasPhysical && (
            <div className="rounded-3xl border border-border/60 bg-card/60 p-6 shadow-soft">
              <h2 className="font-display text-lg font-medium text-foreground">Shipping address</h2>
              <div className="mt-4 grid gap-4 sm:grid-cols-2">
                <div className="sm:col-span-2"><Label htmlFor="line1">Address</Label><Input id="line1" required value={form.line1} onChange={(e) => setForm({ ...form, line1: e.target.value })} className="mt-1.5" /></div>
                <div><Label htmlFor="city">City</Label><Input id="city" required value={form.city} onChange={(e) => setForm({ ...form, city: e.target.value })} className="mt-1.5" /></div>
                <div><Label htmlFor="state">State / Province</Label><Input id="state" required value={form.state} onChange={(e) => setForm({ ...form, state: e.target.value })} className="mt-1.5" /></div>
                <div><Label htmlFor="postal">Postal code</Label><Input id="postal" required value={form.postal_code} onChange={(e) => setForm({ ...form, postal_code: e.target.value })} className="mt-1.5" /></div>
                <div><Label htmlFor="country">Country</Label><Input id="country" required value={form.country} onChange={(e) => setForm({ ...form, country: e.target.value })} className="mt-1.5" /></div>
              </div>
            </div>
          )}

          {/* Gifting Option */}
          <div
            className="rounded-3xl border border-gold/40 p-6 shadow-xl space-y-2.5"
            style={{ backgroundColor: 'rgba(10, 8, 6, 0.95)' }}
          >
            <label className="flex items-center gap-3 cursor-pointer select-none">
              <input
                type="checkbox"
                checked={orderGifting}
                onChange={(e) => setOrderGifting(e.target.checked)}
                className="h-4.5 w-4.5 rounded border-gold/50 bg-black text-gold focus:ring-gold accent-[#d4af37] cursor-pointer"
              />
              <div className="flex items-center gap-2">
                <span className="text-base">🎁</span>
                <span className="font-semibold text-[#D4AF37] text-base">Gifting</span>
                {orderGifting && (
                  <span className="text-[10px] bg-gold/20 text-[#D4AF37] px-2.5 py-0.5 rounded-full font-semibold border border-gold/30">
                    Complimentary Gifting Bag Included
                  </span>
                )}
              </div>
            </label>
            <p className="text-xs font-medium text-[#D4AF37] pl-7 leading-relaxed">
              ✨ Note: If you’re purchasing this as a gift, please tick the “Gifting” box at checkout. We’ll include one complimentary gifting bag with every complete order. 🎁
            </p>
          </div>

          {/* Payment Method Selector */}
          <div className="rounded-3xl border border-border/60 bg-card/60 p-6 shadow-soft">
            <h2 className="font-display text-lg font-medium text-foreground">Payment method</h2>
            <div className="mt-4 flex items-center gap-3 rounded-2xl border border-border bg-secondary/40 p-4 text-sm text-muted-foreground">
              <Lock className="h-4 w-4 text-gold" />
              <div>
                <p className="font-semibold text-foreground">Secure Online Payment</p>
                <p className="mt-0.5 text-xs text-muted-foreground leading-relaxed">Fast &amp; secure transaction powered by Razorpay. Note: Orders once placed cannot be cancelled.</p>
              </div>
            </div>
          </div>

          {isInternational && hasError && (
            <div className="p-4 bg-destructive/10 text-destructive text-sm font-medium rounded-2xl border border-destructive/20 leading-relaxed">
              International payments are currently unavailable because the exchange rate service failed. Please contact support.
            </div>
          )}
          {isInternational && isLoading && (
            <div className="p-4 bg-white/5 text-white/50 text-sm font-medium rounded-2xl border border-white/10 animate-pulse leading-relaxed">
              Fetching current regional exchange rates...
            </div>
          )}

          {/* Terms */}
          <div className="flex items-start gap-2.5 p-3 rounded-2xl border border-white/10" style={{ backgroundColor: 'rgba(10, 8, 6, 0.80)' }}>
            <input type="checkbox" id="accept-shop-terms" checked={acceptedTerms} onChange={(e) => setAcceptedTerms(e.target.checked)} className="mt-0.5 h-4 w-4 rounded border-gray-300 text-gold focus:ring-gold" />
            <label htmlFor="accept-shop-terms" className="text-xs text-white/90 leading-relaxed select-none">
              I accept the{' '}
              <Link href="/legal/terms" target="_blank" className="font-semibold hover:underline" style={{ color: '#D4AF37' }}>Terms &amp; Conditions</Link>{' '}
              and{' '}
              <Link href="/legal/refund" target="_blank" className="font-semibold hover:underline" style={{ color: '#D4AF37' }}>Cancellation &amp; Refund Policy</Link>.
            </label>
          </div>

          <Button
            type="submit"
            size="lg"
            disabled={placing || !acceptedTerms || (isLoading || hasError)}
            className="w-full rounded-full"
          >
            {placing
              ? <><Loader2 className="mr-1 h-4 w-4 animate-spin" /> Processing…</>
              : `Pay Now · ${formatPrice(total, currentCurrency)}`
            }
          </Button>
        </form>

        {/* Order Summary */}
        <aside className="h-fit rounded-3xl border border-border/60 bg-card/60 p-6 shadow-soft lg:sticky lg:top-28">
          <h2 className="font-display text-xl font-medium text-foreground">Order summary</h2>
          <ul className="mt-5 space-y-3">
            {items.map((i) => {
              const { actualPrice, effectivePrice, isOnSale } = getEffectivePriceInr({
                price_inr: i.price_inr || i.price,
                compare_at_inr: i.compare_at_inr,
              });
              const unitPrimary = isInternational ? convertInrToCurrency(effectivePrice, exchangeRate || 0, currentCurrency) : effectivePrice;
              const unitActual = isOnSale ? (isInternational ? convertInrToCurrency(actualPrice, exchangeRate || 0, currentCurrency) : actualPrice) : null;

              return (
                <li key={i.id} className="flex items-center gap-3">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={i.image} alt="" className="h-12 w-12 rounded-xl object-cover" />
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-1.5 flex-wrap">
                      <p className="text-sm font-medium text-foreground truncate">{i.name}</p>
                      {isOnSale && (
                        <span className="rounded bg-gold/20 px-1.5 py-0.5 text-[8px] font-bold uppercase tracking-wider text-gold">
                          Discounted
                        </span>
                      )}
                      {(i.is_gift || orderGifting) && (
                        <span className="rounded bg-gold/20 px-1.5 py-0.5 text-[8px] font-bold uppercase tracking-wider text-gold flex items-center gap-0.5">
                          🎁 Gift
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-muted-foreground">Qty {i.quantity}</p>
                  </div>
                  <div className="text-right flex flex-col items-end">
                    {isOnSale && (
                      <span className="text-[10px] text-muted-foreground line-through">
                        {formatPrice((unitActual as number) * i.quantity, displayCurrency)}
                      </span>
                    )}
                    <span className="text-sm font-medium text-foreground">
                      {formatPrice(unitPrimary * i.quantity, displayCurrency)}
                    </span>
                  </div>
                </li>
              );
            })}
          </ul>

          {(orderGifting || items.some((i) => i.is_gift)) && (
            <div className="mt-3 flex items-center gap-2 rounded-2xl border border-gold/30 bg-gold/10 p-2.5 text-xs text-gold">
              <span className="text-sm">🎁</span>
              <span className="font-medium text-white/90 text-[11.5px]">
                Complimentary gifting bag will be included with your order
              </span>
            </div>
          )}

          <div className="mt-5 flex gap-2">
            <div className="relative flex-1">
              <Tag className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <Input placeholder="Coupon code" value={coupon} onChange={(e) => setCoupon(e.target.value.toUpperCase())} className="rounded-full pl-9 uppercase" />
            </div>
            <Button type="button" onClick={applyCoupon} disabled={couponLoading} variant="outline" className="rounded-full">
              {couponLoading ? <Loader2 className="h-4 w-4 animate-spin" /> : 'Apply'}
            </Button>
          </div>

          {applied && (
            <div className="mt-3 flex items-center justify-between rounded-xl bg-success/10 px-3 py-2 text-sm">
              <span className="text-success">{applied.code} applied</span>
              <button onClick={() => setApplied(null)} className="text-muted-foreground hover:text-foreground"><X className="h-4 w-4" /></button>
            </div>
          )}

          <dl className="mt-5 space-y-3 border-t border-border/50 pt-5 text-sm">
            <div className="flex justify-between"><dt className="text-muted-foreground">Subtotal</dt><dd className="font-medium text-foreground">{formatPrice(convertedSubtotal, displayCurrency)}</dd></div>
            {discount > 0 && <div className="flex justify-between"><dt className="text-success">Discount</dt><dd className="font-medium text-success">−{formatPrice(convertedDiscount, displayCurrency)}</dd></div>}
            {baseShippingInr > 0 && (
              <div className="flex justify-between"><dt className="text-muted-foreground">Shipping</dt><dd className="font-medium text-foreground">{formatPrice(convertedShipping, displayCurrency)}</dd></div>
            )}
            <div className="flex justify-between border-t border-border/50 pt-3">
              <div>
                <dt className="font-medium text-foreground">Total</dt>
                <span className="text-[10px] text-muted-foreground block mt-0.5 font-normal">(GST Included)</span>
              </div>
              <dd className="font-display text-2xl font-semibold text-foreground">{formatPrice(displayTotal, displayCurrency)}</dd>
            </div>
            {isInternational && process.env.NEXT_PUBLIC_RAZORPAY_SUPPORT_USD !== 'true' && (
              <div className="mt-2 inline-flex self-end rounded-full px-3 py-1 text-[10px] font-semibold" style={{ backgroundColor: 'rgba(10,8,6,0.85)', color: '#D4AF37', border: '1px solid rgba(212,175,55,0.3)' }}>
                Note: Charged in INR equivalent: {formatPrice(Math.round(total / (exchangeRate || 1)), 'INR')}
              </div>
            )}
          </dl>
        </aside>
      </div>
    </div>
  );
}
