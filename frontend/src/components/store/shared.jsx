import { useEffect } from 'react'
import { Link } from 'react-router-dom'
import { ChevronRight, Check, Circle, X } from 'lucide-react'
import { Input } from '../ui/input'
import { cleanPhone, getOperator, isValidBDPhone } from '../../lib/phone'
import { useStore } from '../../context/StoreContext'
import { cn } from '../../lib/utils'

/** Sets the tab title as "<title> — <site name>". */
export function useTitle(title) {
  const { site } = useStore()
  useEffect(() => {
    document.title = title ? `${title} — ${site.siteName}` : site.seo?.title || site.siteName
  }, [title, site.siteName, site.seo?.title])
}

export function Breadcrumbs({ items }) {
  return (
    <nav aria-label="Breadcrumb" className="no-scrollbar overflow-x-auto">
      <ol className="flex items-center gap-1.5 whitespace-nowrap text-[13px] text-ink-3">
        {items.map((it, i) => (
          <li key={i} className="flex items-center gap-1.5">
            {i > 0 && <ChevronRight className="size-3.5" />}
            {it.to ? (
              <Link to={it.to} className="hover:text-ink">{it.label}</Link>
            ) : (
              <span className="text-ink-2" aria-current="page">{it.label}</span>
            )}
          </li>
        ))}
      </ol>
    </nav>
  )
}

export function PageHeader({ title, subtitle, crumbs, action, className }) {
  return (
    <div className={cn('pb-6 pt-6 sm:pt-8', className)}>
      {crumbs && <Breadcrumbs items={crumbs} />}
      <div className={cn('flex flex-wrap items-end justify-between gap-4', crumbs && 'mt-3')}>
        <div>
          <h1 className="text-2xl font-semibold sm:text-[32px]">{title}</h1>
          {subtitle && <p className="mt-1.5 text-[15px] text-ink-2">{subtitle}</p>}
        </div>
        {action}
      </div>
    </div>
  )
}

/** Centered narrow card for login, register, password reset. */
export function AuthShell({ title, subtitle, children, footer }) {
  return (
    <div className="container-x flex min-h-[calc(100dvh-14rem)] items-start justify-center py-10 sm:items-center sm:py-16">
      <div className="w-full max-w-[420px] rounded-[22px] border border-[#E9EDF2] bg-surface p-6 shadow-card sm:p-10">
        <h1 className="text-2xl font-semibold">{title}</h1>
        {subtitle && <p className="mt-1.5 text-[15px] text-ink-2">{subtitle}</p>}
        <div className="mt-7">{children}</div>
        {footer && <div className="mt-6 text-center text-sm text-ink-2">{footer}</div>}
      </div>
    </div>
  )
}

export function FormError({ children }) {
  if (!children) return null
  return (
    <div role="alert" className="rounded-xl border border-danger/20 bg-danger-soft px-3.5 py-2.5 text-sm text-danger">
      {children}
    </div>
  )
}

/** Bangladesh mobile number input: digits only, shows the operator when valid. */
export function PhoneInput({ value, onChange, id = 'phone', ...props }) {
  const digits = cleanPhone(value)
  const valid = isValidBDPhone(digits)
  const op = valid ? getOperator(digits) : ''
  return (
    <div className="relative">
      <Input
        id={id}
        type="tel"
        inputMode="numeric"
        autoComplete="tel-national"
        placeholder="01XXXXXXXXX"
        value={value}
        onChange={(e) => onChange(cleanPhone(e.target.value))}
        aria-invalid={digits.length === 11 && !valid ? true : undefined}
        className="pr-28 tabular-nums"
        {...props}
      />
      {op && (
        <span className="pointer-events-none absolute right-3.5 top-1/2 inline-flex -translate-y-1/2 items-center gap-1 text-xs text-success">
          <Check className="size-3.5" /> {op}
        </span>
      )}
    </div>
  )
}

export const STATUS_STEPS = ['pending', 'confirmed', 'processing', 'shipped', 'delivered']
export const STATUS_LABEL = {
  pending: 'Order placed',
  confirmed: 'Confirmed',
  processing: 'Packing',
  shipped: 'On the way',
  delivered: 'Delivered',
  cancelled: 'Cancelled',
}
export const STATUS_BADGE = {
  pending: 'warning',
  confirmed: 'info',
  processing: 'info',
  shipped: 'info',
  delivered: 'success',
  cancelled: 'danger',
}

const fmtDate = (d) =>
  d ? new Date(d).toLocaleString('en-GB', { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' }) : ''

/** Vertical order progress with timestamps from statusHistory. */
export function OrderTimeline({ status, history = [], createdAt }) {
  const at = Object.fromEntries((history || []).map((h) => [h.status, h.at]))
  if (!at.pending && createdAt) at.pending = createdAt
  if (status === 'cancelled') {
    return (
      <div className="flex items-center gap-3 rounded-xl bg-danger-soft p-3 text-sm text-danger">
        <X className="size-4" /> This order was cancelled{at.cancelled ? ` on ${fmtDate(at.cancelled)}` : ''}.
      </div>
    )
  }
  const current = STATUS_STEPS.indexOf(status)
  return (
    <ol className="relative">
      {STATUS_STEPS.map((s, i) => {
        const done = i <= current
        return (
          <li key={s} className="relative flex gap-3 pb-5 last:pb-0">
            {i < STATUS_STEPS.length - 1 && (
              <span className={cn('absolute left-[11px] top-6 h-[calc(100%-1.25rem)] w-px', i < current ? 'bg-ink' : 'bg-line')} />
            )}
            <span className={cn('relative z-10 grid size-6 shrink-0 place-items-center rounded-full', done ? 'bg-ink text-white' : 'border border-line-strong bg-surface text-ink-3')}>
              {done ? <Check className="size-3.5" /> : <Circle className="size-2 fill-current" />}
            </span>
            <div className="-mt-0.5">
              <div className={cn('text-sm', done ? 'font-medium text-ink' : 'text-ink-3')}>{STATUS_LABEL[s]}</div>
              {at[s] && <div className="text-xs text-ink-3">{fmtDate(at[s])}</div>}
            </div>
          </li>
        )
      })}
    </ol>
  )
}
