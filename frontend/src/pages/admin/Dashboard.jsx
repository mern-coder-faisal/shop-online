import { useCallback, useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { ArrowDownRight, ArrowUpRight, ArrowRight, Clock, PhoneCall, PackageX, Plus } from 'lucide-react'
import { Area, AreaChart, Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import api, { imgUrl } from '../../api'
import { Card } from '../../components/ui/card'
import { buttonVariants } from '../../components/ui/button'
import { Skeleton, formatPrice } from '../../components/ui/misc'
import { Table, TableHeader, TableBody, TableHead, TableRow, TableCell } from '../../components/ui/table'
import { ErrorState, FilterPills, StatusBadge, ORDER_STATUS, STATUS_ORDER, timeAgo } from '../../components/admin/kit'
import { useStore } from '../../context/StoreContext'
import { cn } from '../../lib/utils'

const INK = '#0E1024'
const PRIMARY = '#FD5204'
const LINE = '#E6E5E1'
const INK3 = '#8A8C99'

const compact = (n) => {
  n = Number(n) || 0
  if (n >= 1e7) return (n / 1e7).toFixed(1).replace(/\.0$/, '') + 'Cr'
  if (n >= 1e5) return (n / 1e5).toFixed(1).replace(/\.0$/, '') + 'L'
  if (n >= 1e3) return (n / 1e3).toFixed(1).replace(/\.0$/, '') + 'k'
  return String(Math.round(n))
}
const shortDate = (d) => new Date(d + 'T00:00:00').toLocaleDateString('en-GB', { day: 'numeric', month: 'short' })

function Kpi({ label, value, change, loading, days }) {
  const up = change > 0
  const flat = !change
  return (
    <Card className="p-4 sm:p-5">
      <div className="text-[13px] text-ink-3">{label}</div>
      {loading ? (
        <Skeleton className="mt-2 h-7 w-28" />
      ) : (
        <div className="mt-1.5 text-2xl font-semibold tracking-tight tabular-nums">{value}</div>
      )}
      {loading ? (
        <Skeleton className="mt-2 h-4 w-20" />
      ) : (
        <div className="mt-1.5 flex items-center gap-1.5 text-xs">
          <span className={cn('inline-flex items-center gap-0.5 font-medium tabular-nums', flat ? 'text-ink-3' : up ? 'text-success' : 'text-danger')}>
            {!flat && (up ? <ArrowUpRight className="size-3.5" /> : <ArrowDownRight className="size-3.5" />)}
            {flat ? '0%' : `${Math.abs(change)}%`}
          </span>
          <span className="text-ink-3">vs previous {days} days</span>
        </div>
      )}
    </Card>
  )
}

function ChartTooltip({ active, payload, label }) {
  if (!active || !payload?.length) return null
  const p = payload[0].payload
  return (
    <div className="rounded-lg border border-line bg-surface px-3 py-2 text-xs shadow-pop">
      <div className="mb-1 font-medium text-ink">{new Date(label + 'T00:00:00').toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short' })}</div>
      <div className="flex justify-between gap-6 text-ink-2"><span>Revenue</span><span className="font-medium text-ink tabular-nums">{formatPrice(p.revenue)}</span></div>
      <div className="flex justify-between gap-6 text-ink-2"><span>Orders</span><span className="font-medium text-ink tabular-nums">{p.orders}</span></div>
    </div>
  )
}

function Panel({ title, action, children, className }) {
  return (
    <Card className={cn('flex min-w-0 flex-col', className)}>
      <div className="flex items-center justify-between gap-3 px-5 pt-4 pb-3">
        <h2 className="text-[15px] font-semibold tracking-tight">{title}</h2>
        {action}
      </div>
      <div className="flex-1">{children}</div>
    </Card>
  )
}

const ViewAll = ({ to }) => (
  <Link to={to} className="inline-flex items-center gap-1 text-[13px] text-ink-3 hover:text-ink">View all <ArrowRight className="size-3.5" /></Link>
)

export default function Dashboard() {
  const { user } = useStore()
  const [days, setDays] = useState(30)
  const [data, setData] = useState(null)
  const [error, setError] = useState(false)
  const [loading, setLoading] = useState(true)

  const load = useCallback(() => {
    setLoading(true)
    setError(false)
    api.get('/admin/overview', { params: { days } })
      .then((r) => setData(r.data))
      .catch(() => setError(true))
      .finally(() => setLoading(false))
  }, [days])
  useEffect(load, [load])

  const k = data?.kpis
  const hour = new Date().getHours()
  const greet = hour < 12 ? 'Good morning' : hour < 18 ? 'Good afternoon' : 'Good evening'
  const totalStatus = data ? STATUS_ORDER.reduce((s, st) => s + (data.status[st] || 0), 0) : 0
  const maxCat = Math.max(1, ...(data?.categories || []).map((c) => c.revenue))
  const att = data?.attention || {}

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h2 className="text-xl font-semibold tracking-tight">{greet}, {user?.name?.split(' ')[0]}</h2>
          <p className="mt-0.5 text-sm text-ink-3">Here is how your store is doing.</p>
        </div>
        <div className="flex items-center gap-2">
          <FilterPills
            value={days}
            onChange={setDays}
            options={[{ value: 7, label: '7 days' }, { value: 30, label: '30 days' }, { value: 90, label: '90 days' }]}
          />
          <Link to="/admin/products/new" className={cn(buttonVariants({ size: 'sm' }), 'hidden sm:inline-flex')}><Plus /> Add product</Link>
        </div>
      </div>

      {error ? (
        <Card><ErrorState message="Could not load the overview." onRetry={load} /></Card>
      ) : (
        <>
          {/* Needs attention */}
          {data && (att.pendingOrders > 0 || att.newLeads > 0 || att.lowStock > 0) && (
            <div className="grid gap-2 sm:grid-cols-3">
              {[
                { show: att.pendingOrders > 0, to: '/admin/orders?status=pending', icon: Clock, text: `${att.pendingOrders} order${att.pendingOrders === 1 ? '' : 's'} waiting for confirmation` },
                { show: att.newLeads > 0, to: '/admin/leads', icon: PhoneCall, text: `${att.newLeads} new lead${att.newLeads === 1 ? '' : 's'} to call` },
                { show: att.lowStock > 0, to: '/admin/products?stock=low', icon: PackageX, text: `${att.lowStock} product${att.lowStock === 1 ? '' : 's'} low on stock` },
              ].filter((a) => a.show).map((a) => (
                <Link key={a.to} to={a.to} className="group flex items-center gap-3 rounded-xl border border-line bg-surface px-4 py-3 text-sm hover:border-line-strong">
                  <span className="grid size-8 shrink-0 place-items-center rounded-lg bg-warning-soft text-warning"><a.icon className="size-4" /></span>
                  <span className="flex-1">{a.text}</span>
                  <ArrowRight className="size-4 text-ink-3 transition-transform group-hover:translate-x-0.5" />
                </Link>
              ))}
            </div>
          )}

          <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
            <Kpi label="Revenue" days={days} loading={loading} value={k && formatPrice(k.revenue.value)} change={k?.revenue.change} />
            <Kpi label="Orders" days={days} loading={loading} value={k?.orders.value.toLocaleString('en-IN')} change={k?.orders.change} />
            <Kpi label="Average order" days={days} loading={loading} value={k && formatPrice(k.aov.value)} change={k?.aov.change} />
            <Kpi label="New customers" days={days} loading={loading} value={k?.customers.value.toLocaleString('en-IN')} change={k?.customers.change} />
          </div>

          <div className="grid gap-3 lg:grid-cols-3">
            <Panel title="Revenue" className="lg:col-span-2" action={<span className="text-[13px] text-ink-3">Last {days} days</span>}>
              <div className="h-[260px] px-2 pb-3">
                {loading || !data ? (
                  <Skeleton className="mx-3 h-full" />
                ) : (
                  <ResponsiveContainer width="100%" height="100%">
                    <AreaChart data={data.series} margin={{ top: 8, right: 12, left: 0, bottom: 0 }}>
                      <defs>
                        <linearGradient id="rev" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="0%" stopColor={INK} stopOpacity={0.12} />
                          <stop offset="100%" stopColor={INK} stopOpacity={0} />
                        </linearGradient>
                      </defs>
                      <CartesianGrid vertical={false} stroke={LINE} />
                      <XAxis dataKey="date" tickFormatter={shortDate} tick={{ fontSize: 11, fill: INK3 }} axisLine={false} tickLine={false} minTickGap={24} />
                      <YAxis tickFormatter={compact} tick={{ fontSize: 11, fill: INK3 }} axisLine={false} tickLine={false} width={44} />
                      <Tooltip content={<ChartTooltip />} cursor={{ stroke: LINE }} />
                      <Area type="monotone" dataKey="revenue" stroke={INK} strokeWidth={1.75} fill="url(#rev)" activeDot={{ r: 4, fill: PRIMARY, stroke: '#fff', strokeWidth: 2 }} />
                    </AreaChart>
                  </ResponsiveContainer>
                )}
              </div>
            </Panel>

            <Panel title="Orders by status" action={<ViewAll to="/admin/orders" />}>
              <div className="space-y-3 px-5 pb-5">
                {loading || !data ? (
                  Array.from({ length: 5 }).map((_, i) => <Skeleton key={i} className="h-6" />)
                ) : totalStatus === 0 ? (
                  <p className="py-8 text-center text-sm text-ink-3">No orders in this period.</p>
                ) : (
                  STATUS_ORDER.map((st) => {
                    const n = data.status[st] || 0
                    return (
                      <Link key={st} to={`/admin/orders?status=${st}`} className="block">
                        <div className="flex items-center justify-between text-[13px]">
                          <span className="text-ink-2">{ORDER_STATUS[st].label}</span>
                          <span className="font-medium tabular-nums">{n}</span>
                        </div>
                        <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-subtle">
                          <div className={cn('h-full rounded-full', st === 'pending' ? 'bg-primary' : st === 'cancelled' ? 'bg-line-strong' : 'bg-ink')} style={{ width: `${(n / totalStatus) * 100}%` }} />
                        </div>
                      </Link>
                    )
                  })
                )}
              </div>
            </Panel>
          </div>

          <div className="grid gap-3 lg:grid-cols-3">
            <Panel title="Recent orders" className="lg:col-span-2" action={<ViewAll to="/admin/orders" />}>
              {loading || !data ? (
                <div className="space-y-3 px-5 pb-5">{Array.from({ length: 5 }).map((_, i) => <Skeleton key={i} className="h-8" />)}</div>
              ) : !data.recentOrders.length ? (
                <p className="px-5 pb-8 pt-4 text-center text-sm text-ink-3">No orders yet.</p>
              ) : (
                <Table>
                  <TableHeader>
                    <TableRow className="hover:bg-transparent">
                      <TableHead>Order</TableHead>
                      <TableHead>Customer</TableHead>
                      <TableHead>Status</TableHead>
                      <TableHead className="text-right">Total</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {data.recentOrders.map((o) => (
                      <TableRow key={o._id} className="cursor-pointer">
                        <TableCell>
                          <Link to={`/admin/orders?open=${o._id}`} className="font-mono text-xs hover:underline">{o.orderId}</Link>
                          <div className="text-xs text-ink-3">{timeAgo(o.createdAt)}</div>
                        </TableCell>
                        <TableCell className="max-w-[180px]">
                          <div className="truncate">{o.shippingAddress?.name || 'Guest'}</div>
                          <div className="text-xs text-ink-3">{o.shippingAddress?.phone}</div>
                        </TableCell>
                        <TableCell><StatusBadge status={o.status} /></TableCell>
                        <TableCell className="text-right font-medium tabular-nums">{formatPrice(o.total)}</TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              )}
            </Panel>

            <Panel title="Top products" action={<ViewAll to="/admin/products" />}>
              <ul className="space-y-1 px-3 pb-4">
                {loading || !data ? (
                  Array.from({ length: 5 }).map((_, i) => <Skeleton key={i} className="mx-2 my-2 h-9" />)
                ) : !data.topProducts.length ? (
                  <p className="py-8 text-center text-sm text-ink-3">No sales in this period.</p>
                ) : (
                  data.topProducts.map((p, i) => (
                    <li key={p._id || i} className="flex items-center gap-3 rounded-lg px-2 py-1.5">
                      <span className="w-4 text-xs text-ink-3 tabular-nums">{i + 1}</span>
                      <img src={imgUrl(p.image, 80)} alt="" className="size-9 rounded-lg bg-subtle object-cover" />
                      <div className="min-w-0 flex-1">
                        <div className="truncate text-[13px] font-medium">{p.name}</div>
                        <div className="text-xs text-ink-3 tabular-nums">{p.qty} sold</div>
                      </div>
                      <span className="text-[13px] font-medium tabular-nums">{formatPrice(p.revenue)}</span>
                    </li>
                  ))
                )}
              </ul>
            </Panel>
          </div>

          <div className="grid gap-3 lg:grid-cols-3">
            <Panel title="Daily orders" className="lg:col-span-1">
              <div className="h-[200px] px-2 pb-3">
                {loading || !data ? <Skeleton className="mx-3 h-full" /> : (
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={data.series} margin={{ top: 4, right: 8, left: 0, bottom: 0 }}>
                      <CartesianGrid vertical={false} stroke={LINE} />
                      <XAxis dataKey="date" tickFormatter={shortDate} tick={{ fontSize: 11, fill: INK3 }} axisLine={false} tickLine={false} minTickGap={24} />
                      <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: INK3 }} axisLine={false} tickLine={false} width={28} />
                      <Tooltip content={<ChartTooltip />} cursor={{ fill: '#F1F1EE' }} />
                      <Bar dataKey="orders" fill={INK} radius={[3, 3, 0, 0]} maxBarSize={18} />
                    </BarChart>
                  </ResponsiveContainer>
                )}
              </div>
            </Panel>

            <Panel title="Sales by category">
              <div className="space-y-3 px-5 pb-5">
                {loading || !data ? (
                  Array.from({ length: 5 }).map((_, i) => <Skeleton key={i} className="h-6" />)
                ) : !data.categories.length ? (
                  <p className="py-8 text-center text-sm text-ink-3">No sales in this period.</p>
                ) : (
                  data.categories.map((c, i) => (
                    <div key={c.name}>
                      <div className="flex items-center justify-between text-[13px]">
                        <span className="truncate text-ink-2">{c.name}</span>
                        <span className="font-medium tabular-nums">{formatPrice(c.revenue)}</span>
                      </div>
                      <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-subtle">
                        <div className="h-full rounded-full" style={{ width: `${(c.revenue / maxCat) * 100}%`, background: i === 0 ? PRIMARY : INK }} />
                      </div>
                    </div>
                  ))
                )}
              </div>
            </Panel>

            <Panel title="Low stock" action={<ViewAll to="/admin/products?stock=low" />}>
              <ul className="px-3 pb-4">
                {loading || !data ? (
                  Array.from({ length: 4 }).map((_, i) => <Skeleton key={i} className="mx-2 my-2 h-9" />)
                ) : !data.lowStock.length ? (
                  <p className="py-8 text-center text-sm text-ink-3">All products are well stocked.</p>
                ) : (
                  data.lowStock.map((p) => (
                    <li key={p._id}>
                      <Link to={`/admin/products/${p._id}/edit`} className="flex items-center gap-3 rounded-lg px-2 py-1.5 hover:bg-subtle">
                        <img src={imgUrl(p.images?.[0], 80)} alt="" className="size-9 rounded-lg bg-subtle object-cover" />
                        <span className="min-w-0 flex-1 truncate text-[13px]">{p.name}</span>
                        <span className={cn('text-xs font-medium tabular-nums', p.stock <= 0 ? 'text-danger' : 'text-warning')}>
                          {p.stock <= 0 ? 'Out of stock' : `${p.stock} left`}
                        </span>
                      </Link>
                    </li>
                  ))
                )}
              </ul>
            </Panel>
          </div>
        </>
      )}
    </div>
  )
}
