import { useEffect } from 'react'
import { useLocation } from 'react-router-dom'

let pixelLoaded = false

// Loaded only when the admin has set a Pixel ID, and after the page is idle,
// so it never slows the first paint.
export function initPixel(pixelId) {
  if (!pixelId || pixelLoaded) return
  pixelLoaded = true
  const fbq = (window.fbq = window.fbq || function () {
    (fbq.queue = fbq.queue || []).push(arguments)
  })
  const load = () => {
    if (document.getElementById('fb-pixel')) return
    const s = document.createElement('script')
    s.id = 'fb-pixel'
    s.async = true
    s.src = 'https://connect.facebook.net/en_US/fbevents.js'
    document.head.appendChild(s)
  }
  ;(window.requestIdleCallback || ((cb) => setTimeout(cb, 2000)))(load)
  fbq('init', pixelId)
  // PageView is fired by the <MetaPixel/> component on mount and every route change
}

export function trackEvent(event, params = {}) {
  if (window.fbq) window.fbq('track', event, params)
}

export default function MetaPixel() {
  const { pathname } = useLocation()
  useEffect(() => {
    trackEvent('PageView')
  }, [pathname])
  return null
}
