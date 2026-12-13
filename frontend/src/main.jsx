import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import '@fontsource-variable/geist'
import './index.css'
import App from './App.jsx'

// If the image CDN can't deliver a resized copy, fall back to the original file.
window.addEventListener(
  'error',
  (e) => {
    const img = e.target
    if (img?.tagName !== 'IMG' || !img.src.startsWith('https://wsrv.nl/')) return
    const original = new URL(img.src).searchParams.get('url')
    if (original) img.src = original
  },
  true
)

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
