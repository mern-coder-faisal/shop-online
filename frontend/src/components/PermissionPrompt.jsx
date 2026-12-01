import { useEffect, useState } from 'react'
import { Camera, Bell, MapPin, X } from 'lucide-react'

export default function PermissionPrompt() {
  const [show, setShow] = useState(false)

  useEffect(() => {
    if (!localStorage.getItem('permsAsked')) {
      const t = setTimeout(() => setShow(true), 2500)
      return () => clearTimeout(t)
    }
  }, [])

  const allow = async () => {
    localStorage.setItem('permsAsked', '1')
    try {
      // Request camera once — used for document/photo capture
      if (navigator.mediaDevices?.getUserMedia) {
        const stream = await navigator.mediaDevices.getUserMedia({ video: true })
        stream.getTracks().forEach((t) => t.stop())
      }
    } catch (_) {}
    setShow(false)
  }
  const skip = () => { localStorage.setItem('permsAsked', '1'); setShow(false) }

  if (!show) return null
  return (
    <div className="fixed inset-0 z-[96] flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" />
      <div className="relative bg-white rounded-3xl shadow-2xl max-w-sm w-full p-6 text-center animate-[slideUp_.3s_ease-out]">
        <button onClick={skip} className="absolute top-4 right-4 p-1.5 rounded-full hover:bg-gray-100"><X className="h-4 w-4" /></button>
        <div className="w-16 h-16 mx-auto rounded-2xl bg-gray-900 text-white flex items-center justify-center mb-4">
          <Camera className="h-8 w-8" />
        </div>
        <h3 className="font-extrabold text-gray-900 text-lg">Enable Permissions</h3>
        <p className="text-sm text-gray-500 mt-2 leading-relaxed">
          Camera access allow korle apni <b>NID/document photo</b> directly camera diye compare korte parben, ar order er jonno location ease hobe.
        </p>
        <div className="flex gap-2 mt-4 justify-center text-xs text-gray-500">
          <span className="flex items-center gap-1 bg-gray-100 px-2.5 py-1.5 rounded-full"><Camera className="h-3.5 w-3.5" /> Camera</span>
          <span className="flex items-center gap-1 bg-gray-100 px-2.5 py-1.5 rounded-full"><Bell className="h-3.5 w-3.5" /> Notifications</span>
          <span className="flex items-center gap-1 bg-gray-100 px-2.5 py-1.5 rounded-full"><MapPin className="h-3.5 w-3.5" /> Location</span>
        </div>
        <div className="flex gap-2 mt-5">
          <button onClick={skip} className="flex-1 border border-gray-300 rounded-xl py-3 text-sm font-semibold text-gray-600 hover:bg-gray-50">Later</button>
          <button onClick={allow} className="flex-1 bg-gray-900 hover:bg-black text-white rounded-xl py-3 text-sm font-bold">Allow All</button>
        </div>
      </div>
      <style>{`@keyframes slideUp { from { transform: translateY(40px); opacity: 0 } to { transform: none; opacity: 1 } }`}</style>
    </div>
  )
}
