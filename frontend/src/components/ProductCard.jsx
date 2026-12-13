import { memo } from 'react'
import { Link } from 'react-router-dom'
import { Heart, Plus, ShoppingBag, Star } from 'lucide-react'
import { imgUrl } from '../api'
import { useStore, unitPrice } from '../context/StoreContext'
import { Price, Stars, Skeleton, formatPrice } from './ui/display'
import { cn } from '../lib/utils'

function ProductCard({ product, priority = false, view = 'grid', rank }) {
  const { addToCart, toggleWishlist, inWishlist } = useStore()
  const price = unitPrice(product)
  const off = product.discountPrice > 0 && product.price > product.discountPrice
    ? Math.round(((product.price - product.discountPrice) / product.price) * 100)
    : 0
  const wished = inWishlist(product._id)
  const soldOut = product.stock <= 0
  const hasVariations = product.variations?.some((v) => v.options?.length)
  const href = `/product/${product.slug}`

  const quickAdd = (e) => {
    e.preventDefault()
    if (soldOut) return
    if (hasVariations) return // variations are chosen on the product page
    addToCart(product, 1, '', false)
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
              <span className="text-sm text-ink-3">Sold out</span>
            ) : hasVariations ? (
              <Link to={href} className="inline-flex h-9 items-center rounded-xl border border-line-strong px-3.5 text-sm font-medium hover:bg-subtle">Choose options</Link>
            ) : (
              <button onClick={quickAdd} className="inline-flex h-9 items-center gap-1.5 rounded-xl bg-ink px-3.5 text-sm font-medium text-white hover:bg-ink/85">
                <Plus className="size-4" /> Add
              </button>
            )}
          </div>
        </div>
      </article>
    )
  }

  const save = product.price > price ? product.price - price : 0

  return (
    <article className="group relative flex h-full flex-col rounded-xl border border-line bg-surface p-2 transition-[border-color,box-shadow] hover:border-line-strong hover:shadow-pop sm:p-2.5">
      <div className="relative aspect-square overflow-hidden rounded-lg bg-subtle">
        <Link to={href} className="absolute inset-0" aria-label={product.name} tabIndex={-1}>
          <img
            src={imgUrl(product.images?.[0], 360)}
            alt=""
            loading={priority ? 'eager' : 'lazy'}
            fetchPriority={priority ? 'high' : undefined}
            decoding="async"
            width="360"
            height="360"
            className={cn('size-full object-cover transition-transform duration-500 ease-out group-hover:scale-[1.04]', soldOut && 'opacity-60')}
          />
        </Link>
        <div className="pointer-events-none absolute left-2 top-2 flex flex-col items-start gap-1">
          {rank && <span className={cn('grid size-7 place-items-center rounded-full text-xs font-bold tabular-nums', rank <= 3 ? 'bg-ink text-white' : 'bg-surface text-ink')}>#{rank}</span>}
          {off > 0 && <span className="rounded-md bg-primary-ink px-1.5 py-0.5 text-[11px] font-bold text-white tabular-nums">{off}% OFF</span>}
          {product.isNew && !off && <span className="rounded-md bg-info px-1.5 py-0.5 text-[11px] font-semibold text-white">NEW</span>}
          {soldOut && <span className="rounded-md bg-ink px-1.5 py-0.5 text-[11px] font-semibold text-white">Sold out</span>}
        </div>
        <button
          onClick={() => toggleWishlist(product)}
          aria-label={wished ? 'Remove from wishlist' : 'Save to wishlist'}
          aria-pressed={wished}
          className={cn(
            'absolute right-2 top-2 grid size-8 place-items-center rounded-full bg-surface text-ink-2 shadow-card transition-[opacity,color] hover:text-primary-ink focus-visible:opacity-100',
            wished ? 'opacity-100' : 'sm:opacity-0 sm:group-hover:opacity-100'
          )}
        >
          <Heart className={cn('size-4', wished && 'fill-primary text-primary')} />
        </button>
      </div>

      <div className="flex flex-1 flex-col px-0.5 pt-2.5">
        <Link to={href} className="line-clamp-2 min-h-[2.6em] text-[13px] font-medium leading-[1.3] text-ink hover:text-primary-ink sm:text-sm">
          {product.name}
        </Link>
        {product.numReviews > 0 ? (
          <span className="mt-1.5 inline-flex items-center gap-1 text-xs text-ink-3">
            <Star className="size-3.5 fill-[#F5A524] text-[#F5A524]" strokeWidth={0} />
            <span className="font-medium text-ink-2 tabular-nums">{Number(product.rating || 0).toFixed(1)}</span>
            <span className="tabular-nums">({product.numReviews})</span>
            {product.sold > 0 && <span className="truncate">· {product.sold} sold</span>}
          </span>
        ) : (
          <span className="mt-1.5 h-4" />
        )}
        <div className="mt-1.5 flex flex-wrap items-baseline gap-x-2">
          <span className={cn('text-base font-bold tabular-nums sm:text-[17px]', off ? 'text-primary-ink' : 'text-ink')}>{formatPrice(price)}</span>
          {save > 0 && <span className="text-xs text-ink-3 line-through tabular-nums">{formatPrice(product.price)}</span>}
        </div>
        <div className="mt-auto pt-2.5">
          {soldOut ? (
            <span className="flex h-9 items-center justify-center rounded-lg bg-subtle text-[13px] font-medium text-ink-3">Out of stock</span>
          ) : hasVariations ? (
            <Link to={href} className="flex h-9 items-center justify-center gap-1.5 rounded-lg border border-line-strong text-[13px] font-semibold text-ink transition-colors hover:border-ink hover:bg-ink hover:text-white">
              Choose options
            </Link>
          ) : (
            <button
              onClick={quickAdd}
              aria-label={`Add ${product.name} to cart`}
              className="flex h-9 w-full items-center justify-center gap-1.5 rounded-lg bg-primary-soft text-[13px] font-semibold text-primary-ink transition-colors hover:bg-primary-ink hover:text-white active:scale-[0.98]"
            >
              <ShoppingBag className="size-4" /> Add to cart
            </button>
          )}
        </div>
      </div>
    </article>
  )
}

export default memo(ProductCard)

export function ProductCardSkeleton() {
  return (
    <div className="rounded-xl border border-line bg-surface p-2 sm:p-2.5">
      <Skeleton className="aspect-square rounded-lg" />
      <Skeleton className="mt-3 h-4 w-4/5" />
      <Skeleton className="mt-2 h-4 w-1/3" />
      <Skeleton className="mt-3 h-9 rounded-lg" />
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
