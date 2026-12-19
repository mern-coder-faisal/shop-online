import { useEffect, useMemo, useRef, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { ArrowLeft, ImagePlus, X, Plus, Trash2, GripVertical, Loader2, ExternalLink } from 'lucide-react'
import api, { imgUrl, errMsg } from '../../api'
import { useStore } from '../../context/StoreContext'
import { Button } from '../../components/ui/button'
import { Input, Field, NativeSelect } from '../../components/ui/input'
import { Textarea } from '../../components/ui/textarea'
import { Skeleton, Switch, formatPrice } from '../../components/ui/misc'
import { SectionCard, ErrorState, useConfirm, useUnsavedGuard } from '../../components/admin/kit'
import { uploadImages } from '../../components/admin/ImageUploadField'
import { DropdownMenu, DropdownMenuTrigger, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator } from '../../components/ui/dropdown-menu'
import { cn } from '../../lib/utils'

const EMPTY = {
  name: '', description: '', price: '', discountPrice: '', category: '', stock: '', brand: '', sku: '',
  images: [], variations: [], featured: false, isNew: false, isActive: true,
}
const MAX_IMAGES = 8

function OptionImage({ value, onChange }) {
  const ref = useRef(null)
  const [busy, setBusy] = useState(false)
  const { showToast } = useStore()
  const pick = async (f) => {
    if (!f) return
    setBusy(true)
    try { const [u] = await uploadImages([f], { maxPx: 1200 }); if (u) onChange(u) } catch (e) { showToast(errMsg(e, 'Upload failed'), 'error') } finally { setBusy(false) }
  }
  return (
    <button type="button" onClick={() => (value ? onChange('') : ref.current?.click())} title={value ? 'Remove image' : 'Add image for this option'}
      className="relative grid size-9 shrink-0 place-items-center overflow-hidden rounded-md border border-line bg-subtle text-ink-3 hover:text-ink">
      {busy ? <Loader2 className="size-4 animate-spin" /> : value ? <img src={imgUrl(value, 72)} alt="" className="size-full object-cover" /> : <ImagePlus className="size-4" />}
      <input ref={ref} type="file" accept="image/*" className="hidden" onChange={(e) => { pick(e.target.files?.[0]); e.target.value = '' }} />
    </button>
  )
}

export default function ProductForm() {
  const { id } = useParams()
  const isEdit = !!id
  const navigate = useNavigate()
  const { showToast } = useStore()
  const confirm = useConfirm()
  const [categories, setCategories] = useState([])
  const [attributes, setAttributes] = useState([])
  const [form, setForm] = useState(EMPTY)
  const [initial, setInitial] = useState(JSON.stringify(EMPTY))
  const [loading, setLoading] = useState(isEdit)
  const [loadError, setLoadError] = useState(false)
  const [uploading, setUploading] = useState(false)
  const [saving, setSaving] = useState(false)
  const [errors, setErrors] = useState({})
  const [dragIdx, setDragIdx] = useState(null)
  const [slug, setSlug] = useState('')
  const fileRef = useRef(null)

  const load = () => {
    setLoadError(false)
    api.get('/admin/categories').then((r) => setCategories(r.data)).catch(() => {})
    api.get('/admin/attributes').then((r) => setAttributes(r.data)).catch(() => {})
    if (!isEdit) return
    setLoading(true)
    api.get(`/products/${id}`)
      .then((r) => {
        const p = r.data
        const f = {
          name: p.name || '', description: p.description || '', price: p.price ?? '', discountPrice: p.discountPrice || '',
          category: p.category?._id || p.category || '', stock: p.stock ?? '', brand: p.brand || '', sku: p.sku || '',
          images: p.images || [],
          variations: (p.variations || []).map((v) => ({ name: v.name || '', options: v.options || [], optionImages: v.optionImages || {} })),
          featured: !!p.featured, isNew: !!p.isNew, isActive: p.isActive !== false,
        }
        setForm(f)
        setInitial(JSON.stringify(f))
        setSlug(p.slug)
      })
      .catch(() => setLoadError(true))
      .finally(() => setLoading(false))
  }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(load, [id])

  const dirty = useMemo(() => JSON.stringify(form) !== initial, [form, initial])
  useUnsavedGuard(dirty && !saving)
  const set = (k, v) => { setForm((f) => ({ ...f, [k]: v })); setErrors((e) => ({ ...e, [k]: undefined })) }

  const addFiles = async (files) => {
    const list = Array.from(files || []).filter((f) => f.type.startsWith('image/')).slice(0, MAX_IMAGES - form.images.length)
    if (!list.length) return
    setUploading(true)
    try {
      const urls = await uploadImages(list)
      setForm((f) => ({ ...f, images: [...f.images, ...urls].slice(0, MAX_IMAGES) }))
    } catch (e) {
      showToast(errMsg(e, 'Image upload failed'), 'error')
    } finally {
      setUploading(false)
    }
  }

  const moveImage = (from, to) => {
    if (from === to || from == null) return
    setForm((f) => {
      const imgs = [...f.images]
      const [m] = imgs.splice(from, 1)
      imgs.splice(to, 0, m)
      return { ...f, images: imgs }
    })
  }

  const setVar = (i, patch) => set('variations', form.variations.map((v, j) => (j === i ? { ...v, ...patch } : v)))

  const addFromAttribute = (a) => {
    const vals = (a.values || []).filter((v) => v.name)
    const optionImages = {}
    vals.forEach((v) => { if (v.image) optionImages[v.name] = v.image })
    set('variations', [...form.variations, { name: a.name, options: vals.map((v) => v.name), optionImages }])
  }

  const validate = () => {
    const e = {}
    if (!form.name.trim()) e.name = 'Enter a product name'
    if (!form.category) e.category = 'Choose a category'
    if (form.price === '' || Number(form.price) < 0) e.price = 'Enter a price'
    if (form.discountPrice !== '' && Number(form.discountPrice) > 0 && Number(form.discountPrice) >= Number(form.price)) e.discountPrice = 'Sale price must be lower than the price'
    if (form.stock === '' || Number(form.stock) < 0) e.stock = 'Enter stock (0 or more)'
    setErrors(e)
    return !Object.keys(e).length
  }

  const submit = async (ev) => {
    ev.preventDefault()
    if (!validate()) {
      showToast('Please fix the highlighted fields', 'error')
      return
    }
    setSaving(true)
    try {
      const payload = {
        ...form,
        name: form.name.trim(),
        price: Number(form.price),
        discountPrice: Number(form.discountPrice) || 0,
        stock: Math.max(0, parseInt(form.stock) || 0),
        variations: form.variations
          .map((v) => ({ name: v.name.trim(), options: v.options.map((o) => o.trim()).filter(Boolean), optionImages: v.optionImages || {} }))
          .filter((v) => v.name && v.options.length),
      }
      if (isEdit) await api.put(`/admin/products/${id}`, payload)
      else await api.post('/admin/products', payload)
      setInitial(JSON.stringify(form))
      showToast(isEdit ? 'Product saved' : 'Product created')
      navigate('/admin/products')
    } catch (e) {
      showToast(errMsg(e, 'Could not save the product'), 'error')
    } finally {
      setSaving(false)
    }
  }

  const leave = () => {
    if (!dirty) return navigate('/admin/products')
    confirm.ask({ title: 'Discard changes?', description: 'Your unsaved changes will be lost.', confirmLabel: 'Discard', onConfirm: () => navigate('/admin/products') })
  }

  const off = Number(form.discountPrice) > 0 && Number(form.price) > Number(form.discountPrice)
    ? Math.round((1 - Number(form.discountPrice) / Number(form.price)) * 100) : 0

  if (loadError) return <ErrorState message="Could not load this product." onRetry={load} />

  return (
    <form onSubmit={submit} className="pb-24">
      <div className="mb-5 flex items-center gap-3">
        <button type="button" onClick={leave} className="grid size-9 place-items-center rounded-lg border border-line bg-surface text-ink-2 hover:text-ink" aria-label="Back to products">
          <ArrowLeft className="size-4" />
        </button>
        <div className="min-w-0 flex-1">
          <h1 className="truncate text-xl font-semibold tracking-tight">{isEdit ? form.name || 'Edit product' : 'New product'}</h1>
          {dirty && <p className="text-xs text-ink-3">Unsaved changes</p>}
        </div>
        {isEdit && slug && (
          <a href={`/product/${slug}`} target="_blank" rel="noreferrer" className="hidden items-center gap-1.5 text-[13px] text-ink-3 hover:text-ink sm:inline-flex">
            View in store <ExternalLink className="size-3.5" />
          </a>
        )}
      </div>

      {loading ? (
        <div className="grid gap-4 lg:grid-cols-3">
          <Skeleton className="h-96 lg:col-span-2" />
          <Skeleton className="h-64" />
        </div>
      ) : (
        <div className="grid items-start gap-4 lg:grid-cols-3">
          <div className="space-y-4 lg:col-span-2">
            <SectionCard title="Basics">
              <div className="space-y-4">
                <Field label="Name" htmlFor="p-name" error={errors.name}>
                  <Input id="p-name" value={form.name} onChange={(e) => set('name', e.target.value)} aria-invalid={!!errors.name} placeholder="e.g. Cotton Polo Shirt" />
                </Field>
                <Field label="Description" htmlFor="p-desc" hint="Shown on the product page. Short paragraphs read best.">
                  <Textarea id="p-desc" rows={6} value={form.description} onChange={(e) => set('description', e.target.value)} />
                </Field>
                <div className="grid gap-4 sm:grid-cols-2">
                  <Field label="Brand" htmlFor="p-brand" optional>
                    <Input id="p-brand" value={form.brand} onChange={(e) => set('brand', e.target.value)} />
                  </Field>
                  <Field label="Category" htmlFor="p-cat" error={errors.category}>
                    <NativeSelect id="p-cat" value={form.category} onChange={(e) => set('category', e.target.value)} aria-invalid={!!errors.category}>
                      <option value="">Choose a category</option>
                      {categories.map((c) => <option key={c._id} value={c._id}>{c.name}</option>)}
                    </NativeSelect>
                  </Field>
                </div>
              </div>
            </SectionCard>

            <SectionCard title="Images" description={`Up to ${MAX_IMAGES}. Drag to reorder; the first one is the cover. Large photos are resized automatically.`}>
              <div
                className="grid grid-cols-3 gap-3 sm:grid-cols-4"
                onDragOver={(e) => e.preventDefault()}
                onDrop={(e) => { if (e.dataTransfer.files?.length) { e.preventDefault(); addFiles(e.dataTransfer.files) } }}
              >
                {form.images.map((im, i) => (
                  <div
                    key={im + i}
                    draggable
                    onDragStart={() => setDragIdx(i)}
                    onDragOver={(e) => e.preventDefault()}
                    onDrop={(e) => { if (!e.dataTransfer.files?.length) { e.stopPropagation(); moveImage(dragIdx, i); setDragIdx(null) } }}
                    className={cn('group relative aspect-square cursor-grab overflow-hidden rounded-xl border border-line bg-subtle', dragIdx === i && 'opacity-50')}
                  >
                    <img src={imgUrl(im, 240)} alt="" className="size-full object-cover" draggable={false} />
                    {i === 0 && <span className="absolute left-1.5 top-1.5 rounded-md bg-ink px-1.5 py-0.5 text-[11px] font-medium text-white">Cover</span>}
                    <GripVertical className="absolute bottom-1.5 left-1.5 size-4 text-white drop-shadow opacity-0 group-hover:opacity-100" />
                    <div className="absolute right-1.5 top-1.5 flex gap-1 opacity-100 sm:opacity-0 sm:group-hover:opacity-100">
                      {i > 0 && (
                        <button type="button" onClick={() => moveImage(i, 0)} className="h-7 rounded-md bg-surface/95 px-2 text-[11px] font-medium shadow-pop">Make cover</button>
                      )}
                      <button type="button" onClick={() => set('images', form.images.filter((_, j) => j !== i))} className="grid size-7 place-items-center rounded-md bg-surface/95 text-danger shadow-pop" aria-label="Remove image">
                        <X className="size-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
                {form.images.length < MAX_IMAGES && (
                  <button
                    type="button"
                    onClick={() => fileRef.current?.click()}
                    disabled={uploading}
                    className="flex aspect-square flex-col items-center justify-center gap-1.5 rounded-xl border border-dashed border-line-strong text-ink-3 hover:border-ink hover:text-ink disabled:opacity-60"
                  >
                    {uploading ? <Loader2 className="size-5 animate-spin" /> : <ImagePlus className="size-5" />}
                    <span className="text-xs font-medium">{uploading ? 'Uploading…' : 'Add images'}</span>
                  </button>
                )}
                <input ref={fileRef} type="file" accept="image/*" multiple className="hidden" onChange={(e) => { addFiles(e.target.files); e.target.value = '' }} />
              </div>
            </SectionCard>

            <SectionCard
              title="Variations"
              description="Options the customer picks, like size or colour. You can attach a photo to each option."
              actions={form.variations.length < 3 && (
                <DropdownMenu>
                  <DropdownMenuTrigger asChild>
                    <Button type="button" size="sm" variant="outline"><Plus /> Add</Button>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent align="end" className="max-h-72 overflow-y-auto">
                    {attributes.map((a) => (
                      <DropdownMenuItem key={a._id} onClick={() => addFromAttribute(a)}>
                        {a.name}
                        <span className="ml-auto pl-4 text-xs text-ink-3">{a.values?.length || 0} options</span>
                      </DropdownMenuItem>
                    ))}
                    {attributes.length > 0 && <DropdownMenuSeparator />}
                    <DropdownMenuItem onClick={() => set('variations', [...form.variations, { name: '', options: [], optionImages: {} }])}>
                      Custom variation
                    </DropdownMenuItem>
                  </DropdownMenuContent>
                </DropdownMenu>
              )}
            >
              {!form.variations.length ? (
                <p className="text-sm text-ink-3">No variations. This product is sold as one item.</p>
              ) : (
                <div className="space-y-4">
                  {form.variations.map((v, i) => (
                    <div key={i} className="rounded-xl border border-line p-3.5">
                      <div className="flex items-center gap-2">
                        <Input value={v.name} onChange={(e) => setVar(i, { name: e.target.value })} placeholder="Option name, e.g. Size" className="h-9 rounded-lg text-sm" aria-label="Variation name" />
                        <Button type="button" variant="ghost" size="icon-sm" onClick={() => set('variations', form.variations.filter((_, j) => j !== i))} aria-label="Remove variation"><Trash2 /></Button>
                      </div>
                      <div className="mt-3 flex flex-wrap gap-2">
                        {v.options.map((o, oi) => (
                          <span key={oi} className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-line bg-surface pl-1 pr-1.5 text-sm">
                            <OptionImage value={v.optionImages?.[o]} onChange={(url) => {
                              const oim = { ...(v.optionImages || {}) }
                              if (url) oim[o] = url
                              else delete oim[o]
                              setVar(i, { optionImages: oim })
                            }} />
                            {o}
                            <button type="button" onClick={() => setVar(i, { options: v.options.filter((_, j) => j !== oi) })} className="grid size-5 place-items-center rounded text-ink-3 hover:text-ink" aria-label={`Remove ${o}`}><X className="size-3.5" /></button>
                          </span>
                        ))}
                        <input
                          placeholder="Add value, press Enter"
                          className="h-9 min-w-40 flex-1 rounded-lg border border-dashed border-line-strong bg-transparent px-3 text-sm outline-none focus:border-ink/40"
                          onKeyDown={(e) => {
                            if (e.key === 'Enter' || e.key === ',') {
                              e.preventDefault()
                              const val = e.currentTarget.value.trim()
                              if (val && !v.options.includes(val)) setVar(i, { options: [...v.options, val] })
                              e.currentTarget.value = ''
                            }
                          }}
                        />
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </SectionCard>
          </div>

          <div className="space-y-4">
            <SectionCard title="Visibility">
              <div className="space-y-4">
                {[
                  ['isActive', 'Show in store', 'Hidden products can not be found or bought.'],
                  ['featured', 'Featured', 'Shown in the Featured section on the home page.'],
                  ['isNew', 'New arrival', 'Shown under New arrivals.'],
                ].map(([k, l, h]) => (
                  <label key={k} className="flex cursor-pointer items-start justify-between gap-4">
                    <span>
                      <span className="block text-sm font-medium">{l}</span>
                      <span className="block text-xs text-ink-3">{h}</span>
                    </span>
                    <Switch checked={form[k]} onCheckedChange={(v) => set(k, v)} />
                  </label>
                ))}
              </div>
            </SectionCard>

            <SectionCard title="Pricing">
              <div className="grid grid-cols-2 gap-3">
                <Field label="Price (৳)" htmlFor="p-price" error={errors.price}>
                  <Input id="p-price" type="number" inputMode="decimal" min="0" value={form.price} onChange={(e) => set('price', e.target.value)} aria-invalid={!!errors.price} />
                </Field>
                <Field label="Sale price (৳)" htmlFor="p-sale" optional error={errors.discountPrice}>
                  <Input id="p-sale" type="number" inputMode="decimal" min="0" value={form.discountPrice} onChange={(e) => set('discountPrice', e.target.value)} aria-invalid={!!errors.discountPrice} />
                </Field>
              </div>
              {off > 0 && (
                <p className="mt-3 text-[13px] text-ink-2">Customers see <b className="font-semibold text-primary">{formatPrice(form.discountPrice)}</b>, {off}% off.</p>
              )}
            </SectionCard>

            <SectionCard title="Inventory">
              <div className="grid grid-cols-2 gap-3">
                <Field label="Stock" htmlFor="p-stock" error={errors.stock}>
                  <Input id="p-stock" type="number" inputMode="numeric" min="0" value={form.stock} onChange={(e) => set('stock', e.target.value)} aria-invalid={!!errors.stock} />
                </Field>
                <Field label="SKU" htmlFor="p-sku" optional>
                  <Input id="p-sku" value={form.sku} onChange={(e) => set('sku', e.target.value)} />
                </Field>
              </div>
            </SectionCard>
          </div>
        </div>
      )}

      <div className="fixed inset-x-0 bottom-0 z-20 border-t border-line bg-surface/95 backdrop-blur lg:left-[248px]">
        <div className="mx-auto flex max-w-[1400px] items-center justify-end gap-2 px-3 py-3 sm:px-6">
          {dirty && <span className="mr-auto hidden text-[13px] text-ink-3 sm:block">You have unsaved changes</span>}
          <Button type="button" variant="ghost" onClick={leave}>Cancel</Button>
          <Button type="submit" loading={saving} disabled={uploading || loading}>{isEdit ? 'Save product' : 'Create product'}</Button>
        </div>
      </div>
      {confirm.element}
      <Link to="/admin/products" className="sr-only">Back to products</Link>
    </form>
  )
}
