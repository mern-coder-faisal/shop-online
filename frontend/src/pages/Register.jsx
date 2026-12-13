import { useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import api, { errMsg } from '../api'
import { useStore } from '../context/StoreContext'
import { Button } from '../components/ui/button'
import { Field, Input } from '../components/ui/input'
import { AuthShell, FormError, PhoneInput, useTitle } from '../components/store/shared'
import { PasswordInput } from './Login'

export default function Register() {
  const { login } = useStore()
  const navigate = useNavigate()
  const { state } = useLocation()
  useTitle('Create account')
  const [form, setForm] = useState({ name: '', email: '', phone: '', password: '' })
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value })

  const submit = async (e) => {
    e.preventDefault()
    setError('')
    if (form.password.length < 6) return setError('Password must be at least 6 characters.')
    setLoading(true)
    try {
      const { data } = await api.post('/auth/register', { ...form, name: form.name.trim(), email: form.email.trim() })
      login(data.token, data.user)
      navigate(state?.from || '/account', { replace: true })
    } catch (err) {
      setError(errMsg(err))
    } finally {
      setLoading(false)
    }
  }

  return (
    <AuthShell
      title="Create an account"
      subtitle="Track orders, save addresses and keep a wishlist."
      footer={<>Already have an account? <Link to="/login" state={state} className="font-medium text-ink underline underline-offset-4">Log in</Link></>}
    >
      <form onSubmit={submit} className="space-y-4">
        <Field label="Full name" htmlFor="name">
          <Input id="name" autoComplete="name" required value={form.name} onChange={set('name')} />
        </Field>
        <Field label="Email" htmlFor="email">
          <Input id="email" type="email" autoComplete="email" required value={form.email} onChange={set('email')} />
        </Field>
        <Field label="Mobile number" optional htmlFor="phone">
          <PhoneInput value={form.phone} onChange={(v) => setForm({ ...form, phone: v })} />
        </Field>
        <Field label="Password" htmlFor="password" hint="At least 6 characters">
          <PasswordInput autoComplete="new-password" required minLength={6} value={form.password} onChange={set('password')} />
        </Field>
        <FormError>{error}</FormError>
        <Button type="submit" size="lg" className="w-full" loading={loading}>Create account</Button>
      </form>
    </AuthShell>
  )
}
