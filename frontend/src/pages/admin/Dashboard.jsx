import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
  BarChart, Bar, PieChart, Pie, Cell, Legend,
} from 'recharts'
import { Wallet, ShoppingCart, Package, Users, ArrowUpRight, ArrowDownRight } from 'lucide-react'
import api from '../../api'
import { Card, CardContent, CardHeader, CardTitle } from '../../components/ui/card'
import { Badge } from '../../components/ui/badge'
import { cn } from '../../lib/utils'

const PIE_COLORS = ['#111827', '#374151', '#6b7280', '#9ca3af', '#d1d5db', '#e5e7eb']

function StatCard({ icon: Icon, label, value, sub, trend, color }) {
  return (
    <Card>
      <CardContent className="p-5">
        <div className="flex items-start justify-between">
          <div className={cn('w-11 h-11 rounded-xl flex items-center justify-center', color)}>
            <Icon className="h-5 w-5" />
          </div>
          {trend != null && (
            <Badge variant={trend >= 0 ? 'success' : 'destructive'} className="gap-1">
              {trend >= 0 ? <ArrowUpRight className="h-3 w-3" /> : <ArrowDownRight className="h-3 w-3" />}
              {Math.abs(trend)}%
            </Badge>
          )}
        </div>
        <div className="mt-3">
          <div className="text-sm text-gray-500">{label}</div>
          <div className="text-2xl font-extrabold text-gray-900 mt-0.5">{value}</div>
          {sub && <div className="text-xs text-gray-400 mt-1">{sub}</div>}
        </div>
      </CardContent>
    </Card>
  )
}

export default function Dashboard() {
  const [stats, setStats] = useState(null)
  const [charts, setCharts] = useState(null)

  useEffect(() => {
    api.get('/admin/stats').then((r) => setStats(r.data))
    api.get('/admin/charts').then((r) => setCharts(r.data))
  }, [])

  if (!stats || !charts) return <div className="text-gray-400 py-10 text-center">Loading dashboard...</div>

  const statusMap = Object.fromEntries(stats.orderStatus.map((s) => [s._id, s.count]))
  const monthlyData = charts.monthly.map((m) => ({
    month: m._id,
    revenue: m.revenue,
    orders: m.orders,
  }))
  const statusData = Object.entries(statusMap).map(([name, value]) => ({ name, value }))

  return (
    <div className="space-y-6">
      {/* Stat cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <StatCard icon={Wallet} label="Total Revenue" value={`৳${stats.revenue.toLocaleString()}`} sub="All time sales" trend={12} color="bg-gray-100 text-gray-900" />
        <StatCard icon={ShoppingCart} label="Total Orders" value={stats.orders} sub={`${statusMap.pending || 0} pending`} trend={8} color="bg-gray-100 text-gray-700" />
        <StatCard icon={Package} label="Products" value={stats.products} sub={`${stats.categories} categories`} trend={-2} color="bg-gray-100 text-gray-800" />
        <StatCard icon={Users} label="Customers" value={stats.users} sub="Registered users" trend={15} color="bg-gray-100 text-gray-700" />
      </div>

      {/* Charts row */}
      <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
        {/* Revenue + orders area chart */}
        <Card className="xl:col-span-2">
          <CardHeader className="flex-row items-center justify-between">
            <CardTitle>Revenue & Orders (Last 6 Months)</CardTitle>
            <Badge variant="secondary">Live data</Badge>
          </CardHeader>
          <CardContent>
            {monthlyData.length === 0 ? (
              <div className="h-64 flex items-center justify-center text-gray-400 text-sm">
                No order data yet — place a test order to see charts!
              </div>
            ) : (
              <ResponsiveContainer width="100%" height={260}>
                <AreaChart data={monthlyData} margin={{ top: 5, right: 10, left: -10, bottom: 0 }}>
                  <defs>
                    <linearGradient id="rev" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="#111827" stopOpacity={0.35} />
                      <stop offset="100%" stopColor="#111827" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
                  <XAxis dataKey="month" tick={{ fontSize: 12, fill: '#9ca3af' }} />
                  <YAxis yAxisId="left" tick={{ fontSize: 12, fill: '#9ca3af' }} />
                  <YAxis yAxisId="right" orientation="right" tick={{ fontSize: 12, fill: '#9ca3af' }} />
                  <Tooltip
                    contentStyle={{ borderRadius: 12, border: '1px solid #e5e7eb', fontSize: 13 }}
                    formatter={(v, name) => [name === 'revenue' ? `৳${v.toLocaleString()}` : v, name === 'revenue' ? 'Revenue' : 'Orders']}
                  />
                  <Area yAxisId="left" type="monotone" dataKey="revenue" stroke="#111827" strokeWidth={2} fill="url(#rev)" name="revenue" />
                  <Area yAxisId="right" type="monotone" dataKey="orders" stroke="#6b7280" strokeWidth={2} fill="none" name="orders" />
                </AreaChart>
              </ResponsiveContainer>
            )}
          </CardContent>
        </Card>

        {/* Orders by status donut */}
        <Card>
          <CardHeader>
            <CardTitle>Orders by Status</CardTitle>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={200}>
              <PieChart>
                <Pie data={statusData} dataKey="value" nameKey="name" innerRadius={55} outerRadius={80} paddingAngle={3}>
                  {statusData.map((_, i) => (
                    <Cell key={i} fill={PIE_COLORS[i % PIE_COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip contentStyle={{ borderRadius: 12, fontSize: 13 }} />
              </PieChart>
            </ResponsiveContainer>
            <div className="grid grid-cols-2 gap-2 mt-2">
              {statusData.map((s, i) => (
                <div key={s.name} className="flex items-center gap-2 text-xs text-gray-600">
                  <span className="w-2.5 h-2.5 rounded-full" style={{ background: PIE_COLORS[i % PIE_COLORS.length] }} />
                  <span className="capitalize">{s.name}</span>
                  <span className="ml-auto font-semibold">{s.value}</span>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Bottom row */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Top products */}
        <Card>
          <CardHeader className="flex-row items-center justify-between">
            <CardTitle>Top Selling Products</CardTitle>
            <Link to="/admin/products" className="text-xs text-primary font-semibold hover:underline">View all</Link>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              {charts.topProducts.map((p, i) => (
                <div key={p._id} className="flex items-center gap-3">
                  <div className="w-8 h-8 rounded-lg bg-gray-100 flex items-center justify-center text-sm font-bold text-gray-500">
                    {i + 1}
                  </div>
                  <img src={p.images?.[0]} alt="" className="w-10 h-10 rounded-lg object-cover bg-gray-100" />
                  <div className="flex-1 min-w-0">
                    <div className="text-sm font-medium text-gray-800 truncate">{p.name}</div>
                    <div className="text-xs text-gray-400">{p.sold} sold</div>
                  </div>
                  <div className="text-sm font-bold text-primary">৳{(p.discountPrice || p.price || 0).toLocaleString()}</div>
                </div>
              ))}
              {!charts.topProducts.length && <div className="text-sm text-gray-400 text-center py-6">No products</div>}
            </div>
          </CardContent>
        </Card>

        {/* Category bar chart */}
        <Card>
          <CardHeader>
            <CardTitle>Products per Category</CardTitle>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={230}>
              <BarChart data={charts.categoryData} layout="vertical" margin={{ left: 10, right: 20 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" horizontal={false} />
                <XAxis type="number" tick={{ fontSize: 12, fill: '#9ca3af' }} allowDecimals={false} />
                <YAxis type="category" dataKey="name" width={110} tick={{ fontSize: 11, fill: '#6b7280' }} />
                <Tooltip contentStyle={{ borderRadius: 12, fontSize: 13 }} cursor={{ fill: '#f9fafb' }} />
                <Bar dataKey="value" name="Products" fill="#111827" radius={[0, 6, 6, 0]} barSize={18} />
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
      </div>

      {/* Recent orders table */}
      <Card>
        <CardHeader className="flex-row items-center justify-between">
          <CardTitle>Recent Orders</CardTitle>
          <Link to="/admin/orders" className="text-xs text-primary font-semibold hover:underline">View all</Link>
        </CardHeader>
        <CardContent>
          <div className="overflow-x-auto -mx-5 px-5">
            <table className="w-full text-sm min-w-[640px]">
              <thead>
                <tr className="text-left text-xs text-gray-400 uppercase border-b border-gray-100">
                  <th className="pb-3 pr-4">Order ID</th>
                  <th className="pb-3 pr-4">Customer</th>
                  <th className="pb-3 pr-4">Items</th>
                  <th className="pb-3 pr-4">Total</th>
                  <th className="pb-3 pr-4">Payment</th>
                  <th className="pb-3">Status</th>
                </tr>
              </thead>
              <tbody>
                {stats.recentOrders.length === 0 && (
                  <tr><td colSpan={6} className="py-8 text-center text-gray-400">No orders yet — place a test order!</td></tr>
                )}
                {stats.recentOrders.map((o) => (
                  <tr key={o._id} className="border-b border-gray-50 last:border-0 hover:bg-gray-50/60">
                    <td className="py-3 pr-4 font-semibold text-gray-800 whitespace-nowrap">{o.orderId}</td>
                    <td className="py-3 pr-4 text-gray-600">{o.user?.name || 'Guest'}</td>
                    <td className="py-3 pr-4 text-gray-500">{o.items?.length || 0} items</td>
                    <td className="py-3 pr-4 font-bold text-primary whitespace-nowrap">৳{o.total?.toLocaleString()}</td>
                    <td className="py-3 pr-4 text-xs uppercase text-gray-500">{o.paymentMethod}</td>
                    <td className="py-3">
                      <Badge variant={o.status === 'delivered' ? 'success' : o.status === 'cancelled' ? 'destructive' : o.status === 'pending' ? 'warning' : 'secondary'} className="capitalize">
                        {o.status}
                      </Badge>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
