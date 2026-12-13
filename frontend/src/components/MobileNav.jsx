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
    { to: '/products', icon: LayoutGrid, label: 'Shop', active: pathname.startsWith('/products') || pathname.startsWith('/category') },
    { icon: Search, label: 'Search', onClick: () => setSearchOpen(true) },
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
