import { Fragment, useEffect, useMemo, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { Heart, Truck, RotateCcw, ShieldCheck, Banknote, Star, ImagePlus, X, PackageX, Share2, BookOpen, BookmarkPlus, Users, Tag, Clock, AlertTriangle } from 'lucide-react'
import api, { imgUrl, rawImg, errMsg, gdriveId, directMediaUrl } from '../api'
import { useStore, unitPrice } from '../context/StoreContext'
import { trackEvent } from '../components/MetaPixel'
import ProductCard from '../components/ProductCard'
import { QtyStepper } from '../components/CartDrawer'
import { Button } from '../components/ui/button'
import { Textarea } from '../components/ui/textarea'
import { Dialog, DialogContent, DialogTitle } from '../components/ui/dialog'
import { EmptyState, Price, Skeleton, Stars, formatPrice } from '../components/ui/display'
import { Breadcrumbs, FormError, useTitle } from '../components/store/shared'
import { cn } from '../lib/utils'

function Gallery({ images, name, active, setActive, overlay }) {
  const [zoom, setZoom] = useState(false)
  const list = images.length ? images : ['']
  return (
    <div className="lg:flex lg:flex-row-reverse lg:gap-4">
      <div className="relative flex-1">
        <button onClick={() => setZoom(true)} className="block w-full overflow-hidden rounded-2xl bg-subtle" aria-label="Enlarge image">
          <img
            src={imgUrl(list[active], 720)}
            alt={name}
            width="720"
            height="720"
            fetchPriority="high"
            className="aspect-square w-full object-cover"
          />
        </button>
        {overlay}
      </div>
      {list.length > 1 && (
        <div className="no-scrollbar mt-3 flex gap-2 overflow-x-auto lg:mt-0 lg:w-[72px] lg:flex-col lg:overflow-visible">
          {list.map((img, i) => (
            <button
              key={i}
              onClick={() => setActive(i)}
              aria-label={`Show image ${i + 1}`}
              aria-current={i === active}
              className={cn('size-16 shrink-0 overflow-hidden rounded-xl bg-subtle ring-offset-2 ring-offset-canvas transition lg:size-[72px]', i === active ? 'ring-2 ring-ink' : 'opacity-70 hover:opacity-100')}
            >
              <img src={imgUrl(img, 144)} alt="" width="72" height="72" loading="lazy" className="size-full object-cover" />
            </button>
          ))}
        </div>
      )}
      <Dialog open={zoom} onOpenChange={setZoom}>
        <DialogContent className="max-w-4xl p-2 sm:max-w-4xl sm:p-2">
          <DialogTitle className="sr-only">{name}</DialogTitle>
          <img src={rawImg(list[active])} alt={name} className="max-h-[85dvh] w-full rounded-xl object-contain" />
        </DialogContent>
      </Dialog>
    </div>
  )
}

function Reviews({ product, onChanged }) {
  const { user, showToast } = useStore()
  const [reviews, setReviews] = useState(null)
  const [open, setOpen] = useState(false)
  const [rating, setRating] = useState(5)
  const [comment, setComment] = useState('')
  const [images, setImages] = useState([])
  const [uploading, setUploading] = useState(false)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')

  const load = () => api.get(`/products/${product._id}/reviews`).then((r) => setReviews(r.data)).catch(() => setReviews([]))
  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(() => { load() }, [product._id])

  const upload = async (files) => {
    if (!files?.length) return
    setUploading(true)
    setError('')
    try {
      const fd = new FormData()
      ;[...files].slice(0, 4 - images.length).forEach((f) => fd.append('images', f))
      const { data } = await api.post('/products/upload', fd)
      setImages((x) => [...x, ...data.images].slice(0, 4))
    } catch (e) {
      setError(errMsg(e, 'Photo upload failed'))
    } finally {
      setUploading(false)
    }
  }

  const submit = async (e) => {
    e.preventDefault()
    setSaving(true)
    setError('')
    try {
      await api.post(`/products/${product._id}/reviews`, { rating, comment, images })
      await load()
      onChanged?.()
      setOpen(false)
      setComment('')
      setImages([])
      showToast('Thanks for your review')
    } catch (e2) {
      setError(errMsg(e2))
    } finally {
      setSaving(false)
    }
  }

  const dist = useMemo(() => {
    const d = [0, 0, 0, 0, 0]
    ;(reviews || []).forEach((r) => { d[5 - r.rating] = (d[5 - r.rating] || 0) + 1 })
    return d
  }, [reviews])

  return (
    <section id="reviews" className="scroll-mt-32">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <h2 className="text-xl font-semibold sm:text-2xl">Customer reviews</h2>
        {user ? (
          <Button variant="outline" onClick={() => setOpen(true)}>Write a review</Button>
        ) : (
          <Link to="/login" state={{ from: location.pathname }} className="text-sm font-medium text-ink underline underline-offset-4">Log in to write a review</Link>
        )}
      </div>

      {reviews === null ? (
        <div className="mt-6 space-y-3"><Skeleton className="h-24" /><Skeleton className="h-24" /></div>
      ) : reviews.length === 0 ? (
        <p className="mt-4 text-sm text-ink-2">No reviews yet. Bought this? Tell others what you think.</p>
      ) : (
        <div className="mt-6 grid gap-6 lg:grid-cols-[300px_1fr]">
          <div className="lg:sticky lg:top-[140px] lg:self-start">
            <div className="rounded-2xl border border-line bg-surface p-6 shadow-sm">
              <div className="flex items-end gap-3">
                <span className="text-5xl font-semibold tabular-nums leading-none">{(product.rating || 0).toFixed(1)}</span>
                <div className="pb-1">
                  <Stars value={product.rating} size="md" />
                  <div className="mt-1 text-xs text-ink-3">{reviews.length} {reviews.length === 1 ? 'review' : 'reviews'}</div>
                </div>
              </div>
              <div className="mt-5 space-y-2">
                {dist.map((n, i) => (
                  <div key={i} className="flex items-center gap-2 text-xs text-ink-3">
                    <span className="w-3 tabular-nums">{5 - i}</span>
                    <div className="h-2 flex-1 overflow-hidden rounded-full bg-subtle">
                      <div className="h-full rounded-full bg-ink" style={{ width: `${(n / reviews.length) * 100}%` }} />
                    </div>
                    <span className="w-5 text-right tabular-nums">{n}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
          <ul className="space-y-4">
            {reviews.map((r) => (
              <li key={r._id} className="rounded-2xl border border-line bg-surface p-5 shadow-sm transition-shadow hover:shadow-md sm:p-6">
                <div className="flex items-center justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <span className="grid size-10 shrink-0 place-items-center rounded-full bg-gradient-to-br from-[#FFE3D3] to-[#FFD0B8] text-sm font-semibold text-[#A34A12]">{(r.user?.name || 'C')[0].toUpperCase()}</span>
                    <div>
                      <div className="text-sm font-semibold">{r.user?.name || 'Customer'}</div>
                      <Stars value={r.rating} className="mt-0.5" />
                    </div>
                  </div>
                  <time className="shrink-0 text-xs text-ink-3">{new Date(r.createdAt).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })}</time>
                </div>
                {r.comment && <p className="mt-3 text-[15px] leading-relaxed text-ink-2">{r.comment}</p>}
                {r.images?.length > 0 && (
                  <div className="mt-3 flex gap-2">
                    {r.images.map((img, i) => (
                      <a key={i} href={rawImg(img)} target="_blank" rel="noopener noreferrer" className="size-20 overflow-hidden rounded-xl border border-line bg-subtle transition-transform hover:scale-[1.03]">
                        <img src={imgUrl(img, 160)} alt="" loading="lazy" className="size-full object-cover" />
                      </a>
                    ))}
                  </div>
                )}
              </li>
            ))}
          </ul>
        </div>
      )}

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent>
          <DialogTitle>Review {product.name}</DialogTitle>
          <form onSubmit={submit} className="mt-5 space-y-5">
            <div>
              <div className="mb-2 text-[13px] font-medium text-ink-2">Your rating</div>
              <div className="flex gap-1" role="radiogroup" aria-label="Rating">
                {[1, 2, 3, 4, 5].map((n) => (
                  <button key={n} type="button" role="radio" aria-checked={rating === n} aria-label={`${n} star${n > 1 ? 's' : ''}`} onClick={() => setRating(n)} className="grid size-10 place-items-center rounded-lg hover:bg-subtle">
                    <Star className={cn('size-6', n <= rating ? 'fill-ink text-ink' : 'text-line-strong')} strokeWidth={1.5} />
                  </button>
                ))}
              </div>
            </div>
            <div>
              <label htmlFor="rc" className="mb-1.5 block text-[13px] font-medium text-ink-2">What did you think? <span className="font-normal text-ink-3">(optional)</span></label>
              <Textarea id="rc" value={comment} onChange={(e) => setComment(e.target.value)} maxLength={1000} placeholder="Quality, fit, delivery…" />
            </div>
            <div className="flex flex-wrap gap-2">
              {images.map((img, i) => (
                <div key={i} className="relative size-16 overflow-hidden rounded-lg bg-subtle">
                  <img src={imgUrl(img, 128)} alt="" className="size-full object-cover" />
                  <button type="button" onClick={() => setImages((x) => x.filter((_, j) => j !== i))} className="absolute right-0.5 top-0.5 grid size-5 place-items-center rounded-full bg-ink/80 text-white" aria-label="Remove photo">
                    <X className="size-3" />
                  </button>
                </div>
              ))}
              {images.length < 4 && (
                <label className={cn('grid size-16 cursor-pointer place-items-center rounded-lg border border-dashed border-line-strong text-ink-3 hover:text-ink', uploading && 'animate-pulse')}>
                  <ImagePlus className="size-5" />
                  <span className="sr-only">Add photos</span>
                  <input type="file" accept="image/*" multiple className="sr-only" disabled={uploading} onChange={(e) => { upload(e.target.files); e.target.value = '' }} />
                </label>
              )}
            </div>
            <FormError>{error}</FormError>
            <Button type="submit" loading={saving} className="w-full" size="lg">Post review</Button>
          </form>
        </DialogContent>
      </Dialog>
    </section>
  )
}

const PROMISE_ICON = { 0: Banknote, 1: RotateCcw, 2: ShieldCheck }

/** Ticking countdown for book offer end times — renders nothing once expired */
function OfferCountdown({ endsAt }) {
  const [now, setNow] = useState(() => Date.now())
  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), 1000)
    return () => clearInterval(t)
  }, [])
  const ms = new Date(endsAt).getTime() - now
  if (!endsAt || ms <= 0) return null
  const d = Math.floor(ms / 864e5)
  const h = Math.floor((ms % 864e5) / 36e5)
  const m = Math.floor((ms % 36e5) / 6e4)
  const s = Math.floor((ms % 6e4) / 1e3)
  const pad = (n) => String(n).padStart(2, '0')
  return (
    <span className="inline-flex items-center gap-1.5 font-medium text-danger tabular-nums">
      <Clock className="size-4" /> Offer ends in {d > 0 && `${d}d `}{h}h {pad(m)}m {pad(s)}s
    </span>
  )
}

export default function ProductDetail() {
  const { slug } = useParams()
  const navigate = useNavigate()
  const { addToCart, toggleWishlist, inWishlist, site, showToast } = useStore()
  const [product, setProduct] = useState(null)
  const [related, setRelated] = useState([])
  const [state, setState] = useState('loading')
  const [active, setActive] = useState(0)
  const [qty, setQty] = useState(1)
  const [selected, setSelected] = useState({})
  const [missing, setMissing] = useState(false)
  const [previewOpen, setPreviewOpen] = useState(false)
  const [wtr, setWtr] = useState(false)
  const [wtrCount, setWtrCount] = useState(null)
  useTitle(product?.name)

  const load = () =>
    api
      .get(`/products/slug/${slug}`)
      .then((r) => {
        setProduct(r.data.product)
        setRelated(r.data.related || [])
        setWtrCount(null)
        setWtr(!!localStorage.getItem(`wtr-${r.data.product._id}`))
        setState('ok')
        trackEvent('ViewContent', { content_name: r.data.product.name, value: unitPrice(r.data.product), currency: 'BDT' })
      })
      .catch((e) => setState(e?.response?.status === 404 ? 'notfound' : 'error'))

  useEffect(() => {
    setState('loading')
    setActive(0)
    setQty(1)
    setSelected({})
    setMissing(false)
    load()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [slug])

  const variations = (product?.variations || []).filter((v) => v.options?.length)
  const variationLabel = variations.map((v) => (selected[v.name] ? `${v.name}: ${selected[v.name]}` : null)).filter(Boolean).join(', ')
  const allChosen = variations.every((v) => selected[v.name])

  const images = useMemo(() => {
    const base = product?.images || []
    // A chosen option with its own photo shows that photo first
    const extra = variations.map((v) => v.optionImages?.[selected[v.name]]).filter(Boolean)
    return [...new Set([...extra, ...base])]
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [product, selected])
  useEffect(() => setActive(0), [selected])

  if (state === 'loading')
    return (
      <div className="container-x grid gap-8 pt-8 lg:grid-cols-2 lg:gap-14">
        <Skeleton className="aspect-square rounded-2xl" />
        <div className="space-y-4">
          <Skeleton className="h-4 w-32" />
          <Skeleton className="h-9 w-4/5" />
          <Skeleton className="h-7 w-40" />
          <Skeleton className="h-24" />
          <Skeleton className="h-12" />
        </div>
      </div>
    )

  if (state !== 'ok')
    return (
      <div className="container-x">
        <EmptyState
          icon={PackageX}
          title={state === 'notfound' ? 'This product is no longer available' : "Couldn't load this product"}
          text={state === 'notfound' ? 'It may have sold out or been removed.' : 'Check your connection and try again.'}
          action={
            state === 'notfound' ? (
              <Link to="/products" className="inline-flex h-10 items-center rounded-xl bg-ink px-4 text-sm font-medium text-white">Browse products</Link>
            ) : (
              <Button variant="outline" onClick={() => { setState('loading'); load() }}>Retry</Button>
            )
          }
        />
      </div>
    )

  const price = unitPrice(product)
  const soldOut = product.stock <= 0
  const lowStock = !soldOut && product.stock <= 5
  const off = product.discountPrice > 0 && product.price > product.discountPrice ? Math.round((1 - product.discountPrice / product.price) * 100) : 0
  const wished = inWishlist(product._id)
  const d = site.delivery || {}

  // Book fields — every block below renders only when the admin filled it in
  const book = product.book || {}
  // Google Drive share links embed via /preview; everything else loads as-is
  const previewGid = gdriveId(book.previewUrl)
  const previewSrc = previewGid ? `https://drive.google.com/file/d/${previewGid}/preview` : book.previewUrl
  const wtrTotal = wtrCount ?? book.wantToReadCount ?? 0
  const showWtr = !!book.wantToReadEnabled || wtrTotal > 0
  const bookSpecs = [
    ['Author', book.author], ['Publisher', book.publisher], ['Subject', book.subject],
    ['ISBN', book.isbn], ['Edition', book.edition], ['Pages', book.pages > 0 ? book.pages : ''],
    ['Language', book.language], ['Binding', book.binding],
  ].filter(([, v]) => v !== '' && v != null)

  const markWantToRead = async () => {
    if (wtr) return
    try {
      const { data } = await api.post(`/products/${product._id}/want-to-read`)
      setWtrCount(data.count)
      setWtr(true)
      localStorage.setItem(`wtr-${product._id}`, '1')
      showToast('Added to your want-to-read list')
    } catch {
      showToast('Could not save — try again', 'error')
    }
  }

  const add = (buyNow) => {
    if (!allChosen) {
      setMissing(true)
      document.getElementById('variations')?.scrollIntoView({ behavior: 'smooth', block: 'center' })
      return
    }
    addToCart(product, qty, variationLabel, !buyNow)
    if (buyNow) navigate('/checkout')
  }

  const share = async () => {
    const url = window.location.href
    try {
      if (navigator.share) await navigator.share({ title: product.name, url })
      else {
        await navigator.clipboard.writeText(url)
        showToast('Link copied', 'neutral')
      }
    } catch {}
  }

  return (
    <div className="pb-24 lg:pb-0">
      <div className="container-x pt-5 sm:pt-6">
        <div className="mt-5 grid gap-8 lg:grid-cols-2 lg:gap-14">
          <div className="self-start lg:sticky lg:top-[140px]">
            <Breadcrumbs
              items={[
                { label: 'Home', to: '/' },
                ...(product.category?.parent ? [{ label: product.category.parent.name, to: `/category/${product.category.parent.slug}` }] : []),
                ...(product.category ? [{ label: product.category.name, to: `/category/${product.category.slug}` }] : []),
                { label: product.name },
              ]}
            />
            <div className="mt-4 lg:mt-5">
              <Gallery
                images={images}
                name={product.name}
                active={active}
                setActive={setActive}
                overlay={
                  (book.previewUrl || showWtr) && (
                    <div className="animate-float pointer-events-none absolute inset-x-3 bottom-3 z-10 flex flex-wrap justify-center gap-2">
                      {book.previewUrl && (
                        <button
                          type="button"
                          onClick={() => setPreviewOpen(true)}
                          className="pointer-events-auto inline-flex h-10 items-center gap-2 rounded-full border border-line bg-surface/95 px-4 text-sm font-medium text-ink shadow-pop backdrop-blur transition-colors hover:border-ink"
                        >
                          <BookOpen className="size-4" /> Ektu Pore Dekhun
                        </button>
                      )}
                      {showWtr && (
                        <button
                          type="button"
                          onClick={markWantToRead}
                          disabled={wtr}
                          className={cn(
                            'pointer-events-auto inline-flex h-10 items-center gap-2 rounded-full border px-4 text-sm font-medium shadow-pop backdrop-blur transition-colors',
                            wtr ? 'border-line bg-surface/95 text-ink-3' : 'border-line bg-surface/95 text-ink hover:border-ink'
                          )}
                        >
                          <BookmarkPlus className={cn('size-4', wtr && 'fill-primary text-primary')} />
                          {wtr ? 'Added to your list' : 'I want to read this'}
                        </button>
                      )}
                    </div>
                  )
                }
              />
            </div>
            <Dialog open={previewOpen} onOpenChange={setPreviewOpen}>
              <DialogContent className="max-w-3xl">
                <DialogTitle>{book.previewUrl ? 'Sample preview' : product.name}</DialogTitle>
                {book.previewUrl && (
                  <>
                    <iframe src={previewSrc} title={`Preview: ${product.name}`} className="h-[70dvh] w-full rounded-xl border border-line bg-white" />
                    <a href={directMediaUrl(book.previewUrl)} target="_blank" rel="noreferrer" className="mt-2 inline-flex items-center gap-1.5 text-sm text-ink-3 hover:text-ink">
                      <BookOpen className="size-4" /> Open preview in a new tab
                    </a>
                  </>
                )}
              </DialogContent>
            </Dialog>
          </div>

          <div>
            {product.brand && <div className="text-sm text-ink-3">{product.brand}</div>}
            <h1 className="mt-1 text-2xl font-semibold leading-tight sm:text-[32px]">{product.name}</h1>
            <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-ink-3">
              {product.numReviews > 0 ? (
                <a href="#reviews" className="inline-flex items-center gap-2 hover:text-ink">
                  <Stars value={product.rating} /> {product.rating.toFixed(1)} · {product.numReviews} reviews
                </a>
              ) : (
                <span>No reviews yet</span>
              )}
              {product.sold > 0 && <span className="tabular-nums">{product.sold.toLocaleString('en-IN')} sold</span>}
            </div>

            {(book.author || book.publisher || book.subject) && (
              <div className="mt-3 space-y-1 text-sm text-ink-2">
                {book.author && <div><span className="text-ink-3">Author:</span> <span className="font-medium text-ink">{book.author}</span></div>}
                {book.publisher && <div><span className="text-ink-3">Publisher:</span> {book.publisher}</div>}
                {book.subject && <div><span className="text-ink-3">Subject:</span> {book.subject}</div>}
              </div>
            )}
            {showWtr && wtrTotal > 0 && (
              <div className="mt-2 inline-flex items-center gap-1.5 text-sm font-medium text-ink-2">
                <Users className="size-4 text-ink-3" /> {wtrTotal.toLocaleString('en-IN')} {wtrTotal === 1 ? 'user wants' : 'users want'} this item!
              </div>
            )}

            <div className="mt-6 flex items-center gap-3">
              <Price value={price} compare={product.price} size="xl" />
              {off > 0 && <span className="rounded-md bg-primary-soft px-2 py-0.5 text-sm font-medium text-primary-dark tabular-nums">Save {off}%</span>}
              {book.badge && <span className="rounded-md bg-ink px-2 py-0.5 text-sm font-medium text-white">{book.badge}</span>}
            </div>

            {(book.savedAmount > 0 || book.promoCode || book.offerEndsAt || book.lowStockNote) && (
              <div className="mt-3 space-y-2">
                {(book.savedAmount > 0 || book.promoCode) && (
                  <div className="flex flex-wrap items-center gap-2 text-sm">
                    {book.savedAmount > 0 && <span className="font-medium text-primary-dark">You save {formatPrice(book.savedAmount)}</span>}
                    {book.promoCode && (
                      <button
                        type="button"
                        onClick={() => { navigator.clipboard?.writeText(book.promoCode); showToast('Promo code copied', 'neutral') }}
                        className="inline-flex items-center gap-1.5 rounded-lg border border-dashed border-line-strong px-2.5 py-1 font-mono text-xs font-semibold tracking-wide text-ink-2 hover:border-ink hover:text-ink"
                        title="Tap to copy"
                      >
                        <Tag className="size-3.5" /> {book.promoCode}
                      </button>
                    )}
                  </div>
                )}
                <OfferCountdown endsAt={book.offerEndsAt} />
                {book.lowStockNote && (
                  <div className="flex items-center gap-2 rounded-xl bg-warning-soft px-3 py-2 text-sm font-medium text-warning">
                    <AlertTriangle className="size-4 shrink-0" /> {book.lowStockNote}
                  </div>
                )}
              </div>
            )}

            {variations.length > 0 && (
              <div id="variations" className="mt-8 space-y-5">
                {variations.map((v) => (
                  <fieldset key={v.name}>
                    <legend className="mb-2.5 text-sm">
                      <span className="font-medium">{v.name}</span>
                      {selected[v.name] ? <span className="text-ink-2">: {selected[v.name]}</span> : missing && <span className="text-danger"> — please choose</span>}
                    </legend>
                    <div className="flex flex-wrap gap-2">
                      {v.options.map((o) => {
                        const on = selected[v.name] === o
                        const pic = v.optionImages?.[o]
                        return (
                          <button
                            key={o}
                            type="button"
                            onClick={() => setSelected((s) => ({ ...s, [v.name]: o }))}
                            aria-pressed={on}
                            className={cn(
                              'inline-flex h-11 items-center gap-2 rounded-xl border px-4 text-sm transition-colors',
                              pic && 'pl-1.5',
                              on ? 'border-ink bg-ink text-white' : 'border-line-strong bg-surface hover:border-ink'
                            )}
                          >
                            {pic && <img src={imgUrl(pic, 64)} alt="" className="size-8 rounded-lg object-cover" />}
                            {o}
                          </button>
                        )
                      })}
                    </div>
                  </fieldset>
                ))}
              </div>
            )}

            <div className="mt-8">
              {soldOut ? (
                <div className="rounded-xl bg-subtle p-4 text-sm text-ink-2">This item is sold out right now. Save it to your wishlist and check back soon.</div>
              ) : (
                <div className="flex items-center gap-3 text-sm">
                  <QtyStepper value={qty} max={Math.min(99, product.stock)} onChange={(q) => setQty(Math.max(1, Math.min(product.stock, q)))} />
                  <span className={lowStock ? 'font-medium text-warning' : 'text-ink-3'}>
                    {lowStock ? `Only ${product.stock} left` : 'In stock'}
                  </span>
                </div>
              )}

              <div className="mt-4 hidden gap-3 sm:flex">
                {!soldOut && (
                  <>
                    <Button variant="primary" size="lg" className="flex-1" onClick={() => add(true)}>Buy now</Button>
                    <Button variant="dark" size="lg" className="flex-1" onClick={() => add(false)}>Add to cart</Button>
                  </>
                )}
                <Button variant="outline" size="lg" className={cn(soldOut && 'flex-1', 'px-4')} onClick={() => toggleWishlist(product)} aria-pressed={wished} aria-label={wished ? 'Remove from wishlist' : 'Save to wishlist'}>
                  <Heart className={cn(wished && 'fill-primary text-primary')} /> {soldOut && (wished ? 'Saved' : 'Save to wishlist')}
                </Button>
                <Button variant="outline" size="lg" className="px-4" onClick={share} aria-label="Share"><Share2 /></Button>
              </div>
            </div>

            <ul className="mt-8 divide-y divide-line rounded-2xl border border-line bg-surface">
              <li className="flex gap-3 p-4">
                <Truck className="mt-0.5 size-5 shrink-0 text-ink-2" strokeWidth={1.75} />
                <div className="text-sm">
                  <div className="font-medium">Delivery</div>
                  <div className="mt-0.5 text-ink-2">
                    {d.insideLabel || 'Inside Dhaka'}: {formatPrice(d.inside)}{d.insideEta ? `, ${d.insideEta}` : ''} · {d.outsideLabel || 'Outside Dhaka'}: {formatPrice(d.outside)}{d.outsideEta ? `, ${d.outsideEta}` : ''}
                  </div>
                  {d.freeThreshold > 0 && <div className="mt-0.5 text-ink-3">Free on orders over {formatPrice(d.freeThreshold)}</div>}
                </div>
              </li>
              {(site.promises || []).slice(0, 3).map((p, i) => {
                const Icon = PROMISE_ICON[i] || ShieldCheck
                return (
                  <li key={i} className="flex gap-3 p-4">
                    <Icon className="mt-0.5 size-5 shrink-0 text-ink-2" strokeWidth={1.75} />
                    <div className="text-sm">
                      <div className="font-medium">{p.title}</div>
                      <div className="mt-0.5 text-ink-2">{p.text}</div>
                    </div>
                  </li>
                )
              })}
            </ul>

            {product.description && (
              <div className="mt-8">
                <h2 className="text-base font-semibold">About this product</h2>
                <div className="mt-3 space-y-3 whitespace-pre-line text-[15px] leading-relaxed text-ink-2">{product.description}</div>
              </div>
            )}
            {(product.sku || product.category || bookSpecs.length > 0) && (
              <dl className="mt-6 grid grid-cols-[auto_1fr] gap-x-6 gap-y-1.5 text-sm">
                {product.category && (<><dt className="text-ink-3">Category</dt><dd><Link to={`/category/${product.category.slug}`} className="hover:underline">{product.category.name}</Link></dd></>)}
                {product.brand && (<><dt className="text-ink-3">Brand</dt><dd>{product.brand}</dd></>)}
                {product.sku && (<><dt className="text-ink-3">SKU</dt><dd className="tabular-nums">{product.sku}</dd></>)}
                {bookSpecs.map(([label, v]) => (<Fragment key={label}><dt className="text-ink-3">{label}</dt><dd>{v}</dd></Fragment>))}
              </dl>
            )}
          </div>
        </div>

        <div className="mt-16 border-t border-line pt-12">
          <Reviews product={product} onChanged={load} />
        </div>

        {related.length > 0 && (
          <section className="mt-16 border-t border-line pt-12">
            <h2 className="mb-5 text-xl font-semibold sm:text-2xl">You may also like</h2>
            <div className="no-scrollbar -mx-4 grid auto-cols-[62%] grid-flow-col gap-3 overflow-x-auto px-4 sm:mx-0 sm:auto-cols-auto sm:grid-flow-row sm:grid-cols-3 sm:gap-x-5 sm:overflow-visible sm:px-0 lg:grid-cols-4 xl:grid-cols-5">
              {related.slice(0, 10).map((p) => <ProductCard key={p._id} product={p} />)}
            </div>
          </section>
        )}
      </div>

      {/* Mobile buy bar */}
      <div className="fixed inset-x-0 bottom-16 z-30 border-t border-line bg-surface/95 p-3 backdrop-blur sm:hidden">
        {soldOut ? (
          <Button variant="outline" size="lg" className="w-full" onClick={() => toggleWishlist(product)}>
            <Heart className={cn(wished && 'fill-primary text-primary')} /> {wished ? 'Saved to wishlist' : 'Sold out — save for later'}
          </Button>
        ) : (
          <div className="flex gap-2">
            <Button variant="dark" size="lg" className="flex-1" onClick={() => add(false)}>Add to cart</Button>
            <Button variant="primary" size="lg" className="flex-1" onClick={() => add(true)}>Buy now</Button>
          </div>
        )}
      </div>
    </div>
  )
}
