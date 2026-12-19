import { useEffect, useMemo, useState } from 'react'
import { Link, useParams, useSearchParams } from 'react-router-dom'
import { SlidersHorizontal, LayoutGrid, List, SearchX, ChevronLeft, ChevronRight, X, Check, Star } from 'lucide-react'
import api from '../api'
import { useStore } from '../context/StoreContext'
import ProductCard, { ProductGrid, gridCls } from '../components/ProductCard'
import { Button } from '../components/ui/button'
import { Input, NativeSelect } from '../components/ui/input'
import { Sheet, SheetContent } from '../components/ui/dialog'
import { EmptyState, Skeleton } from '../components/ui/display'
import { Breadcrumbs, useTitle } from '../components/store/shared'
import { trackEvent } from '../components/MetaPixel'
import { cn } from '../lib/utils'

const SORTS = [
  ['-createdAt', 'Newest'],
  ['popular', 'Best selling'],
  ['price_asc', 'Price: low to high'],
  ['price_desc', 'Price: high to low'],
  ['rating', 'Top rated'],
]
const PER_PAGE = 20

function Filters({ params, setParam, categorySlug, onPick }) {
  const { categories } = useStore()
  const [min, setMin] = useState(params.get('min') || '')
  const [max, setMax] = useState(params.get('max') || '')
  useEffect(() => {
    setMin(params.get('min') || '')
    setMax(params.get('max') || '')
  }, [params])

  const chip = (active) =>
    cn(
      'flex h-10 w-full items-center justify-between rounded-xl px-3 text-left text-sm transition-colors',
      active ? 'bg-ink text-white' : 'text-ink-2 hover:bg-subtle hover:text-ink'
    )
  const toggles = [
    ['deals', 'On sale'],
    ['isNew', 'New arrivals'],
    ['featured', 'Featured'],
  ]
  const ratings = ['4', '4.5']
  const minRating = params.get('minRating') || ''

  return (
    <div className="space-y-8">
      <form
        onSubmit={(e) => {
          e.preventDefault()
          setParam({ min: min || '', max: max || '' })
          onPick?.()
        }}
      >
        <h3 className="mb-3 px-3 text-xs font-medium uppercase tracking-wider text-ink-3">Price (৳)</h3>
        <div className="flex items-center gap-2 px-1">
          <Input aria-label="Minimum price" type="number" inputMode="numeric" min="0" placeholder="Min" value={min} onChange={(e) => setMin(e.target.value)} className="h-10 text-sm" />
          <span className="text-ink-3">–</span>
          <Input aria-label="Maximum price" type="number" inputMode="numeric" min="0" placeholder="Max" value={max} onChange={(e) => setMax(e.target.value)} className="h-10 text-sm" />
        </div>
        <Button type="submit" variant="outline" size="sm" className="ml-1 mt-3">Apply price</Button>
      </form>

      <div>
        <h3 className="mb-2 px-3 text-xs font-medium uppercase tracking-wider text-ink-3">Rating</h3>
        <div className="space-y-0.5">
          {ratings.map((r) => {
            const on = minRating === r
            return (
              <button
                key={r}
                onClick={() => { setParam('minRating', on ? '' : r); onPick?.() }}
                aria-pressed={on}
                className={chip(on)}
              >
                <span className="inline-flex items-center gap-2">
                  <Star className={cn('size-4', on ? 'fill-white text-white' : 'fill-primary-ink text-primary-ink')} strokeWidth={0} />
                  {Number(r).toFixed(1)} &amp; above
                </span>
                {on && <X className="size-4" />}
              </button>
            )
          })}
        </div>
      </div>

      <div>
        <h3 className="mb-2 px-3 text-xs font-medium uppercase tracking-wider text-ink-3">Category</h3>
        <div className="space-y-0.5">
          <Link to={{ pathname: '/products', search: keepSearch(params, ['category']) }} onClick={onPick} className={chip(!categorySlug)}>
            All products
          </Link>
          {categories.filter((c) => !c.parent).map((c) => (
            <Link key={c._id} to={{ pathname: `/category/${c.slug}`, search: keepSearch(params, ['category']) }} onClick={onPick} className={chip(categorySlug === c.slug)}>
              {c.name}
            </Link>
          ))}
        </div>
      </div>

      <div>
        <h3 className="mb-2 px-3 text-xs font-medium uppercase tracking-wider text-ink-3">Show</h3>
        <div className="space-y-0.5">
          {toggles.map(([k, label]) => {
            const on = params.get(k) === 'true'
            return (
              <button key={k} onClick={() => { setParam(k, on ? '' : 'true'); onPick?.() }} className={chip(on)} aria-pressed={on}>
                {label}
                {on && <X className="size-4" />}
              </button>
            )
          })}
        </div>
      </div>
    </div>
  )
}

function DesktopFilters({ params, setParam, categorySlug }) {
  const { categories } = useStore()
  const [min, setMin] = useState(params.get('min') || '')
  const [max, setMax] = useState(params.get('max') || '')
  useEffect(() => {
    setMin(params.get('min') || '')
    setMax(params.get('max') || '')
  }, [params])

  const toggles = [
    ['deals', 'On sale'],
    ['isNew', 'New arrivals'],
    ['featured', 'Featured'],
  ]
  const ratings = ['4', '4.5']
  const minRating = params.get('minRating') || ''

  const pill = (active) =>
    cn(
      'flex h-9 w-full items-center justify-between rounded-full px-3.5 text-left text-[13px] transition-colors',
      active ? 'bg-ink font-semibold text-white' : 'text-ink-2 hover:bg-subtle hover:text-ink'
    )
  const heading = 'mb-3 text-[11px] font-semibold uppercase tracking-[0.08em] text-ink-2'
  const section = 'mx-5 border-t border-[#E3E6F3] py-5 first:border-0'
  const input =
    'h-9 w-full min-w-0 rounded-full border border-[#C9D3F2] bg-info-soft px-3.5 text-xs tabular-nums text-ink outline-none transition-colors placeholder:text-ink-3 focus:border-ink/40 focus:bg-surface focus:ring-2 focus:ring-ink/15'

  return (
    <div className="overflow-hidden rounded-[24px] border border-[#D9DDF0] bg-surface">
      <form
        className={section}
        onSubmit={(e) => {
          e.preventDefault()
          setParam({ min: min || '', max: max || '' })
        }}
      >
        <h3 className={heading}>Price (৳)</h3>
        <div className="flex items-center gap-2">
          <input aria-label="Minimum price" type="number" inputMode="numeric" min="0" placeholder="Min" value={min} onChange={(e) => setMin(e.target.value)} className={input} />
          <span className="text-ink-3">–</span>
          <input aria-label="Maximum price" type="number" inputMode="numeric" min="0" placeholder="Max" value={max} onChange={(e) => setMax(e.target.value)} className={input} />
        </div>
        <button
          type="submit"
          className="mt-3 h-10 w-full rounded-full border border-[#C9D3F2] bg-info-soft text-[13px] font-semibold text-ink transition-colors hover:bg-[#DCE6FB]"
        >
          Apply price
        </button>
      </form>

      <div className={section} role="radiogroup" aria-label="Minimum rating">
        <h3 className={heading}>Rating</h3>
        <div className="space-y-1">
          {ratings.map((r) => {
            const on = minRating === r
            return (
              <button
                key={r}
                role="radio"
                aria-checked={on}
                onClick={() => setParam('minRating', on ? '' : r)}
                className="flex h-9 w-full items-center gap-2.5 rounded-full text-left text-[13px] text-ink-2 transition-colors hover:text-ink"
              >
                <span
                  className={cn(
                    'grid size-5 shrink-0 place-items-center rounded-full border-2 transition-colors',
                    on ? 'border-primary-ink bg-primary-ink text-white' : 'border-line-strong bg-surface'
                  )}
                >
                  {on && <Check className="size-3" strokeWidth={3} />}
                </span>
                <Star className="size-3.5 fill-primary-ink text-primary-ink" strokeWidth={0} />
                <span className={cn(on && 'font-semibold text-ink')}>{Number(r).toFixed(1)} &amp; above</span>
              </button>
            )
          })}
        </div>
      </div>

      <div className={section}>
        <h3 className={heading}>Category</h3>
        <div className="-mx-2 space-y-0.5">
          <Link
            to={{ pathname: '/products', search: keepSearch(params, ['category']) }}
            aria-current={!categorySlug ? 'page' : undefined}
            className={pill(!categorySlug)}
          >
            All products
          </Link>
          {categories.filter((c) => !c.parent).map((c) => {
            const on = categorySlug === c.slug
            return (
              <Link
                key={c._id}
                to={{ pathname: `/category/${c.slug}`, search: keepSearch(params, ['category']) }}
                aria-current={on ? 'page' : undefined}
                className={pill(on)}
              >
                <span className="truncate">{c.name}</span>
              </Link>
            )
          })}
        </div>
      </div>

      <div className={section}>
        <h3 className={heading}>Show</h3>
        <div className="-mx-2 space-y-0.5">
          {toggles.map(([k, label]) => {
            const on = params.get(k) === 'true'
            return (
              <button key={k} onClick={() => setParam(k, on ? '' : 'true')} aria-pressed={on} className={pill(on)}>
                {label}
                {on && <X className="size-3.5" />}
              </button>
            )
          })}
        </div>
      </div>
    </div>
  )
}

// Desktop only: active filter chips shown inside the toolbar card
function BarChips({ chips, setParam }) {
  if (!chips.length) return null
  return (
    <div className="hidden items-center gap-2 lg:flex">
      {chips.map(([k, label]) => (
        <button
          key={String(k)}
          onClick={() => setParam(Array.isArray(k) ? Object.fromEntries(k.map((x) => [x, ''])) : { [k]: '' })}
          className="inline-flex h-8 items-center gap-1.5 rounded-full bg-ink pl-3.5 pr-2.5 text-[13px] font-semibold text-white transition-colors hover:bg-ink/85"
        >
          {label} <X className="size-3.5" />
        </button>
      ))}
      <Link to="/products" className="ml-1 text-[13px] font-semibold text-primary-ink underline-offset-4 hover:underline">
        Clear all
      </Link>
    </div>
  )
}

// query string without the given keys (and without page)
function keepSearch(params, drop = []) {
  const p = new URLSearchParams(params)
  ;[...drop, 'page'].forEach((k) => p.delete(k))
  const s = p.toString()
  return s ? `?${s}` : ''
}

function Pagination({ page, pages, onPage }) {
  if (pages <= 1) return null
  const nums = []
  for (let n = 1; n <= pages; n++) {
    if (n === 1 || n === pages || Math.abs(n - page) <= 1) nums.push(n)
    else if (nums[nums.length - 1] !== '…') nums.push('…')
  }
  return (
    <nav className="mt-12 flex items-center justify-center gap-1" aria-label="Pagination">
      <Button variant="ghost" size="icon" disabled={page <= 1} onClick={() => onPage(page - 1)} aria-label="Previous page"><ChevronLeft /></Button>
      {nums.map((n, i) =>
        n === '…' ? (
          <span key={`e${i}`} className="px-2 text-ink-3">…</span>
        ) : (
          <button
            key={n}
            onClick={() => onPage(n)}
            aria-current={n === page ? 'page' : undefined}
            className={cn('h-10 min-w-10 rounded-xl px-3 text-sm tabular-nums', n === page ? 'bg-ink text-white' : 'text-ink-2 hover:bg-subtle')}
          >
            {n}
          </button>
        )
      )}
      <Button variant="ghost" size="icon" disabled={page >= pages} onClick={() => onPage(page + 1)} aria-label="Next page"><ChevronRight /></Button>
    </nav>
  )
}

export default function Products() {
  const { slug } = useParams()
  const [params, setParams] = useSearchParams()
  const { categories } = useStore()
  const [data, setData] = useState({ products: [], total: 0, pages: 1 })
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(false)
  const [filtersOpen, setFiltersOpen] = useState(false)
  const [retry, setRetry] = useState(0)
  const [view, setView] = useState(() => localStorage.getItem('shopView') || 'grid')

  const q = params.get('q') || ''
  const sort = params.get('sort') || '-createdAt'
  const page = Math.max(1, parseInt(params.get('page') || '1'))
  const categorySlug = slug || params.get('category') || ''
  const category = categories.find((c) => c.slug === categorySlug)
  const flags = { deals: params.get('deals'), isNew: params.get('isNew'), featured: params.get('featured') }

  const title = q
    ? `Results for “${q}”`
    : category?.name ||
      (flags.deals === 'true' ? 'Deals' : flags.isNew === 'true' ? 'New arrivals' : flags.featured === 'true' ? 'Featured' : 'All products')
  useTitle(q ? `Search: ${q}` : title)

  const key = `${categorySlug}|${params.toString()}`
  useEffect(() => {
    if (q) trackEvent('Search', { search_string: q })
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [q])
  useEffect(() => {
    let alive = true
    setLoading(true)
    setError(false)
    api
      .get('/products', {
        params: {
          q: q || undefined,
          category: categorySlug || undefined,
          sort,
          min: params.get('min') || undefined,
          max: params.get('max') || undefined,
          minRating: params.get('minRating') || undefined,
          featured: flags.featured === 'true' ? 'true' : undefined,
          isNew: flags.isNew === 'true' ? 'true' : undefined,
          deals: flags.deals === 'true' ? 'true' : undefined,
          page,
          limit: PER_PAGE,
        },
      })
      .then((r) => alive && setData(r.data))
      .catch(() => alive && setError(true))
      .finally(() => alive && setLoading(false))
    return () => { alive = false }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key, retry])

  const setParam = (k, v) => {
    const next = new URLSearchParams(params)
    const entries = typeof k === 'object' ? Object.entries(k) : [[k, v]]
    entries.forEach(([kk, vv]) => (vv ? next.set(kk, vv) : next.delete(kk)))
    if (!(typeof k === 'string' && k === 'page')) next.delete('page')
    setParams(next)
  }
  const goPage = (n) => {
    setParam('page', n > 1 ? String(n) : '')
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }
  const switchView = (v) => {
    setView(v)
    localStorage.setItem('shopView', v)
  }

  // Active filter chips
  const chips = useMemo(() => {
    const c = []
    if (q) c.push(['q', `“${q}”`])
    if (flags.deals === 'true') c.push(['deals', 'On sale'])
    if (flags.isNew === 'true') c.push(['isNew', 'New arrivals'])
    if (flags.featured === 'true') c.push(['featured', 'Featured'])
    const min = params.get('min'), max = params.get('max')
    if (min || max) c.push([['min', 'max'], `৳${min || 0} – ${max ? '৳' + max : 'any'}`])
    const mr = params.get('minRating')
    if (mr) c.push(['minRating', `★ ${Number(mr).toFixed(1)} & above`])
    return c
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [params])

  const parentCat = category?.parent ? categories.find((c) => String(c._id) === String(category.parent._id || category.parent)) : null
  const subCats = category ? categories.filter((c) => c.parent && String(c.parent._id || c.parent) === String(category._id)) : []
  const crumbs = [{ label: 'Home', to: '/' }, ...(category ? [{ label: 'Shop', to: '/products' }, ...(parentCat ? [{ label: parentCat.name, to: `/category/${parentCat.slug}` }] : []), { label: category.name }] : [{ label: 'Shop' }])]

  return (
    <div className="container-x pb-8">
      <div className="pb-6 pt-6 sm:pt-8">
        <Breadcrumbs items={crumbs} />
        <h1 className="mt-3 text-2xl font-semibold sm:text-[32px]">{title}</h1>
        {subCats.length > 0 && (
          <div className="no-scrollbar -mx-4 mt-4 flex gap-2 overflow-x-auto px-4 sm:mx-0 sm:flex-wrap sm:px-0">
            {subCats.map((c) => (
              <Link
                key={c._id}
                to={{ pathname: `/category/${c.slug}`, search: keepSearch(params, ['category']) }}
                className="inline-flex h-9 shrink-0 items-center rounded-full border border-line bg-surface px-4 text-[13px] font-medium text-ink-2 transition-colors hover:border-ink hover:text-ink"
              >
                {c.name}
              </Link>
            ))}
          </div>
        )}
      </div>

      <div className="lg:grid lg:grid-cols-[256px_1fr] lg:gap-8">
        <aside className="hidden lg:block" aria-label="Filters">
          <div className="no-scrollbar sticky top-32 max-h-[calc(100vh-9rem)] overflow-y-auto overscroll-contain rounded-[24px]">
            <DesktopFilters params={params} setParam={setParam} categorySlug={categorySlug} />
          </div>
        </aside>

        <div className="min-w-0">
          {/* Toolbar */}
          <div className="sticky top-16 z-30 -mx-4 mb-5 flex items-center gap-2 border-b border-line bg-canvas/95 px-4 py-3 backdrop-blur sm:mx-0 sm:px-0 lg:static lg:rounded-2xl lg:border lg:border-[#D9DDF0] lg:bg-surface lg:px-4 lg:py-3 lg:shadow-card lg:backdrop-blur-none">
            <Button variant="outline" size="md" className="lg:hidden" onClick={() => setFiltersOpen(true)}>
              <SlidersHorizontal /> Filters
            </Button>
            <span className="hidden text-sm text-ink-3 tabular-nums sm:inline lg:text-[15px] lg:font-semibold lg:text-ink">
              {loading ? 'Loading…' : `${data.total} ${data.total === 1 ? 'product' : 'products'}`}
            </span>
            <BarChips chips={chips} setParam={setParam} />
            <div className="ml-auto flex items-center gap-2">
              <label htmlFor="sort" className="sr-only">Sort by</label>
              <NativeSelect id="sort" value={sort} onChange={(e) => setParam('sort', e.target.value === '-createdAt' ? '' : e.target.value)} className="h-10 w-[11.5rem] text-sm lg:h-9 lg:rounded-full lg:border-[#D9DDF0] lg:bg-surface lg:pl-4">
                {SORTS.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
              </NativeSelect>
              <div className="hidden rounded-xl border border-line p-0.5 sm:flex lg:rounded-full lg:border-[#D9DDF0] lg:bg-surface">
                {[['grid', LayoutGrid, 'Grid view'], ['list', List, 'List view']].map(([v, Icon, label]) => (
                  <button key={v} onClick={() => switchView(v)} aria-label={label} aria-pressed={view === v} className={cn('grid size-9 place-items-center rounded-[10px] lg:size-8 lg:rounded-full', view === v ? 'bg-subtle text-ink lg:bg-primary-soft lg:text-primary-ink' : 'text-ink-3 hover:text-ink')}>
                    <Icon className="size-4" />
                  </button>
                ))}
              </div>
            </div>
          </div>

          {chips.length > 0 && (
            <div className="mb-5 flex flex-wrap items-center gap-2 lg:hidden">
              {chips.map(([k, label]) => (
                <button
                  key={String(k)}
                  onClick={() => setParam(Array.isArray(k) ? Object.fromEntries(k.map((x) => [x, ''])) : { [k]: '' })}
                  className="inline-flex h-8 items-center gap-1.5 rounded-lg bg-subtle pl-3 pr-2 text-[13px] text-ink-2 hover:bg-line hover:text-ink"
                >
                  {label} <X className="size-3.5" />
                </button>
              ))}
              <Link to="/products" className="ml-1 text-[13px] text-ink-3 underline-offset-4 hover:text-ink hover:underline">Clear all</Link>
            </div>
          )}

          {error ? (
            <EmptyState
              icon={SearchX}
              title="Couldn't load products"
              text="Check your connection and try again."
              action={<Button variant="outline" onClick={() => setRetry((n) => n + 1)}>Retry</Button>}
            />
          ) : loading ? (
            view === 'list' ? (
              <div className="space-y-3">{Array.from({ length: 4 }).map((_, i) => <Skeleton key={i} className="h-36 rounded-2xl" />)}</div>
            ) : (
              <ProductGrid loading count={8} className="xl:grid-cols-4" />
            )
          ) : !data.products.length ? (
            <EmptyState
              icon={SearchX}
              title="No products found"
              text={q ? `Nothing matches “${q}”. Try a shorter or different word.` : 'Try removing a filter or browse all products.'}
              action={<Link to="/products" className="inline-flex h-10 items-center rounded-xl bg-ink px-4 text-sm font-medium text-white hover:bg-ink/85">Browse all products</Link>}
            />
          ) : view === 'list' ? (
            <div className="space-y-3">{data.products.map((p) => <ProductCard key={p._id} product={p} view="list" />)}</div>
          ) : (
            <div className={cn(gridCls, 'xl:grid-cols-4')}>
              {data.products.map((p, i) => <ProductCard key={p._id} product={p} priority={i < 2} />)}
            </div>
          )}

          <Pagination page={page} pages={data.pages || data.totalPages || 1} onPage={goPage} />
        </div>
      </div>

      <Sheet open={filtersOpen} onOpenChange={setFiltersOpen}>
        <SheetContent side="left" title="Filters" className="max-w-[340px]">
          <div className="flex-1 overflow-y-auto p-4">
            <Filters params={params} setParam={setParam} categorySlug={categorySlug} onPick={() => setFiltersOpen(false)} />
          </div>
        </SheetContent>
      </Sheet>
    </div>
  )
}
