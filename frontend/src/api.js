import axios from 'axios'

// Production: set VITE_API_URL=https://your-backend.onrender.com
// Local dev: empty → uses vite proxy (/api → localhost:5000)
const API_ORIGIN = import.meta.env.VITE_API_URL || ''

const api = axios.create({ baseURL: API_ORIGIN ? `${API_ORIGIN}/api` : '/api' })

api.interceptors.request.use((config) => {
  const token = localStorage.getItem('token')
  if (token) config.headers.Authorization = `Bearer ${token}`
  return config
})

export default api

export const imgUrl = (img) => {
  if (!img) return 'https://picsum.photos/seed/none/500/500'
  if (img.startsWith('http') || img.startsWith('data:')) return img
  return API_ORIGIN ? `${API_ORIGIN}${img}` : img // /uploads/... — proxied locally, direct in prod
}
