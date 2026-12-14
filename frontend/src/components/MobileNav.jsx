import { useState } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { Home, LayoutGrid, Search, ShoppingBag, User } from 'lucide-react'
import { useStore } from '../context/StoreContext'
import { Dialog, DialogContent, DialogTitle } from './ui/dialog'
import SearchBox from './SearchBox'
import { cn } from '../lib/utils'

export default function MobileNav() {
  const { cartCount, setCartOpen, user } = useStore()
  const { pathname } = useLocation()
  const [searchOpen, setSearchOpen] = useState(false)

  const items = [
    { to: '/', icon: Home, label: 'Home', active: pathname === '/' },
    { icon: Search, label: 'Search', onClick: () => setSearchOpen(true) },
    { to: '/products', icon: LayoutGrid, label: 'Shop', active: pathname.startsWith('/products') || pathname.startsWith('/category'), center: true },
    { icon: ShoppingBag, label: 'Cart', onClick: () => setCartOpen(true), badge: cartCount },
    { to: user ? '/account' : '/login', icon: User, label: user ? 'Account' : 'Log in', active: ['/account', '/orders', '/login', '/register'].includes(pathname) },
  ]

  return (
    <>
      <nav
        className="fixed inset-x-0 bottom-0 z-40 border-t border-line bg-surface/95 pb-[env(safe-area-inset-bottom)] backdrop-blur lg:hidden"
        aria-label="Main"
      >
        <div className="grid h-16 grid-cols-5">
          {items.map((it) => {
            if (it.center) {
              return (
                <Link
                  key={it.label}
                  to={it.to}
                  className="relative flex flex-col items-center justify-end gap-1"
                  aria-current={it.active ? 'page' : undefined}
                >
                  <span className="-mt-7 grid size-14 place-items-center rounded-full bg-[#FA5A09] text-white shadow-[0_8px_20px_rgba(250,90,9,0.4)] ring-4 ring-surface">
                    <it.icon className="size-6" strokeWidth={2} />
                  </span>
                  <span className={cn('pb-0.5 text-[11px] leading-none', it.active ? 'font-medium text-ink' : 'text-ink-3')}>{it.label}</span>
                </Link>
              )
            }
            const inner = (
              <>
                <span className="relative">
                  <it.icon className="size-[22px]" strokeWidth={it.active ? 2.25 : 1.75} />
                  {it.badge > 0 && (
                    <span className="absolute -right-2 -top-1.5 grid h-4 min-w-4 place-items-center rounded-full bg-primary-ink px-1 text-[10px] font-semibold text-white tabular-nums">
                      {it.badge > 99 ? '99+' : it.badge}
                    </span>
                  )}
                </span>
                <span className="text-[11px] leading-none">{it.label}</span>
              </>
            )
            const cls = cn('flex flex-col items-center justify-center gap-1.5', it.active ? 'text-ink font-medium' : 'text-ink-3')
            return it.to ? (
              <Link key={it.label} to={it.to} className={cls} aria-current={it.active ? 'page' : undefined}>{inner}</Link>
            ) : (
              <button key={it.label} onClick={it.onClick} className={cls}>{inner}</button>
            )
          })}
        </div>
      </nav>

      <Dialog open={searchOpen} onOpenChange={setSearchOpen}>
        <DialogContent className="top-0 bottom-auto rounded-t-none rounded-b-2xl p-4 pt-[max(1rem,env(safe-area-inset-top))] sm:top-24 sm:translate-y-0">
          <DialogTitle className="sr-only">Search products</DialogTitle>
          <div className="pr-10">
            <SearchBox autoFocus size="lg" onDone={() => setSearchOpen(false)} />
          </div>
        </DialogContent>
      </Dialog>
    </>
  )
}
