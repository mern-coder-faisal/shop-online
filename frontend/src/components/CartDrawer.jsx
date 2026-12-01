import { Link, useNavigate } from 'react-router-dom'
import { X, Minus, Plus, ShoppingCart, ArrowRight } from 'lucide-react'
import { imgUrl } from '../api'
import { useStore } from '../context/StoreContext'
import { useLang } from '../i18n'

export default function CartDrawer() {
  const { cart, cartOpen, setCartOpen, updateQty, removeFromCart, cartTotal, cartCount, cartKey } = useStore()
  const { t } = useLang()
  const navigate = useNavigate()
  const shipping = cartTotal >= 2000 ? 0 : 'zone'

  if (!cartOpen) return null

  return (
    <div className="fixed inset-0 z-[90]">
      <div className="absolute inset-0 bg-black/50" onClick={() => setCartOpen(false)} />
      <div className="absolute right-0 top-0 bottom-0 w-full sm:w-[420px] bg-white shadow-2xl flex flex-col animate-[slideLeft_.25s_ease-out]">
        <div className="flex items-center justify-between px-5 py-4 border-b border-gray-100">
          <h2 className="font-bold text-gray-900 flex items-center gap-2">
            <ShoppingCart className="h-5 w-5" /> {t('cart.yourCart', { count: cartCount })}
          </h2>
          <button onClick={() => setCartOpen(false)} className="p-1.5 rounded-lg hover:bg-gray-100 text-gray-500">
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto px-5 py-4 space-y-4">
          {!cart.length && (
            <div className="text-center py-16 text-gray-400">
              <ShoppingCart className="h-12 w-12 mx-auto mb-3 text-gray-300" />
              {t('cart.empty')}
            </div>
          )}
          {cart.map((item) => {
            const price = item.discountPrice || item.price
            const key = cartKey(item)
            return (
              <div key={key} className="flex gap-3 border-b border-gray-50 pb-4">
                <Link to={`/product/${item.slug}`} onClick={() => setCartOpen(false)} className="w-20 h-20 rounded-lg overflow-hidden bg-gray-50 shrink-0">
                  <img src={imgUrl(item.images?.[0])} alt={item.name} className="w-full h-full object-cover" />
                </Link>
                <div className="flex-1 min-w-0">
                  <Link to={`/product/${item.slug}`} onClick={() => setCartOpen(false)} className="text-sm font-medium text-gray-800 line-clamp-2 hover:text-primary">
                    {item.name}
                  </Link>
                  {item.variation && <div className="text-xs text-gray-400 mt-0.5">{item.variation}</div>}
                  <div className="flex items-center justify-between mt-2">
                    <div className="flex items-center border border-gray-200 rounded-md">
                      <button onClick={() => updateQty(key, item.qty - 1)} className="px-2 py-1 hover:bg-gray-100"><Minus className="h-3 w-3" /></button>
                      <span className="px-2.5 py-1 text-sm font-semibold min-w-[1.5rem] text-center">{item.qty}</span>
                      <button onClick={() => updateQty(key, item.qty + 1)} className="px-2 py-1 hover:bg-gray-100"><Plus className="h-3 w-3" /></button>
                    </div>
                    <span className="font-bold text-gray-900">৳{(price * item.qty).toLocaleString()}</span>
                  </div>
                </div>
                <button onClick={() => removeFromCart(key)} className="text-gray-300 hover:text-gray-700 self-start"><X className="h-4 w-4" /></button>
              </div>
            )
          })}
        </div>

        {cart.length > 0 && (
          <div className="border-t border-gray-100 px-5 py-4 space-y-3">
            <div className="flex justify-between text-sm">
              <span className="text-gray-500">{t('cart.subtotal')}</span>
              <span className="font-bold">৳{cartTotal.toLocaleString()}</span>
            </div>
            <div className="flex justify-between text-sm">
              <span className="text-gray-500">{t('cart.delivery')}</span>
              <span className="font-medium">{shipping === 0 ? <span className="text-gray-900 font-semibold">{t('common.free')}</span> : t('cart.deliveryZones')}</span>
            </div>
            <div className="flex justify-between font-bold text-base border-t border-gray-100 pt-2">
              <span>{t('cart.total')}</span><span>৳{(cartTotal + (shipping === 'zone' ? 60 : shipping)).toLocaleString()}</span>
            </div>
            <button
              onClick={() => { setCartOpen(false); navigate('/checkout') }}
              className="w-full bg-primary hover:bg-primary-dark text-white font-bold py-3 rounded-lg flex items-center justify-center gap-2 transition-colors"
            >
              {t('cart.proceed')} <ArrowRight className="h-4 w-4" />
            </button>
            <Link to="/cart" onClick={() => setCartOpen(false)} className="block text-center text-sm font-semibold text-gray-600 hover:text-primary">
              {t('cart.viewCart')}
            </Link>
          </div>
        )}
      </div>
      <style>{`@keyframes slideLeft { from { transform: translateX(100%) } to { transform: none } }`}</style>
    </div>
  )
}
