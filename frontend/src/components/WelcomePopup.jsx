import { useEffect, useState } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import { CheckCircle2, LayoutDashboard, PartyPopper } from 'lucide-react'

/**
 * Shows a persistent thank-you popup after order success.
 * Stays until the user visits /account (dashboard), then clears itself.
 */
export default function WelcomePopup() {
  const { pathname } = useLocation()
  const navigate = useNavigate()
  const [show, setShow] = useState(false)

  useEffect(() => {
    if (sessionStorage.getItem('guestWelcome') === '1') setShow(true)
  }, [pathname])

  useEffect(() => {
    if (pathname === '/account' && sessionStorage.getItem('guestWelcome') === '1') {
      sessionStorage.removeItem('guestWelcome')
      setShow(false)
    }
  }, [pathname])

  if (!show) return null

  return (
    <div className="fixed inset-0 z-[90] flex items-center justify-center bg-black/50 backdrop-blur-sm p-4">
      <div className="bg-white rounded-3xl shadow-2xl max-w-sm w-full p-8 text-center animate-[slideUp_.3s_ease-out]">
        <div className="w-16 h-16 mx-auto rounded-full bg-gray-100 flex items-center justify-center mb-4">
          <PartyPopper className="h-8 w-8 text-gray-900" />
        </div>
        <h2 className="text-xl font-extrabold text-gray-900">Thank You! 🎉</h2>
        <p className="text-sm text-gray-500 mt-2 leading-relaxed">
          আপনার অর্ডার সফলভাবে প্লেস হয়েছে! এখন আপনার account তৈরি হয়ে গেছে —
          <b className="text-gray-900"> Dashboard</b> এ গিয়ে order track করুন এবং নিজের password সেট করুন।
        </p>
        <button
          onClick={() => navigate('/account')}
          className="mt-6 w-full bg-gray-900 hover:bg-black text-white font-bold py-3.5 rounded-xl flex items-center justify-center gap-2 transition-colors"
        >
          <LayoutDashboard className="h-4 w-4" /> See Your Dashboard
        </button>
        <div className="mt-3 flex items-center justify-center gap-1.5 text-[11px] text-gray-400">
          <CheckCircle2 className="h-3.5 w-3.5" /> এই message dashboard এ যাওয়া পর্যন্ত থাকবে
        </div>
      </div>
    </div>
  )
}
