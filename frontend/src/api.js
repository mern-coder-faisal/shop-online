import axios from 'axios'

// Production: VITE_API_URL=https://<backend>.vercel.app
// Local dev: empty → vite proxy (/api → localhost:5000)
export const API_ORIGIN = import.meta.env.VITE_API_URL || ''

const api = axios.create({ baseURL: API_ORIGIN ? `${API_ORIGIN}/api` : '/api', timeout: 20000 })

// Requests in flight, for the top loading bar
let pending = 0
const listeners = new Set()
export const onLoading = (fn) => (listeners.add(fn), () => listeners.delete(fn))
export const setLoading = (delta) => {
  pending = Math.max(0, pending + delta)
  listeners.forEach((fn) => fn(pending))
}
const done = (x) => (setLoading(-1), x)
const fail = (e) => (setLoading(-1), Promise.reject(e))

api.interceptors.request.use((config) => {
  if (config.method === 'get' && !config.silent) {
    setLoading(1)
    config._counted = true
  }
  const token = localStorage.getItem('token')
  if (token) config.headers.Authorization = `Bearer ${token}`
  return config
})

api.interceptors.response.use(
  (r) => (r.config._counted ? done(r) : r),
  (e) => (e.config?._counted ? fail(e) : Promise.reject(e))
)

// Friendly message from any API error
export const errMsg = (err, fallback = 'Something went wrong. Please try again.') =>
  err?.response?.data?.message || (err?.code === 'ECONNABORTED' ? 'The server took too long. Please try again.' : fallback)

export default api

const PLACEHOLDER =
  'data:image/svg+xml;utf8,' +
  encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 4 4"><rect width="4" height="4" fill="#F1F1EE"/></svg>')

const absolute = (img) => {
  if (!img) return ''
  if (/^(https?:|data:|blob:)/.test(img)) return img
  return API_ORIGIN ? `${API_ORIGIN}${img}` : img
}

/**
 * Image URL. With a width, public images are resized and converted to WebP by
 * an image CDN, so a 2000px photo is not downloaded for a 300px card.
 */
export const imgUrl = (img, width, fixedDpr) => {
  const url = absolute(img)
  if (!url) return PLACEHOLDER
  if (!width || !/^https:\/\//.test(url) || url.endsWith('.svg')) return url
  // Keep animated GIFs, Drive links and backend-hosted uploads untouched (already optimized)
  if (/\.gif(\?|#|$)/i.test(url) || url.includes('/api/media/') || url.includes('drive.google.com')) return url
  // srcset entries pass fixedDpr=1: the browser already picks by pixel density
  const dpr = fixedDpr || (typeof window !== 'undefined' ? Math.min(2, Math.ceil(window.devicePixelRatio || 1)) : 1)
  return `https://wsrv.nl/?url=${encodeURIComponent(url)}&w=${width * dpr}&fit=cover&output=webp&q=78&we`
}

// Full-size original for zoom / admin previews
export const rawImg = (img) => absolute(img) || PLACEHOLDER

/** Extract a Google Drive file id from any share/view/download link */
export const gdriveId = (u) => {
  const s = String(u || '')
  return s.match(/\/file\/d\/([\w-]{10,})/)?.[1] || s.match(/[?&]id=([\w-]{10,})/)?.[1] || null
}

/** Google Drive share link → direct-view URL that browsers/img tags can load */
export const directMediaUrl = (u) => {
  const id = gdriveId(u)
  return id ? `https://drive.google.com/uc?export=view&id=${id}` : u
}

// Private document (customer NID etc.): needs the admin's token
export const privateFile = (url) => {
  const abs = absolute(url)
  const token = localStorage.getItem('token')
  return abs.includes('/api/media/') && token ? `${abs}?token=${encodeURIComponent(token)}` : abs
}
