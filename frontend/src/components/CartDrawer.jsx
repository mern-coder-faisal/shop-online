import { Link, useNavigate } from 'react-router-dom'
import { Minus, Plus, ShoppingBag, Trash2, Truck } from 'lucide-react'
import { imgUrl } from '../api'
import { useStore, unitPrice } from '../context/StoreContext'
import { Sheet, SheetContent } from './ui/dialog'
import { Button } from './ui/button'
import { EmptyState, formatPrice } from './ui/display'

export function QtyStepper({ value, onChange, max = 99, size = 'md' }) {
  const h = size === 'sm' ? 'h-8' : 'h-10'
  const w = size === 'sm' ? 'w-8' : 'w-10'
  return (
    <div className={`inline-flex ${h} items-center rounded-xl border border-line`}>
      <button type="button" onClick={() => onChange(value - 1)} className={`grid ${h} ${w} place-items-center text-ink-2 hover:text-ink`} aria-label="Decrease quantity">
        <Minus className="size-3.5" />
      </button>
      <span className="min-w-6 text-center text-sm font-medium tabular-nums" aria-live="polite">{value}</span>
      <button type="button" onClick={() => onChange(value + 1)} disabled={value >= max} className={`grid ${h} ${w} place-items-center text-ink-2 hover:text-ink disabled:opacity-30`} aria-label="Increase quantity">
        <Plus className="size-3.5" />
      </button>
    </div>
  )
}

export function FreeDeliveryBar({ subtotal }) {
  const { site } = useStore()
  const t = site.delivery?.freeThreshold || 0
  if (!t) return null
  const left = Math.max(0, t - subtotal)
  const pct = Math.min(100, (subtotal / t) * 100)
  return (
    <div className="rounded-xl bg-subtle p-3">
      <div className="flex items-center gap-2 text-[13px] text-ink-2">
        <Truck className="size-4 shrink-0" />
        {left > 0 ? (
          <span>Add <b className="font-semibold text-ink">{formatPrice(left)}</b> more for free delivery</span>
        ) : (
          <span className="font-medium text-success">You get free delivery</span>
        )}
      </div>
      <div className="mt-2 h-1 overflow-hidden rounded-full bg-line">
        <div className="h-full rounded-full bg-ink transition-[width] duration-300" style={{ width: `${pct}%` }} />
      </div>
    </div>
  )
}

export default function CartDrawer() {
  const { cart, cartOpen, setCartOpen, updateQty, removeFromCart, cartTotal, cartCount, cartKey } = useStore()
  const navigate = useNavigate()
  const close = () => setCartOpen(false)

  return (
    <Sheet open={cartOpen} onOpenChange={setCartOpen}>
      <SheetContent title={`Your cart${cartCount ? ` (${cartCount})` : ''}`}>
        {!cart.length ? (
          <div className="flex flex-1 items-center">
            <EmptyState
              icon={ShoppingBag}
              title="Your cart is empty"
              text="Browse the shop and add what you like."
              action={<Button onClick={() => { close(); navigate('/products') }}>Start shopping</Button>}
              className="w-full"
            />
          </div>
        ) : (
          <>
            <div className="border-b border-line p-4">
              <FreeDeliveryBar subtotal={cartTotal} />
            </div>
            <ul className="flex-1 divide-y divide-line overflow-y-auto px-4">
              {cart.map((item) => {
                const key = cartKey(item)
                return (
                  <li key={key} className="flex gap-3 py-4">
                    <Link to={`/product/${item.slug}`} onClick={close} className="size-20 shrink-0 overflow-hidden rounded-xl bg-subtle">
                      <img src={imgUrl(item.images?.[0], 160)} alt="" width="80" height="80" className="size-full object-cover" />
                    </Link>
                    <div className="flex min-w-0 flex-1 flex-col">
                      <div className="flex items-start justify-between gap-2">
                        <Link to={`/product/${item.slug}`} onClick={close} className="line-clamp-2 text-sm leading-snug hover:underline">
                          {item.name}
                        </Link>
                        <button onClick={() => removeFromCart(key)} className="-mr-1 -mt-1 grid size-8 shrink-0 place-items-center rounded-lg text-ink-3 hover:bg-subtle hover:text-ink" aria-label={`Remove ${item.name}`}>
                          <Trash2 className="size-4" />
                        </button>
                      </div>
                      {item.variation && <div className="text-xs text-ink-3">{item.variation}</div>}
                      <div className="mt-auto flex items-center justify-between pt-2">
                        <QtyStepper size="sm" value={item.qty} max={Math.min(99, item.stock || 99)} onChange={(q) => updateQty(key, q)} />
                        <span className="text-sm font-semibold tabular-nums">{formatPrice(unitPrice(item) * item.qty)}</span>
                      </div>
                    </div>
                  </li>
                )
              })}
            </ul>
            <div className="space-y-3 border-t border-line p-4 pb-[max(1rem,env(safe-area-inset-bottom))]">
              <div className="flex items-baseline justify-between">
                <span className="text-sm text-ink-2">Subtotal</span>
                <span className="text-lg font-semibold tabular-nums">{formatPrice(cartTotal)}</span>
              </div>
              <p className="text-xs text-ink-3">Delivery is calculated at checkout.</p>
              <Button variant="primary" size="lg" className="w-full" onClick={() => { close(); navigate('/checkout') }}>
                Checkout
              </Button>
              <Button variant="ghost" className="w-full" onClick={() => { close(); navigate('/cart') }}>
                View cart
              </Button>
            </div>
          </>
        )}
      </SheetContent>
    </Sheet>
  )
}
