import { Link, useNavigate } from 'react-router-dom'
import { ShoppingBag, Trash2, Lock } from 'lucide-react'
import { imgUrl } from '../api'
import { useStore, unitPrice } from '../context/StoreContext'
import { QtyStepper, FreeDeliveryBar } from '../components/CartDrawer'
import { Button } from '../components/ui/button'
import { EmptyState, Price, formatPrice } from '../components/ui/display'
import { PageHeader, useTitle } from '../components/store/shared'

export default function Cart() {
  const { cart, updateQty, removeFromCart, cartTotal, cartCount, cartKey, clearCart, site } = useStore()
  const navigate = useNavigate()
  useTitle('Cart')
  const d = site.delivery || {}
  const free = d.freeThreshold > 0 && cartTotal >= d.freeThreshold
  const savings = cart.reduce((s, i) => s + (i.discountPrice > 0 ? (i.price - i.discountPrice) * i.qty : 0), 0)

  if (!cart.length)
    return (
      <div className="container-x">
        <EmptyState
          icon={ShoppingBag}
          title="Your cart is empty"
          text="Items you add will show up here."
          action={<Link to="/products" className="inline-flex h-11 items-center rounded-xl bg-ink px-5 text-sm font-medium text-white hover:bg-ink/85">Start shopping</Link>}
          className="py-24"
        />
      </div>
    )

  return (
    <div className="container-x pb-8">
      <PageHeader
        title="Cart"
        subtitle={`${cartCount} ${cartCount === 1 ? 'item' : 'items'}`}
        action={<button onClick={clearCart} className="text-sm text-ink-3 underline-offset-4 hover:text-ink hover:underline">Remove all</button>}
      />
      <div className="grid gap-8 lg:grid-cols-[1fr_380px] lg:items-start">
        <ul className="divide-y divide-line rounded-2xl border border-line bg-surface px-4 sm:px-6">
          {cart.map((item) => {
            const key = cartKey(item)
            return (
              <li key={key} className="flex gap-4 py-5">
                <Link to={`/product/${item.slug}`} className="size-24 shrink-0 overflow-hidden rounded-xl bg-subtle sm:size-28">
                  <img src={imgUrl(item.images?.[0], 224)} alt="" width="112" height="112" className="size-full object-cover" />
                </Link>
                <div className="flex min-w-0 flex-1 flex-col">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <Link to={`/product/${item.slug}`} className="line-clamp-2 text-[15px] leading-snug hover:underline">{item.name}</Link>
                      {item.variation && <div className="mt-0.5 text-[13px] text-ink-3">{item.variation}</div>}
                      <Price value={unitPrice(item)} compare={item.price} size="sm" className="mt-1" />
                    </div>
                    <button onClick={() => removeFromCart(key)} className="-mr-2 -mt-1 grid size-9 shrink-0 place-items-center rounded-lg text-ink-3 hover:bg-subtle hover:text-ink" aria-label={`Remove ${item.name}`}>
                      <Trash2 className="size-4" />
                    </button>
                  </div>
                  <div className="mt-auto flex items-center justify-between pt-3">
                    <QtyStepper size="sm" value={item.qty} max={Math.min(99, item.stock || 99)} onChange={(q) => updateQty(key, q)} />
                    <span className="font-semibold tabular-nums">{formatPrice(unitPrice(item) * item.qty)}</span>
                  </div>
                </div>
              </li>
            )
          })}
        </ul>

        <aside className="space-y-4 lg:sticky lg:top-32">
          <FreeDeliveryBar subtotal={cartTotal} />
          <div className="rounded-2xl border border-line bg-surface p-5">
            <h2 className="text-base font-semibold">Order summary</h2>
            <dl className="mt-4 space-y-2.5 text-sm">
              <div className="flex justify-between"><dt className="text-ink-2">Subtotal</dt><dd className="tabular-nums">{formatPrice(cartTotal)}</dd></div>
              {savings > 0 && <div className="flex justify-between"><dt className="text-ink-2">You save</dt><dd className="text-success tabular-nums">−{formatPrice(savings)}</dd></div>}
              <div className="flex justify-between">
                <dt className="text-ink-2">Delivery</dt>
                <dd className="text-right">{free ? <span className="text-success">Free</span> : <span className="text-ink-3">{formatPrice(d.inside)}–{formatPrice(d.outside)}, at checkout</span>}</dd>
              </div>
            </dl>
            <div className="mt-4 flex items-baseline justify-between border-t border-line pt-4">
              <span className="font-medium">Estimated total</span>
              <span className="text-xl font-semibold tabular-nums">{formatPrice(cartTotal + (free ? 0 : d.inside || 0))}</span>
            </div>
            <Button variant="primary" size="lg" className="mt-5 w-full" onClick={() => navigate('/checkout')}>Go to checkout</Button>
            <p className="mt-3 flex items-center justify-center gap-1.5 text-xs text-ink-3"><Lock className="size-3.5" /> Cash on delivery available</p>
          </div>
          <Link to="/products" className="block text-center text-sm text-ink-2 hover:text-ink">Continue shopping</Link>
        </aside>
      </div>
    </div>
  )
}
