import { useEffect, useMemo, useRef, useState } from 'react'
import { useParams, Link } from 'react-router-dom'
import {
  Star, ShieldCheck, Truck, RotateCcw, Phone, MessageCircle, Check, ChevronLeft, ChevronRight,
  BadgeCheck, Sparkles, ArrowRight, Minus, Plus, ShoppingBag, Lock, Banknote, Smartphone, MapPin,
} from 'lucide-react'
import api, { imgUrl, errMsg } from '../api'
import { useStore, unitPrice } from '../context/StoreContext'
import { Button, buttonVariants } from '../components/ui/button'
import { Field, Input } from '../components/ui/input'
import { Textarea } from '../components/ui/textarea'
import { formatPrice } from '../components/ui/display'
import { FormError, PhoneInput } from '../components/store/shared'
import { cleanPhone, isValidBDPhone } from '../lib/phone'
import { cn } from '../lib/utils'

const money = (n) => '৳' + Math.round(n || 0).toLocaleString('en-IN')
const priceOf = (p) => (p.discountPrice > 0 ? p.discountPrice : p.price)
const offPct = (p) => (p.discountPrice > 0 && p.price > p.discountPrice ? Math.round((1 - p.discountPrice / p.price) * 100) : 0)

// ---------- Meta pixel (supports an LP-specific pixel on top of the store one) ----------
const initedPixels = new Set()
function ensurePixel(pixelId) {
  if (!pixelId || initedPixels.has(pixelId)) return
  initedPixels.add(pixelId)
  const fbq = (window.fbq = window.fbq || function () { (fbq.queue = fbq.queue || []).push(arguments) })
  if (!document.getElementById('fb-pixel')) {
    const s = document.createElement('script')
    s.id = 'fb-pixel'
    s.async = true
    s.src = 'https://connect.facebook.net/en_US/fbevents.js'
    document.head.appendChild(s)
  }
  fbq('init', pixelId)
}
function track(pixelId, event, params = {}) {
  if (!window.fbq) return
  if (pixelId) window.fbq('trackSingle', pixelId, event, params)
  else window.fbq('track', event, params)
}
const fired = new Set()
function once(key, fn) { if (!fired.has(key)) { fired.add(key); fn() } }

// ---------- Small building blocks ----------
function Stars({ rating, count }) {
  if (!rating) return null
  return (
    <span className="inline-flex items-center gap-1 text-[13px]">
      <span className="flex text-amber-500">
        {[1, 2, 3, 4, 5].map((i) => <Star key={i} className={cn('size-3.5', i <= Math.round(rating) ? 'fill-current' : 'text-ink-3/40')} />)}
      </span>
      <span className="font-medium">{rating.toFixed(1)}</span>
      {count > 0 && <span className="text-ink-3">({count} reviews)</span>}
    </span>
  )
}

function PriceTag({ p, big }) {
  const cur = priceOf(p)
  const mrp = p.discountPrice > 0 ? p.price : null
  return (
    <div className={cn('flex flex-wrap items-baseline gap-x-2', big && 'gap-y-1')}>
      <span className={cn('font-bold text-ink', big ? 'text-4xl sm:text-5xl' : 'text-xl')}>{money(cur)}</span>
      {mrp && <span className={cn('text-ink-3 line-through', big ? 'text-xl sm:text-2xl' : 'text-sm')}>{money(mrp)}</span>}
      {offPct(p) > 0 && (
        <span className={cn('rounded-full bg-orange-600 font-semibold text-white', big ? 'px-3 py-1 text-sm' : 'px-2 py-0.5 text-[11px]')}>-{offPct(p)}%</span>
      )}
    </div>
  )
}

function Gallery({ images, name }) {
  const [i, setI] = useState(0)
  const list = (images || []).filter(Boolean)
  if (!list.length) return <div className="grid aspect-square place-items-center rounded-2xl bg-subtle text-ink-3">No image</div>
  return (
    <div>
      <div className="relative overflow-hidden rounded-2xl border border-line bg-white">
        <img src={imgUrl(list[i], 900)} alt={name} className="aspect-square w-full object-cover" />
        {list.length > 1 && (
          <>
            <button onClick={() => setI((i - 1 + list.length) % list.length)} className="absolute left-2 top-1/2 grid size-9 -translate-y-1/2 place-items-center rounded-full bg-white/90 text-ink shadow-card" aria-label="Previous image"><ChevronLeft className="size-5" /></button>
            <button onClick={() => setI((i + 1) % list.length)} className="absolute right-2 top-1/2 grid size-9 -translate-y-1/2 place-items-center rounded-full bg-white/90 text-ink shadow-card" aria-label="Next image"><ChevronRight className="size-5" /></button>
          </>
        )}
      </div>
      {list.length > 1 && (
        <div className="no-scrollbar mt-3 flex gap-2 overflow-x-auto pb-1">
          {list.map((src, j) => (
            <button key={j} onClick={() => setI(j)} className={cn('size-16 shrink-0 overflow-hidden rounded-lg border-2', j === i ? 'border-ink' : 'border-line')}>
              <img src={imgUrl(src, 128)} alt="" className="size-full object-cover" />
            </button>
          ))}
        </div>
      )}
    </div>
  )
}

// Variation picker — uses the product's real variations (e.g. Size/Color).
function VariationPicker({ product, value, onChange }) {
  const vars = product.variations || []
  if (!vars.length) return null
  return (
    <div className="space-y-2">
      {vars.map((v) => (
        <div key={v.name}>
          <div className="mb-1 text-xs font-medium text-ink-2">{v.name}</div>
          <div className="flex flex-wrap gap-1.5">
            {(v.options || []).map((opt) => {
              const sel = value[v.name] === opt
              return (
                <button
                  key={opt}
                  type="button"
                  onClick={() => onChange({ ...value, [v.name]: opt })}
                  className={cn(
                    'rounded-lg border px-3 py-1.5 text-[13px] transition-colors',
                    sel ? 'border-ink bg-ink text-white' : 'border-line bg-white text-ink-2 hover:border-ink-3'
                  )}
                >
                  {opt}
                </button>
              )
            })}
          </div>
        </div>
      ))}
    </div>
  )
}

// ---------- Order form — same fields/design as the store checkout ----------
const PAY = {
  cod: { label: 'Cash on delivery', text: 'Pay in cash when your order arrives', icon: Banknote },
  bkash: { label: 'bKash', text: 'We will call you to confirm the payment', icon: Smartphone },
  nagad: { label: 'Nagad', text: 'We will call you to confirm the payment', icon: Smartphone },
}

function Choice({ checked, onChange, name, value, children, right }) {
  return (
    <label
      className={cn(
        'flex min-h-14 cursor-pointer items-center gap-3 rounded-xl border px-4 py-3 transition-colors',
        checked ? 'border-ink bg-surface ring-1 ring-ink' : 'border-line bg-surface hover:border-line-strong'
      )}
    >
      <input type="radio" name={name} value={value} checked={checked} onChange={onChange} className="size-4 accent-[#0E1024]" />
      <span className="min-w-0 flex-1">{children}</span>
      {right}
    </label>
  )
}

function OrderForm({ products, page, site, onDone }) {
  const [qty, setQty] = useState(() => {
    const init = {}
    let firstPicked = false
    products.forEach((p) => {
      const id = String(p._id)
      if (!firstPicked && p.stock > 0) { init[id] = 1; firstPicked = true }
      else init[id] = 0
    })
    return init
  })
  const [vars, setVars] = useState({})
  const [form, setForm] = useState({ name: '', phone: '', address: '', zone: 'inside', note: '' })
  const methods = Object.keys(PAY).filter((m) => site.payments?.[m])
  const [payment, setPayment] = useState(methods[0] || 'cod')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [touched, setTouched] = useState(false)
  const [done, setDone] = useState(null)

  const items = useMemo(
    () => products.filter((p) => qty[String(p._id)] > 0).map((p) => ({
      product: p._id,
      qty: Math.min(qty[String(p._id)], p.stock || 99),
      variation: vars[String(p._id)] ? Object.entries(vars[String(p._id)]).map(([k, v]) => `${k}: ${v}`).join(', ') : '',
    })),
    [products, qty, vars]
  )
  const subtotal = items.reduce((s, it) => {
    const p = products.find((x) => String(x._id) === String(it.product))
    return s + (p ? priceOf(p) * it.qty : 0)
  }, 0)
  const d = site.delivery || {}
  const shipping = d.freeThreshold > 0 && subtotal >= d.freeThreshold ? 0 : form.zone === 'outside' ? (d.outside || 0) : (d.inside || 0)
  const total = subtotal + shipping
  const phone = cleanPhone(form.phone)
  const phoneOk = isValidBDPhone(phone)

  // Capture the lead as soon as a valid phone is entered — even without an order,
  // exactly like the store checkout does.
  const captured = useRef('')
  useEffect(() => {
    if (!phoneOk || !items.length) return
    const k = phone + '|' + items.map((i) => i.product + i.qty).join(',')
    if (captured.current === k) return
    captured.current = k
    api.post('/leads', {
      phone,
      name: form.name,
      items: items.map((i) => {
        const p = products.find((x) => String(x._id) === String(i.product))
        return {
          name: (p?.name || '') + (i.variation ? ` (${i.variation})` : ''),
          slug: p?.slug || '', link: `/lp/${page.slug}`,
          image: p?.images?.[0] || '', price: p ? priceOf(p) : 0, qty: i.qty, variation: i.variation || '',
        }
      }),
      total,
      source: 'landing-page',
    }).catch(() => {})
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [phone, phoneOk, items])

  const errors = {
    name: !form.name.trim() ? 'Please enter your name' : '',
    phone: !phoneOk ? 'Enter an 11-digit mobile number starting with 01' : '',
    address: form.address.trim().length < 5 ? 'Please enter your full address' : '',
  }
  const invalid = Object.values(errors).some(Boolean)
  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }))

  const submit = async (e) => {
    e.preventDefault()
    setTouched(true)
    setError('')
    if (invalid || !items.length) {
      document.querySelector('[aria-invalid="true"]')?.focus()
      return
    }
    setLoading(true)
    try {
      const { data } = await api.post(`/lp/${page.slug}/order`, {
        items,
        paymentMethod: payment,
        shippingAddress: { name: form.name.trim(), phone, address: form.address.trim(), city: '', area: '', zone: form.zone },
        note: form.note.trim(),
      })
      setDone(data)
      once(`purchase-${data.orderId}`, () => track(page.pixelId || site.metaPixelId, 'Purchase', {
        value: data.total, currency: 'BDT', content_ids: items.map((i) => i.product), content_type: 'product',
      }))
      onDone?.(data)
      window.scrollTo({ top: 0, behavior: 'smooth' })
    } catch (err) {
      setError(errMsg(err, "We couldn't place your order. Please try again."))
    } finally {
      setLoading(false)
    }
  }

  if (done) {
    return (
      <div className="rounded-2xl border border-line bg-surface p-8 text-center">
        <div className="mx-auto grid size-14 place-items-center rounded-full bg-emerald-50 text-emerald-600"><Check className="size-7" /></div>
        <h3 className="mt-4 text-xl font-bold">অর্ডার সফল হয়েছে!</h3>
        <p className="mt-1 text-sm text-ink-3">Order ID: <span className="font-mono font-semibold text-ink">{done.orderId}</span></p>
        <p className="mt-2 text-sm text-ink-2">Total payable: <strong>{formatPrice(done.total)}</strong> · {done.paymentMethod === 'cod' ? 'Cash on Delivery' : done.paymentMethod}</p>
        <p className="mt-3 text-xs text-ink-3">আমাদের সাপোর্ট টিম শীঘ্রই আপনার সাথে যোগাযোগ করবে।</p>
        <Link to="/" className={cn(buttonVariants({ variant: 'outline' }), 'mt-5')}>Back to store</Link>
      </div>
    )
  }

  const zones = [
    ['inside', d.insideLabel || 'Inside Dhaka', d.inside, d.insideEta],
    ['outside', d.outsideLabel || 'Outside Dhaka', d.outside, d.outsideEta],
  ]

  return (
    <form onSubmit={submit} noValidate className="space-y-6">
      {/* Product picker — tap a card to add it to the order */}
      <section className="rounded-2xl border border-line bg-surface p-4 sm:p-5">
        <div className="flex items-center justify-between">
          <h2 className="text-base font-semibold">{products.length > 1 ? 'এই অফারে যা যা বেছে নিন' : 'আপনার পণ্য'}</h2>
          {products.length > 1 && (
            <button
              type="button"
              onClick={() => {
                const allIn = products.every((p) => (qty[String(p._id)] || 0) > 0 || p.stock <= 0)
                setQty(Object.fromEntries(products.map((p) => [String(p._id), allIn || p.stock <= 0 ? 0 : 1])))
              }}
              className="text-xs font-semibold text-primary hover:underline"
            >
              {products.every((p) => (qty[String(p._id)] || 0) > 0 || p.stock <= 0) ? 'Deselect all' : 'Select all'}
            </button>
          )}
        </div>
        <div className="mt-3 grid grid-cols-2 gap-2.5 sm:grid-cols-3 lg:grid-cols-4">
          {products.map((p) => {
            const id = String(p._id)
            const q = qty[id] || 0
            const out = p.stock <= 0
            const sel = q > 0
            return (
              <div
                key={id}
                role="button"
                tabIndex={0}
                onClick={() => !out && setQty((s) => ({ ...s, [id]: (s[id] || 0) > 0 ? 0 : 1 }))}
                onKeyDown={(e) => { if (e.key === 'Enter' && !out) setQty((s) => ({ ...s, [id]: (s[id] || 0) > 0 ? 0 : 1 })) }}
                className={cn(
                  'cursor-pointer overflow-hidden rounded-xl border bg-white transition-all',
                  sel ? 'border-ink ring-1 ring-ink' : 'border-line hover:border-ink-3',
                  out && 'opacity-60'
                )}
              >
                <div className="relative">
                  <img src={imgUrl(p.images?.[0], 200)} alt={p.name} className="aspect-square w-full object-cover" />
                  {sel && (
                    <span className="absolute right-1.5 top-1.5 grid size-5 place-items-center rounded-full bg-ink text-[11px] font-bold text-white">✓</span>
                  )}
                  {out && (
                    <span className="absolute inset-x-0 bottom-0 bg-black/60 py-0.5 text-center text-[10px] font-semibold text-white">Out of stock</span>
                  )}
                </div>
                <div className="p-2">
                  <div className="line-clamp-2 text-xs font-medium leading-snug">{p.name}</div>
                  <div className="mt-1 flex items-baseline gap-1.5">
                    <span className="text-sm font-bold text-[#ea580c]">{formatPrice(priceOf(p))}</span>
                    {offPct(p) > 0 && <span className="text-[10px] text-ink-3 line-through">{formatPrice(p.price)}</span>}
                  </div>
                  {sel && (
                    <div className="mt-1.5 flex items-center justify-between" onClick={(e) => e.stopPropagation()}>
                      <div className="flex items-center gap-1">
                        <button type="button" onClick={() => setQty((s) => ({ ...s, [id]: Math.max(0, (s[id] || 0) - 1) }))} className="grid size-6 place-items-center rounded-md border border-line" aria-label="Decrease"><Minus className="size-3" /></button>
                        <span className="w-5 text-center text-xs font-semibold tabular-nums">{q}</span>
                        <button type="button" onClick={() => setQty((s) => ({ ...s, [id]: Math.min(p.stock || 99, (s[id] || 0) + 1) }))} disabled={out} className="grid size-6 place-items-center rounded-md border border-line disabled:opacity-40" aria-label="Increase"><Plus className="size-3" /></button>
                      </div>
                    </div>
                  )}
                  {sel && (p.variations || []).length > 0 && (
                    <div className="mt-1.5" onClick={(e) => e.stopPropagation()}>
                      <VariationPicker product={p} value={vars[id] || {}} onChange={(v) => setVars((s) => ({ ...s, [id]: v }))} />
                    </div>
                  )}
                </div>
              </div>
            )
          })}
        </div>
      </section>

      <div className="grid gap-6 lg:grid-cols-[1fr_400px] lg:items-start">
      <div className="space-y-6">
        <section className="rounded-2xl border border-line bg-surface p-5 sm:p-6">
          <h2 className="text-base font-semibold">Delivery details</h2>
          <div className="mt-5 grid gap-4 sm:grid-cols-2">
            <Field label="Full name" htmlFor="lp-name" error={touched && errors.name}>
              <Input id="lp-name" autoComplete="name" value={form.name} onChange={set('name')} aria-invalid={touched && !!errors.name} />
            </Field>
            <Field label="Mobile number" htmlFor="lp-phone" error={touched && errors.phone} hint="We'll call this number to confirm">
              <PhoneInput value={form.phone} onChange={(v) => setForm((f) => ({ ...f, phone: v }))} aria-invalid={touched && !!errors.phone} />
            </Field>
            <Field label="Full address" htmlFor="lp-address" error={touched && errors.address} className="sm:col-span-2">
              <Textarea id="lp-address" rows={2} autoComplete="street-address" placeholder="House, road, area, city" value={form.address} onChange={set('address')} aria-invalid={touched && !!errors.address} className="min-h-0" />
            </Field>
          </div>
        </section>

        <section className="rounded-2xl border border-line bg-surface p-5 sm:p-6">
          <h2 className="text-base font-semibold">Delivery area</h2>
          <div className="mt-4 grid gap-3 sm:grid-cols-2">
            {zones.map(([v, label, fee, eta]) => (
              <Choice key={v} name="zone" value={v} checked={form.zone === v} onChange={set('zone')} right={<span className="text-sm font-medium tabular-nums">{(d.freeThreshold > 0 && subtotal >= d.freeThreshold) || (v === 'inside' ? d.inside : d.outside) === 0 ? 'Free' : formatPrice(fee)}</span>}>
                <span className="block text-sm font-medium">{label}</span>
                {eta && <span className="block text-[13px] text-ink-3">{eta}</span>}
              </Choice>
            ))}
          </div>
        </section>

        <section className="rounded-2xl border border-line bg-surface p-5 sm:p-6">
          <h2 className="text-base font-semibold">Payment</h2>
          <div className="mt-4 space-y-3">
            {methods.map((m) => {
              const P = PAY[m]
              return (
                <Choice key={m} name="payment" value={m} checked={payment === m} onChange={() => setPayment(m)} right={<P.icon className="size-5 text-ink-3" />}>
                  <span className="block text-sm font-medium">{P.label}</span>
                  <span className="block text-[13px] text-ink-3">{P.text}</span>
                </Choice>
              )
            })}
          </div>
          <Field label="Note for the delivery person" optional htmlFor="lp-note" className="mt-5">
            <Input id="lp-note" value={form.note} onChange={set('note')} maxLength={300} placeholder="e.g. call before coming" />
          </Field>
        </section>
      </div>

      <aside className="rounded-2xl border border-line bg-surface p-5 sm:p-6 lg:sticky lg:top-6">
        <h2 className="text-base font-semibold">Your order</h2>
        <ul className="mt-4 max-h-80 space-y-3 overflow-y-auto">
          {products.filter((p) => (qty[String(p._id)] || 0) > 0).map((p) => {
            const id = String(p._id)
            const q = qty[id]
            const variation = vars[id] ? Object.entries(vars[id]).map(([k, v]) => `${k}: ${v}`).join(', ') : ''
            return (
              <li key={id} className="flex items-center gap-3">
                <div className="relative size-14 shrink-0 rounded-lg bg-subtle">
                  <img src={imgUrl(p.images?.[0], 112)} alt="" width="56" height="56" className="size-full rounded-lg object-cover" />
                  <span className="absolute -right-1.5 -top-1.5 grid h-5 min-w-5 place-items-center rounded-full bg-ink px-1 text-[11px] font-medium text-white tabular-nums">{q}</span>
                </div>
                <div className="min-w-0 flex-1">
                  <div className="line-clamp-2 text-sm leading-snug">{p.name}</div>
                  {variation && <div className="text-xs text-ink-3">{variation}</div>}
                </div>
                <div className="flex shrink-0 items-center gap-2">
                  <div className="flex items-center gap-1">
                    <button type="button" onClick={() => setQty((s) => ({ ...s, [id]: Math.max(0, (s[id] || 0) - 1) }))} className="grid size-6 place-items-center rounded-md border border-line" aria-label="Decrease"><Minus className="size-3" /></button>
                    <span className="w-5 text-center text-xs font-semibold tabular-nums">{q}</span>
                    <button type="button" onClick={() => setQty((s) => ({ ...s, [id]: Math.min(p.stock || 99, (s[id] || 0) + 1) }))} disabled={p.stock <= 0} className="grid size-6 place-items-center rounded-md border border-line disabled:opacity-40" aria-label="Increase"><Plus className="size-3" /></button>
                  </div>
                  <span className="w-16 text-right text-sm font-medium tabular-nums">{formatPrice(priceOf(p) * q)}</span>
                </div>
              </li>
            )
          })}
          {!items.length && <li className="py-4 text-center text-xs text-ink-3">উপরের কার্ড থেকে প্রোডাক্ট সিলেক্ট করুন</li>}
        </ul>
        <dl className="mt-5 space-y-2.5 border-t border-line pt-4 text-sm">
          <div className="flex justify-between"><dt className="text-ink-2">Subtotal</dt><dd className="tabular-nums">{formatPrice(subtotal)}</dd></div>
          <div className="flex justify-between">
            <dt className="text-ink-2">Delivery</dt>
            <dd className="tabular-nums">{shipping === 0 ? <span className="text-success">Free</span> : formatPrice(shipping)}</dd>
          </div>
        </dl>
        <div className="mt-4 flex items-baseline justify-between border-t border-line pt-4">
          <span className="font-medium">Total</span>
          <span className="text-2xl font-semibold tabular-nums">{formatPrice(total)}</span>
        </div>
        <div className="mt-5 space-y-3">
          <FormError>{error}</FormError>
          {!items.length && <p className="text-center text-xs text-ink-3">Select at least one product above</p>}
          <Button type="submit" variant="primary" size="lg" className="w-full" loading={loading} disabled={!items.length}>
            {page.ctaText || 'Place order'} · {formatPrice(total)}
          </Button>
          <p className="flex items-center justify-center gap-1.5 text-xs text-ink-3">
            <Lock className="size-3.5" /> Your details are only used to deliver this order
          </p>
        </div>
      </aside>
      </div>
    </form>
  )
}

// Review screenshot slider — LP-specific reviews added in the editor.
function ReviewSlider({ reviews }) {
  const [i, setI] = useState(0)
  const r = reviews[i] || reviews[0]
  return (
    <section className="my-6 rounded-xl border border-line bg-white p-5">
      <h2 className="mb-4 text-center text-lg font-bold">ক্রেতাদের রিভিউ</h2>
      <div className="relative mx-auto max-w-md">
        {r.image && (
          <img src={imgUrl(r.image, 700)} alt={r.name || 'Review'} className="max-h-[420px] w-full rounded-lg border border-line object-contain" />
        )}
        {(r.name || r.text) && (
          <div className="mt-3 text-center">
            {r.name && <div className="text-sm font-semibold">{r.name}</div>}
            <Stars rating={r.rating || 5} />
            {r.text && <p className="mt-1 text-sm text-ink-2">{r.text}</p>}
          </div>
        )}
        {reviews.length > 1 && (
          <>
            <button onClick={() => setI((i - 1 + reviews.length) % reviews.length)} className="absolute -left-2 top-1/3 grid size-8 -translate-y-1/2 place-items-center rounded-full bg-white text-ink shadow-card" aria-label="Previous review"><ChevronLeft className="size-4" /></button>
            <button onClick={() => setI((i + 1) % reviews.length)} className="absolute -right-2 top-1/3 grid size-8 -translate-y-1/2 place-items-center rounded-full bg-white text-ink shadow-card" aria-label="Next review"><ChevronRight className="size-4" /></button>
            <div className="mt-3 flex justify-center gap-1.5">
              {reviews.map((_, j) => (
                <button key={j} onClick={() => setI(j)} className={cn('h-1.5 rounded-full transition-all', j === i ? 'w-5 bg-ink' : 'w-1.5 bg-line-strong')} aria-label={`Review ${j + 1}`} />
              ))}
            </div>
          </>
        )}
      </div>
    </section>
  )
}

// ---------- Live countdown to midnight (offer urgency, no fake claims) ----------
function useCountdown() {
  const [left, setLeft] = useState({ d: 0, h: 0, m: 0, s: 0 })
  useEffect(() => {
    const tick = () => {
      const now = new Date()
      const end = new Date(now); end.setHours(23, 59, 59, 999)
      let ms = Math.max(0, end - now)
      setLeft({
        d: Math.floor(ms / 86400000),
        h: Math.floor(ms / 3600000) % 24,
        m: Math.floor(ms / 60000) % 60,
        s: Math.floor(ms / 1000) % 60,
      })
    }
    tick()
    const t = setInterval(tick, 1000)
    return () => clearInterval(t)
  }, [])
  return left
}

function Timer({ left }) {
  const items = [['Days', left.d], ['Hours', left.h], ['Minutes', left.m], ['Seconds', left.s]]
  return (
    <div className="flex gap-2">
      {items.map(([label, v]) => (
        <div key={label} className="min-w-[54px] rounded-lg border border-white/25 bg-white/10 px-2 py-1 text-center">
          <strong className="block text-xl font-bold leading-tight tabular-nums">{String(v).padStart(2, '0')}</strong>
          <span className="text-[10px] text-white/70">{label}</span>
        </div>
      ))}
    </div>
  )
}

// ---------- Page ----------
export default function LandingPage() {
  const { slug } = useParams()
  const { site } = useStore()
  const [data, setData] = useState(null)
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(true)
  const viewFired = useRef(false)
  const left = useCountdown()

  useEffect(() => {
    setLoading(true); setError(''); setData(null); viewFired.current = false
    api.get(`/lp/${slug}`)
      .then((r) => setData(r.data))
      .catch((e) => setError(e.response?.data?.message || 'This page is not available'))
      .finally(() => setLoading(false))
  }, [slug])

  const page = data?.page
  const products = data?.products || []
  const pixelId = page?.pixelId || data?.site?.metaPixelId || ''
  const lpSite = data?.site || site

  useEffect(() => {
    if (!data) return
    ensurePixel(page?.pixelId || '')
    ensurePixel(data.site?.metaPixelId || '')
    if (viewFired.current) return
    viewFired.current = true
    const pid = page?.pixelId || ''
    track(pid, 'PageView')
    track(pid, 'ViewContent', {
      content_ids: products.map((p) => String(p._id)),
      content_name: page?.title || products[0]?.name,
      content_type: 'product',
      value: products.reduce((s, p) => s + priceOf(p), 0),
      currency: 'BDT',
    })
    document.title = page?.title ? `${page.title} — ${lpSite.name || 'ShopBD'}` : (lpSite.name || 'ShopBD')
  }, [data]) // eslint-disable-line react-hooks/exhaustive-deps

  if (loading) {
    return <div className="grid min-h-screen place-items-center bg-[#f7f5f0]"><div className="size-8 animate-spin rounded-full border-2 border-line border-t-ink" /></div>
  }
  if (error || !data) {
    return (
      <div className="grid min-h-screen place-items-center bg-[#f7f5f0] px-6 text-center">
        <div>
          <h1 className="text-xl font-bold">Page not found</h1>
          <p className="mt-2 text-sm text-ink-3">{error || 'This landing page is no longer available.'}</p>
          <Link to="/" className={cn(buttonVariants(), 'mt-5')}>Go to store</Link>
        </div>
      </div>
    )
  }

  const hero = products[0]
  const bundle = products.length > 1
  const desc = page.description || products.map((p) => p.description).filter(Boolean).join('\n\n')
  const galleryImgs = [
    ...(page.heroImage ? [page.heroImage] : []),
    ...(hero?.images || []),
    ...(page.extraImages || []),
  ].filter(Boolean)
  const points = bundle
    ? products.map((p) => p.name)
    : [
        ...(hero?.brand ? [`ব্র্যান্ড: ${hero.brand}`] : []),
        ...(hero?.sku ? [`SKU: ${hero.sku}`] : []),
        ...(hero?.category?.name ? [`ক্যাটাগরি: ${hero.category.name}`] : []),
        ...(hero?.stock > 0 ? ['স্টকে পাওয়া যাচ্ছে'] : []),
        ...(offPct(hero) > 0 ? [`সর্বোচ্চ ${offPct(hero)}% ছাড়`] : []),
      ].slice(0, 5)

  const ctaCls = 'inline-flex items-center justify-center rounded-lg bg-gradient-to-br from-[#f97316] to-[#ea580c] px-7 py-3 text-sm font-bold text-white shadow-[0_5px_14px_rgba(234,88,12,0.25)] transition hover:-translate-y-0.5 hover:shadow-[0_8px_18px_rgba(234,88,12,0.35)]'

  return (
    <div className="min-h-screen bg-[#f7f5f0] font-sans text-ink">
      {/* Announcement bar */}
      {page.announcement && (
        <div className="bg-[#f97316] px-3 py-1.5 text-center text-xs font-semibold text-white">
          ✦ {page.announcement} ✦
        </div>
      )}

      {/* Countdown header */}
      <header className="bg-gradient-to-r from-[#1c1206] via-[#7c2d12] to-[#1c1206] px-4 py-3.5 text-white sm:px-5">
        <div className="mx-auto flex max-w-5xl flex-col items-center justify-between gap-3 sm:flex-row">
          <div>
            <div className="text-base font-bold leading-snug sm:text-lg">
              {page.headline || hero?.name || page.title} 🔥
            </div>
            {page.subheadline && <div className="mt-0.5 text-xs text-orange-200">{page.subheadline}</div>}
          </div>
          <Timer left={left} />
        </div>
      </header>

      <main className="mx-auto w-[min(100%-2rem,64rem)] py-6">
        {/* Section heading */}
        <div className="mb-5 rounded-md border border-dashed border-orange-300/60 bg-white px-4 py-2.5 text-center text-lg font-bold">
          {page.title}
        </div>

        {/* Hero */}
        <section className="grid items-center gap-6 rounded-xl border border-line bg-white p-4 sm:grid-cols-[1fr_0.9fr] sm:gap-8 sm:p-6">
          <div className="overflow-hidden rounded-lg bg-[#f4f1ea]">
            <img src={imgUrl(page.heroImage || hero?.images?.[0], 800)} alt={hero?.name} className="aspect-square w-full object-contain" />
          </div>
          <div>
            <h1 className="text-2xl font-bold leading-snug sm:text-4xl">{bundle ? page.title : hero?.name}</h1>
            <p className="mt-2 text-sm text-ink-3">{page.subheadline || 'এখন বিশেষ অফারে সংগ্রহ করুন — প্রিমিয়াম কোয়ালিটি ও আকর্ষণীয় মূল্য।'}</p>
            {!bundle && hero && <div className="mt-2"><Stars rating={hero.rating} count={hero.numReviews} /></div>}
            <div className="mt-4 flex flex-wrap items-center gap-3">
              {hero?.discountPrice > 0 && <span className="text-base text-ink-3 line-through">{money(hero.price)}</span>}
              <span className="text-3xl font-bold text-[#ea580c] sm:text-4xl">{money(products.reduce((s, p) => s + priceOf(p), 0))}</span>
              {offPct(hero) > 0 && !bundle && <span className="rounded-full bg-orange-600 px-2.5 py-0.5 text-xs font-bold text-white">-{offPct(hero)}%</span>}
            </div>
            {points.length > 0 && (
              <ul className="my-4 space-y-1.5">
                {points.map((pt, i) => (
                  <li key={i} className="flex items-start gap-2 text-sm"><span className="font-bold text-[#ea580c]">✓</span> {pt}</li>
                ))}
              </ul>
            )}
            <a href="#order" className={cn(ctaCls, 'mt-2')}>এখনই অর্ডার করুন →</a>
          </div>
        </section>

        {/* Price banner — brand orange, offer price dominant */}
        <section className="my-8 overflow-hidden rounded-xl bg-gradient-to-r from-[#431407] via-[#9a3412] to-[#431407] px-4 py-7 text-center text-white shadow-sm">
          <small className="block text-sm text-orange-200/80 line-through">
            {bundle
              ? `মোট মূল্য: ${money(products.reduce((s, p) => s + p.price, 0))}`
              : hero?.discountPrice > 0 ? `নিয়মিত মূল্য: ${money(hero.price)}` : 'আজকের অফারমূল্য'}
          </small>
          <h2 className="mt-1 text-2xl font-bold sm:text-4xl">
            অফার মূল্য: <span className="text-amber-300">{money(products.reduce((s, p) => s + priceOf(p), 0))}</span>
          </h2>
          {offPct(hero) > 0 && !bundle && (
            <span className="mt-2 inline-block rounded-full bg-white/15 px-3 py-1 text-xs font-bold">আপনি সাশ্রয় করছেন {money(hero.price - hero.discountPrice)}</span>
          )}
        </section>

        {/* Description / features */}
        {desc && (
          <section className="mb-6 rounded-xl border border-line bg-white p-6">
            <h2 className="mb-3 text-lg font-bold text-[#7c2d12]">{bundle ? 'এই অফারে যা যা পাবেন' : 'কেন এই প্রোডাক্টটি আপনার পছন্দ হবে?'}</h2>
            <p className="whitespace-pre-line text-[15px] leading-relaxed text-ink-2">{desc.slice(0, 2000)}</p>
            {!bundle && (hero?.attributes || []).length > 0 && (
              <ul className="mt-3 space-y-1">
                {hero.attributes.slice(0, 6).map((a, i) => (
                  <li key={i} className="text-sm"><span className="mr-2 font-bold text-[#ea580c]">✔</span>{a.name}: {a.value}</li>
                ))}
              </ul>
            )}
          </section>
        )}

        {/* Gallery */}
        {galleryImgs.length > 0 && (
          <section className="mb-6 rounded-xl border-2 border-[#ea580c]/60 bg-white p-4 shadow-sm sm:p-5">
            <h2 className="mb-4 rounded-md bg-[#7c2d12] py-3 text-center text-lg font-bold text-white">আমাদের প্রোডাক্ট গ্যালারি ✨</h2>
            <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3">
              {galleryImgs.slice(0, 6).map((src, i) => (
                <img key={i} src={imgUrl(src, 500)} alt={`${hero?.name || page.title} ${i + 1}`} loading="lazy" className="aspect-square w-full rounded-md bg-[#f2f2f2] object-cover" />
              ))}
            </div>
            <div className="mt-4 flex justify-center">
              <a href="#order" className={ctaCls}>অর্ডার করতে ক্লিক করুন →</a>
            </div>
          </section>
        )}

        {/* Review screenshots slider */}
        {(page.reviews || []).length > 0 && <ReviewSlider reviews={page.reviews} />}

        {/* Urgency */}
        <section className="my-6 rounded-lg border-2 border-dashed border-red-400 bg-red-50/60 px-5 py-5 text-center">
          <strong className="mb-2 inline-block rounded bg-red-600 px-5 py-1 text-sm font-bold text-white">⚠ বিশেষ ঘোষণা ⚠</strong>
          <h2 className="text-xl font-bold leading-relaxed">{page.offerText || 'অফারটি চলাকালীন আপনার পছন্দের পণ্যটি সংগ্রহ করুন ❤️'}</h2>
          <p className="mt-1 text-sm text-red-900/60">অর্ডার করার আগে প্রোডাক্টের বিবরণ ও মূল্য দেখে নিন।</p>
        </section>

        {/* Green CTA strips */}
        <div className="my-5 rounded-md bg-gradient-to-r from-[#ea580c] to-[#f97316] py-3 text-center text-lg font-bold text-white">
          আপনার পছন্দের প্রোডাক্টটি এখনই অর্ডার করুন 🔥
        </div>
        <div className="my-4 flex justify-center">
          <a href="#order" className={ctaCls}>অর্ডার করতে ক্লিক করুন 🛒</a>
        </div>
        <div className="my-5 rounded-md bg-gradient-to-r from-[#ea580c] to-[#f97316] py-3 text-center text-lg font-bold text-white">
          বিশেষ অফার — অর্ডার করতে নিচের ফর্মটি পূরণ করুন
        </div>

        {/* Checkout — the existing order form, unchanged */}
        <section id="order" className="scroll-mt-6 pb-4">
          <h2 className="mb-5 rounded-md bg-[#ea580c] py-3 text-center text-lg font-bold text-white">
            {page.ctaText || 'আপনার অর্ডার সম্পন্ন করুন'}
          </h2>
          <OrderForm products={products} page={page} site={lpSite} />
        </section>
      </main>

      {/* Footer */}
      <footer className="mt-10 bg-ink text-white">
        <div className="mx-auto grid max-w-5xl gap-8 px-4 py-10 sm:grid-cols-[1.4fr_1fr_1fr]">
          <div>
            <div className="flex items-center gap-2.5">
              {lpSite.logoUrl ? <img src={imgUrl(lpSite.logoUrl, 64)} alt={lpSite.name} className="h-9 w-auto rounded-md bg-white/10 p-1" /> : <span className="text-xl font-bold">{lpSite.name || 'ShopBD'}</span>}
            </div>
            <p className="mt-3 max-w-xs text-sm text-white/60">{page.headline || 'অসাধারণ অফারে সেরা পণ্য সংগ্রহ করুন — ক্যাশ অন ডেলিভারি সহ সারাদেশে ডেলিভারি।'}</p>
            <div className="mt-4 flex gap-2">
              {lpSite.phone && <a href={`tel:${lpSite.phone}`} className="flex items-center gap-1.5 rounded-lg bg-white/10 px-3.5 py-2 text-xs font-semibold transition hover:bg-white/20"><Phone className="size-3.5" /> Call</a>}
              {lpSite.whatsapp && <a href={`https://wa.me/${String(lpSite.whatsapp).replace(/\D/g, '')}`} target="_blank" rel="noreferrer" className="flex items-center gap-1.5 rounded-lg bg-emerald-500/90 px-3.5 py-2 text-xs font-semibold transition hover:bg-emerald-500"><MessageCircle className="size-3.5" /> WhatsApp</a>}
            </div>
          </div>
          <div>
            <h4 className="text-sm font-bold">Contact</h4>
            <ul className="mt-3 space-y-2 text-sm text-white/60">
              {lpSite.phone && <li className="flex items-center gap-2"><Phone className="size-3.5" /> {lpSite.phone}</li>}
              {lpSite.email && <li className="flex items-center gap-2"><MessageCircle className="size-3.5" /> {lpSite.email}</li>}
              {lpSite.address && <li className="flex items-start gap-2"><MapPin className="mt-0.5 size-3.5 shrink-0" /> {lpSite.address}</li>}
            </ul>
          </div>
          <div>
            <h4 className="text-sm font-bold">Quick links</h4>
            <ul className="mt-3 space-y-2 text-sm text-white/60">
              <li><Link to="/products" className="transition hover:text-white">All products</Link></li>
              <li><Link to="/track-order" className="transition hover:text-white">Track your order</Link></li>
              <li><a href="#order" className="transition hover:text-white">Order now</a></li>
              <li><Link to="/" className="transition hover:text-white">Visit full store →</Link></li>
            </ul>
          </div>
        </div>
        <div className="border-t border-white/10 py-3.5 text-center text-[11px] text-white/40">
          © {new Date().getFullYear()} {lpSite.name || 'ShopBD'} · All rights reserved · Secure shopping with Cash on Delivery
        </div>
      </footer>
    </div>
  )
}