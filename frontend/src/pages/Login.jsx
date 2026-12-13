import { useState } from 'react'
import { Link, useLocation, useNavigate, useSearchParams } from 'react-router-dom'
import { Eye, EyeOff } from 'lucide-react'
import api, { errMsg } from '../api'
import { useStore } from '../context/StoreContext'
import { Button } from '../components/ui/button'
import { Field, Input } from '../components/ui/input'
import { AuthShell, FormError, useTitle } from '../components/store/shared'

export function PasswordInput({ id = 'password', ...props }) {
  const [show, setShow] = useState(false)
  return (
    <div className="relative">
      <Input id={id} type={show ? 'text' : 'password'} className="pr-12" {...props} />
      <button type="button" onClick={() => setShow((s) => !s)} className="absolute right-1 top-1/2 grid size-9 -translate-y-1/2 place-items-center rounded-lg text-ink-3 hover:text-ink" aria-label={show ? 'Hide password' : 'Show password'}>
        {show ? <EyeOff className="size-[18px]" /> : <Eye className="size-[18px]" />}
      </button>
    </div>
  )
}

export default function Login() {
  const { login } = useStore()
  const navigate = useNavigate()
  const { state } = useLocation()
  const [params] = useSearchParams()
  // Only same-site paths, never an outside URL
  const nextParam = params.get('next')
  const next = nextParam && nextParam.startsWith('/') && !nextParam.startsWith('//') ? nextParam : null
  useTitle('Log in')
  const [form, setForm] = useState({ email: '', password: '' })
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  const submit = async (e) => {
    e.preventDefault()
    setError('')
    setLoading(true)
    try {
      const { data } = await api.post('/auth/login', { email: form.email.trim(), password: form.password })
      login(data.token, data.user)
      navigate(next || state?.from || (data.user.role === 'admin' ? '/admin' : '/account'), { replace: true })
    } catch (err) {
      setError(errMsg(err))
    } finally {
      setLoading(false)
    }
  }

  return (
    <AuthShell
      title="Log in"
      subtitle="Welcome back. Use your email or mobile number."
      footer={<>New here? <Link to="/register" state={state} className="font-medium text-ink underline underline-offset-4">Create an account</Link></>}
    >
      <form onSubmit={submit} className="space-y-4">
        <Field label="Email or mobile number" htmlFor="email">
          <Input id="email" autoComplete="username" required value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
        </Field>
        <Field label="Password" htmlFor="password">
          <PasswordInput autoComplete="current-password" required value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} />
        </Field>
        <div className="flex justify-end">
          <Link to="/forgot-password" className="text-sm text-ink-2 hover:text-ink">Forgot password?</Link>
        </div>
        <FormError>{error}</FormError>
        <Button type="submit" size="lg" className="w-full" loading={loading}>Log in</Button>
      </form>
    </AuthShell>
  )
}
