import * as React from 'react'
import { cn } from '../../lib/utils'

export const fieldBase =
  'w-full rounded-xl border border-line bg-surface px-3.5 text-[15px] text-ink placeholder:text-ink-3 outline-none transition-[border-color,box-shadow] duration-150 hover:border-line-strong focus:border-ink/40 focus:ring-4 focus:ring-ink/5 disabled:opacity-60 disabled:bg-subtle aria-[invalid=true]:border-danger aria-[invalid=true]:focus:ring-danger/10'

const Input = React.forwardRef(({ className, type = 'text', ...props }, ref) => (
  <input ref={ref} type={type} className={cn(fieldBase, 'h-11', className)} {...props} />
))
Input.displayName = 'Input'

const Label = ({ className, ...props }) => (
  <label className={cn('block text-[13px] font-medium text-ink-2 mb-1.5', className)} {...props} />
)

// Label + control + hint/error in one
function Field({ label, hint, error, htmlFor, className, children, optional }) {
  return (
    <div className={className}>
      {label && (
        <Label htmlFor={htmlFor}>
          {label}
          {optional && <span className="text-ink-3 font-normal"> (optional)</span>}
        </Label>
      )}
      {children}
      {error ? (
        <p className="mt-1.5 text-[13px] text-danger">{error}</p>
      ) : hint ? (
        <p className="mt-1.5 text-[13px] text-ink-3">{hint}</p>
      ) : null}
    </div>
  )
}

const NativeSelect = React.forwardRef(({ className, children, ...props }, ref) => (
  <div className="relative">
    <select
      ref={ref}
      className={cn(fieldBase, 'h-11 appearance-none pr-10 cursor-pointer', className)}
      {...props}
    >
      {children}
    </select>
    <svg className="pointer-events-none absolute right-3.5 top-1/2 -translate-y-1/2 size-4 text-ink-3" viewBox="0 0 16 16" fill="none" aria-hidden="true">
      <path d="M4 6l4 4 4-4" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  </div>
))
NativeSelect.displayName = 'NativeSelect'

export { Input, Label, Field, NativeSelect }
