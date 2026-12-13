import { useEffect, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { PackageSearch } from 'lucide-react'
import api, { imgUrl, errMsg } from '../api'
import { Button } from '../components/ui/button'
import { Field, Input } from '../components/ui/input'
import { Badge } from '../components/ui/badge'
import { Tabs, TabsList, TabsTrigger } from '../components/ui/misc'
import { formatPrice } from '../components/ui/display'
import { FormError, OrderTimeline, PageHeader, PhoneInput, STATUS_BADGE, STATUS_LABEL, useTitle } from '../components/store/shared'
import { cleanPhone, isValidBDPhone } from '../lib/phone'

function OrderCard({ o }) {
  return (
    <article className="rounded-2xl border border-line bg-surface">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line p-5">
        <div>
          <div className="font-semibold tracking-wide tabular-nums">{o.orderId}</div>
          <div className="text-[13px] text-ink-3">
            Placed {new Date(o.createdAt).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })}
            {o.customer ? ` · ${o.customer}` : ''}
          </div>
        </div>
        <Badge variant={STATUS_BADGE[o.status]} dot>{STATUS_LABEL[o.status] || o.status}</Badge>
      </div>
      <div className="grid gap-6 p-5 sm:grid-cols-[1fr_220px]">
        <ul className="space-y-3">
          {o.items.map((i, n) => (
            <li key={n} className="flex items-center gap-3">
              <img src={imgUrl(i.image, 96)} alt="" width="48" height="48" loading="lazy" className="size-12 shrink-0 rounded-lg bg-subtle object-cover" />
              <div className="min-w-0 flex-1 text-sm">
                <div className="line-clamp-1">{i.name}</div>
                <div className="text-ink-3 tabular-nums">Qty {i.qty}</div>
              </div>
            </li>
          ))}
          <li className="flex justify-between border-t border-line pt-3 text-sm">
            <span className="text-ink-2">Total</span>
            <span className="font-semibold tabular-nums">{formatPrice(o.total)}</span>
          </li>
        </ul>
        <OrderTimeline status={o.status} history={o.statusHistory} createdAt={o.createdAt} />
      </div>
    </article>
  )
}

export default function TrackOrder() {
  const [params] = useSearchParams()
  useTitle('Track your order')
  const [mode, setMode] = useState(params.get('id') ? 'id' : 'phone')
  const [orderId, setOrderId] = useState(params.get('id') || '')
  const [phone, setPhone] = useState(cleanPhone(params.get('phone') || ''))
  const [orders, setOrders] = useState(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  const search = async (e) => {
    e?.preventDefault()
    setError('')
    if (!isValidBDPhone(phone)) return setError('Enter the 11-digit mobile number used for the order.')
    if (mode === 'id' && !orderId.trim()) return setError('Enter your order ID.')
    setLoading(true)
    setOrders(null)
    try {
      const { data } =
        mode === 'id'
          ? await api.get(`/orders/track/${encodeURIComponent(orderId.trim().toUpperCase())}`, { params: { phone } })
          : await api.get(`/orders/track/phone/${phone}`)
      setOrders(Array.isArray(data) ? data : [data])
    } catch (err) {
      setError(errMsg(err, 'No order found.'))
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    if (params.get('phone') && isValidBDPhone(cleanPhone(params.get('phone')))) search()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  return (
    <div className="container-x max-w-3xl pb-8">
      <PageHeader title="Track your order" subtitle="See where your package is. You need the phone number used at checkout." />
      <form onSubmit={search} className="rounded-2xl border border-line bg-surface p-5 sm:p-6">
        <Tabs value={mode} onValueChange={(v) => { setMode(v); setError('') }}>
          <TabsList>
            <TabsTrigger value="phone">By phone number</TabsTrigger>
            <TabsTrigger value="id">By order ID</TabsTrigger>
          </TabsList>
        </Tabs>
        <div className="mt-5 grid gap-4 sm:grid-cols-2">
          {mode === 'id' && (
            <Field label="Order ID" htmlFor="oid">
              <Input id="oid" value={orderId} onChange={(e) => setOrderId(e.target.value)} placeholder="e.g. SB7K2M9QA1F" className="uppercase tabular-nums" autoCapitalize="characters" />
            </Field>
          )}
          <Field label="Mobile number" htmlFor="phone" className={mode === 'phone' ? 'sm:col-span-2' : ''}>
            <PhoneInput value={phone} onChange={setPhone} />
          </Field>
        </div>
        <div className="mt-5 flex flex-col gap-3 sm:flex-row sm:items-center">
          <Button type="submit" loading={loading} size="lg">Track order</Button>
          <FormError>{error}</FormError>
        </div>
      </form>

      <div className="mt-8 space-y-4">
        {orders === null && !loading && !error && (
          <div className="flex flex-col items-center py-10 text-center text-sm text-ink-3">
            <PackageSearch className="mb-3 size-8" strokeWidth={1.5} />
            Your orders will show here.
          </div>
        )}
        {orders?.map((o) => <OrderCard key={o.orderId} o={o} />)}
      </div>
    </div>
  )
}
