import { useCallback, useEffect, useState } from 'react'
import { Link, useOutletContext } from 'react-router-dom'
import { ExternalLink, Copy, Plus, Trash2, Pencil, Globe, MousePointerClick, ShoppingBag } from 'lucide-react'
import api, { imgUrl, errMsg } from '../../api'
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

function LpSheet({ page, onClose, onSaved }) {
  const [form, setForm] = useState(EMPTY)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [prodQuery, setProdQuery] = useState('')
  const [results, setResults] = useState([])
  const [searching, setSearching] = useState(false)
  const [picked, setPicked] = useState({}) // id -> product snapshot for display

  useEffect(() => {
    if (page) {
      setForm({ ...EMPTY, ...page, productIds: (page.productIds || []).map((p) => String(p?._id || p)) })
      const map = {}
      ;(page.productIds || []).forEach((p) => { if (p?._id) map[String(p._id)] = p })
      setPicked(map)
    } else {
      setForm({ ...EMPTY, productIds: [] })
      setPicked({})
    }
    setError('')
  }, [page])

  // Debounced product search — the full catalogue is never listed.
  useEffect(() => {
    const q = prodQuery.trim()
    if (q.length < 2) { setResults([]); return }
    setSearching(true)
    const t = setTimeout(() => {
      api.get(`/products?search=${encodeURIComponent(q)}&limit=8`)
        .then((r) => setResults(r.data?.products || r.data || []))
        .catch(() => setResults([]))
        .finally(() => setSearching(false))
    }, 300)
    return () => clearTimeout(t)
  }, [prodQuery])

  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }))
  const addProduct = (p) => {
    const id = String(p._id)
    if (form.productIds.includes(id)) return
    setForm((f) => ({
      ...f,
      productIds: [...f.productIds, id],
      productOrder: [...(f.productOrder?.length ? f.productOrder : f.productIds), id],
    }))
    setPicked((s) => ({ ...s, [id]: p }))
    setProdQuery('')
    setResults([])
  }
  const removeProduct = (id) => {
    setForm((f) => ({
      ...f,
      productIds: f.productIds.filter((x) => x !== id),
      productOrder: (f.productOrder || []).filter((x) => String(x) !== id),
    }))
    setPicked((s) => { const n = { ...s }; delete n[id]; return n })
  }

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

  return (
    <SheetContent title={page ? 'Edit landing page' : 'New landing page'} className="sm:max-w-xl">
      <div className="flex-1 space-y-4 overflow-y-auto px-5 py-5">
        <div>
          <Label>Products *</Label>
          <div className="relative mt-1.5">
            <Input
              value={prodQuery}
              onChange={(e) => setProdQuery(e.target.value)}
              placeholder="Search product by name…"
            />
            {(results.length > 0 || searching) && (
              <div className="absolute inset-x-0 top-full z-20 mt-1 max-h-56 overflow-y-auto rounded-lg border border-line bg-surface shadow-pop">
                {searching && <div className="px-3 py-2 text-xs text-ink-3">Searching…</div>}
                {!searching && results.map((p) => {
                  const added = form.productIds.includes(String(p._id))
                  return (
                    <button
                      key={p._id}
                      type="button"
                      disabled={added}
                      onClick={() => addProduct(p)}
                      className="flex w-full items-center gap-2.5 px-3 py-2 text-left hover:bg-subtle disabled:opacity-50"
                    >
                      <img src={imgUrl(p.images?.[0], 64)} alt="" className="size-9 shrink-0 rounded-md object-cover" />
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-sm font-medium">{p.name}</span>
                        <span className="block text-xs text-ink-3">{formatPrice(p.discountPrice > 0 ? p.discountPrice : p.price)}</span>
                      </span>
                      <span className="shrink-0 text-xs font-semibold text-primary">{added ? 'Added ✓' : '+ Add'}</span>
                    </button>
                  )
                })}
              </div>
            )}
          </div>

          {form.productIds.length > 0 && (
            <div className="mt-2 space-y-1.5">
              {form.productIds.map((id, i) => {
                const p = picked[id]
                return (
                  <div key={id} className="flex items-center gap-2.5 rounded-lg border border-line bg-subtle/40 px-2.5 py-2">
                    <span className="w-4 shrink-0 text-center text-xs font-bold text-ink-3">{i + 1}</span>
                    {p?.images?.[0] && <img src={imgUrl(p.images[0], 64)} alt="" className="size-9 shrink-0 rounded-md object-cover" />}
                    <span className="min-w-0 flex-1 truncate text-sm font-medium">{p?.name || 'Product'}</span>
                    {form.productIds.length > 1 && (
                      <>
                        <button type="button" className="text-xs text-ink-3 hover:text-ink disabled:opacity-30" disabled={i === 0}
                          onClick={() => setForm((f) => {
                            const order = [...(f.productOrder?.length ? f.productOrder : f.productIds)]
                            const j = order.indexOf(id)
                            if (j > 0) { const t = order[j - 1]; order[j - 1] = order[j]; order[j] = t }
                            return { ...f, productOrder: order }
                          })}>↑</button>
                        <button type="button" className="text-xs text-ink-3 hover:text-ink disabled:opacity-30" disabled={i === form.productIds.length - 1}
                          onClick={() => setForm((f) => {
                            const order = [...(f.productOrder?.length ? f.productOrder : f.productIds)]
                            const j = order.indexOf(id)
                            if (j >= 0 && j < order.length - 1) { const t = order[j + 1]; order[j + 1] = order[j]; order[j] = t }
                            return { ...f, productOrder: order }
                          })}>↓</button>
                      </>
                    )}
                    <button type="button" onClick={() => removeProduct(id)} className="grid size-6 shrink-0 place-items-center rounded text-ink-3 hover:bg-danger-soft hover:text-danger" aria-label="Remove product"><Trash2 className="size-3.5" /></button>
                  </div>
                )
              })}
              <p className="text-[11px] text-ink-3">↑↓ buttons set the display order on the page.</p>
            </div>
          )}
        </div>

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
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(false)
  const [sheet, setSheet] = useState(null) // null | 'new' | page obj
  const confirm = useConfirm()

  const load = useCallback(() => {
    setLoading(true); setError(false)
    api.get('/admin/lp')
      .then((lp) => setPages(lp.data || []))
      .catch(() => setError(true)).finally(() => setLoading(false))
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
            onClose={() => setSheet(null)}
            onSaved={() => { showToast?.(sheet === 'new' ? 'Landing page created' : 'Landing page saved'); load() }}
          />
        )}
      </Sheet>
      {confirm.element}
    </div>
  )
}
