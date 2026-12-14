import { useCallback, useEffect, useState } from 'react'
import { Plus, Image as ImageIcon, Pencil, Trash2, ArrowUp, ArrowDown, ExternalLink } from 'lucide-react'
import api, { imgUrl, errMsg } from '../../api'
import { useStore } from '../../context/StoreContext'
import { Card } from '../../components/ui/card'
import { Button } from '../../components/ui/button'
import { Input, Field } from '../../components/ui/input'
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '../../components/ui/dialog'
import { EmptyState, Skeleton, Switch } from '../../components/ui/misc'
import { Badge } from '../../components/ui/badge'
import { PageHeader, ErrorState, useConfirm } from '../../components/admin/kit'
import ImageUploadField from '../../components/admin/ImageUploadField'
import { videoEmbedUrl } from '../../lib/utils'

const EMPTY = { title: '', subtitle: '', image: '', imageMobile: '', video: '', link: '', order: 0, isActive: true }

export default function AdminBanners() {
  const { showToast } = useStore()
  const confirm = useConfirm()
  const [banners, setBanners] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(false)
  const [editing, setEditing] = useState(null)
  const [form, setForm] = useState(EMPTY)
  const [saving, setSaving] = useState(false)
  const [err, setErr] = useState('')

  const load = useCallback(() => {
    setLoading(true)
    setError(false)
    api.get('/admin/banners')
      .then((r) => setBanners([...r.data].sort((a, b) => (a.order || 0) - (b.order || 0))))
      .catch(() => setError(true))
      .finally(() => setLoading(false))
  }, [])
  useEffect(load, [load])

  const open = (b) => {
    setErr('')
    setForm(b ? { ...EMPTY, ...b } : { ...EMPTY, order: banners.length })
    setEditing(b ? b._id : 'new')
  }

  const save = async (e) => {
    e.preventDefault()
    if (!form.image && !form.video?.trim()) return setErr('Add a desktop image or a video URL')
    setSaving(true)
    try {
      const body = { title: form.title.trim() || 'Banner', subtitle: form.subtitle, image: form.image, imageMobile: form.imageMobile, video: form.video?.trim() || '', link: form.link.trim(), order: Number(form.order) || 0, isActive: form.isActive }
      if (editing === 'new') await api.post('/admin/banners', body)
      else await api.put(`/admin/banners/${editing}`, body)
      showToast('Banner saved')
      setEditing(null)
      load()
    } catch (e2) {
      setErr(errMsg(e2, 'Could not save'))
    } finally {
      setSaving(false)
    }
  }

  const update = async (b, body) => {
    try { await api.put(`/admin/banners/${b._id}`, body) } catch (e) { showToast(errMsg(e), 'error') }
  }

  const move = async (i, dir) => {
    const list = [...banners]
    const j = i + dir
    if (j < 0 || j >= list.length) return
    ;[list[i], list[j]] = [list[j], list[i]]
    const ordered = list.map((b, k) => ({ ...b, order: k }))
    setBanners(ordered)
    await Promise.all(ordered.filter((b, k) => b.order !== banners[k]?.order || b._id !== banners[k]?._id).map((b) => update(b, { order: b.order })))
  }

  return (
    <div>
      <PageHeader title="Banners" description="Large images in the home page slider. Desktop shows 3:1 (~1600×533), mobile shows 16:9 (~800×450) when a mobile image is set." actions={<Button onClick={() => open(null)}><Plus /> Add banner</Button>} />

      {error ? (
        <Card><ErrorState message="Could not load banners." onRetry={load} /></Card>
      ) : loading ? (
        <div className="grid gap-3 md:grid-cols-2">{Array.from({ length: 2 }).map((_, i) => <Skeleton key={i} className="aspect-[8/3] rounded-2xl" />)}</div>
      ) : !banners.length ? (
        <Card><EmptyState icon={ImageIcon} title="No banners yet" text="Add a banner to show at the top of the home page." action={<Button onClick={() => open(null)}><Plus /> Add banner</Button>} /></Card>
      ) : (
        <div className="grid gap-3 md:grid-cols-2">
          {banners.map((b, i) => (
            <Card key={b._id} className="overflow-hidden">
              <div className="relative aspect-[8/3] bg-subtle">
                {b.video ? (
                  videoEmbedUrl(b.video) ? (
                    <div className="absolute inset-0 overflow-hidden">
                      <iframe src={videoEmbedUrl(b.video)} title="" className="absolute inset-x-0 top-1/2 aspect-video w-full -translate-y-1/2 border-0" allow="autoplay" />
                    </div>
                  ) : (
                    <video src={b.video} muted playsInline preload="metadata" className="size-full object-cover" />
                  )
                ) : (
                  <img src={imgUrl(b.image, 800)} alt="" className="size-full object-cover" />
                )}
                <div className="absolute left-2.5 top-2.5 flex gap-1.5">
                  <span className="rounded-md bg-ink/80 px-1.5 py-0.5 text-[11px] font-medium text-white tabular-nums">#{i + 1}</span>
                  {!b.isActive && <Badge variant="dark">Hidden</Badge>}
                  {b.video && <Badge variant="neutral">Video</Badge>}
                  {!b.video && b.imageMobile && <Badge variant="neutral">+ Mobile</Badge>}
                </div>
              </div>
              <div className="flex items-center gap-2 p-3">
                <div className="min-w-0 flex-1">
                  <div className="truncate text-sm font-medium">{b.title}</div>
                  <div className="flex items-center gap-1 truncate text-xs text-ink-3">{b.link ? <><ExternalLink className="size-3" /> {b.link}</> : 'No link'}</div>
                </div>
                <Switch checked={b.isActive} onCheckedChange={(v) => { setBanners((l) => l.map((x) => (x._id === b._id ? { ...x, isActive: v } : x))); update(b, { isActive: v }) }} aria-label="Visible" />
                <Button variant="ghost" size="icon-sm" onClick={() => move(i, -1)} disabled={i === 0} aria-label="Move up"><ArrowUp /></Button>
                <Button variant="ghost" size="icon-sm" onClick={() => move(i, 1)} disabled={i === banners.length - 1} aria-label="Move down"><ArrowDown /></Button>
                <Button variant="ghost" size="icon-sm" onClick={() => open(b)} aria-label="Edit"><Pencil /></Button>
                <Button variant="ghost" size="icon-sm" className="hover:text-danger" aria-label="Delete" onClick={() => confirm.ask({
                  title: 'Delete this banner?',
                  description: 'It will be removed from the home page.',
                  onConfirm: async () => { try { await api.delete(`/admin/banners/${b._id}`); showToast('Banner deleted'); load() } catch (e) { showToast(errMsg(e), 'error') } },
                })}><Trash2 /></Button>
              </div>
            </Card>
          ))}
        </div>
      )}

      <Dialog open={!!editing} onOpenChange={(o) => !o && setEditing(null)}>
        <DialogContent className="sm:max-w-2xl">
          <DialogHeader><DialogTitle>{editing === 'new' ? 'New banner' : 'Edit banner'}</DialogTitle></DialogHeader>
          <form onSubmit={save} className="space-y-4">
            <div className="grid gap-4 sm:grid-cols-[1fr_160px]">
              <ImageUploadField label="Desktop image" value={form.image} onChange={(v) => { setErr(''); setForm({ ...form, image: v }) }} aspect="aspect-[8/3]" maxPx={2000} hint="1600×533 (3:1) recommended" />
              <ImageUploadField label="Mobile image" value={form.imageMobile} onChange={(v) => setForm({ ...form, imageMobile: v })} aspect="aspect-[16/9]" maxPx={1000} hint="800×450 (16:9), optional" />
            </div>
            {err && <p className="text-[13px] text-danger">{err}</p>}
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Title" htmlFor="b-title" hint="For screen readers and your reference">
                <Input id="b-title" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} />
              </Field>
              <Field label="Link" htmlFor="b-link" hint="e.g. /category/fashion-men or /products?deals=true" optional>
                <Input id="b-link" value={form.link} onChange={(e) => setForm({ ...form, link: e.target.value })} placeholder="/products" />
              </Field>
            </div>
            <Field label="Video URL" htmlFor="b-video" hint="Optional — Vimeo / YouTube link or direct .mp4/.webm file. Plays instead of the image." optional>
              <Input id="b-video" value={form.video || ''} onChange={(e) => setForm({ ...form, video: e.target.value })} placeholder="https://…/banner.mp4" />
            </Field>
            <label className="flex items-center justify-between gap-3 rounded-xl border border-line px-3.5 h-11">
              <span className="text-sm">Show on home page</span>
              <Switch checked={form.isActive} onCheckedChange={(v) => setForm({ ...form, isActive: v })} />
            </label>
            <DialogFooter>
              <Button type="button" variant="ghost" onClick={() => setEditing(null)}>Cancel</Button>
              <Button type="submit" loading={saving}>Save banner</Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
      {confirm.element}
    </div>
  )
}
