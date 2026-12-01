import { createContext, useContext, useEffect, useMemo, useState } from 'react'
import api from '../api'
import { trackEvent } from '../components/MetaPixel'
import { useLang } from '../i18n'

const StoreContext = createContext(null)

export function StoreProvider({ children }) {
  const { t } = useLang()
  const [user, setUser] = useState(null)
  const [cart, setCart] = useState(() => JSON.parse(localStorage.getItem('cart')) || [])
  const [wishlist, setWishlist] = useState(() => JSON.parse(localStorage.getItem('wishlist')) || [])
  const [categories, setCategories] = useState([])
  const [toasts, setToasts] = useState([])
  const [cartOpen, setCartOpen] = useState(false)
  const [content, setContent] = useState({})
  const [settings, setSettings] = useState({})

  useEffect(() => {
    const token = localStorage.getItem('token')
    if (token) {
      api.get('/auth/me').then((r) => setUser(r.data)).catch(() => logout())
    }
    api.get('/categories').then((r) => setCategories(r.data)).catch(() => {})
    api.get('/content').then((r) => setContent(r.data || {})).catch(() => {})
    api.get('/settings/public').then((r) => {
      setSettings(r.data || {})
      // Dynamic favicon from admin settings
      if (r.data?.faviconUrl) {
        let link = document.querySelector("link[rel='icon']")
        if (!link) {
          link = document.createElement('link')
          link.rel = 'icon'
          document.head.appendChild(link)
        }
        link.href = r.data.faviconUrl.startsWith('http') ? r.data.faviconUrl : `${import.meta.env.VITE_API_URL || ''}${r.data.faviconUrl}`
      }
    }).catch(() => {})
  }, [])

  const saveContent = async (key, value) => {
    setContent((c) => ({ ...c, [key]: value }))
    try { await api.put(`/content/${encodeURIComponent(key)}`, { value }) } catch {}
  }

  useEffect(() => localStorage.setItem('cart', JSON.stringify(cart)), [cart])
  useEffect(() => localStorage.setItem('wishlist', JSON.stringify(wishlist)), [wishlist])

  const login = (token, userData) => {
    localStorage.setItem('token', token)
    setUser(userData)
  }
  const logout = () => {
    localStorage.removeItem('token')
    setUser(null)
  }

  const showToast = (message) => {
    const id = Date.now() + Math.random()
    setToasts((t) => [...t, { id, message }])
    setTimeout(() => setToasts((t) => t.filter((x) => x.id !== id)), 3000)
  }

  const addToCart = (product, qty = 1, variation = '', openDrawer = true) => {
    const key = product._id + '|' + variation
    setCart((prev) => {
      const ex = prev.find((i) => (i._id + '|' + (i.variation || '')) === key)
      if (ex) return prev.map((i) => ((i._id + '|' + (i.variation || '')) === key ? { ...i, qty: i.qty + qty } : i))
      return [...prev, { ...product, qty, variation }]
    })
    showToast(t('toast.addedToCartNamed', { name: product.name }))
    if (openDrawer) setCartOpen(true)
    trackEvent('AddToCart', { content_name: product.name, value: product.discountPrice || product.price, currency: 'BDT' })
  }
  const updateQty = (key, qty) =>
    setCart((prev) =>
      qty <= 0
        ? prev.filter((i) => i._id + '|' + (i.variation || '') !== key)
        : prev.map((i) => (i._id + '|' + (i.variation || '') === key ? { ...i, qty } : i))
    )
  const removeFromCart = (key) => setCart((prev) => prev.filter((i) => i._id + '|' + (i.variation || '') !== key))
  const clearCart = () => setCart([])

  const toggleWishlist = (product) =>
    setWishlist((prev) =>
      prev.some((p) => p._id === product._id)
        ? prev.filter((p) => p._id !== product._id)
        : [...prev, product]
    )
  const inWishlist = (id) => wishlist.some((p) => p._id === id)

  const cartKey = (i) => i._id + '|' + (i.variation || '')
  const cartCount = cart.reduce((s, i) => s + i.qty, 0)
  const cartTotal = cart.reduce((s, i) => {
    const p = i.discountPrice || i.price
    return s + p * i.qty
  }, 0)

  const value = useMemo(
    () => ({
      user, login, logout,
      cart, addToCart, updateQty, removeFromCart, clearCart, cartCount, cartTotal, cartKey,
      wishlist, toggleWishlist, inWishlist,
      categories, toasts, showToast, cartOpen, setCartOpen,
      content, saveContent,
      settings, setSettings,
    }),
    [user, cart, wishlist, categories, toasts, cartOpen, content, settings]
  )

  return <StoreContext.Provider value={value}>{children}</StoreContext.Provider>
}

export const useStore = () => useContext(StoreContext)
