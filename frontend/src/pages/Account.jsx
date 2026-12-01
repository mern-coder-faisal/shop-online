import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import {
  Package, Heart, Truck, LogOut, ChevronRight, ShoppingBag,
  MapPin, ClipboardList, Search, Sparkles, LayoutDashboard, Mail, Lock,
} from 'lucide-react'
import api from '../api'
import { useStore } from '../context/StoreContext'
import { ProductGrid } from '../components/ProductCard'
import TrackOrder from './TrackOrder'

const statusStyle = {
  pending: 'bg-gray-100 text-gray-600',
  confirmed: 'bg-gray-200 text-gray-800',
  processing: 'bg-gray-100 text-gray-600',
  shipped: 'bg-gray-900 text-white',
  delivered: 'bg-gray-900 text-white',
  cancelled: 'bg-gray-100 text-gray-400 line-through',
}

function OrderCard({ o }) {
  return (
    <div className="bg-white rounded-2xl border border-gray-100 p-4 sm:p-5">
      <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
        <div>
          <span className="font-bold text-gray-800">{o.orderId}</span>
          <span className="text-xs text-gray-400 ml-3">{new Date(o.createdAt).toLocaleDateString('en-BD')}</span>
        </div>
        <span className={`text-[11px] font-bold px-3 py-1 rounded-full ${statusStyle[o.status] || statusStyle.pending}`}>
          {o.status?.toUpperCase()}
        </span>
      </div>
      <div className="flex flex-wrap gap-3">
        {o.items?.map((it, i) => (
          <div key={i} className="flex items-center gap-2 w-52">
            <div className="w-10 h-10 rounded-lg bg-gray-50 overflow-hidden shrink-0">
              {it.image && <img src={it.image} alt="" className="w-full h-full object-cover" />}
            </div>
            <div className="text-xs text-gray-600 truncate flex-1">{it.name} × {it.qty}</div>
          </div>
        ))}
      </div>
      <div className="mt-3 pt-3 border-t border-gray-100 flex justify-between text-sm">
        <span className="text-gray-500">{o.items?.length || 0} items • {(o.paymentMethod || '').toUpperCase()}</span>
        <span className="font-bold text-gray-900">৳{(o.total || 0).toLocaleString()}</span>
      </div>
    </div>
  )
}

export default function Account() {
  const { user, logout, wishlist, showToast } = useStore()
  const [orders, setOrders] = useState([])
  const [loading, setLoading] = useState(true)
  const [tab, setTab] = useState('overview')
  const [pw, setPw] = useState('')
  const [pw2, setPw2] = useState('')
  const [curPw, setCurPw] = useState('')
  const [pwSaving, setPwSaving] = useState(false)
  const navigate = useNavigate()

  useEffect(() => {
    if (!user) { setLoading(false); return }
    api.get('/orders/my').then((r) => setOrders(r.data)).catch(() => {}).finally(() => setLoading(false))
  }, [user])

  if (!user) {
    return (
      <div className="max-w-md mx-auto px-4 py-24 text-center">
        <div className="w-16 h-16 rounded-2xl bg-gray-100 flex items-center justify-center mx-auto mb-4">
          <ShoppingBag className="h-7 w-7 text-gray-400" />
        </div>
        <h1 className="text-xl font-extrabold text-gray-900">Login to view your dashboard</h1>
        <p className="text-sm text-gray-400 mt-1">আপনার অর্ডার, wishlist আর account settings দেখতে login করুন</p>
        <Link to="/login" className="inline-block mt-6 bg-gray-900 text-white font-bold px-8 py-3 rounded-xl hover:bg-black transition-colors">
          Login / Register
        </Link>
      </div>
    )
  }

  const totalSpent = orders.filter((o) => o.status !== 'cancelled').reduce((s, o) => s + (o.total || 0), 0)
  const activeOrders = orders.filter((o) => !['delivered', 'cancelled'].includes(o.status)).length
  const recent = orders.slice(0, 3)

  const stats = [
    { icon: Package, label: 'Total Orders', value: orders.length, sub: `${activeOrders} active` },
    { icon: Sparkles, label: 'Total Spent', value: `৳${totalSpent.toLocaleString()}`, sub: 'all time' },
    { icon: Heart, label: 'Wishlist', value: wishlist.length, sub: 'saved items' },
  ]

  const menu = [
    { id: 'overview', icon: LayoutDashboard, label: 'Overview' },
    { id: 'orders', icon: ClipboardList, label: 'My Orders', badge: orders.length },
    { id: 'wishlist', icon: Heart, label: 'Wishlist', badge: wishlist.length },
    { id: 'track', icon: Search, label: 'Track Order' },
    { id: 'security', icon: Lock, label: 'Security' },
  ]

  const savePassword = async (e) => {
    e.preventDefault()
    if (pw.length < 6) return showToast('Password must be at least 6 characters')
    if (pw !== pw2) return showToast('Passwords do not match')
    setPwSaving(true)
    try {
      await api.put('/auth/password', { password: pw, currentPassword: curPw || undefined })
      showToast('Password updated successfully!')
      setPw(''); setPw2(''); setCurPw('')
    } catch (err) {
      showToast(err.response?.data?.message || 'Failed to update password')
    } finally {
      setPwSaving(false)
    }
  }

  return (
    <div className="max-w-6xl mx-auto px-4 py-8 pb-24 lg:pb-8">
      {/* Greeting card */}
      <div className="rounded-3xl bg-gray-900 text-white p-6 sm:p-8 relative overflow-hidden mb-6">
        <div className="absolute -top-20 -right-20 w-64 h-64 rounded-full bg-white/5" />
        <div className="absolute -bottom-24 -left-16 w-72 h-72 rounded-full bg-white/5" />
        <div className="relative flex items-center gap-5">
          <div className="w-16 h-16 sm:w-20 sm:h-20 rounded-2xl bg-white text-gray-900 flex items-center justify-center text-2xl sm:text-3xl font-extrabold shrink-0">
            {user.name?.[0]?.toUpperCase() || 'U'}
          </div>
          <div className="min-w-0">
            <div className="text-xs font-bold tracking-[0.2em] uppercase text-gray-400 mb-1">My Account</div>
            <h1 className="text-xl sm:text-2xl font-extrabold truncate">Hello, {user.name}</h1>
            <div className="text-sm text-gray-400 mt-1 flex items-center gap-1.5 truncate">
              <Mail className="h-3.5 w-3.5 shrink-0" /> {user.email}
            </div>
          </div>
          <button
            onClick={() => { logout(); navigate('/') }}
            className="ml-auto shrink-0 flex items-center gap-2 bg-white/10 hover:bg-white/20 border border-white/20 text-white text-sm font-bold px-4 py-2.5 rounded-xl transition-colors"
          >
            <LogOut className="h-4 w-4" /> <span className="hidden sm:inline">Logout</span>
          </button>
        </div>
      </div>

      <div className="flex flex-col lg:flex-row gap-6">
        {/* Sidebar menu */}
        <aside className="lg:w-60 shrink-0">
          <div className="bg-white rounded-2xl border border-gray-100 p-2 lg:sticky lg:top-24">
            {menu.map((m) => (
              <button
                key={m.id}
                onClick={() => setTab(m.id)}
                className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-semibold transition-all ${
                  tab === m.id ? 'bg-gray-900 text-white' : 'text-gray-600 hover:bg-gray-50'
                }`}
              >
                <m.icon className="h-4.5 w-4.5 h-5 w-5 shrink-0" />
                <span className="flex-1 text-left">{m.label}</span>
                {m.badge > 0 && (
                  <span className={`text-[10px] font-bold rounded-full px-2 py-0.5 ${tab === m.id ? 'bg-white/20' : 'bg-gray-100 text-gray-500'}`}>
                    {m.badge}
                  </span>
                )}
              </button>
            ))}
          </div>
        </aside>

        {/* Content */}
        <div className="flex-1 min-w-0">
          {tab === 'overview' && (
            <div className="space-y-6">
              {/* Stats */}
              <div className="grid grid-cols-3 gap-3">
                {stats.map((s) => (
                  <div key={s.label} className="bg-white rounded-2xl border border-gray-100 p-4">
                    <s.icon className="h-5 w-5 text-gray-400 mb-2" />
                    <div className="text-lg sm:text-2xl font-extrabold text-gray-900">{s.value}</div>
                    <div className="text-[11px] font-semibold text-gray-500">{s.label}</div>
                    <div className="text-[10px] text-gray-400">{s.sub}</div>
                  </div>
                ))}
              </div>

              {/* Recent orders */}
              <div className="bg-white rounded-3xl border border-gray-100 p-5 sm:p-6">
                <div className="flex items-center justify-between mb-4">
                  <h2 className="font-extrabold text-gray-900 flex items-center gap-2">
                    <Truck className="h-5 w-5" /> Recent Orders
                  </h2>
                  {orders.length > 0 && (
                    <button onClick={() => setTab('orders')} className="text-xs font-bold text-gray-500 hover:text-gray-900">View all →</button>
                  )}
                </div>
                {loading ? (
                  <div className="space-y-3">{[1, 2].map((i) => <div key={i} className="h-20 bg-gray-50 rounded-xl animate-pulse" />)}</div>
                ) : !recent.length ? (
                  <div className="text-center py-10 text-gray-400 text-sm">
                    এখনো কোনো অর্ডার নেই — <Link to="/products" className="text-gray-900 font-bold underline">কেনাকাটা শুরু করুন</Link>
                  </div>
                ) : (
                  <div className="space-y-3">
                    {recent.map((o) => (
                      <div key={o._id} className="flex items-center gap-4 rounded-2xl border border-gray-100 p-3 sm:p-4 hover:border-gray-300 transition-colors">
                        <div className="w-12 h-12 rounded-xl bg-gray-50 overflow-hidden shrink-0 flex items-center justify-center">
                          {o.items?.[0]?.image ? (
                            <img src={o.items[0].image} alt="" className="w-full h-full object-cover" />
                          ) : (
                            <Package className="h-5 w-5 text-gray-300" />
                          )}
                        </div>
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center gap-2">
                            <span className="font-bold text-sm text-gray-900">{o.orderId}</span>
                            <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${statusStyle[o.status] || statusStyle.pending}`}>
                              {o.status?.toUpperCase()}
                            </span>
                          </div>
                          <div className="text-xs text-gray-400 mt-0.5">
                            {o.items?.length || 0} items • {new Date(o.createdAt).toLocaleDateString('en-BD')}
                          </div>
                        </div>
                        <div className="text-right shrink-0">
                          <div className="font-extrabold text-sm text-gray-900">৳{(o.total || 0).toLocaleString()}</div>
                          <button onClick={() => setTab('orders')} className="text-[11px] font-bold text-gray-400 hover:text-gray-900">Details →</button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}

          {tab === 'orders' && (
            <div className="space-y-4">
              <h2 className="font-extrabold text-gray-900 text-lg flex items-center gap-2">
                <ClipboardList className="h-5 w-5" /> My Orders
              </h2>
              {loading ? (
                <div className="space-y-3">{[1, 2].map((i) => <div key={i} className="h-32 bg-white rounded-2xl animate-pulse" />)}</div>
              ) : !orders.length ? (
                <div className="bg-white rounded-2xl border border-gray-100 p-10 text-center text-gray-400">
                  এখনো কোনো অর্ডার নেই
                </div>
              ) : (
                orders.map((o) => <OrderCard key={o._id} o={o} />)
              )}
            </div>
          )}

          {tab === 'wishlist' && (
            <div>
              <h2 className="font-extrabold text-gray-900 text-lg flex items-center gap-2 mb-4">
                <Heart className="h-5 w-5" /> Wishlist
              </h2>
              {wishlist.length ? (
                <ProductGrid products={wishlist} loading={false} />
              ) : (
                <div className="bg-white rounded-2xl border border-gray-100 p-10 text-center text-gray-400">
                  Wishlist খালি — পণ্যে ❤️ চাপুন
                </div>
              )}
            </div>
          )}

          {tab === 'track' && (
            <div>
              <h2 className="font-extrabold text-gray-900 text-lg flex items-center gap-2 mb-4">
                <Search className="h-5 w-5" /> Track Order
              </h2>
              <TrackOrder />
            </div>
          )}

          {tab === 'security' && (
            <div className="bg-white rounded-3xl border border-gray-100 p-5 sm:p-8 max-w-md">
              <h2 className="font-extrabold text-gray-900 text-lg flex items-center gap-2 mb-1">
                <Lock className="h-5 w-5" /> Set Your Password
              </h2>
              <p className="text-sm text-gray-400 mb-5">
                Guest order e account auto-create hoyeche — ekhon nijer password set korun
              </p>
              <form onSubmit={savePassword} className="space-y-4">
                <div>
                  <label className="text-xs font-bold text-gray-500 uppercase tracking-wide mb-1.5 block">Current Password <span className="normal-case font-medium text-gray-400">(optional)</span></label>
                  <input type="password" value={curPw} onChange={(e) => setCurPw(e.target.value)} placeholder="আগের password" className="w-full border border-gray-300 rounded-xl px-4 py-3 text-sm outline-none focus:border-gray-900 focus:ring-2 focus:ring-gray-900/10" />
                </div>
                <div>
                  <label className="text-xs font-bold text-gray-500 uppercase tracking-wide mb-1.5 block">New Password</label>
                  <input type="password" required minLength={6} value={pw} onChange={(e) => setPw(e.target.value)} placeholder="কমপক্ষে ৬ অক্ষর" className="w-full border border-gray-300 rounded-xl px-4 py-3 text-sm outline-none focus:border-gray-900 focus:ring-2 focus:ring-gray-900/10" />
                </div>
                <div>
                  <label className="text-xs font-bold text-gray-500 uppercase tracking-wide mb-1.5 block">Confirm Password</label>
                  <input type="password" required minLength={6} value={pw2} onChange={(e) => setPw2(e.target.value)} placeholder="আবার লিখুন" className="w-full border border-gray-300 rounded-xl px-4 py-3 text-sm outline-none focus:border-gray-900 focus:ring-2 focus:ring-gray-900/10" />
                </div>
                <button disabled={pwSaving} className="w-full bg-gray-900 hover:bg-black disabled:bg-gray-400 text-white font-bold py-3 rounded-xl transition-colors">
                  {pwSaving ? 'Saving...' : 'Save Password'}
                </button>
              </form>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
