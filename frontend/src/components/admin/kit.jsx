import { useEffect, useState } from 'react'
import * as CheckboxPrimitive from '@radix-ui/react-checkbox'
import { AlertCircle, Check, ChevronLeft, ChevronRight, Minus, Search, X } from 'lucide-react'
import { Button } from '../ui/button'
import { Badge } from '../ui/badge'
import { Skeleton } from '../ui/misc'
import { Dialog, DialogContent, DialogTitle, DialogDescription, DialogFooter } from '../ui/dialog'
import { cn } from '../../lib/utils'

export function PageHeader({ title, description, actions, back }) {
  return (
    <div className="mb-5 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
      <div className="min-w-0">
        {back}
        <h1 className="text-xl font-semibold tracking-tight">{title}</h1>
        {description && <p className="mt-0.5 text-sm text-ink-3">{description}</p>}
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
    </div>
  )
}

export function ConfirmDialog({ open, onOpenChange, title, description, confirmLabel = 'Delete', onConfirm, danger = true }) {
  const [busy, setBusy] = useState(false)
  const run = async () => {
    setBusy(true)
    try {
      await onConfirm()
      onOpenChange(false)
    } finally {
      setBusy(false)
    }
  }
  return (
    <Dialog open={open} onOpenChange={(o) => !busy && onOpenChange(o)}>
      <DialogContent className="sm:max-w-md">
        <DialogTitle>{title}</DialogTitle>
        {description && <DialogDescription>{description}</DialogDescription>}
        <DialogFooter>
          <Button variant="ghost" onClick={() => onOpenChange(false)} disabled={busy}>Cancel</Button>
          <Button variant={danger ? 'danger' : 'dark'} onClick={run} loading={busy}>{confirmLabel}</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

// Hook: const confirm = useConfirm(); confirm.ask({...}); <confirm.Dialog />
export function useConfirm() {
  const [state, setState] = useState(null)
  return {
    ask: (opts) => setState(opts),
    element: (
      <ConfirmDialog
        open={!!state}
        onOpenChange={(o) => !o && setState(null)}
        title={state?.title}
        description={state?.description}
        confirmLabel={state?.confirmLabel}
        danger={state?.danger !== false}
        onConfirm={async () => { await state?.onConfirm?.() }}
      />
    ),
  }
}

export const ORDER_STATUS = {
  pending: { label: 'Pending', variant: 'warning' },
  confirmed: { label: 'Confirmed', variant: 'info' },
  processing: { label: 'Processing', variant: 'info' },
  shipped: { label: 'Shipped', variant: 'primary' },
  delivered: { label: 'Delivered', variant: 'success' },
  cancelled: { label: 'Cancelled', variant: 'neutral' },
}
export const STATUS_ORDER = ['pending', 'confirmed', 'processing', 'shipped', 'delivered', 'cancelled']

export function StatusBadge({ status }) {
  const s = ORDER_STATUS[status] || { label: status, variant: 'neutral' }
  return <Badge variant={s.variant} dot>{s.label}</Badge>
}

export function ErrorState({ message = 'Could not load data.', onRetry }) {
  return (
    <div className="flex flex-col items-center px-6 py-14 text-center">
      <div className="mb-3 grid size-10 place-items-center rounded-xl bg-danger-soft text-danger"><AlertCircle className="size-5" /></div>
      <p className="text-sm font-medium">{message}</p>
      {onRetry && <Button variant="outline" size="sm" className="mt-4" onClick={onRetry}>Try again</Button>}
    </div>
  )
}

export function TableSkeleton({ rows = 6, cols = 5 }) {
  return (
    <div className="divide-y divide-line">
      {Array.from({ length: rows }).map((_, r) => (
        <div key={r} className="flex items-center gap-4 px-4 py-3.5">
          {Array.from({ length: cols }).map((_, c) => (
            <Skeleton key={c} className={cn('h-4', c === 0 ? 'w-1/4' : 'flex-1')} />
          ))}
        </div>
      ))}
    </div>
  )
}

export function SearchInput({ value, onChange, placeholder = 'Search', className }) {
  const [v, setV] = useState(value || '')
  useEffect(() => setV(value || ''), [value])
  useEffect(() => {
    const t = setTimeout(() => v !== (value || '') && onChange(v), 300)
    return () => clearTimeout(t)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [v])
  return (
    <div className={cn('relative', className)}>
      <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-ink-3" />
      <input
        value={v}
        onChange={(e) => setV(e.target.value)}
        placeholder={placeholder}
        type="search"
        className="h-9 w-full rounded-lg border border-line bg-surface pl-9 pr-8 text-sm outline-none placeholder:text-ink-3 hover:border-line-strong focus:border-ink/40 focus:ring-4 focus:ring-ink/5 [&::-webkit-search-cancel-button]:hidden"
      />
      {v && (
        <button type="button" onClick={() => { setV(''); onChange('') }} className="absolute right-1.5 top-1/2 grid size-6 -translate-y-1/2 place-items-center rounded-md text-ink-3 hover:bg-subtle" aria-label="Clear">
          <X className="size-3.5" />
        </button>
      )}
    </div>
  )
}

export function Pagination({ page, pages, total, onPage, label = 'items' }) {
  if (!total) return null
  return (
    <div className="flex items-center justify-between gap-3 border-t border-line px-4 py-3 text-[13px] text-ink-3">
      <span className="tabular-nums">{total.toLocaleString('en-IN')} {label}</span>
      {pages > 1 && (
        <div className="flex items-center gap-1">
          <span className="mr-2 tabular-nums">Page {page} of {pages}</span>
          <Button variant="outline" size="icon-sm" onClick={() => onPage(page - 1)} disabled={page <= 1} aria-label="Previous page"><ChevronLeft /></Button>
          <Button variant="outline" size="icon-sm" onClick={() => onPage(page + 1)} disabled={page >= pages} aria-label="Next page"><ChevronRight /></Button>
        </div>
      )}
    </div>
  )
}

export function Checkbox({ checked, onCheckedChange, className, ...props }) {
  return (
    <CheckboxPrimitive.Root
      checked={checked}
      onCheckedChange={onCheckedChange}
      className={cn(
        'grid size-4 shrink-0 place-items-center rounded-[5px] border border-line-strong bg-surface transition-colors data-[state=checked]:border-ink data-[state=checked]:bg-ink data-[state=indeterminate]:border-ink data-[state=indeterminate]:bg-ink',
        className
      )}
      {...props}
    >
      <CheckboxPrimitive.Indicator className="text-white">
        {checked === 'indeterminate' ? <Minus className="size-3" strokeWidth={3} /> : <Check className="size-3" strokeWidth={3} />}
      </CheckboxPrimitive.Indicator>
    </CheckboxPrimitive.Root>
  )
}

// Pill filter row ("All 12 | Pending 3 | ...")
export function FilterPills({ value, onChange, options }) {
  return (
    <div className="no-scrollbar -mx-1 flex gap-1 overflow-x-auto px-1">
      {options.map((o) => (
        <button
          key={o.value}
          onClick={() => onChange(o.value)}
          className={cn(
            'inline-flex h-8 shrink-0 items-center gap-1.5 rounded-lg px-3 text-[13px] font-medium transition-colors',
            value === o.value ? 'bg-ink text-white' : 'text-ink-2 hover:bg-subtle hover:text-ink'
          )}
        >
          {o.label}
          {o.count !== undefined && (
            <span className={cn('tabular-nums text-xs', value === o.value ? 'text-white/60' : 'text-ink-3')}>{o.count}</span>
          )}
        </button>
      ))}
    </div>
  )
}

export const fmtDate = (d, withTime = false) =>
  d
    ? new Date(d).toLocaleString('en-GB', {
        day: 'numeric', month: 'short', year: 'numeric',
        ...(withTime ? { hour: '2-digit', minute: '2-digit' } : {}),
      })
    : '—'

export const timeAgo = (d) => {
  if (!d) return ''
  const s = Math.floor((Date.now() - new Date(d)) / 1000)
  if (s < 60) return 'just now'
  if (s < 3600) return `${Math.floor(s / 60)}m ago`
  if (s < 86400) return `${Math.floor(s / 3600)}h ago`
  if (s < 86400 * 7) return `${Math.floor(s / 86400)}d ago`
  return fmtDate(d)
}

// Downscale + convert to WebP in the browser before upload (keeps GIF/SVG as is)
export async function compressImage(file, max = 1600, quality = 0.82) {
  if (!/^image\/(jpeg|png|webp)$/.test(file.type)) return file
  try {
    const bmp = await createImageBitmap(file)
    const scale = Math.min(1, max / Math.max(bmp.width, bmp.height))
    const w = Math.round(bmp.width * scale)
    const h = Math.round(bmp.height * scale)
    const canvas = document.createElement('canvas')
    canvas.width = w
    canvas.height = h
    canvas.getContext('2d').drawImage(bmp, 0, 0, w, h)
    const blob = await new Promise((r) => canvas.toBlob(r, 'image/webp', quality))
    if (!blob || blob.size >= file.size) return file
    return new File([blob], file.name.replace(/\.\w+$/, '') + '.webp', { type: 'image/webp' })
  } catch {
    return file
  }
}

// Warn before leaving with unsaved changes (tab close / reload)
export function useUnsavedGuard(dirty) {
  useEffect(() => {
    if (!dirty) return
    const h = (e) => { e.preventDefault(); e.returnValue = '' }
    window.addEventListener('beforeunload', h)
    return () => window.removeEventListener('beforeunload', h)
  }, [dirty])
}

export function SectionCard({ title, description, children, className, actions }) {
  return (
    <section className={cn('rounded-2xl border border-line bg-surface', className)}>
      {(title || actions) && (
        <div className="flex items-start justify-between gap-4 border-b border-line px-5 py-4">
          <div>
            <h2 className="text-[15px] font-semibold tracking-tight">{title}</h2>
            {description && <p className="mt-0.5 text-[13px] text-ink-3">{description}</p>}
          </div>
          {actions}
        </div>
      )}
      <div className="p-5">{children}</div>
    </section>
  )
}
