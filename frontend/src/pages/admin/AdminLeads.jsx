import { useEffect, useState } from 'react'
import api, { imgUrl } from '../../api'
import { Badge } from '../../components/ui/badge'
import { Button } from '../../components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '../../components/ui/card'
import { Trash2, Phone, FileText, CheckCircle2, Clock } from 'lucide-react'

export default function AdminLeads() {
  const [leads, setLeads] = useState([])
  const [filter, setFilter] = useState('')

  const load = () => api.get('/leads', { params: filter ? { status: filter } : {} }).then((r) => setLeads(r.data)).catch(() => {})
  useEffect(() => { load() }, [filter])

  const remove = async (id) => {
    if (!confirm('Delete this lead?')) return
    await api.delete(`/leads/${id}`)
    load()
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h1 className="text-xl font-extrabold">Leads / Abandoned Carts</h1>
        <div className="flex gap-2">
          {['', 'new', 'ordered'].map((s) => (
            <button key={s} onClick={() => setFilter(s)}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold ${filter === s ? 'bg-gray-900 text-white' : 'bg-white border border-gray-200 text-gray-600'}`}>
              {s || 'All'}
            </button>
          ))}
        </div>
      </div>

      <div className="grid gap-3">
        {leads.length === 0 && <div className="text-center py-16 text-gray-400">কোনো lead পাওয়া যায়নি</div>}
        {leads.map((l) => (
          <Card key={l._id} className="border-gray-200">
            <CardContent className="p-4">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="font-bold">{l.name || 'Guest'}</span>
                    <span className="flex items-center gap-1 text-sm text-gray-500"><Phone className="h-3.5 w-3.5" />{l.phone}</span>
                    {l.status === 'ordered'
                      ? <Badge className="bg-emerald-100 text-emerald-700 border-0"><CheckCircle2 className="h-3 w-3 mr-1" />ORDERED {l.orderId}</Badge>
                      : <Badge className="bg-amber-100 text-amber-700 border-0"><Clock className="h-3 w-3 mr-1" />NEW LEAD</Badge>}
                  </div>
                  <div className="text-xs text-gray-400 mt-1">
                    {l.source} • {new Date(l.createdAt).toLocaleString('en-BD')} • Total: ৳{l.total?.toLocaleString()}
                  </div>
                </div>
                <Button variant="ghost" size="sm" onClick={() => remove(l._id)} className="text-gray-400 hover:text-red-600"><Trash2 className="h-4 w-4" /></Button>
              </div>

              {/* Items */}
              <div className="mt-3 flex flex-wrap gap-2">
                {l.items?.map((it, i) => (
                  <div key={i} className="flex items-center gap-2 bg-gray-50 rounded-lg px-2 py-1.5 border border-gray-100">
                    {it.image && <img src={imgUrl(it.image)} alt="" className="w-8 h-8 rounded object-cover" />}
                    <div className="text-xs">
                      {it.slug
                        ? <a href={`/product/${it.slug}`} target="_blank" rel="noreferrer" className="font-semibold max-w-[160px] truncate block text-primary hover:underline">{it.name}</a>
                        : <div className="font-semibold max-w-[160px] truncate">{it.name}</div>}
                      <div className="text-gray-400">×{it.qty} • ৳{(it.price * it.qty).toLocaleString()}</div>
                    </div>
                  </div>
                ))}
              </div>

              {/* Documents */}
              {l.documents?.length > 0 && (
                <div className="mt-3 flex items-center gap-2 flex-wrap">
                  <span className="text-xs font-bold text-gray-500 flex items-center gap-1"><FileText className="h-3.5 w-3.5" /> Documents:</span>
                  {l.documents.map((d, i) => (
                    <a key={i} href={d} target="_blank" rel="noreferrer" className="text-xs text-primary font-semibold hover:underline bg-primary/5 px-2 py-1 rounded">
                      Doc {i + 1}
                    </a>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  )
}
