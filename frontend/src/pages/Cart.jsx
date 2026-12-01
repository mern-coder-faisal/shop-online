import { Link, useNavigate } from 'react-router-dom'
import { ShoppingCart, Minus, Plus, X, ArrowRight } from 'lucide-react'
import { imgUrl } from '../api'
import { useStore } from '../context/StoreContext'
import { useLang } from '../i18n'

export default function Cart() {
  const { cart, updateQty, removeFromCart, cartTotal, cartKey } = useStore()
  const { t } = useLang()
  const navigate = useNavigate()

  if (!cart.length)
    return (
      <div className="max-w-3xl mx-auto px-4 py-20 text-center">
        <div className="w-20 h-20 mx-auto mb-4 rounded-full bg-gray-100 flex items-center justify-center">
          <ShoppingCart className="h-10 w-10 text-primary/40" />
        </div>
        <h1 className="text-2xl font-bold text-gray-800">{t('cartPage.emptyTitle')}</h1>
        <p className="text-gray-500 mt-2">{t('cartPage.emptySub')}</p>
        <Link to="/products" className="inline-block mt-6 bg-primary text-white px-8 py-3 rounded-lg font-semibold hover:bg-primary-dark">
          {t('cartPage.startShopping')}
        </Link>
      </div>
    )

  const shipping = cartTotal >= 2000 ? 0 : 'zone'
  const total = cartTotal + (shipping === 'zone' ? 60 : shipping)

  return (
    <div className="max-w-6xl mx-auto px-4 py-6 pb-24 lg:pb-6">
      <h1 className="text-2xl font-extrabold text-gray-900 mb-6">{t('cartPage.title', { count: cart.length })}</h1>
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 space-y-3">
          {cart.map((item) => {
            const price = item.discountPrice || item.price
            return (
              <div key={cartKey(item)} className="bg-white rounded-lg border border-gray-100 p-4 flex gap-4">
                <Link to={`/product/${item.slug}`} className="w-24 h-24 shrink-0 rounded overflow-hidden bg-gray-50">
                  <img src={imgUrl(item.images?.[0])} alt={item.name} className="w-full h-full object-cover" />
                </Link>
                <div className="flex-1 min-w-0">
                  <Link to={`/product/${item.slug}`} className="font-medium text-gray-800 hover:text-primary line-clamp-2">
                    {item.name}
                  </Link>
                  <div className="text-sm text-gray-400 mt-0.5">{item.brand}</div>
                  {item.variation && <div className="text-xs text-gray-500 mt-0.5">{t('cartPage.variation')} {item.variation}</div>}
                  <div className="flex items-center justify-between mt-3">
                    <div className="flex items-center border border-gray-300 rounded-lg">
                      <button onClick={() => updateQty(cartKey(item), item.qty - 1)} className="px-3 py-1 hover:bg-gray-100"><Minus className="h-3.5 w-3.5" /></button>
                      <span className="px-3 py-1 font-semibold">{item.qty}</span>
                      <button onClick={() => updateQty(cartKey(item), item.qty + 1)} className="px-3 py-1 hover:bg-gray-100"><Plus className="h-3.5 w-3.5" /></button>
                    </div>
                    <div className="text-right">
                      <div className="text-lg font-bold text-primary">৳{(price * item.qty).toLocaleString()}</div>
                      {item.discountPrice > 0 && (
                        <div className="text-xs text-gray-400 line-through">৳{(item.price * item.qty).toLocaleString()}</div>
                      )}
                    </div>
                  </div>
                </div>
                <button onClick={() => removeFromCart(cartKey(item))} className="text-gray-400 hover:text-gray-700 self-start"><X className="h-5 w-5" /></button>
              </div>
            )
          })}
        </div>

        <div className="bg-white rounded-lg border border-gray-100 p-5 h-fit">
          <h2 className="font-bold text-gray-800 mb-4">{t('cartPage.orderSummary')}</h2>
          <div className="space-y-2 text-sm">
            <div className="flex justify-between"><span>{t('cart.subtotal')}</span><span>৳{cartTotal.toLocaleString()}</span></div>
            <div className="flex justify-between"><span>{t('cartPage.deliveryCharge')}</span><span>{shipping === 0 ? <span className="text-gray-900 font-semibold">{t('common.free')}</span> : t('cart.deliveryZones')}</span></div>
            <div className="flex justify-between font-bold text-base border-t border-gray-200 pt-2 mt-2">
              <span>{t('cart.total')}</span><span className="text-primary">৳{total.toLocaleString()}</span>
            </div>
          </div>
          <button
            onClick={() => navigate('/checkout')}
            className="w-full mt-5 bg-primary hover:bg-primary-dark text-white font-bold py-3 rounded-lg transition-colors"
          >
            {t('cart.proceed')} <ArrowRight className="inline h-4 w-4 ml-1" />
          </button>
          <Link to="/products" className="block text-center mt-3 text-sm text-primary hover:underline">
            {t('cartPage.continueShopping')}
          </Link>
        </div>
      </div>
    </div>
  )
}
