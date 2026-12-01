import { useEffect, useState } from 'react'
import { Link, useSearchParams, useParams } from 'react-router-dom'
import { SlidersHorizontal, LayoutGrid, Rows3, Columns3, Columns4, X } from 'lucide-react'
import api from '../api'
import ProductCard from '../components/ProductCard'
import { useStore } from '../context/StoreContext'
import { useLang } from '../i18n'

const SORT_KEYS = ['products.sort.newest', 'products.sort.bestseller', 'products.sort.priceAsc', 'products.sort.priceDesc', 'products.sort.rating']
const SORT_VALS = ['-createdAt', '-sold', 'price_asc', 'price_desc', 'rating']

const VIEW_KEYS = ['products.view.grid3', 'products.view.grid4', 'products.view.list']
const VIEW_VALS = ['grid3', 'grid4', 'list']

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

  const activeCategory = categories.find((c) => c.slug === category)
  const heading = activeCategory?.name || (q ? t('products.searchFor', { q }) : t('products.allProducts'))

  const sidebar = (
    <div className="space-y-5">
      <div>
        <h3 className="font-bold text-gray-900 mb-2 text-sm uppercase tracking-wide">{t('products.category')}</h3>
        <div className="space-y-1">
          <button
            onClick={() => { updateParam('category', ''); setParams(new URLSearchParams()) }}
            className={`w-full text-left px-3 py-2 rounded-lg text-sm transition-colors ${!category ? 'bg-gray-900 text-white font-semibold' : 'text-gray-600 hover:bg-gray-100'}`}
          >
            {t('products.allProducts')}
          </button>
          {categories.map((c) => (
            <button
              key={c._id}
              onClick={() => {
                const next = new URLSearchParams(params)
                next.set('category', c.slug)
                next.delete('page')
                setParams(next)
              }}
              className={`w-full text-left px-3 py-2 rounded-lg text-sm transition-colors ${category === c.slug ? 'bg-gray-900 text-white font-semibold' : 'text-gray-600 hover:bg-gray-100'}`}
            >
              {c.name}
            </button>
          ))}
        </div>
      </div>

      <div className="border-t border-gray-200 pt-4">
        <h3 className="font-bold text-gray-900 mb-2 text-sm uppercase tracking-wide">{t('products.price')}</h3>
        <div className="grid grid-cols-2 gap-2">
          <input placeholder={t('products.min')} value={min} onChange={(e) => updateParam('min', e.target.value)} className="border border-gray-300 rounded-md px-2 py-1.5 text-sm w-full" />
          <input placeholder={t('products.max')} value={max} onChange={(e) => updateParam('max', e.target.value)} className="border border-gray-300 rounded-md px-2 py-1.5 text-sm w-full" />
        </div>
        <button
          onClick={() => { updateParam('min', ''); updateParam('max', '') }}
          className="mt-2 text-xs text-gray-500 hover:text-primary font-semibold"
        >{t('products.clearPrice')}</button>
      </div>
    </div>
  )

  return (
    <div className="max-w-7xl mx-auto px-4 py-6 pb-24 lg:pb-6">
      {/* Breadcrumb */}
      <div className="text-sm text-gray-500 mb-4">
        <Link to="/" className="hover:text-primary">{t('products.home')}</Link> / <span className="text-gray-900">{heading}</span>
      </div>

      {/* Mobile filter toggle + toolbar */}
      <div className="lg:hidden mb-4">
        <button
          onClick={() => setFiltersOpen(!filtersOpen)}
          className="w-full flex items-center justify-center gap-2 bg-white border border-gray-200 rounded-xl py-3 font-semibold text-gray-800 shadow-sm"
        >
          <SlidersHorizontal className="h-4 w-4" />
          {filtersOpen ? t('products.hideFilters') : t('products.filter')}
        </button>
      </div>

      <div className="flex flex-col lg:flex-row gap-6">
        {/* Sidebar — desktop always, mobile toggleable */}
        <aside className={`${filtersOpen ? 'block' : 'hidden'} lg:block w-full lg:w-56 shrink-0`}>
          <div className="bg-white border border-gray-200 rounded-xl p-4 sticky top-24 max-h-[70vh] overflow-y-auto">
            <div className="flex items-center justify-between mb-3 lg:hidden">
              <span className="font-bold text-sm">{t('products.filter')}</span>
              <button onClick={() => setFiltersOpen(false)}><X className="h-4 w-4" /></button>
            </div>
            {sidebar}
          </div>
        </aside>

        <div className="flex-1 min-w-0">
          <div className="flex items-center justify-between mb-4 gap-3 flex-wrap">
            <h1 className="text-xl font-extrabold text-gray-900">{heading}</h1>
            <div className="flex items-center gap-3">
              {/* View switcher */}
              <div className="flex items-center border border-gray-300 rounded-lg overflow-hidden bg-white">
                {VIEWS.map(([v, Icon, label]) => (
                  <button
                    key={v}
                    onClick={() => { setView(v); localStorage.setItem('shopView', v) }}
                    title={label}
                    className={`px-2.5 py-1.5 ${view === v ? 'bg-gray-900 text-white' : 'text-gray-500 hover:bg-gray-100'}`}
                  >
                    <Icon className="h-4 w-4" />
                  </button>
                ))}
              </div>
              <select value={sort} onChange={(e) => updateParam('sort', e.target.value)} className="border border-gray-300 rounded-lg px-3 py-2 text-sm bg-white">
                {SORTS.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
              </select>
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
