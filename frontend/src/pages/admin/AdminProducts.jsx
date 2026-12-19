import { useCallback, useEffect, useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { Plus, Package, MoreHorizontal, Pencil, Trash2, ExternalLink, Star, MousePointerClick } from 'lucide-react'
import api, { imgUrl, errMsg } from '../../api'
import { useStore } from '../../context/StoreContext'
import { Card } from '../../components/ui/card'
import { Button, buttonVariants } from '../../components/ui/button'
import { Badge } from '../../components/ui/badge'
import { NativeSelect } from '../../components/ui/input'
import { EmptyState, Switch, Tooltip, formatPrice } from '../../components/ui/misc'
import { Table, TableHeader, TableBody, TableHead, TableRow, TableCell } from '../../components/ui/table'
import {
  DropdownMenu, DropdownMenuTrigger, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator,
} from '../../components/ui/dropdown-menu'
import { PageHeader, ErrorState, TableSkeleton, SearchInput, Pagination, Checkbox, useConfirm } from '../../components/admin/kit'
import { cn } from '../../lib/utils'

const LIMIT = 20

function StockCell({ stock }) {
  if (stock <= 0) return <Badge variant="danger">Out of stock</Badge>
  if (stock <= 5) return <span className="text-warning tabular-nums">{stock} left</span>
  return <span className="tabular-nums text-ink-2">{stock}</span>
}

export default function AdminProducts() {
  const [params, setParams] = useSearchParams()
  const navigate = useNavigate()
  const { showToast } = useStore()
  const confirm = useConfirm()
  const search = params.get('search') || ''
  const category = params.get('category') || ''
  const status = params.get('status') || ''
  const stock = params.get('stock') || ''
  const sort = params.get('sort') || 'newest'
  const page = parseInt(params.get('page') || '1')

  const [data, setData] = useState({ products: [], total: 0, pages: 1 })
  const [cats, setCats] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(false)
  const [sel, setSel] = useState(new Set())

  const setParam = (k, v) => {
    const n = new URLSearchParams(params)
    if (v) n.set(k, v)
    else n.delete(k)
    if (k !== 'page') n.delete('page')
    setParams(n, { replace: k === 'search' })
  }

  const load = useCallback(() => {
    setLoading(true)
    setError(false)
    api.get('/admin/products', { params: { search: search || undefined, category: category || undefined, status: status || undefined, stock: stock || undefined, sort, page, limit: LIMIT } })
      .then((r) => { setData(r.data); setSel(new Set()) })
      .catch(() => setError(true))
      .finally(() => setLoading(false))
  }, [search, category, status, stock, sort, page])
  useEffect(load, [load])
  useEffect(() => { api.get('/admin/categories').then((r) => setCats(r.data)).catch(() => {}) }, [])

  const patch = async (p, body) => {
    setData((d) => ({ ...d, products: d.products.map((x) => (x._id === p._id ? { ...x, ...body } : x)) }))
    try {
      await api.put(`/admin/products/${p._id}`, body)
    } catch (e) {
      setData((d) => ({ ...d, products: d.products.map((x) => (x._id === p._id ? p : x)) }))
      showToast(errMsg(e), 'error')
    }
  }

  const bulk = async (action) => {
    const ids = [...sel]
    try {
      const { data: r } = await api.post('/admin/products/bulk', { ids, action })
      showToast(`${r.count} product${r.count === 1 ? '' : 's'} updated`)
      load()
    } catch (e) {
      showToast(errMsg(e), 'error')
    }
  }

  const askDelete = (ids, name) =>
    confirm.ask({
      title: ids.length === 1 ? `Delete “${name}”?` : `Delete ${ids.length} products?`,
      description: 'Deleted products disappear from the store. Past orders keep their details. Consider hiding instead.',
      confirmLabel: 'Delete',
      onConfirm: async () => {
        try {
          if (ids.length === 1) await api.delete(`/admin/products/${ids[0]}`)
          else await api.post('/admin/products/bulk', { ids, action: 'delete' })
          showToast(ids.length === 1 ? 'Product deleted' : `${ids.length} products deleted`)
          load()
        } catch (e) {
          showToast(errMsg(e), 'error')
        }
      },
    })

  // One-click landing page for a product — reuses an existing one if present.
  const enableLp = async (productId) => {
    try {
      const { data } = await api.post(`/admin/lp/from-product/${productId}`)
      const url = `${window.location.origin}/lp/${data.page.slug}`
      showToast(data.created ? 'Landing page created' : 'Landing page already exists')
      window.open(url, '_blank')
    } catch (e) {
      showToast(errMsg(e, 'Could not create landing page'), 'error')
    }
  }

  // Bulk: one combined landing page for all selected products.
  const createBundleLp = async () => {
    try {
      const { data } = await api.post('/admin/lp', {
        productIds: [...sel],
        title: `${sel.size} products offer`,
      })
      showToast('Bundle landing page created')
      setSel(new Set())
      window.open(`${window.location.origin}/lp/${data.slug}`, '_blank')
    } catch (e) {
      showToast(errMsg(e, 'Could not create landing page'), 'error')
    }
  }

  const products = data.products
  const allSel = products.length > 0 && products.every((p) => sel.has(p._id))
  const someSel = sel.size > 0 && !allSel
  const toggleAll = () => setSel(allSel ? new Set() : new Set(products.map((p) => p._id)))
  const toggle = (id) => setSel((s) => { const n = new Set(s); if (n.has(id)) n.delete(id); else n.add(id); return n })
  const filtered = search || category || status || stock

  return (
    <div>
      <PageHeader
        title="Products"
        description="Everything you sell, in one place."
        actions={<Link to="/admin/products/new" className={buttonVariants({ size: 'md' })}><Plus /> Add product</Link>}
      />

      <Card className="overflow-hidden">
        <div className="flex flex-col gap-2 border-b border-line p-3 md:flex-row md:items-center">
          <SearchInput value={search} onChange={(v) => setParam('search', v)} placeholder="Search name, brand or SKU" className="md:w-72" />
          <div className="grid grid-cols-2 gap-2 sm:flex md:ml-auto">
            {[
              ['category', category, [['', 'All categories'], ...cats.map((c) => [c._id, c.name])]],
              ['status', status, [['', 'Any status'], ['active', 'Visible'], ['inactive', 'Hidden']]],
              ['stock', stock, [['', 'Any stock'], ['low', 'Low stock'], ['out', 'Out of stock']]],
              ['sort', sort, [['newest', 'Newest'], ['oldest', 'Oldest'], ['name', 'Name A–Z'], ['price_asc', 'Price low–high'], ['price_desc', 'Price high–low'], ['stock', 'Stock low–high'], ['sold', 'Best selling']]],
            ].map(([key, val, opts]) => (
              <NativeSelect key={key} value={val} onChange={(e) => setParam(key, e.target.value)} className="h-9 rounded-lg text-sm sm:w-40" aria-label={key}>
                {opts.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
              </NativeSelect>
            ))}
          </div>
        </div>

        {sel.size > 0 && (
          <div className="flex flex-wrap items-center gap-2 border-b border-line bg-subtle/60 px-4 py-2 text-sm">
            <span className="mr-2 font-medium tabular-nums">{sel.size} selected</span>
            <Button size="sm" variant="outline" onClick={() => bulk('activate')}>Show</Button>
            <Button size="sm" variant="outline" onClick={() => bulk('deactivate')}>Hide</Button>
            <Button size="sm" variant="outline" onClick={() => bulk('feature')}>Feature</Button>
            <Button size="sm" variant="outline" onClick={() => bulk('unfeature')}>Unfeature</Button>
            <Button size="sm" variant="outline" onClick={createBundleLp}><MousePointerClick /> Landing page</Button>
            <Button size="sm" variant="danger-ghost" onClick={() => askDelete([...sel])}><Trash2 /> Delete</Button>
            <button onClick={() => setSel(new Set())} className="ml-auto text-[13px] text-ink-3 hover:text-ink">Clear</button>
          </div>
        )}

        {error ? (
          <ErrorState message="Could not load products." onRetry={load} />
        ) : loading ? (
          <TableSkeleton cols={6} rows={8} />
        ) : !products.length ? (
          <EmptyState
            icon={Package}
            title={filtered ? 'No matching products' : 'No products yet'}
            text={filtered ? 'Try different filters.' : 'Add your first product to start selling.'}
            action={!filtered && <Link to="/admin/products/new" className={buttonVariants()}><Plus /> Add product</Link>}
          />
        ) : (
          <Table>
            <TableHeader>
              <TableRow className="hover:bg-transparent">
                <TableHead className="w-10 pr-0"><Checkbox checked={allSel ? true : someSel ? 'indeterminate' : false} onCheckedChange={toggleAll} aria-label="Select all" /></TableHead>
                <TableHead>Product</TableHead>
                <TableHead className="hidden lg:table-cell">Category</TableHead>
                <TableHead className="text-right">Price</TableHead>
                <TableHead className="hidden sm:table-cell">Stock</TableHead>
                <TableHead className="hidden md:table-cell">Sold</TableHead>
                <TableHead className="hidden sm:table-cell">Visible</TableHead>
                <TableHead className="w-10" />
              </TableRow>
            </TableHeader>
            <TableBody>
              {products.map((p) => (
                <TableRow key={p._id} data-state={sel.has(p._id) ? 'selected' : undefined}>
                  <TableCell className="pr-0"><Checkbox checked={sel.has(p._id)} onCheckedChange={() => toggle(p._id)} aria-label={`Select ${p.name}`} /></TableCell>
                  <TableCell className="max-w-[340px]">
                    <Link to={`/admin/products/${p._id}/edit`} className="flex items-center gap-3">
                      <img src={imgUrl(p.images?.[0], 80)} alt="" className="size-10 shrink-0 rounded-lg bg-subtle object-cover" />
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5">
                          <span className="truncate font-medium hover:underline">{p.name}</span>
                          {p.featured && <Tooltip content="Featured"><Star className="size-3.5 shrink-0 fill-primary text-primary" /></Tooltip>}
                        </div>
                        <div className="truncate text-xs text-ink-3">{[p.brand, p.sku].filter(Boolean).join(' · ') || '—'}</div>
                      </div>
                    </Link>
                  </TableCell>
                  <TableCell className="hidden text-ink-2 lg:table-cell">
                    {p.category?.parent ? `${p.category.parent.name} › ${p.category.name}` : p.category?.name || '—'}
                  </TableCell>
                  <TableCell className="text-right tabular-nums">
                    {p.discountPrice > 0 ? (
                      <>
                        <div className="font-medium">{formatPrice(p.discountPrice)}</div>
                        <div className="text-xs text-ink-3 line-through">{formatPrice(p.price)}</div>
                      </>
                    ) : (
                      <div className="font-medium">{formatPrice(p.price)}</div>
                    )}
                  </TableCell>
                  <TableCell className="hidden sm:table-cell"><StockCell stock={p.stock} /></TableCell>
                  <TableCell className="hidden text-ink-2 tabular-nums md:table-cell">{p.sold || 0}</TableCell>
                  <TableCell className="hidden sm:table-cell">
                    <Switch checked={p.isActive} onCheckedChange={(v) => patch(p, { isActive: v })} aria-label={`Show ${p.name} in store`} />
                  </TableCell>
                  <TableCell>
                    <DropdownMenu>
                      <DropdownMenuTrigger className="grid size-8 place-items-center rounded-lg text-ink-3 hover:bg-subtle hover:text-ink" aria-label="Actions"><MoreHorizontal className="size-4" /></DropdownMenuTrigger>
                      <DropdownMenuContent align="end">
                        <DropdownMenuItem onSelect={() => navigate(`/admin/products/${p._id}/edit`)}><Pencil /> Edit</DropdownMenuItem>
                        <DropdownMenuItem onSelect={() => patch(p, { featured: !p.featured })}><Star /> {p.featured ? 'Unfeature' : 'Feature'}</DropdownMenuItem>
                        <DropdownMenuItem onSelect={() => patch(p, { isActive: !p.isActive })} className="sm:hidden">{p.isActive ? 'Hide from store' : 'Show in store'}</DropdownMenuItem>
                        <DropdownMenuItem onSelect={() => window.open(`/product/${p.slug}`, '_blank')}><ExternalLink /> View in store</DropdownMenuItem>
                        <DropdownMenuItem onSelect={() => enableLp(p._id)}><MousePointerClick /> Landing page</DropdownMenuItem>
                        <DropdownMenuSeparator />
                        <DropdownMenuItem onSelect={() => askDelete([p._id], p.name)} className={cn('text-danger focus:text-danger [&_svg]:text-danger')}><Trash2 /> Delete</DropdownMenuItem>
                      </DropdownMenuContent>
                    </DropdownMenu>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}
        <Pagination page={page} pages={data.pages || 1} total={data.total} onPage={(p) => setParam('page', String(p))} label="products" />
      </Card>
      {confirm.element}
    </div>
  )
}
