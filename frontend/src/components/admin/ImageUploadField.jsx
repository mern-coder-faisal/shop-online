import { useId, useRef, useState } from 'react'
import { ImagePlus, Loader2, Trash2, Link2 } from 'lucide-react'
import api, { imgUrl, errMsg } from '../../api'
import { useStore } from '../../context/StoreContext'
import { Label } from '../ui/input'
import { compressImage } from './kit'
import { cn } from '../../lib/utils'

export async function uploadImages(files, { maxPx = 1600 } = {}) {
  const fd = new FormData()
  for (const f of files) fd.append('images', await compressImage(f, maxPx))
  const { data } = await api.post('/admin/upload', fd, { timeout: 60000 })
  return data.images || []
}

/** Single image: upload (compressed), paste a URL, or remove. */
export default function ImageUploadField({ label, value, onChange, hint, aspect = 'aspect-square', className, maxPx = 1600, fit = 'cover' }) {
  const ref = useRef(null)
  const id = useId()
  const { showToast } = useStore()
  const [busy, setBusy] = useState(false)
  const [urlMode, setUrlMode] = useState(false)
  const [drag, setDrag] = useState(false)

  const handle = async (file) => {
    if (!file) return
    setBusy(true)
    try {
      const [url] = await uploadImages([file], { maxPx })
      if (url) onChange(url)
    } catch (e) {
      showToast(errMsg(e, 'Upload failed. Try a smaller image.'), 'error')
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className={className}>
      {label && <Label htmlFor={id}>{label}</Label>}
      <div
        onDragOver={(e) => { e.preventDefault(); setDrag(true) }}
        onDragLeave={() => setDrag(false)}
        onDrop={(e) => { e.preventDefault(); setDrag(false); handle(e.dataTransfer.files?.[0]) }}
        className={cn(
          'group relative overflow-hidden rounded-xl border border-dashed bg-subtle/60 transition-colors',
          drag ? 'border-ink bg-subtle' : 'border-line-strong',
          aspect
        )}
      >
        {value ? (
          <>
            <img src={imgUrl(value)} alt="" className={cn('size-full', fit === 'contain' ? 'object-contain p-3' : 'object-cover')} />
            <div className="absolute inset-x-0 bottom-0 flex justify-end gap-1 p-2 opacity-100 transition-opacity sm:opacity-0 sm:group-hover:opacity-100 sm:focus-within:opacity-100">
              <button type="button" onClick={() => ref.current?.click()} className="h-8 rounded-lg bg-surface px-2.5 text-xs font-medium shadow-pop hover:bg-subtle">Replace</button>
              <button type="button" onClick={() => onChange('')} className="grid size-8 place-items-center rounded-lg bg-surface text-danger shadow-pop hover:bg-danger-soft" aria-label="Remove image"><Trash2 className="size-4" /></button>
            </div>
          </>
        ) : (
          <button type="button" id={id} onClick={() => ref.current?.click()} className="flex size-full flex-col items-center justify-center gap-1.5 p-4 text-ink-3 hover:text-ink">
            <ImagePlus className="size-5" />
            <span className="text-xs font-medium">Upload or drop image</span>
          </button>
        )}
        {busy && (
          <div className="absolute inset-0 grid place-items-center bg-surface/70"><Loader2 className="size-5 animate-spin" /></div>
        )}
        <input ref={ref} type="file" accept="image/*" className="hidden" onChange={(e) => { handle(e.target.files?.[0]); e.target.value = '' }} />
      </div>
      <div className="mt-1.5 flex items-center justify-between gap-2">
        {hint ? <p className="text-xs text-ink-3">{hint}</p> : <span />}
        <button type="button" onClick={() => setUrlMode((v) => !v)} className="inline-flex shrink-0 items-center gap-1 text-xs text-ink-3 hover:text-ink">
          <Link2 className="size-3.5" /> {urlMode ? 'Hide URL' : 'Use URL'}
        </button>
      </div>
      {urlMode && (
        <input
          value={value || ''}
          onChange={(e) => onChange(e.target.value.trim())}
          placeholder="https://…"
          className="mt-1.5 h-9 w-full rounded-lg border border-line bg-surface px-3 text-sm outline-none focus:border-ink/40 focus:ring-4 focus:ring-ink/5"
        />
      )}
    </div>
  )
}
