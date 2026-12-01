import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import api from '../api'
import { useStore } from '../context/StoreContext'

export default function Login() {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)
  const { login } = useStore()
  const navigate = useNavigate()

  const submit = async (e) => {
    e.preventDefault()
    setError('')
    setLoading(true)
    try {
      const { data } = await api.post('/auth/login', { email, password })
      login(data.token, data.user)
      navigate(data.user.role === 'admin' ? '/admin' : '/')
    } catch (err) {
      setError(err.response?.data?.message || 'Login failed')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="max-w-md mx-auto px-4 py-16">
      <div className="bg-white rounded-xl border border-gray-100 p-8 shadow-sm">
        <h1 className="text-2xl font-extrabold text-center text-gray-900">Login</h1>
        <p className="text-center text-sm text-gray-500 mt-1">আপনার অ্যাকাউন্টে লগইন করুন</p>
        {error && <div className="mt-4 text-sm text-gray-700 bg-gray-100 p-3 rounded">{error}</div>}
        <form onSubmit={submit} className="mt-6 space-y-4">
          <input required type="text" placeholder="Email অথবা ফোন নম্বর (01XXXXXXXXX)" value={email} onChange={(e) => setEmail(e.target.value)}
            className="w-full border border-gray-300 rounded-lg px-4 py-3 text-sm outline-none focus:border-primary" />
          <input required type="password" placeholder="Password" value={password} onChange={(e) => setPassword(e.target.value)}
            className="w-full border border-gray-300 rounded-lg px-4 py-3 text-sm outline-none focus:border-primary" />
          <button disabled={loading} className="w-full bg-primary hover:bg-primary-dark disabled:bg-gray-400 text-white font-bold py-3 rounded-lg">
            {loading ? '...' : 'Login'}
          </button>
        </form>
        <div className="flex items-center justify-between mt-3 text-sm">
          <p className="text-gray-500">
            নতুন? <Link to="/register" className="text-primary font-semibold">Register করুন</Link>
          </p>
          <Link to="/forgot-password" className="text-gray-500 hover:text-gray-900 font-semibold">Forgot password?</Link>
        </div>
        <div className="mt-4 pt-4 border-t border-gray-100 text-xs text-gray-400 text-center space-y-1">
          <div>Demo: demo@demo.com / demo123</div>
          <div>Admin: admin@demo.com / admin123</div>
        </div>
      </div>
    </div>
  )
}
