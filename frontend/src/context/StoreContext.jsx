import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react'
import api, { imgUrl } from '../api'
import { trackEvent, initPixel } from '../components/MetaPixel'

const StoreContext = createContext(null)

// Shown until the live settings arrive (and kept if the API is unreachable)
export const DEFAULT_SITE = {
  siteName: 'ShopBD',
  tagline: 'Everyday shopping, delivered across Bangladesh',
  logoUrl: '',
  faviconUrl: '',
  seo: { title: 'ShopBD — Online Shopping in Bangladesh', description: '' },
  announcement: { enabled: true, text: 'Free delivery on orders over ৳2,000', link: '/products' },
  contact: { phone: '', email: '', whatsapp: '', address: '', hours: '' },
  social: { facebook: '', instagram: '', youtube: '', tiktok: '' },
  delivery: { inside: 60, outside: 100, freeThreshold: 2000, insideLabel: 'Inside Dhaka', outsideLabel: 'Outside Dhaka', insideEta: '1–2 days', outsideEta: '3–5 days' },
  payments: { cod: true, bkash: false, nagad: false },
  home: { sections: [], heroTitle: '', heroText: '', heroCta: 'Start shopping' },
  promises: [
    { title: 'Cash on delivery', text: 'Pay when your order arrives' },
    { title: '7-day returns', text: 'Changed your mind? Send it back' },
    { title: '100% genuine', text: 'Sourced from official distributors' },
    { title: 'Fast delivery', text: '1–2 days inside Dhaka' },
  ],
  footer: { about: 'ShopBD is an online store for genuine everyday products, delivered across Bangladesh with cash on delivery.' },
  pages: [],
  metaPixelId: '',
}

const readJSON = (key, fallback) => {
  try {
    const v = JSON.parse(localStorage.getItem(key))
    return v ?? fallback
  } catch {
    return fallback
  }
}

export const cartKeyOf = (i) => i._id + '|' + (i.variation || '')
export const unitPrice = (p) => (p.discountPrice > 0 ? p.discountPrice : p.price)

export function StoreProvider({ children }) {
  const [user, setUser] = useState(null)
  const [authReady, setAuthReady] = useState(() => !localStorage.getItem('token'))
  const [cart, setCart] = useState(() => readJSON('cart', []))
  const [wishlist, setWishlist] = useState(() => readJSON('wishlist', []))
  const [categories, setCategories] = useState(() => readJSON('cache.categories', []))
  const [toasts, setToasts] = useState([])
  const [cartOpen, setCartOpen] = useState(false)
  const [content, setContent] = useState(() => readJSON('cache.content', {}))
  const [site, setSite] = useState(() => ({ ...DEFAULT_SITE, ...readJSON('cache.site', {}) }))

  const logout = useCallback(() => {
    localStorage.removeItem('token')
    setUser(null)
  }, [])

  useEffect(() => {
    if (localStorage.getItem('token')) {
      api.get('/auth/me')
        .then((r) => setUser(r.data))
        .catch(() => logout())
        .finally(() => setAuthReady(true))
    }
    api.get('/categories').then((r) => {
      setCategories(r.data)
      localStorage.setItem('cache.categories', JSON.stringify(r.data))
    }).catch(() => {})
    api.get('/content').then((r) => {
      setContent(r.data || {})
      localStorage.setItem('cache.content', JSON.stringify(r.data || {}))
    }).catch(() => {})
    api.get('/settings/public').then((r) => {
      const next = { ...DEFAULT_SITE, ...(r.data || {}) }
      setSite(next)
      // Never cache inline images: they would bloat storage
      const slim = { ...next, logoUrl: next.logoUrl?.startsWith('data:') ? '' : next.logoUrl, faviconUrl: next.faviconUrl?.startsWith('data:') ? '' : next.faviconUrl }
      localStorage.setItem('cache.site', JSON.stringify(slim))
    }).catch(() => {})
  }, [logout])

  // Favicon, title and pixel follow the settings
  useEffect(() => {
    if (site.faviconUrl) {
      let link = document.querySelector("link[rel='icon']")
      if (!link) {
        link = document.createElement('link')
        link.rel = 'icon'
        document.head.appendChild(link)
      }
      link.href = imgUrl(site.faviconUrl)
    }
    if (site.metaPixelId) initPixel(site.metaPixelId)
  }, [site.faviconUrl, site.metaPixelId])

  useEffect(() => localStorage.setItem('cart', JSON.stringify(cart)), [cart])
  useEffect(() => localStorage.setItem('wishlist', JSON.stringify(wishlist)), [wishlist])

  const saveContent = useCallback(async (key, value) => {
    setContent((c) => ({ ...c, [key]: value }))
    try { await api.put(`/content/${encodeURIComponent(key)}`, { value }) } catch {}
  }, [])

  const login = useCallback((token, userData) => {
    localStorage.setItem('token', token)
    setUser(userData)
  }, [])

  const showToast = useCallback((message, type = 'success') => {
    const id = Date.now() + Math.random()
    setToasts((t) => [...t, { id, message, type }])
    setTimeout(() => setToasts((t) => t.filter((x) => x.id !== id)), 3200)
  }, [])

  const addToCart = useCallback((product, qty = 1, variation = '', openDrawer = true) => {
    const key = product._id + '|' + variation
    // Keep only what the cart needs, not the whole product document
    const slim = {
      _id: product._id, name: product.name, slug: product.slug, images: (product.images || []).slice(0, 1),
      price: product.price, discountPrice: product.discountPrice || 0, stock: product.stock, brand: product.brand || '',
    }
    setCart((prev) => {
      const ex = prev.find((i) => cartKeyOf(i) === key)
      const max = Math.min(99, product.stock || 99)
      if (ex) return prev.map((i) => (cartKeyOf(i) === key ? { ...i, qty: Math.min(max, i.qty + qty) } : i))
      return [...prev, { ...slim, qty: Math.min(max, qty), variation }]
    })
    if (openDrawer) setCartOpen(true)
    else showToast(`Added to cart`)
    trackEvent('AddToCart', { content_name: product.name, value: unitPrice(product), currency: 'BDT' })
  }, [showToast])

  const updateQty = useCallback((key, qty) =>
    setCart((prev) =>
      qty <= 0
        ? prev.filter((i) => cartKeyOf(i) !== key)
        : prev.map((i) => (cartKeyOf(i) === key ? { ...i, qty: Math.min(99, i.stock || 99, qty) } : i))
    ), [])
  const removeFromCart = useCallback((key) => setCart((prev) => prev.filter((i) => cartKeyOf(i) !== key)), [])
  const clearCart = useCallback(() => setCart([]), [])

  const toggleWishlist = useCallback((product) => {
    const has = wishlist.some((p) => p._id === product._id)
    showToast(has ? 'Removed from wishlist' : 'Saved to wishlist', 'neutral')
    if (!has) trackEvent('AddToWishlist', { content_name: product.name, value: unitPrice(product), currency: 'BDT' })
    setWishlist((prev) =>
      has
        ? prev.filter((p) => p._id !== product._id)
        : [...prev, { _id: product._id, name: product.name, slug: product.slug, images: (product.images || []).slice(0, 1), price: product.price, discountPrice: product.discountPrice || 0, stock: product.stock, brand: product.brand || '', rating: product.rating, numReviews: product.numReviews }]
    )
  }, [showToast, wishlist])
  const inWishlist = useCallback((id) => wishlist.some((p) => p._id === id), [wishlist])

  const cartCount = cart.reduce((s, i) => s + i.qty, 0)
  const cartTotal = cart.reduce((s, i) => s + unitPrice(i) * i.qty, 0)

  // Delivery charge for a subtotal and zone, from admin settings
  const deliveryFor = useCallback((subtotal, zone = 'inside') => {
    const d = site.delivery || DEFAULT_SITE.delivery
    if (d.freeThreshold > 0 && subtotal >= d.freeThreshold) return 0
    return zone === 'outside' ? d.outside : d.inside
  }, [site.delivery])

  const value = useMemo(
    () => ({
      user, setUser, login, logout, authReady,
      cart, addToCart, updateQty, removeFromCart, clearCart, cartCount, cartTotal, cartKey: cartKeyOf, deliveryFor,
      wishlist, toggleWishlist, inWishlist,
      categories, setCategories, toasts, showToast, cartOpen, setCartOpen,
      content, saveContent,
      site, setSite,
      settings: site, setSettings: setSite, // older name
    }),
    [user, login, logout, authReady, cart, addToCart, updateQty, removeFromCart, clearCart, cartCount, cartTotal, deliveryFor,
      wishlist, toggleWishlist, inWishlist, categories, toasts, showToast, cartOpen, content, saveContent, site]
  )

  return <StoreContext.Provider value={value}>{children}</StoreContext.Provider>
}

export const useStore = () => useContext(StoreContext)
