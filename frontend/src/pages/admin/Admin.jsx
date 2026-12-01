import { useEffect, useRef, useState } from 'react'
import { NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom'
import {
  LayoutDashboard, Package, PackagePlus, FolderTree, ClipboardList,
  Users, Image, Home, LogOut, Search, Bell, Menu, ChevronDown,
  UserCheck, Settings,
} from 'lucide-react'
import { useStore } from '../../context/StoreContext'
import api from '../../api'
import { Button } from '../../components/ui/button'
import {
  DropdownMenu, DropdownMenuTrigger, DropdownMenuContent,
  DropdownMenuItem, DropdownMenuLabel, DropdownMenuSeparator,
} from '../../components/ui/dropdown-menu'
import { Input } from '../../components/ui/input'
import { cn } from '../../lib/utils'

const menu = [
  {
    group: 'MAIN',
    items: [
      { to: '/admin', label: 'Dashboard', icon: LayoutDashboard, end: true },
    ],
  },
  {
    group: 'ECOMMERCE',
    items: [
      { to: '/admin/products', label: 'Products', icon: Package },
      { to: '/admin/products/new', label: 'Add Product', icon: PackagePlus },
      { to: '/admin/categories', label: 'Categories', icon: FolderTree },
      { to: '/admin/orders', label: 'Orders', icon: ClipboardList },
      { to: '/admin/users', label: 'Customers', icon: Users },
      { to: '/admin/leads', label: 'Leads / Carts', icon: UserCheck },
    ],
  },
  {
    group: 'MARKETING',
    items: [
      { to: '/admin/banners', label: 'Banners', icon: Image },
      { to: '/admin/settings', label: 'Settings', icon: Settings },
    ],
  },
]

export default function Admin() {
  const { user, logout } = useStore()
  const navigate = useNavigate()
  const location = useLocation()
  const [mobileOpen, setMobileOpen] = useState(false)
  const [notifOpen, setNotifOpen] = useState(false)
  const [notifs, setNotifs] = useState({ orders: [], leads: 0 })
  const notifRef = useRef(null)

  useEffect(() => {
    if (user && user.role !== 'admin') navigate('/')
  }, [user])

  // Notifications — recent orders + new leads
  useEffect(() => {
    if (!user || user.role !== 'admin') return
    const load = () => {
      api.get('/orders').then((r) => setNotifs((n) => ({ ...n, orders: (r.data || []).slice(0, 5) }))).catch(() => {})
      api.get('/leads', { params: { status: 'NEW' } }).then((r) => setNotifs((n) => ({ ...n, leads: (r.data || []).length }))).catch(() => {})
    }
    load()
    const iv = setInterval(load, 60000)
    return () => clearInterval(iv)
  }, [user])

  // Close notif dropdown on outside click
  useEffect(() => {
    const h = (e) => { if (notifRef.current && !notifRef.current.contains(e.target)) setNotifOpen(false) }
    document.addEventListener('mousedown', h)
    return () => document.removeEventListener('mousedown', h)
  }, [])

  const newOrders = notifs.orders.filter((o) => o.status === 'pending').length

  if (!user) return <div className="min-h-screen flex items-center justify-center text-gray-400">Loading...</div>
  if (user.role !== 'admin') return null

  const pageTitle = (() => {
    if (location.pathname === '/admin') return 'Dashboard'
    if (location.pathname.includes('products/new')) return 'Add Product'
    if (location.pathname.includes('/edit')) return 'Edit Product'
    if (location.pathname.includes('products')) return 'Products'
    if (location.pathname.includes('categories')) return 'Categories'
    if (location.pathname.includes('orders')) return 'Orders'
    if (location.pathname.includes('users')) return 'Customers'
    if (location.pathname.includes('leads')) return 'Leads / Carts'
    if (location.pathname.includes('banners')) return 'Banners'
    if (location.pathname.includes('settings')) return 'Settings'
    return 'Admin'
  })()

  const sidebar = (
    <div className="flex flex-col h-full">
      {/* Logo */}
      <div className="h-16 flex items-center gap-2.5 px-5 border-b border-white/10">
        <div className="w-9 h-9 rounded-lg bg-primary flex items-center justify-center text-white font-extrabold text-lg">S</div>
        <div className="leading-tight">
          <div className="text-white font-extrabold">ShopBD</div>
          <div className="text-[10px] text-gray-500">Admin Panel</div>
        </div>
      </div>

      {/* Menu */}
      <nav className="flex-1 overflow-y-auto py-4 px-3 space-y-6">
        {menu.map((g) => (
          <div key={g.group}>
            <div className="px-3 mb-1.5 text-[10px] font-bold tracking-widest text-gray-500">{g.group}</div>
            <div className="space-y-0.5">
              {g.items.map((item) => (
                <NavLink
                  key={item.to}
                  to={item.to}
                  end={item.end}
                  onClick={() => setMobileOpen(false)}
                  className={({ isActive }) =>
                    cn(
                      'flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm transition-colors',
                      isActive
                        ? 'bg-primary/15 text-white border-l-2 border-primary'
                        : 'text-gray-400 hover:bg-white/5 hover:text-white'
                    )
                  }
                >
                  <item.icon className="h-[18px] w-[18px] shrink-0" />
                  {item.label}
                </NavLink>
              ))}
            </div>
          </div>
        ))}

        <div>
          <div className="px-3 mb-1.5 text-[10px] font-bold tracking-widest text-gray-500">GENERAL</div>
          <NavLink
            to="/"
            className="flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm text-gray-400 hover:bg-white/5 hover:text-white"
          >
            <Home className="h-[18px] w-[18px] shrink-0" />
            View Store
          </NavLink>
        </div>
      </nav>

      {/* Bottom user */}
      <div className="p-3 border-t border-white/10">
        <div className="flex items-center gap-3 px-2 py-2">
          <div className="w-9 h-9 rounded-full bg-primary/20 text-primary flex items-center justify-center font-bold text-sm">
            {user.name?.[0]?.toUpperCase()}
          </div>
          <div className="flex-1 min-w-0">
            <div className="text-sm text-white font-medium truncate">{user.name}</div>
            <div className="text-[10px] text-gray-500 truncate">Administrator</div>
          </div>
          <Button variant="ghost" size="icon" onClick={logout} className="text-gray-500 hover:text-gray-500 h-8 w-8">
            <LogOut className="h-4 w-4" />
          </Button>
        </div>
      </div>
    </div>
  )

  return (
    <div className="min-h-screen bg-[#f4f6f9] flex">
      {/* Desktop sidebar */}
      <aside className="hidden lg:block w-64 bg-[#111827] shrink-0 fixed inset-y-0 left-0 z-40">
        {sidebar}
      </aside>

      {/* Mobile sidebar overlay */}
      {mobileOpen && (
        <div className="lg:hidden fixed inset-0 z-50">
          <div className="absolute inset-0 bg-black/50" onClick={() => setMobileOpen(false)} />
          <aside className="absolute left-0 top-0 bottom-0 w-64 bg-[#111827]">{sidebar}</aside>
        </div>
      )}

      <div className="flex-1 lg:ml-64 flex flex-col min-w-0">
        {/* Top header */}
        <header className="h-16 bg-white border-b border-gray-200 flex items-center gap-4 px-4 sm:px-6 sticky top-0 z-30">
          <Button variant="ghost" size="icon" onClick={() => setMobileOpen(true)} className="lg:hidden">
            <Menu className="h-5 w-5" />
          </Button>

          <div className="flex-1 max-w-md relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
            <Input placeholder="Search..." className="pl-9 bg-gray-100 border-0 focus:bg-white" />
          </div>

          <div className="ml-auto flex items-center gap-1">
            {/* Notifications */}
            <div className="relative" ref={notifRef}>
              <Button variant="ghost" size="icon" onClick={() => setNotifOpen(!notifOpen)} className="relative text-gray-500">
                <Bell className="h-5 w-5" />
                {(newOrders + notifs.leads) > 0 && (
                  <span className="absolute top-1.5 right-1.5 w-2 h-2 bg-gray-900 rounded-full" />
                )}
              </Button>
              {notifOpen && (
                <div className="absolute right-0 mt-2 w-80 bg-white rounded-xl shadow-xl border border-gray-200 z-50 overflow-hidden">
                  <div className="px-4 py-3 border-b border-gray-100 font-bold text-sm text-gray-800 flex items-center justify-between">
                    Notifications
                    <button onClick={() => setNotifOpen(false)} className="text-gray-400 hover:text-gray-700 text-lg leading-none">×</button>
                  </div>
                  <div className="max-h-80 overflow-y-auto">
                    {notifs.orders.length === 0 && notifs.leads === 0 && (
                      <div className="px-4 py-8 text-center text-sm text-gray-400">No new notifications</div>
                    )}
                    {notifs.orders.map((o) => (
                      <button
                        key={o._id}
                        onClick={() => { setNotifOpen(false); navigate('/admin/orders') }}
                        className="w-full text-left px-4 py-3 border-b border-gray-50 hover:bg-gray-50 flex items-start gap-3"
                      >
                        <div className="w-8 h-8 rounded-full bg-gray-100 flex items-center justify-center shrink-0 mt-0.5">
                          <ClipboardList className="h-4 w-4 text-gray-600" />
                        </div>
                        <div className="min-w-0 flex-1">
                          <div className="text-sm font-semibold text-gray-800 truncate">
                            {o.orderId || `#${(o._id || '').slice(-6).toUpperCase()}`}
                          </div>
                          <div className="text-xs text-gray-500 truncate">{o.shippingAddress?.name || o.user?.name || 'Guest'} — ৳{(o.total || 0).toLocaleString()}</div>
                          <div className="text-[10px] text-gray-400 mt-0.5">{new Date(o.createdAt).toLocaleString()}</div>
                        </div>
                        {o.status === 'pending' && <span className="text-[10px] font-bold bg-gray-900 text-white px-1.5 py-0.5 rounded shrink-0">NEW</span>}
                      </button>
                    ))}
                    {notifs.leads > 0 && (
                      <button
                        onClick={() => { setNotifOpen(false); navigate('/admin/leads') }}
                        className="w-full text-left px-4 py-3 hover:bg-gray-50 flex items-start gap-3"
                      >
                        <div className="w-8 h-8 rounded-full bg-gray-100 flex items-center justify-center shrink-0 mt-0.5">
                          <UserCheck className="h-4 w-4 text-gray-600" />
                        </div>
                        <div className="min-w-0 flex-1">
                          <div className="text-sm font-semibold text-gray-800">{notifs.leads} new lead{notifs.leads > 1 ? 's' : ''}</div>
                          <div className="text-xs text-gray-500">Quick order / onek products e roye geche</div>
                        </div>
                      </button>
                    )}
                  </div>
                  <button
                    onClick={() => { setNotifOpen(false); navigate('/admin/orders') }}
                    className="w-full px-4 py-2.5 text-center text-xs font-bold text-gray-600 hover:bg-gray-50 border-t border-gray-100"
                  >
                    View all orders →
                  </button>
                </div>
              )}
            </div>

            {/* Profile dropdown */}
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <button className="flex items-center gap-2 pl-1.5 pr-2 py-1.5 rounded-lg hover:bg-gray-100 outline-none">
                  <div className="w-8 h-8 rounded-full bg-primary/15 text-primary flex items-center justify-center font-bold text-sm">
                    {user.name?.[0]?.toUpperCase()}
                  </div>
                  <div className="hidden sm:block text-left leading-tight">
                    <div className="text-sm font-semibold text-gray-800">{user.name}</div>
                    <div className="text-[10px] text-gray-400">Administrator</div>
                  </div>
                  <ChevronDown className="h-4 w-4 text-gray-400" />
                </button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-56">
                <DropdownMenuLabel>
                  <div className="font-semibold text-gray-800">{user.name}</div>
                  <div className="text-xs font-normal text-gray-400">{user.email}</div>
                </DropdownMenuLabel>
                <DropdownMenuSeparator />
                <DropdownMenuItem onClick={() => navigate('/')}>
                  <Home className="h-4 w-4" /> View Store
                </DropdownMenuItem>
                <DropdownMenuSeparator />
                <DropdownMenuItem onClick={() => { logout(); navigate('/') }} className="text-gray-700 focus:text-gray-700 focus:bg-gray-100">
                  <LogOut className="h-4 w-4" /> Logout
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        </header>

        {/* Content */}
        <main className="flex-1 p-4 sm:p-6">
          <div className="mb-5">
            <h1 className="text-xl sm:text-2xl font-extrabold text-gray-900">{pageTitle}</h1>
            <div className="text-xs text-gray-400 mt-0.5">Admin / {pageTitle}</div>
          </div>
          <Outlet />
        </main>
      </div>
    </div>
  )
}
