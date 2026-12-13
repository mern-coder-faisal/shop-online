import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { ChevronRight, ArrowRight } from 'lucide-react'
import api, { imgUrl } from '../api'
import { unitPrice } from '../context/StoreContext'
import { formatPrice, Skeleton } from './ui/display'
import { cn } from '../lib/utils'

// Products per category, fetched once on first hover and kept for the visit
const cache = new Map()
const load = (slug) => {
  if (!cache.has(slug)) {
    cache.set(
      slug,
      api.get('/products', { params: { category: slug, limit: 8, sort: 'popular' }, silent: true })
        .then((r) => r.data.products || r.data || [])
        .catch(() => { cache.delete(slug); return [] })
    )
  }
  return cache.get(slug)
}

export default function MegaMenu({ categories }) {
  const [active, setActive] = useState(null)
  const [items, setItems] = useState(null)
  const cat = active || categories[0]

  useEffect(() => {
    if (!cat) return
    let live = true
    setItems(null)
    // small delay so sweeping the mouse down the list doesn't fire a request per row
    const t = setTimeout(() => load(cat.slug).then((p) => live && setItems(p)), 120)
    return () => { live = false; clearTimeout(t) }
  }, [cat])

  return (
    <div className="flex w-[min(920px,calc(100vw-4rem))] overflow-hidden rounded-xl border border-line bg-surface shadow-pop">
      <div className="no-scrollbar max-h-[70vh] w-64 shrink-0 overflow-y-auto border-r border-line p-1.5">
        {categories.map((c) => (
          <Link
            key={c._id}
            to={`/category/${c.slug}`}
            onMouseEnter={() => setActive(c)}
            onFocus={() => setActive(c)}
            className={cn('flex items-center gap-3 rounded-lg px-2.5 py-2 text-sm', c._id === cat?._id ? 'bg-primary-soft text-primary-ink' : 'text-ink-2 hover:bg-subtle')}
          >
            <span className="size-8 shrink-0 overflow-hidden rounded-lg bg-subtle">
              {c.image && <img src={imgUrl(c.image, 64)} alt="" width="32" height="32" loading="lazy" className="size-full object-cover" />}
            </span>
            <span className="flex-1 truncate">{c.name}</span>
            <ChevronRight className="size-4 opacity-60" />
          </Link>
        ))}
      </div>
      {cat && (
        <div className="flex min-w-0 flex-1 flex-col p-5">
          <div className="mb-4 flex items-center justify-between">
            <h3 className="text-base font-semibold">{cat.name}</h3>
            <Link to={`/category/${cat.slug}`} className="inline-flex items-center gap-1 text-sm font-medium text-primary-ink hover:underline">
              View all <ArrowRight className="size-4" />
            </Link>
          </div>
          <div className="grid grid-cols-4 gap-3">
            {!items
              ? Array.from({ length: 8 }).map((_, i) => (
                  <div key={i}>
                    <Skeleton className="aspect-square rounded-lg" />
                    <Skeleton className="mt-2 h-3.5 w-4/5" />
                  </div>
                ))
              : items.slice(0, 8).map((p) => (
                  <Link key={p._id} to={`/product/${p.slug}`} className="group rounded-lg p-1.5 hover:bg-subtle">
                    <div className="aspect-square overflow-hidden rounded-lg bg-subtle">
                      <img src={imgUrl(p.images?.[0], 200)} alt="" width="160" height="160" loading="lazy" className="size-full object-cover transition-transform duration-300 group-hover:scale-105" />
                    </div>
                    <div className="mt-2 line-clamp-1 text-[13px] text-ink group-hover:text-primary-ink">{p.name}</div>
                    <div className="text-sm font-semibold tabular-nums">{formatPrice(unitPrice(p))}</div>
                  </Link>
                ))}
            {items && !items.length && <p className="col-span-4 py-10 text-center text-sm text-ink-3">No products in this category yet.</p>}
          </div>
        </div>
      )}
    </div>
  )
}
