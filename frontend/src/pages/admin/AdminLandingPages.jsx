import { useCallback, useEffect, useState } from 'react'
import { Link, useOutletContext } from 'react-router-dom'
import { ExternalLink, Copy, Plus, Trash2, Pencil, Globe, MousePointerClick, ShoppingBag } from 'lucide-react'
import api, { errMsg } from '../../api'
import { Card } from '../../components/ui/card'
import { Button, buttonVariants } from '../../components/ui/button'
import { Input, Label, NativeSelect } from '../../components/ui/input'
import { Textarea } from '../../components/ui/textarea'
import { Sheet, SheetContent } from '../../components/ui/dialog'
import { EmptyState, formatPrice } from '../../components/ui/misc'
import { Table, TableHeader, TableBody, TableHead, TableRow, TableCell } from '../../components/ui/table'
import { PageHeader, ErrorState, TableSkeleton, useConfirm, StatusBadge, fmtDate } from '../../components/admin/kit'
import { cn } from '../../lib/utils'

const EMPTY = {
  title: '', slug: '', headline: '', subheadline: '', announcement: '', ctaText: 'অর্ডার করুন',
  description: '', offerText: '', pixelId: '', productIds: [], productOrder: [], status: 'active',
}

function LpSheet({ page, products, onClose, onSaved }) {
  const [form, setForm] = useState(EMPTY)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    if (page) {
      setForm({ ...EMPTY, ...page, productIds: (page.productIds || []).map((p) => String(p?._id || p)) })
    } else {
      setForm({ ...EMPTY, productIds: [] })
    }
    setError('')
  }, [page])

  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }))
  const toggleProduct = (id) => setForm((f) => {
    const has = f.productIds.includes(id)
    const productIds = has ? f.productIds.filter((x) => x !== id) : [...f.productIds, id]
    const productOrder = has ? (f.productOrder || []).filter((x) => String(x) !== id) : [...(f.productOrder || []), id]
    return { ...f, productIds, productOrder }
  })

  const save = async () => {
    if (!form.productIds.length) { setError('Select at least one product'); return }
    setSaving(true); setError('')
    try {
      if (page?._id) await api.put(`/admin/lp/${page._id}`, form)
      else await api.post('/admin/lp', form)
      onSaved()
      onClose()
    } catch (e) {
      setError(errMsg(e, 'Could not save landing page'))
    } finally { setSaving(false) }
  }

  const orderedIds = [...(form.productOrder?.length ? form.productOrder : form.productIds)]

  return (
    <SheetContent className="w-full overflow-y-auto sm:max-w-xl">
      <div className="flex items-center gap-2 pr-8">
        <h2 className="text-lg font-semibold">{page ? 'Edit landing page' : 'New landing page'}</h2>
      </div>
      <div className="mt-5 space-y-4">
        <div>
          <Label>Products *</Label>
          <div className="mt-1.5 max-h-56 space-y-1 overflow-y-auto rounded-lg border border-line p-2">
            {products.map((p) => (
              <label key={p._id} className="flex cursor-pointer items-center gap-2.5 rounded-lg px-2 py-1.5 hover:bg-subtle">
                <input type="checkbox" checked={form.productIds.includes(String(p._id))} onChange={() => toggleProduct(String(p._id))} className="size-4 accent-ink" />
                <img src={p.images?.[0] ? `/uploads/${p.images[0].split('/').pop()}` : ''} alt="" className="size-8 rounded object-cover" onError={(e) => { e.target.style.display = 'none' }} />
                <span className="min-w-0 flex-1 truncate text-sm">{p.name}</span>
                <span className="text-xs text-ink-3">{formatPrice(p.discountPrice > 0 ? p.discountPrice : p.price)}</span>
              </label>
            ))}
          </div>
        </div>

        {orderedIds.length > 1 && (
          <div>
            <Label>Product order on page</Label>
            <div className="mt-1.5 space-y-1">
              {orderedIds.map((id, i) => {
                const p = products.find((x) => String(x._id) === String(id))
                if (!p) return null
                return (
                  <div key={id} className="flex items-center gap-2 rounded-lg border border-line px-3 py-1.5 text-sm">
                    <span className="w-5 text-center text-xs text-ink-3">{i + 1}</span>
                    <span className="min-w-0 flex-1 truncate">{p.name}</span>
                    <button type="button" className="text-xs text-ink-3 hover:text-ink" onClick={() => setForm((f) => {
                      const order = [...(f.productOrder?.length ? f.productOrder : f.productIds)]
                      const j = order.indexOf(id)
                      ;[order[i], order[j < 0 ? i : j]] = [order[j < 0 ? i : j], order[i]]
                      const ni = order.indexOf(id)
                      if (ni > 0) { const t = order[ni - 1]; order[ni - 1] = order[ni]; order[ni] = t }
                      return { ...f, productOrder: order }
                    })}>↑</button>
                  </div>
                )
              })}
            </div>
          </div>
        )}

        <div className="grid gap-3 sm:grid-cols-2">
          <div className="sm:col-span-2"><Label htmlFor="lp-title">Title *</Label><Input id="lp-title" value={form.title} onChange={set('title')} placeholder="Campaign / product title" /></div>
          <div><Label htmlFor="lp-slug">URL slug</Label><Input id="lp-slug" value={form.slug} onChange={set('slug')} placeholder="auto-generated if empty" /></div>
          <div><Label htmlFor="lp-status">Status</Label>
            <NativeSelect id="lp-status" value={form.status} onChange={set('status')}><option value="active">Active</option><option value="disabled">Disabled</option></NativeSelect>
          </div>
          <div className="sm:col-span-2"><Label htmlFor="lp-headline">Headline</Label><Input id="lp-headline" value={form.headline} onChange={set('headline')} placeholder="Big sales headline on the page" /></div>
          <div className="sm:col-span-2"><Label htmlFor="lp-sub">Subheadline</Label><Input id="lp-sub" value={form.subheadline} onChange={set('subheadline')} /></div>
          <div className="sm:col-span-2"><Label htmlFor="lp-ann">Announcement bar</Label><Input id="lp-ann" value={form.announcement} onChange={set('announcement')} placeholder="e.g. Limited time offer — free delivery" /></div>
          <div><Label htmlFor="lp-cta">CTA button text</Label><Input id="lp-cta" value={form.ctaText} onChange={set('ctaText')} /></div>
          <div><Label htmlFor="lp-offer">Offer text</Label><Input id="lp-offer" value={form.offerText} onChange={set('offerText')} placeholder="e.g. Order now — pay on delivery" /></div>
          <div className="sm:col-span-2"><Label htmlFor="lp-desc">Campaign description</Label><Textarea id="lp-desc" rows={4} value={form.description} onChange={set('description')} placeholder="Extra sales copy shown on the page (product details always come from the product itself)" /></div>
          <div className="sm:col-span-2"><Label htmlFor="lp-pixel">Meta Pixel ID (optional)</Label><Input id="lp-pixel" value={form.pixelId} onChange={set('pixelId')} placeholder="Leave empty to use the store pixel" /></div>
        </div>

        {error && <p className="rounded-lg bg-red-50 px-3 py-2 text-xs font-medium text-red-700">{error}</p>}
        <div className="flex gap-2 pt-2">
          <Button onClick={save} loading={saving} className="flex-1">{page ? 'Save changes' : 'Create landing page'}</Button>
          <Button variant="outline" onClick={onClose}>Cancel</Button>
        </div>
      </div>
    </SheetContent>
  )
}

export default function AdminLandingPages() {
  const { showToast, site } = useOutletContext() || {}
  const [pages, setPages] = useState([])
  const [products, setProducts] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(false)
  const [sheet, setSheet] = useState(null) // null | 'new' | page obj
  const confirm = useConfirm()

  const load = useCallback(() => {
    setLoading(true); setError(false)
    Promise.all([
      api.get('/admin/lp'),
      api.get('/products?limit=500'),
    ]).then(([lp, pr]) => {
      setPages(lp.data || [])
      setProducts(pr.data?.products || pr.data || [])
    }).catch(() => setError(true)).finally(() => setLoading(false))
  }, [])
  useEffect(load, [load])

  const copy = (slug) => {
    const url = `${window.location.origin}/lp/${slug}`
    navigator.clipboard?.writeText(url).then(() => showToast?.('Link copied', 'neutral'))
  }

  const remove = (p) => confirm.ask({
    title: `Delete “${p.title}”?`,
    description: 'The public page will stop working immediately. Orders already placed are kept.',
    confirmLabel: 'Delete',
    onConfirm: async () => {
      try { await api.delete(`/admin/lp/${p._id}`); showToast?.('Landing page deleted'); load() }
      catch (e) { showToast?.(errMsg(e), 'error') }
    },
  })

  return (
    <div>
      <PageHeader
        title="Landing Pages"
        description="One-click ad pages built from your products — share the link in your Meta ads."
        actions={<Button onClick={() => setSheet('new')}><Plus /> New landing page</Button>}
      />

      {error ? <Card><ErrorState message="Could not load landing pages." onRetry={load} /></Card> : loading ? (
        <TableSkeleton cols={6} rows={6} />
      ) : !pages.length ? (
        <Card><EmptyState icon={MousePointerClick} title="No landing pages yet" text="Create one from a product or pick several products for a bundle offer." action={<Button onClick={() => setSheet('new')}><Plus /> New landing page</Button>} /></Card>
      ) : (
        <Card className="overflow-hidden">
          <Table>
            <TableHeader>
              <TableRow className="hover:bg-transparent">
                <TableHead>Page</TableHead>
                <TableHead>Products</TableHead>
                <TableHead>Type</TableHead>
                <TableHead>URL</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="text-right">Stats</TableHead>
                <TableHead className="w-40 text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {pages.map((p) => (
                <TableRow key={p._id}>
                  <TableCell>
                    <div className="font-medium">{p.title}</div>
                    <div className="text-xs text-ink-3">{fmtDate(p.createdAt, true)}</div>
                  </TableCell>
                  <TableCell>
                    <div className="flex -space-x-2">
                      {(p.productIds || []).slice(0, 4).map((pr) => (
                        <img key={pr._id || pr} src={pr.images?.[0]} alt="" className="size-8 rounded-lg border-2 border-white object-cover" onError={(e) => { e.target.style.display = 'none' }} />
                      ))}
                      {(p.productIds || []).length > 4 && <span className="grid size-8 place-items-center rounded-lg bg-subtle text-[10px] font-bold">+{p.productIds.length - 4}</span>}
                    </div>
                  </TableCell>
                  <TableCell><span className="rounded-full bg-subtle px-2 py-0.5 text-[11px] font-semibold capitalize">{p.type === 'bundle' ? 'Bundle' : 'Single'}</span></TableCell>
                  <TableCell><span className="font-mono text-xs text-ink-2">/lp/{p.slug}</span></TableCell>
                  <TableCell><StatusBadge status={p.status === 'active' ? 'confirmed' : 'cancelled'} label={p.status === 'active' ? 'Active' : 'Disabled'} /></TableCell>
                  <TableCell className="text-right text-xs text-ink-3">
                    <div className="flex items-center justify-end gap-1"><Globe className="size-3" />{p.stats?.views || 0} views</div>
                    <div className="flex items-center justify-end gap-1"><ShoppingBag className="size-3" />{p.stats?.orders || 0} orders · {formatPrice(p.stats?.revenue || 0)}</div>
                  </TableCell>
                  <TableCell>
                    <div className="flex justify-end gap-1">
                      <Button variant="ghost" size="icon" onClick={() => window.open(`/lp/${p.slug}`, '_blank')} aria-label="Preview"><ExternalLink /></Button>
                      <Button variant="ghost" size="icon" onClick={() => copy(p.slug)} aria-label="Copy link"><Copy /></Button>
                      <Button variant="ghost" size="icon" onClick={() => setSheet(p)} aria-label="Edit"><Pencil /></Button>
                      <Button variant="ghost" size="icon" onClick={() => remove(p)} aria-label="Delete" className="text-danger hover:text-danger"><Trash2 /></Button>
                    </div>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </Card>
      )}

      <Sheet open={!!sheet} onOpenChange={(o) => !o && setSheet(null)}>
        {sheet && (
          <LpSheet
            page={sheet === 'new' ? null : sheet}
            products={products}
            onClose={() => setSheet(null)}
            onSaved={() => { showToast?.(sheet === 'new' ? 'Landing page created' : 'Landing page saved'); load() }}
          />
        )}
      </Sheet>
      {confirm.element}
    </div>
  )
}
