import { CheckCircle2 } from 'lucide-react'
import { useStore } from '../context/StoreContext'

export default function Toasts() {
  const { toasts } = useStore()
  return (
    <div className="fixed bottom-24 right-4 sm:bottom-6 z-[100] space-y-2 w-[calc(100%-2rem)] max-w-sm">
      {toasts.map((t) => (
        <div
          key={t.id}
          className="bg-gray-900 text-white rounded-xl shadow-2xl px-4 py-3 flex items-center gap-3 animate-[slideIn_.25s_ease-out]"
        >
          <CheckCircle2 className="h-5 w-5 text-white shrink-0" />
          <span className="text-sm font-medium">{t.message}</span>
        </div>
      ))}
      <style>{`@keyframes slideIn { from { transform: translateY(16px); opacity: 0 } to { transform: none; opacity: 1 } }`}</style>
    </div>
  )
}
