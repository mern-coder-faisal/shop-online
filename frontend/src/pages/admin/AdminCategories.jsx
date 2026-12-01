import { useEffect, useState } from 'react'
import { Pencil, Trash2, Plus, X } from 'lucide-react'
import api from '../../api'
import { Card, CardContent } from '../../components/ui/card'
import { Button } from '../../components/ui/button'
import { Input } from '../../components/ui/input'
import { Textarea } from '../../components/ui/textarea'
import { Table, TableHeader, TableBody, TableHead, TableRow, TableCell } from '../../components/ui/table'
import { Badge } from '../../components/ui/badge'
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription,
} from '../../components/ui/dialog'
import ImageUploadField from '../../components/admin/ImageUploadField'
import { cn } from '../../lib/utils'

const empty = { name: '', image: '', icon: '', order: 0, isActive: true }

export default function AdminCategories() {
  const [categories, setCategories] = useState([])
  const [form, setForm] = useState(empty)
  const [editing, setEditing] = useState(null)
  const [open, setOpen] = useState(false)

  const load = () => api.get('/admin/categories').then((r) => setCategories(r.data))
  useEffect(() => { load() }, [])

  const openNew = () => { setEditing(null); setForm(empty); setOpen(true) }
  const openEdit = (c) => {
    setEditing(c._id)
    setForm({ name: c.name, image: c.image, icon: c.icon, order: c.order, isActive: c.isActive })
    setOpen(true)
  }

  const submit = async (e) => {
    e.preventDefault()
    if (editing) await api.put(`/admin/categories/${editing}`, form)
    else await api.post('/admin/categories', form)
    setOpen(false)
    load()
  }

  const remove = async (id) => {
    if (!confirm('Delete this category?')) return
    await api.delete(`/admin/categories/${id}`)
    load()
  }

  return (
    <div className="space-y-4">
      <div className="flex justify-end">
        <Button onClick={openNew}><Plus className="h-4 w-4" /> Add Category</Button>
      </div>

      <Card>
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Category</TableHead>
                <TableHead>Slug</TableHead>
                <TableHead>Order</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {categories.map((c) => (
                <TableRow key={c._id}>
                  <TableCell className="font-medium">
                    <span className="mr-2">{c.icon}</span>{c.name}
                  </TableCell>
                  <TableCell className="text-gray-500">{c.slug}</TableCell>
                  <TableCell>{c.order}</TableCell>
                  <TableCell>
                    <Badge variant={c.isActive ? 'success' : 'secondary'}>{c.isActive ? 'Active' : 'Hidden'}</Badge>
                  </TableCell>
                  <TableCell className="text-right">
                    <div className="flex justify-end gap-1">
                      <Button variant="ghost" size="icon" onClick={() => openEdit(c)}><Pencil className="h-4 w-4 text-gray-700" /></Button>
                      <Button variant="ghost" size="icon" onClick={() => remove(c._id)}><Trash2 className="h-4 w-4 text-gray-700" /></Button>
                    </div>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{editing ? 'Edit Category' : 'Add Category'}</DialogTitle>
            <DialogDescription>Category details</DialogDescription>
          </DialogHeader>
          <form onSubmit={submit} className="space-y-3">
            <div>
              <label className="text-sm font-medium text-gray-700">Name *</label>
              <Input required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} className="mt-1" />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="text-sm font-medium text-gray-700">Icon (emoji)</label>
                <Input value={form.icon} onChange={(e) => setForm({ ...form, icon: e.target.value })} className="mt-1" placeholder="📱" />
              </div>
              <div>
                <label className="text-sm font-medium text-gray-700">Order</label>
                <Input type="number" value={form.order} onChange={(e) => setForm({ ...form, order: Number(e.target.value) })} className="mt-1" />
              </div>
            </div>
            <ImageUploadField
              label="Image"
              value={form.image}
              onChange={(v) => setForm({ ...form, image: v })}
              previewClass="h-14 w-14 object-cover rounded-lg"
              hint="Local file upload ba URL — optional"
            />
            <label className={cn('flex items-center gap-2 text-sm', 'cursor-pointer')}>
              <input type="checkbox" checked={form.isActive} onChange={(e) => setForm({ ...form, isActive: e.target.checked })} className="accent-primary w-4 h-4" />
              Active (visible in store)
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
