import * as React from 'react'
import * as DialogPrimitive from '@radix-ui/react-dialog'
import { X } from 'lucide-react'
import { cn } from '../../lib/utils'

const Dialog = DialogPrimitive.Root
const DialogTrigger = DialogPrimitive.Trigger
const DialogClose = DialogPrimitive.Close

const Overlay = () => (
  <DialogPrimitive.Overlay className="fixed inset-0 z-[80] bg-ink/40 data-[state=open]:animate-fade-in" />
)

const DialogContent = React.forwardRef(({ className, children, hideClose, ...props }, ref) => (
  <DialogPrimitive.Portal>
    <Overlay />
    <DialogPrimitive.Content
      ref={ref}
      aria-describedby={undefined}
      className={cn(
        'fixed z-[81] bg-surface shadow-pop focus:outline-none data-[state=open]:animate-slide-up',
        'inset-x-0 bottom-0 max-h-[92dvh] overflow-y-auto rounded-t-2xl p-5 pb-[max(1.25rem,env(safe-area-inset-bottom))]',
        'sm:inset-auto sm:left-1/2 sm:top-1/2 sm:w-full sm:max-w-lg sm:-translate-x-1/2 sm:-translate-y-1/2 sm:rounded-2xl sm:p-6',
        className
      )}
      {...props}
    >
      {children}
      {!hideClose && (
        <DialogPrimitive.Close className="absolute right-3 top-3 grid size-9 place-items-center rounded-lg text-ink-3 hover:bg-subtle hover:text-ink" aria-label="Close">
          <X className="size-[18px]" />
        </DialogPrimitive.Close>
      )}
    </DialogPrimitive.Content>
  </DialogPrimitive.Portal>
))
DialogContent.displayName = 'DialogContent'

// Side drawer
const SheetContent = React.forwardRef(({ className, children, side = 'right', title, ...props }, ref) => (
  <DialogPrimitive.Portal>
    <Overlay />
    <DialogPrimitive.Content
      ref={ref}
      aria-describedby={undefined}
      className={cn(
        'fixed inset-y-0 z-[81] flex w-full max-w-[420px] flex-col bg-surface shadow-pop focus:outline-none',
        side === 'right' ? 'right-0 data-[state=open]:animate-slide-left' : 'left-0 data-[state=open]:animate-slide-right',
        className
      )}
      {...props}
    >
      {title !== undefined && (
        <div className="flex h-16 shrink-0 items-center justify-between border-b border-line px-5">
          <DialogPrimitive.Title className="text-base font-semibold">{title}</DialogPrimitive.Title>
          <DialogPrimitive.Close className="grid size-9 place-items-center rounded-lg text-ink-3 hover:bg-subtle hover:text-ink" aria-label="Close">
            <X className="size-[18px]" />
          </DialogPrimitive.Close>
        </div>
      )}
      {children}
    </DialogPrimitive.Content>
  </DialogPrimitive.Portal>
))
SheetContent.displayName = 'SheetContent'

const DialogHeader = ({ className, ...props }) => <div className={cn('mb-5 pr-8', className)} {...props} />
const DialogFooter = ({ className, ...props }) => (
  <div className={cn('mt-6 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end', className)} {...props} />
)
const DialogTitle = React.forwardRef(({ className, ...props }, ref) => (
  <DialogPrimitive.Title ref={ref} className={cn('text-lg font-semibold tracking-tight', className)} {...props} />
))
DialogTitle.displayName = 'DialogTitle'
const DialogDescription = React.forwardRef(({ className, ...props }, ref) => (
  <DialogPrimitive.Description ref={ref} className={cn('mt-1 text-sm text-ink-2', className)} {...props} />
))
DialogDescription.displayName = 'DialogDescription'

export {
  Dialog, DialogTrigger, DialogClose, DialogContent, DialogHeader, DialogFooter, DialogTitle, DialogDescription,
  Dialog as Sheet, SheetContent,
}
