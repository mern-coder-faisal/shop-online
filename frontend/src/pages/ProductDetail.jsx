import { useEffect, useState } from 'react'
import { useParams, Link, useNavigate } from 'react-router-dom'
import { Heart, Minus, Plus, ShoppingCart, Truck, RotateCcw, ShieldCheck, Star, Zap } from 'lucide-react'
import api, { imgUrl } from '../api'
import { useStore } from '../context/StoreContext'
import ProductCard from '../components/ProductCard'
import QuickOrder from '../components/QuickOrder'
import { trackEvent } from '../components/MetaPixel'
import { useLang } from '../i18n'

export default function ProductDetail() {
  const { slug } = useParams()
  const navigate = useNavigate()
  const { addToCart, toggleWishlist, inWishlist, user, showToast } = useStore()
  const { t } = useLang()
  const [product, setProduct] = useState(null)
  const [related, setRelated] = useState([])
  const [reviews, setReviews] = useState([])
  const [imgIdx, setImgIdx] = useState(0)
  const [qty, setQty] = useState(1)
  const [selected, setSelected] = useState({})
  const [loading, setLoading] = useState(true)
  const [rRating, setRRating] = useState(5)
  const [rComment, setRComment] = useState('')
  const [rImages, setRImages] = useState([])
  const [rSubmitting, setRSubmitting] = useState(false)
  const [uploading, setUploading] = useState(false)
  const [quickOpen, setQuickOpen] = useState(false)

  useEffect(() => {
    setLoading(true)
    api.get(`/products/slug/${slug}`)
      .then((r) => {
        setProduct(r.data.product)
        setRelated(r.data.related)
        setImgIdx(0)
        setQty(1)
        setSelected({})
        api.get(`/products/${r.data.product._id}/reviews`).then((rv) => setReviews(rv.data)).catch(() => {})
        trackEvent('ViewContent', { content_name: r.data.product.name, content_ids: [r.data.product._id], value: r.data.product.discountPrice || r.data.product.price, currency: 'BDT' })
      })
      .catch(() => navigate('/products'))
      .finally(() => setLoading(false))
  }, [slug])

  const variationLabel = product?.variations
    ?.map((v) => (selected[v.name] ? `${v.name}: ${selected[v.name]}` : null))
    .filter(Boolean)
    .join(', ') || ''

  // Color variation -> swap main image
  const colorVar = product?.variations?.find((v) => v.name === 'Color')
  const colorImg = colorVar?.optionImages?.[selected.Color]
  const mainImage = colorImg || product?.images?.[imgIdx]

  const uploadReviewImages = async (files) => {
    if (!files?.length) return
    setUploading(true)
    try {
      const fd = new FormData()
      Array.from(files).slice(0, 4 - rImages.length).forEach((f) => fd.append('images', f))
      const { data } = await api.post('/products/upload', fd, { headers: { 'Content-Type': 'multipart/form-data' } })
      setRImages((prev) => [...prev, ...data.images].slice(0, 4))
    } catch {
      showToast(t('toast.imageUploadFailed'))
    } finally {
      setUploading(false)
    }
  }

  if (loading)
    return <div className="max-w-7xl mx-auto px-4 py-10"><div className="h-96 bg-white rounded animate-pulse" /></div>
  if (!product) return null

  const price = product.discountPrice || product.price
  const discount = product.discountPrice
    ? Math.round(((product.price - product.discountPrice) / product.price) * 100)
    : 0

  return (
    <div className="max-w-7xl mx-auto px-4 py-5 pb-24 lg:pb-5">
      <div className="text-sm text-gray-500 mb-4 flex items-center gap-2">
        <Link to="/" className="hover:text-primary">{t('products.home')}</Link>
        <span>/</span>
        <Link to={`/category/${product.category?.slug}`} className="hover:text-primary">
          {product.category?.name}
        </Link>
        <span>/</span>
        <span className="text-gray-800 font-medium truncate max-w-[300px]">{product.name}</span>
      </div>

      <div className="bg-white rounded-xl border border-gray-100 p-4 sm:p-6">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
          {/* Images - left on desktop, first on mobile */}
          <div className="order-1 md:order-1">
            <div className="aspect-square rounded-lg overflow-hidden bg-gray-50 border border-gray-100">
              <img src={imgUrl(mainImage)} alt={product.name} className="w-full h-full object-cover" />
            </div>
            {product.images?.length > 1 && (
              <div className="flex gap-2 mt-3 overflow-x-auto">
                {product.images.map((im, i) => (
                  <button
                    key={i}
                    onClick={() => setImgIdx(i)}
                    className={`w-16 h-16 rounded border-2 overflow-hidden shrink-0 ${i === imgIdx ? 'border-primary' : 'border-gray-200'}`}
                  >
                    <img src={imgUrl(im)} alt="" className="w-full h-full object-cover" />
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Info - right side */}
          <div className="order-2 md:order-2">
            <h1 className="text-xl sm:text-2xl font-bold text-gray-900">{product.name}</h1>
            <div className="flex items-center gap-3 mt-2 text-sm">
              <span className="text-gray-900">★ {product.rating?.toFixed(1)}</span>
              <span className="text-gray-400">({product.numReviews} {t('pd.reviews')})</span>
              <span className="text-gray-400">|</span>
              <span className="text-gray-500">{t('pd.sold')} {product.sold}</span>
            </div>

            <div className="mt-4 flex items-baseline gap-3">
              <span className="text-3xl font-extrabold text-primary">৳{price.toLocaleString()}</span>
              {product.discountPrice > 0 && (
                <>
                  <span className="text-lg text-gray-400 line-through">৳{product.price.toLocaleString()}</span>
                  <span className="bg-gray-200 text-gray-800 text-xs font-bold px-2 py-0.5 rounded">{t('pd.off', { d: discount })}</span>
                </>
              )}
            </div>

            <div className="mt-3 text-sm text-gray-600 space-y-1">
              <div>{t('pd.brand')} <span className="font-medium text-gray-800">{product.brand || t('common.generic')}</span></div>
              <div>{t('pd.sku')} <span className="font-medium text-gray-800">{product.sku}</span></div>
              <div>
                {t('pd.stock')}{' '}
                <span className={product.stock > 0 ? 'text-gray-900 font-medium' : 'text-gray-700 font-medium'}>
                  {product.stock > 0 ? t('pd.available', { stock: product.stock }) : t('common.outOfStock')}
                </span>
              </div>
            </div>

            <p className="mt-4 text-sm text-gray-600 leading-relaxed">{product.description}</p>

            {/* Variations */}
            {product.variations?.length > 0 && (
              <div className="mt-4 space-y-3">
                {product.variations.map((v) => (
                  <div key={v.name}>
                    <div className="text-sm font-semibold text-gray-700 mb-1.5">{v.name}</div>
                    <div className="flex flex-wrap gap-2">
                      {v.options.map((opt) => (
                        <button
                          key={opt}
                          onClick={() => setSelected({ ...selected, [v.name]: opt })}
                          className={`px-3.5 py-1.5 rounded-lg text-sm font-medium border transition-colors ${
                            selected[v.name] === opt
                              ? 'bg-gray-900 text-white border-gray-900'
                              : 'bg-white text-gray-700 border-gray-300 hover:border-gray-900'
                          }`}
                        >
                          {opt}
                        </button>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            )}

            {/* Quantity + actions */}
            <div className="mt-6 flex flex-wrap items-center gap-3">
              <div className="flex items-center border border-gray-300 rounded-lg">
                <button onClick={() => setQty(Math.max(1, qty - 1))} className="px-3 py-2.5 hover:bg-gray-100"><Minus className="h-4 w-4" /></button>
                <span className="px-4 py-2.5 font-semibold min-w-[3rem] text-center">{qty}</span>
                <button onClick={() => setQty(qty + 1)} className="px-3 py-2.5 hover:bg-gray-100"><Plus className="h-4 w-4" /></button>
              </div>
              <button
                onClick={() => addToCart(product, qty, variationLabel)}
                disabled={product.stock <= 0}
                className="flex-1 min-w-[140px] bg-primary hover:bg-primary-dark disabled:bg-gray-300 text-white font-bold py-3 rounded-lg transition-colors flex items-center justify-center gap-2"
              >
                <ShoppingCart className="h-5 w-5" /> {t('common.addToCart')}
              </button>
              <button
                onClick={() => toggleWishlist(product)}
                className={`px-4 py-3 rounded-lg border font-semibold flex items-center gap-2 ${inWishlist(product._id) ? 'border-gray-900 text-gray-700 bg-gray-100' : 'border-gray-300 hover:border-gray-900 hover:text-gray-700'}`}
              >
                <Heart className={`h-4 w-4 ${inWishlist(product._id) ? 'fill-current' : ''}`} />
                {inWishlist(product._id) ? t('pd.saved') : t('nav.wishlist')}
              </button>
              <button
                onClick={() => setQuickOpen(true)}
                className="bg-primary hover:bg-primary-dark text-white font-bold py-3 px-5 rounded-lg transition-colors flex items-center gap-2"
              >
                <Zap className="h-5 w-5" /> {t('common.quickOrder')}
              </button>
              <button
                onClick={() => {
                  if (!user) { navigate('/login'); return }
                  addToCart(product, qty, variationLabel)
                  navigate('/checkout')
                }}
                className="bg-primary hover:bg-primary-dark text-white font-bold py-3 px-6 rounded-lg transition-colors"
              >
                {t('pd.buyNow')}
              </button>
            </div>

            {/* Trust badges */}
            <div className="mt-6 grid grid-cols-3 gap-2 text-center text-xs text-gray-500">
              <div className="bg-gray-100 rounded-xl p-3">
                <Truck className="h-5 w-5 mx-auto text-primary mb-1" />{t('pd.freeDelivery')}
              </div>
              <div className="bg-gray-100 rounded-xl p-3">
                <RotateCcw className="h-5 w-5 mx-auto text-primary mb-1" />{t('pd.sevenDayReturn')}
              </div>
              <div className="bg-gray-100 rounded-xl p-3">
                <ShieldCheck className="h-5 w-5 mx-auto text-primary mb-1" />{t('pd.securePayment')}
              </div>
            </div>
          </div>
        </div>
      </div>

      <QuickOrder product={product} open={quickOpen} onClose={() => setQuickOpen(false)} />

      {/* Description + Reviews */}
      <div className="mt-8 bg-white rounded-xl border border-gray-200 p-5 sm:p-6">
        <h2 className="font-extrabold text-gray-900 mb-3">{t('pd.description')}</h2>
        <p className="text-sm text-gray-600 leading-relaxed whitespace-pre-line">{product.description}</p>

        {product.features?.length > 0 && (
          <ul className="mt-3 space-y-1.5">
            {product.features.map((f, i) => (
              <li key={i} className="text-sm text-gray-600 flex gap-2">
                <span className="text-gray-400">•</span>{f}
              </li>
            ))}
          </ul>
        )}
      </div>

      {/* Reviews */}
      <div className="mt-6 bg-white rounded-xl border border-gray-200 p-5 sm:p-6">
        <h2 className="font-extrabold text-gray-900 mb-4">
          {t('pd.reviewsTitle', { count: product.numReviews || 0 })}
        </h2>

        {user && (
          <div className="mb-6 pb-6 border-b border-gray-100">
            <div className="text-sm font-semibold text-gray-700 mb-2">{t('pd.writeReview')}</div>
            <div className="flex gap-1 mb-2">
              {[1, 2, 3, 4, 5].map((s) => (
                <button key={s} onClick={() => setRRating(s)}>
                  <Star className={`h-6 w-6 ${s <= rRating ? 'fill-current text-gray-900' : 'text-gray-200'}`} />
                </button>
              ))}
            </div>
            <textarea
              value={rComment}
              onChange={(e) => setRComment(e.target.value)}
              placeholder={t('pd.reviewPlaceholder')}
              rows={3}
              className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm mb-2 focus:border-primary outline-none"
            />
            {/* Review photos — file picker + camera */}
            <div className="flex flex-wrap gap-2 mb-2">
              {rImages.map((src, i) => (
                <div key={i} className="relative w-16 h-16 rounded-lg overflow-hidden border border-gray-200">
                  <img src={imgUrl(src)} alt="" className="w-full h-full object-cover" />
                  <button
                    onClick={() => setRImages(rImages.filter((_, x) => x !== i))}
                    className="absolute top-0.5 right-0.5 bg-black/60 text-white rounded-full w-4 h-4 text-[10px] leading-none"
                  >×</button>
                </div>
              ))}
              {rImages.length < 4 && (
                <>
                  <label className="w-16 h-16 rounded-lg border-2 border-dashed border-gray-300 flex flex-col items-center justify-center cursor-pointer hover:border-primary text-gray-400 hover:text-primary transition-colors">
                    {uploading ? <span className="text-[9px]">...</span> : <span className="text-[9px] font-semibold text-center px-1">{t('pd.uploadPhoto')}</span>}
                    <input type="file" accept="image/*" multiple className="hidden" disabled={uploading}
                      onChange={(e) => { uploadReviewImages(e.target.files); e.target.value = '' }} />
                  </label>
                  <label className="w-16 h-16 rounded-lg border-2 border-dashed border-gray-300 flex flex-col items-center justify-center cursor-pointer hover:border-primary text-gray-400 hover:text-primary transition-colors">
                    <span className="text-[9px] font-semibold text-center px-1">{t('pd.camera')}</span>
                    <input type="file" accept="image/*" capture="environment" className="hidden" disabled={uploading}
                      onChange={(e) => { uploadReviewImages(e.target.files); e.target.value = '' }} />
                  </label>
                </>
              )}
            </div>
            <button
              onClick={async () => {
                setRSubmitting(true)
                try {
                  await api.post(`/products/${product._id}/reviews`, { rating: rRating, comment: rComment, images: rImages })
                  const rv = await api.get(`/products/${product._id}/reviews`)
                  setReviews(rv.data)
                  setRComment('')
                  setRImages([])
                  setRRating(5)
                  showToast(t('toast.reviewSubmitted'))
                } catch (e) {
                  showToast(e.response?.data?.message || t('toast.failedReview'))
                } finally {
                  setRSubmitting(false)
                }
              }}
              disabled={rSubmitting}
              className="bg-primary hover:bg-primary-dark text-white text-sm font-bold px-5 py-2 rounded-lg disabled:bg-gray-400"
            >
              {rSubmitting ? t('pd.submitting') : t('pd.submitReview')}
            </button>
          </div>
        )}
        {!user && (
          <p className="text-sm text-gray-500 mb-4">
            <Link to="/login" className="text-primary font-semibold hover:underline">{t('nav.login')}</Link> {t('pd.loginToReview')}
          </p>
        )}

        {reviews.length === 0 ? (
          <p className="text-sm text-gray-400">{t('pd.noReviews')}</p>
        ) : (
          <div className="space-y-4">
            {reviews.map((r) => (
              <div key={r._id} className="border-b border-gray-50 pb-4 last:border-0">
                <div className="flex items-center gap-2">
                  <div className="w-8 h-8 rounded-full bg-gray-100 flex items-center justify-center text-xs font-bold text-gray-500">
                    {r.user?.name?.[0]?.toUpperCase()}
                  </div>
                  <div>
                    <div className="text-sm font-semibold text-gray-800">{r.user?.name || t('pd.customer')}</div>
                    <div className="flex text-gray-900">
                      {[1, 2, 3, 4, 5].map((s) => (
                        <Star key={s} className={`h-3 w-3 ${s <= r.rating ? 'fill-current' : 'text-gray-200'}`} />
                      ))}
                    </div>
                  </div>
                </div>
                {r.comment && <p className="text-sm text-gray-600 mt-2 ml-10">{r.comment}</p>}
                {r.images?.length > 0 && (
                  <div className="flex gap-2 mt-2 ml-10">
                    {r.images.map((src, i) => (
                      <img key={i} src={imgUrl(src)} alt="review" className="w-16 h-16 rounded-lg object-cover border border-gray-200" />
                    ))}
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Related */}
      {related.length > 0 && (
        <div className="mt-10">
          <h2 className="text-xl font-extrabold text-gray-900 border-l-4 border-primary pl-3 mb-4">
            {t('pd.related')}
          </h2>
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4">
            {related.map((p) => <ProductCard key={p._id} product={p} />)}
          </div>
        </div>
      )}
    </div>
  )
}
