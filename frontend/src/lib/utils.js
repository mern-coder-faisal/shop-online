import { clsx } from 'clsx'
import { twMerge } from 'tailwind-merge'

export function cn(...inputs) {
  return twMerge(clsx(inputs))
}

// Banner video URL → embeddable player URL for Vimeo / YouTube page links.
// Returns null for direct video files (.mp4/.webm/...) which use <video>.
export function videoEmbedUrl(url) {
  const u = String(url || '')
  const vimeo = u.match(/vimeo\.com\/(?:video\/)?(\d+)/)
  if (vimeo) {
    return `https://player.vimeo.com/video/${vimeo[1]}?autoplay=1&muted=1&loop=1&controls=0&title=0&byline=0&portrait=0&background=1`
  }
  const yt = u.match(/(?:youtube\.com\/(?:watch\?[^#]*v=|embed\/|shorts\/)|youtu\.be\/)([\w-]{6,})/)
  if (yt) {
    return `https://www.youtube-nocookie.com/embed/${yt[1]}?autoplay=1&mute=1&loop=1&playlist=${yt[1]}&controls=0&playsinline=1&rel=0&modestbranding=1`
  }
  return null
}

export const isDirectVideo = (url) => /\.(mp4|webm|mov|m4v|ogv)(\?|#|$)/i.test(String(url || ''))
