import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { Search, Plus, Pencil, Trash2 } from 'lucide-react'
import api, { imgUrl } from '../../api'
import { Card, CardContent } from '../../components/ui/card'
import { Button } from '../../components/ui/button'
import { Input } from '../../components/ui/input'
import { Badge } from '../../components/ui/badge'
import { Table, TableHeader, TableBody, TableHead, TableRow, TableCell } from '../../components/ui/table'

export default function AdminProducts() {
  const navigate = useNavigate()
  const [data, setData] = useState({ products: [], total: 0, pages: 1 })
  const [search, setSearch] = useState('')
  const [page, setPage] = useState(1)
  const [loading, setLoading] = useState(true)

  const load = () => {
    setLoading(true)
    api.get('/admin/products', { params: { search, page, limit: 15 } })
      .then((r) => setData(r.data))
      .finally(() => setLoading(false))
  }
  useEffect(load, [page])

  const remove = async (id) => {
    if (!confirm('Delete this product?')) return
    await api.delete(`/admin/products/${id}`)
    load()
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="relative w-full sm:w-80">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
          <Input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && load()}
            placeholder="Search products..."
            className="pl-9"
          />
        </div>
        <div className="flex gap-2">
          <Button variant="secondary" onClick={load}><Search className="h-4 w-4" /> Search</Button>
          <Button onClick={() => navigate('/admin/products/new')}><Plus className="h-4 w-4" /> Add Product</Button>
        </div>
      </div>

      <Card>
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Product</TableHead>
                <TableHead>Category</TableHead>
                <TableHead>Price</TableHead>
                <TableHead>Stock</TableHead>
                <TableHead>Sold</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {loading ? (
                <TableRow><TableCell colSpan={7} className="text-center py-10 text-gray-400">Loading...</TableCell></TableRow>
              ) : data.products.map((p) => (
                <TableRow key={p._id}>
                  <TableCell>
                    <div className="flex items-center gap-3">
                      <img src={imgUrl(p.images?.[0])} className="w-11 h-11 rounded-lg object-cover bg-gray-100" alt="" />
                      <div className="max-w-[240px]">
                        <div className="font-medium text-gray-800 truncate">{p.name}</div>
                        <div className="text-xs text-gray-400">{p.brand || 'Generic'}</div>
                      </div>
                    </div>
                  </TableCell>
                  <TableCell className="text-gray-600">{p.category?.name}</TableCell>
                  <TableCell>
                    <div className="font-semibold text-primary">৳{(p.discountPrice || p.price).toLocaleString()}</div>
                    {p.discountPrice > 0 && <div className="text-xs text-gray-400 line-through">৳{p.price.toLocaleString()}</div>}
                  </TableCell>
                  <TableCell>{p.stock}</TableCell>
                  <TableCell>{p.sold}</TableCell>
                  <TableCell>
                    <Badge variant={p.isActive ? 'success' : 'secondary'}>{p.isActive ? 'Active' : 'Hidden'}</Badge>
                  </TableCell>
                  <TableCell className="text-right">
                    <div className="flex justify-end gap-1">
                      <Button variant="ghost" size="icon" onClick={() => navigate(`/admin/products/${p._id}/edit`)}>
                        <Pencil className="h-4 w-4 text-gray-700" />
                      </Button>
                      <Button variant="ghost" size="icon" onClick={() => remove(p._id)}>
                        <Trash2 className="h-4 w-4 text-gray-700" />
                      </Button>
                    </div>
                  </TableCell>
                </TableRow>
              ))}
              {!loading && !data.products.length && (
                <TableRow><TableCell colSpan={7} className="text-center py-10 text-gray-400">No products found</TableCell></TableRow>
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      {data.pages > 1 && (
        <div className="flex gap-2 justify-center">
          {Array.from({ length: data.pages }).map((_, i) => (
            <Button key={i} variant={page === i + 1 ? 'default' : 'outline'} size="sm" onClick={() => setPage(i + 1)}>
              {i + 1}
            </Button>
          ))}
        </div>
      )}
    </div>
  )
}
