import { useEffect, useMemo, useRef, useState } from 'react'
import { useParams, Link } from 'react-router-dom'
import {
  Star, ShieldCheck, Truck, RotateCcw, Phone, MessageCircle, Check, ChevronLeft, ChevronRight,
  BadgeCheck, Sparkles, ArrowRight, Minus, Plus, ShoppingBag, Lock, Banknote, Smartphone,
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
  const [qty, setQty] = useState(() => Object.fromEntries(products.map((p) => [String(p._id), p.stock > 0 ? 1 : 0])))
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
    <form onSubmit={submit} noValidate className="grid gap-6 lg:grid-cols-[1fr_400px] lg:items-start">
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
        <ul className="mt-4 max-h-72 space-y-3 overflow-y-auto">
          {products.map((p) => {
            const id = String(p._id)
            const q = qty[id] || 0
            const out = p.stock <= 0
            return (
              <li key={id} className="flex items-center gap-3">
                <div className="relative size-14 shrink-0 rounded-lg bg-subtle">
                  <img src={imgUrl(p.images?.[0], 112)} alt="" width="56" height="56" className="size-full rounded-lg object-cover" />
                  {q > 0 && <span className="absolute -right-1.5 -top-1.5 grid h-5 min-w-5 place-items-center rounded-full bg-ink px-1 text-[11px] font-medium text-white tabular-nums">{q}</span>}
                </div>
                <div className="min-w-0 flex-1">
                  <div className="line-clamp-2 text-sm leading-snug">{p.name}</div>
                  {out && <div className="text-xs font-medium text-red-600">Out of stock</div>}
                  {(p.variations || []).length > 0 && q > 0 && (
                    <div className="mt-1"><VariationPicker product={p} value={vars[id] || {}} onChange={(v) => setVars((s) => ({ ...s, [id]: v }))} /></div>
                  )}
                </div>
                <div className="flex shrink-0 items-center gap-1.5">
                  <span className="text-sm tabular-nums">{formatPrice(priceOf(p) * q)}</span>
                  <button type="button" onClick={() => setQty((s) => ({ ...s, [id]: Math.max(0, (s[id] || 0) - 1) }))} className="grid size-6 place-items-center rounded-md border border-line" aria-label="Decrease"><Minus className="size-3" /></button>
                  <span className="w-5 text-center text-xs font-semibold tabular-nums">{q}</span>
                  <button type="button" onClick={() => setQty((s) => ({ ...s, [id]: Math.min(p.stock || 99, (s[id] || 0) + 1) }))} disabled={out} className="grid size-6 place-items-center rounded-md border border-line disabled:opacity-40" aria-label="Increase"><Plus className="size-3" /></button>
                </div>
              </li>
            )
          })}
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
    </form>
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

  // Pixel init + PageView/ViewContent once per page load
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
    return <div className="grid min-h-screen place-items-center bg-white"><div className="size-8 animate-spin rounded-full border-2 border-line border-t-ink" /></div>
  }
  if (error || !data) {
    return (
      <div className="grid min-h-screen place-items-center bg-white px-6 text-center">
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
  const trust = [
    { icon: Truck, label: 'Fast Delivery', sub: 'All over Bangladesh' },
    { icon: BadgeCheck, label: '100% Authentic', sub: 'Genuine products' },
    { icon: RotateCcw, label: 'Easy Returns', sub: 'Hassle-free policy' },
    { icon: ShieldCheck, label: 'Secure Payment', sub: 'COD & online payment' },
  ]

  return (
    <div className="min-h-screen bg-[#FAF7F2] text-ink">
      {/* Announcement bar */}
      {page.announcement && (
        <div className="bg-ink px-4 py-2 text-center text-[13px] font-medium text-white">
          {page.announcement}
        </div>
      )}

      {/* Minimal top bar */}
      <header className="border-b border-line bg-white/80 backdrop-blur">
        <div className="mx-auto flex h-14 max-w-6xl items-center justify-between px-4">
          {lpSite.logoUrl ? <img src={imgUrl(lpSite.logoUrl, 64)} alt={lpSite.name} className="h-8 w-auto" /> : <span className="text-base font-bold">{lpSite.name}</span>}
          <div className="flex items-center gap-3 text-sm">
            {lpSite.phone && <a href={`tel:${lpSite.phone}`} className="hidden items-center gap-1.5 text-ink-2 sm:flex"><Phone className="size-3.5" /> {lpSite.phone}</a>}
            {lpSite.whatsapp && <a href={`https://wa.me/${String(lpSite.whatsapp).replace(/\D/g, '')}`} target="_blank" rel="noreferrer" className="flex items-center gap-1.5 text-emerald-600"><MessageCircle className="size-4" /> WhatsApp</a>}
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-4 pb-24">
        {/* Hero */}
        <section className="grid items-center gap-8 py-8 sm:py-12 lg:grid-cols-2 lg:gap-12">
          <div>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-orange-50 px-3 py-1 text-xs font-semibold text-orange-700">
              <Sparkles className="size-3.5" /> {bundle ? 'Special Combo Offer' : 'Special Offer'}
            </span>
            <h1 className="mt-3 text-2xl font-bold leading-tight sm:text-4xl">
              {page.headline || (bundle ? page.title : hero?.name)}
            </h1>
            {page.subheadline && <p className="mt-2 text-sm text-ink-2 sm:text-base">{page.subheadline}</p>}
            {hero && !bundle && (
              <div className="mt-3"><Stars rating={hero.rating} count={hero.numReviews} /></div>
            )}
            {!bundle && hero && (
              <div className="mt-5">
                <PriceTag p={hero} big />
                {offPct(hero) > 0 && hero.discountPrice > 0 && (
                  <p className="mt-1 text-sm font-medium text-emerald-700">You save {money(hero.price - hero.discountPrice)}</p>
                )}
              </div>
            )}
            {bundle && (
              <div className="mt-5 rounded-xl bg-white p-4">
                <div className="text-xs font-medium uppercase tracking-wide text-ink-3">Bundle price</div>
                <div className="mt-1 flex items-baseline gap-2">
                  <span className="text-3xl font-bold">{money(products.reduce((s, p) => s + priceOf(p), 0))}</span>
                  <span className="text-sm text-ink-3">for {products.length} items</span>
                </div>
              </div>
            )}
            <a href="#order" className={cn(buttonVariants({ size: 'lg' }), 'mt-6 w-full sm:w-auto')}>
              {page.ctaText || 'অর্ডার করুন'} <ArrowRight className="size-4" />
            </a>
          </div>
          <div className="relative">
            <div className="overflow-hidden rounded-3xl border border-line bg-white p-4 sm:p-6">
              <img src={imgUrl(hero?.images?.[0], 800)} alt={hero?.name} className="mx-auto aspect-square w-full max-w-md object-contain" />
            </div>
            {!bundle && hero?.stock > 0 && hero.stock <= 5 && (
              <span className="absolute right-6 top-6 rounded-full bg-red-600 px-3 py-1 text-xs font-bold text-white">Only {hero.stock} left!</span>
            )}
          </div>
        </section>

        {/* Offer strip */}
        {page.offerText && (
          <section className="rounded-2xl bg-ink px-6 py-5 text-center text-white">
            <p className="text-sm font-semibold sm:text-base">{page.offerText}</p>
          </section>
        )}

        {/* Product grid (bundle) or gallery+details (single) */}
        {bundle ? (
          <section className="py-10">
            <h2 className="text-xl font-bold sm:text-2xl">এই অফারে যা যা পাবেন</h2>
            <div className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {products.map((p) => (
                <div key={p._id} className="overflow-hidden rounded-2xl border border-line bg-white">
                  <img src={imgUrl(p.images?.[0], 400)} alt={p.name} className="aspect-square w-full object-cover" />
                  <div className="p-4">
                    <h3 className="line-clamp-2 text-sm font-semibold">{p.name}</h3>
                    <div className="mt-2"><PriceTag p={p} /></div>
                    <Stars rating={p.rating} count={p.numReviews} />
                  </div>
                </div>
              ))}
            </div>
          </section>
        ) : (
          <section className="grid gap-8 py-10 lg:grid-cols-2">
            <Gallery images={hero?.images} name={hero?.name} />
            <div>
              <h2 className="text-xl font-bold sm:text-2xl">{hero?.name}</h2>
              <div className="mt-2"><PriceTag p={hero} /></div>
              {hero?.description && (
                <div className="prose-sm mt-4 text-sm leading-relaxed text-ink-2" dangerouslySetInnerHTML={{ __html: hero.description.replace(/\n/g, '<br/>') }} />
              )}
              {(hero?.attributes || []).length > 0 && (
                <dl className="mt-4 divide-y divide-line rounded-xl border border-line bg-white">
                  {hero.attributes.map((a, i) => (
                    <div key={i} className="flex justify-between px-4 py-2.5 text-sm">
                      <dt className="text-ink-3">{a.name}</dt><dd className="font-medium">{a.value}</dd>
                    </div>
                  ))}
                </dl>
              )}
            </div>
          </section>
        )}

        {/* Full description for bundle */}
        {bundle && desc && (
          <section className="py-8">
            <h2 className="text-xl font-bold">অফার বিবরণ</h2>
            <div className="prose-sm mt-3 whitespace-pre-line text-sm leading-relaxed text-ink-2">{desc.slice(0, 3000)}</div>
          </section>
        )}

        {/* Trust */}
        <section className="grid grid-cols-2 gap-3 py-8 sm:grid-cols-4">
          {trust.map((t) => (
            <div key={t.label} className="flex items-center gap-3 rounded-xl border border-line bg-white p-3.5">
              <t.icon className="size-6 shrink-0 text-orange-600" />
              <div>
                <div className="text-[13px] font-semibold">{t.label}</div>
                <div className="text-[11px] text-ink-3">{t.sub}</div>
              </div>
            </div>
          ))}
        </section>

        {/* Order */}
        <section id="order" className="scroll-mt-20 py-8">
          <div className="mx-auto max-w-2xl">
            <div className="mb-5 text-center">
              <h2 className="text-2xl font-bold sm:text-3xl">{page.headline || 'অর্ডার করুন'}</h2>
              {page.subheadline && <p className="mt-1 text-sm text-ink-3">{page.subheadline}</p>}
            </div>
            <OrderForm products={products} page={page} site={lpSite} />
          </div>
        </section>
      </main>

      {/* Footer */}
      <footer className="border-t border-line bg-white">
        <div className="mx-auto flex max-w-6xl flex-col items-center gap-2 px-4 py-6 text-center text-xs text-ink-3 sm:flex-row sm:justify-between">
          <span>© {new Date().getFullYear()} {lpSite.name || 'ShopBD'}. All rights reserved.</span>
          <span className="flex items-center gap-3">
            {lpSite.phone && <a href={`tel:${lpSite.phone}`} className="hover:text-ink">{lpSite.phone}</a>}
            {lpSite.email && <a href={`mailto:${lpSite.email}`} className="hover:text-ink">{lpSite.email}</a>}
          </span>
        </div>
      </footer>
    </div>
  )
}
