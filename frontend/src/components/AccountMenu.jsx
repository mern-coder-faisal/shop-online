import { useEffect, useRef, useState } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { Heart, User, LayoutDashboard, Package, LogOut } from 'lucide-react'
import { imgUrl } from '../api'
import { cn } from '../lib/utils'

// Small dependency-free menu (keeps the first page load light)
export default function AccountMenu({ user, logout, className, label }) {
  const [open, setOpen] = useState(false)
  const ref = useRef(null)
  const { pathname } = useLocation()

  useEffect(() => setOpen(false), [pathname])
  useEffect(() => {
    if (!open) return
    const onDown = (e) => !ref.current?.contains(e.target) && setOpen(false)
    const onKey = (e) => e.key === 'Escape' && setOpen(false)
    document.addEventListener('pointerdown', onDown)
    document.addEventListener('keydown', onKey)
    return () => {
      document.removeEventListener('pointerdown', onDown)
      document.removeEventListener('keydown', onKey)
    }
  }, [open])

  const item = 'flex h-9 items-center gap-2.5 rounded-lg px-2.5 text-sm text-ink-2 hover:bg-subtle hover:text-ink [&_svg]:size-4 [&_svg]:text-ink-3'

  return (
    <div ref={ref} className={cn('relative', className)}>
      <button
        onClick={() => setOpen((o) => !o)}
        aria-haspopup="menu"
        aria-expanded={open}
        aria-label="Account menu"
        className="flex items-center gap-2.5 rounded-xl px-1.5 py-1.5 hover:bg-subtle"
      >
        {user.avatar ? (
          <img src={imgUrl(user.avatar, 80)} alt="" className="size-10 rounded-full object-cover ring-1 ring-line" />
        ) : (
          <span className="grid size-10 place-items-center rounded-full bg-ink text-sm font-semibold text-white">
            {(user.name || '?').trim()[0]?.toUpperCase()}
          </span>
        )}
        {label && (
          <span className="hidden text-left leading-tight xl:block">
            <span className="block text-xs text-ink-3">Hello,</span>
            <span className="block max-w-[110px] truncate text-sm font-semibold">{label}</span>
          </span>
        )}
      </button>
      {open && (
        <div role="menu" className="absolute right-0 top-full z-[70] mt-2 w-60 rounded-xl border border-line bg-surface p-1 shadow-pop animate-fade-in">
          <div className="px-2.5 py-2">
            <div className="truncate text-sm font-medium">{user.name}</div>
            <div className="truncate text-xs text-ink-3">{user.email?.endsWith('@guest.shopbd') ? user.phone : user.email}</div>
          </div>
          <div className="-mx-1 my-1 h-px bg-line" />
          {user.role === 'admin' && <Link role="menuitem" to="/admin" className={item}><LayoutDashboard /> Admin dashboard</Link>}
          <Link role="menuitem" to="/account" className={item}><User /> My account</Link>
          <Link role="menuitem" to="/orders" className={item}><Package /> My orders</Link>
          <Link role="menuitem" to="/wishlist" className={item}><Heart /> Wishlist</Link>
          <div className="-mx-1 my-1 h-px bg-line" />
          <button role="menuitem" onClick={logout} className={cn(item, 'w-full')}><LogOut /> Log out</button>
        </div>
      )}
    </div>
  )
}
