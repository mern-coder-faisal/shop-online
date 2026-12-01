import { useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { useNavigate } from 'react-router-dom'
import { X, Zap, Phone, User, MapPin, Package, CreditCard, Banknote } from 'lucide-react'
import api, { imgUrl } from '../api'
import { useStore } from '../context/StoreContext'
import { cleanPhone, isValidBDPhone, getOperator } from '../lib/phone'
import { useLang } from '../i18n'

export default function QuickOrder({ product, open, onClose }) {
  const { user, addToCart, removeFromCart, updateQty, cart, login } = useStore()
  const { t } = useLang()
  const navigate = useNavigate()
  const [form, setForm] = useState({ name: '', phone: '', address: '', zone: 'inside' })
  const [ship, setShip] = useState({ inside: 60, outside: 100 })
  const [payment, setPayment] = useState('cod')
  const [loading, setLoading] = useState(false)

  useEffect(() => {
    api.get('/settings/public').then((r) => setShip({ inside: r.data.deliveryInside || 60, outside: r.data.deliveryOutside || 100 })).catch(() => {})
  }, [])

  const addedRef = useRef(false)
  const prevQtyRef = useRef(0)
  useEffect(() => {
    if (open && product) {
      const key = `${product._id}|`
      const existing = cart.find((i) => i._id + '|' + (i.variation || '') === key)
      prevQtyRef.current = existing?.qty || 0
      if (!addedRef.current) {
        addedRef.current = true
        addToCart(product, 1, '', false)
      }
      setForm({ name: user?.name || '', phone: user?.phone || '', address: '', zone: 'inside' })
    } else {
      addedRef.current = false
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, product?._id])

  const handleClose = () => {
    if (product) {
      const key = `${product._id}|`
      if (prevQtyRef.current > 0) updateQty(key, prevQtyRef.current)
      else removeFromCart(key)
    }
    onClose()
  }

  // Capture lead as soon as phone is entered (even without order)
  const capturedRef = useRef('')
  useEffect(() => {
    const digits = cleanPhone(form.phone)
    if (isValidBDPhone(digits) && product) {
      const capKey = digits + '|' + product._id
      if (capturedRef.current !== capKey) {
        capturedRef.current = capKey
        api.post('/leads', {
          phone: digits, name: form.name,
          items: [{ name: product.name, slug: product.slug, link: `/product/${product.slug}`, image: product.images?.[0] || '', price: product.discountPrice || product.price, qty: 1, variation: '' }],
          total: product.discountPrice || product.price, source: 'quick-order',
        }).catch(() => {})
      }
    }
  }, [form.phone, form.name, product])

  if (!open || !product) return null
  const price = product.discountPrice || product.price
  const zoneCharge = form.zone === 'outside' ? ship.outside : ship.inside
  const shipping = price >= 2000 ? 0 : zoneCharge
  const total = price + shipping

  const submit = async (e) => {
    e.preventDefault()
    setLoading(true)
    try {
      const price = product.discountPrice || product.price
      await api.post('/leads', {
        phone: form.phone,
        name: form.name,
        items: [{ name: product.name, slug: product.slug, link: `/product/${product.slug}`, image: product.images?.[0] || '', price, qty: 1, variation: '' }],
        total: price,
        documents: [],
        source: 'quick-order',
      })
      // Same system as checkout — real order, guest account auto-created
      const { data } = await api.post('/orders', {
        items: [{ product: product._id, qty: 1 }],
        shippingAddress: {
          name: form.name,
          phone: cleanPhone(form.phone),
          address: form.address,
          zone: form.zone,
        },
        paymentMethod: payment,
      })
      if (data.token && data.user) login(data.token, data.user)
      sessionStorage.setItem('guestWelcome', '1')
      removeFromCart(`${product._id}|`)
      onClose()
      navigate(`/order-success/${data.orderId}`)
    } catch (err) {
      alert(err.response?.data?.message || t('quick.error'))
    } finally {
      setLoading(false)
    }
  }

  const inp = 'w-full border border-gray-300 rounded-xl px-4 py-3 text-sm outline-none focus:border-gray-900 focus:ring-2 focus:ring-gray-900/10 transition-all'

  return createPortal(
    <div className="fixed inset-0 z-[95] flex items-end sm:items-center justify-center">
      <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" onClick={handleClose} />
      <div className="relative bg-white w-full sm:max-w-lg rounded-t-3xl sm:rounded-3xl shadow-2xl max-h-[92vh] overflow-y-auto animate-[slideUp_.3s_ease-out]">
        <div className="sticky top-0 bg-white border-b border-gray-100 px-5 py-4 flex items-center justify-between rounded-t-3xl z-10">
          <h2 className="font-extrabold text-gray-900 flex items-center gap-2">
            <Zap className="h-5 w-5 text-gray-900" /> {t('quick.title')}
          </h2>
          <button onClick={handleClose} className="p-2 rounded-full hover:bg-gray-100"><X className="h-5 w-5" /></button>
        </div>

        {(
          <form onSubmit={submit} className="p-5 space-y-4">
            {/* Product summary */}
            <div className="flex gap-3 bg-gray-50 rounded-2xl p-3 border border-gray-100">
              <img src={imgUrl(product.images?.[0])} alt="" className="w-16 h-16 rounded-xl object-cover bg-white" />
              <div className="flex-1 min-w-0">
                <div className="text-sm font-bold text-gray-900 line-clamp-1">{product.name}</div>
                <div className="text-xs text-gray-400">{t('quick.qtyAdded')}</div>
                <div className="font-extrabold text-gray-900 mt-1">৳{price.toLocaleString()}</div>
              </div>
            </div>

            {/* Order summary — price + delivery */}
            <div className="bg-gray-50 rounded-2xl border border-gray-100 p-3.5 space-y-1.5 text-sm">
              <div className="flex justify-between text-gray-600"><span>{t('quick.subtotal')}</span><span>৳{price.toLocaleString()}</span></div>
              <div className="flex justify-between text-gray-600">
                <span>{t('quick.delivery')} ({form.zone === 'outside' ? t('quick.outsideDhaka') : t('quick.insideDhaka')})</span>
                <span>{shipping === 0 ? t('common.free') : `৳${shipping}`}</span>
              </div>
              <div className="flex justify-between font-extrabold text-gray-900 border-t border-gray-200 pt-1.5">
                <span>{t('cart.total')}</span><span>৳{total.toLocaleString()}</span>
              </div>
            </div>

            <div>
              <label className="text-xs font-bold text-gray-500 uppercase tracking-wide flex items-center gap-1 mb-1.5"><User className="h-3.5 w-3.5" /> {t('quick.name')}</label>
              <input required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder={t('quick.yourName')} className={inp} />
            </div>
            <div>
              <label className="text-xs font-bold text-gray-500 uppercase tracking-wide flex items-center gap-1 mb-1.5"><Phone className="h-3.5 w-3.5" /> {t('quick.phone')}</label>
              <input required value={form.phone} inputMode="numeric" maxLength={11} onChange={(e) => setForm({ ...form, phone: cleanPhone(e.target.value) })} placeholder="01XXXXXXXXX" className={inp} />
              {isValidBDPhone(cleanPhone(form.phone)) && (
                <div className="text-[11px] font-semibold text-emerald-600 mt-1">{getOperator(cleanPhone(form.phone))} number ✓</div>
              )}
            </div>
            <div>
              <label className="text-xs font-bold text-gray-500 uppercase tracking-wide flex items-center gap-1 mb-1.5"><MapPin className="h-3.5 w-3.5" /> {t('quick.fullAddress')}</label>
              <input required value={form.address} onChange={(e) => setForm({ ...form, address: e.target.value })} placeholder={t('quick.addressPlaceholder')} className={inp} />
            </div>
            <div>
              <label className="text-xs font-bold text-gray-500 uppercase tracking-wide flex items-center gap-1 mb-1.5"><Package className="h-3.5 w-3.5" /> {t('quick.deliveryZone')}</label>
              <div className="grid grid-cols-2 gap-2">
                {[
                  ['outside', t('quick.outsideDhaka'), `৳${ship.outside}`],
                  ['inside', t('quick.insideDhaka'), `৳${ship.inside}`],
                ].map(([z, label, price]) => (
                  <label key={z} className={`flex flex-col items-center gap-0.5 border-2 rounded-xl p-3 cursor-pointer transition-all text-center ${form.zone === z ? 'border-gray-900 bg-gray-50' : 'border-gray-200 hover:border-gray-400'}`}>
                    <input type="radio" name="qo-zone" checked={form.zone === z} onChange={() => setForm({ ...form, zone: z })} className="hidden" />
                    <span className="text-xs font-bold text-gray-900">{label}</span>
                    <span className="text-sm font-extrabold text-gray-900">{price}</span>
                  </label>
                ))}
              </div>
            </div>

            {/* Payment method — same as checkout */}
            <div>
              <label className="text-xs font-bold text-gray-500 uppercase tracking-wide flex items-center gap-1 mb-1.5"><CreditCard className="h-3.5 w-3.5" /> {t('quick.paymentMethod')}</label>
              <div className="space-y-2">
                {[
                  ['cod', t('quick.cod'), <Banknote key="b" className="h-4 w-4" />],
                  ['bkash', t('quick.bkash'), <CreditCard key="k" className="h-4 w-4" />],
                  ['nagad', t('quick.nagad'), <CreditCard key="n" className="h-4 w-4" />],
                ].map(([val, label, icon]) => (
                  <label key={val} className={`flex items-center gap-3 border rounded-xl p-3 cursor-pointer transition-all ${payment === val ? 'border-gray-900 bg-gray-50' : 'border-gray-200'} ${val !== 'cod' ? 'opacity-60' : ''}`}>
                    <input type="radio" name="qo-pay" value={val} checked={payment === val} onChange={() => setPayment(val)} disabled={val !== 'cod'} className="accent-gray-900" />
                    <span className="text-gray-700">{icon}</span>
                    <span className="text-sm font-medium text-gray-800">{label}</span>
                  </label>
                ))}
              </div>
            </div>

            <button type="submit" disabled={loading} className="w-full bg-primary hover:bg-primary-dark text-white font-extrabold py-4 rounded-2xl text-base transition-all disabled:bg-gray-400 active:scale-[0.98] flex items-center justify-center gap-2">
              <Zap className="h-5 w-5" /> {loading ? t('quick.processing') : t('quick.placeOrder', { total: total.toLocaleString() })}
            </button>
            <p className="text-[11px] text-gray-400 text-center"> {t('quick.secure')}</p>
          </form>
        )}
        <style>{`@keyframes slideUp { from { transform: translateY(40px); opacity: 0 } to { transform: none; opacity: 1 } }`}</style>
      </div>
    </div>,
    document.body
  )
}
