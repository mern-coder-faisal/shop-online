import { useEffect, useRef, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import {
  User, Package, Heart, LogOut, KeyRound, LayoutDashboard, ChevronRight,
  MapPin, Plus, Home, Building2, Pencil, Trash2, Truck,
} from 'lucide-react'
import api, { errMsg, imgUrl } from '../api'
import { useStore } from '../context/StoreContext'
import { Button } from '../components/ui/button'
import { Badge } from '../components/ui/badge'
import { Field, Input } from '../components/ui/input'
import { EmptyState, Skeleton, formatPrice } from '../components/ui/display'
import { FormError, PhoneInput, STATUS_BADGE, STATUS_LABEL, useTitle } from '../components/store/shared'
import { PasswordInput } from './Login'
import { OrderRow } from './Orders'
import ProductCard, { gridCls } from '../components/ProductCard'
import { cleanPhone, isValidBDPhone } from '../lib/phone'
import { cn } from '../lib/utils'

const PANEL = 'rounded-[28px] border border-[#D9DDF0] bg-surface p-5 sm:p-8'
const PAY = { cod: 'Cash on delivery', bkash: 'bKash', nagad: 'Nagad' }
const LIVE = ['pending', 'confirmed', 'processing', 'shipped']
const fmtDate = (d, o = { day: 'numeric', month: 'short', year: 'numeric' }) => new Date(d).toLocaleDateString('en-GB', o)

function Section({ id, title, text, action, children }) {
  return (
    <section id={id} className={cn(PANEL, 'scroll-mt-32')}>
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="text-lg font-semibold tracking-tight sm:text-xl">{title}</h2>
          {text && <p className="mt-1 text-[13px] text-ink-3 sm:text-sm">{text}</p>}
        </div>
        {action}
      </div>
      <div className="mt-5 sm:mt-6">{children}</div>
    </section>
  )
}

/* ---------------- navigation ---------------- */
function AccountNav({ counts, tab, onSelect, onLogout }) {
  const items = [
    { id: 'overview', icon: User, label: 'Profile overview' },
    { id: 'orders', icon: Package, label: 'My orders', count: counts.orders },
    { to: '/track-order', icon: Truck, label: 'Track order' },
    ...(counts.addresses != null
      ? [{ id: 'addresses', icon: MapPin, label: 'Saved addresses', count: counts.addresses }]
      : []),
    { id: 'wishlist', icon: Heart, label: 'Saved wishlist', count: counts.wishlist },
    { id: 'security', icon: KeyRound, label: 'Profile & security' },
  ]
  const item =
    'inline-flex h-10 shrink-0 items-center gap-2 rounded-full border px-4 text-[13px] font-medium transition-colors lg:flex lg:h-11 lg:w-full lg:rounded-xl lg:border-transparent lg:px-3.5 lg:text-sm'
  return (
    <nav
      aria-label="Account"
      className="mb-5 flex flex-wrap gap-2 pb-1 lg:sticky lg:top-32 lg:mx-0 lg:mb-0 lg:block lg:space-y-1 lg:self-start lg:overflow-visible lg:rounded-[22px] lg:border lg:border-[#D9DDF0] lg:bg-surface lg:p-2.5"
    >
      {items.map((it) => {
        const on = it.id === tab
        const cls = cn(
          item,
          on
            ? 'border-ink bg-ink text-white lg:bg-subtle lg:text-ink'
            : 'border-[#D9DDF0] bg-surface text-ink-2 hover:text-ink lg:hover:bg-subtle/70'
        )
        const inner = (
          <>
            <it.icon className="size-4 shrink-0" strokeWidth={1.75} />
            <span className="whitespace-nowrap">{it.label}</span>
            {it.count != null && (
              <span className="grid h-5 min-w-5 place-items-center rounded-full bg-subtle px-1.5 text-[11px] font-semibold tabular-nums text-ink-2 lg:ml-auto">
                {it.count}
              </span>
            )}
          </>
        )
        return it.to ? (
          <Link key={it.label} to={it.to} className={cls}>{inner}</Link>
        ) : (
          <button
            key={it.label}
            type="button"
            onClick={() => onSelect(it.id)}
            aria-current={on ? 'page' : undefined}
            className={cls}
          >
            {inner}
          </button>
        )
      })}
      <span className="my-1 hidden h-px bg-[#E3E6F3] lg:block" />
      <button onClick={onLogout} className={cn(item, 'border-[#D9DDF0] bg-surface text-primary-ink lg:bg-transparent lg:hover:bg-subtle/70')}>
        <LogOut className="size-4 shrink-0" strokeWidth={1.75} /> Sign out
      </button>
    </nav>
  )
}

/* ---------------- profile summary ---------------- */
function ProfileCard({ user, onEdit }) {
  const guest = user.email?.endsWith('@guest.shopbd')
  const initials = (user.name || 'U').split(/\s+/).filter(Boolean).slice(0, 2).map((w) => w[0]).join('').toUpperCase()
  const contact = [!guest && user.email, user.phone].filter(Boolean).join(' · ')
  const badge = user.role === 'admin' ? 'Admin' : guest ? 'Guest account' : 'Member'
  return (
    <section id="overview" className="scroll-mt-32 rounded-[28px] bg-[#0B0D1D] p-5 text-white sm:p-7">
      <div className="flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex min-w-0 items-center gap-4 sm:gap-5">
          {user.avatar ? (
            <img src={imgUrl(user.avatar, 160)} alt="" className="size-16 shrink-0 rounded-full object-cover ring-4 ring-white/10 sm:size-[72px]" />
          ) : (
            <span className="grid size-16 shrink-0 place-items-center rounded-full bg-primary-ink text-xl font-semibold ring-4 ring-white/10 sm:size-[72px] sm:text-2xl">
              {initials}
            </span>
          )}
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5">
              <h2 className="truncate text-xl font-semibold tracking-tight text-white sm:text-2xl">{user.name}</h2>
              <span className="rounded-full bg-[#143D33] px-2.5 py-0.5 text-[11px] font-semibold text-[#8EF0C4]">{badge}</span>
            </div>
            {contact && <p className="mt-1 truncate text-sm text-white/70">{contact}</p>}
            {user.createdAt && <p className="mt-0.5 text-xs text-white/50">Member since {fmtDate(user.createdAt, { month: 'long', year: 'numeric' })}</p>}
          </div>
        </div>
        <button type="button" onClick={onEdit} className="inline-flex h-10 shrink-0 items-center justify-center rounded-full bg-white px-5 text-sm font-semibold text-ink transition-colors hover:bg-white/90">
          Edit profile
        </button>
      </div>
    </section>
  )
}

/* ---------------- recent orders ---------------- */
function RecentOrder({ o, userPhone }) {
  const first = o.items[0]
  const more = o.items.length - 1
  const qty = o.items.reduce((s, i) => s + i.qty, 0)
  const live = LIVE.includes(o.status)
  const phone = cleanPhone(o.shippingAddress?.phone || userPhone || '')
  const place = [o.shippingAddress?.area, o.shippingAddress?.city].filter(Boolean).join(', ')
  const to = live && isValidBDPhone(phone) ? `/track-order?id=${encodeURIComponent(o.orderId)}&phone=${phone}` : '/orders'
  return (
    <li className="rounded-[22px] border border-[#DCE0F0] bg-[#F8F9FD] p-4 sm:p-5">
      <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 border-b border-[#E3E6F3] pb-3">
        <div className="flex flex-wrap items-baseline gap-x-3 gap-y-0.5">
          <span className="text-[13px] font-semibold tracking-wide tabular-nums">#{o.orderId}</span>
          <span className="text-xs text-ink-3">Placed {fmtDate(o.createdAt, { day: 'numeric', month: 'short', year: 'numeric' })}</span>
        </div>
        <Badge variant={STATUS_BADGE[o.status]} dot>{STATUS_LABEL[o.status] || o.status}</Badge>
      </div>

      <div className="mt-4 flex flex-col gap-4 sm:flex-row sm:items-center">
        <div className="flex min-w-0 flex-1 items-center gap-3.5 sm:gap-4">
          <img src={imgUrl(first?.image, 128)} alt="" width="64" height="64" loading="lazy" className="size-14 shrink-0 rounded-2xl bg-subtle object-cover sm:size-16" />
          <div className="min-w-0">
            <div className="line-clamp-2 text-[15px] font-semibold leading-snug">
              {first?.name}
              {more > 0 && <span className="font-medium text-ink-2"> + {more} more {more === 1 ? 'item' : 'items'}</span>}
            </div>
            <div className="mt-1 text-xs text-ink-3">
              Qty: {qty} · {PAY[o.paymentMethod] || 'Cash on delivery'}{place && ` · ${place}`}
            </div>
          </div>
        </div>
        <div className="flex items-center justify-between gap-4 border-t border-[#E3E6F3] pt-3 sm:justify-end sm:border-0 sm:pt-0">
          <div className="sm:text-right">
            <div className="text-xs text-ink-3">Total</div>
            <div className="text-lg font-bold tabular-nums">{formatPrice(o.total)}</div>
          </div>
          <Link
            to={to}
            className={cn(
              'inline-flex h-10 shrink-0 items-center rounded-full px-5 text-sm font-semibold transition-colors',
              live ? 'bg-primary-ink text-white hover:bg-primary-dark' : 'border border-line-strong bg-surface text-ink hover:bg-subtle'
            )}
          >
            {live ? 'Track order' : 'View details'}
          </Link>
        </div>
      </div>
    </li>
  )
}

/* ---------------- saved addresses ---------------- */
const EMPTY_ADDR = { label: 'Home', name: '', phone: '', address: '', city: '', area: '' }
const addrIcon = (label) => (label === 'Office' ? Building2 : label === 'Home' ? Home : MapPin)

function Addresses() {
  const { user, setUser, showToast } = useStore()
  const list = user.addresses || []
  const [editing, setEditing] = useState(null) // null | 'new' | address id
  const [form, setForm] = useState(EMPTY_ADDR)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')

  const open = (a) => {
    setError('')
    setForm(
      a
        ? { label: a.label || 'Home', name: a.name || '', phone: a.phone || '', address: a.address || '', city: a.city || '', area: a.area || '' }
        : { ...EMPTY_ADDR, name: user.name || '', phone: user.phone || '' }
    )
    setEditing(a ? a.id : 'new')
  }

  const submit = async (e) => {
    e.preventDefault()
    setError('')
    if (!form.name.trim() || !form.address.trim()) return setError('Name and address are required.')
    if (!isValidBDPhone(cleanPhone(form.phone))) return setError('Enter a valid 11-digit mobile number.')
    setSaving(true)
    try {
      const body = { ...form, phone: cleanPhone(form.phone) }
      const { data } = editing === 'new' ? await api.post('/auth/addresses', body) : await api.put(`/auth/addresses/${editing}`, body)
      setUser(data)
      showToast(editing === 'new' ? 'Address added' : 'Address updated')
      setEditing(null)
    } catch (err) {
      setError(errMsg(err))
    } finally {
      setSaving(false)
    }
  }

  const act = async (fn, msg) => {
    try {
      const { data } = await fn()
      setUser(data)
      showToast(msg)
    } catch (err) {
      showToast(errMsg(err))
    }
  }

  const remove = (a) => {
    if (window.confirm('Delete this address?')) act(() => api.delete(`/auth/addresses/${a.id}`), 'Address deleted')
  }

  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value })

  return (
    <Section
      id="addresses"
      title="Saved delivery addresses"
      text="Speed up checkout with your preferred drop-off points."
      action={
        list.length < 5 && editing === null ? (
          <button onClick={() => open()} className="inline-flex h-10 items-center gap-1.5 rounded-full border border-line-strong bg-surface px-4 text-sm font-semibold transition-colors hover:bg-subtle">
            <Plus className="size-4" /> Add address
          </button>
        ) : null
      }
    >
      {editing !== null && (
        <form onSubmit={submit} className="mb-5 grid gap-4 rounded-[22px] border border-[#DCE0F0] bg-[#F8F9FD] p-4 sm:grid-cols-2 sm:p-5">
          <div className="sm:col-span-2">
            <div className="mb-1.5 text-sm font-medium">Label</div>
            <div className="flex flex-wrap gap-2" role="radiogroup" aria-label="Address label">
              {['Home', 'Office', 'Other'].map((l) => (
                <button
                  key={l}
                  type="button"
                  role="radio"
                  aria-checked={form.label === l}
                  onClick={() => setForm({ ...form, label: l })}
                  className={cn('h-10 rounded-full border px-4 text-sm font-medium transition-colors', form.label === l ? 'border-ink bg-ink text-white' : 'border-line-strong bg-surface text-ink-2 hover:text-ink')}
                >
                  {l}
                </button>
              ))}
            </div>
          </div>
          <Field label="Full name" htmlFor="a-name">
            <Input id="a-name" autoComplete="name" value={form.name} onChange={set('name')} />
          </Field>
          <Field label="Mobile number" htmlFor="a-phone">
            <PhoneInput id="a-phone" value={form.phone} onChange={(v) => setForm({ ...form, phone: v })} />
          </Field>
          <Field label="Address" htmlFor="a-address" className="sm:col-span-2">
            <Input id="a-address" autoComplete="street-address" placeholder="House, road, block" value={form.address} onChange={set('address')} />
          </Field>
          <Field label="Area" htmlFor="a-area">
            <Input id="a-area" value={form.area} onChange={set('area')} />
          </Field>
          <Field label="City" htmlFor="a-city">
            <Input id="a-city" value={form.city} onChange={set('city')} />
          </Field>
          <div className="flex flex-wrap items-center gap-3 sm:col-span-2">
            <Button type="submit" loading={saving}>Save address</Button>
            <Button type="button" variant="ghost" onClick={() => setEditing(null)}>Cancel</Button>
            <FormError>{error}</FormError>
          </div>
        </form>
      )}

      {list.length === 0 && editing === null ? (
        <div className="rounded-[22px] border border-dashed border-line-strong p-6 text-center text-sm text-ink-2">
          No saved addresses yet.{' '}
          <button onClick={() => open()} className="font-semibold text-ink underline underline-offset-4">Add your first address</button>
        </div>
      ) : (
        <ul className="grid gap-4 sm:grid-cols-2">
          {list.map((a) => {
            const Icon = addrIcon(a.label)
            return (
              <li key={a.id} className={cn('flex flex-col rounded-[22px] border p-4 sm:p-5', a.isDefault ? 'border-primary-ink bg-primary-soft/40' : 'border-[#DCE0F0] bg-surface')}>
                <div className="flex items-center gap-2">
                  <Icon className="size-4 shrink-0 text-ink-2" strokeWidth={1.75} />
                  <span className="truncate font-semibold">{a.label || 'Address'}</span>
                  {a.isDefault && <span className="ml-auto shrink-0 rounded-full bg-success-soft px-2.5 py-0.5 text-[11px] font-semibold text-success">Default</span>}
                </div>
                <p className="mt-3 text-sm font-medium">{a.name}</p>
                <p className="mt-1 text-sm leading-relaxed text-ink-2">{[a.address, a.area, a.city].filter(Boolean).join(', ')}</p>
                <p className="mt-2 text-xs tabular-nums text-ink-3">{a.phone}</p>
                <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-2 border-t border-[#E3E6F3] pt-3 text-[13px] font-medium">
                  <button onClick={() => open(a)} className="inline-flex items-center gap-1.5 text-ink-2 hover:text-ink"><Pencil className="size-3.5" /> Edit</button>
                  {!a.isDefault && (
                    <button onClick={() => act(() => api.put(`/auth/addresses/${a.id}/default`), 'Default address updated')} className="text-ink-2 hover:text-ink">Set as default</button>
                  )}
                  <button onClick={() => remove(a)} className="ml-auto inline-flex items-center gap-1.5 text-ink-3 hover:text-danger"><Trash2 className="size-3.5" /> Delete</button>
                </div>
              </li>
            )
          })}
        </ul>
      )}
    </Section>
  )
}

/* ---------------- profile + password (logic unchanged) ---------------- */
function Profile() {
  const { user, setUser, showToast } = useStore()
  const [form, setForm] = useState({ name: user.name || '', phone: user.phone || '' })
  const [saving, setSaving] = useState(false)
  const [photoBusy, setPhotoBusy] = useState(false)
  const [error, setError] = useState('')
  const fileRef = useRef(null)
  const guest = user.email?.endsWith('@guest.shopbd')

  const uploadPhoto = async (file) => {
    if (!file) return
    setPhotoBusy(true)
    setError('')
    try {
      const fd = new FormData()
      fd.append('images', file)
      const { data } = await api.post('/products/upload', fd)
      const url = data.images?.[0]
      if (!url) throw new Error('Upload failed')
      const { data: me } = await api.put('/auth/me', { avatar: url })
      setUser(me)
      showToast('Profile photo updated')
    } catch (err) {
      setError(errMsg(err, 'Photo upload failed'))
    } finally {
      setPhotoBusy(false)
      if (fileRef.current) fileRef.current.value = ''
    }
  }

  const removePhoto = async () => {
    setPhotoBusy(true)
    try {
      const { data } = await api.put('/auth/me', { avatar: '' })
      setUser(data)
      showToast('Profile photo removed')
    } catch (err) {
      showToast(errMsg(err))
    } finally {
      setPhotoBusy(false)
    }
  }

  const save = async (e) => {
    e.preventDefault()
    setSaving(true)
    setError('')
    try {
      const { data } = await api.put('/auth/me', form)
      setUser(data)
      showToast('Profile saved')
    } catch (err) {
      setError(errMsg(err))
    } finally {
      setSaving(false)
    }
  }

  return (
    <Section id="profile" title="Profile" text="Update the details we use for your orders.">
      <div className="mb-5 flex items-center gap-4">
        {user.avatar ? (
          <img src={imgUrl(user.avatar, 160)} alt="" className="size-16 rounded-full object-cover ring-2 ring-line" />
        ) : (
          <span className="grid size-16 place-items-center rounded-full bg-primary-soft text-xl font-semibold text-primary-ink ring-2 ring-line">
            {(user.name || 'U')[0]?.toUpperCase()}
          </span>
        )}
        <div className="min-w-0">
          <div className="text-sm font-medium">Profile photo</div>
          <p className="mt-0.5 text-xs text-ink-3">Optional — shown on your account. Leave empty to use your email photo.</p>
          <div className="mt-2 flex flex-wrap gap-2">
            <input
              ref={fileRef}
              type="file"
              accept="image/*"
              className="hidden"
              onChange={(e) => uploadPhoto(e.target.files?.[0])}
            />
            <Button type="button" variant="outline" size="sm" loading={photoBusy} onClick={() => fileRef.current?.click()}>
              {user.avatar ? 'Change photo' : 'Upload photo'}
            </Button>
            {user.avatar && !user.avatar.includes('gravatar') && (
              <Button type="button" variant="ghost" size="sm" disabled={photoBusy} onClick={removePhoto}>
                Remove
              </Button>
            )}
          </div>
        </div>
      </div>
      <form onSubmit={save} className="grid gap-4 sm:grid-cols-2">
        <Field label="Full name" htmlFor="pname">
          <Input id="pname" autoComplete="name" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
        </Field>
        <Field label="Mobile number" htmlFor="phone">
          <PhoneInput value={form.phone} onChange={(v) => setForm({ ...form, phone: v })} />
        </Field>
        <Field label="Email" htmlFor="pemail" hint={guest ? 'Created from your phone number at checkout' : undefined} className="sm:col-span-2">
          <Input id="pemail" value={guest ? '—' : user.email} disabled />
        </Field>
        <div className="flex flex-wrap items-center gap-3 sm:col-span-2">
          <Button type="submit" loading={saving}>Save changes</Button>
          <FormError>{error}</FormError>
        </div>
      </form>
    </Section>
  )
}

function Password() {
  const { user, setUser, showToast } = useStore()
  const [current, setCurrent] = useState('')
  const [next, setNext] = useState('')
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const first = !!user.needsPassword

  const save = async (e) => {
    e.preventDefault()
    setError('')
    if (next.length < 6) return setError('Password must be at least 6 characters.')
    setSaving(true)
    try {
      const { data } = await api.put('/auth/password', { password: next, currentPassword: first ? undefined : current })
      if (data.user) setUser(data.user)
      setCurrent('')
      setNext('')
      showToast(first ? 'Password set. You can now log in with your phone number.' : 'Password updated')
    } catch (err) {
      setError(errMsg(err))
    } finally {
      setSaving(false)
    }
  }

  return (
    <Section
      id="password"
      title={first ? 'Set a password' : 'Change password'}
      text={first ? 'Your account was created at checkout. Set a password to log in with your mobile number next time.' : 'Use a strong password you do not use elsewhere.'}
    >
      <form onSubmit={save} className="grid gap-4 sm:grid-cols-2">
        {!first && (
          <Field label="Current password" htmlFor="cur">
            <PasswordInput id="cur" autoComplete="current-password" value={current} onChange={(e) => setCurrent(e.target.value)} required />
          </Field>
        )}
        <Field label="New password" htmlFor="new" hint="At least 6 characters">
          <PasswordInput id="new" autoComplete="new-password" value={next} onChange={(e) => setNext(e.target.value)} required />
        </Field>
        <div className="flex flex-wrap items-center gap-3 sm:col-span-2">
          <Button type="submit" loading={saving}>{first ? 'Set password' : 'Update password'}</Button>
          <FormError>{error}</FormError>
        </div>
      </form>
    </Section>
  )
}

/* ---------------- page ---------------- */
export default function Account() {
  const { user, authReady, logout, wishlist } = useStore()
  const navigate = useNavigate()
  const [orders, setOrders] = useState(null)
  const [tab, setTab] = useState('overview')
  useTitle('My account')

  useEffect(() => {
    if (user) api.get('/orders/my').then((r) => setOrders(r.data)).catch(() => setOrders([]))
  }, [user])

  if (!authReady)
    return <div className="container-x max-w-6xl space-y-4 py-10"><Skeleton className="h-10 w-60" /><Skeleton className="h-40 rounded-[28px]" /></div>

  if (!user)
    return (
      <div className="container-x">
        <EmptyState
          icon={User}
          title="Log in to your account"
          text="See your orders, saved items and account details."
          action={
            <div className="flex flex-wrap justify-center gap-2">
              <Link to="/login" state={{ from: '/account' }} className="inline-flex h-11 items-center rounded-xl bg-ink px-5 text-sm font-medium text-white">Log in</Link>
              <Link to="/register" className="inline-flex h-11 items-center rounded-xl border border-line-strong px-5 text-sm font-medium">Create account</Link>
            </div>
          }
          className="py-24"
        />
      </div>
    )

  const handleLogout = () => { logout(); navigate('/') }
  const hasAddresses = Array.isArray(user.addresses)
  const list = orders || []
  const spent = list.filter((o) => o.status !== 'cancelled').reduce((s, o) => s + o.total, 0)
  const delivered = list.filter((o) => o.status === 'delivered').length
  const transit = list.filter((o) => o.status === 'shipped').length

  const stats = [
    { tab: 'orders', label: 'Total orders', value: orders ? list.length : '–', sub: orders ? `${delivered} delivered` : ' ', cls: 'text-ink' },
    { tab: 'orders', label: 'In transit', value: orders ? transit : '–', sub: transit ? 'On the way' : 'Nothing on the way', cls: 'text-primary-ink' },
    { tab: 'wishlist', label: 'Saved wishlist', value: wishlist.length, sub: wishlist.length ? 'Items you love' : 'Nothing saved yet', cls: 'text-ink' },
    { label: 'Total spent', value: orders ? formatPrice(spent) : '–', sub: 'Excluding cancelled', cls: 'text-success' },
  ]

  return (
    <div className="container-x max-w-6xl pb-10">
      <div className="flex flex-wrap items-end justify-between gap-4 pb-6 pt-6 sm:pt-8">
        <div>
          <h1 className="text-2xl font-semibold sm:text-[32px]">My account</h1>
          <p className="mt-1.5 text-sm text-ink-2 sm:text-[15px]">Manage your profile, track active orders, and update delivery addresses.</p>
        </div>
        <div className="flex gap-2">
          {user.role === 'admin' && (
            <Button variant="outline" onClick={() => navigate('/admin')}><LayoutDashboard /> Admin</Button>
          )}
          <Link to="/products" className="inline-flex h-10 items-center rounded-full border border-[#D9DDF0] bg-surface px-5 text-sm font-semibold transition-colors hover:bg-subtle">
            Continue shopping
          </Link>
        </div>
      </div>

      <div className="lg:grid lg:grid-cols-[248px_minmax(0,1fr)] lg:gap-8">
        <AccountNav
          counts={{ orders: orders ? list.length : null, addresses: hasAddresses ? user.addresses.length : null, wishlist: wishlist.length }}
          tab={tab}
          onSelect={setTab}
          onLogout={handleLogout}
        />

        <div className="min-w-0 space-y-5 sm:space-y-6">
          {tab === 'overview' && (
            <>
              {user.needsPassword && (
                <button type="button" onClick={() => setTab('security')} className="flex w-full items-center gap-3 rounded-2xl border border-warning/25 bg-warning-soft p-4 text-left text-sm text-warning">
                  <KeyRound className="size-5 shrink-0" />
                  <span className="flex-1">Set a password so you can log in again later.</span>
                  <ChevronRight className="size-4" />
                </button>
              )}

              <ProfileCard user={user} onEdit={() => setTab('security')} />

              <div className="grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4">
                {stats.map((t) => {
                  const body = (
                    <>
                      <div className="text-xs font-semibold text-ink-2">{t.label}</div>
                      <div className={cn('mt-2.5 text-2xl font-bold leading-none tabular-nums sm:text-[28px]', t.cls)}>{t.value}</div>
                      <div className="mt-2 text-xs text-ink-3">{t.sub}</div>
                    </>
                  )
                  const cls = 'rounded-[20px] border border-[#D9DDF0] bg-surface p-4 text-left sm:p-5'
                  return t.tab ? (
                    <button key={t.label} type="button" onClick={() => setTab(t.tab)} className={cn(cls, 'transition-colors hover:border-line-strong')}>{body}</button>
                  ) : (
                    <div key={t.label} className={cls}>{body}</div>
                  )
                })}
              </div>

              <Section
                id="orders"
                title="Recent orders"
                text="Track live deliveries or review your latest purchases."
                action={
                  orders?.length > 3 ? (
                    <button type="button" onClick={() => setTab('orders')} className="text-sm font-semibold text-primary-ink underline-offset-4 hover:underline">View all</button>
                  ) : orders?.length ? (
                    <span className="text-xs font-semibold text-primary-ink">Showing {orders.length} recent {orders.length === 1 ? 'order' : 'orders'}</span>
                  ) : null
                }
              >
                {orders === null ? (
                  <div className="space-y-3"><Skeleton className="h-32 rounded-[22px]" /><Skeleton className="h-32 rounded-[22px]" /></div>
                ) : orders.length ? (
                  <ul className="space-y-3 sm:space-y-4">
                    {orders.slice(0, 3).map((o) => <RecentOrder key={o._id} o={o} userPhone={user.phone} />)}
                  </ul>
                ) : (
                  <div className="rounded-[22px] border border-dashed border-line-strong p-6 text-center text-sm text-ink-2">
                    No orders yet. <Link to="/products" className="font-semibold text-ink underline underline-offset-4">Start shopping</Link>
                  </div>
                )}
              </Section>
            </>
          )}

          {tab === 'orders' && (
            <Section id="orders" title="My orders" text="Track live deliveries or review your purchases.">
              {orders === null ? (
                <div className="space-y-3"><Skeleton className="h-24 rounded-2xl" /><Skeleton className="h-24 rounded-2xl" /></div>
              ) : orders.length ? (
                <ul className="space-y-3">
                  {orders.map((o) => <OrderRow key={o._id} o={o} />)}
                </ul>
              ) : (
                <div className="rounded-[22px] border border-dashed border-line-strong p-6 text-center text-sm text-ink-2">
                  No orders yet. <Link to="/products" className="font-semibold text-ink underline underline-offset-4">Start shopping</Link>
                </div>
              )}
            </Section>
          )}

          {tab === 'addresses' && hasAddresses && <Addresses />}

          {tab === 'wishlist' && (
            <Section id="wishlist" title="Saved wishlist" text="Items you have saved for later.">
              {wishlist.length ? (
                <div className={gridCls}>{wishlist.map((p) => <ProductCard key={p._id} product={p} />)}</div>
              ) : (
                <div className="rounded-[22px] border border-dashed border-line-strong p-6 text-center text-sm text-ink-2">
                  Nothing saved yet. <Link to="/products" className="font-semibold text-ink underline underline-offset-4">Browse products</Link>
                </div>
              )}
            </Section>
          )}

          {tab === 'security' && (
            <>
              <Profile />
              <Password />
            </>
          )}
        </div>
      </div>
    </div>
  )
}
