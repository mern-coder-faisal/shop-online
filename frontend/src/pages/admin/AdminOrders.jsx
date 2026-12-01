import { useEffect, useState } from 'react'
import api from '../../api'
import { Card, CardContent } from '../../components/ui/card'
import { Badge } from '../../components/ui/badge'
import { Select, SelectTrigger, SelectValue, SelectContent, SelectItem } from '../../components/ui/select'
import { Table, TableHeader, TableBody, TableHead, TableRow, TableCell } from '../../components/ui/table'
import { Trash2 } from 'lucide-react'

const STATUSES = ['pending', 'confirmed', 'processing', 'shipped', 'delivered', 'cancelled']

const statusVariant = {
  pending: 'warning', confirmed: 'default', processing: 'secondary',
  shipped: 'outline', delivered: 'success', cancelled: 'destructive',
}

export default function AdminOrders() {
  const [orders, setOrders] = useState([])
  const [filter, setFilter] = useState('all')

  const load = () => {
    api.get('/orders', { params: filter !== 'all' ? { status: filter } : {} }).then((r) => setOrders(r.data))
  }
  useEffect(load, [filter])

  const updateStatus = async (id, status) => {
    await api.patch(`/orders/${id}/status`, { status })
    load()
  }

  const remove = async (id) => {
    if (!confirm('এই অর্ডারটি delete করতে চান? Product stock ফেরত যাবে।')) return
    await api.delete(`/orders/${id}`)
    load()
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div className="text-sm text-gray-500">{orders.length} orders</div>
        <Select value={filter} onValueChange={setFilter}>
          <SelectTrigger className="w-44">
            <SelectValue placeholder="All Status" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Status</SelectItem>
            {STATUSES.map((s) => (
              <SelectItem key={s} value={s} className="capitalize">{s}</SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      <Card>
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Order</TableHead>
                <TableHead>Customer</TableHead>
                <TableHead>Items</TableHead>
                <TableHead>Total</TableHead>
                <TableHead>Payment</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Date</TableHead>
                <TableHead></TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {orders.map((o) => (
                <TableRow key={o._id}>
                  <TableCell className="font-semibold text-gray-800 whitespace-nowrap">{o.orderId}</TableCell>
                  <TableCell>
                    <div className="font-medium">{o.user?.name || 'Guest'}</div>
                    <div className="text-xs text-gray-400">{o.shippingAddress?.phone}</div>
                  </TableCell>
                  <TableCell className="max-w-[240px]">
                    <div className="text-xs text-gray-600 truncate">{o.items.map((i) => `${i.name} ×${i.qty}`).join(', ')}</div>
                    <div className="text-xs text-gray-400 mt-0.5 truncate">{o.shippingAddress?.address}, {o.shippingAddress?.city}</div>
                  </TableCell>
                  <TableCell className="font-bold text-primary whitespace-nowrap">৳{o.total.toLocaleString()}</TableCell>
                  <TableCell><Badge variant="outline" className="uppercase text-[10px]">{o.paymentMethod}</Badge></TableCell>
                  <TableCell>
                    <Select value={o.status} onValueChange={(v) => updateStatus(o._id, v)}>
                      <SelectTrigger className="w-32 h-8 text-xs">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {STATUSES.map((s) => (
                          <SelectItem key={s} value={s} className="capitalize text-xs">{s}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </TableCell>
                  <TableCell className="text-xs text-gray-400 whitespace-nowrap">{new Date(o.createdAt).toLocaleDateString('en-BD')}</TableCell>
                  <TableCell>
                    <button onClick={() => remove(o._id)} className="p-1.5 rounded-lg text-gray-300 hover:text-red-600 hover:bg-red-50 transition-colors" title="Delete order">
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </TableCell>
                </TableRow>
              ))}
              {!orders.length && <TableRow><TableCell colSpan={8} className="text-center py-10 text-gray-400">No orders</TableCell></TableRow>}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  )
}
