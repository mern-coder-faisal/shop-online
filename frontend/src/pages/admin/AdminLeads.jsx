import { useCallback, useEffect, useState } from 'react'
import { useOutletContext } from 'react-router-dom'
import { PhoneCall, Phone, FileText, Trash2, MessageCircle } from 'lucide-react'
import api, { imgUrl, privateFile, errMsg } from '../../api'
import { useStore } from '../../context/StoreContext'
import { Card } from '../../components/ui/card'
import { Button } from '../../components/ui/button'
import { Badge } from '../../components/ui/badge'
import { EmptyState, Skeleton, formatPrice } from '../../components/ui/misc'
import { PageHeader, ErrorState, FilterPills, SearchInput, timeAgo, fmtDate, useConfirm } from '../../components/admin/kit'

const waLink = (phone) => `https://wa.me/${String(phone).replace(/\D/g, '').replace(/^0/, '880')}`

export default function AdminLeads() {
  const { showToast } = useStore()
  const { refreshCounts } = useOutletContext() || {}
  const confirm = useConfirm()
  const [status, setStatus] = useState('new')
  const [q, setQ] = useState('')
  const [leads, setLeads] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(false)

  const load = useCallback(() => {
    setLoading(true)
    setError(false)
    api.get('/leads', { params: status ? { status } : {} })
      .then((r) => setLeads(r.data))
      .catch(() => setError(true))
      .finally(() => setLoading(false))
  }, [status])
  useEffect(load, [load])

  const list = leads.filter((l) => !q || l.phone?.includes(q) || l.name?.toLowerCase().includes(q.toLowerCase()))

  return (
    <div>
      <PageHeader title="Leads" description="People who entered a phone number but did not finish ordering. Call them to close the sale." />
      <div className="mb-3 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <FilterPills value={status} onChange={setStatus} options={[{ value: 'new', label: 'To follow up' }, { value: 'ordered', label: 'Ordered' }, { value: '', label: 'All' }]} />
        <SearchInput value={q} onChange={setQ} placeholder="Phone or name" className="sm:w-64" />
      </div>

      {error ? (
        <Card><ErrorState message="Could not load leads." onRetry={load} /></Card>
      ) : loading ? (
        <div className="space-y-3">{Array.from({ length: 3 }).map((_, i) => <Skeleton key={i} className="h-28 rounded-2xl" />)}</div>
      ) : !list.length ? (
        <Card><EmptyState icon={PhoneCall} title={status === 'new' ? 'No one to follow up' : 'No leads'} text={status === 'new' ? 'Nice — every lead has ordered or there are none yet.' : ''} /></Card>
      ) : (
        <div className="space-y-3">
          {list.map((l) => (
            <Card key={l._id} className="p-4">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-medium">{l.name || 'Unknown name'}</span>
                    {l.status === 'ordered'
                      ? <Badge variant="success" dot>Ordered {l.orderId}</Badge>
                      : <Badge variant="warning" dot>Follow up</Badge>}
                    <Badge variant="outline">{l.source === 'quick-order' ? 'Quick order' : 'Checkout'}</Badge>
                  </div>
                  <div className="mt-1 text-[13px] text-ink-3" title={fmtDate(l.updatedAt || l.createdAt, true)}>
                    <span className="font-mono text-ink-2">{l.phone}</span> · {timeAgo(l.updatedAt || l.createdAt)} · cart {formatPrice(l.total)}
                  </div>
                </div>
                <div className="flex items-center gap-1.5">
                  <a href={`tel:${l.phone}`} className="inline-flex h-8 items-center gap-1.5 rounded-lg bg-ink px-3 text-[13px] font-medium text-white hover:bg-ink/85"><Phone className="size-3.5" /> Call</a>
                  <a href={waLink(l.phone)} target="_blank" rel="noreferrer" className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-line-strong px-3 text-[13px] font-medium hover:bg-subtle"><MessageCircle className="size-3.5" /> WhatsApp</a>
                  <Button variant="ghost" size="icon-sm" className="hover:text-danger" aria-label="Delete lead" onClick={() => confirm.ask({
                    title: 'Delete this lead?',
                    description: `${l.phone} will be removed from the list.`,
                    onConfirm: async () => {
                      try { await api.delete(`/leads/${l._id}`); setLeads((x) => x.filter((y) => y._id !== l._id)); showToast('Lead deleted'); refreshCounts?.() } catch (e) { showToast(errMsg(e), 'error') }
                    },
                  })}><Trash2 /></Button>
                </div>
              </div>

              {l.items?.length > 0 && (
                <div className="mt-3 flex flex-wrap gap-2">
                  {l.items.map((it, i) => (
                    <a key={i} href={it.slug ? `/product/${it.slug}` : undefined} target="_blank" rel="noreferrer" className="flex max-w-[260px] items-center gap-2 rounded-lg border border-line px-2 py-1.5 hover:border-line-strong">
                      <img src={imgUrl(it.image, 64)} alt="" className="size-8 shrink-0 rounded-md bg-subtle object-cover" />
                      <div className="min-w-0 text-xs">
                        <div className="truncate font-medium">{it.name}{it.variation ? ` (${it.variation})` : ''}</div>
                        <div className="text-ink-3 tabular-nums">{it.qty} × {formatPrice(it.price)}</div>
                      </div>
                    </a>
                  ))}
                </div>
              )}

              {l.documents?.length > 0 && (
                <div className="mt-3 flex flex-wrap items-center gap-2 border-t border-line pt-3">
                  <span className="inline-flex items-center gap-1 text-xs text-ink-3"><FileText className="size-3.5" /> Documents (private)</span>
                  {l.documents.map((d, i) => (
                    <a key={i} href={privateFile(d)} target="_blank" rel="noreferrer" className="rounded-md bg-subtle px-2 py-1 text-xs font-medium hover:bg-line">Document {i + 1}</a>
                  ))}
                </div>
              )}
            </Card>
          ))}
        </div>
      )}
      {confirm.element}
    </div>
  )
}
