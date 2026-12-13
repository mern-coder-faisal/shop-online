import { useCallback, useEffect, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { Users, MoreHorizontal, ShieldCheck, ShieldOff, Trash2, ShoppingCart } from 'lucide-react'
import api, { errMsg } from '../../api'
import { useStore } from '../../context/StoreContext'
import { Card } from '../../components/ui/card'
import { Badge } from '../../components/ui/badge'
import { EmptyState, formatPrice } from '../../components/ui/misc'
import { Table, TableHeader, TableBody, TableHead, TableRow, TableCell } from '../../components/ui/table'
import {
  DropdownMenu, DropdownMenuTrigger, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator,
} from '../../components/ui/dropdown-menu'
import { PageHeader, ErrorState, TableSkeleton, SearchInput, Pagination, FilterPills, fmtDate, timeAgo, useConfirm } from '../../components/admin/kit'

const LIMIT = 25
const isGuest = (u) => u.email?.endsWith('@guest.shopbd')

export default function AdminUsers() {
  const { user: me, showToast } = useStore()
  const confirm = useConfirm()
  const [params, setParams] = useSearchParams()
  const search = params.get('search') || ''
  const role = params.get('role') || ''
  const page = parseInt(params.get('page') || '1')
  const [users, setUsers] = useState([])
  const [total, setTotal] = useState(0)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(false)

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
    api.get('/admin/users', { params: { search: search || undefined, role: role || undefined, page, limit: LIMIT } })
      .then((r) => { setUsers(r.data); setTotal(parseInt(r.headers['x-total-count'] || r.data.length)) })
      .catch(() => setError(true))
      .finally(() => setLoading(false))
  }, [search, role, page])
  useEffect(load, [load])

  const setRole = (u, r) =>
    confirm.ask({
      title: r === 'admin' ? `Make ${u.name} an admin?` : `Remove admin access from ${u.name}?`,
      description: r === 'admin' ? 'Admins can see every order and change everything in the store.' : 'They will become a normal customer.',
      confirmLabel: r === 'admin' ? 'Make admin' : 'Remove access',
      danger: r !== 'admin',
      onConfirm: async () => {
        try {
          await api.put(`/admin/users/${u._id}`, { role: r })
          setUsers((l) => l.map((x) => (x._id === u._id ? { ...x, role: r } : x)))
          showToast('Role updated')
        } catch (e) { showToast(errMsg(e), 'error') }
      },
    })

  const remove = (u) =>
    confirm.ask({
      title: `Delete ${u.name}?`,
      description: 'Their account is removed. Their orders stay in Orders. This can not be undone.',
      onConfirm: async () => {
        try { await api.delete(`/admin/users/${u._id}`); showToast('Customer deleted'); load() } catch (e) { showToast(errMsg(e), 'error') }
      },
    })

  return (
    <div>
      <PageHeader title="Customers" description="Everyone with an account, including those created at checkout." />
      <Card className="overflow-hidden">
        <div className="flex flex-col gap-3 border-b border-line p-3 sm:flex-row sm:items-center sm:justify-between">
          <FilterPills value={role} onChange={(v) => setParam('role', v)} options={[{ value: '', label: 'All' }, { value: 'user', label: 'Customers' }, { value: 'admin', label: 'Admins' }]} />
          <SearchInput value={search} onChange={(v) => setParam('search', v)} placeholder="Name, email or phone" className="sm:w-72" />
        </div>
        {error ? <ErrorState message="Could not load customers." onRetry={load} /> : loading ? <TableSkeleton cols={5} /> : !users.length ? (
          <EmptyState icon={Users} title={search || role ? 'No matching people' : 'No customers yet'} />
        ) : (
          <Table>
            <TableHeader>
              <TableRow className="hover:bg-transparent">
                <TableHead>Name</TableHead>
                <TableHead className="hidden md:table-cell">Contact</TableHead>
                <TableHead className="text-right">Orders</TableHead>
                <TableHead className="hidden text-right sm:table-cell">Spent</TableHead>
                <TableHead className="hidden lg:table-cell">Joined</TableHead>
                <TableHead className="w-10" />
              </TableRow>
            </TableHeader>
            <TableBody>
              {users.map((u) => (
                <TableRow key={u._id}>
                  <TableCell>
                    <div className="flex items-center gap-3">
                      <span className="grid size-8 shrink-0 place-items-center rounded-full bg-subtle text-xs font-semibold text-ink-2">{(u.name || '?')[0]?.toUpperCase()}</span>
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5">
                          <span className="truncate font-medium">{u.name}</span>
                          {u.role === 'admin' && <Badge variant="dark">Admin</Badge>}
                          {isGuest(u) && <Badge>Guest</Badge>}
                        </div>
                        <div className="truncate text-xs text-ink-3 md:hidden">{u.phone || u.email}</div>
                      </div>
                    </div>
                  </TableCell>
                  <TableCell className="hidden md:table-cell">
                    {!isGuest(u) && <div className="text-ink-2">{u.email}</div>}
                    <div className="text-xs text-ink-3">{u.phone || '—'}</div>
                  </TableCell>
                  <TableCell className="text-right tabular-nums">
                    {u.orders > 0 ? (
                      <Link to={`/admin/orders?q=${encodeURIComponent(u.phone || '')}`} className="hover:underline">{u.orders}</Link>
                    ) : <span className="text-ink-3">0</span>}
                    {u.lastOrder && <div className="text-xs text-ink-3">{timeAgo(u.lastOrder)}</div>}
                  </TableCell>
                  <TableCell className="hidden text-right font-medium tabular-nums sm:table-cell">{formatPrice(u.spent)}</TableCell>
                  <TableCell className="hidden text-ink-2 lg:table-cell">{fmtDate(u.createdAt)}</TableCell>
                  <TableCell>
                    {u._id !== me?.id && u._id !== me?._id && (
                      <DropdownMenu>
                        <DropdownMenuTrigger className="grid size-8 place-items-center rounded-lg text-ink-3 hover:bg-subtle hover:text-ink" aria-label="Actions"><MoreHorizontal className="size-4" /></DropdownMenuTrigger>
                        <DropdownMenuContent align="end">
                          {u.phone && <DropdownMenuItem asChild><Link to={`/admin/orders?q=${encodeURIComponent(u.phone)}`}><ShoppingCart /> View orders</Link></DropdownMenuItem>}
                          {u.role === 'admin'
                            ? <DropdownMenuItem onSelect={() => setRole(u, 'user')}><ShieldOff /> Remove admin</DropdownMenuItem>
                            : <DropdownMenuItem onSelect={() => setRole(u, 'admin')}><ShieldCheck /> Make admin</DropdownMenuItem>}
                          <DropdownMenuSeparator />
                          <DropdownMenuItem onSelect={() => remove(u)} className="text-danger focus:text-danger [&_svg]:text-danger"><Trash2 /> Delete</DropdownMenuItem>
                        </DropdownMenuContent>
                      </DropdownMenu>
                    )}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}
        <Pagination page={page} pages={Math.max(1, Math.ceil(total / LIMIT))} total={total} onPage={(p) => setParam('page', String(p))} label="people" />
      </Card>
      {confirm.element}
    </div>
  )
}
