import { Link, useParams } from 'react-router-dom'
import { useEffect } from 'react'
import { CheckCircle2, PackageSearch, ShoppingBag } from 'lucide-react'
import api from '../api'
import { trackEvent } from '../components/MetaPixel'
import { useLang } from '../i18n'

export default function OrderSuccess() {
  const { t } = useLang()
  const { orderId } = useParams()
  useEffect(() => {
    sessionStorage.setItem('guestWelcome', '1')
    api.get(`/orders/track/${orderId}`).then((r) => {
      trackEvent('Purchase', { value: r.data.total, currency: 'BDT', content_ids: [orderId] })
    }).catch(() => {})
  }, [orderId])
  return (
    <div className="max-w-md mx-auto px-4 py-20 text-center">
      <div className="w-20 h-20 mx-auto mb-5 rounded-full bg-gray-100 flex items-center justify-center">
        <CheckCircle2 className="h-12 w-12 text-gray-900" />
      </div>
      <h1 className="text-2xl font-extrabold text-gray-900">{t('success.placed')}</h1>
      <p className="text-gray-500 mt-2">{t('success.orderNumber')}</p>
      <div className="inline-block mt-2 bg-gray-100 text-primary font-bold px-5 py-2 rounded-xl text-lg">{orderId}</div>
      <p className="text-sm text-gray-400 mt-4">{t('success.weWillContact')}</p>
      <div className="mt-6 flex gap-3 justify-center">
        <Link to="/orders" className="bg-primary text-white px-6 py-2.5 rounded-lg font-semibold flex items-center gap-2 hover:bg-primary-dark transition-colors">
          <PackageSearch className="h-4 w-4" /> {t('success.myOrders')}
        </Link>
        <Link to="/products" className="border border-gray-300 px-6 py-2.5 rounded-lg font-semibold flex items-center gap-2 hover:border-primary hover:text-primary transition-colors">
          <ShoppingBag className="h-4 w-4" /> {t('success.continueShopping')}
        </Link>
      </div>
    </div>
  )
}
