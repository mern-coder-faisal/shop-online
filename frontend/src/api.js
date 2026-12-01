import axios from 'axios'

const api = axios.create({ baseURL: '/api' })

api.interceptors.request.use((config) => {
  const token = localStorage.getItem('token')
  if (token) config.headers.Authorization = `Bearer ${token}`
  return config
})

export default api

export const imgUrl = (img) => {
  if (!img) return 'https://picsum.photos/seed/none/500/500'
  if (img.startsWith('http')) return img
  return img // already /uploads/... proxied by vite
}
