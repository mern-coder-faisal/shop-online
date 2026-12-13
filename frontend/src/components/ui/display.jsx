import { Star } from 'lucide-react'
import { cn } from '../../lib/utils'

export const Skeleton = ({ className, ...props }) => (
  <div className={cn('skeleton rounded-lg', className)} aria-hidden="true" {...props} />
)

export function EmptyState({ icon: Icon, title, text, action, className }) {
  return (
    <div className={cn('flex flex-col items-center justify-center px-6 py-16 text-center', className)}>
      {Icon && (
        <div className="mb-4 grid size-12 place-items-center rounded-2xl bg-subtle text-ink-3">
          <Icon className="size-6" strokeWidth={1.75} />
        </div>
      )}
      <h3 className="text-base font-semibold">{title}</h3>
      {text && <p className="mt-1 max-w-sm text-sm text-ink-2">{text}</p>}
      {action && <div className="mt-5">{action}</div>}
    </div>
  )
}

export const formatPrice = (n) => '৳' + Math.round(Number(n) || 0).toLocaleString('en-IN')

export function Price({ value, compare, size = 'md', className }) {
  const sizes = { sm: 'text-sm', md: 'text-base', lg: 'text-2xl', xl: 'text-3xl' }
  const onSale = compare && compare > value
  return (
    <span className={cn('inline-flex items-baseline gap-2 tabular-nums', className)}>
      <span className={cn('font-semibold tracking-tight', sizes[size], onSale ? 'text-primary-ink' : 'text-ink')}>{formatPrice(value)}</span>
      {onSale && <span className="text-[0.8em] text-ink-3 line-through">{formatPrice(compare)}</span>}
    </span>
  )
}

export function Stars({ value = 0, count, className, size = 'sm' }) {
  const s = size === 'sm' ? 'size-3.5' : 'size-4'
  return (
    <span className={cn('inline-flex items-center gap-1.5', className)}>
      <span className="inline-flex" role="img" aria-label={`${value.toFixed ? value.toFixed(1) : value} out of 5`}>
        {[1, 2, 3, 4, 5].map((i) => (
          <Star key={i} className={cn(s, i <= Math.round(value) ? 'fill-ink text-ink' : 'fill-line text-line')} strokeWidth={0} />
        ))}
      </span>
      {count !== undefined && <span className="text-xs text-ink-3 tabular-nums">({count})</span>}
    </span>
  )
}

export function SectionHeader({ title, subtitle, action, className }) {
  return (
    <div className={cn('mb-6 flex items-end justify-between gap-4', className)}>
      <div>
        <h2 className="text-xl font-semibold sm:text-2xl">{title}</h2>
        {subtitle && <p className="mt-1 text-sm text-ink-2">{subtitle}</p>}
      </div>
      {action}
    </div>
  )
}
