import { useEffect, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { ArrowLeft, Search, X, Loader2 } from 'lucide-react'
import api, { imgUrl } from '../api'
import { useLang } from '../i18n'

export default function SearchOverlay({ open, onClose }) {
  const { t } = useLang()
  const navigate = useNavigate()
  const [q, setQ] = useState('')
  const [results, setResults] = useState([])
  const [loading, setLoading] = useState(false)
  const inputRef = useRef(null)
  const timer = useRef(null)

  useEffect(() => {
    if (open) {
      setQ('')
      setResults([])
      setTimeout(() => inputRef.current?.focus(), 80)
    }
  }, [open])

  useEffect(() => {
    clearTimeout(timer.current)
    if (!open || q.trim().length < 2) { setResults([]); return }
    timer.current = setTimeout(async () => {
      setLoading(true)
      try {
        const { data } = await api.get('/products', { params: { q: q.trim(), page: 1 } })
        setResults(data.products || [])
      } catch { setResults([]) }
      finally { setLoading(false) }
    }, 300)
    return () => clearTimeout(timer.current)
  }, [q, open])

  const go = (term) => {
    const s = (term ?? q).trim()
    onClose()
    if (s) navigate(`/products?q=${encodeURIComponent(s)}`)
    else navigate('/products')
  }

  if (!open) return null

  return (
    <div className="fixed inset-0 z-[80] bg-white flex flex-col">
      {/* Search bar */}
      <div className="flex items-center gap-2 px-3 pt-3 pb-2 border-b border-gray-100">
        <button onClick={onClose} className="w-9 h-9 rounded-full bg-gray-100 flex items-center justify-center shrink-0">
          <ArrowLeft className="h-5 w-5 text-gray-700" />
        </button>
        <div className="relative flex-1">
          <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
          <input
            ref={inputRef}
            value={q}
            onChange={(e) => setQ(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && go()}
            placeholder={t('search.placeholder')}
            className="w-full bg-gray-100 rounded-full pl-10 pr-10 py-2.5 text-[15px] font-medium outline-none focus:ring-2 focus:ring-primary/30"
          />
          {q && (
            <button onClick={() => setQ('')} className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400">
              <X className="h-4 w-4" />
            </button>
          )}
        </div>
      </div>

      {/* Suggestions */}
      <div className="flex-1 overflow-y-auto">
        {loading && (
          <div className="flex justify-center py-10"><Loader2 className="h-6 w-6 text-primary animate-spin" /></div>
        )}
        {!loading && q.trim().length >= 2 && results.length === 0 && (
          <p className="text-center text-sm text-gray-400 py-10">{t('search.noResults', { q: q.trim() })}</p>
        )}
        {results.length > 0 && (
          <div className="divide-y divide-gray-50">
            {results.slice(0, 8).map((p) => (
              <button
                key={p._id}
                onClick={() => { onClose(); navigate(`/product/${p.slug || p._id}`) }}
                className="w-full flex items-center gap-3 px-4 py-2.5 text-left active:bg-gray-50"
              >
                <img src={imgUrl(p.images?.[0])} alt={p.name} className="w-12 h-12 rounded-lg object-cover bg-gray-100 shrink-0" />
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-semibold text-gray-900 truncate">{p.name}</p>
                  <p className="text-sm font-extrabold text-primary">৳{(p.price || 0).toLocaleString()}</p>
                </div>
              </button>
            ))}
          </div>
        )}
        {!loading && q.trim().length >= 2 && results.length > 0 && (
          <button
            onClick={() => go()}
            className="w-full py-3 text-sm font-bold text-primary border-t border-gray-100"
          >
            {t('search.seeAll', { q: q.trim() })}
          </button>
        )}
      </div>
    </div>
  )
}
