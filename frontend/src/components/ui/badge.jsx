import { cva } from 'class-variance-authority'
import { cn } from '../../lib/utils'

const badgeVariants = cva(
  'inline-flex items-center gap-1 rounded-md px-2 h-6 text-xs font-medium whitespace-nowrap tabular-nums [&_svg]:size-3',
  {
    variants: {
      variant: {
        neutral: 'bg-subtle text-ink-2',
        outline: 'border border-line text-ink-2',
        dark: 'bg-ink text-white',
        primary: 'bg-primary-soft text-primary-dark',
        success: 'bg-success-soft text-success',
        warning: 'bg-warning-soft text-warning',
        danger: 'bg-danger-soft text-danger',
        info: 'bg-info-soft text-info',
        // legacy
        default: 'bg-ink text-white',
        secondary: 'bg-subtle text-ink-2',
        destructive: 'bg-danger-soft text-danger',
      },
    },
    defaultVariants: { variant: 'neutral' },
  }
)

function Badge({ className, variant, dot, children, ...props }) {
  return (
    <span className={cn(badgeVariants({ variant }), className)} {...props}>
      {dot && <span className="size-1.5 rounded-full bg-current" />}
      {children}
    </span>
  )
}

export { Badge, badgeVariants }
