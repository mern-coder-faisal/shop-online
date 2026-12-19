import { useCallback, useEffect, useState } from 'react'
import { useOutletContext, useSearchParams } from 'react-router-dom'
import { Printer, Trash2, Phone, MapPin, Copy, ShoppingCart, StickyNote, ExternalLink, ShieldCheck } from 'lucide-react'
import api, { imgUrl, errMsg } from '../../api'
import { cn } from '../../lib/utils'
import { useStore } from '../../context/StoreContext'
import { Card } from '../../components/ui/card'
import { Button } from '../../components/ui/button'
import { NativeSelect, Label } from '../../components/ui/input'
import { Textarea } from '../../components/ui/textarea'
import { Sheet, SheetContent } from '../../components/ui/dialog'
import { EmptyState, formatPrice } from '../../components/ui/misc'
import { Table, TableHeader, TableBody, TableHead, TableRow, TableCell } from '../../components/ui/table'
import {
  PageHeader, StatusBadge, ORDER_STATUS, STATUS_ORDER, ErrorState, TableSkeleton, SearchInput, Pagination,
  FilterPills, fmtDate, timeAgo, useConfirm,
} from '../../components/admin/kit'

const LIMIT = 25
const PAY = { cod: 'Cash on delivery', bkash: 'bKash', nagad: 'Nagad' }

// One-click courier: fraud check → book shipment → print slip.
function CourierBlock({ order, onChanged }) {
  const [couriers, setCouriers] = useState([])
  const [provider, setProvider] = useState('')
  const [busy, setBusy] = useState('')
  const [msg, setMsg] = useState('')
  const c = order.courier || {}

  useEffect(() => {
    api.get('/admin/couriers').then((r) => {
      const list = r.data || []
      setCouriers(list)
      if (!provider && list.length) setProvider(list.find((x) => x.configured)?.key || list[0].key)
    }).catch(() => {})
  }, []) // eslint-disable-line react-hooks/exhaustive-deps

  const refresh = async () => {
    const { data } = await api.get(`/orders/${order._id}`)
    onChanged?.(data)
  }

  const act = async (fn, key) => {
    setBusy(key); setMsg('')
    try {
      await fn()
      await refresh()
    } catch (e) {
      setMsg(e.response?.data?.message || 'Courier request failed')
    } finally { setBusy('') }
  }

  const configured = couriers.filter((x) => x.configured)
  const fraud = c.fraud

  return (
    <section>
      <h3 className="mb-2 text-xs font-medium uppercase tracking-wider text-ink-3">Courier</h3>
      <div className="space-y-3 rounded-xl border border-line p-3.5">
        {!c.consignmentId && (
          <>
            <div className="flex flex-wrap items-center gap-2">
              <NativeSelect
                value={provider}
                onChange={(e) => setProvider(e.target.value)}
                className="min-w-0 flex-1"
                aria-label="Courier provider"
              >
                {couriers.map((x) => (
                  <option key={x.key} value={x.key} disabled={!x.configured}>
                    {x.name}{x.configured ? '' : ' (not configured)'}
                  </option>
                ))}
              </NativeSelect>
              {provider && couriers.find((x) => x.key === provider)?.fraudCheck && (
                <Button variant="outline" size="sm" disabled={!!busy} loading={busy === 'fraud'}
                  onClick={() => act(() => api.post(`/admin/orders/${order._id}/courier/fraud`, { provider }), 'fraud')}>
                  <ShieldCheck className="size-3.5" /> Fraud check
                </Button>
              )}
              <Button size="sm" disabled={!!busy || !configured.length} loading={busy === 'send'}
                onClick={() => act(() => api.post(`/admin/orders/${order._id}/courier/send`, { provider }), 'send')}>
                Send via courier
              </Button>
            </div>
            {!configured.length && (
              <p className="text-xs text-ink-3">No courier configured yet — add API credentials in <strong>Settings → Courier</strong>.</p>
            )}
          </>
        )}

        {fraud?.risk && (
          <div className={cn(
            'flex items-center gap-2 rounded-lg px-3 py-2 text-xs font-medium',
            fraud.risk === 'low' ? 'bg-success-soft text-success-ink' : fraud.risk === 'medium' ? 'bg-warning-soft text-warning-ink' : 'bg-danger-soft text-danger-ink'
          )}>
            <ShieldCheck className="size-4 shrink-0" />
            <span>Fraud risk: {fraud.risk.toUpperCase()}</span>
            {fraud.deliveryRatio != null && <span className="opacity-80">· delivered {Math.round(fraud.deliveryRatio)}% · cancelled {Math.round(fraud.cancellationRatio)}%</span>}
            <span className="ml-auto font-normal opacity-70">{fmtDate(fraud.checkedAt, true)}</span>
          </div>
        )}

        {c.consignmentId && (
          <div className="space-y-2 rounded-lg border border-line bg-subtle/40 p-3 text-sm">
            <div className="flex flex-wrap gap-x-4 gap-y-1">
              <span className="text-ink-3">{couriers.find((x) => x.key === c.provider)?.name || c.provider}</span>
              <span className="font-semibold">{c.consignmentId}</span>
              {c.trackingCode && <span className="font-mono text-xs text-ink-3">{c.trackingCode}</span>}
            </div>
            <div className="flex flex-wrap gap-2">
              <Button variant="outline" size="sm" onClick={() => window.open(c.trackingLink, '_blank', 'noopener')} disabled={!c.trackingLink}>
                <ExternalLink className="size-3.5" /> Track parcel
              </Button>
              <Button variant="outline" size="sm" loading={busy === 'slip'}
                onClick={() => act(async () => {
                  const { data } = await api.get(`/admin/orders/${order._id}/courier/slip`)
                  if (!data?.url) throw new Error('Slip URL unavailable')
                  const w = window.open('', '_blank')
                  if (data.url.startsWith('data:')) w.document.write(`<iframe src="${data.url}" style="width:100%;height:100vh;border:0"></iframe>`)
                  else w.location.href = data.url
                }, 'slip')}>
                <Printer className="size-3.5" /> Print slip
              </Button>
            </div>
          </div>
        )}
        {msg && <p className="text-xs text-danger-ink">{msg}</p>}
      </div>
    </section>
  )
}

function printInvoice(o, siteName) {
  const w = window.open('', '_blank', 'width=800,height=900')
  if (!w) return
  const esc = (s) => String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]))
  const money = (n) => '৳' + Math.round(n || 0).toLocaleString('en-IN')
  const a = o.shippingAddress || {}
  w.document.write(`<!doctype html><html><head><title>Invoice ${esc(o.orderId)}</title><style>
    body{font-family:system-ui,-apple-system,Segoe UI,sans-serif;color:#0E1024;margin:40px;font-size:14px}
    h1{font-size:20px;margin:0}.muted{color:#8A8C99}table{width:100%;border-collapse:collapse;margin-top:24px}
    th,td{text-align:left;padding:10px 0;border-bottom:1px solid #E6E5E1}th{font-size:12px;color:#8A8C99;font-weight:500}
    .r{text-align:right}.row{display:flex;justify-content:space-between;gap:24px}.tot td{border:0;padding:4px 0}
    .grand td{font-weight:600;font-size:16px;border-top:1px solid #0E1024;padding-top:10px}@media print{body{margin:16px}}
  </style></head><body>
    <div class="row"><div><h1>${esc(siteName)}</h1><div class="muted">Invoice</div></div>
    <div class="r"><div><b>${esc(o.orderId)}</b></div><div class="muted">${esc(new Date(o.createdAt).toLocaleString('en-GB'))}</div></div></div>
    <div class="row" style="margin-top:28px"><div><div class="muted">Bill to</div><div><b>${esc(a.name)}</b></div><div>${esc(a.phone)}</div><div>${esc(a.address)}</div><div>${esc([a.area, a.city].filter(Boolean).join(', '))}</div></div>
    <div class="r"><div class="muted">Payment</div><div>${esc(PAY[o.paymentMethod] || o.paymentMethod)}</div><div class="muted" style="margin-top:8px">Status</div><div>${esc(ORDER_STATUS[o.status]?.label || o.status)}</div></div></div>
    <table><thead><tr><th>Item</th><th class="r">Qty</th><th class="r">Price</th><th class="r">Amount</th></tr></thead><tbody>
    ${(o.items || []).map((i) => `<tr><td>${esc(i.name)}</td><td class="r">${i.qty}</td><td class="r">${money(i.price)}</td><td class="r">${money(i.price * i.qty)}</td></tr>`).join('')}
    </tbody></table>
    <table style="width:260px;margin-left:auto;margin-top:12px"><tbody>
    <tr class="tot"><td class="muted">Subtotal</td><td class="r">${money(o.subtotal)}</td></tr>
    <tr class="tot"><td class="muted">Delivery</td><td class="r">${o.shippingCharge ? money(o.shippingCharge) : 'Free'}</td></tr>
    ${o.discount ? `<tr class="tot"><td class="muted">Discount</td><td class="r">−${money(o.discount)}</td></tr>` : ''}
    <tr class="grand"><td>Total</td><td class="r">${money(o.total)}</td></tr></tbody></table>
    <p class="muted" style="margin-top:40px">Thank you for shopping with ${esc(siteName)}.</p>
    <script>window.onload=()=>{window.print()}</script></body></html>`)
  w.document.close()
}

function OrderSheet({ order, onChanged, onDeleted }) {
  const { showToast, site } = useStore()
  const [status, setStatus] = useState(order?.status)
  const [note, setNote] = useState(order?.adminNote || '')
  const [saving, setSaving] = useState(false)
  const confirm = useConfirm()

  useEffect(() => {
    setStatus(order?.status)
    setNote(order?.adminNote || '')
  }, [order])

  if (!order) return null
  const a = order.shippingAddress || {}
  const dirty = status !== order.status || note !== (order.adminNote || '')

  const save = async () => {
    setSaving(true)
    try {
      const { data } = await api.patch(`/orders/${order._id}/status`, { status, adminNote: note })
      onChanged({ ...order, ...data, user: order.user })
      showToast(status !== order.status ? `Order marked ${ORDER_STATUS[status].label.toLowerCase()}` : 'Note saved')
    } catch (e) {
      showToast(errMsg(e), 'error')
    } finally {
      setSaving(false)
    }
  }

  const history = order.statusHistory?.length ? order.statusHistory : [{ status: 'pending', at: order.createdAt }]

  return (
    <>
      <div className="flex-1 overflow-y-auto">
        <div className="border-b border-line px-5 py-4">
          <div className="flex items-center gap-2">
            <span className="font-mono text-sm">{order.orderId}</span>
            <button onClick={() => { navigator.clipboard?.writeText(order.orderId); showToast('Order ID copied', 'neutral') }} className="grid size-7 place-items-center rounded-md text-ink-3 hover:bg-subtle hover:text-ink" aria-label="Copy order ID"><Copy className="size-3.5" /></button>
            <StatusBadge status={order.status} />
          </div>
          <div className="mt-1 text-[13px] text-ink-3">{fmtDate(order.createdAt, true)} · {PAY[order.paymentMethod] || order.paymentMethod}</div>
        </div>

        <div className="space-y-6 px-5 py-5">
          <section>
            <h3 className="mb-2 text-xs font-medium uppercase tracking-wider text-ink-3">Customer</h3>
            <div className="rounded-xl border border-line p-3.5 text-sm">
              <div className="font-medium">{a.name || order.user?.name || 'Guest'}</div>
              {a.phone && (
                <a href={`tel:${a.phone}`} className="mt-1.5 flex items-center gap-2 text-ink-2 hover:text-ink"><Phone className="size-3.5" /> {a.phone}</a>
              )}
              <div className="mt-1.5 flex items-start gap-2 text-ink-2">
                <MapPin className="mt-0.5 size-3.5 shrink-0" />
                <span>{[a.address, a.area, a.city].filter(Boolean).join(', ')}{a.zone && <span className="text-ink-3"> · {a.zone === 'outside' ? 'Outside Dhaka' : 'Inside Dhaka'}</span>}</span>
              </div>
              {order.note && (
                <div className="mt-3 flex items-start gap-2 rounded-lg bg-subtle p-2.5 text-[13px] text-ink-2"><StickyNote className="mt-0.5 size-3.5 shrink-0" /> {order.note}</div>
              )}
            </div>
          </section>

          <section>
            <h3 className="mb-2 text-xs font-medium uppercase tracking-wider text-ink-3">Items</h3>
            <ul className="divide-y divide-line rounded-xl border border-line">
              {order.items?.map((it, i) => (
                <li key={i} className="flex items-center gap-3 p-3">
                  <img src={imgUrl(it.image, 96)} alt="" className="size-11 rounded-lg bg-subtle object-cover" />
                  <div className="min-w-0 flex-1">
                    <div className="truncate text-sm">{it.name}</div>
                    <div className="text-xs text-ink-3 tabular-nums">{it.qty} × {formatPrice(it.price)}</div>
                  </div>
                  <div className="text-sm font-medium tabular-nums">{formatPrice(it.qty * it.price)}</div>
                </li>
              ))}
            </ul>
            <dl className="mt-3 space-y-1.5 text-sm">
              <div className="flex justify-between text-ink-2"><dt>Subtotal</dt><dd className="tabular-nums">{formatPrice(order.subtotal)}</dd></div>
              <div className="flex justify-between text-ink-2"><dt>Delivery</dt><dd className="tabular-nums">{order.shippingCharge ? formatPrice(order.shippingCharge) : 'Free'}</dd></div>
              {order.discount > 0 && <div className="flex justify-between text-ink-2"><dt>Discount</dt><dd className="tabular-nums">−{formatPrice(order.discount)}</dd></div>}
              <div className="flex justify-between border-t border-line pt-2 font-semibold"><dt>Total</dt><dd className="tabular-nums">{formatPrice(order.total)}</dd></div>
            </dl>
          </section>

          <CourierBlock order={order} onChanged={onChanged} />

          <section>
            <h3 className="mb-3 text-xs font-medium uppercase tracking-wider text-ink-3">Timeline</h3>
            <ol className="relative space-y-4 border-l border-line pl-5">
              {history.map((h, i) => (
                <li key={i} className="relative">
                  <span className={`absolute -left-[25px] top-1 size-2.5 rounded-full ring-4 ring-surface ${i === history.length - 1 ? 'bg-ink' : 'bg-line-strong'}`} />
                  <div className="text-sm">{ORDER_STATUS[h.status]?.label || h.status}</div>
                  <div className="text-xs text-ink-3">{fmtDate(h.at, true)}</div>
                </li>
              ))}
            </ol>
          </section>

          <section className="space-y-3">
            <h3 className="text-xs font-medium uppercase tracking-wider text-ink-3">Update</h3>
            <div>
              <Label htmlFor="order-status">Status</Label>
              <NativeSelect id="order-status" value={status} onChange={(e) => setStatus(e.target.value)}>
                {STATUS_ORDER.map((s) => <option key={s} value={s}>{ORDER_STATUS[s].label}</option>)}
              </NativeSelect>
              {status === 'cancelled' && order.status !== 'cancelled' && (
                <p className="mt-1.5 text-xs text-ink-3">Stock for these items will be returned.</p>
              )}
            </div>
            <div>
              <Label htmlFor="order-note">Internal note</Label>
              <Textarea id="order-note" rows={3} value={note} onChange={(e) => setNote(e.target.value)} placeholder="Only admins see this" />
            </div>
          </section>
        </div>
      </div>

      <div className="flex items-center gap-2 border-t border-line p-4">
        <Button variant="ghost" size="icon" onClick={() => confirm.ask({
          title: `Delete order ${order.orderId}?`,
          description: 'This removes the order for good and returns its stock. This can not be undone.',
          confirmLabel: 'Delete order',
          onConfirm: async () => {
            try {
              await api.delete(`/orders/${order._id}`)
              showToast('Order deleted')
              onDeleted(order._id)
            } catch (e) {
              showToast(errMsg(e), 'error')
            }
          },
        })} aria-label="Delete order" className="text-danger hover:bg-danger-soft hover:text-danger"><Trash2 /></Button>
        <Button variant="outline" onClick={() => printInvoice(order, site.siteName)}><Printer /> Invoice</Button>
        <Button className="ml-auto" onClick={save} loading={saving} disabled={!dirty}>Save</Button>
      </div>
      {confirm.element}
    </>
  )
}

export default function AdminOrders() {
  const [params, setParams] = useSearchParams()
  const { refreshCounts } = useOutletContext() || {}
  const status = params.get('status') || ''
  const q = params.get('q') || ''
  const page = parseInt(params.get('page') || '1')
  const openId = params.get('open')

  const [orders, setOrders] = useState([])
  const [total, setTotal] = useState(0)
  const [counts, setCounts] = useState({})
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(false)
  const [selected, setSelected] = useState(null)

  const setParam = (k, v) => {
    const n = new URLSearchParams(params)
    if (v) n.set(k, v)
    else n.delete(k)
    if (k !== 'page' && k !== 'open') n.delete('page')
    setParams(n, { replace: k === 'q' })
  }

  const load = useCallback(() => {
    setLoading(true)
    setError(false)
    api.get('/orders', { params: { status: status || undefined, q: q || undefined, page, limit: LIMIT } })
      .then((r) => {
        setOrders(r.data)
        setTotal(parseInt(r.headers['x-total-count'] || r.data.length))
      })
      .catch(() => setError(true))
      .finally(() => setLoading(false))
  }, [status, q, page])
  useEffect(load, [load])

  const loadCounts = useCallback(() => {
    Promise.all(
      ['', ...STATUS_ORDER].map((s) =>
        api.get('/orders', { params: { status: s || undefined, limit: 1 } })
          .then((r) => [s || 'all', parseInt(r.headers['x-total-count'] || 0)])
          .catch(() => [s || 'all', undefined])
      )
    ).then((pairs) => setCounts(Object.fromEntries(pairs)))
  }, [])
  useEffect(loadCounts, [loadCounts])

  // Open from ?open=<id> (dashboard / quick search)
  useEffect(() => {
    if (!openId) { setSelected(null); return }
    const found = orders.find((o) => o._id === openId)
    if (found) { setSelected(found); return }
    api.get(`/orders/${openId}`).then((r) => setSelected(r.data)).catch(() => {})
  }, [openId, orders])

  const pages = Math.max(1, Math.ceil(total / LIMIT))

  return (
    <div>
      <PageHeader title="Orders" description="Confirm, ship and track every order." />

      <Card className="overflow-hidden">
        <div className="flex flex-col gap-3 border-b border-line p-3 lg:flex-row lg:items-center lg:justify-between">
          <FilterPills
            value={status}
            onChange={(v) => setParam('status', v)}
            options={[
              { value: '', label: 'All', count: counts.all },
              ...STATUS_ORDER.map((s) => ({ value: s, label: ORDER_STATUS[s].label, count: counts[s] })),
            ]}
          />
          <SearchInput value={q} onChange={(v) => setParam('q', v)} placeholder="Order ID, name or phone" className="lg:w-72" />
        </div>

        {error ? (
          <ErrorState message="Could not load orders." onRetry={load} />
        ) : loading ? (
          <TableSkeleton cols={6} />
        ) : !orders.length ? (
          <EmptyState icon={ShoppingCart} title={q || status ? 'No matching orders' : 'No orders yet'} text={q || status ? 'Try another search or status.' : 'New orders will show up here.'} />
        ) : (
          <>
            <div className="hidden md:block">
              <Table>
                <TableHeader>
                  <TableRow className="hover:bg-transparent">
                    <TableHead>Order</TableHead>
                    <TableHead>Customer</TableHead>
                    <TableHead>Items</TableHead>
                    <TableHead>Payment</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead className="text-right">Total</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {orders.map((o) => (
                    <TableRow
                      key={o._id}
                      tabIndex={0}
                      onClick={() => setParam('open', o._id)}
                      onKeyDown={(e) => e.key === 'Enter' && setParam('open', o._id)}
                      className="cursor-pointer"
                    >
                      <TableCell>
                        <div className="font-mono text-xs">{o.orderId}</div>
                        <div className="text-xs text-ink-3" title={fmtDate(o.createdAt, true)}>{timeAgo(o.createdAt)}</div>
                      </TableCell>
                      <TableCell className="max-w-[220px]">
                        <div className="truncate">{o.shippingAddress?.name || o.user?.name || 'Guest'}</div>
                        <div className="text-xs text-ink-3">{o.shippingAddress?.phone}</div>
                      </TableCell>
                      <TableCell className="text-ink-2 tabular-nums">{o.items?.reduce((s, i) => s + i.qty, 0)}</TableCell>
                      <TableCell className="text-ink-2">{PAY[o.paymentMethod] || o.paymentMethod}</TableCell>
                      <TableCell><StatusBadge status={o.status} /></TableCell>
                      <TableCell className="text-right font-medium tabular-nums">{formatPrice(o.total)}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
            <ul className="divide-y divide-line md:hidden">
              {orders.map((o) => (
                <li key={o._id}>
                  <button onClick={() => setParam('open', o._id)} className="flex w-full items-start justify-between gap-3 px-4 py-3 text-left hover:bg-subtle/60">
                    <div className="min-w-0">
                      <div className="truncate text-sm font-medium">{o.shippingAddress?.name || 'Guest'}</div>
                      <div className="font-mono text-xs text-ink-3">{o.orderId} · {timeAgo(o.createdAt)}</div>
                    </div>
                    <div className="flex shrink-0 flex-col items-end gap-1">
                      <span className="text-sm font-medium tabular-nums">{formatPrice(o.total)}</span>
                      <StatusBadge status={o.status} />
                    </div>
                  </button>
                </li>
              ))}
            </ul>
          </>
        )}
        <Pagination page={page} pages={pages} total={total} onPage={(p) => setParam('page', String(p))} label="orders" />
      </Card>

      <Sheet open={!!selected} onOpenChange={(o) => !o && setParam('open', '')}>
        <SheetContent title="Order details" className="max-w-[480px]">
          {selected && (
            <OrderSheet
              order={selected}
              onChanged={(o) => {
                setOrders((list) => list.map((x) => (x._id === o._id ? o : x)))
                setSelected(o)
                loadCounts()
                refreshCounts?.()
              }}
              onDeleted={(id) => {
                setOrders((list) => list.filter((x) => x._id !== id))
                setParam('open', '')
                loadCounts()
                refreshCounts?.()
              }}
            />
          )}
        </SheetContent>
      </Sheet>
    </div>
  )
}
