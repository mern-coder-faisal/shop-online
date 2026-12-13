import axios from 'axios'

// Production: VITE_API_URL=https://<backend>.vercel.app
// Local dev: empty → vite proxy (/api → localhost:5000)
export const API_ORIGIN = import.meta.env.VITE_API_URL || ''

const api = axios.create({ baseURL: API_ORIGIN ? `${API_ORIGIN}/api` : '/api', timeout: 20000 })

api.interceptors.request.use((config) => {
  const token = localStorage.getItem('token')
  if (token) config.headers.Authorization = `Bearer ${token}`
  return config
})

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
  // srcset entries pass fixedDpr=1: the browser already picks by pixel density
  const dpr = fixedDpr || (typeof window !== 'undefined' ? Math.min(2, Math.ceil(window.devicePixelRatio || 1)) : 1)
  return `https://wsrv.nl/?url=${encodeURIComponent(url)}&w=${width * dpr}&fit=cover&output=webp&q=78&we`
}

// Full-size original for zoom / admin previews
export const rawImg = (img) => absolute(img) || PLACEHOLDER

// Private document (customer NID etc.): needs the admin's token
export const privateFile = (url) => {
  const abs = absolute(url)
  const token = localStorage.getItem('token')
  return abs.includes('/api/media/') && token ? `${abs}?token=${encodeURIComponent(token)}` : abs
}
