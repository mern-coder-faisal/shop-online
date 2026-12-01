import { useState } from 'react'
import { Link } from 'react-router-dom'
import { Heart, ShoppingCart, Star, Eye, Zap } from 'lucide-react'
import { imgUrl } from '../api'
import { useStore } from '../context/StoreContext'
import QuickOrder from './QuickOrder'
import { useLang } from '../i18n'

function Rating({ rating, count }) {
  return (
    <div className="flex items-center gap-1">
      <div className="flex text-gray-900">
        {[1, 2, 3, 4, 5].map((s) => (
          <Star key={s} className={`h-3 w-3 ${s <= Math.round(rating || 0) ? 'fill-current' : 'text-gray-200'}`} />
        ))}
      </div>
      <span className="text-[11px] text-gray-400">({count || 0})</span>
    </div>
  )
}

export default function ProductCard({ product, view = 'grid' }) {
  const { addToCart, toggleWishlist, inWishlist } = useStore()
  const { t } = useLang()
  const price = product.discountPrice || product.price
  const discount = product.discountPrice
    ? Math.round(((product.price - product.discountPrice) / product.price) * 100)
    : 0
  const wished = inWishlist(product._id)
  const lowStock = product.stock > 0 && product.stock <= 10
  const [quickOpen, setQuickOpen] = useState(false)

  if (view === 'list') {
    return (
      <div className="group bg-white rounded-2xl border border-gray-200/80 hover:border-gray-900/20 hover:shadow-[0_12px_40px_-12px_rgba(0,0,0,0.15)] transition-all duration-300 flex overflow-hidden">
        <Link to={`/product/${product.slug}`} className="w-40 sm:w-52 shrink-0 bg-gray-50 relative overflow-hidden">
          <div className="aspect-square">
            <img src={imgUrl(product.images?.[0])} alt={product.name} loading="lazy" className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-700" />
          </div>
          {discount > 0 && (
            <span className="absolute top-3 left-3 bg-primary text-white text-[11px] font-bold px-2.5 py-1 rounded-full">-{discount}%</span>
          )}
        </Link>
        <div className="p-5 flex-1 flex flex-col min-w-0">
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <div className="text-[11px] font-semibold text-gray-400 uppercase tracking-[0.12em]">{product.brand || t('common.generic')}</div>
              <Link to={`/product/${product.slug}`} className="font-bold text-gray-900 hover:text-gray-600 transition-colors line-clamp-1 text-lg">{product.name}</Link>
              <div className="mt-1.5"><Rating rating={product.rating} count={product.numReviews} /></div>
            </div>
            <button onClick={() => toggleWishlist(product)} className={`shrink-0 w-10 h-10 rounded-full flex items-center justify-center transition-all ${wished ? 'bg-gray-900 text-white' : 'bg-gray-100 text-gray-400 hover:text-gray-900 hover:bg-gray-200'}`}>
              <Heart className={`h-4.5 w-4.5 h-5 w-5 ${wished ? 'fill-current' : ''}`} />
            </button>
          </div>
          <p className="text-sm text-gray-500 line-clamp-2 mt-2 hidden sm:block leading-relaxed">{product.shortDescription || product.description}</p>
          <div className="mt-auto pt-4 flex items-center justify-between">
            <div className="flex items-baseline gap-2.5">
              <span className="text-2xl font-extrabold tracking-tight">৳{price.toLocaleString()}</span>
              {product.discountPrice > 0 && <span className="text-sm text-gray-400 line-through">৳{product.price.toLocaleString()}</span>}
            </div>
            {product.stock > 0 ? (
              <button onClick={() => addToCart(product)} className="bg-primary hover:bg-primary-dark text-white text-sm font-bold px-6 py-3 rounded-xl flex items-center gap-2 transition-all hover:shadow-lg active:scale-95">
                <ShoppingCart className="h-4 w-4" /> {t('common.addToCart')}
              </button>
            ) : (
              <span className="text-xs font-bold text-gray-500 bg-gray-100 px-4 py-2.5 rounded-xl">{t('common.outOfStock')}</span>
            )}
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="group relative bg-white rounded-2xl border border-gray-200/80 hover:border-gray-900/25 transition-all duration-300 flex flex-col overflow-hidden hover:shadow-[0_16px_48px_-16px_rgba(0,0,0,0.18)] hover:-translate-y-1">
      {/* Image */}
      <div className="relative overflow-hidden bg-gray-50">
        <Link to={`/product/${product.slug}`} className="block aspect-[4/3.4]">
          <img
            src={imgUrl(product.images?.[0])}
            alt={product.name}
            loading="lazy"
            className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-700 ease-out"
          />
        </Link>

        {/* Badges */}
        <div className="absolute top-3 left-3 flex flex-col gap-1.5">
          {discount > 0 && (
            <span className="bg-primary text-white text-[11px] font-bold px-2.5 py-1 rounded-full shadow-md">-{discount}%</span>
          )}
          {product.isNew && (
            <span className="bg-white text-gray-900 text-[11px] font-bold px-2.5 py-1 rounded-full shadow-md border border-gray-100 flex items-center gap-1">
              <Zap className="h-3 w-3" /> NEW
            </span>
          )}
        </div>

        {/* Wishlist */}
        <button
          onClick={() => toggleWishlist(product)}
          className={`absolute top-3 right-3 w-9 h-9 rounded-full flex items-center justify-center shadow-md backdrop-blur transition-all active:scale-90 ${
            wished ? 'bg-gray-900 text-white' : 'bg-white/90 text-gray-500 hover:text-gray-900'
          }`}
        >
          <Heart className={`h-4 w-4 ${wished ? 'fill-current' : ''}`} />
        </button>

        {/* No hover overlay — clean card */}
      </div>

      {/* Content */}
      <div className="p-3 sm:p-4 flex flex-col flex-1">
        <div className="text-[10px] font-bold text-gray-400 uppercase tracking-[0.14em] truncate">{product.brand || t('common.generic')}</div>
        <Link
          to={`/product/${product.slug}`}
          className="mt-1 text-sm sm:text-[15px] font-semibold text-gray-900 line-clamp-2 leading-snug hover:text-gray-600 transition-colors"
        >
          {product.name}
        </Link>
        <div className="mt-1 hidden sm:block"><Rating rating={product.rating} count={product.numReviews} /></div>

        {lowStock && (
          <div className="mt-1.5 text-[11px] font-semibold text-gray-700 bg-gray-100 rounded-md px-2 py-1 w-fit">{t('common.onlyLeft', { stock: product.stock })}</div>
        )}

        <div className="mt-auto pt-2 flex items-baseline gap-2">
          <span className="text-lg sm:text-xl font-extrabold tracking-tight">৳{price.toLocaleString()}</span>
          {product.discountPrice > 0 && (
            <span className="text-xs text-gray-400 line-through font-medium">৳{product.price.toLocaleString()}</span>
          )}
        </div>

        {product.stock <= 0 ? (
          <div className="mt-2.5 text-center text-xs font-bold text-gray-600 bg-gray-100 py-2 rounded-xl">{t('common.outOfStock')}</div>
        ) : (
          <div className="mt-2.5 flex gap-1.5 sm:gap-2">
            <button
              onClick={() => addToCart(product)}
              className="flex-1 bg-primary hover:bg-primary-dark text-white text-xs sm:text-sm font-bold py-2.5 sm:py-3 rounded-xl transition-all flex items-center justify-center gap-1.5 sm:gap-2 active:scale-[0.98]"
            >
              <ShoppingCart className="h-3.5 w-3.5 sm:h-4 sm:w-4" /> <span className="hidden xs:inline sm:inline">{t('common.addToCart')}</span><span className="sm:hidden">{t('common.cart')}</span>
            </button>
            <button
              onClick={() => setQuickOpen(true)}
              title={t('common.quickOrder')}
              className="w-10 sm:w-11 bg-gray-100 hover:bg-gray-200 text-gray-800 rounded-xl flex items-center justify-center transition-colors"
            >
              <Zap className="h-4 w-4" />
            </button>
          </div>
        )}
      </div>
      <QuickOrder product={product} open={quickOpen} onClose={() => setQuickOpen(false)} />
    </div>
  )
}

export function ProductGrid({ products, loading }) {
  const { t } = useLang()
  if (loading)
    return (
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3 sm:gap-4">
        {Array.from({ length: 10 }).map((_, i) => (
          <div key={i} className="bg-white rounded-2xl border border-gray-100 h-72 sm:h-80 animate-pulse" />
        ))}
      </div>
    )
  if (!products?.length)
    return <div className="text-center py-16 text-gray-400">{t('common.noProductsFound')}</div>
  return (
    <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3 sm:gap-4">
      {products.map((p) => (
        <ProductCard key={p._id} product={p} />
      ))}
    </div>
  )
}
