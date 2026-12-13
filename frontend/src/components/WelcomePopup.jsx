import { useEffect, useState } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import { KeyRound } from 'lucide-react'
import { Dialog, DialogContent, DialogTitle, DialogDescription, DialogFooter } from './ui/dialog'
import { Button } from './ui/button'

/**
 * After a first guest order an account is created. Offer (once) to set a
 * password. The customer can dismiss it; it never blocks the site.
 */
export default function WelcomePopup() {
  const { pathname } = useLocation()
  const navigate = useNavigate()
  const [open, setOpen] = useState(false)

  useEffect(() => {
    if (sessionStorage.getItem('guestWelcome') === '1' && !pathname.startsWith('/order-success') && pathname !== '/account') {
      setOpen(true)
    }
  }, [pathname])

  const done = () => {
    sessionStorage.removeItem('guestWelcome')
    setOpen(false)
  }

  return (
    <Dialog open={open} onOpenChange={(o) => !o && done()}>
      <DialogContent className="sm:max-w-md">
        <div className="mb-4 grid size-11 place-items-center rounded-xl bg-subtle">
          <KeyRound className="size-5" />
        </div>
        <DialogTitle>Your account is ready</DialogTitle>
        <DialogDescription>
          We saved your order to an account for your phone number. Set a password to log in and track orders later.
        </DialogDescription>
        <DialogFooter>
          <Button variant="ghost" onClick={done}>Not now</Button>
          <Button onClick={() => { done(); navigate('/account#password') }}>Set a password</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
