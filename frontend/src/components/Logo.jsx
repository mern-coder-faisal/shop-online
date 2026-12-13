import { Link } from 'react-router-dom'
import { imgUrl } from '../api'
import { useStore } from '../context/StoreContext'
import { cn } from '../lib/utils'

export default function Logo({ className, imgClassName = 'h-8 sm:h-9', to = '/' }) {
  const { site } = useStore()
  const src = site.logoUrl ? imgUrl(site.logoUrl, 320) : '/logo.webp'
  return (
    <Link to={to} className={cn('inline-flex shrink-0 items-center', className)} aria-label={`${site.siteName} home`}>
      <img src={src} alt={site.siteName} width="124" height="36" className={cn('w-auto object-contain', imgClassName)} fetchPriority="high" />
    </Link>
  )
}
