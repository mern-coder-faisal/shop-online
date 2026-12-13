import { useCallback, useEffect, useRef, useState } from 'react'
import { Link, NavLink, Navigate, Outlet, useLocation, useNavigate } from 'react-router-dom'
import {
  LayoutDashboard, ShoppingCart, Package, FolderTree, Users, Image as ImageIcon, PhoneCall, Settings,
  Menu, ExternalLink, LogOut, Search, Loader2, User as UserIcon, CornerDownLeft,
} from 'lucide-react'
import api, { imgUrl } from '../../api'
import { useStore } from '../../context/StoreContext'
import { Sheet, SheetContent, Dialog, DialogContent, DialogTitle } from '../../components/ui/dialog'
import {
  DropdownMenu, DropdownMenuTrigger, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel, DropdownMenuSeparator,
} from '../../components/ui/dropdown-menu'
import { formatPrice } from '../../components/ui/misc'
import { StatusBadge } from '../../components/admin/kit'
import { cn } from '../../lib/utils'

const NAV = [
  { to: '/admin', label: 'Overview', icon: LayoutDashboard, end: true },
  { to: '/admin/orders', label: 'Orders', icon: ShoppingCart, count: 'pendingOrders' },
  { to: '/admin/products', label: 'Products', icon: Package },
  { to: '/admin/categories', label: 'Categories', icon: FolderTree },
  { to: '/admin/users', label: 'Customers', icon: Users },
  { to: '/admin/banners', label: 'Banners', icon: ImageIcon },
  { to: '/admin/leads', label: 'Leads', icon: PhoneCall, count: 'newLeads' },
  { to: '/admin/settings', label: 'Site settings', icon: Settings },
]

const TITLES = [
  [/^\/admin\/?$/, 'Overview'],
  [/^\/admin\/orders/, 'Orders'],
  [/^\/admin\/products\/new/, 'New product'],
  [/^\/admin\/products\/.+\/edit/, 'Edit product'],
  [/^\/admin\/products/, 'Products'],
  [/^\/admin\/categories/, 'Categories'],
  [/^\/admin\/users/, 'Customers'],
  [/^\/admin\/banners/, 'Banners'],
  [/^\/admin\/leads/, 'Leads'],
  [/^\/admin\/settings/, 'Site settings'],
]

function Sidebar({ counts, onNavigate }) {
  const { site } = useStore()
  return (
    <div className="flex h-full flex-col">
      <div className="flex h-14 shrink-0 items-center gap-2 px-4">
        <Link to="/admin" onClick={onNavigate} className="flex items-center">
          <img src={site.logoUrl ? imgUrl(site.logoUrl, 240) : '/logo.webp'} alt={site.siteName} className="h-7 w-auto" />
        </Link>
        <span className="rounded-md bg-subtle px-1.5 py-0.5 text-[11px] font-medium text-ink-3">Admin</span>
      </div>
      <nav className="flex-1 space-y-0.5 overflow-y-auto px-3 py-2" aria-label="Admin">
        {NAV.map((n) => (
          <NavLink
            key={n.to}
            to={n.to}
            end={n.end}
            onClick={onNavigate}
            className={({ isActive }) =>
              cn(
                'flex h-9 items-center gap-2.5 rounded-lg px-2.5 text-sm transition-colors',
                isActive ? 'bg-subtle font-medium text-ink' : 'text-ink-2 hover:bg-subtle/70 hover:text-ink'
              )
            }
          >
            <n.icon className="size-4 shrink-0" strokeWidth={1.75} />
            <span className="flex-1">{n.label}</span>
            {n.count && counts[n.count] > 0 && (
              <span className="grid h-5 min-w-5 place-items-center rounded-md bg-primary-soft px-1 text-[11px] font-semibold text-primary-dark tabular-nums">
                {counts[n.count]}
              </span>
            )}
          </NavLink>
        ))}
      </nav>
      <div className="border-t border-line p-3">
        <a href="/" target="_blank" rel="noreferrer" className="flex h-9 items-center gap-2.5 rounded-lg px-2.5 text-sm text-ink-2 hover:bg-subtle hover:text-ink">
          <ExternalLink className="size-4" strokeWidth={1.75} /> View store
        </a>
      </div>
    </div>
  )
}

function QuickSearch({ open, onOpenChange }) {
  const navigate = useNavigate()
  const [q, setQ] = useState('')
  const [loading, setLoading] = useState(false)
  const [res, setRes] = useState({ orders: [], products: [] })
  const [active, setActive] = useState(0)

  useEffect(() => {
    if (!open) { setQ(''); setRes({ orders: [], products: [] }) }
  }, [open])

  useEffect(() => {
    const term = q.trim()
    if (term.length < 2) { setRes({ orders: [], products: [] }); return }
    setLoading(true)
    const ctrl = new AbortController()
    const t = setTimeout(() => {
      Promise.all([
        api.get('/orders', { params: { q: term, limit: 5 }, signal: ctrl.signal }).then((r) => r.data).catch(() => []),
        api.get('/admin/products', { params: { search: term, limit: 5 }, signal: ctrl.signal }).then((r) => r.data.products).catch(() => []),
      ]).then(([orders, products]) => { setRes({ orders, products }); setActive(0) }).finally(() => setLoading(false))
    }, 200)
    return () => { clearTimeout(t); ctrl.abort() }
  }, [q])

  const items = [
    ...res.orders.map((o) => ({ key: 'o' + o._id, to: `/admin/orders?open=${o._id}`, o })),
    ...res.products.map((p) => ({ key: 'p' + p._id, to: `/admin/products/${p._id}/edit`, p })),
  ]
  const go = (to) => { onOpenChange(false); navigate(to) }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent hideClose className="top-4 bottom-auto rounded-2xl p-0 sm:top-[12vh] sm:max-w-xl sm:translate-y-0 inset-x-3 sm:inset-x-auto">
        <DialogTitle className="sr-only">Search</DialogTitle>
        <div className="flex items-center gap-2.5 border-b border-line px-4">
          {loading ? <Loader2 className="size-4 animate-spin text-ink-3" /> : <Search className="size-4 text-ink-3" />}
          <input
            autoFocus
            value={q}
            onChange={(e) => setQ(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'ArrowDown') { e.preventDefault(); setActive((a) => Math.min(items.length - 1, a + 1)) }
              if (e.key === 'ArrowUp') { e.preventDefault(); setActive((a) => Math.max(0, a - 1)) }
              if (e.key === 'Enter' && items[active]) go(items[active].to)
            }}
            placeholder="Search orders by ID, name or phone, or products"
            className="h-12 flex-1 bg-transparent text-[15px] outline-none placeholder:text-ink-3"
          />
          <kbd className="hidden rounded-md border border-line px-1.5 text-[11px] text-ink-3 sm:block">Esc</kbd>
        </div>
        <div className="max-h-[60vh] overflow-y-auto p-2">
          {q.trim().length < 2 ? (
            <p className="px-3 py-6 text-center text-sm text-ink-3">Type at least 2 characters.</p>
          ) : !loading && !items.length ? (
            <p className="px-3 py-6 text-center text-sm text-ink-3">Nothing found for “{q.trim()}”.</p>
          ) : (
            <>
              {res.orders.length > 0 && <div className="px-3 pb-1 pt-2 text-xs font-medium text-ink-3">Orders</div>}
              {items.map((it, i) => (
                <div key={it.key}>
                {i === res.orders.length && res.products.length > 0 && (
                  <div className="px-3 pb-1 pt-2 text-xs font-medium text-ink-3">Products</div>
                )}
                <button
                  onMouseEnter={() => setActive(i)}
                  onClick={() => go(it.to)}
                  className={cn('flex w-full items-center gap-3 rounded-lg px-3 py-2 text-left text-sm', i === active && 'bg-subtle')}
                >
                  {it.o ? (
                    <>
                      <span className="font-mono text-xs text-ink-2">{it.o.orderId}</span>
                      <span className="flex-1 truncate">{it.o.shippingAddress?.name} · {it.o.shippingAddress?.phone}</span>
                      <StatusBadge status={it.o.status} />
                      <span className="tabular-nums">{formatPrice(it.o.total)}</span>
                    </>
                  ) : (
                    <>
                      <img src={imgUrl(it.p.images?.[0], 64)} alt="" className="size-8 rounded-md bg-subtle object-cover" />
                      <span className="flex-1 truncate">{it.p.name}</span>
                      <span className="text-xs text-ink-3 tabular-nums">{it.p.stock} in stock</span>
                    </>
                  )}
                  {i === active && <CornerDownLeft className="size-3.5 text-ink-3" />}
                </button>
                </div>
              ))}
            </>
          )}
        </div>
      </DialogContent>
    </Dialog>
  )
}

export default function Admin() {
  const { user, authReady, logout } = useStore()
  const { pathname } = useLocation()
  const [mobileOpen, setMobileOpen] = useState(false)
  const [searchOpen, setSearchOpen] = useState(false)
  const [counts, setCounts] = useState({})
  const mainRef = useRef(null)

  const refreshCounts = useCallback(() => {
    api.get('/admin/overview', { params: { days: 7 } }).then((r) => setCounts(r.data.attention || {})).catch(() => {})
  }, [])

  useEffect(() => {
    if (user?.role === 'admin') refreshCounts()
  }, [user, refreshCounts])

  useEffect(() => {
    const h = (e) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); setSearchOpen(true) }
    }
    window.addEventListener('keydown', h)
    return () => window.removeEventListener('keydown', h)
  }, [])

  useEffect(() => {
    mainRef.current?.scrollTo?.(0, 0)
    window.scrollTo(0, 0)
  }, [pathname])

  useEffect(() => {
    const prev = document.title
    const t = TITLES.find(([rx]) => rx.test(pathname))?.[1] || 'Admin'
    document.title = `${t} · Admin`
    return () => { document.title = prev }
  }, [pathname])

  if (!authReady) {
    return <div className="grid min-h-dvh place-items-center bg-canvas"><Loader2 className="size-5 animate-spin text-ink-3" /></div>
  }
  if (!user) return <Navigate to={`/login?next=${encodeURIComponent(pathname)}`} replace />
  if (user.role !== 'admin') return <Navigate to="/" replace />

  const title = TITLES.find(([rx]) => rx.test(pathname))?.[1] || 'Admin'

  return (
    <div className="min-h-dvh bg-canvas text-[14px]">
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-[248px] border-r border-line bg-surface lg:block">
        <Sidebar counts={counts} />
      </aside>

      <Sheet open={mobileOpen} onOpenChange={setMobileOpen}>
        <SheetContent side="left" className="max-w-[280px]">
          <DialogTitle className="sr-only">Admin menu</DialogTitle>
          <Sidebar counts={counts} onNavigate={() => setMobileOpen(false)} />
        </SheetContent>
      </Sheet>

      <div className="overflow-x-clip lg:pl-[248px]">
        <header className="sticky top-0 z-20 flex h-14 items-center gap-2 border-b border-line bg-surface/90 px-3 backdrop-blur sm:px-6">
          <button onClick={() => setMobileOpen(true)} className="grid size-9 place-items-center rounded-lg text-ink-2 hover:bg-subtle lg:hidden" aria-label="Open menu">
            <Menu className="size-5" />
          </button>
          <h1 className="truncate text-[15px] font-semibold">{title}</h1>

          <button
            onClick={() => setSearchOpen(true)}
            className="ml-auto flex h-9 items-center gap-2 rounded-lg border border-line bg-surface px-2.5 text-sm text-ink-3 hover:border-line-strong hover:text-ink sm:w-72"
            aria-label="Search orders and products"
          >
            <Search className="size-4" />
            <span className="hidden flex-1 text-left sm:block">Search…</span>
            <kbd className="hidden rounded border border-line px-1 text-[11px] sm:block">Ctrl K</kbd>
          </button>

          <DropdownMenu>
            <DropdownMenuTrigger className="grid size-9 place-items-center rounded-full" aria-label="Account menu">
              <span className="grid size-8 place-items-center rounded-full bg-ink text-xs font-semibold text-white">
                {(user.name || 'A').trim()[0]?.toUpperCase()}
              </span>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-56">
              <DropdownMenuLabel>
                <div className="truncate text-sm font-medium text-ink">{user.name}</div>
                <div className="truncate text-xs font-normal">{user.email}</div>
              </DropdownMenuLabel>
              <DropdownMenuSeparator />
              <DropdownMenuItem asChild><Link to="/account"><UserIcon /> My account</Link></DropdownMenuItem>
              <DropdownMenuItem asChild><a href="/" target="_blank" rel="noreferrer"><ExternalLink /> View store</a></DropdownMenuItem>
              <DropdownMenuSeparator />
              <DropdownMenuItem onSelect={logout}><LogOut /> Log out</DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </header>

        <main ref={mainRef} className="mx-auto w-full max-w-[1400px] px-3 py-5 sm:px-6 sm:py-6">
          <Outlet context={{ refreshCounts, counts }} />
        </main>
      </div>

      <QuickSearch open={searchOpen} onOpenChange={setSearchOpen} />
    </div>
  )
}
