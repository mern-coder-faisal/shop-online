import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { KeyRound, Mail, Phone, ArrowLeft, CheckCircle2 } from 'lucide-react'
import api from '../api'
import { useStore } from '../context/StoreContext'
import { cleanPhone } from '../lib/phone'
import { useLang } from '../i18n'

export default function ForgotPassword() {
  const [step, setStep] = useState(1) // 1 = request code, 2 = reset
  const [id, setId] = useState('') // email or phone
  const [code, setCode] = useState('')
  const [password, setPassword] = useState('')
  const [password2, setPassword2] = useState('')
  const [error, setError] = useState('')
  const [devCode, setDevCode] = useState('')
  const [loading, setLoading] = useState(false)
  const { login } = useStore()
  const { t } = useLang()
  const navigate = useNavigate()

  const inp = 'w-full border border-gray-300 rounded-xl px-4 py-3 text-sm outline-none focus:border-gray-900 focus:ring-2 focus:ring-gray-900/10 transition-all'

  const requestCode = async (e) => {
    e.preventDefault()
    setError('')
    setLoading(true)
    try {
      const value = id.includes('@') ? id.trim() : cleanPhone(id)
      const { data } = await api.post('/auth/forgot', { email: value })
      setDevCode(data.resetCode || '')
      setStep(2)
    } catch (err) {
      setError(err.response?.data?.message || t('fp.noAccount'))
    } finally {
      setLoading(false)
    }
  }

  const reset = async (e) => {
    e.preventDefault()
    setError('')
    if (password.length < 6) return setError(t('fp.passwordTooShort'))
    if (password !== password2) return setError(t('fp.mismatch'))
    setLoading(true)
    try {
      const value = id.includes('@') ? id.trim() : cleanPhone(id)
      const { data } = await api.post('/auth/reset', { email: value, code, password })
      login(data.token, data.user)
      navigate('/')
    } catch (err) {
      setError(err.response?.data?.message || t('fp.resetFailed'))
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="max-w-md mx-auto px-4 py-16">
      <div className="bg-white rounded-3xl border border-gray-100 p-8 shadow-sm">
        <div className="w-14 h-14 rounded-2xl bg-gray-900 text-white flex items-center justify-center mx-auto mb-4">
          <KeyRound className="h-7 w-7" />
        </div>
        <h1 className="text-2xl font-extrabold text-center text-gray-900">{t('fp.title')}</h1>
        <p className="text-center text-sm text-gray-500 mt-1">
          {step === 1 ? t('fp.subtitle1') : t('fp.subtitle2')}
        </p>
        {error && <div className="mt-4 text-sm text-gray-800 bg-gray-100 p-3 rounded-xl">{error}</div>}

        {step === 1 ? (
          <form onSubmit={requestCode} className="mt-6 space-y-4">
            <div className="relative">
              <input
                required value={id} onChange={(e) => setId(e.target.value)}
                placeholder={t('fp.placeholder')}
                className={inp}
              />
              <span className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-300">
                {id.includes('@') ? <Mail className="h-4 w-4" /> : <Phone className="h-4 w-4" />}
              </span>
            </div>
            <button disabled={loading} className="w-full bg-primary hover:bg-primary-dark disabled:bg-gray-400 text-white font-bold py-3.5 rounded-xl transition-colors">
              {loading ? '...' : t('fp.sendCode')}
            </button>
          </form>
        ) : (
          <form onSubmit={reset} className="mt-6 space-y-4">
            {devCode && (
              <div className="bg-gray-50 border border-gray-200 rounded-xl p-3.5 text-center">
                <div className="text-[11px] font-bold text-gray-400 uppercase tracking-wide mb-1">{t('fp.yourCode')}</div>
                <div className="text-2xl font-extrabold tracking-[0.3em] text-gray-900">{devCode}</div>
                <div className="text-[10px] text-gray-400 mt-1">{t('fp.codeValid')}</div>
              </div>
            )}
            <input required value={code} onChange={(e) => setCode(e.target.value.replace(/\D/g, '').slice(0, 6))} inputMode="numeric" placeholder={t('fp.codePlaceholder')} className={`${inp} text-center text-lg font-bold tracking-[0.4em]`} />
            <input required type="password" minLength={6} value={password} onChange={(e) => setPassword(e.target.value)} placeholder={t('auth.newPassword')} className={inp} />
            <input required type="password" minLength={6} value={password2} onChange={(e) => setPassword2(e.target.value)} placeholder={t('auth.confirmPassword')} className={inp} />
            <button disabled={loading} className="w-full bg-primary hover:bg-primary-dark disabled:bg-gray-400 text-white font-bold py-3.5 rounded-xl transition-colors flex items-center justify-center gap-2">
              <CheckCircle2 className="h-4 w-4" /> {loading ? '...' : t('fp.resetLogin')}
            </button>
          </form>
        )}

        <div className="mt-5 flex items-center justify-between text-sm">
          <Link to="/login" className="text-gray-500 hover:text-gray-900 flex items-center gap-1 font-semibold">
            <ArrowLeft className="h-4 w-4" /> {t('fp.backToLogin')}
          </Link>
          {step === 2 && (
            <button onClick={() => { setStep(1); setError('') }} className="text-gray-500 hover:text-gray-900 font-semibold">
              {t('fp.noCode')}
            </button>
          )}
        </div>
      </div>
    </div>
  )
}
