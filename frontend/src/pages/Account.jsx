import { useEffect, useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { User, Package, Heart, LogOut, KeyRound, LayoutDashboard, ChevronRight, Wallet } from 'lucide-react'
import api, { errMsg } from '../api'
import { useStore } from '../context/StoreContext'
import { Button } from '../components/ui/button'
import { Field, Input } from '../components/ui/input'
import { EmptyState, Skeleton, formatPrice } from '../components/ui/display'
import { FormError, PageHeader, PhoneInput, useTitle } from '../components/store/shared'
import { PasswordInput } from './Login'
import { OrderRow } from './Orders'

function Section({ id, title, text, children }) {
  return (
    <section id={id} className="scroll-mt-32 rounded-2xl border border-line bg-surface p-5 sm:p-6">
      <h2 className="text-base font-semibold">{title}</h2>
      {text && <p className="mt-1 text-sm text-ink-2">{text}</p>}
      <div className="mt-5">{children}</div>
    </section>
  )
}

function Profile() {
  const { user, setUser, showToast } = useStore()
  const [form, setForm] = useState({ name: user.name || '', phone: user.phone || '' })
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const guest = user.email?.endsWith('@guest.shopbd')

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
    <Section id="profile" title="Profile">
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
        <div className="flex items-center gap-3 sm:col-span-2">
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
      text={first ? 'Your account was created at checkout. Set a password to log in with your mobile number next time.' : undefined}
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
        <div className="flex items-center gap-3 sm:col-span-2">
          <Button type="submit" loading={saving}>{first ? 'Set password' : 'Update password'}</Button>
          <FormError>{error}</FormError>
        </div>
      </form>
    </Section>
  )
}

export default function Account() {
  const { user, authReady, logout, wishlist } = useStore()
  const navigate = useNavigate()
  const { hash } = useLocation()
  const [orders, setOrders] = useState(null)
  useTitle('My account')

  useEffect(() => {
    if (user) api.get('/orders/my').then((r) => setOrders(r.data)).catch(() => setOrders([]))
  }, [user])
  useEffect(() => {
    if (hash && user) setTimeout(() => document.querySelector(hash)?.scrollIntoView({ behavior: 'smooth' }), 100)
  }, [hash, user])

  if (!authReady)
    return <div className="container-x max-w-4xl space-y-4 py-10"><Skeleton className="h-10 w-60" /><Skeleton className="h-40 rounded-2xl" /></div>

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

  const spent = (orders || []).filter((o) => o.status !== 'cancelled').reduce((s, o) => s + o.total, 0)
  const tiles = [
    { to: '/orders', icon: Package, label: 'Orders', value: orders ? orders.length : '–' },
    { to: '/wishlist', icon: Heart, label: 'Wishlist', value: wishlist.length },
    { icon: Wallet, label: 'Total spent', value: orders ? formatPrice(spent) : '–' },
  ]

  return (
    <div className="container-x max-w-4xl pb-8">
      <PageHeader
        title={`Hi, ${(user.name || 'there').split(' ')[0]}`}
        subtitle="Manage your orders and account details."
        action={
          <div className="flex gap-2">
            {user.role === 'admin' && (
              <Button variant="outline" onClick={() => navigate('/admin')}><LayoutDashboard /> Admin</Button>
            )}
            <Button variant="ghost" onClick={() => { logout(); navigate('/') }}><LogOut /> Log out</Button>
          </div>
        }
      />

      {user.needsPassword && (
        <a href="#password" className="mb-6 flex items-center gap-3 rounded-2xl border border-warning/25 bg-warning-soft p-4 text-sm text-warning">
          <KeyRound className="size-5 shrink-0" />
          <span className="flex-1">Set a password so you can log in again later.</span>
          <ChevronRight className="size-4" />
        </a>
      )}

      <div className="grid grid-cols-3 gap-3">
        {tiles.map((t) => {
          const body = (
            <>
              <t.icon className="size-5 text-ink-3" strokeWidth={1.75} />
              <div className="mt-3 text-lg font-semibold tabular-nums sm:text-xl">{t.value}</div>
              <div className="text-[13px] text-ink-3">{t.label}</div>
            </>
          )
          return t.to ? (
            <Link key={t.label} to={t.to} className="rounded-2xl border border-line bg-surface p-4 transition-colors hover:border-line-strong sm:p-5">{body}</Link>
          ) : (
            <div key={t.label} className="rounded-2xl border border-line bg-surface p-4 sm:p-5">{body}</div>
          )
        })}
      </div>

      <div className="mt-6 space-y-6">
        <section>
          <div className="mb-3 flex items-center justify-between">
            <h2 className="text-base font-semibold">Recent orders</h2>
            {orders?.length > 3 && <Link to="/orders" className="text-sm text-ink-2 hover:text-ink">View all</Link>}
          </div>
          {orders === null ? (
            <Skeleton className="h-20 rounded-2xl" />
          ) : orders.length ? (
            <ul className="space-y-3">{orders.slice(0, 3).map((o) => <OrderRow key={o._id} o={o} />)}</ul>
          ) : (
            <div className="rounded-2xl border border-dashed border-line-strong p-6 text-center text-sm text-ink-2">
              No orders yet. <Link to="/products" className="font-medium text-ink underline underline-offset-4">Start shopping</Link>
            </div>
          )}
        </section>
        <Profile />
        <Password />
      </div>
    </div>
  )
}
