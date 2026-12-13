import * as React from 'react'
import { cn } from '../../lib/utils'
import { fieldBase } from './input'

const Textarea = React.forwardRef(({ className, rows = 4, ...props }, ref) => (
  <textarea ref={ref} rows={rows} className={cn(fieldBase, 'py-2.5 leading-relaxed resize-y min-h-[88px]', className)} {...props} />
))
Textarea.displayName = 'Textarea'

export { Textarea }
