import { useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { useNavigate } from 'react-router-dom'
import { Search, X, Loader2 } from 'lucide-react'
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
      setTimeout(() => inputRef.current?.focus(), 100)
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

  // Portal to body — nav's backdrop-blur would trap `fixed` positioning
  return createPortal(
    <div
      className="fixed inset-0 z-[80] bg-black/50 backdrop-blur-sm flex items-start justify-center pt-[12vh] px-4"
      onClick={onClose}
    >
      {/* Modal card */}
      <div
        className="w-full max-w-md bg-white rounded-2xl shadow-2xl overflow-hidden animate-[fadeUp_.2s_ease-out]"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Input */}
        <div className="flex items-center gap-2 px-4 py-3 border-b border-gray-100">
          <Search className="h-5 w-5 text-primary shrink-0" />
          <input
            ref={inputRef}
            value={q}
            onChange={(e) => setQ(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && go()}
            placeholder={t('search.placeholder')}
            className="flex-1 text-[15px] font-medium outline-none placeholder:text-gray-400"
          />
          {loading && <Loader2 className="h-4 w-4 text-primary animate-spin shrink-0" />}
          {q && (
            <button onClick={() => setQ('')} className="text-gray-400 shrink-0">
              <X className="h-4 w-4" />
            </button>
          )}
        </div>

        {/* Suggestions */}
        <div className="max-h-[55vh] overflow-y-auto">
          {q.trim().length >= 2 && !loading && results.length === 0 && (
            <p className="text-center text-sm text-gray-400 py-8">{t('search.noResults', { q: q.trim() })}</p>
          )}
          {results.length > 0 && (
            <>
              <div className="divide-y divide-gray-50">
                {results.slice(0, 7).map((p) => (
                  <button
                    key={p._id}
                    onClick={() => { onClose(); navigate(`/product/${p.slug || p._id}`) }}
                    className="w-full flex items-center gap-3 px-4 py-2.5 text-left active:bg-gray-50"
                  >
                    <img src={imgUrl(p.images?.[0])} alt={p.name} className="w-11 h-11 rounded-lg object-cover bg-gray-100 shrink-0" />
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-semibold text-gray-900 truncate">{p.name}</p>
                      <p className="text-sm font-extrabold text-primary">৳{(p.price || 0).toLocaleString()}</p>
                    </div>
                  </button>
                ))}
              </div>
              <button
                onClick={() => go()}
                className="w-full py-3 text-sm font-bold text-primary border-t border-gray-100"
              >
                {t('search.seeAll', { q: q.trim() })}
              </button>
            </>
          )}
        </div>
      </div>
      <style>{`@keyframes fadeUp { from { transform: translateY(12px); opacity: 0 } to { transform: none; opacity: 1 } }`}</style>
    </div>,
    document.body
  )
}
