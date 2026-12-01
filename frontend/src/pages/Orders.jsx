import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import api from '../api'
import { useStore } from '../context/StoreContext'
import { ProductGrid } from '../components/ProductCard'
import { useLang } from '../i18n'

export default function Orders() {
  const { user } = useStore()
  const { t } = useLang()
  const [orders, setOrders] = useState([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    if (!user) return
    api.get('/orders/my').then((r) => setOrders(r.data)).finally(() => setLoading(false))
  }, [user])

  if (!user)
    return (
      <div className="max-w-md mx-auto px-4 py-20 text-center">
        <h1 className="text-xl font-bold">{t('orders.loginRequired')}</h1>
        <Link to="/login" className="inline-block mt-4 bg-primary text-white px-8 py-3 rounded-lg">{t('nav.login')}</Link>
      </div>
    )

  const statusColor = {
    pending: 'bg-gray-200 text-gray-700',
    confirmed: 'bg-gray-300 text-gray-800',
    processing: 'bg-gray-100 text-gray-600',
    shipped: 'bg-gray-200 text-gray-700',
    delivered: 'bg-gray-900 text-white',
    cancelled: 'bg-gray-200 text-gray-500 line-through',
  }

  return (
    <div className="max-w-5xl mx-auto px-4 py-6 pb-24 lg:pb-6">
      <h1 className="text-2xl font-extrabold text-gray-900 mb-6">{t('orders.title')}</h1>
      {loading ? (
        <div className="space-y-3">{[1, 2].map((i) => <div key={i} className="h-32 bg-white rounded animate-pulse" />)}</div>
      ) : !orders.length ? (
        <div className="bg-white rounded-lg border border-gray-100 p-10 text-center text-gray-400">
          {t('orders.empty')}
        </div>
      ) : (
        <div className="space-y-4">
          {orders.map((o) => (
            <div key={o._id} className="bg-white rounded-lg border border-gray-100 p-5">
              <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
                <div>
                  <span className="font-bold text-gray-800">{o.orderId}</span>
                  <span className="text-xs text-gray-400 ml-3">{new Date(o.createdAt).toLocaleDateString('en-BD')}</span>
                </div>
                <span className={`text-xs font-bold px-3 py-1 rounded-full ${statusColor[o.status]}`}>
                  {o.status.toUpperCase()}
                </span>
              </div>
              <div className="flex flex-wrap gap-3">
                {o.items.map((it, i) => (
                  <div key={i} className="flex items-center gap-2 w-56">
                    <div className="w-10 h-10 rounded bg-gray-100 overflow-hidden shrink-0">
                      {it.image && <img src={it.image} alt="" className="w-full h-full object-cover" />}
                    </div>
                    <div className="text-xs text-gray-600 truncate flex-1">{it.name} × {it.qty}</div>
                  </div>
                ))}
              </div>
              <div className="mt-3 pt-3 border-t border-gray-100 flex justify-between text-sm">
                <span className="text-gray-500">{t('orders.items', { count: o.items.length })} • {o.paymentMethod.toUpperCase()}</span>
                <span className="font-bold text-primary">৳{o.total.toLocaleString()}</span>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
