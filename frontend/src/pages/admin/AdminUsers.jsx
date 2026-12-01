import { useEffect, useState } from 'react'
import { Trash2 } from 'lucide-react'
import api from '../../api'
import { Card, CardContent } from '../../components/ui/card'
import { Button } from '../../components/ui/button'
import { Badge } from '../../components/ui/badge'
import { Select, SelectTrigger, SelectValue, SelectContent, SelectItem } from '../../components/ui/select'
import { Table, TableHeader, TableBody, TableHead, TableRow, TableCell } from '../../components/ui/table'

export default function AdminUsers() {
  const [users, setUsers] = useState([])

  const load = () => api.get('/admin/users').then((r) => setUsers(r.data))
  useEffect(() => { load() }, [])

  const changeRole = async (id, role) => {
    await api.put(`/admin/users/${id}`, { role })
    load()
  }
  const remove = async (id) => {
    if (!confirm('Delete this user?')) return
    try {
      await api.delete(`/admin/users/${id}`)
      load()
    } catch (err) {
      alert(err.response?.data?.message || 'Delete failed')
    }
  }

  return (
    <Card>
      <CardContent className="p-0">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Name</TableHead>
              <TableHead>Email</TableHead>
              <TableHead>Phone</TableHead>
              <TableHead>Role</TableHead>
              <TableHead>Joined</TableHead>
              <TableHead className="text-right">Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {users.map((u) => (
              <TableRow key={u._id}>
                <TableCell>
                  <div className="flex items-center gap-2.5">
                    <div className="w-8 h-8 rounded-full bg-primary/10 text-primary flex items-center justify-center font-bold text-xs">
                      {u.name?.[0]?.toUpperCase()}
                    </div>
                    <span className="font-medium">{u.name}</span>
                  </div>
                </TableCell>
                <TableCell className="text-gray-600">{u.email}</TableCell>
                <TableCell className="text-gray-600">{u.phone || '—'}</TableCell>
                <TableCell>
                  <Select value={u.role} onValueChange={(v) => changeRole(u._id, v)}>
                    <SelectTrigger className="w-28 h-8 text-xs">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="user" className="text-xs">user</SelectItem>
                      <SelectItem value="admin" className="text-xs">admin</SelectItem>
                    </SelectContent>
                  </Select>
                </TableCell>
                <TableCell className="text-xs text-gray-400">{new Date(u.createdAt).toLocaleDateString('en-BD')}</TableCell>
                <TableCell className="text-right">
                  {u.role === 'user' && (
                    <Button variant="ghost" size="icon" onClick={() => remove(u._id)}>
                      <Trash2 className="h-4 w-4 text-gray-700" />
                    </Button>
                  )}
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </CardContent>
    </Card>
  )
}
