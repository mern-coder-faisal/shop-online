import { useEffect, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { ArrowLeft, ImagePlus, X } from 'lucide-react'
import api, { imgUrl } from '../../api'
import { Card, CardContent, CardHeader, CardTitle } from '../../components/ui/card'
import { Button } from '../../components/ui/button'
import { Input } from '../../components/ui/input'
import { Textarea } from '../../components/ui/textarea'
import { Select, SelectTrigger, SelectValue, SelectContent, SelectItem } from '../../components/ui/select'
import { Badge } from '../../components/ui/badge'
import { cn } from '../../lib/utils'

export default function ProductForm() {
  const { id } = useParams()
  const isEdit = !!id
  const navigate = useNavigate()
  const [categories, setCategories] = useState([])
  const [form, setForm] = useState({
    name: '', description: '', price: '', discountPrice: '', category: '',
    stock: '', brand: '', sku: '', images: [], featured: false, isNew: false, isActive: true,
  })
  const [uploading, setUploading] = useState(false)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    api.get('/categories').then((r) => setCategories(r.data))
    if (isEdit) {
      api.get(`/products/${id}`).then((r) => {
        const p = r.data
        setForm({
          name: p.name, description: p.description, price: p.price,
          discountPrice: p.discountPrice, category: p.category?._id || p.category,
          stock: p.stock, brand: p.brand, sku: p.sku, images: p.images || [],
          featured: p.featured, isNew: p.isNew, isActive: p.isActive,
        })
      })
    }
  }, [id])

  const uploadImages = async (files) => {
    if (!files.length) return
    setUploading(true)
    try {
      const fd = new FormData()
      files.forEach((f) => fd.append('images', f))
      const { data } = await api.post('/admin/upload', fd, {
        headers: { 'Content-Type': 'multipart/form-data' },
      })
      setForm((f) => ({ ...f, images: [...f.images, ...data.images].slice(0, 6) }))
    } catch {
      alert('Image upload failed')
    } finally {
      setUploading(false)
    }
  }

  const submit = async (e) => {
    e.preventDefault()
    setError('')
    setSaving(true)
    try {
      const payload = {
        ...form,
        price: Number(form.price),
        discountPrice: Number(form.discountPrice) || 0,
        stock: Number(form.stock) || 0,
      }
      if (isEdit) await api.put(`/admin/products/${id}`, payload)
      else await api.post('/admin/products', payload)
      navigate('/admin/products')
    } catch (err) {
      setError(err.response?.data?.message || 'Save failed')
    } finally {
      setSaving(false)
    }
  }

  const label = 'text-sm font-medium text-gray-700'

  return (
    <div className="max-w-3xl space-y-4">
      <Button variant="ghost" size="sm" onClick={() => navigate('/admin/products')}>
        <ArrowLeft className="h-4 w-4" /> Back to Products
      </Button>

      {error && <div className="text-sm text-gray-800 bg-gray-100 border border-gray-300 p-3 rounded-lg">{error}</div>}

      <form onSubmit={submit} className="space-y-4">
        <Card>
          <CardHeader><CardTitle>Basic Information</CardTitle></CardHeader>
          <CardContent className="space-y-4">
            <div>
              <label className={label}>Product Name *</label>
              <Input required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} className="mt-1.5" />
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className={label}>Category *</label>
                <Select value={form.category} onValueChange={(v) => setForm({ ...form, category: v })}>
                  <SelectTrigger className="mt-1.5"><SelectValue placeholder="Select category" /></SelectTrigger>
                  <SelectContent>
                    {categories.map((c) => <SelectItem key={c._id} value={c._id}>{c.name}</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>
              <div>
                <label className={label}>Brand</label>
                <Input value={form.brand} onChange={(e) => setForm({ ...form, brand: e.target.value })} className="mt-1.5" />
              </div>
            </div>
            <div>
              <label className={label}>Description</label>
              <Textarea rows={4} value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} className="mt-1.5" />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader><CardTitle>Pricing & Inventory</CardTitle></CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
              <div>
                <label className={label}>Price (৳) *</label>
                <Input required type="number" min="0" value={form.price} onChange={(e) => setForm({ ...form, price: e.target.value })} className="mt-1.5" />
              </div>
              <div>
                <label className={label}>Discount (৳)</label>
                <Input type="number" min="0" value={form.discountPrice} onChange={(e) => setForm({ ...form, discountPrice: e.target.value })} className="mt-1.5" />
              </div>
              <div>
                <label className={label}>Stock *</label>
                <Input required type="number" min="0" value={form.stock} onChange={(e) => setForm({ ...form, stock: e.target.value })} className="mt-1.5" />
              </div>
              <div>
                <label className={label}>SKU</label>
                <Input value={form.sku} onChange={(e) => setForm({ ...form, sku: e.target.value })} className="mt-1.5" />
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader><CardTitle>Product Images</CardTitle></CardHeader>
          <CardContent>
            <div className="flex flex-wrap gap-3">
              {form.images.map((im, i) => (
                <div key={i} className="relative w-24 h-24 rounded-xl border border-gray-200 overflow-hidden group">
                  <img src={imgUrl(im)} className="w-full h-full object-cover" alt="" />
                  <button type="button" onClick={() => setForm({ ...form, images: form.images.filter((_, j) => j !== i) })}
                    className="absolute top-1 right-1 bg-black/60 text-white rounded-full p-0.5 opacity-0 group-hover:opacity-100 transition-opacity">
                    <X className="h-3.5 w-3.5" />
                  </button>
                </div>
              ))}
              {form.images.length < 6 && (
                <label className={cn(
                  'w-24 h-24 rounded-xl border-2 border-dashed border-gray-300 flex flex-col items-center justify-center cursor-pointer hover:border-primary hover:text-primary text-gray-400 transition-colors',
                  uploading && 'pointer-events-none opacity-60'
                )}>
                  <ImagePlus className="h-6 w-6" />
                  <span className="text-[10px] mt-1">{uploading ? 'Uploading...' : 'Upload'}</span>
                  <input type="file" accept="image/*" multiple className="hidden"
                    onChange={(e) => uploadImages(Array.from(e.target.files))} disabled={uploading} />
                </label>
              )}
            </div>
            <p className="text-xs text-gray-400 mt-2">Max 6 images. First image is the cover.</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader><CardTitle>Visibility</CardTitle></CardHeader>
          <CardContent className="flex flex-wrap gap-6">
            {[['featured', 'Featured'], ['isNew', 'New Arrival'], ['isActive', 'Active (visible in store)']].map(([key, labelText]) => (
              <label key={key} className="flex items-center gap-2 text-sm font-medium text-gray-700 cursor-pointer">
                <input type="checkbox" checked={form[key]} onChange={(e) => setForm({ ...form, [key]: e.target.checked })} className="accent-primary w-4 h-4" />
                {labelText}
                {key === 'featured' && form.featured && <Badge variant="default">Featured</Badge>}
              </label>
            ))}
          </CardContent>
        </Card>

        <div className="flex gap-3">
          <Button type="submit" size="lg" disabled={saving || uploading}>
            {saving ? 'Saving...' : isEdit ? 'Update Product' : 'Create Product'}
          </Button>
          <Button type="button" variant="outline" size="lg" onClick={() => navigate('/admin/products')}>
            Cancel
          </Button>
        </div>
      </form>
    </div>
  )
}
