import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { Package, ChevronDown } from 'lucide-react'
import api, { imgUrl } from '../api'
import { useStore } from '../context/StoreContext'
import { Badge } from '../components/ui/badge'
import { Button } from '../components/ui/button'
import { EmptyState, Skeleton, formatPrice } from '../components/ui/display'
import { OrderTimeline, PageHeader, STATUS_BADGE, STATUS_LABEL, useTitle } from '../components/store/shared'
import { cn } from '../lib/utils'

export function OrderRow({ o, defaultOpen = false }) {
  const [open, setOpen] = useState(defaultOpen)
  const count = o.items.reduce((s, i) => s + i.qty, 0)
  return (
    <li className="rounded-2xl border border-line bg-surface">
      <button onClick={() => setOpen((x) => !x)} aria-expanded={open} className="flex w-full items-center gap-4 p-4 text-left sm:p-5">
        <div className="flex -space-x-3">
          {o.items.slice(0, 3).map((i, n) => (
            <img key={n} src={imgUrl(i.image, 96)} alt="" width="44" height="44" loading="lazy" className="size-11 rounded-lg border-2 border-surface bg-subtle object-cover" />
          ))}
        </div>
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
            <span className="font-medium tracking-wide tabular-nums">{o.orderId}</span>
            <Badge variant={STATUS_BADGE[o.status]} dot>{STATUS_LABEL[o.status] || o.status}</Badge>
          </div>
          <div className="mt-0.5 text-[13px] text-ink-3">
            {new Date(o.createdAt).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })} · {count} {count === 1 ? 'item' : 'items'}
          </div>
        </div>
        <span className="hidden font-semibold tabular-nums sm:block">{formatPrice(o.total)}</span>
        <ChevronDown className={cn('size-5 shrink-0 text-ink-3 transition-transform', open && 'rotate-180')} />
      </button>
      {open && (
        <div className="grid gap-6 border-t border-line p-4 sm:grid-cols-[1fr_220px] sm:p-5">
          <div>
            <ul className="space-y-3">
              {o.items.map((i, n) => (
                <li key={n} className="flex items-center gap-3 text-sm">
                  <img src={imgUrl(i.image, 96)} alt="" width="48" height="48" loading="lazy" className="size-12 shrink-0 rounded-lg bg-subtle object-cover" />
                  <div className="min-w-0 flex-1">
                    <div className="line-clamp-1">{i.name}</div>
                    <div className="text-ink-3 tabular-nums">{i.qty} × {formatPrice(i.price)}</div>
                  </div>
                  <span className="tabular-nums">{formatPrice(i.qty * i.price)}</span>
                </li>
              ))}
            </ul>
            <dl className="mt-4 space-y-1.5 border-t border-line pt-3 text-sm">
              <div className="flex justify-between"><dt className="text-ink-2">Delivery</dt><dd className="tabular-nums">{o.shippingCharge ? formatPrice(o.shippingCharge) : 'Free'}</dd></div>
              <div className="flex justify-between font-semibold"><dt>Total</dt><dd className="tabular-nums">{formatPrice(o.total)}</dd></div>
            </dl>
            {o.shippingAddress?.address && <p className="mt-4 text-[13px] text-ink-3">Delivering to {o.shippingAddress.name}, {o.shippingAddress.address}</p>}
          </div>
          <OrderTimeline status={o.status} history={o.statusHistory} createdAt={o.createdAt} />
        </div>
      )}
    </li>
  )
}

export default function Orders() {
  const { user, authReady } = useStore()
  const [orders, setOrders] = useState(null)
  const [error, setError] = useState(false)
  useTitle('My orders')

  useEffect(() => {
    if (!user) return
    api.get('/orders/my').then((r) => setOrders(r.data)).catch(() => setError(true))
  }, [user])

  if (authReady && !user)
    return (
      <div className="container-x">
        <EmptyState
          icon={Package}
          title="Log in to see your orders"
          text="Ordered as a guest? You can still track it with your phone number."
          action={
            <div className="flex flex-wrap justify-center gap-2">
              <Link to="/login" state={{ from: '/orders' }} className="inline-flex h-11 items-center rounded-xl bg-ink px-5 text-sm font-medium text-white">Log in</Link>
              <Link to="/track-order" className="inline-flex h-11 items-center rounded-xl border border-line-strong px-5 text-sm font-medium">Track an order</Link>
            </div>
          }
          className="py-24"
        />
      </div>
    )

  return (
    <div className="container-x max-w-4xl pb-8">
      <PageHeader title="My orders" crumbs={[{ label: 'Account', to: '/account' }, { label: 'Orders' }]} />
      {error ? (
        <EmptyState title="Couldn't load your orders" action={<Button variant="outline" onClick={() => location.reload()}>Retry</Button>} />
      ) : orders === null ? (
        <div className="space-y-3">{[0, 1, 2].map((i) => <Skeleton key={i} className="h-20 rounded-2xl" />)}</div>
      ) : !orders.length ? (
        <EmptyState icon={Package} title="No orders yet" text="When you place an order, it will show up here." action={<Link to="/products" className="inline-flex h-11 items-center rounded-xl bg-ink px-5 text-sm font-medium text-white">Start shopping</Link>} />
      ) : (
        <ul className="space-y-3">{orders.map((o, i) => <OrderRow key={o._id} o={o} defaultOpen={i === 0} />)}</ul>
      )}
    </div>
  )
}
