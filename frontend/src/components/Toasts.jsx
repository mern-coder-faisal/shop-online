import { CheckCircle2, AlertCircle, Info } from 'lucide-react'
import { useStore } from '../context/StoreContext'

const ICON = { success: CheckCircle2, error: AlertCircle, neutral: Info }

export default function Toasts() {
  const { toasts } = useStore()
  return (
    <div
      className="pointer-events-none fixed inset-x-0 bottom-20 z-[100] flex flex-col items-center gap-2 px-4 sm:bottom-6 sm:left-auto sm:right-6 sm:items-end"
      role="status"
      aria-live="polite"
    >
      {toasts.map((t) => {
        const Icon = ICON[t.type] || CheckCircle2
        return (
          <div key={t.id} className="pointer-events-auto flex w-full max-w-sm items-center gap-3 rounded-xl bg-ink px-4 py-3 text-sm text-white shadow-pop animate-slide-up">
            <Icon className={t.type === 'error' ? 'size-[18px] shrink-0 text-[#FF8A80]' : 'size-[18px] shrink-0 text-white/70'} />
            <span>{t.message}</span>
          </div>
        )
      })}
    </div>
  )
}
