import { useEffect, useState } from 'react'
import { Link, useSearchParams, useParams } from 'react-router-dom'
import { SlidersHorizontal, LayoutGrid, Rows3, Columns3, Columns4, X, Search, RotateCcw } from 'lucide-react'
import api from '../api'
import ProductCard from '../components/ProductCard'
import { useStore } from '../context/StoreContext'
import { useLang } from '../i18n'

const SORT_KEYS = ['products.sort.newest', 'products.sort.bestseller', 'products.sort.priceAsc', 'products.sort.priceDesc', 'products.sort.rating']
const SORT_VALS = ['-createdAt', '-sold', 'price_asc', 'price_desc', 'rating']

const VIEW_KEYS = ['products.view.grid3', 'products.view.grid4', 'products.view.list']
const VIEW_VALS = ['grid3', 'grid4', 'list']

function FilterContent({ categories, category, min, max, priceCeil, updateParam, onCategory, onApplyPrice, onClearAll, t }) {
  const [pMin, setPMin] = useState(min)
  const [pMax, setPMax] = useState(max)

  useEffect(() => { setPMin(min); setPMax(max) }, [min, max])

  const ceil = priceCeil || 10000
  const lo = pMin === '' ? 0 : Math.min(Number(pMin) || 0, ceil)
  const hi = pMax === '' ? ceil : Math.min(Number(pMax) || ceil, ceil)
  const loPct = (lo / ceil) * 100
  const hiPct = (hi / ceil) * 100

  const setLo = (v) => {
    const n = Math.min(Number(v), hi)
    setPMin(n <= 0 ? '' : String(n))
  }
  const setHi = (v) => {
    const n = Math.max(Number(v), lo)
    setPMax(n >= ceil ? '' : String(n))
  }

  return (
    <div className="space-y-7">
      {/* Price range — dual slider + inputs */}
      <div>
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-sm font-extrabold text-gray-900 uppercase tracking-wide">{t('products.priceRange')}</h3>
          <span className="text-sm font-extrabold text-primary">
            ৳{lo.toLocaleString()}{hi < ceil ? ` – ৳${hi.toLocaleString()}` : `+`}
          </span>
        </div>

        {/* Dual range slider */}
        <div className="relative h-8 mb-4">
          <div className="absolute top-1/2 -translate-y-1/2 left-0 right-0 h-1.5 rounded-full bg-gray-200" />
          <div
            className="absolute top-1/2 -translate-y-1/2 h-1.5 rounded-full bg-primary"
            style={{ left: `${loPct}%`, right: `${100 - hiPct}%` }}
          />
          <input
            type="range" min={0} max={ceil} step={50} value={lo}
            onChange={(e) => setLo(e.target.value)}
            className="pr-range z-10"
            aria-label="Minimum price"
          />
          <input
            type="range" min={0} max={ceil} step={50} value={hi}
            onChange={(e) => setHi(e.target.value)}
            className="pr-range z-20"
            aria-label="Maximum price"
          />
        </div>

        {/* Min / Max inputs */}
        <div className="flex items-center gap-2.5">
          <div className="relative flex-1">
            <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-sm font-bold text-gray-400">৳</span>
            <input
              type="number" min="0" max={ceil} placeholder={t('products.min')}
              value={pMin} onChange={(e) => setPMin(e.target.value)}
              className="w-full border border-gray-200 rounded-xl pl-8 pr-3 py-3 text-sm font-medium outline-none focus:border-primary focus:ring-2 focus:ring-primary/10"
            />
          </div>
          <span className="text-gray-300 text-sm font-bold">–</span>
          <div className="relative flex-1">
            <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-sm font-bold text-gray-400">৳</span>
            <input
              type="number" min="0" max={ceil} placeholder={t('products.max')}
              value={pMax} onChange={(e) => setPMax(e.target.value)}
              className="w-full border border-gray-200 rounded-xl pl-8 pr-3 py-3 text-sm font-medium outline-none focus:border-primary focus:ring-2 focus:ring-primary/10"
            />
          </div>
        </div>
        <button
          onClick={() => onApplyPrice(pMin, pMax)}
          className="mt-3.5 w-full bg-gray-900 hover:bg-black text-white text-sm font-bold py-3 rounded-xl transition-colors"
        >
          {t('products.apply')}
        </button>
      </div>

      {/* Category — bottom e */}
      <div className="border-t border-gray-100 pt-6">
        <h3 className="text-sm font-extrabold text-gray-900 uppercase tracking-wide mb-4">{t('products.category')}</h3>
        <div className="space-y-1.5">
          <button
            onClick={onCategory}
            className={`w-full flex items-center justify-between px-4 py-3 rounded-xl text-[15px] font-semibold transition-all ${
              !category ? 'bg-primary text-white shadow-sm' : 'text-gray-700 hover:bg-gray-100'
            }`}
          >
            {t('products.allProducts')}
            {!category && <span className="w-2 h-2 rounded-full bg-white" />}
          </button>
          {categories.map((c) => (
            <button
              key={c._id}
              onClick={() => onCategory(c.slug)}
              className={`w-full flex items-center justify-between px-4 py-3 rounded-xl text-[15px] font-semibold transition-all ${
                category === c.slug ? 'bg-primary text-white shadow-sm' : 'text-gray-700 hover:bg-gray-100'
              }`}
            >
              <span className="truncate">{c.name}</span>
              {category === c.slug && <span className="w-2 h-2 rounded-full bg-white shrink-0" />}
            </button>
          ))}
        </div>
      </div>

      {/* Clear all */}
      <button
        onClick={onClearAll}
        className="w-full flex items-center justify-center gap-1.5 text-sm font-bold text-gray-400 hover:text-primary transition-colors pt-1"
      >
        <RotateCcw className="h-4 w-4" /> {t('products.clearAll')}
      </button>
    </div>
  )
}

export default function Products() {
  const { t } = useLang()
  const SORTS = SORT_VALS.map((v, i) => [v, t(SORT_KEYS[i])])
  const VIEWS = VIEW_VALS.map((v, i) => [v, [Columns3, Columns4, Rows3][i], t(VIEW_KEYS[i])])
  const [params, setParams] = useSearchParams()
  const { slug } = useParams()
  const { categories } = useStore()
  const [data, setData] = useState({ products: [], totalPages: 1, page: 1, total: 0 })
  const [loading, setLoading] = useState(true)
  const [filtersOpen, setFiltersOpen] = useState(false)
  const [view, setView] = useState(() => localStorage.getItem('shopView') || 'grid3')

  const q = params.get('q') || ''
  const category = slug || params.get('category') || ''
  const sort = params.get('sort') || '-createdAt'
  const min = params.get('min') || ''
  const max = params.get('max') || ''
  const page = parseInt(params.get('page') || '1')

  useEffect(() => {
    const fetch = async () => {
      setLoading(true)
      try {
        const { data } = await api.get('/products', {
          params: { q: q || undefined, category: category || undefined, sort, min: min || undefined, max: max || undefined, page },
        })
        setData(data)
      } finally {
        setLoading(false)
      }
    }
    fetch()
    window.scrollTo(0, 0)
  }, [q, category, sort, min, max, page])

  const updateParam = (key, value) => {
    const next = new URLSearchParams(params)
    if (value) next.set(key, value)
    else next.delete(key)
    if (key !== 'page') next.delete('page')
    setParams(next)
  }

  const setCategory = (slugVal) => {
    const next = new URLSearchParams(params)
    if (slugVal) next.set('category', slugVal)
    else next.delete('category')
    next.delete('page')
    setParams(next)
  }

  const applyPrice = (mn, mx) => {
    const next = new URLSearchParams(params)
    if (mn) next.set('min', mn); else next.delete('min')
    if (mx) next.set('max', mx); else next.delete('max')
    next.delete('page')
    setParams(next)
  }

  const clearAll = () => {
    const next = new URLSearchParams(params)
    ;['category', 'min', 'max', 'page'].forEach((k) => next.delete(k))
    setParams(next)
  }

  const activeCategory = categories.find((c) => c.slug === category)
  const heading = activeCategory?.name || (q ? t('products.searchFor', { q }) : t('products.allProducts'))

  const priceCeil = Math.max(
    1000,
    Math.ceil(Math.max(0, ...data.products.map((p) => p.price || 0)) / 500) * 500
  )

  const filterProps = {
    categories, category, min, max, priceCeil,
    updateParam,
    onCategory: setCategory,
    onApplyPrice: applyPrice,
    onClearAll: clearAll,
    t,
  }

  return (
    <div className="max-w-7xl mx-auto px-4 py-6 pb-24 lg:pb-6">
      {/* Breadcrumb */}
      <div className="text-sm text-gray-500 mb-4">
        <Link to="/" className="hover:text-primary">{t('products.home')}</Link> / <span className="text-gray-900">{heading}</span>
      </div>

      <div className="flex flex-col lg:flex-row gap-6">
        {/* Desktop sidebar */}
        <aside className="hidden lg:block w-64 shrink-0">
          <div className="bg-white border border-gray-100 rounded-2xl p-5 sticky top-24">
            <div className="flex items-center justify-between mb-5">
              <h2 className="font-extrabold text-gray-900 flex items-center gap-2">
                <SlidersHorizontal className="h-4 w-4 text-primary" /> {t('products.filter')}
              </h2>
              {(category || min || max) && (
                <button onClick={clearAll} className="text-[11px] font-bold text-primary hover:underline">{t('products.clearAll')}</button>
              )}
            </div>
            <FilterContent {...filterProps} />
          </div>
        </aside>

        {/* Mobile filter drawer */}
        {filtersOpen && (
          <div className="lg:hidden fixed inset-0 z-[70]">
            <div className="absolute inset-0 bg-black/50 backdrop-blur-sm" onClick={() => setFiltersOpen(false)} />
            <div className="absolute left-0 top-0 bottom-0 w-[85%] max-w-xs bg-white shadow-2xl flex flex-col animate-[slideIn_.25s_ease-out]">
              <div className="flex items-center justify-between px-5 py-4 border-b border-gray-100">
                <h2 className="font-extrabold text-gray-900 flex items-center gap-2">
                  <SlidersHorizontal className="h-4 w-4 text-primary" /> {t('products.filter')}
                </h2>
                <button onClick={() => setFiltersOpen(false)} className="w-8 h-8 rounded-full bg-gray-100 flex items-center justify-center"><X className="h-4 w-4" /></button>
              </div>
              <div className="flex-1 overflow-y-auto p-5 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
                <FilterContent {...filterProps} />
              </div>
              <div className="p-4 border-t border-gray-100">
                <button
                  onClick={() => setFiltersOpen(false)}
                  className="w-full bg-primary hover:bg-primary-dark text-white font-bold py-3 rounded-xl transition-colors"
                >
                  {t('products.showResults', { count: data.total || 0 })}
                </button>
              </div>
            </div>
          </div>
        )}

        <div className="flex-1 min-w-0">
          {/* Header */}
          <div className="mb-4">
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <h1 className="text-xl font-extrabold text-gray-900">{heading}</h1>
                <p className="text-xs text-gray-400 font-medium mt-0.5">{data.total} {t('products.items')}</p>
              </div>
              {/* Desktop controls */}
              <div className="hidden lg:flex items-center gap-2 shrink-0">
                <div className="flex items-center border border-gray-200 rounded-xl overflow-hidden bg-white">
                  {VIEWS.map(([v, Icon, label]) => (
                    <button
                      key={v}
                      onClick={() => { setView(v); localStorage.setItem('shopView', v) }}
                      title={label}
                      className={`px-2.5 py-2 ${view === v ? 'bg-navy text-white' : 'text-gray-500 hover:bg-gray-100'}`}
                    >
                      <Icon className="h-4 w-4" />
                    </button>
                  ))}
                </div>
                <div className="relative">
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-gray-400" />
                  <select value={sort} onChange={(e) => updateParam('sort', e.target.value)} className="appearance-none border border-gray-200 rounded-xl pl-8 pr-8 py-2 text-sm bg-white font-medium text-gray-700 outline-none focus:border-primary cursor-pointer">
                    {SORTS.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
                  </select>
                </div>
              </div>
            </div>

            {/* Mobile controls row — Filter | Sort | View */}
            <div className="lg:hidden flex items-center gap-2 mt-3">
              <button
                onClick={() => setFiltersOpen(true)}
                className="shrink-0 inline-flex items-center gap-1.5 px-3.5 py-2.5 bg-white border border-gray-200 rounded-xl text-[13px] font-bold text-gray-800 shadow-sm active:scale-95 transition-transform"
              >
                <SlidersHorizontal className="h-4 w-4 text-primary" />
                {t('products.filter')}
                {(category || min || max) && <span className="w-2 h-2 rounded-full bg-primary" />}
              </button>
              <div className="relative flex-1 min-w-0">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-gray-400" />
                <select value={sort} onChange={(e) => updateParam('sort', e.target.value)} className="appearance-none w-full border border-gray-200 rounded-xl pl-8 pr-8 py-2.5 text-[13px] bg-white font-medium text-gray-700 outline-none focus:border-primary cursor-pointer truncate">
                  {SORTS.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
                </select>
              </div>
              <div className="flex items-center border border-gray-200 rounded-xl overflow-hidden bg-white shrink-0">
                {VIEWS.map(([v, Icon, label]) => (
                  <button
                    key={v}
                    onClick={() => { setView(v); localStorage.setItem('shopView', v) }}
                    title={label}
                    className={`px-2 py-2.5 ${view === v ? 'bg-navy text-white' : 'text-gray-500 hover:bg-gray-100'}`}
                  >
                    <Icon className="h-4 w-4" />
                  </button>
                ))}
              </div>
            </div>
          </div>

          {loading ? (
            <div className={view === 'list' ? 'space-y-3' : 'grid grid-cols-2 sm:grid-cols-3 xl:grid-cols-4 gap-3 sm:gap-4'}>
              {Array.from({ length: 8 }).map((_, i) => <div key={i} className="h-56 bg-gray-100 rounded-xl animate-pulse" />)}
            </div>
          ) : data.products.length === 0 ? (
            <div className="text-center py-20 text-gray-400">{t('common.noProductsFound')}</div>
          ) : view === 'list' ? (
            <div className="space-y-3">
              {data.products.map((p) => <ProductCard key={p._id} product={p} view="list" />)}
            </div>
          ) : (
            <div className={view === 'grid3' ? 'grid grid-cols-2 sm:grid-cols-3 gap-3 sm:gap-4' : 'grid grid-cols-2 sm:grid-cols-3 xl:grid-cols-4 gap-3 sm:gap-4'}>
              {data.products.map((p) => <ProductCard key={p._id} product={p} />)}
            </div>
          )}

          {data.totalPages > 1 && (
            <div className="flex justify-center gap-2 mt-8">
              {Array.from({ length: data.totalPages }, (_, i) => i + 1).map((p) => (
                <button
                  key={p}
                  onClick={() => updateParam('page', String(p))}
                  className={`w-9 h-9 rounded-lg font-semibold text-sm ${p === data.page ? 'bg-primary text-white' : 'bg-white border border-gray-300 text-gray-700 hover:border-primary'}`}
                >
                  {p}
                </button>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
