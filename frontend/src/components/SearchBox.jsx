import { useEffect, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Search } from 'lucide-react'
import api, { imgUrl } from '../api'
import { useLang } from '../i18n'

const PHRASES = ['iPhone 15', 'Rice 5kg', "Men's Shirt", 'Sony Headphones', 'Laptop Bag', 'Smart Watch']

export default function SearchBox() {
  const { t } = useLang()
  const BASE = t('search.placeholder')
  const [q, setQ] = useState('')
  const [ph, setPh] = useState('')
  const [results, setResults] = useState([])
  const [open, setOpen] = useState(false)
  const [loading, setLoading] = useState(false)
  const boxRef = useRef(null)
  const navigate = useNavigate()

  // Typewriter placeholder — loops forever while input is empty
  useEffect(() => {
    if (q.length > 0) return
    let i = 0, c = 0, deleting = false, timer
    const step = () => {
      const word = PHRASES[i]
      if (!deleting) {
        c++
        setPh(word.slice(0, c))
        if (c === word.length) {
          deleting = true
          timer = setTimeout(step, 1600)
          return
        }
        timer = setTimeout(step, 80 + Math.random() * 60)
      } else {
        c--
        setPh(word.slice(0, c))
        if (c === 0) {
          deleting = false
          i = (i + 1) % PHRASES.length
          timer = setTimeout(step, 400)
          return
        }
        timer = setTimeout(step, 40)
      }
    }
    timer = setTimeout(step, 600)
    return () => clearTimeout(timer)
  }, [q])

  // Debounced search
  useEffect(() => {
    if (q.trim().length < 2) {
      setResults([])
      setOpen(false)
      return
    }
    setLoading(true)
    const t = setTimeout(() => {
      api.get('/products', { params: { search: q.trim(), limit: 6 } })
        .then((r) => {
          setResults(r.data.products)
          setOpen(true)
        })
        .catch(() => setResults([]))
        .finally(() => setLoading(false))
    }, 300)
    return () => clearTimeout(t)
  }, [q])

  // Close on outside click
  useEffect(() => {
    const close = (e) => {
      if (!boxRef.current?.contains(e.target)) setOpen(false)
    }
    document.addEventListener('click', close)
    return () => document.removeEventListener('click', close)
  }, [])

  const go = (slug) => {
    setOpen(false)
    setQ('')
    navigate(`/product/${slug}`)
  }

  const submit = (e) => {
    e.preventDefault()
    if (q.trim()) {
      setOpen(false)
      navigate(`/products?search=${encodeURIComponent(q.trim())}`)
    }
  }

  return (
    <form onSubmit={submit} className="flex-1 max-w-2xl mx-auto w-full" ref={boxRef}>
      <div className="flex items-center gap-2 rounded-full border border-gray-200 bg-gray-100 focus-within:bg-white focus-within:border-primary px-4 transition-colors">
        <Search className="hidden sm:block h-5 w-5 text-gray-400 shrink-0" />
        <input
          value={q}
          onChange={(e) => setQ(e.target.value)}
          onFocus={() => results.length && setOpen(true)}
          placeholder={ph ? `${BASE} ${ph}` : BASE}
          className="flex-1 min-w-0 py-2.5 text-[15px] outline-none bg-transparent placeholder:text-gray-400"
        />
        <button type="submit" className="bg-primary hover:bg-primary-dark text-white rounded-full h-9 w-9 sm:w-auto sm:px-5 sm:h-auto sm:py-2 flex items-center justify-center gap-1.5 transition-colors shrink-0">
          <Search className="h-4 w-4 sm:hidden" />
          <span className="hidden sm:flex items-center gap-1.5 text-sm font-semibold"><Search className="h-4 w-4" /> {t('search.button')}</span>
        </button>
      </div>

      {/* Autocomplete dropdown */}
      {open && (
        <div className="absolute left-0 right-0 top-full mt-1.5 sm:left-1/2 sm:right-auto sm:w-full sm:max-w-2xl sm:-translate-x-1/2 bg-white rounded-xl shadow-2xl border border-gray-100 overflow-hidden z-50">
          {loading && <div className="px-4 py-3 text-sm text-gray-400">{t('search.searching')}</div>}
          {!loading && results.length === 0 && (
            <div className="px-4 py-3 text-sm text-gray-400">{t('search.noResults', { q })}</div>
          )}
          {!loading && results.map((p) => {
            const price = p.discountPrice || p.price
            return (
              <button
                key={p._id}
                type="button"
                onClick={() => go(p.slug)}
                className="w-full flex items-center gap-3 px-3 py-2.5 hover:bg-gray-100 text-left transition-colors"
              >
                <img src={imgUrl(p.images?.[0])} alt="" className="w-11 h-11 rounded-lg object-cover bg-gray-100 shrink-0" />
                <div className="flex-1 min-w-0">
                  <div className="text-sm font-medium text-gray-800 truncate">{p.name}</div>
                  <div className="text-xs text-gray-400">{p.category?.name || p.brand}</div>
                </div>
                <div className="text-sm font-bold text-primary shrink-0">৳{price.toLocaleString()}</div>
              </button>
            )
          })}
          {results.length > 0 && (
            <button
              type="button"
              onClick={submit}
              className="w-full px-4 py-2.5 text-sm font-semibold text-primary bg-gray-100 hover:bg-gray-100 border-t border-gray-100 text-center"
            >
              {t('search.seeAll', { q })}
            </button>
          )}
        </div>
      )}
    </form>
  )
}
