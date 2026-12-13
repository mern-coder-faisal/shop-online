import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { ShoppingBag, Zap, Check } from 'lucide-react'
import { imgUrl } from '../api'
import { useStore, unitPrice } from '../context/StoreContext'
import { Dialog, DialogContent, DialogTitle, DialogDescription } from './ui/dialog'
import { formatPrice } from './ui/display'
import { QtyStepper } from './CartDrawer'
import { cn } from '../lib/utils'

// Choose size / colour and add to cart without leaving the list (loaded on first use)
export default function QuickAdd({ product, open, onOpenChange }) {
  const { addToCart } = useStore()
  const navigate = useNavigate()
  const [selected, setSelected] = useState({})
  const [qty, setQty] = useState(1)
  const [missing, setMissing] = useState(false)

  const variations = (product.variations || []).filter((v) => v.options?.length)
  const allChosen = variations.every((v) => selected[v.name])
  const label = variations.map((v) => `${v.name}: ${selected[v.name]}`).join(', ')
  const optionImage = variations.map((v) => v.optionImages?.[selected[v.name]]).find(Boolean)
  const price = unitPrice(product)
  const max = Math.max(1, Math.min(99, product.stock || 1))

  const add = (buyNow) => {
    if (!allChosen) return setMissing(true)
    addToCart(product, qty, label, !buyNow)
    onOpenChange(false)
    if (buyNow) navigate('/checkout')
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[560px]">
        <div className="flex gap-4 pr-8">
          <img
            src={imgUrl(optionImage || product.images?.[0], 200)}
            alt=""
            width="96"
            height="96"
            className="size-24 shrink-0 rounded-xl bg-subtle object-cover"
          />
          <div className="min-w-0">
            <DialogTitle className="line-clamp-2 text-base leading-snug">{product.name}</DialogTitle>
            <DialogDescription className="mt-1.5 flex items-baseline gap-2">
              <span className="text-xl font-bold tabular-nums text-ink">{formatPrice(price * qty)}</span>
              {product.price > price && <span className="text-sm text-ink-3 line-through tabular-nums">{formatPrice(product.price * qty)}</span>}
            </DialogDescription>
            <Link to={`/product/${product.slug}`} onClick={() => onOpenChange(false)} className="mt-1 inline-block text-[13px] font-medium text-ink-2 underline-offset-4 hover:underline">
              See full details
            </Link>
          </div>
        </div>

        <div className="mt-5 space-y-4">
          {variations.map((v) => (
            <fieldset key={v.name}>
              <legend className="mb-2 text-sm font-medium">
                {v.name}
                {selected[v.name] ? <span className="font-normal text-ink-2">: {selected[v.name]}</span> : missing && <span className="font-normal text-danger"> — please choose</span>}
              </legend>
              <div className="flex flex-wrap gap-2">
                {v.options.map((o) => {
                  const on = selected[v.name] === o
                  const img = v.optionImages?.[o]
                  return (
                    <button
                      key={o}
                      type="button"
                      aria-pressed={on}
                      onClick={() => setSelected((s) => ({ ...s, [v.name]: o }))}
                      className={cn(
                        'inline-flex h-10 items-center gap-2 rounded-xl border px-3 text-sm transition-colors',
                        on ? 'border-ink bg-ink text-white' : 'border-line-strong hover:border-ink',
                        img && 'pl-1'
                      )}
                    >
                      {img && <img src={imgUrl(img, 64)} alt="" width="32" height="32" className="size-8 rounded-lg object-cover" />}
                      {o}
                      {on && <Check className="size-3.5" />}
                    </button>
                  )
                })}
              </div>
            </fieldset>
          ))}

          <div className="flex items-center justify-between">
            <span className="text-sm font-medium">Quantity</span>
            <QtyStepper value={qty} onChange={(n) => setQty(Math.max(1, Math.min(max, n)))} max={max} />
          </div>
        </div>

        <div className="mt-6 grid grid-cols-2 gap-2">
          <button onClick={() => add(false)} className="inline-flex h-12 items-center justify-center gap-2 rounded-xl border border-ink text-[15px] font-semibold hover:bg-subtle">
            <ShoppingBag className="size-[18px]" /> Add to cart
          </button>
          <button onClick={() => add(true)} className="inline-flex h-12 items-center justify-center gap-2 rounded-xl bg-primary-ink text-[15px] font-semibold text-white hover:bg-ink">
            <Zap className="size-[18px]" /> Buy now
          </button>
        </div>
      </DialogContent>
    </Dialog>
  )
}
