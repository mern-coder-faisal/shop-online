import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  ArrowRight, ChevronLeft, ChevronRight, Banknote, RotateCcw, ShieldCheck, Truck, Flame, Zap, BadgeCheck, TrendingUp, LayoutGrid,
} from 'lucide-react'
import api, { imgUrl } from '../api'
import { useStore } from '../context/StoreContext'
import ProductCard, { ProductCardSkeleton } from '../components/ProductCard'
import { Skeleton } from '../components/ui/display'
import { useTitle } from '../components/store/shared'
import { cn, videoEmbedUrl } from '../lib/utils'

// Widths for the browser to choose from, so phones don't download desktop banners
const srcSet = (img, widths) => widths.map((w) => `${imgUrl(img, w, 1)} ${w}w`).join(', ')
// Keep in step with the banner preload in index.html
const HERO_SIZES = '(min-width: 1280px) 944px, (min-width: 1024px) calc(100vw - 336px), 100vw'

const SECTION_IDS = ['hero', 'promise', 'deals', 'categories', 'books', 'featured', 'new', 'departments', 'popular']

// Soft tints that rotate through category tiles and department panels
const TINTS = ['#FFF1EA', '#E8F5EC', '#E8EFFD', '#FEF3E2', '#F3EAFD', '#E3F4F6', '#FDECEF']

const SCROLLER_BASE =
  'no-scrollbar grid auto-cols-[60%] grid-flow-col gap-3 overflow-x-auto pb-2 cursor-grab select-none active:cursor-grabbing sm:auto-cols-[31%]'

// Draggable on mouse, touch-native on mobile, optional auto-advance
function Scroller({ desktop = '', auto = false, children }) {
  const ref = useRef(null)
  const st = useRef({ down: false, x: 0, l: 0, moved: false, paused: false })

  const down = (e) => {
    if (e.pointerType !== 'mouse') return
    const el = ref.current
    if (!el) return
    st.current.down = true
    st.current.x = e.clientX
    st.current.l = el.scrollLeft
    st.current.moved = false
  }
  const move = (e) => {
    const s = st.current
    const el = ref.current
    if (!s.down || !el || e.pointerType !== 'mouse') return
    const dx = e.clientX - s.x
    if (Math.abs(dx) > 4) s.moved = true
    el.scrollLeft = s.l - dx
  }
  const up = () => { if (st.current.down) st.current.down = false }
  const clickCapture = (e) => {
    if (st.current.moved) {
      e.preventDefault()
      e.stopPropagation()
      st.current.moved = false
    }
  }

  useEffect(() => {
    if (!auto) return
    const el = ref.current
    if (!el) return
    const t = setInterval(() => {
      const s = st.current
      if (s.down || s.paused || document.hidden) return
      const max = el.scrollWidth - el.clientWidth
      if (max <= 0) return
      if (el.scrollLeft >= max - 8) el.scrollLeft = 0
      else el.scrollBy({ left: el.clientWidth * 0.8, behavior: 'smooth' })
    }, 3500)
    return () => clearInterval(t)
  }, [auto])

  return (
    <div
      ref={ref}
      onPointerDown={down}
      onPointerMove={move}
      onPointerUp={up}
      onPointerLeave={up}
      onClickCapture={clickCapture}
      onMouseEnter={() => { st.current.paused = true }}
      onMouseLeave={() => { st.current.paused = false }}
      className={cn(SCROLLER_BASE, desktop)}
    >
      {children}
    </div>
  )
}

/* ---------------------------------------------------------------- hero */

// Real aspect ratio of a Vimeo/YouTube video via oEmbed (defaults to 16:9)
function useVideoAspect(url) {
  const [ar, setAr] = useState(16 / 9)
  useEffect(() => {
    const u = String(url || '')
    const vimeo = u.match(/vimeo\.com\/(?:video\/)?(\d+)/)
    const yt = u.match(/(?:youtube\.com\/(?:watch\?[^#]*v=|embed\/|shorts\/)|youtu\.be\/)([\w-]{6,})/)
    const endpoint = vimeo
      ? `https://vimeo.com/api/oembed.json?url=${encodeURIComponent(u)}`
      : yt
        ? `https://www.youtube.com/oembed?url=${encodeURIComponent(u)}&format=json`
        : null
    if (!endpoint) return
    let alive = true
    fetch(endpoint)
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => { if (alive && d?.width && d?.height) setAr(d.width / d.height) })
      .catch(() => {})
    return () => { alive = false }
  }, [url])
  return ar
}

// Embedded video that cover-fills the 3:1 banner whatever its real aspect is
function VideoEmbed({ url, title }) {
  const ar = useVideoAspect(url)
  const embed = videoEmbedUrl(url)
  if (!embed) return null
  // Container is 3:1. Videos wider than that match height, others match width.
  const style =
    ar > 3
      ? { aspectRatio: ar, height: '100%', position: 'absolute', left: '50%', top: 0, transform: 'translateX(-50%)' }
      : { aspectRatio: ar, width: '100%', position: 'absolute', left: 0, top: '50%', transform: 'translateY(-50%)' }
  return (
    <div className="relative aspect-[3/1] overflow-hidden">
      <iframe src={embed} title={title} style={style} className="border-0" allow="autoplay; fullscreen" allowFullScreen />
    </div>
  )
}

function Carousel({ banners, loading }) {
  const { site } = useStore()
  const [i, setI] = useState(0)
  const [dragX, setDragX] = useState(0)
  const [dragging, setDragging] = useState(false)
  const [instant, setInstant] = useState(false)
  const wrap = useRef(null)
  const [w, setW] = useState(0)
  const drag = useRef({ down: false, x: 0, dx: 0, moved: false })
  const count = banners.length
  const loop = count > 1
  // Slides rendered = banners + a clone of the first, so the loop is seamless
  const total = loop ? count + 1 : count
  const active = loop && i === count ? 0 : i

  // Slide width = wrapper width; keep it updated on resize
  useEffect(() => {
    const el = wrap.current
    if (!el) return
    const measure = () => setW(el.clientWidth)
    measure()
    const ro = new ResizeObserver(measure)
    ro.observe(el)
    return () => ro.disconnect()
  }, [count])

  useEffect(() => {
    if (!loop) return
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
    const t = setInterval(() => {
      if (drag.current.down) return
      setI((x) => (x + 1) % total)
    }, 6000)
    return () => clearInterval(t)
  }, [loop, total])

  // Reached the clone of slide 1: after it glides into view, jump back
  // to the real first slide with no animation — the loop looks endless.
  useEffect(() => {
    if (!loop || i !== count) return
    const t = setTimeout(() => {
      setInstant(true)
      setI(0)
      requestAnimationFrame(() => requestAnimationFrame(() => setInstant(false)))
    }, 750)
    return () => clearTimeout(t)
  }, [i, count, loop])

  // Pointer drag for mouse AND touch (no native scroll anymore)
  const onDown = (e) => {
    if (!w) return
    drag.current = { down: true, x: e.clientX, dx: 0, moved: false }
    setDragging(true)
  }
  const onMove = (e) => {
    const d = drag.current
    if (!d.down) return
    d.dx = e.clientX - d.x
    if (Math.abs(d.dx) > 4) d.moved = true
    setDragX(d.dx)
  }
  const onUp = () => {
    const d = drag.current
    if (!d.down) return
    d.down = false
    setDragging(false)
    const dx = d.dx
    let next = i
    if (dx < -w * 0.18) next = Math.min(i + 1, total - 1)
    else if (dx > w * 0.18) next = Math.max(i - 1, 0)
    setI(next)
    setDragX(0)
  }
  const onClickCapture = (e) => {
    if (drag.current.moved) {
      e.preventDefault()
      e.stopPropagation()
      drag.current.moved = false
    }
  }

  if (loading) return <Skeleton className="aspect-[3/1] w-full rounded-2xl" />

  if (!count) {
    const h = site.home || {}
    return (
      <div className="flex h-full flex-col justify-center rounded-2xl bg-ink px-6 py-12 text-white sm:px-12">
        <p className="text-sm font-medium text-primary">{site.tagline}</p>
        <h1 className="mt-3 max-w-2xl text-[32px] font-semibold leading-[1.1] tracking-[-0.03em] sm:text-5xl">
          {h.heroTitle || 'Everything you need, delivered to your door.'}
        </h1>
        <p className="mt-4 max-w-xl text-base text-white/70 sm:text-lg">
          {h.heroText || 'Genuine products from brands you trust. Pay cash when it arrives.'}
        </p>
        <Link to="/products" className="mt-8 inline-flex h-12 w-fit items-center gap-2 rounded-full bg-primary-ink px-6 text-[15px] font-semibold text-white hover:bg-primary-dark">
          {h.heroCta || 'Start shopping'} <ArrowRight className="size-[18px]" />
        </Link>
      </div>
    )
  }

  const slides = loop ? [...banners, banners[0]] : banners

  return (
    <div ref={wrap} className="group relative overflow-hidden rounded-2xl bg-subtle" aria-roledescription="carousel" aria-label="Featured offers">
      <div
        className="flex cursor-grab select-none active:cursor-grabbing"
        style={{
          transform: `translate3d(${-i * w + dragX}px,0,0)`,
          transition: dragging || instant ? 'none' : 'transform 700ms cubic-bezier(0.22,1,0.36,1)',
          touchAction: 'pan-y',
        }}
        onPointerDown={onDown}
        onPointerMove={onMove}
        onPointerUp={onUp}
        onPointerLeave={onUp}
        onClickCapture={onClickCapture}
        onDragStart={(e) => e.preventDefault()}
      >
        {slides.map((b, n) => {
          const isClone = n === count
          const mediaCls = cn('size-full object-cover sm:aspect-[3/1]', b.imageMobile && !b.video ? 'aspect-[16/9]' : 'aspect-[3/1]')
          const img = b.video ? (
            videoEmbedUrl(b.video) ? (
              <VideoEmbed url={b.video} title={b.title && b.title !== 'all' ? b.title : 'Video'} />
            ) : (
              <video
                src={b.video}
                autoPlay
                muted
                loop
                playsInline
                preload={n === 0 ? 'auto' : 'metadata'}
                className={mediaCls}
              />
            )
          ) : (
            <picture>
              {b.imageMobile && <source media="(max-width: 639px)" srcSet={srcSet(b.imageMobile, [400, 640, 960])} sizes="100vw" />}
              <img
                src={imgUrl(b.image, 1280)}
                srcSet={srcSet(b.image, [480, 800, 1280, 1920])}
                sizes={HERO_SIZES}
                alt={b.title && b.title !== 'all' ? b.title : 'Offer'}
                draggable={false}
                width="1280"
                height="427"
                loading="eager"
                fetchPriority={n === 0 ? 'high' : undefined}
                decoding={n === 0 ? 'sync' : 'async'}
                className={mediaCls}
              />
            </picture>
          )
          return (
            <div key={isClone ? `clone-${b._id}` : b._id} className="w-full shrink-0 snap-start" aria-roledescription="slide" aria-label={`${(n % count) + 1} of ${count}`}>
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
          <button onClick={() => setI((i - 1 + total) % total)} aria-label="Previous slide" className="absolute left-3 top-1/2 hidden size-10 -translate-y-1/2 place-items-center rounded-full bg-surface/90 text-ink opacity-0 transition-opacity group-hover:opacity-100 sm:grid">
            <ChevronLeft className="size-5" />
          </button>
          <button onClick={() => setI((i + 1) % total)} aria-label="Next slide" className="absolute right-3 top-1/2 hidden size-10 -translate-y-1/2 place-items-center rounded-full bg-surface/90 text-ink opacity-0 transition-opacity group-hover:opacity-100 sm:grid">
            <ChevronRight className="size-5" />
          </button>
          <div className="absolute inset-x-0 bottom-3 flex justify-center gap-1.5">
            {banners.map((b, n) => (
              <button
                key={b._id}
                onClick={() => setI(n)}
                aria-label={`Go to slide ${n + 1}`}
                aria-current={n === active}
                className={cn('h-1.5 rounded-full bg-white/90 transition-[width,opacity]', n === active ? 'w-6' : 'w-1.5 opacity-60')}
              />
            ))}
          </div>
        </>
      )}
    </div>
  )
}

function CategorySidebar() {
  const { categories } = useStore()
  return (
    <aside className="relative hidden rounded-2xl border border-line bg-surface lg:block" aria-label="Categories">
      <div className="absolute inset-0 flex flex-col overflow-hidden p-2">
        <div className="flex items-center gap-2 px-2.5 pb-2 pt-1.5 text-sm font-semibold">
          <LayoutGrid className="size-4 text-primary-ink" /> Categories
        </div>
        <div className="no-scrollbar flex-1 overflow-y-auto">
          {!categories.length && Array.from({ length: 8 }).map((_, i) => <Skeleton key={i} className="mx-2 my-2 h-6" />)}
          {categories.map((c) => (
            <Link key={c._id} to={`/category/${c.slug}`} className="group flex items-center gap-3 rounded-lg px-2.5 py-[7px] text-sm text-ink-2 hover:bg-primary-soft hover:text-primary-ink">
              <span className="size-6 shrink-0 overflow-hidden rounded-md bg-subtle">
                {c.image && <img src={imgUrl(c.image, 48)} alt="" width="24" height="24" className="size-full object-cover" />}
              </span>
              <span className="flex-1 truncate">{c.name}</span>
              <ChevronRight className="size-3.5 text-ink-3 opacity-0 transition-opacity group-hover:opacity-100" />
            </Link>
          ))}
        </div>
      </div>
    </aside>
  )
}

function Hero({ banners, loading }) {
  return (
    <div className="grid gap-4 lg:grid-cols-[256px_1fr]">
      <CategorySidebar />
      <Carousel banners={banners} loading={loading} />
    </div>
  )
}

/* ---------------------------------------------------------------- service strip */

const PROMISE_STYLE = [
  [Banknote, 'bg-success-soft text-success'],
  [RotateCcw, 'bg-info-soft text-info'],
  [ShieldCheck, 'bg-primary-soft text-primary-ink'],
  [Truck, 'bg-warning-soft text-warning'],
]

function Promise() {
  const { site } = useStore()
  const items = site.promises?.length ? site.promises : []
  if (!items.length) return null
  return (
    <section className="grid grid-cols-2 gap-y-5 rounded-2xl border border-line bg-surface p-4 sm:p-5 lg:grid-cols-4 lg:divide-x lg:divide-line">
      {items.slice(0, 4).map((p, n) => {
        const [Icon, cls] = PROMISE_STYLE[n % 4]
        return (
          <div key={n} className="flex items-center gap-3 px-1 sm:gap-4 lg:px-5">
            <span className={cn('grid size-11 shrink-0 place-items-center rounded-full sm:size-12', cls)}>
              <Icon className="size-5 sm:size-[22px]" strokeWidth={1.9} />
            </span>
            <div className="min-w-0">
              <div className="text-[13px] font-semibold sm:text-[15px]">{p.title}</div>
              <div className="mt-0.5 line-clamp-2 text-xs text-ink-3 sm:text-[13px]">{p.text}</div>
            </div>
          </div>
        )
      })}
    </section>
  )
}

/* ---------------------------------------------------------------- shared */

function Panel({ className, children }) {
  return <section className={cn('rounded-2xl border border-line bg-surface p-4 sm:p-6', className)}>{children}</section>
}

function Head({ icon: Icon, tone = 'bg-primary-soft text-primary-ink', title, subtitle, to, link = 'View all' }) {
  return (
    <div className="mb-4 flex items-center justify-between gap-4 sm:mb-5">
      <div className="flex min-w-0 items-center gap-3">
        {Icon && (
          <span className={cn('hidden size-10 shrink-0 place-items-center rounded-xl sm:grid', tone)}>
            <Icon className="size-5" />
          </span>
        )}
        <div className="min-w-0">
          <h2 className="truncate text-lg font-semibold tracking-tight sm:text-xl">{title}</h2>
          {subtitle && <p className="truncate text-[13px] text-ink-3 sm:text-sm">{subtitle}</p>}
        </div>
      </div>
      {to && (
        <Link to={to} className="inline-flex h-8 shrink-0 items-center gap-1 rounded-full border border-line-strong px-3 text-[13px] font-medium text-ink-2 transition-colors hover:border-ink hover:text-ink sm:h-9 sm:px-3.5">
          <span className="sm:hidden">See all</span>
          <span className="hidden sm:inline">{link}</span> <ArrowRight className="size-3.5" />
        </Link>
      )}
    </div>
  )
}

function Cards({ products, loading, count = 10, rank }) {
  if (loading) return Array.from({ length: 5 }).map((_, i) => <ProductCardSkeleton key={i} />)
  return (products || []).slice(0, count).map((p, i) => <ProductCard key={p._id} product={p} rank={rank ? i + 1 : undefined} />)
}

/* ---------------------------------------------------------------- categories */

// Ring colour + inner background, one pair per category slot (rotates after 14)
const CATEGORY_COLORS = [
  ['#9CC3D5', '#BEE0EC'],
  ['#F2B3A4', '#F6C4B6'],
  ['#8FA3B8', '#A9B9C9'],
  ['#E6C3A3', '#F3DFC9'],
  ['#CDBB8E', '#D8CCA3'],
  ['#F2BCC2', '#F8D3D6'],
  ['#9FD3B5', '#BDE3CB'],
  ['#F2D08A', '#F9E4B3'],
  ['#6FBDB8', '#8FD0CA'],
  ['#9CC8E3', '#BCDDF0'],
  ['#D88F98', '#E7A9B0'],
  ['#A5B5C6', '#C4CFDA'],
  ['#D6B35E', '#E9D79F'],
  ['#EBB9BF', '#F6D6DA'],
]

function Categories() {
  const { categories } = useStore()
  const roots = categories.filter((c) => !c.parent)
  return (
    <section className="rounded-[28px] border border-[#E9EDF2] bg-surface p-4 sm:p-8">
      <div className="mb-5 flex items-center justify-between gap-4 sm:mb-8">
        <div className="flex min-w-0 items-center gap-3 sm:gap-4">
          <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-gradient-to-br from-primary to-primary-dark text-white shadow-[0_8px_18px_-8px_rgba(253,82,4,0.6)] sm:size-11">
            <LayoutGrid className="size-5" />
          </span>
          <div className="min-w-0">
            <h2 className="truncate text-lg font-semibold tracking-tight sm:text-xl">Shop by category</h2>
            <p className="truncate text-[13px] text-ink-3 sm:text-sm">Find what you need, faster</p>
          </div>
        </div>
        <Link
          to="/products"
          className="inline-flex h-9 shrink-0 items-center gap-1.5 rounded-full bg-gradient-to-br from-primary to-primary-dark px-4 text-[13px] font-semibold text-white shadow-[0_8px_18px_-8px_rgba(253,82,4,0.6)] transition-[transform,box-shadow] hover:-translate-y-0.5 sm:h-10 sm:px-5 sm:text-sm"
        >
          All products <ArrowRight className="size-3.5 sm:size-4" />
        </Link>
      </div>

      <div className="no-scrollbar -mx-4 grid auto-cols-[92px] grid-flow-col grid-rows-2 gap-x-3 gap-y-5 overflow-x-auto px-4 sm:mx-0 sm:auto-cols-auto sm:grid-flow-row sm:grid-cols-4 sm:grid-rows-none sm:gap-x-4 sm:gap-y-8 sm:overflow-visible sm:px-0 lg:grid-cols-8">
        {!categories.length &&
          Array.from({ length: 7 }).map((_, i) => (
            <div key={i} className="flex flex-col items-center gap-3">
              <Skeleton className="size-20 rounded-full sm:size-24 lg:size-[120px]" />
              <Skeleton className="h-4 w-2/3" />
            </div>
          ))}
        {roots.map((c, n) => {
          const [ring, bg] = CATEGORY_COLORS[n % CATEGORY_COLORS.length]
          return (
            <Link
              key={c._id}
              to={`/category/${c.slug}`}
              className="group flex flex-col items-center gap-2.5 rounded-2xl outline-none focus-visible:ring-2 focus-visible:ring-ink/15 sm:gap-3"
            >
              <span
                className="block size-20 rounded-full border-2 p-1 transition-[transform,box-shadow] duration-300 group-hover:-translate-y-1 sm:size-24 sm:p-1.5 lg:size-[120px]"
                style={{ borderColor: ring, background: `color-mix(in oklab, ${ring} 16%, white)` }}
              >
                <span className="block size-full overflow-hidden rounded-full" style={{ background: bg }}>
                  {c.image ? (
                    <img
                      src={imgUrl(c.image, 320)}
                      alt=""
                      loading="lazy"
                      decoding="async"
                      width="160"
                      height="160"
                      className="size-full object-cover transition-transform duration-500 group-hover:scale-[1.06]"
                    />
                  ) : c.icon ? (
                    <span className="grid size-full place-items-center text-3xl sm:text-4xl">{c.icon}</span>
                  ) : (
                    <span className="grid size-full place-items-center text-2xl font-bold text-ink-2 sm:text-3xl">{c.name?.[0]}</span>
                  )}
                </span>
              </span>
              <span className="line-clamp-2 text-center text-xs font-semibold leading-snug text-ink transition-colors group-hover:text-primary-ink sm:text-[13px]">
                {c.name}
              </span>
            </Link>
          )
        })}
      </div>
    </section>
  )
}

/* ---------------------------------------------------------------- deals */

function Deals({ products, loading }) {
  const [left, setLeft] = useState('')
  useEffect(() => {
    const tick = () => {
      const end = new Date()
      end.setHours(23, 59, 59, 999)
      const d = Math.max(0, end.getTime() - Date.now())
      const h = Math.floor(d / 3600000)
      const m = Math.floor((d % 3600000) / 60000)
      const s = Math.floor((d % 60000) / 1000)
      setLeft(`${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`)
    }
    tick()
    const t = setInterval(tick, 1000)
    return () => clearInterval(t)
  }, [])
  if (!loading && !products?.length) return null
  const maxOff = Math.max(
    0,
    ...(products || []).map((p) => (p.price > p.discountPrice && p.discountPrice > 0 ? Math.round(((p.price - p.discountPrice) / p.price) * 100) : 0))
  )
  return (
    <section className="overflow-hidden rounded-[28px] border border-[#F0D3B8] bg-[linear-gradient(120deg,#FFFFFF_0%,#FFF7F0_55%,#FFF2EB_100%)] p-4 sm:p-6">
      <div className="grid gap-5 lg:grid-cols-[220px_1fr] lg:gap-6">
        <div className="flex items-center justify-between gap-4 lg:flex-col lg:items-start lg:justify-center">
          <div>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-primary-soft px-3 py-1 text-xs font-semibold uppercase tracking-wider text-primary-ink ring-1 ring-primary/15">
              <Flame className="size-3.5" /> Hot deals
            </span>
            <h2 className="mt-3 text-2xl font-semibold tracking-tight text-ink sm:text-3xl lg:text-4xl">
              {maxOff > 0 ? <>Up to <span className="text-primary-ink">{maxOff}%</span> off</> : 'On sale now'}
            </h2>
            <p className="mt-2 hidden text-sm text-ink-3 lg:block">Prices cut on products customers love. While stock lasts.</p>
            {left && (
              <div className="mt-3 inline-flex items-center gap-2 rounded-full bg-surface/90 px-3 py-1.5 text-xs font-semibold tabular-nums text-ink ring-1 ring-line">
                <Flame className="size-3.5 text-primary" /> Ends in {left}
              </div>
            )}
          </div>
          <Link to="/products?deals=true" className="inline-flex h-10 shrink-0 items-center gap-1.5 rounded-full bg-primary px-4 text-sm font-semibold text-white shadow-[0_8px_18px_-8px_rgba(253,82,4,0.6)] transition-[transform,box-shadow] hover:-translate-y-0.5 hover:bg-primary-dark lg:mt-6 lg:h-11 lg:px-5">
            See all <span className="hidden sm:inline">deals</span> <ArrowRight className="size-4" />
          </Link>
        </div>
        <Scroller desktop="lg:auto-cols-[calc((100%-54px)/4.5)]" auto>
          <Cards products={products} loading={loading} />
        </Scroller>
      </div>
    </section>
  )
}

/* ---------------------------------------------------------------- product rails */

function Rail({ icon, tone, title, subtitle, to, products, loading, rank }) {
  if (!loading && !products?.length) return null
  return (
    <Panel>
      <Head icon={icon} tone={tone} title={title} subtitle={subtitle} to={to} />
      <Scroller desktop="lg:grid-flow-row lg:grid-cols-5 lg:overflow-visible">
        <Cards products={products} loading={loading} rank={rank} />
      </Scroller>
    </Panel>
  )
}

function SideTile({ to, bg, badge, title, text, cta, image }) {
  return (
    <Link to={to} className="group relative flex min-h-[150px] items-center justify-between gap-4 overflow-hidden rounded-2xl p-5 sm:min-h-[170px] sm:p-6" style={{ background: bg }}>
      <div className="relative z-10">
        {badge}
        <h2 className="mt-2 text-xl font-semibold tracking-tight lg:mt-3 lg:text-2xl">{title}</h2>
        {text && <p className="mt-1 max-w-[220px] text-sm text-ink-2">{text}</p>}
        <span className="mt-3 inline-flex items-center gap-1.5 text-sm font-semibold">
          {cta} <ArrowRight className="size-4 transition-transform group-hover:translate-x-1" />
        </span>
      </div>
      {image && (
        <img
          src={imgUrl(image, 360)}
          alt=""
          loading="lazy"
          width="180"
          height="180"
          className="size-28 shrink-0 rounded-2xl object-cover transition-transform duration-500 group-hover:scale-[1.03] sm:size-36"
        />
      )}
    </Link>
  )
}

const sideGrid = 'lg:grid-flow-row lg:grid-cols-5 lg:overflow-visible'

function NewArrivals({ products, loading }) {
  if (!loading && !products?.length) return null
  return (
    <section className="grid gap-4">
      <SideTile
        to="/products?isNew=true"
        bg="var(--color-primary-soft)"
        badge={
          <span className="inline-flex items-center gap-1.5 rounded-full bg-surface px-3 py-1 text-xs font-semibold text-primary-ink">
            <Zap className="size-3.5" /> Just in
          </span>
        }
        title="New arrivals"
        text="Fresh products added to the store."
        cta="Explore new"
        image={products?.[0]?.images?.[0]}
      />
      <Panel>
        <Scroller desktop={sideGrid}>
          <Cards products={products} loading={loading} count={8} />
        </Scroller>
      </Panel>
    </section>
  )
}

function Departments({ groups }) {
  if (!groups?.length) return null
  return groups.map((g, n) => (
    <section key={g.category._id} className="grid gap-4">
      <SideTile
        to={`/category/${g.category.slug}`}
        bg={TINTS[(n + 1) % TINTS.length]}
        badge={<span className="text-xs font-semibold uppercase tracking-wider text-ink-3">Department</span>}
        title={g.category.name}
        cta="Shop now"
        image={g.category.image}
      />
      <Panel>
        <Scroller desktop={sideGrid}>
          <Cards products={g.products} count={8} />
        </Scroller>
      </Panel>
    </section>
  ))
}

/* ---------------------------------------------------------------- books shelf */

// Soft pastel tile behind each book cover — cycles per grid position
const BOOK_TINTS = ['#E2EEFB', '#E9F5FE', '#F1F2F4', '#E3F6EC']

// One card per Books sub-category: title + 2x2 book tiles + See More.
// Only this sub-category's own books are shown (cycled if fewer than 4).
function BookCatCard({ group, tint }) {
  const own = group.products || []
  const tiles = [...own]
  while (tiles.length > 0 && tiles.length < 4) tiles.push(tiles[tiles.length % own.length])
  return (
    <div className="flex min-h-0 w-full flex-1 flex-col rounded bg-surface p-3">
      <h3 className="mb-3 truncate px-1 text-[15px] font-semibold tracking-tight">{group.category.name}</h3>
      <div className="grid flex-1 grid-cols-2 grid-rows-2 items-start gap-3">
        {tiles.slice(0, 4).map((p, i) => (
          <Link key={`${p._id}-${i}`} to={`/product/${p.slug}`} className="group flex min-w-0 flex-col">
            <div
              className="flex h-40 w-full shrink-0 items-center justify-center rounded-lg p-2.5 transition-transform duration-300 group-hover:-translate-y-0.5 sm:h-44"
              style={{ background: tint }}
            >
              {p.images?.[0] && (
                <img
                  src={imgUrl(p.images[0], 160)}
                  alt={p.name}
                  loading="lazy"
                  width="160"
                  height="200"
                  className="mx-auto h-full w-full object-contain drop-shadow-sm transition-transform duration-300 group-hover:scale-[1.05]"
                />
              )}
            </div>
            <div className="mt-1.5 line-clamp-2 min-h-[2.5rem] px-0.5 text-[11px] font-medium leading-5 text-ink-2 transition-colors group-hover:text-ink">{p.name}</div>
          </Link>
        ))}
      </div>
      <Link
        to={`/category/${group.category.slug}`}
        className="mt-auto inline-flex items-center gap-1 self-start px-1 pt-3 text-[13px] font-semibold text-primary-ink transition-colors hover:text-primary-dark"
      >
        See More <ArrowRight className="size-3.5" />
      </Link>
    </div>
  )
}

const BOOK_ARROW_BTN =
  'absolute top-1/2 z-20 hidden size-10 -translate-y-1/2 place-items-center rounded-full border border-line bg-surface text-ink transition-colors hover:border-ink lg:grid'

function BooksShelf({ groups, loading }) {
  const ref = useRef(null)
  const scrollByCard = (dir) => {
    const el = ref.current
    if (!el) return
    const card = el.querySelector('[data-book-card]')
    const step = card ? card.offsetWidth + 16 : el.clientWidth * 0.8
    el.scrollBy({ left: dir * step * 4, behavior: 'smooth' })
  }
  if (!loading && !groups?.length) return null
  const showArrows = loading || (groups?.length || 0) > 4
  return (
    <section aria-label="Books" className="relative">
      <div ref={ref} className="no-scrollbar flex gap-4 overflow-x-auto scroll-smooth pb-1">
        {loading
          ? Array.from({ length: 4 }).map((_, i) => (
              <div key={i} className="w-[78%] shrink-0 sm:w-[46%] lg:w-[calc(25%-12px)]">
                <Skeleton className="h-72 rounded-2xl" />
              </div>
            ))
          : groups.map((g, i) => (
              <div key={g.category._id} data-book-card className="flex w-[78%] shrink-0 sm:w-[46%] lg:w-[calc(25%-12px)]">
                <BookCatCard group={g} tint={BOOK_TINTS[i % BOOK_TINTS.length]} />
              </div>
            ))}
      </div>
      {showArrows && (
        <>
          <button onClick={() => scrollByCard(-1)} aria-label="Previous books" className={cn(BOOK_ARROW_BTN, '-left-4')}>
            <ChevronLeft className="size-5" />
          </button>
          <button onClick={() => scrollByCard(1)} aria-label="Next books" className={cn(BOOK_ARROW_BTN, '-right-4')}>
            <ChevronRight className="size-5" />
          </button>
        </>
      )}
    </section>
  )
}

/* ---------------------------------------------------------------- page */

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
    // Refetch banners when the tab regains focus (e.g. after hiding one in admin)
    const onFocus = () => api.get('/banners', { silent: true }).then((r) => setBanners(r.data || [])).catch(() => {})
    window.addEventListener('focus', onFocus)
    return () => window.removeEventListener('focus', onFocus)
  }, [])

  const loading = !data && !error
  // Saved settings may predate newer sections: those are added at the end, switched on
  const saved = site.home?.sections?.length ? site.home.sections : []
  const sections = [...saved, ...SECTION_IDS.filter((id) => !saved.some((s) => s.id === id)).map((id) => ({ id, enabled: true }))]

  const render = (id) => {
    switch (id) {
      case 'hero':
        return <Hero banners={banners} loading={bLoading} />
      case 'promise':
        return <Promise />
      case 'categories':
        return <Categories />
      case 'books':
        return <BooksShelf groups={data?.books} loading={loading} />
      case 'deals':
        return <Deals products={data?.deals} loading={loading} />
      case 'featured':
        return <Rail icon={BadgeCheck} title="Featured products" subtitle="Hand-picked by our team" to="/products?featured=true" products={data?.featured} loading={loading} />
      case 'new':
        return <NewArrivals products={data?.isNew} loading={loading} />
      case 'departments':
        return <Departments groups={data?.byCategory} />
      case 'popular':
        return (
          <Rail
            icon={TrendingUp}
            tone="bg-warning-soft text-warning"
            title="Best sellers"
            subtitle="What other customers are buying"
            to="/products?sort=popular"
            products={data?.popular}
            loading={loading}
            rank
          />
        )
      default:
        return null
    }
  }

  return (
    <div className="container-x space-y-4 pb-4 pt-4 sm:space-y-6 sm:pt-5">
      {sections
        .filter((s) => s.enabled !== false)
        .map((s) => (
          <div key={s.id} className="space-y-4 empty:hidden sm:space-y-6">
            {render(s.id)}
          </div>
        ))}
      {error && (
        <div className="rounded-2xl bg-surface p-8 text-center text-sm text-ink-2">
          We couldn't load products right now. <button onClick={() => location.reload()} className="font-medium text-ink underline underline-offset-4">Try again</button>
        </div>
      )}
    </div>
  )
}
