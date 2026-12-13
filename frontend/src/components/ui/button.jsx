import * as React from 'react'
import { cva } from 'class-variance-authority'
import { Loader2 } from 'lucide-react'
import { cn } from '../../lib/utils'

const buttonVariants = cva(
  'inline-flex items-center justify-center gap-2 whitespace-nowrap font-medium transition-[background-color,color,border-color,transform] duration-150 select-none active:translate-y-px disabled:pointer-events-none disabled:opacity-50 [&_svg]:shrink-0',
  {
    variants: {
      variant: {
        primary: 'bg-primary text-white hover:bg-primary-dark',
        dark: 'bg-ink text-white hover:bg-ink/85',
        outline: 'border border-line-strong bg-surface text-ink hover:bg-subtle',
        soft: 'bg-subtle text-ink hover:bg-line',
        ghost: 'text-ink-2 hover:bg-subtle hover:text-ink',
        danger: 'bg-danger text-white hover:bg-danger/90',
        'danger-ghost': 'text-danger hover:bg-danger-soft',
        link: 'text-ink underline-offset-4 hover:underline px-0 h-auto',
        // legacy names
        default: 'bg-ink text-white hover:bg-ink/85',
        secondary: 'bg-subtle text-ink hover:bg-line',
        destructive: 'bg-danger text-white hover:bg-danger/90',
      },
      size: {
        sm: 'h-8 px-3 text-[13px] rounded-lg [&_svg]:size-3.5',
        md: 'h-10 px-4 text-sm rounded-xl [&_svg]:size-4',
        lg: 'h-12 px-6 text-[15px] rounded-xl [&_svg]:size-[18px]',
        icon: 'size-10 rounded-xl [&_svg]:size-[18px]',
        'icon-sm': 'size-8 rounded-lg [&_svg]:size-4',
        default: 'h-10 px-4 text-sm rounded-xl [&_svg]:size-4',
      },
    },
    defaultVariants: { variant: 'dark', size: 'md' },
  }
)

const Button = React.forwardRef(({ className, variant, size, loading, children, disabled, asChild, ...props }, ref) => (
  <button
    ref={ref}
    className={cn(buttonVariants({ variant, size }), className)}
    disabled={disabled || loading}
    {...props}
  >
    {loading && <Loader2 className="animate-spin" />}
    {children}
  </button>
))
Button.displayName = 'Button'

export { Button, buttonVariants }
