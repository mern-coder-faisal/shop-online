import { useState } from 'react'
import api, { imgUrl } from '../api'
import { PackageSearch, Phone, Hash, CheckCircle2, Truck, Package, Home, XCircle, MapPin, Banknote } from 'lucide-react'

const STEPS = [
  { key: 'pending', label: 'Placed', icon: Package },
  { key: 'confirmed', label: 'Confirmed', icon: CheckCircle2 },
  { key: 'processing', label: 'Processing', icon: PackageSearch },
  { key: 'shipped', label: 'Shipped', icon: Truck },
  { key: 'delivered', label: 'Delivered', icon: Home },
]

export default function TrackOrder() {
  const [tab, setTab] = useState('phone')
  const [value, setValue] = useState('')
  const [orders, setOrders] = useState([])
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  const track = async (e) => {
    e.preventDefault()
    setError('')
    setOrders([])
    if (!value.trim()) return
    setLoading(true)
    try {
      const url = tab === 'phone' ? `/orders/track/phone/${encodeURIComponent(value.trim())}` : `/orders/track/${value.trim()}`
      const { data } = await api.get(url)
      setOrders(Array.isArray(data) ? data : [data])
    } catch {
      setError(tab === 'phone' ? 'এই নম্বরে কোনো অর্ডার পাওয়া যায়নি।' : 'অর্ডার পাওয়া যায়নি। সঠিক Order ID দিন।')
    } finally {
      setLoading(false)
    }
  }

  const statusIdx = (status) => STEPS.findIndex((s) => s.key === status)

  return (
    <div className="max-w-3xl mx-auto px-4 py-8 pb-24 lg:pb-8">
      {/* Search card */}
      <div className="bg-white rounded-3xl border border-gray-200/80 shadow-sm p-6 sm:p-8">
        <div className="text-center mb-6">
          <div className="w-16 h-16 mx-auto rounded-2xl bg-gray-900 text-white flex items-center justify-center mb-3">
            <PackageSearch className="h-8 w-8" />
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-gray-900">Track Your Order</h1>
          <p className="text-sm text-gray-500 mt-1">ফোন নম্বর বা Order ID দিয়ে আপনার প্যাকেজের অবস্থা দেখুন</p>
        </div>

        {/* Tabs */}
        <div className="flex bg-gray-100 rounded-xl p-1 mb-5 max-w-sm mx-auto">
          {[
            ['phone', 'ফোন নম্বর', <Phone key="p" className="h-4 w-4" />],
            ['id', 'Order ID', <Hash key="h" className="h-4 w-4" />],
          ].map(([t, label, icon]) => (
            <button
              key={t}
              onClick={() => { setTab(t); setValue(''); setOrders([]); setError('') }}
              className={`flex-1 flex items-center justify-center gap-1.5 py-2.5 rounded-lg text-sm font-semibold transition-all ${tab === t ? 'bg-white text-gray-900 shadow-sm' : 'text-gray-500 hover:text-gray-700'}`}
            >
              {icon}{label}
            </button>
          ))}
        </div>

        <form onSubmit={track} className="flex gap-2 max-w-md mx-auto">
          <input
            value={value}
            onChange={(e) => setValue(e.target.value)}
            placeholder={tab === 'phone' ? '01XXXXXXXXX' : 'ORDXXXXX'}
            className="flex-1 border border-gray-300 rounded-xl px-4 py-3 text-sm outline-none focus:border-gray-900 focus:ring-2 focus:ring-gray-900/10 transition-all"
          />
          <button
            disabled={loading}
            className="bg-gray-900 hover:bg-black text-white px-6 rounded-xl font-bold text-sm transition-all disabled:bg-gray-400 active:scale-95"
          >
            {loading ? 'খুঁজছি...' : 'Track'}
          </button>
        </form>
        {error && <div className="mt-3 text-sm text-gray-800 text-center bg-gray-100 rounded-xl py-2.5 px-4">{error}</div>}
      </div>

      {/* Results */}
      {orders.map((order) => {
        const idx = statusIdx(order.status)
        const cancelled = order.status === 'cancelled'
        return (
          <div key={order._id} className="bg-white rounded-3xl border border-gray-200/80 shadow-sm p-6 sm:p-8 mt-5">
            <div className="flex flex-wrap justify-between items-start gap-3 mb-6">
              <div>
                <div className="font-extrabold text-gray-900 text-lg">{order.orderId}</div>
                <div className="text-xs text-gray-400 mt-0.5">{new Date(order.createdAt).toLocaleString('en-BD')}</div>
                <div className="flex items-center gap-1.5 text-xs text-gray-500 mt-1.5">
                  <MapPin className="h-3.5 w-3.5" /> {order.shippingAddress?.area}, {order.shippingAddress?.city}
                </div>
              </div>
              <span className={`font-bold px-4 py-1.5 rounded-full text-sm ${cancelled ? 'bg-gray-100 text-gray-600' : 'bg-gray-900 text-white'}`}>
                {cancelled ? 'CANCELLED' : order.status.toUpperCase()}
              </span>
            </div>

            {/* Progress */}
            {!cancelled ? (
              <div className="mb-6">
                <div className="flex items-start">
                  {STEPS.map((s, i) => {
                    const done = i <= idx
                    const current = i === idx
                    return (
                      <div key={s.key} className="flex-1 flex flex-col items-center relative">
                        {i > 0 && (
                          <div className={`absolute top-5 right-1/2 w-full h-1 -z-0 ${i <= idx ? 'bg-gray-900' : 'bg-gray-200'}`} />
                        )}
                        <div className={`relative z-10 w-10 h-10 rounded-full flex items-center justify-center border-2 transition-all ${
                          done ? 'bg-gray-900 border-gray-900 text-white' : 'bg-white border-gray-300 text-gray-400'
                        } ${current ? 'ring-4 ring-gray-900/10 scale-110' : ''}`}>
                          <s.icon className="h-4.5 w-4.5 h-5 w-5" />
                        </div>
                        <span className={`text-[10px] mt-2 font-semibold text-center leading-tight ${done ? 'text-gray-900' : 'text-gray-400'}`}>
                          {s.label}
                        </span>
                      </div>
                    )
                  })}
                </div>
              </div>
            ) : (
              <div className="mb-6 flex items-center gap-2 bg-gray-100 rounded-xl p-4 text-sm text-gray-600">
                <XCircle className="h-5 w-5 text-gray-500" /> এই অর্ডারটি বাতিল করা হয়েছে।
              </div>
            )}

            {/* Items */}
            <div className="border-t border-gray-100 pt-4 space-y-3">
              {order.items.map((it, i) => (
                <div key={i} className="flex items-center gap-3">
                  {it.image && (
                    <img src={imgUrl(it.image)} alt="" className="w-12 h-12 rounded-lg object-cover bg-gray-100" />
                  )}
                  <div className="flex-1 min-w-0">
                    <div className="text-sm font-semibold text-gray-800 truncate">{it.name}</div>
                    <div className="text-xs text-gray-400">Qty: {it.qty}</div>
                  </div>
                  <div className="text-sm font-bold">৳{(it.price * it.qty).toLocaleString()}</div>
                </div>
              ))}
              <div className="flex justify-between items-center border-t border-gray-100 pt-3 mt-1">
                <span className="text-sm text-gray-500 flex items-center gap-1.5"><Banknote className="h-4 w-4" /> {order.paymentMethod?.toUpperCase()}</span>
                <div className="text-right">
                  <div className="text-xs text-gray-400">Total</div>
                  <div className="font-extrabold text-lg">৳{order.total.toLocaleString()}</div>
                </div>
              </div>
            </div>
          </div>
        )
      })}
    </div>
  )
}
