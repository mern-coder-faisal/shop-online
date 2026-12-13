import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { ArrowRight, ChevronLeft, ChevronRight, Banknote, RotateCcw, ShieldCheck, Truck } from 'lucide-react'
import api, { imgUrl } from '../api'
import { useStore } from '../context/StoreContext'
import ProductCard, { ProductCardSkeleton } from '../components/ProductCard'
import { Skeleton } from '../components/ui/display'
import { useTitle } from '../components/store/shared'
import { cn } from '../lib/utils'

// Widths for the browser to choose from, so phones don't download desktop banners
const srcSet = (img, widths) => widths.map((w) => `${imgUrl(img, w, 1)} ${w}w`).join(', ')

const DEFAULT_SECTIONS = ['hero', 'categories', 'deals', 'featured', 'promise', 'new', 'popular'].map((id) => ({ id, enabled: true }))

function Hero({ banners, loading }) {
  const { site } = useStore()
  const [i, setI] = useState(0)
  const track = useRef(null)
  const count = banners.length

  useEffect(() => {
    if (count < 2) return
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    if (reduce) return
    const t = setInterval(() => setI((x) => (x + 1) % count), 6000)
    return () => clearInterval(t)
  }, [count])

  useEffect(() => {
    const el = track.current
    if (el) el.scrollTo({ left: el.clientWidth * i, behavior: 'smooth' })
  }, [i])

  const onScroll = () => {
    const el = track.current
    if (!el) return
    const n = Math.round(el.scrollLeft / el.clientWidth)
    if (n !== i) setI(n)
  }

  if (loading) return <Skeleton className="aspect-[16/9] w-full rounded-2xl sm:aspect-[3/1]" />

  if (!count) {
    const h = site.home || {}
    return (
      <div className="rounded-2xl border border-line bg-surface px-6 py-14 sm:px-12 sm:py-20">
        <p className="text-sm font-medium text-primary-ink">{site.tagline}</p>
        <h1 className="mt-3 max-w-2xl text-[34px] font-semibold leading-[1.1] tracking-[-0.03em] sm:text-5xl">
          {h.heroTitle || 'Everything you need, delivered to your door.'}
        </h1>
        <p className="mt-4 max-w-xl text-base text-ink-2 sm:text-lg">
          {h.heroText || 'Genuine products from brands you trust. Pay cash when it arrives.'}
        </p>
        <Link to="/products" className="mt-8 inline-flex h-12 items-center gap-2 rounded-xl bg-ink px-6 text-[15px] font-medium text-white hover:bg-ink/85">
          {h.heroCta || 'Start shopping'} <ArrowRight className="size-[18px]" />
        </Link>
      </div>
    )
  }

  return (
    <div className="group relative" aria-roledescription="carousel" aria-label="Featured offers">
      <div ref={track} onScroll={onScroll} className="no-scrollbar flex snap-x snap-mandatory overflow-x-auto rounded-2xl bg-subtle">
        {banners.map((b, n) => {
          const img = (
            <picture>
              {b.imageMobile && <source media="(max-width: 639px)" srcSet={srcSet(b.imageMobile, [400, 640, 960])} sizes="100vw" />}
              <img
                src={imgUrl(b.image, 1280)}
                srcSet={srcSet(b.image, [480, 800, 1280, 1920])}
                sizes="(min-width: 1280px) 1216px, 100vw"
                alt={b.title && b.title !== 'all' ? b.title : 'Offer'}
                width="1280"
                height="427"
                loading={n === 0 ? 'eager' : 'lazy'}
                fetchPriority={n === 0 ? 'high' : undefined}
                decoding={n === 0 ? 'sync' : 'async'}
                className="aspect-[16/9] size-full object-cover sm:aspect-[3/1]"
              />
            </picture>
          )
          return (
            <div key={b._id} className="w-full shrink-0 snap-start" aria-roledescription="slide" aria-label={`${n + 1} of ${count}`}>
              {b.link ? (
                b.link.startsWith('http') ? <a href={b.link}>{img}</a> : <Link to={b.link}>{img}</Link>
              ) : (
                <Link to="/products">{img}</Link>
              )}
            </div>
          )
        })}
      </div>
      {count > 1 && (
        <>
          <button onClick={() => setI((i - 1 + count) % count)} aria-label="Previous slide" className="absolute left-3 top-1/2 hidden size-10 -translate-y-1/2 place-items-center rounded-full bg-surface/90 text-ink opacity-0 shadow-pop transition-opacity group-hover:opacity-100 sm:grid">
            <ChevronLeft className="size-5" />
          </button>
          <button onClick={() => setI((i + 1) % count)} aria-label="Next slide" className="absolute right-3 top-1/2 hidden size-10 -translate-y-1/2 place-items-center rounded-full bg-surface/90 text-ink opacity-0 shadow-pop transition-opacity group-hover:opacity-100 sm:grid">
            <ChevronRight className="size-5" />
          </button>
          <div className="absolute inset-x-0 bottom-3 flex justify-center gap-1.5">
            {banners.map((b, n) => (
              <button
                key={b._id}
                onClick={() => setI(n)}
                aria-label={`Go to slide ${n + 1}`}
                aria-current={n === i}
                className={cn('h-1.5 rounded-full bg-white/90 transition-[width,opacity]', n === i ? 'w-6' : 'w-1.5 opacity-60')}
              />
            ))}
          </div>
        </>
      )}
    </div>
  )
}

function Categories() {
  const { categories } = useStore()
  return (
    <section>
      <Head title="Shop by category" to="/products" link="All products" />
      <div className="no-scrollbar -mx-4 flex gap-3 overflow-x-auto px-4 sm:mx-0 sm:grid sm:grid-cols-4 sm:gap-4 sm:px-0 lg:grid-cols-7">
        {!categories.length &&
          Array.from({ length: 7 }).map((_, i) => (
            <div key={i} className="w-[104px] shrink-0 sm:w-auto">
              <Skeleton className="aspect-square rounded-2xl" />
              <Skeleton className="mx-auto mt-2 h-4 w-2/3" />
            </div>
          ))}
        {categories.slice(0, 14).map((c) => (
          <Link key={c._id} to={`/category/${c.slug}`} className="group w-[104px] shrink-0 sm:w-auto">
            <div className="aspect-square overflow-hidden rounded-2xl bg-subtle">
              {c.image && (
                <img src={imgUrl(c.image, 200)} alt="" loading="lazy" decoding="async" width="200" height="200" className="size-full object-cover transition-transform duration-500 group-hover:scale-[1.04]" />
              )}
            </div>
            <div className="mt-2 line-clamp-2 text-center text-[13px] leading-snug text-ink-2 group-hover:text-ink sm:text-sm">{c.name}</div>
          </Link>
        ))}
      </div>
    </section>
  )
}

function Head({ title, subtitle, to, link = 'View all' }) {
  return (
    <div className="mb-5 flex items-end justify-between gap-4">
      <div>
        <h2 className="text-xl font-semibold sm:text-2xl">{title}</h2>
        {subtitle && <p className="mt-1 text-sm text-ink-2">{subtitle}</p>}
      </div>
      {to && (
        <Link to={to} className="inline-flex shrink-0 items-center gap-1 text-sm font-medium text-ink-2 hover:text-ink">
          {link} <ArrowRight className="size-4" />
        </Link>
      )}
    </div>
  )
}

function Rail({ title, subtitle, to, products, loading }) {
  if (!loading && !products?.length) return null
  return (
    <section>
      <Head title={title} subtitle={subtitle} to={to} />
      <div className="no-scrollbar -mx-4 grid auto-cols-[44%] grid-flow-col gap-3 overflow-x-auto px-4 sm:mx-0 sm:auto-cols-auto sm:grid-flow-row sm:grid-cols-3 sm:gap-x-5 sm:gap-y-7 sm:overflow-visible sm:px-0 lg:grid-cols-4 xl:grid-cols-5">
        {loading
          ? Array.from({ length: 5 }).map((_, i) => <ProductCardSkeleton key={i} />)
          : products.slice(0, 10).map((p) => <ProductCard key={p._id} product={p} />)}
      </div>
    </section>
  )
}

const PROMISE_ICONS = [Banknote, RotateCcw, ShieldCheck, Truck]

function Promise() {
  const { site } = useStore()
  const items = site.promises?.length ? site.promises : []
  if (!items.length) return null
  return (
    <section className="grid grid-cols-2 gap-px overflow-hidden rounded-2xl border border-line bg-line lg:grid-cols-4">
      {items.slice(0, 4).map((p, n) => {
        const Icon = PROMISE_ICONS[n % 4]
        return (
          <div key={n} className="flex flex-col gap-3 bg-surface p-5 sm:flex-row sm:items-center sm:gap-4 sm:p-6">
            <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-subtle">
              <Icon className="size-5" strokeWidth={1.75} />
            </span>
            <div>
              <div className="text-sm font-medium sm:text-[15px]">{p.title}</div>
              <div className="mt-0.5 text-[13px] text-ink-3">{p.text}</div>
            </div>
          </div>
        )
      })}
    </section>
  )
}

export default function Home() {
  const { site } = useStore()
  const [banners, setBanners] = useState([])
  const [bLoading, setBLoading] = useState(true)
  const [data, setData] = useState(null)
  const [error, setError] = useState(false)
  useTitle('')

  useEffect(() => {
    // index.html starts these requests before the app script loads; use them once
    const boot = window.__boot || {}
    window.__boot = null
    const get = (key, path) => (boot[key] ? boot[key].then((d) => d || api.get(path).then((r) => r.data)) : api.get(path).then((r) => r.data))
    get('banners', '/banners').then((d) => setBanners(d || [])).catch(() => {}).finally(() => setBLoading(false))
    get('home', '/products/home').then((d) => setData(d)).catch(() => setError(true))
  }, [])

  const loading = !data && !error
  const sections = site.home?.sections?.length ? site.home.sections : DEFAULT_SECTIONS

  const render = (id) => {
    switch (id) {
      case 'hero':
        return <Hero banners={banners} loading={bLoading} />
      case 'categories':
        return <Categories />
      case 'deals':
        return <Rail title="Today's deals" subtitle="Marked down for a limited time" to="/products?deals=true" products={data?.deals} loading={loading} />
      case 'featured':
        return <Rail title="Featured" to="/products?featured=true" products={data?.featured} loading={loading} />
      case 'promise':
        return <Promise />
      case 'new':
        return <Rail title="New arrivals" to="/products?isNew=true" products={data?.isNew} loading={loading} />
      case 'popular':
        return <Rail title="Best sellers" subtitle="What other customers are buying" to="/products?sort=popular" products={data?.popular} loading={loading} />
      default:
        return null
    }
  }

  return (
    <div className="container-x space-y-12 pb-4 pt-4 sm:space-y-16 sm:pt-6">
      {sections.filter((s) => s.enabled !== false).map((s) => (
        <div key={s.id}>{render(s.id)}</div>
      ))}
      {error && (
        <div className="rounded-2xl border border-line bg-surface p-8 text-center text-sm text-ink-2">
          We couldn't load products right now. <button onClick={() => location.reload()} className="font-medium text-ink underline underline-offset-4">Try again</button>
        </div>
      )}
    </div>
  )
}
