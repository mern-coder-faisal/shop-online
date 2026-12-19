import { useCallback, useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  ArrowRight, ArrowUpRight, ArrowDownRight, Plus, Wallet, ShoppingCart, Receipt, Users,
  Clock, CheckCircle2, Package, Truck, PackageCheck, XCircle, PhoneCall, PackageX, Crown, Eye,
} from 'lucide-react'
import { Bar, BarChart, CartesianGrid, Cell, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { ResponsiveGridLayout, useContainerWidth, verticalCompactor } from 'react-grid-layout'
import 'react-grid-layout/css/styles.css'
import api, { imgUrl } from '../../api'
import { Skeleton, formatPrice } from '../../components/ui/misc'
import { ErrorState, ORDER_STATUS, STATUS_ORDER, timeAgo } from '../../components/admin/kit'
import { useStore } from '../../context/StoreContext'
import { cn } from '../../lib/utils'

const compact = (n) => {
  n = Number(n) || 0
  if (n >= 1e7) return (n / 1e7).toFixed(1).replace(/\.0$/, '') + 'Cr'
  if (n >= 1e5) return (n / 1e5).toFixed(1).replace(/\.0$/, '') + 'L'
  if (n >= 1e3) return (n / 1e3).toFixed(1).replace(/\.0$/, '') + 'k'
  return String(Math.round(n))
}
const shortDate = (d) => new Date(d + 'T00:00:00').toLocaleDateString('en-GB', { day: 'numeric', month: 'short' })

const STATUS_COLOR = { pending: '#FF7A18', confirmed: '#1E9BFF', processing: '#8B7CFF', shipped: '#2DD4A7', delivered: '#84D12B', cancelled: '#6B7488' }
const STATUS_ICON = { pending: Clock, confirmed: CheckCircle2, processing: Package, shipped: Truck, delivered: PackageCheck, cancelled: XCircle }
const STATUS_TONE = { pending: 'amber', confirmed: 'blue', processing: 'blue', shipped: 'teal', delivered: 'teal', cancelled: 'rose' }

/** current value vs the previous period, derived from the % change the API already returns */
function compare(current, change) {
  const cur = Number(current) || 0
  const prev = change != null && change > -100 ? cur / (1 + change / 100) : 0
  const max = Math.max(cur, prev)
  return { prev, ratio: max ? cur / max : 0 }
}

/** the vertical "tick" progress bar from the reference; needs a parent with a tone-* class */
function Ticks({ value = 0, count = 56, className }) {
  const filled = Math.round(Math.max(0, Math.min(1, value)) * count)
  return (
    <div className={cn('flex h-6 items-stretch gap-[2px]', className)} aria-hidden>
      {Array.from({ length: count }).map((_, i) => (
        <span key={i} className="min-w-0 flex-1 rounded-[1px]" style={{ background: i < filled ? 'var(--tone-ac)' : 'var(--tick-off)' }} />
      ))}
    </div>
  )
}

function Kpi({ tone, icon: Icon, label, value, change, ratio = 0, prev, loading, days }) {
  const up = change > 0
  const flat = !change
  return (
    <div className={cn('tone-' + tone, 'flex h-full flex-col rounded-[22px] border border-[var(--tone-bd)] bg-[var(--tone-bg)] p-4 sm:p-5')}>
      <div className="flex items-start justify-between gap-3">
        <span className="text-[13px] font-semibold">{label}</span>
        <span className="grid size-9 shrink-0 place-items-center rounded-full bg-[var(--tone-icbg)] text-[var(--tone-icfg)]">
          <Icon className="size-[18px]" />
        </span>
      </div>
      {loading ? (
        <Skeleton className="mt-3 h-9 w-36" />
      ) : (
        <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-2">
          <span className="text-[28px] font-bold leading-none tracking-tight tabular-nums sm:text-[32px]">{value}</span>
          <span className="inline-flex items-center gap-1 rounded-full bg-[var(--tone-icbg)] px-2 py-1 text-[11px] font-semibold tabular-nums text-[var(--tone-icfg)]">
            {!flat && (up ? <ArrowUpRight className="size-3" /> : <ArrowDownRight className="size-3" />)}
            {flat ? '0%' : `${Math.abs(change)}%`}
          </span>
        </div>
      )}
      <Ticks value={loading ? 0 : ratio} className="mt-4" />
      <div className="mt-2.5 flex items-center justify-between gap-2 text-xs text-ink-2">
        <span>This period</span>
        <span className="truncate tabular-nums">{loading ? '' : `Previous ${days} days: ${prev}`}</span>
      </div>
    </div>
  )
}

function Panel({ title, sub, action, children, className }) {
  return (
    <section className={cn('flex h-full min-w-0 flex-col rounded-[24px] border border-line bg-surface', className)}>
      <div className="flex items-start justify-between gap-3 px-5 pb-3 pt-5 sm:px-6">
        <div className="min-w-0">
          <h2 className="text-base font-semibold tracking-tight">{title}</h2>
          {sub && <p className="mt-0.5 truncate text-[13px] text-ink-3">{sub}</p>}
        </div>
        {action}
      </div>
      <div className="flex min-h-0 flex-1 flex-col">{children}</div>
    </section>
  )
}

const ViewAll = ({ to, label = 'View all' }) => (
  <Link to={to} className="inline-flex h-8 shrink-0 items-center gap-1 rounded-full border border-line px-3 text-[12px] font-medium text-ink-2 transition-colors hover:border-line-strong hover:text-ink">
    {label} <ArrowUpRight className="size-3.5" />
  </Link>
)

function ChartTooltip({ active, payload, label }) {
  if (!active || !payload?.length) return null
  const p = payload[0].payload
  return (
    <div className="rounded-xl border border-line bg-surface px-3 py-2 text-xs shadow-pop">
      <div className="mb-1 font-medium text-ink">{new Date(label + 'T00:00:00').toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short' })}</div>
      <div className="flex justify-between gap-6 text-ink-2"><span>Revenue</span><span className="font-medium tabular-nums text-ink">{formatPrice(p.revenue)}</span></div>
      <div className="flex justify-between gap-6 text-ink-2"><span>Orders</span><span className="font-medium tabular-nums text-ink">{p.orders}</span></div>
    </div>
  )
}

function Ring({ pct }) {
  const r = 70
  const c = 2 * Math.PI * r
  return (
    <svg viewBox="0 0 180 180" className="size-44 -rotate-90 sm:size-48" aria-hidden>
      <circle cx="90" cy="90" r={r} fill="none" stroke="var(--tick-off)" strokeWidth="14" />
      <circle cx="90" cy="90" r={r} fill="none" stroke="var(--admin-accent)" strokeWidth="14" strokeLinecap="round" strokeDasharray={`${c * pct} ${c}`} />
    </svg>
  )
}

/* ---------- Resizable dashboard grid ---------- */
const GRID_KEY = 'admin-dash-layouts-v2'
const BP = { lg: 1200, md: 996, sm: 768, xs: 480 }
const COLS = { lg: 12, md: 10, sm: 6, xs: 4 }
const ORDER = ['kpi-rev', 'kpi-ord', 'kpi-aov', 'kpi-cus', 'chart', 'delivery', 'status', 'attention', 'orders', 'products', 'category', 'lowstock', 'activity']
const LG_LAYOUT = [
  { i: 'kpi-rev', x: 0, y: 0, w: 3, h: 2 },
  { i: 'kpi-ord', x: 3, y: 0, w: 3, h: 2 },
  { i: 'kpi-aov', x: 6, y: 0, w: 3, h: 2 },
  { i: 'kpi-cus', x: 9, y: 0, w: 3, h: 2 },
  { i: 'chart', x: 0, y: 2, w: 7, h: 4 },
  { i: 'delivery', x: 7, y: 2, w: 2, h: 4 },
  { i: 'status', x: 9, y: 2, w: 3, h: 4 },
  { i: 'attention', x: 0, y: 6, w: 7, h: 3 },
  { i: 'orders', x: 7, y: 6, w: 5, h: 4 },
  { i: 'products', x: 0, y: 9, w: 7, h: 4 },
  { i: 'category', x: 7, y: 10, w: 5, h: 3 },
  { i: 'lowstock', x: 0, y: 13, w: 7, h: 3 },
  { i: 'activity', x: 7, y: 13, w: 5, h: 3 },
]
const MOB_H = { 'kpi-rev': 2, 'kpi-ord': 2, 'kpi-aov': 2, 'kpi-cus': 2, chart: 3, delivery: 3, status: 4, attention: 2, orders: 5, products: 4, category: 4, lowstock: 3, activity: 3 }

function stackedLayout(cols) {
  let y = 0
  return ORDER.map((k) => {
    const it = { i: k, x: 0, y, w: cols, h: MOB_H[k] || 3 }
    y += it.h
    return it
  })
}

function defaultLayouts() {
  return { lg: LG_LAYOUT, md: stackedLayout(10), sm: stackedLayout(6), xs: stackedLayout(4) }
}

function loadLayouts() {
  try {
    const saved = JSON.parse(localStorage.getItem(GRID_KEY) || 'null')
    if (Array.isArray(saved?.lg) && saved.lg.length) {
      const lg = saved.lg
        .filter((it) => ORDER.includes(it.i))
        .map((it) => ({ ...it, x: Math.max(0, it.x | 0), y: Math.max(0, it.y | 0), w: Math.min(12, Math.max(1, it.w | 0)), h: Math.min(12, Math.max(1, it.h | 0)) }))
      return { lg, md: stackedLayout(10), sm: stackedLayout(6), xs: stackedLayout(4) }
    }
  } catch { /* ignore */ }
  return defaultLayouts()
}

export default function Dashboard() {
  const { user } = useStore()
  const [days, setDays] = useState(30)
  const [data, setData] = useState(null)
  const [error, setError] = useState(false)
  const [loading, setLoading] = useState(true)
  const [bp, setBp] = useState('lg')
  const [isLg, setIsLg] = useState(() => window.matchMedia('(min-width: 1200px)').matches)
  useEffect(() => {
    const mq = window.matchMedia('(min-width: 1200px)')
    const on = () => setIsLg(mq.matches)
    mq.addEventListener('change', on)
    return () => mq.removeEventListener('change', on)
  }, [])
  const [layouts, setLayouts] = useState(loadLayouts)
  const [baseline, setBaseline] = useState(() =>
    JSON.stringify((loadLayouts().lg || []).slice().sort((a, b) => a.i.localeCompare(b.i)))
  )
  const [dirty, setDirty] = useState(false)

  const snapLg = (l) => JSON.stringify((l?.lg || []).slice().sort((a, b) => a.i.localeCompare(b.i)))
  const saveLayout = () => {
    try { localStorage.setItem(GRID_KEY, JSON.stringify(layouts)) } catch { /* ignore */ }
    setBaseline(snapLg(layouts))
    setDirty(false)
  }
  const resetLayout = () => {
    const d = defaultLayouts()
    setLayouts(d)
    try { localStorage.setItem(GRID_KEY, JSON.stringify(d)) } catch { /* ignore */ }
    setBaseline(snapLg(d))
    setDirty(false)
  }
  const { width: gridWidth, containerRef: gridRef, mounted: gridMounted } = useContainerWidth()

  const load = useCallback(() => {
    setLoading(true)
    setError(false)
    api.get('/admin/overview', { params: { days } })
      .then((r) => setData(r.data))
      .catch(() => setError(true))
      .finally(() => setLoading(false))
  }, [days])
  useEffect(load, [load])

  const ready = !loading && !!data
  const k = data?.kpis
  const hour = new Date().getHours()
  const greet = hour < 12 ? 'Good morning' : hour < 18 ? 'Good afternoon' : 'Good evening'
  const att = data?.attention || {}
  const status = data?.status || {}
  const totalStatus = STATUS_ORDER.reduce((s, st) => s + (status[st] || 0), 0)
  const active = totalStatus - (status.cancelled || 0)
  const deliveredPct = active ? (status.delivered || 0) / active : 0
  const series = data?.series || []
  const avgRevenue = series.length ? series.reduce((s, d) => s + d.revenue, 0) / series.length : 0
  const aboveAvg = series.filter((d) => d.revenue >= avgRevenue && d.revenue > 0).length
  const topProducts = (data?.topProducts || []).slice(0, 6)
  const recentOrders = (data?.recentOrders || []).slice(0, 6)
  const maxQty = Math.max(1, ...topProducts.map((p) => p.qty))
  const categories = data?.categories || []
  const maxCat = Math.max(1, ...categories.map((c) => c.revenue))
  const catTotal = categories.reduce((s, c) => s + c.revenue, 0) || 1

  const rev = k && compare(k.revenue.value, k.revenue.change)
  const ord = k && compare(k.orders.value, k.orders.change)
  const aov = k && compare(k.aov.value, k.aov.change)
  const cus = k && compare(k.customers.value, k.customers.change)
  const num = (n) => Math.round(n).toLocaleString('en-IN')

  const attentionTiles = [
    { to: '/admin/orders?status=pending', icon: Clock, label: 'Pending orders', sub: 'Waiting for confirmation', n: att.pendingOrders },
    { to: '/admin/leads', icon: PhoneCall, label: 'New leads', sub: 'Customers to call back', n: att.newLeads },
    { to: '/admin/products?stock=low', icon: PackageX, label: 'Low stock', sub: 'Products to restock', n: att.lowStock },
  ]

  const MOB_SPAN = {
    'kpi-rev': '', 'kpi-ord': '', 'kpi-aov': '', 'kpi-cus': '',
    chart: 'sm:col-span-2', delivery: '', status: '',
    attention: 'sm:col-span-2', orders: 'sm:col-span-2', products: 'sm:col-span-2',
    category: 'sm:col-span-2', lowstock: '', activity: '',
  }

  const widgets = [
    {
      key: 'kpi-rev',
      node: <Kpi tone="amber" icon={Wallet} label={`Revenue · ${days} days`} days={days} loading={!ready}
        value={k && formatPrice(k.revenue.value)} change={k?.revenue.change} ratio={rev?.ratio} prev={rev && formatPrice(rev.prev)} />,
    },
    {
      key: 'kpi-ord',
      node: <Kpi tone="blue" icon={ShoppingCart} label="Orders" days={days} loading={!ready}
        value={k?.orders.value.toLocaleString('en-IN')} change={k?.orders.change} ratio={ord?.ratio} prev={ord && num(ord.prev)} />,
    },
    {
      key: 'kpi-aov',
      node: <Kpi tone="teal" icon={Receipt} label="Average order" days={days} loading={!ready}
        value={k && formatPrice(k.aov.value)} change={k?.aov.change} ratio={aov?.ratio} prev={aov && formatPrice(aov.prev)} />,
    },
    {
      key: 'kpi-cus',
      node: <Kpi tone="rose" icon={Users} label="New customers" days={days} loading={!ready}
        value={k?.customers.value.toLocaleString('en-IN')} change={k?.customers.change} ratio={cus?.ratio} prev={cus && num(cus.prev)} />,
    },
    {
      key: 'chart',
      node: (
        <Panel
          title="Revenue statistics"
          sub={`Daily revenue · last ${days} days`}
          action={
            <div className="hidden items-center gap-4 text-xs text-ink-2 sm:flex">
              <span className="inline-flex items-center gap-1.5"><span className="size-2 rounded-full bg-primary" /> Above average</span>
              <span className="inline-flex items-center gap-1.5"><span className="size-2 rounded-full bg-[var(--bar)]" /> Below average</span>
            </div>
          }
          className="h-full"
        >
          <div className="flex h-full min-h-0 flex-col">
            <div className="min-h-0 flex-1 px-3 sm:px-5">
              {!ready ? (
                <Skeleton className="h-full min-h-[240px] rounded-2xl" />
              ) : (
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={series} margin={{ top: 8, right: 4, left: 0, bottom: 0 }} barCategoryGap="18%">
                    <CartesianGrid vertical={false} stroke="var(--color-line)" />
                    <XAxis dataKey="date" tickFormatter={shortDate} tick={{ fontSize: 11, fill: 'var(--color-ink-3)' }} axisLine={false} tickLine={false} minTickGap={24} />
                    <YAxis tickFormatter={compact} tick={{ fontSize: 11, fill: 'var(--color-ink-3)' }} axisLine={false} tickLine={false} width={44} />
                    <Tooltip content={<ChartTooltip />} cursor={{ fill: 'rgba(127,127,127,0.1)' }} />
                    <Bar dataKey="revenue" radius={[4, 4, 0, 0]} maxBarSize={22}>
                      {series.map((d) => (
                        <Cell key={d.date} fill={d.revenue >= avgRevenue && d.revenue > 0 ? 'var(--color-primary)' : 'var(--bar)'} />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              )}
            </div>
            <p className="px-5 pb-5 pt-3 text-[13px] text-ink-3 sm:px-6">
              {ready && k
                ? <>{days} days: <b className="text-ink">{formatPrice(k.revenue.value)}</b> revenue from <b className="text-ink">{k.orders.value.toLocaleString('en-IN')}</b> orders · {aboveAvg} of {series.length} days above average</>
                : ' '}
            </p>
          </div>
        </Panel>
      ),
    },
    {
      key: 'delivery',
      node: (
        <Panel title="Delivery rate" sub="Delivered of active orders" className="h-full">
          <div className="flex h-full flex-col items-center justify-center px-5 pb-5">
            {!ready ? (
              <Skeleton className="size-44 rounded-full sm:size-48" />
            ) : (
              <div className="relative">
                <Ring pct={deliveredPct} />
                <div className="absolute inset-0 grid place-content-center text-center">
                  <div className="text-4xl font-semibold tracking-tight tabular-nums">{Math.round(deliveredPct * 100)}%</div>
                  <div className="text-xs text-ink-3">delivered</div>
                </div>
              </div>
            )}
            <div className="mt-4 grid w-full grid-cols-3 text-center">
              {[
                ['Delivered', status.delivered || 0],
                ['Active', active],
                ['Pending', status.pending || 0],
              ].map(([l, v]) => (
                <div key={l}>
                  <div className="text-xs text-ink-3">{l}</div>
                  <div className="mt-0.5 text-lg font-semibold tabular-nums">{ready ? v : '–'}</div>
                </div>
              ))}
            </div>
            <div className="mt-4 w-full rounded-xl bg-subtle py-2.5 text-center text-[13px] text-ink-2">
              {ready ? (att.pendingOrders > 0 ? `${att.pendingOrders} waiting for confirmation` : 'Nothing waiting for confirmation') : ' '}
            </div>
          </div>
        </Panel>
      ),
    },
    {
      key: 'status',
      node: (
        <Panel title="Orders by status" sub={ready ? `${totalStatus.toLocaleString('en-IN')} orders in ${days} days` : undefined} action={<ViewAll to="/admin/orders" />} className="h-full">
          <div className="flex min-h-0 flex-1 flex-col px-5 pb-5 sm:px-6">
            {!ready ? (
              <div className="space-y-3"><Skeleton className="h-10" />{Array.from({ length: 4 }).map((_, i) => <Skeleton key={i} className="h-6" />)}</div>
            ) : totalStatus === 0 ? (
              <p className="py-10 text-center text-sm text-ink-3">No orders in this period.</p>
            ) : (
              <>
                <div className="flex h-10 gap-1.5">
                  {STATUS_ORDER.filter((st) => status[st] > 0).map((st) => (
                    <Link
                      key={st}
                      to={`/admin/orders?status=${st}`}
                      title={`${ORDER_STATUS[st].label}: ${status[st]}`}
                      className="min-w-2 rounded-xl transition-[filter] hover:brightness-110"
                      style={{ flexGrow: status[st], flexBasis: 0, background: STATUS_COLOR[st] }}
                    />
                  ))}
                </div>
                <ul className="mt-4 divide-y divide-line overflow-y-auto text-[13px]">
                  {STATUS_ORDER.map((st) => (
                    <li key={st}>
                      <Link to={`/admin/orders?status=${st}`} className="flex items-center gap-3 py-2.5 hover:text-ink">
                        <span className="size-2.5 shrink-0 rounded-full" style={{ background: STATUS_COLOR[st] }} />
                        <span className="flex-1 text-ink-2">{ORDER_STATUS[st].label}</span>
                        <span className="font-semibold tabular-nums">{status[st] || 0}</span>
                        <span className="w-10 text-right tabular-nums text-ink-3">{Math.round(((status[st] || 0) / totalStatus) * 100)}%</span>
                      </Link>
                    </li>
                  ))}
                </ul>
              </>
            )}
          </div>
        </Panel>
      ),
    },
    {
      key: 'attention',
      node: (
        <Panel title="Needs attention" sub="Things waiting for you right now" className="h-full">
          <div className="grid h-full content-start gap-3 overflow-y-auto px-5 pb-5 sm:grid-cols-3 sm:px-6">
            {attentionTiles.map((a) => {
              const hot = a.n > 0
              return (
                <Link
                  key={a.label}
                  to={a.to}
                  className={cn(
                    'group rounded-[20px] border p-4 transition-colors',
                    hot
                      ? 'border-[var(--admin-accent)] bg-[color-mix(in_oklab,var(--admin-accent)_8%,var(--color-surface))]'
                      : 'border-line bg-subtle/60 hover:border-line-strong'
                  )}
                >
                  <div className="flex items-center gap-2 text-[13px] text-ink-2">
                    <span className={cn('size-2 rounded-full', hot ? 'bg-[var(--admin-accent)]' : 'bg-ink-3')} />
                    {a.label}
                    <a.icon className="ml-auto size-4 text-ink-3" />
                  </div>
                  <div className="mt-2 text-4xl font-semibold leading-none tracking-tight tabular-nums">{ready ? a.n || 0 : '–'}</div>
                  <div className="mt-2 flex items-center justify-between text-xs text-ink-3">
                    {a.sub}
                    <ArrowRight className="size-3.5 transition-transform group-hover:translate-x-0.5" />
                  </div>
                </Link>
              )
            })}
          </div>
        </Panel>
      ),
    },
    {
      key: 'orders',
      node: (
        <Panel title="Recent orders" sub="Latest customers" action={<ViewAll to="/admin/orders" />} className="h-full">
          <ul className="h-full space-y-2.5 overflow-y-auto px-4 pb-4 sm:px-5 sm:pb-5">
            {!ready
              ? Array.from({ length: 5 }).map((_, i) => <Skeleton key={i} className="h-16 rounded-2xl" />)
              : recentOrders.length === 0
                ? <p className="py-10 text-center text-sm text-ink-3">No orders yet.</p>
                : recentOrders.map((o) => {
                    const addr = [o.shippingAddress?.address, o.shippingAddress?.city].filter(Boolean).join(', ')
                    return (
                      <li key={o._id} className="flex items-center gap-3 rounded-2xl border border-line bg-subtle/50 px-3 py-3">
                        <div className="min-w-0 flex-1">
                          <div className="truncate text-[13px] font-semibold">{o.shippingAddress?.name || 'Guest'}</div>
                          <div className="truncate text-xs text-ink-3">
                            {[o.shippingAddress?.phone, addr].filter(Boolean).join(' · ') || 'No address'}
                          </div>
                        </div>
                        <span className="shrink-0 text-[13px] font-semibold tabular-nums">{formatPrice(o.total)}</span>
                        <Link
                          to={`/admin/orders?open=${o._id}`}
                          aria-label={`View order ${o.orderId}`}
                          className="grid size-8 shrink-0 place-items-center rounded-full border border-line bg-surface text-ink-2 transition-colors hover:border-line-strong hover:text-ink"
                        >
                          <Eye className="size-4" />
                        </Link>
                      </li>
                    )
                  })}
          </ul>
        </Panel>
      ),
    },
    {
      key: 'products',
      node: (
        <Panel title="Top products" sub="by revenue" action={<ViewAll to="/admin/products" />} className="h-full">
          <div className="grid h-full auto-rows-min grid-cols-2 content-start gap-3 overflow-y-auto px-4 pb-4 sm:grid-cols-3 sm:px-5 sm:pb-5">
            {!ready
              ? Array.from({ length: 6 }).map((_, i) => <Skeleton key={i} className="h-36 rounded-[20px]" />)
              : topProducts.length === 0
                ? <p className="col-span-full py-10 text-center text-sm text-ink-3">No sales in this period.</p>
                : topProducts.map((p, i) => (
                    <Link
                      key={p._id || i}
                      to={p._id ? `/admin/products/${p._id}/edit` : '/admin/products'}
                      className={cn('tone-' + (i < 2 ? 'amber' : 'slate'), 'flex min-w-0 flex-col rounded-[20px] border border-[var(--tone-bd)] bg-[var(--tone-bg)] p-3 transition-[filter] hover:brightness-110')}
                    >
                      <div className="flex items-center justify-between">
                        <span className="rounded-full bg-[var(--tone-icbg)] px-2 py-0.5 text-[11px] font-semibold text-[var(--tone-icfg)]">#{i + 1}</span>
                        <img src={imgUrl(p.image, 80)} alt="" className="size-8 rounded-full bg-subtle object-cover" />
                      </div>
                      <div className="mt-2 line-clamp-2 min-h-[2.4em] text-[12px] font-semibold leading-snug">{p.name}</div>
                      <div className="mt-auto pt-3 text-lg font-bold tracking-tight tabular-nums">{formatPrice(p.revenue)}</div>
                      <div className="text-[11px] text-ink-2 tabular-nums">{p.qty} sold</div>
                      <Ticks value={p.qty / maxQty} count={20} className="mt-2 h-3.5" />
                    </Link>
                  ))}
          </div>
        </Panel>
      ),
    },
    {
      key: 'category',
      node: (
        <Panel title="Sales by category" sub={`Revenue share · last ${days} days`} className="h-full">
          <ul className="h-full space-y-2.5 overflow-y-auto px-4 pb-4 sm:px-5 sm:pb-5">
            {!ready ? (
              Array.from({ length: 4 }).map((_, i) => <Skeleton key={i} className="h-20 rounded-2xl" />)
            ) : categories.length === 0 ? (
              <p className="py-10 text-center text-sm text-ink-3">No sales in this period.</p>
            ) : (
              categories.map((c, i) => (
                <li
                  key={c.name}
                  className={cn(
                    'tone-slate rounded-2xl border px-4 py-3',
                    i === 0 ? 'border-[var(--admin-accent)] bg-[color-mix(in_oklab,var(--admin-accent)_8%,var(--color-surface))]' : 'border-line bg-subtle/50'
                  )}
                >
                  <div className="flex items-center gap-3">
                    {c.image && <img src={imgUrl(c.image, 80)} alt="" className="size-10 shrink-0 rounded-xl bg-subtle object-cover" />}
                    <span className={cn('grid size-8 shrink-0 place-items-center rounded-full text-xs font-bold', i === 0 ? 'bg-[var(--admin-accent)] text-[#0B1020]' : 'bg-subtle text-ink-2')}>
                      {i === 0 ? <Crown className="size-4" /> : i + 1}
                    </span>
                    <div className="min-w-0 flex-1">
                      <div className="truncate text-[14px] font-semibold">{c.name}</div>
                      <div className="text-xs text-ink-3 tabular-nums">{Math.round((c.revenue / catTotal) * 100)}% of sales</div>
                    </div>
                    <div className="text-[15px] font-bold tabular-nums">{formatPrice(c.revenue)}</div>
                  </div>
                  <Ticks value={c.revenue / maxCat} count={44} className="mt-3 h-3.5" />
                </li>
              ))
            )}
          </ul>
        </Panel>
      ),
    },
    {
      key: 'lowstock',
      node: (
        <Panel title="Low stock" sub="Restock these soon" action={<ViewAll to="/admin/products?stock=low" />} className="h-full">
          <div className="flex h-full flex-col px-4 pb-4 sm:px-5 sm:pb-5">
            <ul className="flex-1 space-y-2 overflow-y-auto">
              {!ready ? (
                Array.from({ length: 4 }).map((_, i) => <Skeleton key={i} className="h-14 rounded-2xl" />)
              ) : !(data.lowStock || []).length ? (
                <p className="py-10 text-center text-sm text-ink-3">All products are well stocked.</p>
              ) : (
                data.lowStock.map((p) => (
                  <li key={p._id}>
                    <Link to={`/admin/products/${p._id}/edit`} className="flex items-center gap-3 rounded-2xl bg-subtle/60 px-3 py-2.5 transition-colors hover:bg-subtle">
                      <img src={imgUrl(p.images?.[0], 80)} alt="" className="size-10 rounded-xl bg-subtle object-cover" />
                      <span className="min-w-0 flex-1 truncate text-[13px] font-medium">{p.name}</span>
                      <span className={cn('rounded-full px-2.5 py-1 text-[11px] font-semibold tabular-nums', p.stock <= 0 ? 'bg-danger-soft text-danger' : 'bg-warning-soft text-warning')}>
                        {p.stock <= 0 ? 'Out of stock' : `${p.stock} left`}
                      </span>
                    </Link>
                  </li>
                ))
              )}
            </ul>
            <Link
              to="/admin/products?stock=low"
              className="mt-4 inline-flex h-10 items-center justify-center gap-2 rounded-full bg-[var(--admin-accent)] px-5 text-sm font-semibold text-[#0B1020] transition-[filter] hover:brightness-105"
            >
              Manage stock <ArrowRight className="size-4" />
            </Link>
          </div>
        </Panel>
      ),
    },
    {
      key: 'activity',
      node: (
        <Panel title="Recent activity" sub="Latest orders from your store" action={<ViewAll to="/admin/orders" />} className="h-full">
          <ul className="h-full space-y-2.5 overflow-y-auto px-4 pb-4 sm:px-5 sm:pb-5">
            {!ready ? (
              Array.from({ length: 5 }).map((_, i) => <Skeleton key={i} className="h-16 rounded-2xl" />)
            ) : !(data.recentOrders || []).length ? (
              <p className="py-10 text-center text-sm text-ink-3">No orders yet.</p>
            ) : (
              data.recentOrders.map((o) => {
                const Icon = STATUS_ICON[o.status] || Package
                return (
                  <li key={o._id}>
                    <Link
                      to={`/admin/orders?open=${o._id}`}
                      className="flex items-center gap-3 rounded-2xl border border-line bg-subtle/50 px-3 py-3 transition-colors hover:border-line-strong sm:gap-4 sm:px-4"
                    >
                      <span className={cn('tone-' + (STATUS_TONE[o.status] || 'slate'), 'grid size-10 shrink-0 place-items-center rounded-full bg-[var(--tone-icbg)] text-[var(--tone-icfg)]')}>
                        <Icon className="size-[18px]" />
                      </span>
                      <div className="min-w-0 flex-1">
                        <div className="truncate text-[14px] font-semibold">
                          {o.shippingAddress?.name || 'Guest'} <span className="font-mono text-xs font-normal text-ink-3">· {o.orderId}</span>
                        </div>
                        <div className="truncate text-xs text-ink-3">{ORDER_STATUS[o.status]?.label || o.status} · {formatPrice(o.total)}</div>
                      </div>
                      <span className="shrink-0 text-xs text-ink-3">{timeAgo(o.createdAt)}</span>
                    </Link>
                  </li>
                )
              })
            )}
          </ul>
        </Panel>
      ),
    },
  ]

  return (
    <div className="space-y-4 sm:space-y-5">
      <div className="flex flex-col gap-4 pb-1 pt-2 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-sm text-ink-3">{greet}, {user?.name?.split(' ')[0]}</p>
          <h1 className="mt-1 text-[34px] font-semibold leading-[1.05] tracking-tight sm:text-[44px]">
            Store<br className="hidden sm:block" /> Overview
          </h1>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex rounded-full border border-line bg-surface p-1" role="group" aria-label="Period">
            {[7, 30, 90].map((d) => (
              <button
                key={d}
                onClick={() => setDays(d)}
                aria-pressed={days === d}
                className={cn('h-9 rounded-full px-4 text-[13px] font-medium transition-colors', days === d ? 'bg-ink text-white' : 'text-ink-2 hover:text-ink')}
              >
                {d} days
              </button>
            ))}
          </div>
          <Link
            to="/admin/products/new"
            className="inline-flex h-11 items-center gap-2 rounded-full bg-[var(--admin-accent)] px-5 text-sm font-semibold text-[#0B1020] shadow-[0_10px_28px_-12px_var(--admin-accent)] transition-[filter] hover:brightness-105"
          >
            <Plus className="size-4" /> Add product
          </Link>
          {dirty && isLg && (
            <>
              <button
                onClick={resetLayout}
                className="inline-flex h-11 items-center rounded-full border border-line bg-surface px-5 text-sm font-medium text-ink-2 transition-colors hover:border-line-strong hover:text-ink"
              >
                Reset
              </button>
              <button
                onClick={saveLayout}
                className="inline-flex h-11 items-center gap-2 rounded-full bg-ink px-5 text-sm font-semibold text-white transition-[filter] hover:brightness-110"
              >
                Save layout
              </button>
            </>
          )}
        </div>
      </div>

      {error ? (
        <Panel title="Overview"><ErrorState message="Could not load the overview." onRetry={load} /></Panel>
      ) : isLg ? (
        <div ref={gridRef}>
          {gridMounted && (
            <ResponsiveGridLayout
              width={gridWidth}
              layouts={layouts}
              breakpoints={BP}
              cols={COLS}
              rowHeight={88}
              margin={[16, 16]}
              containerPadding={[0, 0]}
              dragConfig={{ enabled: bp === 'lg', cancel: 'a,button,input,select,textarea,label', bounded: true }}
              resizeConfig={{ enabled: bp === 'lg', handles: ['se', 's', 'e'] }}
              compactor={verticalCompactor}
              onBreakpointChange={setBp}
              onLayoutChange={(_l, all) => {
                setLayouts(all)
                setDirty(snapLg(all) !== baseline)
              }}
            >
              {widgets.map((w) => (
                <div key={w.key} className="h-full min-w-0">{w.node}</div>
              ))}
            </ResponsiveGridLayout>
          )}
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 sm:gap-5">
          {widgets.map((w) => (
            <div key={w.key} className={MOB_SPAN[w.key]}>{w.node}</div>
          ))}
        </div>
      )}
    </div>
  )
}
