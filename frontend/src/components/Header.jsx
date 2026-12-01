import { useEffect, useRef, useState } from 'react'
import { Link, NavLink } from 'react-router-dom'
import {
  Phone, Mail, Clock, Heart, ShoppingCart, User, ChevronDown,
  LayoutDashboard, ClipboardList, LogOut, UserCircle, Menu, X,
} from 'lucide-react'
import SearchBox from './SearchBox'
import api, { imgUrl } from '../api'
import { useStore } from '../context/StoreContext'
import { CategoryIcon } from '../lib/categoryIcons'
import { useLang } from '../i18n'

export default function Header() {
  const { user, logout, cartCount, wishlist, categories, setCartOpen, settings } = useStore()
  const siteName = settings.siteName || 'ShopBD'
  const logoUrl = settings.logoUrl ? imgUrl(settings.logoUrl) : ''
  const { t, lang, setLang } = useLang()
  const [openUser, setOpenUser] = useState(false)
  const [mobileNav, setMobileNav] = useState(false)
  const [megaCat, setMegaCat] = useState(null)
  const [catsOpen, setCatsOpen] = useState(false)
  const [megaProducts, setMegaProducts] = useState([])
  const [megaLoading, setMegaLoading] = useState(false)
  const userRef = useRef(null)
  const productCache = useRef({})

  const openMega = (c) => {
    setMegaCat(c.slug)
    if (productCache.current[c.slug]) { setMegaProducts(productCache.current[c.slug]); return }
    setMegaLoading(true)
    api.get('/products', { params: { category: c.slug, limit: 12 } })
      .then((r) => { productCache.current[c.slug] = r.data.products; setMegaProducts(r.data.products) })
      .catch(() => setMegaProducts([]))
      .finally(() => setMegaLoading(false))
  }

  useEffect(() => {
    const close = (e) => {
      if (!userRef.current?.contains(e.target)) setOpenUser(false)
    }
    document.addEventListener('click', close)
    return () => document.removeEventListener('click', close)
  }, [])

  const iconBtn = 'relative p-2 rounded-lg hover:bg-gray-100 text-gray-600 hover:text-primary transition-colors shrink-0'

  return (
    <header className="sticky top-0 z-50">
      {/* Top bar */}
      <div className="bg-slate-900 text-gray-300 text-xs hidden sm:block">
        <div className="max-w-7xl mx-auto px-4 h-9 flex items-center justify-between">
          <div className="flex items-center gap-4">
            <span className="flex items-center gap-1.5"><Phone className="h-3.5 w-3.5" /> 09678-000000</span>
            <span className="flex items-center gap-1.5"><Mail className="h-3.5 w-3.5" /> support@shopbd.com</span>
            <span className="hidden md:flex items-center gap-1.5"><Clock className="h-3.5 w-3.5" /> {t('top.hours')}</span>
          </div>
          <div className="flex items-center gap-4">
            <Link to="/track-order" className="hover:text-white transition-colors">{t('nav.trackOrder')}</Link>
            {/* Language switcher */}
            <div className="flex items-center rounded-md overflow-hidden border border-white/20 text-[10px] font-bold">
              {['en', 'bn'].map((l) => (
                <button
                  key={l}
                  onClick={() => setLang(l)}
                  className={`px-2 py-0.5 transition-colors ${lang === l ? 'bg-white text-gray-900' : 'text-gray-300 hover:text-white'}`}
                >
                  {l === 'en' ? 'EN' : 'বাং'}
                </button>
              ))}
            </div>
            {user?.role === 'admin' && (
              <Link to="/admin" className="hover:text-white text-gray-300 font-semibold flex items-center gap-1">
                <LayoutDashboard className="h-3.5 w-3.5" /> {t('nav.adminPanel')}
              </Link>
            )}
          </div>
        </div>
      </div>

      {/* Main header */}
      <div className="bg-white border-b border-gray-200">
        <div className="max-w-7xl mx-auto px-3 sm:px-4 py-3">
          <div className="flex items-center gap-2 sm:gap-4">
            {/* Mobile menu button */}
            <button
              onClick={() => setMobileNav(!mobileNav)}
              className="lg:hidden p-2 rounded-lg hover:bg-gray-100 text-gray-700 shrink-0"
            >
              {mobileNav ? <X className="h-6 w-6" /> : <Menu className="h-6 w-6" />}
            </button>

            <Link to="/" className="flex items-center gap-2 shrink-0">
              {logoUrl ? (
                <img src={logoUrl} alt={siteName} className="h-9 sm:h-11 w-auto object-contain" />
              ) : (
                <div className="w-9 h-9 sm:w-10 sm:h-10 rounded-xl bg-primary flex items-center justify-center text-white font-extrabold text-lg sm:text-xl">
                  {siteName.charAt(0).toUpperCase()}
                </div>
              )}
              <div className="leading-tight">
                <div className="text-base sm:text-xl font-extrabold text-gray-900 tracking-tight whitespace-nowrap">
                  {siteName.includes('BD') ? (
                    <>{siteName.replace('BD', '')}<span className="text-primary">BD</span></>
                  ) : siteName}
                </div>
                <div className="text-[10px] text-gray-400 -mt-0.5 hidden sm:block">{t('nav.onlineShopping')}</div>
              </div>
            </Link>

            {/* Search - full width on mobile second row + mobile cart icon */}
            <div className="flex-1 min-w-0 order-3 sm:order-none w-full sm:w-auto mt-2 sm:mt-0 flex items-center gap-2">
              <div className="flex-1 min-w-0">
                <SearchBox />
              </div>
              <button onClick={() => setCartOpen(true)} className="sm:hidden relative p-2.5 rounded-xl bg-gray-100 text-gray-700 shrink-0">
                <ShoppingCart className="h-5 w-5" />
                {cartCount > 0 && (
                  <span className="absolute -top-1 -right-1 bg-gray-900 text-white text-[10px] min-w-[18px] h-[18px] rounded-full flex items-center justify-center font-bold">
                    {cartCount}
                  </span>
                )}
              </button>
            </div>

            {/* Icons */}
            <div className="flex items-center gap-0.5 sm:gap-1 shrink-0 order-2 sm:order-none ml-auto sm:ml-0">
              <Link to="/wishlist" className={`${iconBtn} hidden sm:flex`}>
                <Heart className="h-5 w-5 sm:h-6 sm:w-6" />
                {wishlist.length > 0 && (
                  <span className="absolute -top-0.5 -right-0.5 bg-gray-900 text-white text-[10px] min-w-[18px] h-[18px] rounded-full flex items-center justify-center font-bold">
                    {wishlist.length}
                  </span>
                )}
              </Link>
              <button onClick={() => setCartOpen(true)} className={`${iconBtn} hidden sm:flex`}>
                <ShoppingCart className="h-5 w-5 sm:h-6 sm:w-6" />
                {cartCount > 0 && (
                  <span className="absolute -top-0.5 -right-0.5 bg-gray-900 text-white text-[10px] min-w-[18px] h-[18px] rounded-full flex items-center justify-center font-bold">
                    {cartCount}
                  </span>
                )}
              </button>

              <div className="relative hidden sm:block" ref={userRef}>
                <button
                  onClick={() => setOpenUser(!openUser)}
                  className="flex items-center gap-1.5 px-2 py-2 rounded-lg hover:bg-gray-100 text-sm font-medium text-gray-700"
                >
                  <User className="h-5 w-5 sm:h-6 sm:w-6" />
                  <span className="hidden lg:inline max-w-[80px] truncate">
                    {user ? user.name.split(' ')[0] : t('nav.account')}
                  </span>
                  <ChevronDown className="h-3.5 w-3.5 hidden lg:block text-gray-400" />
                </button>
                {openUser && (
                  <div className="absolute right-0 mt-1 w-52 bg-white rounded-xl shadow-xl border border-gray-100 py-2 text-sm z-50">
                    {user ? (
                      <>
                        <div className="px-4 py-2.5 border-b border-gray-100">
                          <div className="font-semibold text-gray-800 truncate flex items-center gap-2">
                            <UserCircle className="h-4 w-4 text-primary" /> {user.name}
                          </div>
                          <div className="text-xs text-gray-400 truncate mt-0.5">{user.email}</div>
                        </div>
                        <Link to="/account" onClick={() => setOpenUser(false)} className="flex items-center gap-2 px-4 py-2 hover:bg-gray-100 hover:text-primary font-semibold"><UserCircle className="h-4 w-4" /> {t('nav.myDashboard')}</Link>
                        <Link to="/orders" onClick={() => setOpenUser(false)} className="flex items-center gap-2 px-4 py-2 hover:bg-gray-100 hover:text-primary"><ClipboardList className="h-4 w-4" /> {t('nav.myOrders')}</Link>
                        <Link to="/wishlist" onClick={() => setOpenUser(false)} className="flex items-center gap-2 px-4 py-2 hover:bg-gray-100 hover:text-primary"><Heart className="h-4 w-4" /> {t('nav.wishlist')}</Link>
                        <button onClick={() => { logout(); setOpenUser(false) }} className="flex items-center gap-2 w-full text-left px-4 py-2 hover:bg-gray-100 text-gray-700">
                          <LogOut className="h-4 w-4" /> {t('nav.logout')}
                        </button>
                      </>
                    ) : (
                      <>
                        <Link to="/login" onClick={() => setOpenUser(false)} className="block px-4 py-2 hover:bg-gray-100 font-medium text-primary">{t('nav.login')}</Link>
                        <Link to="/register" onClick={() => setOpenUser(false)} className="block px-4 py-2 hover:bg-gray-100">{t('nav.register')}</Link>
                      </>
                    )}
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Mobile account row */}
      {user && (
        <div className="sm:hidden bg-white border-b border-gray-100 px-4 py-2 flex items-center justify-between text-sm">
          <span className="text-gray-600 truncate">{t('nav.hi')} <b className="text-gray-900">{user.name.split(' ')[0]}</b></span>
          <button onClick={logout} className="text-gray-700 text-xs font-semibold flex items-center gap-1"><LogOut className="h-3.5 w-3.5" /> {t('nav.logout')}</button>
        </div>
      )}
      {!user && (
        <div className="sm:hidden bg-white border-b border-gray-100 px-4 py-2 flex gap-3 text-sm">
          <Link to="/login" className="text-primary font-semibold">{t('nav.login')}</Link>
          <Link to="/register" className="text-gray-600">{t('nav.register')}</Link>
          <Link to="/orders" className="text-gray-600 ml-auto">{t('nav.orders')}</Link>
        </div>
      )}

      {/* Nav */}
      <nav className="bg-primary text-white relative" onMouseLeave={() => { setMegaCat(null); setCatsOpen(false) }}>
        <div className="max-w-7xl mx-auto px-4 flex items-center">
          {/* All Categories button — click opens list, hover item opens mega menu */}
          <div className="relative hidden lg:block shrink-0">
            <button
              onClick={() => setCatsOpen(!catsOpen)}
              className="flex items-center gap-2 px-5 py-3 font-semibold bg-primary-dark hover:bg-black transition-colors"
            >
              <Menu className="h-4 w-4" /> {t('nav.allCategories')} <ChevronDown className={`h-3.5 w-3.5 transition-transform ${catsOpen ? 'rotate-180' : ''}`} />
            </button>
            {catsOpen && (
              <div className="absolute left-0 top-full w-[720px] bg-white text-gray-800 rounded-b-2xl shadow-2xl border border-gray-100 flex">
                {/* Category list column */}
                <div className="w-60 shrink-0 border-r border-gray-100 py-2 max-h-[460px] overflow-y-auto">
                  {categories.map((c) => (
                    <button
                      key={c._id}
                      onMouseEnter={() => openMega(c)}
                      onClick={() => { setCatsOpen(false); setMegaCat(null) }}
                      className={`w-full text-left px-4 py-2.5 text-sm font-medium transition-colors flex items-center justify-between ${
                        megaCat === c.slug ? 'bg-gray-100 text-primary' : 'text-gray-700 hover:bg-gray-50'
                      }`}
                    >
                      {c.name}
                      <ChevronDown className="h-3.5 w-3.5 -rotate-90 text-gray-300" />
                    </button>
                  ))}
                </div>
                {/* Products panel */}
                <div className="flex-1 p-4 max-h-[460px] overflow-y-auto">
                  {megaCat ? (
                    <>
                      <div className="flex items-center justify-between mb-3">
                        <h3 className="font-bold text-gray-900">{categories.find((c) => c.slug === megaCat)?.name}</h3>
                        <Link to={`/category/${megaCat}`} onClick={() => setCatsOpen(false)} className="text-xs font-semibold text-primary hover:underline">{t('nav.viewAll')}</Link>
                      </div>
                      {megaLoading ? (
                        <div className="grid grid-cols-3 gap-3">
                          {Array.from({ length: 6 }).map((_, i) => <div key={i} className="aspect-square bg-gray-100 rounded-xl animate-pulse" />)}
                        </div>
                      ) : megaProducts.length === 0 ? (
                        <div className="text-sm text-gray-400 py-10 text-center">{t('nav.noProducts')}</div>
                      ) : (
                        <div className="grid grid-cols-3 gap-3">
                          {megaProducts.slice(0, 9).map((p) => (
                            <Link
                              key={p._id}
                              to={`/product/${p.slug}`}
                              onClick={() => { setCatsOpen(false); setMegaCat(null) }}
                              className="group rounded-xl border border-gray-100 hover:border-gray-300 hover:shadow-md transition-all overflow-hidden"
                            >
                              <div className="aspect-square bg-gray-50 overflow-hidden">
                                <img src={imgUrl(p.images?.[0])} alt={p.name} loading="lazy" className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300" />
                              </div>
                              <div className="p-2">
                                <div className="text-[11px] font-medium text-gray-700 line-clamp-2 leading-tight group-hover:text-primary">{p.name}</div>
                                <div className="text-xs font-extrabold text-gray-900 mt-1">৳{(p.discountPrice || p.price).toLocaleString()}</div>
                              </div>
                            </Link>
                          ))}
                        </div>
                      )}
                    </>
                  ) : (
                    <div className="text-sm text-gray-400 py-16 text-center">{t('nav.hoverCategory')}</div>
                  )}
                </div>
              </div>
            )}
          </div>

          {/* Main links */}
          <div className="hidden lg:flex items-center text-sm font-medium shrink-0">
            {[
              ['/', 'nav.home'],
              ['/products', 'nav.shop'],
              ['/products?featured=true', 'nav.offers'],
              ['/products?isNew=true', 'nav.new'],
              ['/track-order', 'nav.trackOrder'],
            ].map(([to, key]) => (
              <NavLink
                key={to}
                to={to}
                end={to === '/'}
                className={({ isActive }) =>
                  `px-4 py-3 hover:bg-primary-dark transition-colors whitespace-nowrap ${isActive ? 'bg-primary-dark' : ''}`
                }
              >
                {t(key)}
              </NavLink>
            ))}
          </div>

          {/* Mega menu panel — products of hovered category (inline nav) */}
          {megaCat && !catsOpen && (
            <div className="hidden lg:block absolute right-0 top-full w-[680px] bg-white text-gray-800 rounded-b-2xl shadow-2xl border border-gray-100">
              <div className="flex items-center justify-between px-5 pt-4 pb-2">
                <h3 className="font-bold text-gray-900">
                  {categories.find((c) => c.slug === megaCat)?.name}
                </h3>
                <Link to={`/category/${megaCat}`} className="text-xs font-semibold text-primary hover:underline">{t('nav.viewAll')}</Link>
              </div>
              <div className="px-5 pb-5 max-h-[440px] overflow-y-auto">
                {megaLoading ? (
                  <div className="grid grid-cols-4 gap-3">
                    {Array.from({ length: 8 }).map((_, i) => <div key={i} className="aspect-square bg-gray-100 rounded-xl animate-pulse" />)}
                  </div>
                ) : megaProducts.length === 0 ? (
                  <div className="text-sm text-gray-400 py-8 text-center">{t('nav.noProductsCategory')}</div>
                ) : (
                  <div className="grid grid-cols-4 gap-3">
                    {megaProducts.map((p) => (
                      <Link
                        key={p._id}
                        to={`/product/${p.slug}`}
                        onClick={() => setMegaCat(null)}
                        className="group rounded-xl border border-gray-100 hover:border-gray-300 hover:shadow-md transition-all overflow-hidden"
                      >
                        <div className="aspect-square bg-gray-50 overflow-hidden">
                          <img src={imgUrl(p.images?.[0])} alt={p.name} loading="lazy" className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300" />
                        </div>
                        <div className="p-2">
                          <div className="text-[11px] font-medium text-gray-700 line-clamp-2 leading-tight group-hover:text-primary">{p.name}</div>
                          <div className="text-xs font-extrabold text-gray-900 mt-1">৳{(p.discountPrice || p.price).toLocaleString()}</div>
                        </div>
                      </Link>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}

          {/* Mobile nav links */}
          {mobileNav && (
            <div className="lg:hidden absolute left-0 right-0 top-full bg-white text-gray-800 shadow-2xl border-t border-gray-100 max-h-[70vh] overflow-y-auto z-50">
              <div className="p-3">
                <div className="text-xs font-bold text-gray-400 uppercase px-3 py-2">{t('nav.categories')}</div>
                <Link to="/products" onClick={() => setMobileNav(false)} className="flex items-center gap-3 px-3 py-2.5 rounded-lg hover:bg-gray-100 font-semibold text-primary">
                  <ShoppingCart className="h-4 w-4" /> {t('nav.allProducts')}
                </Link>
                {categories.map((c) => (
                  <Link
                    key={c._id}
                    to={`/category/${c.slug}`}
                    onClick={() => setMobileNav(false)}
                    className="flex items-center gap-3 px-3 py-2.5 rounded-lg hover:bg-gray-100"
                  >
                    <div className="w-9 h-9 rounded-lg overflow-hidden bg-gray-100 shrink-0 border border-gray-200">
                      {c.image ? (
                        <img src={c.image} alt={c.name} className="w-full h-full object-cover" />
                      ) : (
                        <div className="w-full h-full flex items-center justify-center text-primary">
                          <CategoryIcon slug={c.slug} className="h-4 w-4" />
                        </div>
                      )}
                    </div>
                    <span className="text-sm font-medium">{c.name}</span>
                  </Link>
                ))}
                <div className="border-t border-gray-100 mt-2 pt-2">
                  {[
                    ['/', 'nav.home'],
                    ['/products?featured=true', 'nav.offers'],
                    ['/products?isNew=true', 'nav.newArrivals'],
                    ['/track-order', 'nav.trackOrder'],
                  ].map(([to, key]) => (
                    <NavLink
                      key={to}
                      to={to}
                      end={to === '/'}
                      onClick={() => setMobileNav(false)}
                      className="block px-3 py-2.5 rounded-lg hover:bg-gray-100 text-sm font-medium"
                    >
                      {t(key)}
                    </NavLink>
                  ))}
                </div>
              </div>
            </div>
          )}
        </div>
      </nav>
    </header>
  )
}
