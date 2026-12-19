import { useCallback, useEffect, useRef, useState } from 'react'
import { Plus, Layers, Pencil, Trash2, X, ImagePlus, Loader2 } from 'lucide-react'
import api, { imgUrl, errMsg } from '../../api'
import { useStore } from '../../context/StoreContext'
import { Card } from '../../components/ui/card'
import { Button } from '../../components/ui/button'
import { Input, Field } from '../../components/ui/input'
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '../../components/ui/dialog'
import { EmptyState } from '../../components/ui/misc'
import { Table, TableHeader, TableBody, TableHead, TableRow, TableCell } from '../../components/ui/table'
import { PageHeader, ErrorState, TableSkeleton, SearchInput, useConfirm } from '../../components/admin/kit'
import { uploadImages } from '../../components/admin/ImageUploadField'
import { cn } from '../../lib/utils'

const EMPTY = { name: '', values: [] }

function ValueImage({ value, onChange }) {
  const ref = useRef(null)
  const [busy, setBusy] = useState(false)
  const { showToast } = useStore()
  const pick = async (f) => {
    if (!f) return
    setBusy(true)
    try {
      const [u] = await uploadImages([f], { maxPx: 800 })
      if (u) onChange(u)
    } catch (e) {
      showToast(errMsg(e, 'Upload failed'), 'error')
    } finally {
      setBusy(false)
    }
  }
  return (
    <button
      type="button"
      onClick={() => (value ? onChange('') : ref.current?.click())}
      title={value ? 'Remove image' : 'Add image for this value'}
      className={cn(
        'relative grid size-11 shrink-0 place-items-center overflow-hidden rounded-lg border border-line bg-subtle text-ink-3 transition-colors hover:border-ink/30 hover:text-ink',
        value && 'border-transparent'
      )}
    >
      {busy ? <Loader2 className="size-4 animate-spin" /> : value ? <img src={imgUrl(value, 96)} alt="" className="size-full object-cover" /> : <ImagePlus className="size-4" />}
      {value && <span className="absolute inset-0 grid place-items-center bg-ink/0 text-white opacity-0 transition-opacity hover:bg-ink/40 hover:opacity-100"><X className="size-4" /></span>}
      <input ref={ref} type="file" accept="image/*" className="hidden" onChange={(e) => { pick(e.target.files?.[0]); e.target.value = '' }} />
    </button>
  )
}

export default function AdminAttributes() {
  const { showToast } = useStore()
  const confirm = useConfirm()
  const [attrs, setAttrs] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(false)
  const [q, setQ] = useState('')
  const [editing, setEditing] = useState(null) // null | 'new' | id
  const [form, setForm] = useState(EMPTY)
  const [saving, setSaving] = useState(false)
  const [err, setErr] = useState('')

  const load = useCallback(() => {
    setLoading(true)
    setError(false)
    api.get('/admin/attributes').then((r) => setAttrs(r.data)).catch(() => setError(true)).finally(() => setLoading(false))
  }, [])
  useEffect(load, [load])

  const open = (a) => {
    setErr('')
    if (a) {
      setForm({ name: a.name, values: (a.values || []).map((v) => ({ name: v.name || '', image: v.image || '' })) })
      setEditing(a._id)
    } else {
      setForm({ ...EMPTY, values: [{ name: '', image: '' }] })
      setEditing('new')
    }
  }

  const setVal = (i, patch) => setForm((f) => ({ ...f, values: f.values.map((v, j) => (j === i ? { ...v, ...patch } : v)) }))

  const save = async (e) => {
    e.preventDefault()
    if (!form.name.trim()) return setErr('Enter an attribute name')
    const values = form.values.map((v) => ({ name: v.name.trim(), image: v.image || '' })).filter((v) => v.name)
    if (!values.length) return setErr('Add at least one value')
    setSaving(true)
    try {
      const body = { name: form.name.trim(), values }
      if (editing === 'new') await api.post('/admin/attributes', body)
      else await api.put(`/admin/attributes/${editing}`, body)
      showToast(editing === 'new' ? 'Attribute added' : 'Attribute saved')
      setEditing(null)
      load()
    } catch (e2) {
      setErr(errMsg(e2, 'Could not save'))
    } finally {
      setSaving(false)
    }
  }

  const list = attrs.filter((a) => !q || a.name.toLowerCase().includes(q.toLowerCase()))

  return (
    <div>
      <PageHeader
        title="Attributes"
        description="Reusable option groups like Colour or Size. Products pick from these when you add variations."
        actions={<Button onClick={() => open(null)}><Plus /> Add attribute</Button>}
      />
      <Card className="overflow-hidden">
        <div className="border-b border-line p-3"><SearchInput value={q} onChange={setQ} placeholder="Search attributes" className="sm:w-72" /></div>
        {error ? <ErrorState message="Could not load attributes." onRetry={load} /> : loading ? <TableSkeleton cols={3} /> : !list.length ? (
          <EmptyState icon={Layers} title={q ? 'No matching attributes' : 'No attributes yet'} text={q ? '' : 'Create attributes like Colour or Size, then reuse them on products.'} action={!q && <Button onClick={() => open(null)}><Plus /> Add attribute</Button>} />
        ) : (
          <Table>
            <TableHeader>
              <TableRow className="hover:bg-transparent">
                <TableHead>Attribute</TableHead>
                <TableHead>Values</TableHead>
                <TableHead className="w-24" />
              </TableRow>
            </TableHeader>
            <TableBody>
              {list.map((a) => (
                <TableRow key={a._id}>
                  <TableCell className="font-medium">{a.name}</TableCell>
                  <TableCell>
                    <div className="flex flex-wrap gap-1.5">
                      {(a.values || []).map((v) => (
                        <span key={v.name} className="inline-flex items-center gap-1.5 rounded-full border border-line bg-subtle/60 py-0.5 pl-0.5 pr-2.5 text-xs">
                          {v.image ? <img src={imgUrl(v.image, 40)} alt="" className="size-5 rounded-full object-cover" /> : null}
                          {v.name}
                        </span>
                      ))}
                      {!a.values?.length && <span className="text-xs text-ink-3">No values</span>}
                    </div>
                  </TableCell>
                  <TableCell>
                    <div className="flex justify-end gap-1">
                      <Button variant="ghost" size="icon-sm" onClick={() => open(a)} aria-label={`Edit ${a.name}`}><Pencil /></Button>
                      <Button variant="ghost" size="icon-sm" className="hover:text-danger" aria-label={`Delete ${a.name}`} onClick={() => confirm.ask({
                        title: `Delete “${a.name}”?`,
                        description: 'Products already using it keep their current options. This can not be undone.',
                        onConfirm: async () => {
                          try { await api.delete(`/admin/attributes/${a._id}`); showToast('Attribute deleted'); load() } catch (e) { showToast(errMsg(e), 'error') }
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
        <DialogContent className="max-w-lg">
          <DialogHeader><DialogTitle>{editing === 'new' ? 'New attribute' : 'Edit attribute'}</DialogTitle></DialogHeader>
          <form onSubmit={save} className="space-y-4">
            <Field label="Name" htmlFor="a-name" error={err} hint="e.g. Colour, Size, Material">
              <Input id="a-name" autoFocus value={form.name} onChange={(e) => { setErr(''); setForm({ ...form, name: e.target.value }) }} />
            </Field>
            <div className="space-y-2">
              <p className="text-sm font-medium">Values</p>
              {form.values.map((v, i) => (
                <div key={i} className="flex items-center gap-2">
                  <ValueImage value={v.image} onChange={(u) => setVal(i, { image: u })} />
                  <Input
                    value={v.name}
                    onChange={(e) => setVal(i, { name: e.target.value })}
                    placeholder={`Value ${i + 1}, e.g. ${i === 0 ? 'Red' : 'Blue'}`}
                    className="h-11 flex-1"
                  />
                  <Button type="button" variant="ghost" size="icon-sm" onClick={() => setForm((f) => ({ ...f, values: f.values.filter((_, j) => j !== i) }))} aria-label="Remove value"><Trash2 /></Button>
                </div>
              ))}
              <Button type="button" variant="outline" size="sm" onClick={() => setForm((f) => ({ ...f, values: [...f.values, { name: '', image: '' }] }))}><Plus /> Add value</Button>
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
