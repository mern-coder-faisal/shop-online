import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import api from '../api'
import { useStore } from '../context/StoreContext'
import { useLang } from '../i18n'

export default function Register() {
  const [form, setForm] = useState({ name: '', email: '', phone: '', password: '', confirm: '' })
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)
  const { login } = useStore()
  const { t } = useLang()
  const navigate = useNavigate()

  const submit = async (e) => {
    e.preventDefault()
    setError('')
    if (form.password !== form.confirm) return setError(t('account.passwordMismatch'))
    if (form.password.length < 6) return setError(t('toast.passwordTooShort'))
    setLoading(true)
    try {
      const { data } = await api.post('/auth/register', {
        name: form.name, email: form.email, phone: form.phone, password: form.password,
      })
      login(data.token, data.user)
      navigate('/')
    } catch (err) {
      setError(err.response?.data?.message || t('auth.registerFailed'))
    } finally {
      setLoading(false)
    }
  }

  const inp = 'w-full border border-gray-300 rounded-lg px-4 py-3 text-sm outline-none focus:border-primary'

  return (
    <div className="max-w-md mx-auto px-4 py-16">
      <div className="bg-white rounded-xl border border-gray-100 p-8 shadow-sm">
        <h1 className="text-2xl font-extrabold text-center text-gray-900">{t('auth.createAccount')}</h1>
        <p className="text-center text-sm text-gray-500 mt-1">{t('auth.registerSubtitle')}</p>
        {error && <div className="mt-4 text-sm text-gray-700 bg-gray-100 p-3 rounded">{error}</div>}
        <form onSubmit={submit} className="mt-6 space-y-4">
          <input required placeholder={t('auth.fullName')} value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} className={inp} />
          <input required type="email" placeholder="Email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} className={inp} />
          <input placeholder={t('auth.phoneOptional')} value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} className={inp} />
          <input required type="password" placeholder={t('auth.passwordMin')} value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} className={inp} />
          <input required type="password" placeholder={t('auth.confirmPassword')} value={form.confirm} onChange={(e) => setForm({ ...form, confirm: e.target.value })} className={inp} />
          <button disabled={loading} className="w-full bg-primary hover:bg-primary-dark disabled:bg-gray-400 text-white font-bold py-3 rounded-lg">
            {loading ? '...' : t('auth.registerBtn')}
          </button>
        </form>
        <p className="text-center text-sm text-gray-500 mt-4">
          {t('auth.hasAccountLogin')} <Link to="/login" className="text-primary font-semibold">{t('auth.loginGo')}</Link>
        </p>
      </div>
    </div>
  )
}
