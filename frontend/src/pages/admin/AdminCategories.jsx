import { useCallback, useEffect, useState } from 'react'
import { Plus, FolderTree, Pencil, Trash2 } from 'lucide-react'
import api, { imgUrl, errMsg } from '../../api'
import { useStore } from '../../context/StoreContext'
import { Card } from '../../components/ui/card'
import { Button } from '../../components/ui/button'
import { Input, Field, NativeSelect } from '../../components/ui/input'
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '../../components/ui/dialog'
import { EmptyState, Switch } from '../../components/ui/misc'
import { Badge } from '../../components/ui/badge'
import { Table, TableHeader, TableBody, TableHead, TableRow, TableCell } from '../../components/ui/table'
import { PageHeader, ErrorState, TableSkeleton, SearchInput, useConfirm } from '../../components/admin/kit'
import ImageUploadField from '../../components/admin/ImageUploadField'

const EMPTY = { name: '', slug: '', image: '', order: 0, isActive: true, parent: '' }
const slugify = (s) => s.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '')

export default function AdminCategories() {
  const { showToast, setCategories: setStoreCats } = useStore()
  const confirm = useConfirm()
  const [cats, setCats] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(false)
  const [q, setQ] = useState('')
  const [editing, setEditing] = useState(null) // null | 'new' | id
  const [form, setForm] = useState(EMPTY)
  const [slugTouched, setSlugTouched] = useState(false)
  const [saving, setSaving] = useState(false)
  const [err, setErr] = useState('')

  const syncStore = () => api.get('/categories').then((r) => setStoreCats?.(r.data)).catch(() => {})

  const load = useCallback(() => {
    setLoading(true)
    setError(false)
    api.get('/admin/categories').then((r) => setCats(r.data)).catch(() => setError(true)).finally(() => setLoading(false))
  }, [])
  useEffect(load, [load])

  const open = (c) => {
    setErr('')
    if (c) {
      setForm({ name: c.name, slug: c.slug, image: c.image || '', order: c.order || 0, isActive: c.isActive !== false, parent: c.parent ? String(c.parent._id || c.parent) : '' })
      setSlugTouched(true)
      setEditing(c._id)
    } else {
      setForm({ ...EMPTY, order: cats.length })
      setSlugTouched(false)
      setEditing('new')
    }
  }

  const save = async (e) => {
    e.preventDefault()
    if (!form.name.trim()) return setErr('Enter a name')
    setSaving(true)
    try {
      const body = { ...form, name: form.name.trim(), slug: slugify(form.slug || form.name), order: Number(form.order) || 0, parent: form.parent || null }
      if (editing === 'new') await api.post('/admin/categories', body)
      else await api.put(`/admin/categories/${editing}`, body)
      showToast(editing === 'new' ? 'Category added' : 'Category saved')
      setEditing(null)
      load()
      syncStore()
    } catch (e2) {
      setErr(errMsg(e2, 'Could not save'))
    } finally {
      setSaving(false)
    }
  }

  const toggleActive = async (c, v) => {
    setCats((l) => l.map((x) => (x._id === c._id ? { ...x, isActive: v } : x)))
    try { await api.put(`/admin/categories/${c._id}`, { isActive: v }); syncStore() } catch (e) {
      setCats((l) => l.map((x) => (x._id === c._id ? c : x)))
      showToast(errMsg(e), 'error')
    }
  }

  const list = cats.filter((c) => !q || c.name.toLowerCase().includes(q.toLowerCase()))
  const catName = (id) => cats.find((c) => c._id === id)?.name || ''
  // Categories that can be a parent: everything except the one being edited
  const parentOptions = cats.filter((c) => c._id !== editing)

  return (
    <div>
      <PageHeader title="Categories" description="How products are grouped in the store menu." actions={<Button onClick={() => open(null)}><Plus /> Add category</Button>} />
      <Card className="overflow-hidden">
        <div className="border-b border-line p-3"><SearchInput value={q} onChange={setQ} placeholder="Search categories" className="sm:w-72" /></div>
        {error ? <ErrorState message="Could not load categories." onRetry={load} /> : loading ? <TableSkeleton cols={4} /> : !list.length ? (
          <EmptyState icon={FolderTree} title={q ? 'No matching categories' : 'No categories yet'} text={q ? '' : 'Create categories to organise your products.'} action={!q && <Button onClick={() => open(null)}><Plus /> Add category</Button>} />
        ) : (
          <Table>
            <TableHeader>
              <TableRow className="hover:bg-transparent">
                <TableHead>Category</TableHead>
                <TableHead className="hidden sm:table-cell">Slug</TableHead>
                <TableHead className="hidden sm:table-cell">Order</TableHead>
                <TableHead>Visible</TableHead>
                <TableHead className="w-24" />
              </TableRow>
            </TableHeader>
            <TableBody>
              {list.map((c) => (
                <TableRow key={c._id}>
                  <TableCell>
                    <div className="flex items-center gap-3">
                      <img src={imgUrl(c.image, 80)} alt="" className="size-10 rounded-lg bg-subtle object-cover" />
                      <span className="font-medium">{c.name}</span>
                      {c.parent && <span className="block text-xs font-normal text-ink-3">Under: {catName(c.parent?._id || c.parent)}</span>}
                      {!c.isActive && <Badge>Hidden</Badge>}
                    </div>
                  </TableCell>
                  <TableCell className="hidden font-mono text-xs text-ink-3 sm:table-cell">/{c.slug}</TableCell>
                  <TableCell className="hidden tabular-nums text-ink-2 sm:table-cell">{c.order}</TableCell>
                  <TableCell><Switch checked={c.isActive !== false} onCheckedChange={(v) => toggleActive(c, v)} aria-label={`Show ${c.name}`} /></TableCell>
                  <TableCell>
                    <div className="flex justify-end gap-1">
                      <Button variant="ghost" size="icon-sm" onClick={() => open(c)} aria-label={`Edit ${c.name}`}><Pencil /></Button>
                      <Button variant="ghost" size="icon-sm" className="hover:text-danger" aria-label={`Delete ${c.name}`} onClick={() => confirm.ask({
                        title: `Delete “${c.name}”?`,
                        description: 'Products in this category stay, but will need a new category. This can not be undone.',
                        onConfirm: async () => {
                          try { await api.delete(`/admin/categories/${c._id}`); showToast('Category deleted'); load(); syncStore() } catch (e) { showToast(errMsg(e), 'error') }
                        },
                      })}><Trash2 /></Button>
                    </div>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}
      </Card>

      <Dialog open={!!editing} onOpenChange={(o) => !o && setEditing(null)}>
        <DialogContent>
          <DialogHeader><DialogTitle>{editing === 'new' ? 'New category' : 'Edit category'}</DialogTitle></DialogHeader>
          <form onSubmit={save} className="space-y-4">
            <div className="grid gap-4 sm:grid-cols-[120px_1fr]">
              <ImageUploadField value={form.image} onChange={(v) => setForm({ ...form, image: v })} maxPx={600} />
              <div className="space-y-4">
                <Field label="Name" htmlFor="c-name" error={err}>
                  <Input id="c-name" autoFocus value={form.name} onChange={(e) => { setErr(''); setForm({ ...form, name: e.target.value, slug: slugTouched ? form.slug : slugify(e.target.value) }) }} />
                </Field>
                <Field label="URL" htmlFor="c-slug" hint={`/category/${slugify(form.slug || form.name) || '…'}`}>
                  <Input id="c-slug" value={form.slug} onChange={(e) => { setSlugTouched(true); setForm({ ...form, slug: e.target.value }) }} />
                </Field>
              </div>
            </div>
            <Field label="Parent category" htmlFor="c-parent" hint="Leave empty for a top-level category. Pick one to make this a sub-category (e.g. Fiction under Books).">
              <NativeSelect id="c-parent" value={form.parent} onChange={(e) => setForm({ ...form, parent: e.target.value })}>
                <option value="">None (top level)</option>
                {parentOptions.map((c) => <option key={c._id} value={c._id}>{c.name}</option>)}
              </NativeSelect>
            </Field>
            <div className="grid grid-cols-2 gap-4">
              <Field label="Order" htmlFor="c-order" hint="Lower shows first">
                <Input id="c-order" type="number" value={form.order} onChange={(e) => setForm({ ...form, order: e.target.value })} />
              </Field>
              <label className="flex items-center justify-between gap-3 self-start rounded-xl border border-line px-3.5 h-11 mt-[26px]">
                <span className="text-sm">Visible</span>
                <Switch checked={form.isActive} onCheckedChange={(v) => setForm({ ...form, isActive: v })} />
              </label>
            </div>
            <DialogFooter>
              <Button type="button" variant="ghost" onClick={() => setEditing(null)}>Cancel</Button>
              <Button type="submit" loading={saving}>Save</Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
      {confirm.element}
    </div>
  )
}
