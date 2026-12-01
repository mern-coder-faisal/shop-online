import { useEffect, useRef, useState } from 'react'
import { useNavigate, Link } from 'react-router-dom'
import { Package, CreditCard, Lock, Banknote } from 'lucide-react'
import api, { imgUrl } from '../api'
import { useStore } from '../context/StoreContext'
import { trackEvent } from '../components/MetaPixel'
import { cleanPhone, isValidBDPhone, getOperator } from '../lib/phone'

export default function Checkout() {
  const { cart, cartTotal, clearCart, user, cartKey, login } = useStore()
  const navigate = useNavigate()
  const [form, setForm] = useState({
    name: user?.name || '',
    phone: user?.phone || '',
    address: '',
    zone: 'inside',
  })
  const [ship, setShip] = useState({ inside: 60, outside: 100 })
  const [payment, setPayment] = useState('cod')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    api.get('/settings/public').then((r) => setShip({ inside: r.data.deliveryInside || 60, outside: r.data.deliveryOutside || 100 })).catch(() => {})
  }, [])

  const zoneCharge = form.zone === 'outside' ? ship.outside : ship.inside
  const shipping = cartTotal >= 2000 ? 0 : zoneCharge
  const total = cartTotal + shipping

  if (!cart.length)
    return (
      <div className="max-w-3xl mx-auto px-4 py-20 text-center">
        <h1 className="text-2xl font-bold">কার্ট খালি</h1>
        <Link to="/products" className="inline-block mt-4 bg-primary text-white px-8 py-3 rounded-lg">কিনাকাটা করুন</Link>
      </div>
    )

  // Capture lead as soon as phone is entered (Google autofill er satheo)
  const capturedRef = useRef('')
  useEffect(() => {
    const digits = cleanPhone(form.phone)
    if (isValidBDPhone(digits) && cart.length) {
      const capKey = digits + '|' + cart.map((i) => i._id).join(',')
      if (capturedRef.current !== capKey) {
        capturedRef.current = capKey
        api.post('/leads', {
          phone: digits, name: form.name,
          items: cart.map((i) => ({ name: i.name + (i.variation ? ` (${i.variation})` : ''), slug: i.slug, link: `/product/${i.slug}`, image: i.images?.[0] || '', price: i.discountPrice || i.price, qty: i.qty, variation: i.variation || '' })),
          total: cartTotal + shipping, source: 'checkout',
        }).catch(() => {})
      }
    }
  }, [form.phone, form.name, cart, cartTotal])

  const submit = async (e) => {
    e.preventDefault()
    setError('')
    setLoading(true)
    trackEvent('InitiateCheckout', { value: total, currency: 'BDT' })
    try {
      // Capture lead with documents (phone number tracked)
      api.post('/leads', {
        phone: form.phone, name: form.name,
        items: cart.map((i) => ({ name: i.name + (i.variation ? ` (${i.variation})` : ''), slug: i.slug, link: `/product/${i.slug}`, image: i.images?.[0] || '', price: i.discountPrice || i.price, qty: i.qty, variation: i.variation || '' })),
        total, documents: [], source: 'checkout',
      }).catch(() => {})
      const { data } = await api.post('/orders', {
        items: cart.map((i) => ({ product: i._id, qty: i.qty, variation: i.variation || '' })),
        shippingAddress: form,
        paymentMethod: payment,
      })
      // Auto-login: backend returns token+user (guest account auto-created)
      if (data.token && data.user) login(data.token, data.user)
      clearCart()
      navigate(`/order-success/${data.orderId}`)
    } catch (err) {
      setError(err.response?.data?.message || 'Order failed. Please try again.')
    } finally {
      setLoading(false)
    }
  }

  const inp = 'w-full border border-gray-300 rounded-lg px-3 py-2.5 text-sm outline-none focus:border-primary'

  return (
    <div className="max-w-5xl mx-auto px-4 py-6 pb-24 lg:pb-6">
      <h1 className="text-2xl font-extrabold text-gray-900 mb-6">Checkout</h1>
      <form onSubmit={submit} className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 space-y-5">
          {/* Shipping */}
          <div className="bg-white rounded-2xl border border-gray-200/80 p-6">
            <h2 className="font-extrabold text-gray-900 mb-5 flex items-center gap-2"><Package className="h-5 w-5" /> Delivery Information</h2>
            <div className="space-y-4">
              <div>
                <label className="text-xs font-bold text-gray-500 uppercase tracking-wide mb-1.5 block">Full Name</label>
                <input required placeholder="আপনার নাম" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} className={inp} />
              </div>
              <div>
                <label className="text-xs font-bold text-gray-500 uppercase tracking-wide mb-1.5 block">Phone Number</label>
                <input required placeholder="01XXXXXXXXX" value={form.phone} inputMode="numeric" maxLength={11} onChange={(e) => setForm({ ...form, phone: cleanPhone(e.target.value) })} className={inp} />
                {isValidBDPhone(cleanPhone(form.phone)) && (
                  <div className="text-[11px] font-semibold text-emerald-600 mt-1">{getOperator(cleanPhone(form.phone))} number ✓</div>
                )}
              </div>
              <div>
                <label className="text-xs font-bold text-gray-500 uppercase tracking-wide mb-1.5 block">Full Address</label>
                <input required placeholder="House, Road, Block, Area, City" value={form.address} onChange={(e) => setForm({ ...form, address: e.target.value })} className={inp} />
              </div>
              <div>
                <label className="text-xs font-bold text-gray-500 uppercase tracking-wide mb-1.5 block">Delivery Zone</label>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {[
                    ['outside', 'ঢাকার বাইরে', `৳${ship.outside}`],
                    ['inside', 'ঢাকার ভিতরে', `৳${ship.inside}`],
                  ].map(([z, label, price]) => (
                    <label key={z} className={`flex items-center gap-3 border-2 rounded-xl p-4 cursor-pointer transition-all ${form.zone === z ? 'border-gray-900 bg-gray-50' : 'border-gray-200 hover:border-gray-400'}`}>
                      <input type="radio" name="zone" checked={form.zone === z} onChange={() => setForm({ ...form, zone: z })} className="accent-gray-900" />
                      <div className="font-bold text-sm text-gray-900">{label}</div>
                      <span className="ml-auto font-extrabold text-gray-900">{price}</span>
                    </label>
                  ))}
                </div>
              </div>
            </div>
          </div>

          {/* Payment */}
          <div className="bg-white rounded-lg border border-gray-100 p-5">
            <h2 className="font-bold text-gray-800 mb-4 flex items-center gap-2"><CreditCard className="h-5 w-5 text-primary" /> Payment Method</h2>
            <div className="space-y-2">
              {[
                ['cod', 'Cash on Delivery (COD) — পণ্য হাতে পেয়ে টাকা দিন', <Banknote key="b" className="h-4 w-4" />],
                ['bkash', 'bKash — coming soon', <CreditCard key="k" className="h-4 w-4" />],
                ['nagad', 'Nagad — coming soon', <CreditCard key="n" className="h-4 w-4" />],
              ].map(([val, label, icon]) => (
                <label key={val} className={`flex items-center gap-3 border rounded-lg p-3 cursor-pointer ${payment === val ? 'border-primary bg-gray-100' : 'border-gray-200'} ${val !== 'cod' ? 'opacity-60' : ''}`}>
                  <input type="radio" name="pay" value={val} checked={payment === val} onChange={() => setPayment(val)} disabled={val !== 'cod'} className="accent-primary" />
                  <span className="text-primary">{icon}</span>
                  <span className="text-sm font-medium">{label}</span>
                </label>
              ))}
            </div>
          </div>
        </div>

        {/* Summary */}
        <div className="bg-white rounded-lg border border-gray-100 p-5 h-fit">
          <h2 className="font-bold text-gray-800 mb-4">Order Summary</h2>
          <div className="max-h-64 overflow-y-auto space-y-2 mb-4">
            {cart.map((i) => {
              const p = i.discountPrice || i.price
              return (
                <div key={cartKey(i)} className="flex items-center gap-3">
                  <img src={imgUrl(i.images?.[0])} alt="" className="w-11 h-11 rounded-lg object-cover bg-gray-100 shrink-0" />
                  <div className="flex-1 min-w-0">
                    <div className="text-sm text-gray-700 truncate">{i.name}{i.variation ? ` (${i.variation})` : ''}</div>
                    <div className="text-xs text-gray-400">Qty {i.qty} × ৳{p.toLocaleString()}</div>
                  </div>
                  <span className="font-semibold text-sm shrink-0">৳{(p * i.qty).toLocaleString()}</span>
                </div>
              )
            })}
          </div>
          <div className="space-y-2 text-sm border-t border-gray-200 pt-3">
            <div className="flex justify-between"><span>Subtotal</span><span>৳{cartTotal.toLocaleString()}</span></div>
            <div className="flex justify-between"><span>Delivery ({form.zone === 'outside' ? 'ঢাকার বাইরে' : 'ঢাকার ভিতরে'})</span><span>{shipping === 0 ? 'FREE' : `৳${shipping}`}</span></div>
            <div className="flex justify-between font-bold text-base"><span>Total</span><span className="text-primary">৳{total.toLocaleString()}</span></div>
          </div>
          {error && <div className="mt-3 text-sm text-gray-700 bg-gray-100 p-2 rounded">{error}</div>}
          <button type="submit" disabled={loading} className="w-full mt-4 hover:bg-black bg-gray-900  disabled:bg-gray-400 text-white font-bold py-3 rounded-lg">
            {loading ? 'Placing Order...' : `Place Order — ৳${total.toLocaleString()}`}
          </button>
          <p className="text-xs text-gray-400 text-center mt-2 flex items-center justify-center gap-1"><Lock className="h-3 w-3" /> আপনার তথ্য নিরাপদে সংরক্ষিত</p>
        </div>
      </form>
    </div>
  )
}
