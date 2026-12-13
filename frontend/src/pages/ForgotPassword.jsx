import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { MailCheck } from 'lucide-react'
import api, { errMsg } from '../api'
import { useStore } from '../context/StoreContext'
import { Button } from '../components/ui/button'
import { Field, Input } from '../components/ui/input'
import { AuthShell, FormError, useTitle } from '../components/store/shared'
import { PasswordInput } from './Login'

export default function ForgotPassword() {
  const { login, site } = useStore()
  const navigate = useNavigate()
  useTitle('Reset password')
  const [step, setStep] = useState('email')
  const [email, setEmail] = useState('')
  const [code, setCode] = useState('')
  const [password, setPassword] = useState('')
  const [message, setMessage] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  const request = async (e) => {
    e.preventDefault()
    setError('')
    setLoading(true)
    try {
      const { data } = await api.post('/auth/forgot', { email: email.trim() })
      setMessage(data.message)
      setStep('code')
    } catch (err) {
      setError(errMsg(err))
    } finally {
      setLoading(false)
    }
  }

  const reset = async (e) => {
    e.preventDefault()
    setError('')
    if (password.length < 6) return setError('Password must be at least 6 characters.')
    setLoading(true)
    try {
      const { data } = await api.post('/auth/reset', { email: email.trim(), code: code.trim(), password })
      login(data.token, data.user)
      navigate('/account', { replace: true })
    } catch (err) {
      setError(errMsg(err))
    } finally {
      setLoading(false)
    }
  }

  const contact = site.contact?.phone || site.contact?.email

  return (
    <AuthShell
      title={step === 'email' ? 'Reset your password' : 'Enter your code'}
      subtitle={step === 'email' ? "Enter your account's email and we'll send you a 6-digit code." : undefined}
      footer={<Link to="/login" className="font-medium text-ink underline underline-offset-4">Back to log in</Link>}
    >
      {step === 'email' ? (
        <form onSubmit={request} className="space-y-4">
          <Field label="Email" htmlFor="email">
            <Input id="email" type="email" autoComplete="email" required value={email} onChange={(e) => setEmail(e.target.value)} />
          </Field>
          <FormError>{error}</FormError>
          <Button type="submit" size="lg" className="w-full" loading={loading}>Send code</Button>
          <p className="text-[13px] text-ink-3">
            Signed up at checkout with only a phone number? {contact ? <>Contact us at <span className="text-ink-2">{contact}</span> and we'll help you in.</> : "Contact the shop and we'll help you in."}
          </p>
        </form>
      ) : (
        <form onSubmit={reset} className="space-y-4">
          <div className="flex gap-3 rounded-xl bg-subtle p-3.5 text-sm text-ink-2">
            <MailCheck className="mt-0.5 size-[18px] shrink-0" />
            <span>{message} The code expires in 15 minutes.</span>
          </div>
          <Field label="6-digit code" htmlFor="code">
            <Input id="code" inputMode="numeric" autoComplete="one-time-code" maxLength={6} required value={code} onChange={(e) => setCode(e.target.value.replace(/\D/g, ''))} className="tracking-[0.4em] tabular-nums" />
          </Field>
          <Field label="New password" htmlFor="password" hint="At least 6 characters">
            <PasswordInput autoComplete="new-password" required value={password} onChange={(e) => setPassword(e.target.value)} />
          </Field>
          <FormError>{error}</FormError>
          <Button type="submit" size="lg" className="w-full" loading={loading}>Set new password</Button>
          <button type="button" onClick={() => { setStep('email'); setError('') }} className="w-full text-sm text-ink-2 hover:text-ink">Use a different email</button>
        </form>
      )}
    </AuthShell>
  )
}
