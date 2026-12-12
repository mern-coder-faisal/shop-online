import { useState } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { Home, LayoutGrid, Search, ShoppingCart, User } from 'lucide-react'
import { useStore } from '../context/StoreContext'
import { useLang } from '../i18n'
import SearchOverlay from './SearchOverlay'

export default function MobileNav() {
  const { cartCount, setCartOpen } = useStore()
  const { t } = useLang()
  const { pathname } = useLocation()
  const [searchOpen, setSearchOpen] = useState(false)

  const sideItems = [
    { to: '/products', icon: LayoutGrid, label: t('mobileNav.shop') },
    { to: null, icon: Search, label: t('mobileNav.search'), onClick: () => setSearchOpen(true) },
    null, // center Home slot
    { to: null, icon: ShoppingCart, label: t('mobileNav.cart'), onClick: () => setCartOpen(true), badge: cartCount },
    { to: '/account', icon: User, label: t('mobileNav.account') },
  ]

  const isActive = (to) => to && (to === '/' ? pathname === '/' : pathname.startsWith(to))

  const renderItem = (it) => {
    const active = isActive(it.to)
    const inner = (
      <>
        <span className={`relative flex items-center justify-center w-12 h-8 rounded-full transition-colors ${active ? 'bg-primary text-white' : 'text-gray-400'}`}>
          <it.icon className="h-[22px] w-[22px]" strokeWidth={active ? 2.4 : 2} />
          {it.badge > 0 && (
            <span className="absolute -top-1 -right-1 bg-primary text-white border-2 border-white text-[10px] font-bold rounded-full min-w-[18px] h-[18px] px-1 flex items-center justify-center">
              {it.badge}
            </span>
          )}
        </span>
        <span className={`text-[11px] font-bold leading-none ${active ? 'text-primary' : 'text-gray-400'}`}>{it.label}</span>
      </>
    )
    const cls = 'flex flex-col items-center justify-center gap-1 pt-1.5 pb-2'
    return it.onClick ? (
      <button key={it.label} onClick={it.onClick} className={cls}>{inner}</button>
    ) : (
      <Link key={it.label} to={it.to} className={cls}>{inner}</Link>
    )
  }

  return (
    <nav className="lg:hidden fixed bottom-0 left-0 right-0 z-40 bg-white/95 backdrop-blur-xl border-t border-gray-200 pb-[env(safe-area-inset-bottom)]">
      <div className="grid grid-cols-5 h-[72px] items-end">
        {sideItems.slice(0, 2).map(renderItem)}
        {/* Center — big raised Home button */}
        <div className="flex justify-center">
          <Link
            to="/"
            className="-mt-8 w-[68px] h-[68px] rounded-full flex flex-col items-center justify-center gap-0.5 bg-gradient-to-br from-primary to-primary-dark text-white shadow-[0_10px_28px_rgba(253,82,4,0.45)] ring-4 ring-white transition-transform active:scale-95"
          >
            <Home className="h-7 w-7" strokeWidth={2.2} />
            <span className="text-[10px] font-bold">{t('mobileNav.home')}</span>
          </Link>
        </div>
        {sideItems.slice(3).map(renderItem)}
      </div>
      <SearchOverlay open={searchOpen} onClose={() => setSearchOpen(false)} />
    </nav>
  )
}
