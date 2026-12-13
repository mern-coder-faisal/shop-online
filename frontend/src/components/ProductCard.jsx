import { memo } from 'react'
import { Link } from 'react-router-dom'
import { Heart, Plus } from 'lucide-react'
import { imgUrl } from '../api'
import { useStore, unitPrice } from '../context/StoreContext'
import { Price, Stars, Skeleton } from './ui/display'
import { cn } from '../lib/utils'

function ProductCard({ product, priority = false, view = 'grid' }) {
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

  return (
    <article className="group flex flex-col">
      <div className="relative aspect-square overflow-hidden rounded-2xl bg-subtle">
        <Link to={href} className="absolute inset-0" aria-label={product.name} tabIndex={-1}>
          <img
            src={imgUrl(product.images?.[0], 360)}
            alt=""
            loading={priority ? 'eager' : 'lazy'}
            fetchPriority={priority ? 'high' : undefined}
            decoding="async"
            width="360"
            height="360"
            className={cn('size-full object-cover transition-transform duration-500 ease-out group-hover:scale-[1.03]', soldOut && 'opacity-60')}
          />
        </Link>
        <div className="pointer-events-none absolute left-2.5 top-2.5 flex flex-col items-start gap-1">
          {off > 0 && <span className="rounded-md bg-primary-ink px-1.5 py-0.5 text-xs font-semibold text-white tabular-nums">−{off}%</span>}
          {product.isNew && !off && <span className="rounded-md bg-surface px-1.5 py-0.5 text-xs font-medium text-ink">New</span>}
          {soldOut && <span className="rounded-md bg-ink px-1.5 py-0.5 text-xs font-medium text-white">Sold out</span>}
        </div>
        <button
          onClick={() => toggleWishlist(product)}
          aria-label={wished ? 'Remove from wishlist' : 'Save to wishlist'}
          aria-pressed={wished}
          className={cn(
            'absolute right-2 top-2 grid size-9 place-items-center rounded-full bg-surface/90 text-ink-2 transition-[opacity,color] hover:text-ink focus-visible:opacity-100',
            wished ? 'opacity-100' : 'sm:opacity-0 sm:group-hover:opacity-100'
          )}
        >
          <Heart className={cn('size-[18px]', wished && 'fill-primary text-primary')} />
        </button>
        {!soldOut && !hasVariations && (
          <button
            onClick={quickAdd}
            aria-label={`Add ${product.name} to cart`}
            className="absolute bottom-2.5 right-2.5 grid size-10 place-items-center rounded-full bg-surface text-ink shadow-pop transition-[background-color,color,transform] hover:bg-ink hover:text-white active:scale-95"
          >
            <Plus className="size-5" />
          </button>
        )}
      </div>

      <div className="flex flex-1 flex-col pt-3">
        <Link to={href} className="line-clamp-2 text-sm leading-snug text-ink hover:underline sm:text-[15px]">
          {product.name}
        </Link>
        {product.numReviews > 0 && <Stars value={product.rating} count={product.numReviews} className="mt-1" />}
        <Price value={price} compare={product.price} className="mt-1.5" />
      </div>
    </article>
  )
}

export default memo(ProductCard)

export function ProductCardSkeleton() {
  return (
    <div>
      <Skeleton className="aspect-square rounded-2xl" />
      <Skeleton className="mt-3 h-4 w-4/5" />
      <Skeleton className="mt-2 h-4 w-1/3" />
    </div>
  )
}

export const gridCls = 'grid grid-cols-2 gap-x-3 gap-y-7 sm:grid-cols-3 sm:gap-x-5 lg:grid-cols-4 xl:grid-cols-5'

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
