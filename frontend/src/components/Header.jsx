import { useState } from 'react'
import { Link, NavLink, useLocation } from 'react-router-dom'
import {
  Heart, ShoppingBag, Menu, LogOut, Truck, ChevronRight, ArrowRight,
} from 'lucide-react'
import SearchBox from './SearchBox'
import Logo from './Logo'
import { useStore } from '../context/StoreContext'
import { Sheet, SheetContent } from './ui/dialog'
import AccountMenu from './AccountMenu'
import { cn } from '../lib/utils'

const iconBtn =
  'relative grid size-10 place-items-center rounded-xl text-ink-2 transition-colors hover:bg-subtle hover:text-ink'

function CountDot({ n }) {
  if (!n) return null
  return (
    <span className="absolute -right-0.5 -top-0.5 grid h-[18px] min-w-[18px] place-items-center rounded-full bg-primary-ink px-1 text-[11px] font-semibold leading-none text-white tabular-nums ring-2 ring-surface">
      {n > 99 ? '99+' : n}
    </span>
  )
}

export default function Header() {
  const { user, logout, cartCount, wishlist, categories, setCartOpen, site } = useStore()
  const [menuOpen, setMenuOpen] = useState(false)
  const { pathname, search } = useLocation()
  const a = site.announcement || {}

  const navLink = ({ isActive }) =>
    cn(
      'relative inline-flex h-11 shrink-0 items-center whitespace-nowrap text-sm transition-colors',
      isActive ? 'text-ink font-medium after:absolute after:inset-x-0 after:bottom-0 after:h-0.5 after:rounded-full after:bg-ink' : 'text-ink-2 hover:text-ink'
    )

  return (
    <>
      {a.enabled && a.text && (
        <div className="bg-ink text-white">
          <div className="container-x flex h-9 items-center justify-center text-[13px]">
            {a.link ? (
              <Link to={a.link} className="inline-flex items-center gap-1.5 text-white/85 hover:text-white">
                {a.text} <ArrowRight className="size-3.5" />
              </Link>
            ) : (
              <span className="text-white/85">{a.text}</span>
            )}
          </div>
        </div>
      )}

      <header className="sticky top-0 z-50 border-b border-line bg-surface/95 backdrop-blur supports-[backdrop-filter]:bg-surface/85">
        <div className="container-x">
          <div className="flex h-16 items-center gap-3 lg:gap-8">
            <button onClick={() => setMenuOpen(true)} className={cn(iconBtn, 'lg:hidden -ml-2')} aria-label="Open menu">
              <Menu className="size-[22px]" />
            </button>

            <Logo />

            <div className="hidden flex-1 md:block md:max-w-xl">
              <SearchBox />
            </div>

            <nav className="ml-auto flex items-center gap-1" aria-label="Account and cart">
              <Link to="/track-order" className="mr-2 hidden items-center gap-2 rounded-xl px-3 h-10 text-sm text-ink-2 hover:bg-subtle hover:text-ink xl:inline-flex">
                <Truck className="size-[18px]" /> Track order
              </Link>

              {user ? (
                <AccountMenu user={user} logout={logout} className="hidden sm:block" />
              ) : (
                <Link to="/login" className="mr-1 hidden h-10 items-center rounded-xl px-3 text-sm font-medium text-ink hover:bg-subtle sm:inline-flex">
                  Log in
                </Link>
              )}

              <Link to="/wishlist" className={cn(iconBtn, 'hidden sm:grid')} aria-label={`Wishlist, ${wishlist.length} items`}>
                <Heart className="size-[20px]" />
                <CountDot n={wishlist.length} />
              </Link>
              <button onClick={() => setCartOpen(true)} className={iconBtn} aria-label={`Cart, ${cartCount} items`}>
                <ShoppingBag className="size-[20px]" />
                <CountDot n={cartCount} />
              </button>
            </nav>
          </div>

          {/* Mobile search */}
          {(pathname === '/' || pathname.startsWith('/products') || pathname.startsWith('/category')) && (
            <div className="pb-3 md:hidden">
              <SearchBox />
            </div>
          )}

          {/* Desktop category nav */}
          <nav className="no-scrollbar -mb-px hidden items-center gap-7 overflow-x-auto lg:flex" aria-label="Categories">
            <NavLink to="/products" end className={() => navLink({ isActive: pathname === '/products' && !search })}>All products</NavLink>
            <NavLink to="/products?deals=true" className={() => navLink({ isActive: pathname === '/products' && search.includes('deals') })}>Deals</NavLink>
            <NavLink to="/products?isNew=true" className={() => navLink({ isActive: pathname === '/products' && search.includes('isNew') })}>New arrivals</NavLink>
            <span className="h-4 w-px shrink-0 bg-line" />
            {categories.slice(0, 9).map((c) => (
              <NavLink key={c._id} to={`/category/${c.slug}`} className={navLink}>{c.name}</NavLink>
            ))}
          </nav>
        </div>
      </header>

      {/* Mobile menu */}
      <Sheet open={menuOpen} onOpenChange={setMenuOpen}>
        <SheetContent side="left" title="Menu" className="max-w-[340px]">
          <div className="flex-1 overflow-y-auto" onClick={(e) => e.target.closest('a') && setMenuOpen(false)}>
            <div className="border-b border-line p-4">
              {user ? (
                <Link to="/account" className="flex items-center gap-3 rounded-xl p-2 hover:bg-subtle">
                  <span className="grid size-10 place-items-center rounded-full bg-ink text-sm font-semibold text-white">{(user.name || '?')[0]?.toUpperCase()}</span>
                  <span className="min-w-0">
                    <span className="block truncate text-sm font-medium">{user.name}</span>
                    <span className="block text-xs text-ink-3">View account</span>
                  </span>
                </Link>
              ) : (
                <div className="grid grid-cols-2 gap-2">
                  <Link to="/login" className="grid h-11 place-items-center rounded-xl bg-ink text-sm font-medium text-white">Log in</Link>
                  <Link to="/register" className="grid h-11 place-items-center rounded-xl border border-line-strong text-sm font-medium">Sign up</Link>
                </div>
              )}
            </div>
            <div className="p-2">
              {[
                ['/products', 'All products'],
                ['/products?deals=true', 'Deals'],
                ['/products?isNew=true', 'New arrivals'],
                ['/orders', 'My orders'],
                ['/wishlist', 'Wishlist'],
                ['/track-order', 'Track order'],
                ...(user?.role === 'admin' ? [['/admin', 'Admin dashboard']] : []),
              ].map(([to, label]) => (
                <Link key={to} to={to} className="flex h-11 items-center justify-between rounded-xl px-3 text-[15px] hover:bg-subtle">
                  {label} <ChevronRight className="size-4 text-ink-3" />
                </Link>
              ))}
            </div>
            {categories.length > 0 && (
              <div className="border-t border-line p-2">
                <div className="px-3 pb-1 pt-3 text-xs font-medium uppercase tracking-wider text-ink-3">Categories</div>
                {categories.map((c) => (
                  <Link key={c._id} to={`/category/${c.slug}`} className="flex h-11 items-center justify-between rounded-xl px-3 text-[15px] hover:bg-subtle">
                    {c.name} <ChevronRight className="size-4 text-ink-3" />
                  </Link>
                ))}
              </div>
            )}
            {user && (
              <div className="border-t border-line p-2">
                <button onClick={() => { logout(); setMenuOpen(false) }} className="flex h-11 w-full items-center gap-2 rounded-xl px-3 text-[15px] text-ink-2 hover:bg-subtle">
                  <LogOut className="size-4" /> Log out
                </button>
              </div>
            )}
          </div>
        </SheetContent>
      </Sheet>
    </>
  )
}
