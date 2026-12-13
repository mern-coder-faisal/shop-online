import * as React from 'react'
import { cn } from '../../lib/utils'

const Card = React.forwardRef(({ className, ...props }, ref) => (
  <div ref={ref} className={cn('rounded-2xl border border-line bg-surface', className)} {...props} />
))
Card.displayName = 'Card'

const CardHeader = ({ className, ...props }) => (
  <div className={cn('flex items-start justify-between gap-4 px-5 pt-5 pb-3', className)} {...props} />
)
const CardTitle = ({ className, ...props }) => (
  <h3 className={cn('text-[15px] font-semibold tracking-tight text-ink', className)} {...props} />
)
const CardDescription = ({ className, ...props }) => (
  <p className={cn('text-[13px] text-ink-3 mt-0.5', className)} {...props} />
)
const CardContent = ({ className, ...props }) => <div className={cn('px-5 pb-5', className)} {...props} />
const CardFooter = ({ className, ...props }) => (
  <div className={cn('flex items-center gap-2 border-t border-line px-5 py-3', className)} {...props} />
)

export { Card, CardHeader, CardTitle, CardDescription, CardContent, CardFooter }
