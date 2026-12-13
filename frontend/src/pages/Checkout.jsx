import { useEffect, useRef, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { ShoppingBag, Lock, Banknote, Smartphone } from 'lucide-react'
import api, { imgUrl, errMsg } from '../api'
import { useStore, unitPrice } from '../context/StoreContext'
import { trackEvent } from '../components/MetaPixel'
import { Button } from '../components/ui/button'
import { Field, Input } from '../components/ui/input'
import { Textarea } from '../components/ui/textarea'
import { EmptyState, formatPrice } from '../components/ui/display'
import { FormError, PageHeader, PhoneInput, useTitle } from '../components/store/shared'
import { cleanPhone, isValidBDPhone } from '../lib/phone'
import { cn } from '../lib/utils'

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

export default function Checkout() {
  const { cart, cartTotal, clearCart, user, cartKey, login, site, deliveryFor } = useStore()
  const navigate = useNavigate()
  useTitle('Checkout')
  const [form, setForm] = useState({ name: user?.name || '', phone: user?.phone || '', address: '', zone: 'inside', note: '' })
  const methods = Object.keys(PAY).filter((m) => site.payments?.[m])
  const [payment, setPayment] = useState(methods[0] || 'cod')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [touched, setTouched] = useState(false)
  const [placed, setPlaced] = useState(false)

  useEffect(() => {
    if (user) setForm((f) => ({ ...f, name: f.name || user.name || '', phone: f.phone || user.phone || '' }))
  }, [user])
  useEffect(() => {
    if (!methods.includes(payment) && methods[0]) setPayment(methods[0])
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [site.payments])

  const d = site.delivery || {}
  const shipping = deliveryFor(cartTotal, form.zone)
  const total = cartTotal + shipping
  const phone = cleanPhone(form.phone)
  const phoneOk = isValidBDPhone(phone)

  // Save the cart as a lead once a valid phone is entered, so the shop can follow up
  const captured = useRef('')
  useEffect(() => {
    if (!phoneOk || !cart.length) return
    const k = phone + '|' + cart.map((i) => cartKey(i) + i.qty).join(',')
    if (captured.current === k) return
    captured.current = k
    api.post('/leads', {
      phone,
      name: form.name,
      items: cart.map((i) => ({
        name: i.name + (i.variation ? ` (${i.variation})` : ''), slug: i.slug, link: `/product/${i.slug}`,
        image: i.images?.[0] || '', price: unitPrice(i), qty: i.qty, variation: i.variation || '',
      })),
      total,
      source: 'checkout',
    }).catch(() => {})
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [phone, phoneOk, cart])

  useEffect(() => {
    if (cart.length) trackEvent('InitiateCheckout', { value: cartTotal, currency: 'BDT' })
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  if (!cart.length && !placed)
    return (
      <div className="container-x">
        <EmptyState
          icon={ShoppingBag}
          title="Your cart is empty"
          text="Add something to your cart to check out."
          action={<Link to="/products" className="inline-flex h-11 items-center rounded-xl bg-ink px-5 text-sm font-medium text-white">Browse products</Link>}
          className="py-24"
        />
      </div>
    )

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
    if (invalid) {
      document.querySelector('[aria-invalid="true"]')?.focus()
      return
    }
    setLoading(true)
    try {
      const { data } = await api.post('/orders', {
        items: cart.map((i) => ({ product: i._id, qty: i.qty, variation: i.variation || '' })),
        shippingAddress: { name: form.name.trim(), phone, address: form.address.trim(), zone: form.zone },
        paymentMethod: payment,
        note: form.note.trim(),
      })
      if (data.token && data.user) {
        login(data.token, data.user)
        sessionStorage.setItem('guestWelcome', '1')
      }
      trackEvent('Purchase', { value: data.total, currency: 'BDT' })
      setPlaced(true)
      clearCart()
      navigate(`/order-success/${data.orderId}`, {
        replace: true,
        state: { order: { ...data, phone, name: form.name.trim(), address: form.address.trim(), zone: form.zone } },
      })
    } catch (err) {
      setError(errMsg(err, "We couldn't place your order. Please try again."))
    } finally {
      setLoading(false)
    }
  }

  const zones = [
    ['inside', d.insideLabel || 'Inside Dhaka', d.inside, d.insideEta],
    ['outside', d.outsideLabel || 'Outside Dhaka', d.outside, d.outsideEta],
  ]

  return (
    <div className="container-x pb-8">
      <PageHeader title="Checkout" crumbs={[{ label: 'Cart', to: '/cart' }, { label: 'Checkout' }]} />
      <form onSubmit={submit} noValidate className="grid gap-8 lg:grid-cols-[1fr_400px] lg:items-start">
        <div className="space-y-6">
          <section className="rounded-2xl border border-line bg-surface p-5 sm:p-6">
            <h2 className="text-base font-semibold">Delivery details</h2>
            {!user && (
              <p className="mt-1 text-sm text-ink-2">
                No account needed. Have one? <Link to="/login" state={{ from: '/checkout' }} className="font-medium text-ink underline underline-offset-4">Log in</Link>
              </p>
            )}
            <div className="mt-5 grid gap-4 sm:grid-cols-2">
              <Field label="Full name" htmlFor="name" error={touched && errors.name}>
                <Input id="name" autoComplete="name" value={form.name} onChange={set('name')} aria-invalid={touched && !!errors.name} />
              </Field>
              <Field label="Mobile number" htmlFor="phone" error={touched && errors.phone} hint="We'll call this number to confirm">
                <PhoneInput value={form.phone} onChange={(v) => setForm((f) => ({ ...f, phone: v }))} aria-invalid={touched && !!errors.phone} />
              </Field>
              <Field label="Full address" htmlFor="address" error={touched && errors.address} className="sm:col-span-2">
                <Textarea id="address" rows={2} autoComplete="street-address" placeholder="House, road, area, city" value={form.address} onChange={set('address')} aria-invalid={touched && !!errors.address} className="min-h-0" />
              </Field>
            </div>
          </section>

          <section className="rounded-2xl border border-line bg-surface p-5 sm:p-6">
            <h2 className="text-base font-semibold">Delivery area</h2>
            <div className="mt-4 grid gap-3 sm:grid-cols-2">
              {zones.map(([v, label, fee, eta]) => (
                <Choice key={v} name="zone" value={v} checked={form.zone === v} onChange={set('zone')} right={<span className="text-sm font-medium tabular-nums">{deliveryFor(cartTotal, v) === 0 ? 'Free' : formatPrice(fee)}</span>}>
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
            <Field label="Note for the delivery person" optional htmlFor="note" className="mt-5">
              <Input id="note" value={form.note} onChange={set('note')} maxLength={300} placeholder="e.g. call before coming" />
            </Field>
          </section>
        </div>

        <aside className="rounded-2xl border border-line bg-surface p-5 sm:p-6 lg:sticky lg:top-32">
          <h2 className="text-base font-semibold">Your order</h2>
          <ul className="mt-4 max-h-72 space-y-3 overflow-y-auto">
            {cart.map((i) => (
              <li key={cartKey(i)} className="flex items-center gap-3">
                <div className="relative size-14 shrink-0 rounded-lg bg-subtle">
                  <img src={imgUrl(i.images?.[0], 112)} alt="" width="56" height="56" className="size-full rounded-lg object-cover" />
                  <span className="absolute -right-1.5 -top-1.5 grid h-5 min-w-5 place-items-center rounded-full bg-ink px-1 text-[11px] font-medium text-white tabular-nums">{i.qty}</span>
                </div>
                <div className="min-w-0 flex-1">
                  <div className="line-clamp-2 text-sm leading-snug">{i.name}</div>
                  {i.variation && <div className="text-xs text-ink-3">{i.variation}</div>}
                </div>
                <span className="text-sm tabular-nums">{formatPrice(unitPrice(i) * i.qty)}</span>
              </li>
            ))}
          </ul>
          <dl className="mt-5 space-y-2.5 border-t border-line pt-4 text-sm">
            <div className="flex justify-between"><dt className="text-ink-2">Subtotal</dt><dd className="tabular-nums">{formatPrice(cartTotal)}</dd></div>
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
            <Button type="submit" variant="primary" size="lg" className="w-full" loading={loading}>
              Place order · {formatPrice(total)}
            </Button>
            <p className="flex items-center justify-center gap-1.5 text-xs text-ink-3">
              <Lock className="size-3.5" /> Your details are only used to deliver this order
            </p>
          </div>
        </aside>
      </form>
    </div>
  )
}
