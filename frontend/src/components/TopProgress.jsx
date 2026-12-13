import { useEffect, useRef, useState } from 'react'
import { onLoading } from '../api'

// Thin bar at the top of the page while pages and data load.
// Shows only if loading takes more than 150ms, so fast loads don't flicker.
export default function TopProgress() {
  const [width, setWidth] = useState(0)
  const [visible, setVisible] = useState(false)
  const t = useRef({})

  useEffect(() => {
    const timers = t.current
    return onLoading((n) => {
      clearTimeout(timers.show)
      clearInterval(timers.grow)
      clearTimeout(timers.hide)
      if (n > 0) {
        timers.show = setTimeout(() => {
          setVisible(true)
          setWidth((w) => Math.max(w, 0.15))
          // creep towards 90% while waiting
          timers.grow = setInterval(() => setWidth((w) => w + (0.9 - w) * 0.08), 200)
        }, 150)
      } else {
        setWidth((w) => (w > 0 ? 1 : 0))
        timers.hide = setTimeout(() => {
          setVisible(false)
          timers.hide = setTimeout(() => setWidth(0), 300)
        }, 250)
      }
    })
  }, [])

  return (
    <div
      className="top-progress"
      role="progressbar"
      aria-hidden={!visible}
      style={{ transform: `scaleX(${width})`, opacity: visible ? 1 : 0 }}
    />
  )
}
