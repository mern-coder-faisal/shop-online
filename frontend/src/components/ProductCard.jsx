import { memo, lazy, Suspense, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { Heart, ShoppingBag, Star, Check, Truck } from 'lucide-react'
import { imgUrl } from '../api'
import { useStore, unitPrice } from '../context/StoreContext'
import { Price, Stars, Skeleton, formatPrice } from './ui/display'
import { cn } from '../lib/utils'

const QuickAdd = lazy(() => import('./QuickAdd'))

function ProductCard({ product, priority = false, view = 'grid', rank }) {
  const { addToCart, toggleWishlist, inWishlist, setCartOpen, site } = useStore()
  const [added, setAdded] = useState(false)
  const [picking, setPicking] = useState(false)
  const timer = useRef()
  const price = unitPrice(product)
  const off = product.discountPrice > 0 && product.price > product.discountPrice
    ? Math.round(((product.price - product.discountPrice) / product.price) * 100)
    : 0
  const wished = inWishlist(product._id)
  const soldOut = product.stock <= 0
  const hasVariations = product.variations?.some((v) => v.options?.length)
  const href = `/product/${product.slug}`

  const save = product.price > price ? product.price - price : 0
  const second = product.images?.[1]
  const lowStock = !soldOut && product.stock <= 5
  const free = site.delivery?.freeThreshold > 0 && price >= site.delivery.freeThreshold

  const onAdd = (e) => {
    e.preventDefault()
    if (soldOut) return
    if (added) return setCartOpen(true)
    if (hasVariations) return setPicking(true)
    addToCart(product, 1, '', false)
    setAdded(true)
    clearTimeout(timer.current)
    timer.current = setTimeout(() => setAdded(false), 2500)
  }

  if (view === 'list') {
    return (
      <article className="group flex gap-4 rounded-2xl border border-line bg-surface p-3 transition-colors hover:border-line-strong sm:gap-5">
        <Link to={href} className="relative aspect-square w-28 shrink-0 overflow-hidden rounded-xl bg-subtle sm:w-40">
          <img src={imgUrl(product.images?.[0], 320)} alt={product.name} loading="lazy" decoding="async" width="160" height="160" className="size-full object-cover" />
        </Link>
        <div className="flex min-w-0 flex-1 flex-col py-1">
          {product.brand && <div className="text-xs text-ink-3">{product.brand}</div>}
          <Link to={href} className="mt-0.5 line-clamp-2 text-[15px] font-medium leading-snug hover:underline">{product.name}</Link>
          {product.numReviews > 0 && <Stars value={product.rating} count={product.numReviews} className="mt-1.5" />}
          <p className="mt-2 hidden line-clamp-2 text-sm text-ink-2 sm:block">{product.description}</p>
          <div className="mt-auto flex items-center justify-between gap-3 pt-3">
            <Price value={price} compare={product.price} />
            {soldOut ? (
              <span className="text-sm text-ink-3">Out of stock</span>
            ) : (
              <button onClick={onAdd} className={cn('inline-flex h-10 items-center gap-1.5 rounded-xl px-4 text-sm font-semibold', added ? 'bg-success text-white' : 'bg-primary-soft text-primary-ink hover:bg-primary-ink hover:text-white')}>
                {added ? <><Check className="size-4" /> Added</> : <><ShoppingBag className="size-4" /> Add to cart</>}
              </button>
            )}
          </div>
        </div>
        {picking && (
          <Suspense fallback={null}>
            <QuickAdd product={product} open={picking} onOpenChange={setPicking} />
          </Suspense>
        )}
      </article>
    )
  }

  return (
    <article className="group relative flex h-full flex-col overflow-hidden rounded-2xl border border-line bg-surface shadow-card transition-[border-color,box-shadow,transform] duration-300 hover:-translate-y-0.5 hover:border-primary/30 hover:shadow-lift">
      <div className="relative aspect-square overflow-hidden bg-subtle">
        <Link to={href} className="absolute inset-0" aria-label={product.name} tabIndex={-1}>
          <img
            src={imgUrl(product.images?.[0], 360)}
            alt=""
            loading={priority ? 'eager' : 'lazy'}
            fetchPriority={priority ? 'high' : undefined}
            decoding="async"
            width="360"
            height="360"
            className={cn(
              'size-full object-cover transition-[transform,opacity] duration-500 ease-out group-hover:scale-[1.05]',
              second && 'lg:group-hover:opacity-0',
              soldOut && 'opacity-50 grayscale'
            )}
          />
          {second && (
            <img
              src={imgUrl(second, 360)}
              alt=""
              loading="lazy"
              decoding="async"
              width="360"
              height="360"
              className="absolute inset-0 hidden size-full object-cover opacity-0 transition-opacity duration-500 lg:block lg:group-hover:opacity-100"
            />
          )}
        </Link>

        <div className="pointer-events-none absolute left-2.5 top-2.5 flex flex-col items-start gap-1.5">
          {rank && (
            <span className={cn('grid h-6 min-w-6 place-items-center rounded-full px-1.5 text-[11px] font-bold tabular-nums shadow-card', rank <= 3 ? 'bg-ink text-white' : 'bg-surface text-ink')}>
              #{rank}
            </span>
          )}
          {off > 0 && <span className="rounded-full bg-primary-ink px-2 py-0.5 text-[11px] font-bold text-white tabular-nums">-{off}%</span>}
          {product.isNew && !off && <span className="rounded-full bg-info px-2 py-0.5 text-[11px] font-semibold text-white">New</span>}
        </div>

        <button
          onClick={() => toggleWishlist(product)}
          aria-label={wished ? 'Remove from wishlist' : 'Save to wishlist'}
          aria-pressed={wished}
          className={cn(
            'absolute right-2.5 top-2.5 grid size-9 place-items-center rounded-full bg-surface/95 shadow-card backdrop-blur transition-[transform,color,opacity] hover:scale-110 active:scale-95',
            wished ? 'text-primary' : 'text-ink-2 hover:text-primary-ink lg:opacity-0 lg:group-hover:opacity-100 lg:focus-visible:opacity-100'
          )}
        >
          <Heart className={cn('size-[18px]', wished && 'fill-current')} />
        </button>

        {soldOut ? (
          <span className="pointer-events-none absolute inset-x-2.5 bottom-2.5 rounded-lg bg-ink/85 py-1.5 text-center text-xs font-semibold text-white backdrop-blur">Out of stock</span>
        ) : lowStock ? (
          <span className="pointer-events-none absolute bottom-2.5 left-2.5 inline-flex items-center gap-1 rounded-full bg-surface/95 px-2 py-0.5 text-[11px] font-semibold text-danger shadow-card">
            <span className="size-1.5 animate-pulse rounded-full bg-danger" /> Only {product.stock} left
          </span>
        ) : null}
      </div>

      <div className="flex flex-1 flex-col p-3 sm:p-3.5">
        {product.category?.name && <div className="mb-1 truncate text-[11px] font-medium uppercase tracking-wider text-ink-3">{product.category.name}</div>}
        <Link to={href} className="line-clamp-2 min-h-[2.6em] text-[13px] font-medium leading-[1.3] text-ink transition-colors hover:text-primary-ink sm:text-sm">
          {product.name}
        </Link>

        <div className="mt-1.5 flex h-4 items-center gap-1 text-xs text-ink-3">
          {product.numReviews > 0 && (
            <>
              <Star className="size-3.5 fill-[#F5A524] text-[#F5A524]" strokeWidth={0} />
              <span className="font-semibold text-ink-2 tabular-nums">{Number(product.rating || 0).toFixed(1)}</span>
              <span className="tabular-nums">({product.numReviews})</span>
            </>
          )}
          {product.sold > 0 && <span className="truncate">{product.numReviews > 0 && '· '}{product.sold} sold</span>}
        </div>

        <div className="mt-2 flex flex-wrap items-center gap-x-2 gap-y-1">
          <span className={cn('text-[17px] font-bold leading-none tracking-tight tabular-nums sm:text-lg', off ? 'text-primary-ink' : 'text-ink')}>{formatPrice(price)}</span>
          {save > 0 && <span className="text-xs leading-none text-ink-3 line-through tabular-nums">{formatPrice(product.price)}</span>}
        </div>
        {(save > 0 || free) && (
          <div className="mt-1.5 flex flex-wrap gap-1">
            {save > 0 && <span className="rounded bg-success-soft px-1.5 py-0.5 text-[11px] font-semibold text-success tabular-nums">Save {formatPrice(save)}</span>}
            {free && <span className="inline-flex items-center gap-1 rounded bg-info-soft px-1.5 py-0.5 text-[11px] font-semibold text-info"><Truck className="size-3" /> Free delivery</span>}
          </div>
        )}

        <div className="mt-auto pt-3">
          <button
            onClick={onAdd}
            disabled={soldOut}
            aria-label={soldOut ? 'Out of stock' : added ? 'Added — open cart' : `Add ${product.name} to cart`}
            className={cn(
              'flex h-10 w-full items-center justify-center gap-1.5 rounded-xl text-[13px] font-semibold transition-[background-color,color,transform] active:scale-[0.97] sm:text-sm',
              soldOut
                ? 'cursor-not-allowed bg-subtle text-ink-3'
                : added
                  ? 'bg-success text-white'
                  : 'bg-primary-soft text-primary-ink hover:bg-primary-ink hover:text-white'
            )}
          >
            {soldOut ? 'Out of stock' : added ? (
              <><Check className="size-4" /> Added · View cart</>
            ) : (
              <><ShoppingBag className="size-4" /> Add to cart</>
            )}
          </button>
        </div>
      </div>

      {picking && (
        <Suspense fallback={null}>
          <QuickAdd product={product} open={picking} onOpenChange={setPicking} />
        </Suspense>
      )}
    </article>
  )
}

export default memo(ProductCard)

export function ProductCardSkeleton() {
  return (
    <div className="overflow-hidden rounded-2xl border border-line bg-surface">
      <Skeleton className="aspect-square rounded-none" />
      <div className="p-3 sm:p-3.5">
        <Skeleton className="h-3 w-1/3" />
        <Skeleton className="mt-2 h-4 w-4/5" />
        <Skeleton className="mt-3 h-5 w-1/2" />
        <Skeleton className="mt-4 h-10 rounded-xl" />
      </div>
    </div>
  )
}

export const gridCls = 'grid grid-cols-2 gap-2.5 sm:grid-cols-3 sm:gap-4 lg:grid-cols-4 xl:grid-cols-5'

export function ProductGrid({ products, loading, count = 10, className, empty }) {
  if (loading)
    return (
      <div className={cn(gridCls, className)}>
        {Array.from({ length: count }).map((_, i) => <ProductCardSkeleton key={i} />)}
      </div>
    )
  if (!products?.length) return empty || <div className="py-16 text-center text-ink-2">No products found.</div>
  return (
    <div className={cn(gridCls, className)}>
      {products.map((p, i) => <ProductCard key={p._id} product={p} priority={i < 2} />)}
    </div>
  )
}
