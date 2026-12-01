import { useEffect, useState } from 'react'
import { NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom'
import {
  LayoutDashboard, Package, PackagePlus, FolderTree, ClipboardList,
  Users, Image, Home, LogOut, Search, Bell, Menu, ChevronDown,
  UserCheck, Settings,
} from 'lucide-react'
import { useStore } from '../../context/StoreContext'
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

  useEffect(() => {
    if (user && user.role !== 'admin') navigate('/')
  }, [user])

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
            <Button variant="ghost" size="icon" className="relative text-gray-500">
              <Bell className="h-5 w-5" />
              <span className="absolute top-1.5 right-1.5 w-2 h-2 bg-gray-900 rounded-full" />
            </Button>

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
