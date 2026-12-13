import { useState } from 'react'
import { Link, NavLink, useLocation } from 'react-router-dom'
import {
  Heart, ShoppingBag, Menu, LogOut, Truck, ChevronRight, ChevronDown, ArrowRight, Phone, Banknote, Sparkles,
  RotateCcw, LayoutDashboard, LayoutGrid, Flame, User,
} from 'lucide-react'
import { imgUrl } from '../api'
import { formatPrice } from './ui/display'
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
  const { user, logout, cartCount, cartTotal, wishlist, categories, setCartOpen, site } = useStore()
  const [menuOpen, setMenuOpen] = useState(false)
  const { pathname, search } = useLocation()
  const a = site.announcement || {}

  const navLink = ({ isActive }) =>
    cn(
      'relative inline-flex h-full shrink-0 items-center whitespace-nowrap text-sm font-medium transition-colors',
      isActive ? 'text-primary-ink after:absolute after:inset-x-0 after:bottom-0 after:h-0.5 after:bg-primary-ink' : 'text-ink-2 hover:text-primary-ink'
    )

  const c = site.contact || {}
  const firstName = user?.name?.trim().split(/\s+/)[0]

  return (
    <>
      {/* Utility bar */}
      <div className="bg-ink text-white">
        <div className="container-x flex h-9 items-center justify-center gap-6 text-[13px] lg:justify-between">
          <div className="hidden items-center gap-5 text-white/70 lg:flex">
            {c.phone ? (
              <a href={`tel:${c.phone.replace(/[^\d+]/g, '')}`} className="inline-flex items-center gap-1.5 hover:text-white">
                <Phone className="size-3.5" /> Hotline: <span className="font-medium text-white">{c.phone}</span>
              </a>
            ) : (
              <span className="inline-flex items-center gap-1.5"><Banknote className="size-3.5" /> Cash on delivery all over Bangladesh</span>
            )}
          </div>
          {a.enabled && a.text ? (
            a.link ? (
              <Link to={a.link} className="inline-flex items-center gap-1.5 font-medium text-white hover:text-white/80">
                <Sparkles className="size-3.5 text-primary" /> {a.text} <ArrowRight className="size-3.5" />
              </Link>
            ) : (
              <span className="inline-flex items-center gap-1.5 font-medium"><Sparkles className="size-3.5 text-primary" /> {a.text}</span>
            )
          ) : (
            <span className="text-white/70 lg:hidden">Cash on delivery all over Bangladesh</span>
          )}
          <div className="hidden items-center gap-5 text-white/70 lg:flex">
            <Link to="/track-order" className="inline-flex items-center gap-1.5 hover:text-white"><Truck className="size-3.5" /> Track order</Link>
            {(site.pages || []).some((p) => p.slug === 'returns') && (
              <Link to="/page/returns" className="inline-flex items-center gap-1.5 hover:text-white"><RotateCcw className="size-3.5" /> Returns</Link>
            )}
            {user?.role === 'admin' && <Link to="/admin" className="inline-flex items-center gap-1.5 hover:text-white"><LayoutDashboard className="size-3.5" /> Admin</Link>}
          </div>
        </div>
      </div>

      <header className="sticky top-0 z-50 bg-surface shadow-[0_1px_0_var(--color-line)]">
        <div className="container-x">
          <div className="flex h-16 items-center gap-3 lg:h-[76px] lg:gap-10">
            <button onClick={() => setMenuOpen(true)} className={cn(iconBtn, 'lg:hidden -ml-2')} aria-label="Open menu">
              <Menu className="size-[22px]" />
            </button>

            <Logo />

            <div className="hidden flex-1 md:block lg:max-w-2xl">
              <SearchBox size="lg" />
            </div>

            <nav className="ml-auto flex items-center gap-1 lg:gap-2" aria-label="Account and cart">
              {user ? (
                <AccountMenu user={user} logout={logout} className="hidden sm:block" label={firstName} />
              ) : (
                <Link to="/login" className="hidden items-center gap-2.5 rounded-xl px-2 py-1.5 hover:bg-subtle sm:flex">
                  <span className="grid size-10 place-items-center rounded-full bg-subtle"><User className="size-5" /></span>
                  <span className="hidden text-left leading-tight xl:block">
                    <span className="block text-xs text-ink-3">Welcome</span>
                    <span className="block text-sm font-semibold">Sign in / Register</span>
                  </span>
                </Link>
              )}

              <Link to="/wishlist" className={cn(iconBtn, 'hidden size-11 sm:grid')} aria-label={`Wishlist, ${wishlist.length} items`}>
                <Heart className="size-[22px]" />
                <CountDot n={wishlist.length} />
              </Link>
              <button onClick={() => setCartOpen(true)} className="flex items-center gap-2.5 rounded-xl px-1.5 py-1.5 hover:bg-subtle lg:pr-3" aria-label={`Cart, ${cartCount} items`}>
                <span className="relative grid size-10 place-items-center rounded-full bg-primary-soft text-primary-ink">
                  <ShoppingBag className="size-5" />
                  <CountDot n={cartCount} />
                </span>
                <span className="hidden text-left leading-tight lg:block">
                  <span className="block text-xs text-ink-3">My cart</span>
                  <span className="block text-sm font-semibold tabular-nums">{formatPrice(cartTotal)}</span>
                </span>
              </button>
            </nav>
          </div>

          {/* Mobile search */}
          {(pathname === '/' || pathname.startsWith('/products') || pathname.startsWith('/category')) && (
            <div className="pb-3 md:hidden">
              <SearchBox />
            </div>
          )}
        </div>

        {/* Desktop category bar */}
        <div className="hidden border-t border-line lg:block">
          <div className="container-x flex h-12 items-center gap-6">
            <div className="group/cat relative flex h-full items-center">
              <button className="flex h-9 items-center gap-2.5 rounded-lg bg-ink px-3.5 text-sm font-semibold text-white transition-colors group-hover/cat:bg-primary-ink" aria-haspopup="true">
                <LayoutGrid className="size-[18px]" /> All categories <ChevronDown className="size-4 transition-transform group-hover/cat:rotate-180" />
              </button>
              <div className="invisible absolute left-0 top-full z-[60] w-72 translate-y-1 rounded-xl border border-line bg-surface p-1.5 opacity-0 shadow-pop transition-[opacity,transform,visibility] group-focus-within/cat:visible group-focus-within/cat:translate-y-0 group-focus-within/cat:opacity-100 group-hover/cat:visible group-hover/cat:translate-y-0 group-hover/cat:opacity-100">
                {categories.map((cat) => (
                  <Link key={cat._id} to={`/category/${cat.slug}`} className="flex items-center gap-3 rounded-lg px-2.5 py-2 text-sm text-ink-2 hover:bg-subtle hover:text-ink">
                    <span className="size-8 shrink-0 overflow-hidden rounded-lg bg-subtle">
                      {cat.image && <img src={imgUrl(cat.image, 64)} alt="" width="32" height="32" loading="lazy" className="size-full object-cover" />}
                    </span>
                    <span className="flex-1 truncate">{cat.name}</span>
                    <ChevronRight className="size-4 text-ink-3" />
                  </Link>
                ))}
              </div>
            </div>
            <nav className="no-scrollbar flex h-full flex-1 items-center gap-6 overflow-x-auto" aria-label="Categories">
              <NavLink to="/products?deals=true" className={() => navLink({ isActive: pathname === '/products' && search.includes('deals') })}>
                <Flame className="mr-1.5 size-4 text-primary-ink" /> Hot deals
              </NavLink>
              <NavLink to="/products?isNew=true" className={() => navLink({ isActive: pathname === '/products' && search.includes('isNew') })}>New arrivals</NavLink>
              <NavLink to="/products?sort=popular" className={() => navLink({ isActive: pathname === '/products' && search.includes('popular') })}>Best sellers</NavLink>
              <span className="h-4 w-px shrink-0 bg-line" />
              {categories.slice(0, 7).map((cat) => (
                <NavLink key={cat._id} to={`/category/${cat.slug}`} className={navLink}>{cat.name}</NavLink>
              ))}
            </nav>
          </div>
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
