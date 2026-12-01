import { useRef, useState } from 'react'
import api, { imgUrl } from '../../api'
import { ImagePlus } from 'lucide-react'
import { Input } from '../ui/input'

// Reusable admin image field — local file upload ba URL paste, dutoi support kore
export default function ImageUploadField({ label, value, onChange, hint, previewClass = 'h-16 w-16 object-contain rounded-lg border border-gray-200 bg-white' }) {
  const ref = useRef(null)
  const [busy, setBusy] = useState(false)

  const pick = async (e) => {
    const file = e.target.files?.[0]
    if (!file) return
    setBusy(true)
    try {
      const fd = new FormData()
      fd.append('images', file)
      const { data } = await api.post('/admin/upload', fd, { headers: { 'Content-Type': 'multipart/form-data' } })
      if (data.images?.[0]) onChange(data.images[0])
    } catch {
      alert('Upload failed — try a smaller image (max 3MB)')
    } finally {
      setBusy(false)
      e.target.value = ''
    }
  }

  return (
    <div>
      {label && <label className="text-xs font-bold text-gray-500">{label}</label>}
      <div className="mt-1 flex items-center gap-3">
        <button
          type="button"
          onClick={() => ref.current?.click()}
          disabled={busy}
          className="h-16 w-28 rounded-lg border-2 border-dashed border-gray-300 flex flex-col items-center justify-center text-gray-400 hover:border-gray-900 hover:text-gray-700 transition-colors disabled:opacity-50 shrink-0"
        >
          <ImagePlus className="h-5 w-5" />
          <span className="text-[10px] mt-1">{busy ? 'Uploading...' : 'Upload'}</span>
        </button>
        <input ref={ref} type="file" accept="image/*" className="hidden" onChange={pick} />
        {value && <img src={imgUrl(value)} className={previewClass} alt="preview" />}
      </div>
      <Input
        className="mt-2"
        placeholder="ba image URL paste korun"
        value={value}
        onChange={(e) => onChange(e.target.value)}
      />
      {hint && <p className="text-[11px] text-gray-400 mt-1">{hint}</p>}
    </div>
  )
}
