import { useEffect, useId, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Search, X, ArrowUpRight, Loader2 } from 'lucide-react'
import api, { imgUrl } from '../api'
import { formatPrice } from './ui/display'
import { unitPrice } from '../context/StoreContext'
import { cn } from '../lib/utils'

/** Product search with live suggestions and keyboard navigation. */
export default function SearchBox({ autoFocus = false, onDone, className, size = 'md' }) {
  const [q, setQ] = useState('')
  const [results, setResults] = useState([])
  const [open, setOpen] = useState(false)
  const [loading, setLoading] = useState(false)
  const [active, setActive] = useState(-1)
  const boxRef = useRef(null)
  const inputRef = useRef(null)
  const navigate = useNavigate()
  const listId = useId()

  useEffect(() => {
    const term = q.trim()
    if (term.length < 2) {
      setResults([])
      setLoading(false)
      return
    }
    setLoading(true)
    const ctrl = new AbortController()
    const t = setTimeout(() => {
      api.get('/products', { silent: true, params: { search: term, limit: 6 }, signal: ctrl.signal })
        .then((r) => {
          setResults(r.data.products || [])
          setActive(-1)
          setOpen(true)
        })
        .catch(() => {})
        .finally(() => setLoading(false))
    }, 250)
    return () => {
      clearTimeout(t)
      ctrl.abort()
    }
  }, [q])

  useEffect(() => {
    const close = (e) => !boxRef.current?.contains(e.target) && setOpen(false)
    document.addEventListener('pointerdown', close)
    return () => document.removeEventListener('pointerdown', close)
  }, [])

  const go = (path) => {
    setOpen(false)
    setQ('')
    inputRef.current?.blur()
    navigate(path)
    onDone?.()
  }

  const submit = (e) => {
    e.preventDefault()
    if (active >= 0 && results[active]) return go(`/product/${results[active].slug}`)
    if (q.trim()) go(`/products?q=${encodeURIComponent(q.trim())}`)
  }

  const onKey = (e) => {
    if (!open || !results.length) return
    if (e.key === 'ArrowDown') { e.preventDefault(); setActive((a) => (a + 1) % results.length) }
    if (e.key === 'ArrowUp') { e.preventDefault(); setActive((a) => (a <= 0 ? results.length - 1 : a - 1)) }
    if (e.key === 'Escape') setOpen(false)
  }

  const showPanel = open && q.trim().length >= 2

  return (
    <div ref={boxRef} className={cn('relative w-full', className)}>
      <form onSubmit={submit} role="search" className="relative" style={size === 'lg' ? { '--sb-r': '124px', '--sb-r2': '116px' } : { '--sb-r': '14px', '--sb-r2': '8px' }}>
        <label htmlFor={listId + 'i'} className="sr-only">Search products</label>
        <Search className="pointer-events-none absolute left-3.5 top-1/2 size-[18px] -translate-y-1/2 text-ink-3" />
        <input
          id={listId + 'i'}
          ref={inputRef}
          autoFocus={autoFocus}
          value={q}
          onChange={(e) => setQ(e.target.value)}
          onFocus={() => results.length && setOpen(true)}
          onKeyDown={onKey}
          type="search"
          enterKeyHint="search"
          autoComplete="off"
          placeholder="Search for products, brands and more"
          role="combobox"
          aria-expanded={showPanel}
          aria-controls={listId}
          className={cn(
            'w-full pl-10 text-[15px] text-ink placeholder:text-ink-3 outline-none transition-[border-color,background-color,box-shadow] [&::-webkit-search-cancel-button]:hidden',
            size === 'lg'
              ? 'h-12 rounded-full border border-[#DCE0EA] bg-surface pr-[132px] shadow-card hover:border-line-strong focus:border-primary/60 focus:ring-4 focus:ring-primary/15'
              : 'h-11 rounded-xl border border-transparent bg-subtle pr-10 hover:bg-line/60 focus:border-line-strong focus:bg-surface focus:ring-4 focus:ring-ink/5'
          )}
        />
        {loading ? (
          <Loader2 className="absolute top-1/2 size-4 right-[var(--sb-r)] -translate-y-1/2 animate-spin text-ink-3" />
        ) : q ? (
          <button type="button" onClick={() => { setQ(''); inputRef.current?.focus() }} className="absolute right-[var(--sb-r2)] top-1/2 grid size-8 -translate-y-1/2 place-items-center rounded-lg text-ink-3 hover:bg-line/60 hover:text-ink" aria-label="Clear search">
            <X className="size-4" />
          </button>
        ) : null}
        {size === 'lg' && (
          <button type="submit" className="absolute right-1.5 top-1/2 inline-flex h-9 -translate-y-1/2 items-center gap-1.5 rounded-full bg-ink px-5 text-sm font-semibold text-white transition-colors hover:bg-primary-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40">
            <Search className="size-4" /> Search
          </button>
        )}
      </form>

      {showPanel && (
        <div id={listId} role="listbox" className="absolute left-0 right-0 top-full z-[70] mt-2 overflow-hidden rounded-2xl border border-line bg-surface shadow-pop animate-fade-in">
          {results.length === 0 && !loading ? (
            <div className="px-4 py-6 text-center text-sm text-ink-2">No products match “{q.trim()}”.</div>
          ) : (
            <ul className="max-h-[60vh] overflow-y-auto p-1.5">
              {results.map((p, i) => (
                <li key={p._id} role="option" aria-selected={i === active}>
                  <button
                    type="button"
                    onMouseEnter={() => setActive(i)}
                    onClick={() => go(`/product/${p.slug}`)}
                    className={cn('flex w-full items-center gap-3 rounded-xl p-2 text-left', i === active && 'bg-subtle')}
                  >
                    <img src={imgUrl(p.images?.[0], 96)} alt="" width="44" height="44" className="size-11 shrink-0 rounded-lg bg-subtle object-cover" />
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-sm font-medium">{p.name}</span>
                      <span className="block truncate text-xs text-ink-3">{p.category?.name || p.brand}</span>
                    </span>
                    <span className="text-sm font-semibold tabular-nums">{formatPrice(unitPrice(p))}</span>
                  </button>
                </li>
              ))}
            </ul>
          )}
          <button
            type="button"
            onClick={() => go(`/products?q=${encodeURIComponent(q.trim())}`)}
            className="flex w-full items-center justify-between border-t border-line px-4 h-11 text-sm font-medium text-ink-2 hover:bg-subtle hover:text-ink"
          >
            See all results for “{q.trim()}” <ArrowUpRight className="size-4" />
          </button>
        </div>
      )}
    </div>
  )
}
