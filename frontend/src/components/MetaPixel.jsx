import { useEffect } from 'react'
import { useLocation } from 'react-router-dom'
import api from '../api'

let pixelLoaded = false

export function initPixel(pixelId) {
  if (!pixelId || pixelLoaded) return
  pixelLoaded = true
  const fbq = window.fbq = window.fbq || function () {
    (fbq.queue = fbq.queue || []).push(arguments)
  }
  if (!document.getElementById('fb-pixel')) {
    const s = document.createElement('script')
    s.id = 'fb-pixel'
    s.async = true
    s.src = 'https://connect.facebook.net/en_US/fbevents.js'
    document.head.appendChild(s)
  }
  fbq('init', pixelId)
  fbq('track', 'PageView')
}

export function trackEvent(event, params = {}) {
  if (window.fbq) window.fbq('track', event, params)
}

export default function MetaPixel() {
  const { pathname } = useLocation()

  useEffect(() => {
    api.get('/settings/public')
      .then((r) => initPixel(r.data.metaPixelId))
      .catch(() => {})
  }, [])

  useEffect(() => {
    trackEvent('PageView')
  }, [pathname])

  return null
}
