import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react'
import { Link, NavLink, Navigate, Outlet, useLocation, useNavigate } from 'react-router-dom'
import {
  ShoppingCart, PhoneCall, Settings, ExternalLink, LogOut, Search, Loader2, User as UserIcon,
  CornerDownLeft, Bell, Sun, Moon, Plus, PackageX, LayoutDashboard, Package, FolderTree, Layers, Users, Image,
  PanelLeftClose, PanelLeftOpen, MessageCircle, MousePointerClick,
} from 'lucide-react'
import api, { imgUrl } from '../../api'
import { useStore } from '../../context/StoreContext'
import { Dialog, DialogContent, DialogTitle } from '../../components/ui/dialog'
import {
  DropdownMenu, DropdownMenuTrigger, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel, DropdownMenuSeparator,
} from '../../components/ui/dropdown-menu'
import { formatPrice } from '../../components/ui/misc'
import { StatusBadge } from '../../components/admin/kit'
import { cn } from '../../lib/utils'

const NAV = [
  { to: '/admin', label: 'Overview', end: true, icon: LayoutDashboard },
  { to: '/admin/orders', label: 'Orders', count: 'pendingOrders', icon: ShoppingCart },
  { to: '/admin/products', label: 'Products', icon: Package },
  { to: '/admin/categories', label: 'Categories', icon: FolderTree },
  { to: '/admin/attributes', label: 'Attributes', icon: Layers },
  { to: '/admin/users', label: 'Customers', icon: Users },
  { to: '/admin/banners', label: 'Banners', icon: Image },
  { to: '/admin/leads', label: 'Leads', count: 'newLeads', icon: PhoneCall },
  { to: '/admin/message-web', label: 'Message Web', count: 'chatUnread', icon: MessageCircle },
  { to: '/admin/landing-pages', label: 'Landing Pages', icon: MousePointerClick },
  { to: '/admin/settings', label: 'Settings', icon: Settings },
]

const TITLES = [
  [/^\/admin\/?$/, 'Overview'],
  [/^\/admin\/orders/, 'Orders'],
  [/^\/admin\/products\/new/, 'New product'],
  [/^\/admin\/products\/.+\/edit/, 'Edit product'],
  [/^\/admin\/products/, 'Products'],
  [/^\/admin\/categories/, 'Categories'],
  [/^\/admin\/attributes/, 'Attributes'],
  [/^\/admin\/users/, 'Customers'],
  [/^\/admin\/banners/, 'Banners'],
  [/^\/admin\/leads/, 'Leads'],
  [/^\/admin\/message-web/, 'Message Web'],
  [/^\/admin\/landing-pages/, 'Landing Pages'],
  [/^\/admin\/settings/, 'Site settings'],
]

/** dark / light, saved in localStorage, applied on <html data-admin-theme> only while the admin is mounted */
function useAdminTheme() {
  const [theme, setTheme] = useState(() => {
    try { return localStorage.getItem('admin-theme') === 'light' ? 'light' : 'dark' } catch { return 'dark' }
  })
  useLayoutEffect(() => {
    document.documentElement.dataset.adminTheme = theme
    try { localStorage.setItem('admin-theme', theme) } catch { /* ignore */ }
  }, [theme])
  useLayoutEffect(() => () => { delete document.documentElement.dataset.adminTheme }, [])
  return [theme, () => setTheme((t) => (t === 'dark' ? 'light' : 'dark'))]
}

function ThemeToggle({ theme, onToggle, className }) {
  const dark = theme === 'dark'
  const label = dark ? 'Switch to light mode' : 'Switch to dark mode'
  return (
    <button onClick={onToggle} aria-label={label} title={label} className={className}>
      {dark ? <Sun className="size-[18px]" /> : <Moon className="size-[18px]" />}
    </button>
  )
}

function Brand() {
  const { site } = useStore()
  return (
    <Link to="/admin" className="flex shrink-0 items-center gap-2.5">
      <span className="rounded-xl bg-white px-2.5 py-1.5">
        <img src={site.logoUrl ? imgUrl(site.logoUrl, 240) : '/logo.webp'} alt={site.siteName} className="h-6 w-auto" />
      </span>
      <span className="hidden rounded-full border border-line px-2.5 py-0.5 text-[11px] font-semibold text-ink-2 sm:inline">Admin</span>
    </Link>
  )
}

function PillNav({ counts, className }) {
  return (
    <nav aria-label="Admin" className={className}>
      {NAV.map((n) => (
        <NavLink
          key={n.to}
          to={n.to}
          end={n.end}
          className={({ isActive }) =>
            cn(
              'inline-flex h-9 shrink-0 items-center gap-2 whitespace-nowrap rounded-full px-4 text-[13px] font-medium transition-colors',
              isActive ? 'bg-ink text-white' : 'text-ink-2 hover:text-ink'
            )
          }
        >
          {n.icon && <n.icon className="size-3.5" />}
          {n.label}
          {n.count && counts[n.count] > 0 && (
            <span className="grid h-[18px] min-w-[18px] place-items-center rounded-full bg-[var(--admin-accent)] px-1 text-[10px] font-bold tabular-nums text-[#0B1020]">
              {counts[n.count]}
            </span>
          )}
        </NavLink>
      ))}
    </nav>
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
      <DialogContent hideClose className="top-4 bottom-auto rounded-2xl p-0 max-sm:inset-x-3 sm:top-[12vh] sm:max-w-xl sm:translate-y-0">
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

const railBtn = 'relative grid size-11 shrink-0 place-items-center rounded-full border border-line bg-surface text-ink-2 transition-all hover:border-line-strong hover:text-ink hover:shadow-sm'

export default function Admin() {
  const { user, authReady, logout } = useStore()
  const { pathname } = useLocation()
  const [searchOpen, setSearchOpen] = useState(false)
  const [counts, setCounts] = useState({})
  const [theme, toggleTheme] = useAdminTheme()
  const [collapsed, setCollapsed] = useState(() => {
    try { return localStorage.getItem('admin-sidebar') === '1' } catch { return false }
  })
  const toggleCollapsed = () => setCollapsed((c) => {
    try { localStorage.setItem('admin-sidebar', c ? '0' : '1') } catch { /* ignore */ }
    return !c
  })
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
    return <div className="admin-bg grid min-h-dvh place-items-center"><Loader2 className="size-5 animate-spin text-ink-3" /></div>
  }
  if (!user) return <Navigate to={`/login?next=${encodeURIComponent(pathname)}`} replace />
  if (user.role !== 'admin') return <Navigate to="/" replace />

  const attention = (counts.pendingOrders || 0) + (counts.newLeads || 0) + (counts.lowStock || 0)
  const iconBtn = 'grid size-10 shrink-0 place-items-center rounded-full border border-line bg-surface text-ink-2 transition-colors hover:border-line-strong hover:text-ink'

  return (
    <div className="admin-bg min-h-dvh text-[14px]">
      {/* Desktop sidebar navigation (collapsible) */}
      <aside className={cn('fixed inset-y-0 left-0 z-40 hidden flex-col border-r border-line bg-surface/70 px-4 py-5 backdrop-blur-2xl backdrop-saturate-150 transition-[width] duration-200 lg:flex', collapsed ? 'w-[76px] px-2' : 'w-60')} aria-label="Admin menu">
        <div className="flex items-center justify-between gap-1">
          {!collapsed && <Brand />}
          <button
            onClick={toggleCollapsed}
            aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            title={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            className="grid size-9 shrink-0 place-items-center rounded-lg text-ink-2 transition-colors hover:bg-subtle hover:text-ink"
          >
            {collapsed ? <PanelLeftOpen className="size-[18px]" /> : <PanelLeftClose className="size-[18px]" />}
          </button>
        </div>
        <nav className="no-scrollbar mt-5 flex flex-1 flex-col gap-1 overflow-y-auto" aria-label="Admin">
          {NAV.map((n) => (
            <NavLink
              key={n.to}
              to={n.to}
              end={n.end}
              title={n.label}
              className={({ isActive }) =>
                cn(
                  'flex h-10 items-center rounded-xl text-[13px] font-medium transition-colors',
                  collapsed ? 'justify-center px-0' : 'gap-3 px-3',
                  isActive ? 'bg-ink text-white' : 'text-ink-2 hover:bg-subtle hover:text-ink'
                )
              }
            >
              <n.icon className="size-[18px] shrink-0" />
              {!collapsed && <span className="flex-1 truncate">{n.label}</span>}
              {!collapsed && n.count && counts[n.count] > 0 && (
                <span className="grid h-[18px] min-w-[18px] place-items-center rounded-full bg-[var(--admin-accent)] px-1 text-[10px] font-bold tabular-nums text-[#0B1020]">
                  {counts[n.count]}
                </span>
              )}
            </NavLink>
          ))}
        </nav>
        <div className={cn('mt-4 flex border-t border-line pt-4', collapsed ? 'flex-col items-center gap-1.5' : 'items-center gap-1.5')}>
          <ThemeToggle theme={theme} onToggle={toggleTheme} className="grid size-9 shrink-0 place-items-center rounded-lg text-ink-2 transition-colors hover:bg-subtle hover:text-ink" />
          <a href="/" target="_blank" rel="noreferrer" title="View store" className={cn('flex h-9 items-center justify-center rounded-lg text-ink-2 transition-colors hover:bg-subtle hover:text-ink', collapsed ? 'w-9' : 'flex-1 gap-2 text-[13px] font-medium')}>
            <ExternalLink className="size-4" /> {!collapsed && 'View store'}
          </a>
        </div>
      </aside>

      <div className={cn('transition-[padding] duration-200', collapsed ? 'lg:pl-[76px]' : 'lg:pl-60')}>
      <header className="grid w-full grid-cols-[auto_1fr_auto] items-center gap-3 border-b border-line/60 px-3 pb-3 pt-4 sm:px-6 lg:pt-5">
        <div className="lg:hidden"><Brand /></div>

        {/* Quick actions — desktop header center */}
        <div className="col-start-2 hidden items-center justify-center lg:flex">
          <div className="flex items-center justify-center gap-1 rounded-full border border-line bg-surface/80 px-3 py-1.5 shadow-card backdrop-blur">
            <Link to="/admin/products/new" className={railBtn} aria-label="Add product" title="Add product"><Plus className="size-[18px]" /></Link>
            <Link to="/admin/orders?status=pending" className={railBtn} aria-label="Pending orders" title="Pending orders">
              <ShoppingCart className="size-[18px]" />
              {counts.pendingOrders > 0 && <span className="absolute right-1.5 top-1.5 size-2 rounded-full bg-primary ring-2 ring-surface" />}
            </Link>
            <Link to="/admin/leads" className={railBtn} aria-label="Leads" title="Leads">
              <PhoneCall className="size-[18px]" />
              {counts.newLeads > 0 && <span className="absolute right-1.5 top-1.5 size-2 rounded-full bg-primary ring-2 ring-surface" />}
            </Link>
            <a href="/" target="_blank" rel="noreferrer" className={railBtn} aria-label="View store" title="View store"><ExternalLink className="size-[18px]" /></a>
            <Link to="/admin/settings" className={railBtn} aria-label="Site settings" title="Site settings"><Settings className="size-[18px]" /></Link>
            <span className="mx-1 h-5 w-px bg-line" />
            <ThemeToggle theme={theme} onToggle={toggleTheme} className={railBtn} />
          </div>
        </div>

        <div className="col-start-3 ml-auto flex items-center gap-2">
          <button
            onClick={() => setSearchOpen(true)}
            className="flex h-10 items-center gap-2 rounded-full border border-line bg-surface px-3 text-sm text-ink-3 transition-colors hover:border-line-strong hover:text-ink md:w-52"
            aria-label="Search orders and products"
          >
            <Search className="size-4 shrink-0" />
            <span className="hidden flex-1 text-left md:block">Search…</span>
            <kbd className="hidden rounded-md border border-line px-1.5 text-[11px] md:block">Ctrl K</kbd>
          </button>

          <ThemeToggle theme={theme} onToggle={toggleTheme} className={cn(iconBtn, 'lg:hidden')} />

          <DropdownMenu>
            <DropdownMenuTrigger className={cn(iconBtn, 'relative')} aria-label="Notifications">
              <Bell className="size-[18px]" />
              {attention > 0 && <span className="absolute right-2.5 top-2.5 size-2 rounded-full bg-primary ring-2 ring-surface" />}
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-72">
              <DropdownMenuLabel>Needs attention</DropdownMenuLabel>
              <DropdownMenuSeparator />
              {attention === 0 ? (
                <div className="px-3 py-5 text-center text-sm text-ink-3">You are all caught up.</div>
              ) : (
                <>
                  {counts.pendingOrders > 0 && (
                    <DropdownMenuItem asChild><Link to="/admin/orders?status=pending"><ShoppingCart /> {counts.pendingOrders} order{counts.pendingOrders === 1 ? '' : 's'} to confirm</Link></DropdownMenuItem>
                  )}
                  {counts.newLeads > 0 && (
                    <DropdownMenuItem asChild><Link to="/admin/leads"><PhoneCall /> {counts.newLeads} new lead{counts.newLeads === 1 ? '' : 's'}</Link></DropdownMenuItem>
                  )}
                  {counts.lowStock > 0 && (
                    <DropdownMenuItem asChild><Link to="/admin/products?stock=low"><PackageX /> {counts.lowStock} low on stock</Link></DropdownMenuItem>
                  )}
                  {counts.chatUnread > 0 && (
                    <DropdownMenuItem asChild><Link to="/admin/message-web"><MessageCircle /> {counts.chatUnread} unread chat message{counts.chatUnread === 1 ? '' : 's'}</Link></DropdownMenuItem>
                  )}
                </>
              )}
            </DropdownMenuContent>
          </DropdownMenu>

          <DropdownMenu>
            <DropdownMenuTrigger className="grid size-10 shrink-0 place-items-center rounded-full" aria-label="Account menu">
              <span className="grid size-10 place-items-center rounded-full bg-[var(--admin-accent)] text-sm font-bold text-[#0B1020] ring-2 ring-line">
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
        </div>
      </header>

      {/* Mobile / tablet: scrolling pill navigation */}
      <div className="mx-auto w-full max-w-[1580px] px-3 pb-2 sm:px-6 lg:hidden">
        <PillNav
          counts={counts}
          className="no-scrollbar flex gap-1 overflow-x-auto rounded-full border border-line bg-surface/70 p-1 backdrop-blur"
        />
      </div>

      <main ref={mainRef} className="mx-auto w-full max-w-[1580px] px-3 pb-14 pt-3 sm:px-6">
        <Outlet context={{ refreshCounts, counts }} />
      </main>
      </div>

      <QuickSearch open={searchOpen} onOpenChange={setSearchOpen} />
    </div>
  )
}
