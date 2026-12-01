import { useEffect, useState } from 'react'
import { Plus, Pencil, Trash2 } from 'lucide-react'
import api, { imgUrl } from '../../api'
import { Card, CardContent } from '../../components/ui/card'
import { Button } from '../../components/ui/button'
import { Input } from '../../components/ui/input'
import { Textarea } from '../../components/ui/textarea'
import { Badge } from '../../components/ui/badge'
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription,
} from '../../components/ui/dialog'
import { cn } from '../../lib/utils'

const empty = { title: '', subtitle: '', image: '', imageMobile: '', link: '', order: 0, isActive: true }

export default function AdminBanners() {
  const [banners, setBanners] = useState([])
  const [form, setForm] = useState(empty)
  const [editing, setEditing] = useState(null)
  const [open, setOpen] = useState(false)

  const load = () => api.get('/admin/banners').then((r) => setBanners(r.data))
  useEffect(() => { load() }, [])

  const openNew = () => { setEditing(null); setForm(empty); setOpen(true) }
  const openEdit = (b) => { setEditing(b._id); setForm({ ...empty, ...b }); setOpen(true) }

  const submit = async (e) => {
    e.preventDefault()
    if (editing) await api.put(`/admin/banners/${editing}`, form)
    else await api.post('/admin/banners', form)
    setOpen(false)
    load()
  }

  const remove = async (id) => {
    if (!confirm('Delete banner?')) return
    await api.delete(`/admin/banners/${id}`)
    load()
  }

  return (
    <div className="space-y-4">
      <div className="flex justify-end">
        <Button onClick={openNew}><Plus className="h-4 w-4" /> Add Banner</Button>
      </div>

      <div className="grid grid-cols-1 gap-4">
        {banners.map((b) => (
          <Card key={b._id}>
            <CardContent className="p-4 flex gap-4 items-center">
              <img src={imgUrl(b.image)} className="w-44 h-16 object-cover rounded-lg bg-gray-100" alt="" />
              <div className="flex-1 min-w-0">
                <div className="font-semibold text-gray-800 truncate">{b.title}</div>
                <div className="text-xs text-gray-400 truncate">{b.subtitle}</div>
                <div className="flex items-center gap-2 mt-1">
                  <Badge variant="secondary">Order: {b.order}</Badge>
                  <Badge variant={b.isActive ? 'success' : 'secondary'}>{b.isActive ? 'Active' : 'Hidden'}</Badge>
                </div>
              </div>
              <div className="flex gap-1">
                <Button variant="ghost" size="icon" onClick={() => openEdit(b)}><Pencil className="h-4 w-4 text-gray-700" /></Button>
                <Button variant="ghost" size="icon" onClick={() => remove(b._id)}><Trash2 className="h-4 w-4 text-gray-700" /></Button>
              </div>
            </CardContent>
          </Card>
        ))}
        {!banners.length && (
          <Card><CardContent className="py-12 text-center text-gray-400">No banners yet</CardContent></Card>
        )}
      </div>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{editing ? 'Edit Banner' : 'Add Banner'}</DialogTitle>
            <DialogDescription>Homepage slider banner</DialogDescription>
          </DialogHeader>
          <form onSubmit={submit} className="space-y-3">
            <div>
              <label className="text-sm font-medium text-gray-700">Title *</label>
              <Input required value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} className="mt-1" />
            </div>
            <div>
              <label className="text-sm font-medium text-gray-700">Subtitle</label>
              <Input value={form.subtitle} onChange={(e) => setForm({ ...form, subtitle: e.target.value })} className="mt-1" />
            </div>
            <div>
              <label className="text-sm font-medium text-gray-700">Desktop Image URL * (recommended 1200×400)</label>
              <Input required value={form.image} onChange={(e) => setForm({ ...form, image: e.target.value })} className="mt-1" />
              {form.image && <img src={imgUrl(form.image)} className="mt-2 h-20 rounded-lg object-cover" alt="preview" />}
            </div>
            <div>
              <label className="text-sm font-medium text-gray-700">Mobile Image URL (optional — alada banner)</label>
              <Input value={form.imageMobile} onChange={(e) => setForm({ ...form, imageMobile: e.target.value })} className="mt-1" placeholder="Mobile e dekhabe; na dile desktop image-i use hobe" />
              {form.imageMobile && <img src={imgUrl(form.imageMobile)} className="mt-2 h-20 rounded-lg object-cover" alt="mobile preview" />}
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="text-sm font-medium text-gray-700">Link</label>
                <Input value={form.link} onChange={(e) => setForm({ ...form, link: e.target.value })} className="mt-1" placeholder="/products" />
              </div>
              <div>
                <label className="text-sm font-medium text-gray-700">Order</label>
                <Input type="number" value={form.order} onChange={(e) => setForm({ ...form, order: Number(e.target.value) })} className="mt-1" />
              </div>
            </div>
            <label className="flex items-center gap-2 text-sm cursor-pointer">
              <input type="checkbox" checked={form.isActive} onChange={(e) => setForm({ ...form, isActive: e.target.checked })} className="accent-primary w-4 h-4" />
              Active
            </label>
            <div className="flex gap-2 pt-2">
              <Button type="submit">{editing ? 'Update' : 'Add'}</Button>
              <Button type="button" variant="outline" onClick={() => setOpen(false)}>Cancel</Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  )
}
