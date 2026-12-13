import { Link, useLocation, useParams } from 'react-router-dom'
import { Check, Copy, PackageSearch } from 'lucide-react'
import { imgUrl } from '../api'
import { useStore } from '../context/StoreContext'
import { EmptyState, formatPrice } from '../components/ui/display'
import { useTitle } from '../components/store/shared'

const PAY_LABEL = { cod: 'Cash on delivery', bkash: 'bKash', nagad: 'Nagad' }

export default function OrderSuccess() {
  const { orderId } = useParams()
  const { state } = useLocation()
  const { site, showToast, user } = useStore()
  const order = state?.order
  useTitle(order ? 'Order placed' : 'Track your order')

  // Opened from a link or typed URL: we can't know this order belongs to the visitor
  if (!order || order.orderId !== orderId) {
    return (
      <div className="container-x">
        <EmptyState
          icon={PackageSearch}
          title="Looking for an order?"
          text="Enter your order ID and phone number to see where it is."
          action={<Link to={`/track-order?id=${encodeURIComponent(orderId || '')}`} className="inline-flex h-11 items-center rounded-xl bg-ink px-5 text-sm font-medium text-white">Track your order</Link>}
          className="py-24"
        />
      </div>
    )
  }

  const d = site.delivery || {}
  const eta = order.zone === 'outside' ? d.outsideEta : d.insideEta
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(order.orderId)
      showToast('Order ID copied', 'neutral')
    } catch {}
  }

  return (
    <div className="container-x max-w-2xl py-10 sm:py-16">
      <div className="grid size-12 place-items-center rounded-full bg-success text-white">
        <Check className="size-6" strokeWidth={2.5} />
      </div>
      <h1 className="mt-5 text-2xl font-semibold sm:text-[32px]">Thank you, your order is placed</h1>
      <p className="mt-2 text-[15px] text-ink-2">
        We'll call <span className="font-medium text-ink tabular-nums">{order.phone}</span> to confirm it shortly.
        {eta ? ` Expected delivery: ${eta}.` : ''}
      </p>

      <div className="mt-8 rounded-2xl border border-line bg-surface">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line p-5">
          <div>
            <div className="text-xs text-ink-3">Order ID</div>
            <div className="mt-0.5 font-semibold tracking-wide tabular-nums">{order.orderId}</div>
          </div>
          <button onClick={copy} className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-line px-3 text-sm text-ink-2 hover:bg-subtle hover:text-ink">
            <Copy className="size-4" /> Copy
          </button>
        </div>
        <ul className="divide-y divide-line px-5">
          {(order.items || []).map((i, n) => (
            <li key={n} className="flex items-center gap-3 py-3">
              <img src={imgUrl(i.image, 96)} alt="" width="48" height="48" className="size-12 shrink-0 rounded-lg bg-subtle object-cover" />
              <div className="min-w-0 flex-1 text-sm">
                <div className="line-clamp-1">{i.name}</div>
                <div className="text-ink-3 tabular-nums">Qty {i.qty}</div>
              </div>
              <div className="text-sm tabular-nums">{formatPrice(i.price * i.qty)}</div>
            </li>
          ))}
        </ul>
        <dl className="space-y-2 border-t border-line p-5 text-sm">
          <div className="flex justify-between"><dt className="text-ink-2">Subtotal</dt><dd className="tabular-nums">{formatPrice(order.subtotal)}</dd></div>
          <div className="flex justify-between"><dt className="text-ink-2">Delivery</dt><dd className="tabular-nums">{order.shippingCharge ? formatPrice(order.shippingCharge) : 'Free'}</dd></div>
          <div className="flex justify-between pt-2 text-base font-semibold"><dt>Total</dt><dd className="tabular-nums">{formatPrice(order.total)}</dd></div>
          <div className="flex justify-between pt-1"><dt className="text-ink-2">Payment</dt><dd>{PAY_LABEL[order.paymentMethod] || order.paymentMethod}</dd></div>
        </dl>
        {order.address && (
          <div className="border-t border-line p-5 text-sm">
            <div className="text-xs text-ink-3">Delivering to</div>
            <div className="mt-1">{order.name}</div>
            <div className="text-ink-2">{order.address}</div>
          </div>
        )}
      </div>

      <div className="mt-8 flex flex-col gap-3 sm:flex-row">
        <Link to={user ? '/orders' : `/track-order?id=${order.orderId}&phone=${order.phone}`} className="inline-flex h-12 flex-1 items-center justify-center rounded-xl bg-ink px-5 text-[15px] font-medium text-white hover:bg-ink/85">
          {user ? 'View my orders' : 'Track this order'}
        </Link>
        <Link to="/products" className="inline-flex h-12 flex-1 items-center justify-center rounded-xl border border-line-strong bg-surface px-5 text-[15px] font-medium hover:bg-subtle">
          Continue shopping
        </Link>
      </div>
    </div>
  )
}
