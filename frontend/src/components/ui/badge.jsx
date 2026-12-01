import * as React from 'react'
import { cva } from 'class-variance-authority'
import { cn } from '../../lib/utils'

const badgeVariants = cva(
  'inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold transition-colors',
  {
    variants: {
      variant: {
        default: 'border-transparent bg-primary/10 text-primary',
        secondary: 'border-transparent bg-gray-100 text-gray-700',
        success: 'border-transparent bg-gray-900 text-white',
        warning: 'border-transparent bg-gray-200 text-gray-800',
        destructive: 'border-transparent bg-gray-200 text-gray-600 line-through',
        outline: 'border-gray-300 text-gray-600',
      },
    },
    defaultVariants: { variant: 'default' },
  }
)

function Badge({ className, variant, ...props }) {
  return <div className={cn(badgeVariants({ variant }), className)} {...props} />
}

export { Badge, badgeVariants }
