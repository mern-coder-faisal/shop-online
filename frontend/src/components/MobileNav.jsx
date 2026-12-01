import { Link, useLocation } from 'react-router-dom'
import { Home, LayoutGrid, Search, ShoppingCart, User } from 'lucide-react'
import { useStore } from '../context/StoreContext'
import { useLang } from '../i18n'

export default function MobileNav() {
  const { cartCount, setCartOpen } = useStore()
  const { t } = useLang()
  const { pathname } = useLocation()

  const sideItems = [
    { to: '/products', icon: LayoutGrid, label: t('mobileNav.shop') },
    { to: '/products', icon: Search, label: t('mobileNav.search') },
    null, // center Home slot
    { to: null, icon: ShoppingCart, label: t('mobileNav.cart'), onClick: () => setCartOpen(true), badge: cartCount },
    { to: '/account', icon: User, label: t('mobileNav.account') },
  ]

  const isActive = (to) => to && (to === '/' ? pathname === '/' : pathname.startsWith(to))

  const renderItem = (it) => {
    const active = isActive(it.to)
    const inner = (
      <>
        <span className={`relative flex items-center justify-center w-12 h-7 rounded-full transition-colors ${active ? 'bg-gray-900 text-white' : 'text-gray-400'}`}>
          <it.icon className="h-5 w-5" />
          {it.badge > 0 && (
            <span className="absolute -top-1 -right-1 bg-white text-gray-900 border border-gray-200 text-[9px] font-bold rounded-full min-w-[16px] h-4 px-1 flex items-center justify-center">
              {it.badge}
            </span>
          )}
        </span>
        <span className={`text-[10px] font-semibold ${active ? 'text-gray-900' : 'text-gray-400'}`}>{it.label}</span>
      </>
    )
    const cls = 'flex flex-col items-center justify-center gap-0.5 py-1'
    return it.onClick ? (
      <button key={it.label} onClick={it.onClick} className={cls}>{inner}</button>
    ) : (
      <Link key={it.label} to={it.to} className={cls}>{inner}</Link>
    )
  }

  return (
    <nav className="lg:hidden fixed bottom-0 left-0 right-0 z-40 bg-white/95 backdrop-blur-xl border-t border-gray-200 pb-[env(safe-area-inset-bottom)]">
      <div className="grid grid-cols-5 h-[68px] items-end">
        {sideItems.slice(0, 2).map(renderItem)}
        {/* Center — big raised Home button */}
        <div className="flex justify-center">
          <Link
            to="/"
            className={`-mt-7 w-16 h-16 rounded-full flex flex-col items-center justify-center gap-0.5 shadow-[0_8px_24px_rgba(0,0,0,0.25)] transition-transform active:scale-95 ${
              pathname === '/' ? 'bg-gray-900 text-white' : 'bg-gray-900 text-white'
            }`}
          >
            <Home className="h-6 w-6" />
            <span className="text-[9px] font-bold">{t('mobileNav.home')}</span>
          </Link>
        </div>
        {sideItems.slice(3).map(renderItem)}
      </div>
    </nav>
  )
}
